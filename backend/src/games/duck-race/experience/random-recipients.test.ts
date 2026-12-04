import { afterEach,describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>({...await original<typeof import('node:crypto')>(),randomInt:vi.fn()}))
import { randomInt } from 'node:crypto'
import { fixture,choiceTurn,score,view } from './v2-fixture'
import { chooseChoice,chooseTarget } from './engine'
const draw=vi.mocked(randomInt as (min:number,max?:number)=>number)
afterEach(()=>draw.mockReset())
function setup(n=7){draw.mockImplementation((min,max)=>max===undefined?((min===100||min===200)?min-1:0):min);return fixture(n)}
describe('v2 bounded random rewards and conserved transfers',()=>{
 it.each([false,true])('uses exactly 5% shield and %s-dependent challenge odds',protectedBefore=>{
  let shields=0,challenges=0
  for(let special=0;special<20;special++){
   const r=setup(),p=choiceTurn(r),before=p.points
   p.shield=protectedBefore?1:0
   draw.mockClear();draw.mockReturnValueOnce(50).mockReturnValueOnce(special)
   chooseChoice(r,p,'self',4000)
   const notices=view(r).experience!.notices!
   shields+=notices.some(n=>n.title==='Bảo hộ')?1:0
   challenges+=r.experienceState.turns[p.id].bonusPending?1:0
   expect(p.points-before).toBe(50)
   expect(p.shield).toBe(protectedBefore||special<1?1:0)
   expect(!!r.experienceState.turns[p.id].bonusPending).toBe(special>=1&&special<(protectedBefore?9:5))
   expect(draw.mock.calls).toEqual([[30,51],[20]])
   expect(view(r).experience!.myGiven).toBe(0)
  }
  expect(shields).toBe(1)
  expect(challenges).toBe(protectedBefore?8:4)
 })
 it('returns to normal challenge odds once protection is consumed',()=>{
  const r=setup(2),target=r.players[0],p=choiceTurn(r,1)
  target.shield=1
  chooseChoice(r,p,'request',4000);chooseTarget(r,p,target.id,4000)
  expect(target.shield).toBe(0)
  choiceTurn(r,0);draw.mockReturnValueOnce(30).mockReturnValueOnce(6)
  chooseChoice(r,target,'self',4000)
  expect(r.experienceState.turns[target.id].bonusPending).toBeFalsy()
 })
 it('shield never stacks beyond one',()=>{
  const r=setup(),p=choiceTurn(r);p.shield=1
  draw.mockReturnValueOnce(30).mockReturnValueOnce(0);chooseChoice(r,p,'self',4000)
  expect(p.shield).toBe(1)
 })
 it.each([[0,0],[10,1],[100,5],[1000,50],[10000,500]])('transfers 5 percent of %i as %i without a point floor or ceiling', (balance,expected)=>{
  const r=setup(2),p=choiceTurn(r,1),target=r.players[0]
  score(r,0,balance);score(r,1,0)
  // Equal zero scores use the existing id tie-break order.
  if(balance===0&&target.id>p.id){target.id='a';p.id='z';const turns=Object.values(r.experienceState.turns);r.experienceState.turns={a:turns[0],z:turns[1]}}
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(500000)
  const before=r.players.reduce((n,p)=>n+p.points,0);chooseTarget(r,p,target.id,4000)
  expect(target.points).toBe(balance-expected);expect(p.points).toBe(expected)
  expect(r.players.reduce((n,p)=>n+p.points,0)).toBe(before)
 })
 it.each([[0,40],[250000,45],[1000000,60]])('draws uniform 4–6 percent before rounding (%i)',(random,expected)=>{
  const r=setup(2),p=choiceTurn(r,1);score(r,0,1000);score(r,1,0)
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(random)
  chooseTarget(r,p,r.players[0].id,4000)
  expect(p.points).toBe(expected)
 })
 it('rounds fractional requested points once and keeps total unchanged',()=>{
  const r=setup(2),p=choiceTurn(r,1);score(r,0,777);score(r,1,0)
  chooseChoice(r,p,'request',4000);draw.mockReturnValueOnce(500000);chooseTarget(r,p,r.players[0].id,4000)
  expect(p.points).toBe(39);expect(r.players[0].points).toBe(738)
 })
})
