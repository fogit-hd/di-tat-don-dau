import type { BiaHostView } from './contracts'
import type { PartyPlayer } from '../../shared/party/usePartyRoom'
const surnames=['Nguyễn','Trần','Lê','Phạm','Hoàng'],given=['Minh An','Ngọc Bình','Hải Châu','Thùy Dương','Đức Giang','Thanh Hà','Quốc Huy','Bảo Khánh','Mai Linh','Anh Minh']
/** DEV fixture only: never joins a room or sends a gameplay action. */
export function hostFixture(params:URLSearchParams):{game:BiaHostView;players:PartyPlayer[]} {
  const raw=Number(params.get('n')??30),n=Number.isFinite(raw)?Math.max(3,Math.min(50,Math.floor(raw))):30
  const requested=params.get('phase'),phase=requested==='write'||requested==='reveal'||requested==='finished'?requested:'vote'
  const players=Array.from({length:n},(_,i)=>({id:`preview-${i}`,name:`${surnames[Math.floor(i/10)]} ${given[i%10]}`,connected:true}))
  const reveal=phase==='reveal'||phase==='finished'
  const texts=['Năm 1999','Năm 2011','Hội chợ mùa xuân 2008','Năm 2015, do Thủ tướng Đức giới thiệu tại hội chợ Hannover','Năm 2004','Đầu thế kỷ XXI']
  const game:BiaHostView={phase,round:phase==='finished'?6:3,totalRounds:6,deadline:null,remainingMs:phase==='write'?27000:14000,paused:false,prompt:'Mốc nào gắn với việc nêu khái niệm Công nghiệp 4.0 tại Hannover (Đức)?',submittedCount:Math.floor(n*.8),voterCount:n,votedCount:Math.floor(n*.7),scores:players.map((p,i)=>({id:p.id,score:1500-i*20})),
    ...(phase!=='write'?{cards:texts.map((text,i)=>({id:`r3-${i}`,label:String.fromCharCode(65+i),text,hidden:i===4,...(reveal?{isTruth:i===1,authorIds:i===1||i===5?[]:i===2?players.slice(0,2).map(p=>p.id):[players[i%n].id],voterIds:players.filter((_,j)=>j%5===i).map(p=>p.id),fooled:i===1||i===4?0:players.filter((_,j)=>j%5===i).length}:{})}))}:{}),
    ...(reveal?{truthText:'Năm 2011',explanation:'Khái niệm Công nghiệp 4.0 được nêu tại Hội chợ Hannover (Đức) năm 2011.'}:{}),
    ...(phase==='finished'?{ranking:players.map((p,i)=>({id:p.id,rank:i+1,score:2400-i*35,fooledTotal:30-Math.floor(i/2),correctVotes:6-Math.floor(i/10)}))}:{})}
  return {game,players}
}
