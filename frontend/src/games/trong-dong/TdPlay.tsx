import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom, type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { Pad, TdHostView, TdPlayerView } from './contracts'
import { AnswerCard, DrumPads, Lane, QuestionPad, ResultCard, TakeFeedback, type Feedback } from './TdPlayerControls'
import { countIn, formatPoints, judgeTap, takeEnd } from './rhythm'
import { BronzeDrum } from './StageArt'
import { useServerNow } from './useServerNow'
import { SLUG, roomCode } from './room'
import '../../shared/party/party.css'
import './td.css'

export default function TdPlay() { const code = roomCode(useParams().code); return <TdPlayRoom key={code} code={code}/> }
function TdPlayRoom({ code }: { code: string }) {
  const session = loadPlayerSession(SLUG, code)
  const room = usePartyRoom<TdHostView, TdPlayerView>({ slug: SLUG, code, token: session?.token || '', role: 'player' })
  const packet = room.envelope as PlayerEnvelope<TdPlayerView> | null
  if (!session) return <main className="party-page td"><section className="party-panel"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if (!packet) return <main className="party-page td"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  return <TdPlayerSession code={code} room={room} packet={packet}/>
}
type Room = ReturnType<typeof usePartyRoom<TdHostView, TdPlayerView>>
type Take = { key: string; taps: [number, Pad][]; used: Set<number>; combo: number; aborted: boolean; sent: boolean }

function TdPlayerSession({ code, room, packet }: { code: string; room: Room; packet: PlayerEnvelope<TdPlayerView> }) {
  const game = packet.game, seconds = useCountdown(game.deadline, room.serverOffset, game.remainingMs)
  const p = game.pattern, takeKey = p && game.active ? `${game.section}:${p.scored ? 'play' : 'tune'}:${p.startAt}` : ''
  const now = useServerNow(Boolean(takeKey), room.serverOffset)
  const take = useRef<Take | null>(null), [feedback, setFeedback] = useState<(Feedback & { take: string }) | null>(null)
  const [error, setError] = useState(''), [sending, setSending] = useState(false)
  const act = room.act

  // One batch per take, sent just after the take ends. The server moves on at the same moment, so the
  // send must survive the take changing; only a pause (which restarts the take) drops it.
  useEffect(() => {
    if (!takeKey || !p) return
    // Re-running for the same take (StrictMode, hot reload) must reuse it, or taps split across two batches.
    const t: Take = take.current?.key === takeKey ? take.current : { key: takeKey, taps: [], used: new Set(), combo: 0, aborted: false, sent: false }
    take.current = t
    const { startAt, scored, notes } = p, section = game.section
    const wait = Math.max(0, takeEnd(p) - (Date.now() + room.serverOffset)) + 150
    window.setTimeout(() => {
      if (t.aborted || t.sent) return
      t.sent = true
      void act({ type: 'taps', kind: scored ? 'play' : 'tune', section, start: startAt, taps: t.taps.slice(0, notes.length + 8) })
        .catch(err => setError(err instanceof Error ? err.message : 'Chưa gửi được lượt gõ.'))
    }, wait)
    // takeKey identifies the take; the pattern object is replaced on every packet.
  }, [takeKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (game.paused && take.current) take.current.aborted = true }, [game.paused])

  const onPad = useCallback((pad: Pad) => {
    const t = take.current, at = Date.now() + room.serverOffset
    if (!p || !t || t.key !== takeKey || at < p.startAt || at > takeEnd(p)) return
    t.taps.push([Math.round(at), pad])
    const { hit } = judgeTap(p, at, pad, game.offset, t.used)
    t.combo = hit === 'perfect' || hit === 'good' ? t.combo + 1 : 0
    setFeedback(f => ({ take: takeKey, hit, combo: t.combo, n: (f?.n ?? 0) + 1 }))
    navigator.vibrate?.(8)
  }, [p, takeKey, room.serverOffset, game.offset])

  useEffect(() => {
    if (!takeKey) return
    const keys = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key === 'f' || e.key === 'F') onPad('t'); else if ((e.key === 'j' || e.key === 'J') && game.twoPads) onPad('c') }
    window.addEventListener('keydown', keys); return () => window.removeEventListener('keydown', keys)
  }, [takeKey, onPad, game.twoPads])

  async function answer(optionId: string) {
    if (sending) return
    setSending(true); setError('')
    try { await act({ type: 'answer', section: game.section, optionId }) } catch (err) { setError(err instanceof Error ? err.message : 'Chưa gửi được câu trả lời.') } finally { setSending(false) }
  }
  const playing = game.phase !== 'lobby' && game.phase !== 'finished', count = p ? countIn(p, now) : null
  return <main className={`td td-phone td-phone-${game.phase}`}><header className="td-phone-header"><strong className="td-brand">Trống Đồng</strong>{playing && game.section > 0 && <span>Đoạn {game.section}/{game.totalSections}</span>}{playing && <strong role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</strong>}</header>
    <p className="td-player-name">{packet.me.name} · Phòng {code} · {formatPoints(game.score)} điểm · hạng {game.rank}/{game.playerCount}{game.boost ? ' · Trống thần ×1,5' : ''}</p>
    {!room.connected && <p className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</p>}
    {game.phase === 'lobby' && <section className="td-phone-wait"><BronzeDrum size={150}/><h1>Bạn đã vào trống!</h1><p>Nghe tiếng trống từ máy chiếu và gõ đúng nhịp. Đoạn đầu chỉ có mặt Tùng.</p></section>}
    {game.phase === 'countdown' && <section className="td-phone-wait"><h1>Sẵn sàng!</h1><strong className="td-count-big">{seconds || 1}</strong><p>Đặt ngón tay lên mặt trống.</p></section>}
    {playing && !game.active && game.phase !== 'countdown' && <section className="td-phone-wait"><BronzeDrum size={120}/><h2>Bạn sẽ vào gõ từ đoạn sau</h2></section>}
    {takeKey && p && <section className="td-take"><p className={`td-take-title ${p.scored ? 'td-scored' : ''}`}>{p.scored ? 'Gõ thật · tính điểm' : 'Gõ thử · máy đang lên dây'}{game.boost && p.scored ? ' · ×1,5' : ''}</p>
      <div className="td-lane-wrap"><Lane pattern={p} now={now} twoPads={Boolean(game.twoPads)}/>{count && <strong className="td-count" key={count}>{count}</strong>}</div>
      <TakeFeedback feedback={feedback?.take === takeKey ? feedback : null}/>
      <DrumPads twoPads={Boolean(game.twoPads)} disabled={!room.connected} onPad={onPad}/></section>}
    {game.active && game.phase === 'grace' && <section className="td-phone-wait"><BronzeDrum size={120}/><h2>Đang chấm điểm…</h2></section>}
    {game.active && (game.phase === 'tally' || (game.phase === 'question' && !game.question)) && <ResultCard game={game}/>}
    {game.active && game.phase === 'question' && <QuestionPad game={game} disabled={sending || !room.connected || game.paused} onAnswer={id => void answer(id)}/>}
    {game.active && game.phase === 'answer' && <AnswerCard game={game}/>}
    {game.phase === 'finished' && <section className="td-phone-wait"><BronzeDrum size={150}/><h1>Hạng {game.rank}/{game.playerCount}</h1><h2>{formatPoints(game.score)} điểm · {game.perfect} phách chuẩn · chuỗi {game.best}</h2><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {error && <p className="party-error" role="alert">{error}</p>}
    {game.paused && <div className="td-phone-paused" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Lượt gõ sẽ bắt đầu lại từ nhịp đếm.</p></div>}
  </main>
}
