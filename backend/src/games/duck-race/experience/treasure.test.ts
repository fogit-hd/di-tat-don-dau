import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto',async original=>({...await original<typeof import('node:crypto')>(),randomInt:vi.fn()}))
import { randomInt, randomUUID } from 'node:crypto'
import { fixture, answer, view, score } from './v2-fixture'
import { dropTreasure, openTreasure, targetTreasure, continueTreasure, tickExperience, pauseExperience, openQuestion, chooseChoice, endExperience, snapshotExperience, submitAnswer } from './engine'
const draw=vi.mocked(randomInt as (min:number,max?:number)=>number)
afterEach(()=>draw.mockReset())
function setup(n=3){draw.mockImplementation((min,max)=>max===undefined?0:min);return fixture(n)}
function found(r:ReturnType<typeof fixture>,at=4000){draw.mockReturnValueOnce(0);dropTreasure(r,randomUUID(),at);return view(r).experience!.treasure!}
function opened(r:ReturnType<typeof fixture>,roll:number){const chest=found(r);openTreasure(r,r.players[0],chest.id,1,4000);draw.mockReturnValueOnce(roll);tickExperience(r,4840);return view(r).experience!.treasure!}

describe('server-owned treasure and challenge hints',()=>{
 it('rolls exactly five of two hundred discovery outcomes (2.5%) on a correct normal answer',()=>{
  let wins=0
  for(let roll=0;roll<200;roll++){
   const r=setup();openQuestion(r,r.players[0],4000);draw.mockClear();draw.mockReturnValueOnce(roll);answer(r)
   expect(draw.mock.calls[0]).toEqual([200])
   if(view(r).experience!.treasure)wins++
  }
  expect(wins).toBe(5)
 })
 it('does not roll treasure on a wrong answer or a challenge answer',()=>{
  const r=setup();draw.mockClear();answer(r,0,false)
  expect(draw.mock.calls.filter(c=>c.length===1&&c[0]===200)).toHaveLength(0)
  const t=r.experienceState.turns[r.players[0].id];t.phase='ready';t.bonusPending=true
  openQuestion(r,r.players[0],4001);expect(view(r).experience!.quiz!.reward).toBe(40)
  draw.mockClear();answer(r,0,true,4001)
  expect(draw.mock.calls.filter(c=>c.length===1&&c[0]===200)).toHaveLength(0)
  expect(view(r).experience!.hintAvailable).toBe(true)
 })
 it('awards 25 swap, 25 double and 50 gift outcomes out of 100 opening draws',()=>{
  const counts={swap:0,double:0,gift:0}
  for(let roll=0;roll<100;roll++){const r=setup();const chest=opened(r,roll);counts[chest.reward!]++}
  expect(counts).toEqual({swap:25,double:25,gift:50})
 })
 it('does not pay before opening finishes, doubles the current balance once and persists the receipt',()=>{
  const r=setup(),p=r.players[0],chest=found(r)
  score(r,0,480);openTreasure(r,p,chest.id,0,4000);openTreasure(r,p,chest.id,2,4001)
  score(r,0,600);expect(p.points).toBe(600)
  draw.mockReturnValueOnce(25);tickExperience(r,4840)
  expect(p.points).toBe(1200);expect(view(r).experience!.treasure).toMatchObject({phase:'result',reward:'double',before:600,after:1200,index:0})
  const saved:typeof r=JSON.parse(JSON.stringify(r));openTreasure(saved,saved.players[0],chest.id,1,4841);tickExperience(saved,4842)
  expect(saved.players[0].points).toBe(1200)
  continueTreasure(saved,saved.players[0],chest.id,4842)
  expect(()=>openTreasure(saved,saved.players[0],chest.id,1,4843)).toThrow()
  expect(saved.players[0].points).toBe(1200)
 })
 it('waits for an explicit target, swaps both X and ground Y, conserves total points and rejects self/unknown/replay',()=>{
  const r=setup(10),p=r.players[0],target=r.players[9]
  const chest=opened(r,0),before=r.players.map(p=>p.points),depths=r.players.map(p=>r.experienceState.turns[p.id].raceDepth)
  expect(chest.phase).toBe('target');expect(r.players.map(p=>p.points)).toEqual(before)
  expect(()=>targetTreasure(r,p,chest.id,p.id,4840)).toThrow()
  expect(()=>targetTreasure(r,p,chest.id,'missing',4840)).toThrow()
  targetTreasure(r,p,chest.id,target.id,4840)
  expect(p.points).toBe(before[9]);expect(target.points).toBe(before[0])
  expect(p.x).toBe(before[9]*3.2);expect(target.x).toBe(before[0]*3.2)
  expect(r.experienceState.turns[p.id].raceDepth).toBe(depths[9])
  expect(r.experienceState.turns[target.id].raceDepth).toBe(depths[0])
  expect(r.players.reduce((n,p)=>n+p.points,0)).toBe(before.reduce((a,b)=>a+b,0))
  targetTreasure(r,p,chest.id,r.players[1].id,4841);expect(p.points).toBe(before[9])
  expect(view(r).experience!.notices!.at(-1)!.text).toBe(`Đã hoán đổi điểm và vị trí với ${target.name}`)
  expect(view(r,9).experience!.notices!.at(-1)!.text).toContain(p.name)
 })
 it('uses +200 for a solo swap and awards gifts once',()=>{
  for(const roll of [0,50,99]){const r=setup(1),before=r.players[0].points;const chest=opened(r,roll);expect(r.players[0].points-before).toBe(200);expect(chest.reward).toBe('gift')}
 })
 it('queues host drops, deduplicates request ids, exposes announcements to host only',()=>{
  const r=setup(),id=randomUUID();draw.mockReturnValueOnce(0);dropTreasure(r,id,4000)
  dropTreasure(r,id,4001)
  expect(view(r).experience!.treasurePending).toBe(1)
  expect(snapshotExperience(r).experience!.treasureFinds).toHaveLength(1)
  expect(view(r).experience!.treasureFinds).toBeUndefined()
  expect(view(r,1).experience!.treasure).toBeUndefined()
  draw.mockReturnValueOnce(0);dropTreasure(r,randomUUID(),4002)
  expect(view(r).experience!.treasurePending).toBe(2)
 })
 it('finishes an in-flight question before showing a host drop and restores the remaining wrong lock',()=>{
  const r=setup(),p=r.players[0];openQuestion(r,p,4000);const deadline=r.experienceState.turns[p.id].until
  const id=randomUUID();draw.mockReturnValueOnce(0);dropTreasure(r,id,4001)
  expect(view(r).experience!.quiz!.phase).toBe('question');expect(view(r).experience!.treasure).toBeUndefined()
  answer(r,0,false,4002);expect(view(r).experience!.quiz!.phase).toBe('treasure')
  const chest=view(r).experience!.treasure!;openTreasure(r,p,chest.id,0,4002);draw.mockReturnValueOnce(50);tickExperience(r,4842)
  continueTreasure(r,p,chest.id,4842)
  expect(view(r).experience!.quiz!.phase).toBe('wrong')
  expect(r.experienceState.turns[p.id].until).toBe(10842)
  expect(deadline).toBeGreaterThan(2)
 })
 it('restores an opening queue after reload and resumes the original choice only after every chest',()=>{
  const room=setup(),p=room.players[0]
  // No natural discovery: preserve the choice earned by the correct answer.
  openQuestion(room,p,4000);draw.mockReturnValueOnce(99);answer(room)
  expect(view(room).experience!.quiz!.phase).toBe('choice')
  const first=found(room);found(room)
  openTreasure(room,p,first.id,0,4000)
  const r:typeof room=JSON.parse(JSON.stringify(room)),duck=r.players[0]
  draw.mockReturnValueOnce(50);tickExperience(r,4840)
  continueTreasure(r,duck,first.id,4840)
  expect(view(r).experience!.quiz!.phase).toBe('treasure')
  const second=view(r).experience!.treasure!
  expect(second.id).not.toBe(first.id);expect(second.phase).toBe('ready')
  openTreasure(r,duck,second.id,2,4840);draw.mockReturnValueOnce(50);tickExperience(r,5680)
  continueTreasure(r,duck,second.id,5680)
  expect(view(r).experience!.quiz!.phase).toBe('choice')
  expect(view(r).experience!.treasure).toBeUndefined()
  expect(duck.points).toBe(p.points+400)
 })
 it('freezes opening during pause and never settles rewards after host ends the room',()=>{
  const r=setup(),p=r.players[0],chest=found(r),before=p.points;openTreasure(r,p,chest.id,0,4000)
  pauseExperience(r,true,4100);tickExperience(r,9000);expect(p.points).toBe(before)
  pauseExperience(r,false,9100);draw.mockReturnValueOnce(50);tickExperience(r,13840);expect(p.points).toBe(before+200)
  const other=setup(),pending=found(other);openTreasure(other,other.players[0],pending.id,0,4000)
  endExperience(other,'host',4100);const balance=other.players[0].points;tickExperience(other,5000);expect(other.players[0].points).toBe(balance)
  expect(()=>dropTreasure(other,randomUUID(),5000)).toThrow()
 })
 it('gives one nonstacking hint on challenge success, consumes it only on a normal question and never exposes answer keys',()=>{
  const r=setup(),p=r.players[0],t=r.experienceState.turns[p.id];t.bonusPending=true
  openQuestion(r,p,4000);const before=p.points;answer(r)
  expect(p.points-before).toBe(40);expect(view(r).experience!.hintAvailable).toBe(true)
  tickExperience(r,9000);const s=view(r),q=s.question!
  expect(q.eliminated).toHaveLength(2);expect(new Set(q.eliminated).size).toBe(2)
  expect(q.eliminated!.every(id=>q.options.some(o=>o.id===id))).toBe(true)
  expect(s.experience!.hintAvailable).toBeFalsy()
  const beforeAttempt=p.answered,balance=p.points
  expect(()=>submitAnswer(r,p,q.id,{optionId:q.eliminated![0]},9000)).toThrow('Gợi ý loại')
  expect(p.answered).toBe(beforeAttempt);expect(p.points).toBe(balance)
  const restored:typeof r=JSON.parse(JSON.stringify(r))
  expect(view(restored).question!.eliminated).toEqual(q.eliminated)
  expect(JSON.stringify(q)).not.toContain('correctOptionId')
  expect(snapshotExperience(r).question).toBeUndefined()
  expect(()=>chooseChoice(r,p,'self',9000)).toThrow()
 })
})
