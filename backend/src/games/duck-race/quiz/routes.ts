import express from 'express'
import { z } from 'zod'
import { requireHostUser } from '../../../shared/auth'
import { HttpError } from '../../../shared/http-error'
import { createQuizAi, type QuizAi } from './ai'
import { extractSource } from './ai-source'
import { gradeAnswer } from './grade'
import { prismaQuizStore, type QuizStore } from './store'
import { MAX_QUESTIONS_PER_SET, QUIZ_QUESTION_TYPES, batchInputSchema, checkInputSchema, orderInputSchema, questionInputSchema, setInputSchema, setUpdateSchema, type QuizQuestion, type QuizSet } from './types'

function questionBody(question: QuizQuestion) {
  return { id: question.id, position: question.position, type: question.type, prompt: question.prompt, options: question.options, answer: question.answer, explanation: question.explanation ?? null }
}
function setBody(set: QuizSet) { return { ...set, questions: set.questions.map(questionBody) } }

const aiInputSchema = z.object({
  fileName: z.string().min(1).max(255), data: z.string().min(1),
  types: z.array(z.enum(QUIZ_QUESTION_TYPES)).min(1).max(4).refine(types => new Set(types).size === types.length),
  count: z.number().int().min(1).max(40), note: z.string().trim().max(300).optional(),
}).strict()
const DAILY_LIMIT = 10

export function createQuizRouter(store: QuizStore = prismaQuizStore, ai: QuizAi = createQuizAi()) {
  const router = express.Router()
  const daily = new Map<string, { date: string; count: number }>()
  router.use((req, res, next) => {
    Promise.resolve().then(() => requireHostUser(req.header('x-host-session') || '')).then(user => {
      res.locals.quizOwnerId = user.id
      next()
    }).catch(next)
  })
  router.post('/:id/ai', express.json({ limit: '15mb' }))
  // A full 200-question import can exceed 512kb with Vietnamese UTF-8 text.
  router.use(express.json({ limit: '2mb' }))
  router.param('id', (req, res, next, id: string) => {
    store.getSet(res.locals.quizOwnerId as string, id).then(set => {
      res.locals.quizSet = set
      next()
    }).catch(next)
  })
  router.param('questionId', (_req, res, next, id: string) => {
    const set = res.locals.quizSet as QuizSet
    next(set.questions.some(question => question.id === id) ? undefined : new HttpError(404, 'Không tìm thấy câu hỏi.'))
  })

  const handle = (action: (req: express.Request, res: express.Response, ownerId: string) => Promise<unknown>): express.RequestHandler => (req, res, next) => {
    Promise.resolve().then(() => action(req, res, res.locals.quizOwnerId as string)).catch(next)
  }
  router.get('/', handle(async (_req, res, ownerId) => res.json({ sets: await store.listSets(ownerId) })))
  router.post('/', handle(async (req, res, ownerId) => res.status(201).json(setBody(await store.createSet(ownerId, setInputSchema.parse(req.body))))))
  router.get('/ai/status', handle(async (_req, res) => res.json({ enabled: ai.enabled, model: ai.model, maxCount: 40, dailyLimit: DAILY_LIMIT })))
  router.post('/:id/ai', handle(async (req, res, ownerId) => {
    if (!ai.enabled) throw new HttpError(503, 'Tính năng AI chưa được bật trên máy chủ.')
    const input = aiInputSchema.parse(req.body)
    const set = res.locals.quizSet as QuizSet
    if (set.questions.length + input.count > MAX_QUESTIONS_PER_SET) throw new HttpError(400, 'Mỗi bộ có tối đa 200 câu hỏi. Hãy giảm số câu cần soạn.')
    if (input.data.length > Math.ceil(10 * 1024 * 1024 / 3) * 4) throw new HttpError(413, 'File có dung lượng tối đa 10 MB.')
    if (input.data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(input.data)) throw new HttpError(400, 'Dữ liệu file không hợp lệ.')
    const bytes = Buffer.from(input.data, 'base64')
    if (bytes.length > 10 * 1024 * 1024) throw new HttpError(413, 'File có dung lượng tối đa 10 MB.')
    if (bytes.toString('base64') !== input.data) throw new HttpError(400, 'Dữ liệu file không hợp lệ.')
    const source = extractSource(input.fileName, bytes)
    const now = new Date(), date = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
    // Discard old days and reserve an attempt before awaiting the billed API call.
    for (const [owner, usage] of daily) if (usage.date !== date) daily.delete(owner)
    const usage = daily.get(ownerId) ?? { date, count: 0 }
    if (usage.count >= DAILY_LIMIT) throw new HttpError(429, 'Bạn đã dùng đủ 10 lượt soạn AI hôm nay. Hãy thử lại ngày mai.')
    usage.count++; daily.set(ownerId, usage)
    let generated: Awaited<ReturnType<QuizAi['generate']>>
    // A failed or refused call gives the attempt back; only a finished draft uses the daily quota.
    try { generated = await ai.generate({ source, types: input.types, count: input.count, note: input.note }) } catch (error) { usage.count--; throw error }
    const { questions, dropped } = generated
    const updated = questions.length ? await store.addQuestions(ownerId, req.params.id, questions) : await store.getSet(ownerId, req.params.id)
    res.json({ added: questions.length, requested: input.count, dropped, set: setBody(updated) })
  }))
  router.get('/:id', handle(async (_req, res) => res.json(setBody(res.locals.quizSet as QuizSet))))
  router.patch('/:id', handle(async (req, res, ownerId) => res.json(setBody(await store.updateSet(ownerId, req.params.id, setUpdateSchema.parse(req.body))))))
  router.delete('/:id', handle(async (req, res, ownerId) => {
    await store.deleteSet(ownerId, req.params.id)
    res.json({ ok: true })
  }))
  router.post('/:id/questions', handle(async (req, res, ownerId) => res.status(201).json(questionBody(await store.addQuestion(ownerId, req.params.id, questionInputSchema.parse(req.body))))))
  router.post('/:id/questions/batch', handle(async (req, res, ownerId) => {
    const { questions } = batchInputSchema.parse(req.body)
    res.status(201).json(setBody(await store.addQuestions(ownerId, req.params.id, questions)))
  }))
  router.put('/:id/questions/:questionId', handle(async (req, res, ownerId) => res.json(questionBody(await store.replaceQuestion(ownerId, req.params.id, req.params.questionId, questionInputSchema.parse(req.body))))))
  router.delete('/:id/questions/:questionId', handle(async (req, res, ownerId) => {
    await store.deleteQuestion(ownerId, req.params.id, req.params.questionId)
    res.json({ ok: true })
  }))
  router.put('/:id/order', handle(async (req, res, ownerId) => {
    const { questionIds } = orderInputSchema.parse(req.body)
    res.json(setBody(await store.reorderQuestions(ownerId, req.params.id, questionIds)))
  }))
  router.post('/:id/check', handle(async (req, res) => {
    const { questionId, response } = checkInputSchema.parse(req.body)
    const set = res.locals.quizSet as QuizSet
    const question = set.questions.find(question => question.id === questionId)
    if (!question) throw new HttpError(404, 'Không tìm thấy câu hỏi.')
    res.json({ correct: gradeAnswer(question, response) })
  }))
  router.use((err: unknown, _req: express.Request, _res: express.Response, next: express.NextFunction) => {
    if (err instanceof z.ZodError) return next(new HttpError(400, 'Dữ liệu câu hỏi không hợp lệ.'))
    if (err instanceof HttpError) return next(err)
    if (err instanceof Error && 'status' in err) {
      if (err.status === 413) return next(new HttpError(413, 'Dữ liệu bộ câu hỏi quá lớn.'))
      if (err.status === 400) return next(new HttpError(400, 'Dữ liệu câu hỏi không hợp lệ.'))
    }
    next(err)
  })
  return router
}
