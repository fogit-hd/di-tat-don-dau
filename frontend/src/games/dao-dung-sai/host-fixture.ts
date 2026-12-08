import type { DaoHostView } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'

const surnames = ['Nguyễn','Trần','Lê','Phạm','Hoàng']
const givenNames = ['Minh An','Ngọc Bình','Hải Châu','Thùy Dương','Đức Giang','Thanh Hà','Quốc Huy','Bảo Khánh','Mai Linh','Anh Minh']
export const previewPlayers: PartyPlayer[] = Array.from({length:50}, (_,i) => ({ id:`preview-${String(i+1).padStart(2,'0')}`, name:`${surnames[Math.floor(i/10)]} ${givenNames[i%10]}`, connected:true }))

/** Static design fixtures only; this route never joins a room or sends game actions. */
export function hostFixture(params: URLSearchParams): DaoHostView {
  const requested = params.get('phase'), phase = requested === 'reveal' || requested === 'finished' ? requested : 'question'
  const requestedSea = Number(params.get('sea') ?? 20), sea = Number.isFinite(requestedSea) ? Math.max(0,Math.min(50,Math.floor(requestedSea))) : 20
  return {
    phase, round:phase === 'finished' ? 12 : 4, totalRounds:12, deadline:null, remainingMs:phase === 'question' ? 8000 : 5000, paused:false,
    statement:{ prompt:'Cách mạng công nghiệp lần thứ hai (nửa cuối thế kỷ XIX – đầu thế kỷ XX) gắn với:', shownAnswer:'Internet vạn vật' },
    answeredCount:38, aliveCount:50-sea, seaCount:sea,
    positions:previewPlayers.map((p,i) => ({ id:p.id, state:i<sea ? 'sea' : 'island', score:1200-i*15, ...(phase==='reveal' ? { choice:i%2===0, correct:i%2!==0 } : {}) })),
    ...(phase==='reveal' ? { reveal:{ truth:false, correctAnswerText:'Năng lượng điện và sản xuất hàng loạt', explanation:'Cách mạng công nghiệp lần thứ hai sử dụng năng lượng điện, tạo ra dây chuyền sản xuất hàng loạt.', calm:params.get('calm')==='1' } } : {}),
    ...(phase==='finished' ? { ranking:previewPlayers.map((p,i)=>({id:p.id,rank:i+1,score:2400-i*35,survivedRounds:12-Math.floor(i/5)})) } : {}),
  }
}
