import Phaser from 'phaser'
import { sweepBase, sweepFront } from './stage-layout'

type Part={image:Phaser.GameObjects.Image;kind:'puff'|'wind'|'leaf';x:number;y:number;vx:number;vy:number;size:number;born:number;life:number;rot:number;spin:number;phase:number;flip:boolean}
const R=Math.random

/** Approved v3.10 transition only. Unrelated score-event FX stay in RaceEffects. */
export class StageSweep {
  private shape:Phaser.GameObjects.Graphics
  private filter?:Phaser.Filters.Mask
  private canvasMask?:Phaser.Display.Masks.GeometryMask
  private riders:{image:Phaser.GameObjects.Image;y:number;r:number;phase:number}[]=[]
  private parts:Part[]=[]
  private pool:Phaser.GameObjects.Image[]=[]
  private phases=[0,0,0]
  private at=0
  private last=0
  private puffBudget=0
  private windBudget=0
  private leaves=0
  private scene:Phaser.Scene
  private incoming:Phaser.GameObjects.Container
  constructor(scene:Phaser.Scene,incoming:Phaser.GameObjects.Container) {
    this.scene=scene;this.incoming=incoming
    // Unlisted Graphics is captured by the v4 Mask filter, never painted on screen.
    this.shape=new Phaser.GameObjects.Graphics(scene)
    if(scene.game.renderer.type===Phaser.WEBGL) {
      incoming.enableFilters()
      this.filter=incoming.filters!.external.addMask(this.shape,false,scene.cameras.main)
      this.filter.active=false
    } else this.canvasMask=this.shape.createGeometryMask()
    const texture=scene.textures.createCanvas('stage-mist',128,128)!
    const ctx=texture.context,gradient=ctx.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#f8f5ec');gradient.addColorStop(.42,'#f6f2e6f0')
    gradient.addColorStop(.68,'#f3efe2a8');gradient.addColorStop(1,'#f3efe200')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);texture.refresh()
    this.riders=Array.from({length:15},()=>({image:this.image('stage-mist'),y:0,r:0,phase:0}))
  }
  static preload(scene:Phaser.Scene) {
    for(const leaf of ['leaf-green','leaf-amber','ribbon'])scene.load.image(`stage-${leaf}`,`/assets/duck-race/wind-v1/${leaf}.webp`)
    // The existing six racefx-wind keys are preloaded by RaceEffects.
  }
  private image(key:string) {return this.scene.add.image(0,0,key).setDepth(10000).setScrollFactor(0).setVisible(false)}
  start(now:number) {
    this.stop();this.at=now;this.last=0;this.puffBudget=0;this.windBudget=0;this.leaves=0
    this.phases=[R(),R(),R()].map(v=>v*Math.PI*2)
    for(const [i,r] of this.riders.entries()){r.y=(i+.5)/15+(R()-.5)*.04;r.r=.13+R()*.07;r.phase=R()*6}
    if(this.filter)this.filter.active=true
    if(this.canvasMask)this.incoming.setMask(this.canvasMask)
  }
  private spawn(kind:Part['kind'],age:number,x:number,y:number,speed:number,h:number) {
    const image=this.pool.pop()??this.image('stage-mist')
    const p:Part={image,kind,x,y,vx:0,vy:0,size:0,born:age,life:0,rot:0,spin:0,phase:R()*6,flip:false}
    if(kind==='puff')Object.assign(p,{x:x-h*.05,vx:speed*(.45+R()*.35),vy:(R()-.5)*.05,size:h*(.08+R()*.07),life:600+R()*600})
    else if(kind==='wind')Object.assign(p,{x:x+(R()-.3)*h*.2,vx:speed*(1.05+R()*.35)+.1,vy:(R()-.5)*.04,size:h*(.3+R()*.25),rot:(R()-.5)*36,flip:R()<.5,life:700+R()*600,phase:R()})
    else {Object.assign(p,{vx:speed*(1.15+R()*.5)+.15,size:34+R()*30,rot:R()*360,spin:(R()-.5)*.9,life:2600});image.setTexture(`stage-${['leaf-green','leaf-amber','ribbon'][Math.floor(R()*(R()<.2?3:2))]}`)}
    image.setFlip(false,p.flip);this.parts.push(p)
  }
  update(now:number) {
    const age=Math.max(0,now-this.at),w=this.scene.scale.width,h=this.scene.scale.height
    if(age>=3900){this.stop();return false}
    const dt=Math.min(50,Math.max(0,age-this.last));this.last=age
    const b=sweepBase(age,w,h),a=h*.1,s=h*.05,front=(y:number)=>sweepFront(y,age,w,h,this.phases)
    const onScreen=b-a<w+h*.2
    // One screen-space mask for the entire incoming tiled panorama. No alpha cross-fade.
    this.shape.clear().fillStyle(0xffffff).beginPath().moveTo(0,0)
    for(let i=0;i<=28;i++){const y=i/28*h;this.shape.lineTo(Math.max(0,front(y)-s),y)}
    this.shape.lineTo(0,h).closePath().fillPath()
    for(const r of this.riders){
      const y=r.y*h,rr=r.r*h*(1+.12*Math.sin(age*.006+r.phase))
      r.image.setVisible(onScreen).setPosition(front(y)-s*.6+Math.sin(age*.004+r.phase)*h*.02,y+Math.sin(age*.003+r.phase)*h*.015).setDisplaySize(rr*2,rr*2).setAlpha(.95)
    }
    if(onScreen) {
      const speed=Math.max((sweepBase(age+16,w,h)-b)/16,(w+h*1.2)/2600*.35)
      for(this.puffBudget+=dt*.05;this.puffBudget>=1;this.puffBudget--){const y=R()*h;this.spawn('puff',age,front(y),y,speed,h)}
      for(this.windBudget+=dt*.016;this.windBudget>=1;this.windBudget--){const y=R()*h;this.spawn('wind',age,front(y),y,speed,h)}
      if(this.leaves<26&&R()<dt*.012){this.leaves++;const y=R()*h;this.spawn('leaf',age,front(y),y,speed,h)}
    }
    for(let i=this.parts.length-1;i>=0;i--) {
      const p=this.parts[i],t=(age-p.born)/p.life
      p.x+=p.vx*dt;p.y+=p.vy*dt
      if(t>=1||p.x-200>w){p.image.setVisible(false);this.pool.push(p.image);this.parts.splice(i,1);continue}
      const image=p.image.setVisible(true).setPosition(p.x,p.y)
      if(p.kind==='puff'){const rr=p.size*(1+t*1.3);image.setTexture('stage-mist').setDisplaySize(rr*2,rr*2).setAlpha(.85*(1-t)**1.4).setAngle(0)}
      else if(p.kind==='wind')image.setTexture(`racefx-wind-${Math.min(5,Math.floor((t*1.2+p.phase*.3)*6))}`).setDisplaySize(p.size,p.size*.8).setAlpha(Math.min(1,t*8,(1-t)*2.8)*.95).setAngle(p.rot)
      else image.setDisplaySize(p.size,p.size).setY(p.y+Math.sin((age-p.born)*.006+p.phase)*22).setAlpha(Math.min(1,t*10,(1-t)*4)).setAngle(p.rot+(age-p.born)*p.spin)
    }
    return true
  }
  stop() {
    if(this.filter)this.filter.active=false
    if(this.canvasMask)this.incoming.clearMask()
    for(const r of this.riders)r.image.setVisible(false)
    for(const p of this.parts){p.image.setVisible(false);this.pool.push(p.image)}
    this.parts=[]
  }
  destroy() {this.stop();this.canvasMask?.destroy();this.shape.destroy();for(const r of this.riders)r.image.destroy();for(const image of this.pool)image.destroy();this.pool=[]}
}
