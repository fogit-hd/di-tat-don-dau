import type { Pad, Pattern } from './contracts'
import { noteTime } from './rhythm'
/** Synthesised drum on the host speaker; no audio assets. Browsers need a click before sound can start. */
let ctx: AudioContext | null = null
export function unlockAudio() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx ??= new AC()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
export const audioReady = () => ctx?.state === 'running'
function tung(c: AudioContext, out: AudioNode, at: number, gain: number) {
  const o = c.createOscillator(), g = c.createGain()
  o.type = 'sine'; o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(52, at + 0.35)
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.55)
  o.connect(g).connect(out); o.start(at); o.stop(at + 0.6)
}
function cac(c: AudioContext, out: AudioNode, at: number, gain: number) {
  const len = Math.floor(c.sampleRate * 0.06), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 3; g.gain.value = gain
  src.connect(f).connect(g).connect(out); src.start(at)
}
function tick(c: AudioContext, out: AudioNode, at: number, accent: boolean) {
  const o = c.createOscillator(), g = c.createGain()
  o.frequency.value = accent ? 1320 : 880; g.gain.setValueAtTime(0.18, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
  o.connect(g).connect(out); o.start(at); o.stop(at + 0.06)
}
/** Schedule a take on its own bus against the server clock (serverNow = Date.now() + offset). Cancel disconnects the bus. */
export function scheduleTake(p: Pattern, serverOffset: number) {
  const c = ctx
  if (!c || c.state !== 'running') return () => {}
  const bus = c.createGain(); bus.connect(c.destination)
  const toAudio = (serverAt: number) => c.currentTime + (serverAt - (Date.now() + serverOffset)) / 1000
  for (let beat = 0; beat < p.leadSlots / 2; beat++) { const at = toAudio(p.startAt + beat * 2 * p.slotMs); if (at > c.currentTime) tick(c, bus, at, beat === 0) }
  for (const n of p.notes) { const at = toAudio(noteTime(p, n.slot)); if (at > c.currentTime) (n.pad === 't' ? tung : cac)(c, bus, at, p.scored ? 0.75 : 0.95) }
  return () => bus.disconnect()
}
export function padSound(pad: Pad) { const c = ctx; if (c && c.state === 'running') (pad === 't' ? tung : cac)(c, c.destination, c.currentTime, 0.35) }
