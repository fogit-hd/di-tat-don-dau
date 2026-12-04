import {afterEach,describe,expect,it,vi} from 'vitest'
vi.mock('node:crypto',async original=>({...await original<typeof import('node:crypto')>(),randomInt:vi.fn()}))
import {randomInt} from 'node:crypto'
import {fixture,choiceTurn,view} from './v2-fixture'
import {chooseChoice,chooseTarget,pauseExperience,tickExperience} from './engine'
const draw=vi.mocked(randomInt as (min:number,max?:number)=>number)
afterEach(()=>draw.mockReset())
function setup(n=2){draw.mockImplementation((min,max)=>max===undefined?([100,200].includes(min)?min-1:0):min);return fixture(n)}
function grant(r:ReturnType<typeof fixture>,now=4000){
 const p=choiceTurn(r);draw.mockReturnValueOnce(30).mockReturnValueOnce(0);chooseChoice(r,p,'self',now)
 const t=r.experienceState.turns[p.id];t.phase='ready';t.until=0
 return p
}
describe('silent 30-second protection expiry',()=>{
 it('keeps protection through 29,999 ms then removes it without notices, logs or score events',()=>{
  const r=setup(),p=grant(r),t=r.experienceState.turns[p.id]
  const before={points:p.points,logs:r.logs.length,ownLogs:p.logs.length,notices:t.notices!.length,seq:t.seq}
  tickExperience(r,33999);expect(p.shield).toBe(1)
  tickExperience(r,34000);expect(p.shield).toBe(0)
  expect(t.shieldUntil).toBeUndefined()
  expect({points:p.points,logs:r.logs.length,ownLogs:p.logs.length,notices:t.notices!.length,seq:t.seq}).toEqual(before)
  expect(view(r).players.find(q=>q.id===p.id)!.shield).toBe(0)
 })
 it('consumes a live shield once and clears its expiry',()=>{
  const r=setup(),target=grant(r),p=choiceTurn(r,1)
  chooseChoice(r,p,'request',33999);chooseTarget(r,p,target.id,33999)
  expect(target.shield).toBe(0);expect(r.experienceState.turns[target.id].shieldUntil).toBeUndefined()
  const notices=r.experienceState.turns[target.id].notices!.length
  tickExperience(r,34000);expect(r.experienceState.turns[target.id].notices).toHaveLength(notices)
 })
 it('does not block a request at the exact expiry boundary',()=>{
  const r=setup(),target=grant(r),p=choiceTurn(r,1),before=target.points
  chooseChoice(r,p,'request',34000);chooseTarget(r,p,target.id,34000)
  expect(target.shield).toBe(0);expect(target.points).toBeLessThan(before)
 })
 it('refreshes a newly awarded shield for 30 seconds without stacking it',()=>{
  const r=setup(),p=grant(r);grant(r,33000)
  tickExperience(r,34000);expect(p.shield).toBe(1)
  tickExperience(r,62999);expect(p.shield).toBe(1)
  tickExperience(r,63000);expect(p.shield).toBe(0)
 })
 it('freezes while the host pauses and preserves the deadline through saved-state reload',()=>{
  const r=setup();grant(r);pauseExperience(r,true,14000);tickExperience(r,44000)
  expect(r.players[0].shield).toBe(1)
  pauseExperience(r,false,44000)
  const saved:typeof r=JSON.parse(JSON.stringify(r))
  tickExperience(saved,63999);expect(saved.players[0].shield).toBe(1)
  tickExperience(saved,64000);expect(saved.players[0].shield).toBe(0)
 })
 it.each([30000,31000])('orders expiry and stage storm correctly even after a late tick (grant at %i)',elapsed=>{
  const r=setup(),p=grant(r,4000+elapsed),before=p.points
  tickExperience(r,69000)
  expect(p.shield).toBe(0)
  if(elapsed===30000)expect(p.points).toBeLessThan(before)
  else expect(p.points).toBe(before)
 })
})
