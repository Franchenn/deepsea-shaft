/* ======================= GAME ======================= */
const Q=new URLSearchParams(location.search),DEMO=Q.has('demo'),SKIP=+(Q.get('skip')||0),GOD=Q.has('god');
const $=id=>document.getElementById(id);
const ZK=[
 {d:10,top:0x4fb8d8,bot:0x053650,fog:0x146485,fogD:.03,sun:3.4,sunC:0xfff0d0,hemi:1.5,rays:1,surface:1,caus:1,lamp:0,bio:0,bloom:.4,exp:.82},
 {d:60,top:0x1f6488,bot:0x02121f,fog:0x0b3550,fogD:.046,sun:.9,sunC:0x9fd0ff,hemi:.7,rays:.32,surface:.16,caus:.2,lamp:.8,bio:.35,bloom:.7,exp:1.0},
 {d:180,top:0x031522,bot:0x000204,fog:0x03101a,fogD:.05,sun:.05,sunC:0x3a6a9a,hemi:1.0,rays:0,surface:0,caus:0,lamp:1.3,bio:1,bloom:.95,exp:1.1}];
const CK=['top','bot','fog','sunC'],E={},_c1=new THREE.Color(),_c2=new THREE.Color();for(const k of CK)E[k]=new THREE.Color();
function envAt(d){let i=0;while(i<ZK.length-2&&d>ZK[i+1].d)i++;const a=ZK[i],b=ZK[i+1],t=Math.min(1,Math.max(0,(d-a.d)/(b.d-a.d)));
  for(const k in a){if(k==='d')continue;if(CK.includes(k))E[k].lerpColors(_c1.set(a[k]),_c2.set(b[k]),t);else E[k]=a[k]+(b[k]-a[k])*t}return E}

/* ---------- renderer / scene ---------- */
const wrap=$('wrap'),cv=$('cv');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x146485,.03);
const cam=new THREE.PerspectiveCamera(47.5,9/16,.1,300);cam.position.set(0,0,17);cam.lookAt(0,0,0);
const U={uTime:{value:0},uCaus:{value:1},uFr:{value:.45},uRay:{value:1},uSurf:{value:1}};
function patch(m){m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.uTime;sh.uniforms.uCaus=U.uCaus;
  sh.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='uniform float uTime;uniform float uCaus;varying vec3 vWP;varying vec3 vWN;\n'+CAUS+'\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
    `#include <opaque_fragment>
    if(uCaus>0.0){float cz=causF(vec2(vWP.x*1.1,vWP.z*1.1+vWP.y*.35)-250.0,uTime*.5);
    float up=clamp(vWN.y*.75+.35,0.,1.);float hf=smoothstep(-9.,6.,vWP.y);
    gl_FragColor.rgb+=vec3(.5,.85,1.)*min(cz,1.4)*uCaus*up*hf*.55;}`)};return m}
const std=o=>patch(new THREE.MeshStandardMaterial(o));
const pm=(set,o={})=>patch(new THREE.MeshStandardMaterial({...PBR[set],normalScale:new THREE.Vector2(1.4,1.4),roughness:1,...o}));

const comp=new EffectComposer(renderer);comp.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(360,640),.4,.7,.82);comp.addPass(bloom);
const wave=new ShaderPass({uniforms:{tDiffuse:{value:null},uTime:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 uv=vUv;uv.x+=sin(uv.y*38.+uTime*1.6)*.0011+sin(uv.y*11.-uTime*.9)*.0009;uv.y+=sin(uv.x*30.+uTime*1.2)*.0006;
  vec3 c=texture2D(tDiffuse,uv).rgb;c+=(h(uv*800.+uTime)-.5)*.018;gl_FragColor=vec4(c,1.);}`});
comp.addPass(wave);comp.addPass(new OutputPass());
function resize(){const VW=document.documentElement.clientWidth,VH=document.documentElement.clientHeight;let h=VH,w=h*9/16;if(w>VW){w=VW;h=w*16/9}w=Math.floor(w);h=Math.floor(h);
  wrap.style.width=w+'px';wrap.style.height=h+'px';const pr=Math.min(1.5,devicePixelRatio||1);
  renderer.setPixelRatio(pr);renderer.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h)}
addEventListener('resize',resize);resize();

/* ---------- lights (fixed count => no shader recompiles) ---------- */
const hemi=new THREE.HemisphereLight(0x8fe0ff,0x0c2a3a,2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d0,3.4);sun.position.set(-4,20,6);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=3;scene.add(sun);
const back=new THREE.DirectionalLight(0x6fd0ff,1);back.position.set(3,10,-12);scene.add(back);
const spot=new THREE.SpotLight(0xfff0d0,0,16,.45,.55,1.3);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0006;spot.shadow.normalBias=.02;spot.shadow.camera.near=.3;scene.add(spot,spot.target);
const fill=new THREE.PointLight(0x9fc8ff,0,9,1.2);scene.add(fill);
const jLights=[0,1].map(()=>{const L=new THREE.PointLight(0xc080ff,0,5,1.5);scene.add(L);return L});
const anglerL=new THREE.PointLight(0x80eaff,0,4,1.5);scene.add(anglerL);

/* ---------- shared materials & geometry cache ---------- */
const GC={},cg=(k,f)=>GC[k]||(GC[k]=f());
const M={
  rock:pm('rock',{vertexColors:true,color:0xd8d2c4}),basalt:pm('basalt',{vertexColors:true,color:0xc8c0c8}),
  wood:pm('wood',{vertexColors:true,color:0xd8c0a0}),woodJ:pm('wood',{color:0x8a7060}),woodR:pm('wood',{color:0xd8c0a0}),
  rust:pm('rust',{metalness:.35}),beam:pm('rust',{metalness:.45,color:0xd0c4b8}),rivet:pm('rust',{metalness:.5}),conc:pm('conc',{color:0x8a9290}),
  coral:patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,color:0xf09a80})),
  brain:patch(new THREE.MeshStandardMaterial({color:0xc4a070,roughness:.8})),star:patch(new THREE.MeshStandardMaterial({color:0xe0702a,roughness:.65})),
  fan:new THREE.MeshStandardMaterial({alphaMap:FAN,alphaTest:.4,transparent:true,color:0x9a4a8a,side:THREE.DoubleSide,roughness:.8}),
  anemCol:new THREE.MeshStandardMaterial({color:0xa06a50,roughness:.6}),
  tent:new THREE.MeshPhysicalMaterial({map:TENT,roughness:.4,sheen:.5,emissive:0x401828,emissiveIntensity:.3}),
  barn:new THREE.MeshStandardMaterial({color:0xd8d2c2,roughness:.75}),mussel:new THREE.MeshPhysicalMaterial({color:0x1a2030,roughness:.25,clearcoat:1}),
  ub:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.6,clearcoatRoughness:.3}),
  spine:new THREE.MeshPhysicalMaterial({map:SPINE,roughness:.3,clearcoat:.8,clearcoatRoughness:.2}),
  ucone:new THREE.MeshStandardMaterial({color:0xd06a28,roughness:.5,emissive:0x401000}),
  udot:new THREE.MeshStandardMaterial({color:0x2a70ff,emissive:0x2a8cff,emissiveIntensity:.5}),
  uglow:new THREE.SpriteMaterial({map:TEX.sprite,color:0x3a7cff,blending:THREE.AdditiveBlending,opacity:0,depthWrite:false}),
  bell:new THREE.MeshPhysicalMaterial({color:0xf2d8f4,transparent:true,opacity:.28,roughness:.12,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,emissive:0xd8a0ff,emissiveMap:CANAL,emissiveIntensity:.25}),
  gonad:new THREE.MeshStandardMaterial({color:0xf0a0d0,emissive:0xff70c0,emissiveIntensity:.15,roughness:.4,transparent:true,opacity:.85}),
  fringe:new THREE.LineBasicMaterial({color:0xf4e4ff,transparent:true,opacity:.35}),
  arm:new THREE.MeshPhysicalMaterial({color:0xf0b8e0,transparent:true,opacity:.4,side:THREE.DoubleSide,emissive:0xff80c8,emissiveIntensity:.1,roughness:.3,depthWrite:false}),
  streak:new THREE.MeshBasicMaterial({map:STREAK,color:0xe8f2ee,transparent:true,opacity:.7,depthWrite:false}),
  debris:new THREE.PointsMaterial({size:.035,color:0x8a7a62,transparent:true,opacity:.8,map:TEX.sprite,depthWrite:false}),
};
M.bell.onBeforeCompile=sh=>{sh.uniforms.uFr=U.uFr;sh.fragmentShader='uniform float uFr;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
  float fr=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.4);gl_FragColor.rgb+=vec3(.75,.7,1.)*fr*uFr;gl_FragColor.a=min(1.,gl_FragColor.a+fr*.5);`)};
const murkMat=dir=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uC:{value:new THREE.Color(0xc8e8f0)},uA:{value:.06},uDir:{value:dir}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime,uA,uDir;uniform vec3 uC;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=vUv*vec2(4.,7.);p.x-=uTime*.8*uDir;float v=n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3)*.15;float e=smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x)*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.6,vUv.y);
    gl_FragColor=vec4(uC,smoothstep(.5,.85,v)*uA*e);}`});
M.murk={'1':murkMat(1),'-1':murkMat(-1)};
Object.assign(M,{anemRock:pm('rock',{vertexColors:true,color:0xd0b0b4}),anemCol2:new THREE.MeshStandardMaterial({color:0xc0502e,roughness:.55}),
  tent2:new THREE.MeshPhysicalMaterial({map:TENT,color:0xffb0a0,roughness:.4,sheen:.5,emissive:0x501820,emissiveIntensity:.4}),
  aspike:new THREE.MeshStandardMaterial({color:0xf0d8d0,roughness:.35,emissive:0xff2a10,emissiveIntensity:.7}),
  hull:pm('rust',{metalness:.4,color:0xb8aca0}),brass:new THREE.MeshStandardMaterial({color:0xb08a40,metalness:.9,roughness:.35}),
  portGlass:new THREE.MeshStandardMaterial({color:0x10202a,roughness:.1,metalness:.3,emissive:0x1a4050,emissiveIntensity:.4}),
  airB:new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.45,roughness:0,clearcoat:1,emissive:0x9fe8ff,emissiveIntensity:.35,depthWrite:false}),
  airGlow:new THREE.SpriteMaterial({map:TEX.sprite,color:0x7fe6ff,blending:THREE.AdditiveBlending,opacity:.55,depthWrite:false}),
  sjelly:new THREE.MeshPhysicalMaterial({color:0xa8dcff,transparent:true,opacity:.42,roughness:.15,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,emissive:0x3a9cff,emissiveIntensity:.5}),
  sjcore:new THREE.MeshStandardMaterial({color:0xbfe8ff,emissive:0x50b0ff,emissiveIntensity:1,transparent:true,opacity:.8}),
  stent:new THREE.LineBasicMaterial({color:0xa8e0ff,transparent:true,opacity:.55}),
  angBody:new THREE.MeshStandardMaterial({color:0x22262c,roughness:.32,metalness:.15,side:THREE.DoubleSide,emissive:0x0b1a22,emissiveIntensity:1}),tooth:new THREE.MeshStandardMaterial({color:0xe8e4d8,roughness:.3}),
  angEye:new THREE.MeshStandardMaterial({color:0x9a8a50,emissive:0x302810,roughness:.2}),lure:new THREE.MeshBasicMaterial({color:0xe8fff0}),
  lureHalo:new THREE.SpriteMaterial({map:TEX.sprite,color:0xb8ffd0,blending:THREE.AdditiveBlending,opacity:.85,depthWrite:false})});
const RMC={};const ribbonMat=(col,op)=>RMC[col+'|'+op]||(RMC[col+'|'+op]=new THREE.MeshStandardMaterial({color:col,roughness:.7,side:THREE.DoubleSide,transparent:op<1,opacity:op,emissive:col,emissiveIntensity:.08}));

/* ---------- building helpers (all in platform-local coords: top at y=0, x in [-w/2,w/2]) ---------- */
function ribbon(P,parent,x,y,zz,len,wid,col,fn,op=.9){const g=new THREE.PlaneGeometry(wid,len,1,12);g.translate(0,-len/2,0);const base=g.attributes.position.array.slice();
  const m=new THREE.Mesh(g,ribbonMat(col,op));m.position.set(x,y,zz);parent.add(m);P.disp.push(g);const ph=Math.random()*6;
  P.ups.push(t=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=Math.min(1,Math.max(0,-base[i*3+1]/len));const o=fn(t,k,ph);p.setXYZ(i,base[i*3]*(1-k*.5)+o[0],o[1],o[2])}p.needsUpdate=true;g.computeVertexNormals()});return m}
function barnacles(P,list,parent){const im=new THREE.InstancedMesh(cg('barn',barnacleGeo),M.barn,list.length),o=new THREE.Object3D(),c=new THREE.Color();
  list.forEach(([p,n,s],i)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(UP,n);o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix);c.setHSL(.1,.15,.5+Math.random()*.3);im.setColorAt(i,c)});parent.add(im);P.disp.push(im);return im}
function urchins(P,parent,list){const n=list.length,o=new THREE.Object3D(),c=new THREE.Color();
  const body=new THREE.InstancedMesh(cg('ubody',urchinBodyGeo),M.ub,n),cone=new THREE.InstancedMesh(cg('utor',()=>new THREE.TorusGeometry(.16,.06,8,20)),M.ucone,n),
    dots=new THREE.InstancedMesh(cg('udot',()=>new THREE.SphereGeometry(.08,8,6)),M.udot,n*5);
  list.forEach((u,i)=>{const q=new THREE.Quaternion().setFromUnitVectors(UP,u.up);o.position.copy(u.c);o.quaternion.copy(q);o.scale.set(u.r,u.r*.62,u.r);o.updateMatrix();body.setMatrixAt(i,o.matrix);
    o.position.copy(u.c).addScaledVector(u.up,u.r*.6);o.quaternion.setFromUnitVectors(vec3(0,0,1),u.up);o.scale.setScalar(u.r);o.updateMatrix();cone.setMatrixAt(i,o.matrix);
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2;o.position.copy(u.c).add(vec3(Math.cos(a)*u.r*.42,u.r*.5,Math.sin(a)*u.r*.42).applyQuaternion(q));o.quaternion.identity();o.scale.setScalar(u.r);o.updateMatrix();dots.setMatrixAt(i*5+k,o.matrix)}
    const sp=new THREE.Sprite(M.uglow);sp.position.copy(u.c).addScaledVector(u.up,u.r*.5);sp.scale.setScalar(u.r*5);parent.add(sp)});
  parent.add(body,cone,dots);P.disp.push(body,cone,dots);
  const sp=[];for(const u of list){const cnt=Math.round(120+u.r*760),qi=new THREE.Quaternion().setFromUnitVectors(UP,u.up).invert();
    for(let i=0;i<cnt;i++){const d=vec3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize();const lu=d.clone().applyQuaternion(qi);if(lu.y<-.3)continue;
      sp.push({u,d,len:u.r*(1.4+Math.random()*2.2)*(1-.35*Math.max(0,-lu.y)),tw:Math.random()*6.28,th:.6+u.r*2.5,col:Math.random()})}}
  const sg=cg('spine',()=>{const g=new THREE.CylinderGeometry(.0026,.016,1,6,6);g.translate(0,.5,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+.035*y*y)}g.computeVertexNormals();return g});
  const im=new THREE.InstancedMesh(sg,M.spine,sp.length);
  sp.forEach((s,i)=>{o.position.copy(s.u.c).addScaledVector(s.d,s.u.r*.82);o.quaternion.setFromUnitVectors(UP,s.d);o.rotateY(s.tw);o.scale.set(s.th,s.len,s.th);o.updateMatrix();im.setMatrixAt(i,o.matrix);
    c.setRGB(.75+s.col*.35,.7+s.col*.2,.75+s.col*.3);im.setColorAt(i,c)});parent.add(im);P.disp.push(im);
  // gentle whole-urchin spine sway (cheap): rock the instanced spines a hair
  const ph=Math.random()*6;P.ups.push(t=>{im.rotation.z=Math.sin(t*.9+ph)*.006;im.rotation.x=Math.cos(t*.7+ph)*.006})}

/* ---------- the five seabed platforms ---------- */
const BUILD={
  rock(P){const w=P.w,R=P.root,s=(Math.random()*3)|0;
    const m=new THREE.Mesh(cg('rock'+w+'_'+s,()=>rockGeo(w,.42,1.5,1.3+s*2.7,.7)),M.rock);m.position.y=-.21;R.add(m);
    for(let i=0;i<5;i++){const bx=-w*.42+i*w*.21+Math.random()*.08,h=.45+Math.random()*.55;
      ribbon(P,R,bx,-.02,-.42+Math.random()*.25,h,.09,i%2?0x5f8a28:0x7a9a30,(t,k,ph)=>{const kk=1-k;return [Math.sin(t*1.1+ph+kk*3)*.12*kk*kk,kk*h,Math.cos(t*.8+ph+kk*2)*.06*kk]}).rotation.y=Math.random()*2}
    const sd=[11,23,37][s];[[w*(.18+Math.random()*.15),.28,sd],[w*(-.05+Math.random()*.1),-.3,sd+5]].forEach(([xx,zz,seed])=>{const c=new THREE.Mesh(cg('coral'+seed,()=>coralGeo(seed)),M.coral);c.position.set(xx,-.03,zz);c.scale.setScalar(.85);c.rotation.y=seed;R.add(c)});
    if(Math.random()<.7){const br=new THREE.Mesh(cg('brain',()=>brainGeo(.16)),M.brain);br.position.set(-w*.3,-.04,.4);R.add(br)}
    if(Math.random()<.6){const st=new THREE.Mesh(cg('star',starGeo),M.star);st.rotation.x=-Math.PI/2;st.rotation.z=Math.random()*3;st.position.set(w*(Math.random()-.5)*.6,.005,.56);R.add(st)}
    if(Math.random()<.6){const fan=new THREE.Mesh(cg('fan',()=>{const g=new THREE.PlaneGeometry(.9,.8);g.translate(0,.4,0);return g}),M.fan);fan.position.set(w*(Math.random()-.5)*.5,-.04,-.58);fan.rotation.y=.25;R.add(fan);const ph=Math.random()*6;P.ups.push(t=>{fan.rotation.x=Math.sin(t*.9+ph)*.06})}
    if(Math.random()<.75){const an=new THREE.Group(),col=new THREE.Mesh(cg('anemc',()=>new THREE.CylinderGeometry(.055,.075,.09,20)),M.anemCol);col.position.y=.045;an.add(col);
      const tg=cg('tent',()=>{const g=new THREE.CylinderGeometry(.0025,.009,1,5,8);g.translate(0,.5,0);return g}),N=66,ti=new THREE.InstancedMesh(tg,M.tent,N),o=new THREE.Object3D();an.add(ti);P.disp.push(ti);
      const ts=Array.from({length:N},(_,i)=>{const ring=i%3,a=i/N*Math.PI*2*3.1;return {a,r:.025+ring*.018,len:.12+ring*.04+Math.random()*.04,ph:Math.random()*6}});
      P.ups.push(t=>{ts.forEach((s,i)=>{o.position.set(Math.cos(s.a)*s.r,.09,Math.sin(s.a)*s.r);const d=vec3(Math.cos(s.a)*(.7+Math.sin(t*1.4+s.ph)*.25)+Math.sin(t+s.ph)*.15,1,Math.sin(s.a)*(.7+Math.sin(t*1.4+s.ph)*.25)).normalize();
        o.quaternion.setFromUnitVectors(UP,d);o.scale.set(1,s.len,1);o.updateMatrix();ti.setMatrixAt(i,o.matrix)});ti.instanceMatrix.needsUpdate=true});
      an.position.set(w*(Math.random()<.5?.42:-.4),-.02,.35);R.add(an)}},

  plank(P){const w=P.w,x0=-w/2,piv=new THREE.Group(),g=new THREE.Group();piv.rotation.x=.3;piv.add(g);P.root.add(piv);P.piv=piv;P.g=g;
    for(let k=0;k<3;k++){const pw=w/3-.05,geo=cg('board'+w+'_'+k,()=>{const geo=new THREE.BoxGeometry(pw,.12,.85,40,2,10),ps=geo.attributes.position,col=new Float32Array(ps.count*3);
        for(let i=0;i<ps.count;i++){let x=ps.getX(i),yy=ps.getY(i),zz=ps.getZ(i);const xn=x/(pw/2);yy-=Math.sin(Math.PI*(xn*.5+.5))*.025*(k-1);
          if(Math.abs(xn)>.9){x+=Math.sign(xn)*(hash(Math.round(zz*40),k,Math.round(yy*80))-.5)*.14;yy+=(hash(Math.round(zz*30),k+3,1)-.5)*.02}
          const n=fbm(x*8+k,yy*8,zz*8);yy+=n*.008;zz+=n*.01;ps.setXYZ(i,x,yy,zz);const ao=yy<0?.55:1;col.set([ao,ao,ao],i*3)}
        geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();return geo});
      const b=new THREE.Mesh(geo,M.wood);b.position.set(x0+w/6+k*w/3,-.045+(k===1?-.02:0),0);b.rotation.set((k-1)*.03,(k-1)*.04,(k-1)*-.02);g.add(b)}
    const nails=new THREE.InstancedMesh(cg('nail',()=>new THREE.CylinderGeometry(.012,.012,.01,8)),M.rust,12),o=new THREE.Object3D();let ni=0;
    for(let k=0;k<3;k++)for(const s of [-1,1])for(const zz of [.25,-.25]){o.position.set(x0+w/6+k*w/3+s*(w/6-.1),.003,zz);o.updateMatrix();nails.setMatrixAt(ni++,o.matrix)}g.add(nails);P.disp.push(nails);
    for(const jx of [.25,w-.3]){const j=new THREE.Mesh(cg('joist',()=>new THREE.BoxGeometry(.09,.09,.95,4,4,12)),M.woodJ);j.position.set(x0+jx,-.14,0);g.add(j)}
    for(let i=0;i<5;i++){const v=i%3,t=new THREE.Mesh(cg('post'+v,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(0,0,0),vec3((Math.random()-.5)*.05,.25,0),vec3((Math.random()-.5)*.08,.48,0)]),12,.018,8)),M.rust);t.position.set(x0+.18+i*w/4.6,0,-.38);g.add(t)}
    const rail=new THREE.Mesh(cg('rail'+w,()=>{const g=new THREE.CylinderGeometry(.038,.04,w*.95,10,20),ps=g.attributes.position;for(let i=0;i<ps.count;i++)ps.setX(i,ps.getX(i)+fbm(ps.getY(i)*4,0,1)*.012);g.computeVertexNormals();return g}),M.woodR);
    rail.rotation.z=Math.PI/2+.04;rail.position.set(0,.47,-.38);g.add(rail);
    const bl=[];for(let i=0;i<26;i++){const xx=x0+Math.random()*w,side=Math.random()<.5;bl.push([side?vec3(xx,-.03-Math.random()*.04,.43):vec3(xx,-.095,Math.random()*.8-.4),side?vec3(0,0,1):vec3(0,-1,0),.4+Math.random()*.7])}barnacles(P,bl,g);
    const ms=new THREE.InstancedMesh(cg('mus',()=>new THREE.SphereGeometry(1,12,8)),M.mussel,12);for(let i=0;i<12;i++){o.position.set(x0+(i<6?.05:w-.05)+(Math.random()-.5)*.1,-.07-Math.random()*.05,.3+Math.random()*.12);o.rotation.set(Math.random(),Math.random()*3,Math.random());o.scale.set(.035,.013,.018);o.updateMatrix();ms.setMatrixAt(i,o.matrix)}g.add(ms);P.disp.push(ms);
    for(let i=0;i<6;i++){const L=.15+Math.random()*.35;ribbon(P,g,x0+.1+Math.random()*(w-.2),-.1,(Math.random()-.5)*.7,L,.02,0x3e5a26,(t,k,ph)=>[Math.sin(t*1.5+ph+k*5)*.05*k,-k*L,0],.8)}
    const dg=new THREE.BufferGeometry(),N=36,pos=new Float32Array(N*3),seed=Array.from({length:N},()=>[x0+Math.random()*w,Math.random(),Math.random()*.6]);dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const pts=new THREE.Points(dg,M.debris);pts.frustumCulled=false;P.root.add(pts);P.disp.push(dg);
    const ph=Math.random()*6;P.pieces=null;
    P.ups.push((t,dt)=>{seed.forEach(([xx,o2,zz],i)=>{const f=(o2+t*.12)%1;pos[i*3]=xx+Math.sin(t+i)*.05;pos[i*3+1]=-.15-f*1.6;pos[i*3+2]=zz});dg.attributes.position.needsUpdate=true;
      if(!P.pieces){piv.position.y=Math.sin(t*2+ph)*.012;piv.rotation.z=Math.sin(t*1.3+ph)*.005+(P.crack>0?Math.sin(t*70)*.025:0);piv.position.x=P.crack>0?Math.sin(t*53)*.02:0}
      else{P.fallT+=dt;for(const pc of P.pieces){pc.v.y-=5*dt;pc.o.position.addScaledVector(pc.v,dt);pc.o.rotation.x+=pc.a.x*dt;pc.o.rotation.z+=pc.a.z*dt}if(P.fallT>1.8)g.visible=false}})},

  jelly(P){const w=P.w,g=new THREE.Group(),R0=w*.47;g.position.set(0,-.42,0);P.root.add(g);P.jg=g;P.sq=0;
    const bell=new THREE.Mesh(cg('bell'+w,()=>{const prof=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI/2;prof.push(new THREE.Vector2(R0*Math.sin(a)*(1+.04*Math.sin(a*2)),.42*Math.cos(a)+(i>36?-(i-36)*.012:0)))}return new THREE.LatheGeometry(prof,72)}),M.bell);g.add(bell);
    const tg=cg('gon'+w,()=>new THREE.TorusGeometry(R0*.17,.028,10,40,Math.PI*1.55));
    for(let k=0;k<4;k++){const tr=new THREE.Mesh(tg,M.gonad);const a=k*Math.PI/2+.4;tr.position.set(Math.cos(a)*R0*.3,.25,Math.sin(a)*R0*.3);tr.rotation.set(-Math.PI/2.3,0,a+Math.PI*.2);g.add(tr)}
    const N=110,FN=9,lg=new THREE.BufferGeometry(),lp=new Float32Array(N*(FN-1)*2*3);lg.setAttribute('position',new THREE.BufferAttribute(lp,3));P.disp.push(lg);
    const fr=new THREE.LineSegments(lg,M.fringe);fr.frustumCulled=false;g.add(fr);
    const fs=Array.from({length:N},(_,i)=>({a:i/N*Math.PI*2,len:.25+Math.random()*.3,ph:Math.random()*6}));
    const arms=[];for(let k=0;k<4;k++){const ag=new THREE.PlaneGeometry(.16,1.25,4,24);ag.translate(0,-.62,0);P.disp.push(ag);const base=ag.attributes.position.array.slice();const m=new THREE.Mesh(ag,M.arm);m.position.set((k-1.5)*.07,.05,(k%2-.5)*.06);m.rotation.y=k*.8;g.add(m);arms.push([ag,base,k])}
    const tp=Math.random()*6;
    P.ups.push((t,dt)=>{P.sq=Math.max(0,P.sq-dt*2.6);const sq=Math.sin(P.sq*Math.PI)*(P.sq>0?1:0);const pu=Math.sin(t*2.3+tp),sx=1+.06*pu+.16*sq,sy=1-.1*pu-.38*sq;bell.scale.set(sx,sy,sx);g.position.y=-.42-.12*sq;let q=0;
      for(const f of fs){const bx=Math.cos(f.a)*R0*sx,bz=Math.sin(f.a)*R0*sx,by=-.03;let px=bx,py=by,pz=bz;
        for(let i=1;i<FN;i++){const k=i/(FN-1),nx=bx*(1-k*.12)+Math.sin(t*2+k*4+f.ph)*.05*k,ny=by-k*f.len*(1-.25*pu),nz=bz*(1-k*.12)+Math.cos(t*1.7+k*3+f.ph)*.05*k;
          lp[q++]=px;lp[q++]=py;lp[q++]=pz;lp[q++]=nx;lp[q++]=ny;lp[q++]=nz;px=nx;py=ny;pz=nz}}lg.attributes.position.needsUpdate=true;
      for(const [ag,base,k] of arms){const ps=ag.attributes.position;for(let i=0;i<ps.count;i++){const bx=base[i*3],by=base[i*3+1],e=Math.abs(bx)/.08;
        ps.setXYZ(i,bx*(1+(-by)*.3)+Math.sin(t*1.6+by*3.5+k)*.1*(-by),by,Math.sin(by*28+t*2+k)*.035*e+Math.cos(t*1.3+by*2+k)*.06*(-by))}ps.needsUpdate=true;ag.computeVertexNormals()}})},

  current(P){const w=P.w,x0=-w/2,dir=P.dir,gb=new THREE.Group(),piv=new THREE.Group();piv.rotation.set(.32,-.1*dir,0);piv.add(gb);P.root.add(piv);
    const beam=new THREE.Mesh(cg('beam'+w,()=>ibeamGeo(w,3.3)),M.beam);beam.position.set(x0,-.2,0);gb.add(beam);
    const cnt=Math.floor(w/.16)*2,rv=new THREE.InstancedMesh(cg('rivet',()=>new THREE.SphereGeometry(.016,10,6,0,Math.PI*2,0,Math.PI/2)),M.rivet,cnt),o=new THREE.Object3D();let ri=0;
    for(let x=.08;x<w-.05&&ri<cnt;x+=.16)for(const s of [-1,1]){o.position.set(x0+x,0,s*.2);o.updateMatrix();rv.setMatrixAt(ri++,o.matrix)}rv.count=ri;gb.add(rv);P.disp.push(rv);
    const bl=[];for(let i=0;i<40;i++){const xx=x0+Math.random()*w,r=Math.random();
      if(r<.45)bl.push([vec3(xx,-.2+(Math.random()-.5)*.25,.02),vec3(0,0,1),.35+Math.random()*.7]);else if(r<.8)bl.push([vec3(xx,-.4,(Math.random()-.5)*.5),vec3(0,-1,0),.4+Math.random()*.8]);else bl.push([vec3(xx,-.36,.27),vec3(0,0,1),.4+Math.random()*.6])}
    barnacles(P,bl,gb);
    for(let i=0;i<5;i++){const bx=x0+.2+i*w/5.2+Math.random()*.1,L=.35+Math.random()*.3;
      ribbon(P,gb,bx,0,(Math.random()-.5)*.4,L,.045,0x6a8a2c,(t,k,ph)=>{const kk=1-k,bend=Math.pow(kk,1.3);return [dir*bend*L*.85+Math.sin(t*7+ph+kk*9)*.025*kk,kk*L*(1-.55*kk),Math.sin(t*5+ph+kk*6)*.03*kk]})}
    for(let i=0;i<9;i++){const L=.15+Math.random()*.35;ribbon(P,gb,x0+Math.random()*w,-.42,(Math.random()-.5)*.45,L,.018,0x45602a,(t,k,ph)=>[dir*k*k*L*.6+Math.sin(t*6+ph+k*7)*.02*k,-k*L*(1-.3*k),0],.85)}
    const N=140,st=new THREE.InstancedMesh(cg('plane1',()=>new THREE.PlaneGeometry(1,1)),M.streak,N),sd=Array.from({length:N},()=>({o:Math.random(),y:Math.pow(Math.random(),1.5),z:Math.random()*1.2-.6,v:.6+Math.random()*.9,ph:Math.random()*6,s:Math.random()}));
    st.frustumCulled=false;P.root.add(st);P.disp.push(st);
    for(const zz of [-.35,.1,.45]){const mp=new THREE.Mesh(cg('murk'+w,()=>new THREE.PlaneGeometry(w+1.4,.9)),M.murk[dir]);mp.position.set(0,.35,zz);P.root.add(mp)}
    const oo=new THREE.Object3D();P.ups.push(t=>{sd.forEach((s,i)=>{const f=(s.o+t*.2*s.v)%1,fade=Math.sin(f*Math.PI);oo.position.set(dir*(-w/2-.5+f*(w+1)),.05+s.y*.7+Math.sin(t*1.7+s.ph+f*6)*.04,s.z);
      const len=(.04+s.v*.12)*fade,th=(.006+s.s*.01)*(.4+fade*.6);oo.scale.set(len,th,1);oo.rotation.z=Math.cos(t*1.7+s.ph+f*6)*.08;oo.updateMatrix();st.setMatrixAt(i,oo.matrix)});st.instanceMatrix.needsUpdate=true})},

  spike(P){const w=P.w,x0=-w/2,s=(Math.random()*2)|0;
    const m=new THREE.Mesh(cg('bas'+w+'_'+s,()=>rockGeo(w,.45,1.4,7.7+s*3.3,.8)),M.basalt);m.position.y=-.22;P.root.add(m);
    const n=Math.max(4,Math.round(w/.44)),list=[];
    for(let i=0;i<n;i++){const fx=(i+.5)/n+(Math.random()-.5)*.06,r=.14+Math.random()*.07;list.push({c:vec3(x0+fx*w,r*.25,(i%2?-.18:.18)+(Math.random()-.5)*.15),r,up:UP})}
    for(let i=0;i<2;i++){const r=.07+Math.random()*.03;list.push({c:vec3(x0+(.2+Math.random()*.6)*w,r*.2,.46),r,up:UP})}
    urchins(P,P.root,list);
    const bl=[];for(let i=0;i<14;i++)bl.push([vec3(x0+Math.random()*w,-.05-Math.random()*.25,.62),vec3(0,0,1),.3+Math.random()*.5]);barnacles(P,bl,P.root)},
  // anemone rock: anemones open (safe) then snap shut and stinging spines shoot out (danger)
  anem(P){const w=P.w,R=P.root,s=(Math.random()*3)|0;
    const m=new THREE.Mesh(cg('rock'+w+'_'+s,()=>rockGeo(w,.42,1.5,1.3+s*2.7,.7)),M.anemRock);m.position.y=-.21;R.add(m);
    const tg=cg('tent',()=>{const g=new THREE.CylinderGeometry(.0025,.009,1,5,8);g.translate(0,.5,0);return g}),o=new THREE.Object3D(),ans=[];
    const n=w>2.6?3:2;for(let a=0;a<n;a++){const ax=(n===3?(a-1)*w*.32:(a-.5)*w*.42),g=new THREE.Group();g.position.set(ax,-.02,.05+(a%2)*.15);g.scale.setScalar(1.35);R.add(g);
      const col=new THREE.Mesh(cg('anemc2',()=>new THREE.CylinderGeometry(.085,.12,.11,20)),M.anemCol2);col.position.y=.05;g.add(col);
      const N=64,ti=new THREE.InstancedMesh(tg,M.tent2,N);g.add(ti);P.disp.push(ti);
      ans.push({ti,ts:Array.from({length:N},(_,i)=>{const ring=i%3,ang=i/N*Math.PI*2*3.1;return {a:ang,r:.035+ring*.025,len:.2+ring*.05+Math.random()*.06,ph:Math.random()*6}})})}
    const NS=34,sp=new THREE.InstancedMesh(cg('aspk',()=>{const g=new THREE.ConeGeometry(.02,1,6);g.translate(0,.5,0);return g}),M.aspike,NS),spd_=[];P.disp.push(sp);R.add(sp);
    for(let i=0;i<NS;i++)spd_.push([(Math.random()-.5)*(w-.25),(Math.random()-.5)*.8,.16+Math.random()*.14,(Math.random()-.5)*.5,(Math.random()-.5)*.5]);
    P.k=1;P.danger=false;P.off=Math.random()*4.6;
    P.ups.push((t,dt)=>{const c=(t+P.off)%4.6,warn=c>=2.5&&c<3.1;P.danger=c>=3.1;if(!P.danger)P.hitThis=false;
      P.k+=((P.danger?.12:1)-P.k)*Math.min(1,dt*(P.danger?14:4));const shut=1-P.k;
      for(const an of ans){an.ts.forEach((s,i)=>{o.position.set(Math.cos(s.a)*s.r*(.4+.6*P.k),.11,Math.sin(s.a)*s.r*(.4+.6*P.k));
        const tw=warn?Math.sin(t*45+s.ph)*.35:0,sw=.65+Math.sin(t*1.4+s.ph)*.25;
        o.quaternion.setFromUnitVectors(UP,vec3(Math.cos(s.a)*sw*P.k+tw+Math.sin(t+s.ph)*.12,1,Math.sin(s.a)*sw*P.k).normalize());o.scale.set(1,s.len*P.k,1);o.updateMatrix();an.ti.setMatrixAt(i,o.matrix)});an.ti.instanceMatrix.needsUpdate=true}
      spd_.forEach(([x,z,h,rx,rz],i)=>{o.position.set(x,-.05,z);o.rotation.set(rx,0,rz);o.scale.set(1,Math.max(.001,h*shut*1.15),1);o.updateMatrix();sp.setMatrixAt(i,o.matrix)});sp.instanceMatrix.needsUpdate=true})},

  // sunken wreck deck: wide, safe, has an air pocket that refills oxygen
  wreck(P){const w=P.w,R=P.root,x0=-w/2;
    const hull=new THREE.Mesh(cg('hull'+w,()=>{const g=new THREE.BoxGeometry(w,.62,1.35,60,8,10),p=g.attributes.position;
      for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=(.31-y)/.62,ex=Math.abs(x)/(w/2);
        z*=1-t*t*.55;y-=t*.25*Math.pow(ex,3);const n=fbm(x*3,y*3,z*3);x+=n*.03;z+=n*.04+(Math.abs(z)>.6?fbm(x*9,y*9,1)*.02:0);if(ex>.97)x-=Math.sign(x)*(hash(Math.round(y*20),Math.round(z*20),2))*.25;p.setXYZ(i,x,y,z)}
      g.computeVertexNormals();return g}),M.hull);hull.position.y=-.38;R.add(hull);
    const bG=cg('wplank'+w,()=>new THREE.BoxGeometry(w-.08,.06,.16,30,1,2));const skip=(Math.random()*7)|0;
    for(let i=0;i<7;i++){if(i===skip)continue;const b=new THREE.Mesh(bG,M.woodR);b.position.set((Math.random()-.5)*.06,-.035+(Math.random()-.5)*.012,-.54+i*.18);b.rotation.z=(Math.random()-.5)*.012;R.add(b)}
    for(let i=0;i<6;i++){const ring=new THREE.Mesh(cg('port',()=>new THREE.TorusGeometry(.07,.018,8,20)),M.brass);ring.position.set(x0+.45+i*(w-.9)/5,-.33,.62);R.add(ring);
      const gl=new THREE.Mesh(cg('portg',()=>new THREE.CircleGeometry(.06,16)),M.portGlass);gl.position.set(ring.position.x,-.33,.615);R.add(gl)}
    for(let i=0;i<9;i++){const t=new THREE.Mesh(cg('post'+(i%3),()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(0,0,0),vec3(0,.22,0),vec3(0,.42,0)]),8,.018,8)),M.rust);t.position.set(x0+.2+i*(w-.4)/8,0,-.62);t.rotation.z=(Math.random()-.5)*.25;R.add(t)}
    const rail=new THREE.Mesh(cg('wrail'+w,()=>new THREE.CylinderGeometry(.022,.022,w-.3,8)),M.rust);rail.rotation.z=Math.PI/2-.03;rail.position.set(-.05,.41,-.62);R.add(rail);
    const mast=new THREE.Mesh(cg('mast',()=>{const g=new THREE.CylinderGeometry(.07,.085,1.5,12,6),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>.7)p.setY(i,p.getY(i)-hash(p.getX(i)*40,p.getZ(i)*40,1)*.25);g.computeVertexNormals();return g}),M.woodJ);
    mast.position.set(w*.3,.7,-.42);mast.rotation.set(-.12,0,-.32);R.add(mast);
    const ch=new THREE.Mesh(cg('chain',()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(0,0,0),vec3(.08,-.5,.05),vec3(-.04,-1,0),vec3(.05,-1.5,.04)]),30,.022,6)),M.rust);ch.position.set(x0+.25,-.2,.6);R.add(ch);
    const bl=[];for(let i=0;i<36;i++)bl.push([vec3(x0+Math.random()*w,-.2-Math.random()*.45,.6),vec3(0,0,1),.4+Math.random()*.7]);barnacles(P,bl,R);
    for(let i=0;i<7;i++){const L=.25+Math.random()*.5;ribbon(P,R,x0+.2+Math.random()*(w-.4),-.62,(Math.random()-.5)*.6,L,.03,0x4a6a2a,(t,k,ph)=>[Math.sin(t*1.3+ph+k*4)*.06*k,-k*L,0],.85)}
    // air pocket: a column of bubbles rising out of a deck crack
    const NB=26,bb=new THREE.InstancedMesh(cg('airB',()=>new THREE.SphereGeometry(1,12,8)),M.airB,NB),o=new THREE.Object3D(),bx=x0+w*(.2+Math.random()*.2);bb.frustumCulled=false;R.add(bb);P.disp.push(bb);
    const bd=Array.from({length:NB},()=>[Math.random(),.02+Math.random()*.035,Math.random()*6]);
    const glow=new THREE.Sprite(M.airGlow);glow.position.set(bx,.15,.1);glow.scale.set(1.4,.7,1);R.add(glow);
    P.ups.push(t=>{bd.forEach(([o0,r,ph],i)=>{const f=(o0+t*.35)%1;o.position.set(bx+Math.sin(t*2+ph)*.08*f,f*2.6,.1+Math.cos(t+ph)*.05);o.scale.setScalar(r*(1+f));o.updateMatrix();bb.setMatrixAt(i,o.matrix)});bb.instanceMatrix.needsUpdate=true})},
};


class Plat{constructor(type,w,x,y,dir=1){Object.assign(this,{type,w,x,y,dir,prevY:y,solid:true,used:false,crack:0,ups:[],disp:[]});
    this.root=new THREE.Group();this.root.position.set(x,y,0);BUILD[type](this);
    this.root.traverse(o=>{if((o.isMesh||o.isInstancedMesh)&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});scene.add(this.root)}
  update(t,dt){this.root.position.y=this.y;this.root.position.x=this.x;for(const f of this.ups)f(t,dt)}
  crumble(){this.solid=false;this.fallT=0;this.pieces=this.g.children.map(o=>({o,v:vec3((Math.random()-.5)*.8,-.4-Math.random()*.8,(Math.random()-.5)*.4),a:vec3((Math.random()-.5)*3,0,(Math.random()-.5)*3)}))}
  dispose(){scene.remove(this.root);for(const d of this.disp)d.dispose()}}

/* ---------- ceiling (fixed to screen top) ---------- */
const CEIL=5.02,ceilP={ups:[],disp:[]};
(function ceiling(){const R=rnd(5);
  const g=new THREE.BoxGeometry(10,1.5,2.4,90,10,14),p=g.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),zz=p.getZ(i);const n=fbm(x*1.1,y*.8,zz+3),n2=fbm(x*6,y*6,zz*6);if(y<0){y-=Math.max(0,n)*.45+Math.abs(n2)*.08;zz+=n2*.05}x+=n*.04;zz+=n*.1;p.setXYZ(i,x,y,zz)}g.computeVertexNormals();
  const root=new THREE.Group();scene.add(root);
  const m=new THREE.Mesh(g,M.conc);m.position.set(0,6.6,-.2);root.add(m);
  for(let i=0;i<17;i++){const x=-4.1+i*.5+(R()-.5)*.15,L=.35+R()*.55,zz=.15+R()*.45,pts=[vec3(0,.2,0)];let pp=vec3(0,0,0);for(let k=1;k<=4;k++){pp=pp.clone().add(vec3((R()-.5)*.08,-L/4,(R()-.5)*.06));pts.push(pp)}
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.022,8),M.rust);tube.position.set(x,5.85,zz);root.add(tube);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.024,.12,8),M.rust);tip.rotation.x=Math.PI;tip.position.set(x+pp.x,5.85+pp.y-.05,zz+pp.z);root.add(tip);
    if(R()<.5){const l2=.25+R()*.3;ribbon(ceilP,root,x+.08,5.85,zz-.05,l2,.025,0x4a6a2a,(t,k,ph)=>[Math.sin(t*1.3+ph+k*4)*.04*k,-k*l2,0],.85)}}
  urchins(ceilP,root,[[-3.2,.35],[-.4,.45],[2.6,.3]].map(([x,zz])=>({c:vec3(x,5.82,zz),r:.14+R()*.05,up:vec3(0,-1,0)})));
  root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})})();

/* ---------- environment: sky, surface, rays, ruins, life ---------- */
const skyU={uTop:{value:new THREE.Color()},uBot:{value:new THREE.Color()},uS:{value:1}};
scene.add(new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 uTop,uBot;uniform float uS;varying vec3 vD;void main(){float y=vD.y;vec3 c=mix(uBot,uTop,smoothstep(-.55,.75,y));
    c+=vec3(.6,.9,1.)*pow(max(0.,dot(vD,normalize(vec3(-.15,1.,-.35)))),18.)*uS*.35;gl_FragColor=vec4(c,1.);}`})));
const surface=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,uniforms:{uTime:U.uTime,uS:U.uSurf},
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:CAUS+`
uniform float uTime,uS;varying vec3 vW;void main(){vec2 p=vW.xz*.32;
    float c=causF(p-250.,uTime*.35),c2=causF(p*1.9-247.,uTime*.5);float d=length(vW.xz-vec2(-3.,-22.));float sun=exp(-d*d/500.);
    vec3 col=mix(vec3(.02,.2,.3),vec3(.22,.58,.68),sun)+vec3(1.)*(pow(min(c,1.5),1.3)*1.8+min(c2,1.)*.9)*(.35+sun*1.4);
    float fade=exp(-length(vW.xz-vec2(0.,-8.))*.011);gl_FragColor=vec4(col,uS*fade);}`}));
surface.rotation.x=Math.PI/2;surface.position.set(0,9,-30);scene.add(surface);
const rays=new THREE.Group();scene.add(rays);
{const R=rnd(77);for(let i=0;i<14;i++){const L=18+R()*10,w=.4+R()*1.6,m=new THREE.Mesh(new THREE.PlaneGeometry(w,L),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
    uniforms:{uTime:U.uTime,uOp:{value:.025+R()*.05},uSeed:{value:R()},uR:U.uRay},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uOp,uSeed,uR;varying vec2 vUv;void main(){float a=pow(sin(vUv.x*3.1416),2.);float l=pow(vUv.y,1.6);
      float f=.65+.35*sin(uTime*.6+uSeed*9.)+.15*sin(uTime*1.7+uSeed*3.+vUv.y*4.);gl_FragColor=vec4(vec3(.85,.97,1.),a*l*uOp*f*uR);}`}));
  m.position.set(-8+R()*16,11-L/2,-2-R()*14);m.rotation.z=.18+R()*.12;rays.add(m);const ph=i;}}
const BG=[],bgAnim=[];const bgAdd=o=>{scene.add(o);BG.push({o,H:.44*(17-o.position.z)+7});return o};
(function ruins(){const R=rnd(31);
  const conc=std({map:TEX.concrete,roughness:.95,color:0x9aa3a0});
  const b1=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(7,22,5),conc));b1.position.set(8,1,-21);b1.rotation.set(0,-.6,.06);
  const b2=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(5,16,5),conc));b2.position.set(-7.5,-6,-24);b2.rotation.set(0,.4,-.08);
  const b3=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(4,9,4),conc));b3.position.set(2,-11,-30);b3.rotation.y=.2;
  const b4=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(6,18,5),conc));b4.position.set(-9,-26,-26);b4.rotation.set(0,.7,.1);
  const slab=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(6,.5,4),conc));slab.position.set(-5,5,-11);slab.rotation.set(.1,.2,.35);
  const truss=(len,wd)=>{const gs=[],o=new THREE.Object3D();const add=(geo,px,py,pz,rx,ry,rz)=>{o.position.set(px,py,pz);o.rotation.set(rx,ry,rz);o.updateMatrix();gs.push(geo.clone().applyMatrix4(o.matrix))};
    const chord=new THREE.BoxGeometry(len,.07,.07);for(const a of [-1,1])for(const b of [-1,1])add(chord,0,a*wd/2,b*wd/2,0,0,0);
    const br=new THREE.BoxGeometry(wd*Math.SQRT2,.045,.045);
    for(let x=-len/2+wd/2,k=0;x<len/2;x+=wd,k++){const s=k%2?1:-1;add(br,x,0,wd/2,0,0,s*Math.PI/4);add(br,x,0,-wd/2,0,0,-s*Math.PI/4);add(br,x,wd/2,0,0,s*Math.PI/4,0);add(br,x,-wd/2,0,0,-s*Math.PI/4,0)}
    return mergeGeometries(gs)};
  const metal=std({map:TEX.rust,color:0x8a8a88,roughness:.7,metalness:.5});
  const t1=bgAdd(new THREE.Mesh(truss(16,.9),metal));t1.position.set(-2.5,6.2,-10);t1.rotation.set(.1,.35,-.32);
  const t2=bgAdd(new THREE.Mesh(truss(14,.8),metal));t2.position.set(4.8,-2,-17);t2.rotation.set(0,.2,Math.PI/2+.04);
  const t3=bgAdd(new THREE.Mesh(truss(12,.7),metal));t3.position.set(1,-14,-14);t3.rotation.set(.2,-.4,.5);
  const hang=bgAdd(new THREE.Mesh(new THREE.BoxGeometry(1.6,1.1,.15),metal));hang.position.set(-.8,3.2,-9.5);hang.rotation.set(.1,.3,.5);
  const rockM=std({map:TEX.rock,color:0x8a8a80,roughness:1});
  for(let i=0;i<12;i++){const s=1+R()*2.5;const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;
    for(let k=0;k<p.count;k++){const v=new THREE.Vector3().fromBufferAttribute(p,k);v.multiplyScalar(1+fbm(v.x*1.3+i,v.y*1.3,v.z*1.3)*.35);p.setXYZ(k,v.x,v.y,v.z)}g.computeVertexNormals();
    const m=bgAdd(new THREE.Mesh(g,rockM));m.scale.set(s*1.4,s*.8,s);m.position.set((R()<.5?-1:1)*(4+R()*5),-16+R()*26,-7-R()*18);m.rotation.set(R()*3,R()*3,R()*3)}
  for(let i=0;i<5;i++){const c=bgAdd(new THREE.Mesh(new THREE.CylinderGeometry(.45,.5,6+R()*4,10),conc));c.position.set(-6+R()*12,-14+R()*14,-12-R()*12);c.rotation.z=(R()-.5)*.9}
  const wood=std({map:TEX.wood,roughness:.9,color:0xb08a6a});
  const rail=new THREE.Group();const top=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,5,8),wood);top.rotation.z=Math.PI/2;top.position.y=.9;rail.add(top);
  for(let i=0;i<9;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.9,6),metal);p.position.set(-2.2+i*.55,.45,0);p.rotation.z=(R()-.5)*.3;rail.add(p)}
  rail.position.set(-4.5,-3,-6);rail.rotation.set(0,.5,.15);bgAdd(rail);
  for(let i=0;i<14;i++){const x=(R()<.5?-1:1)*(3+R()*4),y=-14+R()*22,zz=-6-R()*10,h=1.5+R()*2.5,w=.12;
    const g=new THREE.PlaneGeometry(w,h,1,14);g.translate(0,h/2,0);const base=g.attributes.position.array.slice();
    const m=bgAdd(new THREE.Mesh(g,std({color:0x5f8a2a,roughness:.8,side:THREE.DoubleSide,emissive:0x0a1a05})));m.position.set(x,y,zz);m.rotation.y=R()*3;
    const ph=R()*6;bgAnim.push(t=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const by=base[i*3+1],k=by/h;p.setX(i,base[i*3]*(1-k*.6)+Math.sin(t*1.2+ph+by*1.4)*k*k*.35);p.setZ(i,Math.cos(t*.9+ph+by)*k*k*.2)}p.needsUpdate=true})}
  for(const o of BG)o.o.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false}})})();
// marine snow
const SNOW=(()=>{const N=800,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3),sd=[];
  for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*16;pos[i*3+1]=(Math.random()-.5)*18;pos[i*3+2]=-14+Math.random()*17;sd.push(Math.random()*6)}g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.PointsMaterial({size:.045,map:TEX.sprite,color:0xe6f6ff,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending});const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);
  return {m,up:(t,dt,lift)=>{for(let i=0;i<N;i++){pos[i*3]+=(.06+Math.sin(t*.4+sd[i])*.05)*dt;pos[i*3+1]+=lift-(.05+.03*Math.sin(sd[i]))*dt;if(pos[i*3+1]<-9)pos[i*3+1]+=18;if(pos[i*3+1]>9)pos[i*3+1]-=18;if(pos[i*3]>8)pos[i*3]=-8}g.attributes.position.needsUpdate=true}}})();
// bioluminescent plankton
const BIO=(()=>{const N=170,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*14;pos[i*3+1]=(Math.random()-.5)*16;pos[i*3+2]=-10+Math.random()*12;ph[i]=Math.random()*6.28}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('ph',new THREE.BufferAttribute(ph,1));
  const u={uTime:U.uTime,uB:{value:0},uMap:{value:TEX.sprite}};
  const p=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,
    vertexShader:`attribute float ph;varying float vA;uniform float uTime;void main(){vA=pow(max(0.,sin(uTime*(.6+fract(ph)*1.2)+ph)),6.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(10.+fract(ph*3.)*14.)*(10./-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uMap;uniform float uB;varying float vA;void main(){gl_FragColor=vec4(vec3(.3,1.,.9),texture2D(uMap,gl_PointCoord).a*vA*uB);}`}));p.frustumCulled=false;scene.add(p);
  return {u,p,up:lift=>{for(let i=0;i<N;i++){pos[i*3+1]+=lift;if(pos[i*3+1]>8)pos[i*3+1]-=16}g.attributes.position.needsUpdate=true}}})();
// fish school (shallow), silhouettes (twilight), angler (midnight)
const LIFE=(()=>{const N=60,fish=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),new THREE.MeshStandardMaterial({color:0xc8dde4,metalness:.85,roughness:.25}),N),o=new THREE.Object3D(),sd=Array.from({length:N},()=>[Math.random()*6.28,Math.random(),Math.random()]);scene.add(fish);
  const fm=new THREE.MeshStandardMaterial({color:0x2a3a44,roughness:.8}),sil=[];for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),fm);f.scale.set(1.2,.35,.3);
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.35,.6,4),fm);tail.rotation.z=Math.PI/2;tail.position.x=-1.3;f.add(tail);scene.add(f);sil.push(f)}
  const lure=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),new THREE.MeshBasicMaterial({color:0xcfffff})),body=new THREE.Mesh(new THREE.SphereGeometry(.7,24,16),new THREE.MeshStandardMaterial({color:0x14181e,roughness:.4}));
  body.scale.set(1.2,.85,.8);const jaw=new THREE.Mesh(new THREE.ConeGeometry(.5,.5,12,1,true),new THREE.MeshStandardMaterial({color:0x0e1014,roughness:.5,side:THREE.DoubleSide}));jaw.rotation.z=Math.PI/2;jaw.position.x=-.75;body.add(jaw);scene.add(lure,body);
  return t=>{const d=depth();fish.visible=d<45;if(fish.visible){sd.forEach(([a,r,h],i)=>{const ang=a+t*.25,R=1.4+r*1.3;o.position.set(3+Math.cos(ang)*R*1.6,3.6+h*1.6+Math.sin(t+a)*.2,-9+Math.sin(ang)*R);o.rotation.set(0,-ang,0);o.scale.set(.06,.022,.16);o.updateMatrix();fish.setMatrixAt(i,o.matrix)});fish.instanceMatrix.needsUpdate=true}
    sil.forEach((f,i)=>{f.visible=d>25&&d<150;f.position.set(((t*(.6+i*.2)+i*9)%30)-15,-2+i*3,-12-i*4)});
    const on=E.bio>.4&&!EVS.ang.on;lure.visible=body.visible=on;anglerL.color.set(0x80eaff);anglerL.intensity=on?E.bio*3*(.8+.2*Math.sin(t*3)):0;
    if(on){const lx=2.3+Math.sin(t*.4)*.6,ly=-1.2+Math.sin(t*.27)*2.2;lure.position.set(lx,ly,-1);anglerL.position.copy(lure.position);body.position.set(lx+.9,ly-.6,-1.6)}}})();

/* ---------- diver: vintage hard-hat diver on a skinned, spring-driven rig ---------- */
const DV=(()=>{
  const MAT={
    rub:new THREE.MeshStandardMaterial({color:0x121518,roughness:.45}),lead:new THREE.MeshStandardMaterial({color:0x5a5e62,metalness:.5,roughness:.6}),
    brass:new THREE.MeshPhysicalMaterial({color:0xc89a4a,metalness:1,roughness:.32,clearcoat:.4,clearcoatRoughness:.4}),
    copper:new THREE.MeshPhysicalMaterial({color:0xb5693c,metalness:1,roughness:.38}),leather:new THREE.MeshStandardMaterial({color:0x3a2416,roughness:.8})};
  const std=(color,o={})=>new THREE.MeshStandardMaterial({color,...o});
  const CANV=pbr(128,(u,v)=>{const wv=(Math.sin(u*Math.PI*2*48)*.5+.5)*(Math.sin(v*Math.PI*2*48)*.5+.5),st=tf(u,v,4,4,4),d=tf(u+.3,v,12,12,3);
    const c=[178,160,124].map(x=>x*(.78+.22*wv)*(.8+.25*st)*(1-.25*Math.max(0,d-.55)*3));return {h:wv*.6+st*.2,c,r:.85+.1*wv}},{rep:[4,4],ns:3});
  const _v=new THREE.Vector3();
  function makeRig(S){
  const defs=[['pelvis',null,[0,.56,0]],['spine','pelvis',[0,.68,0]],['chest','spine',[0,.8,0]],['neck','chest',[0,.94,0]],['head','neck',[0,1.0,0]]];
  for(const [n,s] of [['L',-1],['R',1]]){
    defs.push(['armU'+n,'chest',[s*S.shW,.9,0]],['armF'+n,'armU'+n,[s*(S.shW+.02),.665,0]],['hand'+n,'armF'+n,[s*(S.shW+.03),.45,.01]],
      ['legU'+n,'pelvis',[s*S.hipW,.53,0]],['legL'+n,'legU'+n,[s*S.hipW,.295,.005]],['foot'+n,'legL'+n,[s*S.hipW,.075,-.01]]);
    if(S.finL)defs.push(['fin1'+n,'foot'+n,[s*S.hipW,.035,.11]],['fin2'+n,'fin1'+n,[s*S.hipW,.035,.11+S.finL*.5]])}
  const B={},abs={},list=[],idx={};
  for(const [n,p,a] of defs){const b=new THREE.Bone();b.name=n;abs[n]=a;const pa=p?abs[p]:[0,0,0];b.position.set(a[0]-pa[0],a[1]-pa[1],a[2]-pa[2]);if(p)B[p].add(b);B[n]=b;idx[n]=list.length;list.push(b)}
  const g=new THREE.Group(),root=new THREE.Group();root.rotation.order='YXZ';g.add(root);
  const parts=[],fins=[];
  // geometry helpers --------------------------------------------------------------
  function finalize(geo,wfn,cfn){const p=geo.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),c=new Float32Array(n*3);
    for(let i=0;i<n;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],ws=wfn(v,i);ws.forEach(([b,w],k)=>{si[i*4+k]=idx[b];sw[i*4+k]=w});c.set(cfn(v,i),i*3)}
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    for(const k of Object.keys(geo.attributes))if(!['position','normal','uv','skinIndex','skinWeight','color'].includes(k))geo.deleteAttribute(k);return geo}
  // tube between two absolute points, radius profile [[t,r]], bones blended along t
  function tube(A,Bp,rad0,{seg=20,zs=.85,w,col=()=>S.base,to=parts}){const a=vec3(...A),b=vec3(...Bp),len=a.distanceTo(b),rad=rad0.map(([t,r])=>[t,r*(S.thick||1)]);
    const prof=[[0,0],...rad,[1,0]];const geo=new THREE.LatheGeometry(prof.map(([t,r])=>new THREE.Vector2(Math.max(r,1e-4),-t*len)),seg);
    const p=geo.attributes.position,T=[],AN=[];for(let i=0;i<p.count;i++){T.push(-p.getY(i)/len);AN.push(Math.atan2(p.getZ(i),p.getX(i)));p.setZ(i,p.getZ(i)*zs)}
    geo.computeVertexNormals();geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec3(0,-1,0),b.clone().sub(a).normalize()));geo.translate(a.x,a.y,a.z);
    to.push(finalize(geo,(v,i)=>w(T[i],v),(v,i)=>col(T[i],AN[i],v)));return geo}
  const seg3=(P,Sb,C,b0=.22,b1=.25)=>t=>{if(P&&t<b0){const a=.5*(1-sstep(0,b0,t));return [[P,a],[Sb,1-a]]}if(C&&t>1-b1){const a=.5*sstep(1-b1,1,t);return [[Sb,1-a],[C,a]]}return [[Sb,1]]};
  const ykeys=[[.42,'pelvis'],[.56,'pelvis'],[.68,'spine'],[.8,'chest'],[.9,'chest'],[.985,'neck']];
  const torsoW=y=>{for(let k=0;k<ykeys.length-1;k++){const [y0,b0]=ykeys[k],[y1,b1]=ykeys[k+1];if(y<=y1||k===ykeys.length-2){const t=Math.min(1,Math.max(0,(y-y0)/(y1-y0)));return b0===b1?[[b0,1]]:[[b0,1-t],[b1,t]]}}};
  // torso
  tube([0,.985,0],[0,.43,0],S.torso,{seg:32,zs:S.torsoZ,w:(t,v)=>torsoW(v[1]),col:(t,a,v)=>S.torsoCol(v[1],a)});
  tube([0,1.0,0],[0,.92,0],[[0,.036],[1,.042]],{seg:16,zs:1,w:(t,v)=>torsoW(v[1]+.02).map(x=>x).concat(v[1]>.96?[]:[]),col:()=>S.neckCol||S.base});
  for(const [n,s] of [['L',-1],['R',1]]){const J=k=>abs[k+n];
    tube(J('armU'),J('armF'),S.armU,{w:seg3('chest','armU'+n,'armF'+n,.28),col:(t,a)=>S.limbCol('armU',t,a)});
    tube(J('armF'),J('hand'),S.armF,{w:seg3('armU'+n,'armF'+n,'hand'+n),col:(t,a)=>S.limbCol('armF',t,a)});
    const he=[J('hand')[0]+s*.005,J('hand')[1]-.1,J('hand')[2]+.01];
    tube(J('hand'),he,S.hand,{seg:16,zs:.48,w:seg3('armF'+n,'hand'+n,null,.3),col:()=>S.handCol});
    tube(J('legU'),J('legL'),S.legU,{w:seg3('pelvis','legU'+n,'legL'+n,.3),col:(t,a)=>S.limbCol('legU',t,a)});
    tube(J('legL'),J('foot'),S.legL,{w:seg3('legU'+n,'legL'+n,'foot'+n),col:(t,a)=>S.limbCol('legL',t,a)});
    S.footGeo(tube,J('foot'),n,s,seg3);
    if(S.finL){// fin blade, skinned along its length
      const L=S.finL,sh=new THREE.Shape();sh.moveTo(-.045,0);sh.lineTo(.045,0);sh.quadraticCurveTo(.06,L*.35,S.finW,L*.75);sh.lineTo(S.finW*1.02,L);sh.quadraticCurveTo(0,L*(S.finNotch||.93),-S.finW*1.02,L);sh.lineTo(-S.finW,L*.75);sh.quadraticCurveTo(-.06,L*.35,-.045,0);
      const fg=new THREE.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1,curveSegments:14,steps:1});
      // subdivide-ish: bend later via bones, so rotate shape plane to XZ (length along +z)
      fg.rotateX(Math.PI/2);const p=fg.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),x=p.getX(i);p.setY(i,p.getY(i)+Math.abs(x)*.25*Math.min(1,z/L)*.2)}
      fg.computeVertexNormals();fg.translate(J('foot')[0],J('fin1')[1],.06);
      const z1=abs['fin1'+n][2],z2=abs['fin2'+n][2];
      fins.push(finalize(fg,v=>{const z=v[2];if(z<z1){const a=sstep(.06,z1,z);return [['foot'+n,1-a],['fin1'+n,a]]}if(z<z2){const a=sstep(z1,z2,z);return [['fin1'+n,1-a],['fin2'+n,a]]}return [['fin2'+n,1]]},v=>S.finCol(v[2]/(L+.06))));
    }}
  const body=new THREE.SkinnedMesh(mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p)),S.mat);
  body.add(B.pelvis);root.add(body);g.updateMatrixWorld(true);const skel=new THREE.Skeleton(list);body.bind(skel);body.frustumCulled=false;
  if(fins.length){const fm=new THREE.SkinnedMesh(mergeGeometries(fins.map(p=>p.index?p.toNonIndexed():p)),S.finMat);root.add(fm);fm.bind(skel);fm.frustumCulled=false}
  // rigid attachment at absolute rest coordinates
  const at=(bn,mesh,x,y,z)=>{const a=abs[bn];mesh.position.set(x-a[0],y-a[1],z-a[2]);B[bn].add(mesh);return mesh};
  return {g,root,B,abs,at,spring:new Map()}}


  const rr=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s};
const anchor=(par,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x,y,z);par.add(o);return o};
const Mesh=(geo,mat,par,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);par&&par.add(m);return m};
const latheR=(prof,seg=24,zs=1)=>{const g=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),seg);if(zs!==1){g.scale(1,1,zs);g.computeVertexNormals()}return g};

  function buildC(){const CV=[.64,.57,.44],DK=[.42,.36,.27],RB=[.08,.075,.07];
  const R=makeRig({shW:.14,hipW:.07,base:CV,torsoZ:.78,mat:new THREE.MeshStandardMaterial({...CANV,vertexColors:true,roughness:1}),
    torso:[[0,.08],[.04,.118],[.12,.13],[.22,.135],[.32,.13],[.42,.118],[.55,.112],[.68,.12],[.8,.118],[.9,.09],[.96,.06]],
    torsoCol:(y,a)=>y<.47?DK:CV,limbCol:(k,t,a)=>(k==='armF'&&t>.82)?RB:(k==='legL'&&t>.7)?DK:CV,
    armU:[[0,.054],[.12,.056],[.55,.048],[1,.043]],armF:[[0,.044],[.3,.046],[.8,.04],[.88,.034],[1,.032]],hand:[[0,.032],[.25,.037],[.6,.038],[.9,.026]],handCol:[.2,.16,.12],
    legU:[[0,.074],[.3,.07],[.8,.056],[1,.052]],legL:[[0,.053],[.3,.055],[.8,.045],[1,.042]],
    footGeo:(tube,F,n,s,seg3)=>tube([F[0],F[1]+.02,F[2]-.03],[F[0],F[1]-.02,F[2]+.1],[[0,.048],[.2,.055],[.8,.05],[1,.03]],{seg:18,zs:.75,w:seg3('legL'+n,'foot'+n,null,.3),col:()=>[.16,.12,.09]})});
  const {at}=R;
  for(const s of [-1,1]){const n=s<0?'L':'R';// lead-soled boots with brass toe caps
    const sole=at('foot'+n,Mesh(new THREE.BoxGeometry(.1,.035,.2),MAT.lead),s*.07,.02,.02);
    const toe=at('foot'+n,Mesh(new THREE.SphereGeometry(.05,16,10,0,Math.PI*2,0,Math.PI/2),MAT.brass),s*.07,.035,.09);toe.scale.set(1,.7,.8)}
  // corselet (breastplate) + helmet on chest/head
  const cors=at('chest',Mesh(latheR([[0,.98],[.07,.975],[.12,.955],[.165,.91],[.175,.875],[.17,.86],[0,.86]],32,.82),MAT.brass),0,0,0);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;at('chest',Mesh(new THREE.CylinderGeometry(.009,.009,.016,8),MAT.brass),Math.cos(a)*.165,.875,Math.sin(a)*.165*.82)}
  const H=new THREE.Group();at('head',H,0,1.06,0);
  const helm=Mesh(new THREE.SphereGeometry(.135,40,28),MAT.copper,H);helm.scale.set(1,1.05,1);
  Mesh(new THREE.CylinderGeometry(.12,.13,.05,32),MAT.brass,H,0,-.12,0);
  const port=(x,y,z,ry,r)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;H.add(g);Mesh(new THREE.TorusGeometry(r,.012,10,28),MAT.brass,g);Mesh(new THREE.CircleGeometry(r,24),std(0x0a1418,{metalness:.2,roughness:.1,emissive:0x05161c}),g,0,0,-.004);
    for(const k of [-1,1]){const bar=Mesh(new THREE.BoxGeometry(r*2,.006,.006),MAT.brass,g,0,k*r*.35,.006)}return g};
  port(0,0,.128,0,.058);port(.12,-.005,.04,Math.PI/2.4,.04);port(-.12,-.005,.04,-Math.PI/2.4,.04);port(0,.09,.09,0,.03).rotation.x=-.85;
  const valve=Mesh(new THREE.CylinderGeometry(.016,.016,.05,12),MAT.brass,H,.13,.02,-.03);valve.rotation.z=Math.PI/2;
  const gooseneck=Mesh(new THREE.CylinderGeometry(.02,.02,.06,12),MAT.brass,H,0,.03,-.14);gooseneck.rotation.x=Math.PI/2.4;
  // weight belt with lead blocks + knife
  const belt=at('pelvis',Mesh(new THREE.TorusGeometry(.13,.02,8,32),MAT.leather),0,.6,0);belt.rotation.x=Math.PI/2;belt.scale.set(1,.8,1);
  for(const [x,z] of [[0,.11],[-.08,.08],[.08,.08],[0,-.11]])at('pelvis',Mesh(new THREE.BoxGeometry(.06,.07,.025),MAT.lead),x,.6,z);
  at('pelvis',Mesh(new THREE.BoxGeometry(.025,.12,.02),MAT.brass),.12,.53,.03);
  // air hose (simulated chain) from the gooseneck
  R.hose={anchor:anchor(H,0,.05,-.17),n:22,topY:10.5,topZ:-1.6,slack:1.035,r:.017,mat:MAT.rub};
  const lampH=Mesh(new THREE.CylinderGeometry(.026,.03,.06,16),MAT.brass,H,.085,.1,.05);lampH.rotation.set(Math.PI/2-.35,0,-.5);
  const lensM=new THREE.MeshBasicMaterial({color:0x888888});const lens=Mesh(new THREE.CircleGeometry(.024,16),lensM,lampH,0,-.031,0);lens.rotation.x=Math.PI/2;R.lampH=lampH;R.lensM=lensM;
  R.mouth=anchor(H,.155,.02,-.03);return R}


  const R=buildC();R.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(R.g);
  const AX=['x','y','z'];
function drive(R,tgt,dt,k=60,z=.72){// tgt: {bone:[x,y,z]} absent axes -> 0
  for(const [name,b] of Object.entries(R.B)){const T=tgt[name]||[0,0,0],K=(tgt._k&&tgt._k[name])||k;
    AX.forEach((ax,i)=>{const key=name+ax;let s=R.spring.get(key);if(!s){s={v:0};R.spring.set(key,s)}
      const x=b.rotation[ax],a=K*((T[i]||0)-x)-2*z*Math.sqrt(K)*s.v;s.v+=a*dt;b.rotation[ax]=x+s.v*dt})}
  const r=tgt._root||{};for(const [k2,ax,obj] of [['y','y',R.root.position],['px','x',R.root.rotation],['rz','z',R.root.rotation],['ry','y',R.root.rotation]]){
    let s=R.spring.get('root'+k2);if(!s){s={v:0};R.spring.set('root'+k2,s)}const K=k2==='ry'?140:40,x=obj[ax],a=K*((r[k2]||0)-x)-2*.85*Math.sqrt(K)*s.v;s.v+=a*dt;obj[ax]=x+s.v*dt}}

  const L2=['L','R'],sg=n=>n==='L'?-1:1;
  const P={
    idle(t,f){const o={},sw=Math.sin(t*.8);L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.05,0,s*.04-sw*.03];o['legL'+n]=[.1,0,0];o['foot'+n]=[-.05,0,-s*.04+sw*.03];
        o['armU'+n]=[-.08+Math.sin(t*.9+i)*.04,0,s*.34];o['armF'+n]=[-.5,0,0];o['hand'+n]=[.1,0,0]});
      o.spine=[.03,0,sw*.03];o.head=[0,Math.sin(t*.35)*.3,0];o._root={y:-.012,px:.03,ry:f*.95,rz:sw*.025};return o},
    move(ph,f){const o={};L2.forEach((n,i)=>{const s=sg(n),p=ph+i*Math.PI;
        o['legU'+n]=[-.12-Math.sin(p)*.42,0,s*.05];o['legL'+n]=[.15+Math.max(0,Math.sin(p+1.7))*.95,0,0];o['foot'+n]=[-.05+Math.max(0,Math.sin(p+2.3))*.3,0,0];
        o['armU'+n]=[Math.sin(p)*.38,0,s*.3];o['armF'+n]=[-.55-Math.max(0,-Math.sin(p))*.3,0,0];o['hand'+n]=[.1,0,0]});
      o.spine=[.06,Math.sin(ph)*.08,0];o.chest=[.04,Math.sin(ph)*.06,0];o.head=[-.1,0,0];o._root={y:-.035+Math.abs(Math.cos(ph))*.045,px:.2,ry:f*1.15,rz:Math.sin(ph)*.035};return o},
    fall(t,f){const o={};L2.forEach((n,i)=>{const s=sg(n),p=t*1.6+i*Math.PI;
        o['legU'+n]=[-.4+Math.sin(p)*.18,0,s*.08];o['legL'+n]=[.75+Math.sin(p-1)*.22,0,0];o['foot'+n]=[.35,0,0];
        o['armU'+n]=[-.2,0,s*(1.35+Math.sin(t*1.2+i)*.08)];o['armF'+n]=[-.55,0,0];o['hand'+n]=[.2,0,0]});
      o.neck=[.15,0,0];o.head=[.15,0,0];o._root={y:.02,px:-.05,ry:f*1.05,rz:Math.sin(t*.7)*.08};return o},
    up(t,f){const o={};L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.75,0,s*.1];o['legL'+n]=[1.25,0,0];o['foot'+n]=[.4,0,0];
        o['armU'+n]=[-.15,0,s*2.2];o['armF'+n]=[-.35,0,0];o['hand'+n]=[.1,0,0]});
      o.neck=[-.15,0,0];o.head=[-.15,0,0];o._root={y:.05,px:-.08,ry:f*1.05};return o},
    dead(t,f){const o={};L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.5,0,s*.15];o['legL'+n]=[.9,0,0];o['foot'+n]=[.4,0,0];
        o['armU'+n]=[-.3,0,s*1.5];o['armF'+n]=[-.4,0,0];o['hand'+n]=[.3,0,0]});
      o.neck=[.4,0,0];o.head=[.3,0,0];o._root={y:0,px:.25,ry:f*.9};return o}};
  function mkChain(C){const pts=Array.from({length:C.n},()=>({p:new THREE.Vector3(),o:new THREE.Vector3()}));C.pts=pts;C.init=false;
  if(C.rad){C.meshes=C.rad.map(r=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,C.seg*.9,4,10),C.mat);scene.add(m);return m})}
  else{C.tube=new THREE.Mesh(new THREE.BufferGeometry(),C.mat);scene.add(C.tube)}}
function stepChain(C,dt,flow,lift=0){C.anchor.getWorldPosition(_v);const P=C.pts,n=C.n;
  // hose hangs from the surface tender: top end pinned above the screen, follows the diver sideways with lag
  if(!C.init){C.tx=_v.x*.7;P.forEach((q,i)=>{const k=i/(n-1);q.p.set(_v.x+(C.tx-_v.x)*k,_v.y+(C.topY-_v.y)*k,_v.z+(C.topZ-_v.z)*k);q.o.copy(q.p)});C.init=true}
  C.tx+=(_v.x*.7-C.tx)*Math.min(1,dt*.9);const top=new THREE.Vector3(C.tx,C.topY,C.topZ),seg=_v.distanceTo(top)*C.slack/(n-1);
  for(let i=1;i<n-1;i++){const q=P[i],vel=q.p.clone().sub(q.o).multiplyScalar(.9);q.o.copy(q.p);q.p.add(vel).addScaledVector(flow,dt*dt*1.2);q.p.y-=.6*dt*dt}
  for(let it=0;it<10;it++){P[0].p.copy(_v);P[n-1].p.copy(top);
    for(let i=1;i<n;i++){const a=P[i-1].p,b=P[i].p,d=b.clone().sub(a),l=d.length()||1e-4,c=(l-seg)/l*.5;if(i>1)a.addScaledVector(d,c);if(i<n-1)b.addScaledVector(d,-c)}}
  P[0].p.copy(_v);P[n-1].p.copy(top);
  C.tube.geometry.dispose();C.tube.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q=>q.p.clone())),64,C.r,8)}

  mkChain(R.hose);R.hose.tube.castShadow=true;
  // headlamp beam
  const h=9,coneG=new THREE.ConeGeometry(3.4,h,40,1,true);coneG.translate(0,-h/2,0);
  const coneM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,uniforms:{uOp:{value:0},uTime:U.uTime},
    vertexShader:`varying float vD;varying vec3 vN;varying vec3 vV;void main(){vD=-position.y/${h}.;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uOp,uTime;varying float vD;varying vec3 vN;varying vec3 vV;void main(){float e=pow(abs(dot(vN,vV)),1.5);float a=pow(1.-vD,2.2)*e*uOp*smoothstep(0.,.12,vD)*(1.+.04*sin(uTime*9.));gl_FragColor=vec4(vec3(1.,.95,.82),a);}`});
  const cone=new THREE.Mesh(coneG,coneM);cone.frustumCulled=false;scene.add(cone);
  const NB=34,bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.35,roughness:0,clearcoat:1,emissive:0x88ccff,emissiveIntensity:.15}),NB);
  bub.frustumCulled=false;scene.add(bub);const bs=Array.from({length:NB},()=>({life:9,x:0,y:-50,r:.03,ph:Math.random()*6}));
  return {g:R.g,R,P,drive:(T,dt)=>drive(R,T,dt),hoseStep:(dt,flow,lift)=>stepChain(R.hose,dt,flow,lift),hoseReset:()=>{R.hose.init=false},
    lampH:R.lampH,reg:R.mouth,lensM:R.lensM,cone,coneM,bub,bs,bi:0,bt:0,walk:0}})();


/* ---------- audio (WebAudio, synthesized) ---------- */
const AU={c:null,on:localStorage.getItem('dss-mute')!=='1',
  init(){if(this.c)return;try{const c=this.c=new (window.AudioContext||window.webkitAudioContext)();
    const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;const m=this.m=c.createGain();m.gain.value=this.on?.9:0;lp.connect(m);m.connect(c.destination);this.out=lp;
    const len=c.sampleRate*4,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);let l=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3.5}
    const src=c.createBufferSource();src.buffer=buf;src.loop=true;const f=this.amb=c.createBiquadFilter();f.type='lowpass';f.frequency.value=520;const g=c.createGain();g.gain.value=.3;src.connect(f);f.connect(g);g.connect(m);src.start();
    const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.09;lg.gain.value=.12;lfo.connect(lg);lg.connect(g.gain);lfo.start();
    const o=c.createOscillator(),og=c.createGain();o.frequency.value=46;og.gain.value=.045;o.connect(og);og.connect(m);o.start();
    const wl=c.sampleRate,wb=c.createBuffer(1,wl,c.sampleRate),wd=wb.getChannelData(0);for(let i=0;i<wl;i++)wd[i]=Math.random()*2-1;this.wb=wb}catch(e){this.c=null}},
  tone(f0,f1,dur,type='sine',vol=.2,delay=0){const c=this.c;if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur+.05)},
  noise(dur,fc,q,vol,type='bandpass'){const c=this.c;if(!c)return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.wb;f.type=type;f.frequency.value=fc;f.Q.value=q;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(this.out);s.start(t,Math.random()*.4);s.stop(t+dur+.05)},
  depth(d){if(this.amb)this.amb.frequency.value=Math.max(150,520-d*1.7)},
  toggle(){this.on=!this.on;localStorage.setItem('dss-mute',this.on?'0':'1');if(this.m)this.m.gain.value=this.on?.9:0;$('mute').textContent=this.on?'♪':'✕'}};
$('mute').textContent=AU.on?'♪':'✕';
const SFX={land:()=>{AU.noise(.14,260,1,.35,'lowpass');AU.tone(130,55,.16,'sine',.22)},
  heal:()=>{AU.tone(660,990,.18,'sine',.1);AU.tone(990,1320,.22,'sine',.07,.08)},
  hurt:()=>{AU.tone(240,70,.35,'sawtooth',.16);AU.noise(.3,900,.8,.32)},
  boing:()=>{AU.tone(150,540,.3,'sine',.25);AU.tone(300,900,.2,'triangle',.05)},
  creak:()=>{AU.tone(120,70,.45,'sawtooth',.05);AU.noise(.3,500,3,.12)},
  crumble:()=>{AU.noise(.6,650,.7,.4);AU.tone(90,40,.4,'triangle',.12)},
  current:()=>AU.noise(.5,1500,.6,.14),
  die:()=>AU.drown(),
  air:()=>{for(let i=0;i<5;i++)AU.bubble(AU.c?AU.c.currentTime+i*.045:0,500+i*140+Math.random()*80,.16,.04)},
  zap:()=>{AU.tone(1400,300,.25,'square',.06);AU.noise(.3,3000,2,.12)},
  bite:()=>{AU.noise(.25,180,1,.5,'lowpass');AU.tone(90,40,.3,'sawtooth',.2)},
  gasp:()=>{AU.bubble(AU.c?AU.c.currentTime:0,180,.3,.08);AU.noise(.35,600,1,.12)},
  beep:()=>AU.tone(1180,1150,.09,'square',.035),
  tangle:()=>{AU.noise(.35,380,2,.2,'lowpass');AU.tone(160,95,.3,'triangle',.12)},
  eel:()=>{AU.tone(420,260,.35,'sawtooth',.05);AU.noise(.4,1200,1.5,.08)},
  coin:k=>{const b=k==='chest'?880:k==='vase'?700:1046;AU.tone(b,b*1.5,.12,'triangle',.12);AU.tone(b*1.5,b*2,.18,'sine',.09,.07);if(k==='chest')AU.tone(b*2,b*2.67,.3,'sine',.08,.15)},
  bank:()=>{[523,659,784,1046].forEach((f,i)=>AU.tone(f,f,.22,'triangle',.11,i*.08));SFX.air()}};
// drowning: a stream of bubble "blub" pops that slows, drops in pitch and fades out
AU.bubble=function(at,f,vol,len=.06){if(!this.c)return;const c=this.c,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*2.8,at+len);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.006);g.gain.exponentialRampToValueAtTime(.0008,at+len+.05);o.connect(g);g.connect(this.out);o.start(at);o.stop(at+len+.08)};
AU.drown=function(){const c=this.c;if(!c)return;const t0=c.currentTime+.02;
  this.bubble(t0,150,.42,.09);this.bubble(t0+.11,120,.36,.1);
  let at=t0+.24;for(let i=0;i<30;i++){const fade=Math.exp(-i/8.5),f=230+Math.random()*240-i*4;
    this.bubble(at,f,.34*fade,.045+Math.random()*.03);if(Math.random()<.35)this.bubble(at+.03,f*1.5,.16*fade,.035);
    at+=.075+Math.random()*.06+i*.005}
  const s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=this.wb;s.loop=true;fl.type='lowpass';fl.frequency.setValueAtTime(420,t0);fl.frequency.exponentialRampToValueAtTime(120,at);
  gn.gain.setValueAtTime(.22,t0);gn.gain.exponentialRampToValueAtTime(.001,at+.3);s.connect(fl);fl.connect(gn);gn.connect(this.out);s.start(t0);s.stop(at+.4)};

/* ---------- game state ---------- */
// sink speed grows geometrically with depth: x1.014 per floor (≈x2 every 50 floors), capped so it stays playable
const SPD0=1.15,SPR=1.014,SPMAX=5.4,speedAt=sc=>Math.min(SPMAX,SPD0*Math.pow(SPR,sc/2.1));
const MOVE=4.4,GRAV=26,MAXF=12,SPRING=10,CONV=2.1,HEAD=1.1,XW=4.2-.24,FLOORH=2.1;
let o2=100,o2t=0,beepT=0,nextWreck=50,plats=[],state='title',scroll=0,playT=0,spd=0,hp=10,dieT=0,shake=0,best=+localStorage.getItem('dss-best')||0,deathWhy='';
const pl={stun:0,x:0,y:0,vy:0,prevY:0,on:null,ignore:null,inv:0,face:1,walk:0,vx:0,dead:false};
const depth=()=>10+scroll*.9,floorN=()=>Math.floor(scroll/FLOORH)+1;
function pickType(){const d=depth(),sp=.14+Math.min(.12,d/1500),r=Math.random();const last=plats.length?plats[plats.length-1].type:'';
  if(d>=nextWreck-2){nextWreck+=50;return 'wreck'}
  if(Q.get('force'))return Q.get('force');
  const tbl=[['spike',sp],['plank',.17],['jelly',.14],['current',.17],['anem',d>=40?.11:0]];let a=0;for(const [k,p] of tbl){a+=p;if(r<a)return (k==='spike'&&last==='spike')?'rock':k}return 'rock'}
function spawn(y,type){type=type||pickType();const d=depth(),w=type==='wreck'?5.0:[2.3,2.8,3.2][(Math.random()*3)|0],lim=4.2-w/2-.15,x=(Math.random()*2-1)*lim;const p=new Plat(type,w,x,y,Math.random()<.5?1:-1);plats.push(p);
  if(type!=='spike'&&type!=='wreck'&&plats.length>3&&Math.random()<.2)addAir(p);
  if(d>=50&&type!=='wreck'&&type!=='anem'&&Math.random()<Math.min(.45,.2+(d-50)/400))p.drift={x0:x,A:Math.min(lim,.5+Math.random()*.8),w:.5+Math.random()*.45,ph:Math.random()*6,lim};
  lootFor(p);return p}
function fillPlats(){let low=plats.length?plats[plats.length-1].y:2;while(low>-9.6+2.4){const gap=1.85+Math.random()*.55;low-=gap;spawn(low)}}
function reset(){for(const p of plats)p.dispose();plats=[];scroll=SKIP;playT=SKIP/2;hp=10;o2=100;o2t=0;nextWreck=Math.max(50,Math.ceil((10+SKIP*.9+1)/50)*50);EVS.reset();TG.reset();if(Q.get('tg'))TG.v=+Q.get('tg');EEL.reset();LOOT.reset();if(Q.get('carry')){LOOT.cn=6;LOOT.cv=+Q.get('carry')}basket.on=false;basket.g.position.y=-60;dieT=0;pl.dead=false;
  const s=new Plat('rock',3.2,0,1.2);plats.push(s);spawn(-.75,'rock');fillPlats();
  Object.assign(pl,{stun:0,x:0,y:1.2,vy:0,prevY:1.2,on:s,ignore:null,inv:0,face:1,walk:0,vx:0});s.used=true;DV.g.rotation.set(0,0,0);DV.g.visible=true;DV.hoseReset();hud(true)}

/* ---------- input ---------- */
const keys={},ptr=new Map();
addEventListener('keydown',e=>{const k=e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(k))e.preventDefault();keys[k.toLowerCase()]=true;
  if((k===' '||k==='Enter')&&(state==='title'||(state==='over'&&dieT>1.6)))start();
  if(k==='p'||k==='P'||k==='Escape')togglePause();if(k==='m'||k==='M')AU.toggle()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;ptr.clear();if(state==='play')togglePause()});
const dirOf=e=>{const tc=e.target.closest&&e.target.closest('.tc');if(tc)return tc.id==='btnL'?-1:1;const r=wrap.getBoundingClientRect();return e.clientX<r.left+r.width/2?-1:1};
wrap.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.target.closest('.ov'))return;AU.init();ptr.set(e.pointerId,dirOf(e));try{wrap.setPointerCapture(e.pointerId)}catch(_){};e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(ptr.has(e.pointerId)){const r=wrap.getBoundingClientRect();ptr.set(e.pointerId,e.clientX<r.left+r.width/2?-1:1)}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])wrap.addEventListener(ev,e=>ptr.delete(e.pointerId));
function inputDir(){if(DEMO)return autopilot();let d=0;if(keys.arrowleft||keys.a)d-=1;if(keys.arrowright||keys.d)d+=1;for(const v of ptr.values())d+=v;return Math.sign(d)}
function autopilot(){const c=plats.filter(p=>p.solid&&p.type!=='spike'&&p!==pl.on&&p.y<pl.y-.3&&p.y>-7.2);
  let tg=null,bc=1e9;for(const p of c){const cost=(pl.y-p.y)+Math.max(0,Math.abs(p.x-pl.x)-p.w/2)*.9;if(cost<bc){bc=cost;tg=p}}if(!tg)return 0;const dx=tg.x-pl.x;
  if(pl.on){const o=pl.on,ex=[-1,1].map(s=>({s,x:o.x+s*(o.w/2+.35)})).filter(e=>Math.abs(e.x)<XW);if(!ex.length)return 0;
    ex.sort((a,b)=>Math.abs(a.x-tg.x)-Math.abs(b.x-tg.x));return ex[0].s}
  if(pl.left&&pl.y>pl.left.y-.35&&Math.abs(pl.x-pl.left.x)<pl.left.w/2+.3)return pl.exitDir;
  return Math.abs(dx)>.12?Math.sign(dx):0}
$('btnL').style.display=$('btnR').style.display=(matchMedia('(pointer:coarse)').matches||DEMO)?'flex':'none';
$('startBtn').onclick=()=>start();$('againBtn').onclick=()=>start();$('mute').onclick=e=>{e.stopPropagation();AU.init();AU.toggle()};
$('pause').addEventListener('pointerdown',()=>togglePause());
function start(){AU.init();if(AU.c&&AU.c.state==='suspended')AU.c.resume();if(state!=='title')reset();state='play';$('title').classList.add('hide');$('over').classList.add('hide')}
function togglePause(){if(state==='play'){state='pause';$('pause').classList.remove('hide')}else if(state==='pause'){state='play';$('pause').classList.add('hide')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')togglePause()});

/* ---------- HUD / feedback ---------- */
const hpEl=$('hp');hpEl.innerHTML='<i></i>'.repeat(10);const hpIs=[...hpEl.children];let lastHud='';
const o2f=$('o2f'),o2w=$('o2');function o2hud(){o2f.style.width=o2.toFixed(1)+'%';o2w.classList.toggle('low',o2<25)}
function hud(force){o2hud();lootHud();const f=floorN(),d=Math.round(depth()),key=hp+'|'+f+'|'+d;if(!force&&key===lastHud)return;lastHud=key;
  hpIs.forEach((el,i)=>el.classList.toggle('off',i>=hp));hpEl.classList.toggle('low',hp<=3);
  $('floor').textContent=String(f).padStart(3,'0');$('depth').textContent=d+'m';$('zone').textContent=d<40?'陽光帶':d<120?'微光帶':'午夜帶'}
function flash(col){const f=$('flash');f.style.transition='none';f.style.background=col;f.style.opacity='.42';void f.offsetWidth;f.style.transition='opacity .5s ease-out';f.style.opacity='0'}
function pop(txt,col){const v=new THREE.Vector3(pl.x,pl.y+1.35,0).project(cam);const el=document.createElement('div');el.className='pop';el.textContent=txt;el.style.color=col;
  el.style.left=((v.x+1)/2*100)+'%';el.style.top=((1-v.y)/2*100)+'%';wrap.appendChild(el);setTimeout(()=>el.remove(),950)}
function heal(){if(hp<10){hp++;pop('+1','#9ff5d8');SFX.heal()}}
const EV=[];function hurt(n,why){EV.push(why+'@'+scroll.toFixed(1)+':'+(pl.on?pl.on.type:'air')+':'+pl.y.toFixed(2));if(!GOD)hp=Math.max(0,hp-n);pl.inv=1.1;shake=.35;if(!GOD)flash('radial-gradient(ellipse at 50% 50%,rgba(255,40,30,.15),rgba(200,0,0,.9))');pop('−'+n,'#ff8a7a');SFX.hurt();
  if(navigator.vibrate)try{navigator.vibrate(80)}catch(_){};if(hp<=0)die(why)}
function die(why){if(state!=='play')return;EV.push('DIE '+why);state='over';dieT=0;pl.dead=true;deathWhy=why;SFX.die();const f=floorN();if(f>best){best=f;localStorage.setItem('dss-best',best)}LOOT.lost=Math.round(LOOT.cv*LOOT.mult());if(LOOT.bank>LOOT.best){LOOT.best=LOOT.bank;localStorage.setItem('dss-loot',LOOT.best)}}
function showOver(){$('overTitle').textContent=deathWhy==='fall'?'墜入深淵':deathWhy==='o2'?'氧氣耗盡':'體力耗盡';
  $('overReason').textContent=deathWhy==='fall'?'下方還沒有落腳點，潛水員沉入了黑暗之中。':deathWhy==='o2'?'送進頭盔的空氣不夠了。穿過氣泡、踩上沉船補充，也別讓送氣管纏太多圈。':deathWhy==='angler'?'那道光不是落腳點，是鮟鱇魚的誘餌。':deathWhy==='anem'?'海葵收起觸手時，底下的刺毒很痛。':deathWhy==='ceil'?'被天花板的鋼筋刺傷太多次了。':'被海膽與鋼筋刺傷太多次了。';
  $('oFloor').textContent=floorN();$('oDepth').textContent=Math.round(depth())+'m';$('oBest').textContent=LOOT.bank;$('oRec').textContent='最佳紀錄：'+best+' 層 · 打撈 '+LOOT.best;$('oLost').textContent=LOOT.lost>0?'沒送上去的寶物（價值 '+LOOT.lost+'）跟著沉入海底了。':'';$('over').classList.remove('hide')}

/* ---------- physics ---------- */
function land(p){pl.on=p;pl.last=p;pl.vy=0;pl.y=p.y;pl.ignore=null;
  if(p.type==='spike'){if(!p.used){p.used=true;hurt(5,'spike')}SFX.land();return}
  if(p.type==='wreck'&&!p.used){p.used=true;heal();o2=100;setTimeout(()=>pop('氧氣補滿','#8ff0ff'),250);SFX.air();SFX.land();return}
  if(p.type==='anem'&&p.danger){SFX.land();return}
  if(!p.used){p.used=true;heal()}
  if(p.type==='jelly'){pl.on=null;pl.vy=SPRING*(depth()>120?.82:1);p.sq=1;SFX.boing();return}
  if(p.type==='plank'&&!p.crack){p.crack=depth()>100?.28:.42;SFX.creak()}
  if(p.type==='current')SFX.current();SFX.land()}
function step(dt){playT+=dt;spd=speedAt(scroll);const lift=spd*dt;scroll+=lift;
  for(const p of plats)if(p.drift){const D=p.drift,nx=Math.max(-D.lim,Math.min(D.lim,D.x0+Math.sin(playT*D.w+D.ph)*D.A));if(pl.on===p)pl.x+=nx-p.x;p.x=nx}
  for(const p of plats){p.prevY=p.y;p.y+=lift;if(p.crack>0){p.crack-=dt;if(p.crack<=0){p.crack=-1;p.crumble();SFX.crumble();if(pl.on===p)pl.on=null}}}
  pl.stun=Math.max(0,pl.stun-dt);const inp=pl.stun>0?0:inputDir();TG.step(dt,inp);if(inp)pl.face=inp;let vx=inp*MOVE*(1+(spd-SPD0)*.22);pl.inv=Math.max(0,pl.inv-dt);
  if(pl.on){const p=pl.on;if(p.type==='current')vx+=p.dir*CONV;pl.x+=vx*dt;pl.y=p.y;pl.prevY=pl.y;if(Math.abs(pl.x-p.x)>p.w/2+.12){pl.on=null;pl.vy=0;pl.left=p;pl.exitDir=Math.sign(pl.x-p.x)}}
  else{pl.prevY=pl.y;pl.vy=Math.max(-MAXF,pl.vy-GRAV*dt);pl.x+=vx*dt;pl.y+=pl.vy*dt;
    if(pl.vy<=0)for(const p of plats){if(!p.solid||p===pl.ignore)continue;if(Math.abs(pl.x-p.x)<=p.w/2+.12&&pl.prevY>=p.prevY-.06&&pl.y<=p.y){land(p);break}}}
  pl.x=Math.max(-XW,Math.min(XW,pl.x));pl.vx=vx;
  if(pl.y+HEAD>=CEIL){if(pl.inv<=0)hurt(5,'ceil');if(state!=='play')return;pl.ignore=pl.on||pl.last;pl.on=null;pl.vy=Math.min(pl.vy,-2);pl.y=CEIL-HEAD-.01}
  if(pl.ignore&&pl.y<pl.ignore.y-.4)pl.ignore=null;
  if(pl.on&&pl.on.type==='anem'&&pl.on.danger&&!pl.on.hitThis){pl.on.hitThis=true;hurt(3,'anem');if(state!=='play')return}
  for(const p of plats){const A=p.air;if(A&&!A.got&&Math.abs(pl.x-(p.x+A.x))<.4&&Math.abs(pl.y+.55-(p.y+A.y))<.75){A.got=true;o2=Math.min(100,o2+24);pop('+O₂','#8ff0ff');SFX.air()}}
  const d_=depth();o2-=dt*1.4*(spd/SPD0)*(1+(d_-10)/400)*TG.drain();if(o2<=0){o2=0;o2t-=dt;if(o2t<=0){o2t=1.4;if(!GOD){hp=Math.max(0,hp-1);pop('−1','#ff8a7a');flash('radial-gradient(ellipse at 50% 50%,rgba(20,40,80,.1),rgba(10,20,60,.9))');SFX.gasp();if(hp<=0){die('o2');return}}}}else o2t=.6;
  if(o2<25){beepT-=dt;if(beepT<=0){beepT=o2<10?.5:1;SFX.beep()}}
  EVS.step(dt,lift);if(state!=='play')return;EEL.step(dt,lift);lootStep();
  if(pl.y<-8.7){if(GOD){pl.y=2.8;pl.vy=0}else die('fall')}
  while(plats.length&&plats[0].y>7.6){plats.shift().dispose()}fillPlats()}

/* ---------- oxygen: air-bubble pickups attached to platforms ---------- */
function addAir(P){const g=new THREE.Group(),lx=(Math.random()-.5)*(P.w-.6);g.position.set(lx,.85,.15);P.root.add(g);
  const N=9,im=new THREE.InstancedMesh(cg('airB',()=>new THREE.SphereGeometry(1,12,8)),M.airB,N),o=new THREE.Object3D();im.frustumCulled=false;g.add(im);P.disp.push(im);
  const bs=Array.from({length:N},(_,i)=>[(Math.random()-.5)*.28,(Math.random()-.5)*.3,(Math.random()-.5)*.2,i===0?.11:.03+Math.random()*.06,Math.random()*6]);
  const sp=new THREE.Sprite(M.airGlow);sp.scale.setScalar(1.1);g.add(sp);
  P.air={g,x:lx,y:.85,got:false,t:0};
  P.ups.push((t,dt)=>{const A=P.air;if(A.got){A.t+=dt;g.scale.setScalar(1+A.t*3);g.position.y+=dt*2.5;sp.material=M.airGlow;if(A.t>.35)g.visible=false}
    bs.forEach(([x,y,z,r,ph],i)=>{o.position.set(x+Math.sin(t*2+ph)*.03,y+Math.sin(t*2.6+ph)*.05,z);o.scale.setScalar(r*(1+.08*Math.sin(t*5+ph)));o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.instanceMatrix.needsUpdate=true})}

/* ---------- zone creatures & events ---------- */
const EVS=(()=>{
  // sunlight zone: a dense school of fish sweeps across in front of the camera
  const NF=150,fish=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),new THREE.MeshStandardMaterial({color:0xd8e6ec,metalness:.9,roughness:.22}),NF);fish.frustumCulled=false;scene.add(fish);
  const fo=Array.from({length:NF},()=>{const a=Math.random()*6.28,r=Math.sqrt(Math.random());return [Math.cos(a)*r*2.6,Math.sin(a)*r*1.1,(Math.random()-.5)*1.4,Math.random()*6]});
  const school={on:false,x:-50,y:0,dir:1,cd:5};
  // twilight zone: small stinging jellyfish drift upward
  const jel=[];for(let i=0;i<6;i++){const g=new THREE.Group();g.position.set(0,-60,0);scene.add(g);
    const bell=new THREE.Mesh(cg('sjb',()=>{const pr=[];for(let k=0;k<=16;k++){const a=k/16*Math.PI/2;pr.push(new THREE.Vector2(.2*Math.sin(a),.16*Math.cos(a)))}return new THREE.LatheGeometry(pr,28)}),M.sjelly);g.add(bell);
    const core=new THREE.Mesh(cg('sjc',()=>new THREE.SphereGeometry(.07,12,8)),M.sjcore);core.position.y=.05;g.add(core);
    const tl=new THREE.LineSegments(cg('sjt',()=>{const pts=[];for(let k=0;k<10;k++){const a=k/10*Math.PI*2;for(let s=0;s<6;s++){pts.push(Math.cos(a)*.17,-s*.12,Math.sin(a)*.17,Math.cos(a)*.17,-(s+1)*.12,Math.sin(a)*.17)}}
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));return g2}),M.stent);tl.frustumCulled=false;g.add(tl);
    jel.push({g,bell,on:false,x:0,y:-60,ph:Math.random()*6,stung:false})}
  const jcd={t:4};
  // midnight zone: anglerfish lure hanging in empty water — a trap that looks like a glowing foothold
  const ag=new THREE.Group();ag.position.set(0,-60,-.2);scene.add(ag);
  const body=new THREE.Mesh(new THREE.SphereGeometry(.62,32,20),M.angBody);body.scale.set(1.25,.9,.85);
  const bodyG=new THREE.Group();bodyG.add(body);ag.add(bodyG);
  const jaw=new THREE.Mesh(new THREE.SphereGeometry(.5,24,12,0,Math.PI*2,Math.PI*.55,Math.PI*.45),M.angBody);jaw.position.set(-.3,-.12,0);jaw.rotation.z=-.3;bodyG.add(jaw);
  const teeth=new THREE.InstancedMesh(new THREE.ConeGeometry(.018,.13,5),M.tooth,18),to=new THREE.Object3D();
  for(let i=0;i<18;i++){const a=i/17*Math.PI-Math.PI/2,up=i%2;to.position.set(-.72,up?.02:-.2,Math.sin(a)*.38);to.rotation.set(0,0,up?Math.PI:0);to.updateMatrix();teeth.setMatrixAt(i,to.matrix)}bodyG.add(teeth);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),M.angEye);eye.position.set(-.45,.25,.32);bodyG.add(eye);
  const ill=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(-.3,.5,0),vec3(-.6,1.0,0),vec3(-1.1,1.05,.05),vec3(-1.35,.62,.1)]),24,.012,6),M.angBody);bodyG.add(ill);
  const lure=new THREE.Mesh(new THREE.SphereGeometry(.075,16,10),M.lure);ag.add(lure);
  const halo=new THREE.Sprite(M.lureHalo);halo.scale.set(.9,.9,1);lure.add(halo);
  const flat=new THREE.Sprite(M.lureHalo);flat.scale.set(2.6,.32,1);flat.position.y=-.12;lure.add(flat);
  const ang={on:false,x:0,y:-60,side:1,bite:0,cd:6};
  const self={school,jel,ang,
    reset(){school.on=false;school.cd=6;jel.forEach(j=>{j.on=false;j.g.position.y=-60});jcd.t=4;ang.on=false;ang.cd=7;ag.position.y=-60},
    step(dt,lift){const d=depth();
      // fish school
      school.cd-=dt;if(!school.on&&school.cd<=0&&d<40){school.on=true;school.dir=Math.random()<.5?1:-1;school.x=-school.dir*13;school.y=-3+Math.random()*6}
      if(school.on){school.x+=school.dir*5.2*dt;school.y+=lift*.3;if(Math.abs(school.x)>14){school.on=false;school.cd=11+Math.random()*7}}
      // stinging jellies
      jcd.t-=dt;if(jcd.t<=0&&d>=40&&d<135){jcd.t=6+Math.random()*4;let n=2+(Math.random()*3|0);for(const j of jel){if(n<=0)break;if(j.on)continue;j.on=true;j.stung=false;j.x=(Math.random()*2-1)*3.4;j.y=-9-Math.random()*1.5;n--}}
      for(const j of jel){if(!j.on)continue;j.y+=lift+(.55+.25*Math.sin(time*2.3+j.ph))*dt;j.x+=Math.sin(time*.7+j.ph)*.25*dt;if(j.y>8){j.on=false;j.g.position.y=-60;continue}
        if(!j.stung&&!pl.dead&&Math.hypot(j.x-pl.x,(j.y-.05)-(pl.y+.55))<.5){j.stung=true;sting()}}
      // anglerfish trap
      ang.cd-=dt;if(!ang.on&&ang.cd<=0&&d>=130){const y=-9.3;for(let k=0;k<14;k++){const x=(Math.random()*2-1)*3.3;
          if(plats.every(p=>Math.abs(p.y-y)>1.5||Math.abs(x-p.x)>p.w/2+.8)){Object.assign(ang,{on:true,x,y,side:x>0?-1:1,bite:0});break}}if(!ang.on)ang.cd=1}
      if(ang.on){ang.y+=lift;if(ang.bite>0)ang.bite+=dt;
        if(!ang.bite&&!pl.dead&&Math.hypot(ang.x-pl.x,ang.y-(pl.y+.5))<.62){ang.bite=.001;bite()}
        if(ang.y>8||ang.bite>1.4){ang.on=false;ang.cd=9+Math.random()*6;ag.position.y=-60}}},
    vis(t,dt){const d=depth();
      // school
      if(school.on){fo.forEach(([x,y,z,ph],i)=>{to.position.set(school.x+x+Math.sin(t*1.3+ph)*.25,school.y+y+Math.sin(t*1.7+ph)*.15,3.2+z);to.rotation.set(0,school.dir>0?Math.PI/2:-Math.PI/2,Math.sin(t*12+ph)*.15);to.scale.set(.05,.03,.15);to.updateMatrix();fish.setMatrixAt(i,to.matrix)});fish.instanceMatrix.needsUpdate=true;fish.visible=true}
      else fish.visible=false;
      M.sjelly.emissiveIntensity=.4+E.bio*1.6;M.sjcore.emissiveIntensity=.8+E.bio*2;
      for(const j of jel){if(!j.on)continue;const pu=Math.sin(t*3+j.ph);j.g.position.set(j.x,j.y,.15);j.bell.scale.set(1+.12*pu,1-.18*pu,1+.12*pu);j.g.rotation.z=Math.sin(t*.9+j.ph)*.15}
      if(ang.on){const b=ang.bite,lunge=b>0?Math.min(1,b*6):0,leave=b>.45?(b-.45):0;ag.position.set(ang.x,ang.y,-.2-leave*3);ag.scale.setScalar(1);
        bodyG.position.set(-ang.side*(1.25-lunge*1.05)-ang.side*leave,-.45+lunge*.35,-.35+lunge*.35);bodyG.rotation.y=ang.side>0?0:Math.PI;jaw.rotation.z=-.3-lunge*.6+(b>.3?.6:0);
        lure.position.set(Math.sin(t*1.1)*.05,Math.sin(t*1.7)*.06,0);lure.visible=b<.25;anglerL.intensity=b<.25?3.2+.8*Math.sin(t*3):0;anglerL.color.set(0xb8ffd0);anglerL.position.set(ang.x,ang.y,.2)}
      else if(ag.position.y>-50)ag.position.y=-60}};
  return self})();
function sting(){if(GOD)return;pl.stun=1.0;shake=.2;flash('radial-gradient(ellipse at 50% 50%,rgba(120,220,255,.15),rgba(60,160,255,.8))');pop('麻痺','#9fdcff');SFX.zap()}
function bite(){hurt(3,'angler');SFX.bite()}

/* ---------- plan 1: air-hose tangling + hose-biting eel ---------- */
const TG={v:0,lastDir:0,lastRev:-9,steady:0,
  reset(){this.v=0;this.lastDir=0;this.lastRev=-9;this.steady=0},
  // called every physics step with the current input direction
  step(dt,inp){if(!inp){return}
    if(pl.on&&this.lastDir&&inp!==this.lastDir){const before=Math.floor(this.v),quick=playT-this.lastRev<2.2;this.v=Math.min(4,this.v+(quick?.55:.18));this.lastRev=playT;this.steady=0;
      if(Math.floor(this.v)>before){pop(this.v>=4?'送氣管纏死了！':'送氣管纏住了','#ffcf7a');SFX.tangle()}}
    else{this.steady+=dt;if(this.steady>.45&&this.v>0){const before=Math.ceil(this.v);this.v=Math.max(0,this.v-dt*.6);if(Math.ceil(this.v)<before&&before>0)pop('解開一圈','#bff4ff')}}
    this.lastDir=inp},
  drain(){return 1+this.v*.32}};
const knotM=new THREE.MeshStandardMaterial({color:0x1a1c1e,roughness:.5,emissive:0x000000});
const knots=Array.from({length:4},()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(.085,.03,10,24),knotM);m.visible=false;m.castShadow=true;scene.add(m);return m});
function knotVis(t){const P=DV.R.hose.pts,n=Math.ceil(TG.v-.05);knotM.emissive.setHex(TG.v>=3?0x401008:0);knotM.emissiveIntensity=TG.v>=3?.6+.4*Math.sin(t*8):0;
  knots.forEach((k,i)=>{k.visible=i<n&&DV.g.visible;if(!k.visible)return;const a=P[3+i*2].p,b=P[4+i*2].p;k.position.copy(a).lerp(b,.5);_v.copy(b).sub(a).normalize();k.quaternion.setFromUnitVectors(vec3(0,0,1),_v);k.rotateZ(t*.5+i);
    const s=i<Math.floor(TG.v)?1:Math.max(.3,TG.v-Math.floor(TG.v));k.scale.setScalar(s)})}
// moray eel that lunges at the hose: dodge by moving the diver so the hose swings away
const EEL=(()=>{const g=new THREE.Group();g.position.y=-60;g.scale.setScalar(1.7);scene.add(g);
  const bodyM=new THREE.MeshStandardMaterial({color:0x6a7a3a,roughness:.5,metalness:.1,emissive:0x1a2008}),eyeM=new THREE.MeshStandardMaterial({color:0x110000,emissive:0xff3020,emissiveIntensity:2});
  const segs=[];for(let i=0;i<9;i++){const r=.085*(1-i/11),m=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),bodyM);m.scale.set(1.6,1,1);g.add(m);segs.push(m)}
  const jaw=new THREE.Mesh(new THREE.ConeGeometry(.06,.16,10),bodyM);jaw.rotation.z=Math.PI/2;segs[0].add(jaw);jaw.position.x=-.12;
  for(const z of [-.04,.04]){const e=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),eyeM);e.position.set(-.05,.04,z);segs[0].add(e)}
  const E={on:false,cd:18,t:0,side:1,tx:0,ty:0,hit:false,warned:false,g};
  E.reset=()=>{E.on=false;E.cd=Q.has('eel')?0:16;g.position.y=-60};
  const hoseXAt=y=>{const P=DV.R.hose.pts;let best=P[0].p;for(const q of P)if(Math.abs(q.p.y-y)<Math.abs(best.y-y))best=q.p;return best.x};
  E.step=(dt,lift)=>{const d=depth();E.cd-=dt;
    if(!E.on&&E.cd<=0&&d>=60&&!pl.dead){E.on=true;E.t=0;E.hit=false;E.warned=false;E.side=Math.random()<.5?1:-1;E.ty=pl.y+1.55;E.tx=hoseXAt(E.ty);pop('！','#ff7a5a');SFX.eel()}
    if(!E.on)return;E.t+=dt;if(!E.hit)E.ty=pl.y+1.55;else E.ty+=lift;
    if(!E.hit&&E.t>=1.7){E.hit=true;const hx=hoseXAt(E.ty);
      if(Math.abs(hx-E.tx)<.6&&!GOD){o2=Math.max(0,o2-18);TG.v=Math.min(4,TG.v+1);pop('送氣管被咬了！','#ff9a7a');shake=.3;SFX.bite();flash('radial-gradient(ellipse at 50% 30%,rgba(255,120,60,.1),rgba(160,40,0,.7))');E.bit=true}
      else{pop('躲開了','#bff4ff');E.bit=false}}
    if(E.t>3.6||(E.ty>9)){E.on=false;E.cd=Math.max(9,20-(d-60)/40)+Math.random()*8;g.position.y=-60}};
  E.vis=t=>{if(!E.on)return;const k=Math.min(1,E.t/1.7),ease=1-Math.pow(1-k,3),leave=Math.max(0,E.t-1.9);
    const sx=E.tx+E.side*(5.5*(1-ease))-E.side*leave*3.2,sy=E.ty+(E.bit&&E.t>1.7&&E.t<2.4?Math.sin(t*40)*.03:0);g.position.set(sx,sy,-.15);g.rotation.y=E.side>0?0:Math.PI;
    eyeM.emissiveIntensity=1.5+Math.sin(t*14)*1;
    segs.forEach((m,i)=>{m.position.set(i*.13,Math.sin(t*9-i*.8)*.035*(i/3),0)})};
  return E})();

/* ---------- plan 2: salvage treasure, carry multiplier, send up from wrecks ---------- */
const LOOT={cn:0,cv:0,bank:0,lost:0,best:+localStorage.getItem('dss-loot')||0,
  mult(){return Math.min(3,1+this.cn*.1)},
  reset(){this.cn=0;this.cv=0;this.bank=0;this.lost=0}};
const gold=new THREE.MeshStandardMaterial({color:0xffc847,metalness:1,roughness:.25,emissive:0x2a1800}),
  terra=new THREE.MeshStandardMaterial({color:0xa4532c,roughness:.8}),woodC=new THREE.MeshStandardMaterial({color:0x4a2c16,roughness:.75}),
  goldGlow=new THREE.SpriteMaterial({map:TEX.sprite,color:0xffd27a,blending:THREE.AdditiveBlending,opacity:.6,depthWrite:false});
const LOOTDEF={coin:{v:10,name:'金幣'},vase:{v:40,name:'古陶罐'},chest:{v:120,name:'寶箱'}};
function addLoot(P,kind){const g=new THREE.Group(),lx=(Math.random()-.5)*(P.w-.7);g.position.set(lx,0,.18);P.root.add(g);
  if(kind==='coin'){const im=new THREE.InstancedMesh(cg('coin',()=>new THREE.CylinderGeometry(.045,.045,.012,16)),gold,11),o=new THREE.Object3D();P.disp.push(im);
    for(let i=0;i<11;i++){const a=Math.random()*6.28,r=Math.random()*.09;o.position.set(Math.cos(a)*r,.008+i*.009*(i<6?1:.4),Math.sin(a)*r*.7);o.rotation.set((Math.random()-.5)*.6,0,(Math.random()-.5)*.6);o.updateMatrix();im.setMatrixAt(i,o.matrix)}g.add(im)}
  else if(kind==='vase'){const v=new THREE.Mesh(cg('vase',()=>{const pr=[[0,0],[.05,0],[.075,.06],[.085,.12],[.07,.2],[.035,.26],[.03,.3],[.045,.32],[.04,.33],[0,.33]].map(([r,y])=>new THREE.Vector2(r,y));return new THREE.LatheGeometry(pr,20)}),terra);v.rotation.z=.25;v.position.y=-.01;g.add(v)}
  else{const b=new THREE.Mesh(cg('chestB',()=>new THREE.BoxGeometry(.32,.17,.2)),woodC);b.position.y=.085;g.add(b);
    const lid=new THREE.Mesh(cg('chestL',()=>new THREE.CylinderGeometry(.1,.1,.32,14,1,false,0,Math.PI)),woodC);lid.rotation.set(0,0,Math.PI/2);lid.rotation.order='ZXY';lid.position.set(0,.17,0);g.add(lid);
    for(const x of [-.11,.11]){const band=new THREE.Mesh(cg('band',()=>new THREE.BoxGeometry(.03,.18,.21)),gold);band.position.set(x,.09,0);g.add(band)}
    const lock=new THREE.Mesh(cg('lock',()=>new THREE.BoxGeometry(.05,.05,.02)),gold);lock.position.set(0,.15,.105);g.add(lock)}
  const sp=new THREE.Sprite(goldGlow);sp.scale.setScalar(kind==='chest'?.9:.6);sp.position.y=.12;g.add(sp);
  const d=depth();P.loot={g,x:lx,kind,val:Math.round(LOOTDEF[kind].v*(1+(d-10)/150)),got:false,t:0,fall:0};
  P.ups.push((t,dt)=>{const L=P.loot;if(L.got){L.t+=dt;g.position.y+=dt*2.2;g.scale.setScalar(Math.max(.01,1-L.t*2.5));if(L.t>.4)g.visible=false;return}
    if(!P.solid){L.fall+=dt;g.position.y-=L.fall*dt*4;if(L.fall>1.5)g.visible=false}
    sp.material.opacity=.45+.25*Math.sin(t*3+lx*5);sp.scale.setScalar((kind==='chest'?.9:.6)*(1+.1*Math.sin(t*4+lx)))})}
function lootFor(p){const d=depth();if(p.type==='spike'||p.type==='wreck'||plats.length<=3)return;
  const risky=p.type==='anem'||p.drift||p.type==='plank',ch=risky?.42:.22;if(Math.random()>ch)return;
  const r=Math.random(),kind=d>=60&&r<(risky?.25:.1)?'chest':r<.55?'coin':'vase';addLoot(p,kind)}
function lootStep(){for(const p of plats){const L=p.loot;if(!L||L.got||!p.solid)continue;
    if(Math.abs(pl.x-(p.x+L.x))<.42&&pl.y>=p.y-.2&&pl.y<p.y+.9){L.got=true;LOOT.cn++;LOOT.cv+=L.val;pop('+'+LOOTDEF[L.kind].name+' '+L.val,'#ffd27a');SFX.coin(L.kind)}}
  const onW=pl.on&&pl.on.type==='wreck'&&LOOT.cn>0;bankBtn.classList.toggle('hide',!onW);
  if(onW&&(keys.arrowdown||keys.s||(DEMO&&!Q.has('nobank'))))sendUp()}
// basket hauled up from the wreck
const basket=(()=>{const g=new THREE.Group();g.position.y=-60;scene.add(g);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.2,.16,.22,14,1,true),new THREE.MeshStandardMaterial({color:0x6a4a28,roughness:.9,side:THREE.DoubleSide}));g.add(b);
  const gl=new THREE.Mesh(new THREE.SphereGeometry(.15,14,8,0,Math.PI*2,0,Math.PI/2),gold);gl.position.y=.02;g.add(gl);
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,12,6),new THREE.MeshStandardMaterial({color:0xb89a6a,roughness:1}));rope.position.y=6.1;g.add(rope);
  return {g,on:false,vy:0}})();
function sendUp(){const gain=Math.round(LOOT.cv*LOOT.mult());LOOT.bank+=gain;pop('+'+gain+' 送上海面！','#ffe08a');SFX.bank();
  basket.on=true;basket.vy=1.2;basket.g.position.set(pl.x+pl.face*.6,pl.y+.3,.2);LOOT.cn=0;LOOT.cv=0;EV.push('BANK '+gain)}
function basketVis(dt){if(!basket.on)return;basket.vy+=dt*3;basket.g.position.y+=basket.vy*dt;basket.g.rotation.y+=dt;if(basket.g.position.y>9){basket.on=false;basket.g.position.y=-60}}
// HUD
const lootV=$('lootV'),lootM=$('lootM'),bankV=$('bankV'),tgEl=$('tg'),tgIs=[...tgEl.querySelectorAll('i')],bankBtn=$('bankBtn');
bankBtn.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(state==='play'&&pl.on&&pl.on.type==='wreck'&&LOOT.cn>0)sendUp()});
let lastLoot='';function lootHud(){const k=LOOT.cn+'|'+LOOT.cv+'|'+LOOT.bank+'|'+TG.v.toFixed(1);if(k===lastLoot)return;lastLoot=k;
  lootV.textContent=LOOT.cn?LOOT.cv+'（'+LOOT.cn+' 件）':'—';lootM.textContent='×'+LOOT.mult().toFixed(1);lootM.style.opacity=LOOT.cn?1:.35;bankV.textContent=LOOT.bank;
  tgIs.forEach((el,i)=>{el.className=TG.v>=i+1?'on':TG.v>i+.05?'half':''});tgEl.classList.toggle('bad',TG.v>=3)}

/* ---------- per-frame visuals ---------- */
const _v=new THREE.Vector3();let lastLift=0;
function visuals(t,dt){U.uTime.value=t;wave.uniforms.uTime.value=t;const d=depth(),e=envAt(d);
  scene.fog.color.copy(e.fog);scene.fog.density=e.fogD;skyU.uTop.value.copy(e.top);skyU.uBot.value.copy(e.bot);skyU.uS.value=e.surface;
  hemi.intensity=e.hemi*1.3;sun.intensity=e.sun;sun.color.copy(e.sunC);back.intensity=e.sun*.35;
  U.uCaus.value=e.caus;U.uSurf.value=e.surface;U.uRay.value=e.rays;surface.visible=e.surface>.01;surface.position.y=9+(scroll-SKIP*0)*.5;rays.visible=e.rays>.01;
  bloom.strength=e.bloom;renderer.toneMappingExposure=e.exp;AU.depth(d);
  const bio=e.bio;M.udot.emissiveIntensity=.5+bio*3.5;M.uglow.opacity=.55*bio;M.uglow.visible=bio>.02;M.tent.emissiveIntensity=.3+bio;M.bell.emissiveIntensity=.25+bio*1.4;U.uFr.value=.45+bio*.8;
  M.gonad.emissiveIntensity=.15+bio*1.6;M.fringe.opacity=.35+bio*.3;M.arm.emissiveIntensity=.1+bio*.9;
  const deep=bio>.5;M.streak.color.set(deep?0x50ffd8:(d>30?0x9ab8c0:0xe8f2ee));M.streak.opacity=deep?.95:.7;M.streak.blending=deep?THREE.AdditiveBlending:THREE.NormalBlending;
  for(const k in M.murk){M.murk[k].uniforms.uC.value.set(deep?0x30d0b0:d>30?0x6aa0b8:0xc8e8f0);M.murk[k].uniforms.uA.value=deep?.12:.06}
  SNOW.m.color.set(d>100?0x9ab8c4:0xe6f6ff);SNOW.m.opacity=d>100?.55:.75;BIO.u.uB.value=bio;
  // world scroll for background
  const lift=scroll-lastLift;lastLift=scroll;const L=Math.abs(lift)<3?lift:0;
  for(const b of BG){b.o.position.y+=L*.8;if(b.o.position.y>b.H)b.o.position.y-=2*b.H}
  SNOW.up(t,dt,L);BIO.up(L);for(const f of bgAnim)f(t);for(const f of ceilP.ups)f(t,dt);LIFE(t);
  for(const p of plats)p.update(t,dt);EVS.vis(t,dt);
  // jelly light pool
  const js=plats.filter(p=>p.type==='jelly'&&p.y>-8&&p.y<6).sort((a,b)=>Math.abs(a.y-pl.y)-Math.abs(b.y-pl.y));
  jLights.forEach((L2,i)=>{const j=js[i];if(j&&bio>0){L2.intensity=bio*3;L2.position.set(j.x,j.y-.27,0)}else L2.intensity=0});
  // diver
  const g=DV.g,air=!pl.on,k=r=>Math.min(1,dt*r);g.position.set(pl.x+(pl.stun>0?Math.sin(t*70)*.025:0),pl.y,.1);
  const R=(o,ax,v,r)=>{o.rotation[ax]+=(v-o.rotation[ax])*k(r)};
  const mv=!pl.dead&&Math.abs(pl.vx)>.1&&!air,fc=pl.face;
  DV.walk+=dt*(mv?Math.min(7.5,3.4+Math.abs(pl.vx)*.42):0);
  const T=pl.dead?DV.P.dead(t,fc):mv?DV.P.move(DV.walk,fc):air?(pl.vy>1.5?DV.P.up(t,fc):DV.P.fall(t,fc)):DV.P.idle(t,fc);
  if(pl.stun>0&&!pl.dead)for(const n of ['L','R']){const a=T['armU'+n]||[0,0,0];T['armU'+n]=[a[0]+Math.sin(t*60)*.25,a[1],a[2]+Math.sin(t*47)*.2]}
  if(dt>0)DV.drive(T,Math.min(dt,.05));
  if(!pl.dead){R(g,'z',air?-pl.vx*.02:0,8);g.visible=pl.inv>0?(Math.floor(t*16)%2===0):true}
  else{g.visible=true;if(deathWhy!=='fall'){g.rotation.z+=dt*1.2;pl.y-=dt*1.2}else{pl.vy=Math.max(-MAXF,pl.vy-GRAV*dt);pl.y+=pl.vy*dt}}
  g.updateMatrixWorld(true);
  if(dt>0)DV.hoseStep(Math.min(dt,.05),_v.set(-pl.vx*.35,air&&!pl.dead?-pl.vy*.15:0,0),L);
  knotVis(t);EEL.vis(t);basketVis(dt);
  // headlamp follows the lamp on the hood
  const lamp=e.lamp,f=pl.face;DV.lampH.getWorldPosition(_v);const hx=_v.x,hy=_v.y;spot.intensity=lamp*60;fill.intensity=lamp*4.5;
  spot.position.set(hx+f*.1,hy,.5);spot.target.position.set(pl.x+f*2.6,pl.y-4.5,.3);fill.position.set(pl.x-f*.2,pl.y+.3,2.2);
  DV.coneM.uniforms.uOp.value=.075*lamp;DV.cone.visible=lamp>.01&&!pl.dead;DV.cone.position.set(hx,hy,.3);DV.cone.quaternion.setFromUnitVectors(_v.set(0,-1,0),new THREE.Vector3(f*2.6,-5.58,0).normalize());
  DV.lensM.color.set(lamp>.05?0xfff2d0:0x888888);
  // exhaled bubbles from the regulator
  DV.bt-=dt;if(DV.bt<=0&&!(pl.dead&&deathWhy==='fall')){DV.bt=Math.random()<.25?.9+Math.random()*.8:.05+Math.random()*.08;DV.reg.getWorldPosition(_v);const b=DV.bs[DV.bi++%DV.bs.length];Object.assign(b,{life:0,x:_v.x,y:_v.y,r:.01+Math.random()*.028})}
  const o=_o;DV.bs.forEach((b,i)=>{b.life+=dt;b.y+=dt*(1.1+b.r*20)+L;o.position.set(b.x+Math.sin(t*3+b.ph)*.06*Math.min(1,b.life*2),b.y,.25);o.scale.setScalar(b.y>8||b.life>6?0:b.r*(1+b.life*.4));o.updateMatrix();DV.bub.setMatrixAt(i,o.matrix)});DV.bub.instanceMatrix.needsUpdate=true;
  // camera shake
  shake=Math.max(0,shake-dt);const sk=shake*shake*.6;cam.position.set((Math.random()-.5)*sk,(Math.random()-.5)*sk,17);if(Q.get('cam')){const c=Q.get('cam').split(',').map(Number);const ly=pl.y+.6+(c[3]||0);cam.position.set(pl.x+c[0],ly+c[1],c[2]);cam.lookAt(pl.x,ly,0)}}
const _o=new THREE.Object3D();

/* ---------- prewarm shaders, then run ---------- */
reset();
{const tmp=['rock','plank','jelly','current','spike','anem','wreck'].map((k,i)=>new Plat(k,k==='wreck'?5:2.8,-3+i*1.,-30));addAir(tmp[0]);const sv=scene.fog.density;renderer.compile(scene,cam);for(const p of tmp)p.dispose()}
if(DEMO||Q.has('play')){$('title').classList.add('hide');state='play'}
if(Q.has('snd')){AU.init();try{SFX.die();document.body.dataset.snd='ok:'+(AU.c&&AU.c.state)}catch(e){document.body.dataset.snd='ERR '+e.message}}
if(Q.get('hold'))keys[Q.get('hold')==='L'?'arrowleft':'arrowright']=true;
hud(true);
let last=performance.now(),time=0,FR=0;
if(Q.has('sim')){const T=+Q.get('sim');for(let s=0;s<T;s+=1/60){time+=1/60;if(state==='play'){step(1/60);if(state!=='play'){dieT=2;showOver()}}visuals(time,1/60)}hud(true);const fl=$('flash');fl.style.transition='none';fl.style.opacity='0'}
function loop(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;time+=dt;
  if(state==='play'){const n=Math.ceil(dt/.012);for(let i=0;i<n&&state==='play';i++)step(dt/n);hud()}
  else if(state==='over'){dieT+=dt;if(dieT>1.1&&$('over').classList.contains('hide'))showOver();hud()}
  visuals(time,state==='pause'?0:dt);comp.render();if(Q.has('dbg')){const r=[];DV.g.traverse(o=>{if(o.isMesh){o.updateWorldMatrix(true,false);const e=o.matrixWorld.elements;r.push(e.map(v=>+v.toFixed(2)).filter((_,i)=>i>=12&&i<15).join(','))}});document.body.dataset.dv=JSON.stringify({vis:DV.g.visible,inv:pl.inv,x:pl.x,y:pl.y,on:!!pl.on,r})}
  if(DEMO){FR++;document.body.dataset.st=JSON.stringify({FR,sch:[EVS.school.on,+EVS.school.x.toFixed(1),+EVS.school.cd.toFixed(1)],ang:[EVS.ang.on,+EVS.ang.x.toFixed(1),+EVS.ang.y.toFixed(1),+EVS.ang.cd.toFixed(1)],o2:+o2.toFixed(1),tg:+TG.v.toFixed(2),loot:[LOOT.cn,LOOT.cv,LOOT.bank],eel:EEL.on,spd:+spd.toFixed(2),vw:document.documentElement.clientWidth,vh:document.documentElement.clientHeight,ww:wrap.style.width,state,hp,x:+pl.x.toFixed(2),y:+pl.y.toFixed(2),on:pl.on&&pl.on.type,sc:+scroll.toFixed(2),n:plats.length,types:plats.map(p=>p.type[0]).join(''),EV})}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__G={get state(){return state},get hp(){return hp},get depth(){return depth()},get floor(){return floorN()},pl,plats};
