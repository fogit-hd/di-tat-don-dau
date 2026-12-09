import type { Lot } from './contracts'
import { multiplierLabel } from './market'

export function Coin({ size = 22 }: { size?: number }) {
  return <svg className="pc-coin" width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true"><circle r="11" fill="#e9b83b" stroke="#9a6a12" strokeWidth="2"/><rect x="-3.5" y="-3.5" width="7" height="7" fill="none" stroke="#9a6a12" strokeWidth="2"/></svg>
}

/** Decorative thatched roof with hanging lanterns; purely visual. */
export function Roof() {
  return <div className="pc-roof" aria-hidden="true"><div className="pc-thatch"/><div className="pc-lanterns">{Array.from({ length: 5 }, (_, i) => <i key={i} style={{ animationDelay: `${i * .4}s` }}/>)}</div></div>
}

export function LotCard({ lot, round, totalRounds, compact = false }: { lot: Lot; round?: number; totalRounds?: number; compact?: boolean }) {
  return <section className={`pc-lot ${compact ? 'pc-lot-compact' : ''}`} aria-label={`Sạp ${lot.topicLabel}, ${lot.difficulty}, hệ số ${multiplierLabel(lot.multiplier)}`}>
    {round !== undefined && <small>Phiên {round}/{totalRounds} · Sạp đang bày</small>}
    <h2>{lot.topicLabel}</h2>
    <div className="pc-tags"><span className={`pc-tag pc-tag-${lot.difficulty === 'Khó' ? 'hard' : 'easy'}`}>Câu {lot.difficulty.toLowerCase()}</span><span className="pc-tag pc-tag-mult">{multiplierLabel(lot.multiplier)}</span></div>
    {!compact && <p>Đúng: nhận lại giá × {String(lot.multiplier).replace('.', ',')}. Sai: mất giá đã trả.</p>}
  </section>
}

export function MarketArt() {
  return <svg viewBox="0 0 560 420" role="img" aria-label="Phiên chợ quê buổi tối: mái lá, đèn lồng đỏ, quầy gỗ bày sạp và những đồng xu vàng">
    <defs><radialGradient id="pc-glow"><stop offset="0" stopColor="#ffb46a"/><stop offset="1" stopColor="#d8402f"/></radialGradient></defs>
    <rect width="560" height="420" rx="14" fill="#2a1d14"/>
    <path d="M20 40H540L510 120H50Z" fill="#c99a4b"/>
    {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${34 + i * 19} 42l-6 76`} stroke="#8f6a2c" strokeWidth="3"/>)}
    <path d="M70 120V330M490 120V330" stroke="#7a4b25" strokeWidth="12"/>
    {[110, 200, 280, 360, 450].map((x, i) => <g key={x}><path d={`M${x} 120v${18 + (i % 2) * 10}`} stroke="#5c3518" strokeWidth="2"/><rect x={x - 14} y={136 + (i % 2) * 10} width="28" height="36" rx="12" fill="url(#pc-glow)"/><path d={`M${x - 8} ${172 + (i % 2) * 10}h16`} stroke="#5c3518" strokeWidth="3"/></g>)}
    <g transform="translate(170 196) rotate(-3)"><rect width="220" height="104" rx="10" fill="#f6ead0" stroke="#a8703c" strokeWidth="6"/><text x="110" y="44" textAnchor="middle" fontFamily="system-ui" fontSize="22" fontWeight="800" fill="#2d1e10">Sạp kiến thức</text><rect x="58" y="58" width="104" height="32" rx="16" fill="#e9b83b"/><text x="110" y="81" textAnchor="middle" fontFamily="system-ui" fontSize="21" fontWeight="900" fill="#2d1e10">×2,5</text></g>
    <path d="M40 318H520V380H40Z" fill="#a8703c"/><path d="M40 318H520" stroke="#5c3518" strokeWidth="8"/>
    {[[110, 300], [140, 306], [125, 290], [420, 302], [448, 296], [436, 284]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="13" fill="#e9b83b" stroke="#9a6a12" strokeWidth="2"/><rect x="-4" y="-4" width="8" height="8" fill="none" stroke="#9a6a12" strokeWidth="2"/></g>)}
    <text x="280" y="406" textAnchor="middle" fontFamily="system-ui" fontSize="15" fill="#e8d6b4">Trả giá kín · Đúng thì lãi · Sai thì mất</text>
  </svg>
}

/** Stack height follows the podium rank only; it is decoration, not a value. */
export function CoinStack({ coins }: { coins: number }) {
  return <svg className="pc-stack" viewBox={`-26 ${-8 - coins * 9} 52 ${coins * 9 + 20}`} aria-hidden="true">{Array.from({ length: coins }, (_, i) => <g key={i} transform={`translate(${(i % 2) * 3 - 1.5} ${-i * 9})`}><ellipse cy="4" rx="22" ry="7" fill="#9a6a12"/><ellipse rx="22" ry="7" fill="#e9b83b" stroke="#9a6a12" strokeWidth="1.5"/></g>)}</svg>
}
export function CoinRain() {
  return <div className="pc-rain" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * .53) % 4}s`, animationDuration: `${3.5 + (i % 4) * .6}s` }}/>)}</div>
}
/** One pip per active trader; lit pips are bids already sealed. */
export function BidMeter({ count, total }: { count: number; total: number }) {
  return <div className="pc-meter" role="img" aria-label={`Đã trả giá ${count}/${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < count ? 'on' : ''}/>)}</div>
}
