import { describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import { fixture,choiceTurn,view,score } from './v2-fixture'
import { chooseChoice,chooseTarget,tickExperience,endExperience,snapshotExperience } from './engine'
import { EXPERIENCE_RULES as R } from '../experience-contracts'
describe('v2 choices, neighbours and recipient receipts',()=>{
 it('validates phase and choice once, allows changing an uncommitted target choice',()=>{
  const r=fixture(),p=r.players[0]
  expect(()=>chooseChoice(r,p,'self',4000)).toThrow()
  choiceTurn(r);expect(()=>chooseChoice(r,p,'chest',4000)).toThrow()
  chooseChoice(r,p,'help',4000);expect(view(r).experience!.quiz!.phase).toBe('target')
  chooseChoice(r,p,'self',4000);expect(view(r).experience!.quiz!.phase).toBe('wait')
  expect(()=>chooseChoice(r,p,'self',4000)).toThrow()
 })
 it('slices three immediate neighbours before filtering limits, exposes disabled rows without backfilling',()=>{
  const r=fixture(),p=choiceTurn(r)
  r.experienceState.turns[r.players[1].id].helpReceived=1
  chooseChoice(r,p,'help',4000)
  expect(view(r).experience!.candidates!.map(c=>c.id)).toEqual(r.players.slice(1,4).map(p=>p.id))
  expect(view(r).experience!.candidates![0].blocked).toBe('limit')
  expect(()=>chooseTarget(r,p,r.players[1].id,4000)).toThrow()
  expect(()=>chooseTarget(r,p,p.id,4000)).toThrow()
  for(const q of r.players.slice(1,4))r.experienceState.turns[q.id].helpReceived=1
  expect(view(r).experience!.choices!.help.available).toBe(false)
  chooseChoice(r,p,'self',4000)
 })
 it.each([1,2,3,4,5,6,7])('uses exact lower-half threshold with %i players',n=>{
  const r=fixture(n)
  r.players.forEach((p,i)=>{choiceTurn(r,i);expect(view(r,i).experience!.choices!.request.available).toBe(i>=n/2)})
 })
 it('lists all other players with points and accepts a distant chosen request target',()=>{
  const r=fixture(10),p=choiceTurn(r,8),target=r.players[0]
  chooseChoice(r,p,'request',4000)
  const candidates=view(r,8).experience!.candidates!
  expect(candidates).toHaveLength(9)
  expect(candidates.some(c=>c.id===p.id)).toBe(false)
  expect(candidates.find(c=>c.id===target.id)).toMatchObject({points:target.points,rank:1})
  expect(candidates.some(c=>c.id===r.players[9].id)).toBe(true)
  expect(()=>chooseTarget(r,p,p.id,4000)).toThrow()
  const before=target.points,total=r.players.reduce((n,q)=>n+q.points,0)
  chooseTarget(r,p,target.id,4000)
  expect(before-target.points).toBeGreaterThanOrEqual(400)
  expect(before-target.points).toBeLessThanOrEqual(600)
  expect(r.players.reduce((n,q)=>n+q.points,0)).toBe(total)
 })
 it('revalidates the current rank and limits if they change after the list was shown',()=>{
  const r=fixture(),p=choiceTurn(r,4);chooseChoice(r,p,'request',4000)
  score(r,4,20000)
  expect(()=>chooseTarget(r,p,r.players[3].id,4000)).toThrow()
  expect(view(r,4).experience!.choices!.request.available).toBe(false)
 })
 it('gives both help receipts, contributes only for the helper and persists owes without replay',()=>{
  const r=fixture(),p=choiceTurn(r),receiver=r.players[1],before=[p.points,receiver.points]
  chooseChoice(r,p,'help',4000);chooseTarget(r,p,receiver.id,4000)
  expect(p.points-before[0]).toBeGreaterThanOrEqual(35);expect(p.points-before[0]).toBeLessThanOrEqual(45)
  expect(receiver.points-before[1]).toBeGreaterThanOrEqual(25);expect(receiver.points-before[1]).toBeLessThanOrEqual(40)
  expect(view(r).experience).toMatchObject({unity:{bar:3},myGiven:3})
  expect(view(r,1).experience).toMatchObject({myGiven:0,owes:true})
  expect(view(r,1).experience!.notices!.at(-1)!.text).toContain(p.name)
  expect(view(r,2).experience!.notices??[]).toHaveLength(0)
  expect(()=>chooseTarget(r,p,receiver.id,4000)).toThrow()
  const saved:typeof r=JSON.parse(JSON.stringify(r));tickExperience(saved,4001)
  expect(saved.players.map(p=>p.points)).toEqual(r.players.map(p=>p.points))
  expect(view(saved,1).experience!.owes).toBe(true)
 })
 it('counts a blocked request toward the limit, consumes one shield and never mints points',()=>{
  const r=fixture(),p=choiceTurn(r,6),target=r.players[3],t=r.experienceState.turns[target.id];target.shield=1
  chooseChoice(r,p,'request',4000)
  expect(view(r,6).experience!.candidates!.find(c=>c.id===target.id)!.shield).toBe(true)
  const before=r.players.map(p=>p.points);chooseTarget(r,p,target.id,4000)
  expect(r.players.map(p=>p.points)).toEqual(before);expect(target.shield).toBe(0);expect(t.requestsReceived).toBe(1)
  expect(view(r,3).experience!.notices!.at(-1)!.text).toContain('Bảo hộ đã chặn')
  choiceTurn(r,6);chooseChoice(r,p,'request',4000);chooseTarget(r,p,target.id,4000)
  expect(t.requestsReceived).toBe(2)
  choiceTurn(r,6);expect(()=>chooseChoice(r,p,'request',4000)).toThrow()
  expect(view(r,6).experience!.choices!.request.available).toBe(false)
  expect(()=>chooseTarget(r,p,target.id,4000)).toThrow()
  expect(view(r,6).me!.contributions).toBe(0)
 })
 it('unavailable solo options explain why; snapshots contain no hidden turn or answer keys',()=>{
  const r=fixture(1);choiceTurn(r)
  expect(view(r).experience!.choices).toMatchObject({self:{available:true},help:{available:false},request:{available:false}})
  expect(view(r).experience!.choices!.help.reason).not.toBe('')
  for(const s of [view(r),snapshotExperience(r)]){
   const json=JSON.stringify(s);for(const key of ['correctOptionId','deck','bonusIndex','token','chest','grant'])expect(json).not.toContain('"'+key+'"')
  }
 })
 it('does not settle an unfinished stage or a pending choice on host end',()=>{
  const r=fixture(),p=choiceTurn(r);chooseChoice(r,p,'help',4000)
  const before=r.players.map(p=>p.points);r.experienceState.bar=12
  endExperience(r,'host',5000);endExperience(r,'host',5001)
  expect(r.players.map(p=>p.points)).toEqual(before);expect(r.experienceState.outcomes).toEqual([])
 })
 it('settles all five boundaries once before ranking, including the final tailwind tiers',()=>{
  const r=fixture(4)
  for(let i=0;i<4;i++)score(r,i,1000+i*10)
  for(let stage=1;stage<=5;stage++){
   r.experienceState.bar=18
   r.players.forEach((p,i)=>r.experienceState.turns[p.id].given=[0,1,2,4][i])
   const before=r.players.map(p=>p.points)
   tickExperience(r,4000+stage*R.eraMs)
   expect(r.players.map((p,i)=>p.points-before[i])).toEqual(stage===5?[0,60,100,110]:[0,40,70,80])
   expect(r.experienceState.outcomes).toHaveLength(stage)
  }
  expect(r.phase).toBe('finished');expect(r.winnerId).toBe(r.players[3].id)
  expect(view(r).experience!.unity.outcomes).toEqual([true,true,true,true,true])
  const before=r.players.map(p=>p.points);tickExperience(r,999999);expect(r.players.map(p=>p.points)).toEqual(before)
 })
 it('applies deterministic truncated storm tiers, consumes shield only for a positive loss, resets stage counters',()=>{
  const r=fixture(7);r.experienceState.bar=10 // stage 1 target 21
  r.players.forEach((p,i)=>{score(r,i,1000);const t=r.experienceState.turns[p.id];t.given=[0,1,2,3,0,1,2][i];t.helpReceived=1;t.requestsReceived=2;t.streak=2;t.owes=true})
  r.players[4].shield=r.players[5].shield=r.players[6].shield=1
  tickExperience(r,64000)
  expect(r.players.map(p=>p.points)).toEqual([791,896,1000,1000,1000,1000,1000])
  expect(r.players.map(p=>p.shield)).toEqual([0,0,0,0,0,0,1])
  expect(view(r,4).experience!.notices!.at(-1)!.text).toBe('Bảo hộ đã chặn bão')
  for(const t of Object.values(r.experienceState.turns))expect(t).toMatchObject({given:0,helpReceived:0,requestsReceived:0,streak:2,owes:true})
  expect(view(r).me!.scoreEvents!.at(-1)!.fx).toBe('lightning')
  expect(r.experienceState.outcomes[0]).toEqual({stage:1,bar:10,target:21,full:false})
  score(r,0,1000);r.experienceState.bar=15;tickExperience(r,124000) // stage 2 target 24, loss trunc(1000 * .4 * 9/24) = 150
  expect(r.players[0].points).toBe(850)
 })
 it('a long tick replays stage outcomes in game time, with no 30 second grant',()=>{
  const r=fixture(1);score(r,0,1000);tickExperience(r,34000);expect(r.players[0].points).toBe(1000)
  tickExperience(r,304000);expect(r.experienceState.outcomes).toHaveLength(5)
  expect(r.players[0].points).toBe(78) // trunc losses on each successive balance
  expect(r.experienceState.turns[r.players[0].id].events.slice(-5).map(e=>e.at)).toEqual([60000,120000,180000,240000,300000])
 })
 it('server awards Kéo đoàn by total contributions with rank as the tie break',()=>{
  const r=fixture(3)
  r.experienceState.turns[r.players[1].id].totalGiven=7
  r.experienceState.turns[r.players[2].id].totalGiven=7
  expect(view(r).experience!.puller).toBeUndefined()
  endExperience(r,'host',4000)
  expect(view(r).experience!.puller).toEqual({id:r.players[1].id,name:r.players[1].name,contributions:7})
  expect(view(r).winnerId).toBe(r.players[0].id)
 })
 it('caps tailwind at a full fair share and preserves total points across a stage reset',()=>{
  const r=fixture(1),t=r.experienceState.turns[r.players[0].id];t.given=t.totalGiven=9;r.experienceState.bar=5
  tickExperience(r,64000)
  expect(r.players[0].points).toBe(1080);expect(view(r).me!.contributions).toBe(9);expect(t.given).toBe(0)
  expect(view(r).me!.scoreEvents!.at(-1)!.fx).toBe('wind')
 })
 it('does not consume a storm shield when truncation gives zero loss',()=>{
  const r=fixture(1);score(r,0,1);r.players[0].shield=1;r.experienceState.bar=4
  tickExperience(r,64000)
  expect(r.players[0].shield).toBe(1);expect(r.players[0].points).toBe(1)
 })

})
