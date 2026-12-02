import type { QuizRacerView, RaceSnapshot } from './contracts'
import { EXPERIENCE_RULES as R } from './experience-contracts'
export const WIND_IMPACT_MS = 800
const DASH_MS = 650
const CRUISE_GAIT = 1000/120

export function floatingScore(now:number,changedAt:number,delta:number){
 const age=now-changedAt,p=clamp(age/1100,0,1),eased=1-(1-p)**3
 return {visible:delta!==0&&age>=0&&age<1100,rise:36*eased,alpha:1-eased,text:(delta>0?'+':'−')+Math.abs(delta),color:delta>0?'#ffe191':'#ff8b78'}
}

export const elapsedTime=(s:Pick<RaceSnapshot, 'duration'|'experience'|'phase'|'serverTime'>,now:number)=>Math.min(s.duration,Math.max(0,(s.experience?.elapsed||0)+(s.phase==='racing'&&!s.experience?.paused?Math.max(0,now-s.serverTime):0)))
type Segment={from:number;to:number;at:number;ms:number;velocity:number}
export type Runner={id:string;score:number;offset:number;velocity:number;worldX:number;groundY:number;cruise:number;gait:number;seq:number;segment?:Segment;damage?:{at:number;from:number;to:number;ms:number};pose:string;frame:number;z:number;delta:number;changedAt:number}
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n))
export function damagePose(ms:number,slideMs=600){
 const progress=clamp(ms/slideMs,0,1)
 // Native knockout/0 is the rounded side-lying pose selected by the user.
 // No airborne fall, rotation, squash or body rescaling during the slide.
 if(ms<slideMs)return {pose:'knockout',frame:ms<slideMs/2?0:1,z:0,progress}
 if(ms<slideMs+140)return {pose:'land',frame:1,z:0,progress:1}
 return {pose:'walk_run',frame:0,z:0,progress:1}
}
/** Rendering-only model. Server snapshots remain the only source of score/rank. */
export class ScoreMotion {
 actors=new Map<string,Runner>();camera=0;private cameraFocus?:string;private cameraOffset=0;private time:number|null=null
 private sample(a:Runner,now:number){
  const s=a.segment;if(!s)return
  const p=clamp((now-s.at)/s.ms,0,1),seconds=s.ms/1000
  a.offset=(2*p**3-3*p*p+1)*s.from+(p**3-2*p*p+p)*seconds*s.velocity+(-2*p**3+3*p*p)*s.to
  a.velocity=((6*p*p-6*p)*s.from+(3*p*p-4*p+1)*seconds*s.velocity+(-6*p*p+6*p)*s.to)/seconds
  if(p===1){a.offset=s.to;a.velocity=0;a.segment=undefined}
 }
 update(players:Pick<QuizRacerView, 'id'|'points'|'y'|'scoreEvents'>[],now:number,focusId:string|undefined,width:number,zoom:number,reduced=false){
  const dt=this.time===null?0:Math.max(0,now-this.time)/1000;this.time=now
  const ids=new Set(players.map(p=>p.id));for(const id of this.actors.keys())if(!ids.has(id))this.actors.delete(id)
  for(const p of players){
   let a=this.actors.get(p.id)
   if(!a){a={id:p.id,score:p.points,offset:p.points*R.pixelsPerPoint,velocity:0,worldX:0,groundY:p.y??0,cruise:now/1000*R.cruiseSpeed,gait:0,seq:p.scoreEvents?.at(-1)?.seq||0,pose:'walk_run',frame:0,z:0,delta:0,changedAt:-Infinity};this.actors.set(p.id,a)}
   this.sample(a,now)
   // Sample an interrupted slide before extending its remaining distance.
   if(a.damage&&now>=a.damage.at){const pose=damagePose(now-a.damage.at,a.damage.ms);a.offset=a.damage.from+(a.damage.to-a.damage.from)*pose.progress}
   const fresh=(p.scoreEvents||[]).filter(e=>e.seq>a!.seq).sort((a,b)=>a.seq-b.seq)
   a.groundY=p.y??0
   const scoreDelta=p.points-a.score
   // The transport retains only three events. A net deduction must still read
   // as damage when a snapshot gap has evicted the negative event.
   const gap=!!fresh.length&&fresh[0].seq>a.seq+1
   const retainedLoss=fresh.reduce((sum,event)=>sum+Math.min(0,event.delta),0)
   const negative=gap&&scoreDelta<0?scoreDelta:retainedLoss||Math.min(0,scoreDelta)
   if(fresh.length)a.seq=fresh.at(-1)!.seq
   if(negative<0&&!reduced){
    const to=gap&&scoreDelta<0?p.points*R.pixelsPerPoint:(a.damage?.to??a.offset)+negative*R.pixelsPerPoint
    const impactDelay=!a.damage&&fresh.some(event=>event.delta<0&&event.fx==='wind')?WIND_IMPACT_MS:0
    a.damage={at:now+impactDelay,from:a.offset,to,ms:600};a.segment=undefined;a.velocity=0
   }
   if(scoreDelta||fresh.some(e=>e.delta!==0)){a.delta=scoreDelta||fresh.at(-1)!.delta;a.changedAt=now;a.score=p.points}
   const target=p.points*R.pixelsPerPoint
   if(reduced)a.damage=undefined
   const wasSliding=!!a.damage&&now>=a.damage.at
   if(a.damage&&now<a.damage.at){a.pose='walk_run';a.z=0;a.gait+=Math.min(dt,.12)*CRUISE_GAIT;a.frame=Math.floor(a.gait)%4}
   else if(a.damage){const age=now-a.damage.at,pose=damagePose(age,a.damage.ms);a.offset=a.damage.from+(a.damage.to-a.damage.from)*pose.progress;a.pose=pose.pose;a.frame=pose.frame;a.z=0
    if(age>=a.damage.ms+140){a.damage=undefined;a.pose='walk_run'}
   }
   if(!a.damage){
    if(reduced){a.offset=target;a.segment=undefined;a.velocity=0}
    else if((!a.segment||a.segment.to!==target)&&Math.abs(target-a.offset)>.01){
     // Initial tangent gives exactly easeOutCubic; interrupted dashes preserve
     // the sampled velocity and position while reaching the new target in 650ms.
     const velocity=a.segment?a.velocity:3*(target-a.offset)/(DASH_MS/1000)
     a.segment={from:a.offset,to:target,at:now,ms:DASH_MS,velocity};a.velocity=velocity
    }
    a.pose=reduced?'idle':'walk_run';a.z=0;a.gait+=Math.min(dt,.12)*CRUISE_GAIT*(a.segment?2:1);a.frame=Math.floor(a.gait)%4
   }
   // Hold the common cruise while lying down: even a tiny penalty visibly
   // moves backwards. Resume/catch up smoothly after standing, never teleport.
   if(!wasSliding){const cruise=now/1000*R.cruiseSpeed;a.cruise=reduced?cruise:cruise-(cruise-(a.cruise+dt*R.cruiseSpeed))*Math.exp(-Math.min(dt,.12)/.8)}
   a.worldX=250+a.cruise+a.offset
  }
  const focus=this.actors.get(focusId||'')||this.actors.get(players[0]?.id)
  if(focus){
   if(this.cameraFocus!==focus.id||reduced){this.cameraOffset=focus.offset;this.cameraFocus=focus.id}
   else this.cameraOffset+=(focus.offset-this.cameraOffset)*(1-Math.exp(-Math.min(dt,.12)/1))
   // Track cruise directly; follow score movement separately over about 1s so
   // the viewer sees their own dash/recoil relative to the road and other ducks.
   this.camera=Math.max(0,250+focus.cruise+this.cameraOffset-width*.38/zoom)
  }
 }
}
