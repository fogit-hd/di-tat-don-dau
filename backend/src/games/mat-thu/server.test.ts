import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../shared/http-error'

vi.mock('../../shared/auth', () => ({ requireHostUser: vi.fn(async (token: string) => {
  if (token !== 'fixture-host') throw new HttpError(401, 'Hãy đăng nhập Google để tạo phòng.')
  return { id: 'host' }
}) }))
import { createMatThuGame } from './server'

const app = express(), http = createServer(app), game = createMatThuGame(http)
app.use(game.app)
let base = ''
async function request(path: string, body?: unknown, token?: string, host?: string) {
  const res = await fetch(base + '/api/mat-thu' + path, {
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

describe('Mật Thư HTTP', () => {
  it('requires host authentication and validates actions', async () => {
    expect((await request('/rooms', {})).status).toBe(401)
    const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
    expect(r.code).toMatch(/^M[0-9A-F]{6}$/)
    expect((await request(path + '/entry')).data).toMatchObject({ phase: 'lobby', title: 'Mật Thư', capacity: 50 })
    const p = (await request(path + '/join', { name: 'An' })).data
    expect((await request(path + '/action', { type: 'start' }, p.token)).status).toBe(403)
    expect((await request(path + '/action', { type: 'unlock', round: 1, key: 'sun', correct: true }, p.token)).status).toBe(400)
  })
  it('gives each phone only its own piece and opens the chest through the keyholder', async () => {
    let now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      const r = (await request('/rooms', {}, undefined, 'fixture-host')).data, path = `/rooms/${r.code}`
      const players = []
      for (const name of ['Một', 'Hai', 'Ba']) players.push((await request(path + '/join', { name })).data)
      expect((await request(path + '/action', { type: 'start' }, r.hostToken)).data).toEqual({ ok: true })
      now += 6000
      const views = await Promise.all(players.map(async p => (await request(path, undefined, p.token)).data.game))
      expect(views.every(v => v.phase === 'solve')).toBe(true)
      const reader = views.find(v => v.role === 'reader'), keyholder = players[views.findIndex(v => v.isKeyholder)]
      expect(reader.prompt).toBeTruthy(); expect(reader.fragments).toBeUndefined()
      expect(views.filter(v => v.role === 'holder').flatMap(v => v.fragments)).toHaveLength(4)
      const hostView = (await request(path, undefined, r.hostToken)).data.game
      expect(hostView.teams).toHaveLength(1); expect(JSON.stringify(hostView)).not.toContain(reader.prompt)
      const kv = views[views.findIndex(v => v.isKeyholder)]
      expect((await request(path + '/action', { type: 'unlock', round: 1, key: kv.keys[0] }, keyholder.token)).status).toBe(200)
      const done = (await request(path, undefined, keyholder.token)).data.game
      expect(done.phase).toBe('reveal'); expect(done.result.key).toBe(kv.keys[0]); expect(done.correctOptionId).toBeTruthy()
      expect((await request(path + '/action', { type: 'end' }, r.hostToken)).status).toBe(200)
      expect((await request(path, undefined, r.hostToken)).data.game.ranking).toHaveLength(1)
    } finally { clock.mockRestore() }
  })
})
