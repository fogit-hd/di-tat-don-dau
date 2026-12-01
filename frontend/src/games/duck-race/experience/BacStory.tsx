import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { BAC_STORIES } from './bac-stories'

/** Timers change presentation only. Cleanup prevents a stale stage appearing after a reconnect. */
export function BacStory({stage,reduced}:{stage:number;reduced:boolean}) {
 const [shown,setShown]=useState(stage),[motion,setMotion]=useState('')
 const root=useRef<HTMLDivElement>(null),lastStage=useRef(stage)
 // Stage snapshots drive a cancellable presentation sequence, including instant reduced-motion swaps.
 useEffect(()=>{
  if(reduced){setShown(stage);setMotion('');lastStage.current=stage;return}
  if(lastStage.current===stage)return
  lastStage.current=stage
  setMotion('leaving')
  const timer=setTimeout(()=>{setShown(stage);setMotion('entering')},2600)
  return()=>clearTimeout(timer)
 },[stage,reduced])
 useLayoutEffect(()=>{
  const layer=root.current
  if(!layer)return
  let alive=true
  const fit=()=>{
   if(!alive)return
   // The entire composition, including the auto-height paper, fits above the road.
   const s=Math.min(layer.clientWidth/1536,layer.clientHeight*.64/538)
   layer.style.setProperty('--s',String(s))
   layer.querySelectorAll<HTMLElement>('[data-box]').forEach(element=>{
    const [x,y,w,h]=element.dataset.box!.split(',').map(Number)
    Object.assign(element.style,{left:`${layer.clientWidth-1410*s+x*s}px`,top:`${y*s}px`,width:`${w*s}px`,height:`${h*s}px`})
   })
   layer.querySelectorAll<HTMLElement>('.q4-bac-one').forEach(element=>{
    element.style.fontSize=''
    let size=parseFloat(getComputedStyle(element).fontSize)
    while(element.scrollWidth>element.clientWidth+.5&&size>1){size-=.5;element.style.fontSize=`${size}px`}
   })
   const paper=layer.querySelector<HTMLElement>('.q4-bac-story')!
   const bottom=paper.offsetTop+paper.offsetHeight,limit=layer.clientHeight*.64
   // Very short windows still keep the whole paper in the sky.
   paper.style.transformOrigin='top right'
   paper.style.scale=bottom>limit?String(Math.max(.1,(limit-paper.offsetTop)/paper.offsetHeight)):'1'
  }
  const observer=new ResizeObserver(fit);observer.observe(layer);fit()
  void document.fonts.ready.then(fit)
  return()=>{alive=false;observer.disconnect()}
 },[shown])
 const data=BAC_STORIES[shown]
 return <div className={`q4-bac ${motion}`} ref={root} aria-label={`Câu chuyện chặng ${shown+1}`} style={{'--s':1} as CSSProperties}>
  <figure className="q4-bac-sky" data-box={data.portraitBox.join(',')}><img src={`/assets/duck-race/host-v1/portraits/bac-stage${shown+1}.webp`} alt={data.alt} title={data.creditTitle}/></figure>
  <aside className="q4-bac-story" data-box={data.storyBox.join(',')}><b className="q4-bac-one">{data.title}</b><p>{data.body}</p><i className="q4-bac-orn" aria-hidden="true">❦</i><em className="q4-bac-one">{data.closing}</em></aside>
 </div>
}
