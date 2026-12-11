import assert from 'node:assert/strict'
import { test } from 'node:test'
import { correctAnswerLabel, toggleMultiOption } from '../experience/race-answers.ts'

test('revealed multi option stays chosen while other options toggle', () => {
  assert.deepEqual(toggleMultiOption(['b'], 'a', 'b'), ['b', 'a'])
  assert.deepEqual(toggleMultiOption(['b', 'a'], 'b', 'b'), ['b', 'a'])
  assert.deepEqual(toggleMultiOption(['b', 'a'], 'a', 'b'), ['b'])
})

test('correct answer labels cover every question type and six option labels', () => {
  const options = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id, text: `Lựa chọn ${id}` }))
  assert.equal(correctAnswerLabel('f', { type: 'SINGLE', options }), 'F. Lựa chọn f')
  assert.equal(correctAnswerLabel(['b', 'f'], { type: 'MULTI', options }), 'B. Lựa chọn b; F. Lựa chọn f')
  assert.equal(correctAnswerLabel(false, { type: 'TRUE_FALSE', options: [] }), 'Sai')
  assert.equal(correctAnswerLabel(true), 'Đúng')
  assert.equal(correctAnswerLabel('Hà Nội', { type: 'TEXT', options: [] }), 'Hà Nội')
})
