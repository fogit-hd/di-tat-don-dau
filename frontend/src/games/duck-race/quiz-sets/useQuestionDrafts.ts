import { useCallback, useEffect, useRef, useState } from 'react'
import { quizRequest } from './api'
import { newQuestion, questionPayload, validateQuestion, type QuizQuestion } from './types'
import { createSaveQueue } from './save-queue'

export type QuestionDraft = { key: string; question: QuizQuestion; version: number; savedVersion: number; editedAt: number; saving: boolean; deleting: boolean; error: string }
const entry = (question: QuizQuestion, saved = true): QuestionDraft => ({ key: question.id, question, version: saved ? 0 : 1, savedVersion: 0, editedAt: Date.now(), saving: false, deleting: false, error: '' })

/** Stable local keys and versioned saves keep edits safe when selection changes mid-request. */
export function useQuestionDrafts(setId: string, initial: QuizQuestion[]) {
  const [records, setRecords] = useState(() => initial.map(question => entry(question)))
  const current = useRef(records)
  const mounted = useRef(true)
  const queue = useRef(createSaveQueue())
  const [orderError, setOrderError] = useState('')
  const [ordering, setOrdering] = useState(0)
  const orderPending = useRef(0)
  const mutate = useCallback((change: (records: QuestionDraft[]) => QuestionDraft[]) => {
    current.current = change(current.current)
    if (mounted.current) setRecords(current.current)
  }, [])
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])

  const syncOrder = useCallback(() => {
    orderPending.current++; setOrdering(orderPending.current)
    const action = queue.current.enqueue(async () => {
      const questionIds = current.current.filter(item => !item.question.id.startsWith('draft-')).map(item => item.question.id)
      await quizRequest(`/${setId}/order`, 'PUT', { questionIds })
      if (mounted.current) setOrderError('')
    }).catch(error => { if (mounted.current) setOrderError(error instanceof Error ? error.message : 'Không lưu được thứ tự.') }).finally(() => {
      orderPending.current--; if (mounted.current) setOrdering(orderPending.current)
    })
    return action
  }, [setId])

  const save = useCallback((key: string) => {
    const before = current.current.find(item => item.key === key)
    if (!before || before.saving || before.deleting || before.version === before.savedVersion || validateQuestion(before.question)) return
    mutate(items => items.map(item => item.key === key ? { ...item, saving: true, error: '' } : item))
    void queue.current.enqueue(async () => {
      const record = current.current.find(item => item.key === key)
      if (!record) return
      // A different queued write may have delayed this request while the host kept typing.
      if (validateQuestion(record.question) || record.editedAt + 800 > Date.now()) {
        mutate(items => items.map(item => item.key === key ? { ...item, saving: false } : item))
        return
      }
      const version = record.version, question = record.question
      const isNew = question.id.startsWith('draft-')
      try {
        const saved = await quizRequest<QuizQuestion>(`/${setId}/questions${isNew ? '' : `/${question.id}`}`, isNew ? 'POST' : 'PUT', questionPayload(question))
        mutate(items => items.map(item => item.key !== key ? item : { ...item, question: item.version === version ? saved : { ...item.question, id: saved.id, position: saved.position }, savedVersion: version, saving: false, error: '' }))
        if (isNew && mounted.current) void syncOrder()
      } catch (error) {
        mutate(items => items.map(item => item.key !== key ? item : { ...item, saving: false, error: error instanceof Error ? error.message : 'Không lưu được câu hỏi.' }))
      }
    })
  }, [mutate, setId, syncOrder])

  useEffect(() => {
    const timers = records.flatMap(record => {
      if (record.saving || record.deleting || record.error || record.version === record.savedVersion || validateQuestion(record.question)) return []
      return [window.setTimeout(() => save(record.key), Math.max(0, record.editedAt + 800 - Date.now()))]
    })
    return () => timers.forEach(window.clearTimeout)
  }, [records, save])

  function update(key: string, question: QuizQuestion) {
    mutate(items => items.map(item => item.key !== key ? item : { ...item, question, version: item.version + 1, editedAt: Date.now(), error: '' }))
  }
  function add(source?: QuizQuestion) {
    if (current.current.length >= 200) return ''
    const question = source ? { ...structuredClone(source), id: `draft-${crypto.randomUUID()}`, position: current.current.length } : newQuestion()
    const record = entry({ ...question, position: current.current.length }, false)
    mutate(items => [...items, record])
    return record.key
  }
  async function remove(key: string) {
    const record = current.current.find(item => item.key === key)
    if (!record || record.saving || record.deleting) return
    if (!record.question.id.startsWith('draft-')) {
      mutate(items => items.map(item => item.key === key ? { ...item, deleting: true } : item))
      try {
        await queue.current.enqueue(async () => {
          await quizRequest(`/${setId}/questions/${record.question.id}`, 'DELETE')
          mutate(items => items.filter(item => item.key !== key))
        })
      } catch (error) {
        mutate(items => items.map(item => item.key === key ? { ...item, deleting: false } : item))
        throw error
      }
      return
    }
    mutate(items => items.filter(item => item.key !== key))
  }
  function move(key: string, to: number) {
    const from = current.current.findIndex(item => item.key === key)
    if (from < 0 || to < 0 || to >= current.current.length || from === to) return
    mutate(items => { const next = [...items]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next })
    void syncOrder()
  }
  function replace(questions: QuizQuestion[]) { mutate(() => questions.map(question => entry(question))) }
  function retry() {
    mutate(items => items.map(item => ({ ...item, error: '', editedAt: 0 })))
    if (orderError) void syncOrder()
  }
  const dirty = records.some(record => record.version !== record.savedVersion || record.saving || record.deleting) || ordering > 0 || !!orderError
  const invalid = records.find(record => record.version !== record.savedVersion && validateQuestion(record.question))
  const error = records.find(record => record.error)?.error || orderError
  const status = error ? 'Lỗi lưu, thử lại' : invalid ? `Chưa lưu: ${validateQuestion(invalid.question)}` : dirty ? 'Đang lưu…' : 'Đã lưu'
  return { records, update, add, remove, move, replace, retry, dirty, status, error, ordering }
}
