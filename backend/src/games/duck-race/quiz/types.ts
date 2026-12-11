import { z } from 'zod'

export const MAX_QUESTIONS_PER_SET = 200
export const MAX_SETS_PER_HOST = 50
export const MIN_QUESTIONS_TO_HOST = 5
export const QUIZ_QUESTION_TYPES = ['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] as const
export type QuizQuestionType = typeof QUIZ_QUESTION_TYPES[number]

const optionId = z.string().regex(/^[a-z0-9]{1,8}$/)
const options = z.array(z.object({ id: optionId.optional(), text: z.string().trim().min(1).max(200) }).strict()).min(2).max(6).transform(items => {
  const used = new Set(items.flatMap(item => item.id ? [item.id] : []))
  return items.map(item => {
    if (item.id) return { id: item.id, text: item.text }
    const id = 'abcdefghijklmnopqrstuvwxyz'.split('').find(id => !used.has(id))!
    used.add(id)
    return { id, text: item.text }
  })
})
const common = { prompt: z.string().trim().min(1).max(500), explanation: z.string().trim().max(500).optional() }

export const questionInputSchema = z.discriminatedUnion('type', [
  z.object({ ...common, type: z.literal('SINGLE'), options, answer: z.object({ optionId }).strict() }).strict(),
  z.object({ ...common, type: z.literal('MULTI'), options, answer: z.object({ optionIds: z.array(optionId).min(1).max(6) }).strict() }).strict(),
  z.object({ ...common, type: z.literal('TRUE_FALSE'), answer: z.object({ value: z.boolean() }).strict() }).strict(),
  z.object({ ...common, type: z.literal('TEXT'), answer: z.object({ accepted: z.array(z.string().trim().min(1).max(100)).min(1).max(10) }).strict() }).strict(),
]).superRefine((question, ctx) => {
  if (question.type !== 'SINGLE' && question.type !== 'MULTI') return
  const ids = new Set(question.options.map(option => option.id))
  const answers = question.type === 'SINGLE' ? [question.answer.optionId] : question.answer.optionIds
  if (ids.size !== question.options.length || new Set(answers).size !== answers.length || answers.some(id => !ids.has(id))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Lựa chọn hoặc đáp án không hợp lệ.' })
  }
}).transform(question => question.type === 'TEXT' || question.type === 'TRUE_FALSE' ? { ...question, options: [] as { id: string; text: string }[] } : question)

const metadata = { title: z.string().trim().min(1).max(120), description: z.string().trim().max(500).optional() }
export const setInputSchema = z.object({ ...metadata, questions: z.array(questionInputSchema).max(MAX_QUESTIONS_PER_SET).optional() }).strict()
export const setUpdateSchema = z.object(metadata).partial().strict()
export const orderInputSchema = z.object({ questionIds: z.array(z.string().min(1)).max(MAX_QUESTIONS_PER_SET) }).strict()
export const batchInputSchema = z.object({ questions: z.array(questionInputSchema).min(1).max(MAX_QUESTIONS_PER_SET) }).strict()
export const checkInputSchema = z.object({ questionId: z.string().min(1), response: z.unknown() }).strict().refine(value => Object.hasOwn(value, 'response'))

export type QuestionInput = z.output<typeof questionInputSchema>
export type SetInput = z.output<typeof setInputSchema>
export type SetUpdate = z.output<typeof setUpdateSchema>
export type QuizQuestion = QuestionInput & { id: string; position: number }
export type QuizSet = { id: string; title: string; description: string | null; createdAt: Date; updatedAt: Date; questions: QuizQuestion[] }
export type QuizSetSummary = Pick<QuizSet, 'id' | 'title' | 'description' | 'updatedAt'> & { questionCount: number; types: QuizQuestionType[] }
