import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DaoHostFinished, DaoHostScene } from './DaoHostScene'
import { hostFixture, previewPlayers } from './host-fixture'
import '../../shared/party/party.css'
import './dao.css'

export default function DaoHostPreview() {
  const [params, setParams] = useSearchParams(), [paused, setPaused] = useState(false)
  const game = { ...hostFixture(params), paused }
  if (game.phase === 'finished') return <DaoHostFinished game={game} players={previewPlayers} code="XEM THỬ" onNewRoom={() => { const next = new URLSearchParams(params); next.set('phase','question'); setParams(next) }}/>
  return <DaoHostScene game={game} players={previewPlayers} seconds={game.phase==='question' ? 8 : 5} onPause={() => setPaused(value=>!value)} onEnd={() => { const next = new URLSearchParams(params); next.set('phase','finished'); setPaused(false); setParams(next) }}/>
}
