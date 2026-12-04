// Production TS/TSX seams, no browser or extra dependencies required.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
const root=path.resolve(__dirname,'..'),base=path.join(root,'frontend/src/games/duck-race/experience')
const cache=new Map()
function load(file){
 file=path.resolve(file)
 if(cache.has(file))return cache.get(file)
 const exports={};cache.set(file,exports)
 let source=fs.readFileSync(file,'utf8')
 if(file.endsWith('DuckExperience.tsx'))source+='\nexport { UnityHUD, Standing };'
 if(file.endsWith('createExperienceGame.ts'))source+='\nexport { ExperienceScene };'
 if(file.endsWith('createAwardsGame.ts'))source+='\nexport { AwardsScene };'
 const localRequire=name=>{
  if(name==='node:crypto'){const crypto=require(name);return {...crypto,randomInt:(min,max)=>max===undefined?((min===100||min===200)?min-1:crypto.randomInt(min)):crypto.randomInt(min,max)}}
  if(name==='phaser')return {Scene:class {}}
  if(!name.startsWith('.'))return require(name)
  if(name.endsWith('.css'))return {}
  const target=path.resolve(path.dirname(file),name)
  if(file.endsWith('DuckExperience.tsx')&&!['./WardrobePortrait','./motion','../experience-contracts'].includes(name))return new Proxy({}, {get:(_,key)=>key==='GroupName'?({name})=>React.createElement('span',null,name):key==='StageEmblem'?({label})=>React.createElement('svg',{className:'q4-emblem',role:'img','aria-label':label}):()=>null})
  const next=['.ts','.tsx'].map(ext=>target+ext).find(p=>fs.existsSync(p))
  return load(next)
 }
 vm.runInNewContext(ts.transpile(source,{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}),{exports,require:localRequire,console,Set,Map,Math,document:{hidden:false}},{filename:file})
 return exports
}
const {RenderClock}=load(path.join(base,'render-clock.ts')),{ScoreMotion}=load(path.join(base,'motion.ts'))
const players=Array.from({length:50},(_,i)=>({id:String(i),rank:i+1,name:'Player '+i,color:'green',points:0,y:i%6,shield:1,scoreEvents:[],cosmetics:{}}))
const snapshot=(overrides={})=>({mode:'quiz-v4',phase:'racing',serverTime:1000,duration:300000,players,experience:{elapsed:1000,paused:false,unity:{bar:175,target:225,outcomes:[]}},...overrides})
{
 const clock=new RenderClock(),motion=new ScoreMotion(),s=snapshot(),xs=[]
 for(let i=0;i<12;i++){const elapsed=clock.update(s,1000+Math.floor(i*16/80)*80,16);motion.update(players,elapsed,'0',1280,1);xs.push(motion.actors.get('0').worldX)}
 assert.ok(xs.slice(1).every((v,i)=>v>xs[i]),'every rendered frame advances, even between 80ms React ticks')
 let previous=clock.update(s,1160,16),packet=snapshot({serverTime:1200,experience:{...s.experience,elapsed:1150}})
 for(let i=0;i<30;i++){const value=clock.update(packet,1200,16);assert.ok(value>previous&&value-previous<25,'packet correction must not snap/backtrack');previous=value}
 packet=snapshot({experience:{...s.experience,elapsed:200}})
 assert.ok(clock.update(packet,1000,16)>=previous,'late reconnect packet must not rewind presentation time')
 const paused=snapshot({experience:{...s.experience,elapsed:1400,paused:true}})
 assert.equal(clock.update(paused,1600,16),1400);assert.equal(clock.update(paused,1680,16),1400)
 console.log('PASS 50-player frame clock, packet correction and pause')
}
{
 const clock=new RenderClock(),s=snapshot();clock.update(s,1000,16,0)
 const elapsed=clock.update(s,3000,16,2000)
 assert.ok(elapsed>=2999,'audio startup / smoothed Phaser delta must not slow the race clock')
 const host=new RenderClock(),player=new RenderClock();host.update(s,1000,16,0);player.update(s,1000,16,0)
 let hostTime=0,playerTime=0
 for(let t=20;t<=10000;t+=20){playerTime=player.update(s,1000+t,20,t);if(t%200===0)hostTime=host.update(s,1000+t,16,t)}
 assert.equal(hostTime,playerTime,'a slow host and fast player keep the same race time')
 console.log('PASS race time uses real elapsed milliseconds during slow audio/render frames')
}
{
 const {stampPresentationTime,presentationTime}=load(path.join(base,'presentation-time.ts')),s=snapshot()
 stampPresentationTime(s,100)
 assert.equal(presentationTime(s,s.serverTime,600),1500,'a delayed host React/audio effect does not move the packet clock origin')
 const {AwardsScene}=load(path.join(base,'results/createAwardsGame.ts'))
 const input={players:players.slice(0,3),reduced:false,paused:false,replay:0},scene=new AwardsScene(()=>input,{})
 scene.cups={};scene.paint=()=>{}
 scene.update(0,16);scene.update(1200,16)
 assert.equal(scene.elapsed,1200,'ceremony duration follows actual frame timestamps, not smoothed delta')
 input.paused=true;scene.update(1700,16);assert.equal(scene.elapsed,1200)
 input.paused=false;scene.update(1800,16);assert.equal(scene.elapsed,1300)
 input.replay++;scene.update(1900,16);assert.equal(scene.elapsed,0)
 const {ActiveFrameClock}=load(path.join(base,'frame-time.ts')),frameTime=new ActiveFrameClock()
 frameTime.step(0);assert.equal(frameTime.step(1200),1200);frameTime.reset();assert.equal(frameTime.step(50000),0,'hidden-tab time is excluded after visibility reset')
 console.log('PASS shared receipt clock and ceremony real-time progression across audio stalls, pause and replay')
}
{
 const m=new ScoreMotion(),p={...players[0]};m.update([p],0,p.id,1280,1);p.points=100;m.update([p],16,p.id,1280,1)
 assert.equal(m.actors.get(p.id).offset,0,'packet does not jump x')
 m.update([p],180,p.id,1280,1);const before=m.actors.get(p.id).offset;p.points=200;m.update([p],180,p.id,1280,1)
 assert.equal(m.actors.get(p.id).offset,before,'in-flight target retargeting stays continuous')
 m.update([p],830,p.id,1280,1)
 const {EXPERIENCE_RULES}=load(path.resolve(base,'../experience-contracts.ts'))
 assert.equal(m.actors.get(p.id).offset,200*EXPERIENCE_RULES.pixelsPerPoint)
 const rival={...p,id:'rival',points:1000};m.update([p,rival],846,p.id,1280,1)
 m.update([rival,p],862,rival.id,1280,1)
 const desired=Math.max(0,m.actors.get(rival.id).worldX-1280*.38)
 assert.ok(Math.abs(m.camera-desired)<1e-6,'a new focus starts framed on its duck; later score moves lag ~1s')
 console.log('PASS continuous 650ms score dashes, interrupted gains and focus camera')
}
let allocations=0,colorCalls=0
// Explicit fluent stand-in: records the real scene's allocations and text raster calls.
function graphic(style={}){
 allocations++
 const data={x:0,y:0,scaleX:1,scaleY:1,displayOriginX:32,displayOriginY:32,style:{...style}}
 const proxy=new Proxy(data,{get:(o,k)=>k in o?o[k]:(...args)=>{
  if(k==='setOrigin'){o.displayOriginX=args[0]*64;o.displayOriginY=(args[1]??args[0])*64}
  if(k==='setPosition')[o.x,o.y]=args
  if(k==='setScale'){o.scaleX=args[0];o.scaleY=args[1]??args[0]}
  if(k==='setColor'){colorCalls++;o.style.color=args[0]}
  return proxy
 }})
 return proxy
}
{
 const {ExperienceScene}=load(path.join(base,'createExperienceGame.ts'))
 for(const [count,host,own] of [[50,true,false],[50,false,true],[7,true,false]]){
  const s=snapshot({players:players.slice(0,count),me:own?players[0]:undefined}),shields=[]
  let now=1000
  const scene=new ExperienceScene('race',()=>({snapshot:s,now,host,reduced:false}),{})
  scene.scale={width:1280,height:600};scene.game={canvas:{dataset:{}}};scene.add={image:()=>graphic(),text:(_x,_y,_t,style)=>graphic(style)}
  scene.scenery=()=>[.4,.65];scene.registration=JSON.parse(fs.readFileSync(path.join(root,'frontend/public/assets/duck-race/experience-v4/registration.json')))
  scene.raceEffects={begin(){},end(){},follow(){},hide(){},shield(...args){shields.push(args)}}
  scene.update(0,16);const allocated=allocations,colors=colorCalls
  for(let i=1;i<=20;i++){now=1000+Math.floor(i*16/80)*80;scene.update(i*16,16)}
  assert.equal(allocations,allocated,'no new Text/Image after actors are pooled')
  assert.equal(colorCalls,colors,'unchanged/hidden gain text is not rasterized per frame')
  now+=60000
  scene.update(60320,16)
  const resumed=scene.motion.actors.get('0')
  assert.ok(Math.abs(resumed.cruise-now/1000*load(path.resolve(base,'../experience-contracts.ts')).EXPERIENCE_RULES.cruiseSpeed)<1,'resume uses current race time without replaying hidden frames')
  const actor=scene.actors.get('0'),runner=scene.motion.actors.get('0'),socket=scene.registration[`${runner.pose}/${runner.frame}`].neck,ring=shields.at(-count)
  assert.equal(ring[0],actor.body.x+(socket[0]-actor.body.displayOriginX)*actor.body.scaleX)
  assert.equal(ring[1],actor.body.y+(socket[1]-actor.body.displayOriginY)*actor.body.scaleY)
  assert.ok(Number.isInteger(actor.body.scaleX));assert.equal(actor.body.scaleX,count>7?2:3)
  for(const drawn of scene.actors.values())assert.equal(drawn.body.scaleX,count>7?2:3,'all drawn ducks use one size')
  const rival=s.players.at(-1)
  rival.points+=100;rival.scoreEvents=[{seq:1,at:1000,delta:100}]
  now+=16;scene.update(400,16)
  const moving=scene.motion.actors.get(rival.id)
  assert.ok(moving.segment,'gain starts a score dash even outside top five')
  rival.points-=50;rival.scoreEvents.push({seq:2,at:1016,delta:-50})
  now+=16;scene.update(416,16)
  assert.equal(scene.motion.actors.get(rival.id).pose,'knockout','loss uses the approved lying recoil pose')
  assert.equal(scene.actors.get(rival.id).body.scaleX,count>7?2:3,'score effects never resize the duck')

 }
 const {RaceEffects}=load(path.join(base,'RaceEffects.ts'));let call
 const effect=Object.create(RaceEffects.prototype);effect.frames=(...args)=>call=args;effect.shield(100,200,.35,1000,false)
 assert.equal(call[2],100);assert.equal(call[3],200);assert.equal(call[7],.5);assert.equal(call[8],.5)
 console.log('PASS real race update: registered shield at x1/x2/x3, bounded actors, no redundant text raster')
}
{
 const {UnityHUD,Standing}=load(path.join(base,'DuckExperience.tsx'))
 for(const host of [true,false])for(const [bar,text] of [[175,'78%'],[225,'100% · Đã đủ'],[280,'100% · Đã đủ']]){
  const s=snapshot();s.experience.unity.bar=bar
  const html=renderToStaticMarkup(React.createElement(UnityHUD,{snapshot:s,host}))
  assert.ok(html.includes(text),html);assert.ok(!html.includes('<progress')&&html.includes('class="q4-emblem"'),'unity is shown by the stage emblem (drawing covered by duck-stage-emblem.test.cjs), not a progress bar');assert.ok(html.includes(`${bar} trên 225 điểm góp`))
  assert.ok(!html.includes('Bạn đã góp'))
  assert.equal(html.includes('aria-label="Cách góp sức"'),!host)
  if(host){assert.ok(html.includes('<summary>Góp sức</summary>'));assert.ok(!html.includes('q4-unity-personal'))}
  assert.ok(!html.includes('lượt góp'))
  assert.ok(html.includes('Trả lời đúng +0,4%'))
  for(const source of ['Chuỗi đúng +0,9%','Đáp nghĩa +0,9%','Tương trợ +1,3%','Thử thách kiến thức +1,3%'])assert.ok(html.includes(source),html)
  assert.ok(html.includes('Phần của bạn: 2% mỗi chặng'))
 }
 for(const [given,status] of [[0,'Còn 1,3% để an toàn'],[2,'Còn 0,4% để an toàn'],[3,'An toàn'],[4,'An toàn'],[5,'Gió xuôi lớn nhất']]){
  const s=snapshot();s.experience.myGiven=given
  const html=renderToStaticMarkup(React.createElement(UnityHUD,{snapshot:s,host:false}))
  assert.ok(html.includes(status),html)
  if(given===3)assert.ok(html.includes(' · còn 0,9% để gió xuôi lớn nhất'),html)
  if(given===4)assert.ok(html.includes(' · còn 0,4% để gió xuôi lớn nhất'),html)
 }
 // Exact half/full boundaries, zero contribution and an owed reply remain server-derived.
 for(const [given,target,playersCount,status] of [[0,0,1,'Còn 0% để an toàn'],[1,100,50,'An toàn'],[2,100,50,'Gió xuôi lớn nhất']]){
  const s=snapshot({players:players.slice(0,playersCount)});s.experience.myGiven=given;s.experience.unity.target=target
  const html=renderToStaticMarkup(React.createElement(UnityHUD,{snapshot:s,host:false}))
  assert.ok(html.includes(status),html)
 }
 for(const streak of [0,1,2]){
  const s=snapshot();s.experience.streak=streak;s.experience.owes=true
  const html=renderToStaticMarkup(React.createElement(UnityHUD,{snapshot:s,host:false}))
  assert.ok(html.includes(`aria-label="Chuỗi đúng ${streak}/3"`),html)
  assert.equal((html.match(/class="is-lit"/g)||[]).length,streak)
  assert.ok(html.includes('Đáp nghĩa')&&html.includes('Khối +0,9%'),html)
  assert.ok(html.includes('Trả lời đúng câu kế'),html)
 }
 const a={p:players[0],me:false,lobby:false},b={...a,p:{...players[0],cosmetics:{},shield:2}}
 assert.equal(Standing.compare(a,b),true);assert.equal(Standing.compare(a,{...b,p:{...b.p,points:1}}),false)
 const {WardrobePortrait}=load(path.join(base,'WardrobePortrait.tsx'))
 assert.equal(WardrobePortrait.compare({player:a.p},{player:b.p}),true)
 console.log('PASS host/player unity percentage, full/overflow aria counts and row/portrait memoization')
}
{
 const backend=path.join(root,'backend/src/games/duck-race/experience')
 const {fixture,answer,view,score,choiceTurn}=load(path.join(backend,'v2-fixture.ts'))
 const {tickExperience,endExperience,chooseChoice,chooseTarget,experienceSnapshotContext}=load(path.join(backend,'engine.ts'))
 const {unityTarget}=load(path.join(backend,'../experience-contracts.ts'))
 assert.deepEqual([1,2,3,4,5].map(stage=>unityTarget(50,stage)),[145,165,175,185,200])
 const r=fixture(50),p=r.players[0],t=r.experienceState.turns[p.id]
 answer(r)
 assert.equal(t.given,1);assert.equal(r.experienceState.bar,1)
 assert.equal(view(r).experience.notices.length,1)
 assert.equal(view(r).experience.notices[0].text,'Trả lời đúng · Khối +0,7%')
 t.phase='ready';t.streak=2;t.owes=true;t.bonusPending=true
 answer(r,0,true,4001)
 assert.equal(t.given,9);assert.equal(t.totalGiven,9);assert.equal(r.experienceState.bar,9)
 assert.equal(view(r).experience.notices.filter(n=>n.title==='Trả lời đúng').length,2)
 assert.equal(view(r).experience.notices[1].text,'Trả lời đúng · Chuỗi đúng · Đáp nghĩa · Thử thách kiến thức · Khối +5,5%')
 const ctx=experienceSnapshotContext(r,4001)
 assert.equal(ctx.privatePart(p.id).experience.myGiven,9)
 assert.equal(ctx.shared.players.find(row=>row[0]===p.id)[10],9)
 for(const full of [false,true])for(const [given,tier] of [[0,0],[1,1],[2,2],[3,2],[4,3],[5,3]]){
  const room=fixture(1),duck=room.players[0],turn=room.experienceState.turns[duck.id]
  room.experienceState.settledStages=2;room.experienceState.elapsed=120000
  room.experienceState.bar=full?4:2;turn.given=turn.totalGiven=given;score(room,0,1000)
  tickExperience(room,184000)
  assert.equal(duck.points,full?[1000,1040,1070,1080][tier]:[800,900,1000,1000][tier])
  assert.equal(turn.given,0);assert.equal(turn.totalGiven,given)
 }
 const help=fixture(7),helper=choiceTurn(help)
 chooseChoice(help,helper,'help',4000);chooseTarget(help,helper,help.players[1].id,4000)
 assert.equal(view(help).experience.notices.length,1)
 assert.ok(view(help).experience.notices[0].text.includes('Khối đoàn kết tăng 14,3%'))
 assert.equal(view(help).experience.myGiven,3)
 // More low-value answer events do not outrank fewer high-value help events.
 const pull=fixture(7)
 for(let i=0;i<4;i++){pull.experienceState.turns[pull.players[0].id].phase='ready';answer(pull,0,true,4000+i)}
 for(const recipient of [2,3]){const actor=choiceTurn(pull,1);chooseChoice(pull,actor,'help',4004);chooseTarget(pull,actor,pull.players[recipient].id,4004)}
 // Four answers include one streak bonus: six points ties two helps; give the helper one correct answer.
 pull.experienceState.turns[pull.players[1].id].phase='ready';answer(pull,1,true,4005)
 endExperience(pull,'host',4006)
 assert.equal(view(pull).experience.puller.id,pull.players[1].id)
 assert.equal(view(pull).experience.puller.contributions,7)
 console.log('PASS authoritative unity answers, merged receipts, targets, tier boundaries, help, snapshots and puller')
}
{
 const {awardLayout,awardPad}=load(path.join(base,'results/motion.ts'))
 for(const [w,h] of [[1280,720],[1587,841],[1600,900],[1920,1080]]){
  const stageHeight=h-80-80-58,l=awardLayout(w,stageHeight),pads=[1,2,3].map(rank=>awardPad(rank,l))
  assert.ok(Number.isInteger(l.scale),'native awards bodies keep integer scale')
  for(const p of pads){assert.ok(p.labelY>=l.iy+l.ih+15,'labels below trophy artwork');assert.ok(p.labelY+84<=stageHeight,'label reserve above bottom strip')}
  const sorted=[...pads].sort((a,b)=>a.x-b.x)
  for(let i=1;i<3;i++)assert.ok(sorted[i-1].x+sorted[i-1].labelWidth/2<sorted[i].x-sorted[i].labelWidth/2)
 }
 const {HostResults}=load(path.join(base,'results/HostResults.tsx'))
 const s=snapshot({phase:'finished'}),{MemoryRouter}=require('react-router-dom'),html=renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(HostResults,{snapshot:s,reduced:true})))
 assert.ok(!html.includes('Player 3'));assert.ok(html.includes('Player 2'));assert.ok(!html.includes('q4-awards-remaining'))
 console.log('PASS 4 podium viewport geometry checks and host top-3-only markup')
}

{
 const {HostCamera}=load(path.join(base,'stage-layout.ts'))
 const camera=new HostCamera(),width=1366
 const first=camera.update([1000,1100],width,1,16,true,false)
 let previous=first
 for(let i=0;i<120;i++){
  const next=camera.update(i%2?[1100,8000]:[8000,1100],width,1,16,true,false)
  assert.ok(Math.abs(next-previous)<=width*.8*.016+1e-7,'overtake and leader order never snap the host camera')
  previous=next
 }
 assert.ok(previous>first,'camera follows the new leader')
 assert.equal(camera.update([100,200],width,1,16,false,false),previous,'pause holds framing')
 const regrouped=camera.update([100,200],width,1,16,true,false)
 assert.ok(Math.abs(regrouped-previous)<=width*.8*.016+1e-7,'regrouping also transitions smoothly')
 console.log('PASS host camera continuity during leader changes, regrouping and pause')
}

{
 const {TreasurePanel}=load(path.join(base,'TreasurePanel.tsx'))
 const render=treasure=>renderToStaticMarkup(React.createElement(TreasurePanel,{snapshot:snapshot({me:players[0],experience:{elapsed:1000,treasure,treasurePending:1}}),now:1000,busy:false,reduced:true,action:async()=>{}}))
 const target=render({id:'chest',phase:'target',reward:'swap',index:0})
 assert.equal((target.match(/<li>/g)||[]).length,49,'swap offers every other duck, including distant ranks')
 assert.ok(target.includes('Player 49'));assert.ok(!target.includes('Player 0<'))
 const result=render({id:'chest',phase:'result',reward:'swap',index:0,before:480,after:340,targetName:'Private opponent'})
 assert.ok(result.includes('Điểm của bạn: 480 → 340'))
 assert.ok(!result.includes('Private opponent'));assert.ok(!result.includes('25%'))
 const {RoomHeader}=load(path.join(base,'DuckExperience.tsx')),{MemoryRouter}=require('react-router-dom')
 const header=host=>renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(RoomHeader,{snapshot:snapshot(),code:'DEMO',host,busy:false,now:1000,action:async()=>{}})))
 assert.ok(header(true).includes('aria-label="Thả kho báu"'));assert.ok(!header(false).includes('Thả kho báu'))
 const {TreasureAnnouncement}=load(path.join(base,'TreasureAnnouncement.tsx'))
 assert.ok(renderToStaticMarkup(React.createElement(TreasureAnnouncement,{name:'Nhóm được nhận',reduced:true,onDone:()=>{}})).includes('Nhóm được nhận'))
 console.log('PASS live treasure target list, private result receipt, host-only drop control and announcement markup')
}
