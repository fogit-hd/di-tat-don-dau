import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG, roomCode } from './room'
import './td.css'
export default function TdJoin() {
  const code = roomCode(useParams().code)
  return <div className="td td-join"><PartyJoin key={code} slug={SLUG} code={code} runningHint="Bạn sẽ vào gõ từ đoạn trống sau."/></div>
}
