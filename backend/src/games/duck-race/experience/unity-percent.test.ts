import { describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import { fixture, answer, view, score } from './v2-fixture'
import { tickExperience, endExperience, experienceSnapshotContext } from './engine'

describe('authoritative unity percentages',()=>{
 it('adds one for each correct answer and merges all answer sources into one percent receipt',()=>{
  const r=fixture(50),p=r.players[0],t=r.experienceState.turns[p.id]
  answer(r)
  expect(view(r).experience).toMatchObject({myGiven:1,unity:{bar:1}})
  expect(view(r).experience!.notices).toHaveLength(1)
  expect(view(r).experience!.notices![0].text).toBe('Trả lời đúng · Khối +0,7%')
  t.phase='ready';t.streak=2;t.owes=true;t.bonusPending=true
  answer(r,0,true,4001)
  expect(view(r).experience).toMatchObject({myGiven:9,unity:{bar:9}})
  expect(view(r).experience!.notices!.filter(n=>n.title==='Trả lời đúng')).toHaveLength(2)
  expect(view(r).experience!.notices![1].text).toBe('Trả lời đúng · Chuỗi đúng · Đáp nghĩa · Thử thách kiến thức · Khối +5,5%')
  t.phase='ready';t.bonusIndex=undefined;answer(r,0,false,4002)
  expect(view(r).experience!.myGiven).toBe(9)
 })
 for(const full of [false,true])it.each([
  [0,1000,800],[1,1040,900],[2,1070,1000],[3,1070,1000],[4,1080,1000],[5,1080,1000],
 ])(`settles integer stage points %i at exact half/full boundaries (full=${full})`,(given,wind,storm)=>{
  // Stage three, one player: target 4, half share = 2 points, full share = 4.
  const r=fixture(1),p=r.players[0],t=r.experienceState.turns[p.id]
  r.experienceState.settledStages=2;r.experienceState.elapsed=120000
  r.experienceState.bar=full?4:2;t.given=given;score(r,0,1000)
  tickExperience(r,184000)
  expect(p.points).toBe(full?wind:storm)
  if(given===2){
   expect(view(r).experience!.notices!.at(-1)!.text).toContain('bạn góp 50%')
   if(full)expect(view(r).experience!.notices!.at(-1)!.text).toContain('(phần của bạn 100%)')
  }
  expect(view(r).experience!.myGiven).toBe(0)
 })
 it('selects the puller by total points, preserves totals on reset and transports stage points privately',()=>{
  const r=fixture(3),[a,b]=r.players
  Object.assign(r.experienceState.turns[a.id],{given:1,totalGiven:4})
  Object.assign(r.experienceState.turns[b.id],{given:3,totalGiven:6})
  const context=experienceSnapshotContext(r,4000)
  expect(context.privatePart(b.id).experience.myGiven).toBe(3)
  expect(context.shared.players.find(p=>p[0]===b.id)![10]).toBe(6)
  tickExperience(r,64000);endExperience(r,'host',64000)
  expect(view(r).experience!.puller).toEqual({id:b.id,name:b.name,contributions:6})
  expect(view(r,1).me!.contributions).toBe(6)
 })
})
