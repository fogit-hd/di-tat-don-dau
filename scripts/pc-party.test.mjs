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
  for (const path of ['', '/host/:code', '/join/:code', '/play/:code', '/preview/host']) assert.ok(app.includes(`path="/phien-cho${path}"`), path)
  for (const name of ['Landing', 'Host', 'Join', 'Play']) assert.match(app, new RegExp(`const Pc${name} = lazy`))
  assert.match(app, /const PcHostPreview = import.meta.env.DEV \? lazy/)
  assert.match(app, /import.meta.env.DEV && PcHostPreview && <Route/)
  assert.match(app, /pathname.startsWith\('\/phien-cho'\) \? 'Phiên Chợ Tri Thức'/)
  assert.ok(read('frontend/vite.config.ts').includes("'phien-cho'")); assert.match(read('frontend/vite.config.ts'), /ws: true, changeOrigin: true/)
  const hub = (read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx'))
  assert.match(hub, /to="\/phien-cho"/); assert.match(hub, /Trả giá kín để mua câu hỏi, đúng thì lãi to/)
  for (const file of readdirSync(new URL('../frontend/src/games/phien-cho/', import.meta.url))) if (/\.(tsx?|css)$/.test(file)) {
    const source = read(`frontend/src/games/phien-cho/${file}`)
    assert.doesNotMatch(source, /(?:from|import)[^\n]*(?:chiem-dat|that-hay-bia|dao-dung-sai|duck-race|di-tat-don-dau|backend\/)/)
    if (!['PcHostPreview.tsx', 'host-fixture.ts'].includes(file)) assert.doesNotMatch(source, /from ['"].*host-fixture/)
    assert.doesNotMatch(source, /Georgia/)
  }
  assert.match(read('frontend/src/games/phien-cho/pc.css'), /prefers-reduced-motion/)
})
test('coin, multiplier, profit hint and quick-bid helpers', async () => {
  const m = await import('../frontend/src/games/phien-cho/market.ts')
  assert.equal(m.formatCoins(2340), '2.340 xu'); assert.equal(m.formatCoins(90), '90 xu'); assert.equal(m.formatCoins(-1500), '−1.500 xu')
  assert.equal(m.signedCoins(450), '+450 xu'); assert.equal(m.signedCoins(-300), '−300 xu')
  assert.equal(m.multiplierLabel(2.5), '×2,5'); assert.equal(m.multiplierLabel(1.5), '×1,5')
  assert.deepEqual(m.profitHint(90, 2.5), { gain: 130, loss: 90 }); assert.deepEqual(m.profitHint(90, 1.5), { gain: 40, loss: 90 })
  assert.equal(m.clampBid(257, 500), 250); assert.equal(m.clampBid(900, 500), 500); assert.equal(m.clampBid(-5, 500), 0); assert.equal(m.clampBid(NaN, 500), 0); assert.equal(m.clampBid(200, 125), 120)
  assert.deepEqual(m.quickBids(500).map(q => q.value), [0, 100, 200, 300, 500])
  assert.deepEqual(m.quickBids(150).map(q => q.value), [0, 100, 150, 150, 150])
  assert.equal(m.quickBids(500).at(-1).label, 'Tối đa')
})
test('fixture phases render host stage, sealed bids, buyers, results and podium', async () => {
  const { hostFixture } = await import('../frontend/src/games/phien-cho/host-fixture.ts')
  const { PcHostScene, PcHostFinished } = await import('../frontend/src/games/phien-cho/PcHostScene.tsx')
  for (const phase of ['countdown', 'show', 'bid', 'question', 'settle', 'finished']) for (const n of [3, 30, 50]) {
    const { game, players } = hostFixture(new URLSearchParams({ phase, n: String(n) }))
    assert.equal(players.length, n)
    const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(phase === 'finished' ? PcHostFinished : PcHostScene, { game, players, seconds: 11, code: 'TEST', onPause() {}, onEnd() {}, onNewRoom() {} })))
    if (phase === 'finished') { assert.match(markup, /Nhà buôn giỏi nhất chợ/); assert.match(markup, /Lãi đậm nhất/); assert.match(markup, /Chơi ván mới/); assert.equal((markup.match(/<li>/g) || []).length, Math.max(0, Math.min(n, 10) - 3)); continue }
    assert.match(markup, /Nhà buôn giàu nhất/); assert.match(markup, /Tạm dừng/); assert.match(markup, /Kết thúc sớm/)
    if (phase === 'bid') { assert.ok(markup.includes(`Đã trả giá ${game.bidCount}/${game.activeCount} · ${game.slots} chỗ`)); assert.match(markup, /×2,5/); assert.doesNotMatch(markup, /Người mua sạp/) }
    if (phase === 'question') { assert.match(markup, /Người mua sạp/); assert.match(markup, /Giá thấp nhất mua được/); assert.doesNotMatch(markup, /Đáp án đúng/); if (game.buyers.length > 8) assert.match(markup, new RegExp(`và ${game.buyers.length - 8} người khác`)) }
    if (phase === 'settle') { assert.match(markup, /Đáp án đúng/); assert.match(markup, /người không mua đã đúng \(\+50 xu\)/); assert.match(markup, /✓/) }
  }
  assert.equal(hostFixture(new URLSearchParams()).players.length, 30)
  assert.equal(hostFixture(new URLSearchParams('n=1000')).players.length, 50)
  assert.equal(hostFixture(new URLSearchParams('n=nope')).players.length, 30)
})
test('phone bid controls, purchase notes, answer lock and results follow server views', async () => {
  const c = await import('../frontend/src/games/phien-cho/PcPlayerControls.tsx')
  const lot = { topic: 'x', topicLabel: 'Đi tắt đón đầu', difficulty: 'Khó', multiplier: 2.5 }
  const bid = renderToStaticMarkup(React.createElement(c.PcBidControls, { game: { lot, maxBid: 500, wallet: 1000, myBid: 200 }, disabled: false, sending: false, onBid() {} }))
  assert.match(bid, /max="500"/); assert.match(bid, /Chốt giá 200 xu/); assert.match(bid, /Đúng: \+300 xu/); assert.match(bid, /Sai: −200 xu/); assert.match(bid, /Đã chốt 200 xu/); assert.match(bid, /Trần giá mỗi phiên: 500 xu/)
  const poor = renderToStaticMarkup(React.createElement(c.PcBidControls, { game: { lot, maxBid: 120, wallet: 120 }, disabled: false, sending: false, onBid() {} }))
  assert.match(poor, /max="120"/); assert.match(poor, /Không mua phiên này/)
  assert.match(renderToStaticMarkup(React.createElement(c.PcPurchaseNote, { game: { bought: true, paid: 300 } })), /Bạn đã mua sạp với 300 xu/)
  assert.match(renderToStaticMarkup(React.createElement(c.PcPurchaseNote, { game: { bought: false, myBid: 50, cutoff: 120 } })), /Không mua được \(giá thấp nhất mua được: 120 xu\)/)
  assert.match(renderToStaticMarkup(React.createElement(c.PcPurchaseNote, { game: { bought: false } })), /Bạn không trả giá phiên này/)
  const answer = renderToStaticMarkup(React.createElement(c.PcAnswerButton, { option: { id: 'a', text: 'Đáp án' }, index: 0, selected: true, disabled: true, onChoose() {} }))
  assert.match(answer, /disabled/); assert.match(answer, /pc-sr-only">Đã chốt/)
  const q = { prompt: 'Câu', options: [{ id: 'a', text: 'Đúng' }] }
  assert.match(renderToStaticMarkup(React.createElement(c.PcRoundResult, { game: { question: q, correctOptionId: 'a', lastResult: { bought: true, amount: 300, correct: true, delta: 450 } } })), /Sạp lãi \+450 xu/)
  assert.match(renderToStaticMarkup(React.createElement(c.PcRoundResult, { game: { question: q, correctOptionId: 'a', lastResult: { bought: true, amount: 300, correct: false, delta: -300 } } })), /mất 300 xu/)
  assert.match(renderToStaticMarkup(React.createElement(c.PcRoundResult, { game: { question: q, correctOptionId: 'a', lastResult: { bought: false, amount: 0, correct: true, delta: 50 } } })), /\+50 xu tiền lẻ/)
  const play = read('frontend/src/games/phien-cho/PcPlay.tsx')
  assert.match(play, /!game.active/); assert.match(play, /Bạn sẽ vào chơi từ phiên sau/); assert.match(play, /game.myAnswer !== undefined/)
})
