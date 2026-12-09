import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TdHostFinished, TdHostScene } from './TdHostScene'
import { hostFixture } from './host-fixture'
import '../../shared/party/party.css'
import './td.css'
export default function TdHostPreview() {
  const [params, setParams] = useSearchParams(), [paused, setPaused] = useState(false)
  const fixture = hostFixture(params), game = { ...fixture.game, paused }
  const change = (phase: string) => { const next = new URLSearchParams(params); next.set('phase', phase); setPaused(false); setParams(next) }
  const feedback = <span className="td-preview-label">Xem thử DEV · dữ liệu mẫu, không kết nối phòng</span>
  return game.phase === 'finished' ? <TdHostFinished game={game} players={fixture.players} code="XEM THỬ" onNewRoom={() => change('play')} feedback={feedback}/> : <TdHostScene game={game} players={fixture.players} code="XEM THỬ" seconds={11} feedback={feedback} onPause={() => setPaused(v => !v)} onEnd={() => change('finished')}/>
}
