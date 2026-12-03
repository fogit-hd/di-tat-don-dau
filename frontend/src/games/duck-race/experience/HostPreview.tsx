import { useEffect, useState } from 'react'
import type { ExperienceSnapshot } from '../contracts'
import { DUCK_COLORS } from '../contracts'
import { EXPERIENCE_RULES } from '../experience-contracts'
import { HostRaceScreen } from './HostRaceScreen'
import { RoomHeader } from './DuckExperience'
import './experience.css'

/** Dev-only host screen fixture: fake names and points, never a server, never scoring. */
const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khánh', 'Linh', 'Minh', 'Ngọc']
function makePlayers() {
  return Array.from({ length: 50 }, (_, i) => ({
    id: String(i), name: `${NAMES[i % NAMES.length]} ${i + 1}`, color: DUCK_COLORS[i % DUCK_COLORS.length], points: 1400 - i * 22,
    rank: i + 1, y: i % 6, shield: i % 4 === 0 ? 1 : 0, connected: true, correct: 0, answered: 0, cosmetics: {}, contributions: 0, scoreEvents: [],
  }))
}

export function HostPreview() {
  const [elapsed, setElapsed] = useState(() => (Math.max(1, Number(new URLSearchParams(location.search).get('stage')) || 1) - 1) * EXPERIENCE_RULES.eraMs + 5000)
  const [players, setPlayers] = useState(makePlayers)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [, setTick] = useState(0)
  useEffect(() => { document.body.classList.add('q4-body'); return () => document.body.classList.remove('q4-body') }, [])
  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => {
      setElapsed(e => Math.min(EXPERIENCE_RULES.durationMs - 1, e + 1000))
      setPlayers(list => list.map(p => ({ ...p, points: p.points + Math.floor(Math.random() * 40) }))
        .sort((a, b) => b.points - a.points).map((p, i) => ({ ...p, rank: i + 1 })))
      setTick(t => t + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [paused])
  const serverTime = performance.now()
  const snapshot = {
    code: 'PREVIEW', mode: 'quiz-v4', phase: 'racing', duration: EXPERIENCE_RULES.durationMs, serverTime, startedAt: serverTime - elapsed,
    endsAt: serverTime + EXPERIENCE_RULES.durationMs - elapsed, players, hazards: [], logs: [], questionCount: 30, storage: 'memory',
    experience: { elapsed, paused, era: Math.floor(elapsed / EXPERIENCE_RULES.eraMs), capacity: 50, unity: { stage: 1, bar: 176, target: 225, outcomes: [] } },
  } as unknown as ExperienceSnapshot
  const nextStage = () => setElapsed(e => Math.min(EXPERIENCE_RULES.durationMs - 1, (Math.floor(e / EXPERIENCE_RULES.eraMs) + 1) * EXPERIENCE_RULES.eraMs + 500))
  return <main className="q4-shell q4-room-shell">
    <RoomHeader snapshot={snapshot} code="PREVIEW" host busy={false} now={serverTime} action={async type=>{if(type==='pause'||type==='end')setPaused(true);if(type==='resume')setPaused(false)}}/>
    <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 50, display: 'flex', gap: 6, font: '12px sans-serif' }}>
      <button onClick={nextStage}>Chặng kế (xem thử)</button>
      <button onClick={() => setPaused(p => !p)}>{paused ? 'Chạy tiếp' : 'Tạm dừng'}</button>
      <label style={{ color: '#fff' }}><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /> Giảm chuyển động</label>
    </div>
    <HostRaceScreen snapshot={snapshot} now={serverTime} reduced={reduced} />
  </main>
}
