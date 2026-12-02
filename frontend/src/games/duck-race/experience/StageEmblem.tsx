import { memo, useEffect, useMemo, useState } from 'react'
import './stage-emblem.css'

// Faithful SVG port of the approved stage-options.html reference (not a game renderer).
type Cell = { d: string; cx: number; cy: number }
type Mosaic = { d: string; seed: number; color: (c: Cell, i: number) => string; extra?: string }
// Lazily cache both Path2D objects and the fitted lattice per outline.
let context: CanvasRenderingContext2D | null = null
const paths = new Map<string, Path2D>()
const inside = (d: string, x: number, y: number) => {
 context ??= document.createElement('canvas').getContext('2d')!
 let path = paths.get(d)
 if (!path) { path = new Path2D(d); paths.set(d, path) }
 return context.isPointInPath(path, x, y)
}
const star=(cx: number,cy: number,R: number,r: number)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r:R;d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1)}return d+'Z'}
function shuffle(n: number,seed: number){const a=[...Array(n).keys()];let s=seed;for(let i=n-1;i>0;i--){s=s*16807%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}const r: number[]=[];a.forEach((v,i)=>r[v]=i);return r}
const tri=(t: number[][])=>'M'+t.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join(' L')+'Z'
function grid(s: number,keep: (t: number[][], x: number, y: number) => boolean){const h=s*.866,out=[];for(let row=-1;row*h<104;row++){const y0=row*h,y1=y0+h,off=row%2?s/2:0;for(let x=-s+off;x<104;x+=s){for(const t of [[[x,y1],[x+s/2,y0],[x+s,y1]],[[x+s/2,y0],[x+s*1.5,y0],[x+s,y1]]]){const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3;if(keep(t,cx,cy))out.push({d:tri(t),cx,cy})}}}return out}
// Big equal triangle pieces clipped to the shape; edge slivers join their nearest piece so 100% covers the whole shape.
const fitCache: Record<string, Cell[]>={};function fit(d: string){if(fitCache[d])return fitCache[d];let c: Cell[]=[],s=30;for(;s>8;s-=.5){c=grid(s,(_t,x,y)=>inside(d,x,y));if(c.length>=18)break}
 const mid=(t: number[][])=>[...t,[(t[0][0]+t[1][0])/2,(t[0][1]+t[1][1])/2],[(t[1][0]+t[2][0])/2,(t[1][1]+t[2][1])/2],[(t[2][0]+t[0][0])/2,(t[2][1]+t[0][1])/2]]
 for(const e of grid(s,(t,x,y)=>!inside(d,x,y)&&mid(t).some(q=>inside(d,q[0],q[1])))){let best=c[0],bd=1e9;for(const q of c){const dd=(q.cx-e.cx)**2+(q.cy-e.cy)**2;if(dd<bd){bd=dd;best=q}}best.d+=' '+e.d}
 return fitCache[d]=c}
let uid=0
const BG='<rect width="100" height="100" fill="#1d1813"/>'
const EMPTY='fill="#f6e7c6" fill-opacity=".06" stroke="#cdb183" stroke-width=".7" stroke-dasharray="1.6 1.2"'
const pick=(a: string[]) => (_c: Cell,i: number) => a[i%a.length]
// The server may light several pieces at once; only that newly lit range pops.
function buildMosaic(m: Mosaic,k: number,from: number){const cells=fit(m.d),R=shuffle(cells.length,m.seed),id='q4-emblem-c'+uid++
 let g=BG+(m.extra||'')+`<defs><clipPath id="${id}"><path d="${m.d}"/></clipPath></defs><g clip-path="url(#${id})">`
 cells.forEach((c,i)=>{g+=R[i]<k?`<path class="${R[i]>=from?'q4-emblem-new':''}" d="${c.d}" fill="${m.color(c,i)}" stroke="#2b1f14" stroke-width=".6"/>`:`<path d="${c.d}" ${EMPTY}/>`})
 return g+`</g><path d="${m.d}" fill="none" stroke="#cdb183" stroke-width="1.3"/>`}
const solid=(m: Mosaic,f: (c: Cell) => boolean=()=>true)=>fit(m.d).map((c,i)=>f(c)?`<path d="${c.d}" fill="${m.color(c,i)}" stroke="${m.color(c,i)}" stroke-width=".4"/>`:'').join('')
const clipped=(m: {d: string},body: string)=>{const id='q4-emblem-k'+uid++;return `<defs><clipPath id="${id}"><path d="${m.d}"/></clipPath></defs><g clip-path="url(#${id})">${body}</g>`}
// The last build frame drawn on top of the finished shape, faded out, so 100% hands over without a jump.
const seams=(m: Mosaic,f: (c: Cell) => boolean=()=>true)=>`<g class="q4-emblem-seams">${fit(m.d).filter(f).map(c=>`<path d="${c.d}" fill="none" stroke="#2b1f14" stroke-width=".6"/>`).join('')}</g>`
const ghost=(m: {d: string})=>`<path class="q4-emblem-seams" d="${m.d}" fill="none" stroke="#cdb183" stroke-width="1.3"/>`
const enter=(s: string)=>`<g class="q4-emblem-enter">${s}</g>`
const burst=(x: number,y: number)=>`<circle class="q4-emblem-burst" cx="${x}" cy="${y}" r="18" fill="none" stroke="#ffe08a" stroke-width="2.5"/>`
const wave=(y: number,amp: number,per: number,x0: number,x1: number)=>{let d=`M${x0} ${y} Q${x0+per/4} ${y-amp} ${x0+per/2} ${y}`;for(let x=x0+per/2;x<x1;x+=per/2)d+=` T${x+per/2} ${y}`;return d+` V100 H${x0}Z`}

// 1 · nón lá
const NON={d:'M50 10 L92 80 Q50 92 8 80Z',seed:7,color:pick(['#e9d39a','#dcc17d','#f1dfae','#d4b56a'])}
function nonDone(){const g='q4-emblem-g'+uid++
 return BG+`<defs><linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 ${enter(`<ellipse class="q4-emblem-shadow" cx="50" cy="95" rx="30" ry="2.6" fill="#000" opacity=".4"/>`)}
 <g class="q4-emblem-rock">${clipped(NON,solid(NON)+seams(NON)+`<rect class="q4-emblem-shine" x="-45" y="0" width="26" height="100" fill="url(#${g})"/>`)}<path d="${NON.d}" fill="none" stroke="#2b1f14" stroke-width="1"/>${ghost(NON)}${enter(`<path d="M22 82 Q50 99 78 82" stroke="#c8302a" stroke-width="1.6" fill="none"/>`)}</g>`+burst(50,55)}

// 2 · ngôi sao thành quốc kỳ (approved)
const STAR_TRIS=(()=>{const cx=50,cy=53,R=44,r=R*.382,pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r:R;pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr])}
 const out=[];for(let i=0;i<10;i++){const A=[cx,cy],B=pts[i],C=pts[(i+1)%10],ab=[(A[0]+B[0])/2,(A[1]+B[1])/2],bc=[(B[0]+C[0])/2,(B[1]+C[1])/2],ca=[(C[0]+A[0])/2,(C[1]+A[1])/2];out.push([A,ab,ca],[ab,B,bc],[ca,bc,C],[ab,bc,ca])}return out.map(tri)})()
const GOLD=['#f2c94c','#f5d36a','#e8b93a','#f7dc7d']
function starBuild(k: number,from: number){const R=shuffle(40,11);return BG+STAR_TRIS.map((d,i)=>R[i]<k?`<path class="${R[i]>=from?'q4-emblem-new':''}" d="${d}" fill="${GOLD[i%4]}" stroke="#2b1f14" stroke-width=".5"/>`:`<path d="${d}" ${EMPTY}/>`).join('')}
function starDone(){const f=(a: number)=>`M2 18 Q26 ${18-a} 50 18 T98 18 V82 Q74 ${82+a} 50 82 T2 82Z`
 return BG+`<g class="q4-emblem-unfurl"><path fill="#da251d" d="${f(3)}"><animate attributeName="d" dur="1.8s" repeatCount="indefinite" values="${f(3)};${f(-3)};${f(3)}"/></path></g>
 <g class="q4-emblem-float"><g class="q4-emblem-shrink">${STAR_TRIS.map((d,i)=>`<path d="${d}" fill="${GOLD[i%4]}" stroke="${GOLD[i%4]}" stroke-width=".4"/>`).join('')}<g class="q4-emblem-seams">${STAR_TRIS.map(d=>`<path d="${d}" fill="none" stroke="#2b1f14" stroke-width=".5"/>`).join('')}</g><path class="q4-emblem-flat" d="${star(50,53,44,44*.382)}" fill="#ffdd33"/></g></g>`+burst(50,53)}

// 3 · chim bồ câu
const DOVE={d:'M14 54 Q16 46 26 45 Q36 44 44 48 L56 16 Q64 10 70 16 L62 46 Q74 42 86 32 Q93 28 95 33 Q88 50 76 56 L92 66 Q80 70 70 64 Q58 76 40 72 Q26 70 18 62 Q10 62 6 57 Q10 54 14 54Z',seed:9,color:pick(['#f6f1e4','#e2ebf3','#d3e2ef','#fbf8ef'])}
// The flapping wing and the body are cut by their own outlines (not by which piece a triangle belongs to),
// so no body piece pokes up into the wing's place and the wing keeps a clean edge while it moves.
const WING='M44 48 L56 16 Q64 10 70 16 L62 46Z'
const BODY={d:DOVE.d.replace('L56 16 Q64 10 70 16 L62 46','L62 46')},WINGM={d:WING}
function doveDone(){
 const cloud=(x: number,y: number,s: number)=>`<path d="M${x} ${y} q${3*s} ${-5*s} ${8*s} ${-2*s} q${4*s} ${-4*s} ${9*s} 0 q${5*s} 0 ${4*s} ${4*s}z" fill="#f6e7c6" opacity=".16"/>`
 const set=(dx: number)=>cloud(10+dx,24,1)+cloud(52+dx,86,1.3)+cloud(78+dx,14,.8)+cloud(30+dx,94,.7)
 return BG+enter(`<g class="q4-emblem-clouds">${set(0)}${set(-120)}</g>`)+`
 <g class="q4-emblem-hover">${clipped(BODY,solid(DOVE)+seams(DOVE))}<g class="q4-emblem-flap">${clipped(WINGM,solid(DOVE)+seams(DOVE))}<path d="${WING}" fill="none" stroke="#9fb3c6" stroke-width=".7" stroke-linejoin="round"/></g>${ghost(DOVE)}
 ${enter(`<path d="M10 60 Q4 58 2 63" stroke="#7fb98a" stroke-width="1.6" fill="none"/><ellipse cx="4" cy="58" rx="2.4" ry="1.3" fill="#7fb98a"/><ellipse cx="7" cy="63" rx="2" ry="1.1" fill="#6fa266"/><circle cx="20" cy="54" r="1.4" fill="#2b1f14"/>`)}</g>`+burst(50,50)}

// 4 · con thuyền chung
const BOAT={d:'M50 8 Q74 24 80 58 H50Z M47 16 Q30 30 24 56 H47Z M8 62 H92 Q86 82 68 86 H32 Q14 82 8 62Z',seed:4,color:(c: Cell)=>c.cy<60?['#b5452f','#c8553a','#a33c28','#bd4b34'][Math.floor(c.cx+c.cy)%4]:['#8a5a32','#9c6a3c','#7d5030'][Math.floor(c.cx)%3],extra:'<path d="M48.8 3 V62" stroke="#6b4a2a" stroke-width="1.6"/>'}
function boatDone(){const f=(a: number)=>`M49.6 3 Q54 ${3+a} 58.6 3 V9 Q54 ${9+a} 49.6 9Z`
 return BG+enter(`<path class="q4-emblem-wback" d="${wave(80,1.8,24,-48,148)}" fill="#4f7fb0" opacity=".45"/>`)+`
 <g class="q4-emblem-bob">${BOAT.extra}${enter(`<path fill="#da251d" d="${f(1.2)}"><animate attributeName="d" dur="1.2s" repeatCount="indefinite" values="${f(1.2)};${f(-1.2)};${f(1.2)}"/></path><path d="${star(54,6,1.8,.7)}" fill="#ffdd33"/>`)}${clipped(BOAT,solid(BOAT)+seams(BOAT))}<path d="${BOAT.d}" fill="none" stroke="#2b1f14" stroke-width="1"/>${ghost(BOAT)}</g>
 `+enter(`<path class="q4-emblem-wfront" d="${wave(85,2.2,20,-40,140)}" fill="#2f5d8a" opacity=".92"/>`)+burst(50,50)}

// 5 · hoa sen (approved)
const LAYERS=[[7,40,9],[6,30,8],[5,20,6.5]],LCOL=['#f4a6b8','#e86a8a','#f7c9a6','#c9a3e0','#f3d79b','#9fd0a8','#a9c7ef']
function petals(k: number,R: number[],from=k){let idx=0;return LAYERS.map(([cnt,len,wid])=>{let g='';for(let j=0;j<cnt;j++){const span=Math.PI*1.1,a=-Math.PI/2-span/2+span*(j+.5)/cnt,i=idx++,lit=R[i]<k,L=lit?len:len*.45,W=lit?wid:wid*.5,tx=50+Math.cos(a)*L,ty=74+Math.sin(a)*L,nx=-Math.sin(a)*W,ny=Math.cos(a)*W
  g+=`<path class="${lit&&R[i]>=from?'q4-emblem-new':''}" d="M50 74 Q${((50+tx)/2+nx).toFixed(1)} ${((74+ty)/2+ny).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} Q${((50+tx)/2-nx).toFixed(1)} ${((74+ty)/2-ny).toFixed(1)} 50 74Z" fill="${lit?LCOL[i%7]:'#4f6b45'}" stroke="#2b1f14" stroke-width=".5"/>`}return g})}
const STEM='<path d="M22 88 Q50 98 78 88" stroke="#7fb98a" stroke-width="2" fill="none"/><path d="M50 94 V74" stroke="#5d8f58" stroke-width="2"/>'
function lotusBuild(k: number,from: number){return BG+STEM+petals(k,shuffle(18,13),from).join('')}
function lotusDone(){const L=petals(18,shuffle(18,13)),amp=['1.5deg','2.5deg','3.5deg']
 const gl='q4-emblem-l'+uid++
 return BG+enter(`<defs><radialGradient id="${gl}"><stop offset="0" stop-color="#f4a6b8"/><stop offset="1" stop-color="#f4a6b8" stop-opacity="0"/></radialGradient></defs><circle class="q4-emblem-glow" cx="50" cy="56" r="40" fill="url(#${gl})"/><ellipse class="q4-emblem-ripple" cx="50" cy="92" rx="10" ry="2.4" fill="none" stroke="#8fb3e8" stroke-width=".8"/><ellipse class="q4-emblem-ripple" style="animation-delay:1.2s" cx="50" cy="92" rx="10" ry="2.4" fill="none" stroke="#8fb3e8" stroke-width=".8"/>`)+STEM
  +L.map((g,i)=>`<g class="q4-emblem-sway" style="--a:${amp[i]};animation-delay:${i*.3}s">${g}</g>`).join('')
  +enter(`<path d="${star(50,70,7,3)}" fill="#f2c94c"/>`+[[44,60,0],[56,58,1],[50,52,2]].map(([x,y,d])=>`<circle class="q4-emblem-rise" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="1.1" fill="#ffe08a" opacity="0"/>`).join(''))+burst(50,62)}


export type StageEmblemProps = {
 stage: number; bar: number; target: number; size?: number; reduced?: boolean; label: string
}
function pieceCount(stage: number) {
 return stage===2 ? 40 : stage===5 ? 18 : fit(stage===1 ? NON.d : stage===3 ? DOVE.d : BOAT.d).length
}
function build(stage: number, k: number, from: number) {
 return stage===2 ? starBuild(k,from) : stage===5 ? lotusBuild(k,from)
  : buildMosaic(stage===1 ? NON : stage===3 ? DOVE : BOAT,k,from)
}
const finish = [nonDone,starDone,doveDone,boatDone,lotusDone]

// Stage keys discard the previous stage's timer and animation state immediately.
export const StageEmblem = memo(function StageEmblem({stage,bar,target,size,reduced,label}: StageEmblemProps) {
 const [mediaReduced,setMediaReduced] = useState(() => typeof matchMedia!=='undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
 useEffect(() => {
  const query=matchMedia('(prefers-reduced-motion: reduce)')
  const change=()=>setMediaReduced(query.matches)
  query.addEventListener('change',change)
  return ()=>query.removeEventListener('change',change)
 },[])
 const current=Math.max(1,Math.min(5,Math.trunc(stage)))
 const N=pieceCount(current),full=bar>=target
 const k=full ? N : Math.min(N-1,Math.floor(Math.max(0,bar)/Math.max(1,target)*N))
 return <EmblemDrawing key={current} stage={current} k={k} full={full} size={size} reduced={reduced??mediaReduced} label={label}/>
})

const EmblemDrawing=memo(function EmblemDrawing({stage,k,full,size,reduced,label}: {
 stage:number; k:number; full:boolean; size?:number; reduced:boolean; label:string
}) {
 const [frame,setFrame]=useState({k,full,from:k,done:false})
 if(frame.k!==k||frame.full!==full) {
  // Only pieces that were unlit in the preceding server update receive the pop class.
  setFrame({k,full,from:k>frame.k?frame.k:k,done:full&&frame.full&&frame.done})
 }
 useEffect(()=>{
  if(!full||reduced)return
  const timer=setTimeout(()=>setFrame(previous=>({...previous,done:true})),650)
  return ()=>clearTimeout(timer)
 },[full,reduced])
 const done=full&&(reduced||frame.done)
 const markup=useMemo(()=>{
  const svg=done ? finish[stage-1]() : build(stage,k,reduced?k:frame.from)
  // CSS cannot stop SMIL. Remove flag waves in reduced motion as well.
  return reduced ? svg.replace(/<animate\b[^>]*\/>/g,'') : svg
 },[stage,k,done,reduced,frame.from])
 return <svg className={`q4-emblem${reduced?' q4-emblem-reduced':''}`} width={size??64} height={size??64} style={size===undefined?undefined:{width:size,height:size}} viewBox="0 0 100 100" role="img" aria-label={label} dangerouslySetInnerHTML={{__html:markup}}/>
})
