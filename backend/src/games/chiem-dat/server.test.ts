import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../shared/http-error'

vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createChiemDatGame } from './server'

const app = express(), http = createServer(app), game = createChiemDatGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/chiem-dat' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { 'x-party-token': token } : {}), ...(host ? { 'x-host-session': host } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, data: await res.json() }
}
beforeAll(async () => {
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(http.address() as { port: number }).port}`
  await game.start()
})
afterAll(async () => {
  vi.restoreAllMocks(); game.stop(); game.io.disconnectSockets(true); game.io.engine.close()
  await new Promise<void>(resolve => http.close(() => resolve()))
})

describe('Chiếm Đất HTTP', () => {
  it('requires a host account and protects room views and actions with credentials', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = (await request('/rooms', {}, undefined, 'fixture-host')).data
    expect(r.code).toMatch(/^C[0-9A-F]{6}$/); expect(r.hostToken).toHaveLength(48)
    const path = `/rooms/${r.code}`
    expect((await request(path + '/entry')).data).toMatchObject({ phase: 'lobby', title: 'Chiếm Đất', capacity: 50 })
    expect((await request(path)).status).toBe(403)
    expect((await request(path + '/action', { type: 'start' }, r.hostToken)).status).toBe(409)
    const p = (await request(path + '/join', { name: 'An' })).data
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'answer', round: 1, optionId: '', score: 999 }, p.token)).status).toBe(400)
  })
  it('starts with four players and keeps answers private while supporting late joins and finish', async () => {
    let now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
      const players = []
      for (const name of ['Một', 'Hai', 'Ba', 'Bốn']) players.push((await request(path + '/join', { name })).data)
      expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
      expect((await request(path + '/entry')).data.phase).toBe('running')
      now += 3000
      const opening = (await request(path, undefined, players[0].token)).data.game
      const optionId = opening.question.options[0].id
      expect((await request(path + '/action', { type: 'answer', round: 1, optionId }, players[0].token)).status).toBe(200)
      const host = (await request(path, undefined, r.hostToken)).data
      expect(host.roster.players).toHaveLength(4)
      expect(host.game).toMatchObject({ phase: 'question', round: 1, answeredCount: 1, playerCount: 4 })
      expect(host.game).not.toHaveProperty('correctOptionId'); expect(host.game).not.toHaveProperty('myAnswer')
      const own = (await request(path, undefined, players[0].token)).data
      expect(own.game.myAnswer).toBe(optionId); expect(own.roster).toBeUndefined()
      expect(JSON.stringify(own)).not.toContain(r.hostToken)
      const other = (await request(path, undefined, players[1].token)).data.game
      expect(other.myAnswer).toBeUndefined(); expect(other).not.toHaveProperty('correctOptionId')
      const late = (await request(path + '/join', { name: 'Trễ' })).data
      expect((await request(path, undefined, late.token)).data.game).toMatchObject({ active: false, team: { id: 'lua' } })
      expect((await request(path + '/action', { type: 'end' }, r.hostToken)).status).toBe(200)
      const final = (await request(path, undefined, players[0].token)).data.game
      expect(final).toMatchObject({ phase: 'finished', rank: expect.any(Number), teamRank: expect.any(Number) })
      expect((await request(path + '/join', { name: 'Quá trễ' })).status).toBe(409)
    } finally { clock.mockRestore() }
  })
})
