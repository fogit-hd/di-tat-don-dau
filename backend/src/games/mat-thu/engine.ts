import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPhase, PartyPlayer } from '../../shared/party/types'

export const TOTAL_ROUNDS = 8
export const BRIEF_MS = 3000, SOLVE_MS = 40000, REVEAL_MS = 7000, BACKUP_AFTER_REMAINING_MS = 20000
export const GOLDEN_BONUS = 30
export const SYMBOLS = ['sun', 'moon', 'star', 'flower'] as const
export const COLORS = ['red', 'green', 'yellow', 'purple'] as const
export const BIRDS = ['Chào Mào', 'Sơn Ca', 'Họa Mi', 'Bói Cá', 'Chích Chòe', 'Vàng Anh', 'Sáo Sậu', 'Chim Sẻ', 'Bồ Câu', 'Cò Trắng', 'Hải Âu', 'Diệc Xám', 'Khướu', 'Cu Gáy']
export type Symbol = typeof SYMBOLS[number]
export type Color = typeof COLORS[number]
export type Cipher = 'plain' | 'reversed' | 'swapped'
export type MatThuPhase = 'lobby' | 'countdown' | 'brief' | 'solve' | 'reveal' | 'finished'
export const cipherFor = (round: number): Cipher => round >= 7 ? 'swapped' : round >= 4 ? 'reversed' : 'plain'

type Member = { id: string; name: string; active: boolean; teamId: string | null; order: number }
type Attempt = { key: string; at: number; correct: boolean; points: number; golden: boolean }
type Puzzle = {
  readerId: string; keyholderId: string
  holders: { id: string; optionIds: string[] }[]
  symbolOf: Record<string, Symbol>; colorOf: Record<Symbol, Color>; keys: string[]
  backup: boolean; attempt?: Attempt
}
type Team = { id: string; name: string; memberIds: string[]; score: number; opened: number; golden: number; solveMs: number; puzzle?: Puzzle }
export type MatThuState = {
  phase: MatThuPhase; round: number; deadline: number | null; pausedAt: number | null; solveStartedAt: number | null
  players: Member[]; teams: Team[]; rounds: QuestionDef[]; current?: QuestionDef; goldenTeamId: string | null
}
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  z.object({ type: z.literal('unlock'), round: z.number().int(), key: z.string().min(1).max(20) }).strict(),
  z.object({ type: z.literal('backup'), round: z.number().int() }).strict(),
])
export type MatThuAction = z.infer<typeof actionSchema>

/** Teams of four where possible; every team keeps 3–5 members. */
export function teamSizes(n: number): number[] {
  if (n < 3) return n > 0 ? [n] : []
  let t = Math.max(1, Math.round(n / 4))
  while (Math.ceil(n / t) > 5) t++
  while (t > 1 && Math.floor(n / t) < 3) t--
  return Array.from({ length: t }, (_, i) => Math.floor(n / t) + (i < n % t ? 1 : 0))
}
export function reverseWords(text: string) { return text.trim().split(/\s+/).reverse().join(' ') }
/** Option shares per holder: 2 holders 2/2, 3 holders 2/1/1, 4 holders 1 each. */
export function shares(holders: number): number[] { return holders <= 1 ? [4] : holders === 2 ? [2, 2] : holders === 3 ? [2, 1, 1] : [1, 1, 1, 1] }

export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  const eligible = questions.filter(q => {
    if (seen.has(q.id) || q.type !== 'mc' || q.prompt.includes('{{') || q.options.length !== 4
      || q.options.some(o => o.text.includes('{{')) || !q.options.some(o => o.id === q.correctOptionId)) return false
    seen.add(q.id); return true
  })
  function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[result[i], result[j]] = [result[j], result[i]] }
    return result
  }
  const member = (s: MatThuState, id: string) => {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  const teamOf = (s: MatThuState, id: string) => s.teams.find(t => t.memberIds.includes(id))
  const activeTeams = (s: MatThuState) => s.teams.filter(t => t.puzzle)

  function formTeams(s: MatThuState) {
    const pool = shuffle(s.players)
    let at = 0
    s.teams = teamSizes(pool.length).map((size, i) => {
      const ids = pool.slice(at, at += size).map(p => p.id)
      return { id: `t${i + 1}`, name: BIRDS[i % BIRDS.length], memberIds: ids, score: 0, opened: 0, golden: 0, solveMs: 0 }
    })
    for (const p of s.players) { p.teamId = teamOf(s, p.id)!.id; p.active = true }
  }
  /** Late joiners fill the smallest team below 5; a full room forms a new team once 3 are waiting. */
  function seatLateJoiners(s: MatThuState) {
    for (const p of s.players.filter(p => !p.teamId)) {
      const open = [...s.teams].sort((a, b) => a.memberIds.length - b.memberIds.length).find(t => t.memberIds.length < 5)
      if (open) { open.memberIds.push(p.id); p.teamId = open.id }
    }
    const waiting = s.players.filter(p => !p.teamId)
    while (waiting.length >= 3) {
      const ids = waiting.splice(0, Math.min(4, waiting.length === 5 ? 5 : 4)).map(p => p.id), i = s.teams.length
      s.teams.push({ id: `t${i + 1}`, name: BIRDS[i % BIRDS.length], memberIds: ids, score: 0, opened: 0, golden: 0, solveMs: 0 })
      for (const id of ids) member(s, id).teamId = `t${i + 1}`
    }
    for (const p of s.players) p.active = p.teamId !== null
  }
  function buildPuzzle(team: Team, q: QuestionDef, round: number): Puzzle {
    const ids = team.memberIds, k = ids.length, r = round - 1
    const readerId = ids[r % k], holders = Array.from({ length: k - 1 }, (_, i) => ids[(r + 1 + i) % k])
    const symbols = shuffle(SYMBOLS), colors = shuffle(COLORS), options = shuffle(q.options.map(o => o.id))
    const symbolOf = Object.fromEntries(options.map((id, i) => [id, symbols[i]])) as Record<string, Symbol>
    const colorOf = Object.fromEntries(SYMBOLS.map((sym, i) => [sym, colors[i]])) as Record<Symbol, Color>
    let at = 0
    const parts = shares(holders.length).map((n, i) => ({ id: holders[i % holders.length], optionIds: options.slice(at, at += n) }))
    const keys = cipherFor(round) === 'swapped' ? shuffle(COLORS) : shuffle(SYMBOLS)
    return { readerId, keyholderId: holders[0] ?? readerId, holders: parts, symbolOf, colorOf, keys, backup: false }
  }
  function correctKey(s: MatThuState, puzzle: Puzzle) {
    const symbol = puzzle.symbolOf[s.current!.correctOptionId]
    return cipherFor(s.round) === 'swapped' ? puzzle.colorOf[symbol] : symbol
  }
  function openBrief(s: MatThuState, at: number) {
    s.round += 1; s.current = s.rounds[s.round - 1]; s.goldenTeamId = null
    seatLateJoiners(s)
    for (const t of s.teams) t.puzzle = t.memberIds.length >= 2 ? buildPuzzle(t, s.current, s.round) : undefined
    s.phase = 'brief'; s.deadline = at + BRIEF_MS; s.solveStartedAt = null
  }
  function reveal(s: MatThuState, at: number) {
    s.phase = 'reveal'; s.deadline = at + REVEAL_MS
    for (const t of activeTeams(s)) {
      const a = t.puzzle!.attempt
      if (a?.correct) { t.score += a.points; t.opened += 1; t.solveMs += a.at - s.solveStartedAt!; if (a.golden) t.golden += 1 }
    }
  }
  function finish(s: MatThuState) { s.phase = 'finished'; s.deadline = null; s.pausedAt = null }
  function ranking(s: MatThuState) {
    return s.teams.map((t, order) => ({ t, order }))
      .sort((a, b) => b.t.score - a.t.score || b.t.opened - a.t.opened || a.t.solveMs - b.t.solveMs || a.order - b.order)
      .map(({ t }, i) => ({ id: t.id, rank: i + 1 }))
  }
  function tick(s: MatThuState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openBrief(s, at)
      else if (s.phase === 'brief') { s.phase = 'solve'; s.solveStartedAt = at; s.deadline = at + SOLVE_MS }
      else if (s.phase === 'solve') reveal(s, at)
      else if (s.phase === 'reveal') { if (s.round >= TOTAL_ROUNDS) finish(s); else openBrief(s, at) }
      else break
      changed = true
    }
    return changed
  }
  const clock = (s: MatThuState) => ({ phase: s.phase, round: s.round, totalRounds: TOTAL_ROUNDS, paused: s.pausedAt !== null,
    deadline: s.pausedAt === null ? s.deadline : null,
    remainingMs: s.pausedAt !== null && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt) : null,
    ...(s.round > 0 ? { cipher: cipherFor(s.round) } : {}) })
  const remaining = (s: MatThuState, now: number) => s.deadline === null ? 0 : Math.max(0, s.deadline - (s.pausedAt ?? now))
  const revealView = (s: MatThuState) => s.phase === 'reveal' && s.current ? {
    question: { prompt: s.current.prompt, options: s.current.options.map(o => ({ id: o.id, text: o.text })) },
    correctOptionId: s.current.correctOptionId, explanation: s.current.explanation,
  } : {}
  const option = (s: MatThuState, id: string) => s.current!.options.find(o => o.id === id)!

  return {
    slug: 'mat-thu', codePrefix: 'M', title: 'Mật Thư', minPlayers: 3, maxPlayers: 50, actionSchema,
    create(_now: number): MatThuState {
      return { phase: 'lobby', round: 0, deadline: null, pausedAt: null, solveStartedAt: null, players: [], teams: [], rounds: [], goldenTeamId: null }
    },
    phase(s: MatThuState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: MatThuState, p: PartyPlayer, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      s.players.push({ id: p.id, name: p.name, active: false, teamId: null, order: s.players.length })
    },
    act(s: MatThuState, actor: PartyActor, action: MatThuAction, now: number) {
      tick(s, now)
      if (action.type === 'unlock' || action.type === 'backup') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được mở rương.')
        const p = member(s, actor.id), team = teamOf(s, p.id), puzzle = team?.puzzle
        if (action.round !== s.round) throw new HttpError(409, 'Mật thư đã đổi. Hãy thử lại ở mật thư hiện tại.')
        if (s.pausedAt !== null || s.phase !== 'solve' || !p.active || !puzzle) throw new HttpError(409, 'Hiện không thể mở rương.')
        if (puzzle.keyholderId !== p.id) throw new HttpError(403, 'Chỉ người giữ khoá của đội được thao tác.')
        if (puzzle.attempt) throw new HttpError(409, 'Đội bạn đã mở rương ở mật thư này.')
        if (action.type === 'backup') {
          if (remaining(s, now) > BACKUP_AFTER_REMAINING_MS) throw new HttpError(409, 'Mảnh dự phòng mở khi còn 20 giây.')
          puzzle.backup = true
          return
        }
        if (!puzzle.keys.includes(action.key)) throw new HttpError(422, 'Khoá không hợp lệ.')
        const correct = action.key === correctKey(s, puzzle), golden = correct && s.goldenTeamId === null
        if (golden) s.goldenTeamId = team!.id
        const base = correct ? 100 + Math.floor(50 * remaining(s, now) / SOLVE_MS) + (golden ? GOLDEN_BONUS : 0) : 0
        puzzle.attempt = { key: action.key, at: now, correct, golden, points: puzzle.backup ? Math.floor(base / 2) : base }
        if (activeTeams(s).every(t => t.puzzle!.attempt)) reveal(s, now)
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 3) throw new HttpError(409, 'Cần ít nhất 3 người để bắt đầu.')
        if (eligible.length < TOTAL_ROUNDS) throw new HttpError(409, 'Cần ít nhất 8 câu hỏi hợp lệ có 4 phương án.')
        s.rounds = shuffle(eligible).slice(0, TOTAL_ROUNDS); formTeams(s); s.phase = 'countdown'; s.deadline = now + 3000
      } else if (action.type === 'end') {
        if (s.phase === 'lobby' || s.phase === 'finished') throw new HttpError(409, 'Không có ván đang chạy để kết thúc.')
        finish(s)
      } else if (action.type === 'pause') {
        if (s.phase === 'lobby' || s.phase === 'finished' || s.pausedAt !== null) throw new HttpError(409, 'Không thể tạm dừng lúc này.')
        s.pausedAt = now
      } else {
        if (s.pausedAt === null) throw new HttpError(409, 'Ván chơi chưa tạm dừng.')
        const shift = now - s.pausedAt
        s.deadline! += shift; if (s.solveStartedAt !== null) s.solveStartedAt += shift
        for (const t of s.teams) if (t.puzzle?.attempt) t.puzzle.attempt.at += shift
        s.pausedAt = null
      }
    },
    tick,
    hostView(s: MatThuState, _now: number) {
      const rank = new Map(ranking(s).map(r => [r.id, r.rank]))
      return { ...clock(s), ...revealView(s), waitingCount: s.players.filter(p => !p.teamId).length, playerCount: s.players.length,
        teams: s.teams.map(t => ({ id: t.id, name: t.name, memberIds: [...t.memberIds], score: t.score, opened: t.opened, golden: t.golden, rank: rank.get(t.id)!,
          ...(t.puzzle && (s.phase === 'solve' || s.phase === 'reveal') ? { submitted: !!t.puzzle.attempt, backup: t.puzzle.backup } : {}),
          ...(t.puzzle && s.phase === 'reveal' ? { result: t.puzzle.attempt ? { correct: t.puzzle.attempt.correct, points: t.puzzle.attempt.points, golden: t.puzzle.attempt.golden, seconds: Math.round((t.puzzle.attempt.at - s.solveStartedAt!) / 100) / 10 } : { correct: false, points: 0, golden: false } } : {}) })),
        ...(s.phase === 'finished' ? { ranking: ranking(s) } : {}) }
    },
    playerView(s: MatThuState, id: string, now: number) {
      const p = member(s, id), team = teamOf(s, id), puzzle = team?.puzzle, cipher = cipherFor(Math.max(1, s.round))
      const base = { ...clock(s), active: p.active,
        ...(team ? { team: { id: team.id, name: team.name, memberIds: [...team.memberIds], memberNames: team.memberIds.map(mid => s.players.find(m => m.id === mid)?.name ?? 'Người chơi'), score: team.score, golden: team.golden, rank: ranking(s).find(r => r.id === team.id)!.rank } } : {}) }
      if (!puzzle || !(['brief', 'solve', 'reveal'] as MatThuPhase[]).includes(s.phase)) return base
      const role = puzzle.readerId === id ? 'reader' : 'holder', isKeyholder = puzzle.keyholderId === id
      const mine = puzzle.holders.filter(h => h.id === id).flatMap(h => h.optionIds)
      const roles = team!.memberIds.map(mid => ({ id: mid, name: s.players.find(m => m.id === mid)?.name ?? 'Người chơi', role: puzzle.readerId === mid ? 'reader' : 'holder', keyholder: puzzle.keyholderId === mid,
        symbols: puzzle.holders.filter(h => h.id === mid).flatMap(h => h.optionIds.map(o => puzzle.symbolOf[o])) }))
      const secret = s.phase === 'brief' ? {} : {
        ...(role === 'reader' ? { prompt: s.current!.prompt, ...(cipher === 'swapped' ? { colorMap: SYMBOLS.map(sym => ({ symbol: sym, color: puzzle.colorOf[sym] })) } : {}) } : {}),
        ...(mine.length ? { fragments: mine.map(o => ({ symbol: puzzle.symbolOf[o], text: cipher === 'reversed' ? reverseWords(option(s, o).text) : option(s, o).text })) } : {}),
        ...(isKeyholder ? { keys: [...puzzle.keys], backupAvailable: s.phase === 'solve' && !puzzle.attempt && remaining(s, now) <= BACKUP_AFTER_REMAINING_MS,
          ...(puzzle.backup ? { backupOptions: s.current!.options.map(o => ({ key: cipher === 'swapped' ? puzzle.colorOf[puzzle.symbolOf[o.id]] : puzzle.symbolOf[o.id], text: o.text })) } : {}) } : {}),
      }
      return { ...base, role, isKeyholder, roles, backup: puzzle.backup, submitted: !!puzzle.attempt, ...(puzzle.attempt && isKeyholder ? { myKey: puzzle.attempt.key } : {}), ...secret,
        ...(s.phase === 'reveal' ? { ...revealView(s), correctKey: correctKey(s, puzzle), result: puzzle.attempt ? { correct: puzzle.attempt.correct, points: puzzle.attempt.points, golden: puzzle.attempt.golden, key: puzzle.attempt.key } : { correct: false, points: 0, golden: false } } : {}) }
    },
  } satisfies PartyGame<MatThuState, MatThuAction>
}
export default createEngine({ questions: QUESTIONS })
