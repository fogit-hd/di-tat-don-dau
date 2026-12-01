import { ScoreMotion as BaseScoreMotion } from '../score-motion'
import type { QuizRacerView } from '../contracts'
import { EXPERIENCE_RULES } from '../experience-contracts'
export { damagePose, elapsedTime } from '../score-motion'
export type { Runner } from '../score-motion'

/** Quiz presentation targets settle in 350ms, including interrupted score gains. */
export class ScoreMotion extends BaseScoreMotion {
 override update(players:Pick<QuizRacerView,'id'|'points'|'y'|'scoreEvents'>[],now:number,focusId:string|undefined,width:number,zoom:number,reduced=false){
  super.update(players,now,focusId,width,zoom,reduced)
  if(reduced)return
  for(const p of players){
   const a=this.actors.get(p.id)!,target=p.points*EXPERIENCE_RULES.pixelsPerPoint
   if(a.damage)continue
   if(a.segment&&(a.segment.to!==target||a.segment.ms!==350))a.segment={from:a.offset,to:target,at:now,ms:350,velocity:a.velocity}
  }
 }
}
