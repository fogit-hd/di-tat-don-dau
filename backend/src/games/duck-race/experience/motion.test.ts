import { describe, expect, it } from 'vitest'
import { ScoreMotion,damagePose,WIND_IMPACT_MS,floatingScore } from '../score-motion'
import type { RacerView } from '../contracts'
const player=(points=500,seq=0,delta=0)=>({id:'one',points,scoreEvents:seq?[{seq,at:0,before:points-delta,after:points,delta,reason:'test'}]:[]}) as RacerView
describe('native score-coordinate movement',()=>{
 it('dashes with easeOutCubic in 650ms and at least twice cruise gait even for one point',()=>{
  for(const gain of [1,100]){
   const m=new ScoreMotion();m.update([player()],0,'one',960,1);const p=player(500+gain,1,gain)
   m.update([p],100,'one',960,1);const gait=m.actors.get('one')!.gait
   for(let t=110;t<425;t+=10)m.update([p],t,'one',960,1)
   m.update([p],425,'one',960,1);const a=m.actors.get('one')!
   expect(a.offset).toBeCloseTo(1600+gain*3.2*.875)
   expect(a.gait-gait).toBeGreaterThanOrEqual(.325/.060-1e-8)
   m.update([p],750,'one',960,1);expect(a.offset).toBe(1600+gain*3.2);expect(a.segment).toBeUndefined();expect(a.pose).toBe('walk_run')
  }
 })
 it('retargets an unfinished dash immediately without changing position or velocity',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1);m.update([player(600,1,100)],100,'one',960,1)
  m.update([player(600,1,100)],300,'one',960,1);const a=m.actors.get('one')!,{offset,velocity}=a
  m.update([player(650,2,50)],300,'one',960,1);expect(a.offset).toBe(offset);expect(a.velocity).toBeCloseTo(velocity)
  m.update([player(650,2,50)],950,'one',960,1);expect(a.offset).toBe(2080)
 })
 it('recovers knockout after a snapshot gap evicts the loss event',()=>{
  const m=new ScoreMotion();m.update([player(500,1,50)],0,'one',960,1)
  m.update([player(400,5,0)],3000,'one',960,1);expect(m.actors.get('one')!.pose).toBe('knockout')
  m.update([player(400,5,0)],3600,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1280)
 })
 it('keeps a focused dash visible while the camera follows cruise',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1);const a=m.actors.get('one')!,start=a.worldX-m.camera,p=player(600,1,100)
  m.update([p],100,'one',960,1);const camera=m.camera
  for(let t=110;t<425;t+=10)m.update([p],t,'one',960,1)
  m.update([p],425,'one',960,1);expect(a.worldX-m.camera-start).toBeGreaterThan(200);expect(m.camera-camera).toBeGreaterThanOrEqual(.325*140)
  for(let t=435;t<=9000;t+=10)m.update([p],t,'one',960,1)
  expect(a.worldX-m.camera).toBeCloseTo(start,0)
 })
 it('animates losses for all fifty runners, including nonleaders',()=>{
  const m=new ScoreMotion(),ps=Array.from({length:50},(_,i)=>({...player(),id:String(i)}))
  m.update(ps,0,'49',960,1);m.update(ps.map(p=>({...p,points:499,scoreEvents:[{seq:1,at:100,delta:-1}]})),100,'49',960,1)
  expect([...m.actors.values()].every(a=>a.pose==='knockout')).toBe(true)
 })


 it('waits for an incoming wind to touch the duck before starting its exact-distance recoil',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1)
  const hurt=player(450,1,-50);hurt.scoreEvents![0].fx='wind'
  m.update([hurt],16,'one',960,1)
  for(let t=32;t<16+WIND_IMPACT_MS;t+=16){m.update([hurt],t,'one',960,1);expect(m.actors.get('one')!.pose).toBe('walk_run');expect(m.actors.get('one')!.offset).toBe(1600)}
  m.update([hurt],16+WIND_IMPACT_MS,'one',960,1);expect(m.actors.get('one')!.pose).toBe('knockout')
  m.update([hurt],16+WIND_IMPACT_MS+700,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1440)
 })
 it('uses exact 3.2px point offsets and a common cruise without consuming score',()=>{const m=new ScoreMotion();m.update([player()],0,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1600);m.update([player()],1000,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1600);expect(m.actors.get('one')!.worldX).toBe(1990)})
 it('animates a gain continuously instead of teleporting',()=>{const m=new ScoreMotion();m.update([player()],0,'one',960,1);m.update([player(600,1,100)],16,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1600);for(let t=32;t<4000;t+=16)m.update([player(600,1,100)],t,'one',960,1);expect(m.actors.get('one')!.offset).toBe(1920)})
 it('slides the selected lying pose backwards by the exact loss with no airborne phase',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1);const start=m.actors.get('one')!.worldX
  m.update([player(350,1,-150)],16,'one',960,1)
  for(let t=32;t<616;t+=8){m.update([player(350,1,-150)],t,'one',960,1);const a=m.actors.get('one')!;expect(a.pose).toBe('knockout');expect(a.frame).toBe(t-16<300?0:1);expect(a.z).toBe(0);expect(a.offset).toBeCloseTo(1600-480*(t-16)/600)}
  m.update([player(350,1,-150)],616,'one',960,1);expect(m.actors.get('one')!.pose).toBe('land')
  expect(m.actors.get('one')!.offset).toBe(1120);expect(start-m.actors.get('one')!.worldX).toBe(480)
  m.update([player(350,1,-150)],700,'one',960,1);expect(m.actors.get('one')!.frame).toBe(1)
  m.update([player(350,1,-150)],1000,'one',960,1);expect(m.actors.get('one')!.damage).toBeUndefined();expect(m.actors.get('one')!.offset).toBe(1120)
 })
 it('extends an interrupted slide by the new loss without dropping the unfinished distance',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1);const start=m.actors.get('one')!.worldX
  m.update([player(400,1,-100)],16,'one',960,1);m.update([player(400,1,-100)],200,'one',960,1);const before=m.actors.get('one')!.worldX
  m.update([player(350,2,-50)],200,'one',960,1);expect(m.actors.get('one')!.worldX).toBe(before)
  m.update([player(350,2,-50)],1300,'one',960,1);expect(start-m.actors.get('one')!.worldX).toBe(480);expect(m.actors.get('one')!.offset).toBe(1120)
 })
 it('still moves backwards for a one-point deduction instead of cruising forwards',()=>{
  const m=new ScoreMotion();m.update([player()],0,'one',960,1);const start=m.actors.get('one')!.worldX
  m.update([player(499,1,-1)],16,'one',960,1);m.update([player(499,1,-1)],316,'one',960,1);expect(start-m.actors.get('one')!.worldX).toBeCloseTo(1.6)
  m.update([player(499,1,-1)],616,'one',960,1);expect(start-m.actors.get('one')!.worldX).toBeCloseTo(3.2)
 })
 it('does not replay old recoil on reconnect and respects reduced motion',()=>{
  const m=new ScoreMotion();m.update([player(350,1,-150)],1000,'one',390,.66);expect(m.actors.get('one')!.damage).toBeUndefined()
  m.update([player(300,2,-50)],1100,'one',390,.66,true);expect(m.actors.get('one')!.offset).toBe(960);expect(m.actors.get('one')!.pose).toBe('idle')
  m.update([player(400,3,100)],1200,'one',390,.66,true);expect(m.actors.get('one')!.offset).toBe(1280);expect(m.actors.get('one')!.segment).toBeUndefined()
  expect(damagePose(1360).pose).toBe('walk_run')
 })
 it('floats signed scores for 1100ms, rises 36px with cubic easing and fades',()=>{
  expect(floatingScore(100,100,25)).toMatchObject({visible:true,text:'+25',rise:0,alpha:1})
  expect(floatingScore(650,100,-25)).toMatchObject({visible:true,text:'−25',rise:31.5,alpha:.125,color:'#ff8b78'})
  expect(floatingScore(1200,100,25)).toMatchObject({visible:false,rise:36,alpha:0})
 })
})
