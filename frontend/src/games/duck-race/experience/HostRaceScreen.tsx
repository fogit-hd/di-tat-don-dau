import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { ExperienceSnapshot as RaceSnapshot } from '../contracts'
import { elapsedTime } from './motion'
import { usePresentationNow } from './usePresentationNow'
import { WardrobePortrait } from './WardrobePortrait'
import { PhaserView } from './PhaserView'
import { clock } from './ui'
import { BacStory } from './BacStory'
import { storyStage } from './bac-stories'
import { StageEmblem } from './StageEmblem'
import './host-race.css'

const STAGES = ['Vấn đề chiến lược', 'Mục tiêu, nhiệm vụ hàng đầu', 'Chủ thể là toàn dân', 'Nền tảng công – nông – trí', 'Mặt trận dân tộc thống nhất']

function HostPresentation({snapshot:s,reduced}:{snapshot:RaceSnapshot;reduced:boolean}) {
 const now=usePresentationNow(s),elapsed=elapsedTime(s,now)
 const stage=storyStage(elapsed)
 const unity=s.experience?.unity,percent=unity?Math.min(100,Math.round(Math.max(0,unity.bar)/Math.max(1,unity.target)*100)):0
 const full=!!unity&&unity.bar>=unity.target
 return <><div className="q4-host-hud q4-hud">
  <div className="q4-host-stage"><span>Chặng {stage+1}/5</span><strong>{STAGES[stage]}</strong><ol aria-label="Năm chặng đường">{STAGES.map((name,i)=><li key={name} aria-label={`Chặng ${i+1}: ${name}`} aria-current={i===stage?'step':undefined} className={i<=stage?'is-lit':''}/>)}</ol></div>
  <time className="q4-host-clock" aria-label={s.phase==='countdown'?'Đếm ngược xuất phát':'Thời gian còn lại'}>{s.phase==='countdown'?Math.max(1,Math.ceil((s.startedAt-now)/1000)):clock(s.duration-elapsed)}</time>
  <div className={`q4-host-unity ${full?'is-full':''}`}><StageEmblem stage={unity?.stage??1} bar={unity?.bar??0} target={unity?.target??1} size={72} reduced={reduced} label={`Khối đoàn kết ${unity?.bar??0} trên ${unity?.target??0} điểm góp`}/><strong>Khối đoàn kết {percent}%{full?' · Đã đủ':''}</strong></div>
 </div><BacStory stage={stage} reduced={reduced} collapsible rememberFold/></>
}

/** Only rank/score snapshots feed these views; no local scoring or sorting authority. */
export const HostLeaderboard=memo(function HostLeaderboard({snapshot:s,reduced}:{snapshot:RaceSnapshot;reduced:boolean}) {
 const list=useRef<HTMLOListElement>(null),previous=useRef(new Map<string,{top:number;rank:number}>())
 const [changes,setChanges]=useState<Record<string,number>>({})
 useLayoutEffect(()=>{
  const rows=list.current?.querySelectorAll<HTMLLIElement>('li'),next=new Map<string,{top:number;rank:number}>(),deltas:Record<string,number>={}
  rows?.forEach(row=>{
   const id=row.dataset.id!,rank=Number(row.dataset.rank),top=row.offsetTop,before=previous.current.get(id)
   if(reduced)row.getAnimations().forEach(animation=>animation.cancel())
   if(before&&before.rank!==rank){
    row.getAnimations().forEach(animation=>animation.cancel())
    const delta=before.rank-rank;deltas[id]=delta
    if(!reduced){
     row.animate([{transform:`translateY(${before.top-top}px)`},{transform:'translateY(0)'}],{duration:500,easing:'cubic-bezier(.22,1,.36,1)'})
     row.animate([{backgroundColor:delta>0?'#9dc997':'#e1af78'},{backgroundColor:getComputedStyle(row).backgroundColor}],{duration:800,easing:'ease-out'})
    }
   }
   next.set(id,{top,rank})
  })
  previous.current=next
  if(Object.keys(deltas).length)setChanges(current=>({...current,...deltas}))
 },[s.players,reduced])
 useLayoutEffect(()=>{
  if(!Object.keys(changes).length)return
  const timer=setTimeout(()=>setChanges({}),2400)
  return()=>clearTimeout(timer)
 },[changes])
 useLayoutEffect(()=>()=>{list.current?.querySelectorAll('li').forEach(row=>row.getAnimations().forEach(animation=>animation.cancel()))},[])
 return <aside className="q4-host-ranking q4-paper"><h2>Bảng xếp hạng <small>· {s.players.length} người chơi</small></h2><ol ref={list} tabIndex={0} aria-label="Bảng xếp hạng toàn đoàn">{s.players.map(p=>{
  const delta=changes[p.id]??0
  return <li key={p.id} data-id={p.id} data-rank={p.rank} data-podium={p.rank<=3?p.rank:undefined} aria-posinset={p.rank} aria-setsize={s.players.length}>
   <span className="q4-host-rank">{p.rank}</span><WardrobePortrait player={p}/><span className="q4-host-name" title={p.name}>{p.name}</span><b className="q4-host-points" aria-label={`${p.points.toLocaleString('vi-VN')} điểm`}>{p.points.toLocaleString('vi-VN')}</b><span className={`q4-host-change ${delta>0?'is-up':delta<0?'is-down':''}`} aria-label={delta?`${delta>0?'Tăng':'Giảm'} ${Math.abs(delta)} hạng`:'Giữ hạng'}>{delta?`${delta>0?'▲':'▼'}${Math.abs(delta)}`:'·'}</span>
  </li>
 })}</ol></aside>
})

export const HostMinimap=memo(function HostMinimap({snapshot:s}:{snapshot:RaceSnapshot}) {
 const points=s.players.map(p=>p.points),low=Math.min(...points),high=Math.max(...points)
 return <div className="q4-host-minimap" role="group" aria-label="Bản đồ điểm toàn đoàn"><span>Toàn đoàn</span><div className="q4-host-map-track">{s.players.map((p,i)=>{
  const label=`Hạng ${p.rank}: ${p.name} · ${p.points.toLocaleString('vi-VN')} điểm`
  return <span key={p.id} role="img" tabIndex={0} className={`q4-host-map-dot ${p.rank<=5?'is-top':''}`} style={{left:`${6+(p.points-low)/Math.max(1,high-low)*88}%`,top:`${7+(i%4)*6}px`}} title={label} aria-label={label}/>
 })}</div><span>Đầu đoàn</span></div>
})

export function HostRaceScreen({snapshot:s,now,reduced}:{snapshot:RaceSnapshot;now:number;reduced:boolean}) {
 return <div className="q4-host-play" data-reduced={reduced}>
  <HostPresentation snapshot={s} reduced={reduced}/>
  <div className="q4-host-arena-area"><div className="q4-arena q4-host-arena"><PhaserView input={{snapshot:s,now,host:true,reduced}}/>{s.phase==='countdown'&&<div className="q4-host-start" role="status">Đoàn kết, xuất phát!</div>}{s.experience?.paused&&<div className="q4-paused" role="status">Trận đang tạm dừng</div>}</div><HostMinimap snapshot={s}/></div>
  <HostLeaderboard snapshot={s} reduced={reduced}/>
 </div>
}
