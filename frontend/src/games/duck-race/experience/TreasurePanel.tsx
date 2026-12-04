import { useEffect, useRef, useState } from 'react'
import type { ExperienceSnapshot } from '../contracts'
import { elapsedTime } from './motion'
import { WardrobePortrait } from './WardrobePortrait'
import './treasure.css'

export function TreasurePanel({snapshot:s,now,busy,reduced,action}:{snapshot:ExperienceSnapshot;now:number;busy:boolean;reduced:boolean;action:(type:string,extra?:Record<string,unknown>)=>Promise<void>}){
 const chest=s.experience!.treasure!,group=useRef<HTMLDivElement>(null),elapsed=elapsedTime(s,now),paused=!!s.experience?.paused
 const [art,setArt]=useState<'loading'|'ready'|'fallback'>('loading')
 useEffect(()=>{
  let active=true
  void Promise.all(Array.from({length:6},(_,index)=>{const image=new Image();image.src=`/assets/duck-race/eras-v2/chests/safe/${index}.webp`;return image.decode()})).then(()=>{if(active)setArt('ready')}).catch(()=>{if(active)setArt('fallback')})
  return()=>{active=false}
 },[])
 const frame=art!=='ready'||chest.phase==='ready'?0:chest.phase==='opening'?(reduced?0:Math.min(5,Math.floor(Math.max(0,elapsed-(chest.openedAt??elapsed))/120))):5
 useEffect(()=>{
  if(reduced||!group.current)return
  const motion=group.current.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'cubic-bezier(.16,1,.3,1)'})
  return()=>motion.cancel()
 },[chest.id,reduced])
 useEffect(()=>{
  if(reduced||paused||chest.phase!=='opening'||chest.index===undefined)return
  const node=group.current?.children[chest.index]
  const motion=node?.animate([{transform:'rotate(0deg)'},{transform:'rotate(-4deg)'},{transform:'rotate(4deg)'},{transform:'rotate(-2deg)'},{transform:'rotate(0deg)'}],{duration:350})
  return()=>motion?.cancel()
 },[chest.id,chest.phase,chest.index,reduced,paused])
 return <div className="q4-treasure-panel"><span className="q4-eyebrow">Kho báu</span><h2>Bạn tìm thấy kho báu!</h2><p>Chọn một rương, chỉ mở được một.</p>
  {art==='loading'&&<p role="status">Đang chuẩn bị rương…</p>}
  {art==='fallback'&&<p role="status">Chưa tải đủ ảnh rương. Bạn vẫn có thể nhận thưởng.</p>}
  <div className="q4-treasure-chests" ref={group}>{[0,1,2].map(index=><button key={index} aria-label={`Mở rương ${index+1}`} className={`q4-treasure-chest ${chest.index!==undefined&&chest.index!==index?'is-unselected':''}`} disabled={busy||paused||art==='loading'||chest.phase!=='ready'} onClick={()=>void action('treasure-open',{treasureId:chest.id,index}).catch(()=>{})}>
   {chest.index===index&&<svg className="q4-treasure-rays" viewBox="0 0 160 160" aria-hidden="true"><g fill="#f1c45f"><path d="m80 78-9-65 18 0zM83 79l43-51 12 14zM84 83l65-9v18zM80 84l9 65H71zM76 83l-65 9V74zM77 79 25 41l13-14z"/></g></svg>}
   <img src={`/assets/duck-race/eras-v2/chests/safe/${chest.index===index?frame:0}.webp`} alt="" draggable={false}/><span>Rương {index+1}</span>
  </button>)}</div>
  {chest.phase==='opening'&&<p role="status">{paused?'Đã tạm dừng mở rương':'Rương đang mở…'}</p>}
  {chest.phase==='target'&&<div className="q4-treasure-targets"><h3>Chọn vịt để hoán đổi</h3><p>Đổi cả điểm và vị trí với một người chơi khác.</p><ul>{s.players.filter(p=>p.id!==s.me?.id).map(p=><li key={p.id}><button className="q4-action q4-forest" disabled={busy||paused} onClick={()=>void action('treasure-target',{treasureId:chest.id,targetId:p.id}).catch(()=>{})}><WardrobePortrait player={p}/><span><strong>{p.name}</strong><small>Hạng {p.rank}</small></span><b>{p.points.toLocaleString('vi-VN')} điểm</b></button></li>)}</ul></div>}
  {chest.phase==='result'&&<><div className="q4-treasure-result" role="status">{chest.reward==='swap'?<p>Điểm của bạn: {chest.before?.toLocaleString('vi-VN')} → {chest.after?.toLocaleString('vi-VN')}</p>:chest.reward==='double'?<><h3>Nhân đôi điểm hiện tại!</h3><p>Điểm của bạn: {chest.before?.toLocaleString('vi-VN')} → {chest.after?.toLocaleString('vi-VN')}</p></>:<><h3>Bạn nhận 200 điểm!</h3>{chest.soloFallback&&<p>Phòng chỉ có một người, quyền hoán đổi được đổi thành 200 điểm.</p>}</>}</div><button className="q4-action q4-forest q4-wide" disabled={busy||paused} onClick={()=>void action('treasure-continue',{treasureId:chest.id}).catch(()=>{})}>{(s.experience?.treasurePending??0)>1?'Mở kho báu tiếp theo':'Tiếp tục'}</button></>}
 </div>
}
