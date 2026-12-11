import { describe, expect, it } from 'vitest'
import { questionInputSchema, setInputSchema } from './types'

const single = { type: 'SINGLE', prompt: ' Chọn một ', options: [{ text: ' Một ' }, { text: 'Hai' }], answer: { optionId: 'a' } }
describe('quiz inputs', () => {
  it('assigns option ids and trims content', () => {
    expect(questionInputSchema.parse(single)).toMatchObject({ prompt: 'Chọn một', options: [{ id: 'a', text: 'Một' }, { id: 'b', text: 'Hai' }] })
  })
  it.each([
    single,
    { ...single, type: 'MULTI', answer: { optionIds: ['a', 'b'] } },
    { type: 'TRUE_FALSE', prompt: 'Đúng?', answer: { value: false } },
    { type: 'TEXT', prompt: 'Tên?', answer: { accepted: [' Vịt '] } },
  ])('accepts valid $type questions', input => {
    const q = questionInputSchema.parse(input)
    if (q.type === 'TEXT' || q.type === 'TRUE_FALSE') expect(q.options).toEqual([])
  })
  it.each([
    { ...single, answer: { optionId: 'z' } },
    { ...single, type: 'MULTI', answer: { optionIds: [] } },
    { ...single, type: 'MULTI', answer: { optionIds: ['a', 'a'] } },
    { ...single, type: 'MULTI', answer: { optionIds: ['z'] } },
    { ...single, options: [{ id: 'a', text: 'A' }, { id: 'a', text: 'B' }] },
    { ...single, options: Array.from({ length: 7 }, () => ({ text: 'A' })) },
    { ...single, options: [{ id: 'INVALID', text: 'A' }, { text: 'B' }] },
    { ...single, prompt: 'x'.repeat(501) },
    { ...single, prompt: '   ' },
    { ...single, options: [{ text: ' ' }, { text: 'B' }] },
    { type: 'TEXT', prompt: 'Tên?', answer: { accepted: [] } },
    { type: 'TEXT', prompt: 'Tên?', answer: { accepted: [' '] } },
    { type: 'TEXT', prompt: 'Tên?', answer: { accepted: ['x'.repeat(101)] } },
    { type: 'TRUE_FALSE', prompt: 'Đúng?', options: [], answer: { value: true } },
  ])('rejects invalid question %#', input => expect(questionInputSchema.safeParse(input).success).toBe(false))
  it('avoids generated id collisions with explicit ids', () => {
    const q = questionInputSchema.parse({ ...single, options: [{ text: 'A' }, { id: 'a', text: 'B' }] })
    expect(new Set(q.options.map(o => o.id)).size).toBe(2)
  })
  it('validates set metadata and the question limit', () => {
    expect(setInputSchema.parse({ title: ' Bộ mới ' })).toEqual({ title: 'Bộ mới' })
    for (const input of [{ title: '' }, { title: 'x'.repeat(121) }, { title: 'A', description: 'x'.repeat(501) }, { title: 'A', questions: Array(201).fill(single) }]) {
      expect(setInputSchema.safeParse(input).success).toBe(false)
    }
  })
})
