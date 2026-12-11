import { useState } from 'react'
import { quizRequest } from './api'
import type { QuizQuestion } from './types'

export function AnswerTrial({ setId, question }: { setId: string; question: QuizQuestion }) {
  const [single, setSingle] = useState('')
  const [multiple, setMultiple] = useState<string[]>([])
  const [truth, setTruth] = useState<boolean | null>(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  async function check() {
    setBusy(true); setResult('')
    const response = question.type === 'SINGLE' ? { optionId: single }
      : question.type === 'MULTI' ? { optionIds: multiple }
      : question.type === 'TRUE_FALSE' ? { value: truth } : { text }
    try {
      const answer = await quizRequest<{ correct: boolean }>(`/${setId}/check`, 'POST', { questionId: question.id, response })
      setResult(answer.correct ? 'Đúng' : 'Sai')
    } catch (error) { setResult(error instanceof Error ? error.message : 'Không kiểm tra được. Thử lại.') }
    finally { setBusy(false) }
  }
  return <fieldset className="qs-trial">
    <legend>Thử trả lời câu này</legend>
    {(question.type === 'SINGLE' || question.type === 'MULTI') && (question.options ?? []).map(option => <label key={option.id} className="qs-trial-option">
      <input type={question.type === 'SINGLE' ? 'radio' : 'checkbox'} name={`trial-${question.id}`} checked={question.type === 'SINGLE' ? single === option.id : multiple.includes(option.id)} onChange={() => question.type === 'SINGLE' ? setSingle(option.id) : setMultiple(old => old.includes(option.id) ? old.filter(id => id !== option.id) : [...old, option.id])} />
      <span>{option.text}</span>
    </label>)}
    {question.type === 'TRUE_FALSE' && <div className="qs-editor-actions">{[true, false].map(value => <button key={String(value)} type="button" aria-pressed={truth === value} onClick={() => setTruth(value)}>{value ? 'Đúng' : 'Sai'}</button>)}</div>}
    {question.type === 'TEXT' && <label>Câu trả lời<input value={text} onChange={event => setText(event.target.value)} /></label>}
    <button type="button" disabled={busy || (question.type === 'TRUE_FALSE' && truth === null)} onClick={() => void check()}>{busy ? 'Đang kiểm tra…' : 'Kiểm tra'}</button>
    <p role="status">{result}</p>
  </fieldset>
}
