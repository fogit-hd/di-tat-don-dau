import { useRef, useState } from 'react'
import { Link,useParams } from 'react-router-dom'
import { loadPlayerSession } from '../../shared/party/storage'
import { usePartyRoom,type PlayerEnvelope } from '../../shared/party/usePartyRoom'
import { useCountdown } from '../../shared/party/useCountdown'
import type { BiaHostView,BiaPlayerView } from './contracts'
import { ThbRoundResult,ThbVoteButton,ThbWriteForm } from './ThbPlayerControls'
import { SLUG,roomCode } from './room'
import '../../shared/party/party.css'
import './thb.css'
export default function ThbPlay(){const code=roomCode(useParams().code);return <ThbPlayRoom key={code} code={code}/>}
function ThbPlayRoom({code}:{code:string}){
  const session=loadPlayerSession(SLUG,code)
  const room=usePartyRoom<BiaHostView,BiaPlayerView>({slug:SLUG,code,token:session?.token||'',role:'player'})
  const packet=room.envelope as PlayerEnvelope<BiaPlayerView>|null,game=packet?.game
  if(!session)return <main className="party-page thb"><section className="party-panel party-join"><h1>Vào phòng trước nhé</h1><Link to={`/${SLUG}/join/${code}`}>Nhập tên để tham gia</Link></section></main>
  if(!game||!packet)return <main className="party-page thb"><p role="status">{room.error||'Đang kết nối phòng chơi…'}</p><Link to={`/${SLUG}/join/${code}`}>Vào lại phòng</Link></main>
  return <ThbPlayerSession code={code} room={room} packet={packet}/>
}
function ThbPlayerSession({code,room,packet}:{code:string;room:ReturnType<typeof usePartyRoom<BiaHostView,BiaPlayerView>>;packet:PlayerEnvelope<BiaPlayerView>}){
  const game=packet.game,seconds=useCountdown(game.deadline,room.serverOffset,game.remainingMs)
  const [sending,setSending]=useState(false),[error,setError]=useState<{round:number;phase:string;message:string}|null>(null)
  const [optimistic,setOptimistic]=useState<{round:number;cardId:string}|null>(null),inFlight=useRef(false)
  async function act(type:'bluff'|'vote',value:string){
    if(!game||inFlight.current||game.paused||!room.connected||seconds<=0)return
    const round=game.round,phase=game.phase
    inFlight.current=true;setSending(true);setError(null)
    if(type==='vote')setOptimistic({round,cardId:value})
    try{await room.act(type==='bluff'?{type,round,text:value}:{type,round,cardId:value})}
    catch(err){
      setError({round,phase,message:err instanceof Error?err.message:'Chưa gửi được. Hãy thử lại nhé.'})
    }finally{inFlight.current=false;setSending(false);setOptimistic(null)}
  }
  const waiting=!game.active,disabled=sending||!room.connected||game.paused||seconds<=0
  const message=error?.round===game.round&&error.phase===game.phase?error.message:''
  const selected=optimistic?.round===game.round?optimistic.cardId:game.myVote
  return <main className="thb thb-phone"><header className="thb-player-status"><strong title={packet.me.name}>{packet.me.name}</strong>{game.phase==='lobby'?<span>Đang chờ · Phòng {code}</span>:<><span>Vòng {game.round}/{game.totalRounds}</span><span>{game.score} điểm · Hạng {game.rank}</span></>}</header>
    {!room.connected&&<div className="party-connection" role="status">{room.error||'Đang kết nối lại…'}</div>}
    {game.phase==='lobby'&&<section className="thb-phone-wait"><h1>Bạn đã có mặt!</h1><p>Chờ chủ phòng mở màn nhé, <strong>{packet.me.name}</strong>.</p><p>Bịa thật khéo, tìm ra sự thật giữa đám tin đồn.</p></section>}
    {game.phase==='countdown'&&<section className="thb-phone-wait" role="status"><h1>Sắp mở màn!</h1><strong className="thb-phone-number">{seconds||1}</strong><p>Chuẩn bị bịa một đáp án nghe như thật.</p></section>}
    {game.prompt&&['write','vote','reveal'].includes(game.phase)&&<section className="thb-board"><h1>{game.prompt}</h1></section>}
    {(game.phase==='write'||game.phase==='vote')&&<><div className="thb-phone-phase"><h2>{game.phase==='write'?'Bịa đáp án':'Đâu là sự thật?'}</h2><strong role="timer" aria-label={`Còn ${seconds} giây`}>{seconds}s</strong></div>{waiting?<section className="thb-phone-wait" role="status"><h2>Bạn sẽ vào chơi từ vòng sau</h2><p>Vừa kịp vào làng! Cùng theo dõi câu chuyện trên màn hình lớn nhé.</p></section>:game.phase==='write'?<ThbWriteForm key={game.round} game={game} disabled={disabled} onSend={text=>act('bluff',text)} error={message}/>:<><div className="thb-vote-list">{game.cards?.filter(c=>!c.hidden).map(c=><ThbVoteButton key={c.id} card={c} selected={selected===c.id} disabled={disabled} onChoose={id=>void act('vote',id)}/>)}</div><p className="thb-muted">Thẻ của bạn không hiện ở đây. Có thể đổi phiếu tới khi hết giờ hoặc cả phòng đã bầu.</p>{sending&&<p role="status">Đang gửi phiếu…</p>}</>}</>}
    {game.phase==='reveal'&&<ThbRoundResult game={game}/>}
    {game.phase==='finished'&&<section className="thb-phone-wait"><h1>Hạ màn, chuyện còn vui!</h1><p>{packet.me.name}</p><span>Hạng chung cuộc</span><strong className="thb-phone-number">{game.finalRank??game.rank}</strong><h2>{game.score} điểm</h2><p>Xem bảng xếp hạng trên màn hình chủ phòng.</p><Link to={`/${SLUG}`}>Về trang trò chơi</Link></section>}
    {message&&game.phase!=='write'&&<p className="party-error" role="alert">{message}</p>}
    {game.paused&&<div className="thb-phone-paused" role="status"><h2>Chủ phòng đang tạm dừng</h2><p>Mình chờ một chút nhé.</p></div>}
  </main>
}
