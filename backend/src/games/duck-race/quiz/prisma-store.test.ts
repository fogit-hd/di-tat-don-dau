import { beforeEach, describe, expect, it, vi } from 'vitest'

const database = vi.hoisted(() => ({
  quizSet: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  quizQuestion: { createMany: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}))
vi.mock('../../../shared/prisma', () => ({ prisma: database }))
import { prismaQuizStore } from './store'
import { questionInputSchema } from './types'

beforeEach(() => { vi.resetAllMocks(); database.$transaction.mockImplementation(async action => action(database)) })

describe('Prisma quiz store without a database connection', () => {
  it('returns distinct summary types in display order and excludes question content', async () => {
    const updatedAt = new Date('2026-12-08T00:00:00Z')
    database.quizSet.findMany.mockResolvedValue([{ id: 'set', title: 'Đủ dạng', description: null, updatedAt, _count: { questions: 5 }, questions: [{ type: 'TEXT' }, { type: 'MULTI' }, { type: 'TEXT' }, { type: 'TRUE_FALSE' }, { type: 'SINGLE' }] }])
    expect(await prismaQuizStore.listSets('owner')).toEqual([{ id: 'set', title: 'Đủ dạng', description: null, updatedAt, questionCount: 5, types: ['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] }])
    expect(database.quizSet.findMany.mock.calls[0][0].where).toEqual({ ownerId: 'owner' })
    expect(database.quizSet.findMany.mock.calls[0][0].select.questions).toEqual({ select: { type: true } })
  })
  it('appends ordered questions and touches the set within the owner transaction', async () => {
    const input = questionInputSchema.parse({ type: 'TRUE_FALSE', prompt: 'Câu mới', answer: { value: true } })
    const row = { id: 'set', title: 'Bộ', description: null, createdAt: new Date(), updatedAt: new Date(), questions: [{ ...input, id: 'old', position: 0, setId: 'set', explanation: null }] }
    database.quizSet.findFirst.mockResolvedValueOnce(row).mockResolvedValueOnce({ ...row, questions: [...row.questions, ...[0, 1].map(index => ({ ...input, id: `new-${index}`, position: index + 1, setId: 'set', explanation: null }))] })
    const result = await prismaQuizStore.addQuestions('owner', 'set', [input, input])
    expect(result.questions.map(question => question.position)).toEqual([0, 1, 2])
    expect(database.$transaction).toHaveBeenCalledTimes(1)
    expect(database.$queryRaw).toHaveBeenCalledTimes(1)
    expect(database.quizSet.findFirst.mock.calls[0][0].where).toEqual({ id: 'set', ownerId: 'owner' })
    expect(database.quizQuestion.createMany.mock.calls[0][0].data).toEqual([1, 2].map(position => ({ ...input, explanation: null, setId: 'set', position })))
    expect(database.quizSet.update.mock.calls[0][0].data.updatedAt).toBeInstanceOf(Date)
    expect(database.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(database.quizQuestion.createMany.mock.invocationCallOrder[0])
  })
  it('does not write any question when a whole batch exceeds the limit or the owner is foreign', async () => {
    const input = questionInputSchema.parse({ type: 'TRUE_FALSE', prompt: 'Câu mới', answer: { value: true } })
    database.quizSet.findFirst.mockResolvedValue({ questions: Array(199).fill(input) })
    await expect(prismaQuizStore.addQuestions('owner', 'set', [input, input])).rejects.toMatchObject({ status: 400 })
    expect(database.quizQuestion.createMany).not.toHaveBeenCalled()
    database.quizSet.findFirst.mockResolvedValue(null)
    await expect(prismaQuizStore.addQuestions('foreign', 'set', [input])).rejects.toMatchObject({ status: 404 })
    expect(database.quizQuestion.createMany).not.toHaveBeenCalled()
  })
})
