export const DUCK_COLORS = ['yellow', 'aqua', 'blue', 'green', 'orange', 'purple', 'red', 'tan'] as const
export type DuckColor = typeof DUCK_COLORS[number]
export type RacePhase = 'lobby' | 'countdown' | 'racing' | 'finished'
export type CardKind = 'discount' | 'shield' | 'boost' | 'grant' | 'steal' | 'interest' | 'tailwind' | 'refund'
export const CARDS: Record<CardKind, { title: string; description: string }> = {
  discount: { title: 'Phiếu ưu đãi', description: 'Giảm 20% giá của 3 lần mua quãng đường tiếp theo.' },
  shield: { title: 'Khiên bảo hộ', description: 'Chặn một lần va chạm với chướng ngại vật.' },
  boost: { title: 'Lối tắt', description: 'Nhận 3% đường đua bứt tốc miễn phí. Giữ hướng tiến để sử dụng; vẫn chịu va chạm.' },
  grant: { title: 'Quỹ may mắn', description: 'Nhận ngay 120 điểm vào quỹ dự trữ.' },
  steal: { title: 'Thu phí trạm đua', description: 'Thu 10% điểm từ người có quỹ cao nhất, tối đa 75 điểm.' },
  interest: { title: 'Lãi dự trữ', description: 'Nhận thêm 20% quỹ hiện tại, tối đa 100 điểm.' },
  tailwind: { title: 'Giày tăng tốc', description: 'Hai lần mua kế tiếp nhận thêm 1 xung lăn mỗi lần.' },
  refund: { title: 'Hoàn vốn', description: 'Nhận lại 50 điểm, kèm một khiên bảo hộ.' },
}
export type GearId = 'goggles' | 'leaf' | 'helmet' | 'crown' | 'scarf' | 'fins' | 'boots' | 'feather'
export const EQUIPMENT: Record<GearId,{slot:'head'|'body';title:string;benefit:string;cost:string}> = {
 goggles:{slot:'head',title:'Kính gió',benefit:'Chạy +10%',cost:'Bơi -10%'},leaf:{slot:'head',title:'Mũ lá',benefit:'Giảm phạt bùn 30%',cost:'Lăn -10%'},helmet:{slot:'head',title:'Mũ bảo hộ',benefit:'Giảm choáng vật cản 25%',cost:'Chạy -8%'},crown:{slot:'head',title:'Vương miện quỹ',benefit:'Thưởng đúng +10%',cost:'Giá lăn +20%'},
 scarf:{slot:'body',title:'Khăn đỏ',benefit:'Lăn +12%',cost:'Nhảy xa -10%'},fins:{slot:'body',title:'Chân vịt',benefit:'Bơi +25%',cost:'Chạy -10%'},boots:{slot:'body',title:'Ủng bùn',benefit:'Giảm phạt bùn 50%',cost:'Bơi -15%'},feather:{slot:'body',title:'Bùa lông',benefit:'Nhảy đôi xa +15%',cost:'Thưởng đúng -10%'}
}
export function gearStats(p:{gearHead?:GearId;gearBody?:GearId}) {
 const g=new Set([p.gearHead,p.gearBody]);return {walk:96*(g.has('goggles')?1.1:1)*(g.has('helmet')?.92:1)*(g.has('fins')?.9:1),roll:390*(g.has('leaf')?.9:1)*(g.has('scarf')?1.12:1),swim:125*(g.has('goggles')?.9:1)*(g.has('fins')?1.25:1)*(g.has('boots')?.85:1),mud:96*(1-.4*(g.has('leaf')?.7:1)*(g.has('boots')?.5:1)),reward:(g.has('crown')?1.1:1)*(g.has('feather')?.9:1),price:g.has('crown')?1.2:1,jump:(g.has('scarf')?.9:1),double:g.has('feather')?1.15:1,obstacleStun:g.has('helmet')?1125:1500}
}
export function flightHeight(p:{jumpStartedAt?:number;jumpDuration?:number;jumpFrom?:number;jumpUntil:number;windFallStartedAt?:number;windFallUntil?:number;windFallFrom?:number},now:number) {
 if((p.windFallUntil||0)>now){const t=Math.max(0,Math.min(1,(now-(p.windFallStartedAt||0))/Math.max(1,(p.windFallUntil||0)-(p.windFallStartedAt||0))));return (p.windFallFrom||0)*(1-t*t)}
 if(p.jumpUntil<=now)return 0;const duration=p.jumpDuration||1100,t=Math.max(0,Math.min(1,(now-(p.jumpStartedAt||p.jumpUntil-duration))/duration));return (p.jumpFrom||0)*(1-t)+Math.sin(t*Math.PI)*52
}
export type RaceLog = { id: string; at: number; text: string; kind: 'answer' | 'move' | 'card' | 'collision' | 'system' }
export const OBSTACLE_RULES = {
  hop: { title: 'Rào thấp', hint: 'Nhảy qua · không cúi/lăn xuyên rào', height: 26 },
  roots: { title: 'Rễ gai', hint: 'Nhảy qua hoặc đi vòng', height: 32 },
  double: { title: 'Ụ rơm cao', hint: 'Nhảy đôi hoặc đi vòng · nhảy đơn chưa đủ cao', height: 63 },
  underpass: { title: 'Thanh chắn bò thấp', hint: 'Chỉ giữ Shift để bò qua · đứng, chạy, lăn và nhảy đều bị chặn', height: 120 },
  wall: { title: 'Tường chắn', hint: 'Đi vòng qua khoảng trống · không thể nhảy hay lăn xuyên', height: 180 },
  cart: { title: 'Xe hàng', hint: 'Đi vòng qua khoảng trống', height: 180 },
  catcher: { title: 'Người bắt vịt', hint: 'Né tầm lưới · bị bắt sẽ chốt điểm và kết thúc lượt', height: 180 },
} as const
export type RacerView = {
  cosmetics?: Cosmetics; scoreEvents?: ScoreEvent[]; contributions?: number; // Total unity points given (quiz-v4).
  id: string; name: string; color: DuckColor; model: 'duckee' | 'ducky'; points: number;
  progress: number; target: number; x: number; y: number; lateral: number; facingX: number; facingY: number; rank: number; connected: boolean; correct: number; answered: number;
  gearHead?:GearId;gearBody?:GearId;mode?:'ground'|'water'|'mud';jumpCount?:number;jumpStartedAt?:number;jumpDuration?:number;jumpFrom?:number;airSpeed?:number;guardHeld?:boolean;guardUntil?:number;parryUntil?:number;attackStyle?:'idle'|'run'|'air';recoveryUntil?:number;knockUntil?:number;
  speed: number; rolling: boolean; rollReadyAt: number;
  jumpUntil: number; crouching: boolean; attackingUntil: number; invulnerableUntil: number;
  stunnedUntil: number; shield: number; discount: number; tailwind: number; finishedAt?: number; capturedAt?: number; capturedBy?: string
  windFallStartedAt?: number; windFallUntil?: number; windFallFrom?: number
}
export type WindGust = { id: string; direction: -1 | 1; startedAt: number; endsAt: number; strength: number }
export type HazardView = { id: string; position: number; offset: number; worldX?:number;worldY?:number;rowId?:string;lane?:0|1|2;freeLane?:0|1|2;category?: 'obstacle' | 'environment'; kind: keyof typeof OBSTACLE_RULES | 'rock' | 'whirlwind' | 'gate' | 'hurdle' | 'beam' | 'boulder' | 'rain' | 'tailwind' | 'headwind'; spanY?:number; thicknessX?:number; heightZ?:number; alertedAt?:number; caughtAt?:number; caughtRacerId?:string; width?:number; moving?:boolean; phase?:number; expiresAt: number }
export type QuestionView = { id: string; type?: QuizQuestionType; prompt: string; eliminated?: string[]; revealed?: string; textHint?: string; options: { id: string; text: string }[]; deadline: number; number: number; ms?: number }
export type AnswerView = { selected: string | AnswerResponse | null; correct: string | boolean | string[]; explanation: string; reward: number; stake: number; nextAt: number }
export type RaceSnapshot<T = RacerView> = {
  mode?: 'quiz-v4'; experience?: ExperienceView;
  code: string; phase: RacePhase; serverTime: number; revision?: number; startedAt: number; endsAt: number; duration: number;
  players: T[]; hazards: HazardView[]; me?: T; question?: QuestionView; answer?: AnswerView;
  wind?: WindGust;
  starArmed?: boolean; starUsed?: boolean; stake?: number; logs: RaceLog[]; cards?: CardKind[];
  questionCount: number; winnerId?: string; finishReason?: 'finish' | 'time' | 'host'; storage: 'memory' | 'redis'
}
import type { Cosmetics, ExperienceView, ScoreEvent, EventFX, QuizQuestionType, AnswerResponse } from './experience-contracts'

/** Quiz DTO excludes the legacy movement simulation. */
export type QuizRacerView = Pick<RacerView, 'id'|'name'|'color'|'points'|'rank'|'y'|'shield'|'connected'|'correct'|'answered'|'cosmetics'|'contributions'> & { scoreEvents?: Pick<ScoreEvent, 'seq'|'at'|'delta'|'fx'>[] }
export type ExperienceSnapshot = Omit<RaceSnapshot<QuizRacerView>, 'question'> & { quizSet?: { id: string; title: string }; question?: QuestionView & { type: QuizQuestionType } }
export type ExperiencePrivate = Pick<ExperienceSnapshot, 'question'|'answer'|'starArmed'|'starUsed'|'logs'> & {
 playerId?: string; experience: Pick<ExperienceView, 'quiz'|'choices'|'choice'|'candidates'|'notices'|'myGiven'|'streak'|'owes'|'requestChain'|'treasure'|'treasurePending'|'hintAvailable'|'treasureFinds'>
}
// Positional tuples remove repeated keys from the 50-player broadcast.
export type QuizPlayerWire = [string, string, DuckColor, number, number, number, boolean, number, number, [number, number, number], number, [number, number, number, EventFX?][]]
export type ExperienceShared = Omit<ExperienceSnapshot, 'players'|'me'|'question'|'answer'|'starArmed'|'starUsed'|'logs'> & { players: QuizPlayerWire[]; roster?: string[] }
/**
 * Realtime shared packet. A full packet lists every player once in join order (the roster) and
 * the ranking as roster slots in `order`. A delta (`delta: 1`) lists only players whose tuple
 * changed since the previous broadcast, plus `order` when the ranking changed. Values are
 * absolute, never increments, and the order comes from the server, so ranking stays
 * server-authoritative.
 */
export type ExperienceSharedPacket = ExperienceShared & { delta?: 1; order?: number[] }
export function fullSharedPacket(shared: ExperienceShared, roster: string[]): ExperienceSharedPacket {
 const byId = new Map(shared.players.map(t => [t[0], t])), slot = new Map(roster.map((id, i) => [id, i]))
 const { roster: _r, ...base } = shared
 return { ...base, players: roster.map(id => byId.get(id)!).filter(Boolean), order: shared.players.map(t => slot.get(t[0])!) }
}
export function applySharedPacket(previous: ExperienceShared | undefined, packet: ExperienceSharedPacket): ExperienceShared | undefined {
 const { delta, order, ...base } = packet
 const roster = delta ? previous?.roster : packet.players.map(t => t[0])
 if (!roster || delta && !previous) return undefined
 const tuples = new Map((delta ? previous!.players : []).map(t => [t[0], t]))
 for (const t of packet.players) tuples.set(t[0], t)
 const ids = order ? order.map(i => roster[i]) : delta ? previous!.players.map(t => t[0]) : roster
 const players = ids.map(id => tuples.get(id)).filter((t): t is QuizPlayerWire => !!t)
 if (players.length !== ids.length) return undefined
 return { ...base, roster, players }
}
export type ExperiencePrivatePacket = { revision: number; data: ExperiencePrivate }
export function mergeExperience(shared: ExperienceShared, own: ExperiencePrivate): ExperienceSnapshot {
 const players = shared.players.map(([id,name,color,points,y,shield,connected,correct,answered,cosmetics,contributions,events],i)=>({id,name,color,points,y,shield,connected,correct,answered,cosmetics:{glasses:HEAD_COSMETICS[cosmetics[0]],scarf:BODY_COSMETICS[cosmetics[1]],...(cosmetics[2]?{outfit:OUTFIT_COSMETICS[cosmetics[2]]}:{})},contributions,rank:i+1,scoreEvents:events.map(([seq,at,delta,fx])=>({seq,at,delta,fx}))}))
 return {...shared,...own,players,me:players.find(p=>p.id===own.playerId),experience:{...shared.experience!,...own.experience}}
}

import { HEAD_COSMETICS, BODY_COSMETICS, OUTFIT_COSMETICS } from './experience-contracts'
