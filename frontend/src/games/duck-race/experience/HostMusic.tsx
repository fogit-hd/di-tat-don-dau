import { useEffect, useRef, useState } from 'react'
import { HostMusicPlayback } from './host-music'

export function HostMusic({phase,paused}:{phase:string;paused:boolean}){
 const player=useRef<HostMusicPlayback|null>(null),[muted,setMuted]=useState(false),[blocked,setBlocked]=useState(false)
 useEffect(()=>{
  const audio=new Audio('/assets/duck-race/audio/mario_music.mp3'),music=new HostMusicPlayback(audio,setBlocked)
  player.current=music;let last=0,handle=0
  const frame=(now:number)=>{handle=0;music.tick(last?now-last:0);last=now;if(music.animatingVolume)handle=requestAnimationFrame(frame);else last=0}
  const wake=()=>{if(!handle&&!document.hidden)handle=requestAnimationFrame(frame)}
  const visible=()=>{last=0;if(document.hidden){cancelAnimationFrame(handle);handle=0}else if(music.animatingVolume)wake()}
  const unlock=()=>music.gesture()
  document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true)
  document.addEventListener('visibilitychange',visible);audio.addEventListener('playing',wake)
  return()=>{cancelAnimationFrame(handle);audio.removeEventListener('playing',wake);document.removeEventListener('visibilitychange',visible);document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);music.dispose();player.current=null}
 },[])
 useEffect(()=>player.current?.update(phase,paused,muted),[phase,paused,muted])
 if(phase!=='racing'&&phase!=='countdown')return null
 const label=blocked?'Bật nhạc nền':muted?'Bật nhạc nền':'Tắt nhạc nền'
 return <button type="button" className="q4-icon-button" aria-label={label} title={label} aria-pressed={!muted&&!blocked} onClick={()=>{
  if(blocked||muted){setMuted(false);player.current?.update(phase,paused,false);player.current?.gesture()}
  else setMuted(true)
 }}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/>{muted||blocked?<path d="m16 9 6 6m0-6-6 6"/>:<><path d="M15 8a6 6 0 0 1 0 8"/><path d="M18 5a10 10 0 0 1 0 14"/></>}</svg></button>
}
