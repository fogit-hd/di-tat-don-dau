import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { PartyLobby } from '../../shared/party/PartyLobby'
import { loadHostToken } from '../../shared/party/storage'
import { usePartyRoom, type HostEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { DaoHostView, DaoPlayerView } from './contracts'
import { IslandScene } from './IslandScene'
import { RulesSummary } from './DaoLanding'
import { SLUG, createDaoRoom, roomCode } from './room'
import '../../shared/party/party.css'
import './dao.css'

function EndConfirmation({ busy, error, cancel, confirm }: { busy: boolean; error: string; cancel: () => void; confirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = dialog.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={dialog} className="dao dao-end-dialog" onCancel={cancel} aria-labelledby="dao-end-title"><div className="party-panel"><h2 id="dao-end-title">Kết thúc ván ngay?</h2><p>Phòng sẽ chốt bảng xếp hạng hiện tại.</p><button autoFocus disabled={busy} onClick={cancel}>Chơi tiếp</button><button disabled={busy} onClick={confirm}>Kết thúc ván</button>{error && <p role="alert">{error}</p>}</div></dialog>
}

export default function DaoHost() {
  const code = roomCode(useParams().code), navigate = useNavigate(), auth = useHostAuth()
  const token = loadHostToken(SLUG, code)
  const room = usePartyRoom<DaoHostView, DaoPlayerView>({ slug: SLUG, code, token, role: 'host' })
  const packet = room.envelope as HostEnvelope<DaoHostView> | null, game = packet?.game
  const seconds = useCountdown(game?.deadline, room.serverOffset, game?.remainingMs)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [confirmEnd, setConfirmEnd] = useState(false)
  async function action(type: string) {
    setBusy(true); setError('')
    try { await room.act({ type }); setConfirmEnd(false) } catch (err) { setError(err instanceof Error ? err.message : 'Không gửi được lệnh.') } finally { setBusy(false) }
  }
  async function newRoom() {
    setBusy(true); setError('')
    try { navigate(`/dao-dung-sai/host/${await createDaoRoom(auth.token)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  if (!token) return <main className="party-page"><section className="party-panel party-join"><h1>Thiếu quyền chủ phòng</h1><p>Hãy mở phòng trên thiết bị đã tạo phòng này.</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section></main>
  if (!game || !packet) return <main className="party-page"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></main>
  const players = packet.roster.players, names = new Map(players.map(p => [p.id, p.name]))
  const feedback = <>{!room.connected && <div className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</div>}{error && <p className="party-error" role="alert">{error}</p>}</>
  if (game.phase === 'lobby') return <main className="party-page dao"><header className="dao-lobby-header"><Link to={`/${SLUG}`}>Đảo Đúng Sai</Link><h1>Sẵn sàng lên đảo?</h1></header>{feedback}<PartyLobby slug={SLUG} code={code} players={players} capacity={50} minPlayers={2} busy={busy || !room.connected} onStart={() => void action('start')}><RulesSummary/></PartyLobby></main>
  if (game.phase === 'finished') return <main className="party-page dao dao-finish">{feedback}<h1>Những người chinh phục đảo</h1><p>Phòng {code} · Kết thúc sau {game.round} vòng</p>
    <div className="dao-podium">{[2,1,3].map(rank => { const entry = game.ranking?.find(p => p.rank === rank); return entry && <div key={entry.id} className={`dao-place dao-place-${rank}`}><span>Hạng {rank}</span><h2>{names.get(entry.id) || 'Người chơi'}</h2><strong>{entry.score} điểm</strong></div> })}</div>
    <ol className="dao-ranking" start={4}>{game.ranking?.filter(p => p.rank >= 4 && p.rank <= 10).map(p => <li key={p.id}><span>{names.get(p.id) || 'Người chơi'}</span><strong>{p.score} điểm</strong></li>)}</ol>
    <button className="party-button" disabled={busy || !auth.token} onClick={() => void newRoom()}>Chơi ván mới</button>{!auth.token && <Link to={`/${SLUG}`}>Đăng nhập để tạo phòng mới</Link>}<Link to="/games">Chọn trò chơi</Link>
  </main>
  return <main className="dao dao-host"><IslandScene game={game} players={players}/>
    <header className="dao-hud"><strong>Đảo Đúng Sai</strong><div><span>Vòng {game.round}/{game.totalRounds}</span><span>{game.aliveCount} trên đảo</span><span>{game.seaCount} dưới biển</span></div></header>
    <div className="dao-host-connection">{feedback}</div>
    {game.statement && <section className="dao-statement dao-host-statement"><p>{game.statement.prompt}</p><strong>Đáp án: {game.statement.shownAnswer}</strong></section>}
    <div className="dao-timer" role="timer" aria-label={`Còn ${seconds} giây`}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#fffaf0"/><circle cx="50" cy="50" r="38" fill="none" stroke="#d4e6ec" strokeWidth="9"/><circle cx="50" cy="50" r="38" fill="none" stroke="#f2a33a" strokeWidth="9" strokeDasharray="239" strokeDashoffset={239 * (1 - Math.min(1, seconds / (game.phase === 'question' ? 12 : game.phase === 'countdown' ? 3 : 6)))} transform="rotate(-90 50 50)" strokeLinecap="round"/><text x="50" y="60" textAnchor="middle" fontSize="30" fontWeight="900" fill="#163040">{seconds}</text></svg></div>
    {game.phase === 'countdown' && <div className="dao-countdown" role="status"><span>Chuẩn bị lên đảo</span><strong>{seconds || 1}</strong></div>}
    {game.phase === 'question' && <p className="dao-answer-count">Đã chốt {game.answeredCount}/{players.length}</p>}
    {game.phase === 'reveal' && game.reveal && <section className="dao-reveal-banner" aria-live="polite"><h2>Đáp án đúng là {game.reveal.truth ? 'ĐÚNG' : 'SAI'}</h2><strong>{game.reveal.correctAnswerText}</strong><p>{game.reveal.explanation}</p>{game.reveal.calm && <b>Sóng hiền! Không ai bị loại</b>}</section>}
    <div className="dao-host-controls"><button disabled={busy || !room.connected} onClick={() => void action(game.paused ? 'resume' : 'pause')}>{game.paused ? 'Tiếp tục' : 'Tạm dừng'}</button><button disabled={busy || !room.connected} onClick={() => setConfirmEnd(true)}>Kết thúc sớm</button></div>
    {game.paused && <div className="dao-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Đồng hồ và câu trả lời đã được giữ lại.</p></div>}
    {confirmEnd && <EndConfirmation busy={busy} error={error} cancel={() => setConfirmEnd(false)} confirm={() => void action('end')}/>}
  </main>
}
