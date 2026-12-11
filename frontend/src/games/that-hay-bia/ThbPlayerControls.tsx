import { useState } from 'react'
import type { BiaPlayerView,CardView } from './contracts'

export function ThbVoteButton({card,selected,disabled=false,onChoose}:{card:CardView;selected:boolean;disabled?:boolean;onChoose:(id:string)=>void}){
  return <button className={`thb-vote-option ${selected?'thb-selected':''}`} aria-pressed={selected} disabled={disabled} onClick={()=>onChoose(card.id)}><b className="thb-letter">{card.label}</b><span>{card.text}</span>{selected&&<><span aria-hidden="true">✓</span><span className="thb-sr-only">Đã chọn</span></>}</button>
}
export function ThbWriteForm({game,disabled,onSend,error}:{game:BiaPlayerView;disabled:boolean;onSend:(text:string)=>Promise<void>;error:string}){
  const [text,setText]=useState(game.myBluff??'')
  return <form className="thb-write-form" onSubmit={e=>{e.preventDefault();void onSend(text)}}><label htmlFor="thb-bluff">Bịa một đáp án nghe thật nhất</label><textarea id="thb-bluff" rows={4} maxLength={60} value={text} disabled={disabled} onChange={e=>setText(e.target.value)} aria-describedby={`thb-counter${error?' thb-write-error':''}`} aria-invalid={!!error}/><span id="thb-counter" className="thb-counter">{text.length}/60</span>{game.myBluff!==undefined&&<p className="thb-sent" role="status">Đã gửi: <strong>{game.myBluff}</strong></p>}{error&&<p id="thb-write-error" className="party-error" role="alert">{error}</p>}{game.knewIt&&<section className="thb-knew" role="status"><h2>Bạn biết đáp án thật rồi! +100</h2><p>Thẻ của bạn sẽ không được hiển thị. Bạn vẫn nên bỏ phiếu tìm sự thật nhé!</p></section>}<button disabled={disabled}>{game.myBluff===undefined?'Gửi đáp án':'Sửa đáp án'}</button><p className="thb-muted">Có thể sửa tới khi hết giờ hoặc cả phòng đã gửi.</p></form>
}
export function ThbRoundResult({game}:{game:BiaPlayerView}){
  const result=game.lastResult,chosen=game.cards?.find(c=>c.id===game.myVote),truth=game.cards?.find(c=>c.isTruth)
  return <section className="thb-round-result" aria-live="polite">{result?<><h2>{result.correctVote?'Bạn tìm ra sự thật! +100':chosen&&!chosen.hidden?`Bạn bị lừa bởi thẻ ${chosen.label}`:game.myVote?'Phiếu của bạn không được tính':'Bạn chưa bầu vòng này'}</h2>{result.knewIt&&<p>Bạn biết đáp án thật rồi! +100</p>}<p>Thẻ của bạn lừa được {result.fooledCount} người: +50×{result.fooledCount}</p><strong className="thb-round-gain">+{result.gained} điểm vòng này</strong></>:<><h2>Bạn sẽ vào chơi từ vòng sau</h2><p>Cùng xem sự thật được bật mí nhé!</p></>}{truth&&<div className="thb-truth-answer"><b className="thb-stamp">THẬT</b><p><strong>{truth.label} · {truth.text}</strong></p></div>}<p>{game.explanation}</p></section>
}
