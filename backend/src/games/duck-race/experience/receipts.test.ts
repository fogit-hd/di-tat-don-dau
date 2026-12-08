import { describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import { fixture,choiceTurn,view,score } from './v2-fixture'
import { chooseChoice,chooseTarget,tickExperience,endExperience,snapshotExperience } from './engine'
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
 it('gives both help receipts, persists owes without replay',()=>{
  const r=fixture(),p=choiceTurn(r),receiver=r.players[1],before=[p.points,receiver.points]
  chooseChoice(r,p,'help',4000);chooseTarget(r,p,receiver.id,4000)
  expect(p.points-before[0]).toBeGreaterThanOrEqual(35);expect(p.points-before[0]).toBeLessThanOrEqual(45)
  expect(receiver.points-before[1]).toBeGreaterThanOrEqual(25);expect(receiver.points-before[1]).toBeLessThanOrEqual(40)
  expect(view(r,1).experience).toMatchObject({owes:true})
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
  expect(view(r,3).experience!.notices!.at(-1)!.text).toContain('Khiên đã chặn')
  choiceTurn(r,6);chooseChoice(r,p,'request',4000);chooseTarget(r,p,target.id,4000)
  expect(t.requestsReceived).toBe(2)
  choiceTurn(r,6);expect(()=>chooseChoice(r,p,'request',4000)).toThrow()
  expect(view(r,6).experience!.choices!.request.available).toBe(false)
  expect(()=>chooseTarget(r,p,target.id,4000)).toThrow()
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
  const before=r.players.map(p=>p.points)
  endExperience(r,'host',5000);endExperience(r,'host',5001)
  expect(r.players.map(p=>p.points)).toEqual(before);expect(r.experienceState.settledStages).toBe(0)
 })

})
