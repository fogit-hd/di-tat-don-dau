import { expect, it } from 'vitest'
import { performance } from 'node:perf_hooks'
import { createExperience, joinExperience, startExperience, customizeExperience, tickExperience, openQuestion, submitAnswer, chooseChoice, chooseTarget, experienceSnapshotContext, roomEntry, openTreasure, targetTreasure, continueTreasure } from './engine'
import { MAIN_QUESTIONS, BONUS_QUESTIONS } from './questions'
import { applySharedPacket, fullSharedPacket, mergeExperience } from '../contracts'

const bytes=(value:unknown)=>Buffer.byteLength(JSON.stringify(value))
it('runs 50 individual players for 150 seconds within the publish budgets',()=>{
 const room=createExperience(1000)
 for(let i=0;i<50;i++){const p=joinExperience(room,'\u1ee9'.repeat(30)+String(i).padStart(2,'0'),'green',1000);customizeExperience(room,p,{color:'green',glasses:'helmet',scarf:'satchel'})}
 expect(roomEntry(room)).toMatchObject({count:50,available:false})
 expect(()=>joinExperience(room,'Người chơi 51','green',1000)).toThrow('đủ 50 người chơi')
 expect(new Set(room.players.map(p=>room.experienceState.turns[p.id].raceDepth)).size).toBe(50)
 startExperience(room,1000)
 let seed=42
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
 const paths=new Set<string>()
 let maxShared=0,maxPrivate=0
 for(let elapsed=0;elapsed<=150000;elapsed+=250){
  const now=4000+elapsed;tickExperience(room,now)
  for(const p of room.players){
   let t=room.experienceState.turns[p.id]
   if(t.phase==='ready')openQuestion(room,p,now)
   t=room.experienceState.turns[p.id]
   if(t.phase==='question'&&random()<.12){
    const q=t.bonusIndex===undefined?MAIN_QUESTIONS[p.deck[p.cursor]]:BONUS_QUESTIONS[t.bonusIndex]
    submitAnswer(room,p,`${q.id}:${t.cycle}`,random()<.7?q.correctOptionId:q.options.filter(o=>!t.eliminated?.includes(o.id))[Math.floor(random()*q.options.filter(o=>!t.eliminated?.includes(o.id)).length)].id,now)
   }
   if(t.phase==='treasure'){
    const chest=t.treasures![0]
    if(chest.phase==='ready')openTreasure(room,p,chest.id,Math.floor(random()*3),now)
    else if(chest.phase==='target')targetTreasure(room,p,chest.id,room.players.find(q=>q.id!==p.id)!.id,now)
    else if(chest.phase==='result')continueTreasure(room,p,chest.id,now)
   }
   if(t.phase==='choice'){
    const view=experienceSnapshotContext(room,now).privatePart(p.id)
    const available=(['self','help','request'] as const).filter(k=>view.experience.choices?.[k].available)
    const choice=available[Math.floor(random()*available.length)];paths.add(choice);chooseChoice(room,p,choice,now)
   }
   if(t.phase==='target'){
    const candidates=experienceSnapshotContext(room,now).privatePart(p.id).experience.candidates!.filter(c=>!c.blocked)
    chooseTarget(room,p,candidates[Math.floor(random()*candidates.length)].id,now)
   }
  }
  const build=experienceSnapshotContext(room,now)
  maxShared=Math.max(maxShared,bytes(build.shared))
  for(const p of room.players)maxPrivate=Math.max(maxPrivate,bytes({revision:room.revision||0,data:build.privatePart(p.id,true)}))
 }
 expect([...paths].sort()).toEqual(['help','request','self'])
 const measurements:number[]=[]
 for(let i=0;i<20;i++){
  const start=performance.now(),build=experienceSnapshotContext(room,154000)
  JSON.stringify(build.shared)
  for(const p of room.players)JSON.stringify(build.privatePart(p.id,true))
  measurements.push(performance.now()-start)
 }
 const average=measurements.reduce((a,b)=>a+b,0)/measurements.length
 const build=experienceSnapshotContext(room,154000),own=build.privatePart(room.players[0].id,true)
 const merged=mergeExperience(build.shared,own)
 expect(merged.me?.points).toBe(room.players[0].points)
 expect(merged.players[0]).not.toHaveProperty('speed')
 expect(merged.players.every(p=>(p.scoreEvents?.length||0)<=3)).toBe(true)
 expect(own).not.toHaveProperty('players')
 console.info(`[capacity-50] max shared=${maxShared} B; max private packet=${maxPrivate} B; merged HTTP=${bytes(build.snapshot(room.players[0].id))} B; shared + 50 private build/serialize avg=${average.toFixed(3)} ms (target 5, CI ceiling 15)`)
 expect(maxShared).toBeLessThanOrEqual(12*1024)
 // The realtime full packet (join-order roster + rank slots) rebuilds the same ranked view.
 const wire=fullSharedPacket(build.shared,room.players.map(p=>p.id))
 expect(bytes(wire)).toBeLessThanOrEqual(12*1024)
 expect(applySharedPacket(undefined,wire)?.players).toEqual(build.shared.players)
 expect(maxPrivate).toBeLessThanOrEqual(4*1024)
 expect(average).toBeLessThan(15)
},30_000)
