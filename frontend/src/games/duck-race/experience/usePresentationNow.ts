import { useEffect, useState } from 'react'
import type { ExperienceSnapshot } from '../contracts'
import { presentationTime } from './presentation-time'

/** Subscribe inside the time display, so the host's room does not tick at 12.5Hz. */
export function usePresentationNow(snapshot:ExperienceSnapshot|null){
 const [sample,setSample]=useState(()=>({snapshot,now:snapshot?presentationTime(snapshot,snapshot.serverTime):0}))
 useEffect(()=>{
  if(!snapshot)return
  if(snapshot.phase!=='racing'&&snapshot.phase!=='countdown'||snapshot.experience?.paused)return
  const timer=setInterval(()=>setSample({snapshot,now:presentationTime(snapshot,snapshot.serverTime)}),80)
  return()=>clearInterval(timer)
 },[snapshot])
 return sample.snapshot===snapshot?sample.now:snapshot?presentationTime(snapshot,snapshot.serverTime):0
}
