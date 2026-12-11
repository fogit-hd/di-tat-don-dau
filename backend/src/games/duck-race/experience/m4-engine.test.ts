import { describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto', async original => { const crypto = await original<typeof import('node:crypto')>(); return { ...crypto, randomInt: (min: number, max?: number) => max === undefined && min === 200 ? 199 : max === undefined ? crypto.randomInt(min) : crypto.randomInt(min, max) } })
import { createTestExperience, TEST_QUESTIONS, responseFor } from './test-quiz-set'
import { createExperience, joinExperience, startExperience, tickExperience, openQuestion, submitAnswer, snapshotExperience, experienceSnapshotContext, chooseChoice } from './engine'
import { QUESTION_REWARD_RANGES, QUESTION_WRONG_MS, questionDurationMs } from '../experience-contracts'
import type { QuizQuestion, QuizQuestionType } from '../quiz/types'

function setup(type: QuizQuestionType = 'SINGLE', question?: QuizQuestion) {
 const room = createTestExperience(1000)
 if (question) room.quizSet.questions[TEST_QUESTIONS.findIndex(q => q.type === type)] = question
 const p = joinExperience(room, 'Người chơi', 'green', 1000)
 const index = room.quizSet.questions.findIndex(q => q.type === type)
 p.deck = [index, ...p.deck.filter(i => i !== index)]
 startExperience(room, 1000); tickExperience(room, 4000)
 return { room, p, t: room.experienceState.turns[p.id], q: room.quizSet.questions[index] }
}

describe('M4 host questions', () => {
 it.each(['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] as const)('uses %s timing, inclusive reward range and typed grading', type => {
  for (let i = 0; i < 20; i++) {
   const { room, p, q } = setup(type); openQuestion(room, p, 4000)
   const view = snapshotExperience(room, p.id, 4000), [min, max] = QUESTION_REWARD_RANGES[type]
   expect(view.question).toMatchObject({ type, ms: questionDurationMs(q), number: 1 })
   expect(view.experience!.quiz!.reward).toBeGreaterThanOrEqual(min); expect(view.experience!.quiz!.reward).toBeLessThanOrEqual(max)
   submitAnswer(room, p, view.question!.id, responseFor(q), 4000)
   expect(p.correct).toBe(1); expect(p.points).toBe(view.experience!.quiz!.reward)
   expect(p.answer!.correct).toEqual(type === 'SINGLE' ? 'a' : type === 'TRUE_FALSE' ? true : type === 'MULTI' ? ['a', 'c'] : 'hai')
  }
 })
 it.each(['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] as const)('uses %s wrong wait for answers and timeouts', type => {
  for (const timeout of [false, true]) {
   const { room, p, q, t } = setup(type); openQuestion(room, p, 4000)
   const at = timeout ? 4000 + questionDurationMs(q) : 4000
   if (timeout) tickExperience(room, at)
   else submitAnswer(room, p, snapshotExperience(room, p.id, at).question!.id, responseFor(q, false), at)
   expect(t.phase).toBe('wrong'); expect(t.until).toBe(at - 4000 + QUESTION_WRONG_MS[type]); expect(p.correct).toBe(0)
  }
 })
 it('counts a valid response for the wrong question type as wrong', () => {
  const { room, p } = setup('TEXT'); openQuestion(room, p, 4000)
  submitAnswer(room, p, snapshotExperience(room, p.id).question!.id, { value: true }, 4000)
  expect(p.correct).toBe(0); expect(p.answered).toBe(1)
 })
 it('reshuffles exhausted host sets without immediate repeat and keeps counting', () => {
  const questions = TEST_QUESTIONS.slice(0, 5), room = createExperience(1000, { id: 'small', title: 'Bộ nhỏ', questions })
  const p = joinExperience(room, 'Vịt', 'green', 1000); startExperience(room, 1000); tickExperience(room, 4000); openQuestion(room, p, 4000)
  let now = 4000, previous = '', lastNumber = 0
  const round = new Set<string>()
  for (let i = 0; i < 12; i++) {
   const view = snapshotExperience(room, p.id, now), id = view.question!.id.split(':')[0], q = questions.find(q => q.id === id)!
   expect(view.question!.number).toBe(++lastNumber); expect(id).not.toBe(previous)
   if (i < 5) round.add(id)
   previous = id; submitAnswer(room, p, view.question!.id, responseFor(q, false), now)
   now += QUESTION_WRONG_MS[q.type]; tickExperience(room, now)
   expect(snapshotExperience(room, p.id, now).experience!.quiz!.phase).toBe('question')
  }
  expect(round.size).toBe(5); expect(p.cursor).toBe(12)
 })
 it('picks a different preferred host challenge and awards 40 plus a hint', () => {
  const { room, p, q, t } = setup('MULTI'); openQuestion(room, p, 4000)
  submitAnswer(room, p, snapshotExperience(room, p.id).question!.id, responseFor(q), 4000)
  chooseChoice(room, p, 'self', 4000); t.bonusPending = true; tickExperience(room, 9000)
  const view = snapshotExperience(room, p.id, 9000), selected = room.quizSet.questions.find(q => view.question!.id.startsWith(q.id + ':'))!
  expect(['MULTI', 'TEXT']).toContain(selected.type); expect(selected.id).not.toBe(q.id); expect(view.experience!.quiz!.reward).toBe(40)
  const before = p.points; submitAnswer(room, p, view.question!.id, responseFor(selected), 9000)
  expect(p.points - before).toBe(40); expect(t.hint).toBe(true)
 })
 it.each([2, 3, 4, 6])('eliminates the approved number of wrong choices from %i SINGLE options', count => {
  const base = TEST_QUESTIONS[0]; if (base.type !== 'SINGLE') throw new Error('fixture')
  const q: QuizQuestion = { ...base, options: Array.from({ length: count }, (_, i) => ({ id: String.fromCharCode(97 + i), text: String(i) })) }
  const { room, p, t } = setup('SINGLE', q); t.hint = true; openQuestion(room, p, 4000)
  const view = snapshotExperience(room, p.id)
  expect(view.question!.eliminated ?? []).toHaveLength(count === 2 ? 0 : count === 3 ? 1 : 2)
  expect(view.question!.eliminated ?? []).not.toContain('a'); expect(!!t.hint).toBe(count === 2)
 })
 it('keeps the TRUE_FALSE hint card and consumes it on the next eligible question', () => {
  const { room, p, q, t } = setup('TRUE_FALSE'); t.hint = true; openQuestion(room, p, 4000)
  expect(t.hint).toBe(true); expect(snapshotExperience(room, p.id).question!.eliminated).toBeUndefined()
  submitAnswer(room, p, snapshotExperience(room, p.id).question!.id, responseFor(q, false), 4000)
  p.deck[1] = room.quizSet.questions.findIndex(q => q.type === 'TEXT'); tickExperience(room, 18000)
  expect(snapshotExperience(room, p.id).question!.textHint).toBe('h _ _'); expect(t.hint).toBe(false)
 })
 it('carries a two-option SINGLE hint to the next eligible question', () => {
  const base=TEST_QUESTIONS[0];if(base.type!=='SINGLE')throw new Error('fixture')
  const {room,p,t}=setup('SINGLE',{...base,options:base.options.slice(0,2)})
  t.hint=true;openQuestion(room,p,4000);expect(t.hint).toBe(true)
  submitAnswer(room,p,snapshotExperience(room,p.id).question!.id,{optionId:'b'},4000)
  p.deck[1]=room.quizSet.questions.findIndex(q=>q.type==='MULTI');tickExperience(room,14000)
  expect(snapshotExperience(room,p.id).question!.revealed).toBeTruthy();expect(t.hint).toBe(false)
 })
 it('falls back to the host set when no preferred challenge type exists', () => {
  const {room,p,t}=setup();room.quizSet.questions=room.quizSet.questions.filter(q=>q.type==='SINGLE')
  p.deck=room.quizSet.questions.map((_,i)=>i);openQuestion(room,p,4000)
  const first=snapshotExperience(room,p.id).question!.id.split(':')[0]
  submitAnswer(room,p,snapshotExperience(room,p.id).question!.id,{optionId:'b'},4000)
  t.bonusPending=true;tickExperience(room,14000)
  const next=snapshotExperience(room,p.id).question!
  expect(next.type).toBe('SINGLE');expect(next.id.split(':')[0]).not.toBe(first)
  expect(room.quizSet.questions.some(q=>next.id.startsWith(q.id+':'))).toBe(true)
 })
 it('locks a revealed MULTI answer on the server even when omitted by the client', () => {
  const { room, p, q, t } = setup('MULTI'); if (q.type !== 'MULTI') throw new Error('fixture')
  t.hint = true; openQuestion(room, p, 4000); const view = snapshotExperience(room, p.id)
  expect(q.answer.optionIds).toContain(view.question!.revealed); expect(t.hint).toBe(false)
  submitAnswer(room, p, view.question!.id, { optionIds: q.answer.optionIds.filter(id => id !== view.question!.revealed) }, 4000)
  expect(p.correct).toBe(1)
 })
 it('hints TEXT with its first accepted spelling and grades normalized input', () => {
  const base = TEST_QUESTIONS[3]; if (base.type !== 'TEXT') throw new Error('fixture')
  const { room, p, t } = setup('TEXT', { ...base, answer: { accepted: ['rau xanh', 'cây rau'] } }); t.hint = true; openQuestion(room, p, 4000)
  const view = snapshotExperience(room, p.id)
  expect(view.question!.textHint!.replace(/\s/g, '')).toBe('r______')
  expect(view.question!.textHint!.split(' ')).toHaveLength(7)
  submitAnswer(room, p, view.question!.id, { text: '  RAU   XANH! ' }, 4000)
  expect(p.correct).toBe(1); expect(p.answer!.correct).toBe('rau xanh')
 })
 it.each(['SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT'] as const)('exposes no %s answer key in shared or recipient packets before grading', type => {
  const { room, p } = setup(type); openQuestion(room, p, 4000); const context = experienceSnapshotContext(room, 4000)
  for (const packet of [context.shared, context.privatePart(), context.privatePart(p.id), context.privateWire(p.id).data, context.snapshot(p.id)]) {
   const json = JSON.stringify(packet)
   for (const key of ['answer', 'accepted', 'correctOptionId', 'optionIds']) expect(json).not.toContain('"' + key + '"')
  }
 })
})
