const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript')
const exportsMap={};const file=path.resolve(__dirname,'../frontend/src/games/duck-race/experience/results/results-music.ts')
vm.runInNewContext(ts.transpile(fs.readFileSync(file,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}),{exports:exportsMap})
const {ResultsMusicPlayback}=exportsMap
function setup(){const audio={volume:1,loop:true,readyState:1,currentTime:0,paused:true,plays:0,ended:false,fail:false,play(){this.plays++;if(this.fail)return Promise.reject(new Error('blocked'));this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){},load(){}};const blocked=[];return {audio,blocked,music:new ResultsMusicPlayback(audio,value=>blocked.push(value))}}
const state=(extra={})=>({ready:true,paused:false,done:false,replay:0,muted:false,...extra}),flush=async()=>{await Promise.resolve();await Promise.resolve()}
test('starts at 49 seconds only once ceremony assets are ready, without looping',async()=>{
 const {audio,music}=setup();music.update(state({ready:false}));assert.equal(audio.plays,0)
 music.update(state());await flush();assert.equal(audio.currentTime,49);assert.equal(audio.loop,false);assert.equal(audio.volume,0)
 music.tick(600);assert.equal(audio.volume,.15);music.tick(600);assert.equal(audio.volume,.3)
 audio.currentTime=55;music.update(state());assert.equal(audio.currentTime,55);assert.equal(audio.plays,1)
})
test('completion fades for two seconds then stops; updates cannot restart the finished track',async()=>{
 const {audio,music}=setup();music.update(state());await flush();music.tick(1200);music.update(state({done:true}));music.tick(1000)
 assert.equal(audio.volume,.15);assert.equal(audio.paused,false);music.tick(1000);assert.equal(audio.volume,0);assert.equal(audio.paused,true)
 music.update(state({done:true}));assert.equal(audio.plays,1)
})
test('pause and history freeze the fade; replay starts again from 49 seconds',async()=>{
 const {audio,music}=setup();music.update(state());await flush();music.tick(1200);music.update(state({done:true}));music.tick(500)
 music.update(state({done:true,paused:true}));const volume=audio.volume;music.tick(5000);assert.equal(audio.volume,volume);assert.equal(audio.paused,true)
 music.update(state({done:true}));await flush();music.tick(1500);assert.equal(audio.paused,true)
 music.update(state({replay:1}));await flush();assert.equal(audio.currentTime,49);assert.equal(audio.volume,0);assert.equal(audio.paused,false)
})
test('reduced-motion completed ceremony stays silent; disposal stops pending playback',async()=>{
 const {audio,music}=setup();music.update(state({done:true}));assert.equal(audio.plays,0)
 music.update(state({replay:1}));music.dispose();await flush();assert.equal(audio.paused,true)
})
test('autoplay rejection is recoverable on host interaction and ended audio is not restarted',async()=>{
 const {audio,music,blocked}=setup();audio.fail=true;music.update(state());await flush();assert.equal(blocked.at(-1),true)
 audio.fail=false;music.retry();await flush();assert.equal(blocked.at(-1),false)
 audio.ended=true;music.retry();assert.equal(audio.plays,2)
})
test('metadata must load before seeking and playing, so the excluded intro is never audible',async()=>{
 const {audio,music}=setup();audio.readyState=0;music.update(state());assert.equal(audio.plays,0)
 audio.readyState=1;music.retry();await flush();assert.equal(audio.currentTime,49);assert.equal(audio.plays,1)
})
test('buffering the awards recording leaves fade-in untouched until playback starts',async()=>{
 const {audio,music}=setup();let resolve;audio.play=()=>{audio.paused=false;return new Promise(done=>{resolve=done})}
 music.update(state());music.tick(2000);assert.equal(audio.volume,0)
 resolve();await flush();music.tick(600);assert.equal(audio.volume,.15)
})
