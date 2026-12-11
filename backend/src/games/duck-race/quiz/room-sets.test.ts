import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../../shared/http-error'

const persisted = vi.hoisted(() => new Map<string, string>())
vi.mock('ioredis', () => ({ default: class {
  on() { return this }
  async set(key: string, value: string) { persisted.set(key, value); return 'OK' }
  async get(key: string) { return persisted.get(key) ?? null }
  async exists(key: string) { return persisted.has(key) ? 1 : 0 }
  async connect() {}
  disconnect() {}
} }))
vi.mock('../../../shared/auth', () => ({ signInGoogle: vi.fn(), revokeHostSession: vi.fn(), requireHostUser: vi.fn(async (token: string) => {
  if (!['host-a', 'host-b'].includes(token)) throw new HttpError(401, 'Hãy đăng nhập.')
  return { id: token }
}) }))
import { createDuckGame } from '../server'
import { isExperience } from '../experience/engine'
import { memoryQuizStore } from './store'
import { questionInputSchema } from './types'

const secret = 'dap-an-bi-mat-m2'
const question = questionInputSchema.parse({ type: 'TEXT', prompt: 'Câu riêng của chủ phòng', answer: { accepted: [secret] } })
let oldRedis: string | undefined
beforeEach(() => { oldRedis = process.env.DUCK_REDIS_URL; delete process.env.DUCK_REDIS_URL; persisted.clear() })
afterEach(() => { if (oldRedis === undefined) delete process.env.DUCK_REDIS_URL; else process.env.DUCK_REDIS_URL = oldRedis })

async function fixture(store = memoryQuizStore()) {
  const app = express(), http = createServer(app), game = createDuckGame(http, { quizStore: store })
  app.use(game.app)
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(http.address() as { port: number }).port}`
  async function request(path: string, body?: unknown, token?: string, host = 'host-a') {
    const response = await fetch(base + '/api/duck-race' + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', 'x-host-session': host, ...(token ? { 'x-duck-token': token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    return { status: response.status, data: await response.json() }
  }
  return { game, base, request, close: async () => { game.stop(); await new Promise<void>(resolve => game.io.close(() => http.close(() => resolve()))) } }
}

function assertPrivate(value: unknown) {
  const encoded = JSON.stringify(value)
  expect(encoded).not.toContain('"questions"')
  expect(encoded).not.toContain(secret)
  expect(encoded).not.toContain('"answer"')
  expect(encoded).not.toContain('accepted')
}

async function socketPackets(base: string, code: string, token: string) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/duck-socket/?EIO=4&transport=websocket')
  const packets: unknown[] = []
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => { ws.close(); reject(new Error('Không nhận được gói phòng.')) }, 3000)
    ws.addEventListener('message', event => {
      const text = String(event.data)
      if (text[0] === '0') ws.send('40/duck-race,' + JSON.stringify({ code, token }))
      else if (text === '2') ws.send('3')
      else if (text.startsWith('42/duck-race,')) {
        const packet = JSON.parse(text.slice('42/duck-race,'.length))
        packets.push(packet)
        if (packets.some((value: any) => value[0] === 'race:shared') && packets.some((value: any) => value[0] === 'race:private')) { clearTimeout(timeout); resolve() }
      }
    })
    ws.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Không kết nối được gói phòng.')) })
  })
  ws.close()
  return packets
}

describe('room question set copy', () => {
  it('requires an owned set with five questions and rejects missing selection', async () => {
    const store = memoryQuizStore(), app = await fixture(store)
    try {
      const short = await store.createSet('host-a', { title: 'Chưa đủ', questions: Array(4).fill(question) })
      expect(await app.request('/rooms', { quizSetId: short.id })).toEqual({ status: 400, data: { error: 'Bộ câu cần ít nhất 5 câu.' } })
      expect((await app.request('/rooms', { quizSetId: short.id }, undefined, 'host-b')).status).toBe(404)
      expect((await app.request('/rooms', { quizSetId: 'missing' })).status).toBe(404)
      expect((await app.request('/rooms', { quizSetId: 123 })).status).toBe(400)
      expect(await app.request('/rooms', {})).toEqual({status:400,data:{error:'Hãy chọn bộ câu hỏi trước khi mở phòng.'}})
      expect((await app.request('/rooms', {}, undefined, '')).status).toBe(401)
    } finally { await app.close() }
  })
  it('copies answers once, plays the host set and hides answers in HTTP and socket packets', async () => {
    const store = memoryQuizStore(), set = await store.createSet('host-a', { title: 'Bộ riêng', questions: Array(5).fill(question) }), app = await fixture(store)
    try {
      const created = await app.request('/rooms', { quizSetId: set.id })
      expect(created.status).toBe(200)
      const { code, token } = created.data, room = app.game.rooms.get(code)!
      if(!isExperience(room))throw new Error('Expected experience room')
      expect(room.quizSet).toEqual({ id: set.id, title: set.title, questions: set.questions })
      await store.replaceQuestion('host-a', set.id, set.questions[0].id, questionInputSchema.parse({ type: 'TEXT', prompt: 'Đã sửa', answer: { accepted: ['khác'] } }))
      expect(room.quizSet!.questions[0].answer).toEqual({ accepted: [secret] })
      const player = (await app.request(`/rooms/${code}/join`, { name: 'Người chơi', color: 'green', model: 'duckee' })).data
      assertPrivate(created.data)
      assertPrivate((await app.request(`/rooms/${code}/entry`)).data)
      for (const viewer of [token, player.token]) {
        assertPrivate((await app.request(`/rooms/${code}`, undefined, viewer)).data)
        assertPrivate(await socketPackets(app.base, code, viewer))
      }
      assertPrivate((await app.request(`/rooms/${code}/action`, { type: 'start' }, token)).data)
      room.startedAt = Date.now() - 3100
      room.endsAt = room.startedAt + 300000
      const opened = await app.request(`/rooms/${code}/action`, { type: 'question' }, player.token)
      expect(opened.status).toBe(200)
      assertPrivate(opened.data)
      expect(opened.data.question.prompt).toBe(question.prompt)
      for(const viewer of [token,player.token])assertPrivate(await socketPackets(app.base,code,viewer))
    } finally { await app.close() }
  })
  it('round-trips the server-only copy through Redis JSON and still hides it after restoration', async () => {
    process.env.DUCK_REDIS_URL = 'redis://fixture.invalid'
    const store = memoryQuizStore(), set = await store.createSet('host-a', { title: 'Lưu Redis', questions: Array(5).fill(question) })
    const first = await fixture(store)
    let code: string, token: string
    try {
      const created = await first.request('/rooms', { quizSetId: set.id })
      expect(created.status).toBe(200)
      ;({ code, token } = created.data)
      const saved = JSON.parse(persisted.get(`duck-race:v4:room:${code}`)!)
      expect(saved.quizSet).toEqual({ id: set.id, title: set.title, questions: set.questions })
    } finally { await first.close() }
    const restored = await fixture(store)
    try {
      const snapshot = await restored.request(`/rooms/${code!}`, undefined, token!)
      expect(snapshot.status).toBe(200)
      expect((restored.game.rooms.get(code!)! as import('../experience/engine').ExperienceRoom).quizSet.questions[0].answer).toEqual({ accepted: [secret] })
      assertPrivate(snapshot.data)
    } finally { await restored.close() }
  })
})
