import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { gradeAnswer, toPlayerQuestion } from '../quiz/grade'
import type { QuizSet } from '../quiz/types'
import { DUCK_COLORS, type DuckColor, type ExperienceSnapshot as RaceSnapshot, type ExperienceShared, type ExperiencePrivate, type RaceLog } from '../contracts'
import { RaceError, joinRace as legacyJoin, type RaceRoom, type Racer } from '../engine'
import { EXPERIENCE_RULES as R, unityTarget, unityPercent, questionDurationMs, HEAD_COSMETICS, BODY_COSMETICS, OUTFIT_COSMETICS, type QuizPhase, type ChoiceKind, type Cosmetics, type ScoreEvent, type RoomEntry, type ExperienceNotice, type EventFX, type TreasureView, type TreasureFind, type AnswerResponse, QUESTION_REWARD_RANGES, QUESTION_WRONG_MS } from '../experience-contracts'

type Turn = { phase: QuizPhase; until: number; reward: number; cycle: number; cosmetics: Cosmetics; seq: number; raceDepth?: number; events: ScoreEvent[]; shieldUntil?: number; treasures?: TreasureView[]; resumeQuiz?: {phase: QuizPhase; remaining: number}; hint?: boolean; eliminated?: string[]; revealed?: string; textHint?: string; lastQuestionIndex?: number; bonusPending?: boolean; bonusIndex?: number; notices?: ExperienceNotice[]; choice?: ChoiceKind; given: number; totalGiven: number; streak: number; owes: boolean; helpSponsors?: string[]; requestChain?: number; helpReceived: number; requestsReceived: number }
type StageOutcome = { stage: number; bar: number; target: number; full: boolean }
type State = { turns:Record<string,Turn>; joins?:Record<string,string>; pauseAt?:number; pausedMs:number; elapsed:number; bar: number; settledStages: number; outcomes: StageOutcome[]; treasureFinds?: TreasureFind[]; dropRequests?: Record<string,string> }
export type ExperienceQuizSet = Pick<QuizSet, 'id' | 'title' | 'questions'>
export type ExperienceRoom = RaceRoom & { mode:'quiz-v4'; experienceState:State; quizSet:ExperienceQuizSet }
function questions(room:RaceRoom){if(!isExperience(room)||!room.quizSet?.questions.length)throw new RaceError('Hãy chọn bộ câu hỏi trước khi mở phòng.');return room.quizSet.questions}
const SHIELD_LIFETIME_MS=30_000
function questionDeck(room:RaceRoom){const deck=questions(room).map((_,i)=>i);for(let i=deck.length-1;i>0;i--){const j=randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}return deck}
export function isExperience(room:RaceRoom):room is ExperienceRoom{return (room as ExperienceRoom).mode==='quiz-v4'}
// Saved rooms without point-based counters start them at zero; old event counts cannot
// recover weighted points. Past stages are not replayed.
// The repair is idempotent and runtime writes never undo it, so it runs once per loaded room state
// instead of on every turn lookup (that was O(players²) per tick).
const repaired=new WeakSet<State>()
const state=(room:RaceRoom)=>{
 if(!isExperience(room))throw new RaceError('Phòng không dùng luật hiện tại.')
 const s=room.experienceState
 if(repaired.has(s))return s
 if(s.outcomes===undefined){s.settledStages=Math.min(R.eraCount,Math.floor(s.elapsed/R.eraMs));s.outcomes=[]}
 s.settledStages??=s.outcomes.length
 s.bar??=0
 for(const p of room.players){const t=s.turns[p.id];if(!t)continue
  t.given??=0;t.totalGiven??=0;t.streak??=0;t.owes??=false;t.helpReceived??=0;t.requestsReceived??=0
  p.shield=Math.min(1,p.shield)
  if(['chests','opening'].includes(t.phase as string)||(t.phase==='target'&&!t.choice)){t.phase='choice';t.until=0}
 }
 repaired.add(s)
 return s
}
const turn=(room:RaceRoom,p:Racer)=>state(room).turns[p.id]
const elapsedAt=(room:RaceRoom,now:number)=>Math.min(R.durationMs,Math.max(0,(state(room).pauseAt??now)-room.startedAt-state(room).pausedMs))
function log(room:RaceRoom,p:Racer|null,text:string,at:number,kind:RaceLog['kind']='system'){
 const entry={id:randomUUID(),at,text,kind};room.logs.unshift(entry);room.logs.length=Math.min(200,room.logs.length)
 if(p){p.logs.unshift(entry);p.logs.length=Math.min(300,p.logs.length)}
}
export function createExperience(now=Date.now(),quizSet:ExperienceQuizSet):ExperienceRoom{
 if(!quizSet?.questions.length)throw new RaceError('Hãy chọn bộ câu hỏi trước khi mở phòng.')
 return {code:'D'+randomBytes(3).toString('hex').toUpperCase(),hostToken:randomBytes(24).toString('hex'),phase:'lobby',createdAt:now,startedAt:0,endsAt:0,duration:R.durationMs,lastTick:now,lastSpawn:now,players:[],hazards:[],logs:[],storage:'memory',mode:'quiz-v4',quizSet:structuredClone(quizSet),experienceState:{turns:{},pausedMs:0,elapsed:0,bar:0,settledStages:0,outcomes:[]}}
}
export function roomEntry(room:RaceRoom):RoomEntry{
 const capacity=isExperience(room)?R.capacity:50,count=room.players.length
 const available=room.phase==='lobby'&&count<capacity
 return {code:room.code,phase:room.phase,count,capacity,available,mode:isExperience(room)?'quiz-v4':undefined,message:available?'Phòng đang nhận người chơi.':room.phase==='finished'?'Phòng đã kết thúc.':room.phase!=='lobby'?'Phòng đã bắt đầu.':`Phòng đã đủ ${capacity} người chơi.`}
}
export function joinExperience(room:RaceRoom,name:string,color:string,now=Date.now(),joinId?:string){
 // A retry with the same browser's per-room random key resumes only its own
 // identity. A matching name alone never grants access to an existing player.
 const saved=joinId&&state(room).joins?.[joinId],existing=saved&&room.players.find(p=>p.id===saved)
 if(existing)return existing
 const entry=roomEntry(room);if(!entry.available)throw new RaceError(entry.message,409)
 name=name.normalize('NFC').trim().replace(/\s+/gu,' ')
 if(room.players.some(p=>p.name.normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('vi-VN')===name.toLocaleLowerCase('vi-VN')))throw new RaceError('Tên người chơi đã có trong phòng. Hãy chọn tên khác.',409)
 const p=legacyJoin(room,name,color,'duckee',now)
 p.x=p.y=p.progress=p.target=0;p.gearHead=p.gearBody=undefined
 p.deck=questionDeck(room)
 state(room).turns[p.id]={phase:'ready',until:0,reward:0,cycle:0,raceDepth:Math.round(((room.players.indexOf(p)*.61803398875)%1)*6000)/1000,cosmetics:{glasses:'',scarf:''},seq:0,events:[],given:0,totalGiven:0,streak:0,owes:false,helpReceived:0,requestsReceived:0}
 if(joinId)(state(room).joins??={})[joinId]=p.id
 return p
}
export function startExperience(room:RaceRoom,now=Date.now()){
 if(room.phase!=='lobby')throw new RaceError('Phòng không còn ở sảnh chờ.')
 if(!room.players.length)throw new RaceError('Cần ít nhất một người chơi.')
 room.duration=R.durationMs;room.phase='countdown';room.startedAt=now+3000;room.endsAt=room.startedAt+R.durationMs;room.lastTick=now
}
function active(room:RaceRoom,now:number){tickExperience(room,now);if(room.phase!=='racing')throw new RaceError('Trận chưa bắt đầu hoặc đã kết thúc.');if(state(room).pauseAt!==undefined)throw new RaceError('Chủ phòng đang tạm dừng trận.')}
export function rankExperience(room:RaceRoom){return [...room.players].sort((a,b)=>b.points-a.points||b.correct-a.correct||a.id.localeCompare(b.id))}
/** Every point mutation passes here. Presentation never awards a point. */
export function changePoints(room:RaceRoom,p:Racer,delta:number,reason:string,at:number,protectedEffect=false,fx?:EventFX){
 const s=turn(room,p);delta=Math.trunc(delta)
 if(delta<0&&protectedEffect&&p.shield){p.shield--;s.shieldUntil=undefined;delta=0;reason+=' · khiên đã chặn'}
 const before=p.points;p.points=Math.max(0,p.points+delta);const actual=p.points-before
 p.x=p.points*R.pixelsPerPoint;p.progress=p.target=p.points
 s.events.push({seq:++s.seq,at,before,after:p.points,delta:actual,reason,...(actual&&fx?{fx}:{})});s.events=s.events.slice(-32)
 log(room,p,`${reason}: ${actual>0?'+':''}${actual} điểm.`,room.startedAt+state(room).pausedMs+at,'card')
 return actual
}
function currentQuestion(room:RaceRoom,p:Racer){
 const bank=questions(room),t=turn(room,p)
 return bank[t.bonusIndex??p.deck[p.cursor%p.deck.length]]
}
function open(room:RaceRoom,p:Racer,at:number){
 const s=turn(room,p),bank=questions(room)
 if(s.bonusPending){
  s.bonusPending=false
  const preferred=bank.map((q,i)=>({q,i})).filter(({q})=>q.type==='MULTI'||q.type==='TEXT')
  const pool=preferred.length?preferred:bank.map((q,i)=>({q,i}))
  const fresh=pool.filter(({i})=>i!==s.lastQuestionIndex)
  // Avoid repeating the last question even if it is the set's sole preferred type.
  const eligible=fresh.length?fresh:bank.map((q,i)=>({q,i})).filter(({i})=>i!==s.lastQuestionIndex)
  const candidates=eligible.length?eligible:pool
  s.bonusIndex=candidates[randomInt(candidates.length)].i
 }else if(p.cursor>0&&p.cursor%bank.length===0){
  const last=p.deck[p.deck.length-1]
  p.deck=questionDeck(room)
  if(bank.length>1&&p.deck[0]===last){const j=randomInt(1,p.deck.length);[p.deck[0],p.deck[j]]=[p.deck[j],p.deck[0]]}
 }
 const q=currentQuestion(room,p)
 s.lastQuestionIndex=s.bonusIndex??p.deck[p.cursor%p.deck.length]
 s.phase='question';s.until=at+questionDurationMs(q)
 const [min,max]=QUESTION_REWARD_RANGES[q.type]
 s.reward=s.bonusIndex===undefined?randomInt(min,max+1):40
 s.eliminated=[];s.revealed=undefined;s.textHint=undefined
 if(s.hint){
  if(q.type==='SINGLE'&&q.options.length>2){
   const wrong=q.options.filter(o=>o.id!==q.answer.optionId).map(o=>o.id)
   const count=q.options.length===3?1:2
   while(s.eliminated.length<count&&wrong.length)s.eliminated.push(wrong.splice(randomInt(wrong.length),1)[0])
   s.hint=false
  }else if(q.type==='MULTI'){
   s.revealed=q.answer.optionIds[randomInt(q.answer.optionIds.length)];s.hint=false
  }else if(q.type==='TEXT'){
   s.textHint=q.answer.accepted[0].normalize('NFC').split(/(\s+)/u).map((word,wordIndex)=>/\s/u.test(word)?word:Array.from(word).map((c,i)=>wordIndex===0&&i===0?c:'_').join(' ')).join('');s.hint=false
  }
 }
 s.cycle++;s.choice=undefined;p.questionAt=at;p.answer=undefined
}
export function openQuestion(room:RaceRoom,p:Racer,now=Date.now()){
 active(room,now);if(turn(room,p).phase!=='ready')throw new RaceError('Câu hỏi chưa sẵn sàng.');open(room,p,state(room).elapsed)
}
export function armHope(room:RaceRoom,p:Racer,now=Date.now()){
 active(room,now);if(!['ready','wait','wrong','choice','target','treasure'].includes(turn(room,p).phase)||p.starUsed||p.starArmed)throw new RaceError('Ngôi sao dùng một lần, trước câu hỏi kế tiếp.')
 p.starArmed=p.starUsed=true;log(room,p,'Đã dùng Ngôi sao cho câu kế tiếp.',now)
}
function resolveAnswer(room:RaceRoom,p:Racer,response:AnswerResponse|null,at:number){
 const s=turn(room,p),q=currentQuestion(room,p),correct=gradeAnswer(q,response)&&at<s.until,star=p.starArmed
 let reward=0
 const owes=s.owes,sponsors=[...new Set(s.helpSponsors??[])];s.owes=false;s.helpSponsors=[]
 if(correct){
  reward=changePoints(room,p,s.reward*(star?2:1),'Trả lời đúng'+(star?' · Ngôi sao':''),at)
  p.correct++;s.streak++
  let given=1;const sources=['Trả lời đúng']
  if(s.streak%3===0){given+=2;sources.push('Chuỗi đúng')}
  if(owes){
   given+=2;sources.push('Trả ơn')
   for(const id of sponsors){const helper=room.players.find(q=>q.id===id&&q.id!==p.id);if(!helper)continue
    changePoints(room,p,15,'Trả ơn',at);changePoints(room,helper,15,'Trả ơn',at)
    notice(room,p,helper,'Trả ơn',`Bạn và ${helper.name} mỗi người nhận 15 điểm nhờ Trả ơn`,15,at)
    notice(room,helper,p,'Trả ơn',`${p.name} trả lời đúng sau khi được bạn giúp. Bạn nhận 15 điểm`,15,at)
   }
  }
  if(s.bonusIndex!==undefined){given+=3;sources.push('Câu thử thách')}
  contribute(room,p,given)
  notice(room,p,p,'Trả lời đúng',`${sources.join(' · ')} · Sức bầy +${stagePercent(room,given)}`,0,at)
  s.phase=s.bonusIndex===undefined?'choice':'wait';s.until=s.bonusIndex===undefined?0:at+R.waitMs
 }else{ s.streak=0;if(star)reward=changePoints(room,p,-s.reward,'Ngôi sao · chưa đúng',at);s.phase='wrong';s.until=at+QUESTION_WRONG_MS[q.type] }
 p.starArmed=false;p.answered++
 const correctAnswer=q.type==='SINGLE'?q.answer.optionId:q.type==='TRUE_FALSE'?q.answer.value:q.type==='MULTI'?q.answer.optionIds:q.answer.accepted[0]
 p.answer={selected:response,correct:correctAnswer,explanation:q.explanation??'',reward,stake:star?s.reward:0,nextAt:s.until}
 if(correct&&s.bonusIndex!==undefined){s.hint=true;notice(room,p,p,'Gợi ý','Bạn nhận thẻ Gợi ý cho câu phù hợp kế tiếp',0,at)}
 if(correct&&s.bonusIndex===undefined&&randomInt(200)<5&&(s.treasures?.length??0)<20)grantTreasure(room,p,at)
 activateTreasure(room,p,at)
 log(room,p,correct?`Trả lời đúng, nhận ${reward} điểm.`:response===null?'Hết thời gian trả lời.':'Câu trả lời chưa đúng.',room.startedAt+state(room).pausedMs+at,'answer')
}
export function submitAnswer(room:RaceRoom,p:Racer,questionId:string,response:AnswerResponse,now=Date.now()){
 active(room,now);const s=turn(room,p),q=currentQuestion(room,p)
 if(s.phase!=='question')throw new RaceError('Câu hỏi đã được chốt hoặc chưa mở.')
 if(questionId!==`${q.id}:${s.cycle}`)throw new RaceError('Câu hỏi đã đổi. Hãy xem câu hiện tại.')
 if(q.type==='SINGLE'&&'optionId' in response&&s.eliminated?.includes(response.optionId))throw new RaceError('Đáp án này đã được Gợi ý loại.')
 if(q.type==='MULTI'&&'optionIds' in response&&s.revealed)response={optionIds:[...new Set([...response.optionIds,s.revealed])]}
 resolveAnswer(room,p,response,state(room).elapsed)
}
function notice(room:RaceRoom,p:Racer,actor:Racer|null,title:string,text:string,delta:number,at:number,fx?:EventFX,counterpartId?:string){
 const t=turn(room,p)
 ;(t.notices??=[]).push({id:randomUUID(),at,eventId:title==='Câu thử thách'?'knowledge-challenge':title,title,actorId:actor?.id??'',actorName:actor?.name??'Cả lớp',counterpartId,delta,text,...(fx?{fx}:{})})
 t.notices=t.notices.slice(-64)
 log(room,p,text,room.startedAt+state(room).pausedMs+at,'card')
}
function stagePercent(room:RaceRoom,amount:number){return unityPercent(amount,unityTarget(room.players.length,Math.min(R.eraCount,state(room).settledStages+1)))}
function contribute(room:RaceRoom,p:Racer,amount:number){
 const t=turn(room,p);state(room).bar+=amount;t.given+=amount;t.totalGiven+=amount
}
function neighbours(room:RaceRoom,p:Racer,choice:ChoiceKind,ranks=rankExperience(room),reach=3){
 const i=ranks.indexOf(p)
 return choice==='help'?ranks.slice(i+1,i+1+reach):choice==='request'&&i>=ranks.length/2?ranks.filter(q=>q.id!==p.id):[]
}
/** Scores move while a player is choosing, so a pick from the list they saw may now sit a few places further away. */
const TARGET_REACH=6
function choiceAvailability(room:RaceRoom,p:Racer,ranks=rankExperience(room)){
 const eligible=(choice:ChoiceKind)=>neighbours(room,p,choice,ranks).some(q=>choice==='help'?turn(room,q).helpReceived<1:turn(room,q).requestsReceived<2)
 const help=eligible('help'),lower=ranks.indexOf(p)>=room.players.length/2,limited=(turn(room,p).requestChain??0)>=2,request=lower&&!limited&&eligible('request')
 return {self:{available:true,reason:''},help:{available:help,reason:help?'':'Không còn người trong 3 hạng ngay sau có thể nhận Kéo bạn'},request:{available:request,reason:request?'':limited?'Đã dùng hai lần liên tiếp. Chọn Chạy riêng hoặc Kéo bạn trước khi yêu cầu tiếp.':!lower?'Chỉ mở khi bạn ở nửa dưới bảng xếp hạng':'Không còn người chơi khác có thể nhận yêu cầu'}}
}
export function chooseChoice(room:RaceRoom,p:Racer,choice:string,now=Date.now()){
 active(room,now);const t=turn(room,p),at=state(room).elapsed
 if(t.phase!=='choice'&&t.phase!=='target')throw new RaceError('Bạn đã chọn cách hoặc chưa trả lời đúng.')
 if(!['self','help','request'].includes(choice))throw new RaceError('Lựa chọn không hợp lệ.')
 const kind=choice as ChoiceKind,option=choiceAvailability(room,p)[kind]
 if(!option.available)throw new RaceError(option.reason)
 t.choice=kind
 if(kind!=='self'){t.phase='target';return}
 t.requestChain=0
 const protectedBefore=p.shield>0
 const delta=changePoints(room,p,randomInt(30,51),'Chạy riêng',at),draw=randomInt(20)
 notice(room,p,p,'Chạy riêng',`Bạn nhận ${delta} điểm từ Chạy riêng`,delta,at)
 if(draw<1){p.shield=1;t.shieldUntil=at+SHIELD_LIFETIME_MS;notice(room,p,p,'Khiên','Bạn nhận Khiên, chặn được một nhờ đẩy hoặc một lần bão',0,at)}
 else if(draw<(protectedBefore?9:5)){t.bonusPending=true;notice(room,p,p,'Câu thử thách',`Nhận Câu thử thách · đúng +40 điểm và một thẻ Gợi ý · Sức bầy +${stagePercent(room,4)} (gồm trả lời đúng)`,0,at)}
 t.phase='wait';t.until=at+R.waitMs
}
export function chooseTarget(room:RaceRoom,p:Racer,targetId:string,now=Date.now()){
 active(room,now);const t=turn(room,p),at=state(room).elapsed,choice=t.choice
 if(t.phase!=='target'||!choice||choice==='self')throw new RaceError('Không có mục tiêu cần chọn.')
 const option=choiceAvailability(room,p)[choice]
 // Ranking and stage limits are revalidated at settlement, never trusted from a stale snapshot.
 if(!option.available)throw new RaceError(option.reason)
 const q=neighbours(room,p,choice,undefined,TARGET_REACH).find(q=>q.id===targetId)
 if(!q)throw new RaceError('Người chơi được chọn không hợp lệ cho lựa chọn này.')
 const qt=turn(room,q)
 if(choice==='help'){
  if(qt.helpReceived>=1)throw new RaceError('Đã nhận Kéo bạn trong chặng này')
  qt.helpReceived++;qt.owes=true;qt.helpSponsors=[...new Set([...(qt.helpSponsors??[]),p.id])];t.requestChain=0
  const gift=changePoints(room,q,randomInt(25,41),'Kéo bạn',at),gain=changePoints(room,p,randomInt(35,46),'Kéo bạn',at)
  contribute(room,p,3)
  notice(room,q,p,'Kéo bạn',`${p.name} tặng bạn ${gift} điểm. Trả lời đúng câu tiếp theo để trả ơn`,gift,at)
  notice(room,p,p,'Kéo bạn',`Bạn nhận ${gain} điểm, ${q.name} nhận ${gift} điểm. Sức bầy tăng ${stagePercent(room,3)}`,gain,at,undefined,q.id)
 }else{
  if(qt.requestsReceived>=2)throw new RaceError('Đã nhận đủ 2 yêu cầu trong chặng này')
  qt.requestsReceived++;t.requestChain=(t.requestChain??0)+1
  if(q.shield){q.shield--;qt.shieldUntil=undefined;notice(room,q,p,'Nhờ đẩy',`Khiên đã chặn yêu cầu của ${p.name}. Điểm của bạn được giữ nguyên.`,0,at,undefined,q.id);notice(room,p,p,'Nhờ đẩy',`Khiên của ${q.name} chặn · bạn không được gì · không góp vào Sức bầy.`,0,at,undefined,q.id)}
  else{
   const amount=Math.min(q.points,Math.round(q.points*(.04+randomInt(0,1000001)/1000000*.02)))
   const paid=-changePoints(room,q,-amount,`Nhờ đẩy · chuyển sang ${p.name}`,at)
   changePoints(room,p,paid,`Nhờ đẩy · nhận từ ${q.name}`,at)
   notice(room,q,p,'Nhờ đẩy',`${p.name} nhận ${paid} điểm từ bạn`, -paid,at)
   notice(room,p,p,'Nhờ đẩy',`Bạn nhận ${paid} điểm từ ${q.name}`,paid,at,undefined,q.id)
  }
 }
 t.phase='wait';t.until=at+R.waitMs
}
/** Pause only this player's quiz at a safe boundary; an issued question always finishes first. */
function activateTreasure(room:RaceRoom,p:Racer,at:number){
 const t=turn(room,p)
 if(!t.treasures?.length||t.phase==='treasure'||t.phase==='question')return
 t.resumeQuiz={phase:t.phase,remaining:['wait','wrong'].includes(t.phase)?Math.max(0,t.until-at):0}
 t.phase='treasure';t.until=0
}
function grantTreasure(room:RaceRoom,p:Racer,at:number){
 const t=turn(room,p)
 if((t.treasures?.length??0)>=20)throw new RaceError('Người chơi đang có quá nhiều kho báu chờ mở.')
 const chest:TreasureView={id:randomUUID(),phase:'ready'}
 ;(t.treasures??=[]).push(chest)
 const s=state(room);(s.treasureFinds??=[]).push({id:chest.id,name:p.name,at});s.treasureFinds=s.treasureFinds.slice(-64)
 log(room,p,`${p.name} tìm thấy Kho báu!`,room.startedAt+s.pausedMs+at,'card')
 activateTreasure(room,p,at)
 return chest
}
export function dropTreasure(room:RaceRoom,requestId:string,now=Date.now()){
 active(room,now);const s=state(room)
 if(!/^[0-9a-f-]{36}$/i.test(requestId))throw new RaceError('Mã thả kho báu không hợp lệ.')
 if(s.dropRequests?.[requestId])return
 const eligible=room.players.filter(p=>(turn(room,p).treasures?.length??0)<20)
 if(!eligible.length)throw new RaceError('Tất cả người chơi đang có kho báu chờ mở.')
 if(Object.keys(s.dropRequests??{}).length>=2000)throw new RaceError('Đã đạt số lượt thả kho báu của phòng.')
 const recipient=eligible[randomInt(eligible.length)],chest=grantTreasure(room,recipient,s.elapsed)
 ;(s.dropRequests??={})[requestId]=chest.id
}
function ownedTreasure(room:RaceRoom,p:Racer,id:string){
 const t=turn(room,p),chest=t.treasures?.[0]
 if(t.phase!=='treasure'||!chest||chest.id!==id)throw new RaceError('Kho báu đã đổi hoặc đã được nhận.',409)
 return {t,chest}
}
export function openTreasure(room:RaceRoom,p:Racer,id:string,index:number,now=Date.now()){
 active(room,now);const {chest}=ownedTreasure(room,p,id)
 if(!Number.isInteger(index)||index<0||index>2)throw new RaceError('Chọn một trong ba rương.')
 if(chest.phase!=='ready')return
 chest.phase='opening';chest.index=index;chest.openedAt=state(room).elapsed;chest.until=chest.openedAt+840
}
function settleTreasure(room:RaceRoom,p:Racer,at:number){
 const chest=turn(room,p).treasures![0],roll=randomInt(100)
 chest.reward=roll<25?'swap':roll<50?'double':'gift'
 if(chest.reward==='swap'&&room.players.length>1){chest.phase='target';return}
 if(chest.reward==='swap'){chest.reward='gift';chest.soloFallback=true}
 chest.before=p.points
 changePoints(room,p,chest.reward==='double'?p.points:200,'Kho báu',at)
 chest.after=p.points;chest.phase='result'
 notice(room,p,p,'Kho báu',chest.reward==='double'?`Nhân đôi điểm hiện tại: ${chest.before} → ${chest.after}`:'Bạn nhận 200 điểm từ Kho báu',chest.after-chest.before,at)
}
export function targetTreasure(room:RaceRoom,p:Racer,id:string,targetId:string,now=Date.now()){
 active(room,now);const {t,chest}=ownedTreasure(room,p,id)
 if(chest.phase==='result')return
 if(chest.phase!=='target'||chest.reward!=='swap')throw new RaceError('Kho báu chưa có quyền hoán đổi.')
 const target=room.players.find(q=>q.id===targetId&&q.id!==p.id)
 if(!target)throw new RaceError('Chọn một người chơi khác trong phòng.')
 const before=p.points,other=target.points,qt=turn(room,target),at=state(room).elapsed
 changePoints(room,p,other-before,'Hoán đổi kho báu',at)
 changePoints(room,target,before-other,'Hoán đổi kho báu',at)
 ;[t.raceDepth,qt.raceDepth]=[qt.raceDepth,t.raceDepth]
 chest.before=before;chest.after=p.points;chest.targetName=target.name;chest.phase='result'
 notice(room,p,p,'Hoán đổi',`Đã hoán đổi điểm và vị trí với ${target.name}`,p.points-before,at,undefined,target.id)
 notice(room,target,p,'Hoán đổi',`${p.name} đã hoán đổi điểm và vị trí với bạn`,target.points-other,at,undefined,p.id)
}
export function continueTreasure(room:RaceRoom,p:Racer,id:string,now=Date.now()){
 active(room,now);const {t,chest}=ownedTreasure(room,p,id)
 if(chest.phase!=='result')throw new RaceError('Hãy mở rương và nhận thưởng trước.')
 t.treasures!.shift()
 if(t.treasures!.length)return
 const resume=t.resumeQuiz??{phase:'ready' as QuizPhase,remaining:0};t.resumeQuiz=undefined;t.phase=resume.phase;t.until=state(room).elapsed+resume.remaining
}
function settleStage(room:RaceRoom,at:number){
 const s=state(room),stage=s.settledStages+1,target=unityTarget(room.players.length,stage),bar=s.bar,full=bar>=target
 for(const p of room.players){
  const t=turn(room,p),given=t.given,weighted=given*room.players.length,tier=given===0?0:weighted>=target?3:weighted*2>=target?2:1,share=unityPercent(given,target),fairShare=unityPercent(1,room.players.length)
  if(full){
   const delta=changePoints(room,p,(stage===R.eraCount?[0,60,100,110]:[0,40,70,80])[tier],'Gió xuôi',at,false,'wind')
   notice(room,p,null,'Gió xuôi',`Gió xuôi · bạn góp ${share} (phần của bạn ${fairShare}) · +${delta}`,delta,at,'wind')
  }else{
   const loss=Math.trunc(p.points*.40*(1-bar/target)*[1,.5,0,0][tier]),blocked=loss>0&&p.shield>0
   const delta=changePoints(room,p,-loss,'Bão',at,true,'lightning')
   notice(room,p,null,'Bão',blocked?'Khiên đã chặn bão':loss===0?`Bão · Sức bầy ${bar}/${target} · bạn góp ${share} · an toàn`:`Bão · Sức bầy ${bar}/${target} · bạn góp ${share} · −${-delta}`,delta,at,blocked||loss===0?undefined:'lightning')
  }
  t.given=0;t.helpReceived=0;t.requestsReceived=0
 }
 s.outcomes.push({stage,bar,target,full});s.settledStages=stage;s.bar=0
}
export function customizeExperience(room:RaceRoom,p:Racer,data:{color?:string;glasses?:string;scarf?:string;outfit?:string}){
 if(room.phase!=='lobby'&&room.phase!=='countdown')throw new RaceError('Chỉ đổi diện mạo trong sảnh chờ.')
 if(!DUCK_COLORS.includes(data.color as DuckColor)||!(HEAD_COSMETICS as readonly string[]).includes(data.glasses??'')||!(BODY_COSMETICS as readonly string[]).includes(data.scarf??'')||!(OUTFIT_COSMETICS as readonly string[]).includes(data.outfit??''))throw new RaceError('Diện mạo không hợp lệ.')
 if(data.outfit&&(data.glasses||data.scarf))throw new RaceError('Bộ liền không đi cùng trang sức rời. Hãy chọn bộ liền hoặc trang sức.')
 p.color=data.color as DuckColor;p.model='duckee';p.gearHead=p.gearBody=undefined
 turn(room,p).cosmetics={glasses:(data.glasses??'') as Cosmetics['glasses'],scarf:(data.scarf??'') as Cosmetics['scarf'],...(data.outfit?{outfit:data.outfit as Cosmetics['outfit']}:{})}
}
export function pauseExperience(room:RaceRoom,pause:boolean,now=Date.now()){
 tickExperience(room,now);if(room.phase!=='racing')throw new RaceError('Chỉ tạm dừng khi trận đang diễn ra.')
 const s=state(room)
 if(pause&&s.pauseAt===undefined)s.pauseAt=now
 else if(!pause&&s.pauseAt!==undefined){const duration=Math.max(0,now-s.pauseAt);s.pausedMs+=duration;room.endsAt+=duration;s.pauseAt=undefined}
}
export function endExperience(room:RaceRoom,reason:'time'|'host',now=Date.now()){
 if(room.phase==='finished')return
 room.phase='finished';room.finishReason=reason;room.winnerId=rankExperience(room)[0]?.id
 log(room,null,reason==='time'?'Hết 5 phút. Đã chốt điểm.':'Chủ phòng đã kết thúc trận. Đã chốt điểm.',now)
}
export function tickExperience(room:RaceRoom,now=Date.now()){
 if(!isExperience(room))return
 if(room.phase==='countdown'&&now>=room.startedAt)room.phase='racing'
 if(room.phase!=='racing')return
 const s=state(room);if(s.pauseAt!==undefined)return
 const at=Math.max(s.elapsed,elapsedAt(room,now));room.lastTick=now
 for(const p of room.players){const t=turn(room,p);if(t.phase==='complete')t.phase='ready'
  // Old saved shields have no award timestamp: begin their one-time 30-second lifetime now.
  if(p.shield)t.shieldUntil??=at+SHIELD_LIFETIME_MS;else t.shieldUntil=undefined
 }
 // Replay due boundaries in game-time order, including after a process stall/reconnect.
 // A late server tick must not extend a deadline or skip a star penalty at match end.
 let guard=0
 while(guard++<1500){
  let due=s.settledStages<R.eraCount?(s.settledStages+1)*R.eraMs:Infinity
  for(const p of room.players){const t=turn(room,p)
   if(p.shield&&t.shieldUntil!==undefined)due=Math.min(due,t.shieldUntil)
   if(['question','wait','wrong'].includes(t.phase))due=Math.min(due,t.until)
   if(t.phase==='treasure'&&t.treasures?.[0]?.phase==='opening')due=Math.min(due,t.treasures[0].until!)
  }
  if(due>at||due>R.durationMs)break
  s.elapsed=due
  // Expire before an event at the same instant. This is a silent state change, not a score/event receipt.
  for(const p of room.players){const t=turn(room,p);if(p.shield&&t.shieldUntil!==undefined&&t.shieldUntil<=due){p.shield=0;t.shieldUntil=undefined}}
  if((s.settledStages+1)*R.eraMs===due)settleStage(room,due)
  for(const p of room.players){const t=turn(room,p)
   if(t.phase==='treasure'&&t.treasures?.[0]?.phase==='opening'&&due>=t.treasures[0].until!)settleTreasure(room,p,due)
   if(t.phase==='question'&&due>=t.until)resolveAnswer(room,p,null,t.until)
   else if((t.phase==='wait'||t.phase==='wrong')&&due>=t.until){if(t.bonusIndex===undefined)p.cursor++;else t.bonusIndex=undefined;open(room,p,due)}

  }
 }
 s.elapsed=at
 if(at>=R.durationMs)endExperience(room,'time',now)
}
/** One ranking and one shared build per broadcast, also reused by HTTP snapshots. */
export function experienceSnapshotContext(room:RaceRoom,now=Date.now()){
 const s=state(room),ranks=rankExperience(room)
 const players=ranks.map((p,i)=>{const t=s.turns[p.id];return {id:p.id,name:p.name,color:p.color,points:p.points,y:t.raceDepth??0,rank:i+1,connected:p.connected,correct:p.correct,answered:p.answered,shield:p.shield,cosmetics:t.cosmetics,scoreEvents:t.events.slice(-3).map(({seq,at,delta,fx})=>({seq,at,delta,...(fx?{fx}:{})})),contributions:t.totalGiven}})
 const puller=room.phase==='finished'?[...ranks].sort((a,b)=>s.turns[b.id].totalGiven-s.turns[a.id].totalGiven)[0]:undefined
 const base={mode:'quiz-v4' as const,quizSet:{id:(room as ExperienceRoom).quizSet.id,title:(room as ExperienceRoom).quizSet.title},code:room.code,phase:room.phase,serverTime:now,revision:room.revision||0,startedAt:room.startedAt,endsAt:room.phase==='racing'||room.phase==='countdown'?room.startedAt+R.durationMs+s.pausedMs:room.endsAt,duration:R.durationMs,hazards:[],questionCount:questions(room).length,winnerId:room.winnerId,finishReason:room.finishReason,storage:room.storage,
 experience:{elapsed:s.elapsed,paused:s.pauseAt!==undefined,era:Math.min(R.eraCount-1,Math.floor(s.elapsed/R.eraMs)),capacity:R.capacity,puller:puller?{id:puller.id,name:puller.name,contributions:s.turns[puller.id].totalGiven}:undefined,unity:{stage:Math.min(R.eraCount,s.settledStages+1),bar:s.bar,target:unityTarget(room.players.length,Math.min(R.eraCount,s.settledStages+1)),outcomes:s.outcomes.map(o=>o.full)}}}
 const shared:ExperienceShared={...base,players:players.map(p=>[p.id,p.name,p.color,p.points,p.y,p.shield,p.connected,p.correct,p.answered,[HEAD_COSMETICS.indexOf(p.cosmetics!.glasses),BODY_COSMETICS.indexOf(p.cosmetics!.scarf),OUTFIT_COSMETICS.indexOf(p.cosmetics!.outfit??'')],p.contributions,p.scoreEvents.map(e=>[e.seq,e.at,e.delta,...(e.fx?[e.fx]:[])] as [number,number,number,EventFX?])])}
 function privatePart(playerId?:string,transport=false):ExperiencePrivate{
  const p=room.players.find(p=>p.id===playerId),t=p&&s.turns[p.id],q=p&&t?.phase==='question'&&currentQuestion(room,p)
  const data:ExperiencePrivate={playerId,question:p&&t?.phase==='question'&&q&&room.phase==='racing'?{...toPlayerQuestion(q),id:`${q.id}:${t.cycle}`,...(t.eliminated?.length?{eliminated:t.eliminated}:{}),...(t.revealed?{revealed:t.revealed}:{}),...(t.textHint?{textHint:t.textHint}:{}),deadline:room.startedAt+s.pausedMs+t.until,ms:questionDurationMs(q),number:t.cycle}:undefined,
   answer:p?.answer,starArmed:p?.starArmed,starUsed:p?.starUsed,logs:(p?p.logs:room.logs).slice(0,room.phase==='finished'?300:12),
   experience:{...(!p?{treasureFinds:s.treasureFinds??[]}:{}),...(t?.phase==='treasure'?{treasure:t.treasures?.[0]}:{}),...(t?.treasures?.length?{treasurePending:t.treasures.length}:{}),...(t?.hint?{hintAvailable:true}:{}),requestChain:t?.requestChain??0,myGiven:t?.given,streak:t?t.streak%3:undefined,owes:t?.owes,quiz:t?{phase:t.phase,until:t.until,reward:['question','choice','target'].includes(t.phase)?t.reward:0,number:t.cycle||1,bonus:t.bonusIndex!==undefined,pendingChallenge:!!t.bonusPending}:undefined,
    choices:p&&t&&['choice','target'].includes(t.phase)?choiceAvailability(room,p,ranks):undefined,choice:t?.choice,candidates:p&&t?.phase==='target'&&t.choice?neighbours(room,p,t.choice,ranks).map(q=>({id:q.id,name:q.name,points:q.points,rank:ranks.indexOf(q)+1,shield:q.shield>0,...((t.choice==='help'?s.turns[q.id].helpReceived>=1:s.turns[q.id].requestsReceived>=2)?{blocked:'limit' as const}:{})})):undefined,notices:t?.notices?.slice(-32)}}
  // HTTP retains the full history. Realtime delivers a bounded recent window.
  if(transport){
   data.logs=data.logs.slice(0,4);data.experience.notices=data.experience.notices?.slice(-6)
   let encoded=JSON.stringify(data)
   while(Buffer.byteLength(encoded)>(p?3900:32768)&&(data.logs.length||data.experience.notices?.length)){
    if(data.logs.length)data.logs.pop();else data.experience.notices!.shift()
    encoded=JSON.stringify(data)
   }
   wire.set(data,encoded)
  }
  return data
 }
 // Realtime keeps the bounded packet's JSON, so a broadcast serializes each viewer once.
 const wire=new WeakMap<ExperiencePrivate,string>()
 function privateWire(playerId?:string){const data=privatePart(playerId,true);return {data,encoded:wire.get(data)!}}
 return {shared,privatePart,privateWire,snapshot(playerId?:string):RaceSnapshot{const own=privatePart(playerId);return {...base,...own,players,me:players.find(p=>p.id===playerId),experience:{...base.experience,...own.experience}}}}
}
export function snapshotExperience(room:RaceRoom,playerId?:string,now=Date.now()):RaceSnapshot{return experienceSnapshotContext(room,now).snapshot(playerId)}
