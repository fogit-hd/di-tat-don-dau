import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ThbHostFinished, ThbHostScene } from './ThbHostScene'
import { hostFixture } from './host-fixture'
import '../../shared/party/party.css'
import './thb.css'
export default function ThbHostPreview(){
  const [params,setParams]=useSearchParams(),[paused,setPaused]=useState(false),[hidden,setHidden]=useState<string[]>([])
  const fixture=hostFixture(params),game={...fixture.game,paused,cards:fixture.game.cards?.map(c=>({...c,hidden:c.hidden||hidden.includes(c.id)}))}
  const change=(phase:string)=>{const next=new URLSearchParams(params);next.set('phase',phase);setPaused(false);setHidden([]);setParams(next)}
  const feedback=<span className="thb-preview-label">Xem thử DEV · dữ liệu mẫu, không kết nối phòng</span>
  if(game.phase==='finished')return <ThbHostFinished game={game} players={fixture.players} code="XEM THỬ" onNewRoom={()=>change('write')} feedback={feedback}/>
  return <ThbHostScene game={game} players={fixture.players} seconds={game.phase==='write'?27:14} code="XEM THỬ" feedback={feedback} onPause={()=>setPaused(v=>!v)} onEnd={()=>change('finished')} onHide={id=>setHidden(ids=>[...ids,id])}/>
}
