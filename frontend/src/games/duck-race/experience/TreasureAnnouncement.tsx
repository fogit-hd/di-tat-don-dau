import { useEffect, useRef } from 'react'
import './treasure.css'

/** One queued, server-authored discovery. Never reveals a chest reward before opening. */
export function TreasureAnnouncement({name,reduced,onDone}:{name:string;reduced:boolean;onDone:()=>void}){
 const element=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const card=element.current;if(!card)return
  const entrance=reduced?undefined:card.animate([{opacity:0,transform:'translateY(-32px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'})
  let exit:Animation|undefined
  const timer=setTimeout(()=>{
   if(reduced){onDone();return}
   exit=card.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-10px)'}],{duration:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'})
  },4000)
  const finish=setTimeout(onDone,4240)
  return()=>{clearTimeout(timer);clearTimeout(finish);entrance?.cancel();exit?.cancel()}
 },[reduced,onDone])
 return <div className="q4-treasure-announcement" role="status" aria-live="polite" ref={element}>
  <img src="/assets/duck-race/eras-v2/chests/safe/closed.webp" alt=""/>
  <div><span>Chúc mừng!</span><strong>{name} tìm thấy <em>Kho báu!</em></strong><p>Chuẩn bị mở một trong ba rương báu</p></div>
 </div>
}
