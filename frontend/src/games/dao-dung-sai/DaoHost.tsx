import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { PartyLobby } from '../../shared/party/PartyLobby'
import { loadHostToken } from '../../shared/party/storage'
import { usePartyRoom, type HostEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { DaoHostView, DaoPlayerView } from './contracts'
import { DaoHostFinished, DaoHostScene } from './DaoHostScene'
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
  const players = packet.roster.players
  const feedback = <>{!room.connected && <div className="party-connection" role="status">{room.error || 'Đang kết nối lại…'}</div>}{error && <p className="party-error" role="alert">{error}</p>}</>
  if (game.phase === 'lobby') return <main className="party-page dao"><header className="dao-lobby-header"><Link to={`/${SLUG}`}>Đảo Đúng Sai</Link><h1>Sẵn sàng lên đảo?</h1></header>{feedback}<PartyLobby slug={SLUG} code={code} players={players} capacity={50} minPlayers={2} busy={busy || !room.connected} onStart={() => void action('start')}><RulesSummary/></PartyLobby></main>
  if (game.phase === 'finished') return <DaoHostFinished game={game} players={players} code={code} onNewRoom={() => void newRoom()} newRoomDisabled={busy || !auth.token} needsLogin={!auth.token} feedback={feedback}/>
  return <>
    <DaoHostScene game={game} players={players} seconds={seconds} busy={busy} connected={room.connected} feedback={feedback} onPause={() => void action(game.paused ? 'resume' : 'pause')} onEnd={() => setConfirmEnd(true)}/>
    {confirmEnd && <EndConfirmation busy={busy} error={error} cancel={() => setConfirmEnd(false)} confirm={() => void action('end')}/>}
  </>
}