import { describe, expect, it } from 'vitest'
import { actionSchema, createEngine } from './engine'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 8 }, (_, i) => ({
  id: `q${i}`, prompt: `Câu ${i}`, options: [{ id: 'a', text: 'Đà Nẵng' }, { id: 'b', text: 'Huế' }, { id: 'c', text: 'Hà Nội' }],
  correctOptionId: 'a', explanation: 'Lời giải', topic: '', section: '', difficulty: 1, type: '', typeTitle: '',
}))
const host = { kind: 'host' } as const
function fixture(count = 3, bank = questions) {
  const engine = createEngine({ questions: bank, random: () => 0.25 }), state = engine.create(0)
  for (let i = 0; i < count; i++) engine.join(state, { id: `p${i}`, name: `Bạn ${i}` }, 0)
  return { engine, state }
}
type Fixture = ReturnType<typeof fixture>
function start(f: Fixture) { f.engine.act(f.state, host, { type: 'start' }, 0); f.engine.tick(f.state, 3000) }
function advance(f: Fixture) { f.engine.tick(f.state, f.state.deadline!) }
function bluff(f: Fixture, id: string, text: string) {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'bluff', round: f.state.round, text }, f.state.deadline! - 1)
}
function vote(f: Fixture, id: string, cardId: string) {
  f.engine.act(f.state, { kind: 'player', id }, { type: 'vote', round: f.state.round, cardId }, f.state.deadline! - 1)
}
function view(f: Fixture, id = 'p0') { return f.engine.playerView(f.state, id, f.state.deadline! - 1) }
function status(fn: () => void, code: number) { expect(fn).toThrow(expect.objectContaining({ status: code })) }

describe('Thật hay Bịa engine', () => {
  it('requires three players, six eligible questions and host authority', () => {
    const f = fixture(2)
    status(() => f.engine.act(f.state, host, { type: 'start' }, 0), 409)
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'start' }, 0), 403)
    const g = fixture(3, questions.slice(0, 5))
    status(() => g.engine.act(g.state, host, { type: 'start' }, 0), 409)
  })
  it('runs countdown/write/vote/reveal on absolute deadlines without drift', () => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    expect(f.state.deadline).toBe(3000); expect(f.engine.tick(f.state, 2999)).toBe(false)
    advance(f); expect(f.state.phase).toBe('write'); expect(f.state.deadline).toBe(43000)
    advance(f); expect(f.state.phase).toBe('vote'); expect(f.state.deadline).toBe(63000)
    advance(f); expect(f.state.phase).toBe('reveal'); expect(f.state.deadline).toBe(73000)
    advance(f); expect(f.state.round).toBe(2); expect(f.state.deadline).toBe(113000)
  })
  it('closes write and vote early when everyone eligible has submitted', () => {
    const f = fixture(); start(f)
    for (let i = 0; i < 3; i++) bluff(f, `p${i}`, `Bịa ${i}`)
    expect(f.state.phase).toBe('vote')
    const truth = f.state.cards.find(c => c.isTruth)!
    for (let i = 0; i < 3; i++) vote(f, `p${i}`, truth.id)
    expect(f.state.phase).toBe('reveal'); expect(view(f).score).toBe(100)
  })
  it('trims and edits a bluff until write closes', () => {
    const f = fixture(); start(f); bluff(f, 'p0', '  Lần đầu  '); bluff(f, 'p0', 'Lần sau')
    expect(view(f).myBluff).toBe('Lần sau'); advance(f)
    expect(f.engine.hostView(f.state, 43000).cards?.map(c => c.text)).toContain('Lần sau')
    expect(f.engine.hostView(f.state, 43000).cards?.map(c => c.text)).not.toContain('Lần đầu')
  })
  it.each([' ', ' a ', 'x'.repeat(61)])('rejects invalid trimmed length: %j', text => {
    const f = fixture(); start(f)
    expect(actionSchema.safeParse({ type: 'bluff', round: 1, text }).success).toBe(false)
    status(() => bluff(f, 'p0', text), 422)
  })
  it('accepts two and sixty characters after trimming and rejects extra action fields', () => {
    const f = fixture(); start(f); bluff(f, 'p0', ' ab '); bluff(f, 'p0', ` ${'x'.repeat(60)} `)
    expect(view(f).myBluff).toHaveLength(60)
    expect(actionSchema.safeParse({ type: 'start', score: 9 }).success).toBe(false)
  })
  it('blocks inappropriate normalized words without blocking substrings', () => {
    const f = fixture(); start(f)
    status(() => bluff(f, 'p0', 'ĐỒ NGỐC!'), 422)
    status(() => bluff(f, 'p0', 'stupid answer'), 422)
    bluff(f, 'p0', 'Scunthorpe'); expect(view(f).myBluff).toBe('Scunthorpe')
    bluff(f, 'p0', 'Ngọc Hân khôn ngoan'); expect(view(f).myBluff).toBe('Ngọc Hân khôn ngoan')
  })
  it('awards knewIt only once, excludes it from cards and still allows voting', () => {
    const f = fixture(); start(f); bluff(f, 'p0', ' DA   NANG!!! '); bluff(f, 'p0', 'Đà Nẵng')
    expect(view(f)).toMatchObject({ knewIt: true, score: 100 }); advance(f)
    expect(f.state.cards.filter(c => c.isTruth)).toHaveLength(1)
    expect(f.state.cards.every(c => !c.authorIds.includes('p0'))).toBe(true)
    vote(f, 'p0', f.state.cards.find(c => c.isTruth)!.id); advance(f)
    expect(view(f)).toMatchObject({ score: 200, lastResult: { gained: 200, knewIt: true, correctVote: true } })
  })
  it('groups equivalent bluffs and awards each author for every fooled voter', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Sài Gòn'); bluff(f, 'p1', 'SAI  GON!'); advance(f)
    const card = f.state.cards.find(c => !c.isTruth)!
    expect(card.authorIds).toEqual(['p0', 'p1'])
    vote(f, 'p2', card.id); advance(f)
    expect(view(f, 'p0')).toMatchObject({ score: 50, lastResult: { gained: 50, fooledCount: 1 } })
    expect(view(f, 'p1').score).toBe(50)
    expect(f.engine.hostView(f.state, 63000).cards?.find(c => c.id === card.id)).toMatchObject({ fooled: 1, voterIds: ['p2'] })
  })
  it('caps bluffs at five and prioritizes authors not shown in earlier rounds', () => {
    const f = fixture(7); start(f)
    for (let i = 0; i < 7; i++) bluff(f, `p${i}`, `Bịa ${i}`)
    expect(f.state.cards).toHaveLength(6)
    const omitted = f.state.players.filter(p => !f.state.cards.some(c => c.authorIds.includes(p.id))).map(p => p.id)
    advance(f); advance(f)
    for (let i = 0; i < 7; i++) bluff(f, `p${i}`, `Bịa mới ${i}`)
    for (const id of omitted) expect(f.state.cards.some(c => c.authorIds.includes(id))).toBe(true)
    expect(f.state.cards.map(c => c.label)).toEqual(['A', 'B', 'C', 'D', 'E', 'F'])
    expect(new Set(f.state.cards.map(c => c.id)).size).toBe(6)
  })
  it('uses up to two wrong house options when no bluff exists; house votes give no points', () => {
    const f = fixture(); start(f); advance(f)
    expect(f.state.cards).toHaveLength(3)
    expect(f.state.cards.every(c => c.authorIds.length === 0)).toBe(true)
    vote(f, 'p0', f.state.cards.find(c => !c.isTruth)!.id); advance(f)
    expect(f.state.players.every(p => p.score === 0)).toBe(true)
  })
  it('rejects self-votes and unknown cards; players cannot see their own card', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Tự bịa'); advance(f)
    const own = f.state.cards.find(c => c.authorIds.includes('p0'))!
    status(() => vote(f, 'p0', own.id), 409); status(() => vote(f, 'p0', 'missing'), 409)
    expect(view(f).cards?.some(c => c.id === own.id)).toBe(false)
  })
  it('lets players change their vote before the final voter submits', () => {
    const f = fixture(); start(f); advance(f)
    vote(f, 'p0', f.state.cards.find(c => !c.isTruth)!.id)
    vote(f, 'p0', f.state.cards.find(c => c.isTruth)!.id); advance(f)
    expect(view(f).lastResult?.correctVote).toBe(true)
  })
  it('hides only bluffs, clears existing votes, rejects future votes and gives authors no points', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Bịa này'); advance(f)
    const card = f.state.cards.find(c => !c.isTruth)!, truth = f.state.cards.find(c => c.isTruth)!
    vote(f, 'p1', card.id)
    status(() => f.engine.act(f.state, host, { type: 'hide', round: 1, cardId: truth.id }, 43001), 409)
    f.engine.act(f.state, host, { type: 'hide', round: 1, cardId: card.id }, 43001)
    expect(view(f, 'p1').myVote).toBeUndefined(); expect(view(f, 'p1').cards?.some(c => c.id === card.id)).toBe(false)
    status(() => vote(f, 'p2', card.id), 409); advance(f)
    expect(view(f).score).toBe(0)
    expect(f.engine.hostView(f.state, 63000).cards?.find(c => c.id === card.id)).toMatchObject({ hidden: true, fooled: 0 })
  })
  it('sums correct votes and fooled voters and reports authoritative final statistics', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Bịa'); advance(f)
    const fake = f.state.cards.find(c => !c.isTruth)!, truth = f.state.cards.find(c => c.isTruth)!
    vote(f, 'p0', truth.id); vote(f, 'p1', fake.id); vote(f, 'p2', fake.id)
    expect(view(f)).toMatchObject({ score: 200, lastResult: { gained: 200, correctVote: true, fooledCount: 2 } })
    f.engine.act(f.state, host, { type: 'end' }, f.state.deadline! - 1)
    expect(f.engine.hostView(f.state, 0).ranking?.[0]).toEqual({ id: 'p0', rank: 1, score: 200, fooledTotal: 2, correctVotes: 1 })
    expect(view(f).finalRank).toBe(1)
  })
  it.each(['countdown', 'write', 'vote', 'reveal'] as const)('freezes %s and shifts the deadline exactly on resume', phase => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    while (f.state.phase !== phase) advance(f)
    const at = f.state.deadline! - 1000
    f.engine.act(f.state, host, { type: 'pause' }, at)
    expect(f.engine.tick(f.state, 1000000)).toBe(false)
    expect(f.engine.hostView(f.state, 1000000)).toMatchObject({ paused: true, deadline: null, remainingMs: 1000 })
    status(() => bluff(f, 'p0', 'Bịa'), 409)
    f.engine.act(f.state, host, { type: 'resume' }, 1000000)
    expect(f.state.deadline).toBe(1001000)
  })
  it('ends early without settling pending votes or revealing an interrupted write', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Bí mật')
    f.engine.act(f.state, host, { type: 'end' }, 43000 - 1)
    expect(f.engine.phase(f.state)).toBe('finished'); expect(f.state.deadline).toBeNull()
    expect(JSON.stringify(f.engine.hostView(f.state, 0))).not.toContain('Bí mật')
    status(() => f.engine.act(f.state, host, { type: 'end' }, 50000), 409)
    status(() => f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 50000), 409)
  })
  it('allows countdown joins, but defers mid-write and vote joiners until the next write', () => {
    const f = fixture(); f.engine.act(f.state, host, { type: 'start' }, 0)
    f.engine.join(f.state, { id: 'countdown', name: 'Đếm' }, 1000); advance(f)
    bluff(f, 'countdown', 'Bịa sớm')
    f.engine.join(f.state, { id: 'late', name: 'Trễ' }, 4000)
    expect(f.engine.playerView(f.state, 'late', 4000).active).toBe(false)
    status(() => bluff(f, 'late', 'Bịa trễ'), 409); advance(f)
    f.engine.join(f.state, { id: 'later', name: 'Trễ nữa' }, 44000)
    const truth = f.state.cards.find(c => c.isTruth)!
    status(() => vote(f, 'late', truth.id), 409); status(() => vote(f, 'later', truth.id), 409)
    expect(f.engine.hostView(f.state, 44000).voterCount).toBe(4)
    advance(f); advance(f); bluff(f, 'late', 'Bịa mới'); bluff(f, 'later', 'Bịa khác')
    expect(view(f, 'later').myBluff).toBe('Bịa khác')
  })
  it('does not leak other submissions in write or truth/authors/voters in vote', () => {
    const f = fixture(); start(f); bluff(f, 'p0', 'Riêng tư')
    for (const v of [f.engine.hostView(f.state, 4000), view(f, 'p1')]) {
      expect(JSON.stringify(v)).not.toContain('Riêng tư'); expect(v.cards).toBeUndefined()
    }
    advance(f)
    for (const v of [f.engine.hostView(f.state, 43000), view(f, 'p1')]) {
      expect(v.cards!.every(c => Object.keys(c).sort().join(',') === 'hidden,id,label,text')).toBe(true)
      expect(v).not.toHaveProperty('truthText'); expect(v).not.toHaveProperty('explanation')
    }
    advance(f); expect(view(f).truthText).toBe('Đà Nẵng'); expect(view(f).explanation).toBe('Lời giải')
  })
  it('rejects stale rounds, invalid actors and unknown players', () => {
    const f = fixture(); start(f)
    status(() => f.engine.act(f.state, host, { type: 'bluff', round: 1, text: 'Bịa' }, 4000), 403)
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'bluff', round: 2, text: 'Bịa' }, 4000), 409)
    status(() => f.engine.playerView(f.state, 'unknown', 4000), 403)
    advance(f)
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'hide', round: 1, cardId: 'x' }, 44000), 403)
    status(() => f.engine.act(f.state, host, { type: 'hide', round: 2, cardId: 'x' }, 44000), 409)
    status(() => f.engine.act(f.state, { kind: 'player', id: 'p0' }, { type: 'vote', round: 2, cardId: 'x' }, 44000), 409)
  })
  it('finishes after six unique questions and catches up delayed ticks without double scoring', () => {
    const f = fixture(); start(f); const ids = new Set<string>()
    for (let i = 0; i < 6; i++) {
      ids.add(f.state.current!.id); advance(f); advance(f); expect(f.state.phase).toBe('reveal'); advance(f)
    }
    expect(ids.size).toBe(6); expect(f.state.phase).toBe('finished'); expect(f.state.round).toBe(6)
    expect(f.engine.tick(f.state, 999999)).toBe(false)
    const g = fixture(); start(g); g.engine.tick(g.state, 999999)
    expect(g.state.phase).toBe('finished'); expect(g.state.round).toBe(6)
  })
  it('filters templates, combined answers, long truths and duplicate question ids', () => {
    const bad = [
      { ...questions[0], id: 'template', prompt: '{{x}}' },
      { ...questions[0], id: 'option-template', options: [{ id: 'a', text: '{{x}}' }] },
      ...['Tất cả các phương án trên', 'Tất cả các đáp án', 'Cả A và B', 'x'.repeat(61)].map((text, i) => ({ ...questions[0], id: `bad${i}`, options: [{ id: 'a', text }] })),
    ]
    const f = fixture(3, [...bad, ...questions.slice(0, 6), questions[0]]); start(f)
    expect(new Set(f.state.rounds.map(q => q.id)).size).toBe(6)
    expect(f.state.rounds.every(q => /^q/.test(q.id))).toBe(true)
  })
  it('can choose six eligible questions from the real shared bank', () => {
    const f = fixture(3, QUESTIONS); start(f)
    expect(f.state.rounds).toHaveLength(6)
    expect(f.state.rounds.every(q => q.options.find(o => o.id === q.correctOptionId)!.text.length <= 60)).toBe(true)
  })
})
