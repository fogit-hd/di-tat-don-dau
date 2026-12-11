import { MASCOTS, RARITY_NAME } from './contract'
import { Mascot } from './Mascot'
/** DEV-only sheet: every catalog mascot, plus moods and small sizes for the base species. */
export default function MascotSheet() {
  const q = new URLSearchParams(location.search), size = Number(q.get('size')) || 84, only = q.get('only')
  const list = MASCOTS.filter(m => !only || m.unlock.kind === only || (only === 'locked' && m.unlock.kind !== 'free'))
  return <main style={{ padding: 20, background: '#4fd1d9', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', color: '#163040' }}>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${size + 34}px, 1fr))`, gap: 10 }}>
      {list.map(m => <figure key={m.id} style={{ margin: 0, background: '#fff', borderRadius: 14, padding: '8px 4px', textAlign: 'center', opacity: m.unlock.kind === 'free' ? 1 : .92, outline: m.unlock.kind === 'free' ? 'none' : '3px solid #f6c443' }}>
        <Mascot id={m.id} size={size}/>
        <figcaption style={{ fontSize: 12, fontWeight: 600 }}>{m.name}</figcaption>
        <small style={{ fontSize: 10 }}>{RARITY_NAME[m.rarity]}</small>
      </figure>)}
    </div>
  </main>
}
