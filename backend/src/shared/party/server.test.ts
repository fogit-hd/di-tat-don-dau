import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer } from 'node:http'
import express from 'express'
import { z } from 'zod'
import { HttpError } from '../http-error'
import type { PartyGame } from './types'
vi.mock('../auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'host') throw new HttpError(401, 'Cần đăng nhập.')
  return { id: 'host' }
}) }))
import { createPartyServer } from './server'

type State = { phase: 'lobby' | 'running' | 'finished'; revision: number; ids: string[] }
type Action = { type: 'start' | 'change' | 'end' }
let http: ReturnType<typeof createServer>, party: ReturnType<typeof createPartyServer<State, Action>>, base: string
let plugin: PartyGame<State, Action>, tick: ReturnType<typeof vi.fn>, tickChanged: boolean
const sockets: WebSocket[] = []
async function request(path: string, body?: unknown, token?: string, headers: Record<string, string> = {}) {
  const response = await fetch(base + '/api/fixture-game' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', 'x-host-session': 'host', ...(token ? { 'x-party-token': token } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, data: await response.json() }
}
async function room() { return (await request('/rooms', {})).data as { code: string; hostToken: string } }
function socketMessages() {
  const ws = new WebSocket(base.replace('http:', 'ws:') + '/fixture-game-socket/?EIO=4&transport=websocket')
  sockets.push(ws)
  const packets: string[] = [], waiting: { match: (text: string) => boolean; done: (text: string) => void }[] = []
  ws.addEventListener('message', event => {
    const text = String(event.data)
    if (text === '2') { ws.send('3'); return }
    packets.push(text)
    for (const waiter of [...waiting]) if (waiter.match(text)) { waiting.splice(waiting.indexOf(waiter), 1); waiter.done(text) }
  })
  return { ws, packets, next(match: (text: string) => boolean): Promise<string> {
    const old = packets.find(match)
    if (old) return Promise.resolve(old)
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { waiting.splice(waiting.indexOf(waiter), 1); reject(new Error('Socket packet timeout')) }, 2500)
      const waiter = { match, done: (text: string) => { clearTimeout(timer); resolve(text) } }; waiting.push(waiter)
    })
  } }
}
async function connect(code: string, token: string) {
  const stream = socketMessages(); await stream.next(text => text.startsWith('0'))
  stream.ws.send('40/fixture-game,' + JSON.stringify({ code, token }))
  await stream.next(text => text.startsWith('40/fixture-game,'))
  return stream
}
beforeEach(async () => {
  tickChanged = false
  tick = vi.fn((s: State) => { if (!tickChanged) return false; s.revision++; tickChanged = false; return true })
  plugin = {
    slug: 'fixture-game', codePrefix: 'T', title: 'Trò thử', minPlayers: 2, maxPlayers: 50,
    actionSchema: z.object({ type: z.enum(['start', 'change', 'end']) }),
    create: () => ({ phase: 'lobby', revision: 0, ids: [] }), join: (s, p) => { s.ids.push(p.id) },
    act: (s, actor, action) => {
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng.')
      if (action.type === 'start') s.phase = 'running'
      if (action.type === 'change') s.revision++
      if (action.type === 'end') s.phase = 'finished'
    }, tick, phase: s => s.phase,
    hostView: s => ({ revision: s.revision, count: s.ids.length }),
    playerView: (s, id) => ({ revision: s.revision, privateId: id }),
  }
  const app = express(); http = createServer(app); party = createPartyServer(http, plugin); app.use(party.app)
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(http.address() as { port: number }).port}`
})
afterEach(async () => {
  vi.restoreAllMocks()
  for (const socket of sockets.splice(0)) socket.close()
  party.stop(); party.io.disconnectSockets(true); party.io.engine.close()
  await new Promise<void>(resolve => http.close(() => resolve()))
})

describe('reusable party transport', () => {
  it('gives each member a mascot: the chosen one, else the least used, and rejects unknown ids', async () => {
    const r = await room(), path = `/rooms/${r.code}`
    await request(path + '/join', { name: 'An', avatar: 'ho' })
    await request(path + '/join', { name: 'Bình' })
    const roster = (await request(path, undefined, r.hostToken)).data.roster.players
    expect(roster[0].avatar).toBe('ho'); expect(roster[1].avatar).not.toBe('ho')
    expect((await request(path + '/join', { name: 'Chi', avatar: 'unicorn' })).status).toBe(400)
  })
  it('sends immediate private socket envelopes, tracks multiple tabs, and suppresses identical JSON', async () => {
    const r = await room(), path = `/rooms/${r.code}`
    const p = (await request(path + '/join', { name: 'An' })).data
    const q = (await request(path + '/join', { name: 'Bình' })).data
    const host = await connect(r.code, r.hostToken)
    const initial = await host.next(text => text.includes('party:host'))
    expect(initial).toContain('"connected":false'); expect(initial).not.toContain(p.token)
    const first = await connect(r.code, p.token), second = await connect(r.code, p.token), other = await connect(r.code, q.token)
    const own = await first.next(text => text.includes('party:player'))
    expect(own).toContain(p.playerId); expect(own).not.toContain(q.playerId)
    expect(JSON.parse(own.slice('42/fixture-game,'.length))[1].roster).toBeUndefined()
    await vi.waitFor(async () => expect((await request(path, undefined, r.hostToken)).data.roster.players.every((p: { connected: boolean }) => p.connected)).toBe(true))
    const count = host.packets.length
    first.ws.close()
    await vi.waitFor(() => expect(first.ws.readyState).toBe(WebSocket.CLOSED))
    expect((await request(path, undefined, r.hostToken)).data.roster.players[0].connected).toBe(true)
    expect(host.packets).toHaveLength(count)
    second.ws.close()
    await vi.waitFor(async () => expect((await request(path, undefined, r.hostToken)).data.roster.players[0].connected).toBe(false))
    expect(host.packets.filter(p => p.includes('party:player'))).toHaveLength(0)
    expect(other.packets.some(text => text.includes(p.playerId))).toBe(false)
    await request(path + '/action', { type: 'change' }, r.hostToken)
    await other.next(text => text.includes('"revision":1'))
    expect(host.ws.readyState).toBe(WebSocket.OPEN)
    const reconnect = await connect(r.code, p.token)
    expect(await reconnect.next(text => text.includes('party:player'))).toContain('"revision":1')
  })
  it('rejects invalid socket auth and credentials from another room', async () => {
    const r = await room(), other = await room()
    for (const auth of [{ code: r.code, token: other.hostToken }, { code: 'invalid', token: r.hostToken }, {}]) {
      const stream = socketMessages(); await stream.next(text => text.startsWith('0'))
      stream.ws.send('40/fixture-game,' + JSON.stringify(auth))
      expect(await stream.next(text => text.startsWith('44/fixture-game,'))).toContain('message')
      expect(stream.packets.some(text => text.includes('party:host'))).toBe(false)
      stream.ws.close()
    }
  })
  it('ticks only running rooms every 250 ms, publishes changed views and supports repeated start/stop', async () => {
    const r = await room(), stream = await connect(r.code, r.hostToken)
    await stream.next(text => text.includes('party:host'))
    await party.start(); await party.start()
    tick.mockClear()
    // Wait for a real timer cycle without altering socket timers.
    await new Promise(resolve => setTimeout(resolve, 300))
    expect(tick).not.toHaveBeenCalled()
    await request(`/rooms/${r.code}/action`, { type: 'start' }, r.hostToken)
    tick.mockClear(); tickChanged = true
    await stream.next(text => text.includes('"revision":1'))
    expect(tick).toHaveBeenCalled()
    const count = stream.packets.length
    await vi.waitFor(() => expect(tick.mock.calls.length).toBeGreaterThanOrEqual(3))
    expect(stream.packets).toHaveLength(count)
    party.stop(); party.stop(); const stopped = tick.mock.calls.length
    await new Promise(resolve => setTimeout(resolve, 300))
    expect(tick.mock.calls.length).toBe(stopped)
  })
  it('expires idle rooms, disconnects their sockets and preserves rooms touched by authenticated polling', async () => {
    const origin = Date.now(), time = vi.spyOn(Date, 'now').mockReturnValue(origin)
    const stale = await room(), active = await room(), stream = await connect(stale.code, stale.hostToken)
    await stream.next(text => text.includes('party:host'))
    time.mockReturnValue(origin + 7199000)
    expect((await request(`/rooms/${active.code}`, undefined, active.hostToken)).status).toBe(200)
    time.mockReturnValue(origin + 7200001)
    await party.start()
    await vi.waitFor(() => expect(stream.ws.readyState).toBe(WebSocket.CLOSED))
    expect((await request(`/rooms/${stale.code}/entry`)).status).toBe(404)
    expect((await request(`/rooms/${active.code}/entry`)).status).toBe(200)
  })
  it('expires even without the tick loop and public entry checks do not extend room lifetime', async () => {
    const origin = Date.now(), time = vi.spyOn(Date, 'now').mockReturnValue(origin), r = await room()
    time.mockReturnValue(origin + 7199000)
    expect((await request(`/rooms/${r.code}/entry`)).status).toBe(200)
    time.mockReturnValue(origin + 7200001)
    expect((await request(`/rooms/${r.code}/entry`)).status).toBe(404)
  })
  it('limits requests and resets buckets after one minute', async () => {
    const origin = Date.now(), time = vi.spyOn(Date, 'now').mockReturnValue(origin), r = await room()
    const responses = []
    for (let i = 0; i < 6; i++) responses.push(...await Promise.all(Array.from({ length: 100 }, () => request(`/rooms/${r.code}/entry`))))
    expect(responses.filter(r => r.status === 200)).toHaveLength(599)
    expect(responses.filter(r => r.status === 429)).toHaveLength(1)
    // A classroom or reverse proxy shares an IP; authenticated recipients keep separate buckets.
    expect((await request(`/rooms/${r.code}`, undefined, r.hostToken)).status).toBe(200)
    party.app.set('trust proxy', false)
    expect((await request(`/rooms/${r.code}/entry`, undefined, undefined, { 'x-forwarded-for': '203.0.113.99' })).status).toBe(429)
    time.mockReturnValue(origin + 60000)
    expect((await request(`/rooms/${r.code}/entry`)).status).toBe(200)
  })
  it('does not let forged tokens evade anonymous limits and separates clients behind the private proxy', async () => {
    const origin = Date.now(); vi.spyOn(Date, 'now').mockReturnValue(origin)
    const r = await room(), path = `/rooms/${r.code}/entry`, headers = { 'x-forwarded-for': '203.0.113.10' }
    const responses = []
    for (let i = 0; i < 6; i++) responses.push(...await Promise.all(Array.from({ length: 100 }, (_, j) => request(path, undefined, (i * 100 + j).toString(16).padStart(48, '0'), headers))))
    expect(responses.every(r => r.status === 200)).toBe(true)
    expect((await request(path, undefined, 'f'.repeat(48), headers)).status).toBe(429)
    expect((await request(path, undefined, undefined, { 'x-forwarded-for': '203.0.113.11' })).status).toBe(200)
    expect((await request(path, undefined, r.hostToken, headers)).status).toBe(200)
  })
})
