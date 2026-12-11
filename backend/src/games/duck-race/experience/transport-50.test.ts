import { createTestExperience, TEST_QUESTIONS, responseFor } from './test-quiz-set'
import { expect, it } from 'vitest'
import { createServer } from 'node:http'
import express from 'express'
import { createDuckGame } from '../server'
import {  experienceSnapshotContext, joinExperience, startExperience } from './engine'
import { applySharedPacket, type ExperienceShared } from '../contracts'

const delay=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))
// Same Engine.IO / Socket.IO raw WebSocket pattern as src/server.test.ts.
function client(base:string,code:string,token:string){
 const ws=new WebSocket(base.replace('http','ws')+'/duck-socket/?EIO=4&transport=websocket')
 const packets:{name:string;data:any;at:number}[]=[]
 let view:ExperienceShared|undefined
 ws.addEventListener('message',event=>{
  const text=String(event.data)
  if(text[0]==='0')ws.send('40/duck-race,'+JSON.stringify({code,token}))
  else if(text==='2')ws.send('3')
  else if(text.startsWith('42/duck-race,')){const [name,data]=JSON.parse(text.slice('42/duck-race,'.length));packets.push({name,data,at:Date.now()});if(name==='race:shared')view=applySharedPacket(view,data)??view}
 })
 async function until(predicate:()=>boolean){const deadline=Date.now()+3000;while(!predicate()){if(Date.now()>deadline)throw new Error('Socket packet timed out');await delay(10)}}
 return {ws,packets,until,view:()=>view}
}

it('publishes silent shield expiry promptly to host and player without waiting for the idle heartbeat',async()=>{
 const app=express(),http=createServer(app),game=createDuckGame(http);app.use(game.app)
 const room=createTestExperience(),p=joinExperience(room,'Protected player','green'),turn=room.experienceState.turns[p.id]
 p.shield=1;turn.shieldUntil=30000
 startExperience(room,Date.now()-3000);game.rooms.set(room.code,room)
 await new Promise<void>(resolve=>http.listen(0,'127.0.0.1',resolve))
 const base=`http://127.0.0.1:${(http.address() as {port:number}).port}`
 const sockets=[client(base,room.code,p.token),client(base,room.code,room.hostToken)]
 try{
  await game.start()
  for(const socket of sockets)await socket.until(()=>socket.view()?.players[0]?.[5]===1)
  const logs=room.logs.length,seq=turn.seq
  turn.shieldUntil=room.experienceState.elapsed+150
  for(const socket of sockets)await socket.until(()=>socket.view()?.players[0]?.[5]===0)
  expect(room.logs).toHaveLength(logs);expect(turn.seq).toBe(seq);expect(turn.notices??[]).toHaveLength(0)
 }finally{
  for(const socket of sockets)socket.ws.close()
  game.stop();await new Promise<void>(resolve=>game.io.close(()=>http.close(()=>resolve())))
 }
},10000)

it('broadcasts one shared room as deltas, isolates private questions, throttles changes and heartbeats',async()=>{
 const app=express(),http=createServer(app),game=createDuckGame(http)
 app.use(game.app)
 const room=createTestExperience()
 for(let i=0;i<50;i++)joinExperience(room,`Student ${i}`,'green')
 startExperience(room,Date.now()-3000);game.rooms.set(room.code,room)
 await new Promise<void>(resolve=>http.listen(0,'127.0.0.1',resolve))
 const base=`http://127.0.0.1:${(http.address() as {port:number}).port}`
 const sockets=[...room.players.map(p=>client(base,room.code,p.token)),client(base,room.code,room.hostToken)],host=sockets.at(-1)!
 try{
  await game.start()
  for(const socket of sockets)await socket.until(()=>socket.packets.some(p=>p.name==='race:private'))
  await delay(350)
  for(const socket of sockets)socket.packets.length=0
  await delay(2100)
  // Clients extrapolate the clock; an unchanged room sends nothing until the 10s heartbeat.
  const idle=host.packets.filter(p=>p.name==='race:shared')
  expect(idle.length).toBe(0)
  expect(sockets.every(s=>!s.packets.some(p=>p.name==='race:private'))).toBe(true)
  const action=async(type:string,token=room.hostToken)=>{
   const response=await fetch(`${base}/api/duck-race/rooms/${room.code}/action`,{method:'POST',headers:{'content-type':'application/json','x-duck-token':token},body:JSON.stringify({type})})
   expect(response.status).toBe(200)
  }
  await action('question',room.players[0].token)
  await sockets[0].until(()=>sockets[0].packets.some(p=>p.name==='race:private'&&p.data.data.question))
  expect(sockets.slice(1).every(s=>!s.packets.some(p=>p.name==='race:private'&&p.data.data.question))).toBe(true)
  for(const socket of sockets)for(const packet of socket.packets){
   const encoded=JSON.stringify(packet.data)
   for(const key of ['answer','accepted','correctOptionId','optionIds'])expect(encoded).not.toContain('"'+key+'"')
  }
  for(const socket of sockets)socket.packets.length=0
  const activeStart=Date.now()
  for(let i=0;i<12;i++){await action(i%2?'resume':'pause');await delay(50)}
  await delay(300)
  const active=host.packets.filter(p=>p.name==='race:shared')
  expect(active.length).toBeLessThanOrEqual(4)
  for(let i=1;i<active.length;i++)expect(active[i].at-active[i-1].at).toBeGreaterThanOrEqual(230)
  for(const packet of active){
   expect(packet.data.delta).toBe(1)
   expect(Buffer.byteLength(JSON.stringify(packet.data))).toBeLessThanOrEqual(2*1024)
   expect(packet.data).not.toHaveProperty('question')
   expect(packet.data).not.toHaveProperty('logs')
  }
  expect(sockets.every(s=>!s.packets.some(p=>p.name==='race:snapshot'))).toBe(true)
  const truth=experienceSnapshotContext(room).shared
  // The host's view, rebuilt from one full packet plus deltas, matches the server's ranking and scores.
  expect(host.view()?.players.map(t=>[t[0],t[3]])).toEqual(truth.players.map(t=>[t[0],t[3]]))
  console.info(`[transport-50] sockets=${sockets.length}; idle=${(idle.length/2.1).toFixed(2)} Hz; active=${(active.length/((Date.now()-activeStart)/1000)).toFixed(2)} Hz (${active.length} publishes / 12 actions + drain); minimum interval >=230ms`)
 }finally{
  for(const socket of sockets)socket.ws.close()
  game.stop();await new Promise<void>(resolve=>game.io.close(()=>http.close(()=>resolve())))
 }
},15000)
