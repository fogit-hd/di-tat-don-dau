import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import type { CdHostView } from './contracts'
import { HexMap } from './HexMap'
import { TeamBadge } from './StageArt'
import { eventSentence } from './map-helpers'

export function CdHostScene({ game, seconds, code = '', busy = false, connected = true, onPause, onEnd, feedback }: {
  game: CdHostView; players: PartyPlayer[]; seconds: number; code?: string; busy?: boolean; connected?: boolean; onPause: () => void; onEnd: () => void; feedback?: ReactNode
}) {
  const reveal = game.phase === 'resolve'
  return <main className={`cd cd-host cd-phase-${game.phase}`}>
    <header className="cd-host-header"><strong>Chiếm Đất</strong><span>Phòng {code}</span><span>Vòng {game.round}/{game.totalRounds} · {game.phase === 'question' ? 'Trả lời' : game.phase === 'plant' ? 'Cắm cờ' : reveal ? 'Phân xử' : 'Chuẩn bị'}</span><b className="cd-clock" role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</b></header>
    <div className="cd-feedback">{feedback}</div>
    {game.phase === 'countdown' ? <section className="cd-countdown"><h1>Cả làng sẵn sàng!</h1><strong>{seconds || 1}</strong><p>Trả lời đúng, chung sức chiếm đất.</p></section> : <div className="cd-host-body"><section className="cd-map-column">
      {game.question && <section className="cd-question"><h1>{game.question.prompt}</h1><div className="cd-host-options">{game.question.options.map((o, i) => <p key={o.id} className={reveal && o.id === game.correctOptionId ? 'cd-correct' : ''}><b>{String.fromCharCode(65 + i)}</b> {o.text}{reveal && o.id === game.correctOptionId && <strong> · Đáp án đúng</strong>}</p>)}</div>{reveal && <p className="cd-explanation">{game.explanation}</p>}</section>}
      <div className="cd-map-space"><HexMap key={`${game.round}-${game.phase}`} cells={game.cells} events={reveal ? game.events : undefined} badges={reveal ? game.strengths : undefined}/></div>
      <p className="cd-map-key">Ruộng: 1 · Chợ: 2 · Đình: 3 · +1 mỗi ô nối với nhà</p>
    </section><aside className="cd-scoreboard"><h2>Bảng làng</h2>{game.teams.map(t => <section className="cd-team-row" key={t.id}><TeamBadge team={t.id}/><strong>{t.score}<small>điểm</small></strong><p>{t.cellCount} ô · {t.memberIds.length} người{game.phase === 'plant' && <b> · {t.flagsThisRound} cờ</b>}</p></section>)}
      {game.phase === 'plant' && <p className="cd-plant-note">Cả làng chọn ô trên điện thoại. Kế hoạch được giữ kín tới khi phân xử.</p>}
      {reveal && <section className="cd-events" aria-label="Diễn biến vòng"><h2>Đất đổi chủ</h2>{game.events?.length ? game.events.map((e, i) => <p key={i}>{eventSentence(e, game.cells)}</p>) : <p>Chưa có ô nào đổi chủ trong vòng này.</p>}</section>}
    </aside></div>}
    {game.paused && <div className="cd-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ đã được giữ lại.</p></div>}
    <footer className="cd-host-footer"><strong>{game.phase === 'question' ? `Đã trả lời ${game.answeredCount}/${game.playerCount}` : game.phase === 'plant' ? `Đã cắm ${game.plantedCount ?? 0}/${game.flagCount ?? 0} cờ` : reveal ? 'Cùng xem thành quả của làng!' : 'Cả phòng sẵn sàng nhé!'}</strong><div><button disabled={busy || !connected} onClick={onPause}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !connected} onClick={onEnd}>Kết thúc sớm</button></div></footer>
  </main>
}

export function CdHostFinished({ game, players, code, onNewRoom, newRoomDisabled = false, needsLogin = false, feedback }: {
  game: CdHostView; players: PartyPlayer[]; code: string; onNewRoom: () => void; newRoomDisabled?: boolean; needsLogin?: boolean; feedback?: ReactNode
}) {
  const names = new Map(players.map(p => [p.id, p.name])), best = game.playerRanking?.[0]
  return <main className="cd cd-host cd-finished"><header><p>Phòng {code} · Sau {game.round} vòng</p><h1>Làng chung sức, đất liền tay</h1>{feedback}</header>
    <div className="cd-podium">{[2, 1, 3, 4].map(rank => { const t = game.teamRanking?.find(t => t.rank === rank); return t && <section key={t.id} className={`cd-place cd-place-${rank}`}><TeamBadge team={t.id}/><strong>{t.score} điểm</strong><p>{t.cellCount} ô · Giá trị đất + thưởng vùng liền</p><div className="cd-pedestal">Hạng {rank}</div></section> })}</div>
    <p className="cd-best">Người cắm cờ giỏi nhất: <strong>{best ? names.get(best.id) || 'Người chơi' : 'Chưa có người chơi'}</strong>{best && ` · ${best.score} điểm`}</p>
    <ol className="cd-ranking">{game.playerRanking?.slice(0, 10).map(p => <li key={p.id}><b>{p.rank}</b><span className="cd-ranking-person"><span title={names.get(p.id)}>{names.get(p.id) || 'Người chơi'}</span>{p.team && <TeamBadge team={p.team}/>}</span><strong>{p.score} điểm<small>{p.correct} câu đúng</small></strong></li>)}</ol>
    <div className="cd-finish-actions"><button onClick={onNewRoom} disabled={newRoomDisabled}>Chơi ván mới</button>{needsLogin && <Link to="/chiem-dat">Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link></div>
  </main>
}
