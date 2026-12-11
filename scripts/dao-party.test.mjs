// Dependency-free test runner; TypeScript is already a project dev dependency.
// Run: node scripts/dao-party.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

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
    const radius = count > 30 ? 11 : count > 12 ? 13 : 16
    for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) assert.ok(Math.hypot(spots[a][0] - spots[b][0], spots[a][1] - spots[b][1]) >= radius * 2, `Overlap at ${count} players`)
    assert.ok(spots.every(([x,y]) => x > 455 && x < 825 && y > 430 && y < 590))
  }
})
test('reveal uses the chosen island, missing answers stay central before falling, and sea players receive buoys', () => {
  const left = render(fixture(1, 'island', 'reveal', true)), right = render(fixture(1, 'island', 'reveal', false))
  assert.match(left, /translate\(250px, 480px\)/)
  assert.match(right, /translate\(1030px, 480px\)/)
  const missing = fixture(1, 'sea', 'reveal'); delete missing.positions[0].choice; missing.positions[0].justFell = true
  assert.match(render(missing), /translate\(640px, 510px\)/)
  const sea = render(fixture(50, 'sea'))
  assert.equal((sea.match(/class="dao-bob /g) || []).length, 50)
  assert.equal((sea.match(/stroke="#f47935"/g) || []).length, 50)
})

test('crowded land tokens stay in their ellipse, clear palm bases, and keep 22px bodies', async () => {
  const { layoutLandTokens, LAND_REGIONS } = await import('../frontend/src/games/dao-dung-sai/token-layout.ts')
  for (const region of ['middle', 'left', 'right']) for (let count = 1; count <= 50; count++) {
    const ids = Array.from({ length: count }, (_, i) => `player-${i}`), layout = layoutLandTokens(ids, region)
    const ellipse = LAND_REGIONS[region], spots = [...layout.values()]
    assert.equal(spots.length, count)
    for (const p of spots) {
      assert.ok(p.radius >= 11)
      assert.ok(((Math.abs(p.x - ellipse.x) + p.radius) / ellipse.rx) ** 2 + ((Math.abs(p.y - ellipse.y) + p.radius) / ellipse.ry) ** 2 <= 1, `${region}/${count} outside ellipse`)
      for (const palm of ellipse.palms) assert.ok(Math.hypot(p.x-palm.x, p.y-palm.y) >= p.radius+12, `${region}/${count} covers trunk`)
    }
    for (let a=0;a<spots.length;a++) for(let b=a+1;b<spots.length;b++) assert.ok(Math.hypot(spots[a].x-spots[b].x, spots[a].y-spots[b].y) >= spots[a].radius+spots[b].radius)
  }
})
test('sea layout is stable by id and spreads 50 buoys clear of land and the footer', async () => {
  const { layoutSeaTokens, LAND_REGIONS } = await import('../frontend/src/games/dao-dung-sai/token-layout.ts')
  for (const count of [2,12,30,31,50]) {
    const ids = Array.from({ length: count }, (_, i) => `sea-${i}`), layout = layoutSeaTokens(ids)
    assert.deepEqual(layout, layoutSeaTokens([...ids].reverse()))
    const spots = [...layout.values()]
    assert.ok(new Set(spots.map(p => p.row)).size >= 2)
    if(count === 50) assert.ok(new Set(spots.map(p => p.delay)).size > 20, 'Per-player bob phases must vary')
    for (const p of spots) {
      const clearance = p.radius + 8 + 4 // buoy stroke, jitter and bob envelope
      assert.ok(p.y+clearance < 656 && p.x-clearance > 0 && p.x+clearance < 1280)
      for (const e of Object.values(LAND_REGIONS)) assert.ok(((p.x-e.x)/(e.rx+clearance))**2+((p.y-e.y)/(e.ry+clearance))**2>1)
      for(const flag of [{left:87,right:179},{left:1111,right:1203}]) assert.ok(p.x+clearance<flag.left || p.x-clearance>flag.right || p.y+clearance<357 || p.y-clearance>441, 'Buoy covers flag')
    }
    for (let a=0;a<spots.length;a++) for(let b=a+1;b<spots.length;b++) assert.ok(Math.hypot(spots[a].x-spots[b].x, spots[a].y-spots[b].y) >= 38, `Buoys overlap at ${count}`)
  }
})

test('50 water tokens retain footer clearance at all three projector viewports', async () => {
  const { layoutSeaTokens } = await import('../frontend/src/games/dao-dung-sai/token-layout.ts')
  const spots = [...layoutSeaTokens(Array.from({length:50},(_,i)=>`projector-${i}`)).values()]
  for (const [width,height] of [[1280,720],[1366,768],[1920,1080]]) {
    const scale = Math.max(width/1280,height/720), left = (width-1280*scale)/2, top = (height-720*scale)/2
    for(const p of spots) {
      const r = (p.radius+12)*scale, x = left+p.x*scale, y = top+p.y*scale
      assert.ok(x-r>0 && x+r<width && y+r<height-64, `Clipped or covered buoy at ${width}x${height}`)
    }
  }
})

test('preview fixtures keep 50 players and the host reuses statement/reveal/footer and island podium views', async () => {
  const { hostFixture, previewPlayers } = await import('../frontend/src/games/dao-dung-sai/host-fixture.ts')
  const { DaoHostScene, DaoHostFinished } = await import('../frontend/src/games/dao-dung-sai/DaoHostScene.tsx')
  const props = { players:previewPlayers, seconds:8, onPause(){}, onEnd(){} }
  for (const phase of ['question','reveal','finished']) for (const sea of [0,25,50]) {
    const game = hostFixture(new URLSearchParams({phase,sea:String(sea),calm:'1'}))
    assert.equal(game.positions.length, 50); assert.equal(game.seaCount, sea)
    const markup = phase === 'finished'
      ? renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(DaoHostFinished, {...props,game,code:'TEST',onNewRoom(){}})))
      : renderToStaticMarkup(React.createElement(DaoHostScene,{...props,game}))
    if (phase === 'finished') {
      assert.match(markup,/Đảo hạng 1/); assert.match(markup,/Đảo hạng 2/); assert.match(markup,/Đảo hạng 3/)
      assert.equal((markup.match(/<li /g)||[]).length,7)
      assert.match(markup,/Chơi ván mới/)
    } else {
      assert.match(markup,/dao-host-copy/); assert.match(markup,/dao-host-footer/)
      assert.match(markup,/Tạm dừng/); assert.match(markup,/Kết thúc sớm/)
      if (phase==='reveal') assert.match(markup,/dao-calm-message/)
    }
  }
})
test('phone lobby hides pregame rank/round and selected answer has explicit screen-reader text', async () => {
  const { DaoPlayerStatus, DaoAnswerButton } = await import('../frontend/src/games/dao-dung-sai/DaoPlayerControls.tsx')
  const game = {...fixture(1),phase:'lobby',round:0,state:'island',revive:{used:false,progress:0},score:0,rank:1}
  const lobby = renderToStaticMarkup(React.createElement(DaoPlayerStatus,{game,name:'Ngọc Hà'}))
  assert.match(lobby,/Đang chờ/); assert.match(lobby,/Ngọc Hà/)
  assert.doesNotMatch(lobby,/Vòng|Hạng|Trên đảo|0 đ/)
  const chosen = renderToStaticMarkup(React.createElement(DaoAnswerButton,{choice:false,selected:false,disabled:false,onChoose(){}}))
  assert.match(chosen,/aria-pressed="true"/); assert.match(chosen,/class="dao-sr-only">Đã chọn/)
  const other = renderToStaticMarkup(React.createElement(DaoAnswerButton,{choice:true,selected:false,disabled:false,onChoose(){}}))
  assert.match(other,/aria-pressed="false"/); assert.doesNotMatch(other,/Đã chọn/)
})
test('host controls no longer receive absolute banner positioning and landing scene preserves both islands', () => {
  const css = readFileSync(new URL('../frontend/src/games/dao-dung-sai/dao.css',import.meta.url),'utf8')
  const controls = css.match(/\.dao-host-controls button\s*\{([^}]+)\}/)?.[1]
  assert.ok(controls); assert.match(controls,/position:\s*static/); assert.doesNotMatch(controls,/position:\s*absolute/)
  assert.doesNotMatch(css,/\.dao-host-controls button\s*,\s*\.dao-reveal-banner/)
  assert.match(css,/\.dao-host-footer\s*\{[^}]*height:\s*64px/)
  assert.match(renderToStaticMarkup(React.createElement(IslandScene,{fit:'contain'})),/preserveAspectRatio="xMidYMid meet"/)
})
