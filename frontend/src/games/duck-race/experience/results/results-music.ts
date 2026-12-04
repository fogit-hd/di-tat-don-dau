export type ResultsMusicState={ready:boolean;paused:boolean;done:boolean;replay:number;muted:boolean}
/** Cue the supplied recording at 00:49; fade only after the actual ceremony completion. */
export class ResultsMusicPlayback {
 private audio:HTMLAudioElement
 private blocked:(value:boolean)=>void
 private state:ResultsMusicState={ready:false,paused:false,done:false,replay:0,muted:false}
 private replay=-1
 private started=false
 private cued=false
 private pending=false
 private fading=false
 private fadedMs=0
 private finished=false
 private disposed=false
 constructor(audio:HTMLAudioElement,blocked:(value:boolean)=>void){this.audio=audio;this.blocked=blocked;audio.loop=false;audio.preload='auto';audio.volume=.3}
 private get playing(){return this.state.ready&&!this.state.paused&&!this.state.muted&&!this.finished&&!this.disposed}
 update(state:ResultsMusicState){
  this.state=state
  if(state.replay!==this.replay){
   this.replay=state.replay;this.audio.pause();this.started=false;this.cued=false;this.fading=false;this.fadedMs=0;this.finished=false
  }
  if(state.done&&!this.started)this.finished=true // Reduced motion can skip straight to the final pose.
  else if(state.done)this.fading=true
  if(this.started&&this.audio.ended)this.finished=true
  this.sync()
 }
 retry(){this.sync()}
 private sync(){
  if(this.started&&this.audio.ended)this.finished=true
  if(!this.playing){this.audio.pause();return}
  if(this.audio.readyState<1)return // loadedmetadata retries without playing the first 49 seconds.
  if(!this.cued){try{this.audio.currentTime=49;this.cued=true}catch{return}}
  this.audio.volume=.3*(1-this.fadedMs/2000)
  if(!this.audio.paused||this.pending)return
  this.pending=true
  void this.audio.play().then(()=>{
   this.pending=false
   if(!this.playing)this.audio.pause()
   else {this.started=true;this.blocked(false)}
  }).catch(()=>{this.pending=false;if(this.playing)this.blocked(true)})
 }
 tick(delta:number){
  if(!this.playing||!this.fading)return
  this.fadedMs=Math.min(2000,this.fadedMs+Math.max(0,delta));this.audio.volume=.3*(1-this.fadedMs/2000)
  if(this.fadedMs>=2000){this.finished=true;this.audio.pause()}
 }
 dispose(){this.disposed=true;this.audio.pause();this.audio.removeAttribute('src');this.audio.load()}
}
