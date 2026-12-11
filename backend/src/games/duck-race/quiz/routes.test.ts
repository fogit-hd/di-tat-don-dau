import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../../shared/http-error'
vi.mock('../../../shared/auth', () => ({ signInGoogle: vi.fn(), revokeHostSession: vi.fn(), requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'host-a' && token !== 'host-b') throw new HttpError(401, 'Hãy đăng nhập.')
  return { id: token }
}) }))
import type { QuizAi } from './ai'
import { questionInputSchema } from './types'
import { createQuizRouter } from './routes'
import { memoryQuizStore, prismaQuizStore } from './store'
import { createDuckGame } from '../server'

let store = memoryQuizStore()
let ai: QuizAi = { enabled: false, model: 'fake', generate: vi.fn() }
let router = createQuizRouter(store, ai)
const app = express()
app.use('/sets', (req, res, next) => router(req, res, next))
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
  res.status(500).json({ error: 'Lỗi máy chủ.' })
})
const server = createServer(app)
let base = ''
const tf = { type: 'TRUE_FALSE', prompt: 'Đúng?', answer: { value: true } }
async function request(path = '', method = 'GET', body?: unknown, token = 'host-a') {
  const response = await fetch(base + '/sets' + path, { method, headers: { 'Content-Type': 'application/json', 'x-host-session': token }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  return { status: response.status, data: await response.json() }
}
beforeAll(async () => {
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
})
beforeEach(() => { store = memoryQuizStore(); ai = { enabled: false, model: 'fake', generate: vi.fn(async () => ({ questions: [questionInputSchema.parse(tf)], dropped: 0 })) }; router = createQuizRouter(store, ai) })
afterAll(async () => { await new Promise<void>(resolve => server.close(() => resolve())) })

describe('owner quiz API', () => {
  it('requires authentication on every route', async () => {
    for (const [path, method] of [['', 'GET'], ['', 'POST'], ['/x', 'GET'], ['/x', 'PATCH'], ['/x', 'DELETE'], ['/x/questions', 'POST'], ['/x/questions/batch', 'POST'], ['/x/questions/q', 'PUT'], ['/x/questions/q', 'DELETE'], ['/x/order', 'PUT'], ['/x/check', 'POST']]) {
      expect((await request(path, method, undefined, '')).status).toBe(401)
    }
  })
  it('supports a full CRUD round trip with type replacement and packed positions', async () => {
    const created = await request('', 'POST', { title: ' Bộ mới ', description: 'Mô tả', questions: [tf] })
    expect(created.status).toBe(201)
    const { id, questions } = created.data
    expect(created.data).toMatchObject({ title: 'Bộ mới', description: 'Mô tả', questions: [{ position: 0, options: [], answer: { value: true } }] })
    expect((await request()).data.sets).toMatchObject([{ id, questionCount: 1 }])
    expect((await request('/' + id)).data.questions).toHaveLength(1)
    expect((await request('/' + id, 'PATCH', { title: 'Đã sửa', description: '' })).data).toMatchObject({ title: 'Đã sửa', description: '' })
    const added = await request(`/${id}/questions`, 'POST', tf)
    expect(added.status).toBe(201); expect(added.data.position).toBe(1)
    const replaced = await request(`/${id}/questions/${questions[0].id}`, 'PUT', { type: 'TEXT', prompt: 'Tên?', answer: { accepted: ['Vịt'] } })
    expect(replaced.data).toMatchObject({ type: 'TEXT', options: [], answer: { accepted: ['Vịt'] } })
    expect((await request(`/${id}/questions/${questions[0].id}`, 'DELETE')).data).toEqual({ ok: true })
    expect((await request('/' + id)).data.questions).toMatchObject([{ id: added.data.id, position: 0 }])
    expect((await request('/' + id, 'DELETE')).data).toEqual({ ok: true })
    expect((await request('/' + id)).status).toBe(404)
    expect((await request()).data).toEqual({ sets: [] })
  })
  it('hides foreign sets and questions on every operation', async () => {
    const { data: set } = await request('', 'POST', { title: 'A', questions: [tf] })
    expect((await request('', 'GET', undefined, 'host-b')).data).toEqual({ sets: [] })
    const root = '/' + set.id, q = root + '/questions/' + set.questions[0].id
    for (const [path, method, body] of [[root, 'GET', undefined], [root, 'PATCH', { title: 'X' }], [root, 'DELETE', undefined], [root + '/questions', 'POST', tf], [q, 'PUT', tf], [q, 'DELETE', undefined], [root + '/order', 'PUT', { questionIds: [set.questions[0].id] }], [root + '/check', 'POST', { questionId: set.questions[0].id, response: { value: true } }]] as const) {
      const result = await request(path, method, body, 'host-b')
      expect(result).toEqual({ status: 404, data: { error: 'Không tìm thấy bộ câu hỏi.' } })
    }
    expect((await request(root + '/questions/missing', 'DELETE')).data).toEqual({ error: 'Không tìm thấy câu hỏi.' })
    const other = (await request('', 'POST', { title: 'Other', questions: [tf] })).data
    expect((await request(`${root}/questions/${other.questions[0].id}`, 'PUT', tf)).status).toBe(404)
  })
  it('reorders exactly the full list and rejects duplicate, missing and foreign ids', async () => {
    const { data: set } = await request('', 'POST', { title: 'A', questions: [tf, tf] })
    const ids = set.questions.map((q: { id: string }) => q.id).reverse()
    const result = await request(`/${set.id}/order`, 'PUT', { questionIds: ids })
    expect(result.data.questions.map((q: { id: string }) => q.id)).toEqual(ids)
    expect(result.data.questions.map((q: { position: number }) => q.position)).toEqual([0, 1])
    for (const questionIds of [[ids[0]], [ids[0], ids[0]], [ids[0], 'foreign']]) expect((await request(`/${set.id}/order`, 'PUT', { questionIds })).status).toBe(400)
  })
  it('hides missing and foreign resources even when their input is invalid', async () => {
    const { data: set } = await request('', 'POST', { title: 'A', questions: [tf] })
    for (const [path, method] of [[`/${set.id}`, 'PATCH'], [`/${set.id}/questions`, 'POST'], [`/${set.id}/questions/${set.questions[0].id}`, 'PUT'], [`/${set.id}/order`, 'PUT'], [`/${set.id}/check`, 'POST']]) {
      expect((await request(path, method, { invalid: true }, 'host-b')).status).toBe(404)
    }
    expect((await request(`/${set.id}/questions/missing`, 'PUT', {})).data).toEqual({ error: 'Không tìm thấy câu hỏi.' })
  })
  it('enforces 50 sets per owner, including concurrent creates', async () => {
    for (let i = 0; i < 49; i++) await request('', 'POST', { title: 'A' })
    const results = await Promise.all([request('', 'POST', { title: 'A' }), request('', 'POST', { title: 'B' })])
    expect(results.map(r => r.status).sort()).toEqual([201, 409])
    expect((await request('', 'POST', { title: 'B' }, 'host-b')).status).toBe(201)
  })
  it('enforces 200 questions at creation and append', async () => {
    expect((await request('', 'POST', { title: 'A', questions: Array(201).fill(tf) })).status).toBe(400)
    const { data: set } = await request('', 'POST', { title: 'A', questions: Array(199).fill(tf) })
    const results = await Promise.all([request(`/${set.id}/questions`, 'POST', tf), request(`/${set.id}/questions`, 'POST', tf)])
    expect(results.map(r => r.status).sort()).toEqual([201, 400])
  })
  it('checks answers without returning keys', async () => {
    const { data: set } = await request('', 'POST', { title: 'A', questions: [tf] })
    const path = `/${set.id}/check`, questionId = set.questions[0].id
    expect((await request(path, 'POST', { questionId, response: { value: true } })).data).toEqual({ correct: true })
    expect((await request(path, 'POST', { questionId, response: {} })).data).toEqual({ correct: false })
    expect((await request(path, 'POST', { questionId: 'missing', response: {} })).status).toBe(404)
  })
  it('appends a batch in order atomically and returns the full set', async () => {
    const { data: set } = await request('', 'POST', { title: 'Nhập file', questions: [tf] })
    const questions = [{ ...tf, prompt: 'Dòng một' }, { type: 'TEXT', prompt: 'Dòng hai', answer: { accepted: ['Vịt'] } }]
    const result = await request(`/${set.id}/questions/batch`, 'POST', { questions })
    expect(result.status).toBe(201)
    expect(result.data.questions.map((q: { prompt: string; position: number }) => [q.prompt, q.position])).toEqual([['Đúng?', 0], ['Dòng một', 1], ['Dòng hai', 2]])
    expect((await request(`/${set.id}/questions/batch`, 'POST', { questions: [tf, { ...tf, prompt: '' }] })).status).toBe(400)
    expect((await request('/' + set.id)).data.questions).toHaveLength(3)
    expect((await request(`/${set.id}/questions/batch`, 'POST', { questions }, 'host-b')).status).toBe(404)
    expect((await request(`/${set.id}/questions/batch`, 'POST', { questions: [] })).status).toBe(400)
    expect((await request(`/${set.id}/questions/batch`, 'POST', { questions: Array(201).fill(tf) })).status).toBe(400)
  })
  it('imports 200 Vietnamese questions at field limits without hitting the small game parser', async () => {
    const { data: set } = await request('', 'POST', { title: 'Nhập nhiều câu' })
    const input = { type: 'SINGLE', prompt: 'ộ'.repeat(500), explanation: 'ộ'.repeat(500), options: 'abcdef'.split('').map(id => ({ id, text: 'ộ'.repeat(200) })), answer: { optionId: 'a' } }
    const imported = await request(`/${set.id}/questions/batch`, 'POST', { questions: Array(200).fill(input) })
    expect(imported.status).toBe(201)
    expect(imported.data.questions).toHaveLength(200)
  })
  it('serializes concurrent batches and rejects overflowing batches without partial writes', async () => {
    const { data: set } = await request('', 'POST', { title: 'Gần đầy', questions: Array(198).fill(tf) })
    const results = await Promise.all([1, 2].map(() => request(`/${set.id}/questions/batch`, 'POST', { questions: [tf, tf] })))
    expect(results.map(r => r.status).sort()).toEqual([201, 400])
    expect((await request('/' + set.id)).data.questions).toHaveLength(200)
  })
  it('lists distinct question types in the fixed display order without answer keys', async () => {
    await request('', 'POST', { title: 'Đủ dạng', questions: [
      { type: 'TEXT', prompt: 'Tên?', answer: { accepted: ['Vịt'] } }, tf, tf,
      { type: 'MULTI', prompt: 'Chọn?', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], answer: { optionIds: ['a', 'b'] } },
      { type: 'SINGLE', prompt: 'Chọn một?', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], answer: { optionId: 'a' } },
    ] })
    const result = (await request()).data.sets[0]
    expect(result.types).toEqual(['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'])
    expect(JSON.stringify(result)).not.toContain('answer')
  })
  it('lists sets by latest update, including question edits', async () => {
    const first = (await request('', 'POST', { title: 'First' })).data
    const second = (await request('', 'POST', { title: 'Second' })).data
    await request(`/${first.id}/questions`, 'POST', tf)
    const sets = (await request()).data.sets
    expect(sets.map((set: { id: string }) => set.id)).toEqual([first.id, second.id])
    expect(sets[0].questionCount).toBe(1)
    expect(sets[0]).not.toHaveProperty('questions')
  })
  it('accepts bodies above 16kb and returns Vietnamese JSON errors for invalid and oversized input', async () => {
    expect((await request('', 'POST', { title: 'A', questions: Array(100).fill({ ...tf, prompt: 'x'.repeat(400) }) })).status).toBe(201)
    const large = await request('', 'POST', { title: 'x'.repeat(2100000) })
    expect(large.status).toBe(413); expect(large.data.error).toBeTypeOf('string')
    expect((await request('', 'POST', { title: '' })).status).toBe(400)
    const malformed = await fetch(base + '/sets', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-host-session': 'host-a' }, body: '{' })
    expect(malformed.status).toBe(400); expect(await malformed.json()).toHaveProperty('error')
  })
  it('mounts before the game parser while preserving its 16kb limit and JSON error handling', async () => {
    const outer = express(), http = createServer(outer), game = createDuckGame(http)
    outer.use(game.app)
    const create = vi.spyOn(prismaQuizStore, 'createSet').mockImplementation((ownerId, input) => store.createSet(ownerId, input))
    try {
      await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
      const url = `http://127.0.0.1:${(http.address() as { port: number }).port}/api/duck-race`
      const headers = { 'Content-Type': 'application/json', 'x-host-session': 'host-a' }
      const body = JSON.stringify({ title: 'A', questions: Array(100).fill({ ...tf, prompt: 'x'.repeat(400) }) })
      const accepted = await fetch(url + '/quiz-sets', { method: 'POST', headers, body })
      expect(accepted.status).toBe(201)
      expect((await accepted.json()).questions).toHaveLength(100)
      const oldLimit = await fetch(url + '/rooms', { method: 'POST', headers, body })
      expect(oldLimit.status).toBe(413); expect(await oldLimit.json()).toHaveProperty('error')
      const tooLarge = await fetch(url + '/quiz-sets', { method: 'POST', headers, body: JSON.stringify({ title: 'x'.repeat(2100000) }) })
      expect(tooLarge.status).toBe(413); expect(await tooLarge.json()).toHaveProperty('error')
    } finally {
      create.mockRestore()
      game.stop()
      await new Promise<void>(resolve => game.io.close(() => http.close(() => resolve())))
    }
  })
})

describe('quiz AI routes', () => {
  const payload = { fileName: 'facts.txt', data: Buffer.from('Facts').toString('base64'), types: ['TRUE_FALSE'], count: 1 }
  it('reports disabled status and refuses generation', async () => {
    expect((await request('/ai/status')).data).toEqual({ enabled: false, model: 'fake', maxCount: 40, dailyLimit: 10 })
    const set = (await request('', 'POST', { title: 'AI' })).data
    expect(await request(`/${set.id}/ai`, 'POST', payload)).toEqual({ status: 503, data: { error: 'Tính năng AI chưa được bật trên máy chủ.' } })
  })
  it('appends generated drafts and reports shortfall', async () => {
    ai.enabled = true
    const set = (await request('', 'POST', { title: 'AI', questions: [tf] })).data
    const result = await request(`/${set.id}/ai`, 'POST', { ...payload, count: 2 })
    expect(result.status).toBe(200)
    expect(result.data).toMatchObject({ added: 1, requested: 2, dropped: 0 })
    expect(result.data.set.questions).toHaveLength(2)
    expect((await request('/' + set.id)).data).toEqual(result.data.set)
    expect((await request(`/${set.id}/ai`, 'POST', payload, 'host-b')).status).toBe(404)
  })
  it('validates count, type, note, base64 and set capacity before generating', async () => {
    ai.enabled = true
    const set = (await request('', 'POST', { title: 'AI' })).data
    for (const invalid of [{ count: 0 }, { count: 41 }, { count: 1.5 }, { types: [] }, { types: ['OTHER'] }, { note: 'x'.repeat(301) }, { data: '@@@@' }]) expect((await request(`/${set.id}/ai`, 'POST', { ...payload, ...invalid })).status).toBe(400)
    const full = (await request('', 'POST', { title: 'Full', questions: Array(200).fill(tf) })).data
    expect((await request(`/${full.id}/ai`, 'POST', payload)).status).toBe(400)
    expect(ai.generate).not.toHaveBeenCalled()
  })
  it('allows ten attempts per host per local day', async () => {
    ai.enabled = true
    const set = (await request('', 'POST', { title: 'AI' })).data
    for (let i = 0; i < 10; i++) expect((await request(`/${set.id}/ai`, 'POST', payload)).status).toBe(200)
    expect((await request(`/${set.id}/ai`, 'POST', payload)).status).toBe(429)
    const other = (await request('', 'POST', { title: 'Other' }, 'host-b')).data
    expect((await request(`/${other.id}/ai`, 'POST', payload, 'host-b')).status).toBe(200)
  })
  it('parses AI uploads over 2 MB and rejects decoded files above 10 MB', async () => {
    ai.enabled = true
    const set = (await request('', 'POST', { title: 'AI' })).data
    expect((await request(`/${set.id}/ai`, 'POST', { ...payload, fileName: 'a.pdf', data: Buffer.alloc(2 * 1024 * 1024).toString('base64') })).status).toBe(200)
    expect((await request(`/${set.id}/ai`, 'POST', { ...payload, fileName: 'a.pdf', data: Buffer.alloc(10 * 1024 * 1024 + 1).toString('base64') })).status).toBe(413)
  })
})
