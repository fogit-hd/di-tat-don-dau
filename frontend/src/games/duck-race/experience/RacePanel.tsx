import { useEffect, useState } from 'react'
import type { ExperienceSnapshot as RaceSnapshot } from '../contracts'
import { unityPercent, type ChoiceKind } from '../experience-contracts'
import { TreasurePanel } from './TreasurePanel'
import { WardrobePortrait } from './WardrobePortrait'
import { elapsedTime } from './motion'
import { Glyph, Hourglass, usePanelMotion } from './ui'

type Action=(type:string,extra?:Record<string,unknown>)=>Promise<void>
const CHOICES:{kind:ChoiceKind;name:string;detail:string;extra?:string}[]=[
 {kind:'self',name:'Tự lực',detail:'Bạn nhận 30–50 điểm',extra:'10% nhận Bảo hộ, 20% nhận câu hỏi thử thách'},
 {kind:'help',name:'Tương trợ',detail:'Bạn nhận 35–45 điểm, người được giúp nhận 25–40 điểm\nGóp vào Khối',extra:'Người nhận đúng câu kế tiếp: cả hai thêm 15 điểm'},
 {kind:'request',name:'Yêu cầu hỗ trợ',detail:'Nhận 4–6% điểm từ một người chơi khác do bạn chọn\nKhông tăng Khối đoàn kết. Tối đa hai lượt liên tiếp. Bảo hộ có thể chặn'},
]
export function RacePanel({snapshot:s,now,busy,reduced,ready,action}:{snapshot:RaceSnapshot;now:number;busy:boolean;reduced:boolean;ready:boolean;action:Action}){
 const q=s.experience!.quiz!,phase=q.phase,elapsed=elapsedTime(s,now),left=Math.max(0,q.until-elapsed),panel=usePanelMotion(phase==='question'?`${phase}:${s.question?.id}`:phase),[selected,setSelected]=useState('')
 useEffect(()=>setSelected(''),[s.question?.id])
 const ask=()=>void action('question').catch(()=>{}),waiting=phase==='wait'||phase==='wrong',starAllowed=['ready','wait','wrong','choice','target','treasure'].includes(phase)&&!s.starUsed&&!s.starArmed&&!s.experience!.paused
 const choices=CHOICES.map(c=>c.kind==='self'&&s.me?.shield?{...c,extra:'10% nhận Bảo hộ, 40% nhận câu hỏi thử thách (đang có Bảo hộ)'}:c.kind==='help'&&s.experience?.unity.target?{...c,detail:c.detail.replace('Góp vào Khối',`Khối đoàn kết tăng ${unityPercent(3,s.experience.unity.target)}`)}:c)
 const choosing=phase==='choice'||phase==='target',notices=s.experience?.notices||[],meId=s.me?.id
 // Your own result stays the headline; a newer event from someone else is shown under it, never instead of it.
 const own=[...notices].reverse().find(n=>n.actorId===meId),receipt=own??notices.at(-1),later=own?notices.filter(n=>n.at>=own.at&&n.actorId!==meId&&n.id!==own.id).at(-1):undefined
 return <aside className={`q4-panel q4-paper ${phase==='ready'?'is-ready':''} ${choosing?'is-choice-panel':''}`} aria-label="Câu hỏi và phần thưởng">
  <div ref={panel} className="q4-panel-body">
  {phase==='treasure'&&s.experience?.treasure&&<TreasurePanel snapshot={s} now={now} busy={busy} reduced={reduced} action={action}/>}
  {s.experience?.hintAvailable&&phase!=='treasure'&&<div className="q4-hint-ready"><img src="/assets/duck-race/experience-v6/icons/hint.svg" alt=""/><span>Đang có Gợi ý cho câu thường kế tiếp</span></div>}
  {phase==='question'&&!!s.question?.eliminated?.length&&<div className="q4-hint-applied"><img src="/assets/duck-race/experience-v6/icons/hint.svg" alt=""/><span>Gợi ý đã loại hai đáp án sai</span></div>}
  {phase==='question'&&!!s.experience?.treasurePending&&<p className="q4-treasure-pending">Có {s.experience.treasurePending} kho báu chờ mở sau câu này</p>}
  {phase==='complete'&&<div className="q4-ready"><h2>Đã hoàn thành {s.questionCount} câu hỏi</h2><p>Cuộc đua vẫn tiếp tục. Bạn vẫn có thể nhận gió xuôi theo phần góp trong chặng.</p></div>}
  {phase==='ready'&&<div className="q4-ready"><span className="q4-eyebrow">Kiến thức là lợi thế</span><h2>Sẵn sàng bứt phá?</h2><p>Trả lời đúng để nhận điểm và chọn Tự lực, Tương trợ hoặc Yêu cầu hỗ trợ.</p><button className="q4-action q4-amber q4-wide" onClick={ask} disabled={!ready||busy||s.experience!.paused}>{ready?'Trả lời câu hỏi':'Đang chuẩn bị đường đua…'}</button></div>}
  {phase==='question'&&s.question&&<div className="q4-question"><div className="q4-question-top"><strong>{q.bonus?'Thử thách kiến thức · Câu':'Câu'} {s.question.number}</strong><time className={left<3000?'is-urgent':''}>{Math.ceil(left/1000)}s</time></div><progress aria-label="Thời gian trả lời" max={s.question.ms||10000} value={left}/><h2>{s.question.prompt}</h2><div className="q4-answers">{s.question.options.map((o,i)=><button key={o.id} className={s.question!.eliminated?.includes(o.id)?'is-eliminated':undefined} disabled={busy||!!selected||left<=0||s.experience!.paused||s.question!.eliminated?.includes(o.id)} aria-pressed={selected===o.id} onClick={()=>{setSelected(o.id);void action('answer',{questionId:s.question!.id,choice:o.id}).catch(()=>setSelected(''))}}><b>{'ABCD'[i]}</b><span>{o.text}</span></button>)}</div><small className="q4-question-reward">Câu đúng: +{q.reward} điểm{s.starArmed?' · Ngôi sao ×2':''}</small></div>}
  {waiting&&<div className={`q4-wait ${phase==='wrong'?'is-wrong':''}`}><Hourglass reduced={reduced}/><span className="q4-eyebrow">{phase==='wrong'?'Chưa chính xác':'Một nhịp nghỉ'}</span><h2>{phase==='wrong'?'Thử lại sau':q.pendingChallenge?'Thử thách bắt đầu sau':'Câu tiếp theo sau'} <strong>{Math.ceil(left/1000)}s</strong></h2>{phase==='wrong'&&s.answer&&<p>{s.answer.selected?'Đáp án vừa chọn chưa đúng.':'Hết thời gian trả lời.'}{s.answer.reward<0?` ${s.answer.reward} điểm.`:''}</p>}{phase==='wait'&&receipt?<div className="q4-receipt"><strong>{receipt.title}</strong><p>{receipt.text}</p>{later&&<small className="q4-receipt-later">{later.text}</small>}</div>:<p>Đường đua vẫn tiếp tục.</p>}</div>}
  {choosing&&<div className="q4-choice-state"><span className="q4-eyebrow">Trả lời đúng · +{s.answer?.reward} điểm</span><h2>{phase==='target'?'Chọn người':'Chọn cách'}</h2>
   {phase==='target'&&<><p>{s.experience?.choice==='help'?'Tương trợ':'Yêu cầu hỗ trợ'} · bạn hạng {s.me?.rank}/{s.players.length}</p><p>{s.experience?.choice==='help'?'Chỉ 3 người xếp ngay sau':'Chọn một người chơi khác trong danh sách'}</p><div className="q4-targets">{s.experience?.candidates?.map(candidate=>{const player=s.players.find(p=>p.id===candidate.id);return <button className="q4-action q4-forest q4-target-row" key={candidate.id} disabled={!!candidate.blocked||busy||s.experience!.paused} onClick={()=>void action('target',{targetId:candidate.id}).catch(()=>{})}>{player&&<WardrobePortrait player={player}/>}<span><strong>{candidate.name} · {candidate.points.toLocaleString('vi-VN')} điểm</strong><small>Hạng {candidate.rank}{candidate.blocked?(s.experience?.choice==='help'?' · Đã nhận Tương trợ trong chặng này':' · Đã nhận đủ 2 yêu cầu trong chặng này'):candidate.shield?' · Đang có Bảo hộ':''}</small></span></button>})}</div></>}
   {phase==='target'?<details className="q4-change-choice"><summary>Đổi cách</summary><div className="q4-choices">{choices.map(c=>{const option=s.experience?.choices?.[c.kind];return <div key={c.kind}><button className={`q4-action ${c.kind==='self'?'q4-amber':'q4-forest'} q4-choice`} disabled={!option?.available||busy||s.experience!.paused} aria-describedby={!option?.available?`choice-reason-${c.kind}`:undefined} onClick={()=>void action('choice',{choice:c.kind}).catch(()=>{})}><strong>{c.name}</strong><span>{c.detail}</span>{c.extra&&<small>{c.extra}</small>}</button>{!option?.available&&<p id={`choice-reason-${c.kind}`}>{option?.reason}</p>}</div>})}</div></details>:<div className="q4-choices">{choices.map(c=>{const option=s.experience?.choices?.[c.kind];return <div key={c.kind}><button className={`q4-action ${c.kind==='self'?'q4-amber':'q4-forest'} q4-choice`} disabled={!option?.available||busy||s.experience!.paused} aria-describedby={!option?.available?`choice-reason-${c.kind}`:undefined} onClick={()=>void action('choice',{choice:c.kind}).catch(()=>{})}><strong>{c.name}</strong><span>{c.detail}</span>{c.extra&&<small>{c.extra}</small>}</button>{!option?.available&&<p id={`choice-reason-${c.kind}`}>{option?.reason}</p>}</div>})}</div>}

  </div>}

  </div>
  {phase!=='question'&&phase!=='complete'&&<button className={`q4-hope ${s.starArmed?'is-armed':''}`} disabled={!starAllowed||busy} onClick={()=>void action('star').catch(()=>{})}><Glyph kind="star"/><span><strong>{s.starArmed?'Ngôi sao đã sẵn sàng':s.starUsed?'Đã dùng Ngôi sao':'Ngôi sao hi vọng'}</strong><small>{s.starArmed?'Câu kế tiếp: đúng ×2, sai mất điểm':s.starUsed?'Một lần mỗi trận':'Câu kế tiếp: đúng ×2, sai mất điểm'}</small></span></button>}
 </aside>
}
