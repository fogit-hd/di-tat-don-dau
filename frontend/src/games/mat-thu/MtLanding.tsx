import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createMtRoom, roomCode, SLUG } from './room'
import { ForestArt } from './StageArt'
import '../../shared/party/party.css'
import './mt.css'

export function RulesSummary() { return <ul className="mt-rules"><li>Chia đội 3–5 người. Mỗi điện thoại giữ một mảnh: người đọc thấy câu hỏi, người giữ mảnh thấy phương án gắn ký hiệu, người giữ khoá bấm mở rương.</li><li>Phải nói to với nhau. Chỉ được mở một lần mỗi mật thư.</li><li>Mở đúng: 100 điểm + thưởng nhanh. Đội mở đúng đầu tiên được Rương vàng +30.</li><li>Mật thư khó dần: thư thường, thư đọc ngược, thư tráo khoá. 3–50 người · 8 mật thư.</li></ul> }
export default function MtLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code, setCode] = useState(''), [login, setLogin] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/${SLUG}/host/${await createMtRoom(session)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page mt mt-landing"><Link to="/games">Chọn trò chơi</Link><div className="mt-landing-layout"><section><h1>Mật Thư</h1><p className="mt-intro">Mỗi người giữ một mảnh mật thư.<br/>Nói chuyện với nhau để mở rương trước đội bạn.</p><RulesSummary/><button className="party-button" disabled={busy} onClick={() => void create()}>{busy ? 'Đang tạo phòng…' : 'Tạo phòng'}</button><p className="mt-muted">Chủ phòng đăng nhập Google. Cả phòng quét QR để chơi.</p><form onSubmit={e => { e.preventDefault(); navigate(`/${SLUG}/join/${roomCode(code)}`) }}><label htmlFor="mt-code">Bạn có mã phòng?</label><div className="mt-code-row"><input id="mt-code" autoComplete="off" autoCapitalize="characters" maxLength={16} value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Nhập mã phòng" required/><button disabled={!code.trim()}>Vào phòng</button></div></form>{error && <p className="party-error" role="alert">{error}</p>}</section><div className="mt-landing-art"><ForestArt/><p>Không ai giải được một mình.</p></div></div>{login && <GoogleHostLogin intent="create" brand={{ src: '/mat-thu.svg', title: 'Mật Thư' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false); void create(result.token) }}/>}</main>
}
