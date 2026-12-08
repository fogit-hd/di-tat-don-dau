import type { TeamId } from './contracts'
import { TEAMS } from './map-helpers'
/** Original paths from the approved static village reference. */
export function TeamPattern({ team }: { team: TeamId }) {
  if (team === 'lua') return <path d="M0 12V-10M0-8c-6-2-7-7-6-10M0-3c6-2 7-7 6-10M0 2c-6-2-7-7-6-10M0 7c6-2 7-7 6-10" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
  if (team === 'sen') return <path d="M0 10c-9-2-11-10-8-16 3 4 6 6 8 12 2-6 5-8 8-12 3 6 1 14-8 16z" fill="currentColor"/>
  if (team === 'tre') return <path d="M-4 12V-12M4 12V-12M-6-4h4M2 4h4" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
  return <path d="M-12-3c4-4 8 4 12 0s8 4 12 0M-12 6c4-4 8 4 12 0s8 4 12 0" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round"/>
}
export function TeamBadge({ team }: { team: TeamId }) { return <span className="cd-badge"><svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-20 17-10 17 10 0 20-17 10-17-10Z" fill={TEAMS[team].color}/><g color="#fff"><TeamPattern team={team}/></g></svg><span>Làng {TEAMS[team].name}</span></span> }
export function Temple() { return <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M-17-3Q-7-6 0-14Q7-6 17-3ZM-12-2V9H12V-2M-5 9V0H5V9M-17 11H17"/><path d="M-19-4-15-8M19-4 15-8"/></g> }
export function StageArt() {
  const teams: TeamId[] = ['lua', 'sen', 'tre', 'song']
  return <svg viewBox="0 0 560 450" role="img" aria-label="Đồng bằng lục giác của bốn làng, cùng hướng về đình làng"><path d="M20 355Q140 390 280 365T540 370" stroke="#9cc7d8" strokeWidth="35" fill="none"/>
    {Array.from({ length: 7 }, (_, i) => i - 3).flatMap(q => Array.from({ length: 7 }, (_, i) => i - 3).filter(r => Math.abs(q + r) <= 3).map(r => {
      const x = 280 + 60 * (q + r / 2), y = 220 + 52 * r, team = teams[((q < 0 ? 0 : 2) + (r < 0 ? 0 : 1)) % 4]
      return <g key={`${q},${r}`} transform={`translate(${x} ${y})`}><path d="M0-33 28-16 28 16 0 33-28 16-28-16Z" fill={q === 0 && r === 0 ? '#f4ecd6' : TEAMS[team].color} stroke="#6f784b" strokeWidth="2"/>{q === 0 && r === 0 ? <Temple/> : <g color="#fff" opacity=".7"><TeamPattern team={team}/></g>}</g>
    }))}<text x="280" y="433" textAnchor="middle" fontSize="17" fontFamily="system-ui" fill="#304d32">Lúa · Sen · Tre · Sông</text></svg>
}
