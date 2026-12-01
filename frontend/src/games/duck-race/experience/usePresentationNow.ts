import { useEffect, useState } from 'react'
import type { ExperienceSnapshot } from '../contracts'

/** Subscribe inside the time display, so the host's room does not tick at 12.5Hz. */
export function usePresentationNow(snapshot:ExperienceSnapshot|null){
 const [sample,setSample]=useState(()=>({snapshot,now:snapshot?.serverTime??0}))
 useEffect(()=>{
  if(!snapshot)return
  if(snapshot.phase!=='racing'&&snapshot.phase!=='countdown'||snapshot.experience?.paused)return
  const at=performance.now(),timer=setInterval(()=>setSample({snapshot,now:snapshot.serverTime+performance.now()-at}),80)
  return()=>clearInterval(timer)
 },[snapshot])
 return sample.snapshot===snapshot?sample.now:snapshot?.serverTime??0
}
