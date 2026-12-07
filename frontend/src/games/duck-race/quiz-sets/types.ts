export const TYPE_ORDER = ['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] as const
export type QuestionType = typeof TYPE_ORDER[number]
export const TYPE_LABELS: Record<QuestionType, string> = { SINGLE: 'Trắc nghiệm', TRUE_FALSE: 'Đúng/Sai', MULTI: 'Chọn nhiều', TEXT: 'Gõ đáp án' }
type Common = { prompt: string; explanation?: string }
export type Option = { id: string; text: string }
export type QuestionInput = Common & (
  | { type: 'SINGLE'; options: Option[]; answer: { optionId: string } }
  | { type: 'MULTI'; options: Option[]; answer: { optionIds: string[] } }
  | { type: 'TRUE_FALSE'; options?: Option[]; answer: { value: boolean } }
  | { type: 'TEXT'; options?: Option[]; answer: { accepted: string[] } }
)
export type QuizQuestion = QuestionInput & { id: string; position: number }
export type QuizSet = { id: string; title: string; description: string | null; createdAt: string; updatedAt: string; questions: QuizQuestion[] }
export type QuizSetSummary = Pick<QuizSet, 'id' | 'title' | 'description' | 'updatedAt'> & { questionCount: number; types: QuestionType[] }

/** Strip editor metadata and server response-only empty options before strict API validation. */
export function questionPayload(question: QuestionInput): QuestionInput {
  const common = { prompt: question.prompt.trim(), ...(question.explanation != null ? { explanation: question.explanation.trim() } : {}) }
  if (question.type === 'TRUE_FALSE') return { ...common, type: question.type, answer: question.answer }
  if (question.type === 'TEXT') return { ...common, type: question.type, answer: { accepted: question.answer.accepted.map(value => value.trim()) } }
  return { ...common, type: question.type, options: question.options.map(option => ({ ...option, text: option.text.trim() })), answer: question.answer } as QuestionInput
}

export function validateQuestion(q: QuestionInput): string | null {
  if (!q.prompt.trim()) return 'Nhập nội dung câu hỏi.'
  if (q.prompt.trim().length > 500) return 'Câu hỏi có tối đa 500 ký tự.'
  if ((q.explanation?.trim().length ?? 0) > 500) return 'Giải thích có tối đa 500 ký tự.'
  if (q.type === 'SINGLE' || q.type === 'MULTI') {
    if (q.options.length < 2 || q.options.length > 6) return 'Cần từ 2 đến 6 lựa chọn.'
    if (q.options.some(option => !option.text.trim())) return 'Điền đủ nội dung lựa chọn.'
    if (q.options.some(option => option.text.trim().length > 200)) return 'Mỗi lựa chọn có tối đa 200 ký tự.'
    const ids = q.options.map(option => option.id)
    const answers = q.type === 'SINGLE' ? [q.answer.optionId] : q.answer.optionIds
    if (ids.some(id => !/^[a-z0-9]{1,8}$/.test(id)) || new Set(ids).size !== ids.length || !answers.length || new Set(answers).size !== answers.length || answers.some(id => !ids.includes(id))) return 'Chọn đáp án đúng.'
  }
  if (q.type === 'TRUE_FALSE' && typeof q.answer.value !== 'boolean') return 'Chọn Đúng hoặc Sai.'
  if (q.type === 'TEXT' && (q.answer.accepted.length < 1 || q.answer.accepted.length > 10 || q.answer.accepted.some(value => !value.trim() || value.trim().length > 100))) return 'Cần 1–10 đáp án, mỗi đáp án tối đa 100 ký tự.'
  return null
}

export function newQuestion(): QuizQuestion {
  return { id: `draft-${crypto.randomUUID()}`, position: 0, type: 'SINGLE', prompt: '', explanation: '', options: ['a', 'b', 'c', 'd'].map(id => ({ id, text: '' })), answer: { optionId: '' } }
}
