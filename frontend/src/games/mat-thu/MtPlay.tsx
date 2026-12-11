import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom, type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { MtHostView, MtPlayerView } from './contracts'
import { KeyPad, RevealCard, RoleCard, SecretPieces, TeamRoster } from './MtPlayerControls'
import { Campfire, Chest } from './StageArt'
import { SLUG, roomCode } from './room'
import '../../shared/party/party.css'
import './mt.css'

export default function MtPlay() { const code = roomCode(useParams().code); return <MtPlayRoom key={code} code={code}/> }
function MtPlayRoom({ code }: { code: string }) {
  const session = loadPlayerSession(SLUG, code)
  const room = usePartyRoom<MtHostView, MtPlayerView>({ slug: SLUG, code, token: session?.token || '', role: 'player' })
  const packet = room.envelope as PlayerEnvelope<MtPlayerView> | null
  if (!session) return <main className="party-page mt"><section className="party-panel"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if (!packet) return <main className="party-page mt"><p role="status">{room.error || 'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  return <MtPlayerSession code={code} room={room} packet={packet}/>
}
function MtPlayerSession({ code, room, packet }: { code: string; room: ReturnType<typeof usePartyRoom<MtHostView, MtPlayerView>>; packet: PlayerEnvelope<MtPlayerView> }) {
  const game = packet.game, seconds = useCountdown(game.deadline, room.serverOffset, game.remainingMs)
  const [sending, setSending] = useState(false), inFlight = useRef(false)
  const [error, setError] = useState<{ round: number; message: string } | null>(null)
  const playing = game.phase !== 'lobby' && game.phase !== 'finished'
  async function act(action: { type: 'unlock'; key: string } | { type: 'backup' }) {
    if (inFlight.current || game.paused || !room.connected || game.phase !== 'solve' || game.submitted) return
    const round = game.round
    inFlight.current = true; setSending(true); setError(null)
    try { await room.act({ ...action, round }) }
    catch (err) { setError({ round, message: err instanceof Error ? err.message : 'Chưa gửi được. Hãy thử lại nhé.' }) }
    finally { inFlight.current = false; setSending(false) }
  }
  const disabled = sending || !room.connected || game.paused || seconds <= 0
  const message = error?.round === game.round ? error.message : ''
  return <main className="mt mt-phone"><header className="mt-phone-header"><strong className="mt-team-name">{game.team ? `Đội ${game.team.name}` : 'Mật Thư'}</strong>{playing && game.round > 0 && <span>Thư {game.round}/{game.totalRounds}</span>}{playing && <strong role="timer">{game.paused ? 'Đã dừng' : `${seconds}s`}</strong>}</header>
    <p className="mt-player-name">{packet.me.name} · Phòng {code}{game.team ? ` · ${game.team.score} điểm · hạng ${game.team.rank}` : ''}</p>
    {!room.connected && <p className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</p>}
    {game.phase === 'lobby' && <section className="mt-phone-wait"><Campfire size={110}/><h1>Bạn đã tới trại!</h1><p>Khi bắt đầu, bạn sẽ được chia vào một đội. Hãy ngồi gần đồng đội để nói chuyện.</p></section>}
    {game.phase === 'countdown' && <section className="mt-phone-wait"><h1>{game.team ? `Bạn ở đội ${game.team.name}` : 'Sắp bắt đầu!'}</h1>{game.team && <p className="mt-teammates">{game.team.memberNames.join(' · ')}</p>}<strong className="mt-count">{seconds || 1}</strong><p>Đi tìm đồng đội ngay!</p></section>}
    {playing && game.phase !== 'countdown' && !game.active && <section className="mt-phone-wait"><Chest state="idle" size={90}/><h2>Bạn sẽ vào đội từ mật thư sau</h2><p>Cùng xem các đội giải nhé.</p></section>}
    {game.active && (game.phase === 'brief' || game.phase === 'solve') && game.role && <><RoleCard game={game}/><TeamRoster game={game} meId={packet.me.id}/>
      {game.phase === 'brief' ? <p className="mt-note" role="status">Mật thư sắp mở…</p> : <><SecretPieces game={game}/><KeyPad key={game.round} game={game} disabled={disabled} backupOpen={Boolean(game.backupAvailable) || (seconds > 0 && seconds <= 20)} onUnlock={key => void act({ type: 'unlock', key })} onBackup={() => void act({ type: 'backup' })}/>
        {!game.isKeyholder && game.submitted && <p className="mt-sent" role="status">Người giữ khoá đã mở rương. Chờ kết quả…</p>}</>}</>}
    {game.active && game.phase === 'reveal' && <RevealCard game={game}/>}
    {game.phase === 'finished' && <section className="mt-phone-wait"><Chest state={game.team?.rank === 1 ? 'golden' : 'open'} size={110}/><h1>{game.team ? `Đội ${game.team.name} hạng ${game.team.rank}` : 'Kết thúc!'}</h1>{game.team && <h2>{game.team.score} điểm · {game.team.golden} rương vàng</h2>}<Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {message && <p className="party-error" role="alert">{message}</p>}
    {game.paused && <div className="mt-phone-paused" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Mình chờ một chút nhé.</p></div>}
  </main>
}
