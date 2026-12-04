import { useCallback, useEffect, useRef, useState } from 'react'
import { applySharedPacket, mergeExperience, type ExperienceSnapshot as RaceSnapshot, type ExperienceShared, type ExperienceSharedPacket, type ExperiencePrivatePacket, type ExperiencePrivate } from '../contracts'
import { stampPresentationTime } from './presentation-time'
import { createGameSocket } from '../../../shared/realtime'
import { duckSocketBase } from '../endpoints'
import { duckRequest, type DuckSession } from './api'

export function useExperienceRoom(code:string,session:DuckSession|null){
 const [snapshot,setSnapshot]=useState<RaceSnapshot|null>(null),[now,setNow]=useState(()=>Date.now()),[connected,setConnected]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const timing=useRef({revision:-1,server:now,local:0}),pending=useRef(new Set<string>())
 const parts=useRef<{shared?:ExperienceShared;own?:ExperiencePrivate;privateRevision:number}>({privateRevision:-1})
 const accept=useCallback((s:RaceSnapshot)=>{if((s.revision??0)<timing.current.revision)return;stampPresentationTime(s);parts.current.own={playerId:s.me?.id,question:s.question,answer:s.answer,starArmed:s.starArmed,starUsed:s.starUsed,logs:s.logs,experience:{treasure:s.experience?.treasure,treasurePending:s.experience?.treasurePending,hintAvailable:s.experience?.hintAvailable,treasureFinds:s.experience?.treasureFinds,requestChain:s.experience?.requestChain,quiz:s.experience?.quiz,choices:s.experience?.choices,choice:s.experience?.choice,candidates:s.experience?.candidates,notices:s.experience?.notices,myGiven:s.experience?.myGiven,streak:s.experience?.streak,owes:s.experience?.owes}};parts.current.privateRevision=s.revision??0;timing.current={revision:s.revision??0,server:s.serverTime,local:performance.now()};setSnapshot(s);setNow(s.serverTime)},[])
 useEffect(()=>{if(!code||!session||session.role==='host')return;const timer=setInterval(()=>{if(timing.current.revision>=0)setNow(timing.current.server+performance.now()-timing.current.local)},80);return()=>clearInterval(timer)},[code,session])
 useEffect(()=>{
  if(!code||!session)return
  let alive=true;const abort=new AbortController()
  const socket=createGameSocket(`${duckSocketBase()}/duck-race`,{path:'/duck-socket',auth:{code,token:session.token},transports:['websocket','polling']})
  socket.on('connect',()=>{if(alive){setConnected(true);setError('')}})
  // A reconnect starts from the server's full packet, never from a stale delta baseline.
  socket.on('disconnect',()=>{parts.current.shared=undefined;if(alive)setConnected(false)})
  const merge=()=>{const {shared,own}=parts.current;if(!shared||!own||(shared.revision??0)<timing.current.revision)return
   const merged=mergeExperience(shared,own);stampPresentationTime(merged)
   // Shared and private packets of the same revision are separate messages.
   timing.current={revision:shared.revision??0,server:shared.serverTime,local:performance.now()};setSnapshot(merged);setNow(shared.serverTime)
  }
  socket.on('race:shared',(packet:ExperienceSharedPacket)=>{
   if(!alive)return
   // Deltas always advance the baseline, even when an HTTP reply already rendered a newer revision.
   const shared=applySharedPacket(parts.current.shared,packet);if(!shared)return
   parts.current.shared=shared;if((shared.revision??0)>=timing.current.revision)merge()
  })
  socket.on('race:private',(packet:ExperiencePrivatePacket)=>{
   if(!alive||packet.revision<parts.current.privateRevision||packet.revision<timing.current.revision)return
   const previous=parts.current.own,data=packet.data
   if(previous?.playerId===data.playerId){
    data.logs=[...new Map([...data.logs,...(previous?.logs||[])].map(log=>[log.id,log])).values()].sort((a,b)=>b.at-a.at).slice(0,300)
    if(data.experience.notices)data.experience.notices=[...new Map([...(previous?.experience.notices||[]),...data.experience.notices].map(notice=>[notice.id,notice])).values()].sort((a,b)=>a.at-b.at).slice(-32)
   }
   parts.current.own=data;parts.current.privateRevision=packet.revision;merge()
  })
  socket.on('race:snapshot' ,(s:RaceSnapshot)=>{if(alive)accept(s)})
  socket.on('connect_error',()=>{if(alive){setConnected(false);setError('Mất kết nối. Đang thử kết nối lại…')}})
  void duckRequest<RaceSnapshot>(`/rooms/${code}`,undefined,session.token,abort.signal).then(s=>{if(alive)accept(s)}).catch(e=>{if(alive&&!abort.signal.aborted)setError((e as Error).message)})
  return()=>{alive=false;abort.abort();socket.disconnect()}
 },[code,session,accept])
 const action=useCallback(async(type:string,extra:Record<string,unknown>={})=>{
  if(!session||pending.current.has(type))return
  pending.current.add(type);setBusy(true)
  try{accept(await duckRequest<RaceSnapshot>(`/rooms/${code}/action`,{type,...extra},session.token));setError('')}
  catch(e){setError((e as Error).message);throw e}
  finally{pending.current.delete(type);setBusy(pending.current.size>0)}
 },[session,code,accept])
 const phase=snapshot?.phase
 useEffect(()=>{if(phase!=='finished'||!session)return;const abort=new AbortController()
  void duckRequest<RaceSnapshot>(`/rooms/${code}`,undefined,session.token,abort.signal).then(accept).catch(()=>{})
  return()=>abort.abort()
 },[phase,session,code,accept])
 const hasSnapshot=!!snapshot
 useEffect(()=>{if(!error||!hasSnapshot)return;const timer=setTimeout(()=>setError(''),6000);return()=>clearTimeout(timer)},[error,hasSnapshot])
 return {snapshot,now,connected,error,setError,busy,action}
}
