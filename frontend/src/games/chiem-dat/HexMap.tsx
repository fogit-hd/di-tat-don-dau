import type { Cell, LandEvent, Strength, TeamId } from './contracts'
import { hexBounds, hexPoints, hexPosition, targetLabel, TEAMS } from './map-helpers'
import { TeamPattern, Temple } from './StageArt'
export type HexMapProps = { cells: Cell[]; targets?: Set<string>; badges?: Strength[]; events?: LandEvent[]; selected?: string; ownTeam?: TeamId; onPick?: (id: string) => void }
export function HexMap({ cells, targets, badges = [], events = [], selected, ownTeam, onPick }: HexMapProps) {
  const b = hexBounds()
  return <svg className="cd-map" viewBox={`${b.x} ${b.y} ${b.width} ${b.height}`} role="group" aria-label="Bản đồ các làng">
    {cells.map(cell => {
      const { x, y } = hexPosition(cell.q, cell.r), target = !!targets?.has(cell.id), clickable = target && !!onPick
      const flags = badges.filter(b => b.cellId === cell.id), event = events.find(e => e.cellId === cell.id)
      return <g key={cell.id} transform={`translate(${x} ${y})`} className={`cd-cell ${target ? 'cd-target' : ''} ${selected === cell.id ? 'cd-picked' : ''} ${event ? `cd-${event.kind}` : ''}`}
        role={clickable ? 'button' : undefined} tabIndex={clickable ? 0 : undefined} aria-pressed={clickable ? selected === cell.id : undefined}
        aria-label={targetLabel(cell, target, flags, ownTeam)} onClick={clickable ? () => onPick(cell.id) : undefined}
        onKeyDown={clickable ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(cell.id) } } : undefined}>
        <title>{targetLabel(cell, target, flags, ownTeam)}</title>
        <polygon className="cd-land" points={hexPoints(35)} fill={cell.owner ? TEAMS[cell.owner].color : '#d9cfa4'}/>
        {cell.owner && <g opacity=".38" color="#fff" transform="translate(0 -7)"><TeamPattern team={cell.owner}/></g>}
        {cell.kind === 'temple' && <g color="#343c28"><Temple/></g>}
        <text className="cd-cell-name" y={cell.kind === 'home' ? 20 : 17}>{cell.kind === 'home' ? 'NHÀ' : cell.kind === 'market' ? cell.name : cell.kind === 'temple' ? 'Đình làng' : ''}</text>
        {(cell.kind === 'temple' || cell.kind === 'market') && <text className="cd-cell-value" y="28">×{cell.value}</text>}
        {event?.kind === 'hold' && <path className="cd-shield" d="M0-28 22-19V0Q20 18 0 28Q-20 18-22 0V-19Z"/>}
        {selected === cell.id && <text y="-12" className="cd-selected-mark">✓</text>}
        {flags.map((flag, i) => <g key={flag.team} transform={`translate(${flags.length === 1 ? 0 : i % 2 === 0 ? -13 : 13} ${-25 + Math.floor(i / 2) * 16})`} aria-label={`${TEAMS[flag.team].name}: ${flag.flags} cờ`}><title>{`${TEAMS[flag.team].name}: ${flag.flags} cờ`}</title><rect x="-12" y="-8" width="24" height="15" rx="3" fill={TEAMS[flag.team].color} stroke="#253623" strokeWidth="1"/><g transform="translate(-7 0) scale(.35)" color="#fff"><TeamPattern team={flag.team}/></g><text className="cd-flag-count" x="4" y="3">{flag.flags}</text></g>)}
      </g>
    })}
  </svg>
}
