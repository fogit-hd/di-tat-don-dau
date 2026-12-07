import { createTestExperience, TEST_QUESTIONS, responseFor } from './test-quiz-set'
import { describe,expect,it,vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import { fixture,choiceTurn,answer,view } from './v2-fixture'
import { joinExperience,startExperience,tickExperience,armHope,chooseChoice,chooseTarget,customizeExperience } from './engine'
import { unityTarget,questionDurationMs,EXPERIENCE_RULES as R } from '../experience-contracts'
const DUCK_QUESTIONS = TEST_QUESTIONS

describe('playtest balance (D6FFE79)',()=>{
 it('unity target rises per stage: 145/165/175/185/200 for 50 players',()=>{
  expect([1,2,3,4,5].map(s=>unityTarget(50,s))).toEqual([145,165,175,185,200])
  expect(unityTarget(50,0)).toBe(145);expect(unityTarget(50,9)).toBe(200)
 })
 it('settles stage 1 with the stage target: a bar of 150 wins with 50 players',()=>{
  const r=fixture(50);expect(view(r).experience!.unity.target).toBe(145)
  r.experienceState.bar=150;tickExperience(r,64000)
  expect(r.experienceState.outcomes[0]).toMatchObject({stage:1,bar:150,target:145,full:true})
  expect(view(r).experience!.unity.target).toBe(165)
 })
 it('gives long questions more time, always between 10 and 18 seconds',()=>{
  const all=DUCK_QUESTIONS.filter(q=>q.type==='SINGLE').map(questionDurationMs)
  for(const ms of all){expect(ms).toBeGreaterThanOrEqual(R.questionMs);expect(ms).toBeLessThanOrEqual(18000);expect(ms%500).toBe(0)}
  const short={type:'SINGLE' as const,prompt:'Ai?',options:[{text:'A'},{text:'B'}]},long={type:'SINGLE' as const,prompt:'x'.repeat(240),options:[{text:'y'.repeat(60)}]}
  expect(questionDurationMs(short)).toBe(10000);expect(questionDurationMs(long)).toBe(18000)
  expect(all.length).toBeGreaterThan(0)
 })
 it('arms the star during choice and doubles the next question',()=>{
  const r=fixture(1),p=r.players[0];answer(r)
  expect(view(r).experience!.quiz!.phase).toBe('choice')
  armHope(r,p,4000);expect(p.starArmed).toBe(true)
  chooseChoice(r,p,'self',4000);tickExperience(r,4000+R.waitMs)
  const reward=view(r).experience!.quiz!.reward,before=p.points
  answer(r,0,true,4000+R.waitMs);expect(p.points-before).toBe(reward*2);expect(p.starUsed).toBe(true)
 })
 it('accepts a help target up to 6 places below after ranks shift, rejects 7 below and anyone above',()=>{
  const pick=(targetIndex:number,chooser=0)=>{const r=fixture(10),p=choiceTurn(r,chooser);chooseChoice(r,p,'help',4000);return ()=>chooseTarget(r,p,r.players[targetIndex].id,4000)}
  expect(pick(4)).not.toThrow()
  expect(pick(6)).not.toThrow()
  expect(pick(7)).toThrow()
  expect(pick(1,3)).toThrow()
 })
 it('saves appearance during the countdown and refuses once racing',()=>{
  const room=createTestExperience(1000),p=joinExperience(room,'Vịt','green',1000);startExperience(room,1000)
  expect(room.phase).toBe('countdown');customizeExperience(room,p,{color:'blue'});expect(p.color).toBe('blue')
  tickExperience(room,4000);expect(room.phase).toBe('racing')
  expect(()=>customizeExperience(room,p,{color:'green'})).toThrow()
 })
})
