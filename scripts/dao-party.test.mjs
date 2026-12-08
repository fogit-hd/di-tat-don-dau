// Dependency-free test runner; TypeScript is already a project dev dependency.
// Run: node scripts/dao-party.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx) } catch (error) {
      if (spec.startsWith('.')) for (const suffix of ['.ts', '.tsx']) { try { return next(spec + suffix, ctx) } catch {} }
      throw error
    }
  },
  load(url, ctx, next) {
    if (/\/frontend\/src\/.*\.tsx?$/.test(url)) return {
      format: 'module', shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    }
    return next(url, ctx)
  },
})
const storage = await import('../frontend/src/shared/party/storage.ts')
const { api, ApiError } = await import('../frontend/src/shared/http/client.ts')
const { IslandScene } = await import('../frontend/src/games/dao-dung-sai/IslandScene.tsx')
const { useCountdown } = await import('../frontend/src/shared/party/useCountdown.ts')
const memory = new Map()
globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
globalThis.window = { __APP_CONFIG__: { apiUrl: 'https://party.example.invalid' } }

test('rejoin keeps the same UUID after a lost join response, with separate room/game/host credentials', () => {
  const joinId = storage.getJoinId('dao-dung-sai', 's123456')
  assert.equal(storage.getJoinId('dao-dung-sai', 'S123456'), joinId)
  const session = { joinId, token: 'player-private', name: 'Nguyễn Hà' }
  storage.savePlayerSession('dao-dung-sai', 's123456', session)
  storage.saveHostToken('dao-dung-sai', 'S123456', 'host-private')
  assert.deepEqual(storage.loadPlayerSession('dao-dung-sai', 'S123456'), session)
  assert.equal(storage.loadHostToken('dao-dung-sai', 's123456'), 'host-private')
  assert.equal(storage.loadPlayerSession('another-game', 'S123456'), null)
  assert.equal(storage.loadPlayerSession('dao-dung-sai', 'S654321'), null)
})
test('malformed local storage is ignored and blocked storage still permits same-tab rejoin', () => {
  memory.set('party:dao-dung-sai:S111111:player', '{broken')
  assert.equal(storage.loadPlayerSession('dao-dung-sai', 'S111111'), null)
  memory.set('party:dao-dung-sai:S111111:player', JSON.stringify({ token: 42, name: 'An' }))
  assert.equal(storage.loadPlayerSession('dao-dung-sai', 'S111111'), null)
  const original = globalThis.localStorage
  try {
    globalThis.localStorage = { getItem() { throw Error('Blocked') }, setItem() { throw Error('Blocked') } }
    const joinId = storage.getJoinId('dao-dung-sai', 'S222222')
    assert.equal(storage.getJoinId('dao-dung-sai', 'S222222'), joinId)
    storage.savePlayerSession('dao-dung-sai', 'S222222', { token: 'local', joinId, name: 'Bình' })
    assert.equal(storage.loadPlayerSession('dao-dung-sai', 'S222222')?.name, 'Bình')
  } finally { globalThis.localStorage = original }
})
test('generic HTTP headers send party credentials and preserve existing callers and Vietnamese errors', async () => {
  const original = globalThis.fetch
  try {
    let request
    globalThis.fetch = async (url, opts) => { request = { url, ...opts }; return new Response('{"ok":true}', { status: 200 }) }
    await api('/api/dao-dung-sai/rooms/S123456/action', { headers: { 'x-party-token': 'party-private' }, body: { type: 'answer', round: 1, choice: false } })
    assert.equal(request.headers['x-party-token'], 'party-private')
    assert.equal(request.headers['x-player-token'], undefined)
    assert.deepEqual(JSON.parse(request.body), { type: 'answer', round: 1, choice: false })
    await api('/old-api', { hostToken: 'host', playerToken: 'player', hostSession: 'google' })
    assert.equal(request.headers['x-host-token'], 'host')
    assert.equal(request.headers['x-player-token'], 'player')
    assert.equal(request.headers['x-host-session'], 'google')
    globalThis.fetch = async () => new Response('{"error":"Câu hỏi đã thay đổi."}', { status: 409 })
    await assert.rejects(api('/api/error'), error => error instanceof ApiError && error.status === 409 && error.message === 'Câu hỏi đã thay đổi.')
    globalThis.fetch = async () => { throw Error('Offline') }
    await assert.rejects(api('/api/error'), /Không kết nối được máy chủ/)
  } finally { globalThis.fetch = original }
})
test('readable but full storage keeps newly joined player and host credentials in the current tab', () => {
  const original = globalThis.localStorage
  try {
    globalThis.localStorage = { getItem: () => null, setItem() { throw Error('QuotaExceededError') } }
    const joinId = storage.getJoinId('dao-dung-sai', 'S333333')
    assert.equal(storage.getJoinId('dao-dung-sai', 'S333333'), joinId)
    storage.savePlayerSession('dao-dung-sai', 'S333333', { token: 'player-quota', joinId, name: 'Hà' })
    storage.saveHostToken('dao-dung-sai', 'S333333', 'host-quota')
    assert.equal(storage.loadPlayerSession('dao-dung-sai', 'S333333')?.token, 'player-quota')
    assert.equal(storage.loadHostToken('dao-dung-sai', 'S333333'), 'host-quota')
  } finally { globalThis.localStorage = original }
})
function fixture(count, state = 'island', phase = 'question', choice = true) {
  return { phase, round: 1, totalRounds: 12, paused: false, deadline: 1000, remainingMs: null, answeredCount: count, aliveCount: state === 'island' ? count : 0, seaCount: state === 'sea' ? count : 0,
    positions: Array.from({ length: count }, (_, i) => ({ id: `p${i}`, state, choice, score: 0 })) }
}
const render = game => renderToStaticMarkup(React.createElement(IslandScene, { game, players: game.positions.map(p => ({ id: p.id, name: `Bạn ${p.id}`, connected: true })) }))
test('countdown corrects clocks ahead and behind, freezes remaining time while paused, and clamps expiry', () => {
  const original = Date.now
  function Probe({ deadline, offset, remaining }) { return String(useCountdown(deadline, offset, remaining)) }
  const seconds = (deadline, offset, remaining = null) => renderToStaticMarkup(React.createElement(Probe, { deadline, offset, remaining }))
  try {
    Date.now = () => 10000
    assert.equal(seconds(18000, 5000), '3')
    assert.equal(seconds(8000, -5000), '3')
    assert.equal(seconds(9000, 0), '0')
    assert.equal(seconds(null, 5000, 2250), '3')
    assert.equal(seconds(null, -5000, 0), '0')
  } finally { Date.now = original }
})
test('question scene never exposes a choice even if supplied, and every count through 50 fits without overlapping token bodies', () => {
  for (let count = 1; count <= 50; count++) {
    const markup = render(fixture(count))
    assert.equal(markup, render(fixture(count, 'island', 'question', false)))
    const spots = [...markup.matchAll(/class="dao-token-position" style="transform:translate\(([\d.]+)px, ([\d.]+)px\)"/g)].map(m => [Number(m[1]), Number(m[2])])
    assert.equal(spots.length, count)
    const radius = count > 30 ? 9 : count > 12 ? 12 : 16
    for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) assert.ok(Math.hypot(spots[a][0] - spots[b][0], spots[a][1] - spots[b][1]) >= radius * 2, `Overlap at ${count} players`)
    assert.ok(spots.every(([x,y]) => x > 465 && x < 815 && y > 505 && y < 610))
  }
})
test('reveal uses the chosen island, missing answers stay central before falling, and sea players receive buoys', () => {
  const left = render(fixture(1, 'island', 'reveal', true)), right = render(fixture(1, 'island', 'reveal', false))
  assert.match(left, /translate\(250px, 463px\)/)
  assert.match(right, /translate\(1030px, 463px\)/)
  const missing = fixture(1, 'sea', 'reveal'); delete missing.positions[0].choice; missing.positions[0].justFell = true
  assert.match(render(missing), /translate\(640px, 559px\)/)
  const sea = render(fixture(50, 'sea'))
  assert.equal((sea.match(/class="dao-bob /g) || []).length, 50)
  assert.equal((sea.match(/stroke="#f47935"/g) || []).length, 50)
})
