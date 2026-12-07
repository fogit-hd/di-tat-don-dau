import express from 'express'
import { z } from 'zod'
import { requireHostUser } from '../../../shared/auth'
import { HttpError } from '../../../shared/http-error'
import { gradeAnswer } from './grade'
import { prismaQuizStore, type QuizStore } from './store'
import { batchInputSchema, checkInputSchema, orderInputSchema, questionInputSchema, setInputSchema, setUpdateSchema, type QuizQuestion, type QuizSet } from './types'

function questionBody(question: QuizQuestion) {
  return { id: question.id, position: question.position, type: question.type, prompt: question.prompt, options: question.options, answer: question.answer, explanation: question.explanation ?? null }
}
function setBody(set: QuizSet) { return { ...set, questions: set.questions.map(questionBody) } }

export function createQuizRouter(store: QuizStore = prismaQuizStore) {
  const router = express.Router()
  router.use((req, res, next) => {
    Promise.resolve().then(() => requireHostUser(req.header('x-host-session') || '')).then(user => {
      res.locals.quizOwnerId = user.id
      next()
    }).catch(next)
  })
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
    if (err instanceof Error && 'status' in err) {
      if (err.status === 413) return next(new HttpError(413, 'Dữ liệu bộ câu hỏi quá lớn.'))
      if (err.status === 400) return next(new HttpError(400, 'Dữ liệu câu hỏi không hợp lệ.'))
    }
    next(err)
  })
  return router
}
