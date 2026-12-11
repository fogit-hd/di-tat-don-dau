import { useState } from 'react'
import { TYPE_LABELS, TYPE_ORDER, type QuestionType, type QuizQuestion } from './types'
import { AnswerTrial } from './AnswerTrial'

function converted(question: QuizQuestion, type: QuestionType): QuizQuestion {
  if (question.type === type) return question
  const common = { id: question.id, position: question.position, prompt: question.prompt, explanation: question.explanation, type }
  const options = question.type === 'SINGLE' || question.type === 'MULTI' ? question.options ?? [] : 'abcd'.split('').map(id => ({ id, text: '' }))
  if (type === 'SINGLE') return { ...common, type, options, answer: { optionId: question.type === 'MULTI' ? question.answer.optionIds[0] ?? '' : '' } }
  if (type === 'MULTI') return { ...common, type, options, answer: { optionIds: question.type === 'SINGLE' && question.answer.optionId ? [question.answer.optionId] : [] } }
  if (type === 'TRUE_FALSE') return { ...common, type, answer: { value: true } }
  return { ...common, type, answer: { accepted: [] } }
}

export function QuestionEditor({ question, number, total, setId, saved, busy, onChange, onDuplicate, onDelete, onNext }: {
  question: QuizQuestion; number: number; total: number; setId: string; saved: boolean; busy: boolean
  onChange: (question: QuizQuestion) => void; onDuplicate: () => void; onDelete: () => void; onNext: () => void
}) {
  const [alternative, setAlternative] = useState('')
  const [trial, setTrial] = useState(false)
  const q = question
  function addAccepted() {
    const value = alternative.trim()
    if (q.type !== 'TEXT' || !value || q.answer.accepted.length >= 10) return
    if (!q.answer.accepted.includes(value)) onChange({ ...q, answer: { accepted: [...q.answer.accepted, value] } })
    setAlternative('')
  }
  return <section className="qs-card qs-editor-card" aria-label={`Soạn câu ${number}`}>
    <div className="qs-editor-actions"><h2>Câu {number}</h2><button type="button" disabled={busy || total >= 200} onClick={onDuplicate}>Nhân bản</button><button type="button" disabled={busy} onClick={onDelete}>Xóa câu</button></div>
    <div className="qs-type-pills" role="radiogroup" aria-label="Dạng câu hỏi">{TYPE_ORDER.map((type, index) => <button type="button" key={type} role="radio" tabIndex={q.type === type ? 0 : -1} aria-checked={q.type === type} onClick={() => { if (type !== q.type) { onChange(converted(q, type)); setTrial(false) } }} onKeyDown={event => {
      const offset = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
      if (!offset && event.key !== 'Home' && event.key !== 'End') return
      event.preventDefault()
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? TYPE_ORDER.length - 1 : (index + offset + TYPE_ORDER.length) % TYPE_ORDER.length
      onChange(converted(q, TYPE_ORDER[next])); setTrial(false)
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
    }}>{TYPE_LABELS[type]}</button>)}</div>
    <label className="qs-type-mobile">Dạng câu hỏi<select value={q.type} onChange={event => { onChange(converted(q, event.target.value as QuestionType)); setTrial(false) }}>{TYPE_ORDER.map(type => <option value={type} key={type}>{TYPE_LABELS[type]}</option>)}</select></label>
    <label>Câu hỏi<textarea value={q.prompt} maxLength={500} rows={4} onChange={event => onChange({ ...q, prompt: event.target.value })} /><span className="qs-counter">{q.prompt.length}/500</span></label>
    {(q.type === 'SINGLE' || q.type === 'MULTI') && <fieldset className="qs-options"><legend>{q.type === 'MULTI' ? 'Tick mọi đáp án đúng (phải chọn đủ mới tính đúng)' : 'Chọn một đáp án đúng'}</legend>
      {(q.options ?? []).map((option, index) => <div className="qs-option-row" key={option.id}>
        <label className="qs-answer-toggle"><input type={q.type === 'SINGLE' ? 'radio' : 'checkbox'} name="correct-answer" aria-label={`Đáp án ${String.fromCharCode(65 + index)} đúng`} checked={q.type === 'SINGLE' ? q.answer.optionId === option.id : q.answer.optionIds.includes(option.id)} onChange={() => onChange(q.type === 'SINGLE' ? { ...q, answer: { optionId: option.id } } : { ...q, answer: { optionIds: q.answer.optionIds.includes(option.id) ? q.answer.optionIds.filter(id => id !== option.id) : [...q.answer.optionIds, option.id] } })} /><span>{String.fromCharCode(65 + index)}</span></label>
        <input aria-label={`Nội dung lựa chọn ${String.fromCharCode(65 + index)}`} value={option.text} maxLength={200} onChange={event => onChange({ ...q, options: (q.options ?? []).map(item => item.id === option.id ? { ...item, text: event.target.value } : item) })} />
        <button type="button" aria-label={`Xóa lựa chọn ${String.fromCharCode(65 + index)}`} disabled={(q.options?.length ?? 0) <= 2} onClick={() => { const options = q.options?.filter(item => item.id !== option.id); onChange(q.type === 'SINGLE' ? { ...q, options, answer: { optionId: q.answer.optionId === option.id ? '' : q.answer.optionId } } : { ...q, options, answer: { optionIds: q.answer.optionIds.filter(id => id !== option.id) } }) }}>×</button>
      </div>)}
      <button type="button" disabled={(q.options?.length ?? 0) >= 6} onClick={() => { const id = 'abcdefghijklmnopqrstuvwxyz'.split('').find(id => !(q.options ?? []).some(option => option.id === id))!; onChange({ ...q, options: [...q.options ?? [], { id, text: '' }] }) }}>+ Thêm lựa chọn (tối đa 6)</button>
    </fieldset>}
    {q.type === 'TRUE_FALSE' && <fieldset><legend>Đáp án đúng</legend><div className="qs-editor-actions">{[true, false].map(value => <button type="button" key={String(value)} aria-pressed={q.answer.value === value} onClick={() => onChange({ ...q, answer: { value } })}>{value ? 'Đúng' : 'Sai'}</button>)}</div></fieldset>}
    {q.type === 'TEXT' && <fieldset><legend>Các cách viết được chấp nhận</legend><div className="qs-answer-chips">{q.answer.accepted.map((answer, index) => <span key={`${index}-${answer}`}>{answer}<button type="button" aria-label={`Xóa đáp án ${answer}`} onClick={() => onChange({ ...q, answer: { accepted: q.answer.accepted.filter((_, item) => item !== index) } })}>×</button></span>)}</div>
      <label>Thêm cách viết khác, Enter<input value={alternative} maxLength={100} disabled={q.answer.accepted.length >= 10} onChange={event => setAlternative(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addAccepted() } }} onBlur={addAccepted} /></label>
      <p className="qs-muted">Máy chủ không phân biệt chữ hoa thường, bỏ qua khoảng trắng thừa và dấu chấm cuối. Dấu tiếng Việt vẫn tính.</p>
    </fieldset>}
    <label>Giải thích (không bắt buộc, hiện sau khi trả lời)<textarea value={q.explanation ?? ''} maxLength={500} rows={3} onChange={event => onChange({ ...q, explanation: event.target.value })} /></label>
    <div className="qs-editor-actions"><button type="button" disabled={!saved} onClick={() => setTrial(value => !value)} aria-expanded={trial}>Thử trả lời câu này</button><button type="button" disabled={number >= total} onClick={onNext}>Câu tiếp →</button></div>
    {!saved && <p className="qs-muted">Lưu câu hợp lệ trước khi thử trả lời.</p>}
    {trial && saved && <AnswerTrial key={`${q.id}-${q.type}`} setId={setId} question={q} />}
  </section>
}
