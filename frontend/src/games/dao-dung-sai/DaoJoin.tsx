import { useParams } from 'react-router-dom'
import { PartyJoin } from '../../shared/party/PartyJoin'
import { SLUG, roomCode } from './room'
export default function DaoJoin() { const code = roomCode(useParams().code); return <PartyJoin key={code} slug={SLUG} code={code} runningHint="Ván đang chơi, bạn sẽ bắt đầu dưới biển."/> }
