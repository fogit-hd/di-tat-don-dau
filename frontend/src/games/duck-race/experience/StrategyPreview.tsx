import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExperienceSnapshot, QuizRacerView } from '../contracts'
import { EXPERIENCE_RULES, unityTarget } from '../experience-contracts'
import { PhaserView } from './PhaserView'
import { RacePanel } from './RacePanel'
import { HostRaceScreen } from './HostRaceScreen'
import { WardrobePortrait } from './WardrobePortrait'
import { TreasureAnnouncement as TreasureAnnouncementPreview } from './TreasureAnnouncement'
import './experience.css'
import './strategy-preview.css'

type Screen='choices'|'treasure'|'challenge'|'challenge-win'|'hint'|'host'
type Prize='random'|'swap'|'double'|'gift'
const initial:QuizRacerView[]=[
 {id:'b',name:'Nhóm Mây',color:'blue',points:620,rank:1,y:1,shield:0,connected:true,correct:0,answered:0,cosmetics:{glasses:'',scarf:''},scoreEvents:[]},
 {id:'a',name:'Nhóm của bạn',color:'green',points:480,rank:2,y:3,shield:1,connected:true,correct:0,answered:0,cosmetics:{glasses:'brass',scarf:'red'},scoreEvents:[]},
 {id:'c',name:'Nhóm Lá',color:'yellow',points:340,rank:3,y:5,shield:0,connected:true,correct:0,answered:0,cosmetics:{glasses:'',scarf:''},scoreEvents:[]},
]
const CHEST='/assets/duck-race/eras-v2/chests/safe/'
const OPTIONS=['Tiếp nhận công nghệ, chọn lĩnh vực phù hợp','Tự nghiên cứu mọi công nghệ từ đầu','Chỉ nhập khẩu sản phẩm hoàn chỉnh','Đóng cửa để tự sản xuất']

/** Owner-review prototype only. No network, live room, server points or real rewards. */
export function StrategyPreview(){
 const [screen,setScreen]=useState<Screen>('treasure'),[players,setPlayers]=useState(initial),[clock,setClock]=useState(0)
 const [opened,setOpened]=useState(-1),[frame,setFrame]=useState(-1),[prize,setPrize]=useState<Prize>('random'),[result,setResult]=useState(''),[selected,setSelected]=useState(-1)
 const [won,setWon]=useState<Exclude<Prize,'random'>|null>(null),[swapDone,setSwapDone]=useState(false)
 const [swapScore,setSwapScore]=useState<{before:number;after:number}|null>(null),[lastDrop,setLastDrop]=useState('')
 const [hostQueue,setHostQueue]=useState<{id:number;name:string}[]>([]),serial=useRef(0)
 const hostNotice=hostQueue[0]
 const dismissHost=useCallback(()=>setHostQueue(queue=>queue.slice(1)),[])
 const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const started=useRef(performance.now()),chests=useRef<HTMLDivElement>(null)
 useEffect(()=>{const timer=setInterval(()=>setClock(performance.now()-started.current),40);return()=>clearInterval(timer)},[])
 function announce(name:string){const entry={id:++serial.current,name};setHostQueue(queue=>[...queue,entry])}
 function dropTreasure(){const recipient=players[Math.floor(Math.random()*players.length)];if(!recipient)return;setLastDrop(recipient.name);announce(recipient.name)}
 function reset(next:Screen){setSwapScore(null);setLastDrop('');setScreen(next);setOpened(-1);setFrame(-1);setResult('');setSelected(-1);setWon(null);setSwapDone(false);setPlayers(initial);setHostQueue([]);if(next==='host')announce('Nhóm của bạn')}
 useEffect(()=>{
  if(opened<0||result)return
  let step=0
  const timer=setInterval(()=>{
   setFrame(step++)
   if(step<7)return
   clearInterval(timer)
   const roll=Math.random(),outcome=prize==='random'?(roll<.25?'swap':roll<.5?'double':'gift'):prize
   const at=performance.now()-started.current,own=players.find(p=>p.id==='a')!
   setWon(outcome)
   if(outcome==='swap'){setResult('Bạn nhận quyền hoán đổi. Chọn một con vịt bên dưới.');return}
   setPlayers(previous=>previous.map(p=>{
    const points=p.id==='a'?(outcome==='double'?p.points*2:p.points+200):p.points
    return {...p,points,scoreEvents:points===p.points?p.scoreEvents:[{seq:1,at,before:p.points,after:points,delta:points-p.points,reason:'Rương báu (xem mẫu)'}]}
   }).sort((a,b)=>b.points-a.points).map((p,i)=>({...p,rank:i+1})))
   setResult(outcome==='double'?`Nhân đôi số điểm: ${own.points} thành ${own.points*2}`:'Bạn nhận 200 điểm')
  },reduced?30:120)
  return()=>clearInterval(timer)
 // A chest opening samples its scenario once; rerenders never reroll the reward.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[opened])
 useEffect(()=>{
  const group=chests.current;if(!group||reduced)return
  const motion=group.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'})
  return()=>motion.cancel()
 },[screen,reduced])
 function openChest(index:number){
  if(opened>=0)return
  setOpened(index)
  if(!reduced)chests.current?.children[index]?.animate([{transform:'rotate(0deg)'},{transform:'rotate(-5deg)'},{transform:'rotate(5deg)'},{transform:'rotate(-3deg)'},{transform:'rotate(0deg)'}],{duration:400})
 }
 function swapWith(id:string){
  if(won!=='swap'||swapDone||id==='a')return
  const own=players.find(p=>p.id==='a')!,target=players.find(p=>p.id===id);if(!target)return
  const at=performance.now()-started.current
  setPlayers(previous=>previous.map(p=>{const points=p.id==='a'?target.points:p.id===id?own.points:p.points;return {...p,points,scoreEvents:points===p.points?p.scoreEvents:[{seq:1,at,before:p.points,after:points,delta:points-p.points,reason:'Hoán đổi kho báu (xem mẫu)'}]}}).sort((a,b)=>b.points-a.points).map((p,i)=>({...p,rank:i+1})))
  setSwapDone(true);setSwapScore({before:own.points,after:target.points});setResult(`Đã hoán đổi điểm và vị trí với ${target.name}`)
 }
 const me=players.find(p=>p.id==='a')!
 const snapshot={code:'BẢN XEM',mode:'quiz-v4',phase:'racing',duration:EXPERIENCE_RULES.durationMs,serverTime:clock,startedAt:0,endsAt:EXPERIENCE_RULES.durationMs,players,me,hazards:[],logs:[],storage:'memory',questionCount:40,answer:{selected:'a',correct:'a',explanation:'',reward:18,stake:0,nextAt:0},experience:{elapsed:clock,paused:false,era:0,capacity:50,myGiven:3,requestChain:0,unity:{stage:1,bar:6,target:unityTarget(3,1),outcomes:[]},quiz:{phase:'choice',until:0,reward:18,number:4},choices:{self:{available:true,reason:''},help:{available:true,reason:''},request:{available:true,reason:''}}}} as ExperienceSnapshot
 return <main className="q4-shell q4-room-shell q4-strategy-preview">
  <header className="strategy-toolbar"><strong>Bản thiết kế — dữ liệu minh họa</strong><nav aria-label="Các trạng thái xem trước">
   <button onClick={()=>reset('choices')}>Ba lựa chọn</button><button onClick={()=>reset('treasure')}>Rương báu 2,5%</button><button onClick={()=>reset('challenge')}>Một câu thử thách</button><button onClick={()=>reset('challenge-win')}>Thưởng Gợi ý</button><button onClick={()=>reset('host')}>Host: chúc mừng</button>
  </nav></header>
  {screen==='host'?<section className="strategy-host-surface"><HostRaceScreen snapshot={{...snapshot,me:undefined}} now={clock} reduced={reduced}/><button className="q4-action q4-amber strategy-drop-treasure" onClick={dropTreasure}>Thả kho báu</button><div className="strategy-host-fixtures">{lastDrop&&<span role="status">Đã thả kho báu cho {lastDrop}</span>}<button onClick={()=>announce('Nhóm của bạn')}>Nhóm của bạn nhận kho báu</button><button onClick={()=>announce('Nhóm Lá')}>Nhóm Lá nhận kho báu</button><button onClick={()=>announce('Nhóm tên dài cùng nhau học tốt và giữ vững đoàn kết')}>Thử tên dài</button></div>{hostNotice&&<TreasureAnnouncementPreview key={hostNotice.id} name={hostNotice.name} reduced={reduced} onDone={dismissHost}/>}</section>:<section className="q4-play strategy-layout"><div className="q4-race-column">
   <header className="q4-hud strategy-hud"><strong>{me.name}</strong><span>{me.points} điểm</span><small>Chặng 1 — Bản xem bố cục và chuyển động</small></header>
   <div className="q4-arena"><PhaserView input={{snapshot,now:clock,host:false,reduced}}/>{result&&<p className="strategy-receipt" role="status">{result}</p>}</div>
   <div className="q4-hud strategy-standings">{players.map(p=><span key={p.id}>{p.rank}. {p.name} <b>{p.points}</b></span>)}</div>
  </div>
  {screen==='choices'?<RacePanel snapshot={snapshot} now={clock} busy={false} ready reduced={reduced} action={async()=>{}}/>:
   <aside className="q4-panel q4-paper strategy-panel"><div className="q4-panel-body">
    {screen==='treasure'&&<><span className="q4-eyebrow">Kho báu hiếm — cơ hội 2,5% sau câu thường đúng</span><h1>Bạn tìm thấy kho báu!</h1><p>Chọn một rương. Cả ba có cùng xác suất, chỉ mở được một.</p>
     <div className="strategy-chests" ref={chests}>{[0,1,2].map(i=><button key={i} className={`strategy-chest ${opened>=0&&opened!==i?'is-unselected':''}`} disabled={opened>=0} aria-label={`Mở rương ${i+1}`} onClick={()=>openChest(i)}>
      {opened===i&&<svg className="strategy-rays" viewBox="0 0 160 160" aria-hidden="true"><g fill="#f1c45f"><path d="m80 78-9-65 18 0zM83 79l43-51 12 14zM84 83l65-9v18zM80 84l9 65H71zM76 83l-65 9V74zM77 79 25 41l13-14z"/></g></svg>}
      <img src={CHEST+(opened===i&&frame>=0?Math.min(5,frame)+'.webp':'0.webp')} alt="" draggable={false}/><span>Rương {i+1}</span>
     </button>)}</div>
     {(result||opened>=0)&&<p className="strategy-prize" role="status">{swapScore?`Điểm của bạn: ${swapScore.before.toLocaleString('vi-VN')} → ${swapScore.after.toLocaleString('vi-VN')}`:result||'Rương đang mở…'}</p>}
     {won==='swap'&&!swapDone&&<div className="strategy-swap-targets"><h2>Chọn vịt để hoán đổi</h2><p>Toàn bộ vịt khác trong phòng, không giới hạn thứ hạng. Đổi cả điểm và vị trí.</p><ul>{players.filter(p=>p.id!==me.id).map(p=><li key={p.id}><button className="q4-action q4-forest strategy-swap-target" onClick={()=>swapWith(p.id)}><WardrobePortrait player={p}/><span><strong>{p.name}</strong><small>Hạng {p.rank}</small></span><b>{p.points.toLocaleString('vi-VN')} điểm</b></button></li>)}</ul></div>}
     {result&&(won!=='swap'||swapDone)&&<button className="q4-action q4-forest q4-wide" onClick={()=>reset('choices')}>Tiếp tục chọn cách</button>}
     <details className="strategy-fixture"><summary>Thử kịch bản trong bản xem</summary><label>Kết quả mẫu <select value={prize} disabled={opened>=0} onChange={e=>setPrize(e.target.value as Prize)}><option value="random">Ngẫu nhiên</option><option value="swap">Hoán đổi</option><option value="double">Nhân đôi</option><option value="gift">Cộng 200</option></select></label><button onClick={()=>reset('treasure')}>Xem lại</button></details>
    </>}
    {(screen==='challenge'||screen==='hint')&&<><span className="q4-eyebrow">{screen==='hint'?'Câu thường kế tiếp — đã dùng Gợi ý':'Thử thách kiến thức — một câu khó'}</span><h1>{screen==='hint'?'Hai đáp án đã được loại':'Đúng nhận 40 điểm và một thẻ Gợi ý'}</h1><p>{screen==='hint'?'Thẻ được dùng một lần, không cộng dồn.':'Sai hoặc hết giờ: không nhận thưởng thử thách. Không quay rương báu.'}</p><h2>Để “đi tắt, đón đầu” có hiệu quả, một nước đi sau nên làm gì?</h2>
     <div className="q4-answers">{OPTIONS.map((answer,i)=><button key={answer} disabled={selected>=0||(screen==='hint'&&(i===1||i===3))} onClick={()=>{setSelected(i);if(i===0){if(screen==='challenge'){setPlayers(previous=>previous.map(p=>p.id!=='a'?p:{...p,points:p.points+40,scoreEvents:[{seq:2,at:clock,before:p.points,after:p.points+40,delta:40,reason:'Thử thách (xem mẫu)'}]}));setScreen('challenge-win')}else setResult('Câu thường đúng: nhận 18 điểm')}}}><b>{'ABCD'[i]}</b><span>{answer}</span></button>)}</div>
     {selected>0&&<p role="status">Chưa chính xác. Không nhận thưởng thử thách.</p>}{screen==='hint'&&result&&<p role="status">{result}</p>}
    </>}
    {screen==='challenge-win'&&<><span className="q4-eyebrow">Hoàn thành thử thách</span><svg className="strategy-hint" viewBox="0 0 180 150" aria-label="Thẻ Gợi ý"><path d="M25 20h130v110H25z" fill="#204e3b" stroke="#bc8a39" strokeWidth="5"/><path d="M51 40h78v70H51z" fill="none" stroke="#f2d18b" strokeWidth="2"/><path d="M90 48c-25 0-28 27-13 38v10h26V86c15-11 12-38-13-38z" fill="#f2d18b"/><path d="M80 103h20m-16 7h12" stroke="#f2d18b" strokeWidth="4"/></svg><h1>40 điểm và thẻ Gợi ý</h1><p>Câu thường tiếp theo tự loại hai đáp án sai. Thẻ không cộng dồn và không dùng trong Thử thách.</p><button className="q4-action q4-forest q4-wide" onClick={()=>{setSelected(-1);setScreen('hint')}}>Xem câu có Gợi ý</button></>}
   </div></aside>}
  </section>}
 </main>
}
