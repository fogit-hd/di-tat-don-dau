import { randomBytes, randomUUID } from 'node:crypto'
import type { Server as HttpServer } from 'node:http'
import { isIP } from 'node:net'
import express from 'express'
import cors from 'cors'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { requireHostUser } from '../auth'
import { HttpError } from '../http-error'
import { allowedOrigins } from '../server-config'
import { AVATARS, pickAvatar, type AvatarId } from './avatars'
import type { PartyActor, PartyGame, PartyHostEnvelope, PartyPlayerEnvelope } from './types'

type Member = { id: string; name: string; avatar: AvatarId; token: string; joinId?: string; sockets: Set<string> }
type Room<S> = { code: string; hostToken: string; state: S; players: Member[]; lastActivity: number }
const IDLE_MS = 2 * 60 * 60 * 1000
const joinSchema = z.object({ name: z.string().trim().min(1).max(24), avatar: z.enum(AVATARS).optional(), joinId: z.string().uuid().optional() }).strict()
const socketSchema = z.object({ code: z.string().max(7), token: z.string().length(48) })

export function createPartyServer<S, A>(http: HttpServer, game: PartyGame<S, A>) {
  if (!/^[a-z][a-z0-9-]*$/.test(game.slug) || !/^[A-Z]$/.test(game.codePrefix)) throw new Error('Invalid party game identifier')
  const app = express(), origins = allowedOrigins(), corsOptions = { origin: origins.includes('*') ? true : origins }
  // The VPS exposes only Caddy; forwarded addresses are trusted only from private proxy hops.
  const proxy = process.env.PARTY_TRUST_PROXY ?? 'loopback, uniquelocal'
  app.set('trust proxy', proxy === 'false' ? false : proxy)
  const io = new Server(http, { path: `/${game.slug}-socket`, destroyUpgrade: false, cors: corsOptions })
  const ns = io.of(`/${game.slug}`), prefix = `/api/${game.slug}`
  const rooms = new Map<string, Room<S>>(), locks = new Map<string, Promise<unknown>>()
  const credentials = new Set<string>()
  const recent = new Map<string, { at: number; count: number }>(), sent = new WeakMap<Socket, string>()
  const codePattern = new RegExp(`^${game.codePrefix}[0-9A-F]{6}$`)
  const credential = () => randomBytes(24).toString('hex')

  function limit(ip: string, token: string) {
    const now = Date.now()
    const key = `${ip}:${credentials.has(token) ? token : 'entry'}`
    const old = recent.get(key), bucket = !old || now - old.at >= 60000 ? { at: now, count: 0 } : old
    bucket.count++; recent.set(key, bucket)
    if (bucket.count > 600) throw new HttpError(429, 'Thao tác quá nhanh. Vui lòng thử lại sau.')
    if (recent.size > 10000) for (const [key, value] of recent) if (now - value.at >= 60000) recent.delete(key)
  }
  async function serial<T>(code: string, fn: () => T | Promise<T>): Promise<T> {
    const task = (locks.get(code) ?? Promise.resolve()).catch(() => {}).then(fn)
    locks.set(code, task)
    try { return await task } finally { if (locks.get(code) === task) locks.delete(code) }
  }
  function discard(room: Room<S>) {
    rooms.delete(room.code)
    credentials.delete(room.hostToken)
    for (const p of room.players) credentials.delete(p.token)
    for (const socket of ns.sockets.values()) if (socket.data.code === room.code) socket.disconnect(true)
  }
  function find(code: string, now: number): Room<S> {
    const room = codePattern.test(code) ? rooms.get(code) : undefined
    if (room && now - room.lastActivity > IDLE_MS) discard(room)
    if (!room || !rooms.has(code)) throw new HttpError(404, 'Không tìm thấy phòng chơi hoặc phòng đã hết hạn.')
    return room
  }
  function viewer(room: Room<S>, token: string): PartyActor {
    if (token && token === room.hostToken) return { kind: 'host' }
    const p = token ? room.players.find(p => p.token === token) : undefined
    if (!p) throw new HttpError(403, 'Phiên chơi không hợp lệ. Hãy vào lại phòng.')
    return { kind: 'player', id: p.id }
  }
  type Body = Omit<PartyHostEnvelope, 'serverTime'> | Omit<PartyPlayerEnvelope, 'serverTime'>
  function view(room: Room<S>, actor: PartyActor, now: number): Body {
    if (actor.kind === 'host') return {
      roster: { players: room.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, connected: p.sockets.size > 0 })) },
      game: game.hostView(room.state, now),
    }
    const p = room.players.find(p => p.id === actor.id)!
    return { me: { id: p.id, name: p.name, avatar: p.avatar }, game: game.playerView(room.state, p.id, now) }
  }
  function flush(room: Room<S>, now: number) {
    const encoded = new Map<string, { data: Body; json: string }>()
    for (const socket of ns.sockets.values()) {
      if (socket.data.code !== room.code) continue
      const actor: PartyActor = socket.data.actor, key = actor.kind === 'host' ? 'host' : actor.id
      let packet = encoded.get(key)
      if (!packet) { const data = view(room, actor, now); packet = { data, json: JSON.stringify(data) }; encoded.set(key, packet) }
      if (sent.get(socket) !== packet.json) {
        // Dedupe on the body only; the clock stamp is added per emit.
        socket.emit(actor.kind === 'host' ? 'party:host' : 'party:player', { ...packet.data, serverTime: Date.now() })
        sent.set(socket, packet.json)
      }
    }
  }
  function advance(room: Room<S>, now: number) { if (game.tick(room.state, now)) flush(room, now) }
  function socketIp(socket: Socket) {
    const trust = app.get('trust proxy fn') as (address: string, hop: number) => boolean
    const forwarded = socket.handshake.headers['x-forwarded-for']
    let address = socket.handshake.address || 'local'
    if (typeof forwarded !== 'string') return address
    const hops = forwarded.split(',').map(value => value.trim()).reverse()
    for (let i = 0; i < hops.length; i++) {
      if (!trust(address, i) || !isIP(hops[i])) break
      address = hops[i]
    }
    return address
  }
  const route = (fn: (req: express.Request, res: express.Response) => unknown): express.RequestHandler => (req, res, next) => { Promise.resolve().then(() => fn(req, res)).catch(next) }
  const roomRoute = (fn: (room: Room<S>, req: express.Request, res: express.Response, now: number) => unknown) => route((req, res) => {
    const code = String(req.params.code).toUpperCase()
    return serial(code, () => { const now = Date.now(), room = find(code, now); advance(room, now); return fn(room, req, res, now) })
  })
  app.use(cors(corsOptions))
  app.use(prefix, (req, _res, next) => { try { limit(req.ip || 'local', req.header('x-party-token') || ''); next() } catch (error) { next(error) } })
  app.use(express.json({ limit: '16kb' }))
  app.post(`${prefix}/rooms`, route(async (req, res) => {
    await requireHostUser(req.header('x-host-session') || '')
    const now = Date.now()
    for (const room of rooms.values()) if (now - room.lastActivity > IDLE_MS) discard(room)
    if (rooms.size >= 500) throw new HttpError(503, 'Máy chủ đã đủ phòng. Vui lòng thử lại sau.')
    let code: string
    do { code = game.codePrefix + randomBytes(3).toString('hex').toUpperCase() } while (rooms.has(code))
    const room: Room<S> = { code, hostToken: credential(), state: game.create(now), players: [], lastActivity: now }
    rooms.set(code, room); credentials.add(room.hostToken); res.json({ code, hostToken: room.hostToken })
  }))
  app.get(`${prefix}/rooms/:code/entry`, roomRoute((room, _req, res) => {
    const phase = game.phase(room.state), count = room.players.length
    const available = phase !== 'finished' && count < game.maxPlayers
    res.json({ available, ...(!available ? { message: phase === 'finished' ? 'Ván chơi đã kết thúc.' : 'Phòng đã đủ người.' } : {}), count, capacity: game.maxPlayers, phase, title: game.title })
  }))
  app.post(`${prefix}/rooms/:code/join`, roomRoute((room, req, res, now) => {
    const body = joinSchema.parse(req.body)
    const old = body.joinId ? room.players.find(p => p.joinId === body.joinId) : undefined
    if (old) { if (body.avatar) old.avatar = body.avatar; room.lastActivity = now; flush(room, now); res.json({ token: old.token, playerId: old.id }); return }
    if (game.phase(room.state) === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
    if (room.players.length >= game.maxPlayers) throw new HttpError(409, 'Phòng đã đủ người.')
    const key = body.name.normalize('NFC').toLocaleLowerCase('vi')
    if (room.players.some(p => p.name.normalize('NFC').toLocaleLowerCase('vi') === key)) throw new HttpError(409, 'Tên này đã có trong phòng. Hãy chọn tên khác.')
    const p: Member = { id: randomUUID(), name: body.name, avatar: pickAvatar(room.players.map(m => m.avatar), body.avatar), token: credential(), joinId: body.joinId, sockets: new Set() }
    game.join(room.state, { id: p.id, name: p.name, avatar: p.avatar }, now)
    room.players.push(p); credentials.add(p.token); room.lastActivity = now; flush(room, now)
    res.json({ token: p.token, playerId: p.id })
  }))
  app.post(`${prefix}/rooms/:code/action`, roomRoute((room, req, res, now) => {
    const actor = viewer(room, req.header('x-party-token') || ''), action = game.actionSchema.parse(req.body)
    game.act(room.state, actor, action, now); room.lastActivity = now; flush(room, now)
    res.json({ ok: true })
  }))
  app.get(`${prefix}/rooms/:code`, roomRoute((room, req, res, now) => {
    const actor = viewer(room, req.header('x-party-token') || '')
    room.lastActivity = now; res.json({ ...view(room, actor, now), serverTime: Date.now() })
  }))
  ns.use((socket, next) => {
    void (async () => {
      const body = socketSchema.parse(socket.handshake.auth), code = body.code.toUpperCase()
      limit(socketIp(socket), body.token)
      await serial(code, () => {
        const now = Date.now(), room = find(code, now)
        socket.data.code = code; socket.data.actor = viewer(room, body.token)
      })
      next()
    })().catch(error => next(new Error(error instanceof HttpError ? error.message : 'Không kết nối được phòng chơi.')))
  })
  ns.on('connection', socket => {
    const code: string = socket.data.code
    const updateConnection = (connected: boolean) => serial(code, () => {
      const room = rooms.get(code)
      if (!room) { if (connected) socket.disconnect(true); return }
      const now = Date.now(), actor: PartyActor = socket.data.actor
      if (connected && now - room.lastActivity > IDLE_MS) { discard(room); return }
      const p = actor.kind === 'player' ? room.players.find(p => p.id === actor.id) : undefined
      if (p) { if (connected && socket.connected) p.sockets.add(socket.id); else p.sockets.delete(socket.id) }
      if (connected && socket.connected) room.lastActivity = now
      advance(room, now); flush(room, now)
    }).catch(error => console.error(`[${game.slug} connection]`, error))
    socket.on('disconnect', () => { void updateConnection(false) })
    void updateConnection(true)
  })
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
    if (error instanceof z.ZodError || error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Dữ liệu phòng chơi không hợp lệ.' })
    if (error instanceof Error && 'status' in error && error.status === 413) return res.status(413).json({ error: 'Dữ liệu phòng chơi quá lớn.' })
    console.error(`[${game.slug}]`, error); res.status(503).json({ error: 'Máy chủ tạm gián đoạn. Vui lòng thử lại.' })
  })
  let timer: ReturnType<typeof setInterval> | undefined
  async function start() {
    if (timer) return
    timer = setInterval(() => {
      for (const code of rooms.keys()) void serial(code, () => {
        const room = rooms.get(code), now = Date.now()
        if (!room) return
        if (now - room.lastActivity > IDLE_MS) { discard(room); return }
        if (game.phase(room.state) === 'running') advance(room, now)
      }).catch(error => console.error(`[${game.slug} tick]`, error))
      const now = Date.now()
      for (const [key, value] of recent) if (now - value.at >= 60000) recent.delete(key)
    }, 250)
  }
  function stop() { if (timer) clearInterval(timer); timer = undefined }
  return { app, io, start, stop }
}
