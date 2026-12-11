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
test('four lazy routes, title, proxy, hub and isolated DEV-only preview', () => {
  const app = read('frontend/src/App.tsx')
  for (const path of ['', '/host/:code', '/join/:code', '/play/:code', '/preview/host']) assert.ok(app.includes(`path="/chiem-dat${path}"`), path)
  for (const name of ['Landing', 'Host', 'Join', 'Play']) assert.match(app, new RegExp(`const Cd${name} = lazy`))
  assert.match(app, /const CdHostPreview = import.meta.env.DEV \? lazy/)
  assert.match(app, /import.meta.env.DEV && CdHostPreview && <Route/)
  assert.match(app, /pathname.startsWith\('\/chiem-dat'\) \? 'Chiếm Đất'/)
  assert.ok(read('frontend/vite.config.ts').includes("'chiem-dat'")); assert.match(read('frontend/vite.config.ts'), /ws: true, changeOrigin: true/)
  assert.match((read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx')), /to="\/chiem-dat"/)
  assert.match((read('frontend/src/shared/GameHub.tsx') + read('frontend/src/shared/landing/PartyCards.tsx')), /Trả lời để có cờ, cả làng cùng chiếm đồng bằng/)
  for (const file of readdirSync(new URL('../frontend/src/games/chiem-dat/', import.meta.url))) if (/\.(tsx?|css)$/.test(file)) {
    const source = read(`frontend/src/games/chiem-dat/${file}`)
    assert.doesNotMatch(source, /(?:from|import)[^\n]*(?:that-hay-bia|dao-dung-sai|duck-race|di-tat-don-dau|backend\/)/)
    if (!['CdHostPreview.tsx', 'host-fixture.ts'].includes(file)) assert.doesNotMatch(source, /from ['"].*host-fixture/)
    assert.doesNotMatch(source, /Georgia/)
  }
})
test('pointy-top axial geometry fits all 37 radius-three cells exactly', async () => {
  const { hexPosition, hexBounds, HEX_SIZE } = await import('../frontend/src/games/chiem-dat/map-helpers.ts')
  const b = hexBounds(), vertices = []
  let count = 0
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q+r)) <= 3) {
    count++; const p = hexPosition(q,r)
    assert.equal(p.x, HEX_SIZE * Math.sqrt(3) * (q+r/2)); assert.equal(p.y, HEX_SIZE * 1.5 * r)
    for (let i=0;i<6;i++) { const a=(60*i-30)*Math.PI/180; vertices.push({x:p.x+HEX_SIZE*Math.cos(a),y:p.y+HEX_SIZE*Math.sin(a)}) }
  }
  assert.equal(count,37)
  for (const v of vertices) { assert.ok(v.x >= b.x-1e-8 && v.x <= b.x+b.width+1e-8); assert.ok(v.y >= b.y-1e-8 && v.y <= b.y+b.height+1e-8) }
  assert.ok(Math.abs(Math.max(...vertices.map(v=>v.x))-(b.x+b.width)) < 1e-8)
  assert.ok(Math.abs(Math.min(...vertices.map(v=>v.y))-b.y) < 1e-8)
})
test('event sentences and target labels name owners, markets and own-team pressure', async () => {
  const { eventSentence, targetLabel } = await import('../frontend/src/games/chiem-dat/map-helpers.ts')
  const market = {id:'2,0',q:2,r:0,kind:'market',name:'Chợ Đông',owner:'lua',value:2}
  const temple = {id:'0,0',q:0,r:0,kind:'temple',name:'Đình làng',owner:null,value:3}
  assert.equal(eventSentence({kind:'capture',cellId:market.id,from:'lua',to:'sen'},[market]),'Sen cướp Chợ Đông từ Lúa')
  assert.equal(eventSentence({kind:'claim',cellId:temple.id,from:null,to:'tre'},[temple]),'Tre chiếm Đình làng')
  assert.equal(eventSentence({kind:'hold',cellId:market.id,team:'lua'},[market]),'Lúa giữ vững Chợ Đông')
  assert.equal(eventSentence({kind:'claim',cellId:'1,1',from:null,to:'song'},[{id:'1,1',q:1,r:1}]),'Sông chiếm ruộng (1,1)')
  assert.equal(targetLabel(market,true,[{team:'sen',flags:3}],'sen'),'Chợ Đông, của làng Lúa, cắm được, 3 cờ làng bạn')
  assert.equal(targetLabel(temple,false),'Đình làng, chưa có chủ')
})
test('fixture phases render host map, scoreboard, sealed planting and final top ten', async () => {
  const {hostFixture} = await import('../frontend/src/games/chiem-dat/host-fixture.ts')
  const {CdHostScene,CdHostFinished} = await import('../frontend/src/games/chiem-dat/CdHostScene.tsx')
  for (const phase of ['question','plant','resolve','finished']) for (const teams of [2,4]) for (const n of [4,30,50]) {
    const {game,players} = hostFixture(new URLSearchParams({phase,teams:String(teams),n:String(n)}))
    assert.equal(players.length,n); assert.equal(game.teams.length,teams); assert.equal(game.cells.length,37)
    const markup=renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(phase==='finished'?CdHostFinished:CdHostScene,{game,players,seconds:12,code:'TEST',onPause(){},onEnd(){},onNewRoom(){}})))
    if (phase==='finished') { assert.equal((markup.match(/<li>/g)||[]).length,Math.min(n,10)); assert.match(markup,/Người cắm cờ giỏi nhất/); assert.match(markup,/Chơi ván mới/) }
    else { assert.equal((markup.match(/class="cd-cell /g)||[]).length,37); assert.match(markup,/Bảng làng/); assert.match(markup,/Tạm dừng/); assert.match(markup,/Kết thúc sớm/) }
    if (phase==='plant') { assert.ok(markup.includes(`Đã cắm ${game.plantedCount}/${game.flagCount} cờ`)); assert.ok(game.flagCount <= n); assert.doesNotMatch(markup,/cd-flag-count/); assert.equal(game.strengths,undefined) }
    if (phase==='resolve') { assert.match(markup,/Đáp án đúng/); assert.match(markup,/cd-flag-count/); assert.match(markup,/giữ vững/) }
    if (phase==='question') assert.doesNotMatch(markup,/Đáp án đúng/)
  }
  assert.equal(hostFixture(new URLSearchParams()).players.length,30)
  assert.equal(hostFixture(new URLSearchParams('n=1000')).players.length,50)
  assert.equal(hostFixture(new URLSearchParams('n=nope')).players.length,30)
})
test('phone target buttons, answer lock and result reflect server views', async () => {
  const {HexMap}=await import('../frontend/src/games/chiem-dat/HexMap.tsx')
  const {CdAnswerButton,CdPlantControls,CdRoundResult}=await import('../frontend/src/games/chiem-dat/CdPlayerControls.tsx')
  const cell={id:'2,0',q:2,r:0,kind:'market',name:'Chợ Đông',owner:'lua',value:2}
  const markup=renderToStaticMarkup(React.createElement(HexMap,{cells:[cell],targets:new Set([cell.id]),onPick(){},badges:[{cellId:cell.id,team:'sen',flags:3}],ownTeam:'sen',selected:cell.id}))
  assert.match(markup,/role="button" tabindex="0" aria-pressed="true"/); assert.match(markup,/3 cờ làng bạn/)
  const answer=renderToStaticMarkup(React.createElement(CdAnswerButton,{option:{id:'a',text:'Đáp án'},index:0,selected:true,disabled:true,onChoose(){}}))
  assert.match(answer,/disabled/); assert.match(answer,/cd-sr-only">Đã chốt/)
  const game={active:true,cells:[cell],team:{id:'sen',name:'Sen'},hasFlag:false,teamPressure:[{cellId:cell.id,flags:3}]}
  const noFlag=renderToStaticMarkup(React.createElement(CdPlantControls,{game,disabled:false,onPick(){}}))
  assert.match(noFlag,/Lần này chưa có cờ/); assert.doesNotMatch(noFlag,/role="button"/); assert.match(noFlag,/3 cờ làng bạn/)
  const result=renderToStaticMarkup(React.createElement(CdRoundResult,{game:{...game,lastResult:{correct:true,flagHelped:true,gained:150},myPlant:cell.id,events:[{kind:'hold',cellId:cell.id,team:'sen'}]}}))
  assert.match(result,/giúp làng giữ ô/); assert.match(result,/150 điểm/)
  const play=read('frontend/src/games/chiem-dat/CdPlay.tsx')
  assert.match(play,/!game.active/); assert.match(play,/Bạn sẽ vào chơi từ vòng sau/); assert.match(play,/game.myAnswer !== undefined/)
  assert.match(read('frontend/src/games/chiem-dat/HexMap.tsx'),/e.key === 'Enter' \|\| e.key === ' '/)
  assert.match(read('frontend/src/games/chiem-dat/cd.css'),/prefers-reduced-motion/)
})
