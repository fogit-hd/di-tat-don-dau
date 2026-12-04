import type { ExperienceSnapshot } from '../contracts'

const receipts=new WeakMap<ExperienceSnapshot,number>()
/** Stamp at transport receipt, before React effects or audio startup can delay the host UI. */
export function stampPresentationTime(snapshot:ExperienceSnapshot,localNow=performance.now()){receipts.set(snapshot,localNow)}
export function presentationTime(snapshot:ExperienceSnapshot,fallback:number,localNow?:number){
 const received=receipts.get(snapshot)
 return received===undefined?fallback:snapshot.serverTime+Math.max(0,(localNow??performance.now())-received)
}
