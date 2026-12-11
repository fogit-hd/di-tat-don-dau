import { describe, expect, it } from 'vitest'
import { gradeAnswer, toPlayerQuestion } from './grade'
import { questionInputSchema } from './types'

const question = (type: string, answer: unknown) => ({ id: 'q1', position: 0, ...questionInputSchema.parse({ type, prompt: 'Câu hỏi', explanation: 'Bí mật', ...(['SINGLE', 'MULTI'].includes(type) ? { options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] } : {}), answer }) })
const single = question('SINGLE', { optionId: 'a' })
const multi = question('MULTI', { optionIds: ['a', 'b'] })
const tf = question('TRUE_FALSE', { value: true })
const text = question('TEXT', { accepted: ['Vịt trắng', 'Đúng'] })
describe('server grading', () => {
  it.each([
    [single, { optionId: 'a' }, true], [single, { optionId: 'b' }, false],
    [tf, { value: true }, true], [tf, { value: false }, false],
    [multi, { optionIds: ['b', 'a'] }, true], [multi, { optionIds: ['a', 'b', 'a'] }, true],
    [multi, { optionIds: ['a'] }, false], [multi, { optionIds: ['a', 'b', 'c'] }, false],
    [text, { text: '  VỊT   TRẮNG.,!?;:  ' }, true], [text, { text: 'Đúng'.normalize('NFD') }, true],
    [text, { text: 'Vit trắng' }, false], [text, { text: 'sai' }, false],
  ])('grades case %#', (q, response, correct) => expect(gradeAnswer(q, response)).toBe(correct))
  it.each([null, undefined, [], 'a', 1, {}, { value: 'true' }, { optionId: 1 }, { optionIds: ['a', 1] }, { text: 5 }])('rejects wrong response shapes %#', response => {
    for (const q of [single, multi, tf, text]) expect(gradeAnswer(q, response)).toBe(false)
  })
  it('exposes only player fields', () => {
    expect(toPlayerQuestion(single)).toEqual({ id: 'q1', type: 'SINGLE', prompt: 'Câu hỏi', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] })
  })
})
