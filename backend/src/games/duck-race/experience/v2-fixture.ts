import { createExperience,joinExperience,startExperience,tickExperience,changePoints,snapshotExperience,openQuestion,submitAnswer } from './engine'
import { DUCK_QUESTIONS } from './questions'
export function fixture(n=7){
 const room=createExperience(1000)
 for(let i=0;i<n;i++){const p=joinExperience(room,'Player '+i,'green',1000);changePoints(room,p,(n-i)*1000,'setup',0)}
 startExperience(room,1000);tickExperience(room,4000)
 return room
}
export function choiceTurn(room:ReturnType<typeof fixture>,index=0){const p=room.players[index],t=room.experienceState.turns[p.id];t.phase='choice';t.until=0;t.choice=undefined;return p}
export function answer(room:ReturnType<typeof fixture>,index=0,correct=true,now=4000){
 const p=room.players[index],t=room.experienceState.turns[p.id]
 if(t.phase==='ready')openQuestion(room,p,now)
 const view=snapshotExperience(room,p.id,now),q=DUCK_QUESTIONS.find(q=>view.question!.id.startsWith(q.id+':'))!
 submitAnswer(room,p,view.question!.id,correct?q.correctOptionId:q.options.find(o=>o.id!==q.correctOptionId&&!view.question!.eliminated?.includes(o.id))!.id,now)
}
export const view=(room:ReturnType<typeof fixture>,index=0)=>snapshotExperience(room,room.players[index].id,room.startedAt+room.experienceState.elapsed)
export function score(room:ReturnType<typeof fixture>,index:number,points:number){changePoints(room,room.players[index],points-room.players[index].points,'setup',room.experienceState.elapsed)}
