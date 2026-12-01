import type { ExperienceSnapshot } from '../contracts'
import { elapsedTime } from './motion'

/** Presentation only: advance every Phaser frame, reconcile packet clocks gently. */
export class RenderClock {
 private snapshot?:ExperienceSnapshot
 private value=0
 private target=0
 update(s:ExperienceSnapshot,now:number,delta:number){
  const running=s.phase==='racing'&&!s.experience?.paused
  const dt=Math.max(0,Math.min(delta,80))
  if(!this.snapshot||!running||this.snapshot.phase!==s.phase||this.snapshot.experience?.paused!==s.experience?.paused){
   this.value=this.target=elapsedTime(s,now)
  }else{
   const previous=this.value
   this.value+=dt
   this.target+=dt
   if(s!==this.snapshot)this.target=elapsedTime(s,now)
   this.value=Math.max(previous,this.value+(this.target-this.value)*(1-Math.exp(-dt/350)))
  }
  this.snapshot=s
  return Math.min(s.duration,Math.max(0,this.value))
 }
}
