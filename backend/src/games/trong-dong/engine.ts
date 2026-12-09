import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPhase, PartyJoiner } from '../../shared/party/types'

export const TOTAL_SECTIONS = 6
export const LEAD_SLOTS = 8, PATTERN_SLOTS = 16, TAIL_SLOTS = 2
export const GRACE_MS = 2000, TALLY_MS = 5000, QUESTION_MS = 12000, ANSWER_MS = 4000, COUNTDOWN_MS = 3000
export const PERFECT_MS = 90, GOOD_MS = 180, MATCH_MS = 250, TUNE_MS = 350, MAX_OFFSET_MS = 300
export const SOUL_START = 0.55, SOUL_STEP = 0.05, SOUL_MIN = 0.4, SOUL_MAX = 0.8, RESONANCE_BONUS = 50, STRAY_PENALTY = 20, STRAY_CAP = 200
export const BPM = [84, 96, 100, 108, 120, 132]
/** 16 eighth-note slots per pattern: T = tùng (drum face), C = cắc (rim), . = rest. */
export const PATTERNS: readonly (readonly string[])[] = [
  ['T.T.T.T.T.T.T.T.', 'T...T.T.T...T.T.', 'T.T.T...T.T.T...'],
  ['T.TTT.T.T.TTT.T.', 'TT.TT.T.TT.TT.T.', 'T.T.TTT.T.T.TTT.'],
  ['T.C.T.C.T.C.T.C.', 'T.T.C.C.T.T.C.C.', 'T.C.C.T.T.C.C.T.'],
  ['T.CCT.C.T.CCT.C.', 'TC.CT.C.TC.CT.C.', 'T.TCT.C.T.TCT.C.'],
  ['T..CT..CT..CT.C.', '.T.CT.C..T.CT.C.', 'T..T..C.T..T..C.'],
  ['TCTCT.CCTCTCT.CC', 'TTC.TTC.TCTCTTC.', 'T.CTC.TCT.CTC.TC'],
]
export type Pad = 't' | 'c'
export type Note = { slot: number; pad: Pad }
export type TrongDongPhase = 'lobby' | 'countdown' | 'listen' | 'play' | 'grace' | 'tally' | 'question' | 'answer' | 'finished'
export type SectionResult = { points: number; perfect: number; good: number; miss: number; stray: number; maxCombo: number; notes: number; boosted: boolean; bonus: number }
type Drummer = {
  id: string; name: string; order: number; active: boolean; score: number; perfect: number; best: number
  samples: number[]; offset: number; boost: boolean; tuned: number | null; result: SectionResult | null
  answer: { optionId: string; at: number } | null; answerPoints: number
}
export type TrongDongState = {
  phase: TrongDongPhase; section: number; deadline: number | null; pausedAt: number | null
  startAt: number | null; questionAt: number | null; players: Drummer[]; patterns: string[]; questions: QuestionDef[]
  current?: QuestionDef; resonance: { ratio: number; bonus: boolean; target: number } | null; soulTarget: number
}
const tap = z.tuple([z.number().finite(), z.enum(['t', 'c'])])
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  z.object({ type: z.literal('taps'), kind: z.enum(['tune', 'play']), section: z.number().int(), start: z.number().finite(), taps: z.array(tap).max(40) }).strict(),
  z.object({ type: z.literal('answer'), section: z.number().int(), optionId: z.string().min(1).max(40) }).strict(),
])
export type TrongDongAction = z.infer<typeof actionSchema>

export const slotMs = (section: number) => 30000 / BPM[section - 1]
export const phaseMs = (section: number) => (LEAD_SLOTS + PATTERN_SLOTS + TAIL_SLOTS) * slotMs(section)
export function parsePattern(pattern: string): Note[] {
  return [...pattern].flatMap((ch, slot): Note[] => ch === 'T' ? [{ slot, pad: 't' }] : ch === 'C' ? [{ slot, pad: 'c' }] : [])
}
export const noteTimes = (notes: Note[], start: number, section: number) => notes.map(n => ({ ...n, at: start + (LEAD_SLOTS + n.slot) * slotMs(section) }))
const median = (values: number[]) => { const v = [...values].sort((a, b) => a - b), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2 }

/** Pure judge: greedy nearest-note matching after removing the player's tuned offset. */
export function judge(notes: { at: number; pad: Pad }[], taps: [number, Pad][], offset: number, boosted: boolean) {
  const marks: ('perfect' | 'good' | 'miss' | null)[] = notes.map(() => null)
  let stray = 0
  for (const [t, pad] of [...taps].sort((a, b) => a[0] - b[0])) {
    const at = t - offset
    let best = -1
    for (let i = 0; i < notes.length; i++) if (marks[i] === null && Math.abs(notes[i].at - at) <= MATCH_MS && (best < 0 || Math.abs(notes[i].at - at) < Math.abs(notes[best].at - at))) best = i
    if (best < 0) { stray++; continue }
    const d = Math.abs(notes[best].at - at)
    marks[best] = pad !== notes[best].pad ? 'miss' : d <= PERFECT_MS ? 'perfect' : d <= GOOD_MS ? 'good' : 'miss'
  }
  let combo = 0, maxCombo = 0, beat = 0, perfect = 0, good = 0, miss = 0
  for (const m of marks) {
    if (m === 'perfect' || m === 'good') {
      combo++; maxCombo = Math.max(maxCombo, combo)
      beat += (m === 'perfect' ? 100 : 60) + Math.min(50, 10 * (combo - 1))
      if (m === 'perfect') perfect++; else good++
    } else { combo = 0; miss++ }
  }
  const points = Math.max(0, Math.floor(beat * (boosted ? 1.5 : 1)) - Math.min(STRAY_CAP, STRAY_PENALTY * stray))
  return { points, perfect, good, miss, stray, maxCombo, notes: notes.length, boosted, bonus: 0 } satisfies SectionResult
}
/** Offsets from practice taps: nearest note within ±350 ms, any pad. */
export function tuneSamples(notes: { at: number }[], taps: [number, Pad][]) {
  return taps.flatMap(([t]) => {
    let d = Infinity
    for (const n of notes) if (Math.abs(t - n.at) < Math.abs(d)) d = t - n.at
    return Math.abs(d) <= TUNE_MS ? [d] : []
  })
}

export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  const eligible = questions.filter(q => {
    if (seen.has(q.id) || q.type !== 'mc' || q.prompt.includes('{{') || q.options.length < 2 || q.options.length > 4
      || q.options.some(o => o.text.includes('{{')) || !q.options.some(o => o.id === q.correctOptionId)) return false
    seen.add(q.id); return true
  })
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]
  function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[result[i], result[j]] = [result[j], result[i]] }
    return result
  }
  const member = (s: TrongDongState, id: string) => {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  const notesOf = (s: TrongDongState) => parsePattern(s.patterns[s.section - 1])

  function openListen(s: TrongDongState, at: number) {
    s.section += 1; s.resonance = null; s.current = undefined
    for (const p of s.players) { p.active = true; p.tuned = null; p.result = null; p.answer = null; p.answerPoints = 0 }
    s.phase = 'listen'; s.startAt = at; s.deadline = at + phaseMs(s.section)
  }
  function tally(s: TrongDongState, at: number) {
    const played = s.players.filter(p => p.result)
    // Weighted room accuracy: Chuẩn counts 1, Được counts ½.
    const hits = played.reduce((n, p) => n + p.result!.perfect + p.result!.good / 2, 0), total = played.reduce((n, p) => n + p.result!.notes, 0)
    // The room-wide target adapts: reaching it raises the next one, missing it lowers it.
    const target = s.soulTarget, ratio = total ? hits / total : 0, bonus = played.length > 0 && ratio >= target - 1e-9
    s.soulTarget = Math.round(Math.min(SOUL_MAX, Math.max(SOUL_MIN, target + (bonus ? SOUL_STEP : -SOUL_STEP))) * 100) / 100
    if (bonus) for (const p of played) { p.result!.bonus = RESONANCE_BONUS; p.score += RESONANCE_BONUS }
    for (const p of s.players) p.boost = false
    s.resonance = { ratio, bonus, target }; s.phase = 'tally'; s.deadline = at + TALLY_MS
  }
  function openQuestion(s: TrongDongState, at: number) {
    s.current = s.questions[s.section - 1]; s.phase = 'question'; s.questionAt = at; s.deadline = at + QUESTION_MS
  }
  function reveal(s: TrongDongState, at: number) {
    for (const p of s.players) {
      const correct = p.answer?.optionId === s.current!.correctOptionId
      p.boost = correct
      if (correct) { p.answerPoints = 100 + Math.floor(50 * Math.max(0, QUESTION_MS - (p.answer!.at - s.questionAt!)) / QUESTION_MS); p.score += p.answerPoints }
    }
    s.phase = 'answer'; s.deadline = at + ANSWER_MS
  }
  function finish(s: TrongDongState) { s.phase = 'finished'; s.deadline = null; s.pausedAt = null; s.startAt = null }
  function ranking(s: TrongDongState) {
    return [...s.players].sort((a, b) => b.score - a.score || b.perfect - a.perfect || a.order - b.order).map((p, i) => ({ id: p.id, rank: i + 1 }))
  }
  function tick(s: TrongDongState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openListen(s, at)
      else if (s.phase === 'listen') { s.phase = 'play'; s.startAt = at; s.deadline = at + phaseMs(s.section) }
      else if (s.phase === 'play') { s.phase = 'grace'; s.deadline = at + GRACE_MS }
      else if (s.phase === 'grace') tally(s, at)
      else if (s.phase === 'tally') { if (s.section >= TOTAL_SECTIONS) finish(s); else openQuestion(s, at) }
      else if (s.phase === 'question') reveal(s, at)
      else if (s.phase === 'answer') openListen(s, at)
      else break
      changed = true
    }
    return changed
  }
  const running = (s: TrongDongState) => s.pausedAt === null
  const clock = (s: TrongDongState) => ({ phase: s.phase, section: s.section, totalSections: TOTAL_SECTIONS, paused: !running(s), soulTarget: s.soulTarget,
    deadline: running(s) ? s.deadline : null,
    remainingMs: !running(s) && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt!) : null,
    ...(s.section > 0 ? { bpm: BPM[s.section - 1], twoPads: s.section >= 3 } : {}) })
  /** Pattern is public: everyone hears the drum anyway. */
  const patternView = (s: TrongDongState) => (s.phase === 'listen' || s.phase === 'play') && running(s)
    ? { pattern: { startAt: s.startAt!, slotMs: slotMs(s.section), leadSlots: LEAD_SLOTS, slots: PATTERN_SLOTS, notes: notesOf(s), scored: s.phase === 'play' } } : {}
  const questionView = (s: TrongDongState) => (s.phase === 'question' || s.phase === 'answer') && s.current
    ? { question: { prompt: s.current.prompt, options: s.current.options.map(o => ({ id: o.id, text: o.text })) },
      ...(s.phase === 'answer' ? { correctOptionId: s.current.correctOptionId, explanation: s.current.explanation } : {}) } : {}

  return {
    slug: 'trong-dong', codePrefix: 'T', title: 'Trống Đồng', minPlayers: 3, maxPlayers: 50, actionSchema,
    create(_now: number): TrongDongState {
      return { phase: 'lobby', section: 0, deadline: null, pausedAt: null, startAt: null, questionAt: null, players: [], patterns: [], questions: [], resonance: null, soulTarget: SOUL_START }
    },
    phase(s: TrongDongState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: TrongDongState, p: PartyJoiner, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      s.players.push({ id: p.id, name: p.name, order: s.players.length, active: s.phase === 'lobby', score: 0, perfect: 0, best: 0,
        samples: [], offset: 0, boost: false, tuned: null, result: null, answer: null, answerPoints: 0 })
    },
    act(s: TrongDongState, actor: PartyActor, action: TrongDongAction, now: number) {
      tick(s, now)
      if (action.type === 'taps' || action.type === 'answer') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được gõ trống.')
        const p = member(s, actor.id)
        if (action.section !== s.section) throw new HttpError(409, 'Đoạn trống đã đổi.')
        if (!running(s) || !p.active) throw new HttpError(409, 'Hiện không thể gửi lúc này.')
        if (action.type === 'answer') {
          if (s.phase !== 'question') throw new HttpError(409, 'Câu hỏi đã đóng.')
          if (p.answer) throw new HttpError(409, 'Bạn đã trả lời câu này.')
          if (!s.current!.options.some(o => o.id === action.optionId)) throw new HttpError(422, 'Phương án không hợp lệ.')
          p.answer = { optionId: action.optionId, at: now }
          if (s.players.filter(x => x.active).every(x => x.answer)) reveal(s, now)
          return
        }
        const notes = notesOf(s), len = phaseMs(s.section)
        if (action.taps.length > notes.length + 8) throw new HttpError(422, 'Gõ quá nhiều lần trong một lượt.')
        if (action.kind === 'tune') {
          // Practice taps arrive after listen ends, so they reference the listen start (play start minus one phase).
          const listenStart = s.phase === 'listen' ? s.startAt! : s.startAt! - len
          if (!(s.phase === 'listen' || s.phase === 'play') || action.start !== listenStart) throw new HttpError(409, 'Lượt nghe nhịp đã qua.')
          if (p.tuned === s.section) throw new HttpError(409, 'Bạn đã gửi lượt gõ thử.')
          if (action.taps.some(([t]) => t < listenStart || t > listenStart + len + 300)) throw new HttpError(422, 'Thời điểm gõ không hợp lệ.')
          p.tuned = s.section
          p.samples = [...p.samples, ...tuneSamples(noteTimes(notes, listenStart, s.section), action.taps)].slice(-24)
          if (p.samples.length >= 3) p.offset = Math.max(-MAX_OFFSET_MS, Math.min(MAX_OFFSET_MS, Math.round(median(p.samples))))
          return
        }
        if (!(s.phase === 'play' || s.phase === 'grace')) throw new HttpError(409, 'Lượt gõ đã đóng.')
        const playStart = s.startAt! // play → grace keeps startAt, so late batches still match
        if (action.start !== playStart) throw new HttpError(409, 'Lượt gõ đã đổi. Hãy gõ lại lượt mới.')
        if (p.result) throw new HttpError(409, 'Bạn đã gửi lượt gõ này.')
        if (action.taps.some(([t]) => t < playStart || t > playStart + len + 300)) throw new HttpError(422, 'Thời điểm gõ không hợp lệ.')
        p.result = judge(noteTimes(notes, playStart, s.section), action.taps, p.offset, p.boost)
        p.score += p.result.points; p.perfect += p.result.perfect; p.best = Math.max(p.best, p.result.maxCombo)
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 3) throw new HttpError(409, 'Cần ít nhất 3 người để bắt đầu.')
        if (eligible.length < TOTAL_SECTIONS - 1) throw new HttpError(409, 'Cần ít nhất 5 câu hỏi trắc nghiệm hợp lệ.')
        s.patterns = PATTERNS.map(pick); s.questions = shuffle(eligible).slice(0, TOTAL_SECTIONS - 1)
        for (const p of s.players) p.active = true
        s.phase = 'countdown'; s.deadline = now + COUNTDOWN_MS
      } else if (action.type === 'end') {
        if (s.phase === 'lobby' || s.phase === 'finished') throw new HttpError(409, 'Không có ván đang chạy để kết thúc.')
        finish(s)
      } else if (action.type === 'pause') {
        if (s.phase === 'lobby' || s.phase === 'finished' || s.pausedAt !== null) throw new HttpError(409, 'Không thể tạm dừng lúc này.')
        s.pausedAt = now
      } else {
        if (s.pausedAt === null) throw new HttpError(409, 'Ván chơi chưa tạm dừng.')
        if (s.phase === 'listen' || s.phase === 'play') {
          // A drum take cannot resume mid-bar: restart it from the count-in.
          s.startAt = now; s.deadline = now + phaseMs(s.section)
          if (s.phase === 'listen') for (const p of s.players) if (p.tuned === s.section) p.tuned = null
        } else {
          const shift = now - s.pausedAt
          s.deadline! += shift; if (s.questionAt !== null) s.questionAt += shift
          for (const p of s.players) if (p.answer) p.answer.at += shift
        }
        s.pausedAt = null
      }
    },
    tick,
    hostView(s: TrongDongState, _now: number) {
      const rank = new Map(ranking(s).map(r => [r.id, r.rank])), active = s.players.filter(p => p.active)
      const board = [...s.players].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
      return { ...clock(s), ...patternView(s), ...questionView(s), playerCount: s.players.length,
        leaderboard: board.slice(0, s.phase === 'finished' ? 50 : 10).map(p => ({ id: p.id, name: p.name, score: p.score, perfect: p.perfect, best: p.best, rank: rank.get(p.id)! })),
        ...(s.phase === 'grace' || s.phase === 'tally' ? { submitted: active.filter(p => p.result).length, activeCount: active.length } : {}),
        ...(s.phase === 'tally' ? { resonance: s.resonance, top: s.players.filter(p => p.result).sort((a, b) => b.result!.points - a.result!.points || b.result!.perfect - a.result!.perfect || a.order - b.order)
          .slice(0, 5).map(p => ({ id: p.id, name: p.name, points: p.result!.points, perfect: p.result!.perfect, maxCombo: p.result!.maxCombo, boosted: p.result!.boosted })) } : {}),
        ...(s.phase === 'question' ? { answered: active.filter(p => p.answer).length, activeCount: active.length } : {}),
        ...(s.phase === 'answer' ? { counts: Object.fromEntries(s.current!.options.map(o => [o.id, s.players.filter(p => p.answer?.optionId === o.id).length])) } : {}),
      }
    },
    playerView(s: TrongDongState, id: string, _now: number) {
      const p = member(s, id), rank = ranking(s).find(r => r.id === id)!.rank
      return { ...clock(s), ...patternView(s), ...questionView(s), active: p.active, score: p.score, perfect: p.perfect, best: p.best, rank,
        playerCount: s.players.length, boost: p.boost, offset: p.offset, tuned: p.tuned === s.section, played: p.result !== null,
        ...(s.phase === 'tally' || s.phase === 'question' || s.phase === 'answer' ? { result: p.result, resonance: s.resonance } : {}),
        ...(s.phase === 'question' || s.phase === 'answer' ? { myAnswer: p.answer?.optionId ?? null } : {}),
        ...(s.phase === 'answer' ? { answerPoints: p.answerPoints } : {}),
      }
    },
  } satisfies PartyGame<TrongDongState, TrongDongAction>
}
export default createEngine({ questions: QUESTIONS })
