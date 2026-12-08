import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CdHostFinished, CdHostScene } from './CdHostScene'
import { hostFixture } from './host-fixture'
import '../../shared/party/party.css'
import './cd.css'
export default function CdHostPreview() {
  const [params, setParams] = useSearchParams(), [paused, setPaused] = useState(false)
  const fixture = hostFixture(params), game = { ...fixture.game, paused }
  const change = (phase: string) => { const next = new URLSearchParams(params); next.set('phase', phase); setPaused(false); setParams(next) }
  const feedback = <span className="cd-preview-label">Xem thử DEV · dữ liệu mẫu, không kết nối phòng</span>
  return game.phase === 'finished' ? <CdHostFinished game={game} players={fixture.players} code="XEM THỬ" onNewRoom={() => change('question')} feedback={feedback}/> : <CdHostScene game={game} players={fixture.players} code="XEM THỬ" seconds={12} feedback={feedback} onPause={() => setPaused(v => !v)} onEnd={() => change('finished')}/>
}
