import { describe, expect, it } from 'vitest'
import engine, { actionSchema, createEngine, MAX_BID, TOPIC_LABELS } from './engine'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 8 }, (_, i) => ({
  id: `q${i}`, topic: 'cmcn1', section: '', difficulty: 1, type: 'mc', typeTitle: '',
  prompt: `Câu ${i}`, options: [{ id: 'a', text: 'Đúng' }, { id: 'b', text: 'Sai' }], correctOptionId: 'a', explanation: 'Giải thích',
}))
const host = { kind: 'host' } as const
function fixture(n = 3, bank = questions) {
  const engine = createEngine({ questions: bank, random: () => 0.999 }), state = engine.create(0)
  for (let i = 0; i < n; i++) engine.join(state, { id: `p${i}`, name: `Bạn ${i}` }, 0)
  return { engine, state }
}
type Fixture = ReturnType<typeof fixture>
function advance(f: Fixture) { f.engine.tick(f.state, f.state.deadline!) }
function start(f: Fixture) { f.engine.act(f.state, host, { type: 'start' }, 0); advance(f); advance(f) }
function bid(f: Fixture, id = 'p0', amount = 100, now = f.state.deadline! - 100) {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'bid', round: f.state.round, amount }, now)
}
function answer(f: Fixture, id = 'p0', optionId = 'a') {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'answer', round: f.state.round, optionId }, f.state.deadline! - 100)
}
function view(f: Fixture, id = 'p0') { return f.engine.playerView(f.state, id, 0) }
function status(fn: () => void, code = 409) { expect(fn).toThrow(expect.objectContaining({ status: code })) }
function purchased(bank = questions) { const f = fixture(3, bank); start(f); bid(f); advance(f); return f }

describe('Phiên Chợ engine', () => {
  it('defines identity and strict schemas', () => {
    expect(engine).toMatchObject({ slug: 'phien-cho', codePrefix: 'P', title: 'Phiên Chợ Tri Thức', minPlayers: 3, maxPlayers: 50 })
    for (const action of [{ type: 'start', wallet: 9 }, { type: 'bid', round: 1, amount: 10, extra: true }, { type: 'answer', round: 1, optionId: 'a', correct: true }]) expect(actionSchema.safeParse(action).success).toBe(false)
  })
  it('requires three players and six distinct questions', () => {
    for (const f of [fixture(2), fixture(3, questions.slice(0, 5))]) status(() => f.engine.act(f.state, host, { type: 'start' }, 0))
  })
  it('uses exact deadlines and catches up through six complete rounds', () => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    expect(f.engine.tick(f.state, 2999)).toBe(false); advance(f)
    expect(f.state).toMatchObject({ phase: 'show', round: 1, deadline: 7000 }); advance(f)
    expect(f.state.deadline).toBe(22000); advance(f); expect(f.state.deadline).toBe(37000)
    advance(f); expect(f.state).toMatchObject({ phase: 'settle', deadline: 45000 })
    f.engine.tick(f.state, 254999); expect(f.state.phase).toBe('settle')
    f.engine.tick(f.state, 255000); expect(f.state).toMatchObject({ phase: 'finished', round: 6, deadline: null })
    expect(f.engine.tick(f.state, 999999)).toBe(false)
  })
  it('ends bidding early only after every active bid', () => {
    const f = fixture(); start(f); bid(f); bid(f, 'p1', 0); expect(f.state.phase).toBe('bid'); bid(f, 'p2', 0); expect(f.state.phase).toBe('question')
  })
  it('ends questions early only after every active answer', () => {
    const f = purchased(); answer(f); answer(f, 'p1'); expect(f.state.phase).toBe('question'); answer(f, 'p2'); expect(f.state.phase).toBe('settle')
  })
  it.each([-10, 1001, 15, 1.5])('rejects invalid bid %s with 422', amount => { const f = fixture(); start(f); status(() => bid(f, 'p0', amount), 422) })
  it('rejects wrong phases, stale rounds and invalid options', () => {
    const f = fixture(); start(f); status(() => answer(f));
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'bid', round: 2, amount: 10 }, 8000))
    advance(f); status(() => bid(f)); status(() => answer(f, 'p0', 'missing'), 422)
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'answer', round: 2, optionId: 'a' }, 23000))
  })
  it('updates the tie time on each bid change', () => {
    const f = fixture(); start(f); bid(f, 'p0', 100, 8000); bid(f, 'p1', 100, 9000); bid(f, 'p0', 100, 10000); advance(f)
    expect(f.state.buyers).toEqual([{ id: 'p1', amount: 100 }])
  })
  it.each([[3, 1], [4, 2], [10, 4], [50, 17]])('allocates slots for %s players', (n, slots) => {
    const f = fixture(n); start(f); expect(f.engine.hostView(f.state, 0).slots).toBe(slots)
    for (let i = 0; i < n; i++) bid(f, `p${i}`, 10)
    expect(f.state.buyers).toHaveLength(slots)
  })
  it('breaks identical price and time ties by join order', () => {
    const f = fixture(); start(f); bid(f, 'p1'); bid(f, 'p0'); advance(f); expect(f.state.buyers[0].id).toBe('p0')
  })
  it('caps every bid at MAX_BID and exposes the cap', () => {
    const f = fixture(); start(f); expect(view(f).maxBid).toBe(MAX_BID); bid(f, 'p0', MAX_BID); status(() => bid(f, 'p0', MAX_BID + 10), 422)
    f.state.players[1].wallet = 120; expect(view(f, 'p1').maxBid).toBe(120)
  })
  it('gives equal bids to the poorer trader before the earlier one', () => {
    const f = fixture(); start(f); f.state.players[0].wallet = 3000; bid(f, 'p0', 500, 8000); bid(f, 'p1', 500, 9000); advance(f)
    expect(f.state.buyers).toEqual([{ id: 'p1', amount: 500 }])
  })
  it('sorts buyers by descending price and records cutoff', () => {
    const f = fixture(4); start(f); bid(f, 'p0', 100); bid(f, 'p1', 300); bid(f, 'p2', 200); advance(f)
    expect(f.state.buyers).toEqual([{ id: 'p1', amount: 300 }, { id: 'p2', amount: 200 }]); expect(f.state.cutoff).toBe(200)
  })
  it('never buys with zero or missing bids', () => {
    const f = fixture(); start(f); bid(f, 'p0', 0); advance(f); expect(f.state.buyers).toEqual([]); expect(f.state.cutoff).toBeNull()
  })
  it('charges only at bid close', () => {
    const f = fixture(); start(f); bid(f); expect(view(f).wallet).toBe(1000); advance(f); expect(view(f)).toMatchObject({ wallet: 900, bought: true, paid: 100 })
  })
  it.each([[1, 40], [2, 130]])('rounds difficulty %s payout down to tens', (difficulty, delta) => {
    const f = fixture(3, questions.map(q => ({ ...q, difficulty }))); start(f); bid(f, 'p0', 90); advance(f); answer(f); advance(f)
    expect(view(f)).toMatchObject({ wallet: 1000 + delta, lastResult: { bought: true, amount: 90, correct: true, delta } })
    expect(f.state.players[0]).toMatchObject({ correct: 1, bestProfit: delta })
  })
  it.each(['wrong', 'absent'])('loses stake for %s answer', mode => {
    const f = purchased(); if (mode === 'wrong') answer(f, 'p0', 'b'); advance(f)
    expect(view(f)).toMatchObject({ wallet: 900, lastResult: { correct: false, delta: -100 } })
  })
  it('gives a correct non-buyer 50', () => { const f = purchased(); answer(f, 'p1'); advance(f); expect(view(f, 'p1')).toMatchObject({ wallet: 1050, lastResult: { bought: false, amount: 0, correct: true, delta: 50 } }) })
  it('permits all-in without negative wallets and subsidizes next show', () => {
    const f = fixture(); start(f); f.state.players[0].wallet = 500; bid(f, 'p0', 500); advance(f); expect(view(f).wallet).toBe(0); advance(f)
    expect(view(f).wallet).toBe(0); advance(f); expect(view(f)).toMatchObject({ wallet: 100, subsidy: true, round: 2 })
    advance(f); status(() => bid(f, 'p0', 110), 422)
  })
  it('only subsidizes wallets below 100 and clears round fields', () => {
    const f = purchased(); answer(f); advance(f); f.state.players[0].wallet = 100; advance(f)
    expect(view(f).subsidy).not.toBe(true)
    for (const key of ['myBid', 'myAnswer', 'lastResult', 'paid', 'correctOptionId']) expect(view(f)).not.toHaveProperty(key)
  })
  it('locks the first answer', () => { const f = purchased(); answer(f); status(() => answer(f, 'p0', 'b')); expect(view(f).myAnswer).toBe('a') })
  it('defers late joiners until next show without delaying early close', () => {
    const f = fixture(); start(f); f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 8000)
    expect(view(f, 'late')).toMatchObject({ wallet: 1000, active: false }); status(() => bid(f, 'late'))
    for (let i = 0; i < 3; i++) bid(f, `p${i}`, 0)
    for (let i = 0; i < 3; i++) answer(f, `p${i}`)
    advance(f); expect(view(f, 'late').active).toBe(true)
  })
  it.each(['countdown', 'show', 'bid', 'question', 'settle'] as const)('pauses and resumes %s', phase => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0); while (f.state.phase !== phase) advance(f)
    f.engine.act(f.state, host, { type: 'pause' }, f.state.deadline! - 1000)
    expect(f.engine.tick(f.state, 999999)).toBe(false); expect(f.engine.hostView(f.state, 0)).toMatchObject({ paused: true, deadline: null, remainingMs: 1000 })
    if (phase === 'bid') status(() => bid(f))
    f.engine.act(f.state, host, { type: 'resume' }, 999999); expect(f.state.deadline).toBe(1000999)
  })
  it('refunds unsettled payments and discards bids on end', () => {
    const f = purchased(); answer(f); f.engine.act(f.state, host, { type: 'end' }, f.state.deadline! - 1)
    expect(view(f)).toMatchObject({ wallet: 1000, phase: 'finished', finalRank: 1 }); expect(f.state.buyers).toEqual([])
    for (const key of ['myBid', 'myAnswer', 'paid', 'correctOptionId', 'lastResult']) expect(view(f)).not.toHaveProperty(key)
  })
  it('does not refund settled rounds on end', () => { const f = purchased(); advance(f); f.engine.act(f.state, host, { type: 'end' }, f.state.deadline! - 1); expect(view(f).wallet).toBe(900) })
  it('ranks by wallet, profit, correct and join order', () => {
    const f = fixture(5); start(f)
    f.state.players[4].wallet = 1100; f.state.players[3].bestProfit = 50; f.state.players[2].correct = 1
    f.engine.act(f.state, host, { type: 'end' }, 8000)
    expect(f.engine.hostView(f.state, 0).ranking!.map(p => p.id)).toEqual(['p4', 'p3', 'p2', 'p0', 'p1'])
  })
  it('hides all public bids during bid and all correctness during question', () => {
    const f = fixture(); start(f); bid(f)
    for (const v of [f.engine.hostView(f.state, 0), view(f, 'p1')]) {
      for (const key of ['buyers', 'amount', 'myBid', 'cutoff', 'question', 'paid', 'results']) expect(v).not.toHaveProperty(key)
      expect(JSON.stringify(v)).not.toContain('amount')
    }
    expect(view(f).myBid).toBe(100); advance(f); answer(f)
    for (const v of [f.engine.hostView(f.state, 0), view(f)]) {
      for (const key of ['correctOptionId', 'explanation', 'correct', 'lastResult', 'results']) expect(v).not.toHaveProperty(key)
      expect(v.question!.options).toEqual(questions[0].options)
    }
    advance(f); expect(f.engine.hostView(f.state, 0)).toMatchObject({ correctOptionId: 'a', explanation: 'Giải thích', results: expect.any(Array) })
  })
  it('exports topic labels and supplies fallback and multipliers', () => {
    expect(Object.keys(TOPIC_LABELS)).toHaveLength(15); expect(TOPIC_LABELS.cmcn1).toBe('Cách mạng công nghiệp lần thứ nhất')
    for (const difficulty of [1, 2, 3]) {
      const f = fixture(3, questions.map(q => ({ ...q, topic: 'unknown', difficulty }))); start(f)
      expect(view(f).lot).toEqual({ topic: 'unknown', topicLabel: 'Kiến thức tổng hợp', difficulty: difficulty >= 2 ? 'Khó' : 'Dễ', multiplier: difficulty >= 2 ? 2.5 : 1.5 })
    }
  })
  it('filters non-mc, templates, invalid answers, short options and duplicate ids', () => {
    const bad = [{ ...questions[0], id: 'x', type: 'tf' }, { ...questions[0], id: 'y', prompt: '{{x}}' }, { ...questions[0], id: 'z', options: [{ id: 'a', text: '{{x}}' }, { id: 'b', text: 'b' }] }, { ...questions[0], id: 'w', correctOptionId: 'missing' }, { ...questions[0], id: 'v', options: [] }]
    const f = fixture(3, [...bad, ...questions, questions[0]]); start(f)
    expect(new Set(f.state.rounds.map(q => q.id)).size).toBe(6); expect(f.state.rounds.every(q => q.id.startsWith('q'))).toBe(true)
  })
  it('selects six distinct questions from the real bank', () => { const f = fixture(3, QUESTIONS); start(f); expect(f.state.rounds).toHaveLength(6); expect(new Set(f.state.rounds.map(q => q.id)).size).toBe(6) })
  it('enforces actors, capacity, duplicate joins and finished state', () => {
    const f = fixture(50); start(f)
    f.engine.join(f.state, { id: 'p0', name: 'Lặp' }, 8000); expect(f.state.players).toHaveLength(50)
    status(() => f.engine.join(f.state, { id: 'extra', name: 'Thêm' }, 8000))
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'end' }, 8000), 403)
    status(() => f.engine.act(f.state, host, { type: 'bid', round: 1, amount: 10 }, 8000), 403)
    status(() => f.engine.playerView(f.state, 'unknown', 0), 403)
    f.engine.act(f.state, host, { type: 'end' }, 8000)
    status(() => f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 8000)); status(() => f.engine.act(f.state, host, { type: 'end' }, 8000))
  })
})
