import { useEffect, useId, useState } from 'react'
import type { DaoHostView } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'

function Palm({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}><path d="M0 0 C4 -30 2 -60 8 -86" stroke="#7a4f2a" strokeWidth="7" fill="none" strokeLinecap="round"/><g fill="#3f8a3c"><path d="M8 -86 C-20 -96 -40 -84 -52 -70 C-30 -80 -10 -80 8 -86Z"/><path d="M8 -86 C30 -100 54 -92 64 -78 C42 -86 24 -86 8 -86Z"/><path d="M8 -86 C-6 -110 -26 -114 -40 -108 C-20 -104 -6 -98 8 -86Z"/><path d="M8 -86 C20 -112 42 -118 54 -110 C36 -106 22 -98 8 -86Z"/></g></g>
}
const colors = ['#b96513', '#7560b5', '#b43f39', '#287a4c', '#256c95', '#aa4677', '#886238']
function tokenColor(id: string) { return colors[Array.from(id).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0) % colors.length] }
function initials(name: string) { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts.at(-1)![0] : name.slice(0, 2)).toLocaleUpperCase('vi') }
type Spot = { x: number; y: number }
function pack(index: number, count: number, cx: number, y: number, width: number, columns: number, step: number): Spot {
  const cols = Math.min(columns, count), row = Math.floor(index / cols), rowCount = Math.min(cols, count - row * cols)
  const spacing = width / columns
  return { x: cx + ((index % cols) - (rowCount - 1) / 2) * spacing, y: y + row * step }
}
function middleSpot(index: number, count: number, radius: number): Spot {
  if (count <= 30) {
    const columns = count <= 12 ? 6 : 10, rows = Math.ceil(count / columns), step = radius * 2 + 2
    return pack(index, count, 640, 559 - (rows - 1) * step / 2, 280, columns, step)
  }
  // Five staggered rows follow the sandbar ellipse, with room for all 50 players.
  const capacities = [8, 11, 12, 11, 8]
  const rows = capacities.map(cap => Math.floor(count * cap / 50))
  for (const row of [2, 1, 3, 0, 4]) { if (rows.reduce((a, b) => a + b, 0) < count) rows[row]++ }
  let row = 0, offset = index
  while (offset >= rows[row]) { offset -= rows[row]; row++ }
  return { x: 640 + (offset - (rows[row] - 1) / 2) * 24, y: 519 + row * 20 }
}
export function IslandScene({ game, players = [] }: { game?: DaoHostView; players?: PartyPlayer[] }) {
  const uid = useId().replace(/:/g, ''), [settledRound, setSettledRound] = useState<number | null>(null)
  useEffect(() => {
    if (game?.phase !== 'reveal') return
    const timer = window.setTimeout(() => setSettledRound(game.round), 800)
    return () => window.clearTimeout(timer)
  }, [game?.phase, game?.round])
  const reveal = game?.phase === 'reveal', settled = reveal && settledRound === game?.round
  const positions = game?.positions || []
  const groups: Record<string, typeof positions> = { middle: [], left: [], right: [], sea: [] }
  const destination = (p: typeof positions[number]) => {
    if (reveal && p.justRevived) return settled ? 'middle' : 'sea'
    if (p.state === 'sea' && !(reveal && p.justFell && !settled)) return 'sea'
    return reveal && p.choice !== undefined ? p.choice ? 'left' : 'right' : 'middle'
  }
  for (const p of positions) groups[destination(p)].push(p)
  const radius = positions.length > 30 ? 9 : positions.length > 12 ? 12 : 16
  const names = new Map(players.map(p => [p.id, p.name]))
  return <svg className="dao-island-scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Biển xanh, đảo ĐÚNG bên trái, đảo SAI bên phải và bãi cát ở giữa">
    <defs><linearGradient id={`${uid}-sky`} x2="0" y2="1"><stop stopColor="#7fc9e3"/><stop offset="1" stopColor="#cdeef5"/></linearGradient><linearGradient id={`${uid}-sea`} x2="0" y2="1"><stop stopColor="#2a93b8"/><stop offset="1" stopColor="#0f5b80"/></linearGradient><radialGradient id={`${uid}-sand`} cx=".5" cy=".35" r=".7"><stop stopColor="#f7e2b2"/><stop offset="1" stopColor="#deb574"/></radialGradient></defs>
    <rect width="1280" height="720" fill={`url(#${uid}-sky)`}/><path d="M0 300 Q160 286 320 300 T640 300 T960 300 T1280 300 V720 H0Z" fill={`url(#${uid}-sea)`}/>
    <g className="dao-waves" fill="none" stroke="#ffffff55" strokeWidth="3" strokeLinecap="round">{[[60,360],[1100,380],[560,640],[180,620],[980,680],[620,370]].map(([x,y]) => <path key={x} d={`M${x} ${y} q20 -8 40 0 t40 0`}/>)}</g>
    {[{ x: 250, label: 'ĐÚNG', truth: true }, { x: 1030, label: 'SAI', truth: false }].map(({ x, label, truth }) => <g key={label} className={`dao-island ${reveal && game?.reveal && !game.reveal.calm && game.reveal.truth !== truth ? 'dao-island-wrong' : ''}`}>
      <ellipse cx={x} cy="520" rx="220" ry="70" fill="#0b4f6f55"/><ellipse cx={x} cy="505" rx="210" ry="62" fill={`url(#${uid}-sand)`}/><path d={`M${x-180} 500 Q${x} 450 ${x+180} 500 Q${x} 470 ${x-180} 500Z`} fill="#4f9d4a"/>
      <Palm x={x-130} y={500}/><Palm x={x+130} y={505} flip/>
      <g transform={`translate(${x} 420)`}><path d="M0 8 V-70" stroke="#5b3a1f" strokeWidth="6"/><path d="M3 -70 h86 l-12 18 l12 18 H3Z" fill={truth ? '#2f9e5b' : '#e0574b'}/><text x="42" y="-46" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">{label}</text></g>
    </g>)}
    <ellipse cx="640" cy="559" rx="174" ry="48" fill="#e8c98d"/>
    {positions.map(p => {
      const group = destination(p), list = groups[group], index = list.indexOf(p)
      const spot = group === 'sea' ? pack(index, list.length, 640, 620, 1160, 17, 38) : group === 'middle' ? middleSpot(index, list.length, radius) : pack(index, list.length, group === 'left' ? 250 : 1030, 463, 330, 10, radius * 2 + 2)
      const name = names.get(p.id) || 'Bạn'
      return <g key={p.id} className="dao-token-position" style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}><title>{`${name} · ${p.state === 'sea' ? 'Dưới biển' : 'Trên đảo'} · ${p.score} điểm${reveal && p.choice !== undefined ? ` · Chọn ${p.choice ? 'ĐÚNG' : 'SAI'}` : ''}`}</title>
        <g className={`${group === 'sea' ? 'dao-bob' : ''} ${reveal && p.justRevived && settled ? 'dao-revived' : ''}`} style={{ animationDelay: `${index % 5 * -.4}s` }}>
          {group === 'sea' && <circle r={radius+5} fill="#e8f6fa" stroke="#f47935" strokeWidth="6" strokeDasharray="10 6"/>}
          <circle r={radius} fill={tokenColor(p.id)} stroke="#fffaf0" strokeWidth="2.5"/><text textAnchor="middle" y="4" fill="#fff" fontSize={radius < 15 ? 9 : 11} fontWeight="850">{initials(name)}</text>
          {reveal && p.justFell && settled && <g className="dao-splash" stroke="#d4f7ff" strokeWidth="3" fill="none"><ellipse rx="26" ry="8"/><path d="M-20 -4 l-9 -12 M20 -4 l9 -12 M0 -20 v-10"/></g>}
        </g>
      </g>
    })}
  </svg>
}
