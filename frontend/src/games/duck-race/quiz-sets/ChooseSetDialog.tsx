import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { duckRequest, storeSession } from '../experience/api'
import { quizRequest } from './api'
import { TYPE_LABELS, type QuizSetSummary } from './types'
import './quiz-sets.css'

export function ChooseSetDialog({ preselectedId, onClose }: { preselectedId?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [sets, setSets] = useState<QuizSetSummary[]>([])
  const [selected, setSelected] = useState(preselectedId || '')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const opening = useRef(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    element.showModal()
    return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    void quizRequest<{ sets: QuizSetSummary[] }>('').then(data => {
      if (!active) return
      setSets(data.sets)
      setSelected(current => data.sets.some(set => set.id === current && set.questionCount >= 5) ? current : data.sets.find(set => set.questionCount >= 5)?.id || '')
    }).catch(error => { if (active) setError(error.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [attempt])
  const chosen = sets.find(set => set.id === selected)
  async function openRoom() {
    if (opening.current || !chosen || chosen.questionCount < 5) return
    opening.current = true; setBusy(true); setError('')
    try {
      const room = await duckRequest<{ code: string; token: string }>('/rooms', { quizSetId: chosen.id })
      storeSession(room.code, { token: room.token, role: 'host' })
      navigate(`/duck-race/host/${room.code}`)
    } catch (error) { setError((error as Error).message) }
    finally { opening.current = false; setBusy(false) }
  }
  return <dialog ref={dialog} className="qs qs-dialog qs-choose" aria-labelledby="qs-choose-title" onCancel={event => { event.preventDefault(); if (!busy) onClose() }} onClick={event => { if (event.target === event.currentTarget && !busy) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose() } }}>
    <span className="qs-eyebrow">Bước 2/2 · Quiz Duck Race</span>
    <h1 id="qs-choose-title">Chọn bộ câu hỏi</h1>
    {loading ? <p role="status">Đang tải bộ câu hỏi…</p> : !sets.length && !error ? <div className="qs-empty"><p>Bạn chưa có bộ câu hỏi nào.</p><Link className="qs-primary qs-button" to="/duck-race/bo-cau-hoi">Tạo bộ câu đầu tiên</Link></div> : <fieldset className="qs-set-choices" disabled={busy}>
      <legend className="qs-sr">Bộ câu hỏi dùng cho phòng</legend>
      {sets.map(set => <label key={set.id} className={`qs-set-choice ${selected === set.id ? 'is-selected' : ''}`}>
        <input type="radio" name="quiz-set" aria-label={`${set.title}, ${set.questionCount} câu`} value={set.id} checked={selected === set.id} disabled={set.questionCount < 5} onChange={() => setSelected(set.id)} />
        <span><strong>{set.title}</strong><small>{set.questionCount} câu{set.types?.length ? ` · ${set.types.map(type => TYPE_LABELS[type]).join(' · ')}` : ''}</small>{set.questionCount < 5 && <small className="qs-error">Cần ít nhất 5 câu</small>}</span>
      </label>)}
    </fieldset>}
    {chosen && chosen.questionCount < 15 && <p className="qs-note" role="status">Bộ có {chosen.questionCount} câu, người chơi sẽ gặp lại câu cũ.</p>}
    {error && <div role="alert" className="qs-error"><p>{error}</p>{!sets.length && <button onClick={() => setAttempt(value => value + 1)} disabled={loading}>Thử lại</button>}</div>}
    <Link className="qs-manage-link" to="/duck-race/bo-cau-hoi" aria-disabled={busy} tabIndex={busy ? -1 : undefined} onClick={event => { if (busy) event.preventDefault() }}>Quản lý bộ câu hỏi</Link>
    <p className="qs-note">Câu hỏi được chép vào phòng lúc mở. Sửa bộ câu sau đó không làm đổi phòng đang chạy.</p>
    <div className="qs-actions"><button disabled={busy} onClick={onClose}>Quay lại</button><button className="qs-primary" disabled={loading || busy || !chosen || chosen.questionCount < 5} onClick={() => void openRoom()}>{busy ? 'Đang mở phòng…' : `Mở phòng với ${chosen?.questionCount ?? 0} câu`}</button></div>
  </dialog>
}
