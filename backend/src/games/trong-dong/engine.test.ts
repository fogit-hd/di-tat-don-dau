import { describe, expect, it } from 'vitest'
import engine, { SOUL_START, actionSchema, ANSWER_MS, BPM, COUNTDOWN_MS, createEngine, GRACE_MS, judge, noteTimes, parsePattern, PATTERNS, phaseMs, QUESTION_MS, RESONANCE_BONUS, slotMs, TALLY_MS, TOTAL_SECTIONS, tuneSamples, type Pad } from './engine'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'

const questions: QuestionDef[] = Array.from({ length: 8 }, (_, i) => ({
  id: `q${i}`, topic: 'cmcn1', section: '', difficulty: 1, type: 'mc', typeTitle: '',
  prompt: `Câu hỏi ${i}`, options: [{ id: 'a', text: 'Đúng' }, { id: 'b', text: 'Sai một' }, { id: 'c', text: 'Sai hai' }, { id: 'd', text: 'Sai ba' }],
  correctOptionId: 'a', explanation: 'Giải thích',
}))
const host = { kind: 'host' } as const
const me = (id: string) => ({ kind: 'player', id }) as const
function fixture(n = 3) {
  const e = createEngine({ questions, random: () => 0 }), state = e.create(0)
  for (let i = 0; i < n; i++) e.join(state, { id: `p${i}`, name: `Bạn ${i}` }, 0)
  e.act(state, host, { type: 'start' }, 0)
  return { e, state }
}
type F = ReturnType<typeof fixture>
const advance = (f: F) => f.e.tick(f.state, f.state.deadline!)
const notes = (f: F) => noteTimes(parsePattern(f.state.patterns[f.state.section - 1]), f.state.startAt!, f.state.section)
const perfectTaps = (f: F, shift = 0): [number, Pad][] => notes(f).map(n => [n.at + shift, n.pad])
function play(f: F, id: string, taps: [number, Pad][]) { f.e.act(f.state, me(id), { type: 'taps', kind: 'play', section: f.state.section, start: f.state.startAt!, taps }, f.state.startAt! + phaseMs(f.state.section)) }
function status(fn: () => void, code = 409) { expect(fn).toThrow(expect.objectContaining({ status: code })) }

describe('Trống Đồng rhythm helpers', () => {
  it('parses 16-slot patterns with both pads and sane density', () => {
    expect(parsePattern('T.C.')).toEqual([{ slot: 0, pad: 't' }, { slot: 2, pad: 'c' }])
    expect(PATTERNS).toHaveLength(TOTAL_SECTIONS)
    PATTERNS.forEach((set, i) => set.forEach(p => {
      expect(p).toHaveLength(16)
      const n = parsePattern(p)
      expect(n.length).toBeGreaterThanOrEqual(6)
      if (i < 2) expect(n.every(x => x.pad === 't')).toBe(true); else expect(n.some(x => x.pad === 'c')).toBe(true)
    }))
    expect(BPM).toEqual([...BPM].sort((a, b) => a - b))
    expect(slotMs(1)).toBeCloseTo(357.14, 1); expect(phaseMs(6)).toBeCloseTo(26 * 30000 / 132, 3)
  })
  it('judges perfect, good, wrong pad, late, stray taps and combo', () => {
    const ns = [0, 400, 800, 1200].map(at => ({ at, pad: 't' as Pad }))
    expect(judge(ns, ns.map(n => [n.at, n.pad]), 0, false)).toMatchObject({ perfect: 4, miss: 0, maxCombo: 4, points: 100 + 110 + 120 + 130 })
    const mixed = judge(ns, [[50, 't'], [550, 't'], [800, 'c'], [1400, 't'], [3000, 't']], 0, false)
    expect(mixed).toMatchObject({ perfect: 1, good: 1, miss: 2, stray: 1, maxCombo: 2 })
    expect(mixed.points).toBe(100 + 70 - 20)
    expect(judge(ns, ns.map(n => [n.at + 150, n.pad]), 150, false).perfect).toBe(4)
    expect(judge(ns, ns.map(n => [n.at, n.pad]), 0, true).points).toBe(Math.floor(460 * 1.5))
    expect(judge(ns, Array.from({ length: 12 }, (_, i) => [5000 + i * 300, 't'] as [number, Pad]), 0, false).points).toBe(0)
  })
  it('tunes from practice taps within ±350 ms', () => {
    expect(tuneSamples([{ at: 0 }, { at: 400 }], [[120, 't'], [530, 'c'], [2000, 't']])).toEqual([120, 130])
  })
  it('validates strict action payloads', () => {
    expect(actionSchema.safeParse({ type: 'taps', kind: 'play', section: 1, start: 0, taps: [[1, 't']] }).success).toBe(true)
    expect(actionSchema.safeParse({ type: 'taps', kind: 'play', section: 1, start: 0, taps: [[1, 'x']] }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'taps', kind: 'play', section: 1, start: 0, taps: Array(41).fill([1, 't']) }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'answer', section: 1, optionId: 'a', points: 9 }).success).toBe(false)
  })
})

describe('Trống Đồng engine', () => {
  it('runs countdown → listen → play → grace → tally → question → answer → next listen', () => {
    const f = fixture()
    expect(f.state.phase).toBe('countdown'); expect(f.state.deadline).toBe(COUNTDOWN_MS)
    advance(f); expect(f.state.phase).toBe('listen'); expect(f.state.section).toBe(1)
    const listen = f.e.playerView(f.state, 'p0', 0) as any
    expect(listen.pattern).toMatchObject({ startAt: COUNTDOWN_MS, leadSlots: 8, slots: 16, scored: false }); expect(listen.bpm).toBe(84)
    advance(f); expect(f.state.phase).toBe('play'); expect((f.e.hostView(f.state, 0) as any).pattern.scored).toBe(true)
    advance(f); expect(f.state.phase).toBe('grace')
    advance(f); expect(f.state.phase).toBe('tally')
    advance(f); expect(f.state.phase).toBe('question'); expect((f.e.playerView(f.state, 'p0', 0) as any).correctOptionId).toBeUndefined()
    advance(f); expect(f.state.phase).toBe('answer')
    advance(f); expect(f.state.phase).toBe('listen'); expect(f.state.section).toBe(2)
  })
  it('scores a perfect take, awards resonance and ranks by score then perfects', () => {
    const f = fixture(); advance(f); advance(f)
    play(f, 'p0', perfectTaps(f)); play(f, 'p1', perfectTaps(f, 120)); play(f, 'p2', perfectTaps(f, -40))
    status(() => play(f, 'p0', perfectTaps(f)))
    const p0 = f.state.players[0]
    expect(p0.result).toMatchObject({ perfect: notes(f).length, miss: 0 })
    expect(f.state.phase).toBe('grace'); advance(f)
    expect(f.state.resonance!.ratio).toBeCloseTo(5 / 6, 5); expect(f.state.resonance).toMatchObject({ bonus: true, target: SOUL_START }); expect(f.state.soulTarget).toBe(0.6)
    expect(p0.result!.bonus).toBe(RESONANCE_BONUS)
    const hv = f.e.hostView(f.state, 0) as any
    expect(hv.top[0].id).toBe('p0'); expect(hv.leaderboard.map((r: any) => r.id)).toEqual(['p0', 'p2', 'p1'])
    const pv = f.e.playerView(f.state, 'p0', 0) as any
    expect(pv.result.points).toBeGreaterThan(0); expect(pv.resonance.bonus).toBe(true); expect(pv.rank).toBe(1)
  })
  it('the room soul target rises after a hit and falls after a miss, within 40–80%', () => {
    const f = fixture(); advance(f); advance(f)
    play(f, 'p0', []); play(f, 'p1', []); advance(f)
    expect(f.state.resonance).toMatchObject({ ratio: 0, bonus: false, target: 0.55 }); expect(f.state.soulTarget).toBe(0.5)
    for (let i = 0; i < 4; i++) advance(f)
    play(f, 'p0', perfectTaps(f)); advance(f)
    expect(f.state.resonance!.bonus).toBe(true); expect(f.state.soulTarget).toBe(0.55)
    expect((f.e.hostView(f.state, 0) as any).soulTarget).toBe(0.55)
  })
  it('accepts play batches during grace but rejects stale starts, wrong sections and floods', () => {
    const f = fixture(); advance(f); advance(f)
    const start = f.state.startAt!, many = Array.from({ length: notes(f).length + 9 }, (_, i): [number, Pad] => [start + i, 't'])
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 1, start, taps: many }, start + 10), 422)
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 1, start: start - 1, taps: [] }, start + 10))
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 2, start, taps: [] }, start + 10))
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 1, start, taps: [[start - 5000, 't']] }, start + 10), 422)
    advance(f); expect(f.state.phase).toBe('grace')
    f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 1, start, taps: perfectTaps(f) }, f.state.deadline! - 100)
    expect(f.state.players[0].result!.perfect).toBeGreaterThan(0)
    advance(f)
    status(() => f.e.act(f.state, me('p1'), { type: 'taps', kind: 'play', section: 1, start, taps: [] }, f.state.deadline!))
    status(() => f.e.act(f.state, host, { type: 'taps', kind: 'play', section: 1, start, taps: [] }, 0), 403)
  })
  it('tunes each phone from practice taps and uses the offset when scoring', () => {
    const f = fixture(); advance(f)
    const listenStart = f.state.startAt!, practice = perfectTaps(f, 200)
    advance(f)
    f.e.act(f.state, me('p0'), { type: 'taps', kind: 'tune', section: 1, start: listenStart, taps: practice }, f.state.startAt! + 500)
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'tune', section: 1, start: listenStart, taps: practice }, f.state.startAt! + 600))
    expect(f.state.players[0].offset).toBe(200); expect((f.e.playerView(f.state, 'p0', 0) as any).tuned).toBe(true)
    play(f, 'p0', perfectTaps(f, 200)); play(f, 'p1', perfectTaps(f, 200))
    expect(f.state.players[0].result!.perfect).toBe(notes(f).length)
    expect(f.state.players[1].result!.perfect).toBe(0)
    const g = fixture(); advance(g); const ls = g.state.startAt!; advance(g)
    g.e.act(g.state, me('p0'), { type: 'taps', kind: 'tune', section: 1, start: ls, taps: [[ls + 10, 't'], [ls + 20, 't'], [ls + 30, 'c']] }, g.state.startAt! + 10)
    expect(g.state.players[0].offset).toBe(0)
  })
  it('answers give speed points and a 1.5× boost for the next section only', () => {
    const f = fixture(); for (let i = 0; i < 5; i++) advance(f)
    expect(f.state.phase).toBe('question')
    const qa = f.state.questionAt!
    f.e.act(f.state, me('p0'), { type: 'answer', section: 1, optionId: 'a' }, qa)
    status(() => f.e.act(f.state, me('p0'), { type: 'answer', section: 1, optionId: 'b' }, qa + 1))
    status(() => f.e.act(f.state, me('p1'), { type: 'answer', section: 1, optionId: 'zz' }, qa + 1), 422)
    f.e.act(f.state, me('p1'), { type: 'answer', section: 1, optionId: 'b' }, qa + 6000)
    f.e.act(f.state, me('p2'), { type: 'answer', section: 1, optionId: 'a' }, qa + QUESTION_MS / 2)
    expect(f.state.phase).toBe('answer'); expect(f.state.deadline).toBe(qa + QUESTION_MS / 2 + ANSWER_MS)
    expect(f.state.players.map(p => p.answerPoints)).toEqual([150, 0, 125])
    const av = f.e.hostView(f.state, 0) as any
    expect(av.counts).toEqual({ a: 2, b: 1, c: 0, d: 0 }); expect(av.correctOptionId).toBe('a')
    expect((f.e.playerView(f.state, 'p0', 0) as any).boost).toBe(true)
    advance(f); advance(f)
    play(f, 'p0', perfectTaps(f)); play(f, 'p1', perfectTaps(f))
    expect(f.state.players[0].result!.boosted).toBe(true)
    expect(f.state.players[0].result!.points).toBe(Math.floor(f.state.players[1].result!.points * 1.5))
    advance(f); expect(f.state.players[0].boost).toBe(false)
  })
  it('pausing mid-take restarts it from the count-in and rejects old batches', () => {
    const f = fixture(); advance(f); advance(f)
    const old = f.state.startAt!
    f.e.act(f.state, host, { type: 'pause' }, old + 2000)
    expect((f.e.playerView(f.state, 'p0', 0) as any).pattern).toBeUndefined()
    f.e.act(f.state, host, { type: 'resume' }, old + 9000)
    expect(f.state.startAt).toBe(old + 9000); expect(f.state.deadline).toBe(old + 9000 + phaseMs(1))
    status(() => f.e.act(f.state, me('p0'), { type: 'taps', kind: 'play', section: 1, start: old, taps: [] }, old + 9500))
    const q = fixture(); for (let i = 0; i < 5; i++) advance(q)
    const end = q.state.deadline!
    q.e.act(q.state, host, { type: 'pause' }, end - 5000); q.e.act(q.state, host, { type: 'resume' }, end - 2000)
    expect(q.state.deadline).toBe(end + 3000)
  })
  it('late joiners wait for the next section; the game ends after six sections', () => {
    const f = fixture(); advance(f)
    f.e.join(f.state, { id: 'late', name: 'Muộn' }, f.state.startAt! + 10)
    expect((f.e.playerView(f.state, 'late', 0) as any).active).toBe(false)
    status(() => f.e.act(f.state, me('late'), { type: 'taps', kind: 'tune', section: 1, start: f.state.startAt!, taps: [] }, f.state.startAt! + 20))
    let guard = 0
    while (f.state.phase !== 'finished' && guard++ < 100) advance(f)
    expect(f.state.section).toBe(TOTAL_SECTIONS); expect(f.state.players.find(p => p.id === 'late')!.active).toBe(true)
    expect((f.e.hostView(f.state, 0) as any).leaderboard).toHaveLength(4)
    status(() => f.e.join(f.state, { id: 'x', name: 'X' }, 0))
    expect(guard).toBe(5 * 6 + 4)
    void GRACE_MS; void TALLY_MS
  })
  it('controls: only the host starts, needs 3 players and enough questions', () => {
    const e = createEngine({ questions: questions.slice(0, 4) }), s = e.create(0)
    for (let i = 0; i < 3; i++) e.join(s, { id: `p${i}`, name: `B${i}` }, 0)
    status(() => e.act(s, me('p0'), { type: 'start' }, 0), 403)
    status(() => e.act(s, host, { type: 'start' }, 0))
    const two = createEngine({ questions }), t = two.create(0)
    two.join(t, { id: 'a', name: 'A' }, 0); two.join(t, { id: 'b', name: 'B' }, 0)
    status(() => two.act(t, host, { type: 'start' }, 0))
    status(() => two.act(t, host, { type: 'end' }, 0))
  })
  it('the real question bank supports a full game', () => {
    const s = engine.create(0)
    for (let i = 0; i < 3; i++) engine.join(s, { id: `p${i}`, name: `B${i}` }, 0)
    engine.act(s, host, { type: 'start' }, 0)
    expect(s.questions).toHaveLength(TOTAL_SECTIONS - 1); expect(QUESTIONS.length).toBeGreaterThan(5)
  })
})
