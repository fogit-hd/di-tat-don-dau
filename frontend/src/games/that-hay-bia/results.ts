import type { CardView } from './contracts'
export function bestBluffers(cards: CardView[]): string[] {
  const eligible = cards.filter(c => !c.hidden && !c.isTruth && c.authorIds?.length && (c.fooled ?? 0) > 0)
  const most = Math.max(0, ...eligible.map(c => c.fooled ?? 0))
  return [...new Set(eligible.filter(c => c.fooled === most).flatMap(c => c.authorIds ?? []))]
}
