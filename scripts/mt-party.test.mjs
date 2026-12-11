import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { registerHooks } from 'node:module'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

registerHooks({
  resolve(spec, ctx, next) { try { return next(spec, ctx) } catch (error) { if (spec.startsWith('.')) for (const suffix of ['.ts', '.tsx']) { try { return next(spec + suffix, ctx) } catch {} } throw error } },
  load(url, ctx, next) { if (/\/frontend\/src\/.*\.tsx?$/.test(url)) return { format: 'module', shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText }; return next(url, ctx) },
})
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
test('lazy routes, title, proxy, hub and isolated DEV-only preview', () => {
  const app = read('frontend/src/App.tsx')
  for (const path of ['', '/host/:code', '/join/:code', '/play/:code', '/preview/host']) assert.ok(app.includes(`path="/mat-thu${path}"`), path)
  for (const name of ['Landing', 'Host', 'Join', 'Play']) assert.match(app, new RegExp(`const Mt${name} = lazy`))
  assert.match(app, /const MtHostPreview = import.meta.env.DEV \? lazy/)
  assert.match(app, /pathname.startsWith\('\/mat-thu'\) \? 'Mật Thư'/)
  assert.ok(read('frontend/vite.config.ts').includes("'mat-thu'")); assert.match(read('frontend/vite.config.ts'), /ws: true, changeOrigin: true/)
  assert.match((read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx')), /to="\/mat-thu"/)
  for (const file of readdirSync(new URL('../frontend/src/games/mat-thu/', import.meta.url))) if (/\.(tsx?|css)$/.test(file)) {
    const source = read(`frontend/src/games/mat-thu/${file}`)
    assert.doesNotMatch(source, /(?:from|import)[^\n]*(?:phien-cho|chiem-dat|that-hay-bia|dao-dung-sai|duck-race|di-tat-don-dau|backend\/)/)
    if (!['MtHostPreview.tsx', 'host-fixture.ts'].includes(file)) assert.doesNotMatch(source, /from ['"].*host-fixture/)
    assert.doesNotMatch(source, /Georgia/)
  }
  assert.match(read('frontend/src/games/mat-thu/mt.css'), /prefers-reduced-motion/)
})
test('cipher labels and chest states', async () => {
  const c = await import('../frontend/src/games/mat-thu/cipher.ts')
  assert.equal(c.keyLabel('sun'), 'Mặt trời'); assert.equal(c.keyLabel('purple'), 'Tím')
  assert.equal(c.chestState({ submitted: true }, 'solve'), 'sent'); assert.equal(c.chestState({ backup: true }, 'solve'), 'backup'); assert.equal(c.chestState({}, 'solve'), 'solving')
  assert.equal(c.chestState({ result: { correct: true, golden: true } }, 'reveal'), 'golden'); assert.equal(c.chestState({ result: { correct: false, golden: false } }, 'reveal'), 'locked')
  assert.equal(c.CIPHER_LABEL.reversed, 'Thư đọc ngược')
})
test('host phases render chests, board and podium without leaking the question during solve', async () => {
  const { hostFixture } = await import('../frontend/src/games/mat-thu/host-fixture.ts')
  const { MtHostScene, MtHostFinished } = await import('../frontend/src/games/mat-thu/MtHostScene.tsx')
  for (const phase of ['countdown', 'brief', 'solve', 'reveal', 'finished']) for (const n of [3, 30, 50]) {
    const { game, players } = hostFixture(new URLSearchParams({ phase, n: String(n) }))
    const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(phase === 'finished' ? MtHostFinished : MtHostScene, { game, players, seconds: 11, code: 'TEST', onPause() {}, onEnd() {}, onNewRoom() {} })))
    if (phase === 'finished') { assert.match(markup, /Đội giải mật thư giỏi nhất/); assert.match(markup, /rương vàng/); assert.match(markup, /Chơi ván mới/); continue }
    assert.match(markup, /Bảng đội/); assert.match(markup, /Kết thúc sớm/)
    if (phase === 'solve') { assert.equal((markup.match(/mt-team-chest/g) || []).length, game.teams.length); assert.doesNotMatch(markup, /Đáp án đúng/); assert.match(markup, /Đã gửi khoá/) }
    if (phase === 'reveal') { assert.match(markup, /Đáp án đúng/); if (game.teams.length >= 5) { assert.match(markup, /Rương vàng!/); assert.match(markup, /Khoá chặt/) } }
    if (phase === 'brief') assert.match(markup, /Thư đọc ngược/)
  }
  assert.equal(hostFixture(new URLSearchParams('n=1000')).players.length, 50)
})
test('phone shows only own piece, two-step unlock and backup confirmation', async () => {
  const c = await import('../frontend/src/games/mat-thu/MtPlayerControls.tsx')
  const roles = [{ id: 'a', name: 'Lan', role: 'reader', keyholder: false, symbols: [] }, { id: 'b', name: 'Minh', role: 'holder', keyholder: true, symbols: ['sun', 'star'] }]
  const reader = renderToStaticMarkup(React.createElement(c.SecretPieces, { game: { cipher: 'swapped', prompt: 'Câu hỏi bí mật', colorMap: [{ symbol: 'sun', color: 'red' }] } }))
  assert.match(reader, /Câu hỏi bí mật/); assert.match(reader, /Bảng đổi màu/); assert.match(reader, /Đỏ/)
  const holder = renderToStaticMarkup(React.createElement(c.SecretPieces, { game: { cipher: 'reversed', fragments: [{ symbol: 'moon', text: 'nặng nghiệp Công' }] } }))
  assert.match(holder, /Trăng · đọc ngược/); assert.match(holder, /nặng nghiệp Công/); assert.doesNotMatch(holder, /Câu hỏi trong mật thư/)
  assert.match(renderToStaticMarkup(React.createElement(c.TeamRoster, { game: { roles }, meId: 'b' })), /Minh \(bạn\)/)
  const pad = renderToStaticMarkup(React.createElement(c.KeyPad, { game: { isKeyholder: true, keys: ['sun', 'moon', 'star', 'flower'], backupAvailable: true }, disabled: false, onUnlock() {}, onBackup() {} }))
  assert.equal((pad.match(/class="mt-key /g) || []).length, 4); assert.match(pad, /Chọn một khoá/); assert.match(pad, /disabled=""[^>]*>Chọn một khoá|Chọn một khoá/); assert.match(pad, /Xin mảnh dự phòng…/)
  assert.match(renderToStaticMarkup(React.createElement(c.KeyPad, { game: { isKeyholder: true, keys: ['sun'] }, backupOpen: true, disabled: false, onUnlock() {}, onBackup() {} })), /Xin mảnh dự phòng…/)
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(c.KeyPad, { game: { isKeyholder: true, keys: ['sun'] }, disabled: false, onUnlock() {}, onBackup() {} })), /dự phòng/)
  assert.equal(renderToStaticMarkup(React.createElement(c.KeyPad, { game: { isKeyholder: false, keys: ['sun'] }, disabled: false, onUnlock() {}, onBackup() {} })), '')
  assert.match(renderToStaticMarkup(React.createElement(c.KeyPad, { game: { isKeyholder: true, keys: ['sun'], submitted: true, myKey: 'sun' }, disabled: false, onUnlock() {}, onBackup() {} })), /Đã gửi khoá <strong>Mặt trời/)
  const q = { prompt: 'Câu', options: [{ id: 'a', text: 'Đúng' }] }
  assert.match(renderToStaticMarkup(React.createElement(c.RevealCard, { game: { question: q, correctOptionId: 'a', result: { correct: true, golden: true, points: 172 } } })), /Rương vàng! Đội bạn mở nhanh nhất/)
  assert.match(renderToStaticMarkup(React.createElement(c.RevealCard, { game: { question: q, correctOptionId: 'a', correctKey: 'star', result: { correct: false, golden: false, points: 0, key: 'sun' } } })), /Đội đã thử Mặt trời\. Khoá đúng là Sao\./)
})
