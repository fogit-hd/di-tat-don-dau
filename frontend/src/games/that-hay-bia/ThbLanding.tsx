import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createThbRoom, roomCode, SLUG } from './room'
import { StageArt } from './StageArt'
import '../../shared/party/party.css'
import './thb.css'

export function RulesSummary() { return <ul className="thb-rules"><li>Bịa một đáp án nghe như thật trong 40 giây.</li><li>Tìm sự thật giữa các thẻ trong 20 giây: đúng được +100.</li><li>Mỗi người bị bạn lừa mang về +50 điểm.</li><li>3–50 người · 6 vòng · Chơi bằng điện thoại.</li></ul> }
export default function ThbLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code,setCode] = useState(''), [login,setLogin] = useState(false), [busy,setBusy] = useState(false), [error,setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/${SLUG}/host/${await createThbRoom(session)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page thb thb-landing"><Link to="/games">Chọn trò chơi</Link><div className="thb-landing-layout"><section><h1>Thật hay Bịa</h1><p className="thb-intro">Chuyện nghe có lý.<br/>Chưa chắc đã thật.</p><RulesSummary/><button className="party-button" disabled={busy} onClick={() => void create()}>{busy?'Đang tạo phòng…':'Tạo phòng'}</button><p className="thb-muted">Chủ phòng đăng nhập Google. Cả phòng quét QR để chơi.</p><form onSubmit={e => { e.preventDefault(); navigate(`/${SLUG}/join/${roomCode(code)}`) }}><label htmlFor="thb-code">Bạn có mã phòng?</label><div className="thb-code-row"><input id="thb-code" autoComplete="off" autoCapitalize="characters" maxLength={16} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))} placeholder="Nhập mã phòng" required/><button disabled={!code.trim()}>Vào phòng</button></div></form>{error && <p className="party-error" role="alert">{error}</p>}</section><div className="thb-landing-art"><StageArt/><p>Bịa thật khéo. Bầu thật tỉnh.</p></div></div>{login && <GoogleHostLogin intent="create" brand={{src:'/that-hay-bia.svg',title:'Thật hay Bịa'}} onClose={()=>setLogin(false)} onSuccess={result=>{auth.setToken(result.token);setLogin(false);void create(result.token)}}/>}</main>
}
