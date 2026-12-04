import { describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import { DUCK_QUESTIONS as QUESTIONS } from './questions'
import { createExperience, joinExperience, startExperience, tickExperience, snapshotExperience, openQuestion, armHope, submitAnswer, chooseTarget, customizeExperience, pauseExperience, endExperience, roomEntry, changePoints } from './engine'
import { EXPERIENCE_RULES as R } from '../experience-contracts'
function fixture(count=1){const room=createExperience(1000);for(let i=0;i<count;i++)joinExperience(room,'Nhóm '+i,'green',1000);startExperience(room,1000);tickExperience(room,4000);return {room,p:room.players[0],at:4000}}
function answer(f:ReturnType<typeof fixture>,correct=true,at=f.at){const s=snapshotExperience(f.room,f.p.id,at);const q=QUESTIONS.find(q=>s.question?.id.startsWith(q.id+':'))!;submitAnswer(f.room,f.p,s.question!.id,correct?q.correctOptionId:q.options.find(o=>o.id!==q.correctOptionId&&!s.question!.eliminated?.includes(o.id))!.id,at)}
describe('V4 points-only rooms',()=>{
 it('uses exactly 40 unique main questions then stops instead of cycling into bonus questions',()=>{
  // Five minutes cannot reach question 40 from the start; begin partway through the same deck.
  const skip=15,f=fixture(),seen=new Set<string>();f.p.cursor=skip;openQuestion(f.room,f.p,f.at)
  for(let i=0;i<40-skip;i++){
   const at=f.at+i*R.wrongMs,view=snapshotExperience(f.room,f.p.id,at),id=view.question!.id.split(':')[0]
   expect([31,32,33,34,35]).not.toContain(Number(id.split('-').at(-1))); expect(seen.has(id)).toBe(false);seen.add(id)
   answer(f,false,at);tickExperience(f.room,at+R.wrongMs)
  }
  const view=snapshotExperience(f.room,f.p.id,f.at+(40-skip)*R.wrongMs)
  expect(view.questionCount).toBe(40);expect(view.question).toBeUndefined();expect(view.experience!.quiz!.phase).toBe('complete')
 })

 it('keeps the saved wardrobe in both host and recipient terminal snapshots',()=>{
  const room=createExperience(1000)
  for(let index=0;index<3;index++)joinExperience(room,'Nhóm '+index,'green',1000)
  const f={room,at:4000}
  for(const [index,p] of f.room.players.entries())customizeExperience(f.room,p,{color:p.color,glasses:index%2?'dark':'brass',scarf:index%2?'teal':'red'})
  startExperience(room,1000);tickExperience(room,4000)
  endExperience(f.room,'host',f.at+100)
  const host=snapshotExperience(f.room,undefined,f.at+100)
  for(const [index,p] of f.room.players.entries()){
   const expected={glasses:index%2?'dark':'brass',scarf:index%2?'teal':'red'}
   expect(host.players.find(item=>item.id===p.id)!.cosmetics).toEqual(expected)
   expect(snapshotExperience(f.room,p.id,f.at+100).me!.cosmetics).toEqual(expected)
  }
 })
 it('advances through exactly five one-minute stages and finishes at 5:00',()=>{
  const f=fixture()
  for(const [ms,era] of [[0,0],[59999,0],[60000,1],[119999,1],[120000,2],[179999,2],[180000,3],[239999,3],[240000,4],[299999,4]]){
   tickExperience(f.room,f.at+ms)
   const s=snapshotExperience(f.room,f.p.id,f.at+ms)
   expect(s.experience!.era).toBe(era);expect(s.duration).toBe(300000);expect(s.phase).toBe('racing')
  }
  tickExperience(f.room,f.at+300000)
  const s=snapshotExperience(f.room,f.p.id,f.at+300000)
  expect(s.phase).toBe('finished');expect(s.experience!.era).toBe(4);expect(s.experience!.elapsed).toBe(300000)
 })
 it('creates an isolated five-minute room without obstacles and caps entry at fifty',()=>{
  const r=createExperience(1000);expect(r.duration).toBe(300000);expect(r.hazards).toEqual([])
  for(let i=0;i<50;i++)joinExperience(r,'Nhóm '+i,'green',1000)
  expect(roomEntry(r).available).toBe(false);expect(()=>joinExperience(r,'Người 51','green')).toThrow('50')
  const other=createExperience();expect(()=>joinExperience(other,'Trùng tên','green')).not.toThrow()
  expect(()=>joinExperience(createExperience(),'a'.repeat(33),'green')).toThrow('32')
  // A persisted lobby from the previous release must start with the new rule.
  r.duration=720000;startExperience(r,1000)
  expect(r.duration).toBe(300000);expect(snapshotExperience(r).endsAt-r.startedAt).toBe(300000)
 })
 it('does not open or time out a question before the player presses the question button',()=>{
  const f=fixture();tickExperience(f.room,f.at+19000);expect(snapshotExperience(f.room,f.p.id).experience?.quiz?.phase).toBe('ready');expect(f.p.answered).toBe(0)
  openQuestion(f.room,f.p,f.at+19000);const s=snapshotExperience(f.room,f.p.id,f.at+19000);expect(s.question?.deadline).toBe(f.at+19000+s.question!.ms!)
  expect(s.question).not.toHaveProperty('correctOptionId');expect(s.players[0]).not.toHaveProperty('token');expect(s.players[0]).not.toHaveProperty('deck')
  expect(snapshotExperience(f.room).experience?.quiz).toBeUndefined()
 })
 it('awards an integer 10–25 once and preserves score ratios with no spending',()=>{
  const f=fixture(3);openQuestion(f.room,f.p,f.at);const reward=snapshotExperience(f.room,f.p.id).experience!.quiz!.reward;answer(f)
  expect(Number.isInteger(reward)).toBe(true);expect(reward).toBeGreaterThanOrEqual(10);expect(reward).toBeLessThanOrEqual(25);expect(f.p.points).toBe(reward)
  expect(()=>answer(f)).toThrow();expect(f.p.points).toBe(reward)
  f.room.players.forEach((p,i)=>changePoints(f.room,p,[2000,1500,1000][i]-p.points,'fixture',0))
  const s=snapshotExperience(f.room);expect(s.players[0].points/s.players[1].points).toBeCloseTo(4/3);expect(s.players[0].points/s.players[2].points).toBe(2)
  tickExperience(f.room,f.at+1000);expect(f.room.players.map(p=>p.points)).toEqual([2000,1500,1000])
 })
 it('locks wrong answers for ten seconds, then exposes only one fresh timed question',()=>{
  const f=fixture();openQuestion(f.room,f.p,f.at);const first=snapshotExperience(f.room,f.p.id).question!.id;answer(f,false)
  expect(snapshotExperience(f.room,f.p.id).question).toBeUndefined();expect(()=>openQuestion(f.room,f.p,f.at+9999)).toThrow()
  tickExperience(f.room,f.at+10000);const second=snapshotExperience(f.room,f.p.id,f.at+10000);expect(second.question!.id).not.toBe(first);expect(second.question!.deadline).toBe(f.at+10000+second.question!.ms!)
  expect(()=>submitAnswer(f.room,f.p,first,'a',f.at+10001)).toThrow('đã đổi')
 })
 it('arms a single star before the next question, doubles its reward, and never charges a stake',()=>{
  const f=fixture();armHope(f.room,f.p,f.at);expect(f.p.points).toBe(0);openQuestion(f.room,f.p,f.at);const reward=snapshotExperience(f.room,f.p.id).experience!.quiz!.reward
  expect(()=>armHope(f.room,f.p,f.at)).toThrow();answer(f);expect(f.p.points).toBe(reward*2);expect(f.p.starUsed).toBe(true);expect(f.p.starArmed).toBe(false)
 })
 it('deducts the prospective reward on a star failure, floors points and emits the actual recoil',()=>{
  const f=fixture();changePoints(f.room,f.p,5,'fixture',0);armHope(f.room,f.p,f.at);openQuestion(f.room,f.p,f.at);answer(f,false)
  expect(f.p.points).toBe(0);const event=snapshotExperience(f.room,f.p.id).me!.scoreEvents!.at(-1)!;expect(event.delta).toBe(-5);expect(f.room.experienceState.turns[f.p.id].events.at(-1)).toMatchObject({before:5,after:0})
 })
 it('allows an unused star during wrong lock and applies it to the next question',()=>{
  const f=fixture();openQuestion(f.room,f.p,f.at);answer(f,false);armHope(f.room,f.p,f.at+1);tickExperience(f.room,f.at+10000);expect(f.p.starArmed).toBe(true)
 })

 it('pauses question and stage timers together without giving repeated pause rewards',()=>{
  const f=fixture();openQuestion(f.room,f.p,f.at);const ms=snapshotExperience(f.room,f.p.id).question!.ms!;pauseExperience(f.room,true,f.at+1000);tickExperience(f.room,f.at+61000);expect(snapshotExperience(f.room,f.p.id).experience?.elapsed).toBe(1000)
  expect(()=>submitAnswer(f.room,f.p,'fake','a',f.at+61000)).toThrow('tạm dừng');pauseExperience(f.room,false,f.at+61000);expect(f.room.endsAt).toBe(f.at+R.durationMs+60000)
  tickExperience(f.room,f.at+60000+ms-1);expect(snapshotExperience(f.room,f.p.id).experience?.quiz?.phase).toBe('question')
  tickExperience(f.room,f.at+60000+ms);expect(snapshotExperience(f.room,f.p.id).experience?.quiz?.phase).toBe('wrong');expect(f.p.points).toBe(0)
 })

})
