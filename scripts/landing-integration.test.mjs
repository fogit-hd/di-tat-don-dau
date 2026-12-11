import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import ts from 'typescript'

registerHooks({
 resolve(spec,ctx,next){try{return next(spec,ctx)}catch(error){if(spec.startsWith('.'))for(const ext of ['.ts','.tsx']){try{return next(spec+ext,ctx)}catch{}}throw error}},
 load(url,ctx,next){
  if(url.endsWith('.css'))return {format:'module',shortCircuit:true,source:'export {}'}
  if(/\/frontend\/src\/.*\.tsx?$/.test(url))return {format:'module',shortCircuit:true,source:ts.transpileModule(readFileSync(new URL(url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText}
  return next(url,ctx)
 },
})
const {GAMES,joinPathFor,normalizeRoomCode}=await import('../frontend/src/shared/rooms/games.ts')
const {renderLanding}=await import('../frontend/src/shared/landing/prerender.tsx')
test('shared landing opens all seven games and dispatches room codes to the correct server contract',()=>{
 const open=GAMES.filter(game=>game.open)
 assert.equal(open.length,7);assert.equal(new Set(open.map(game=>game.codePrefix)).size,7)
 for(const game of open){
  const code=normalizeRoomCode(` ${game.codePrefix.toLowerCase()}a1b2c3 `)
  assert.equal(joinPathFor(code),`/${game.id}/join/${game.codePrefix}A1B2C3`)
  if(game.id!=='duck-race')assert.ok(readFileSync(new URL(`../backend/src/games/${game.id}/engine.ts`,import.meta.url),'utf8').includes(`codePrefix: '${game.codePrefix}'`))
 }
 assert.equal(joinPathFor('X123456'),null);assert.equal(joinPathFor('D12345'),null)
 assert.equal(GAMES.find(game=>game.id==='duck-race').createPath,'/duck-race?create=1')
})
test('prerendered landing contains every game and only existing images, with unique accessible dialogs',()=>{
 const html=renderLanding()
 assert.ok(html.includes('class="lp"'));assert.ok(html.includes('<h1'));assert.ok(html.includes('Neoforce'))
 for(const game of GAMES.filter(game=>game.open)){assert.ok(html.includes(`href="/${game.id}"`),game.id);assert.ok(html.includes(game.name),game.name)}
 for(const [,src] of html.matchAll(/<img[^>]+src="(\/[^\"]+)"/g))assert.ok(existsSync(new URL('../frontend/public'+src,import.meta.url)),src)
 for(const id of ['lp-join-title','lp-create-title'])assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1)
 assert.ok(!html.includes('Tư tưởng Hồ Chí Minh'))
})
