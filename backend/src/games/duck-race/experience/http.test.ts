import { createTestExperience, TEST_QUESTIONS, responseFor } from './test-quiz-set'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
vi.mock('node:crypto',async original=>{const crypto=await original<typeof import('node:crypto')>();return {...crypto,randomInt:(min:number,max?:number)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}})
import express from 'express'
import { createServer } from 'node:http'
import { HttpError } from '../../../shared/http-error'
vi.mock('../../../shared/auth',()=>({requireHostUser:vi.fn(async(token:string)=>{if(token!=='local-fixture')throw new HttpError(401,'Đăng nhập trước');return {id:'local',name:'Local test',email:'test@example.invalid'}}),signInGoogle:vi.fn(),revokeHostSession:vi.fn()}))
import { createDuckGame } from '../server'
import { memoryQuizStore } from '../quiz/store'
import { TEST_QUIZ_SET } from './test-quiz-set'
import { joinExperience,changePoints,startExperience,tickExperience,openQuestion,submitAnswer,chooseChoice,chooseTarget,endExperience } from './engine'
import { createRace } from '../engine'
const QUESTIONS = TEST_QUESTIONS
import { EXPERIENCE_RULES as R } from '../experience-contracts'

const app=express(),server=createServer(app),store=memoryQuizStore(),game=createDuckGame(server,{quizStore:store});app.use(game.app)
let base='',quizSetId=''
async function request(path:string,body?:unknown,token?:string,host?:string){const r=await fetch(base+'/api/duck-race'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{'x-duck-token':token}:{}),...(host?{'x-host-session':host}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json()}}
beforeAll(async()=>{quizSetId=(await store.createSet('local',{title:TEST_QUIZ_SET.title,questions:TEST_QUESTIONS})).id;await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));base=`http://127.0.0.1:${(server.address() as {port:number}).port}`})
afterAll(async()=>{game.stop();await new Promise<void>(resolve=>game.io.close(()=>server.close(()=>resolve())))})
describe('V4 public HTTP flow with test-only identity',()=>{
 it('authorizes host treasure drops, delivers only to the selected recipient and prevents repeated rewards',async()=>{
  const {code,token}= (await request('/rooms',{quizSetId},undefined,'local-fixture')).data
  const first=(await request(`/rooms/${code}/join`,{name:'Người nhận một',color:'green',model:'duckee'})).data
  await request(`/rooms/${code}/join`,{name:'Người nhận hai',color:'blue',model:'duckee'})
  const path=`/rooms/${code}/action`,requestId=crypto.randomUUID()
  expect((await request(path,{type:'treasure-drop',requestId},token)).status).toBe(400)
  await request(path,{type:'start'},token)
  const room=game.rooms.get(code)!
  room.startedAt=Date.now()-100;room.endsAt=room.startedAt+R.durationMs;tickExperience(room)
  expect((await request(path,{type:'treasure-drop',requestId},first.token)).status).toBe(403)
  expect((await request(path,{type:'treasure-drop'},token)).status).toBe(400)
  const dropped=await request(path,{type:'treasure-drop',requestId},token)
  expect(dropped.status).toBe(200);expect(dropped.data.experience.treasureFinds).toHaveLength(1)
  await request(path,{type:'treasure-drop',requestId},token)
  const turns=(room as ReturnType<typeof createTestExperience>).experienceState.turns
  const recipient=room.players.find(p=>turns[p.id].treasures?.length)!,other=room.players.find(p=>p.id!==recipient.id)!
  const own=(await request(`/rooms/${code}`,undefined,recipient.token)).data
  expect(own.experience.treasurePending).toBe(1)
  expect(own.experience.treasureFinds).toBeUndefined()
  expect((await request(`/rooms/${code}`,undefined,other.token)).data.experience.treasure).toBeUndefined()
  const treasureId=own.experience.treasure.id
  expect((await request(path,{type:'treasure-open',treasureId,index:0},token)).status).toBe(403)
  expect((await request(path,{type:'treasure-open',treasureId,index:0},other.token)).status).toBe(409)
  expect((await request(path,{type:'treasure-open',treasureId,index:0},recipient.token)).status).toBe(200)
  turns[recipient.id].treasures![0].until=0
  const settled=(await request(`/rooms/${code}`,undefined,recipient.token)).data.experience.treasure
  if(settled.phase==='target')expect((await request(path,{type:'treasure-target',treasureId,targetId:other.id},recipient.token)).status).toBe(200)
  const balances=room.players.map(p=>p.points)
  expect((await request(path,{type:'treasure-open',treasureId,index:2},recipient.token)).status).toBe(200)
  expect(room.players.map(p=>p.points)).toEqual(balances)
  expect((await request(path,{type:'treasure-continue',treasureId},recipient.token)).status).toBe(200)
  expect((await request(path,{type:'treasure-open',treasureId,index:1},recipient.token)).status).toBe(409)
  expect(room.players.map(p=>p.points)).toEqual(balances)
 })
 it('protects room creation, checks entry and atomically caps concurrent joins at fifty',async()=>{
  expect((await request('/rooms',{})).status).toBe(401)
  const created=await request('/rooms',{quizSetId},undefined,'local-fixture');expect(created.status).toBe(200);const {code,token}=created.data
  const entry=await request(`/rooms/${code}/entry`);expect(entry.data).toMatchObject({available:true,capacity:50,mode:'quiz-v4'});expect(JSON.stringify(entry.data)).not.toContain(token)
  const joins=await Promise.all(Array.from({length:53},(_,i)=>request(`/rooms/${code}/join`,{name:'Nhóm '+i,color:'green',model:'duckee'})))
  expect(joins.filter(j=>j.status===200)).toHaveLength(50);expect(joins.filter(j=>j.status===409)).toHaveLength(3)
  const player=joins.find(j=>j.status===200)!.data
  expect((await request(`/rooms/${code}`)).status).toBe(403)
  expect((await request(`/rooms/${code}/action`,{type:'start'},player.token)).status).toBe(403)
  const snap=await request(`/rooms/${code}`,undefined,player.token);expect(snap.data.me.name).toMatch(/^Nhóm /);expect(JSON.stringify(snap.data)).not.toContain(token);expect(snap.data.players.every((p:object)=>!('token'in p))).toBe(true)
  expect((await request(`/rooms/${code}/action`,{type:'start'},token)).status).toBe(200);expect((await request(`/rooms/${code}/entry`)).data.available).toBe(false)
 })
 it('coalesces simultaneous browser retries, rejects name takeover, and resumes a full/started room',async()=>{
  const {code,token}= (await request('/rooms',{quizSetId},undefined,'local-fixture')).data
  const joinId=crypto.randomUUID(),body={name:'CẦN THÁCH ĐẤU',color:'green',model:'duckee',joinId}
  const retries=await Promise.all(Array.from({length:5},()=>request(`/rooms/${code}/join`,body)))
  expect(retries.every(r=>r.status===200)).toBe(true);expect(new Set(retries.map(r=>r.data.id)).size).toBe(1);expect(new Set(retries.map(r=>r.data.token)).size).toBe(1)
  expect((await request(`/rooms/${code}/join`,{...body,name:'  cần   thách đấu ',joinId:crypto.randomUUID()})).status).toBe(409)
  expect((await request(`/rooms/${code}/join`,{name:body.name,color:'green',model:'duckee'})).status).toBe(409)
  for(let i=0;i<49;i++)expect((await request(`/rooms/${code}/join`,{name:'Khác '+i,color:'green',model:'duckee',joinId:crypto.randomUUID()})).status).toBe(200)
  expect((await request(`/rooms/${code}/entry`)).data.count).toBe(50)
  expect((await request(`/rooms/${code}/join`,body)).data.token).toBe(retries[0].data.token)
  await request(`/rooms/${code}/action`,{type:'start'},token)
  expect((await request(`/rooms/${code}/join`,body)).data.token).toBe(retries[0].data.token)
  const snap=await request(`/rooms/${code}`,undefined,retries[0].data.token);expect(JSON.stringify(snap.data)).not.toContain(joinId)
  const other=(await request('/rooms',{quizSetId},undefined,'local-fixture')).data
  expect((await request(`/rooms/${other.code}/join`,body)).status).toBe(200)
 })
 it('keeps the legacy room engine for existing sessions',async()=>{const r=createRace();game.rooms.set(r.code,r);const entry=await request(`/rooms/${r.code}/entry`);expect(entry.data.capacity).toBe(50);expect(entry.data.mode).toBeUndefined();const snap=await request(`/rooms/${r.code}`,undefined,r.hostToken);expect(snap.status).toBe(200);expect(snap.data.mode).toBeUndefined()})
})


describe('v2 HTTP actions',()=>{
 it('rejects invalid typed response shapes and grades a wrong-type response as wrong',async()=>{
  const room=createTestExperience(),now=Date.now(),p=joinExperience(room,'Kiểm tra đáp án','green')
  startExperience(room,now-3000);tickExperience(room,now);game.rooms.set(room.code,room);openQuestion(room,p,now)
  const questionId=(await request(`/rooms/${room.code}`,undefined,p.token)).data.question.id,path=`/rooms/${room.code}/action`
  for(const response of [null,'a',{},[],{text:'x'.repeat(101)},{optionId:'x'.repeat(9)},{optionIds:Array(7).fill('a')},{value:'true'},{optionId:'a',text:'a'},{optionIds:['x'.repeat(9)]}]){
   expect((await request(path,{type:'answer',questionId,response},p.token)).status).toBe(400)
   expect(p.answered).toBe(0)
  }
  expect((await request(path,{type:'answer',questionId,choice:'a'},p.token)).status).toBe(400)
  const q=room.quizSet.questions[p.deck[0]],response=q.type==='TEXT'?{value:true}:{text:'không đúng dạng'}
  expect((await request(path,{type:'answer',questionId,response},p.token)).status).toBe(200)
  expect(p.answered).toBe(1);expect(p.correct).toBe(0)
 })
 it('accepts choices, rejects chest and host/player misuse, and revalidates target ids',async()=>{
  const room=createTestExperience(),now=Date.now()
  for(let i=0;i<4;i++){const p=joinExperience(room,'HTTP '+i,'green');changePoints(room,p,4000-i*1000,'setup',0)}
  startExperience(room,now-3000);tickExperience(room,now);game.rooms.set(room.code,room)
  const p=room.players[0],path=`/rooms/${room.code}/action`
  expect((await request(path,{type:'choice',choice:'self'},p.token)).status).toBe(400)
  openQuestion(room,p);const t=room.experienceState.turns[p.id],q=QUESTIONS[p.deck[p.cursor]]
  submitAnswer(room,p,`${q.id}:${t.cycle}`,responseFor(q))
  expect((await request(path,{type:'chest',kind:'safe'},p.token)).status).toBe(400)
  expect((await request(path,{type:'choice',choice:'hack'},p.token)).status).toBe(400)
  expect((await request(path,{type:'choice',choice:'self'},room.hostToken)).status).toBe(403)
  expect((await request(path,{type:'choice',choice:'help'},p.token)).data.experience.quiz.phase).toBe('target')
  expect((await request(path,{type:'target',targetId:p.id},p.token)).status).toBe(400)
  const applied=await request(path,{type:'target',targetId:room.players[1].id},p.token)
  expect(applied.status).toBe(200);expect(applied.data.experience.unity.bar).toBe(4) // +1 correct answer, +3 Kéo bạn
  expect((await request(path,{type:'target',targetId:room.players[1].id},p.token)).status).toBe(400)
 })
})

// Explicit opt-in, loopback-only QA harness. Never mounted by the production server.
if(process.env.DUCK_V4_QA==='1')it('serves local v2 browser fixtures until stopped',async()=>{
 const qa=express(),http=createServer(qa),runtime=createDuckGame(http)
 qa.use(express.urlencoded({extended:false}))
 const room=createTestExperience();room.code='DABC123'
 for(const [i,name] of ['Nhóm tên dài kiểm tra bố cục','Bình','Chi','Dũng','Hà','Khoa','Lan'].entries())joinExperience(room,name,['green','red','blue','purple','aqua','yellow','tan'][i])
 runtime.rooms.set(room.code,room)
 const modes=['ready','question','choice','upper-choice','help-target','request-target','helped','requested','blocked','wind','storm','finished']
 function reset(mode:string){
  const now=Date.now();room.phase='lobby';room.experienceState={turns:room.experienceState.turns,pausedMs:0,elapsed:0,bar:0,settledStages:0,outcomes:[]}
  room.winnerId=undefined;room.finishReason=undefined;room.logs=[]
  for(const [i,p] of room.players.entries()){
   const t=room.experienceState.turns[p.id];Object.assign(t,{phase:'ready',until:0,choice:undefined,bonusPending:false,bonusIndex:undefined,given:0,totalGiven:i,streak:0,owes:false,helpReceived:0,requestsReceived:0,notices:[],events:[],seq:0})
   p.cursor=0;p.correct=p.answered=0;p.starArmed=p.starUsed=false;p.shield=0;p.answer=undefined;p.logs=[]
   changePoints(room,p,1000-i*100-p.points,'QA',0)
  }
  startExperience(room,now-3000);tickExperience(room,now)
  const p=room.players[0],t=room.experienceState.turns[p.id]
  room.experienceState.bar=12;t.given=1;t.streak=2
  if(mode==='question')openQuestion(room,p,now)
  if(['choice','upper-choice','help-target','request-target'].includes(mode)){
   if(mode==='request-target'||mode==='choice')changePoints(room,p,350-p.points,'QA',0)
   openQuestion(room,p,now);const q=QUESTIONS[p.deck[p.cursor]];submitAnswer(room,p,`${q.id}:${t.cycle}`,responseFor(q),now)
   if(mode==='help-target')chooseChoice(room,p,'help',now)
   if(mode==='request-target'){
    chooseChoice(room,p,'request',now)
    const ranks=room.players.slice(1).reverse();room.experienceState.turns[ranks[2].id].requestsReceived=2;ranks[1].shield=1
   }
  }
  if(['helped','requested','blocked'].includes(mode)){
   const actor=mode==='helped'?room.players[1]:room.players[6],a=room.experienceState.turns[actor.id]
   if(mode==='helped')changePoints(room,p,700-p.points,'QA',0)
   if(mode!=='helped')changePoints(room,p,650-p.points,'QA',0)
   if(mode==='blocked')p.shield=1
   openQuestion(room,actor,now);const q=QUESTIONS[actor.deck[actor.cursor]];submitAnswer(room,actor,`${q.id}:${a.cycle}`,responseFor(q),now)
   chooseChoice(room,actor,mode==='helped'?'help':'request',now)
   chooseTarget(room,actor,p.id,now)
  }
  if(['wind','storm','finished'].includes(mode)){
   room.experienceState.bar=mode==='wind'?32:20
   room.startedAt=now-60000;room.endsAt=room.startedAt+R.durationMs;tickExperience(room,now)
   if(mode==='finished'){
    room.experienceState.outcomes=[1,2,3,4,5].map(stage=>({stage,bar:stage===5?20:32,target:32,full:stage!==5}))
    endExperience(room,'host',now)
   }
  }
 }
 reset('choice')
 qa.get('/api/duck-race/__qa',(_req,res)=>res.type('html').send(`<!doctype html><meta charset="utf-8"><title>v2 QA</title><style>body{font:16px system-ui;padding:24px}button{margin:6px;padding:12px}</style><h1>Cả bầy về đích · Local QA</h1><button id="player">Người chơi</button><button id="host">Chủ phòng</button><form method="post" action="/api/duck-race/__qa/state">${modes.map(mode=>`<button name="mode" value="${mode}">${mode}</button>`).join('')}</form><script>for(const role of ['player','host'])document.getElementById(role).onclick=()=>{localStorage.setItem('quiz-duck-race:v1:'+${JSON.stringify(room.code)},JSON.stringify({role,token:role==='host'?${JSON.stringify(room.hostToken)}:${JSON.stringify(room.players[0].token)}}));location.href='/duck-race/'+(role==='host'?'host':'play')+'/'+${JSON.stringify(room.code)}}</script>`))
 qa.post('/api/duck-race/__qa/state',(req,res)=>{reset(String(req.body.mode));res.redirect('/api/duck-race/__qa')})
 qa.use(runtime.app);await runtime.start()
 await new Promise<void>(resolve=>http.listen(4610,'127.0.0.1',resolve))
 console.log('v2 browser fixtures at http://127.0.0.1:4610/api/duck-race/__qa')
 await new Promise<void>(resolve=>{const done=()=>{runtime.stop();runtime.io.close();http.close();resolve()};process.once('SIGINT',done);process.once('SIGTERM',done)})
},86400000)
