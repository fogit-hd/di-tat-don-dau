import { useEffect, useId, useRef, useState } from 'react'
import type { ExperienceSnapshot as RaceSnapshot, QuestionView } from '../contracts'
import type { ChoiceKind } from '../experience-contracts'
import { TreasurePanel } from './TreasurePanel'
import { WardrobePortrait } from './WardrobePortrait'
import { elapsedTime } from './motion'
import { Glyph, Hourglass, usePanelMotion } from './ui'
import { correctAnswerLabel, toggleMultiOption } from './race-answers'
import { CHOICES, choiceDetails, choiceSummary } from './choice-copy'

type Action=(type:string,extra?:Record<string,unknown>)=>Promise<void>
function ChoiceList({snapshot:s,disabled,onSelect}:{snapshot:RaceSnapshot;disabled:boolean;onSelect:(kind:ChoiceKind)=>void}) {
 const id=useId(),[open,setOpen]=useState<ChoiceKind|null>(null),root=useRef<HTMLDivElement>(null)
 // The details box floats beside its "?" and closes on Escape or a tap anywhere else.
 useEffect(()=>{
  if(!open)return
  const away=(event:PointerEvent)=>{if(!root.current?.querySelector(`[data-choice="${open}"]`)?.contains(event.target as Node))setOpen(null)}
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(null)}
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key)
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key)}
 },[open])
 return <div className="q4-choices" ref={root}>{CHOICES.map((c,index)=>{
  const option=s.experience?.choices?.[c.kind],bits={unityTarget:s.experience?.unity.target,shield:!!s.me?.shield,available:!!option?.available,reason:option?.reason}
  const detailsId=`${id}-${c.kind}-details`,summaryId=`${id}-${c.kind}-summary`
  return <div className={`q4-choice-item ${index===CHOICES.length-1?'is-last':''}`} key={c.kind} data-choice={c.kind}>
   <div className="q4-choice-row"><button className={`q4-action ${c.kind==='self'?'q4-amber':'q4-forest'} q4-choice`} disabled={!option?.available||disabled} aria-describedby={summaryId} onClick={()=>onSelect(c.kind)}><strong>{c.name}</strong><span id={summaryId}>{choiceSummary(c.kind,bits)}</span></button>
    <button type="button" className="q4-choice-info" aria-label={`Chi tiết ${c.name}`} aria-expanded={open===c.kind} aria-controls={detailsId} onClick={()=>setOpen(current=>current===c.kind?null:c.kind)}>?</button></div>
   <p className="q4-choice-details" id={detailsId} role="note" hidden={open!==c.kind}>{choiceDetails(c.kind,bits)}</p>
  </div>
 })}</div>
}
export function RacePanel({snapshot:s,now,busy,reduced,ready,action}:{snapshot:RaceSnapshot;now:number;busy:boolean;reduced:boolean;ready:boolean;action:Action}){
 const q=s.experience!.quiz!,phase=q.phase,elapsed=elapsedTime(s,now),left=Math.max(0,q.until-elapsed),panel=usePanelMotion(phase==='question'?`${phase}:${s.question?.id}`:phase),[lastQuestion,setLastQuestion]=useState<QuestionView>()
 useEffect(()=>{if(s.question)setLastQuestion(s.question)},[s.question])
 const ask=()=>void action('question').catch(()=>{}),waiting=phase==='wait'||phase==='wrong',starAllowed=['ready','wait','wrong','choice','target','treasure'].includes(phase)&&!s.starUsed&&!s.starArmed&&!s.experience!.paused
 const inFlight=useRef(false),[selectionPending,setSelectionPending]=useState(false)
 const selectionDisabled=busy||selectionPending||s.experience!.paused
 async function select(type:'choice'|'target',extra:Record<string,unknown>) {
  if(inFlight.current||selectionDisabled)return
  inFlight.current=true
  setSelectionPending(true)
  try { await action(type,extra) }
  catch { /* The shared action handler reports errors; allow another attempt. */ }
  finally { inFlight.current=false;setSelectionPending(false) }
 }
 const choiceList=<ChoiceList key={`${phase}:${q.number}:${s.question?.id??''}`} snapshot={s} disabled={selectionDisabled} onSelect={choice=>void select('choice',{choice})}/>
 const choosing=phase==='choice'||phase==='target',notices=s.experience?.notices||[],meId=s.me?.id
 // Your own result stays the headline; a newer event from someone else is shown under it, never instead of it.
 const own=[...notices].reverse().find(n=>n.actorId===meId),receipt=own??notices.at(-1),later=own?notices.filter(n=>n.at>=own.at&&n.actorId!==meId&&n.id!==own.id).at(-1):undefined
 return <aside className={`q4-panel q4-paper ${phase==='ready'?'is-ready':''} ${choosing?'is-choice-panel':''}`} aria-label="Câu hỏi và phần thưởng">
  <div ref={panel} className="q4-panel-body">
  {phase==='treasure'&&s.experience?.treasure&&<TreasurePanel snapshot={s} now={now} busy={busy} reduced={reduced} action={action}/>}
  {s.experience?.hintAvailable&&phase!=='treasure'&&<div className="q4-hint-ready"><img src="/assets/duck-race/experience-v6/icons/hint.svg" alt=""/><span>Đang có Gợi ý cho câu phù hợp kế tiếp</span></div>}
  {phase==='question'&&!!s.question?.eliminated?.length&&<div className="q4-hint-applied"><img src="/assets/duck-race/experience-v6/icons/hint.svg" alt=""/><span>Gợi ý đã loại {s.question.eliminated.length} lựa chọn sai</span></div>}
  {phase==='question'&&!!s.experience?.treasurePending&&<p className="q4-treasure-pending">Có {s.experience.treasurePending} kho báu chờ mở sau câu này</p>}
  {phase==='complete'&&<div className="q4-ready"><h2>Đã hoàn thành {s.questionCount} câu hỏi</h2><p>Cuộc đua vẫn tiếp tục. Bạn vẫn có thể nhận gió xuôi theo phần góp trong chặng.</p></div>}
  {phase==='ready'&&<div className="q4-ready"><span className="q4-eyebrow">Kiến thức là lợi thế</span><h2>Sẵn sàng bứt phá?</h2><p>Trả lời đúng để nhận điểm và chọn Chạy riêng, Kéo bạn hoặc Nhờ đẩy.</p><button className="q4-action q4-amber q4-wide" onClick={ask} disabled={!ready||busy||s.experience!.paused}>{ready?'Trả lời câu hỏi':'Đang chuẩn bị…'}</button></div>}
  {phase==='question'&&s.question&&<div className="q4-question"><div className="q4-question-top"><strong>{q.bonus?'Câu thử thách · Câu':'Câu'} {s.question.number}</strong><time className={left<3000?'is-urgent':''}>{Math.ceil(left/1000)}s</time></div><progress aria-label="Thời gian trả lời" max={s.question.ms||10000} value={left}/><h2>{s.question.prompt}</h2><QuestionControls key={s.question.id} question={s.question} disabled={busy||left<=0||s.experience!.paused} action={action}/><small className="q4-question-reward">Câu đúng: +{q.reward} điểm{s.starArmed?' · Ngôi sao ×2':''}</small></div>}
  {waiting&&<div className={`q4-wait ${phase==='wrong'?'is-wrong':''}`}><Hourglass reduced={reduced}/><span className="q4-eyebrow">{phase==='wrong'?(s.answer?.selected===null?'Hết giờ':'Chưa chính xác'):'Một nhịp nghỉ'}</span><h2>{phase==='wrong'?'Thử lại sau':q.pendingChallenge?'Thử thách bắt đầu sau':'Câu tiếp theo sau'} <strong>{Math.ceil(left/1000)}s</strong></h2>{phase==='wrong'&&s.answer&&<p>{s.answer.selected!==null?'Đáp án vừa chọn chưa đúng.':'Hết thời gian trả lời.'}{s.answer.reward<0?` ${s.answer.reward} điểm.`:''}</p>}{phase==='wait'&&receipt?<div className="q4-receipt"><strong>{receipt.title}</strong><p>{receipt.text}</p>{later&&<small className="q4-receipt-later">{later.text}</small>}</div>:<p>Đường đua vẫn tiếp tục.</p>}</div>}
  {choosing&&<div className="q4-choice-state"><span className="q4-eyebrow">Trả lời đúng · +{s.answer?.reward} điểm</span><h2>{phase==='target'?'Chọn người':'Chọn cách'}</h2>
   {phase==='target'&&<><p>{s.experience?.choice==='help'?'Kéo bạn':'Nhờ đẩy'} · bạn hạng {s.me?.rank}/{s.players.length}</p><p>{s.experience?.choice==='help'?'Chỉ 3 người xếp ngay sau':'Chọn một người chơi khác trong danh sách'}</p><div className="q4-targets">{s.experience?.candidates?.map(candidate=>{const player=s.players.find(p=>p.id===candidate.id);return <button className="q4-action q4-forest q4-target-row" key={candidate.id} disabled={!!candidate.blocked||selectionDisabled} onClick={()=>void select('target',{targetId:candidate.id})}>{player&&<WardrobePortrait player={player}/>}<span><strong>{candidate.name} · {candidate.points.toLocaleString('vi-VN')} điểm</strong><small>Hạng {candidate.rank}{candidate.blocked?(s.experience?.choice==='help'?' · Đã nhận Kéo bạn trong chặng này':' · Đã nhận đủ 2 yêu cầu trong chặng này'):candidate.shield?' · Đang có Khiên':''}</small></span></button>})}</div></>}
   {phase==='target'?<details className="q4-change-choice"><summary>Đổi cách</summary>{choiceList}</details>:choiceList}

  </div>}

  {phase!=='question'&&s.answer&&<div className="q4-answer-result" role="status"><strong>Đáp án đúng: {correctAnswerLabel(s.answer.correct,lastQuestion)}</strong>{s.answer.explanation&&<p>{s.answer.explanation}</p>}</div>}
  </div>
  {phase!=='question'&&phase!=='complete'&&<button className={`q4-hope ${s.starArmed?'is-armed':''}`} disabled={!starAllowed||busy} onClick={()=>void action('star').catch(()=>{})}><Glyph kind="star"/><span><strong>{s.starArmed?'Ngôi sao đã sẵn sàng':s.starUsed?'Đã dùng Ngôi sao':'Ngôi sao'}</strong><small>{s.starArmed?'Câu kế tiếp: đúng ×2, sai mất điểm':s.starUsed?'Một lần mỗi trận':'Câu kế tiếp: đúng ×2, sai mất điểm'}</small></span></button>}
 </aside>
}


function QuestionControls({question,disabled,action}:{question:QuestionView;disabled:boolean;action:Action}) {
 const [selected,setSelected]=useState<string[]>(question.revealed?[question.revealed]:[])
 const [text,setText]=useState(''),[submitted,setSubmitted]=useState(false)
 const locked=disabled||submitted
 async function send(response:{optionId:string}|{value:boolean}|{optionIds:string[]}|{text:string}) {
  if(locked)return
  setSubmitted(true)
  try { await action('answer',{questionId:question.id,response}) }
  catch { setSubmitted(false) }
 }
 if(question.type==='TRUE_FALSE')return <div className="q4-answers q4-boolean-answers">{[true,false].map(value=><button key={String(value)} disabled={locked} onClick={()=>void send({value})}>{value?'Đúng':'Sai'}</button>)}</div>
 if(question.type==='TEXT')return <form className="q4-text-answer" onSubmit={event=>{event.preventDefault();if(text.trim())void send({text})}}>
  {question.textHint&&<p className="q4-text-hint">Gợi ý: {question.textHint}</p>}
  <label htmlFor="q4-answer-text">Đáp án của bạn</label><input id="q4-answer-text" value={text} onChange={event=>setText(event.target.value)} maxLength={100} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" disabled={locked}/>
  <button className="q4-action q4-forest" type="submit" disabled={locked||!text.trim()}>Gửi</button>
 </form>
 return <><div className="q4-answers">{question.options.map((option,index)=>{
  const revealed=question.revealed===option.id,eliminated=question.eliminated?.includes(option.id),chosen=selected.includes(option.id)
  return <button key={option.id} className={eliminated?'is-eliminated':undefined} disabled={locked||eliminated||revealed} aria-pressed={chosen} onClick={()=>{
   if(question.type==='MULTI')setSelected(current=>toggleMultiOption(current,option.id,question.revealed))
   else {setSelected([option.id]);void send({optionId:option.id})}
  }}><b>{'ABCDEF'[index]}</b><span>{option.text}</span>{revealed&&<small className="q4-hint-tag">Gợi ý</small>}</button>
 })}</div>{question.type==='MULTI'&&<button className="q4-action q4-forest q4-answer-send" disabled={locked||!selected.length} onClick={()=>void send({optionIds:selected})}>Gửi</button>}</>
}
