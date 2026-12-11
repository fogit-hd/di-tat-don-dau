import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../shared/http-error'

vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createThatHayBiaGame } from './server'

const app = express(), http = createServer(app), game = createThatHayBiaGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/that-hay-bia' + path, {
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

describe('Thật hay Bịa HTTP', () => {
  it('requires a host account and keeps rooms and actions credential protected', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = (await request('/rooms', {}, undefined, 'fixture-host')).data
    expect(r.code).toMatch(/^B[0-9A-F]{6}$/)
    expect(r.hostToken).toHaveLength(48)
    const path = `/rooms/${r.code}`
    expect((await request(path + '/entry')).data).toMatchObject({ phase: 'lobby', title: 'Thật hay Bịa', capacity: 50 })
    expect((await request(path)).status).toBe(403)
    expect((await request(path + '/action', { type: 'start' }, r.hostToken)).status).toBe(409)
    const p = (await request(path + '/join', { name: 'An' })).data
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'bluff', round: 1, text: ' ' }, p.token)).status).toBe(400)
  })
  it('starts with three players, accepts a private bluff and reads isolated host/player views', async () => {
    let now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
      const players = []
      for (const name of ['Một', 'Hai', 'Ba']) players.push((await request(path + '/join', { name })).data)
      expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
      expect((await request(path + '/entry')).data.phase).toBe('running')
      now += 3000
      expect((await request(path + '/action', { type: 'bluff', round: 1, text: ' Bịa riêng của tôi ' }, players[0].token)).status).toBe(200)
      const host = (await request(path, undefined, r.hostToken)).data
      expect(host.roster.players).toHaveLength(3)
      expect(host.game).toMatchObject({ phase: 'write', round: 1, submittedCount: 1, voterCount: 3 })
      expect(JSON.stringify(host)).not.toContain('Bịa riêng của tôi')
      const own = (await request(path, undefined, players[0].token)).data
      expect(own.game.myBluff).toBe('Bịa riêng của tôi'); expect(own.roster).toBeUndefined()
      expect(JSON.stringify(own)).not.toContain(r.hostToken)
      const other = (await request(path, undefined, players[1].token)).data
      expect(other.game.myBluff).toBeUndefined(); expect(JSON.stringify(other)).not.toContain('Bịa riêng của tôi')
      now += 40000
      const voting = (await request(path, undefined, r.hostToken)).data.game
      expect(voting.phase).toBe('vote')
      expect(voting.cards.every((c: object) => !('isTruth' in c) && !('authorIds' in c))).toBe(true)
      expect((await request(path + '/action', { type: 'end' }, r.hostToken)).status).toBe(200)
      expect((await request(path, undefined, players[0].token)).data.game.finalRank).toBeDefined()
    } finally { clock.mockRestore() }
  })
})
