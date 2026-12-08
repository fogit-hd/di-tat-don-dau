import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { GoogleHostLogin } from '../../shared/auth/GoogleHostLogin'
import { createCdRoom, roomCode, SLUG } from './room'
import { StageArt } from './StageArt'
import '../../shared/party/party.css'
import './cd.css'

export function RulesSummary() { return <ul className="cd-rules"><li>Trả lời đúng để nhận 1 cờ: +100 điểm.</li><li>Cả làng dồn cờ để chiếm, cướp hoặc giữ đất: thành công +50 điểm.</li><li>Chợ ×2, đình ×3. Đất nối với nhà được thưởng thêm.</li><li>4–50 người · 8 vòng · 2 hoặc 4 làng.</li></ul> }
export default function CdLanding() {
  const auth = useHostAuth(), navigate = useNavigate()
  const [code,setCode] = useState(''), [login,setLogin] = useState(false), [busy,setBusy] = useState(false), [error,setError] = useState('')
  async function create(session = auth.token) {
    if (!session) { setLogin(true); return }
    setBusy(true); setError('')
    try { navigate(`/${SLUG}/host/${await createCdRoom(session)}`) } catch (err) { setError(err instanceof Error ? err.message : 'Không tạo được phòng.') } finally { setBusy(false) }
  }
  return <main className="party-page cd cd-landing"><Link to="/games">Chọn trò chơi</Link><div className="cd-landing-layout"><section><h1>Chiếm Đất</h1><p className="cd-intro">Trả lời để có cờ,<br/>cả làng cùng chiếm đồng bằng.</p><RulesSummary/><button className="party-button" disabled={busy} onClick={() => void create()}>{busy?'Đang tạo phòng…':'Tạo phòng'}</button><p className="cd-muted">Chủ phòng đăng nhập Google. Cả phòng quét QR để chơi.</p><form onSubmit={e => { e.preventDefault(); navigate(`/${SLUG}/join/${roomCode(code)}`) }}><label htmlFor="cd-code">Bạn có mã phòng?</label><div className="cd-code-row"><input id="cd-code" autoComplete="off" autoCapitalize="characters" maxLength={16} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))} placeholder="Nhập mã phòng" required/><button disabled={!code.trim()}>Vào phòng</button></div></form>{error && <p className="party-error" role="alert">{error}</p>}</section><div className="cd-landing-art"><StageArt/><p>Một lá cờ nhỏ. Chung sức cả làng.</p></div></div>{login && <GoogleHostLogin intent="create" brand={{src:'/chiem-dat.svg',title:'Chiếm Đất'}} onClose={()=>setLogin(false)} onSuccess={result=>{auth.setToken(result.token);setLogin(false);void create(result.token)}}/>}</main>
}
