/** One host-owned audio element, independent of Phaser scene recreation and frame ticks. */
export class HostMusicPlayback {
 private phase='lobby'
 private paused=false
 private muted=false
 private pending=false
 private disposed=false
 private audio:HTMLAudioElement
 private blocked:(value:boolean)=>void
 constructor(audio:HTMLAudioElement,blocked:(value:boolean)=>void){
  this.audio=audio;this.blocked=blocked
  audio.loop=true;audio.preload='auto';audio.volume=.3
 }
 private get playing(){return this.phase==='racing'&&!this.paused&&!this.muted&&!this.disposed}
 update(phase:string,paused:boolean,muted:boolean){
  this.phase=phase;this.paused=paused;this.muted=muted
  if(!this.playing){this.audio.pause();if(phase==='finished')this.audio.currentTime=0;return}
  this.audio.volume=.3
  if(this.audio.paused&&!this.pending)this.start()
 }
 /** Prime during the host's Start click; browsers require a real user gesture for sound. */
 gesture(){
  if(this.disposed||this.pending||this.muted)return
  if(this.playing){this.audio.volume=.3;this.start()}
  else if(this.phase==='lobby'||this.phase==='countdown'){this.audio.volume=0;this.start()}
 }
 private start(){
  this.pending=true
  void this.audio.play().then(()=>{
   this.pending=false
   if(!this.playing)this.audio.pause()
   else {this.audio.volume=.3;this.blocked(false)}
  }).catch(()=>{this.pending=false;if(this.playing)this.blocked(true)})
 }
 dispose(){this.disposed=true;this.audio.pause();this.audio.removeAttribute('src');this.audio.load()}
}
