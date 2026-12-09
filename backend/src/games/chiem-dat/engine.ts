import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPhase, PartyJoiner } from '../../shared/party/types'

export type TeamId = 'lua' | 'sen' | 'tre' | 'song'
export type ChiemDatPhase = 'lobby' | 'countdown' | 'question' | 'plant' | 'resolve' | 'finished'
export type Cell = {
  id: string; q: number; r: number; value: number
  kind: 'home' | 'market' | 'temple' | 'field'; name?: string; owner: TeamId | null
}
export type LandEvent = { cellId: string; from: TeamId | null; to: TeamId; kind: 'claim' | 'capture' }
  | { cellId: string; team: TeamId; kind: 'hold' }
export type RoundResult = { correct: boolean; flagHelped: boolean; gained: number }
type Competitor = {
  id: string; team?: TeamId; score: number; correct: number; active: boolean
  answer?: string; flag: boolean; plant?: string; result?: RoundResult
}
export type ChiemDatState = {
  phase: ChiemDatPhase; round: number; deadline: number | null; pausedAt: number | null
  players: Competitor[]; teams: TeamId[]; cells: Cell[]; rounds: QuestionDef[]; current?: QuestionDef
  snapshot: Cell[]; targets: Partial<Record<TeamId, string[]>>; reserves: TeamId[]; events: LandEvent[]
  /** Final per-team flags of the last resolve, reserves included; public only once planting closes. */
  strengths: { cellId: string; team: TeamId; flags: number }[]
}
const NAMES: Record<TeamId, string> = { lua: 'Lúa', sen: 'Sen', tre: 'Tre', song: 'Sông' }
const DIRECTIONS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const
const MARKETS: Record<string, string> = {
  '2,0': 'Chợ Đông', '-2,0': 'Chợ Tây', '0,2': 'Chợ Nam', '0,-2': 'Chợ Bắc',
  '2,-2': 'Chợ Đông Bắc', '-2,2': 'Chợ Tây Nam',
}
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  z.object({ type: z.literal('answer'), round: z.number().int().min(1).max(8), optionId: z.string().min(1).max(80) }).strict(),
  z.object({ type: z.literal('plant'), round: z.number().int().min(1).max(8), cellId: z.string().min(1).max(80) }).strict(),
])
export type ChiemDatAction = z.infer<typeof actionSchema>
function neighbours(cell: Cell) { return DIRECTIONS.map(([q, r]) => `${cell.q + q},${cell.r + r}`) }
function makeMap(teams: TeamId[]): Cell[] {
  // Two teams use opposite corners: Sông moves from (0,3) to (3,0).
  const homes: Record<string, TeamId> = teams.length === 2
    ? { '-3,0': 'lua', '3,0': 'song' }
    : { '-3,0': 'lua', '0,-3': 'sen', '3,0': 'tre', '0,3': 'song' }
  const cells: Cell[] = []
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 3) continue
    const id = `${q},${r}`, home = homes[id], market = MARKETS[id], temple = q === 0 && r === 0
    cells.push({ id, q, r, value: temple ? 3 : market ? 2 : 1,
      kind: home ? 'home' : temple ? 'temple' : market ? 'market' : 'field',
      ...(home ? { name: `Nhà ${NAMES[home]}` } : temple ? { name: 'Đình làng' } : market ? { name: market } : {}),
      owner: home ?? null })
  }
  return cells
}
function teamStats(s: ChiemDatState, team: TeamId) {
  const owned = s.cells.filter(c => c.owner === team), byId = new Map(owned.map(c => [c.id, c]))
  const home = owned.find(c => c.kind === 'home'), connected = new Set<string>(), pending = home ? [home] : []
  while (pending.length) {
    const c = pending.pop()!
    if (connected.has(c.id)) continue
    connected.add(c.id)
    for (const id of neighbours(c)) { const next = byId.get(id); if (next && !connected.has(id)) pending.push(next) }
  }
  return { id: team, name: NAMES[team], cellCount: owned.length,
    score: owned.reduce((sum, c) => sum + c.value, 0) + connected.size,
    correct: s.players.filter(p => p.team === team).reduce((sum, p) => sum + p.correct, 0) }
}
function teamRanking(s: ChiemDatState) {
  return s.teams.map(t => teamStats(s, t)).sort((a, b) => b.score - a.score || b.cellCount - a.cellCount || b.correct - a.correct)
    .map((t, i) => ({ ...t, rank: i + 1 }))
}
function playerRanking(s: ChiemDatState) {
  return s.players.map((p, order) => ({ p, order })).sort((a, b) => b.p.score - a.p.score || b.p.correct - a.p.correct || a.order - b.order)
    .map(({ p }, i) => ({ id: p.id, rank: i + 1, score: p.score, correct: p.correct, team: p.team }))
}
function pressure(s: ChiemDatState) {
  const groups = new Map<string, { cellId: string; team: TeamId; flags: number }>()
  for (const p of s.players) if (p.flag && p.plant && p.team) {
    const key = `${p.team}:${p.plant}`, old = groups.get(key)
    if (old) old.flags++
    else groups.set(key, { cellId: p.plant, team: p.team, flags: 1 })
  }
  return [...groups.values()].sort((a, b) => a.cellId < b.cellId ? -1 : a.cellId > b.cellId ? 1 : s.teams.indexOf(a.team) - s.teams.indexOf(b.team))
}
function clock(s: ChiemDatState) {
  return { phase: s.phase, round: s.round, totalRounds: 8 as const, paused: s.pausedAt !== null,
    deadline: s.pausedAt === null ? s.deadline : null,
    remainingMs: s.pausedAt !== null && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt) : null }
}
function roundView(s: ChiemDatState) {
  const reveal = s.phase === 'resolve' || s.phase === 'finished'
  return { ...(s.current ? { question: { prompt: s.current.prompt, options: s.current.options.map(o => ({ id: o.id, text: o.text })) } } : {}),
    ...(reveal ? { events: s.events.map(e => ({ ...e })),
      ...(s.current ? { correctOptionId: s.current.correctOptionId, explanation: s.current.explanation } : {}) } : {}) }
}
export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  const eligible = questions.filter(q => {
    if (seen.has(q.id) || q.prompt.includes('{{') || q.options.length < 2 || q.options.some(o => o.text.includes('{{'))
      || !q.options.some(o => o.id === q.correctOptionId)) return false
    seen.add(q.id); return true
  })
  function chooseQuestions() {
    const result = [...eligible]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result.slice(0, 8)
  }
  function player(s: ChiemDatState, id: string) {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  function smallestTeam(s: ChiemDatState) {
    return s.teams.reduce((smallest, team) => s.players.filter(p => p.team === team).length < s.players.filter(p => p.team === smallest).length ? team : smallest)
  }
  function finish(s: ChiemDatState) {
    if (s.phase === 'finished') return
    const winner = teamRanking(s)[0]?.id
    for (const p of s.players) if (p.team === winner && winner !== undefined) p.score += 200
    if (s.phase !== 'resolve') {
      s.current = undefined; s.events = []; s.strengths = []
      for (const p of s.players) { delete p.result; delete p.answer; delete p.plant; p.flag = false }
    }
    s.phase = 'finished'; s.deadline = null; s.pausedAt = null
  }
  function openQuestion(s: ChiemDatState, at: number) {
    s.round++; s.current = s.rounds[s.round - 1]; s.phase = 'question'; s.deadline = at + 15000
    s.events = []; s.strengths = []; s.targets = {}; s.reserves = []; s.snapshot = []
    for (const p of s.players) { p.active = true; p.flag = false; delete p.answer; delete p.plant; delete p.result }
  }
  function settle(s: ChiemDatState, at: number) {
    const strengths = pressure(s).map(p => ({ ...p }))
    for (const team of s.reserves) {
      // Pressure is ordered by cell id, so equal strengths keep the first cell.
      const best = strengths.filter(p => p.team === team).reduce<typeof strengths[number] | undefined>((best, p) => !best || p.flags > best.flags ? p : best, undefined)
      if (best) best.flags++
    }
    const events: LandEvent[] = []
    for (const c of s.snapshot) {
      if (c.kind === 'home') continue
      const flags = strengths.filter(p => p.cellId === c.id)
      const attackers = flags.filter(p => p.team !== c.owner).sort((a, b) => b.flags - a.flags)
      const top = attackers[0], unique = top && (!attackers[1] || top.flags > attackers[1].flags)
      const defenceFlags = flags.find(p => p.team === c.owner)?.flags ?? 0
      const defence = c.owner === null ? 0 : 1 + defenceFlags
      if (unique && top.flags > defence) {
        events.push({ cellId: c.id, from: c.owner, to: top.team, kind: c.owner === null ? 'claim' : 'capture' })
      } else if (c.owner !== null && defenceFlags > 0 && attackers.length > 0) {
        events.push({ cellId: c.id, team: c.owner, kind: 'hold' })
      }
    }
    // Apply ownership only after every cell has been evaluated against the snapshot.
    for (const e of events) if (e.kind !== 'hold') s.cells.find(c => c.id === e.cellId)!.owner = e.to
    s.events = events; s.strengths = strengths
    for (const p of s.players) if (p.active) {
      const helped = p.flag && !!p.plant && events.some(e => e.cellId === p.plant && (e.kind === 'hold' ? e.team : e.to) === p.team)
      if (helped) p.score += 50
      p.result = { correct: p.flag, flagHelped: helped, gained: (p.flag ? 100 : 0) + (helped ? 50 : 0) }
    }
    s.phase = 'resolve'; s.deadline = at + 8000
  }
  function openPlant(s: ChiemDatState, at: number) {
    for (const p of s.players) {
      p.flag = p.active && p.answer === s.current!.correctOptionId
      if (p.flag) { p.score += 100; p.correct++ }
    }
    s.snapshot = s.cells.map(c => ({ ...c })); const byId = new Map(s.snapshot.map(c => [c.id, c]))
    for (const team of s.teams) s.targets[team] = s.snapshot.filter(c => {
      if (c.kind === 'home') return false
      const adjacent = neighbours(c).map(id => byId.get(id)).filter((n): n is Cell => !!n)
      return c.owner === team ? adjacent.some(n => n.owner !== team) : adjacent.some(n => n.owner === team)
    }).map(c => c.id).sort()
    const largest = Math.max(...s.teams.map(t => s.players.filter(p => p.team === t).length))
    s.reserves = s.teams.filter(t => s.players.filter(p => p.team === t).length < largest && s.players.some(p => p.team === t && p.flag))
    s.phase = 'plant'; s.deadline = at + 15000
    if (!s.players.some(p => p.flag)) settle(s, at)
  }
  function tick(s: ChiemDatState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openQuestion(s, at)
      else if (s.phase === 'question') openPlant(s, at)
      else if (s.phase === 'plant') settle(s, at)
      else if (s.phase === 'resolve') {
        if (s.round === 8 || s.teams.some(t => s.cells.filter(c => c.owner === t).length >= 23)) finish(s)
        else openQuestion(s, at)
      } else break
      changed = true
    }
    return changed
  }
  return {
    slug: 'chiem-dat', codePrefix: 'C', title: 'Chiếm Đất', minPlayers: 4, maxPlayers: 50, actionSchema,
    create(_now: number): ChiemDatState {
      return { phase: 'lobby', round: 0, deadline: null, pausedAt: null, players: [], teams: [], cells: makeMap([]),
        rounds: [], snapshot: [], targets: {}, reserves: [], events: [], strengths: [] }
    },
    phase(s: ChiemDatState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: ChiemDatState, p: PartyJoiner, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      const team = s.teams.length ? smallestTeam(s) : undefined
      s.players.push({ id: p.id, team, score: 0, correct: 0, active: false, flag: false })
    },
    act(s: ChiemDatState, actor: PartyActor, action: ChiemDatAction, now: number) {
      tick(s, now)
      if (action.type === 'answer' || action.type === 'plant') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được trả lời và cắm cờ.')
        const p = player(s, actor.id)
        if (action.round !== s.round) throw new HttpError(409, 'Vòng chơi đã thay đổi. Hãy thử lại ở vòng hiện tại.')
        if (s.pausedAt !== null || !p.active || s.phase !== (action.type === 'answer' ? 'question' : 'plant')) throw new HttpError(409, 'Hiện không thể thực hiện thao tác này.')
        if (action.type === 'answer') {
          if (p.answer !== undefined) throw new HttpError(409, 'Bạn đã trả lời và không thể đổi đáp án.')
          if (!s.current!.options.some(o => o.id === action.optionId)) throw new HttpError(422, 'Đáp án không hợp lệ.')
          p.answer = action.optionId
          if (s.players.filter(p => p.active).every(p => p.answer !== undefined)) openPlant(s, now)
        } else {
          if (!p.flag) throw new HttpError(409, 'Bạn không có cờ trong vòng này.')
          if (!p.team || !s.targets[p.team]?.includes(action.cellId)) throw new HttpError(409, 'Không thể cắm cờ vào ô này.')
          p.plant = action.cellId
          if (s.players.filter(p => p.flag).every(p => p.plant !== undefined)) settle(s, now)
        }
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 4) throw new HttpError(409, 'Cần ít nhất 4 người để bắt đầu.')
        if (eligible.length < 8) throw new HttpError(409, 'Cần ít nhất 8 câu hỏi hợp lệ, không trùng nhau.')
        s.teams = s.players.length < 8 ? ['lua', 'song'] : ['lua', 'sen', 'tre', 'song']
        s.players.forEach((p, i) => { p.team = s.teams[i % s.teams.length] })
        s.cells = makeMap(s.teams); s.rounds = chooseQuestions(); s.phase = 'countdown'; s.deadline = now + 3000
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
    hostView(s: ChiemDatState, _now: number) {
      return { ...clock(s), ...roundView(s), answeredCount: s.players.filter(p => p.active && p.answer !== undefined).length,
        playerCount: s.players.length,
        teams: s.teams.map(t => ({ ...teamStats(s, t), memberIds: s.players.filter(p => p.team === t).map(p => p.id),
          flagsThisRound: s.phase === 'question' ? 0 : s.players.filter(p => p.team === t && p.flag).length + Number(s.reserves.includes(t)) })),
        // The host screen is public: during planting it shows progress only, never where a team is massing.
        cells: s.cells.map(c => ({ ...c })),
        ...(s.phase === 'plant' ? { plantedCount: s.players.filter(p => p.flag && p.plant).length, flagCount: s.players.filter(p => p.flag).length } : {}),
        ...(s.phase === 'resolve' || s.phase === 'finished' ? { strengths: s.strengths.map(g => ({ ...g })) } : {}),
        ...(s.phase === 'finished' ? { teamRanking: teamRanking(s), playerRanking: playerRanking(s) } : {}) }
    },
    playerView(s: ChiemDatState, id: string, _now: number) {
      const p = player(s, id), finished = s.phase === 'finished'
      return { ...clock(s), ...roundView(s), active: p.active,
        ...(p.team ? { team: { id: p.team, name: NAMES[p.team] } } : {}),
        ...(p.answer !== undefined ? { myAnswer: p.answer } : {}), hasFlag: s.phase !== 'question' && p.flag,
        ...(p.plant !== undefined ? { myPlant: p.plant } : {}), cells: s.cells.map(c => ({ ...c })), score: p.score,
        ...(s.phase === 'plant' ? { targets: p.team ? [...(s.targets[p.team] ?? [])] : [],
          teamPressure: pressure(s).filter(g => g.team === p.team).map(g => ({ cellId: g.cellId, flags: g.flags })) } : {}),
        ...((s.phase === 'resolve' || finished) && p.result ? { lastResult: { ...p.result } } : {}),
        ...(finished ? { rank: playerRanking(s).find(p => p.id === id)!.rank, teamRank: teamRanking(s).find(t => t.id === p.team)!.rank } : {}) }
    },
  } satisfies PartyGame<ChiemDatState, ChiemDatAction>
}
export default createEngine({ questions: QUESTIONS })
