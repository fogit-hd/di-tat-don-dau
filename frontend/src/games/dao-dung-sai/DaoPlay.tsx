import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom, type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { DaoHostView, DaoPlayerView } from './contracts'
import { SLUG, roomCode } from './room'
import '../../shared/party/party.css'
import './dao.css'

export default function DaoPlay() {
  const code = roomCode(useParams().code)
  return <DaoPlayRoom key={code} code={code}/>
}
function DaoPlayRoom({ code }: { code: string }) {
  const session = loadPlayerSession(SLUG, code)
  const room = usePartyRoom<DaoHostView, DaoPlayerView>({ slug: SLUG, code, token: session?.token || '', role: 'player' })
  const packet = room.envelope as PlayerEnvelope<DaoPlayerView> | null, game = packet?.game
  const seconds = useCountdown(game?.deadline, room.serverOffset, game?.remainingMs)
  const [optimistic, setOptimistic] = useState<{ round: number; choice: boolean } | null>(null), [error, setError] = useState(''), [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  async function answer(choice: boolean) {
    if (!game || inFlight.current || game.paused || game.phase !== 'question') return
    const round = game.round
    inFlight.current = true; setSending(true); setError(''); setOptimistic({ round, choice })
    try { await room.act({ type: 'answer', round, choice }) }
    catch (err) { setOptimistic(null); setError(err instanceof Error ? err.message : 'Chưa gửi được câu trả lời. Hãy thử lại.') }
    // Once acknowledged, the latest server view owns selection (including changes from another tab).
    finally { inFlight.current = false; setSending(false); setOptimistic(null) }
  }
  if (!session) return <main className="party-page"><section className="party-panel party-join"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if (!game || !packet) return <main className="party-page"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  const selected = optimistic?.round === game.round ? optimistic.choice : game.choice
  const result = game.lastResult
  const truth = game.reveal?.truth, calm = !!game.reveal?.calm
  return <main className="dao dao-phone">
    <header className="dao-status"><span>{game.state === 'island' ? 'Trên đảo' : game.revive.used ? 'Dưới biển · đã dùng phao' : `Dưới biển · phao ${game.revive.progress}/2`}</span><span>Vòng {game.round}/{game.totalRounds}</span><span>{game.score} đ · Hạng {game.rank}</span></header>
    {!room.connected && <div className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</div>}
    {game.phase === 'lobby' && <section className="dao-phone-wait"><h1>Đã lên thuyền!</h1><p><strong>{packet.me.name}</strong></p><p>Đã vào phòng, chờ chủ phòng bắt đầu</p><p className="party-muted">Phòng {code}</p><svg viewBox="0 0 160 100" aria-hidden="true"><path d="M10 70 Q80 45 150 70 V100 H10Z" fill="#1f7fa6"/><ellipse cx="80" cy="65" rx="48" ry="12" fill="#f3d9a4"/><path d="M80 60 V15 M82 16 h40 l-8 10 8 10 H82Z" fill="#2f9e5b" stroke="#163040" strokeWidth="3"/></svg></section>}
    {game.phase === 'countdown' && <section className="dao-phone-wait dao-phone-countdown" role="status"><h1>Chuẩn bị lên đảo</h1><strong>{seconds || 1}</strong><p>Đọc nhận định và chọn ĐÚNG hoặc SAI.</p></section>}
    {game.statement && (game.phase === 'question' || game.phase === 'reveal') && <section className="dao-statement"><p>{game.statement.prompt}</p><strong>Đáp án: {game.statement.shownAnswer}</strong></section>}
    {game.phase === 'question' && <><div className="dao-timebar" role="progressbar" aria-label="Thời gian trả lời" aria-valuemin={0} aria-valuemax={12} aria-valuenow={Math.min(12, seconds)}><i style={{ width: `${Math.min(100, seconds / 12 * 100)}%` }}/></div>
      <div className="dao-answers">{[true,false].map(choice => <button key={String(choice)} className={`dao-answer ${choice ? 'dao-true' : 'dao-false'} ${selected === choice ? 'selected' : selected !== undefined ? 'dimmed' : ''}`} aria-pressed={selected === choice} disabled={game.paused || !room.connected || seconds <= 0 || sending} onClick={() => void answer(choice)}>{choice ? 'ĐÚNG' : 'SAI'}{selected === choice && <svg viewBox="0 0 28 28" aria-label="Đã chọn" role="img"><path d="m4 14 7 7L24 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>}</button>)}</div>
      <footer className="dao-phone-foot"><span>{sending ? 'Đang gửi…' : 'Đổi ý được tới khi hết giờ'}</span><strong>{seconds} giây</strong></footer></>}
    {game.phase === 'reveal' && <section className={`dao-result ${result?.correct ? 'correct' : 'incorrect'}`} aria-live="polite">
      <h2>{result ? result.correct ? `Chính xác! +${result.gained}` : 'Sai rồi' : 'Kết quả vòng này'}</h2>
      {truth !== undefined ? <p>Đáp án là <strong>{truth ? 'ĐÚNG' : 'SAI'}</strong></p> : <p>Bạn vừa vào phòng. Chuẩn bị cho vòng tiếp theo nhé.</p>}
      {result?.fell && <strong>Bạn rơi xuống biển</strong>}{result?.revived && <strong>Bạn được vớt lên đảo!</strong>}{calm && <strong>Sóng hiền! Không ai bị loại</strong>}
      {game.explanation && <p className="dao-explanation">{game.explanation}</p>}
    </section>}
    {game.phase === 'reveal' && game.state === 'sea' && <section className="dao-buoy-progress"><h2>{game.revive.used ? 'Bạn đã dùng phao cứu hộ' : `Phao cứu hộ ${game.revive.progress}/2`}</h2><p>{game.revive.used ? 'Tiếp tục trả lời để tích điểm nhé!' : game.revive.progress === 1 ? 'Đúng thêm 1 câu nữa để được vớt lên đảo' : 'Đúng 2 câu liên tiếp để được vớt lên đảo'}</p><svg viewBox="0 0 120 42" width="120" height="42" aria-hidden="true">{[0,1].map(i => <circle key={i} cx={35+i*50} cy="21" r="14" fill="none" stroke={game.revive.progress > i ? '#f47935' : '#a7bdc7'} strokeWidth="7" strokeDasharray="9 7"/>)}</svg></section>}
    {game.phase === 'finished' && <section className="dao-phone-wait dao-final"><h1>Hoàn thành chuyến đảo!</h1><p>{packet.me.name}</p><span>Hạng</span><strong>{game.finalRank ?? game.rank}</strong><h2>{game.score} điểm</h2><p>Xem bảng xếp hạng trên màn hình chủ phòng.</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {error && <p className="party-error" role="alert">{error}</p>}
    {game.paused && <div className="dao-pause" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Mình chờ một chút nhé.</p></div>}
  </main>
}
