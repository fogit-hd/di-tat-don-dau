import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useHostAuth } from '../../shared/auth/useHostAuth'
import { PartyLobby } from '../../shared/party/PartyLobby'
import { loadHostToken } from '../../shared/party/storage'
import { usePartyRoom, type HostEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { CdHostView, CdPlayerView } from './contracts'
import { CdHostFinished, CdHostScene } from './CdHostScene'
import { RulesSummary } from './CdLanding'
import { SLUG, createCdRoom, roomCode } from './room'
import '../../shared/party/party.css'
import './cd.css'

function EndConfirmation({ busy, error, cancel, confirm }: {busy:boolean;error:string;cancel:()=>void;confirm:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const node=dialog.current;node?.showModal();return()=>node?.close()},[])
  return <dialog ref={dialog} className="cd cd-dialog" onCancel={cancel} aria-labelledby="cd-end-title"><h2 id="cd-end-title">Kết thúc ván ngay?</h2><p>Phòng sẽ chốt bảng xếp hạng hiện tại.</p><div className="cd-dialog-actions"><button autoFocus disabled={busy} onClick={cancel}>Chơi tiếp</button><button disabled={busy} onClick={confirm}>Kết thúc ván</button></div>{error && <p className="party-error" role="alert">{error}</p>}</dialog>
}
export default function CdHost() {
  const code=roomCode(useParams().code)
  return <CdHostRoom key={code} code={code}/>
}
function CdHostRoom({code}:{code:string}) {
  const navigate=useNavigate(),auth=useHostAuth(),token=loadHostToken(SLUG,code)
  const room=usePartyRoom<CdHostView,CdPlayerView>({slug:SLUG,code,token,role:'host'})
  const packet=room.envelope as HostEnvelope<CdHostView>|null,game=packet?.game
  const seconds=useCountdown(game?.deadline,room.serverOffset,game?.remainingMs)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmEnd,setConfirmEnd]=useState(false)
  const inFlight=useRef(false)
  async function action(action:unknown) {
    if(inFlight.current)return
    inFlight.current=true;setBusy(true);setError('')
    try {await room.act(action);setConfirmEnd(false)} catch(err){setError(err instanceof Error?err.message:'Không gửi được lệnh.')} finally{inFlight.current=false;setBusy(false)}
  }
  async function newRoom(){setBusy(true);setError('');try{navigate(`/${SLUG}/host/${await createCdRoom(auth.token)}`)}catch(err){setError(err instanceof Error?err.message:'Không tạo được phòng.')}finally{setBusy(false)}}
  if(!token)return <main className="party-page cd"><section className="party-panel party-join"><h1>Thiếu quyền chủ phòng</h1><p>Hãy mở phòng trên thiết bị đã tạo phòng này.</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section></main>
  if(!game||!packet)return <main className="party-page cd"><p role="status">{room.error||'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></main>
  const players=packet.roster.players
  const feedback=<>{!room.connected&&<div className="party-connection" role="status">{room.error||'Đang kết nối lại…'}</div>}{error&&<p className="party-error" role="alert">{error}</p>}</>
  if(game.phase==='lobby')return <main className="party-page cd cd-lobby"><div className="cd-lobby-content"><header><Link to={`/${SLUG}`}>Chiếm Đất</Link><h1>Mời cả làng cùng chiếm đất!</h1></header>{feedback}<PartyLobby slug={SLUG} code={code} players={players} capacity={50} minPlayers={4} busy={busy||!room.connected} onStart={()=>void action({type:'start'})}><RulesSummary/></PartyLobby></div></main>
  if(game.phase==='finished')return <CdHostFinished game={game} players={players} code={code} onNewRoom={()=>void newRoom()} newRoomDisabled={busy||!auth.token} needsLogin={!auth.token} feedback={feedback}/>
  return <><CdHostScene game={game} players={players} seconds={seconds} code={code} busy={busy} connected={room.connected} feedback={feedback} onPause={()=>void action({type:game.paused?'resume':'pause'})} onEnd={()=>setConfirmEnd(true)}/>{confirmEnd&&<EndConfirmation busy={busy} error={error} cancel={()=>setConfirmEnd(false)} confirm={()=>void action({type:'end'})}/>}</>
}
