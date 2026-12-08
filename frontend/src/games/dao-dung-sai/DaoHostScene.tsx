import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { DaoHostView } from './contracts'
import { IslandScene } from './IslandScene'

export function DaoHostScene({ game, players, seconds, busy = false, connected = true, onPause, onEnd, feedback }: {
  game: DaoHostView; players: PartyPlayer[]; seconds: number; busy?: boolean; connected?: boolean
  onPause: () => void; onEnd: () => void; feedback?: ReactNode
}) {
  return <main className="dao dao-host">
    <IslandScene game={game} players={players}/>
    <header className="dao-hud"><strong>Đảo Đúng Sai</strong><div><span>Vòng {game.round}/{game.totalRounds}</span><span>{game.aliveCount} trên đảo</span><span>{game.seaCount} dưới biển</span></div></header>
    <div className="dao-host-connection">{feedback}</div>
    <div className="dao-host-copy">
      {game.statement && <section className="dao-statement dao-host-statement"><p>{game.statement.prompt}</p><strong>Đáp án: {game.statement.shownAnswer}</strong></section>}
      {game.phase === 'reveal' && game.reveal && <section className={`dao-reveal-banner ${game.reveal.calm ? 'dao-calm' : ''}`} aria-live="polite">
        {game.reveal.calm && <b className="dao-calm-message">Sóng hiền! Không ai bị loại</b>}
        <h2>Đáp án đúng là {game.reveal.truth ? 'ĐÚNG' : 'SAI'}</h2><strong>{game.reveal.correctAnswerText}</strong><p>{game.reveal.explanation}</p>
      </section>}
    </div>
    <div className="dao-timer" role="timer" aria-label={`Còn ${seconds} giây`}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#fffaf0"/><circle cx="50" cy="50" r="38" fill="none" stroke="#d4e6ec" strokeWidth="9"/><circle cx="50" cy="50" r="38" fill="none" stroke="#f2a33a" strokeWidth="9" strokeDasharray="239" strokeDashoffset={239 * (1-Math.min(1, seconds/(game.phase === 'question' ? 12 : game.phase === 'countdown' ? 3 : 6)))} transform="rotate(-90 50 50)" strokeLinecap="round"/><text x="50" y="60" textAnchor="middle" fontSize="30" fontWeight="900" fill="#163040">{seconds}</text></svg></div>
    {game.phase === 'countdown' && <div className="dao-countdown" role="status"><span>Chuẩn bị lên đảo</span><strong>{seconds || 1}</strong></div>}
    <footer className="dao-host-footer">
      {game.phase === 'question' && <p className="dao-answer-count">Đã chốt {game.answeredCount}/{players.length}</p>}
      <div className="dao-host-controls" aria-label="Điều khiển chủ phòng"><button disabled={busy || !connected} onClick={onPause}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !connected} onClick={onEnd}>Kết thúc sớm</button></div>
    </footer>
    {game.paused && <div className="dao-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ và câu trả lời đã được giữ lại.</p></div>}
  </main>
}

export function DaoHostFinished({ game, players, code, onNewRoom, newRoomDisabled = false, feedback, needsLogin = false }: {
  game: DaoHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; feedback?: ReactNode; needsLogin?: boolean
}) {
  const names = new Map(players.map(p => [p.id,p.name]))
  return <main className="dao dao-host dao-finish"><IslandScene backgroundOnly/>
    <div className="dao-finish-content">
      <header><h1>Những người chinh phục đảo</h1><p>Phòng {code} · Kết thúc sau {game.round} vòng</p></header>
      <div className="dao-finish-feedback">{feedback}</div>
      <div className="dao-podium">{[2,1,3].map(rank => {
        const entry = game.ranking?.find(p => p.rank === rank)
        if (!entry) return null
        const name = names.get(entry.id) || 'Người chơi', crest = rank === 1 ? 65 : rank === 2 ? 85 : 100
        return <section key={entry.id} className={`dao-place dao-place-${rank}`} aria-label={`Hạng ${rank}: ${name}, ${entry.score} điểm`}>
          <h2 title={name}>{name}</h2><strong>{entry.score} điểm</strong>
          <svg viewBox="0 0 300 180" role="img" aria-label={`Đảo hạng ${rank}`}>
            <ellipse cx="150" cy="151" rx="145" ry="23" fill="#0b4f6f55"/>
            <path d={`M8 143 Q30 ${crest} 150 ${crest} Q270 ${crest} 292 143 Q280 169 150 171 Q20 169 8 143Z`} fill={rank === 1 ? '#f7dfaa' : '#e8c98d'}/>
            <path d={`M25 142 Q150 ${crest+12} 275 142`} fill="none" stroke="#cba76b" strokeWidth="3"/>
            <path d={`M150 ${crest+28} V${crest-42}`} stroke="#6c492b" strokeWidth="5"/>
            <path d={`M153 ${crest-42} h55 l-10 16 10 16 h-55Z`} fill={rank===1 ? '#2f9e5b' : rank===2 ? '#1f7fa6' : '#c26141'}/>
            <text x="177" y={crest-19} textAnchor="middle" fontSize="22" fontWeight="900" fill="#fffaf0">{rank}</text>
          </svg>
        </section>
      })}</div>
      <ol className="dao-ranking" start={4}>{game.ranking?.filter(p => p.rank >= 4 && p.rank <= 10).map(p => {
        const name = names.get(p.id) || 'Người chơi'
        return <li key={p.id} value={p.rank}><b>{p.rank}</b><span title={name}>{name}</span><strong>{p.score} điểm</strong></li>
      })}</ol>
      <div className="dao-finish-actions"><button className="party-button" disabled={newRoomDisabled} onClick={onNewRoom}>Chơi ván mới</button>{needsLogin && <Link to="/dao-dung-sai">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
    </div>
  </main>
}
