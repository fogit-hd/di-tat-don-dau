import { describe, expect, it } from 'vitest'
import { createEngine } from './engine'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 16 }, (_, i) => ({
  id: `q${i}`, prompt: `Câu ${i}`, options: [{ id: 'a', text: 'Đáp án đúng' }, { id: 'b', text: 'Đáp án sai' }],
  correctOptionId: 'a', explanation: 'Giải thích', topic: '', section: '', difficulty: 1, type: '', typeTitle: '',
}))
const host = { kind: 'host' } as const
function fixture(count = 3) {
  const engine = createEngine({ questions, random: () => 0.25 }), state = engine.create(0)
  for (let i = 0; i < count; i++) engine.join(state, { id: `p${i}`, name: `Tên ${i}` }, 0)
  return { engine, state }
}
type Fixture = ReturnType<typeof fixture>
function start(f: Fixture) { f.engine.act(f.state, host, { type: 'start' }, 0); f.engine.tick(f.state, 3000) }
function answer(f: Fixture, id: string, correct = true, remaining = 12000) {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'answer', round: f.state.round, choice: correct ? f.state.current!.truth : !f.state.current!.truth }, f.state.deadline! - remaining)
}
function reveal(f: Fixture) { f.engine.tick(f.state, f.state.deadline!) }
function next(f: Fixture) { f.engine.tick(f.state, f.state.deadline!) }

describe('Đảo Đúng Sai rules', () => {
  it('requires two players, a valid bank and host authority to start', () => {
    const f = fixture(1)
    expect(() => f.engine.act(f.state, host, { type: 'start' }, 0)).toThrow()
    expect(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'start' }, 0)).toThrow()
    const small = createEngine({ questions: questions.slice(0, 2), random: () => 0 })
    const state = small.create(0)
    small.join(state, { id: 'a', name: 'A' }, 0); small.join(state, { id: 'b', name: 'B' }, 0)
    expect(() => small.act(state, host, { type: 'start' }, 0)).toThrow()
  })
  it('runs a 3-second countdown, 12-second question and 6-second reveal with absolute deadlines', () => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    expect(f.state.phase).toBe('countdown'); expect(f.state.deadline).toBe(3000)
    expect(f.engine.tick(f.state, 2999)).toBe(false)
    f.engine.tick(f.state, 3000); expect(f.state.phase).toBe('question'); expect(f.state.deadline).toBe(15000)
    reveal(f); expect(f.state.phase).toBe('reveal'); expect(f.state.deadline).toBe(21000)
    next(f); expect(f.state.round).toBe(2); expect(f.state.deadline).toBe(33000)
  })
  it('scores the final choice, ignores a repeated identical choice and rounds half points down', () => {
    const f = fixture(); start(f)
    answer(f, 'p0', false); answer(f, 'p0', true, 6000); answer(f, 'p0', true, 1000)
    f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 3000)
    answer(f, 'late', true, 6000); answer(f, 'p1', true)
    reveal(f)
    expect(f.engine.playerView(f.state, 'p0', 15000).score).toBe(125)
    expect(f.engine.playerView(f.state, 'late', 15000).score).toBe(62)
    expect(f.engine.playerView(f.state, 'p1', 15000).score).toBe(150)
    expect(f.engine.playerView(f.state, 'p2', 15000).lastResult).toEqual({ correct: false, gained: 0, fell: true, revived: false })
  })
  it('treats no answer as wrong and keeps everyone on the island during sóng hiền', () => {
    const f = fixture(); start(f); answer(f, 'p0', false); reveal(f)
    expect(f.engine.hostView(f.state, 15000).reveal?.calm).toBe(true)
    expect(f.engine.hostView(f.state, 15000).aliveCount).toBe(3)
    expect(f.engine.playerView(f.state, 'p0', 15000).score).toBe(0)
  })
  it('requires consecutive sea answers, revives once, and gives sea points on the revival round', () => {
    const f = fixture(); start(f); answer(f, 'p0'); answer(f, 'p1'); reveal(f)
    expect(f.engine.playerView(f.state, 'p2', 15000).state).toBe('sea')
    next(f); answer(f, 'p0'); answer(f, 'p1'); answer(f, 'p2'); reveal(f)
    expect(f.engine.playerView(f.state, 'p2', 33000).revive.progress).toBe(1)
    next(f); answer(f, 'p0'); answer(f, 'p1'); reveal(f)
    expect(f.engine.playerView(f.state, 'p2', 51000).revive.progress).toBe(0)
    for (let i = 0; i < 2; i++) { next(f); answer(f, 'p0'); answer(f, 'p1'); answer(f, 'p2'); reveal(f) }
    expect(f.engine.playerView(f.state, 'p2', f.state.deadline!).lastResult).toMatchObject({ gained: 75, revived: true })
    expect(f.engine.playerView(f.state, 'p2', f.state.deadline!).revive).toEqual({ progress: 2, used: true })
    next(f); answer(f, 'p0'); answer(f, 'p1'); reveal(f)
    for (let i = 0; i < 2; i++) { next(f); answer(f, 'p0'); answer(f, 'p1'); answer(f, 'p2'); reveal(f) }
    expect(f.engine.playerView(f.state, 'p2', f.state.deadline!).state).toBe('sea')
  })
  it('hides all choices and truth from the host until reveal and isolates private player choices', () => {
    const f = fixture(); start(f); answer(f, 'p0')
    const view = f.engine.hostView(f.state, 3000)
    expect(view.answeredCount).toBe(1); expect(view.reveal).toBeUndefined()
    expect(view.positions.every(p => !('choice' in p) && !('correct' in p))).toBe(true)
    expect(JSON.stringify(view)).not.toContain('truth')
    expect(f.engine.playerView(f.state, 'p1', 3000).choice).toBeUndefined()
    reveal(f); expect(f.engine.hostView(f.state, 15000).positions[0].choice).toBe(f.state.current!.truth)
    expect(f.engine.playerView(f.state, 'p0', 15000).explanation).toBe('Giải thích')
  })
  it('rejects deadline answers, host answers, unknown players and invalid phase controls', () => {
    const f = fixture(); start(f)
    expect(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'answer', round: 1, choice: true }, 15000)).toThrow()
    expect(() => f.engine.act(f.state, host, { type: 'answer', round: 1, choice: true }, 15000)).toThrow()
    expect(() => f.engine.playerView(f.state, 'unknown', 15000)).toThrow()
    expect(() => f.engine.act(f.state, host, { type: 'start' }, 15000)).toThrow()
    expect(() => f.engine.act(f.state, host, { type: 'resume' }, 15000)).toThrow()
  })
  it('freezes deadlines and scoring during pause and resumes with the exact remaining duration', () => {
    const f = fixture(); start(f); answer(f, 'p0', true, 10000)
    f.engine.act(f.state, host, { type: 'pause' }, 6000)
    expect(f.engine.tick(f.state, 60000)).toBe(false)
    expect(f.engine.hostView(f.state, 60000)).toMatchObject({ paused: true, deadline: null, remainingMs: 9000 })
    expect(() => answer(f, 'p1')).toThrow()
    f.engine.act(f.state, host, { type: 'resume' }, 60000)
    expect(f.state.deadline).toBe(69000); reveal(f)
    expect(f.engine.playerView(f.state, 'p0', 69000).score).toBe(141)
  })
  it('ends after twelve unique rounds, uses six true/six false, awards survival once and ranks', () => {
    const f = fixture(); start(f); const ids: string[] = [], truths: boolean[] = []
    for (let i = 0; i < 12; i++) {
      ids.push(f.state.current!.question.id); truths.push(f.state.current!.truth)
      for (const id of ['p0', 'p1', 'p2']) answer(f, id)
      reveal(f); expect(f.state.phase).toBe('reveal'); next(f)
    }
    expect(new Set(ids).size).toBe(12); expect(truths.filter(Boolean)).toHaveLength(6)
    expect(f.state.phase).toBe('finished')
    expect(f.engine.playerView(f.state, 'p0', f.state.deadline ?? 0).score).toBe(2100)
    expect(f.engine.hostView(f.state, 300000).ranking?.[0]).toMatchObject({ id: 'p0', rank: 1, score: 2100 })
    f.engine.tick(f.state, 999999); expect(f.engine.playerView(f.state, 'p0', 999999).score).toBe(2100)
  })
  it('ends early from round three only when exactly one is alive and no sea player has a pending revive', () => {
    const f = fixture(); start(f)
    for (let i = 0; i < 2; i++) { answer(f, 'p0'); reveal(f); next(f) }
    answer(f, 'p0'); answer(f, 'p1'); reveal(f)
    expect(f.state.phase).toBe('reveal'); next(f); expect(f.state.phase).toBe('question')
    answer(f, 'p0'); reveal(f); next(f); expect(f.state.phase).toBe('finished')
    expect(f.state.round).toBe(4)
  })
  it('ends at round three without pending progress and host can end once with survival bonus', () => {
    const f = fixture(); start(f)
    for (let i = 0; i < 3; i++) { answer(f, 'p0'); reveal(f); next(f) }
    expect(f.state.phase).toBe('finished'); expect(f.state.round).toBe(3)
    const g = fixture(); start(g); answer(g, 'p0'); g.engine.act(g.state, host, { type: 'end' }, 4000)
    expect(g.engine.playerView(g.state, 'p0', 4000).score).toBe(300)
    expect(g.engine.hostView(g.state, 4000).positions.every(p => !('choice' in p))).toBe(true)
    expect(() => g.engine.act(g.state, host, { type: 'end' }, 4000)).toThrow()
  })
  it('joins during countdown/question/reveal in the sea without inheriting old round results', () => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 1000)
    expect(f.engine.playerView(f.state, 'late', 1000).state).toBe('sea')
    f.engine.tick(f.state, 3000); answer(f, 'p0'); reveal(f)
    f.engine.join(f.state, { id: 'later', name: 'Trễ nữa' }, 16000)
    expect(f.engine.playerView(f.state, 'later', 16000).lastResult).toBeUndefined()
    expect(f.engine.playerView(f.state, 'later', 16000).revive.used).toBe(false)
  })
  it('breaks score ties by completed island rounds and handles delayed ticks without timer drift', () => {
    const f = fixture(); start(f); answer(f, 'p0'); answer(f, 'p1', true, 1); answer(f, 'p2'); reveal(f)
    f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 15000)
    next(f); answer(f, 'p0'); answer(f, 'p2'); answer(f, 'late', true, 1); reveal(f)
    next(f); answer(f, 'p0'); answer(f, 'p2'); reveal(f)
    next(f); answer(f, 'p0'); answer(f, 'p2'); answer(f, 'late', true, 1); reveal(f)
    f.engine.act(f.state, host, { type: 'end' }, f.state.deadline! - 1)
    const ranking = f.engine.hostView(f.state, 300000).ranking!
    expect(ranking.find(p => p.id === 'p1')).toMatchObject({ score: 100, survivedRounds: 1 })
    expect(ranking.find(p => p.id === 'late')).toMatchObject({ score: 100, survivedRounds: 0 })
    expect(ranking.findIndex(p => p.id === 'p1')).toBeLessThan(ranking.findIndex(p => p.id === 'late'))
    const delayed = fixture(); start(delayed)
    delayed.engine.tick(delayed.state, 300000)
    expect(delayed.state.phase).toBe('finished')
    expect(delayed.state.round).toBe(12)
  })
  it('filters invalid/duplicate questions and validates action bodies', () => {
    const engine = createEngine({ questions: [...questions, questions[0], { ...questions[0], id: 'bad', options: [] }], random: () => 0.9 })
    const state = engine.create(0)
    engine.join(state, { id: 'a', name: 'A' }, 0); engine.join(state, { id: 'b', name: 'B' }, 0)
    engine.act(state, host, { type: 'start' }, 0)
    expect(engine.actionSchema.safeParse({ type: 'answer', choice: 'true' }).success).toBe(false)
    expect(engine.actionSchema.safeParse({ type: 'start', score: 10000 }).success).toBe(false)
  })
  it('rejects delayed answers from an earlier round without overwriting the current choice', () => {
    const f = fixture(); start(f); reveal(f); next(f)
    answer(f, 'p0', true)
    const stale = { type: 'answer' as const, choice: !f.state.current!.truth, round: 1 }
    expect(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, stale, 21001)).toThrow()
    expect(f.engine.playerView(f.state, 'p0', 21001).choice).toBe(f.state.current!.truth)
  })
  it.each(['countdown', 'reveal'] as const)('freezes the %s phase and allows host end while paused', phase => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    if (phase === 'reveal') { f.engine.tick(f.state, 3000); reveal(f) }
    const deadline = f.state.deadline!, at = deadline - 1000
    f.engine.act(f.state, host, { type: 'pause' }, at)
    expect(f.engine.tick(f.state, 999999)).toBe(false)
    expect(f.state.phase).toBe(phase)
    f.engine.act(f.state, host, { type: 'resume' }, 1000000)
    expect(f.state.deadline).toBe(1001000)
    f.engine.act(f.state, host, { type: 'pause' }, 1000001)
    f.engine.act(f.state, host, { type: 'end' }, 1000002)
    expect(f.state.phase).toBe('finished')
    expect(() => f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 1000002)).toThrow()
  })
  it('simulates fifty players including late joins through a complete game without repeating questions', () => {
    const f = fixture(49); start(f)
    f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 3001)
    expect(() => f.engine.join(f.state, { id: 'overflow', name: 'Đầy' }, 3002)).toThrow()
    const ids = new Set<string>()
    for (let i = 0; i < 12; i++) {
      ids.add(f.state.current!.question.id)
      for (let j = 0; j < 49; j++) answer(f, `p${j}`, j < 2 || (j + i) % 3 !== 0, 6000)
      answer(f, 'late', i % 3 !== 0, 6000)
      reveal(f); next(f)
    }
    const view = f.engine.hostView(f.state, 300000)
    expect(view.phase).toBe('finished'); expect(ids.size).toBe(12)
    expect(view.ranking).toHaveLength(50)
    expect(view.ranking!.every(p => Number.isInteger(p.score))).toBe(true)
  })
  it('gives players the truth only after the question closes', () => {
    const f = fixture(); start(f)
    expect(f.engine.playerView(f.state, 'p0', 3000).reveal).toBeUndefined()
    answer(f, 'p0', true); reveal(f)
    const view = f.engine.playerView(f.state, 'p0', f.state.deadline! - 1)
    expect(view.reveal?.truth).toBe(f.state.current!.truth)
    expect(view.reveal?.calm).toBe(false)
  })
  it('never builds statements from template questions or "all of the above" options', () => {
    const bad: QuestionDef[] = [
      { ...questions[0], id: 'tpl', prompt: 'Ngành {{industry}}?' },
      { ...questions[0], id: 'all', options: [...questions[0].options, { id: 'd', text: 'Tất cả các phương án trên' }] },
    ]
    const engine = createEngine({ questions: [...bad, ...questions.slice(0, 12)], random: () => 0.5 }), state = engine.create(0)
    engine.join(state, { id: 'a', name: 'A' }, 0); engine.join(state, { id: 'b', name: 'B' }, 0)
    engine.act(state, host, { type: 'start' }, 0)
    expect(state.rounds.map(r => r.question.id)).not.toContain('tpl')
    expect(state.rounds.map(r => r.question.id)).not.toContain('all')
  })
  it('has at least 12 usable statements in the real shared bank', async () => {
    const { QUESTIONS } = await import('../../shared/questions/bank')
    const engine = createEngine({ questions: QUESTIONS }), state = engine.create(0)
    engine.join(state, { id: 'a', name: 'A' }, 0); engine.join(state, { id: 'b', name: 'B' }, 0)
    engine.act(state, host, { type: 'start' }, 0)
    expect(state.rounds).toHaveLength(12)
    expect(state.rounds.every(r => !/\{\{|tất cả các/i.test(r.shownAnswer + r.question.prompt))).toBe(true)
  })
})
