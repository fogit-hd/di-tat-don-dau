import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleHostLogin } from '../../../shared/auth/GoogleHostLogin'
import { useHostAuth } from '../../../shared/auth/useHostAuth'
import { apiBase } from '../../../shared/http/endpoints'
import { quizRequest } from './api'
import { ImportDialog } from './ImportDialog'
import { downloadCsv, exportSetCsv } from './export-csv'
import { questionPayload, TYPE_LABELS, type QuizSet, type QuizSetSummary } from './types'
import './quiz-sets.css'

export function Wordmark() { return <Link className="qs-wordmark" to="/" aria-label="NeoforceLab, trang chủ">Neoforce<span>Lab</span></Link> }

function relativeTime(date: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000))
  if (minutes < 1) return 'vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`
  return `${Math.floor(minutes / 1440)} ngày trước`
}

export default function SetListPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Bộ câu hỏi của tôi'
    return () => { document.title = previous }
  }, [])
  const auth = useHostAuth({ baseUrl: apiBase() })
  const navigate = useNavigate()
  const [login, setLogin] = useState(!auth.token)
  const [sets, setSets] = useState<QuizSetSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [importing, setImporting] = useState(false)
  const [menu, setMenu] = useState('')
  const [renaming, setRenaming] = useState<QuizSetSummary | null>(null)
  const [name, setName] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!auth.token) return
    let active = true
    setLoading(true); setError('')
    void quizRequest<{ sets: QuizSetSummary[] }>('').then(data => { if (active) setSets(data.sets) }).catch(error => { if (active) setError(error.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [auth.token, revision])
  useEffect(() => {
    if (!menu) return
    const close = (event: MouseEvent) => { if (!(event.target as Element).closest('.qs-card-menu')) setMenu('') }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu('') }
    document.addEventListener('click', close); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', escape) }
  }, [menu])
  async function action(run: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError(''); setMenu('')
    try { await run() } catch (error) { setError((error as Error).message) } finally { setBusy(false) }
  }
  function create() { void action(async () => { const set = await quizRequest<QuizSet>('', 'POST', { title: 'Bộ câu mới' }); navigate(`/duck-race/bo-cau-hoi/${set.id}`) }) }
  function duplicate(set: QuizSetSummary) { void action(async () => {
    const original = await quizRequest<QuizSet>(`/${set.id}`)
    const copy = await quizRequest<QuizSet>('', 'POST', { title: `${original.title.slice(0, 110)} (bản sao)`, ...(original.description ? { description: original.description } : {}), questions: original.questions.map(questionPayload) })
    navigate(`/duck-race/bo-cau-hoi/${copy.id}`)
  }) }
  function remove(set: QuizSetSummary) { if (confirm(`Xóa bộ “${set.title}”?`)) void action(async () => { await quizRequest(`/${set.id}`, 'DELETE'); setSets(current => current.filter(item => item.id !== set.id)) }) }
  const filtered = sets.filter(set => set.title.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi').trim()))
  return <main className="qs qs-page">
    <header className="qs-header"><Wordmark /><Link to="/duck-race">Quiz Duck Race →</Link></header>
    <section className="qs-title-block"><div><span className="qs-eyebrow">Quiz Duck Race</span><h1>Bộ câu hỏi của tôi</h1></div>{auth.token && <div className="qs-actions"><button disabled={busy} onClick={() => setImporting(true)}>Nhập từ Excel/CSV</button><button className="qs-primary" disabled={busy || sets.length >= 50} onClick={create}>+ Bộ câu mới</button></div>}</section>
    {!auth.token ? <section className="qs-card qs-empty"><h2>Soạn câu hỏi của bạn</h2><p>Đăng nhập Google để tạo và quản lý bộ câu hỏi.</p><button className="qs-primary" onClick={() => setLogin(true)}>Đăng nhập Google</button></section> : <>
      <div className="qs-list-toolbar"><label className="qs-search"><span className="qs-sr">Tìm theo tên bộ câu</span><input type="search" placeholder="Tìm theo tên bộ câu" value={search} onChange={event => setSearch(event.target.value)} /></label><span>{sets.length} bộ · tối đa 50</span></div>
      {error && <div className="qs-error" role="alert"><p>{error}</p><button onClick={() => setRevision(value => value + 1)}>Thử lại</button></div>}
      {loading ? <p role="status">Đang tải bộ câu hỏi…</p> : <>
        {!sets.length && !error && <div className="qs-empty"><h2>Chưa có bộ câu hỏi nào</h2><p>Bắt đầu soạn câu đầu tiên hoặc nhập từ Excel/CSV.</p></div>}
        {!!sets.length && !filtered.length && <p>Không tìm thấy bộ câu phù hợp.</p>}
        <div className="qs-set-grid">{filtered.map(set => <article key={set.id} className="qs-card qs-set-card">
          <div className="qs-card-menu"><button aria-label="Thêm thao tác" aria-expanded={menu === set.id} aria-controls={`qs-menu-${set.id}`} onClick={() => setMenu(current => current === set.id ? '' : set.id)}>⋯</button>{menu === set.id && <div id={`qs-menu-${set.id}`} className="qs-menu">
            <button onClick={() => { setRenaming(set); setName(set.title); setMenu('') }}>Đổi tên</button><button disabled={busy || sets.length >= 50} onClick={() => duplicate(set)}>Nhân bản</button><button disabled={busy} onClick={() => void action(async () => { const full = await quizRequest<QuizSet>(`/${set.id}`); downloadCsv(exportSetCsv(full), `${full.title}.csv`) })}>Tải về CSV</button><button disabled={busy} onClick={() => remove(set)}>Xóa</button>
          </div>}</div>
          <h2>{set.title}</h2><p>{set.questionCount} câu · sửa {relativeTime(set.updatedAt)}</p>
          <div className="qs-chips">{set.types?.map(type => <span className={`qs-chip qs-type-${type}`} key={type}>{TYPE_LABELS[type]}</span>)}</div>
          <Link className="qs-button" to={`/duck-race/bo-cau-hoi/${set.id}`}>Mở để sửa</Link>
        </article>)}<button className="qs-new-card" onClick={create} disabled={busy || sets.length >= 50}><strong>Tạo bộ câu mới</strong><span>Soạn tay, nhập file hoặc soạn bằng AI</span></button></div>
      </>}
    </>}
    {auth.token && importing && <ImportDialog onClose={() => setImporting(false)} onImported={set => navigate(`/duck-race/bo-cau-hoi/${set.id}`)} />}
    {renaming && <RenameDialog title={name} error={error} onChange={setName} busy={busy} onClose={() => setRenaming(null)} onSave={() => void action(async () => { await quizRequest(`/${renaming.id}`, 'PATCH', { title: name.trim() }); setRenaming(null); setRevision(value => value + 1) })} />}
    {!auth.token && login && <GoogleHostLogin intent="login" authBase={apiBase()} brand={{ src: '/assets/duck-race/lettering-ai-v5/brand-title.webp', title: 'Quiz Duck Race' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false) }} />}
  </main>
}

function RenameDialog({ title, error, onChange, busy, onClose, onSave }: { title: string; error: string; onChange: (value: string) => void; busy: boolean; onClose: () => void; onSave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { const element = dialog.current!; element.showModal(); return () => element.close() }, [])
  return <dialog className="qs qs-dialog" ref={dialog} aria-labelledby="qs-rename-title" onCancel={event => { event.preventDefault(); if (!busy) onClose() }}><form onSubmit={event => { event.preventDefault(); onSave() }}><h2 id="qs-rename-title">Đổi tên bộ câu</h2><label>Tên bộ câu<input value={title} maxLength={120} onChange={event => onChange(event.target.value)} autoFocus /></label>{error && <p className="qs-error" role="alert">{error}</p>}<div className="qs-actions"><button type="button" disabled={busy} onClick={onClose}>Quay lại</button><button className="qs-primary" disabled={busy || !title.trim()}>{busy ? 'Đang lưu…' : 'Lưu tên'}</button></div></form></dialog>
}
