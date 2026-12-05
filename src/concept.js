/* ================= diver concept lab: 3 designs x 3 states ================= */
const Q=new URLSearchParams(location.search);
const cv=document.getElementById('cv');
const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true});ren.setPixelRatio(Math.min(2,devicePixelRatio));
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;ren.outputColorSpace=THREE.SRGBColorSpace;ren.setScissorTest(true);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0a3550,.07);
scene.background=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#1f6f8f');gr.addColorStop(.55,'#0b3a54');gr.addColorStop(1,'#041622');g.fillStyle=gr;g.fillRect(0,0,4,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
scene.add(new THREE.HemisphereLight(0xa8e2ff,0x0c2232,1.1));
const sun=new THREE.DirectionalLight(0xe8f8ff,2.6);sun.position.set(-3,8,5);scene.add(sun);
const rim=new THREE.DirectionalLight(0x58c8ff,1.6);rim.position.set(4,2,-6);scene.add(rim);
const fillL=new THREE.DirectionalLight(0xffe6cc,.55);fillL.position.set(2,1,6);scene.add(fillL);

/* ---------- materials ---------- */
const NEO=pbr(128,(u,v)=>{const n=tf(u,v,16,16,3),f=tf(u,v,64,64,2);const c=205+f*40;return {h:n*.3+f*.2,c:[c,c,c],r:.55+.3*f}},{rep:[3,3],ns:2.5});
const CANV=pbr(128,(u,v)=>{const wv=(Math.sin(u*Math.PI*2*48)*.5+.5)*(Math.sin(v*Math.PI*2*48)*.5+.5),st=tf(u,v,4,4,4),d=tf(u+.3,v,12,12,3);
  const c=[178,160,124].map(x=>x*(.78+.22*wv)*(.8+.25*st)*(1-.25*Math.max(0,d-.55)*3));return {h:wv*.6+st*.2,c,r:.85+.1*wv}},{rep:[4,4],ns:3});
const neo=(sheen=0x2a3e50,extra={})=>new THREE.MeshPhysicalMaterial({...NEO,vertexColors:true,roughness:1,sheen:.35,sheenRoughness:.55,sheenColor:new THREE.Color(sheen),normalScale:new THREE.Vector2(.6,.6),...extra});
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,...o});
const MAT={
  rub:std(0x121518,{roughness:.45}),blk:std(0x0c0e10,{roughness:.55,normalMap:NEO.normalMap,normalScale:new THREE.Vector2(.4,.4)}),
  chrome:std(0xd8dde2,{metalness:1,roughness:.18}),tank:new THREE.MeshPhysicalMaterial({color:0xf2b21c,metalness:.35,roughness:.32,clearcoat:1,clearcoatRoughness:.15}),
  skin:std(0xd9a184,{roughness:.6}),glass:new THREE.MeshPhysicalMaterial({color:0x9fd6ff,metalness:.1,roughness:.04,clearcoat:1,transparent:true,opacity:.45}),
  teal:std(0x1d9fb2,{roughness:.5}),gauge:std(0xe8eef0,{roughness:.3,emissive:0x203038}),lead:std(0x5a5e62,{metalness:.5,roughness:.6}),
  brass:new THREE.MeshPhysicalMaterial({color:0xc89a4a,metalness:1,roughness:.32,clearcoat:.4,clearcoatRoughness:.4}),
  copper:new THREE.MeshPhysicalMaterial({color:0xb5693c,metalness:1,roughness:.38}),
  hair:std(0x2a1c14,{roughness:.7}),leather:std(0x3a2416,{roughness:.8}),
  lens:new THREE.MeshBasicMaterial({color:0xfff2d0}),
  bub:new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.4,roughness:0,clearcoat:1,emissive:0x88ccff,emissiveIntensity:.2}),
};

/* ---------- skinned procedural body ---------- */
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

/* ---------- shared pieces ---------- */
const rr=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s};
const anchor=(par,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x,y,z);par.add(o);return o};
const Mesh=(geo,mat,par,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);par&&par.add(m);return m};
const latheR=(prof,seg=24,zs=1)=>{const g=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),seg);if(zs!==1){g.scale(1,1,zs);g.computeVertexNormals()}return g};
function scubaHead(R,{hood=0x1a1d21,lamp=true,low=false}){const H=new THREE.Group();R.at('head',H,0,1.045,0);
  if(hood){Mesh(latheR([[0,-.07],[.05,-.065],[.068,-.035],[.074,.005],[.07,.04],[.055,.068],[.03,.083],[0,.087]],28,1.08),neo(),H).material.vertexColors=false;H.children[0].material.color.setRGB(.1,.115,.13)}
  const face=Mesh(new THREE.SphereGeometry(.052,20,14),MAT.skin,H,0,-.012,.03);face.scale.set(.92,1.02,1);
  const fr=low?rr(.1,.044,.016):rr(.108,.06,.02);fr.holes.push(low?rr(.084,.032,.012):rr(.088,.042,.013));
  Mesh(new THREE.ExtrudeGeometry(fr,{depth:.018,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:2}),MAT.rub,H,0,.012,.058);
  Mesh(new THREE.ShapeGeometry(low?rr(.084,.032,.012):rr(.09,.044,.013)),MAT.glass,H,0,.012,.079);
  Mesh(new THREE.PlaneGeometry(.08,.026),std(0x1a1410,{roughness:.9}),H,0,.012,.066);
  const strap=Mesh(new THREE.TorusGeometry(.076,.006,6,32),MAT.rub,H,0,.015,0);strap.rotation.x=Math.PI/2;strap.scale.set(1,1.1,1);
  let lens=null;if(lamp){const lh=Mesh(new THREE.CylinderGeometry(.015,.017,.032,14),std(0x2a2e33,{metalness:.6,roughness:.35}),H,0,.066,.056);lh.rotation.x=Math.PI/2-.35;
    lens=Mesh(new THREE.CircleGeometry(.012,16),MAT.lens,H,0,.072,.073);lens.rotation.x=-.35}
  return H}
const pocketFoot=(col)=>(tube,F,n,s,seg3)=>{tube(F,[F[0],.035,F[2]+.13],[[0,.03],[.3,.036],[.8,.03],[1,.022]],{seg:16,zs:.7,w:seg3('legL'+n,'foot'+n,'fin1'+n,.3,.2),col:()=>col})};

/* ================= concept A: modern scuba (swims, hovers) ================= */
function buildA(){const CH=[.1,.115,.13],BL=[.06,.36,.62];
  const R=makeRig({thick:1.12,shW:.125,hipW:.062,base:CH,mat:neo(),torsoZ:.7,
    torso:[[0,.07],[.04,.1],[.12,.112],[.22,.12],[.32,.114],[.42,.1],[.55,.095],[.68,.104],[.8,.098],[.9,.075],[.96,.05]],
    torsoCol:(y,a)=>Math.abs(Math.cos(a))>.9&&y>.6&&y<.92?BL:CH,limbCol:(k,t,a)=>(k==='legU'&&Math.abs(Math.cos(a))>.92)||(k==='armU'&&t>.15&&t<.3)?BL:CH,
    armU:[[0,.043],[.12,.045],[.55,.036],[1,.032]],armF:[[0,.033],[.3,.035],[.85,.027],[1,.025]],hand:[[0,.026],[.25,.031],[.6,.033],[.9,.022]],handCol:[.05,.055,.06],
    legU:[[0,.064],[.3,.06],[.8,.046],[1,.042]],legL:[[0,.043],[.3,.046],[.8,.032],[1,.029]],
    footGeo:pocketFoot([.06,.065,.07]),finL:.36,finW:.085,finCol:z=>[.08+.05*z,.55+.2*z,.75],
    finMat:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.28,clearcoat:.8,transparent:true,opacity:.9,side:THREE.DoubleSide})});
  const {at}=R;
  // BCD + tank on chest bone
  const bcdM=std(0x101214,{roughness:.5,normalMap:NEO.normalMap,normalScale:new THREE.Vector2(.5,.5)});
  at('chest',Mesh(latheR([[0,.655],[.108,.66],[.124,.7],[.13,.79],[.126,.865],[.106,.905],[.06,.925],[0,.928]],28,.8),bcdM),0,0,0);
  for(const s of [-1,1]){const st=at('chest',Mesh(new THREE.TorusGeometry(.055,.013,6,14,Math.PI),MAT.rub),s*.07,.9,0);st.rotation.y=Math.PI/2;
    const pad=at('chest',Mesh(new THREE.BoxGeometry(.045,.07,.012),MAT.teal),s*.062,.83,.1);pad.rotation.x=-.12}
  const tank=at('chest',Mesh(latheR([[0,0],[.06,0],[.064,.018],[.064,.35],[.055,.39],[.03,.415],[.018,.42],[0,.42]],24),MAT.tank),0,.57,-.14);
  for(const yy of [.13,.27]){const r=Mesh(new THREE.TorusGeometry(.066,.008,6,24),MAT.rub,tank,0,yy,0);r.rotation.x=Math.PI/2}
  at('chest',Mesh(new THREE.CylinderGeometry(.014,.016,.04,12),MAT.chrome),0,1.005,-.14);at('chest',Mesh(new THREE.CylinderGeometry(.018,.018,.012,14),MAT.rub),0,1.03,-.14);
  const hose=(pts,r=.0085)=>at('chest',Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>vec3(...p))),24,r,6),MAT.rub),0,0,0);
  hose([[.03,1.01,-.14],[.08,1.03,-.08],[.09,.99,.0],[.06,.985,.06],[.012,.99,.085]]);
  hose([[-.03,1.01,-.14],[-.1,.95,-.1],[-.14,.8,-.04],[-.135,.66,.02],[-.12,.58,.05]]);
  const con=at('pelvis',Mesh(new THREE.BoxGeometry(.04,.07,.022),MAT.rub),-.12,.56,.06);con.rotation.z=.2;Mesh(new THREE.CircleGeometry(.014,16),MAT.gauge,con,0,.012,.012);
  const belt=at('pelvis',Mesh(new THREE.TorusGeometry(.1,.014,8,32),MAT.rub),0,.6,0);belt.rotation.x=Math.PI/2;belt.scale.set(1,.72,1);
  at('pelvis',Mesh(new THREE.BoxGeometry(.04,.026,.012),MAT.chrome),0,.6,.075);
  const wc=at('armFL',Mesh(new THREE.BoxGeometry(.036,.012,.04),MAT.rub),-.165,.51,.015);
  const H=scubaHead(R,{});
  const reg=Mesh(new THREE.CylinderGeometry(.02,.02,.026,14),MAT.rub,H,0,-.045,.075);reg.rotation.x=Math.PI/2;Mesh(new THREE.CircleGeometry(.017,14),std(0x40464c),H,0,-.045,.089);
  R.mouth=reg;return R}

/* ================= concept B: freediver (slim, long carbon fins, glides) ================= */
function buildB(){const BK=[.035,.04,.05],BL=[.05,.2,.32];
  const R=makeRig({thick:1.08,shW:.118,hipW:.058,base:BK,torsoZ:.68,
    mat:neo(0x30506a,{clearcoat:.7,clearcoatRoughness:.35,sheen:.3}),
    torso:[[0,.06],[.04,.094],[.12,.104],[.22,.11],[.32,.104],[.42,.09],[.55,.086],[.68,.096],[.8,.094],[.9,.07],[.96,.045]],
    torsoCol:(y,a)=>(Math.cos(a)>-.2&&Math.sin(a)>.55&&y>.66&&y<.9)?BL:BK,limbCol:(k,t,a)=>BK,neckCol:[.62,.42,.33],
    armU:[[0,.04],[.12,.041],[.55,.033],[1,.029]],armF:[[0,.03],[.3,.032],[.85,.024],[1,.022]],hand:[[0,.023],[.25,.028],[.6,.03],[.9,.02]],handCol:[.67,.46,.36],
    legU:[[0,.059],[.3,.055],[.8,.042],[1,.038]],legL:[[0,.04],[.3,.042],[.8,.029],[1,.026]],
    footGeo:pocketFoot([.05,.05,.055]),finL:.62,finW:.075,finNotch:.97,finCol:z=>{const k=Math.floor(z*40)%2?.9:1;return [.06*k,.065*k,.075*k]},
    finMat:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.22,clearcoat:1,clearcoatRoughness:.1,metalness:.3,side:THREE.DoubleSide})});
  const {at}=R;
  const H=new THREE.Group();at('head',H,0,1.045,0);
  const face=Mesh(new THREE.SphereGeometry(.058,24,16),MAT.skin,H,0,-.005,.012);face.scale.set(.9,1.08,1);
  const hair=Mesh(new THREE.SphereGeometry(.064,24,16,0,Math.PI*2,0,Math.PI*.62),MAT.hair,H,0,0,-.004);hair.rotation.x=-.35;hair.scale.set(.96,1.02,1.04);
  Mesh(new THREE.SphereGeometry(.022,12,8),MAT.hair,H,0,.035,-.06);
  const fr=rr(.096,.04,.016);fr.holes.push(rr(.08,.028,.011));Mesh(new THREE.ExtrudeGeometry(fr,{depth:.016,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),MAT.rub,H,0,.012,.05);
  Mesh(new THREE.ShapeGeometry(rr(.08,.028,.011)),MAT.glass,H,0,.012,.068);Mesh(new THREE.PlaneGeometry(.07,.022),std(0x1a1410),H,0,.012,.058);
  const strap=Mesh(new THREE.TorusGeometry(.066,.005,6,32),MAT.rub,H,0,.015,-.004);strap.rotation.x=Math.PI/2+.15;strap.scale.set(1,1.1,1);
  // snorkel on the left strap
  Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(-.066,.06,-.02),vec3(-.07,.01,0),vec3(-.06,-.05,.03),vec3(-.035,-.07,.06)]),20,.008,8),MAT.rub,H);
  const lh=Mesh(new THREE.CylinderGeometry(.013,.015,.03,14),std(0x2a2e33,{metalness:.6,roughness:.35}),H,0,.06,.045);lh.rotation.x=Math.PI/2-.4;
  // rubber weight belt + neck weight
  const belt=at('pelvis',Mesh(new THREE.TorusGeometry(.094,.01,8,32),MAT.rub),0,.58,0);belt.rotation.x=Math.PI/2;belt.scale.set(1,.7,1);
  for(const s of [-1,1])at('pelvis',Mesh(new THREE.BoxGeometry(.03,.026,.018),MAT.lead),s*.07,.58,.045);
  const nw=at('chest',Mesh(new THREE.TorusGeometry(.05,.012,8,24,Math.PI),MAT.lead),0,.935,.005);nw.rotation.x=Math.PI/2;nw.rotation.z=Math.PI;
  // ponytail chain (secondary motion)
  R.chain={anchor:anchor(H,0,.03,-.07),n:6,seg:.065,buoy:-.15,rad:[.024,.023,.021,.018,.014,.009],mat:MAT.hair};
  R.mouth=anchor(H,0,-.04,.06);return R}

/* ================= concept C: vintage hard-hat diver (weighted boots, walks) ================= */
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
  R.hose={anchor:anchor(H,0,.05,-.17),n:12,seg:.12,buoy:1.2,r:.016,mat:MAT.rub};
  R.mouth=anchor(H,.155,.02,-.03);return R}

/* ---------- spring-driven posing ---------- */
const AX=['x','y','z'];
function drive(R,tgt,dt,k=60,z=.72){// tgt: {bone:[x,y,z]} absent axes -> 0
  for(const [name,b] of Object.entries(R.B)){const T=tgt[name]||[0,0,0],K=(tgt._k&&tgt._k[name])||k;
    AX.forEach((ax,i)=>{const key=name+ax;let s=R.spring.get(key);if(!s){s={v:0};R.spring.set(key,s)}
      const x=b.rotation[ax],a=K*((T[i]||0)-x)-2*z*Math.sqrt(K)*s.v;s.v+=a*dt;b.rotation[ax]=x+s.v*dt})}
  const r=tgt._root||{};for(const [k2,ax,obj] of [['y','y',R.root.position],['px','x',R.root.rotation],['rz','z',R.root.rotation],['ry','y',R.root.rotation]]){
    let s=R.spring.get('root'+k2);if(!s){s={v:0};R.spring.set('root'+k2,s)}const x=obj[ax],a=40*((r[k2]||0)-x)-2*.8*Math.sqrt(40)*s.v;s.v+=a*dt;obj[ax]=x+s.v*dt}}
const L2=['L','R'],sg=n=>n==='L'?-1:1;
const POSE={
  A:{idle(t){const o={},br=Math.sin(t*1.3);L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.12,0,s*.06];o['legL'+n]=[1.62,0,0];o['foot'+n]=[.75+Math.sin(t*1.1+i*2)*.06,0,0];o['fin1'+n]=[Math.sin(t*1.1+i*2-.7)*.08,0,0];o['fin2'+n]=[Math.sin(t*1.1+i*2-1.4)*.1,0,0];
        o['armU'+n]=[-.32,-s*.95,s*.18];o['armF'+n]=[-1.55,0,0];o['hand'+n]=[.1,0,-s*.25]});
      o.spine=[.04+br*.015,0,0];o.chest=[.03+br*.02,0,0];o.neck=[-.05,0,0];o.head=[Math.sin(t*.5)*.05,Math.sin(t*.37)*.35,0];o._root={y:-.255+br*.006,px:.06,ry:1.1};return o},
    move(t){const o={},ph=t*7.5;L2.forEach((n,i)=>{const s=sg(n),p=ph+i*Math.PI;
        o['legU'+n]=[-.06+Math.sin(p)*.32,0,s*.05];o['legL'+n]=[.22+Math.max(0,Math.sin(p+1.3))*.5,0,0];o['foot'+n]=[1.3,0,0];o['fin1'+n]=[Math.cos(p)*.32,0,0];o['fin2'+n]=[Math.cos(p-.7)*.3,0,0];
        o['armU'+n]=[-.75,-s*.55,s*.12];o['armF'+n]=[-1.6,0,0];o['hand'+n]=[.2,0,-s*.2]});
      o.spine=[-.06,0,Math.sin(ph)*.02];o.chest=[-.06,0,0];o.neck=[-.45,0,0];o.head=[-.3,0,0];o._root={y:.36+Math.sin(ph*2)*.008,px:1.32,ry:1.2,rz:Math.sin(ph)*.03};return o},
    fall(t){const o={};L2.forEach((n,i)=>{const s=sg(n),p=t*2.4+i*Math.PI;
        o['legU'+n]=[-.2+Math.sin(p)*.24,0,s*.06];o['legL'+n]=[.5+Math.sin(p-1)*.22,0,0];o['foot'+n]=[1.15,0,0];o['fin1'+n]=[Math.cos(p)*.22,0,0];o['fin2'+n]=[Math.cos(p-.7)*.22,0,0];
        o['armU'+n]=[-.25,0,s*(.95+Math.sin(t*1.3+i)*.06)];o['armF'+n]=[-.45,0,0];o['hand'+n]=[.25,0,0]});
      o.neck=[.25,0,0];o.head=[.2,0,0];o._root={y:.55,px:.05+Math.sin(t*.8)*.04,ry:1.1,rz:Math.sin(t*.6)*.05};return o}},
  B:{idle(t){const o={};L2.forEach((n,i)=>{const s=sg(n),p=t*1.2+i*.4;
        o['legU'+n]=[-.95+Math.sin(p)*.05,0,s*.03];o['legL'+n]=[2.35+Math.sin(p-.5)*.06,0,0];o['foot'+n]=[1.05,0,0];o['fin1'+n]=[Math.sin(p-.8)*.12,0,0];o['fin2'+n]=[Math.sin(p-1.5)*.16,0,0];
        o['armU'+n]=[-.15+Math.sin(t*.9+i)*.05,0,s*(.38+Math.sin(t*.8+i*1.3)*.05)];o['armF'+n]=[-.35,0,0];o['hand'+n]=[.15,0,0]});
      o.spine=[.04,0,0];o.neck=[.05,0,0];o.head=[0,Math.sin(t*.4)*.3,0];o._root={y:.02+Math.sin(t*.9)*.03,px:.12,ry:1.0};return o},
    move(t){const o={},ph=t*5.2;L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.06+Math.sin(ph+.6)*.28,0,s*.02];o['legL'+n]=[.12+Math.max(0,Math.sin(ph+1.7))*.62,0,0];o['foot'+n]=[1.4,0,0];o['fin1'+n]=[Math.cos(ph+.4)*.42,0,0];o['fin2'+n]=[Math.cos(ph-.3)*.36,0,0];
        o['armU'+n]=[.12,0,s*.08];o['armF'+n]=[-.08,0,0];o['hand'+n]=[0,0,0]});
      o.spine=[Math.sin(ph)*.07,0,0];o.chest=[Math.sin(ph-.5)*.04,0,0];o.neck=[-.4,0,0];o.head=[-.25,0,0];o._root={y:.38+Math.sin(ph)*.02,px:1.42+Math.sin(ph-.4)*.05,ry:1.22};return o},
    fall(t){const o={};L2.forEach((n,i)=>{const s=sg(n),p=t*1.7;
        o['legU'+n]=[-.05,0,-s*.02];o['legL'+n]=[.08,0,0];o['foot'+n]=[1.3,0,0];o['fin1'+n]=[Math.sin(p)*.07,0,0];o['fin2'+n]=[Math.sin(p-.8)*.1,0,0];
        o['armU'+n]=[.04,0,s*.12];o['armF'+n]=[-.1,0,0];o['hand'+n]=[0,0,0]});
      o.neck=[.18,0,0];o.head=[.1,0,0];o._root={y:.75,px:-.04,ry:1.0+Math.sin(t*.3)*.15,rz:Math.sin(t*.5)*.03};return o}},
  C:{idle(t){const o={},sw=Math.sin(t*.8);L2.forEach((n,i)=>{const s=sg(n);
        o['legU'+n]=[-.05,0,s*.04-sw*.03];o['legL'+n]=[.1,0,0];o['foot'+n]=[-.05,0,-s*.04+sw*.03];
        o['armU'+n]=[-.08+Math.sin(t*.9+i)*.04,0,s*.34];o['armF'+n]=[-.5,0,0];o['hand'+n]=[.1,0,0]});
      o.spine=[.03,0,sw*.03];o.head=[0,Math.sin(t*.35)*.35,0];o._root={y:-.012,px:.03,ry:.9,rz:sw*.025};return o},
    move(t){const o={},ph=t*4.3;L2.forEach((n,i)=>{const s=sg(n),p=ph+i*Math.PI;
        o['legU'+n]=[-.12-Math.sin(p)*.42,0,s*.05];o['legL'+n]=[.15+Math.max(0,Math.sin(p+1.7))*.95,0,0];o['foot'+n]=[-.05+Math.max(0,Math.sin(p+2.3))*.3,0,0];
        o['armU'+n]=[Math.sin(p)*.38,0,s*.3];o['armF'+n]=[-.55-Math.max(0,-Math.sin(p))*.3,0,0];o['hand'+n]=[.1,0,0]});
      o.spine=[.06,Math.sin(ph)*.08,0];o.chest=[.04,Math.sin(ph)*.06,0];o.head=[-.1,0,0];o._root={y:-.035+Math.abs(Math.cos(ph))*.045,px:.2,ry:1.15,rz:Math.sin(ph)*.035};return o},
    fall(t){const o={};L2.forEach((n,i)=>{const s=sg(n),p=t*1.6+i*Math.PI;
        o['legU'+n]=[-.4+Math.sin(p)*.18,0,s*.08];o['legL'+n]=[.75+Math.sin(p-1)*.22,0,0];o['foot'+n]=[.35,0,0];
        o['armU'+n]=[-.2,0,s*(1.35+Math.sin(t*1.2+i)*.08)];o['armF'+n]=[-.55,0,0];o['hand'+n]=[.2,0,0]});
      o.neck=[.15,0,0];o.head=[.15,0,0];o._root={y:.5,px:-.05,ry:1.0,rz:Math.sin(t*.7)*.08};return o}}};

/* ---------- chains (ponytail / air hose) + bubbles + marine snow ---------- */
const _v=new THREE.Vector3(),_q=new THREE.Quaternion();
function mkChain(C){const pts=Array.from({length:C.n},()=>({p:new THREE.Vector3(),o:new THREE.Vector3()}));C.pts=pts;C.init=false;
  if(C.rad){C.meshes=C.rad.map(r=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,C.seg*.9,4,10),C.mat);scene.add(m);return m})}
  else{C.tube=new THREE.Mesh(new THREE.BufferGeometry(),C.mat);scene.add(C.tube)}}
function stepChain(C,dt,flow){C.anchor.getWorldPosition(_v);if(!C.init){C.pts.forEach((q,i)=>{q.p.set(_v.x,_v.y+i*C.seg*.7,_v.z-i*C.seg*.5);q.o.copy(q.p)});C.init=true}
  C.pts[0].p.copy(_v);C.pts[0].o.copy(_v);
  for(let i=1;i<C.n;i++){const q=C.pts[i],vel=q.p.clone().sub(q.o).multiplyScalar(.92);q.o.copy(q.p);q.p.add(vel).addScaledVector(flow,dt*dt*6).add(new THREE.Vector3(0,C.buoy*dt*dt,0))}
  for(let it=0;it<6;it++)for(let i=1;i<C.n;i++){const a=C.pts[i-1].p,b=C.pts[i].p,d=b.clone().sub(a),l=d.length()||1e-4;b.copy(a).addScaledVector(d,C.seg/l)}
  if(C.meshes)C.meshes.forEach((m,i)=>{const a=C.pts[i].p,b=C.pts[Math.min(i+1,C.n-1)].p;m.position.copy(a).add(b).multiplyScalar(.5);_v.copy(b).sub(a);if(_v.lengthSq()>1e-8)m.quaternion.setFromUnitVectors(UP,_v.normalize())});
  else{C.tube.geometry.dispose();C.tube.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C.pts.map(q=>q.p.clone())),48,C.r,8)}}
function mkBubbles(){const N=26,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),MAT.bub,N);im.frustumCulled=false;scene.add(im);
  return {im,b:Array.from({length:N},()=>({life:9,p:new THREE.Vector3(0,-99,0),r:.02,ph:Math.random()*6})),i:0,t:0}}
function stepBubbles(B,src,dt,t,flow,rate=1){B.t-=dt;if(B.t<=0){B.t=(Math.random()<.25?.8+Math.random()*.7:.05+Math.random()*.08)/rate;src.getWorldPosition(_v);const b=B.b[B.i++%B.b.length];b.life=0;b.p.copy(_v);b.r=.01+Math.random()*.025}
  const o=new THREE.Object3D();B.b.forEach((b,i)=>{b.life+=dt;b.p.y+=dt*(1+b.r*18);b.p.addScaledVector(flow,dt*.6);o.position.set(b.p.x+Math.sin(t*3+b.ph)*.04*Math.min(1,b.life*2),b.p.y,b.p.z);o.scale.setScalar(b.life>3?0:b.r*(1+b.life*.3));o.updateMatrix();B.im.setMatrixAt(i,o.matrix)});B.im.instanceMatrix.needsUpdate=true}
function mkSnow(cx){const N=160,g=new THREE.BufferGeometry(),p=new Float32Array(N*3);for(let i=0;i<N;i++){p[i*3]=cx+(Math.random()-.5)*4;p[i*3+1]=Math.random()*3-.8;p[i*3+2]=(Math.random()-.5)*3}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xcfefff,size:.018,transparent:true,opacity:.6,depthWrite:false}));scene.add(m);return {m,p,cx}}
function stepSnow(S,dt,flow){const p=S.p;for(let i=0;i<p.length;i+=3){p[i]+=flow.x*dt*.8;p[i+1]+=(flow.y*.8-.04)*dt;if(p[i+1]>2.2)p[i+1]-=3;if(p[i+1]<-.8)p[i+1]+=3;if(p[i]<S.cx-2)p[i]+=4;if(p[i]>S.cx+2)p[i]-=4}S.m.geometry.attributes.position.needsUpdate=true}

/* ---------- scene: 3 designs x 3 states ---------- */
const rockM=new THREE.MeshStandardMaterial({...PBR.rock,vertexColors:true,roughness:1,normalScale:new THREE.Vector2(1.2,1.2)});
const shadowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const BUILD={A:buildA,B:buildB,C:buildC},STATES=['idle','move','fall'],FLOW={idle:vec3(0,-.5,-.3),move:vec3(-2.2,0,0),fall:vec3(0,2.6,0)};
const cells=[];
['A','B','C'].forEach((d,r)=>STATES.forEach((st,c)=>{const cx=(r*3+c)*12,R=BUILD[d]();R.g.position.set(cx,0,0);scene.add(R.g);
  if(st!=='fall'){const rk=new THREE.Mesh(rockGeo(st==='move'?3.2:1.9,.42,1.3,r*3+c+1),rockM);rk.position.set(cx,-.21,0);scene.add(rk);
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),new THREE.MeshBasicMaterial({map:shadowT,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.set(cx,.012,0);scene.add(sh);R.shadow=sh}
  for(const k of ['chain','hose'])if(R[k])mkChain(R[k]);
  const cam=new THREE.PerspectiveCamera(30,1,.1,60);
  cells.push({R,d,st,cam,cx,bub:mkBubbles(),snow:mkSnow(cx),el:document.querySelector(`[data-cell="${d}${c}"]`)})}));

function frame(t,dt){for(const C of cells){const T=POSE[C.d][C.st](t+C.cx*.01);drive(C.R,T,dt);C.R.g.updateMatrixWorld(true);const fl=FLOW[C.st];
    for(const k of ['chain','hose'])if(C.R[k])stepChain(C.R[k],dt,fl);stepBubbles(C.bub,C.R.mouth,dt,t,fl,C.d==='C'?1.6:1);stepSnow(C.snow,dt,fl);
    if(C.R.shadow){C.R.B.pelvis.getWorldPosition(_v);C.R.shadow.position.x=_v.x+.05;const h=Math.max(0,C.R.root.position.y);C.R.shadow.scale.setScalar(1+h*.8);C.R.shadow.material.opacity=1/(1+h*3)}}}
function render(){const W=innerWidth,H=innerHeight;ren.setSize(W,H,false);ren.setScissor(0,0,W,H);ren.setViewport(0,0,W,H);ren.setClearColor(0x02060a);ren.clear();
  for(const C of cells){const r=C.el.getBoundingClientRect();if(r.bottom<0||r.top>H)continue;const y=H-r.bottom;ren.setViewport(r.left,y,r.width,r.height);ren.setScissor(r.left,y,r.width,r.height);
    C.cam.aspect=r.width/r.height;const wide=C.st==='move'&&C.d!=='C';C.R.B.chest.getWorldPosition(_v);const fx=wide?_v.x-.12:C.cx,fy=C.st==='fall'?_v.y-.12:Math.max(.55,_v.y-.22);C.cam.position.set(fx,fy+.12,wide?3.1:2.85);C.cam.lookAt(fx,fy,0);C.cam.updateProjectionMatrix();ren.render(scene,C.cam)}}
const T0=+(Q.get('t')||0);let t=0;
if(T0>0){const dt=1/60;while(t<T0){frame(t,dt);t+=dt}render();document.body.dataset.ready=1}
else{let last=performance.now();(function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;frame(t,dt);render();requestAnimationFrame(loop)})(last)}
addEventListener('resize',render);
