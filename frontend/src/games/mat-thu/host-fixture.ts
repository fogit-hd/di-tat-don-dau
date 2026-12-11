import type { HostTeam, MtHostView, MtPhase } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
/** Display data only; no connection or gameplay action. */
export function hostFixture(params: URLSearchParams): { game: MtHostView; players: PartyPlayer[] } {
  const raw = Number(params.get('n') ?? 30), n = Number.isFinite(raw) ? Math.max(3, Math.min(50, Math.floor(raw))) : 30
  const phases: MtPhase[] = ['countdown', 'brief', 'solve', 'reveal', 'finished']
  const requested = params.get('phase') as MtPhase, phase = phases.includes(requested) ? requested : 'solve'
  const round = phase === 'finished' ? 8 : Math.max(1, Math.min(8, Number(params.get('round')) || 5))
  const birds = ['Chào Mào', 'Sơn Ca', 'Họa Mi', 'Bói Cá', 'Chích Chòe', 'Vàng Anh', 'Sáo Sậu', 'Chim Sẻ', 'Bồ Câu', 'Cò Trắng', 'Hải Âu', 'Diệc Xám', 'Khướu']
  const names = ['Nguyễn Minh An', 'Trần Ngọc Bình', 'Lê Hải Châu', 'Phạm Thùy Dương', 'Hoàng Đức Giang', 'Vũ Thanh Hà', 'Đỗ Quốc Huy', 'Bùi Bảo Khánh', 'Mai Linh', 'Đặng Anh Minh']
  const players = Array.from({ length: n }, (_, i) => ({ id: `preview-${i}`, name: `${names[i % names.length]}${i >= 10 ? ` ${Math.floor(i / 10) + 1}` : ''}`, connected: true }))
  const count = Math.max(1, Math.round(n / 4))
  const teams: HostTeam[] = Array.from({ length: count }, (_, i) => {
    const memberIds = players.filter((_, j) => j % count === i).map(p => p.id), states = i % 5
    return { id: `t${i + 1}`, name: birds[i % birds.length], memberIds, score: 900 - i * 55, opened: Math.max(0, round - 1 - (i % 3)), golden: i === 0 ? 2 : i === 2 ? 1 : 0, rank: i + 1,
      ...(phase === 'solve' ? { submitted: states === 0 || states === 3, backup: states === 2 } : {}),
      ...(phase === 'reveal' ? { submitted: true, backup: states === 2, result: states === 4 ? { correct: false, points: 0, golden: false } : { correct: true, points: i === 1 ? 172 : 130 - i * 3, golden: i === 1, seconds: 6.4 + i * 1.7 } } : {}) }
  })
  return { players, game: { phase, round, totalRounds: 8, deadline: null, remainingMs: 24000, paused: false, cipher: round >= 7 ? 'swapped' : round >= 4 ? 'reversed' : 'plain',
    waitingCount: 0, playerCount: n, teams,
    ...(phase === 'reveal' ? { question: { prompt: 'Mô hình công nghiệp hóa cổ điển (Anh và các nước Tây Âu) thường bắt đầu từ:', options: [{ id: 'a', text: 'Công nghiệp nặng' }, { id: 'b', text: 'Công nghiệp nhẹ (nhất là dệt), sau đó mới đến công nghiệp nặng' }, { id: 'c', text: 'Công nghệ thông tin' }, { id: 'd', text: 'Dịch vụ tài chính' }] }, correctOptionId: 'b', explanation: 'CNH cổ điển đi tuần tự từ công nghiệp nhẹ đến công nghiệp nặng, khoảng 60–80 năm.' } : {}),
    ...(phase === 'finished' ? { ranking: teams.map(t => ({ id: t.id, rank: t.rank })) } : {}),
  } }
}
