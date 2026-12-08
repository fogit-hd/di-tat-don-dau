import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPlayer, PartyPhase } from '../../shared/party/types'

export type DaoPhase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'finished'
export type IslandState = 'island' | 'sea'
export type RoundResult = { correct: boolean; gained: number; fell: boolean; revived: boolean }
export type RankingEntry = { id: string; rank: number; score: number; survivedRounds: number }
export type Statement = { prompt: string; shownAnswer: string }
export type Reveal = { truth: boolean; correctAnswerText: string; explanation: string; calm: boolean }
export type DaoClockView = {
  phase: DaoPhase; round: number; totalRounds: 12; deadline: number | null
  paused: boolean; remainingMs: number | null; statement?: Statement
}
export type DaoHostView = DaoClockView & {
  answeredCount: number; aliveCount: number; seaCount: number
  positions: { id: string; state: IslandState; choice?: boolean; correct?: boolean; justFell?: boolean; justRevived?: boolean; score: number }[]
  reveal?: Reveal; ranking?: RankingEntry[]
}
export type DaoPlayerView = DaoClockView & {
  choice?: boolean; state: IslandState; revive: { progress: number; used: boolean }
  score: number; rank: number; lastResult?: RoundResult; explanation?: string; reveal?: Reveal; finalRank?: number
}
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  z.object({ type: z.literal('answer'), round: z.number().int().min(1).max(12), choice: z.boolean() }).strict(),
])
export type DaoAction = z.infer<typeof actionSchema>
type Competitor = {
  id: string; state: IslandState; score: number; survivedRounds: number
  reviveProgress: number; reviveUsed: boolean; choice?: boolean; remainingAtChoice?: number; result?: RoundResult
}
type Round = { question: QuestionDef; truth: boolean; shownAnswer: string }
export type DaoState = {
  phase: DaoPhase; round: number; deadline: number | null; pausedAt: number | null
  players: Competitor[]; rounds: Round[]; current?: Round; reveal?: Reveal
}

export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  // A statement shows ONE option, so skip template questions and "all of the above" style options.
  const unfit = (q: QuestionDef) => /\{\{/.test(q.prompt) || q.options.some(o => /\{\{|tất cả các (phương án|đáp án)|cả [a-d] và [a-d]/i.test(o.text))
  const eligible = questions.filter(q => {
    if (seen.has(q.id) || unfit(q) || q.options.length < 2 || !q.options.some(o => o.id === q.correctOptionId) || !q.options.some(o => o.id !== q.correctOptionId)) return false
    seen.add(q.id); return true
  })
  function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  function rankings(s: DaoState): RankingEntry[] {
    return [...s.players].sort((a, b) => b.score - a.score || b.survivedRounds - a.survivedRounds)
      .map((p, index) => ({ id: p.id, rank: index + 1, score: p.score, survivedRounds: p.survivedRounds }))
  }
  function finish(s: DaoState) {
    if (s.phase === 'finished') return
    for (const p of s.players) if (p.state === 'island') p.score += 300
    // An interrupted question has no settled choices or truth to show.
    if (s.phase !== 'reveal') { s.current = undefined; s.reveal = undefined; for (const p of s.players) { delete p.choice; delete p.result } }
    s.phase = 'finished'; s.deadline = null; s.pausedAt = null
  }
  function openQuestion(s: DaoState, at: number) {
    s.round++; s.current = s.rounds[s.round - 1]; s.phase = 'question'; s.deadline = at + 12000; s.reveal = undefined
    for (const p of s.players) { delete p.choice; delete p.remainingAtChoice; delete p.result }
  }
  function settle(s: DaoState, at: number) {
    const current = s.current!, alive = s.players.filter(p => p.state === 'island')
    const calm = alive.length > 0 && alive.every(p => p.choice !== current.truth)
    for (const p of s.players) {
      const correct = p.choice === current.truth, wasSea = p.state === 'sea'
      const base = correct ? 100 + Math.floor(50 * (p.remainingAtChoice ?? 0) / 12000) : 0
      const gained = wasSea ? Math.floor(base / 2) : base
      const fell = !wasSea && !correct && !calm
      let revived = false
      if (wasSea && !p.reviveUsed) {
        p.reviveProgress = correct ? p.reviveProgress + 1 : 0
        if (p.reviveProgress === 2) { p.state = 'island'; p.reviveUsed = true; revived = true }
      }
      if (fell) { p.state = 'sea'; p.reviveProgress = 0 }
      if (p.state === 'island') p.survivedRounds++
      p.score += gained; p.result = { correct, gained, fell, revived }
    }
    s.reveal = { truth: current.truth, correctAnswerText: current.question.options.find(o => o.id === current.question.correctOptionId)!.text, explanation: current.question.explanation, calm }
    s.phase = 'reveal'; s.deadline = at + 6000
  }
  function tick(s: DaoState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openQuestion(s, at)
      else if (s.phase === 'question') settle(s, at)
      else if (s.phase === 'reveal') {
        const early = s.round >= 3 && s.players.filter(p => p.state === 'island').length === 1
          && !s.players.some(p => p.state === 'sea' && !p.reviveUsed && p.reviveProgress === 1)
        if (s.round >= 12 || early) finish(s)
        else openQuestion(s, at)
      } else break
      changed = true
    }
    return changed
  }
  function player(s: DaoState, id: string) {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  function clock(s: DaoState): DaoClockView {
    return {
      phase: s.phase, round: s.round, totalRounds: 12, paused: s.pausedAt !== null,
      deadline: s.pausedAt === null ? s.deadline : null,
      remainingMs: s.pausedAt !== null && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt) : null,
      ...(s.current ? { statement: { prompt: s.current.question.prompt, shownAnswer: s.current.shownAnswer } } : {}),
    }
  }
  return {
    slug: 'dao-dung-sai', codePrefix: 'S', title: 'Đảo Đúng Sai', minPlayers: 2, maxPlayers: 50, actionSchema,
    create(_now: number): DaoState { return { phase: 'lobby', round: 0, deadline: null, pausedAt: null, players: [], rounds: [] } },
    phase(s: DaoState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: DaoState, p: PartyPlayer, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      s.players.push({ id: p.id, state: s.phase === 'lobby' ? 'island' : 'sea', score: 0, survivedRounds: 0, reviveProgress: 0, reviveUsed: false })
    },
    act(s: DaoState, actor: PartyActor, action: DaoAction, now: number) {
      tick(s, now)
      if (action.type === 'answer') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được trả lời.')
        const p = player(s, actor.id)
        if (s.phase !== 'question' || s.pausedAt !== null) throw new HttpError(409, 'Hiện không thể trả lời câu hỏi.')
        if (action.round !== s.round) throw new HttpError(409, 'Câu hỏi đã thay đổi. Hãy trả lời vòng hiện tại.')
        if (p.choice !== action.choice) { p.choice = action.choice; p.remainingAtChoice = Math.max(0, Math.min(12000, s.deadline! - now)) }
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 2) throw new HttpError(409, 'Cần ít nhất 2 người để bắt đầu.')
        if (eligible.length < 12) throw new HttpError(409, 'Cần ít nhất 12 câu hỏi hợp lệ, không trùng nhau.')
        const truths = shuffle(Array.from({ length: 12 }, (_, i) => i < 6))
        s.rounds = shuffle(eligible).slice(0, 12).map((question, i) => {
          const truth = truths[i], wrong = question.options.filter(o => o.id !== question.correctOptionId)
          return { question, truth, shownAnswer: truth ? question.options.find(o => o.id === question.correctOptionId)!.text : wrong[Math.floor(random() * wrong.length)].text }
        })
        s.phase = 'countdown'; s.deadline = now + 3000
      } else if (action.type === 'end') {
        if (s.phase === 'lobby' || s.phase === 'finished') throw new HttpError(409, 'Không có ván đang chạy để kết thúc.')
        finish(s)
      } else if (action.type === 'pause') {
        if (s.phase === 'lobby' || s.phase === 'finished' || s.pausedAt !== null) throw new HttpError(409, 'Không thể tạm dừng lúc này.')
        s.pausedAt = now
      } else {
        if (s.pausedAt === null) throw new HttpError(409, 'Ván chơi chưa tạm dừng.')
        s.deadline! += now - s.pausedAt; s.pausedAt = null
      }
    },
    tick,
    hostView(s: DaoState, _now: number): DaoHostView {
      const show = s.phase === 'reveal' || s.phase === 'finished', aliveCount = s.players.filter(p => p.state === 'island').length
      return {
        ...clock(s), answeredCount: s.players.filter(p => p.choice !== undefined).length, aliveCount, seaCount: s.players.length - aliveCount,
        positions: s.players.map(p => ({ id: p.id, state: p.state, score: p.score,
          ...(show && p.choice !== undefined ? { choice: p.choice } : {}),
          ...(s.phase === 'reveal' && p.result ? { correct: p.result.correct, justFell: p.result.fell, justRevived: p.result.revived } : {}),
        })),
        ...(show && s.reveal ? { reveal: { ...s.reveal } } : {}),
        ...(s.phase === 'finished' ? { ranking: rankings(s) } : {}),
      }
    },
    playerView(s: DaoState, id: string, _now: number): DaoPlayerView {
      const p = player(s, id), rank = rankings(s).find(p => p.id === id)!.rank
      return {
        ...clock(s), ...(p.choice !== undefined ? { choice: p.choice } : {}), state: p.state,
        revive: { progress: p.reviveProgress, used: p.reviveUsed }, score: p.score, rank,
        ...(s.phase === 'reveal' && p.result ? { lastResult: { ...p.result }, explanation: s.reveal!.explanation } : {}),
        ...(s.phase === 'reveal' && s.reveal ? { reveal: { ...s.reveal } } : {}),
        ...(s.phase === 'finished' ? { finalRank: rank } : {}),
      }
    },
  } satisfies PartyGame<DaoState, DaoAction>
}

export default createEngine({ questions: QUESTIONS, random: Math.random })
