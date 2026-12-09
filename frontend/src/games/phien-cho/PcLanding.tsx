import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createPcRoom, roomCode, SLUG } from './room'
import { MarketArt } from './StageArt'
import '../../shared/party/party.css'
import './pc.css'

export function RulesSummary() { return <ul className="pc-rules"><li>Mỗi người có 1.000 xu. Xem chủ đề và độ khó rồi trả giá kín, tối đa 500 xu.</li><li>Giá cao nhất mua được sạp (khoảng 1/3 số người). Hoà giá thì người ít xu hơn được mua trước.</li><li>Mua sạp mà đúng: nhận lại giá ×1,5 (câu dễ) hoặc ×2,5 (câu khó). Sai: mất giá đã trả.</li><li>Không mua mà vẫn đúng: +50 xu. 3–50 người · 6 phiên.</li></ul> }
export default function PcLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code, setCode] = useState(''), [login, setLogin] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/${SLUG}/host/${await createPcRoom(session)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page pc pc-landing"><Link to="/games">Chọn trò chơi</Link><div className="pc-landing-layout"><section><h1>Phiên Chợ Tri Thức</h1><p className="pc-intro">Trả giá kín để mua câu hỏi.<br/>Đúng thì lãi to, sai thì mất vốn.</p><RulesSummary/><button className="party-button" disabled={busy} onClick={() => void create()}>{busy ? 'Đang tạo phòng…' : 'Tạo phòng'}</button><p className="pc-muted">Chủ phòng đăng nhập Google. Cả phòng quét QR để chơi.</p><form onSubmit={e => { e.preventDefault(); navigate(`/${SLUG}/join/${roomCode(code)}`) }}><label htmlFor="pc-code">Bạn có mã phòng?</label><div className="pc-code-row"><input id="pc-code" autoComplete="off" autoCapitalize="characters" maxLength={16} value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Nhập mã phòng" required/><button disabled={!code.trim()}>Vào phòng</button></div></form>{error && <p className="party-error" role="alert">{error}</p>}</section><div className="pc-landing-art"><MarketArt/><p>Biết mình chắc đến đâu thì trả giá đến đó.</p></div></div>{login && <GoogleHostLogin intent="create" brand={{ src: '/phien-cho.svg', title: 'Phiên Chợ Tri Thức' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false); void create(result.token) }}/>}</main>
}
