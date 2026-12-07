/**
 * Living painting filter, ported from the approved design reference
 * (design-preview/duck-race-host-v1/living-fx.js FS). Motion map: R water, G flag (unused: stages-v2 maps keep G at 0), B sky.
 * `phone` keeps flags only (no sky drift or foliage sway); `on` 0 shows the painting still.
 * Phaser's quad gives outTexCoord with v=1 at the top, matching how it uploads textures, so
 * sampling uses it as is; painting rows (P.y, from the top) use 1-v.
 */
export const LIVING_FS=`precision highp float;
varying vec2 outTexCoord;
uniform sampler2D img,map,pimg,pmap;uniform float t,on,pw,phone,alpha;uniform vec2 px;
vec4 IMG(vec2 u){return u.x<0.&&pw>0.?texture2D(pimg,vec2(1.+u.x*pw,u.y)):texture2D(img,u);}
vec4 MAP(vec2 u){return u.x<0.&&pw>0.?texture2D(pmap,vec2(1.+u.x*pw,u.y)):texture2D(map,u);}
float wave(float x){return sin(x)*.6+sin(x*2.3+1.7)*.3+sin(x*4.1+.4)*.1;}
void main(){
 vec2 uv=outTexCoord;
 vec4 m=texture2D(map,uv)*on; float water=m.r, flag=m.g, sky=m.b*(1.-smoothstep(.05,.3,flag))*(1.-phone);
 vec2 P=vec2(uv.x,1.-uv.y)/px; vec2 off=vec2(0.);
 float gust=.5+.5*sin(t*.35-P.x*.0015)*sin(t*.13+P.x*.0007);
 vec4 c0=texture2D(img,uv); float green=smoothstep(.03,.12,c0.g-c0.b)*smoothstep(-.07,.01,c0.g-c0.r)*(1.-sky)*(1.-water)*(1.-flag)*step(P.y,572.)*on*(1.-phone);
 off.x+=green*gust*(3.4*wave(t*1.9+P.x*.021+P.y*.013)+1.2);
 off.y+=green*gust*.8*wave(t*2.3+P.x*.03);
 float fw=t*9.-P.x*.11; off.y+=flag*(8.*wave(fw)); off.x+=flag*(3.*wave(fw+1.3));
 float ph=fract(t*.036),ph2=fract(t*.036+.5),wgt=abs(ph*2.-1.);
 vec2 s1=vec2(-ph*140.+4.*wave(P.y*.02+t*.2),0.),s2=vec2(-ph2*140.+4.*wave(P.y*.02+t*.2+2.),0.);
 vec4 base=IMG(uv+off*px);
 vec2 u1=uv+s1*px,u2=uv+s2*px; float k1=smoothstep(.85,1.,MAP(u1).b),k2=smoothstep(.85,1.,MAP(u2).b);
 vec4 a1=mix(base,IMG(u1),k1),a2=mix(base,IMG(u2),k2);
 vec4 c=mix(base,mix(a1,a2,wgt),sky*smoothstep(.85,1.,m.b));
 c.rgb*=1.+flag*.3*cos(fw);
 gl_FragColor=vec4(c.rgb*alpha,alpha);}`
