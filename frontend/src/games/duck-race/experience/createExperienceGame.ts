import Phaser from 'phaser'
import type { SceneInput } from './PhaserView'
import type { QuizRacerView as RacerView } from '../contracts'
import { ScoreMotion, floatingScore } from './motion'
import { RenderClock } from './render-clock'
import { presentationTime } from './presentation-time'
import { StageSweep } from './StageSweep'
import { HostCamera, roadGroundY } from './stage-layout'
import { RaceEffects } from './RaceEffects'
import { EXPERIENCE_RULES, cosmeticItems } from '../experience-contracts'
import { APPAREL_ROOT, newApparel } from './wardrobe-art'
import { periodicPainting, panoramaTiles, type EraPainting } from './panorama'
import { LongPainting, LONG_PREFIX, type StageScroll } from './long-painting'

const ROOT='/assets/duck-race/',ART=ROOT+'experience-v4/'
type Hooks={ready:()=>void;error:(message:string)=>void}
type Mode='race'|'portrait'|'landing'|'field'
type Panorama=EraPainting
/** One approved background painting per server-timed stage. */
const PAINTINGS=5
type Actor={body:Phaser.GameObjects.Image;shadow:Phaser.GameObjects.Image;head:Phaser.GameObjects.Image;scarf:Phaser.GameObjects.Image;marker:Phaser.GameObjects.Image;name:Phaser.GameObjects.Text;gain:Phaser.GameObjects.Text;beat:number;hit?:number;fxSeq?:number;wardrobe?:string;items?:string[]}
type Puff={image:Phaser.GameObjects.Image;at:number;life:number;x:number;y:number;size:number;screen:boolean}

class ExperienceScene extends Phaser.Scene{
 private read:()=>SceneInput;private hooks:Hooks;private mode:Mode;private failed=false
 private actorPool:Actor[]=[]
 private motion=new ScoreMotion();private actors=new Map<string,Actor>();private background:Phaser.GameObjects.Image[]=[];private dust:Puff[]=[]
 private panoramaLayers:Phaser.GameObjects.Container[]=[];private sweep?:StageSweep
 private eras:Panorama[]=[];private era=-1;private transition?:{from:number;to:number;at:number};private tileKeys=new Set<string>()
 private ambientTime=0
 private long?:LongPainting;private scrolls=new Map<number,StageScroll>();private slowFor=0;private slow=false
 private renderClock=new RenderClock()
 private hostCamera=new HostCamera()
 private lastRaceNow:number|undefined
 private registration:Record<string,{neck:[number,number]}>= {}
 private keep=new Set<string>()
 private involved=new Set<string>()
 private raceEffects?:RaceEffects
 private focusArt:Phaser.GameObjects.Image[]=[]
 constructor(mode:Mode,read:()=>SceneInput,hooks:Hooks){super('DuckExperience');this.mode=mode;this.read=read;this.hooks=hooks}
 preload(){
  this.load.on('loaderror',(file:Phaser.Loader.File)=>{if(file.key.startsWith(LONG_PREFIX))return;this.failed=true;this.hooks.error(`Không tải được hình ${file.key}. Hãy thử lại.`)})
  if(this.mode==='field'){this.load.svg('feather',ROOT+'ui-v6/focus-feather.svg');this.load.svg('spark',ROOT+'ui-v6/focus-spark.svg');return}
   this.load.atlas('native',ART+'native.png',ART+'native.json');this.load.atlas('cosmetics',ART+'cosmetics.png',ART+'cosmetics.json')
   this.load.atlas('apparel',APPAREL_ROOT+'cosmetics.png',APPAREL_ROOT+'cosmetics.json')
   this.load.svg('shadow',ROOT+'svg/shadow.svg');this.load.svg('marker',ROOT+'ui-v6/you-marker.svg')
   for(let i=0;i<6;i++)this.load.image(`painted-dust-${i}`,`${ROOT}experience-v6/fx/dust-air/${i}.webp`)
   if(this.mode==='landing')this.load.image('landing',ART+'landing.webp')
   if(this.mode==='race'){
    this.load.json('duckee-registration',ART+'registration.json')
    RaceEffects.preload(this)
    StageSweep.preload(this)
    this.load.json('eras',ROOT+'stages-v2/manifest.json')
    for(let era=0;era<PAINTINGS;era++)this.load.image(`scene-${era}`,`${ROOT}stages-v2/stage-${era+1}.webp`)
   }
 }
 create(){
  if(this.failed)return
  if(this.mode==='field'){
   this.focusArt=[this.add.image(0,0,'feather').setDisplaySize(29,22),...Array.from({length:8},()=>this.add.image(0,0,'spark').setDisplaySize(7,7))]
   this.game.canvas.setAttribute('aria-hidden','true');this.game.canvas.dataset.engine='phaser-4.2.1';this.hooks.ready();return
  }
  if(this.textures.exists('native'))this.textures.get('native').setFilter(Phaser.Textures.FilterMode.NEAREST)
  if(this.textures.exists('cosmetics'))this.textures.get('cosmetics').setFilter(Phaser.Textures.FilterMode.NEAREST)
  if(this.textures.exists('apparel'))this.textures.get('apparel').setFilter(Phaser.Textures.FilterMode.NEAREST)
  for(let i=0;i<48;i++)this.dust.push({image:this.add.image(0,0,'painted-dust-0').setVisible(false).setDepth(9000),at:0,life:0,x:0,y:0,size:0,screen:false})
  if(this.mode==='race')this.raceEffects=new RaceEffects(this)
  if(this.mode==='race')this.registration=this.cache.json.get('duckee-registration')
  if(this.mode==='race'){
   this.eras=this.cache.json.get('eras').eras
   this.panoramaLayers=[this.add.container(0,0).setDepth(-100),this.add.container(0,0).setDepth(-99)]
   this.sweep=new StageSweep(this,this.panoramaLayers[1])
   this.long=new LongPainting(this,this.panoramaLayers)
   this.game.canvas.dataset.eraTransition='idle'
  }
  if(this.mode==='landing')this.background.push(this.add.image(0,0,'landing').setOrigin(0).setDepth(-100))
  this.game.canvas.setAttribute('aria-hidden','true');this.game.canvas.dataset.engine='phaser-4.2.1';this.hooks.ready()
  this.events.once('shutdown',()=>{this.long?.destroy();this.scrolls.clear();this.sweep?.destroy();this.raceEffects?.destroy();this.actors.clear();this.actorPool=[];this.tileKeys.clear();this.dust=[]})
 }
 private tile(era:number){
  const key=`panorama-${era}`
  if(this.textures.exists(key))return key
  const source=this.textures.get(`scene-${era}`).getSourceImage() as HTMLImageElement
  const texture=this.textures.createCanvas(key,source.width-Math.max(2,Math.round(source.width*.018)),source.height)!
  periodicPainting(source,texture.canvas)
  texture.refresh()
  this.tileKeys.add(key)
  return key
 }
 /** Long painting scroll of a stage in painting px: glued to the road, stopped at the painting's end. */
 private scroll(era:number,camera:number,zoom:number,stageMs:number,fresh:boolean){
  const w=this.scale.width,h=this.scale.height,meta=this.long?.meta(era)
  let st=this.scrolls.get(era)
  if(!st){
   // A late joiner starts near where the class is in this stage, not at the painting's start.
   // Scenery above the road drifts at the stage's parallax; the road tile stays glued to the camera.
   const K=meta?h/meta.height:1,par=meta?.parallax??1
   st={p:fresh?0:Math.max(0,stageMs)/1000*EXPERIENCE_RULES.cruiseSpeed*zoom/K*par,cam:camera};this.scrolls.set(era,st)
  }
  if(meta)st.p=Math.min(this.long!.limit(era,w,h),Math.max(0,st.p+(camera-st.cam)*zoom*meta.height/h*(meta.parallax??1)))
  st.cam=camera
  return st
 }
 private scenery(era:number,camera:number,zoom:number,now:number,reduced:boolean,elapsed:number,host:boolean):[number,number]{
  // Joining/reconnecting to a later stage starts directly on its current painting.
  if(this.era<0)this.era=era
  if(reduced){this.era=era;this.transition=undefined;this.sweep?.stop()}
  if(era!==this.era&&!this.transition){
   this.transition={from:this.era,to:era,at:now};this.sweep?.start(now)
  }
  if(this.transition&&!this.sweep?.update(now)){this.era=this.transition.to;this.transition=undefined}
  const transition=this.transition
  const progress=transition?Math.max(0,Math.min(1,(now-transition.at)/2600)):0
  const mix=.5-.5*Math.cos(progress*Math.PI)
  const views=transition?[{era:transition.from,layer:0},{era:transition.to,layer:1}]:[{era:this.era,layer:0}]
  this.game.canvas.dataset.eraTransition=transition?'sweep':'idle'
  // Living FX: off for reduced motion, and for the rest of the session after 3 s under 40 fps.
  this.slowFor=this.game.loop.actualFps<40?this.slowFor+this.game.loop.delta:0
  if(this.slowFor>3000)this.slow=true
  const w=this.scale.width,h=this.scale.height,half=!host&&Math.min(w,h)<600,long=this.long
  if(long){long.living.t=now/1000;long.living.on=reduced||this.slow?0:1;long.living.phone=half?1:0}
  const live:number[]=[]
  for(const view of views){
   const stageMs=elapsed-view.era*EXPERIENCE_RULES.eraMs,st=this.scroll(view.era,camera,zoom,stageMs,!!transition&&view.era===transition.to)
   live[view.layer]=long?.draw(view.layer,view.era,st,camera*zoom,w,h,now,half,reduced)??0
  }
  if(!transition)long?.clear(1)
  if(long&&era+1<PAINTINGS&&elapsed-era*EXPERIENCE_RULES.eraMs>=EXPERIENCE_RULES.eraMs*.7)long.preload(era+1,half)
  long?.prune()
  if(long)this.game.canvas.dataset.longPainting=live.every(a=>a>=1)?'live':live.some(a=>a>0)?'loading':'fallback'
  this.game.canvas.dataset.paintingScen=String(Math.round(this.scrolls.get(this.transition?.to??this.era)?.p??0))
  this.game.canvas.dataset.paintingTier=half?'half':'full'
  let slot=0
  for(const view of views){
   // The old painting stays underneath until the long painting is fully faded in.
   if((live[view.layer]??0)>=1)continue
   const key=this.tile(view.era)
   const source=this.textures.get(key).getSourceImage() as HTMLCanvasElement
   for(const part of panoramaTiles(camera,this.scale.width,this.scale.height,zoom,source.width,source.height)){
    let sprite=this.background[slot++]
    if(!sprite){sprite=this.add.image(0,0,key).setOrigin(0).setScrollFactor(0).setDepth(-100);this.background.push(sprite)}
    if(sprite.parentContainer!==this.panoramaLayers[view.layer])this.panoramaLayers[view.layer].addAt(sprite,0)
    sprite.setTexture(key).setPosition(part.x,0).setDisplaySize(part.width,part.height).setAlpha(1).setVisible(true)
   }
  }
  for(;slot<this.background.length;slot++)this.background[slot].setVisible(false)
  const from=this.eras[transition?.from??this.era].road,to=this.eras[transition?.to??this.era].road
  const road:[number,number]=[from[0]+(to[0]-from[0])*mix,from[1]+(to[1]-from[1])*mix]
  this.game.canvas.dataset.era=String(era+1)
  return road
 }
 private actor(p:RacerView){
  let a=this.actors.get(p.id);if(a)return a
  const pooled=this.actorPool.pop();if(pooled){pooled.fxSeq=undefined;pooled.beat=-1;this.actors.set(p.id,pooled);return pooled}
  const body=this.add.image(0,0,'native',`${p.color}/idle/0`).setOrigin(.5,.75)
  a={body,shadow:this.add.image(0,0,'shadow').setDisplaySize(60,13),head:this.add.image(0,0,'cosmetics','brass/idle/0').setOrigin(.5,.75),scarf:this.add.image(0,0,'cosmetics','red/idle/0').setOrigin(.5,.75),marker:this.add.image(0,0,'marker').setDisplaySize(18,21).setOrigin(.5,1),name:this.add.text(0,0,'',{fontFamily:'Public UI, sans-serif',fontSize:'12px',color:'#fff3d1',backgroundColor:'#14392d',padding:{x:6,y:3},resolution:Math.min(window.devicePixelRatio||1,2)}).setOrigin(.5,1),gain:this.add.text(0,0,'',{fontFamily:'Public UI, sans-serif',fontSize:'19px',fontStyle:'bold',color:'#f6d27c',stroke:'#183627',strokeThickness:3}).setOrigin(.5,1),beat:-1}
  this.actors.set(p.id,a);return a
 }
 private drawActor(p:RacerView,x:number,y:number,pose:string,frame:number,z:number,size:number,host:boolean,me:boolean,now:number,delta=0,changedAt=-Infinity,showFX=true){
  const a=this.actor(p),key=`${p.color}/${pose}/${frame}`
  a.body.setVisible(true).setFrame(key,false,false).setPosition(x,y-z).setScale(size).setDepth(y)
  a.shadow.setVisible(true).setPosition(x,y+2).setDepth(y-.4).setAlpha(z? .5: .9).setDisplaySize(23*size,4.5*size)
  const wardrobe=`${p.cosmetics?.glasses}/${p.cosmetics?.scarf}/${p.cosmetics?.outfit}`
  if(a.wardrobe!==wardrobe){a.wardrobe=wardrobe;a.items=cosmeticItems(p.cosmetics)}
  const items=a.items!
  for(const [index,sprite]of [a.scarf,a.head].entries()){const item=items[index];sprite.setVisible(!!item);if(item)sprite.setTexture(newApparel(item)?'apparel':'cosmetics',`${item}/${pose}/${frame}`).setPosition(x,y-z).setScale(size).setDepth(y+.1+index*.01)}
  a.marker.setVisible(me).setPosition(x,y-z-30*size-8).setDepth(8000)
  a.name.setVisible(host).setText(p.name.length>20?p.name.slice(0,19)+'…':p.name).setPosition(x,y-z-31*size-8).setDepth(8001)
  const score=floatingScore(now,changedAt,delta),color=score.color
  // Text.setColor always rasterizes/uploads its canvas, even if unchanged/hidden.
  if(a.gain.style.color!==color)a.gain.setColor(color)
  a.gain.setVisible(showFX&&score.visible).setText(score.text).setPosition(x,y-z-36*size-score.rise).setAlpha(score.alpha).setDepth(8100)
  return a
 }
 private puff(x:number,y:number,size:number,life:number,at:number,screen=false){const p=this.dust.find(p=>p.life===0);if(p)Object.assign(p,{x,y,size,life,at,screen})}
 private particles(now:number,delta:number){for(const p of this.dust){if(!p.life)continue;const t=(now-p.at)/p.life;if(t<0)continue;if(t>=1){p.life=0;p.image.setVisible(false);continue}p.image.setVisible(true);p.image.setTexture(`painted-dust-${Math.min(5,Math.floor(t*6))}`);p.image.setPosition(p.x+(p.screen?t*1800:-t*14),p.y).setDisplaySize(p.size,p.size*.56).setAlpha(Math.sin(t*Math.PI)*(p.screen?.23:.28));if(p.screen)p.image.setDepth(6000);else p.image.setDepth(p.y+.2)}void delta}
 update(clock:number,delta:number){
  if(this.failed)return
  const input=this.read(),w=this.scale.width,h=this.scale.height,reduced=input.reduced
  if(this.mode==='field'){
   const t=clock/1000;this.focusArt[0].setPosition(w-23,h/2+(reduced?0:Math.sin(t*2.4)*1.5)).setRotation(reduced?0:Math.sin(t*1.8)*.07)
   this.focusArt.slice(1).forEach((spark,i)=>{const p=reduced?i/8:(t*.27+i/8)%1;spark.setPosition(12+p*Math.max(0,w-60),h-5-Math.sin(p*Math.PI)*2).setAlpha(reduced?.8:.25+Math.sin(p*Math.PI)*.75).setRotation(reduced?0:t+i)})
   return
  }
  if(this.mode==='portrait'){
   if(input.portrait){const pose=reduced?'idle':Math.floor(clock/2600)%2?'walk_run':'idle',frame=reduced?0:Math.floor(clock/150)%4;this.drawActor(input.portrait,w*.5,h*.74,pose,frame,0,Math.min(6,w/64),false,false,clock)}return
  }
  if(this.mode==='landing'){
   this.background[0].setDisplaySize(w,h)
   const running=!input.landingPaused&&!reduced;if(running)this.ambientTime+=Math.min(delta,80)
   for(let i=0;i<7;i++){const color=(['red','orange','blue','purple','aqua','yellow','green'] as const)[i],p={id:String(i),color,name:''} as RacerView,x=(this.ambientTime*.048+(i+.5)*(w+200)/7)%(w+200)-100
    const actor=this.drawActor(p,x,h*.86,running?'walk_run':'idle',running?Math.floor(this.ambientTime/165+i)%4:0,0,w<600?1.45:2.5,false,false,clock),beat=Math.floor(this.ambientTime/900)
    if(running&&actor.beat!==beat){actor.beat=beat;this.puff(x-15,h*.86+3,24,550,clock)}
   }this.particles(clock,delta);return
  }
  const s=input.snapshot;if(!s?.experience)return
  const raceNow=presentationTime(s,input.now)
  // Browsers suspend Phaser while hidden. Resume from one coherent snapshot,
  // instead of playing the entire hidden interval through old camera/motion state.
  if(this.lastRaceNow!==undefined&&raceNow-this.lastRaceNow>1500){
   this.renderClock=new RenderClock();this.motion=new ScoreMotion();this.hostCamera=new HostCamera()
   for(const p of s.players){const actor=this.actors.get(p.id);if(actor){actor.fxSeq=p.scoreEvents?.at(-1)?.seq||0;actor.hit=undefined}this.raceEffects?.hide(p.id)}
   for(const puff of this.dust){puff.life=0;puff.image.setVisible(false)}
   if(!reduced)this.cameras?.main.fadeIn(250,0,0,0)
  }
  this.lastRaceNow=raceNow
  const elapsed=this.renderClock.update(s,raceNow,delta),active=s.phase==='racing'&&!s.experience.paused,zoom=w<600?.66:w<900?.85:1
  this.motion.update(s.players,elapsed,input.host?s.players[0]?.id:s.me?.id,w,zoom,reduced)
  if(input.host){const framed=this.hostCamera.update([...this.motion.actors.values()].map(a=>a.worldX),w,zoom,delta,active,reduced);if(framed!==undefined)this.motion.camera=framed}
  const road=this.scenery(Math.min(PAINTINGS-1,EXPERIENCE_RULES.eraCount-1,Math.floor(elapsed/EXPERIENCE_RULES.eraMs)),this.motion.camera,zoom,clock,reduced,elapsed,input.host)
  const keep=this.keep,crowded=s.players.length>7
  keep.clear()
  this.involved.clear()
  for(const n of s.experience.notices||[])if(elapsed-n.at<3900){this.involved.add(n.actorId);if(n.counterpartId)this.involved.add(n.counterpartId)}
  // Release off-camera actors before acquiring their pooled display objects.
  for(const [id,a]of this.actors){const runner=this.motion.actors.get(id),x=runner?(runner.worldX-this.motion.camera)*zoom:-Infinity
   if(x < -160 || x > w+160){for(const object of [a.body,a.shadow,a.head,a.scarf,a.marker,a.name,a.gain])object.setVisible(false);this.actors.delete(id);this.actorPool.push(a);this.raceEffects?.hide(id)}
  }
  this.raceEffects?.begin(elapsed,w,h,reduced,road,this.motion.camera*zoom)
  for(const p of s.players){const runner=this.motion.actors.get(p.id)!;const x=(runner.worldX-this.motion.camera)*zoom,size=crowded?2:(w<600?2:3)
   const y=roadGroundY(h,road,runner.groundY,size)
   if(x < -160 || x > w+160)continue
   const me=p.id===s.me?.id&&!input.host,label=p.rank<=5,showFX=true
   const pose=active?runner.pose:'idle',frame=active?runner.frame:0,z=active?runner.z:0
   const a=this.drawActor(p,x,y,pose,frame,z*zoom,size,label,me,elapsed,runner.delta,runner.changedAt,showFX);keep.add(p.id)
   this.raceEffects?.follow(p.id,x,y,size)
   const events=p.scoreEvents||[],latest=events.at(-1)?.seq||0
   for(const event of events)if((a.fxSeq===undefined?elapsed-event.at<=1500:event.seq>a.fxSeq)&&showFX&&event.fx){this.raceEffects?.trigger(`${p.id}:${event.seq}`,event.fx,elapsed,x,y,event.delta,p.id)}
   a.fxSeq=latest
   if(p.shield>0){
    // The authored neck socket tracks the body across all native poses/frames.
    const socket=this.registration[`${pose}/${frame}`]?.neck??this.registration['idle/0']?.neck??[32,42]
    this.raceEffects?.shield(a.body.x+(socket[0]-a.body.displayOriginX)*a.body.scaleX,a.body.y+(socket[1]-a.body.displayOriginY)*a.body.scaleY,size,elapsed,reduced)
   }
   if(showFX&&!reduced&&active){
    // A score dash kicks up a puff every stride; cruising only every other stride.
    const dashing=!!runner.segment&&runner.velocity>30,beat=Math.floor(runner.gait/(dashing?1:2))*(dashing?1:2)
    if(beat!==a.beat&&!runner.damage){a.beat=beat;this.puff(x-9*size,y,dashing?18*size:28,dashing?480:580,clock)}
    // Knockout lands with one burst of dust at the impact point.
    if(runner.damage&&runner.pose==='knockout'&&a.hit!==runner.damage.at){a.hit=runner.damage.at;for(const dx of [-12,2,16])this.puff(x+dx*size/2,y+2,22*size,650,clock)}
   }
   if(p.id===s.me?.id)Object.assign(this.game.canvas.dataset,{pose,frame:String(frame),score:String(p.points),bodyScale:String(size),worldX:String(runner.worldX),offset:String(runner.offset),jumpHeight:String(z),damage:String(!!runner.damage)})
  }
  for(const [id,a]of this.actors)if(!keep.has(id)){for(const object of [a.body,a.shadow,a.head,a.scarf,a.marker,a.name,a.gain])object.setVisible(false);this.actors.delete(id);this.actorPool.push(a)}
  this.raceEffects?.end()
  this.particles(clock,delta)
 }

}
export function createExperienceGame(parent:HTMLElement,kind:Mode,read:()=>SceneInput,hooks:Hooks){
 const transparent=kind==='portrait'||kind==='field'
 return new Phaser.Game({type:Phaser.AUTO,parent,banner:false,title:'Quiz Duck Race',backgroundColor:transparent?'rgba(0,0,0,0)':'#a6cbd1',transparent,antialias:true,roundPixels:false,scale:{mode:Phaser.Scale.RESIZE,width:Math.max(1,parent.clientWidth),height:Math.max(1,parent.clientHeight),expandParent:false},fps:{target:60,smoothStep:true},audio:{noAudio:true},autoFocus:false,disableContextMenu:true,input:{keyboard:false},scene:new ExperienceScene(kind,read,hooks)})
}
