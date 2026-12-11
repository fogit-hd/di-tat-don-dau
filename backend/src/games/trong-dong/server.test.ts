import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../shared/http-error'

vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createTrongDongGame } from './server'

const app = express(), http = createServer(app), game = createTrongDongGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/trong-dong' + path, {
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

describe('Trống Đồng HTTP', () => {
  it('requires host authentication and strict actions', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
    expect(r.code).toMatch(/^T[0-9A-F]{6}$/)
    expect((await request(path + '/entry')).data).toMatchObject({ phase: 'lobby', title: 'Trống Đồng', capacity: 50 })
    const p = (await request(path + '/join', { name: 'An' })).data
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'taps', kind: 'play', section: 1, start: 0, taps: [], points: 999 }, p.token)).status).toBe(400)
  })
  it('scores a submitted take on the server', async () => {
    let now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
      const players = []
      for (const name of ['Một', 'Hai', 'Ba']) players.push((await request(path + '/join', { name })).data)
      expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
      now += 3100
      const listen = (await request(path, undefined, players[0].token)).data.game
      expect(listen.phase).toBe('listen'); expect(listen.pattern.scored).toBe(false)
      const len = 26 * listen.pattern.slotMs
      now = listen.pattern.startAt + len + 10
      const play = (await request(path, undefined, players[0].token)).data.game
      expect(play.phase).toBe('play')
      const { startAt, slotMs, leadSlots, notes } = play.pattern
      const taps = notes.map((n: { slot: number; pad: string }) => [startAt + (leadSlots + n.slot) * slotMs, n.pad])
      now = startAt + len + 300
      expect((await request(path + '/action', { type: 'taps', kind: 'play', section: 1, start: startAt, taps }, players[0].token)).status).toBe(200)
      const mine = (await request(path, undefined, players[0].token)).data.game
      expect(mine.played).toBe(true); expect(mine.score).toBeGreaterThan(0)
      now += 2000
      const tally = (await request(path, undefined, r.hostToken)).data.game
      expect(tally.phase).toBe('tally'); expect(tally.top[0].perfect).toBe(notes.length)
    } finally { clock.mockRestore() }
  })
})
