/** Pure display helpers. The server decides every coin; these only format and preview. */
export const BID_CAP = 500
export function formatCoins(n: number) {
  const sign = n < 0 ? '−' : ''
  return `${sign}${String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} xu`
}
export function signedCoins(n: number) { return n >= 0 ? `+${formatCoins(n)}` : formatCoins(n) }
export function multiplierLabel(m: number) { return `×${String(m).replace('.', ',')}` }
export function profitHint(amount: number, multiplier: number) {
  return { gain: Math.floor(amount * multiplier / 10) * 10 - amount, loss: amount }
}
export function clampBid(value: number, maxBid: number) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(Math.floor(maxBid / 10) * 10, Math.floor(value / 10) * 10))
}
export function quickBids(maxBid: number) {
  return [0, 100, 200, 300].map(v => ({ label: String(v), value: clampBid(v, maxBid) })).concat({ label: 'Tối đa', value: clampBid(maxBid, maxBid) })
}
export function nameOf(names: Map<string, string>, id: string) { return names.get(id) || 'Người chơi' }
