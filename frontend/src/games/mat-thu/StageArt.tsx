import type { ColorId, SymbolId } from './contracts'
import { COLOR_HEX, COLOR_LABEL, isSymbol, SYMBOL_LABEL } from './cipher'

/** Hand-drawn glyphs; the label always travels with the glyph so shape is never the only cue. */
export function SymbolGlyph({ symbol, size = 28 }: { symbol: SymbolId; size?: number }) {
  return <svg className={`mt-glyph mt-glyph-${symbol}`} width={size} height={size} viewBox="-16 -16 32 32" aria-hidden="true">
    {symbol === 'sun' && <g><circle r="7" fill="#f2b632"/>{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-10V-14" stroke="#f2b632" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45})`}/>)}</g>}
    {symbol === 'moon' && <path d="M4-13A13 13 0 1 0 12 7 10 10 0 1 1 4-13Z" fill="#cfd8f5"/>}
    {symbol === 'star' && <path d="M0-14 4-4 14-4 6 2 9 13 0 6-9 13-6 2-14-4-4-4Z" fill="#ffd96b"/>}
    {symbol === 'flower' && <g>{Array.from({ length: 5 }, (_, i) => <ellipse key={i} cy="-7" rx="5" ry="7" fill="#f28bb3" transform={`rotate(${i * 72})`}/>)}<circle r="4" fill="#ffd96b"/></g>}
  </svg>
}
export function KeyFace({ keyId, size = 30 }: { keyId: string; size?: number }) {
  if (isSymbol(keyId)) return <span className="mt-keyface"><SymbolGlyph symbol={keyId} size={size}/><span>{SYMBOL_LABEL[keyId]}</span></span>
  const color = keyId as ColorId
  return <span className="mt-keyface"><svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2 27 9v12L15 28 3 21V9Z" fill={COLOR_HEX[color]} stroke="#1b140c" strokeWidth="2"/></svg><span>{COLOR_LABEL[color] ?? keyId}</span></span>
}

export type ChestState = 'idle' | 'solving' | 'sent' | 'backup' | 'open' | 'golden' | 'locked'
export function Chest({ state, size = 96 }: { state: ChestState; size?: number }) {
  const gold = state === 'golden', open = state === 'open' || gold
  const body = gold ? '#e9b83b' : '#8a5a2e', band = gold ? '#a6760f' : '#4a3018'
  return <svg className={`mt-chest mt-chest-${state}`} width={size} height={size * .8} viewBox="0 0 100 80" aria-hidden="true">
    {gold && <g className="mt-sparks">{[[12, 10], [88, 14], [50, 2], [20, 40], [82, 42]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 5}l1.5 3.5 3.5 1.5-3.5 1.5L${x} ${y + 5}l-1.5-3.5-3.5-1.5 3.5-1.5Z`} fill="#fff3b0"/>)}</g>}
    {open && <ellipse cx="50" cy="38" rx="30" ry="10" fill={gold ? '#fff3b0' : '#ffd88a'} opacity=".8" className="mt-glow"/>}
    <rect x="14" y="38" width="72" height="36" rx="4" fill={body} stroke={band} strokeWidth="3"/>
    <path d="M14 50H86M14 62H86" stroke={band} strokeWidth="2" opacity=".5"/>
    <path d="M28 38V74M72 38V74" stroke={band} strokeWidth="5"/>
    <g className="mt-lid" style={{ transformOrigin: '14px 38px', transform: open ? 'rotate(-28deg)' : undefined }}>
      <path d="M14 38V26Q14 12 50 12Q86 12 86 26V38Z" fill={body} stroke={band} strokeWidth="3"/>
      <path d="M28 14V38M72 14V38" stroke={band} strokeWidth="5"/>
    </g>
    <rect x="42" y="36" width="16" height="16" rx="3" fill={gold ? '#fff0b8' : '#d9b46a'} stroke={band} strokeWidth="2"/>
    {state === 'sent' && <text x="50" y="49" textAnchor="middle" fontSize="12" fontWeight="900" fill="#2b1d0e" fontFamily="system-ui">?</text>}
    {state === 'locked' && <g stroke="#d4d4d4" strokeWidth="3" fill="none"><path d="M10 44 90 70M10 70 90 44"/></g>}
    {state === 'backup' && <path d="M62 20h22v14H62z" fill="#f6ead0" stroke="#4a3018" strokeWidth="2"/>}
    {(state === 'solving' || state === 'idle') && <path d="M46 44a4 4 0 1 1 8 0l-2 6h-4z" fill={band}/>}
  </svg>
}

export function Campfire({ size = 120 }: { size?: number }) {
  return <svg className="mt-fire" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="104" rx="46" ry="8" fill="#ff9a3c" opacity=".25"/>
    <path d="M24 104 96 86M24 86 96 104" stroke="#6b4425" strokeWidth="10" strokeLinecap="round"/>
    <path className="mt-flame mt-flame-1" d="M60 22C80 50 90 66 78 88Q60 100 42 88C30 70 44 54 60 22Z" fill="#f0662c"/>
    <path className="mt-flame mt-flame-2" d="M60 46C72 64 76 74 68 88Q60 94 52 88C44 76 52 64 60 46Z" fill="#ffc23d"/>
  </svg>
}

export function ForestArt() {
  return <svg viewBox="0 0 560 420" role="img" aria-label="Trại hè trong rừng đêm: lửa trại, lều vải và rương gỗ khoá mật thư">
    <defs><radialGradient id="mt-sky" cy="0.9"><stop offset="0" stopColor="#3b3561"/><stop offset="1" stopColor="#0f1426"/></radialGradient></defs>
    <rect width="560" height="420" rx="14" fill="url(#mt-sky)"/>
    {[[60, 40], [140, 70], [230, 30], [330, 60], [420, 26], [500, 80], [280, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="#fff6d0"/>)}
    <path d="M470 50a26 26 0 1 0 22 40 20 20 0 1 1-22-40Z" fill="#f4efd0"/>
    {[20, 90, 440, 510].map((x, i) => <path key={x} d={`M${x} 330l40-${150 + (i % 2) * 40} 40 ${150 + (i % 2) * 40}Z`} fill="#13301f"/>)}
    <path d="M0 330Q280 290 560 330V420H0Z" fill="#1d3a26"/>
    <path d="M110 330 170 250 230 330Z" fill="#c9773b"/><path d="M170 250 158 330H182Z" fill="#7a3e1c"/>
    <g transform="translate(250 250)"><path d="M10 84 70 70M10 70 70 84" stroke="#6b4425" strokeWidth="8" strokeLinecap="round"/><path d="M40 10C56 34 64 48 54 66Q40 76 26 66C18 52 28 36 40 10Z" fill="#f0662c"/><path d="M40 32C50 46 52 54 46 66Q40 70 34 66C28 56 34 46 40 32Z" fill="#ffc23d"/></g>
    <g transform="translate(360 280)"><rect y="16" width="80" height="40" rx="4" fill="#8a5a2e" stroke="#4a3018" strokeWidth="3"/><path d="M0 16V8Q0 0 40 0Q80 0 80 8V16Z" fill="#8a5a2e" stroke="#4a3018" strokeWidth="3"/><rect x="32" y="12" width="16" height="16" rx="3" fill="#d9b46a" stroke="#4a3018" strokeWidth="2"/></g>
    <g transform="translate(330 220) rotate(-8)"><rect width="76" height="40" rx="3" fill="#f6ead0"/><text x="38" y="26" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2b1d0e" fontFamily="system-ui">MẬT THƯ</text></g>
    <text x="280" y="404" textAnchor="middle" fontFamily="system-ui" fontSize="15" fill="#e7e2c8">Mỗi người một mảnh · Cả đội mới mở được rương</text>
  </svg>
}
