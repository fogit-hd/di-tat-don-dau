import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MtHostFinished, MtHostScene } from './MtHostScene'
import { hostFixture } from './host-fixture'
import '../../shared/party/party.css'
import './mt.css'
export default function MtHostPreview() {
  const [params, setParams] = useSearchParams(), [paused, setPaused] = useState(false)
  const fixture = hostFixture(params), game = { ...fixture.game, paused }
  const change = (phase: string) => { const next = new URLSearchParams(params); next.set('phase', phase); setPaused(false); setParams(next) }
  const feedback = <span className="mt-preview-label">Xem thử DEV · dữ liệu mẫu, không kết nối phòng</span>
  return game.phase === 'finished' ? <MtHostFinished game={game} players={fixture.players} code="XEM THỬ" onNewRoom={() => change('solve')} feedback={feedback}/> : <MtHostScene game={game} players={fixture.players} code="XEM THỬ" seconds={11} feedback={feedback} onPause={() => setPaused(v => !v)} onEnd={() => change('finished')}/>
}
