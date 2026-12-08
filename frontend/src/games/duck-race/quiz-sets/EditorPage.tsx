import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { GoogleHostLogin } from '../../../shared/auth/GoogleHostLogin'
import { useHostAuth } from '../../../shared/auth/useHostAuth'
import { apiBase } from '../../../shared/http/endpoints'
import { aiStatus, quizRequest, type AiStatus } from './api'
import { AiDialog } from './AiDialog'
import { ChooseSetDialog } from './ChooseSetDialog'
import { ImportDialog } from './ImportDialog'
import { QuestionEditor } from './QuestionEditor'
import { TYPE_LABELS, type QuizSet } from './types'
import { useQuestionDrafts } from './useQuestionDrafts'
import './quiz-sets.css'

function EditorHeader() { return <header className="qs-header"><Link className="qs-wordmark" to="/" aria-label="NeoforceLab, trang chủ">Neoforce<span>Lab</span></Link><Link to="/duck-race">Quiz Duck Race →</Link></header> }

export default function EditorPage() {
  const { id = '' } = useParams()
  const auth = useHostAuth({ baseUrl: apiBase() })
  const [login, setLogin] = useState(!auth.token)
  const [attempt, setAttempt] = useState(0)
  const loadKey = `${id}:${auth.token}:${attempt}`
  const [loaded, setLoaded] = useState<{ key: string; set?: QuizSet; error?: string }>({ key: '' })
  useEffect(() => {
    if (!auth.token || !id) return
    let active = true
    void quizRequest<QuizSet>(`/${id}`).then(result => { if (active) setLoaded({ key: loadKey, set: result }) }).catch(error => { if (active) setLoaded({ key: loadKey, error: error instanceof Error ? error.message : 'Không tải được bộ câu hỏi.' }) })
    return () => { active = false }
  }, [id, auth.token, loadKey])
  const set = loaded.key === loadKey ? loaded.set : undefined
  const error = loaded.key === loadKey ? loaded.error : ''
  if (!auth.token) return <main className="qs qs-page"><EditorHeader /><section className="qs-card qs-empty"><h1>Bộ câu hỏi của tôi</h1><p>Đăng nhập Google để sửa bộ câu hỏi.</p><button className="qs-primary" onClick={() => setLogin(true)}>Đăng nhập Google</button></section>{login && <GoogleHostLogin intent="login" authBase={apiBase()} brand={{ src: '/assets/duck-race/lettering-ai-v5/brand-title.webp', title: 'Quiz Duck Race' }} onClose={() => setLogin(false)} onSuccess={result => { auth.setToken(result.token); setLogin(false) }} />}</main>
  if (!set) return <main className="qs qs-page"><EditorHeader /><Link to="/duck-race/bo-cau-hoi">← Bộ câu hỏi</Link>{error ? <div className="qs-error" role="alert"><p>{error}</p><button onClick={() => setAttempt(value => value + 1)}>Thử lại</button></div> : <p role="status">Đang tải bộ câu hỏi…</p>}</main>
  return <LoadedEditor key={set.id} initial={set} />
}

function LoadedEditor({ initial }: { initial: QuizSet }) {
  const navigate = useNavigate()
  const drafts = useQuestionDrafts(initial.id, initial.questions)
  const [selected, setSelected] = useState(initial.questions[0]?.id ?? '')
  const [title, setTitle] = useState(initial.title)
  useEffect(() => {
    const previous = document.title
    document.title = title
    return () => { document.title = previous }
  }, [title])
  const [savedTitle, setSavedTitle] = useState(initial.title)
  const [titleSaving, setTitleSaving] = useState(false)
  const [titleError, setTitleError] = useState('')
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [ai, setAi] = useState<AiStatus>()
  const [aiError, setAiError] = useState('')
  useEffect(() => {
    let active = true
    void aiStatus().then(status => { if (active) setAi(status) }).catch(cause => { if (active) setAiError(cause instanceof Error ? cause.message : 'Không kiểm tra được AI.') })
    return () => { active = false }
  }, [])
  const dragged = useRef('')
  const titleFlight = useRef(false)
  const titlePending = useRef(false)
  const savedTitleRef = useRef(initial.title)
  const titleRef = useRef(title)
  const currentIndex = Math.max(0, drafts.records.findIndex(item => item.key === selected))
  const current = drafts.records[currentIndex]
  const titleDirty = title.trim() !== savedTitle
  const dirty = drafts.dirty || titleDirty || titleSaving || deleting
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  // Links within the editor use the same warning as browser refresh/close.
  function guardLink(event: React.MouseEvent<HTMLElement>) {
    if (dirty && (event.target as HTMLElement).closest('a[href]') && !confirm('Có thay đổi chưa lưu. Rời trang này?')) event.preventDefault()
  }
  async function saveTitle() {
    if (titleFlight.current) { titlePending.current = true; return }
    titleFlight.current = true
    try {
      do {
        titlePending.current = false
        const next = titleRef.current.trim()
        if (next === savedTitleRef.current) break
        if (!next) { setTitleError('Nhập tên bộ câu hỏi.'); break }
        if (next.length > 120) { setTitleError('Tên bộ có tối đa 120 ký tự.'); break }
        setTitleSaving(true); setTitleError('')
        const saved = await quizRequest<QuizSet>(`/${initial.id}`, 'PATCH', { title: next })
        savedTitleRef.current = saved.title; setSavedTitle(saved.title)
      } while (titlePending.current)
    } catch (error) { setTitleError(error instanceof Error ? error.message : 'Không lưu được tên bộ.') }
    finally { titleFlight.current = false; setTitleSaving(false) }
  }
  function add() { const key = drafts.add(); if (key) { setSelected(key); setListOpen(false) } }
  async function remove() {
    if (!current || !confirm(`Xóa câu ${currentIndex + 1} “${current.question.prompt || 'Chưa có nội dung'}”?`)) return
    setDeleting(true); setError('')
    try { await drafts.remove(current.key); setSelected(drafts.records[currentIndex + 1]?.key ?? drafts.records[currentIndex - 1]?.key ?? '') }
    catch (error) { setError(error instanceof Error ? error.message : 'Không xóa được câu hỏi.') }
    finally { setDeleting(false) }
  }
  const status = titleError ? `Chưa lưu: ${titleError}` : titleSaving ? 'Đang lưu…' : titleDirty ? 'Chưa lưu: tên bộ câu hỏi.' : drafts.status
  const cannotHost = dirty || !!drafts.error || !!titleError
  const aiHelp = dirty ? 'Lưu xong rồi mới soạn bằng AI.' : !ai?.enabled ? 'Tạm thời chưa dùng được — bạn vẫn soạn tay hoặc nhập file.' : ''
  return <main className="qs qs-page qs-editor-page" onClickCapture={guardLink}>
    <EditorHeader />
    <h1 className="qs-sr">Soạn bộ câu hỏi</h1>
    <div className="qs-editor-top">
      <Link to="/duck-race/bo-cau-hoi">← Bộ câu hỏi</Link>
      <label className="qs-title-edit"><span className="qs-sr">Tên bộ câu hỏi</span><input aria-label="Tên bộ câu hỏi" value={title} maxLength={120} onChange={event => { titleRef.current = event.target.value; setTitle(event.target.value); setTitleError('') }} onBlur={() => void saveTitle()} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }} /></label>
      <span className="qs-save-status" role="status">{status}</span>
      {(drafts.error || titleError) && <button type="button" onClick={() => { drafts.retry(); void saveTitle() }}>Thử lại</button>}
      <button type="button" className="qs-mobile-only" aria-expanded={listOpen} aria-controls="qs-question-list" onClick={() => setListOpen(value => !value)}>Danh sách</button>
      <button type="button" disabled={dirty} onClick={() => setImporting(true)}>Nhập file</button>
      <button type="button" disabled={dirty || !ai?.enabled} aria-describedby={aiHelp ? 'qs-ai-help' : undefined} onClick={() => setAiOpen(true)}>Soạn bằng AI</button>
      <button type="button" className="qs-primary qs-desktop-host" disabled={cannotHost} onClick={() => setChoosing(true)}>Mở phòng với bộ này</button>
    </div>
    {aiHelp && <p id="qs-ai-help" className="qs-muted">{aiHelp}</p>}
    {aiError && <p className="qs-error" role="alert">{aiError}</p>}
    {error && <p className="qs-error" role="alert">{error}</p>}
    {drafts.error && <p className="qs-error" role="alert">{drafts.error}</p>}
    <div className="qs-editor-grid">
      <aside id="qs-question-list" className={`qs-question-list qs-card${listOpen ? ' qs-list-open' : ''}`} aria-label="Danh sách câu hỏi">
        <h2>{drafts.records.length} câu</h2><p className="qs-muted">Kéo hoặc chọn Lên / Xuống để đổi thứ tự</p><p className="qs-sr">Nhấn Alt và mũi tên lên hoặc xuống để đổi thứ tự câu đang chọn.</p>
        <ol>{drafts.records.map((record, index) => <li key={record.key}>
          <button type="button" className={`qs-question-item${record.key === current?.key ? ' is-selected' : ''}`} aria-current={record.key === current?.key ? 'true' : undefined} draggable={!deleting} onDragStart={event => { dragged.current = record.key; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', record.key) }} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move' }} onDrop={event => { event.preventDefault(); const key = event.dataTransfer.getData('text/plain') || dragged.current; if (!deleting) drafts.move(key, index); dragged.current = '' }} onClick={() => { setSelected(record.key); setListOpen(false) }} onKeyDown={event => { if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) { event.preventDefault(); if (!deleting) drafts.move(record.key, index + (event.key === 'ArrowUp' ? -1 : 1)) } }}>
            <strong>{index + 1}.</strong><span><span className="qs-question-prompt">{record.question.prompt || 'Câu chưa có nội dung'}</span><small>{TYPE_LABELS[record.question.type]}{record.version !== record.savedVersion ? ' · chưa lưu' : ''}</small></span>
          </button>
          <div className="qs-reorder-actions" role="group" aria-label={`Đổi thứ tự câu ${index + 1}`}>
            <button type="button" disabled={deleting || index === 0} onClick={() => drafts.move(record.key, index - 1)}>Lên</button>
            <button type="button" disabled={deleting || index === drafts.records.length - 1} onClick={() => drafts.move(record.key, index + 1)}>Xuống</button>
          </div>
        </li>)}</ol>
        <button type="button" disabled={drafts.records.length >= 200 || deleting} onClick={add}>+ Thêm câu</button>
        {drafts.records.length >= 200 && <p className="qs-muted">Mỗi bộ có tối đa 200 câu hỏi.</p>}
      </aside>
      <div className="qs-editor-centre" inert={deleting}>
        {current ? <><nav className="qs-question-pager" aria-label="Chuyển câu hỏi"><button type="button" aria-label="Câu trước" disabled={currentIndex === 0} onClick={() => setSelected(drafts.records[currentIndex - 1].key)}>‹</button><span>Câu {currentIndex + 1}/{drafts.records.length}</span><button type="button" aria-label="Câu tiếp" disabled={currentIndex + 1 >= drafts.records.length} onClick={() => setSelected(drafts.records[currentIndex + 1].key)}>›</button></nav>
          <QuestionEditor key={current.key} question={current.question} number={currentIndex + 1} total={drafts.records.length} setId={initial.id} saved={current.savedVersion === current.version && !current.saving} busy={deleting || current.saving} onChange={question => drafts.update(current.key, question)} onDuplicate={() => { const key = drafts.add(current.question); if (key) setSelected(key) }} onDelete={() => void remove()} onNext={() => { const next = drafts.records[currentIndex + 1]; if (next) setSelected(next.key) }} /></> : <section className="qs-card qs-empty"><h2>Soạn câu đầu tiên</h2><p>Thêm câu mới hoặc nhập file Excel/CSV.</p><button className="qs-primary" type="button" onClick={add}>+ Thêm câu</button></section>}
      </div>

    </div>
    <div className="qs-editor-bottom"><button type="button" disabled={drafts.records.length >= 200 || deleting} onClick={add}>+ Thêm câu</button><button type="button" className="qs-primary" disabled={cannotHost} onClick={() => setChoosing(true)}>Mở phòng với bộ này</button></div>
    {importing && <ImportDialog setId={initial.id} currentCount={drafts.records.length} onClose={() => setImporting(false)} onImported={set => { setImporting(false); if (set.id !== initial.id) navigate(`/duck-race/bo-cau-hoi/${set.id}`); else { drafts.replace(set.questions); setSelected(set.questions[0]?.id ?? ''); setTitle(set.title); titleRef.current = set.title; savedTitleRef.current = set.title; setSavedTitle(set.title) } }} />}
    {aiOpen && <AiDialog setId={initial.id} currentCount={drafts.records.length} onClose={() => setAiOpen(false)} onGenerated={set => { const firstAdded = set.questions[drafts.records.length]; drafts.replace(set.questions); setSelected(firstAdded?.id ?? set.questions[0]?.id ?? '') }} />}
    {choosing && <ChooseSetDialog preselectedId={initial.id} onClose={() => setChoosing(false)} />}
  </main>
}
