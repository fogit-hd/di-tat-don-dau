import { useEffect, useId, useState } from 'react'
import type { DaoHostView } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
import { LAND_REGIONS, layoutLandTokens, layoutSeaTokens, playerHash, type LandRegion } from './token-layout'

function Palm({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}><path d="M0 0 C4 -30 2 -60 8 -86" stroke="#7a4f2a" strokeWidth="7" fill="none" strokeLinecap="round"/><g fill="#3f8a3c"><path d="M8 -86 C-20 -96 -40 -84 -52 -70 C-30 -80 -10 -80 8 -86Z"/><path d="M8 -86 C30 -100 54 -92 64 -78 C42 -86 24 -86 8 -86Z"/><path d="M8 -86 C-6 -110 -26 -114 -40 -108 C-20 -104 -6 -98 8 -86Z"/><path d="M8 -86 C20 -112 42 -118 54 -110 C36 -106 22 -98 8 -86Z"/></g></g>
}
const colors = ['#b96513', '#7560b5', '#b43f39', '#287a4c', '#256c95', '#aa4677', '#886238']
function tokenColor(id: string) { return colors[playerHash(id) % colors.length] }
function initials(name: string) { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts.at(-1)![0] : name.slice(0, 2)).toLocaleUpperCase('vi') }
export function IslandScene({ game, players = [], fit = 'cover', backgroundOnly = false }: { game?: DaoHostView; players?: PartyPlayer[]; fit?: 'cover' | 'contain'; backgroundOnly?: boolean }) {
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
  const layouts = Object.fromEntries(Object.entries(groups).map(([group,list]) => [group, group === 'sea' ? layoutSeaTokens(list.map(p => p.id)) : layoutLandTokens(list.map(p => p.id), group as LandRegion)]))
  const names = new Map(players.map(p => [p.id, p.name]))
  return <svg className="dao-island-scene" viewBox="0 0 1280 720" preserveAspectRatio={fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'} role="img" aria-label={backgroundOnly ? 'Bầu trời và biển xanh' : 'Biển xanh, đảo ĐÚNG bên trái, đảo SAI bên phải và bãi cát ở giữa'}>
    <defs><linearGradient id={`${uid}-sky`} x2="0" y2="1"><stop stopColor="#7fc9e3"/><stop offset="1" stopColor="#cdeef5"/></linearGradient><linearGradient id={`${uid}-sea`} x2="0" y2="1"><stop stopColor="#2a93b8"/><stop offset="1" stopColor="#0f5b80"/></linearGradient><radialGradient id={`${uid}-sand`} cx=".5" cy=".35" r=".7"><stop stopColor="#f7e2b2"/><stop offset="1" stopColor="#deb574"/></radialGradient></defs>
    <rect width="1280" height="720" fill={`url(#${uid}-sky)`}/><path d="M0 300 Q160 286 320 300 T640 300 T960 300 T1280 300 V720 H0Z" fill={`url(#${uid}-sea)`}/>
    <g className="dao-waves" fill="none" stroke="#ffffff55" strokeWidth="3" strokeLinecap="round">{[[60,360],[1100,380],[560,640],[180,620],[980,680],[620,370]].map(([x,y]) => <path key={x} d={`M${x} ${y} q20 -8 40 0 t40 0`}/>)}</g>
    {!backgroundOnly && [{ region: 'left' as const, label: 'ĐÚNG', truth: true }, { region: 'right' as const, label: 'SAI', truth: false }].map(({ region, label, truth }) => { const {x,y,rx,ry,palms} = LAND_REGIONS[region]; return <g key={label} className={`dao-island ${reveal && game?.reveal && !game.reveal.calm && game.reveal.truth !== truth ? 'dao-island-wrong' : ''}`}>
      <ellipse cx={x} cy={y+14} rx={rx+10} ry={ry+4} fill="#0b4f6f55"/><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${uid}-sand)`}/><path d={`M${x-180} ${y-5} Q${x} ${y-55} ${x+180} ${y-5} Q${x} ${y-35} ${x-180} ${y-5}Z`} fill="#4f9d4a"/>
      {palms.map((p,i) => <Palm key={p.x} x={p.x} y={p.y} flip={i===1}/>)}
      <g className="dao-island-flag" transform={`translate(${truth ? 90 : 1200} 430)`}><path d="M0 8 V-70" stroke="#5b3a1f" strokeWidth="6"/><path d={truth ? 'M3 -70 h86 l-12 18 l12 18 H3Z' : 'M-3 -70 h-86 l12 18 l-12 18 H-3Z'} fill={truth ? '#2f9e5b' : '#e0574b'}/><text x={truth ? 42 : -42} y="-46" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">{label}</text></g>
    </g> })}
    {!backgroundOnly && <ellipse cx={LAND_REGIONS.middle.x} cy={LAND_REGIONS.middle.y} rx={LAND_REGIONS.middle.rx} ry={LAND_REGIONS.middle.ry} fill="#e8c98d"/>}
    {!backgroundOnly && positions.map(p => {
      const group = destination(p), spot = layouts[group].get(p.id)!, radius = spot.radius
      const name = names.get(p.id) || 'Bạn'
      return <g key={p.id} className="dao-token-position" style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}><title>{`${name} · ${p.state === 'sea' ? 'Dưới biển' : 'Trên đảo'} · ${p.score} điểm${reveal && p.choice !== undefined ? ` · Chọn ${p.choice ? 'ĐÚNG' : 'SAI'}` : ''}`}</title>
        <g className={`${group === 'sea' ? 'dao-bob' : ''} ${reveal && p.justRevived && settled ? 'dao-revived' : ''}`} style={{ animationDelay: `${spot.delay}s` }}>
          {group === 'sea' && <circle r={radius+5} fill="#e8f6fa" stroke="#f47935" strokeWidth="6" strokeDasharray="10 6"/>}
          <circle r={radius} fill={tokenColor(p.id)} stroke="#fffaf0" strokeWidth="2.5"/><text textAnchor="middle" y="4" fill="#fff" fontSize={radius < 15 ? 10 : 12} fontWeight="850">{initials(name)}</text>
          {reveal && p.justFell && settled && <g className="dao-splash" stroke="#d4f7ff" strokeWidth="3" fill="none"><ellipse rx="26" ry="8"/><path d="M-20 -4 l-9 -12 M20 -4 l9 -12 M0 -20 v-10"/></g>}
        </g>
      </g>
    })}
  </svg>
}
