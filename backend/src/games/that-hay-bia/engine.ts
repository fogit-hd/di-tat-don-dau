import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPhase, PartyPlayer } from '../../shared/party/types'

export type BiaPhase = 'lobby' | 'countdown' | 'write' | 'vote' | 'reveal' | 'finished'
export type RoundResult = { correctVote: boolean; fooledCount: number; gained: number; knewIt: boolean }
export type RankingEntry = { id: string; rank: number; score: number; fooledTotal: number; correctVotes: number }
type Competitor = {
  id: string; score: number; fooledTotal: number; correctVotes: number; shown: boolean
  active: boolean; bluff?: string; knewIt: boolean; vote?: string; result?: RoundResult
}
type Card = { id: string; label: string; text: string; hidden: boolean; isTruth: boolean; authorIds: string[] }
export type CardView = {
  id: string; label: string; text: string; hidden: boolean
  isTruth?: boolean; authorIds?: string[]; voterIds?: string[]; fooled?: number
}
export type ClockView = {
  phase: BiaPhase; round: number; totalRounds: 6; deadline: number | null
  paused: boolean; remainingMs: number | null; prompt?: string
}
type RoundView = { cards?: CardView[]; explanation?: string; truthText?: string }
export type BiaHostView = ClockView & RoundView & {
  submittedCount: number; voterCount: number; votedCount: number
  scores: { id: string; score: number }[]; ranking?: RankingEntry[]
}
export type BiaPlayerView = ClockView & RoundView & {
  /** False for a late joiner until the next write phase opens. */
  active: boolean; myBluff?: string; knewIt?: boolean; myVote?: string; lastResult?: RoundResult
  score: number; rank: number; finalRank?: number
}
export type BiaState = {
  phase: BiaPhase; round: number; deadline: number | null; pausedAt: number | null
  players: Competitor[]; rounds: QuestionDef[]; current?: QuestionDef; cards: Card[]
}
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  z.object({ type: z.literal('hide'), round: z.number().int().min(1).max(6), cardId: z.string().min(1).max(80) }).strict(),
  z.object({ type: z.literal('bluff'), round: z.number().int().min(1).max(6), text: z.string().trim().min(2).max(60) }).strict(),
  z.object({ type: z.literal('vote'), round: z.number().int().min(1).max(6), cardId: z.string().min(1).max(80) }).strict(),
])
export type BiaAction = z.infer<typeof actionSchema>

// Matched with diacritics kept: stripping them would block names like "Ngọc" or words like "khôn".
const BLOCKED_WORDS = new Set(['ngu', 'ngốc', 'đần', 'khốn', 'stupid', 'idiot'])
function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    .replace(/\s+/gu, ' ').trim().replace(/[\p{P}\s]+$/gu, '')
}
function inappropriate(text: string) {
  return text.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).some(word => BLOCKED_WORDS.has(word))
}

export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  const eligible = questions.filter(q => {
    const truth = q.options.find(o => o.id === q.correctOptionId)
    if (seen.has(q.id) || !truth || !truth.text.trim() || truth.text.length > 60 || q.options.length < 2
      || /\{\{/.test(q.prompt) || q.options.some(o => /\{\{|tat ca cac (phuong an|dap an)|ca [a-d] va [a-d]/.test(normalize(o.text)))) return false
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
  function truthText(s: BiaState) { return s.current!.options.find(o => o.id === s.current!.correctOptionId)!.text }
  function rankings(s: BiaState): RankingEntry[] {
    return [...s.players].sort((a, b) => b.score - a.score || b.fooledTotal - a.fooledTotal || b.correctVotes - a.correctVotes)
      .map((p, i) => ({ id: p.id, rank: i + 1, score: p.score, fooledTotal: p.fooledTotal, correctVotes: p.correctVotes }))
  }
  function player(s: BiaState, id: string) {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  function finish(s: BiaState) {
    if (s.phase !== 'reveal') {
      s.current = undefined; s.cards = []
      for (const p of s.players) { delete p.bluff; delete p.vote; delete p.result; p.knewIt = false }
    }
    s.phase = 'finished'; s.deadline = null; s.pausedAt = null
  }
  function openWrite(s: BiaState, at: number) {
    s.round++; s.current = s.rounds[s.round - 1]; s.cards = []; s.phase = 'write'; s.deadline = at + 40000
    for (const p of s.players) {
      p.active = true; p.knewIt = false; delete p.bluff; delete p.vote; delete p.result
    }
  }
  function openVote(s: BiaState, at: number) {
    const groups = new Map<string, { text: string; authorIds: string[]; isTruth: boolean }>()
    for (const p of s.players) if (p.active && p.bluff !== undefined && !p.knewIt) {
      const key = normalize(p.bluff), group = groups.get(key)
      if (group) group.authorIds.push(p.id)
      else groups.set(key, { text: p.bluff, authorIds: [p.id], isTruth: false })
    }
    const unseen = new Set(s.players.filter(p => !p.shown).map(p => p.id))
    const shuffled = shuffle([...groups.values()])
    const selected = [...shuffled.filter(g => g.authorIds.some(id => unseen.has(id))),
      ...shuffled.filter(g => !g.authorIds.some(id => unseen.has(id)))].slice(0, 5)
    for (const card of selected) for (const id of card.authorIds) player(s, id).shown = true
    if (selected.length === 0) {
      const used = new Set([normalize(truthText(s))])
      const wrong = s.current!.options.filter(o => {
        const key = normalize(o.text)
        if (o.id === s.current!.correctOptionId || !key || used.has(key)) return false
        used.add(key); return true
      })
      selected.push(...shuffle(wrong).slice(0, 2).map(o => ({ text: o.text, authorIds: [], isTruth: false })))
    }
    s.cards = shuffle([...selected, { text: truthText(s), authorIds: [], isTruth: true }])
      .map((c, i) => ({ ...c, id: `r${s.round}-${i}`, label: String.fromCharCode(65 + i), hidden: false }))
    s.phase = 'vote'; s.deadline = at + 20000
  }
  function settle(s: BiaState, at: number) {
    for (const p of s.players) if (p.active) {
      const choice = s.cards.find(c => c.id === p.vote && !c.hidden)
      const correctVote = choice?.isTruth === true
      const fooledCount = s.cards.filter(c => !c.isTruth && !c.hidden && c.authorIds.includes(p.id))
        .reduce((count, c) => count + s.players.filter(v => v.active && v.vote === c.id).length, 0)
      const gained = (correctVote ? 100 : 0) + fooledCount * 50
      p.score += gained; p.correctVotes += Number(correctVote); p.fooledTotal += fooledCount
      p.result = { correctVote, fooledCount, gained: gained + (p.knewIt ? 100 : 0), knewIt: p.knewIt }
    }
    s.phase = 'reveal'; s.deadline = at + 10000
  }
  function tick(s: BiaState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openWrite(s, at)
      else if (s.phase === 'write') openVote(s, at)
      else if (s.phase === 'vote') settle(s, at)
      else if (s.phase === 'reveal') { if (s.round === 6) finish(s); else openWrite(s, at) }
      else break
      changed = true
    }
    return changed
  }
  function clock(s: BiaState): ClockView {
    return {
      phase: s.phase, round: s.round, totalRounds: 6, paused: s.pausedAt !== null,
      deadline: s.pausedAt === null ? s.deadline : null,
      remainingMs: s.pausedAt !== null && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt) : null,
      ...(s.current ? { prompt: s.current.prompt } : {}),
    }
  }
  function roundView(s: BiaState, id?: string): RoundView {
    const reveal = s.phase === 'reveal' || s.phase === 'finished'
    if (!s.current || (s.phase !== 'vote' && !reveal)) return {}
    return {
      cards: s.cards.filter(c => reveal || id === undefined || (!c.hidden && !c.authorIds.includes(id))).map(c => {
        const basic = { id: c.id, label: c.label, text: c.text, hidden: c.hidden }
        if (!reveal) return basic
        const voterIds = s.players.filter(p => p.active && !c.hidden && p.vote === c.id).map(p => p.id)
        return { ...basic, isTruth: c.isTruth, authorIds: [...c.authorIds], voterIds, fooled: !c.isTruth && !c.hidden ? voterIds.length : 0 }
      }),
      ...(reveal ? { explanation: s.current.explanation, truthText: truthText(s) } : {}),
    }
  }
  return {
    slug: 'that-hay-bia', codePrefix: 'B', title: 'Thật hay Bịa', minPlayers: 3, maxPlayers: 50, actionSchema,
    create(_now: number): BiaState { return { phase: 'lobby', round: 0, deadline: null, pausedAt: null, players: [], rounds: [], cards: [] } },
    phase(s: BiaState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: BiaState, p: PartyPlayer, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      s.players.push({ id: p.id, score: 0, fooledTotal: 0, correctVotes: 0, shown: false, active: false, knewIt: false })
    },
    act(s: BiaState, actor: PartyActor, action: BiaAction, now: number) {
      tick(s, now)
      if (action.type === 'bluff' || action.type === 'vote') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được gửi đáp án và bỏ phiếu.')
        const p = player(s, actor.id)
        if (s.pausedAt !== null || !p.active || s.phase !== (action.type === 'bluff' ? 'write' : 'vote')) throw new HttpError(409, 'Hiện không thể thực hiện thao tác này.')
        if (action.round !== s.round) throw new HttpError(409, 'Vòng chơi đã thay đổi. Hãy thử lại ở vòng hiện tại.')
        if (action.type === 'bluff') {
          const text = action.text.trim()
          if (text.length < 2 || text.length > 60) throw new HttpError(422, 'Đáp án cần có từ 2 đến 60 ký tự.')
          if (inappropriate(text)) throw new HttpError(422, 'Đáp án chưa phù hợp, thử cách khác nhé')
          p.bluff = text
          if (!p.knewIt && normalize(text) === normalize(truthText(s))) { p.knewIt = true; p.score += 100 }
          if (s.players.filter(p => p.active).every(p => p.bluff !== undefined)) openVote(s, now)
        } else {
          const card = s.cards.find(c => c.id === action.cardId)
          if (!card || card.hidden || card.authorIds.includes(p.id)) throw new HttpError(409, 'Không thể bỏ phiếu cho đáp án này.')
          p.vote = card.id
          if (s.players.filter(p => p.active).every(p => p.vote !== undefined)) settle(s, now)
        }
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 3) throw new HttpError(409, 'Cần ít nhất 3 người để bắt đầu.')
        if (eligible.length < 6) throw new HttpError(409, 'Cần ít nhất 6 câu hỏi hợp lệ, không trùng nhau.')
        s.rounds = shuffle(eligible).slice(0, 6); s.phase = 'countdown'; s.deadline = now + 3000
      } else if (action.type === 'hide') {
        if (s.phase !== 'vote' || s.pausedAt !== null || action.round !== s.round) throw new HttpError(409, 'Hiện không thể ẩn đáp án này.')
        const card = s.cards.find(c => c.id === action.cardId)
        if (!card || card.isTruth || card.authorIds.length === 0) throw new HttpError(409, 'Chỉ có thể ẩn đáp án bịa của người chơi.')
        card.hidden = true
        for (const p of s.players) if (p.vote === card.id) delete p.vote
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
    hostView(s: BiaState, _now: number): BiaHostView {
      return {
        ...clock(s), ...roundView(s), submittedCount: s.players.filter(p => p.active && p.bluff !== undefined).length,
        voterCount: s.players.filter(p => p.active).length, votedCount: s.players.filter(p => p.active && p.vote !== undefined).length,
        scores: s.players.map(p => ({ id: p.id, score: p.score })),
        ...(s.phase === 'finished' ? { ranking: rankings(s) } : {}),
      }
    },
    playerView(s: BiaState, id: string, _now: number): BiaPlayerView {
      const p = player(s, id), rank = rankings(s).find(p => p.id === id)!.rank
      return {
        ...clock(s), ...roundView(s, id), active: p.active, score: p.score, rank,
        ...(p.bluff !== undefined ? { myBluff: p.bluff, knewIt: p.knewIt } : {}),
        ...(p.vote !== undefined ? { myVote: p.vote } : {}),
        ...((s.phase === 'reveal' || s.phase === 'finished') && p.result ? { lastResult: { ...p.result } } : {}),
        ...(s.phase === 'finished' ? { finalRank: rank } : {}),
      }
    },
  } satisfies PartyGame<BiaState, BiaAction>
}

export default createEngine({ questions: QUESTIONS, random: Math.random })
