import { useEffect, useRef, useState } from 'react'
import type Phaser from 'phaser'
import type { ExperienceSnapshot as RaceSnapshot, QuizRacerView as RacerView } from '../contracts'

export type SceneInput={snapshot?:RaceSnapshot;now:number;host:boolean;portrait?:RacerView;landing?:boolean;landingPaused?:boolean;reduced:boolean}
export function PhaserView({input,kind='race',onReady,onError}:{input:SceneInput;kind?:'race'|'portrait'|'landing'|'field';onReady?:(ready:boolean)=>void;onError?:(message:string)=>void}){
 const mount=useRef<HTMLDivElement>(null),current=useRef(input),callbacks=useRef({onReady,onError})
 useEffect(()=>{current.current=input;callbacks.current={onReady,onError}},[input,onReady,onError])
 const [error,setError]=useState(''),[ready,setReady]=useState(false),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  let stopped=false,game:Phaser.Game|undefined,observer:ResizeObserver|undefined
  let lastSize:{w:number;h:number}|undefined
  const applySize=(w:number,h:number)=>{
   lastSize={w,h}
   if(!game?.isBooted||w<=0||h<=0)return
   game.scale.resize(w,h)
   game.scale.refresh()
  }
  const syncSize=()=>{
   if(lastSize)applySize(lastSize.w,lastSize.h)
   else if(mount.current){const rect=mount.current.getBoundingClientRect();applySize(Math.round(rect.width),Math.round(rect.height))}
  }
  setReady(false);callbacks.current.onReady?.(false)
  void import('./createExperienceGame').then(({createExperienceGame})=>{
   if(stopped||!mount.current)return
   game=createExperienceGame(mount.current,kind,()=>current.current,{ready:()=>{
    if(stopped)return
    syncSize()
    setReady(true);callbacks.current.onReady?.(true)
   },error:message=>{if(!stopped){setError(message);callbacks.current.onError?.(message)}}})
   game.events.once('ready',syncSize)
   syncSize()
   observer=new ResizeObserver(([entry])=>{
    const w=Math.round(entry.contentRect.width),h=Math.round(entry.contentRect.height)
    if(w>0&&h>0)applySize(w,h)
   });observer.observe(mount.current)
  }).catch(()=>{if(!stopped){setError('Không mở được đường đua. Vui lòng thử lại.');callbacks.current.onError?.('Không mở được đường đua. Vui lòng thử lại.')}})
  return()=>{stopped=true;observer?.disconnect();callbacks.current.onReady?.(false);game?.destroy(true,false)}
 },[kind,attempt])
 return <><div className={`q4-phaser q4-phaser-${kind}`} aria-label={kind==='race'?'Đường đua theo điểm':kind==='portrait'?'Vịt gốc và diện mạo đã chọn':'Đường đua chuyển động nền'} role="img"><div ref={mount} className="q4-phaser-mount"/>
  {(!ready||error)&&kind!=='field'&&<div className="q4-render-status" role="status">{error||'Đang mở đường đua…'}{error&&<button onClick={()=>{setError('');setAttempt(n=>n+1)}}>Thử lại</button>}</div>}
 </div></>
}
