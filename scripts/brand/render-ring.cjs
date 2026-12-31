/* Renders the ring in stone, iron and copper, and encodes the files that go in
   public/brand/. A small path tracer in a WebGL2 shader, run in Chromium on the
   GPU (Metal, so on a Mac). OX, OY and RI are the numbers in lib/brand/ring.ts
   divided by 100, so every version of the ring lines up.

     node scripts/brand/render-ring.cjs /path/to/an/empty/folder

   1600 px at 900 samples takes about a minute on an M1 Pro. It has no random
   seed: the same Mac gave byte-identical files twice. sharp comes with Next.
   app/og/ring.png is
   stone.png at 560 px. */
const { chromium } = require('@playwright/test');
const sharp = require('sharp');
const fs = require('fs');
const FS=`#version 300 es
precision highp float; precision highp int;
uniform sampler2D prev; uniform int frame; uniform float N; uniform int mat; out vec4 o;
uint st; float rnd(){st=st*747796405u+2891336453u;uint w=((st>>((st>>28u)+4u))^st)*277803737u;w=(w>>22u)^w;return float(w)/4294967295.0;}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
const vec3 C=vec3(OX,OY,0.); const float RI=RIN;
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float map(vec3 p){float d=smax(length(p)-1.,RI-length(p-C),.035);return smax(d,p.z,.045);}
vec3 nor(vec3 p){vec2 e=vec2(.0006,-.0006);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float march(vec3 ro,vec3 rd){float t=.002;for(int i=0;i<110;i++){float d=map(ro+rd*t);if(d<.0004)return t;t+=d;if(t>7.)break;}return -1.;}
float box(vec3 d,vec3 c,vec2 s,float soft){vec3 w=normalize(c),u=normalize(cross(vec3(0,1,0),w)),v=cross(w,u);float k=dot(d,w);if(k<=0.)return 0.;vec2 q=vec2(dot(d,u),dot(d,v))/k;vec2 e=smoothstep(s+soft,s-soft,abs(q));return e.x*e.y;}
vec3 env(vec3 d){vec3 c=vec3(0);
 if(mat==0){c+=vec3(1.,.92,.82)*17.*box(d,vec3(-1.35,1.0,.40),vec2(.34,.34),.10);c+=vec3(.95,.66,.42)*.42*box(d,vec3(1.5,-.7,.25),vec2(.25,1.),.25);c+=vec3(.020,.016,.013);}
 if(mat==1){c+=vec3(1.,.90,.80)*9.*box(d,vec3(-1.1,1.25,.55),vec2(.30,.5),.1);c+=vec3(.62,.03,.05)*(.05+.55*smoothstep(.55,-.2,d.z));c+=vec3(1.,.42,.25)*1.5*box(d,vec3(1.5,-.8,.35),vec2(.14,1.1),.08);c+=vec3(.5,.42,.38)*.35*box(d,vec3(-.35,.75,1.),vec2(.5,.35),.35);}
 if(mat==2){c+=vec3(1.,.86,.72)*7.5*box(d,vec3(-1.0,.25,.8),vec2(.10,1.7),.05);c+=vec3(1.,.62,.40)*3.4*box(d,vec3(1.25,.1,.7),vec2(.20,1.6),.18);c+=vec3(1.,.80,.62)*5.*box(d,vec3(.1,1.5,.75),vec2(.9,.14),.10);c+=vec3(1.,.72,.52)*.75*box(d,vec3(-.32,.42,1.),vec2(.34,.5),.38);c+=vec3(.022,.012,.008);}
 return c;}
void onb(vec3 n,out vec3 t,out vec3 b){t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0)));b=cross(n,t);}
void surf(vec3 p,inout vec3 n,out vec3 alb,out vec3 f0,out float r){
 float face=smoothstep(.6,.98,n.z);
 if(mat==0){float v=fbm(p*vec3(3.2,9.,3.2)+fbm(p*2.6)*2.2);float pit=smoothstep(.70,.80,fbm(p*19.+3.));
  alb=mix(vec3(.80,.72,.62),vec3(.60,.50,.40),smoothstep(.35,.7,v)*.6);alb=mix(alb,vec3(.36,.28,.21),pit*.65);
  float rim=smoothstep(.945,.955,length(p));float outer=smoothstep(.985,.995,length(p));alb=mix(alb,vec3(.10,.062,.038)*(.7+.8*fbm(p*vec3(34.,8.,34.))),max(rim,outer));
  vec3 g=vec3(fbm(p*26.),fbm(p*26.+9.),fbm(p*26.+17.))-.5;n=normalize(n+g*.17);f0=vec3(.035);r=.62;}
 else if(mat==1){vec3 g=vec3(fbm(p*15.),fbm(p*15.+9.),fbm(p*15.+17.))-.48;vec3 g2=vec3(ns(p*70.),ns(p*70.+3.),ns(p*70.+8.))-.5;n=normalize(n+g*.50+g2*.12);
  alb=vec3(.012);float w=fbm(p*5.);f0=mix(vec3(.21,.20,.20),vec3(.15,.085,.06),smoothstep(.5,.72,w));r=mix(.34,.55,fbm(p*8.));}
 else {float br=ns(vec3(normalize(p.xy)*1.3+4.,length(p.xy)*170.));n=normalize(n+vec3(p.x,p.y,0.)*(br-.5)*.50*face);alb=vec3(0);f0=vec3(.95,.56,.37);r=mix(.17,.26,face);}
}
void main(){ivec2 px=ivec2(gl_FragCoord.xy);st=uint(px.x)*1973u+uint(px.y)*9277u+uint(frame)*26699u+1u;for(int i=0;i<3;i++)rnd();
 vec2 uv=((gl_FragCoord.xy+vec2(rnd(),rnd())-.5)/N*2.-1.)*1.06;vec3 ro=vec3(uv,2.),rd=vec3(0,0,-1);vec3 L=vec3(0),T=vec3(1);float a=0.;
 for(int b=0;b<4;b++){float t=march(ro,rd);if(t<0.){if(b>0)L+=T*min(env(rd),vec3(12.));break;}if(b==0)a=1.;
  vec3 p=ro+rd*t,n=nor(p),gn=n,alb,f0;float r;surf(p,n,alb,f0,r);if(dot(n,-rd)<.02)n=gn;
  float vF=pow(1.-max(dot(n,-rd),0.),5.);vec3 F=f0+(1.-f0)*vF*(1.-r*.6);float ps=clamp(max(F.x,max(F.y,F.z))/(max(F.x,max(F.y,F.z))+max(alb.x,.0001)),.08,.98);
  vec3 tt,bb;
  if(rnd()<ps){float al=r*r,u1=rnd(),u2=rnd()*6.2831853;float ct=sqrt((1.-u1)/(1.+(al*al-1.)*u1)),s=sqrt(1.-ct*ct);onb(n,tt,bb);vec3 h=normalize(tt*cos(u2)*s+bb*sin(u2)*s+n*ct);vec3 d=reflect(rd,h);if(dot(d,gn)<=0.)break;T*=F/ps;rd=d;}
  else{float u1=rnd(),u2=rnd()*6.2831853,s=sqrt(u1);onb(n,tt,bb);rd=normalize(tt*cos(u2)*s+bb*sin(u2)*s+n*sqrt(1.-u1));if(dot(rd,gn)<=0.)break;T*=alb/(1.-ps);}
  ro=p+gn*.0025;}
 if(any(isnan(L)))L=vec3(0);vec4 c=vec4(min(L,vec3(14.)),a);o=frame==0?c:texelFetch(prev,px,0)+c;}`;
const SH=`#version 300 es
precision highp float;uniform sampler2D t;uniform float n;uniform float ex;out vec4 o;
void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n;vec3 x=c.a>0.?c.rgb/c.a:vec3(0);x*=ex;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));o=vec4(x*c.a,c.a);}`;
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
(async()=>{const OUT=process.argv[2],N=+(process.argv[3]||1600),SPP=+(process.argv[4]||900),OX='.13',OY='.03',RI='.66';
if(!OUT)throw new Error('usage: node scripts/brand/render-ring.cjs <empty folder> [pixels] [samples]');
const b=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage();
const fsrc=FS.replace('OX',OX).replace('OY',OY).replace('RIN',RI);
for(const [m,name,ex] of [[0,'stone',1.05],[1,'iron',1.5],[2,'copper',1.0]]){const t0=Date.now();
const url=await p.evaluate(async({fsrc,SH,VS,N,SPP,m,ex})=>{const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)return'no webgl2';if(!g.getExtension('EXT_color_buffer_float'))return'no float';
const mk=(f)=>{const P=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]]){const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(q));g.attachShader(P,q)}g.linkProgram(P);return P};
const A=mk(fsrc),B=mk(SH);const T=[0,1].map(()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,N,N);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}});
g.bindVertexArray(g.createVertexArray());g.viewport(0,0,N,N);g.useProgram(A);const u=n=>g.getUniformLocation(A,n);g.uniform1f(u('N'),N);g.uniform1i(u('mat'),m);
for(let i=0;i<SPP;i++){g.bindFramebuffer(g.FRAMEBUFFER,T[i&1].f);g.bindTexture(g.TEXTURE_2D,T[1-(i&1)].t);g.uniform1i(u('frame'),i);g.drawArrays(g.TRIANGLES,0,3);if(i%4==3){g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,new Float32Array(4));await new Promise(r=>setTimeout(r))}}
g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(B);g.bindTexture(g.TEXTURE_2D,T[(SPP-1)&1].t);g.uniform1f(g.getUniformLocation(B,'n'),SPP);g.uniform1f(g.getUniformLocation(B,'ex'),ex);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3);return cv.toDataURL('image/png')},{fsrc,SH,VS,N,SPP,m,ex});
if(!url.startsWith('data:'))throw new Error(url);fs.writeFileSync(`${OUT}/${name}.png`,Buffer.from(url.split(',')[1],'base64'));console.log(name,Date.now()-t0,'ms')}
for(const name of ['stone','iron','copper'])for(const w of [1400,760]){const i=sharp(`${OUT}/${name}.png`).resize(w,w);
await i.clone().webp({quality:84,alphaQuality:95,effort:6}).toFile(`${OUT}/ring-${name}-${w}.webp`);await i.clone().avif({quality:58,effort:6}).toFile(`${OUT}/ring-${name}-${w}.avif`)}
await b.close()})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1)});
