import { useEffect, useRef, useState } from 'react'
import { ResultsMusicPlayback, type ResultsMusicState } from './results-music'

export function useResultsMusic(input:Omit<ResultsMusicState,'muted'>){
 const player=useRef<ResultsMusicPlayback|null>(null),state=useRef<ResultsMusicState>({...input,muted:false})
 const wake=useRef<()=>void>(()=>{})
 const [muted,setMuted]=useState(false),[blocked,setBlocked]=useState(false)
 useEffect(()=>{
  const audio=new Audio('/assets/duck-race/audio/supercar.mp3'),music=new ResultsMusicPlayback(audio,setBlocked)
  player.current=music;let last=0,handle=0
  const sync=()=>music.update({...state.current,paused:state.current.paused||document.hidden})
  const frame=(now:number)=>{handle=0;music.tick(last?now-last:0);last=now;if(music.animatingVolume)handle=requestAnimationFrame(frame);else last=0}
  const schedule=()=>{if(!handle&&!document.hidden)handle=requestAnimationFrame(frame)}
  const visible=()=>{last=0;if(document.hidden){cancelAnimationFrame(handle);handle=0}sync();if(!document.hidden)schedule()},retry=()=>music.retry()
  wake.current=schedule
  audio.addEventListener('loadedmetadata',retry)
  document.addEventListener('visibilitychange',visible)
  document.addEventListener('pointerdown',retry,true);document.addEventListener('keydown',retry,true)
  audio.addEventListener('playing',schedule)
  return()=>{cancelAnimationFrame(handle);wake.current=()=>{};audio.removeEventListener('playing',schedule);audio.removeEventListener('loadedmetadata',retry);document.removeEventListener('visibilitychange',visible);document.removeEventListener('pointerdown',retry,true);document.removeEventListener('keydown',retry,true);music.dispose();player.current=null}
 },[])
 const {ready,paused,done,replay}=input
 useEffect(()=>{state.current={ready,paused,done,replay,muted};player.current?.update({...state.current,paused:paused||document.hidden});wake.current()},[ready,paused,done,replay,muted])
 const toggle=()=>{
  const next=blocked?false:!muted;setMuted(next)
  player.current?.update({...state.current,muted:next,paused:state.current.paused||document.hidden})
  if(!next)player.current?.retry()
 }
 return {muted,blocked,toggle}
}
