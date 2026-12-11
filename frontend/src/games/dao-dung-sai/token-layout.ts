export type TokenSpot = { x: number; y: number; radius: number; row: number; delay: number }
export const LAND_REGIONS = {
  middle: { x: 640, y: 510, rx: 185, ry: 80, palms: [] },
  left: { x: 250, y: 480, rx: 210, ry: 80, palms: [{ x: 70, y: 480 }, { x: 430, y: 480 }] },
  right: { x: 1030, y: 480, rx: 210, ry: 80, palms: [{ x: 850, y: 480 }, { x: 1210, y: 480 }] },
} as const
export type LandRegion = keyof typeof LAND_REGIONS
export function playerHash(id: string) {
  let hash = Array.from(id).reduce((value, c) => Math.imul(value ^ c.codePointAt(0)!, 16777619) >>> 0, 2166136261)
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d)
  return (hash ^ (hash >>> 15)) >>> 0
}
function distribute(count: number, capacities: number[]) {
  const total = capacities.reduce((a,b) => a+b,0), rows = capacities.map(cap => Math.floor(count * cap / total))
  const order = capacities.map((_,i) => i).sort((a,b) => Math.abs(a-(rows.length-1)/2)-Math.abs(b-(rows.length-1)/2))
  let left = count - rows.reduce((a,b) => a+b,0)
  for (const row of order) { if (left && rows[row] < capacities[row]) { rows[row]++; left-- } }
  return rows
}
/** Centered rows inset from the ellipse edge and the two outer palm bases. */
export function layoutLandTokens(ids: string[], region: LandRegion) {
  const count = ids.length, radius = count > 30 ? 11 : count > 12 ? 13 : 16
  const capacities = count > 30 ? [8,11,12,11,8] : count > 12 ? [5,8,9,8,5] : [4,5,4]
  const rows = distribute(count, capacities), step = radius === 13 ? 29 : radius * 2 + 4
  const ellipse = LAND_REGIONS[region], spots = new Map<string, TokenSpot>()
  const sorted = [...ids].sort()
  let index = 0
  for (const [row, size] of rows.entries()) for (let col=0; col<size; col++) {
    const id = sorted[index++]
    spots.set(id, { x: ellipse.x + (col-(size-1)/2)*step, y: ellipse.y + (row-(rows.length-1)/2)*step, radius, row, delay: 0 })
  }
  return spots
}
/** Three water bands avoid land, the central reveal panel and the reserved y>=656 footer. */
export function layoutSeaTokens(ids: string[]) {
  const sorted = [...ids].sort(), bands = ids.length > 30 ? [0,1,2] : [1,2]
  const rows = distribute(ids.length, bands.map(row => [14,16,20][row]))
  const spots = new Map<string, TokenSpot>()
  let index = 0
  for (const [bandIndex, size] of rows.entries()) {
    const row = bands[bandIndex]
    for (let col=0; col<size; col++) {
      const id = sorted[index++], hash = playerHash(id)
      let x: number
      if (row === 2) x = 640 + (col-(size-1)/2)*60
      else {
        const left = Math.ceil(size/2), sideCount = col < left ? left : size-left
        const sideIndex = col < left ? col : col-left
        const center = row === 0 ? (col < left ? 180 : 1100) : (col < left ? 232 : 1048)
        x = center + (sideIndex-(sideCount-1)/2)*(row === 0 ? 40 : 48)
      }
      spots.set(id, { x: x + (hash%17-8)/10, y: [331,586,630][row] + ((hash>>>5)%31-15)/10, radius: 11, row, delay: -(hash%5700)/1000 })
    }
  }
  return spots
}
