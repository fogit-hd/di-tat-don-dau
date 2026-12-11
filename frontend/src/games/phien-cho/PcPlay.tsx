import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom, type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { PcHostView, PcPlayerView } from './contracts'
import { formatCoins } from './market'
import { PcAnswerButton, PcBidControls, PcPurchaseNote, PcRoundResult } from './PcPlayerControls'
import { Coin, LotCard } from './StageArt'
import { SLUG, roomCode } from './room'
import '../../shared/party/party.css'
import './pc.css'

export default function PcPlay() { const code = roomCode(useParams().code); return <PcPlayRoom key={code} code={code}/> }
function PcPlayRoom({ code }: { code: string }) {
  const session = loadPlayerSession(SLUG, code)
  const room = usePartyRoom<PcHostView, PcPlayerView>({ slug: SLUG, code, token: session?.token || '', role: 'player' })
  const packet = room.envelope as PlayerEnvelope<PcPlayerView> | null
  if (!session) return <main className="party-page pc"><section className="party-panel"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if (!packet) return <main className="party-page pc"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  return <PcPlayerSession code={code} room={room} packet={packet}/>
}
function PcPlayerSession({ code, room, packet }: { code: string; room: ReturnType<typeof usePartyRoom<PcHostView, PcPlayerView>>; packet: PlayerEnvelope<PcPlayerView> }) {
  const game = packet.game, seconds = useCountdown(game.deadline, room.serverOffset, game.remainingMs)
  const [sending, setSending] = useState(false), inFlight = useRef(false)
  const [error, setError] = useState<{ round: number; phase: string; message: string } | null>(null)
  const [optimistic, setOptimistic] = useState<{ round: number; value: string } | null>(null)
  const playing = game.phase !== 'lobby' && game.phase !== 'finished'
  async function act(action: { type: 'bid'; amount: number } | { type: 'answer'; optionId: string }) {
    if (inFlight.current || game.paused || !game.active || !room.connected || seconds <= 0) return
    if (action.type === 'answer' && game.myAnswer !== undefined) return
    const round = game.round, phase = game.phase
    inFlight.current = true; setSending(true); setError(null)
    if (action.type === 'answer') setOptimistic({ round, value: action.optionId })
    try { await room.act({ ...action, round }) }
    catch (err) { setError({ round, phase, message: err instanceof Error ? err.message : 'Chưa gửi được. Hãy thử lại nhé.' }); setOptimistic(null) }
    finally { inFlight.current = false; setSending(false) }
  }
  const selected = (optimistic?.round === game.round ? optimistic.value : undefined) ?? game.myAnswer
  const disabled = sending || !room.connected || game.paused || seconds <= 0
  const message = error?.round === game.round && error.phase === game.phase ? error.message : ''
  return <main className="pc pc-phone"><header className="pc-phone-header"><span className="pc-wallet"><Coin/><strong>{formatCoins(game.wallet)}</strong></span>{playing && <span>Phiên {Math.max(1, game.round)}/{game.totalRounds}</span>}{playing && <strong role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</strong>}</header>
    <p className="pc-player-name">{packet.me.name} · Phòng {code}{playing && ` · Hạng ${game.rank}`}</p>
    {!room.connected && <p className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</p>}
    {game.phase === 'lobby' && <section className="pc-phone-wait"><h1>Bạn đã có mặt ở chợ!</h1><p>Ví khởi đầu: <strong>{formatCoins(game.wallet)}</strong></p><p>Chờ chủ phòng mở phiên chợ.</p></section>}
    {game.phase === 'countdown' && <section className="pc-phone-wait"><h1>Chợ sắp họp!</h1><strong className="pc-count">{seconds || 1}</strong></section>}
    {(game.phase === 'show' || game.phase === 'bid') && game.lot && <><LotCard lot={game.lot} compact/>
      {game.subsidy && <p className="pc-note pc-note-bought">Chợ trợ cấp: ví được nâng lên 100 xu</p>}
      {!game.active ? <p className="pc-note" role="status">Bạn sẽ vào chơi từ phiên sau</p>
        : game.phase === 'show' ? <section className="pc-phone-wait"><h2>Chuẩn bị trả giá</h2><p>Chắc thì trả cao, chưa chắc thì trả thấp hoặc không mua.</p></section>
        : <PcBidControls key={game.round} game={game} disabled={disabled} sending={sending} onBid={amount => void act({ type: 'bid', amount })}/>}</>}
    {game.phase === 'question' && <>{game.active ? <PcPurchaseNote game={game}/> : <p className="pc-note" role="status">Bạn sẽ vào chơi từ phiên sau</p>}<h1 className="pc-phone-question">{game.question?.prompt}</h1>
      {game.active && <><div className="pc-answer-list">{game.question?.options.map((o, i) => <PcAnswerButton key={o.id} option={o} index={i} selected={selected === o.id} disabled={disabled || selected !== undefined} onChoose={id => void act({ type: 'answer', optionId: id })}/>)}</div><p className="pc-small">Chỉ chọn một lần.</p></>}</>}
    {game.phase === 'settle' && <PcRoundResult game={game}/>}
    {game.phase === 'finished' && <section className="pc-phone-wait"><h1>Đóng chợ!</h1><p>Hạng của bạn</p><strong className="pc-count">{game.finalRank ?? game.rank}</strong><h2>{formatCoins(game.wallet)}</h2><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {message && <p className="party-error" role="alert">{message}</p>}
    {game.paused && <div className="pc-phone-paused" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Mình chờ một chút nhé.</p></div>}
  </main>
}
