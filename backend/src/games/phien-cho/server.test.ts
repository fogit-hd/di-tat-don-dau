import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../shared/http-error'

vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createPhienChoGame } from './server'

const app = express(), http = createServer(app), game = createPhienChoGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/phien-cho' + path, {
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

describe('Phiên Chợ HTTP', () => {
  it('requires host authentication and protects views and actions', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
    expect(r.code).toMatch(/^P[0-9A-F]{6}$/); expect(r.hostToken).toHaveLength(48)
    expect((await request(path + '/entry')).data).toMatchObject({ phase: 'lobby', title: 'Phiên Chợ Tri Thức', capacity: 50 })
    expect((await request(path)).status).toBe(403)
    expect((await request(path + '/action', { type: 'start' }, r.hostToken)).status).toBe(409)
    const p = (await request(path + '/join', { name: 'An' })).data
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'bid', round: 1, amount: 100, wallet: 999 }, p.token)).status).toBe(400)
  })
  it('runs sealed bidding, protects answers, defers late joins and refunds interrupted payments', async () => {
    let now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
      const players = []
      for (const name of ['Một', 'Hai', 'Ba']) players.push((await request(path + '/join', { name })).data)
      expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
      expect((await request(path + '/entry')).data.phase).toBe('running')
      now += 3000
      expect((await request(path, undefined, r.hostToken)).data.game).toMatchObject({ phase: 'show', round: 1, activeCount: 3, slots: 1 })
      now += 4000
      for (const amount of [-10, 1001, 15, 1.5]) expect((await request(path + '/action', { type: 'bid', round: 1, amount }, players[0].token)).status).toBe(422)
      expect((await request(path + '/action', { type: 'bid', round: 2, amount: 100 }, players[0].token)).status).toBe(409)
      expect((await request(path + '/action', { type: 'bid', round: 1, amount: 100 }, players[0].token)).status).toBe(200)
      const host = (await request(path, undefined, r.hostToken)).data
      expect(host.roster.players).toHaveLength(3); expect(host.game.bidCount).toBe(1)
      expect(host.game).not.toHaveProperty('buyers'); expect(JSON.stringify(host.game)).not.toContain('amount')
      const own = (await request(path, undefined, players[0].token)).data
      expect(own.game.myBid).toBe(100); expect(own.roster).toBeUndefined(); expect(JSON.stringify(own)).not.toContain(r.hostToken)
      expect((await request(path, undefined, players[1].token)).data.game).not.toHaveProperty('myBid')
      const late = (await request(path + '/join', { name: 'Trễ' })).data
      expect((await request(path, undefined, late.token)).data.game).toMatchObject({ active: false, wallet: 1000 })
      for (const p of players.slice(1)) await request(path + '/action', { type: 'bid', round: 1, amount: 0 }, p.token)
      const opening = (await request(path, undefined, players[0].token)).data.game
      expect(opening).toMatchObject({ phase: 'question', wallet: 900, bought: true, paid: 100, cutoff: 100 })
      expect((await request(path + '/action', { type: 'answer', round: 1, optionId: opening.question.options[0].id }, players[0].token)).status).toBe(200)
      for (const token of [r.hostToken, players[0].token, players[1].token]) {
        const v = (await request(path, undefined, token)).data.game
        expect(v).not.toHaveProperty('correctOptionId'); expect(v).not.toHaveProperty('explanation'); expect(v).not.toHaveProperty('lastResult')
      }
      expect((await request(path + '/action', { type: 'end' }, r.hostToken)).status).toBe(200)
      expect((await request(path, undefined, players[0].token)).data.game).toMatchObject({ phase: 'finished', wallet: 1000, finalRank: 1 })
      expect((await request(path + '/join', { name: 'Quá trễ' })).status).toBe(409)
    } finally { clock.mockRestore() }
  })
})
