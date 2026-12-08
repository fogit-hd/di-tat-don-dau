import { useEffect, useId, useRef, useState } from 'react'
import { aiGenerate, type AiResult } from './api'
import { TYPE_LABELS, TYPE_ORDER, type QuestionType, type QuizSet } from './types'
interface Props { setId: string; currentCount: number; onClose: () => void; onGenerated: (set: QuizSet) => void }
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Không đọc được file. Hãy thử lại.'))
    reader.readAsDataURL(file)
  })
}
export function AiDialog({ setId, currentCount, onClose, onGenerated }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), flight = useRef(false)
  const headingId = useId()
  const [file, setFile] = useState<File>()
  const [fileName, setFileName] = useState('')
  const [types, setTypes] = useState<QuestionType[]>([...TYPE_ORDER])
  const [count, setCount] = useState(10), [note, setNote] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [result, setResult] = useState<AiResult>()
  useEffect(() => {
    const element = dialog.current!, previous = document.activeElement
    element.showModal()
    return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  const limitError = currentCount + count > 200 ? `Bộ chỉ còn chỗ cho ${Math.max(0, 200 - currentCount)} câu. Hãy giảm số câu cần soạn.` : ''
  function chooseFile(next?: File) {
    setFileName(next?.name || '')
    setError(''); setFile(undefined)
    if (!next) return
    if (next.size > 10 * 1024 * 1024) { setError('File có dung lượng tối đa 10 MB.'); return }
    if (!/\.(pdf|docx|pptx|xlsx|txt|md)$/i.test(next.name)) { setError('Hãy chọn file pdf, docx, pptx, xlsx, txt hoặc md.'); return }
    setFile(next)
  }
  async function submit() {
    if (flight.current || !file || !types.length || !Number.isInteger(count) || count < 1 || count > 40 || limitError || result) return
    flight.current = true; setBusy(true); setError('')
    try {
      const generated = await aiGenerate(setId, { fileName: file.name, data: await readBase64(file), types, count, ...(note.trim() ? { note: note.trim() } : {}) })
      setResult(generated); onGenerated(generated.set)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Chưa soạn được câu hỏi. Hãy thử lại.') }
    finally { flight.current = false; setBusy(false) }
  }
  return <dialog ref={dialog} className="qs qs-dialog qs-import-dialog qs-ai-dialog" aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); if (!flight.current) onClose() }}
    onClick={event => {
      if (event.target !== event.currentTarget || flight.current) return
      const box = event.currentTarget.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose()
    }}>
    <div className="qs-dialog-header"><div><p className="qs-eyebrow">Quiz Duck Race</p><h1 id={headingId}>Soạn bằng AI</h1></div><button type="button" aria-label="Đóng hộp soạn AI" disabled={busy} onClick={onClose}>×</button></div>
    {result ? <div role="status"><p>Đã thêm {result.added} câu. Hãy xem lại trước khi dùng cho phòng.</p>{result.added < result.requested && <p>AI soạn được {result.added}/{result.requested} câu hợp lệ. Bạn có thể bổ sung trong trình soạn.</p>}</div> : <form onSubmit={event => { event.preventDefault(); void submit() }} aria-busy={busy}>
      <p>Tải tài liệu để AI soạn bản nháp. Hãy kiểm tra nội dung và đáp án.</p>
      <fieldset className="qs-ai-fields" disabled={busy}>
        <legend className="qs-sr">Tài liệu và yêu cầu soạn câu</legend>
        <div className="qs-file-picker">
          <input className="qs-sr" id={`${headingId}-upload`} autoFocus type="file" accept=".pdf,.docx,.pptx,.xlsx,.txt,.md" required aria-label="Chọn tài liệu" aria-describedby={`${headingId}-files ${headingId}-filename`} onChange={event => chooseFile(event.target.files?.[0])} />
          <label className="qs-file-button" htmlFor={`${headingId}-upload`}>Chọn file</label>
          <span id={`${headingId}-filename`} role="status">{fileName || 'Chưa chọn file'}</span>
        </div>
        <p id={`${headingId}-files`} className="qs-muted">pdf · docx · pptx · xlsx · txt · md · tối đa 10 MB</p>
        <fieldset className="qs-import-modes"><legend>Dạng câu hỏi</legend>{TYPE_ORDER.map(type => <label key={type}><input type="checkbox" checked={types.includes(type)} onChange={event => setTypes(current => event.target.checked ? TYPE_ORDER.filter(item => item === type || current.includes(item)) : current.filter(item => item !== type))} />{TYPE_LABELS[type]}</label>)}</fieldset>
        <label>Số câu<input type="number" min={1} max={40} step={1} required value={Number.isNaN(count) ? '' : count} onChange={event => setCount(event.target.valueAsNumber)} /></label>
        <label>Chủ đề hoặc độ khó, không bắt buộc<textarea maxLength={300} value={note} onChange={event => setNote(event.target.value)} /></label>
      </fieldset>
      {busy && <p role="status">AI đang đọc tài liệu…</p>}
      {(error || limitError) && <p className="qs-error" role="alert">{error || limitError}</p>}
      <div className="qs-actions qs-dialog-footer"><button type="button" disabled={busy} onClick={onClose}>Quay lại</button><button type="submit" className="qs-primary" disabled={busy || !file || !types.length || !!limitError || !Number.isInteger(count) || count < 1 || count > 40}>Soạn câu hỏi</button></div>
    </form>}
    {result && <div className="qs-actions qs-dialog-footer"><button type="button" className="qs-primary" onClick={onClose}>Xem lại câu hỏi</button></div>}
  </dialog>
}
