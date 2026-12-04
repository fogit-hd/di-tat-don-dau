import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto', async original => ({ ...await original<typeof import('node:crypto')>(), randomInt: vi.fn() }))
import { randomInt } from 'node:crypto'
import { fixture, answer, choiceTurn, view, score } from './v2-fixture'
import { chooseChoice, chooseTarget, openQuestion, tickExperience } from './engine'
const draw = vi.mocked(randomInt as (min: number, max?: number) => number)
afterEach(() => draw.mockReset())
it('awards 5% protection and preserves 20%/40% challenge chances',()=>{
 for(const shield of [0,1]){
  let protection=0,challenges=0
  for(let roll=0;roll<20;roll++){
   const r=setup(),p=r.players[0];p.shield=shield;choiceTurn(r)
   draw.mockReturnValueOnce(30).mockReturnValueOnce(roll);chooseChoice(r,p,'self',4000)
   if(view(r).experience!.notices!.some(n=>n.title==='Bảo hộ'))protection++
   if(r.experienceState.turns[p.id].bonusPending)challenges++
  }
  expect(protection).toBe(1);expect(challenges).toBe(shield?8:4)
 }
})
function setup(n = 7) { draw.mockImplementation((min, max) => max === undefined ? ((min===100||min===200)?min-1:0) : min); return fixture(n) }

describe('choice strategy and lower question inflation', () => {
 it.each([10,25])('awards the issued normal question reward of %i', reward => {
  const r=setup(),p=r.players[0],before=p.points
  draw.mockClear();draw.mockReturnValueOnce(reward);openQuestion(r,p,4000)
  expect(draw.mock.calls[0]).toEqual([10,26])
  expect(view(r).experience!.quiz!.reward).toBe(reward)
  answer(r);expect(p.points-before).toBe(reward)
 })
 it('rewards both sides once when a helped player answers correctly, including after reload',()=>{
  const r=setup(),helper=choiceTurn(r),receiver=r.players[1]
  chooseChoice(r,helper,'help',4000);chooseTarget(r,helper,receiver.id,4000)
  const saved:typeof r=JSON.parse(JSON.stringify(r)),before=saved.players.map(p=>p.points)
  answer(saved,1,true,4001)
  expect(saved.players[0].points-before[0]).toBe(15)
  expect(saved.players[1].points-before[1]).toBe(10+15)
  expect(view(saved,0).experience!.notices!.at(-1)!.text).toContain('15 điểm')
  expect(view(saved,1).experience!.owes).toBe(false)
  const settled=saved.players.map(p=>p.points);tickExperience(saved,4002)
  expect(saved.players.map(p=>p.points)).toEqual(settled)
 })
 it.each(['wrong','timeout'])('does not grant reciprocity on %s',mode=>{
  const r=setup(),helper=choiceTurn(r),receiver=r.players[1]
  chooseChoice(r,helper,'help',4000);chooseTarget(r,helper,receiver.id,4000)
  const before=r.players.map(p=>p.points)
  if(mode==='wrong')answer(r,1,false,4001)
  else {openQuestion(r,receiver,4001);tickExperience(r,r.startedAt+r.experienceState.turns[receiver.id].until)}
  expect(r.players.map(p=>p.points)).toEqual(before)
  r.experienceState.turns[receiver.id].phase='ready';answer(r,1,true,25000)
  expect(helper.points).toBe(before[0])
  expect(receiver.points-before[1]).toBe(10)
 })
 it('counts blocked requests, prevents a third consecutive request, resets only on a settled other choice',()=>{
  const r=setup(),p=choiceTurn(r,6)
  for(const i of [0,1]){r.players[i].shield=1;choiceTurn(r,6);chooseChoice(r,p,'request',4000);chooseTarget(r,p,r.players[i].id,4000)}
  choiceTurn(r,6);expect(view(r,6).experience!.choices!.request.available).toBe(false)
  expect(()=>chooseChoice(r,p,'request',4000)).toThrow()
  const restored:typeof r=JSON.parse(JSON.stringify(r))
  expect(view(restored,6).experience!.choices!.request.available).toBe(false)
  expect(view(restored,6).experience!.requestChain).toBe(2)
  chooseChoice(r,p,'self',4000)
  choiceTurn(r,6);expect(view(r,6).experience!.choices!.request.available).toBe(true)
 })
 it('resets a request streak after actually helping another player',()=>{
  const r=setup(),p=choiceTurn(r,4)
  for(const i of [0,1]){choiceTurn(r,4);chooseChoice(r,p,'request',4000);chooseTarget(r,p,r.players[i].id,4000)}
  choiceTurn(r,4);chooseChoice(r,p,'help',4000)
  expect(view(r,4).experience!.choices!.request.available).toBe(false)
  expect(()=>chooseTarget(r,p,p.id,4000)).toThrow()
  expect(view(r,4).experience!.choices!.request.available).toBe(false)
  chooseTarget(r,p,r.players[5].id,4000)
  score(r,4,2000);choiceTurn(r,4)
  expect(view(r,4).experience!.choices!.request.available).toBe(true)
 })
})
