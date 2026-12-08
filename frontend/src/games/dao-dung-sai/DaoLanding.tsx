import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createDaoRoom, roomCode } from './room'
import { IslandScene } from './IslandScene'
import '../../shared/party/party.css'
import './dao.css'

export function RulesSummary() {
  return <ul className="dao-rules"><li>Mỗi vòng, chọn ĐÚNG hoặc SAI cho đáp án được đưa ra.</li><li>Đúng thì ở lại đảo, sai thì xuống biển.</li><li>Dưới biển, đúng 2 câu liên tiếp để được vớt lên một lần.</li><li>12 vòng · 2–50 người · Cùng chơi ngay trên điện thoại.</li></ul>
}
export default function DaoLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code, setCode] = useState(''), [login, setLogin] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/dao-dung-sai/host/${await createDaoRoom(session)}`) }
    catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page dao dao-landing">
    <Link to="/games">Chọn trò chơi</Link>
    <div className="dao-landing-layout"><section><h1>Đảo<br/>Đúng Sai</h1><p className="dao-intro">Đúng thì ở lại đảo,<br/>sai thì xuống biển.</p><RulesSummary/>
      <button className="party-button" disabled={busy} onClick={() => void create()}>{busy ? 'Đang tạo phòng…' : 'Tạo phòng'}</button>
      <p className="party-muted">Chủ phòng đăng nhập Google. Người chơi chỉ cần quét QR.</p>
      <form className="dao-code-form" onSubmit={event => { event.preventDefault(); navigate(`/dao-dung-sai/join/${roomCode(code)}`) }}><label htmlFor="dao-code">Bạn có mã phòng?</label><div><input id="dao-code" autoCapitalize="characters" autoComplete="off" value={code} maxLength={16} onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Nhập mã phòng" required/><button className="party-button" disabled={!code.trim()}>Vào phòng</button></div></form>
      {error && <p role="alert" className="party-error">{error}</p>}
    </section><div className="dao-landing-art"><IslandScene fit="contain"/><p>Chọn một phía. Cùng nhau sống sót!</p></div></div>
    {login && <GoogleHostLogin intent="create" brand={{ src: '/dao-island.svg', title: 'Đảo Đúng Sai' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false); void create(result.token) }} />}
  </main>
}
