/** Unsmooth elapsed time; paused/hidden intervals never enter a ceremony timeline. */
export class ActiveFrameClock {
 private previous?:number
 step(now:number,active=true){
  const delta=this.previous===undefined?0:Math.max(0,now-this.previous)
  this.previous=now
  return active?delta:0
 }
 reset(){this.previous=undefined}
}
