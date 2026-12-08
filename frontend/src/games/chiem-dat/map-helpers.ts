import type { Cell, LandEvent, Strength, TeamId } from './contracts'
export const TEAMS: Record<TeamId, { name: string; color: string }> = {
  lua: { name: 'Lúa', color: '#e0a82e' }, sen: { name: 'Sen', color: '#d9578a' },
  tre: { name: 'Tre', color: '#3f9a4f' }, song: { name: 'Sông', color: '#2f78c4' },
}
export const HEX_SIZE = 36
export function hexPosition(q: number, r: number, size = HEX_SIZE) { return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r } }
export function hexPoints(size = HEX_SIZE) { return Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${size * Math.cos(a)},${size * Math.sin(a)}` }).join(' ') }
export function hexBounds(radius = 3, size = HEX_SIZE) {
  const width = (radius * 2 + 1) * size * Math.sqrt(3), height = (radius * 3 + 2) * size
  return { x: -width / 2, y: -height / 2, width, height }
}
export function cellName(cell?: Cell) { return cell?.name || (cell ? `ruộng (${cell.q},${cell.r})` : 'ô đất') }
export function eventSentence(event: LandEvent, cells: Cell[]) {
  const name = cellName(cells.find(c => c.id === event.cellId))
  return event.kind === 'hold' ? `${TEAMS[event.team].name} giữ vững ${name}` : event.kind === 'capture' && event.from
    ? `${TEAMS[event.to].name} cướp ${name} từ ${TEAMS[event.from].name}` : `${TEAMS[event.to].name} chiếm ${name}`
}
export function targetLabel(cell: Cell, target: boolean, flags: Strength[] = [], ownTeam?: TeamId) {
  return [cellName(cell), cell.owner ? `của làng ${TEAMS[cell.owner].name}` : 'chưa có chủ', ...(target ? ['cắm được'] : []),
    ...flags.map(f => `${f.flags} cờ ${f.team === ownTeam ? 'làng bạn' : `làng ${TEAMS[f.team].name}`}`)].join(', ')
}
