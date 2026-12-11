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
test('all four lazy routes, title and DEV-only preview are wired', () => {
  const app = read('frontend/src/App.tsx')
  for (const path of ['', '/host/:code', '/join/:code', '/play/:code', '/preview/host']) assert.ok(app.includes(`path="/that-hay-bia${path}"`), path)
  for (const name of ['Landing','Host','Join','Play']) assert.match(app, new RegExp(`const Thb${name} = lazy`))
  assert.match(app, /const ThbHostPreview = import.meta.env.DEV \? lazy/)
  assert.match(app, /import.meta.env.DEV && ThbHostPreview && <Route/)
  assert.match(app, /pathname.startsWith\('\/that-hay-bia'\) \? 'Thật hay Bịa'/)
  assert.ok(read('frontend/vite.config.ts').includes("'that-hay-bia'")); assert.match(read('frontend/vite.config.ts'), /ws: true, changeOrigin: true/)
  assert.match((read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx')), /to="\/that-hay-bia"/)
})
test('game owns its sources without importing other games or backend', () => {
  const dir = new URL('../frontend/src/games/that-hay-bia/', import.meta.url)
  for (const file of readdirSync(dir)) if (/\.(tsx?|css)$/.test(file)) assert.doesNotMatch(readFileSync(new URL(file,dir),'utf8'), /(?:from|import)[^\n]*(?:dao-dung-sai|duck-race|di-tat-don-dau|backend\/)/)
})
test('best bluffers exclude truth, house cards, hidden cards and zero votes; ties retain all authors', async () => {
  const { bestBluffers } = await import('../frontend/src/games/that-hay-bia/results.ts')
  const card = (id, fooled, authorIds, extra={}) => ({id,label:id,text:id,hidden:false,fooled,authorIds,...extra})
  assert.deepEqual(bestBluffers([card('A',9,[],{isTruth:true}),card('B',12,[]),card('C',20,['hidden'],{hidden:true}),card('D',3,['a','b']),card('E',3,['c'])]), ['a','b','c'])
  assert.deepEqual(bestBluffers([card('A',0,['a'])]), [])
})
test('fixtures clamp player counts and production scene renders every card, podium and rank 4–10', async () => {
  const { hostFixture } = await import('../frontend/src/games/that-hay-bia/host-fixture.ts')
  const { ThbHostScene, ThbHostFinished } = await import('../frontend/src/games/that-hay-bia/ThbHostScene.tsx')
  for (const phase of ['write','vote','reveal','finished']) for (const n of [3,30,50]) {
    const {game,players} = hostFixture(new URLSearchParams({phase,n:String(n)}))
    assert.equal(players.length,n); assert.equal(game.scores.length,n)
    const markup = renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(phase==='finished'?ThbHostFinished:ThbHostScene,{game,players,code:'TEST',seconds:14,onPause(){},onEnd(){},onHide(){},onNewRoom(){}})))
    if (phase === 'finished') { assert.equal((markup.match(/<li /g)||[]).length,Math.min(7,n-3)); assert.match(markup,/Chơi ván mới/); assert.match(markup,/lừa \d+ người/) }
    else { assert.match(markup,/thb-host-footer/); assert.match(markup,/Tạm dừng/); if (phase==='reveal') { assert.match(markup,/THẬT/); assert.match(markup,/Đáp án nhiễu/); assert.match(markup,/Kẻ lừa giỏi nhất vòng/) } }
  }
  assert.equal(hostFixture(new URLSearchParams()).players.length,30)
  assert.equal(hostFixture(new URLSearchParams('n=1000')).players.length,50)
  assert.equal(hostFixture(new URLSearchParams('n=oops')).players.length,30)
})
test('phone choice exposes selected text and result distinguishes no vote from being fooled', async () => {
  const { ThbVoteButton, ThbRoundResult } = await import('../frontend/src/games/that-hay-bia/ThbPlayerControls.tsx')
  const card = {id:'a',label:'A',text:'Một đáp án',hidden:false}
  const markup = renderToStaticMarkup(React.createElement(ThbVoteButton,{card,selected:true,onChoose(){}}))
  assert.match(markup,/aria-pressed="true"/); assert.match(markup,/thb-sr-only">Đã chọn/)
  const game = {phase:'reveal',score:0,rank:1,cards:[card],lastResult:{correctVote:false,fooledCount:2,gained:100,knewIt:false}}
  const noVote = renderToStaticMarkup(React.createElement(ThbRoundResult,{game}))
  assert.match(noVote,/Bạn chưa bầu vòng này/); assert.doesNotMatch(noVote,/Bạn bị lừa/)
  assert.match(renderToStaticMarkup(React.createElement(ThbRoundResult,{game:{...game,myVote:'a'}})),/Bạn bị lừa bởi thẻ A/)
})
test('write form preserves server validation copy, sent answer, length counter and knew-it notice', async () => {
  const { ThbWriteForm } = await import('../frontend/src/games/that-hay-bia/ThbPlayerControls.tsx')
  for (const error of ['Đáp án chưa phù hợp, thử cách khác nhé','Đáp án cần có từ 2 đến 60 ký tự.']) {
    const markup = renderToStaticMarkup(React.createElement(ThbWriteForm,{game:{myBluff:'Năm 2011',knewIt:true},disabled:false,onSend:async()=>{},error}))
    assert.ok(markup.includes(error)); assert.match(markup,/aria-invalid="true"/); assert.match(markup,/8\/60/)
    assert.match(markup,/Sửa đáp án/); assert.match(markup,/Đã gửi/); assert.match(markup,/Bạn biết đáp án thật rồi! \+100/)
  }
})
test('late joiners wait on the server active flag, not client guesses', () => {
  const play=readFileSync(new URL('../frontend/src/games/that-hay-bia/ThbPlay.tsx',import.meta.url),'utf8')
  assert.match(play,/waiting=!game\.active/)
  assert.match(play,/Bạn sẽ vào chơi từ vòng sau/)
})
