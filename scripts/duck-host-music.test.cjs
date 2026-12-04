const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript')
const file=path.resolve(__dirname,'../frontend/src/games/duck-race/experience/host-music.ts')
const exportsMap={}
vm.runInNewContext(ts.transpile(fs.readFileSync(file,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}),{exports:exportsMap})
const {HostMusicPlayback}=exportsMap
function fixture(){
 const audio={volume:1,loop:false,preload:'',currentTime:17,src:'music.mp3',paused:true,plays:0,pauses:0,fail:false,
  play(){this.plays++;if(this.fail)return Promise.reject(new Error('autoplay blocked'));this.paused=false;return Promise.resolve()},
  pause(){this.pauses++;this.paused=true},removeAttribute(){this.src=''},load(){}}
 const states=[],music=new HostMusicPlayback(audio,blocked=>states.push(blocked))
 return {audio,music,states}
}
const flush=async()=>{await Promise.resolve();await Promise.resolve()}
test('lobby is silent, start gesture unlocks playback, race loops without restarting on updates',async()=>{
 const {audio,music}=fixture();music.update('lobby',false,false);assert.equal(audio.plays,0)
 music.gesture();assert.equal(audio.volume,0);await flush();assert.equal(audio.paused,true)
 music.update('countdown',false,false);assert.equal(audio.paused,true)
 music.update('racing',false,false);await flush();assert.equal(audio.paused,false);assert.equal(audio.volume,0);assert.equal(audio.loop,true)
 music.tick(600);assert.equal(audio.volume,.15);music.tick(600);assert.equal(audio.volume,.3)
 const plays=audio.plays;music.update('racing',false,false);assert.equal(audio.plays,plays)
})
test('ordinary host interactions never replay or re-prime an already unlocked track',async()=>{
 const {audio,music}=fixture();music.gesture();await flush();const primed=audio.plays
 for(let i=0;i<50;i++){music.gesture();await flush()}assert.equal(audio.plays,primed)
 music.update('racing',false,false);await flush();const started=audio.plays
 for(let i=0;i<50;i++){music.gesture();await flush()}assert.equal(audio.plays,started)
})
test('fade-in follows elapsed time independently and freezes on pause',async()=>{
 const {audio,music}=fixture();music.update('racing',false,false);await flush();music.tick(400)
 music.update('racing',true,false);const volume=audio.volume;music.tick(900);assert.equal(audio.volume,volume)
 music.update('racing',false,false);await flush();music.tick(800);assert.equal(audio.volume,.3)
})
test('pause/mute preserve position; finish and dispose stop playback',async()=>{
 const {audio,music}=fixture();music.update('racing',false,false);await flush()
 music.update('racing',true,false);assert.equal(audio.paused,true);assert.equal(audio.currentTime,17)
 music.update('racing',false,false);await flush();assert.equal(audio.paused,false)
 music.update('racing',false,true);assert.equal(audio.paused,true)
 music.update('racing',false,false);await flush()
 music.update('finished',false,false);assert.equal(audio.paused,true);assert.equal(audio.currentTime,0)
 music.dispose();assert.equal(audio.src,'');const count=audio.plays;music.gesture();assert.equal(audio.plays,count)
})
test('blocked autoplay can be retried by a gesture, with no unhandled rejection',async()=>{
 const {audio,music,states}=fixture();audio.fail=true;music.update('racing',false,false);await flush();assert.equal(states.at(-1),true)
 audio.fail=false;music.gesture();await flush();assert.equal(states.at(-1),false);assert.equal(audio.paused,false)
})
test('an outstanding play promise cannot restart audio after pause or disposal',async()=>{
 const {audio,music}=fixture();let resolve;audio.play=()=>{audio.paused=false;return new Promise(done=>{resolve=done})}
 music.update('racing',false,false);music.update('racing',true,false);resolve();await flush();assert.equal(audio.paused,true)
 music.update('racing',false,false);music.dispose();resolve();await flush();assert.equal(audio.paused,true)
})
test('waiting for media never consumes the fade-in before sound actually starts',async()=>{
 const {audio,music}=fixture();let resolve;audio.play=()=>{audio.paused=false;return new Promise(done=>{resolve=done})}
 music.update('racing',false,false);music.tick(2000);assert.equal(audio.volume,0)
 resolve();await flush();music.tick(600);assert.equal(audio.volume,.15)
})
