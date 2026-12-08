import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG,roomCode } from './room'
import './cd.css'
export default function CdJoin(){
  const code=roomCode(useParams().code)
  return <div className="cd cd-join"><PartyJoin key={code} slug={SLUG} code={code} runningHint="Bạn sẽ vào chơi từ vòng sau. Cùng theo dõi làng mình nhé!"/></div>
}
