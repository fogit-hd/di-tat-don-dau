import { useEffect, useState, type ReactNode } from 'react'
import QRCode from 'qrcode'
import type { PartyPlayer } from './usePartyRoom'
import './party.css'
export function PartyLobby({ slug, code, players, capacity, minPlayers, onStart, busy, children }: {
  slug: string; code: string; players: PartyPlayer[]; capacity: number; minPlayers: number; onStart: () => void; busy?: boolean; children?: ReactNode
}) {
  const [qr, setQr] = useState(''), [qrError, setQrError] = useState(false)
  const url = `${location.origin}/${slug}/join/${code}`
  useEffect(() => {
    let active = true
    void QRCode.toDataURL(url, { margin: 3, width: 720, color: { dark: '#163040', light: '#fffaf0' } })
      .then(value => { if (active) setQr(value) }).catch(() => { if (active) setQrError(true) })
    return () => { active = false }
  }, [url])
  return <section className="party-lobby">
    <div className="party-panel party-invite"><h2>Quét mã để vào phòng</h2><p>Mã phòng</p><strong className="party-code">{code}</strong>
      {qr && <img className="party-qr" src={qr} width="280" height="280" alt={`Mã QR vào phòng ${code}`}/>}
      {qrError && <p>Dùng đường dẫn bên dưới để vào phòng.</p>}
      <a className="party-join-link" href={url}>{url}</a><div className="party-rules">{children}</div>
      <button className="party-button" disabled={busy || players.length < minPlayers} onClick={onStart}>{busy ? 'Đang bắt đầu…' : 'Bắt đầu'}</button>
      {players.length < minPlayers && <p>Cần ít nhất {minPlayers} người để bắt đầu.</p>}
    </div>
    <div className="party-panel"><h2>Người chơi <span>{players.length}/{capacity}</span></h2><p className="party-muted">Chấm xanh: đang kết nối · chấm rỗng: mất kết nối</p>
      {players.length ? <ul className="party-roster">{players.map(player => <li key={player.id}><span className={`party-dot ${player.connected ? 'online' : ''}`} aria-label={player.connected ? 'Đang kết nối' : 'Mất kết nối'}/><span>{player.name}</span></li>)}</ul> : <p>Đang chờ những người chơi đầu tiên…</p>}
    </div>
  </section>
}
