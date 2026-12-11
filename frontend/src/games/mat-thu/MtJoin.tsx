import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG, roomCode } from './room'
import './mt.css'
export default function MtJoin() {
  const code = roomCode(useParams().code)
  return <div className="mt mt-join"><PartyJoin key={code} slug={SLUG} code={code} runningHint="Bạn sẽ được xếp vào một đội từ mật thư sau."/></div>
}
