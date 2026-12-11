import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom, type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { CdHostView, CdPlayerView } from './contracts'
import { CdAnswerButton, CdPlantControls, CdRoundResult } from './CdPlayerControls'
import { TeamBadge } from './StageArt'
import { SLUG, roomCode } from './room'
import '../../shared/party/party.css'
import './cd.css'
export default function CdPlay() { const code = roomCode(useParams().code); return <CdPlayRoom key={code} code={code}/> }
function CdPlayRoom({ code }: { code: string }) {
  const session = loadPlayerSession(SLUG, code)
  const room = usePartyRoom<CdHostView, CdPlayerView>({ slug: SLUG, code, token: session?.token || '', role: 'player' })
  const packet = room.envelope as PlayerEnvelope<CdPlayerView> | null
  if (!session) return <main className="party-page cd"><section className="party-panel"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if (!packet) return <main className="party-page cd"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  return <CdPlayerSession code={code} room={room} packet={packet}/>
}
function CdPlayerSession({ code, room, packet }: { code: string; room: ReturnType<typeof usePartyRoom<CdHostView, CdPlayerView>>; packet: PlayerEnvelope<CdPlayerView> }) {
  const game = packet.game, seconds = useCountdown(game.deadline, room.serverOffset, game.remainingMs)
  const [sending, setSending] = useState(false), inFlight = useRef(false)
  const [error, setError] = useState<{ round: number; phase: string; message: string } | null>(null)
  const [optimistic, setOptimistic] = useState<{ round: number; phase: string; value: string } | null>(null)
  async function act(type: 'answer' | 'plant', value: string) {
    if (inFlight.current || game.paused || !game.active || !room.connected || seconds <= 0 || (type === 'answer' && game.myAnswer !== undefined)) return
    const round = game.round, phase = game.phase
    inFlight.current = true; setSending(true); setError(null); setOptimistic({ round, phase, value })
    try { await room.act(type === 'answer' ? { type, round, optionId: value } : { type, round, cellId: value }) }
    catch (err) { setError({ round, phase, message: err instanceof Error ? err.message : 'Chưa gửi được. Hãy thử lại nhé.' }); setOptimistic(null) }
    finally { inFlight.current = false; setSending(false) }
  }
  const current = optimistic?.round === game.round && optimistic.phase === game.phase ? optimistic.value : undefined
  const selected = current ?? (game.phase === 'question' ? game.myAnswer : game.myPlant)
  const disabled = sending || !room.connected || game.paused || seconds <= 0
  const message = error?.round === game.round && error.phase === game.phase ? error.message : ''
  return <main className="cd cd-phone"><header className="cd-phone-header">{game.team ? <TeamBadge team={game.team.id}/> : <strong>Chiếm Đất</strong>}<span>{game.phase === 'lobby' ? 'Đang chờ' : `Vòng ${game.round}/${game.totalRounds}`}</span>{game.phase !== 'lobby' && game.phase !== 'finished' && <strong role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</strong>}</header>
    <p className="cd-player-name">{packet.me.name} · Phòng {code} · {game.score} điểm</p>
    {!room.connected && <p className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</p>}
    {game.phase === 'lobby' && <section className="cd-phone-wait"><h1>Bạn đã có mặt!</h1><p>Chia làng khi bắt đầu</p><p>Chờ chủ phòng mở ván. Cùng trả lời đúng để mang cờ về cho làng!</p></section>}
    {game.phase === 'countdown' && <section className="cd-phone-wait"><h1>Sắp bắt đầu!</h1><strong className="cd-count">{seconds || 1}</strong></section>}
    {game.phase === 'question' && <><h1 className="cd-phone-question">{game.question?.prompt}</h1>{!game.active ? <p role="status">Bạn sẽ vào chơi từ vòng sau</p> : <><div className="cd-answer-list">{game.question?.options.map((o, i) => <CdAnswerButton key={o.id} option={o} index={i} selected={selected === o.id} disabled={disabled || selected !== undefined} onChoose={id => void act('answer', id)}/>)}</div><p>Trả lời đúng = 1 cờ cho làng. Chỉ chọn một lần.</p></>}</>}
    {game.phase === 'plant' && <CdPlantControls game={game} disabled={disabled} selected={selected} onPick={id => void act('plant', id)}/>}
    {game.phase === 'resolve' && <CdRoundResult game={game}/>}
    {game.phase === 'finished' && <section className="cd-phone-wait"><h1>Làng mình hạng {game.teamRank ?? '—'}!</h1><p>Hạng cá nhân</p><strong className="cd-count">{game.rank ?? '—'}</strong><h2>{game.score} điểm</h2><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {sending && <p role="status">Đang gửi…</p>}{message && <p className="party-error" role="alert">{message}</p>}
    {game.paused && <div className="cd-phone-paused" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Mình chờ một chút nhé.</p></div>}
  </main>
}
