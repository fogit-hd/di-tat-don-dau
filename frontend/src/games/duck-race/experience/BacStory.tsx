import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { BAC_STORIES } from './bac-stories'
import './bac-story.css'


/**
 * Timers change presentation only. Cleanup prevents a stale stage appearing after a reconnect.
 * `sky` is the share of the layer height the story may use: the host canvas keeps .64, a player
 * arena keeps its road and duck clear with a smaller share. Below `compactBelow` design scale the
 * 1536px composition is unreadable, so a phone layout takes over (players only; the host keeps
 * the approved canvas at every size). `collapsible` lets a player fold the story board down to its
 * title; the photo never moves. A new stage opens the board again because the story has changed.
 */
/** Ink-and-brass seal for the story fold: a brush-tapered arrow inside a stamped ring, drawn for the parchment board.
 * The arrow points up (roll the story up); the folded state turns only the arrow, never the ring. */
function FoldSeal(){return <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
 <circle cx="16" cy="16" r="14.6" fill="#f7e7bf" stroke="#a77b3c" strokeWidth="1.3"/>
 <circle cx="16" cy="16" r="11.6" fill="none" stroke="#a77b3c" strokeOpacity=".6" strokeWidth=".8" strokeDasharray="1.4 2.3" strokeLinecap="round"/>
 <g className="q4-bac-fold-arrow" fill="currentColor">
  <path d="M8.7 18.6C11.3 15.9 13.6 13.3 15.6 10.4h.8c2 2.9 4.3 5.5 6.9 8.2l-.95 1.05C20.1 17.5 18 15.4 16 13.1c-2 2.3-4.1 4.4-6.35 6.55Z"/>
  <circle cx="8.9" cy="19.1" r=".95"/><circle cx="23.1" cy="19.1" r=".95"/>
  <path d="M13.4 22.6h5.2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" opacity=".55"/>
 </g>
</svg>}
export const BacStory=memo(function BacStory({stage,reduced,sky=.64,compactBelow=0,collapsible=false,rememberFold=false}:{stage:number;reduced:boolean;sky?:number;compactBelow?:number;collapsible?:boolean;rememberFold?:boolean}) {
 const [shown,setShown]=useState(stage),[motion,setMotion]=useState(''),[foldedStage,setFoldedStage]=useState(-1),[openedStage,setOpenedStage]=useState(-1)
 const folded=collapsible&&(rememberFold?foldedStage>=0:foldedStage===shown),opened=collapsible&&!folded&&openedStage===shown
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
   const width=layer.clientWidth,limit=layer.clientHeight*sky
   const paper=layer.querySelector<HTMLElement>('.q4-bac-story')!,photo=layer.querySelector<HTMLElement>('.q4-bac-sky')!
   const design=Math.min(width/1536,limit/538),compact=design<compactBelow
   layer.classList.toggle('is-compact',compact);layer.classList.remove('is-brief')
   if(compact){
    // Phone arena: photo on the right, paper filling the rest, text at a readable fixed size.
    const [,,pw,ph]=BAC_STORIES[shown].portraitBox,gap=6
    const photoWidth=Math.min(width*.36,(limit-gap)*pw/ph),photoHeight=photoWidth*ph/pw
    const s=Math.min(.48,Math.max(.3,width/820))
    layer.style.setProperty('--s',String(s))
    Object.assign(photo.style,{left:`${width-photoWidth-gap}px`,top:`${gap}px`,width:`${photoWidth}px`,height:`${photoHeight}px`})
    Object.assign(paper.style,{left:`${gap}px`,top:`${gap}px`,width:`${width-photoWidth-gap*3}px`,height:''})
   }else{
    // The entire composition, including the auto-height paper, fits above the road.
    layer.style.setProperty('--s',String(design))
    for(const element of [photo,paper]){
     const [x,y,w,h]=element.dataset.box!.split(',').map(Number)
     Object.assign(element.style,{left:`${width-1410*design+x*design}px`,top:`${y*design}px`,width:`${w*design}px`,height:`${h*design}px`})
    }
   }
   const shrink=()=>{
    layer.querySelectorAll<HTMLElement>('.q4-bac-one').forEach(element=>{
     element.style.fontSize=''
     let size=parseFloat(getComputedStyle(element).fontSize)
     while(element.scrollWidth>element.clientWidth+.5&&size>1){size-=.5;element.style.fontSize=`${size}px`}
    })
    paper.style.scale='1'
    return (limit-paper.offsetTop)/paper.offsetHeight
   }
   let room=shrink()
   // A short phone arena keeps the title and closing legible and drops the body text.
   if(compact&&room<.8){layer.classList.add('is-brief');room=shrink()}
   // Very short windows still keep the whole paper in the sky.
   paper.style.transformOrigin='top right'
   paper.style.scale=room<1?String(Math.max(.1,room)):'1'
  }
  const observer=new ResizeObserver(fit);observer.observe(layer);fit()
  void document.fonts.ready.then(fit)
  return()=>{alive=false;observer.disconnect()}
 },[shown,sky,compactBelow,folded])
 const data=BAC_STORIES[shown]
 const photo=`/assets/duck-race/host-v1/portraits/bac-stage${shown+1}.webp`
 return <div className={`q4-bac ${motion} ${collapsible?'is-collapsible':''} ${folded?'is-folded':''} ${opened?'is-opened':''}`} ref={root} data-reduced={reduced} aria-label={`Câu chuyện chặng ${shown+1}`} style={{'--s':1} as CSSProperties}>
  <figure className="q4-bac-sky" data-box={data.portraitBox.join(',')}><img src={photo} alt={data.alt} title={data.creditTitle}/></figure>
  <aside className="q4-bac-story" data-box={data.storyBox.join(',')}>{collapsible&&<button type="button" className="q4-bac-fold" aria-expanded={!folded} aria-label={folded?'Mở nội dung câu chuyện':'Thu gọn câu chuyện'} onClick={()=>{if(folded){setFoldedStage(-1);setOpenedStage(shown)}else{setFoldedStage(shown);setOpenedStage(-1)}}}><FoldSeal/></button>}<b className="q4-bac-one">{data.title}</b><p>{data.body}</p><i className="q4-bac-orn" aria-hidden="true">❦</i><em className="q4-bac-one">{data.closing}</em></aside>
 </div>
})
