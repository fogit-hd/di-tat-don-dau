import { z } from 'zod'
import { HttpError } from '../../shared/http-error'
import { QUESTIONS } from '../../shared/questions/bank'
import type { QuestionDef } from '../../shared/questions/types'
import type { PartyActor, PartyGame, PartyPhase, PartyJoiner } from '../../shared/party/types'

export const TOPIC_LABELS: Record<string, string> = {
  cmcn1: 'Cách mạng công nghiệp lần thứ nhất', cmcn2: 'Cách mạng công nghiệp lần thứ hai',
  cmcn3: 'Cách mạng công nghiệp lần thứ ba', cmcn4: 'Cách mạng công nghiệp lần thứ tư',
  'vai-tro': 'Vai trò của công nghiệp hóa', 'mo-hinh-anh': 'Mô hình công nghiệp hóa cổ điển',
  'mo-hinh-lx': 'Mô hình kiểu Liên Xô', 'mo-hinh-nb': 'Mô hình Nhật Bản và NICs',
  'khai-niem': 'Khái niệm CNH-HĐH', 'dac-diem': 'Đặc điểm CNH-HĐH ở Việt Nam',
  'tat-yeu': 'Tính tất yếu của CNH-HĐH', 'noi-dung': 'Nội dung CNH-HĐH',
  'di-tat': 'Đi tắt đón đầu', 'nhan-luc': 'Nguồn nhân lực', 'giai-phap': 'Giải pháp CNH-HĐH',
}
export type PhienChoPhase = 'lobby' | 'countdown' | 'show' | 'bid' | 'question' | 'settle' | 'finished'
export type RoundResult = { bought: boolean; amount: number; correct: boolean; delta: number }
type Competitor = {
  id: string; wallet: number; bestProfit: number; correct: number; active: boolean
  bid?: number; bidAt?: number; answer?: string; subsidy?: boolean; result?: RoundResult
}
export type PhienChoState = {
  phase: PhienChoPhase; round: number; deadline: number | null; pausedAt: number | null
  players: Competitor[]; rounds: QuestionDef[]; current?: QuestionDef
  buyers: { id: string; amount: number }[]; cutoff: number | null
}
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }).strict(),
  z.object({ type: z.literal('pause') }).strict(),
  z.object({ type: z.literal('resume') }).strict(),
  z.object({ type: z.literal('end') }).strict(),
  // Numeric bid rules belong to the engine so violations return 422.
  z.object({ type: z.literal('bid'), round: z.number().int(), amount: z.number() }).strict(),
  z.object({ type: z.literal('answer'), round: z.number().int(), optionId: z.string().min(1).max(80) }).strict(),
])
export type PhienChoAction = z.infer<typeof actionSchema>
const active = (s: PhienChoState) => s.players.filter(p => p.active)
const slots = (s: PhienChoState) => Math.max(1, Math.ceil(active(s).length / 3))
export const MAX_BID = 500
const multiplier = (q: QuestionDef) => q.difficulty >= 2 ? 2.5 : 1.5
function ranking(s: PhienChoState) {
  return s.players.map((p, order) => ({ p, order }))
    .sort((a, b) => b.p.wallet - a.p.wallet || b.p.bestProfit - a.p.bestProfit || b.p.correct - a.p.correct || a.order - b.order)
    .map(({ p }, i) => ({ id: p.id, rank: i + 1, wallet: p.wallet, bestProfit: p.bestProfit, correct: p.correct }))
}
function clock(s: PhienChoState) {
  return { phase: s.phase, round: s.round, totalRounds: 6 as const, paused: s.pausedAt !== null,
    deadline: s.pausedAt === null ? s.deadline : null,
    remainingMs: s.pausedAt !== null && s.deadline !== null ? Math.max(0, s.deadline - s.pausedAt) : null }
}
function roundView(s: PhienChoState) {
  const q = s.current
  return {
    ...(q ? { lot: { topic: q.topic,
      topicLabel: Object.hasOwn(TOPIC_LABELS, q.topic) ? TOPIC_LABELS[q.topic] : 'Kiến thức tổng hợp',
      difficulty: q.difficulty >= 2 ? 'Khó' : 'Dễ', multiplier: multiplier(q) } } : {}),
    ...(q && (s.phase === 'question' || s.phase === 'settle')
      ? { question: { prompt: q.prompt, options: q.options.map(o => ({ id: o.id, text: o.text })) } } : {}),
    ...(q && s.phase === 'settle' ? { correctOptionId: q.correctOptionId, explanation: q.explanation } : {}),
  }
}
export function createEngine({ questions, random = Math.random }: { questions: readonly QuestionDef[]; random?: () => number }) {
  const seen = new Set<string>()
  const eligible = questions.filter(q => {
    if (seen.has(q.id) || q.type !== 'mc' || q.prompt.includes('{{') || q.options.length < 2
      || q.options.some(o => o.text.includes('{{')) || !q.options.some(o => o.id === q.correctOptionId)) return false
    seen.add(q.id); return true
  })
  function chooseQuestions() {
    const result = [...eligible]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result.slice(0, 6)
  }
  function player(s: PhienChoState, id: string) {
    const p = s.players.find(p => p.id === id)
    if (!p) throw new HttpError(403, 'Người chơi không thuộc phòng này.')
    return p
  }
  function clearRound(s: PhienChoState) {
    s.buyers = []; s.cutoff = null
    for (const p of s.players) { delete p.bid; delete p.bidAt; delete p.answer; delete p.result; delete p.subsidy }
  }
  function finish(s: PhienChoState) {
    if (s.phase !== 'settle') {
      for (const buyer of s.buyers) player(s, buyer.id).wallet += buyer.amount
      clearRound(s); s.current = undefined
    }
    s.phase = 'finished'; s.deadline = null; s.pausedAt = null
  }
  function openShow(s: PhienChoState, at: number) {
    clearRound(s); s.round++; s.current = s.rounds[s.round - 1]
    for (const p of s.players) {
      p.active = true
      if (p.wallet < 100) { p.wallet = 100; p.subsidy = true }
    }
    s.phase = 'show'; s.deadline = at + 4000
  }
  function closeBids(s: PhienChoState, at: number) {
    s.buyers = s.players.map((p, order) => ({ p, order }))
      .filter(({ p }) => p.active && p.bid !== undefined && p.bid > 0)
      // Equal bids go to the poorer trader first, so a runaway leader cannot lock every slot.
      .sort((a, b) => b.p.bid! - a.p.bid! || a.p.wallet - b.p.wallet || a.p.bidAt! - b.p.bidAt! || a.order - b.order)
      .slice(0, slots(s)).map(({ p }) => ({ id: p.id, amount: p.bid! }))
    for (const buyer of s.buyers) player(s, buyer.id).wallet -= buyer.amount
    s.cutoff = s.buyers.at(-1)?.amount ?? null
    s.phase = 'question'; s.deadline = at + 15000
  }
  function settle(s: PhienChoState, at: number) {
    for (const p of active(s)) {
      const buyer = s.buyers.find(b => b.id === p.id), amount = buyer?.amount ?? 0
      const correct = p.answer === s.current!.correctOptionId
      const payout = correct ? buyer ? Math.floor(amount * multiplier(s.current!) / 10) * 10 : 50 : 0
      p.wallet += payout
      if (correct) p.correct++
      p.bestProfit = Math.max(p.bestProfit, payout - amount)
      p.result = { bought: !!buyer, amount, correct, delta: payout - amount }
    }
    s.phase = 'settle'; s.deadline = at + 8000
  }
  function tick(s: PhienChoState, now: number): boolean {
    if (s.pausedAt !== null) return false
    let changed = false
    while (s.deadline !== null && now >= s.deadline && s.phase !== 'finished') {
      const at = s.deadline
      if (s.phase === 'countdown') openShow(s, at)
      else if (s.phase === 'show') { s.phase = 'bid'; s.deadline = at + 15000 }
      else if (s.phase === 'bid') closeBids(s, at)
      else if (s.phase === 'question') settle(s, at)
      else if (s.phase === 'settle') { if (s.round === 6) finish(s); else openShow(s, at) }
      else break
      changed = true
    }
    return changed
  }
  return {
    slug: 'phien-cho', codePrefix: 'P', title: 'Phiên Chợ Tri Thức', minPlayers: 3, maxPlayers: 50, actionSchema,
    create(_now: number): PhienChoState {
      return { phase: 'lobby', round: 0, deadline: null, pausedAt: null, players: [], rounds: [], buyers: [], cutoff: null }
    },
    phase(s: PhienChoState): PartyPhase { return s.phase === 'lobby' || s.phase === 'finished' ? s.phase : 'running' },
    join(s: PhienChoState, p: PartyJoiner, now: number) {
      tick(s, now)
      if (s.phase === 'finished') throw new HttpError(409, 'Ván chơi đã kết thúc.')
      if (s.players.some(old => old.id === p.id)) return
      if (s.players.length >= 50) throw new HttpError(409, 'Phòng đã đủ 50 người.')
      s.players.push({ id: p.id, wallet: 1000, bestProfit: 0, correct: 0, active: false })
    },
    act(s: PhienChoState, actor: PartyActor, action: PhienChoAction, now: number) {
      tick(s, now)
      if (action.type === 'bid' || action.type === 'answer') {
        if (actor.kind !== 'player') throw new HttpError(403, 'Chỉ người chơi được trả giá và trả lời.')
        const p = player(s, actor.id)
        if (action.round !== s.round) throw new HttpError(409, 'Vòng chơi đã thay đổi. Hãy thử lại ở vòng hiện tại.')
        if (s.pausedAt !== null || !p.active || s.phase !== (action.type === 'bid' ? 'bid' : 'question')) throw new HttpError(409, 'Hiện không thể thực hiện thao tác này.')
        if (action.type === 'bid') {
          if (!Number.isInteger(action.amount) || action.amount < 0 || action.amount > Math.min(p.wallet, MAX_BID) || action.amount % 10 !== 0) throw new HttpError(422, `Giá phải là bội số của 10, từ 0 đến ${MAX_BID} xu và không vượt quá số xu trong ví.`)
          p.bid = action.amount; p.bidAt = now
          if (active(s).every(p => p.bid !== undefined)) closeBids(s, now)
        } else {
          if (p.answer !== undefined) throw new HttpError(409, 'Bạn đã trả lời và không thể đổi đáp án.')
          if (!s.current!.options.some(o => o.id === action.optionId)) throw new HttpError(422, 'Đáp án không hợp lệ.')
          p.answer = action.optionId
          if (active(s).every(p => p.answer !== undefined)) settle(s, now)
        }
        return
      }
      if (actor.kind !== 'host') throw new HttpError(403, 'Chỉ chủ phòng được điều khiển ván chơi.')
      if (action.type === 'start') {
        if (s.phase !== 'lobby') throw new HttpError(409, 'Ván chơi đã bắt đầu.')
        if (s.players.length < 3) throw new HttpError(409, 'Cần ít nhất 3 người để bắt đầu.')
        if (eligible.length < 6) throw new HttpError(409, 'Cần ít nhất 6 câu hỏi hợp lệ, không trùng nhau.')
        s.rounds = chooseQuestions(); s.phase = 'countdown'; s.deadline = now + 3000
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
    hostView(s: PhienChoState, _now: number) {
      return { ...clock(s), ...roundView(s), bidCount: active(s).filter(p => p.bid !== undefined).length,
        activeCount: active(s).length, slots: slots(s),
        wallets: ranking(s).map(p => ({ id: p.id, wallet: p.wallet })),
        ...(['question', 'settle', 'finished'].includes(s.phase) ? { buyers: s.buyers.map(b => ({ ...b })), cutoff: s.cutoff } : {}),
        ...(s.phase === 'settle' ? { results: s.players.filter(p => p.result).map(p => ({ id: p.id, ...p.result! })) } : {}),
        ...(s.phase === 'finished' ? { ranking: ranking(s) } : {}) }
    },
    playerView(s: PhienChoState, id: string, _now: number) {
      const p = player(s, id), buyer = s.buyers.find(b => b.id === id), rank = ranking(s).find(p => p.id === id)!.rank
      return { ...clock(s), ...roundView(s), active: p.active, wallet: p.wallet, maxBid: Math.min(p.wallet, MAX_BID), rank,
        ...(p.bid !== undefined ? { myBid: p.bid } : {}), ...(p.answer !== undefined ? { myAnswer: p.answer } : {}),
        ...(p.subsidy ? { subsidy: true } : {}),
        ...(['question', 'settle', 'finished'].includes(s.phase) ? { bought: !!buyer, ...(buyer ? { paid: buyer.amount } : {}), cutoff: s.cutoff, slots: slots(s) } : {}),
        ...(s.phase === 'settle' && p.result ? { lastResult: { ...p.result } } : {}),
        ...(s.phase === 'finished' ? { finalRank: rank } : {}) }
    },
  } satisfies PartyGame<PhienChoState, PhienChoAction>
}
export default createEngine({ questions: QUESTIONS })
