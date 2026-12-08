import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../http/client'
import { getJoinId, loadPlayerSession, savePlayerSession } from './storage'
import './party.css'
type Entry = { available: boolean; message?: string; count: number; capacity: number; phase: 'lobby' | 'running' | 'finished'; title: string }
export function PartyJoin({ slug, code, runningHint = 'Ván đang diễn ra. Bạn vẫn có thể tham gia.' }: { slug: string; code: string; runningHint?: string }) {
  const navigate = useNavigate()
  const [saved] = useState(() => loadPlayerSession(slug, code))
  const [name, setName] = useState(''), [entry, setEntry] = useState<Entry | null>(null)
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void api<Entry>(`/api/${slug}/rooms/${encodeURIComponent(code)}/entry`).then(value => { if (active) setEntry(value) }).catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [slug, code, attempt])
  async function join(rejoin = false) {
    const cleanName = (rejoin ? saved?.name : name)?.trim() || ''
    if (!cleanName) { setError('Bạn nhập tên trước nhé.'); return }
    setBusy(true); setError('')
    try {
      const joinId = saved?.joinId || getJoinId(slug, code)
      const result = await api<{ token: string; playerId: string }>(`/api/${slug}/rooms/${encodeURIComponent(code)}/join`, { body: { name: cleanName, joinId } })
      savePlayerSession(slug, code, { token: result.token, joinId, name: cleanName })
      navigate(`/${slug}/play/${code}`, { replace: true })
    } catch (err) { setError(err instanceof Error ? err.message : 'Chưa vào được phòng. Hãy thử lại nhé.') } finally { setBusy(false) }
  }
  return <main className="party-page"><section className="party-panel party-join">
    <Link to={`/${slug}`}>Về trang trò chơi</Link><h1>{entry?.title || 'Vào phòng chơi'}</h1><p>Phòng <strong>{code}</strong></p>
    {!entry && !error && <p role="status">Đang tìm phòng…</p>}
    {entry && <p>{entry.count}/{entry.capacity} người{entry.phase === 'running' ? ` · ${runningHint}` : ''}</p>}
    {saved && <button className="party-button" disabled={busy || !entry} onClick={() => void join(true)}>Vào lại với tên {saved.name}</button>}
    {entry && !entry.available && <p role="status">{entry.message}</p>}
    {entry?.available && !saved && <form onSubmit={event => { event.preventDefault(); void join() }}>
      <label htmlFor="party-name">Tên của bạn</label><input id="party-name" autoComplete="nickname" maxLength={24} value={name} onChange={event => setName(event.target.value)} required placeholder="Tên gọi trong lớp"/>
      <button className="party-button" disabled={busy || !name.trim()}>{busy ? 'Đang vào phòng…' : 'Vào phòng'}</button>
    </form>}
    {error && <p className="party-error" role="alert">{error}</p>}
    {!entry && error && <button className="party-button" onClick={() => { setError(''); setAttempt(n => n + 1) }}>Tìm lại phòng</button>}
  </section></main>
}
