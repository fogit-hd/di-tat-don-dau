import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG, roomCode } from './room'
import './pc.css'
export default function PcJoin() {
  const code = roomCode(useParams().code)
  return <div className="pc pc-join"><PartyJoin key={code} slug={SLUG} code={code} runningHint="Bạn được 1.000 xu và sẽ vào chơi từ phiên sau."/></div>
}
