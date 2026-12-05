import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
function hash(x,y,z){const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
function noise3(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
  const L=(a,b,t)=>a+(b-a)*t;const c=(dx,dy,dz)=>hash(ix+dx,iy+dy,iz+dz);
  return L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),v),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),v),w)*2-1}
const fbm=(x,y,z)=>noise3(x,y,z)*.6+noise3(x*2.1,y*2.1,z*2.1)*.3+noise3(x*4.3,y*4.3,z*4.3)*.15;
function rnd(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646}}

function canvasTex(w,h,draw,rep=[1,1]){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function speckle(g,w,h,n,cols,rmax,r=Math.random){for(let i=0;i<n;i++){g.fillStyle=cols[(r()*cols.length)|0];g.globalAlpha=.15+r()*.4;g.beginPath();g.arc(r()*w,r()*h,.5+r()*rmax,0,Math.PI*2);g.fill()}g.globalAlpha=1}
const TEX={
  rock:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#6b6a62';g.fillRect(0,0,w,h);speckle(g,w,h,2600,['#3c3b36','#8a877b','#575a50','#9a9688','#2a2b28'],6);speckle(g,w,h,300,['#5d7a3a','#3e5a2a','#b06a7a'],4);
    g.strokeStyle='rgba(20,20,18,.5)';for(let i=0;i<14;i++){g.lineWidth=.5+Math.random()*1.5;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<6;k++){x+=(Math.random()-.5)*40;y+=(Math.random()-.5)*40;g.lineTo(x,y)}g.stroke()}},[2,1]),
  concrete:canvasTex(256,512,(g,w,h)=>{g.fillStyle='#7d7f7a';g.fillRect(0,0,w,h);speckle(g,w,h,3000,['#5d5f5a','#94968f','#6c6e66','#4a4c48'],5);
    for(let i=0;i<40;i++){const x=Math.random()*w,gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(30,40,35,.35)');gr.addColorStop(1,'rgba(30,40,35,0)');g.fillStyle=gr;g.fillRect(x,Math.random()*h*.5,2+Math.random()*6,h*.6)}
    g.fillStyle='rgba(12,16,18,.85)';for(let r=0;r<6;r++)for(let c=0;c<3;c++){if(Math.random()<.15)continue;g.fillRect(28+c*78,30+r*80,40,52)}},[1,1]),
  wood:canvasTex(256,64,(g,w,h)=>{g.fillStyle='#5b3d24';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.strokeStyle=`rgba(${20+Math.random()*40},${12+Math.random()*20},6,.5)`;g.lineWidth=.5+Math.random()*1.5;g.beginPath();const y=Math.random()*h;g.moveTo(0,y);for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*.05+i)*2);g.stroke()}
    speckle(g,w,h,500,['#2a1a0e','#7a5a3a','#3e5a2a','#a89a80'],3)},[1,1]),
  rust:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#6a3a22';g.fillRect(0,0,w,h);speckle(g,w,h,3500,['#8a4a26','#3a2014','#a8602e','#4a2a1a','#55605a'],5)},[3,1]),
  sprite:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),
};

const CAUS=`
float causF(vec2 p,float t){vec2 i=p;float c=1.0;float inten=.005;
 for(int n=0;n<4;n++){float tt=t*(1.0-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
  c+=1.0/length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
 c/=4.0;c=1.17-pow(c,1.4);return pow(abs(c),8.0);}`;

/* ---------- tileable noise + procedural PBR texture sets ---------- */
const fract=x=>x-Math.floor(x), sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}, mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const hash2=(i,j)=>fract(Math.sin(i*127.1+j*311.7)*43758.5453);
function vn(x,y,px,py){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const h=(i,j)=>hash2(((i%px)+px)%px,((j%py)+py)%py);const a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function tf(u,v,fx,fy,oct=5){let s=0,a=.5,n=0;for(let o=0;o<oct;o++){s+=a*vn(u*fx,v*fy,fx,fy);n+=a;a*=.5;fx*=2;fy*=2}return s/n}
function pbr(N,gen,{rep=[1,1],ns=4}={}){
  const Hh=new Float32Array(N*N),col=new Uint8ClampedArray(N*N*4),ro=new Uint8ClampedArray(N*N*4),nr=new Uint8ClampedArray(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=gen(x/N,y/N),i=y*N+x;Hh[i]=o.h;col.set([o.c[0],o.c[1],o.c[2],255],i*4);const r=o.r*255;ro.set([r,r,r,255],i*4)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,l=Hh[y*N+(x-1+N)%N],r=Hh[y*N+(x+1)%N],u=Hh[((y-1+N)%N)*N+x],d=Hh[((y+1)%N)*N+x];
    const nx=(l-r)*ns*N/64,ny=(d-u)*ns*N/64,L=Math.hypot(nx,ny,1);nr.set([(nx/L*.5+.5)*255,(ny/L*.5+.5)*255,(1/L*.5+.5)*255,255],i*4)}
  const mk=(data,srgb)=>{const c=document.createElement('canvas');c.width=c.height=N;c.getContext('2d').putImageData(new ImageData(data,N,N),0,0);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  return {map:mk(col,true),normalMap:mk(nr),roughnessMap:mk(ro)}}
const PBR={
  rock:pbr(256,(u,v)=>{const n=tf(u,v,6,6,6),c2=tf(u+.31,v+.77,3,3,4),cr=Math.pow(1-Math.abs(tf(u+.5,v,4,4,4)*2-1),10),gr=tf(u,v,48,48,2),al=tf(u+.13,v+.27,5,5,3);
    let c=mixc([70,66,60],[156,150,136],n);c=c.map(x=>x*(1-cr*.65)*(.85+gr*.3));c=mixc(c,[176,92,112],sstep(.58,.68,c2)*.75);c=mixc(c,[64,92,40],sstep(.56,.66,al)*.6);
    return {h:n*.8-cr*.5+gr*.12,c,r:.82+.15*(1-n)}},{rep:[2,1],ns:5}),
  basalt:pbr(256,(u,v)=>{const n=tf(u,v,7,7,6),ves=Math.pow(tf(u,v,28,28,2),4),al=tf(u+.6,v+.2,4,4,4);
    let c=mixc([28,26,30],[78,72,80],n);c=c.map(x=>x*(1-ves*1.4));c=mixc(c,[150,70,92],sstep(.6,.7,al)*.6);return {h:n*.7-ves*.8,c,r:.7+.25*n}},{rep:[2,1],ns:6}),
  rust:pbr(256,(u,v)=>{const n=tf(u,v,8,8,6),fl=tf(u+.2,v+.9,5,5,5),pit=Math.pow(tf(u,v,40,40,2),3),st=tf(u*0+.5,v,1,10,3);
    let c=mixc([66,34,20],[150,76,34],n);c=mixc(c,[176,96,44],sstep(.55,.75,n)*.5);const paint=sstep(.56,.6,fl);c=mixc(c,[82,92,90],paint*.85);c=c.map(x=>x*(1-pit*.9));c=mixc(c,[40,26,18],st*.25);
    return {h:n*.45+paint*.3-pit*.5,c,r:paint?.5+.4*(1-paint):.9}},{rep:[3,1],ns:6}),
  wood:pbr(256,(u,v)=>{const g=tf(u,v,2,36,5),rot=tf(u+.41,v+.13,4,4,4),fine=tf(u,v,64,8,2),al=tf(u+.7,v+.3,3,3,3),ring=Math.sin((v*36+g*6)*Math.PI)*.5+.5;
    let c=mixc([52,34,22],[104,74,48],g*.7+ring*.3);c=mixc(c,[34,26,20],sstep(.4,.25,rot)*.8);c=mixc(c,[58,76,42],sstep(.6,.72,al)*.55);c=c.map(x=>x*(.85+fine*.3));
    return {h:g*.5+ring*.15+fine*.15-sstep(.4,.25,rot)*.4,c,r:.88+.1*fine}},{rep:[1,1],ns:5}),
  conc:pbr(256,(u,v)=>{const n=tf(u,v,6,6,5),agg=tf(u,v,40,40,2),st=tf(u,v*.3+.1,6,2,3);
    let c=mixc([96,100,98],[150,152,146],n);c=mixc(c,[176,170,156],sstep(.62,.7,agg)*.6);c=mixc(c,[48,62,52],sstep(.55,.7,st)*.5);return {h:n*.4+sstep(.62,.7,agg)*.3,c,r:.9}},{rep:[3,1],ns:4}),
};
const SPINE=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d');const gr=g.createLinearGradient(0,128,0,0);
  gr.addColorStop(0,'#1a0f1c');gr.addColorStop(.55,'#3a2440');gr.addColorStop(.85,'#7a6080');gr.addColorStop(1,'#c4b4c4');g.fillStyle=gr;g.fillRect(0,0,4,128);
  g.fillStyle='rgba(0,0,0,.35)';for(let y=10;y<110;y+=14)g.fillRect(0,y,4,5);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const TENT=(()=>{const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d');const gr=g.createLinearGradient(0,64,0,0);
  gr.addColorStop(0,'#6a8050');gr.addColorStop(.6,'#c88aa0');gr.addColorStop(1,'#ffd6e8');g.fillStyle=gr;g.fillRect(0,0,4,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const CANAL=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,128);
  g.strokeStyle='rgba(255,200,240,.9)';for(let i=0;i<32;i++){const x=i*16+8;g.lineWidth=i%2?1:2;g.beginPath();g.moveTo(x,0);for(let y=0;y<=128;y+=8)g.lineTo(x+Math.sin(y*.15+i)*(i%2?3:1),y);g.stroke()}
  g.lineWidth=3;g.beginPath();g.moveTo(0,8);g.lineTo(512,8);g.stroke();const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t})();
const STREAK=(()=>{const c=document.createElement('canvas');c.width=64;c.height=16;const g=c.getContext('2d');const gr=g.createRadialGradient(32,8,0,32,8,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.setTransform(1,0,0,.25,0,6);g.fillStyle=gr;g.fillRect(0,-24,64,64);return new THREE.CanvasTexture(c)})();
const FAN=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineCap='round';
  const br=(x,y,a,l,w,d)=>{if(d<0)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();br(x2,y2,a-.35+Math.random()*.2,l*.78,w*.75,d-1);br(x2,y2,a+.35-Math.random()*.2,l*.78,w*.75,d-1)};
  br(128,256,-Math.PI/2,60,6,7);g.lineWidth=.8;for(let i=0;i<500;i++){const x=Math.random()*256,y=Math.random()*220;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*14,y+(Math.random()-.5)*14);g.stroke()}
  return new THREE.CanvasTexture(c)})();
const vec3=(x,y,z)=>new THREE.Vector3(x,y,z), UP=new THREE.Vector3(0,1,0);
function barnacleGeo(){const pts=[[0,0],[.05,0],[.048,.012],[.036,.034],[.022,.05],[.016,.046],[.012,.02],[0,.018]].map(([a,b])=>new THREE.Vector2(a,b));const g=new THREE.LatheGeometry(pts,9);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i));const k=1+.12*Math.sin(a*6);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();return g}
function coralGeo(seed){const R=rnd(seed),gs=[];
  const grow=(p,dir,len,rad,dep)=>{const g=new THREE.CylinderGeometry(rad*.72,rad,len,7,2);g.translate(0,len/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,dir));g.translate(p.x,p.y,p.z);gs.push(g);
    const end=p.clone().addScaledVector(dir,len),s=new THREE.SphereGeometry(rad*.8,8,6);s.translate(end.x,end.y,end.z);gs.push(s);
    if(dep>0){const n=2+(R()<.35?1:0);for(let i=0;i<n;i++){const nd=dir.clone().add(vec3((R()-.5)*1.2,R()*.35,(R()-.5)*1.2)).normalize();grow(end,nd,len*(.72+R()*.2),rad*.74,dep-1)}}};
  grow(vec3(0,0,0),UP.clone(),.11,.032,4);const m=mergeGeometries(gs.map(g=>g.toNonIndexed()));
  const p=m.attributes.position,col=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y=p.getY(i),k=Math.min(1,y/.45);col.set([.75+k*.25,.42+k*.25,.38+k*.2],i*3)}m.setAttribute('color',new THREE.BufferAttribute(col,3));return m}
function brainGeo(r){const g=new THREE.SphereGeometry(r,96,48,0,Math.PI*2,0,Math.PI*.55),p=g.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const w=fbm(v.x*2.5,v.y*2.5,v.z*2.5)*6;const d=1+.07*Math.pow(Math.abs(Math.sin(w*3+v.x*14+v.z*9)),.6);p.setXYZ(i,v.x*r*d,v.y*r*d*.8,v.z*r*d)}g.computeVertexNormals();return g}
function starGeo(){const s=new THREE.Shape();for(let i=0;i<=10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.028:.085;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}
  const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:4});const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+hash(p.getX(i)*40,p.getY(i)*40,0)*.006);g.computeVertexNormals();return g}
function rockGeo(w,h,d,seed,taper=1){
  const g=new THREE.BoxGeometry(w,h,d,Math.max(24,w*16|0),8,14),p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=(h/2-y)/h,n=fbm(x*1.4+seed,y*1.4,z*1.4+seed),n2=fbm(x*5+seed,y*5,z*5);
    if(t>.01){const e=1-Math.pow(Math.abs(x)/(w/2),2);y-=t*h*1.6*e*taper;x*=1-t*.2}
    const amp=t>.01?1:.35;x+=(n*.1+n2*.025)*amp;z+=(n*.2+n2*.04);y+=(t>.01?n*.16+n2*.04:n*.035+n2*.012);p.setXYZ(i,x,y,z);
    const ao=Math.max(.35,1-t*.55-Math.max(0,-n)*.4);col.set([ao,ao,ao],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g}
function urchinBodyGeo(){const g=new THREE.SphereGeometry(1,72,44),p=g.attributes.position,v=new THREE.Vector3(),col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const lon=Math.atan2(v.z,v.x),lat=Math.acos(Math.max(-1,Math.min(1,v.y)));
    const amb=Math.pow(Math.abs(Math.cos(lon*2.5)),10),tub=Math.pow(.5+.5*Math.sin(lon*44)*Math.sin(lat*36),5);const d=1+.035*amb+.03*tub;
    v.multiplyScalar(d);p.setXYZ(i,v.x,v.y,v.z);const c=.12+.1*tub+.06*amb;col.set([c*1.1,c*.75,c*1.15],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g}
function ibeamGeo(len,seed){const bf=.52,d=.4,tf_=.045,tw=.032,r=.03,s=new THREE.Shape();
  s.moveTo(-bf/2,-d/2);s.lineTo(bf/2,-d/2);s.lineTo(bf/2,-d/2+tf_);s.lineTo(tw/2+r,-d/2+tf_);s.quadraticCurveTo(tw/2,-d/2+tf_,tw/2,-d/2+tf_+r);s.lineTo(tw/2,d/2-tf_-r);
  s.quadraticCurveTo(tw/2,d/2-tf_,tw/2+r,d/2-tf_);s.lineTo(bf/2,d/2-tf_);s.lineTo(bf/2,d/2);s.lineTo(-bf/2,d/2);s.lineTo(-bf/2,d/2-tf_);s.lineTo(-tw/2-r,d/2-tf_);
  s.quadraticCurveTo(-tw/2,d/2-tf_,-tw/2,d/2-tf_-r);s.lineTo(-tw/2,-d/2+tf_+r);s.quadraticCurveTo(-tw/2,-d/2+tf_,-tw/2-r,-d/2+tf_);s.lineTo(-bf/2,-d/2+tf_);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:len,steps:90,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:5});
  const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=z/len;
    const n=fbm(x*9+seed,y*9,z*3),pit=fbm(x*30,y*30,z*30);x+=n*.008+pit*.003;y+=n*.008+pit*.003-Math.sin(Math.PI*t)*.035;
    if(t>.965){z+=(hash(Math.round(x*60),Math.round(y*60),3)-.3)*.16;y-=(t-.965)*2.2}if(t<.02)z-=hash(Math.round(x*50),Math.round(y*50),7)*.07;p.setXYZ(i,x,y,z)}
  g.computeVertexNormals();g.rotateY(Math.PI/2);g.rotateX(Math.PI/2);g.rotateX(-Math.PI/2);return g}
