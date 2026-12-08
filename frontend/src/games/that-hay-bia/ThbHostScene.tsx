import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { BiaHostView, CardView } from './contracts'
import { Curtains } from './StageArt'
import { bestBluffers } from './results'

export function PaperCard({ card, reveal, names, index = 0 }: { card: CardView; reveal: boolean; names: Map<string,string>; index?: number }) {
  const authors = (card.authorIds ?? []).map(id=>names.get(id)||'Người chơi').join(', ')
  return <article className={`thb-paper ${card.text.length>42?'thb-paper-long':''} ${reveal?'thb-flip':''} ${reveal&&card.isTruth?'thb-truth':''} ${card.hidden?'thb-hidden-card':''}`} style={{animationDelay:`${index*110}ms`}}>
    <div className="thb-card-heading"><b className="thb-letter">{card.label}</b>{reveal && card.isTruth && <strong className="thb-stamp">THẬT</strong>}{card.hidden && <span>Đã ẩn</span>}</div>
    <p className="thb-card-text">{card.text}</p>
    {reveal && <div className="thb-card-result">{!card.isTruth && <p className="thb-authors" title={authors}>{authors?`Bịa bởi ${authors} · lừa ${card.fooled ?? 0}`:'Đáp án nhiễu'}</p>}<span>{card.voterIds?.length ?? 0} phiếu</span></div>}
  </article>
}

export function ThbHostScene({ game, players, seconds, code = '', busy = false, connected = true, onPause, onEnd, onHide, feedback }: {
  game: BiaHostView; players: PartyPlayer[]; seconds: number; code?: string; busy?: boolean; connected?: boolean
  onPause: () => void; onEnd: () => void; onHide: (cardId: string) => Promise<void> | void; feedback?: ReactNode
}) {
  const [pickerRound,setPickerRound] = useState<number|null>(null)
  const picker=pickerRound===game.round
  const names = new Map(players.map(p=>[p.id,p.name])), reveal = game.phase==='reveal'
  const winners = bestBluffers(game.cards ?? []).map(id=>names.get(id)||'Người chơi').join(', ')
  const disabled = busy || !connected
  return <main className={`thb thb-host thb-phase-${game.phase}`}><Curtains/>
    <div className="thb-host-content"><header className="thb-host-header"><strong>Thật hay Bịa</strong><span>Phòng {code}</span><span>Vòng {game.round}/{game.totalRounds} · {game.phase==='write'?'Bịa đáp án':game.phase==='vote'?'Tìm sự thật':reveal?'Lật thẻ':'Sắp mở màn'}</span><div className="thb-clock" role="timer" aria-label={`Còn ${seconds} giây`}>{game.paused?'Đã dừng':`${seconds}s`}</div></header>
      <div className="thb-host-feedback">{feedback}</div>
      {game.phase==='countdown' ? <section className="thb-countdown" role="status"><h1>Sắp đến lượt bạn kể chuyện!</h1><strong>{seconds || 1}</strong><p>Bịa một đáp án nghe thật thuyết phục.</p></section> : <>
        <section className={`thb-board ${(game.prompt?.length??0)>170?'thb-board-long':''}`}><h1>{game.prompt}</h1></section>
        {game.phase==='write' ? <section className="thb-write-stage"><div className="thb-inkwell" aria-hidden="true">✎</div><h2>Bịa một đáp án nghe như thật</h2><p>Gửi trên điện thoại của bạn · tối đa 60 ký tự</p><strong>Đã gửi {game.submittedCount}/{game.voterCount}</strong><p className="thb-muted">Danh tính tác giả sẽ được bật mí sau khi bỏ phiếu.</p></section> : <div className="thb-card-grid" key={`${game.round}-${game.phase}`}>{game.cards?.map((card,i)=><PaperCard key={card.id} card={card} reveal={reveal} names={names} index={i}/>)}</div>}
        {reveal && <section className="thb-reveal-note"><p>{game.explanation}</p><p><strong>Kẻ lừa giỏi nhất vòng:</strong> <span title={winners}>{winners || 'Chưa có ai lừa được người khác'}</span></p></section>}
      </>}
    </div>
    {game.paused && <div className="thb-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ đã được giữ lại.</p></div>}
    <footer className="thb-host-footer"><strong>{game.phase==='write'?`Đã gửi ${game.submittedCount}/${game.voterCount}`:game.phase==='vote'?`Đã bầu ${game.votedCount}/${game.voterCount}`:reveal?'Sự thật đã sáng tỏ':'Cả phòng sẵn sàng nhé!'}</strong><div className="thb-host-controls" aria-label="Điều khiển chủ phòng">
      {game.phase==='vote' && <div className="thb-hide-control"><button disabled={disabled || game.paused} aria-expanded={picker} aria-controls="thb-hide-picker" onClick={()=>setPickerRound(picker?null:game.round)}>Ẩn đáp án…</button>{picker && !game.paused && <section id="thb-hide-picker" className="thb-hide-picker" aria-label="Chọn thẻ cần ẩn" onKeyDown={e=>{if(e.key==='Escape')setPickerRound(null)}}><p>Chọn đáp án bịa cần ẩn. Máy chủ sẽ kiểm tra thẻ hợp lệ.</p>{game.cards?.filter(c=>!c.hidden).map(c=><button key={c.id} aria-label={`Ẩn thẻ ${c.label}: ${c.text}`} disabled={disabled} onClick={async()=>{await onHide(c.id);setPickerRound(null)}}><b>{c.label}</b><span>{c.text}</span></button>)}<button onClick={()=>setPickerRound(null)}>Đóng</button></section>}</div>}
      <button disabled={disabled} onClick={onPause}>{game.paused?'Tiếp tục':'Tạm dừng'}</button><button disabled={disabled} onClick={onEnd}>Kết thúc sớm</button>
    </div></footer>
  </main>
}

export function ThbHostFinished({ game, players, code, onNewRoom, newRoomDisabled = false, needsLogin = false, feedback }: {
  game: BiaHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; needsLogin?: boolean; feedback?: ReactNode
}) {
  const names = new Map(players.map(p=>[p.id,p.name]))
  return <main className="thb thb-host thb-finished"><Curtains/><div className="thb-finish-content"><header><p>Phòng {code} · Sau {game.round} vòng kể chuyện</p><h1>Những bậc thầy bịa chuyện</h1></header><div className="thb-finish-feedback">{feedback}</div>
    <div className="thb-podium">{[2,1,3].map(rank=>{const entry=game.ranking?.find(p=>p.rank===rank); if(!entry)return null; const name=names.get(entry.id)||'Người chơi'; return <section key={entry.id} className={`thb-place thb-place-${rank}`} aria-label={`Hạng ${rank}: ${name}, ${entry.score} điểm`}><h2 title={name}>{name}</h2><strong>{entry.score} điểm</strong><span>lừa {entry.fooledTotal} người</span><div className="thb-pedestal"><b>{rank===1?'♛':rank}</b>{rank===1 && <span>Hạng 1</span>}</div></section>})}</div>
    <ol className="thb-ranking" start={4}>{game.ranking?.filter(p=>p.rank>=4 && p.rank<=10).map(p=><li key={p.id} value={p.rank}><b>{p.rank}</b><span title={names.get(p.id)}>{names.get(p.id)||'Người chơi'}</span><strong>{p.score} điểm<small>lừa {p.fooledTotal} người</small></strong></li>)}</ol>
    <div className="thb-finish-actions"><button onClick={onNewRoom} disabled={newRoomDisabled}>Chơi ván mới</button>{needsLogin && <Link to="/that-hay-bia">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
  </div></main>
}
