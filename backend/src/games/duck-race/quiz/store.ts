import { randomUUID } from 'node:crypto'
import type { Prisma, QuizQuestion as DatabaseQuestion, QuizSet as DatabaseSet } from '@prisma/client'
import { prisma } from '../../../shared/prisma'
import { HttpError } from '../../../shared/http-error'
import { MAX_QUESTIONS_PER_SET, MAX_SETS_PER_HOST, QUIZ_QUESTION_TYPES, questionInputSchema, type QuestionInput, type QuizQuestion, type QuizQuestionType, type QuizSet, type QuizSetSummary, type SetInput, type SetUpdate } from './types'

export interface QuizStore {
  listSets(ownerId: string): Promise<QuizSetSummary[]>
  countSets(ownerId: string): Promise<number>
  getSet(ownerId: string, id: string): Promise<QuizSet>
  createSet(ownerId: string, input: SetInput): Promise<QuizSet>
  updateSet(ownerId: string, id: string, input: SetUpdate): Promise<QuizSet>
  deleteSet(ownerId: string, id: string): Promise<void>
  addQuestion(ownerId: string, id: string, input: QuestionInput): Promise<QuizQuestion>
  addQuestions(ownerId: string, id: string, questions: QuestionInput[]): Promise<QuizSet>
  replaceQuestion(ownerId: string, id: string, questionId: string, input: QuestionInput): Promise<QuizQuestion>
  deleteQuestion(ownerId: string, id: string, questionId: string): Promise<void>
  reorderQuestions(ownerId: string, id: string, questionIds: string[]): Promise<QuizSet>
}

const missingSet = () => new HttpError(404, 'Không tìm thấy bộ câu hỏi.')
const missingQuestion = () => new HttpError(404, 'Không tìm thấy câu hỏi.')
function distinctTypes(questions: { type: QuizQuestionType }[]): QuizQuestionType[] {
  const types = new Set(questions.map(question => question.type))
  return QUIZ_QUESTION_TYPES.filter(type => types.has(type))
}
function checkSetCount(count: number) {
  if (count >= MAX_SETS_PER_HOST) throw new HttpError(409, 'Bạn đã có đủ 50 bộ câu hỏi.')
}
function checkQuestionCount(count: number) {
  if (count > MAX_QUESTIONS_PER_SET) throw new HttpError(400, 'Mỗi bộ có tối đa 200 câu hỏi.')
}
function checkOrder(questions: QuizQuestion[], ids: string[]) {
  const current = new Set(questions.map(q => q.id))
  if (ids.length !== questions.length || new Set(ids).size !== ids.length || ids.some(id => !current.has(id))) {
    throw new HttpError(400, 'Danh sách câu hỏi không khớp.')
  }
}

function fromQuestion(row: DatabaseQuestion): QuizQuestion {
  return {
    ...questionInputSchema.parse({ type: row.type, prompt: row.prompt, explanation: row.explanation ?? undefined, answer: row.answer, ...(['SINGLE', 'MULTI'].includes(row.type) ? { options: row.options } : {}) }),
    id: row.id, position: row.position,
  }
}
function fromSet(row: DatabaseSet & { questions: DatabaseQuestion[] }): QuizSet {
  return { id: row.id, title: row.title, description: row.description, createdAt: row.createdAt, updatedAt: row.updatedAt, questions: row.questions.map(fromQuestion) }
}
const includeQuestions = { questions: { orderBy: { position: 'asc' as const } } }
async function findSet(tx: Prisma.TransactionClient, ownerId: string, id: string) {
  const set = await tx.quizSet.findFirst({ where: { id, ownerId }, include: includeQuestions })
  if (!set) throw missingSet()
  return set
}
function questionData(input: QuestionInput) {
  return { type: input.type, prompt: input.prompt, options: input.options, answer: input.answer, explanation: input.explanation ?? null }
}
async function ownerTransaction<T>(ownerId: string, action: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async tx => {
    // Serialize writes across processes so concurrent requests cannot bypass limits or corrupt positions.
    await tx.$queryRaw`SELECT "id" FROM "HostUser" WHERE "id" = ${ownerId} FOR UPDATE`
    return action(tx)
  })
}
async function touchSet(tx: Prisma.TransactionClient, id: string) {
  await tx.quizSet.update({ where: { id }, data: { updatedAt: new Date() } })
}

export const prismaQuizStore: QuizStore = {
  async listSets(ownerId) {
    const rows = await prisma.quizSet.findMany({ where: { ownerId }, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }], select: { id: true, title: true, description: true, updatedAt: true, questions: { select: { type: true } }, _count: { select: { questions: true } } } })
    return rows.map(({ _count, questions, ...set }) => ({ ...set, questionCount: _count.questions, types: distinctTypes(questions) }))
  },
  countSets: ownerId => prisma.quizSet.count({ where: { ownerId } }),
  async getSet(ownerId, id) { return fromSet(await findSet(prisma, ownerId, id)) },
  createSet(ownerId, input) {
    return ownerTransaction(ownerId, async tx => {
      checkSetCount(await tx.quizSet.count({ where: { ownerId } }))
      checkQuestionCount(input.questions?.length ?? 0)
      const set = await tx.quizSet.create({ data: { ownerId, title: input.title, description: input.description, questions: { create: (input.questions ?? []).map((q, position) => ({ ...questionData(q), position })) } }, include: includeQuestions })
      return fromSet(set)
    })
  },
  updateSet(ownerId, id, input) {
    return ownerTransaction(ownerId, async tx => {
      await findSet(tx, ownerId, id)
      return fromSet(await tx.quizSet.update({ where: { id }, data: { ...input, updatedAt: new Date() }, include: includeQuestions }))
    })
  },
  deleteSet(ownerId, id) {
    return ownerTransaction(ownerId, async tx => {
      await findSet(tx, ownerId, id)
      await tx.quizSet.delete({ where: { id } })
    })
  },
  addQuestion(ownerId, id, input) {
    return ownerTransaction(ownerId, async tx => {
      const set = await findSet(tx, ownerId, id)
      checkQuestionCount(set.questions.length + 1)
      const question = await tx.quizQuestion.create({ data: { ...questionData(input), setId: id, position: set.questions.length } })
      await touchSet(tx, id)
      return fromQuestion(question)
    })
  },
  addQuestions(ownerId, id, questions) {
    return ownerTransaction(ownerId, async tx => {
      const set = await findSet(tx, ownerId, id)
      checkQuestionCount(set.questions.length + questions.length)
      await tx.quizQuestion.createMany({ data: questions.map((input, index) => ({ ...questionData(input), setId: id, position: set.questions.length + index })) })
      await touchSet(tx, id)
      return fromSet(await findSet(tx, ownerId, id))
    })
  },
  replaceQuestion(ownerId, id, questionId, input) {
    return ownerTransaction(ownerId, async tx => {
      const set = await findSet(tx, ownerId, id)
      if (!set.questions.some(q => q.id === questionId)) throw missingQuestion()
      const question = await tx.quizQuestion.update({ where: { id: questionId }, data: questionData(input) })
      await touchSet(tx, id)
      return fromQuestion(question)
    })
  },
  deleteQuestion(ownerId, id, questionId) {
    return ownerTransaction(ownerId, async tx => {
      const set = await findSet(tx, ownerId, id)
      if (!set.questions.some(q => q.id === questionId)) throw missingQuestion()
      await tx.quizQuestion.delete({ where: { id: questionId } })
      const remaining = set.questions.filter(q => q.id !== questionId)
      for (const [position, question] of remaining.entries()) {
        if (question.position !== position) await tx.quizQuestion.update({ where: { id: question.id }, data: { position } })
      }
      await touchSet(tx, id)
    })
  },
  reorderQuestions(ownerId, id, questionIds) {
    return ownerTransaction(ownerId, async tx => {
      const set = await findSet(tx, ownerId, id)
      checkOrder(set.questions.map(fromQuestion), questionIds)
      for (const [position, questionId] of questionIds.entries()) {
        await tx.quizQuestion.update({ where: { id: questionId }, data: { position } })
      }
      await touchSet(tx, id)
      return fromSet(await findSet(tx, ownerId, id))
    })
  },
}

export function memoryQuizStore(): QuizStore {
  const sets = new Map<string, { ownerId: string; set: QuizSet }>()
  function get(ownerId: string, id: string) {
    const entry = sets.get(id)
    if (!entry || entry.ownerId !== ownerId) throw missingSet()
    return entry.set
  }
  function owned(ownerId: string) { return [...sets.values()].filter(entry => entry.ownerId === ownerId).map(entry => entry.set) }
  function touch(set: QuizSet) { set.updatedAt = new Date(Math.max(Date.now(), set.updatedAt.getTime() + 1)) }
  function getQuestion(set: QuizSet, id: string) {
    const question = set.questions.find(q => q.id === id)
    if (!question) throw missingQuestion()
    return question
  }
  return {
    async listSets(ownerId) {
      return structuredClone(owned(ownerId).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || a.id.localeCompare(b.id)).map(set => ({ id: set.id, title: set.title, description: set.description, questionCount: set.questions.length, types: distinctTypes(set.questions), updatedAt: set.updatedAt })))
    },
    async countSets(ownerId) { return owned(ownerId).length },
    async getSet(ownerId, id) { return structuredClone(get(ownerId, id)) },
    async createSet(ownerId, input) {
      checkSetCount(owned(ownerId).length)
      checkQuestionCount(input.questions?.length ?? 0)
      const now = new Date()
      const set: QuizSet = { id: randomUUID(), title: input.title, description: input.description ?? null, createdAt: now, updatedAt: now, questions: (input.questions ?? []).map((q, position) => ({ ...structuredClone(q), id: randomUUID(), position })) }
      sets.set(set.id, { ownerId, set })
      return structuredClone(set)
    },
    async updateSet(ownerId, id, input) {
      const set = get(ownerId, id)
      if (input.title !== undefined) set.title = input.title
      if (input.description !== undefined) set.description = input.description
      touch(set)
      return structuredClone(set)
    },
    async deleteSet(ownerId, id) { get(ownerId, id); sets.delete(id) },
    async addQuestion(ownerId, id, input) {
      const set = get(ownerId, id)
      checkQuestionCount(set.questions.length + 1)
      const question = { ...structuredClone(input), id: randomUUID(), position: set.questions.length }
      set.questions.push(question); touch(set)
      return structuredClone(question)
    },
    async addQuestions(ownerId, id, questions) {
      const set = get(ownerId, id)
      checkQuestionCount(set.questions.length + questions.length)
      const appended = questions.map((input, index) => ({ ...structuredClone(input), id: randomUUID(), position: set.questions.length + index }))
      set.questions.push(...appended); touch(set)
      return structuredClone(set)
    },
    async replaceQuestion(ownerId, id, questionId, input) {
      const set = get(ownerId, id), old = getQuestion(set, questionId)
      const question = { ...structuredClone(input), id: questionId, position: old.position }
      set.questions[old.position] = question; touch(set)
      return structuredClone(question)
    },
    async deleteQuestion(ownerId, id, questionId) {
      const set = get(ownerId, id)
      getQuestion(set, questionId)
      set.questions = set.questions.filter(q => q.id !== questionId).map((q, position) => ({ ...q, position }))
      touch(set)
    },
    async reorderQuestions(ownerId, id, questionIds) {
      const set = get(ownerId, id)
      checkOrder(set.questions, questionIds)
      const byId = new Map(set.questions.map(q => [q.id, q]))
      set.questions = questionIds.map((id, position) => ({ ...byId.get(id)!, position }))
      touch(set)
      return structuredClone(set)
    },
  }
}
