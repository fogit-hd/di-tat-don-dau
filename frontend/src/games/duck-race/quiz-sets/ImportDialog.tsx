import { useEffect, useId, useRef, useState } from 'react'
import { quizRequest } from './api'
import { TYPE_LABELS, type QuizSet } from './types'
import { parseCsv } from './csv'
import { readXlsx } from './xlsx'
import { parseImportRows, type ImportRow } from './import-rows'
import { downloadCsv, templateCsv } from './export-csv'

interface Props {
  setId?: string
  currentCount?: number
  onClose: () => void
  onImported: (set: QuizSet) => void
}

export function ImportDialog({ setId, currentCount = 0, onClose, onImported }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), generation = useRef(0)
  const headingId = useId()
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<ImportRow[]>([])
  const [mode, setMode] = useState<'append' | 'new'>(setId ? 'append' : 'new')
  const [title, setTitle] = useState('Bộ câu mới')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false), [saving, setSaving] = useState(false)
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    element.showModal()
    const cancelPendingRead = () => { generation.current++ }
    return () => {
      cancelPendingRead()
      element.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  const valid = rows.flatMap(row => row.question ? [row.question] : [])
  const invalidCount = rows.length - valid.length
  const available = mode === 'append' ? 200 - currentCount : 200
  const limitError = valid.length > available
    ? `Mỗi bộ có tối đa 200 câu. ${mode === 'append' ? `Bộ đang mở có ${currentCount} câu, chỉ còn chỗ cho ${available} câu.` : 'Hãy giảm số câu trong file.'}` : ''

  async function loadFile(file?: File) {
    if (!file) return
    const request = ++generation.current
    setError(''); setRows([]); setReading(true)
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('File có dung lượng tối đa 2 MB.')
      const extension = file.name.split('.').pop()?.toLowerCase()
      if (extension !== 'csv' && extension !== 'xlsx') throw new Error('Hãy chọn file .csv hoặc .xlsx.')
      const matrix = extension === 'csv' ? parseCsv(await file.text()) : await readXlsx(await file.arrayBuffer())
      const parsed = parseImportRows(matrix)
      if (request !== generation.current) return
      setRows(parsed)
      setTitle(file.name.replace(/\.[^.]+$/, '').trim().slice(0, 120) || 'Bộ câu mới')
      if (!parsed.length) setError('File chưa có câu hỏi nào.')
    } catch (cause) {
      if (request === generation.current) setError(cause instanceof Error ? cause.message : 'Không đọc được file.')
    } finally { if (request === generation.current) setReading(false) }
  }

  async function submit() {
    if (!valid.length || limitError || saving || reading) return
    setSaving(true); setError('')
    try {
      const set = mode === 'append' && setId
        ? await quizRequest<QuizSet>(`/${encodeURIComponent(setId)}/questions/batch`, 'POST', { questions: valid })
        : await quizRequest<QuizSet>('', 'POST', { title: title.trim() || 'Bộ câu mới', questions: valid })
      onImported(set)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Nhập file chưa thành công. Hãy thử lại.') }
    finally { setSaving(false) }
  }

  return <dialog ref={dialog} className="qs qs-dialog qs-import-dialog" aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); if (!saving) onClose() }}
    onClick={event => {
      if (event.target !== event.currentTarget || saving) return
      const box = event.currentTarget.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose()
    }}>
    <div className="qs-dialog-header">
      <div><p className="qs-eyebrow">Quiz Duck Race</p><h1 id={headingId}>Nhập từ Excel/CSV</h1></div>
      <button type="button" aria-label="Đóng hộp nhập file" onClick={onClose} disabled={saving}>×</button>
    </div>
    <p>Dùng hàng tiêu đề trong file mẫu. Excel chỉ đọc trang tính đầu tiên.</p>
    <div className="qs-actions">
      <button type="button" onClick={() => downloadCsv(templateCsv(), 'mau-bo-cau-hoi.csv')}>Tải file mẫu</button>
      <div className="qs-file-picker">
        <input className="qs-sr" id={`${headingId}-upload`} type="file" accept=".csv,.xlsx" aria-label="Chọn file Excel hoặc CSV, tối đa 2 MB" aria-describedby={`${headingId}-filename`} disabled={reading || saving}
          onChange={event => { const file = event.target.files?.[0]; if (file) { setFileName(file.name); void loadFile(file) } event.target.value = '' }} />
        <label className="qs-file-button" htmlFor={`${headingId}-upload`}>Chọn file</label>
        <span id={`${headingId}-filename`} role="status">{fileName || 'Chưa chọn file'}</span>
      </div>
    </div>
    <p className="qs-muted">.csv · .xlsx · tối đa 2 MB</p>
    {reading && <p role="status">Đang đọc file…</p>}
    {rows.length > 0 && <>
      <div className="qs-chips" aria-live="polite"><span className="qs-chip">{valid.length} câu hợp lệ</span><span className="qs-chip">{invalidCount} dòng lỗi, sẽ bỏ qua</span></div>
      <div className="qs-import-preview" tabIndex={0} role="region" aria-label="Xem trước các câu hỏi trong file">
        <table><thead><tr><th scope="col">Dòng</th><th scope="col">Dạng</th><th scope="col">Câu hỏi</th><th scope="col">Đáp án</th><th scope="col">Tình trạng</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.line} className={row.error ? 'qs-import-invalid' : undefined}>
            <td>{row.line}</td><td>{row.question ? TYPE_LABELS[row.question.type] : row.type}</td><td>{row.prompt}</td><td>{row.answer}</td><td>{row.error || 'Hợp lệ'}</td>
          </tr>)}</tbody></table>
      </div>
    </>}
    <fieldset className="qs-import-modes" disabled={saving}>
      <legend>Nhập vào đâu?</legend>
      {setId && <label><input type="radio" name={`${headingId}-mode`} checked={mode === 'append'} onChange={() => setMode('append')} />Thêm vào cuối bộ đang mở</label>}
      <label><input type="radio" name={`${headingId}-mode`} checked={mode === 'new'} onChange={() => setMode('new')} />Tạo bộ câu mới</label>
      {mode === 'new' && <label>Tên bộ câu<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)} /></label>}
    </fieldset>
    {(error || limitError) && <p className="qs-error" role="alert">{error || limitError}</p>}
    <div className="qs-actions qs-dialog-footer">
      <button type="button" disabled={saving} onClick={onClose}>Quay lại</button>
      <button type="button" className="qs-primary" disabled={!valid.length || !!limitError || saving || reading} onClick={() => void submit()}>
        {saving ? 'Đang nhập…' : valid.length ? `Nhập ${valid.length} câu` : 'Nhập câu hỏi'}
      </button>
    </div>
  </dialog>
}

export default ImportDialog
