import { test } from 'node:test'
import assert from 'node:assert/strict'
import { questionPayload, validateQuestion, newQuestion } from './types.ts'

test('new local drafts cannot save until the prompt, options and answer are valid', () => {
  const question = newQuestion()
  assert.ok(question.id.startsWith('draft-'))
  assert.ok(validateQuestion(question))
  question.prompt = 'Chọn một câu đúng'
  question.options.forEach((option, index) => { option.text = `Lựa chọn ${index + 1}` })
  assert.match(validateQuestion(question), /đáp án/)
  question.answer.optionId = 'b'
  assert.equal(validateQuestion(question), null)
  question.options[0].text = 'x'.repeat(201)
  assert.match(validateQuestion(question), /200/)
})

test('payload strips server/editor metadata and no-option types obey strict API schemas', () => {
  const q = { id: 'local', position: 8, type: 'TEXT', prompt: ' Tên? ', explanation: null, options: [], answer: { accepted: [' Hà Nội '] } }
  assert.deepEqual(questionPayload(q), { type: 'TEXT', prompt: 'Tên?', answer: { accepted: ['Hà Nội'] } })
  assert.deepEqual(questionPayload({ ...q, type: 'TRUE_FALSE', answer: { value: false } }), { type: 'TRUE_FALSE', prompt: 'Tên?', answer: { value: false } })
})

test('multi requires distinct existing option IDs and text keeps Vietnamese bounded alternatives', () => {
  const question = { type: 'MULTI', prompt: 'Chọn', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], answer: { optionIds: ['a', 'b'] } }
  assert.equal(validateQuestion(question), null)
  for (const optionIds of [[], ['a', 'a'], ['c']]) assert.ok(validateQuestion({ ...question, answer: { optionIds } }))
  for (const accepted of [[], [' '], ['x'.repeat(101)], Array(11).fill('x')]) assert.ok(validateQuestion({ type: 'TEXT', prompt: 'Tên', answer: { accepted } }))
  assert.equal(validateQuestion({ type: 'TEXT', prompt: 'Tên', answer: { accepted: ['Hà Nội', 'hà nội'] } }), null)
})
