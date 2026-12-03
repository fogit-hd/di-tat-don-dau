/** Rendering geometry only: these helpers never modify scores or ranks. */
export function fieldCamera(positions:number[],width:number,zoom:number):number|undefined {
  if(!positions.length||width<=160)return undefined
  const first=Math.max(...positions),last=Math.min(...positions)
  return (first-last)*zoom+160<=width+1e-7 ? (first+last)/2-width/(2*zoom) : undefined
}

export function roadGroundY(height:number,road:[number,number],groundY:number,size:number) {
  // Native origin is row 48; highest occupied row in idle/run/knockout-0/land-1 is 28.
  // Reserve the entire native body plus 8px of dirt, even on short viewports.
  const top=height*road[0]+20*size+8,bottom=Math.max(top,height*road[1]-2*size)
  return top+(bottom-top)*Math.max(0,Math.min(1,groundY/6))
}

export function sweepBase(age:number,width:number,height:number) {
  const t=Math.max(0,Math.min(1,age/2600)),start=-height*.55,end=width+height*.65
  return start+(end-start)*(.5-.5*Math.cos(Math.PI*t))
}

export function sweepFront(y:number,age:number,width:number,height:number,phases:number[]) {
  const a=height*.1,yy=y/height*Math.PI*2
  return sweepBase(age,width,height)+a*(.55*Math.sin(1.15*yy+age*.0031+phases[0])
    +.3*Math.sin(2.7*yy-age*.0052+phases[1])+.15*Math.sin(5.3*yy+age*.009+phases[2]))
}

/** Persistent host framing, independent of which player currently leads. */
export class HostCamera {
 private position:number|undefined
 update(positions:number[],width:number,zoom:number,delta:number,running:boolean,reduced:boolean){
  if(!positions.length)return this.position
  const target=fieldCamera(positions,width,zoom)??Math.max(0,Math.max(...positions)-width*.62/zoom)
  if(this.position===undefined||reduced)this.position=target
  else if(running){
   const dt=Math.max(0,Math.min(delta,80))/1000
   const distance=(target-this.position)*(1-Math.exp(-dt/.65))
   const maxStep=width/zoom*.8*dt
   this.position+=Math.max(-maxStep,Math.min(maxStep,distance))
  }
  return this.position
 }
}
