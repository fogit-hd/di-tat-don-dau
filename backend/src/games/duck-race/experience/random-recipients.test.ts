import { afterEach,describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>({...await original<typeof import('node:crypto')>(),randomInt:vi.fn()}))
import { randomInt } from 'node:crypto'
import { fixture,choiceTurn,score,view } from './v2-fixture'
import { chooseChoice,chooseTarget } from './engine'
const draw=vi.mocked(randomInt as (min:number,max?:number)=>number)
afterEach(()=>draw.mockReset())
function setup(n=7){draw.mockImplementation((min,max)=>max===undefined?0:min);return fixture(n)}
describe('v2 bounded random rewards and conserved transfers',()=>{
 it.each([0,1,2,9])('uses one self draw after the reward, draw %i',special=>{
  const r=setup(),p=choiceTurn(r),before=p.points
  draw.mockClear();draw.mockReturnValueOnce(50).mockReturnValueOnce(special)
  chooseChoice(r,p,'self',4000)
  expect(p.points-before).toBe(50);expect(p.shield).toBe(special===0?1:0)
  expect(!!r.experienceState.turns[p.id].bonusPending).toBe(special===1)
  expect(draw.mock.calls).toEqual([[30,51],[10]])
  expect(view(r).experience!.myContributions).toBe(0)
 })
 it('shield never stacks beyond one',()=>{
  const r=setup(),p=choiceTurn(r);p.shield=1
  draw.mockReturnValueOnce(30).mockReturnValueOnce(0);chooseChoice(r,p,'self',4000)
  expect(p.shield).toBe(1)
 })
 it.each([[0,0],[10,10],[100,20],[1000,50],[10000,50]])('clamps request from %i to %i and credits the exact debit', (balance,expected)=>{
  const r=setup(2),p=choiceTurn(r,1),target=r.players[0]
  score(r,0,balance);score(r,1,0)
  // Equal zero scores use the existing id tie-break order.
  if(balance===0&&target.id>p.id){target.id='a';p.id='z';const turns=Object.values(r.experienceState.turns);r.experienceState.turns={a:turns[0],z:turns[1]}}
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(500000)
  const before=r.players.reduce((n,p)=>n+p.points,0);chooseTarget(r,p,target.id,4000)
  expect(target.points).toBe(balance-expected);expect(p.points).toBe(expected)
  expect(r.players.reduce((n,p)=>n+p.points,0)).toBe(before)
 })
 it.each([[0,40],[250000,45],[1000000,60]])('draws uniform 4–6 percent before rounding and clamping (%i)',(random,expected)=>{
  const r=setup(2),p=choiceTurn(r,1);score(r,0,1000);score(r,1,0)
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(random)
  chooseTarget(r,p,r.players[0].id,4000)
  expect(p.points).toBe(Math.min(50,expected))
 })
 it('rounds fractional requested points once and keeps total unchanged',()=>{
  const r=setup(2),p=choiceTurn(r,1);score(r,0,777);score(r,1,0)
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(500000);chooseTarget(r,p,r.players[0].id,4000)
  expect(p.points).toBe(39);expect(r.players[0].points).toBe(738)
 })
})
