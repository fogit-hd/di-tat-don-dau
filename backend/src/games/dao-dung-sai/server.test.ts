import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { HttpError } from '../../shared/http-error'
vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createDaoDungSaiGame } from './server'

const app = express(), http = createServer(app), game = createDaoDungSaiGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/dao-dung-sai' + path, {
    method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { 'x-party-token': token } : {}), ...(host ? { 'x-host-session': host } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, data: await res.json() }
}
async function room() { return (await request('/rooms', {}, undefined, 'fixture-host')).data as { code: string; hostToken: string } }
beforeAll(async () => {
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(http.address() as { port: number }).port}`
  await game.start()
})
afterAll(async () => {
  game.stop(); game.io.disconnectSockets(true); game.io.engine.close()
  await new Promise<void>(resolve => http.close(() => resolve()))
})

describe('Đảo Đúng Sai HTTP', () => {
  it('requires Google identity and exposes public entry without credentials', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = await room(); expect(r.code).toMatch(/^S[0-9A-F]{6}$/)
    expect(r.hostToken).toHaveLength(48)
    const entry = await request(`/rooms/${r.code}/entry`)
    expect(entry.data).toEqual({ available: true, count: 0, capacity: 50, phase: 'lobby', title: 'Đảo Đúng Sai' })
    expect((await request('/rooms/SFFFFFFF/entry')).status).toBe(404)
    expect((await request('/rooms/D123456/entry')).status).toBe(404)
  })
  it('trims names, enforces unique case-insensitive names and validates input', async () => {
    const r = await room(), path = `/rooms/${r.code}`
    const p = await request(path + '/join', { name: '  THẢO  ', avatar: 'trau' })
    expect(p.status).toBe(200)
    expect((await request(path, undefined, p.data.token)).data.me.name).toBe('THẢO')
    expect((await request(path + '/join', { name: 'thảo' })).status).toBe(409)
    for (const body of [{ name: ' ' }, { name: 'x'.repeat(25) }, { name: 'An', joinId: 'bad' }]) expect((await request(path + '/join', body)).status).toBe(400)
    expect((await request(path, undefined, r.hostToken)).data.roster.players).toEqual([{ id: p.data.playerId, name: 'THẢO', connected: false, avatar: 'trau' }])
  })
  it('serializes joinId retries and never lets a different joinId claim an existing name', async () => {
    const r = await room(), path = `/rooms/${r.code}`, joinId = randomUUID()
    const results = await Promise.all(Array.from({ length: 6 }, () => request(path + '/join', { name: 'An', joinId })))
    expect(results.every(r => r.status === 200)).toBe(true)
    expect(new Set(results.map(r => r.data.token)).size).toBe(1)
    expect((await request(path + '/join', { name: 'AN', joinId: randomUUID() })).status).toBe(409)
    const retry = await request(path + '/join', { name: 'Tên khác', joinId })
    expect(retry.data).toEqual(results[0].data)
    expect((await request(path, undefined, r.hostToken)).data.roster.players).toHaveLength(1)
  })
  it('authorizes room-local actions and supports start/pause/resume/end and finished reconnects', async () => {
    const r = await room(), other = await room(), path = `/rooms/${r.code}`
    const joinId = randomUUID(), p = (await request(path + '/join', { name: 'Một', joinId })).data
    expect((await request(path + '/action', { type: 'start' }, r.hostToken)).status).toBe(409)
    await request(path + '/join', { name: 'Hai' })
    expect((await request(path)).status).toBe(403)
    expect((await request(path + '/action', { type: 'start' }, other.hostToken)).status).toBe(403)
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'answer', choice: 'yes' }, p.token)).status).toBe(400)
    expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
    expect((await request(path + '/entry')).data).toMatchObject({ available: true, phase: 'running' })
    const late = (await request(path + '/join', { name: 'Trễ' })).data
    expect((await request(path, undefined, late.token)).data.game.state).toBe('sea')
    for (const type of ['pause', 'resume', 'end']) expect((await request(path + '/action', { type }, r.hostToken)).status).toBe(200)
    expect((await request(path + '/entry')).data.available).toBe(false)
    expect((await request(path + '/join', { name: 'Mới' })).status).toBe(409)
    expect((await request(path + '/join', { name: 'Một', joinId })).data).toEqual(p)
    const view = (await request(path, undefined, p.token)).data
    expect(view.game.finalRank).toBe(1)
    expect(view.roster).toBeUndefined()
    expect(JSON.stringify(view)).not.toContain(p.token)
  })
  it('caps simultaneous joins at fifty and still permits idempotent retries in a full room', async () => {
    const r = await room(), path = `/rooms/${r.code}`, joinId = randomUUID()
    const first = await request(path + '/join', { name: 'Đầu', joinId })
    const joins = await Promise.all(Array.from({ length: 52 }, (_, i) => request(path + '/join', { name: `Bạn ${i}` })))
    expect(joins.filter(r => r.status === 200)).toHaveLength(49)
    expect(joins.filter(r => r.status === 409)).toHaveLength(3)
    expect((await request(path + '/entry')).data).toMatchObject({ available: false, count: 50 })
    expect((await request(path + '/join', { name: 'Đầu', joinId })).data).toEqual(first.data)
  })
  it('returns Vietnamese validation errors for malformed JSON and oversized bodies', async () => {
    for (const [body, status] of [['{', 400], [JSON.stringify({ padding: 'x'.repeat(20000) }), 413]] as const) {
      const response = await fetch(base + '/api/dao-dung-sai/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body })
      expect(response.status).toBe(status); expect((await response.json()).error).toMatch(/Dữ liệu/)
    }
  })
})
