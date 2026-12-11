import Phaser from 'phaser'
import { LIVING_FS } from './long-painting-shader'

/**
 * Approved looping racecourse (APPROVALS 2026-12-09). Presentation only: it reads the
 * camera, never game state. Tiles stream by camera (visible ±1), the old periodic painting stays
 * underneath until the needed tiles are ready. Tile copies wrap across the periodic seam.
 */
const ROOT='/assets/duck-race/track-v1/'
export const LONG_PREFIX='long-'
type Meta={width:number;height:number;tiles:number[];roadTop:number;road:{file:string;width:number;top:number};parallax?:number}
type Piece={shader?:Phaser.GameObjects.Shader;image?:Phaser.GameObjects.Image;u:{px:[number,number];pw:number;alpha:number}}
type Layer={root:Phaser.GameObjects.Container;pieces:Piece[];road?:Phaser.GameObjects.TileSprite}
export type StageScroll={p:number;cam:number;liveAt?:number}

/** Tile starts in the unbounded painting window, including copies across either loop edge. */
export function visibleTiles(p:number,viewWidth:number,meta:{width:number;tiles:number[]}) {
  const visible:{index:number;x:number}[]=[]
  if(viewWidth<=0)return visible
  for(let k=Math.floor(p/meta.width);k*meta.width<p+viewWidth;k++){
    let x=k*meta.width
    meta.tiles.forEach((w,index)=>{if(x<p+viewWidth&&x+w>p)visible.push({index,x});x+=w})
  }
  return visible
}
export function lateJoinStart(elapsed:number,cruiseSpeed:number,zoom:number,K:number,parallax:number,width:number) {
  return Math.max(0,elapsed)/1000*cruiseSpeed*zoom/K*parallax%width
}

export class LongPainting {
  private scene:Phaser.Scene
  private track?:Meta
  private requested=new Set<string>()
  private broken=new Set<string>()
  private layers:Layer[]
  private webgl:boolean
  private keep=new Set<string>()
  living={on:1,phone:0,t:0}
  constructor(scene:Phaser.Scene,containers:Phaser.GameObjects.Container[]) {
    this.scene=scene;this.webgl=scene.game.renderer.type===Phaser.WEBGL
    this.layers=containers.map(container=>{const root=scene.add.container(0,0);container.add(root);return {root,pieces:[]}})
    scene.load.on('filecomplete',(key:string)=>{if(key.startsWith(LONG_PREFIX))this.requested.delete(key)})
    scene.load.on('loaderror',(file:Phaser.Loader.File)=>{if(file.key.startsWith(LONG_PREFIX)){this.requested.delete(file.key);this.broken.add(file.key)}})
    this.request(`${LONG_PREFIX}track`,'json',ROOT+'track.json')
  }
  /** Track geometry in painting px, once its manifest is in. */
  meta(){
    if(!this.track&&this.scene.cache.json.exists(`${LONG_PREFIX}track`))this.track=this.scene.cache.json.get(`${LONG_PREFIX}track`)
    return this.track
  }
  private request(key:string,kind:'json'|'image',url:string) {
    if(this.requested.has(key)||this.broken.has(key)||(kind==='json'?this.scene.cache.json.exists(key):this.scene.textures.exists(key)))return
    this.requested.add(key)
    if(kind==='json')this.scene.load.json(key,url);else this.scene.load.image(key,url)
    if(!this.scene.load.isLoading())this.scene.load.start()
  }
  private ready(key:string){return this.scene.textures.exists(key)}
  private keys(i:number,half:boolean){return {tile:`${LONG_PREFIX}${i}${half?'-h':''}`,map:`${LONG_PREFIX}${i}-m`}}
  private want(i:number,half:boolean) {
    const k=this.keys(i,half),base=`${ROOT}track-${i}`
    this.request(k.tile,'image',`${base}${half?'-half':''}.webp`);if(this.webgl)this.request(k.map,'image',`${base}-motion.png`)
    this.keep.add(k.tile);this.keep.add(k.map)
    return this.ready(k.tile)&&(!this.webgl||this.ready(k.map))
  }
  private wantRoad() {
    const meta=this.meta()!,key=`${LONG_PREFIX}road`
    this.request(key,'image',ROOT+meta.road.file);this.keep.add(key);return this.ready(key)
  }
  /**
   * Draws the looping track into layer l at painting offset p (painting px). Returns the painting's
   * opacity (0 = not ready, the caller keeps the old painting visible underneath).
   */
  draw(l:number,scroll:StageScroll,road:number,width:number,height:number,now:number,half:boolean,instant:boolean) {
    const layer=this.layers[l],meta=this.meta()
    let used=0
    if(meta){
      const K=height/meta.height,left=((scroll.p%meta.width)+meta.width)%meta.width,visible=visibleTiles(left,width/K,meta)
      let ready=this.wantRoad()
      const needed=new Set<number>()
      for(const {index:i}of visible)for(const j of [i-1,i,i+1])needed.add((j+meta.tiles.length)%meta.tiles.length)
      for(const i of needed){const ok=this.want(i,half);if(visible.some(v=>v.index===i))ready&&=ok}
      if(ready&&scroll.liveAt===undefined)scroll.liveAt=instant?-Infinity:now
      const alpha=scroll.liveAt===undefined?0:Math.min(1,(now-scroll.liveAt)/400)
      if(alpha>0){
        for(const {index:i,x:start}of visible){
          const k=this.keys(i,half),previous=(i+meta.tiles.length-1)%meta.tiles.length,pk=this.keys(previous,half),prev=this.ready(pk.tile)&&this.ready(pk.map)?pk:undefined
          const piece=this.piece(layer,used++),x=(start-left)*K,w=meta.tiles[i]*K
          piece.u.px=[1/meta.tiles[i],1/meta.height];piece.u.pw=prev?meta.tiles[i]/meta.tiles[previous]:0;piece.u.alpha=alpha
          if(piece.shader){piece.shader.setTextures([k.tile,k.map,(prev??k).tile,(prev??k).map]);piece.shader.setPosition(x,0).setSize(w,height).setVisible(true)}
          else piece.image!.setTexture(k.tile).setPosition(x,0).setDisplaySize(w,height).setAlpha(alpha).setVisible(true)
        }
        const key=`${LONG_PREFIX}road`,top=meta.road.top*K
        if(!layer.road){layer.road=this.scene.add.tileSprite(0,0,1,1,key).setOrigin(0);layer.root.add(layer.road)}
        layer.road.setTexture(key).setPosition(0,top).setSize(width,height-top).setTileScale(K,K).setAlpha(alpha).setVisible(true)
        layer.road.tilePositionX=road/K%meta.road.width;layer.root.bringToTop(layer.road)
      }
      if(alpha<=0&&layer.road)layer.road.setVisible(false)
      for(let i=used;i<layer.pieces.length;i++)this.hide(layer.pieces[i])
      layer.root.parentContainer?.bringToTop(layer.root)
      return alpha
    }
    for(const piece of layer.pieces)this.hide(piece);layer.road?.setVisible(false)
    return 0
  }
  private hide(piece:Piece){if(piece.shader){piece.shader.setVisible(false);piece.shader.setTextures([])}piece.image?.setVisible(false)}
  private piece(layer:Layer,index:number):Piece {
    let piece=layer.pieces[index]
    if(piece)return piece
    const u={px:[1,1] as [number,number],pw:0,alpha:1},living=this.living
    if(this.webgl){
      const shader=new Phaser.GameObjects.Shader(this.scene,{name:'LongPaintingLiving',fragmentSource:LIVING_FS,setupUniforms:(set:(name:string,value:unknown)=>void)=>{
        set('img',0);set('map',1);set('pimg',2);set('pmap',3);set('px',u.px);set('pw',u.pw);set('t',living.t);set('on',living.on);set('phone',living.phone)
        set('alpha',u.alpha)
      }},0,0,1,1,['__DEFAULT','__DEFAULT','__DEFAULT','__DEFAULT']).setOrigin(0)
      piece={shader,u}
    } else piece={image:this.scene.add.image(0,0,'__DEFAULT').setOrigin(0),u}
    layer.root.add((piece.shader??piece.image)!);layer.pieces.push(piece)
    return piece
  }
  /** Free every long-painting texture not wanted this frame. Call once per frame after draw(). */
  prune() {
    for(const key of this.scene.textures.getTextureKeys())if(key.startsWith(LONG_PREFIX)&&!this.keep.has(key))this.scene.textures.remove(key)
    this.keep.clear()
  }
  destroy(){this.keep.clear();this.prune();for(const layer of this.layers)layer.root.destroy()}
}
