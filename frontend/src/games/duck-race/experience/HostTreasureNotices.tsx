import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ExperienceSnapshot } from '../contracts'
import type { TreasureFind } from '../experience-contracts'
import { TreasureAnnouncement } from './TreasureAnnouncement'

export function HostTreasureNotices({snapshot:s,reduced}:{snapshot:ExperienceSnapshot;reduced:boolean}){
 const owner=useRef(''),seen=useRef(new Set<string>()),[queue,setQueue]=useState<TreasureFind[]>([])
 const events=s.experience?.treasureFinds
 useEffect(()=>{
  // Initial/reloaded history is not a new discovery. Reconnect retains the seen IDs.
  if(owner.current!==s.code){owner.current=s.code;seen.current=new Set((events??[]).map(e=>e.id));setQueue([]);return}
  const fresh=(events??[]).filter(event=>{
   if(seen.current.has(event.id))return false
   seen.current.add(event.id)
   return (s.experience?.elapsed??0)-event.at<6000
  })
  if(fresh.length)setQueue(previous=>[...previous,...fresh])
  if(seen.current.size>512)seen.current=new Set([...seen.current].slice(-128))
 },[events,s.code,s.experience?.elapsed])
 const done=useCallback(()=>setQueue(previous=>previous.slice(1)),[])
 const arena=queue.length?document.querySelector('.q4-host-arena'):null
 return queue[0]&&arena?createPortal(<div className="q4-host-treasure-layer"><TreasureAnnouncement key={queue[0].id} name={queue[0].name} reduced={reduced} onDone={done}/></div>,arena):null
}
