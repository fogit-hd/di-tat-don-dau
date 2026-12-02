import { afterEach,describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>({...await original<typeof import('node:crypto')>(),randomInt:vi.fn()}))
import { randomInt } from 'node:crypto'
import { fixture,answer,view,choiceTurn } from './v2-fixture'
import { chooseChoice,chooseTarget,tickExperience,openQuestion,pauseExperience,armHope } from './engine'
const draw=vi.mocked(randomInt as (min:number,max?:number)=>number)
afterEach(()=>draw.mockReset())
function setup(n=7){draw.mockImplementation((min,max)=>max===undefined?0:min);return fixture(n)}
describe('v2 four contribution sources, challenge and saved rooms',()=>{
 it('self challenge opens next, correct bonus grants normal answer reward plus one contribution, skips choice and resumes main deck',()=>{
  const r=setup(),p=r.players[0];answer(r)
  draw.mockReturnValueOnce(30).mockReturnValueOnce(1);chooseChoice(r,p,'self',4000)
  expect(view(r).experience!.quiz!.pendingChallenge).toBe(true)
  tickExperience(r,9000);expect(view(r).experience!.quiz!.bonus).toBe(true)
  const before=p.points;answer(r,0,true,9000)
  expect(p.points-before).toBe(50);expect(view(r).experience).toMatchObject({quiz:{phase:'wait'},unity:{bar:3},myContributions:1})
  tickExperience(r,14000);expect(view(r).question!.number).toBe(2);expect(view(r).experience!.quiz!.bonus).toBe(false)
 })
 it('every third correct answer including bonus contributes; failure and timeout reset the streak',()=>{
  const r=setup(),t=r.experienceState.turns[r.players[0].id];let now=4000
  for(let i=1;i<=6;i++){
   t.phase='ready';answer(r,0,true,now)
   expect(t.contributions).toBe(Math.floor(i/3));expect(view(r).experience!.streak).toBe(i%3)
   now++
  }
  expect(r.experienceState.bar).toBe(4)
  t.phase='ready';answer(r,0,false,now);expect(t.streak).toBe(0)
  t.phase='ready';t.streak=2;openQuestion(r,r.players[0],now+1);tickExperience(r,r.startedAt+t.until+1)
  expect(t.streak).toBe(0);expect(t.contributions).toBe(2)
 })
 it('clears owes on the next answer, contributes only when correct, and can combine all answer sources',()=>{
  const r=setup(),p=choiceTurn(r),receiver=r.players[1],t=r.experienceState.turns[receiver.id]
  chooseChoice(r,p,'help',4000);chooseTarget(r,p,receiver.id,4000)
  t.bonusPending=true;t.streak=2
  answer(r,1,true,4000)
  expect(t.owes).toBe(false);expect(t.contributions).toBe(3);expect(t.totalContributions).toBe(3)
  expect(r.experienceState.bar).toBe(10) // help 3 + streak 2 + thanks 2 + challenge 3
  t.phase='ready';t.bonusIndex=undefined;t.owes=true;answer(r,1,false,4001)
  expect(t.owes).toBe(false);expect(t.contributions).toBe(3)
 })
 it('timeout also clears owes without contributing',()=>{
  const r=setup(),p=r.players[0],t=r.experienceState.turns[p.id];t.owes=true
  openQuestion(r,p,4000);tickExperience(r,r.startedAt+t.until)
  expect(t.owes).toBe(false);expect(t.contributions).toBe(0)
 })
 it('wrong bonus gives no challenge contribution and respects star penalty',()=>{
  const r=setup(),p=r.players[0],t=r.experienceState.turns[p.id];t.bonusPending=true
  armHope(r,p,4000);const before=p.points;answer(r,0,false)
  expect(p.points).toBe(before-50);expect(t.contributions).toBe(0);expect(t.phase).toBe('wrong')
 })
 it('preserves stage timing over pause/resume, then resets limits once at the boundary',()=>{
  const r=setup(),p=r.players[0],t=r.experienceState.turns[p.id];t.helpReceived=1;t.requestsReceived=2
  pauseExperience(r,true,63000);tickExperience(r,164000);expect(r.experienceState.outcomes).toHaveLength(0)
  pauseExperience(r,false,163000);tickExperience(r,164000)
  expect(r.experienceState.outcomes).toHaveLength(1);expect(t.helpReceived).toBe(0);expect(t.requestsReceived).toBe(0)
 })
 it.each(['chests','opening','target'])('normalizes a pre-v2 saved %s turn and missing fields without applying an old draw',phase=>{
  const r=setup(),raw=JSON.parse(JSON.stringify(r)),p=raw.players[0]
  delete raw.experienceState.bar;delete raw.experienceState.outcomes
  const t=raw.experienceState.turns[p.id];for(const key of ['contributions','totalContributions','streak','owes','helpReceived','requestsReceived'])delete t[key]
  t.phase=phase;t.chest={event:{effect:'swap'}};raw.experienceState.grantCount=0;p.shield=3
  tickExperience(raw,34000)
  expect(view(raw).experience).toMatchObject({quiz:{phase:'choice'},unity:{bar:0,target:20},myContributions:0,streak:0,owes:false})
  expect(p.shield).toBe(1);expect(p.points).toBe(7000)
  tickExperience(raw,64000);expect(raw.experienceState.outcomes).toHaveLength(1)
 })
 it('starts a migrated old room at its current stage without retroactive storm settlement',()=>{
  const r=setup(),raw=JSON.parse(JSON.stringify(r));raw.experienceState.elapsed=125000;delete raw.experienceState.outcomes;delete raw.experienceState.bar
  tickExperience(raw,129000)
  expect(view(raw).experience!.unity.stage).toBe(3);expect(raw.players[0].points).toBe(7000)
  tickExperience(raw,184000);expect(raw.experienceState.outcomes).toMatchObject([{stage:3}])
 })
 it('main answer opens choice; settlement waits exactly waitMs before the next timed question',()=>{
  const r=setup(),p=r.players[0];answer(r)
  expect(view(r).experience!.quiz!.phase).toBe('choice');expect(view(r).question).toBeUndefined()
  draw.mockReturnValueOnce(30).mockReturnValueOnce(9);chooseChoice(r,p,'self',4000)
  tickExperience(r,8999);expect(view(r).question).toBeUndefined()
  tickExperience(r,9000);expect(view(r).question!.number).toBe(2)
 })
 it('a late tick replays star timeout at its deadline before subsequent stage losses and finishes once',()=>{
  const r=setup(1),p=r.players[0];armHope(r,p,4000);openQuestion(r,p,4000)
  const deadline=r.experienceState.turns[p.id].until;tickExperience(r,304000)
  const events=r.experienceState.turns[p.id].events
  expect(events.find(e=>e.reason.includes('Ngôi sao hi vọng'))).toMatchObject({at:deadline,delta:-50})
  expect(events.filter(e=>e.reason==='Bão chia rẽ').map(e=>e.at)).toEqual([60000,120000,180000,240000,300000])
  expect(r.phase).toBe('finished');expect(r.experienceState.outcomes).toHaveLength(5)
 })

})
