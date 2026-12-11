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
  for (const path of ['', '/host/:code', '/join/:code', '/play/:code', '/preview/host']) assert.ok(app.includes(`path="/trong-dong${path}"`), path)
  for (const name of ['Landing', 'Host', 'Join', 'Play']) assert.match(app, new RegExp(`const Td${name} = lazy`))
  assert.match(app, /const TdHostPreview = import.meta.env.DEV \? lazy/)
  assert.match(app, /pathname.startsWith\('\/trong-dong'\) \? 'Trống Đồng'/)
  assert.ok(read('frontend/vite.config.ts').includes("'trong-dong'")); assert.match(read('frontend/vite.config.ts'), /ws: true, changeOrigin: true/)
  assert.match((read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx')), /to="\/trong-dong"/)
  for (const file of readdirSync(new URL('../frontend/src/games/trong-dong/', import.meta.url))) if (/\.(tsx?|css)$/.test(file)) {
    const source = read(`frontend/src/games/trong-dong/${file}`)
    assert.doesNotMatch(source, /(?:from|import)[^\n]*(?:mat-thu|phien-cho|chiem-dat|that-hay-bia|dao-dung-sai|duck-race|di-tat-don-dau|backend\/)/)
    if (!['TdHostPreview.tsx', 'host-fixture.ts'].includes(file)) assert.doesNotMatch(source, /from ['"].*host-fixture/)
    assert.doesNotMatch(source, /Georgia/)
  }
  assert.match(read('frontend/src/games/trong-dong/td.css'), /prefers-reduced-motion/)
})
test('local judge mirrors server windows and count-in', async () => {
  const r = await import('../frontend/src/games/trong-dong/rhythm.ts')
  const p = { startAt: 0, slotMs: 300, leadSlots: 8, slots: 16, scored: true, notes: [{ slot: 0, pad: 't' }, { slot: 2, pad: 'c' }, { slot: 4, pad: 't' }] }
  assert.equal(r.noteTime(p, 2), 3000); assert.equal(r.takeEnd(p), 26 * 300)
  const used = new Set()
  assert.equal(r.judgeTap(p, 2450, 't', 0, used).hit, 'perfect')
  assert.equal(r.judgeTap(p, 3150, 'c', 0, used).hit, 'good')
  assert.equal(r.judgeTap(p, 3600, 'c', 0, used).hit, 'miss')
  assert.equal(r.judgeTap(p, 9000, 't', 0, used).hit, 'stray')
  assert.equal(r.judgeTap(p, 2600, 't', 200, new Set()).hit, 'perfect')
  assert.equal(r.countIn(p, 100), 1); assert.equal(r.countIn(p, 1900), 4); assert.equal(r.countIn(p, 2500), null)
  assert.equal(r.percent(0.734), '73%')
})
test('host phases render drum, meter, question and podium', async () => {
  const { hostFixture } = await import('../frontend/src/games/trong-dong/host-fixture.ts')
  const { TdHostScene, TdHostFinished } = await import('../frontend/src/games/trong-dong/TdHostScene.tsx')
  for (const phase of ['countdown', 'listen', 'play', 'grace', 'tally', 'question', 'answer', 'finished']) for (const n of [3, 50]) {
    const { game, players } = hostFixture(new URLSearchParams({ phase, n: String(n) }), 10000)
    const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(phase === 'finished' ? TdHostFinished : TdHostScene, { game, players, seconds: 11, code: 'TEST', onPause() {}, onEnd() {}, onNewRoom() {} })))
    if (phase === 'finished') { assert.match(markup, /Tay trống vàng/); assert.match(markup, /Chơi ván mới/); continue }
    assert.match(markup, /Bảng tay trống/); assert.match(markup, /Kết thúc sớm/)
    if (phase === 'play') { assert.match(markup, /Gõ thật!/); assert.match(markup, /Cắc: tang trống/) }
    if (phase === 'listen') assert.match(markup, /không tính điểm/)
    if (phase === 'tally') { assert.match(markup, /Hồn trống/); assert.match(markup, /Trống vang!/); assert.match(markup, /mục tiêu khó hơn/); assert.match(markup, /Trống thần ×1,5/) }
    if (phase === 'question') { assert.match(markup, /đoạn sau ×1,5/); assert.doesNotMatch(markup, /Đáp án đúng/) }
    if (phase === 'answer') { assert.match(markup, /Đáp án đúng/); assert.match(markup, /người · /) }
  }
  const low = hostFixture(new URLSearchParams({ phase: 'tally', soul: '0.5' }))
  assert.match(renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(TdHostScene, { game: low.game, players: low.players, seconds: 3, onPause() {}, onEnd() {} }))), /Chưa vang/)
})
test('phone pads, results and answers', async () => {
  const c = await import('../frontend/src/games/trong-dong/TdPlayerControls.tsx')
  const one = renderToStaticMarkup(React.createElement(c.DrumPads, { twoPads: false, disabled: false, onPad() {} }))
  assert.equal((one.match(/td-pad /g) || []).length, 1); assert.match(one, /Tùng/); assert.doesNotMatch(one, /Cắc/)
  assert.equal((renderToStaticMarkup(React.createElement(c.DrumPads, { twoPads: true, disabled: false, onPad() {} })).match(/td-pad /g) || []).length, 2)
  const result = renderToStaticMarkup(React.createElement(c.ResultCard, { game: { section: 2, result: { points: 900, bonus: 50, perfect: 7, good: 2, miss: 1, stray: 2, maxCombo: 6, notes: 10, boosted: true }, resonance: { ratio: .75, bonus: true, target: .7 } } }))
  assert.match(result, /\+950/); assert.match(result, /Trống thần ×1,5/); assert.match(result, /Gõ lạc 2 lần/); assert.match(result, /Trống vang!/)
  assert.match(renderToStaticMarkup(React.createElement(c.ResultCard, { game: { section: 2, result: null } })), /chưa gửi lượt gõ/)
  const q = { prompt: 'Câu?', options: [{ id: 'a', text: 'Một' }, { id: 'b', text: 'Hai' }] }
  assert.match(renderToStaticMarkup(React.createElement(c.QuestionPad, { game: { question: q, myAnswer: 'a' }, disabled: false, onAnswer() {} })), /Đã chọn/)
  assert.match(renderToStaticMarkup(React.createElement(c.AnswerCard, { game: { question: q, myAnswer: 'a', correctOptionId: 'a', answerPoints: 140 } })), /Đúng! \+140/)
  assert.match(renderToStaticMarkup(React.createElement(c.TakeFeedback, { feedback: { hit: 'perfect', combo: 5, n: 3 } })), /Chuẩn!.*chuỗi 5/)
})
