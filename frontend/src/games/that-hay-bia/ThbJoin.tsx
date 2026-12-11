import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG,roomCode } from './room'
import './thb.css'
export default function ThbJoin(){
  const code=roomCode(useParams().code)
  return <div className="thb thb-join"><PartyJoin key={code} slug={SLUG} code={code} runningHint="Bạn sẽ vào chơi từ vòng sau. Cùng theo dõi sân khấu nhé!"/></div>
}
