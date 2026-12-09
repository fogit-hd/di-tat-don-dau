import type { PcHostView, PcPhase } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
/** Display data only; no connection or gameplay action. */
export function hostFixture(params: URLSearchParams): { game: PcHostView; players: PartyPlayer[] } {
  const raw = Number(params.get('n') ?? 30), n = Number.isFinite(raw) ? Math.max(3, Math.min(50, Math.floor(raw))) : 30
  const phases: PcPhase[] = ['countdown', 'show', 'bid', 'question', 'settle', 'finished']
  const requested = params.get('phase') as PcPhase, phase = phases.includes(requested) ? requested : 'bid'
  const names = ['Nguyễn Minh An', 'Trần Ngọc Bình', 'Lê Hải Châu', 'Phạm Thùy Dương', 'Hoàng Đức Giang', 'Vũ Thanh Hà', 'Đỗ Quốc Huy', 'Bùi Bảo Khánh', 'Mai Linh', 'Đặng Anh Minh']
  const players = Array.from({ length: n }, (_, i) => ({ id: `preview-${i}`, name: `${names[i % names.length]}${i >= 10 ? ` ${Math.floor(i / 10) + 1}` : ''}`, connected: true }))
  const slots = Math.max(1, Math.ceil(n / 3))
  const wallets = players.map((p, i) => ({ id: p.id, wallet: Math.max(100, 2340 - i * 70) }))
  const buyers = players.slice(0, slots).map((p, i) => ({ id: p.id, amount: Math.max(10, 500 - i * 30) }))
  const cutoff = buyers.at(-1)!.amount
  const results = [...buyers.map((b, i) => ({ id: b.id, bought: true, amount: b.amount, correct: i % 3 !== 2, delta: i % 3 !== 2 ? Math.floor(b.amount * 2.5 / 10) * 10 - b.amount : -b.amount })),
    ...players.slice(slots).map((p, i) => ({ id: p.id, bought: false, amount: 0, correct: i % 2 === 0, delta: i % 2 === 0 ? 50 : 0 }))]
  const reveal = phase === 'settle'
  return { players, game: { phase, round: phase === 'finished' ? 6 : 3, totalRounds: 6, deadline: null, remainingMs: 11000, paused: false,
    bidCount: Math.floor(n * .7), activeCount: n, slots, wallets,
    ...(phase === 'countdown' ? {} : { lot: { topic: 'di-tat', topicLabel: 'Đi tắt đón đầu', difficulty: 'Khó' as const, multiplier: 2.5 } }),
    ...(phase === 'question' || reveal ? { question: { prompt: 'Phương thức nào giúp tiếp thu công nghệ hiệu quả nhất khi đi tắt đón đầu?', options: [{ id: 'a', text: 'Chỉ nhập máy móc' }, { id: 'b', text: 'Đào tạo nhân lực đi kèm chuyển giao' }, { id: 'c', text: 'Ngừng hợp tác quốc tế' }, { id: 'd', text: 'Thuê ngoài toàn bộ' }] }, buyers, cutoff } : {}),
    ...(reveal ? { correctOptionId: 'b', explanation: 'Đào tạo nhân lực giúp tiếp nhận, vận hành và làm chủ công nghệ được chuyển giao.', results } : {}),
    ...(phase === 'finished' ? { buyers, cutoff, ranking: wallets.map((w, i) => ({ id: w.id, rank: i + 1, wallet: w.wallet, bestProfit: Math.max(0, 750 - i * 40), correct: Math.max(0, 6 - Math.floor(i / 6)) })) } : {}),
  } }
}
