import type { BoardRow, Note, TdHostView, TdPhase } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
/** Display data only; no connection or gameplay action. The take starts "now" so the preview animates. */
export function hostFixture(params: URLSearchParams, now = Date.now()): { game: TdHostView; players: PartyPlayer[] } {
  const raw = Number(params.get('n') ?? 30), n = Number.isFinite(raw) ? Math.max(3, Math.min(50, Math.floor(raw))) : 30
  const phases: TdPhase[] = ['countdown', 'listen', 'play', 'grace', 'tally', 'question', 'answer', 'finished']
  const requested = params.get('phase') as TdPhase, phase = phases.includes(requested) ? requested : 'play'
  const section = phase === 'finished' ? 6 : Math.max(1, Math.min(6, Number(params.get('section')) || 4))
  const names = ['Nguyễn Minh An', 'Trần Ngọc Bình', 'Lê Hải Châu', 'Phạm Thùy Dương', 'Hoàng Đức Giang', 'Vũ Thanh Hà', 'Đỗ Quốc Huy', 'Bùi Bảo Khánh', 'Mai Linh', 'Đặng Anh Minh']
  const players = Array.from({ length: n }, (_, i) => ({ id: `preview-${i}`, name: `${names[i % names.length]}${i >= 10 ? ` ${Math.floor(i / 10) + 1}` : ''}`, connected: true }))
  const board: BoardRow[] = players.map((p, i) => ({ id: p.id, name: p.name, score: 9800 - i * 173, perfect: 52 - i, best: 16 - (i % 9), rank: i + 1 }))
  const bpm = [84, 96, 100, 108, 120, 132][section - 1], slotMs = 30000 / bpm
  const pattern = 'T.CCT.C.T.CCT.C.'
  const notes = [...pattern].flatMap((ch, slot): Note[] => ch === 'T' ? [{ slot, pad: 't' }] : ch === 'C' ? [{ slot, pad: 'c' }] : [])
  const question = { prompt: 'Cách mạng công nghiệp lần thứ nhất bắt đầu ở quốc gia nào?', options: [{ id: 'a', text: 'Anh' }, { id: 'b', text: 'Pháp' }, { id: 'c', text: 'Đức' }, { id: 'd', text: 'Mỹ' }] }
  return { players, game: { phase, section, totalSections: 6, paused: false, deadline: null, remainingMs: 11000, bpm, twoPads: section >= 3, playerCount: n,
    leaderboard: board.slice(0, phase === 'finished' ? 50 : 10),
    ...(phase === 'listen' || phase === 'play' ? { pattern: { startAt: now - 4 * slotMs, slotMs, leadSlots: 8, slots: 16, notes, scored: phase === 'play' } } : {}),
    ...(phase === 'grace' ? { submitted: Math.round(n * .8), activeCount: n } : {}),
    ...(phase === 'tally' ? { submitted: n, activeCount: n, resonance: { ratio: Number(params.get('soul') ?? .74), bonus: Number(params.get('soul') ?? .74) >= .65, target: .65 }, soulTarget: Number(params.get('soul') ?? .74) >= .65 ? .7 : .6,
      top: board.slice(0, 5).map((r, i) => ({ id: r.id, name: r.name, points: 1890 - i * 140, perfect: 12 - i, maxCombo: 14 - i, boosted: i === 1 })) } : {}),
    ...(phase === 'question' ? { question, answered: Math.round(n * .6), activeCount: n } : {}),
    ...(phase === 'answer' ? { question, correctOptionId: 'a', explanation: 'Nước Anh khởi đầu với máy hơi nước và ngành dệt cuối thế kỷ XVIII.', counts: { a: Math.round(n * .6), b: Math.round(n * .2), c: 2, d: 1 } } : {}),
  } }
}
