import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createTdRoom, roomCode, SLUG } from './room'
import { DrumArt } from './StageArt'
import '../../shared/party/party.css'
import './td.css'

export function RulesSummary() { return <ul className="td-rules"><li>Máy chiếu đánh trống, cả phòng gõ theo trên điện thoại: Tùng là mặt trống, Cắc là tang trống.</li><li>Mỗi đoạn có lượt gõ thử để máy tự lên dây (bù trễ loa và mạng), rồi lượt gõ thật. Chuẩn 100, Được 60, giữ chuỗi để được cộng thêm.</li><li>Cả phòng đạt mục tiêu Hồn trống thì mọi người +50; đạt rồi thì mục tiêu đoạn sau khó hơn. Câu hỏi nhanh giữa các đoạn: đúng thì đoạn sau ×1,5.</li><li>6 đoạn, nhanh dần từ 84 đến 132 nhịp/phút · 3–50 người · nhớ bật loa máy chiếu.</li></ul> }
export default function TdLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code, setCode] = useState(''), [login, setLogin] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/${SLUG}/host/${await createTdRoom(session)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page td td-landing"><Link to="/games">Chọn trò chơi</Link><div className="td-landing-layout"><section><h1>Trống Đồng</h1><p className="td-intro">Cả phòng là một dàn trống.<br/>Gõ đúng nhịp, giữ chuỗi, cùng nhau làm trống vang.</p><RulesSummary/><button className="party-button" disabled={busy} onClick={() => void create()}>{busy ? 'Đang tạo phòng…' : 'Tạo phòng'}</button><p className="td-muted">Chủ phòng đăng nhập Google. Cả phòng quét QR để chơi.</p><form onSubmit={e => { e.preventDefault(); navigate(`/${SLUG}/join/${roomCode(code)}`) }}><label htmlFor="td-code">Bạn có mã phòng?</label><div className="td-code-row"><input id="td-code" autoComplete="off" autoCapitalize="characters" maxLength={16} value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Nhập mã phòng" required/><button disabled={!code.trim()}>Vào phòng</button></div></form>{error && <p className="party-error" role="alert">{error}</p>}</section><div className="td-landing-art"><DrumArt/><p>Tùng · cắc · tùng tùng · cắc</p></div></div>{login && <GoogleHostLogin intent="create" brand={{ src: '/trong-dong.svg', title: 'Trống Đồng' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false); void create(result.token) }}/>}</main>
}
