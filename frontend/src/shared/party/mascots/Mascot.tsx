import { useId, type ReactNode } from 'react'
import { MASCOT_BY_ID, type AccessoryId, type MascotDef, type SkinId, type SpeciesId } from './contract'
import './mascot.css'

export type MascotMood = 'idle' | 'happy' | 'sad'

/* One shared construction for every mascot (Blooket-style "block"):
   a 72×70 rounded square body, the same eye template, flat colour with a darker base band.
   Species differ only by what breaks the square (ears, horns, crests, tails), a pattern on the
   block and one signature detail. 100×100 viewBox; body spans x 14–86, y 24–94. */
const BX = 14, BY = 24, BW = 72, BH = 70, BR = 17
const INK = '#2a2230'

function mix(hex: string, to: string, t: number) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16)
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}
const dark = (c: string, t = 0.18) => mix(c, '#000000', t)
const light = (c: string, t = 0.45) => mix(c, '#ffffff', t)

type Look = {
  color: string
  /** Drawn behind the block: ears, horns, tails, fins. */
  back?: (c: string) => ReactNode
  /** Drawn on the block, under the eyes: patches, muzzles, bellies. */
  under?: (c: string) => ReactNode
  /** Drawn over everything: beaks, noses, signature props. */
  over?: (c: string, mood: MascotMood) => ReactNode
  eyeY?: number; gap?: number; mouth?: [number, number] | null; light?: boolean
}

const W = '#ffffff', GOLD = '#f6c443', PINK = '#ff9db4', NOSE = '#3a2a32'

const LOOKS: Record<SpeciesId, Look> = {
  trau: {
    color: '#7f8d9b', mouth: null,
    back: c => <g><path d="M24 34 C8 32 2 18 8 6 C12 18 22 22 34 25 Z M76 34 C92 32 98 18 92 6 C88 18 78 22 66 25 Z" fill="#f3e7cb"/><path d="M15 48 C4 44 2 54 9 58 C13 59 16 56 17 53 Z M85 48 C96 44 98 54 91 58 C87 59 84 56 83 53 Z" fill={dark(c)}/></g>,
    under: () => <g><rect x="27" y="62" width="46" height="21" rx="10.5" fill="#cdd5db"/><ellipse cx="40" cy="72" rx="3" ry="4" fill={NOSE}/><ellipse cx="60" cy="72" rx="3" ry="4" fill={NOSE}/></g>,
    over: () => <g><path d="M14 84 H86 V90 Q86 94 82 94 H18 Q14 94 14 90 Z" fill="#f6f1e6"/><path d="M18 84h6v5h-6zM30 84h6v5h-6zM42 84h6v5h-6zM54 84h6v5h-6zM66 84h6v5h-6zM78 84h6v5h-6zM24 89h6v5h-6zM36 89h6v5h-6zM48 89h6v5h-6zM60 89h6v5h-6zM72 89h6v5h-6z" fill={INK}/></g>,
  },
  meo: {
    color: '#f4a13f', mouth: [50, 70],
    back: c => <g><path d="M90 86 C104 80 104 60 94 54 C88 50 88 42 95 38" fill="none" stroke={c} strokeWidth="8" strokeLinecap="round"/><circle cx="95" cy="38" r="4.5" fill={W}/><path d="M16 36 L18 8 L42 26 Z M84 36 L82 8 L58 26 Z" fill={c}/><path d="M21 30 L22 15 L34 25 Z M79 30 L78 15 L66 25 Z" fill={PINK}/></g>,
    under: c => <g><path d="M50 24 v10 M40 24 l2 8 M60 24 l-2 8" stroke={dark(c, .25)} strokeWidth="4.5" strokeLinecap="round"/><path d="M14 52 h8 M14 60 h7 M86 52 h-8 M86 60 h-7" stroke={dark(c, .25)} strokeWidth="4" strokeLinecap="round"/><ellipse cx="50" cy="70" rx="14" ry="9" fill="#fff4e4"/></g>,
    over: () => <path d="M46.5 64 h7 l-3.5 3.5 Z" fill="#e8677d"/>,
  },
  'ca-chep': {
    color: '#ef5b3d', mouth: [50, 72],
    back: () => <g><path d="M84 52 C98 46 100 30 94 20 C90 32 86 36 82 38 Z" fill="#ff9e5e"/><path d="M14 66 C2 68 0 80 6 84 C10 78 14 76 18 75 Z M86 66 C98 68 100 80 94 84 C90 78 86 76 82 75 Z" fill="#ff9e5e"/><path d="M30 26 C30 14 38 18 40 8 C44 16 48 12 52 4 C54 14 60 12 68 18 C66 22 66 25 68 26 Z" fill={GOLD}/></g>,
    under: c => <g><path d="M14 76 H86 V82 Q86 94 74 94 H26 Q14 94 14 82 Z" fill="#ffe2b9"/><path d="M18 62 q5 5 10 0 M20 70 q5 5 10 0 M72 62 q5 5 10 0 M70 70 q5 5 10 0" fill="none" stroke={dark(c, .22)} strokeWidth="2.6" strokeLinecap="round"/></g>,
    over: () => <path d="M40 74 C32 78 28 88 20 86 M60 74 C68 78 72 88 80 86" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round"/>,
  },
  'chim-lac': {
    color: '#2f9c90', mouth: null, eyeY: 46,
    back: () => <g><path d="M40 26 C32 10 18 4 6 6 C18 12 28 18 34 28 Z" fill="#c8913a"/><path d="M50 25 C50 10 46 4 38 0 C44 8 44 16 44 26 Z" fill="#e2b04c"/><path d="M60 26 C68 10 82 4 94 6 C82 12 72 18 66 28 Z" fill="#c8913a"/></g>,
    under: () => <g><circle cx="50" cy="80" r="10" fill="none" stroke="#e2b04c" strokeWidth="2.6"/><circle cx="50" cy="80" r="4.5" fill="none" stroke="#e2b04c" strokeWidth="2.6"/></g>,
    over: (_c, mood) => <path d={mood === 'happy' ? 'M43 56 L50 74 L57 56 Z' : 'M44 56 L50 76 L56 56 Z'} fill="#f2a33a"/>,
  },
  rua: {
    color: '#4f9d5c', mouth: [50, 80], eyeY: 64, gap: 11,
    back: () => <g><path d="M60 30 L88 2 L94 7 L66 35 Z" fill="#eef3f6"/><path d="M60 30 L88 2" stroke="#c9d3da" strokeWidth="1.6"/><path d="M52 26 L66 40" stroke="#e2a92e" strokeWidth="7" strokeLinecap="round"/><path d="M46 34 L56 24" stroke="#b53a2e" strokeWidth="6" strokeLinecap="round"/><circle cx="45" cy="35" r="4" fill="#e2a92e"/>
      <ellipse cx="18" cy="92" rx="9" ry="5" fill="#9bd27f"/><ellipse cx="82" cy="92" rx="9" ry="5" fill="#9bd27f"/></g>,
    under: c => <g><path d="M30 26 l10 8 h20 l10 -8 M40 34 l-6 12 M60 34 l6 12 M14 46 h20 M66 46 h20" fill="none" stroke={dark(c, .25)} strokeWidth="3" strokeLinejoin="round"/><rect x="26" y="50" width="48" height="40" rx="18" fill="#a6d98a"/></g>,
  },
  voi: {
    color: '#8ea2c4', mouth: [32, 74],
    back: c => <g><path d="M18 34 C-2 24 -6 64 6 78 C12 86 22 80 24 70 Z M82 34 C102 24 106 64 94 78 C88 86 78 80 76 70 Z" fill={c}/><path d="M16 42 C4 38 2 62 8 70 C12 74 18 70 20 64 Z M84 42 C96 38 98 62 92 70 C88 74 82 70 80 64 Z" fill="#eaa9b8"/></g>,
    over: c => <g><path d="M44 58 C42 78 44 98 56 98 C64 98 68 92 64 88 C60 91 55 90 55 84 C55 76 57 66 57 58 Z" fill={dark(c, .08)}/><path d="M24 24 H76 V32 Q50 26 24 32 Z" fill="#d8443b"/><path d="M50 30 v6" stroke={GOLD} strokeWidth="2.4"/><circle cx="50" cy="38" r="3.4" fill={GOLD}/></g>,
  },
  khi: {
    color: '#a96a3c', mouth: [50, 76],
    back: c => <g><path d="M84 90 C102 90 104 66 94 56 C86 48 90 26 78 18" fill="none" stroke={c} strokeWidth="7" strokeLinecap="round"/><circle cx="12" cy="54" r="11" fill={c}/><circle cx="88" cy="54" r="11" fill={c}/><circle cx="12" cy="54" r="6" fill="#f1cfa6"/><circle cx="88" cy="54" r="6" fill="#f1cfa6"/></g>,
    under: () => <path d="M50 40 C42 30 22 32 22 52 C22 74 36 88 50 88 C64 88 78 74 78 52 C78 32 58 30 50 40 Z" fill="#f1cfa6"/>,
    over: () => <g><circle cx="46.5" cy="67" r="1.8" fill={NOSE}/><circle cx="53.5" cy="67" r="1.8" fill={NOSE}/></g>,
  },
  ga: {
    color: '#f7c63c', mouth: null,
    back: () => <g><path d="M84 70 C100 62 102 36 92 20 C94 40 88 50 80 54 Z" fill="#1f7d70"/><path d="M84 82 C102 80 106 58 98 44 C98 62 90 70 82 72 Z" fill="#33a05e"/><path d="M32 26 C30 12 38 10 42 18 C42 6 54 6 54 18 C58 10 68 14 64 26 Z" fill="#e5412f"/></g>,
    over: (_c, mood) => <g><path d={mood === 'happy' ? 'M42 60 H58 L50 65 Z M43 67 H57 L50 72 Z' : 'M42 60 H58 L50 71 Z'} fill="#f08a2a"/><path d="M48 71 q-2 9 2 9 q4 0 2 -9 Z" fill="#e5412f"/></g>,
  },
  cu: {
    color: '#7f63b8', mouth: null,
    back: c => <path d="M16 34 L12 4 L38 24 Z M84 34 L88 4 L62 24 Z" fill={dark(c, .15)}/>,
    under: c => <g><circle cx="37" cy="52" r="14" fill={light(c, .7)}/><circle cx="63" cy="52" r="14" fill={light(c, .7)}/><path d="M38 80 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4" fill="none" stroke={light(c, .35)} strokeWidth="2.4" strokeLinecap="round"/></g>,
    over: () => <g><circle cx="37" cy="52" r="12" fill="none" stroke="#e8b332" strokeWidth="3.2"/><circle cx="63" cy="52" r="12" fill="none" stroke="#e8b332" strokeWidth="3.2"/><path d="M48 50 q2 -3 4 0" fill="none" stroke="#e8b332" strokeWidth="3"/><path d="M45 64 h10 l-5 7 Z" fill="#f2b43a"/></g>,
  },
  tho: {
    color: '#f5efef', mouth: [50, 72], light: true,
    back: () => <g><path d="M24 30 C16 2 34 -4 38 28 Z" fill="#f5efef" stroke="#d9d0d0" strokeWidth="2"/><path d="M27 26 C23 8 32 6 34 24 Z" fill={PINK}/><path d="M62 28 C64 2 88 -2 86 12 C84 18 76 20 74 32 Z" fill="#f5efef" stroke="#d9d0d0" strokeWidth="2"/><path d="M66 24 C68 8 82 6 81 12 C80 16 75 18 73 26 Z" fill={PINK}/></g>,
    under: () => <path d="M44 30 a9 9 0 1 0 11 12 a7 7 0 1 1 -11 -12 Z" fill={GOLD}/>,
    over: () => <path d="M47 65 h6 l-3 3 Z" fill="#e8677d"/>,
  },
  ho: {
    color: '#f28b2c', mouth: [50, 74],
    back: c => <g><circle cx="22" cy="26" r="10" fill={c}/><circle cx="78" cy="26" r="10" fill={c}/><circle cx="22" cy="26" r="5" fill={INK}/><circle cx="78" cy="26" r="5" fill={INK}/></g>,
    under: () => <g><path d="M50 24 v12 M39 24 q4 6 1 12 M61 24 q-4 6 -1 12 M14 46 l10 2 M14 56 h9 M86 46 l-10 2 M86 56 h-9" stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none"/><ellipse cx="38" cy="73" rx="15" ry="10" fill="#fff4e4"/><ellipse cx="62" cy="73" rx="15" ry="10" fill="#fff4e4"/></g>,
    over: (_c, mood) => <g><path d="M45 64 h10 l-5 5 Z" fill="#c43b4a"/>{mood !== 'sad' && <path d="M42 77 l3 8 l3 -7 M52 78 l3 7 l3 -8" fill={W}/>}</g>,
  },
  rong: {
    color: '#2fa89e', mouth: [50, 82],
    back: c => <g><path d="M14 40 L2 34 L10 48 L0 54 L12 60 L4 70 L16 70" fill={dark(c, .2)}/><path d="M86 40 L98 34 L90 48 L100 54 L88 60 L96 70 L84 70" fill={dark(c, .2)}/><path d="M34 26 C30 10 16 12 18 22 C20 28 28 24 25 20 M66 26 C70 10 84 12 82 22 C80 28 72 24 75 20" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round"/></g>,
    under: c => <g><rect x="28" y="66" width="44" height="22" rx="11" fill={light(c, .4)}/><ellipse cx="42" cy="72" rx="2.4" ry="3" fill={NOSE}/><ellipse cx="58" cy="72" rx="2.4" ry="3" fill={NOSE}/></g>,
    over: () => <path d="M30 76 C16 78 10 90 0 86 M70 76 C84 78 90 90 100 86" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round"/>,
  },
  cho: {
    color: '#dca46a', mouth: [50, 76],
    back: c => <path d="M20 28 C4 26 0 52 6 64 C12 66 18 56 22 44 Z M80 28 C96 26 100 52 94 64 C88 66 82 56 78 44 Z" fill={dark(c, .45)}/>,
    under: c => <g><ellipse cx="37" cy="50" rx="13" ry="12" fill={dark(c, .45)}/><ellipse cx="50" cy="74" rx="17" ry="12" fill="#fbecd5"/></g>,
    over: (_c, mood) => <g><ellipse cx="50" cy="67" rx="5.5" ry="4" fill={NOSE}/>{mood === 'happy' && <path d="M47 80 h6 v5 a3 3 0 0 1 -6 0 Z" fill="#ff7d93"/>}</g>,
  },
  heo: {
    color: '#f6a8ba', mouth: [50, 82],
    back: c => <g><path d="M16 36 L14 10 L38 26 Z M84 36 L86 10 L62 26 Z" fill={dark(c, .08)}/><circle cx="50" cy="12" r="8" fill={GOLD}/><path d="M50 7 v10" stroke="#d29a1c" strokeWidth="2"/></g>,
    under: c => <g><rect x="38" y="20" width="24" height="7" rx="3.5" fill={dark(c, .45)}/><ellipse cx="50" cy="70" rx="15" ry="10" fill={dark(c, .14)}/><ellipse cx="45" cy="70" rx="2.6" ry="4" fill={dark(c, .5)}/><ellipse cx="55" cy="70" rx="2.6" ry="4" fill={dark(c, .5)}/></g>,
  },
  'gau-truc': {
    color: '#f6f3ee', mouth: null, light: true,
    back: () => <g><circle cx="20" cy="26" r="11" fill={INK}/><circle cx="80" cy="26" r="11" fill={INK}/></g>,
    under: () => <g><ellipse cx="36" cy="52" rx="12" ry="14" fill={INK} transform="rotate(-18 36 52)"/><ellipse cx="64" cy="52" rx="12" ry="14" fill={INK} transform="rotate(18 64 52)"/></g>,
    over: () => <g><ellipse cx="50" cy="67" rx="5" ry="3.6" fill={INK}/><path d="M6 76 H94" stroke="#5fa04a" strokeWidth="5" strokeLinecap="round"/><path d="M20 76 v-3 M70 76 v-3" stroke="#3f7d33" strokeWidth="2.4"/><path d="M84 76 C90 64 98 66 98 66 C96 74 90 76 84 76 Z" fill="#7cc35a"/></g>,
  },
  cao: {
    color: '#f07b2c', mouth: [50, 78],
    back: c => <g><path d="M84 92 C104 92 106 64 92 56 C96 70 90 80 82 82 Z" fill={c}/><path d="M98 66 C100 60 96 56 92 56 C96 62 96 66 98 66 Z" fill={W}/><path d="M16 36 L14 4 L40 26 Z M84 36 L86 4 L60 26 Z" fill={c}/><path d="M15 18 L14 4 L24 12 Z M85 18 L86 4 L76 12 Z" fill={INK}/></g>,
    under: () => <path d="M14 58 L50 92 L86 58 L86 82 Q86 94 74 94 H26 Q14 94 14 82 Z" fill={W}/>,
    over: () => <ellipse cx="50" cy="70" rx="5" ry="3.6" fill={INK}/>,
  },
  ech: {
    color: '#7cc65a', mouth: null, eyeY: 30, gap: 18,
    back: c => <g><circle cx="32" cy="30" r="15" fill={c}/><circle cx="68" cy="30" r="15" fill={c}/></g>,
    over: (_c, mood) => <g><ellipse cx="26" cy="58" rx="7" ry="4.5" fill="#ff8fa6" opacity=".7"/><ellipse cx="74" cy="58" rx="7" ry="4.5" fill="#ff8fa6" opacity=".7"/>
      <path d={mood === 'sad' ? 'M30 70 Q50 60 70 70' : mood === 'happy' ? 'M28 60 Q50 84 72 60 Z' : 'M28 62 Q50 76 72 62'} fill={mood === 'happy' ? '#7a2230' : 'none'} stroke={INK} strokeWidth="3" strokeLinecap="round"/></g>,
  },
  chuot: {
    color: '#b9b3c2', mouth: [50, 76],
    back: c => <g><path d="M84 88 C100 92 104 78 96 74 C90 72 92 82 98 80" fill="none" stroke="#f0a7b8" strokeWidth="3" strokeLinecap="round"/><circle cx="16" cy="24" r="16" fill={c}/><circle cx="84" cy="24" r="16" fill={c}/><circle cx="16" cy="24" r="10" fill={PINK}/><circle cx="84" cy="24" r="10" fill={PINK}/></g>,
    over: () => <g><circle cx="50" cy="68" r="4" fill="#ef7d95"/><path d="M38 70 l-16 -3 M38 74 l-16 2 M62 70 l16 -3 M62 74 l16 2" stroke={INK} strokeWidth="1.6" strokeLinecap="round"/><path d="M47 80 h6 v5 h-6 Z" fill={W}/></g>,
  },
  de: {
    color: '#efe6d3', mouth: [50, 74], light: true,
    back: () => <g><path d="M30 26 C22 6 4 10 8 22 C10 30 20 28 18 22" fill="none" stroke="#8c6a46" strokeWidth="6" strokeLinecap="round"/><path d="M70 26 C78 6 96 10 92 22 C90 30 80 28 82 22" fill="none" stroke="#8c6a46" strokeWidth="6" strokeLinecap="round"/><path d="M14 46 L0 44 L10 54 Z M86 46 L100 44 L90 54 Z" fill="#e2d6bd"/><path d="M42 90 Q50 108 58 90 Z" fill="#d9ccb0"/></g>,
    over: () => <g><ellipse cx="44" cy="66" rx="2.4" ry="3" fill={NOSE}/><ellipse cx="56" cy="66" rx="2.4" ry="3" fill={NOSE}/></g>,
  },
  ngua: {
    color: '#40353f', mouth: [50, 84],
    back: c => <g><path d="M22 30 L22 6 L38 24 Z M78 30 L78 6 L62 24 Z" fill={c}/><path d="M44 24 C52 4 74 6 82 18 C90 28 98 44 92 62 C88 48 82 40 74 34 C70 26 58 22 44 24 Z" fill="#6b5468"/></g>,
    under: () => <g><path d="M46 24 h8 v30 l-4 6 l-4 -6 Z" fill={W}/><rect x="26" y="68" width="48" height="22" rx="11" fill="#7a6b77"/><ellipse cx="40" cy="76" rx="2.6" ry="3.4" fill={INK}/><ellipse cx="60" cy="76" rx="2.6" ry="3.4" fill={INK}/></g>,
  },
  'chim-canh-cut': {
    color: '#2f3b52', mouth: null,
    back: c => <g><path d="M14 54 C2 62 2 76 8 82 C12 74 14 68 16 64 Z M86 54 C98 62 98 76 92 82 C88 74 86 68 84 64 Z" fill={c}/><ellipse cx="38" cy="96" rx="9" ry="4" fill="#f39a35"/><ellipse cx="62" cy="96" rx="9" ry="4" fill="#f39a35"/></g>,
    under: () => <path d="M50 40 C42 28 20 30 20 50 C20 74 40 88 50 94 C60 88 80 74 80 50 C80 30 58 28 50 40 Z" fill="#fdfbf6"/>,
    over: () => <path d="M43 62 h14 l-7 8 Z" fill="#f39a35"/>,
  },
  'bach-tuoc': {
    color: '#e06aa2', mouth: [50, 72],
    back: c => <g fill="none" stroke={c} strokeWidth="9" strokeLinecap="round"><path d="M22 84 C14 92 18 100 8 98"/><path d="M38 88 C36 98 42 100 36 100"/><path d="M62 88 C64 98 58 100 64 100"/><path d="M78 84 C86 92 82 100 92 98"/></g>,
    under: c => <g fill={light(c, .35)}><circle cx="26" cy="34" r="4"/><circle cx="72" cy="32" r="5"/><circle cx="80" cy="46" r="3"/><circle cx="20" cy="70" r="3.5"/><circle cx="80" cy="74" r="4"/></g>,
  },
  cua: {
    color: '#e5583b', mouth: [50, 76],
    back: c => <g><path d="M20 30 C14 20 10 10 14 2 C18 0 24 6 22 12 C28 8 32 14 28 20 Z" fill={c}/><path d="M80 30 C86 20 90 10 86 2 C82 0 76 6 78 12 C72 8 68 14 72 20 Z" fill={c}/><path d="M14 64 l-12 6 M14 74 l-12 8 M86 64 l12 6 M86 74 l12 8" stroke={dark(c, .15)} strokeWidth="5" strokeLinecap="round"/></g>,
    under: c => <path d="M24 86 q26 10 52 0" fill="none" stroke={dark(c, .2)} strokeWidth="3" strokeLinecap="round"/>,
  },
  soc: {
    color: '#c67b3e', mouth: [50, 72],
    back: c => <g><path d="M80 92 C108 88 106 40 86 28 C72 20 66 34 78 40 C92 48 90 72 78 80 Z" fill={dark(c, .1)}/><path d="M82 36 C92 42 96 58 92 70" fill="none" stroke={light(c, .3)} strokeWidth="4" strokeLinecap="round"/><path d="M18 30 L20 6 L36 24 Z M82 30 L80 6 L64 24 Z" fill={c}/></g>,
    under: () => <ellipse cx="50" cy="80" rx="22" ry="14" fill="#f4dcb8"/>,
    over: () => <g><path d="M42 86 a8 8 0 0 0 16 0 Z" fill="#9a5d2b"/><path d="M41 86 h18 a9 5 0 0 0 -18 0 Z" fill="#6d3f1c"/><ellipse cx="50" cy="64" rx="4" ry="3" fill={NOSE}/></g>,
  },
  'phuong-hoang': {
    color: '#e94a3a', mouth: null,
    back: () => <g><path d="M70 40 C86 20 100 24 100 24 C94 32 92 42 82 50 Z" fill="#f6c443"/><path d="M76 54 C96 44 104 54 104 54 C94 58 90 66 80 68 Z" fill="#3fb37f"/><path d="M76 70 C96 70 102 82 102 82 C92 82 86 86 78 84 Z" fill="#3e8fd8"/><path d="M60 30 C66 10 80 2 90 4 C82 10 76 18 70 32 Z" fill="#a554c9"/><path d="M40 26 C36 10 44 0 50 0 C48 8 52 16 50 26 Z" fill="#f6c443"/></g>,
    under: () => <path d="M30 76 q10 8 20 0 q10 8 20 0" fill="none" stroke="#f6c443" strokeWidth="3" strokeLinecap="round"/>,
    over: () => <path d="M43 58 h14 l-7 10 Z" fill="#f6c443"/>,
  },
  'ky-lan': {
    color: '#3ca08f', mouth: [50, 80],
    back: () => <g><path d="M46 26 L50 0 L54 26 Z" fill="#a8f0d8"/><path d="M14 40 C2 36 0 50 8 54 C0 58 4 70 14 66 M86 40 C98 36 100 50 92 54 C100 58 96 70 86 66" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round"/></g>,
    under: c => <g><path d="M24 30 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" fill="none" stroke={light(c, .35)} strokeWidth="2.6"/><rect x="30" y="66" width="40" height="22" rx="11" fill={light(c, .4)}/></g>,
  },
  lan: {
    color: '#f1b62e', mouth: [50, 78],
    back: () => <g fill="#f5f1e8"><circle cx="14" cy="30" r="9"/><circle cx="10" cy="48" r="9"/><circle cx="12" cy="66" r="9"/><circle cx="86" cy="30" r="9"/><circle cx="90" cy="48" r="9"/><circle cx="88" cy="66" r="9"/><circle cx="30" cy="20" r="9"/><circle cx="70" cy="20" r="9"/><circle cx="50" cy="12" r="10" fill="#e5412f"/></g>,
    under: () => <g><circle cx="50" cy="32" r="6" fill="#dfe8ee" stroke="#e5412f" strokeWidth="2.4"/><rect x="24" y="64" width="52" height="24" rx="12" fill="#e5412f"/></g>,
    over: (_c, mood) => <g><circle cx="50" cy="64" r="6" fill="#ff5a4a"/>{mood !== 'sad' && <path d="M34 80 h32" stroke={W} strokeWidth="4" strokeDasharray="4 2"/>}</g>,
  },
  hac: {
    color: '#f4f2ec', mouth: null, light: true,
    back: () => <path d="M30 26 Q50 6 70 26 Z" fill="#e23b35"/>,
    under: () => <path d="M14 82 H86 V88 Q86 94 80 94 H20 Q14 94 14 88 Z" fill={INK}/>,
    over: () => <path d="M46 60 L50 98 L54 60 Z" fill="#3d3a3a"/>,
  },
  'ca-ong': {
    color: '#3f72ba', mouth: [50, 84],
    back: () => <g><path d="M50 22 C46 12 40 8 34 10 M50 22 C54 12 60 8 66 10 M50 22 V6" fill="none" stroke="#7fd3f5" strokeWidth="4" strokeLinecap="round"/><circle cx="30" cy="10" r="3" fill="#7fd3f5"/><circle cx="70" cy="10" r="3" fill="#7fd3f5"/><path d="M84 70 C98 66 100 52 96 44 C92 54 88 58 82 60 Z" fill="#2f5c9c"/></g>,
    under: () => <g><path d="M14 74 H86 V82 Q86 94 74 94 H26 Q14 94 14 82 Z" fill="#cfe6f7"/><path d="M30 80 h40 M34 86 h32" stroke="#a7c7e3" strokeWidth="2"/></g>,
  },
  'ngua-sat': {
    color: '#5f6a76', mouth: [50, 84],
    back: () => <g><path d="M22 30 L22 6 L38 24 Z M78 30 L78 6 L62 24 Z" fill="#5f6a76"/><path d="M44 24 C46 8 56 0 60 4 C60 10 66 8 70 2 C72 12 80 12 84 8 C84 20 92 26 98 30 C92 34 92 44 96 56 C88 50 82 44 76 34 Z" fill="#ff8a2b"/><path d="M52 22 C56 12 62 12 66 10 C66 18 74 20 80 22 C76 26 76 30 78 36 Z" fill="#ffd34a"/></g>,
    under: () => <g><circle cx="24" cy="32" r="2" fill="#9aa5b1"/><circle cx="76" cy="32" r="2" fill="#9aa5b1"/><circle cx="24" cy="86" r="2" fill="#9aa5b1"/><circle cx="76" cy="86" r="2" fill="#9aa5b1"/><rect x="26" y="66" width="48" height="22" rx="11" fill="#7c8894"/><ellipse cx="40" cy="74" rx="2.6" ry="3.4" fill="#ff8a2b"/><ellipse cx="60" cy="74" rx="2.6" ry="3.4" fill="#ff8a2b"/></g>,
  },
}

const SKIN_COLOR: Record<SkinId, string> = { dong: '#b47b3a', vang: '#f3c234', ngoc: '#43b597', dem: '#2c3166' }

function SkinFx({ skin }: { skin: SkinId }) {
  if (skin === 'dong') return <g fill="none" stroke="#e7b36a" strokeWidth="1.6" opacity=".7"><circle cx="50" cy="59" r="30"/><circle cx="50" cy="59" r="22" strokeDasharray="3 3"/></g>
  if (skin === 'vang') return <g fill="#fff6c2"><path d="M24 32 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z"/><path d="M78 76 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z"/></g>
  if (skin === 'ngoc') return <path d="M20 30 Q30 26 36 32 Q26 34 20 44 Z" fill="#ffffff" opacity=".35"/>
  return <g fill="#fff7c8"><circle cx="22" cy="34" r="1.4"/><circle cx="80" cy="30" r="1.8"/><circle cx="74" cy="84" r="1.3"/><circle cx="24" cy="80" r="1.6"/><circle cx="84" cy="62" r="1.1"/></g>
}

function Accessory({ id }: { id: AccessoryId }) {
  switch (id) {
    case 'non-la': return <g><path d="M4 30 L50 2 L96 30 Q50 38 4 30 Z" fill="#f1dca4"/><path d="M22 26 L50 6 M36 30 L50 6 M64 30 L50 6 M78 26 L50 6" stroke="#cfae6a" strokeWidth="1.6"/></g>
    case 'kinh-ram': return <g><rect x="24" y="43" width="23" height="16" rx="7" fill="#1f1d2b"/><rect x="53" y="43" width="23" height="16" rx="7" fill="#1f1d2b"/><path d="M47 48 h6 M14 47 h10 M76 47 h10" stroke="#1f1d2b" strokeWidth="3"/><path d="M28 47 l6 0" stroke="#ffffff" strokeWidth="2" opacity=".6" strokeLinecap="round"/><path d="M57 47 l6 0" stroke="#ffffff" strokeWidth="2" opacity=".6" strokeLinecap="round"/></g>
    case 'khan-len': return <g><path d="M12 80 H88 V90 H12 Z" fill="#d94a4a"/><path d="M20 80 v10 M30 80 v10 M40 80 v10 M50 80 v10 M60 80 v10 M70 80 v10 M80 80 v10" stroke="#f3e7d2" strokeWidth="2.4"/><path d="M68 88 h12 v12 h-12 Z" fill="#d94a4a"/></g>
    case 'mu-dau-bep': return <g><g stroke="#cfc6b8" strokeWidth="2"><circle cx="36" cy="10" r="10" fill="#ffffff"/><circle cx="64" cy="10" r="10" fill="#ffffff"/><circle cx="50" cy="6" r="11" fill="#ffffff"/><rect x="30" y="16" width="40" height="12" rx="3" fill="#ffffff"/></g><path d="M36 10 a10 10 0 0 1 28 0" fill="#ffffff"/><path d="M30 24 H70" stroke="#e5e0d8" strokeWidth="2"/></g>
    case 'mu-cu-nhan': return <g><path d="M30 22 h40 v8 h-40 Z" fill="#26243a"/><path d="M14 16 L50 4 L86 16 L50 28 Z" fill="#33304d"/><path d="M50 16 L80 22 V36" fill="none" stroke={GOLD} strokeWidth="2.4"/><circle cx="80" cy="38" r="3" fill={GOLD}/></g>
    case 'tai-nghe': return <g><path d="M14 46 C12 12 88 12 86 46" fill="none" stroke="#2f2a3d" strokeWidth="6"/><rect x="6" y="40" width="14" height="22" rx="6" fill="#ff5a7a"/><rect x="80" y="40" width="14" height="22" rx="6" fill="#ff5a7a"/></g>
    case 'mu-len': return <g><path d="M14 34 C14 10 86 10 86 34 Z" fill="#3a7bd5"/><rect x="12" y="28" width="76" height="10" rx="5" fill="#2c5fa8"/><circle cx="50" cy="8" r="7" fill="#f3e7d2"/></g>
    case 'no-hong': return <g transform="translate(74 24) rotate(18)"><path d="M0 0 L-16 -9 L-16 9 Z M0 0 L16 -9 L16 9 Z" fill="#ff6fa8"/><circle r="4.5" fill="#e04b8a"/></g>
    case 'mu-sinh-nhat': return <g transform="rotate(-12 50 24)"><path d="M36 26 L50 -4 L64 26 Z" fill="#7a5cff"/><path d="M41 16 L59 16 M45 8 L55 8" stroke="#ffd34a" strokeWidth="3"/><circle cx="50" cy="-5" r="4.5" fill="#ff5a7a"/></g>
    case 'kinh-boi': return <g><path d="M12 50 H88" stroke="#2a6fdb" strokeWidth="4"/><ellipse cx="36" cy="51" rx="13" ry="11" fill="#7fd3f5" opacity=".55" stroke="#2a6fdb" strokeWidth="3"/><ellipse cx="64" cy="51" rx="13" ry="11" fill="#7fd3f5" opacity=".55" stroke="#2a6fdb" strokeWidth="3"/></g>
    case 'kinh-phi-cong': return <g><path d="M14 30 C14 14 86 14 86 30 V34 H14 Z" fill="#8b5a33"/><circle cx="38" cy="28" r="8" fill="#9fd8ef" stroke="#c99a3a" strokeWidth="3"/><circle cx="62" cy="28" r="8" fill="#9fd8ef" stroke="#c99a3a" strokeWidth="3"/></g>
    case 'hoa-sen': return <g transform="translate(22 24)"><path d="M0 4 C-6 -4 -4 -12 0 -14 C4 -12 6 -4 0 4 Z" fill="#ff8fb8"/><path d="M0 4 C-10 2 -14 -6 -12 -10 C-6 -8 -2 -2 0 4 Z M0 4 C10 2 14 -6 12 -10 C6 -8 2 -2 0 4 Z" fill="#ffb3cf"/><circle cy="2" r="2.4" fill={GOLD}/></g>
    case 'no-co': return <g transform="translate(50 86)"><path d="M0 0 L-13 -7 L-13 7 Z M0 0 L13 -7 L13 7 Z" fill="#d8443b"/><circle r="3.6" fill="#a8302a"/></g>
    case 'vuong-mien': return <g><path d="M26 26 L28 6 L39 16 L50 2 L61 16 L72 6 L74 26 Z" fill="#f6c443"/><rect x="26" y="22" width="48" height="6" rx="2" fill="#e0a52a"/><circle cx="50" cy="14" r="3" fill="#e5412f"/><circle cx="36" cy="18" r="2.2" fill="#3fb3e5"/><circle cx="64" cy="18" r="2.2" fill="#3fb37f"/></g>
    case 'hao-quang': return <ellipse cx="50" cy="8" rx="22" ry="6" fill="none" stroke="#ffd34a" strokeWidth="4"/>
    case 'mu-trang-nguyen': return <g><path d="M30 26 C30 8 70 8 70 26 Z" fill="#1f1d2b"/><ellipse cx="16" cy="20" rx="14" ry="5" fill="#1f1d2b" transform="rotate(-10 16 20)"/><ellipse cx="84" cy="20" rx="14" ry="5" fill="#1f1d2b" transform="rotate(10 84 20)"/><rect x="30" y="22" width="40" height="5" fill="#e0a52a"/><circle cx="50" cy="16" r="3" fill="#e5412f"/></g>
    case 'den-long': return <g transform="translate(84 80)"><path d="M0 -26 V-14" stroke="#6d3f1c" strokeWidth="2"/><path d="M0 -16 L4 -5 L15 -5 L6 2 L9 13 L0 6 L-9 13 L-6 2 L-15 -5 L-4 -5 Z" fill="#ff5a4a"/><circle r="4" fill="#ffd34a"/></g>
  }
}

function Eyes({ y, gap, mood }: { y: number; gap: number; mood: MascotMood }) {
  return <g className="m-eyes">{[50 - gap, 50 + gap].map((x, i) => mood === 'happy'
    ? <path key={i} d={`M${x - 7} ${y + 3} Q${x} ${y - 7} ${x + 7} ${y + 3}`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round"/>
    : <g key={i}>
      <ellipse cx={x} cy={y} rx="8.5" ry="10" fill="#ffffff"/>
      <circle cx={x + (i ? -1.2 : 1.2)} cy={y + (mood === 'sad' ? 3.5 : 2)} r="5.4" fill={INK}/>
      <circle cx={x + (i ? 0.8 : 3.2)} cy={y + (mood === 'sad' ? 1.5 : -0.5)} r="1.9" fill="#ffffff"/>
      {mood === 'sad' && <path d={i ? `M${x - 7} ${y - 14} L${x + 7} ${y - 10}` : `M${x - 7} ${y - 10} L${x + 7} ${y - 14}`} stroke={INK} strokeWidth="3" strokeLinecap="round"/>}
    </g>)}</g>
}

function Mouth({ at, mood }: { at: [number, number]; mood: MascotMood }) {
  const [x, y] = at
  if (mood === 'happy') return <path d={`M${x - 7} ${y - 1} Q${x} ${y + 11} ${x + 7} ${y - 1} Z`} fill="#7a2230"/>
  return <path d={mood === 'sad' ? `M${x - 5} ${y + 3} Q${x} ${y - 2} ${x + 5} ${y + 3}` : `M${x - 5} ${y} Q${x} ${y + 5} ${x + 5} ${y}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round"/>
}

/** Draws any catalog mascot. Static by default; pass `animated` only on the picker. */
export function Mascot({ id, mood = 'idle', size = 64, animated = false, title, className = '' }: {
  id?: string; mood?: MascotMood; size?: number; animated?: boolean; title?: string; className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const def: MascotDef = MASCOT_BY_ID.get(id ?? '') ?? MASCOT_BY_ID.get('trau')!
  const look = LOOKS[def.species]
  const c = def.skin ? SKIN_COLOR[def.skin] : look.color
  const eyeY = look.eyeY ?? 50, gap = look.gap ?? 13
  const label = title === '' ? undefined : title ?? def.name
  return <svg className={`mascot mascot-${mood}${animated ? ' mascot-live' : ''} ${className}`} width={size} height={size} viewBox="0 0 100 100"
    role={label ? 'img' : undefined} aria-hidden={label ? undefined : true} aria-label={label}>
    <defs><clipPath id={`${uid}-b`}><rect x={BX} y={BY} width={BW} height={BH} rx={BR}/></clipPath></defs>
    <g className="m-body">
      <g className="m-back">{look.back?.(c)}</g>
      <rect x={BX} y={BY} width={BW} height={BH} rx={BR} fill={c} {...(look.light && !def.skin ? { stroke: dark(c, .2), strokeWidth: 2 } : {})}/>
      <g clipPath={`url(#${uid}-b)`}>
        <rect x={BX} y={BY + BH - 12} width={BW} height="12" fill={dark(c, look.light ? 0.08 : 0.14)}/>
        <rect x={BX} y={BY} width={BW} height="5" fill={light(c, .25)} opacity=".6"/>
        {look.under?.(c)}
        {def.skin && <SkinFx skin={def.skin}/>}
      </g>
      <Eyes y={eyeY} gap={gap} mood={mood}/>
      {look.mouth && <Mouth at={look.mouth} mood={mood}/>}
      {look.over?.(c, mood)}
      {def.accessory && <g className="m-acc"><Accessory id={def.accessory}/></g>}
    </g>
  </svg>
}
