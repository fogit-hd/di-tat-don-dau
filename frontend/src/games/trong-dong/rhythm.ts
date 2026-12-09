import type { Pad, Pattern } from './contracts'
/** Display-only mirror of the server judge, for instant feedback on the phone. Points come from the server. */
export const PERFECT_MS = 90, GOOD_MS = 180, MATCH_MS = 250
export const PAD_LABEL: Record<Pad, string> = { t: 'Tùng', c: 'Cắc' }
export const noteTime = (p: Pattern, slot: number) => p.startAt + (p.leadSlots + slot) * p.slotMs
export const takeEnd = (p: Pattern) => p.startAt + (p.leadSlots + p.slots + 2) * p.slotMs
export type Hit = 'perfect' | 'good' | 'miss' | 'stray'
export const HIT_LABEL: Record<Hit, string> = { perfect: 'Chuẩn!', good: 'Được', miss: 'Trượt', stray: 'Lạc nhịp' }
/** Judge one tap against the nearest note not yet used; mutates `used`. */
export function judgeTap(p: Pattern, at: number, pad: Pad, offset: number, used: Set<number>): { hit: Hit; index: number } {
  const t = at - offset
  let best = -1
  p.notes.forEach((n, i) => { const d = Math.abs(noteTime(p, n.slot) - t); if (!used.has(i) && d <= MATCH_MS && (best < 0 || d < Math.abs(noteTime(p, p.notes[best].slot) - t))) best = i })
  if (best < 0) return { hit: 'stray', index: -1 }
  used.add(best)
  const d = Math.abs(noteTime(p, p.notes[best].slot) - t)
  return { hit: p.notes[best].pad !== pad ? 'miss' : d <= PERFECT_MS ? 'perfect' : d <= GOOD_MS ? 'good' : 'miss', index: best }
}
/** Count-in beat (1–4) during the lead, else null. */
export function countIn(p: Pattern, now: number) {
  const slot = (now - p.startAt) / p.slotMs
  return slot >= 0 && slot < p.leadSlots ? Math.floor(slot / 2) + 1 : null
}
export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`
export const formatPoints = (n: number) => n.toLocaleString('vi-VN')
