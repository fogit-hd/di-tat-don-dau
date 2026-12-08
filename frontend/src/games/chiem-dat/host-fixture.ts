import type { CdHostView, Cell, TeamId } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import { TEAMS } from './map-helpers'
/** Display data only; no connection or gameplay action. */
export function hostFixture(params: URLSearchParams): { game: CdHostView; players: PartyPlayer[] } {
  const raw = Number(params.get('n') ?? 30), n = Number.isFinite(raw) ? Math.max(4, Math.min(50, Math.floor(raw))) : 30
  const ids: TeamId[] = params.get('teams') === '2' ? ['lua', 'song'] : ['lua', 'sen', 'tre', 'song']
  const requested = params.get('phase'), phase = requested === 'question' || requested === 'resolve' || requested === 'finished' ? requested : 'plant'
  const names = ['Nguyễn Minh An', 'Trần Ngọc Bình', 'Lê Hải Châu', 'Phạm Thùy Dương', 'Hoàng Đức Giang', 'Vũ Thanh Hà', 'Đỗ Quốc Huy', 'Bùi Bảo Khánh', 'Mai Linh', 'Đặng Anh Minh']
  const players = Array.from({ length: n }, (_, i) => ({ id: `preview-${i}`, name: `${names[i % names.length]}${i >= 10 ? ` ${Math.floor(i / 10) + 1}` : ''}`, connected: true }))
  const homes: Record<string, TeamId> = ids.length === 2 ? { '-3,0': 'lua', '3,0': 'song' } : { '-3,0': 'lua', '0,-3': 'sen', '3,0': 'tre', '0,3': 'song' }
  const markets: Record<string, string> = { '2,0': 'Chợ Đông', '-2,0': 'Chợ Tây', '0,2': 'Chợ Nam', '0,-2': 'Chợ Bắc', '2,-2': 'Chợ Đông Bắc', '-2,2': 'Chợ Tây Nam' }
  const cells: Cell[] = []
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 3) continue
    const id = `${q},${r}`, home = homes[id], market = markets[id], temple = id === '0,0'
    const owner = home ?? (q < -1 ? ids[0] : q > 1 ? ids[ids.length - 1] : r < -1 ? ids[1] : r > 1 ? ids[ids.length - 1] : null)
    cells.push({ id, q, r, kind: home ? 'home' : temple ? 'temple' : market ? 'market' : 'field', value: temple ? 3 : market ? 2 : 1, owner,
      ...(home ? { name: `Nhà ${TEAMS[home].name}` } : temple ? { name: 'Đình làng' } : market ? { name: market } : {}) })
  }
  const reveal = phase === 'resolve' || phase === 'finished'
  cells.find(c => c.id === '2,0')!.owner = ids[0]
  if (reveal) { cells.find(c => c.id === '2,0')!.owner = ids[1]; cells.find(c => c.id === '0,0')!.owner = ids[0] }
  const teams = ids.map(id => { const owned = cells.filter(c => c.owner === id), memberIds = players.filter((_, i) => ids[i % ids.length] === id).map(p => p.id); return { id, name: TEAMS[id].name, cellCount: owned.length, score: owned.reduce((v, c) => v + c.value, 0) + owned.length, correct: 12, memberIds, flagsThisRound: phase === 'question' ? 0 : Math.min(4, memberIds.length) } })
  const flagCount = teams.reduce((sum, t) => sum + t.flagsThisRound, 0)
  return { players, game: { phase, round: phase === 'finished' ? 8 : 3, totalRounds: 8, deadline: null, remainingMs: 12000, paused: false,
    answeredCount: Math.floor(n * .7), playerCount: n, teams, cells,
    question: { prompt: 'Phương thức nào giúp tiếp thu công nghệ hiệu quả nhất?', options: [{ id: 'a', text: 'Chỉ nhập máy móc' }, { id: 'b', text: 'Đào tạo nhân lực đi kèm chuyển giao' }, { id: 'c', text: 'Ngừng hợp tác' }, { id: 'd', text: 'Thuê ngoài toàn bộ' }] },
    ...(phase === 'plant' ? { plantedCount: Math.floor(flagCount * .6), flagCount } : {}),
    ...(reveal ? { correctOptionId: 'b', explanation: 'Đào tạo nhân lực giúp tiếp nhận, vận hành và làm chủ công nghệ được chuyển giao.', events: [{ kind: 'capture', cellId: '2,0', from: ids[0], to: ids[1] }, { kind: 'claim', cellId: '0,0', from: null, to: ids[0] }, { kind: 'hold', cellId: '-2,0', team: ids[0] }], strengths: [{ cellId: '2,0', team: ids[1], flags: 4 }, { cellId: '2,0', team: ids[0], flags: 2 }, { cellId: '0,0', team: ids[0], flags: 3 }, { cellId: '-2,0', team: ids[0], flags: 2 }] } : {}),
    ...(phase === 'finished' ? { teamRanking: [...teams].sort((a, b) => b.score - a.score).map((t, i) => ({ ...t, rank: i + 1 })), playerRanking: players.map((p, i) => ({ id: p.id, rank: i + 1, score: 1400 - i * 15, correct: Math.max(0, 8 - Math.floor(i / 8)), team: ids[i % ids.length] })) } : {}),
  } }
}
