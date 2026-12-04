/** One host-owned audio element, independent of Phaser scene recreation and frame ticks. */
export class HostMusicPlayback {
 private phase='lobby'
 private paused=false
 private muted=false
 private pending=false
 private disposed=false
 private primed=false
 private fadeMs=0
 private audio:HTMLAudioElement
 private blocked:(value:boolean)=>void
 constructor(audio:HTMLAudioElement,blocked:(value:boolean)=>void){
  this.audio=audio;this.blocked=blocked
  audio.loop=true;audio.preload='auto';audio.volume=0
 }
 private get playing(){return this.phase==='racing'&&!this.paused&&!this.muted&&!this.disposed}
 get animatingVolume(){return this.playing&&!this.audio.paused&&!this.pending&&this.fadeMs<1200}
 update(phase:string,paused:boolean,muted:boolean){
  this.phase=phase;this.paused=paused;this.muted=muted
  if(!this.playing){this.audio.pause();if(phase==='finished')this.audio.currentTime=0;return}
  this.audio.volume=.3*this.fadeMs/1200
  if(this.audio.paused&&!this.pending)this.start()
 }
 /** Prime during the host's Start click; browsers require a real user gesture for sound. */
 gesture(){
  if(this.disposed||this.pending||this.muted)return
  if(this.playing){if(this.audio.paused)this.start()}
  else if(!this.primed&&(this.phase==='lobby'||this.phase==='countdown')){this.audio.volume=0;this.start()}
 }
 private start(){
  this.pending=true
  void this.audio.play().then(()=>{
   this.pending=false
   this.primed=true
   if(!this.playing)this.audio.pause()
   else this.blocked(false)
  }).catch(()=>{this.pending=false;if(this.playing)this.blocked(true)})
 }
 tick(delta:number){
  if(!this.playing||this.audio.paused||this.pending||this.fadeMs>=1200)return
  this.fadeMs=Math.min(1200,this.fadeMs+Math.max(0,delta));this.audio.volume=.3*this.fadeMs/1200
 }
 dispose(){this.disposed=true;this.audio.pause();this.audio.removeAttribute('src');this.audio.load()}
}
