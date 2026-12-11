import type { ReactNode } from 'react'
import type { Pattern } from './contracts'
import { noteTime, percent } from './rhythm'

const C = 200
const polar = (r: number, deg: number) => [C + r * Math.cos((deg - 90) * Math.PI / 180), C + r * Math.sin((deg - 90) * Math.PI / 180)] as const

/** Hand-drawn Lạc bird in flight: long beak, crest and spread tail. */
export function LacBird({ x, y, angle, scale = 1 }: { x: number; y: number; angle: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <path d="M-14 0Q-6-5 4-3L18-4 6 0Q-2 4-10 6L-16 10-13 2Z" fill="#5a3a12"/>
    <path d="M-2-3-8-12-4-11 2-4Z" fill="#5a3a12"/><path d="M2-3 0-9 4-8Z" fill="#5a3a12"/>
  </g>
}
function Star({ points = 14, r = 34 }: { points?: number; r?: number }) {
  const d = Array.from({ length: points * 2 }, (_, i) => { const [x, y] = polar(i % 2 ? r * .42 : r, i * 180 / points); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` }).join('') + 'Z'
  return <path d={d} fill="#ffe7a3" stroke="#8a5a17" strokeWidth="1.5"/>
}

/** Đông Sơn-style drum face. `beat` changes on each hit to replay the glow. */
export function BronzeDrum({ size = 400, beat = 0, children, label = 'Mặt trống đồng' }: { size?: number; beat?: number; children?: ReactNode; label?: string }) {
  return <svg className="td-drum" width={size} height={size} viewBox="0 0 400 400" role="img" aria-label={label}>
    <defs>
      <radialGradient id="td-bronze" cx=".45" cy=".4"><stop offset="0" stopColor="#e7b55c"/><stop offset=".6" stopColor="#b07a2c"/><stop offset="1" stopColor="#6e4614"/></radialGradient>
      <radialGradient id="td-glow"><stop offset="0" stopColor="#fff3c4" stopOpacity=".95"/><stop offset="1" stopColor="#ffcf5c" stopOpacity="0"/></radialGradient>
    </defs>
    <circle cx={C} cy={C} r="196" fill="url(#td-bronze)" stroke="#4a2d0b" strokeWidth="4"/>
    {[178, 150, 118, 92, 62, 44].map((r, i) => <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="#5a3a12" strokeWidth={i % 2 ? 1.5 : 3} opacity=".8"/>)}
    <g opacity=".75">{Array.from({ length: 36 }, (_, i) => { const [x, y] = polar(164, i * 10); return <circle key={i} cx={x} cy={y} r="5" fill="none" stroke="#5a3a12" strokeWidth="1.5"/> })}</g>
    <g opacity=".7">{Array.from({ length: 24 }, (_, i) => { const [x1, y1] = polar(66, i * 15), [x2, y2] = polar(88, i * 15 + 7.5); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#5a3a12" strokeWidth="1.5"/> })}</g>
    <g className="td-birds">{Array.from({ length: 10 }, (_, i) => { const deg = i * 36, [x, y] = polar(134, deg); return <LacBird key={i} x={x} y={y} angle={deg - 180} scale={1.1}/> })}</g>
    <circle key={beat} className="td-drum-glow" cx={C} cy={C} r="60" fill="url(#td-glow)"/>
    <Star/>
    {children}
  </svg>
}

/** Notes fly in from the rim and reach the star exactly on their beat. Shape differs by pad. */
export function NoteRing({ pattern, now, lead = 6 }: { pattern: Pattern; now: number; lead?: number }) {
  const travel = lead * pattern.slotMs
  return <g className="td-notes">{pattern.notes.map((n, i) => {
    const dt = noteTime(pattern, n.slot) - now
    if (dt > travel || dt < -pattern.slotMs) return null
    const r = 40 + Math.max(0, dt / travel) * 140, [x, y] = polar(r, n.slot * 22.5), fade = dt < 0 ? 1 + dt / pattern.slotMs : 1
    return n.pad === 't'
      ? <circle key={i} cx={x} cy={y} r="11" fill="#ffd34d" stroke="#3a2306" strokeWidth="3" opacity={fade}/>
      : <rect key={i} x={x - 9} y={y - 9} width="18" height="18" transform={`rotate(45 ${x} ${y})`} fill="#1c120a" stroke="#ffe7a3" strokeWidth="3" opacity={fade}/>
  })}</g>
}

/** Room accuracy gauge with the 70% resonance line. */
export function SoulMeter({ ratio, target = 0.7, size = 260 }: { ratio: number; target?: number; size?: number }) {
  const arc = (from: number, to: number, r: number) => { const a = polarArc(r, from), b = polarArc(r, to); return `M${a[0]} ${a[1]}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b[0]} ${b[1]}` }
  const deg = Math.min(1, Math.max(0, ratio)) * 180, [tx1, ty1] = polarArc(70, target * 180), [tx2, ty2] = polarArc(112, target * 180)
  return <svg className="td-meter" width={size} height={size * .62} viewBox="0 0 240 150" role="img" aria-label={`Hồn trống ${percent(ratio)}, cần ${percent(target)}`}>
    <path d={arc(0, 180, 90)} fill="none" stroke="#ffffff22" strokeWidth="26"/>
    {deg > 0 && <path className="td-meter-fill" d={arc(0, Math.max(1, deg), 90)} fill="none" stroke={ratio >= target ? '#ffd34d' : '#c98a4f'} strokeWidth="26"/>}
    <path d={`M${tx1} ${ty1}L${tx2} ${ty2}`} stroke="#fff3c4" strokeWidth="3" strokeDasharray="4 3"/>
    <text x="120" y="128" textAnchor="middle" fontSize="34" fontWeight="900" fill="#fff3c4" fontFamily="system-ui">{percent(ratio)}</text>
    <text x={tx2} y={ty2 - 6} textAnchor="middle" fontSize="11" fill="#fff3c4" fontFamily="system-ui">{percent(target)}</text>
  </svg>
}
function polarArc(r: number, deg: number) { const a = Math.PI - deg * Math.PI / 180; return [120 + r * Math.cos(a), 130 - r * Math.sin(a)] as const }

export function PadGlyph({ pad, size = 22 }: { pad: 't' | 'c'; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{pad === 't'
    ? <circle cx="12" cy="12" r="8" fill="#ffd34d" stroke="#3a2306" strokeWidth="3"/>
    : <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" fill="#1c120a" stroke="#ffe7a3" strokeWidth="2.5"/>}</svg>
}

export function DrumArt() {
  return <div className="td-landing-drum"><BronzeDrum size={420} label="Trống đồng với ngôi sao giữa và đàn chim Lạc bay quanh"/></div>
}
