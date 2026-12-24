/* 魔法劇場的即時 3D 舞台（選主題生成用）。
   createStage(kit, ep)：kit 由 index.html 的 3D 引擎提供（共用同一個 WebGLRenderer）。draw(t, 誰在說話, 嘴巴開多大) 每格呼叫一次。 */
import * as T from 'three';
const lite=o=>{const{clearcoat,clearcoatRoughness,sheen,sheenRoughness,sheenColor,transmission,...r}=o;return r;}; // 手機用較省的材質
const mat=(c,o={})=>new T.MeshStandardMaterial(lite({color:c,roughness:.6,...o}));
const mesh=(g,m,p,s,par,r)=>{const x=new T.Mesh(g,m);if(p)x.position.set(...p);if(s)Array.isArray(s)?x.scale.set(...s):x.scale.setScalar(s);if(r)x.rotation.set(...r);x.castShadow=x.receiveShadow=true;if(par)par.add(x);return x;};
const sph=new T.SphereGeometry(1,24,16);
const grp=(p,par)=>{const g=new T.Group();g.position.set(...p);par.add(g);return g;};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ss=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t);};
// 角色：大頭、大眼睛、圓潤身體。kind: 'sophia' | 'leo'
function makeChar(kind){
  const S=kind==='sophia',root=new T.Group(),skin=mat(S?0xffc49a:0xffc08f,{roughness:.6,sheen:.6,sheenRoughness:.5,sheenColor:new T.Color(0xff9a7a)}),
  hairM=mat(S?0x6b3418:0x4a2a15,{roughness:.6,clearcoat:.12}),shirt=mat(S?0x3fb8c9:0xe5322d,{roughness:.75}),white=mat(0xffffff,{roughness:.5}),
  pants=mat(S?0x2f6f8c:0x2b4c8f,{roughness:.8}),shoe=mat(S?0xff7a59:0xf7f7f7,{roughness:.4,clearcoat:.5});
  const H=S?1.0:.74; // 腰高
  // 腿
  for(const s of[-1,1]){mesh(new T.CapsuleGeometry(S?.085:.095,H*.55,5,12),S?skin:pants,[s*.13,H*.45,0],null,root);mesh(sph,shoe,[s*.135,.075,.05],[.11,.085,.17],root);}
  const hip=grp([0,H*.78,0],root);
  // 身體
  const prof=S?[[.0,0],[.36,.0],[.35,.05],[.25,.3],[.19,.46],[.215,.62],[.19,.76],[.09,.84],[0,.85]]:[[0,0],[.23,.0],[.26,.08],[.25,.28],[.225,.46],[.17,.56],[.09,.61],[0,.62]];
  const curve=new T.SplineCurve(prof.map(p=>new T.Vector2(...p)));
  mesh(new T.LatheGeometry(curve.getPoints(40).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),48),shirt,[0,0,0],[1,1,.82],hip);
  const topY=S?.80:.57;
  if(S){ // 圍裙
    const ap=new T.CylinderGeometry(.262,.375,.5,32,1,true,-1,2);mesh(ap,mat(0xfff6ea,{side:T.DoubleSide,roughness:.85}),[0,.27,.012],[1,1,.84],hip);
    mesh(new T.CylinderGeometry(.226,.215,.22,32,1,true,-.7,1.4),mat(0xfff6ea,{side:T.DoubleSide,roughness:.85}),[0,.62,.01],[1,1,.84],hip);
    mesh(sph,mat(0xff6f91),[0,.64,.196],[.035,.035,.015],hip);
  }else{ // 連帽外套：白條紋、帽子、拉繩
    mesh(new T.TorusGeometry(.17,.062,16,40),shirt,[0,.55,-.02],[1,1,.8],hip,[Math.PI/2-.25,0,0]);
    mesh(new T.CylinderGeometry(.256,.263,.075,48,1,true),white,[0,.24,0],[1.01,1,.84],hip);
    for(const s of[-1,1])mesh(new T.CapsuleGeometry(.011,.1,4,8),white,[s*.05,.44,.2],null,hip,[.12,0,0]);
  }
  mesh(new T.CylinderGeometry(.075,.085,.16,20),skin,[0,topY+.06,0],null,hip);
  // 手臂
  const arms={};
  for(const s of[-1,1]){const sh=grp([s*(S?.205:.225),topY-.07,0],hip);mesh(sph,shirt,[0,0,0],S?.085:.088,sh);
    const L=S?.25:.19,r=S?.056:.07;mesh(new T.CapsuleGeometry(r,L,5,12),shirt,[0,-L/2-.02,0],null,sh);
    const el=grp([0,-L-.05,0],sh);mesh(sph,S?skin:shirt,[0,0,0],r*.99,el);mesh(new T.CapsuleGeometry(r*.9,L*.8,5,12),S?skin:shirt,[0,-L*.42,0],null,el);
    const hd=grp([0,-L-.05,0],el);mesh(sph,skin,[0,-.02,0],[.066,.078,.058],hd);mesh(new T.CapsuleGeometry(.02,.045,6,10),skin,[-s*.055,-.01,.025],null,hd,[0,0,-s*.6]);
    for(let i=0;i<4;i++)mesh(new T.CapsuleGeometry(.0185,.045,6,10),skin,[(i-1.5)*.032,-.092+Math.abs(i-1.5)*.008,.006],null,hd,[0,0,(i-1.5)*.13]);
    arms[s<0?'R':'L']={sh,el,hd};} // R = 角色的右手（畫面左邊）
  // 頭
  const neck=grp([0,topY+.1,0],hip),head=grp([0,.37,0],neck),R=.4;
  const hg=new T.SphereGeometry(1,40,30),hp=hg.attributes.position;for(let i=0;i<hp.count;i++){let x=hp.getX(i)*R*.98,y=hp.getY(i)*R,z=hp.getZ(i)*R*.93;const b=Math.exp(-(((y+.19)/.15)**2)),n=Math.hypot(x,z)||1;x+=x/n*.03*b;z+=(z>0?z/n*.042:z/n*.01)*b;hp.setXYZ(i,x,y,z);}hg.computeVertexNormals();mesh(hg,skin,[0,0,0],null,head);
  for(const s of[-1,1]){mesh(sph,skin,[s*.385,-.04,-.01],[.05,.085,.06],head);
    mesh(sph,new T.MeshBasicMaterial({color:0xff7f6e,transparent:true,opacity:.32,depthWrite:false}),[s*.215,-.125,.305],[.07,.045,.03],head).castShadow=false;}
  mesh(sph,skin,[0,-.065,.382],[.042,.036,.04],head);
  const eyes=[],brows=[];
  for(const s of[-1,1]){const e=grp([s*.145,.03,.298],head);e.rotation.y=s*.28;
    mesh(sph,new T.MeshStandardMaterial({color:0xffffff,roughness:.15}),[0,0,0],[.094,.112,.075],e);
    const ball=grp([0,0,0],e);mesh(sph,mat(S?0x3a7d44:0x6b3f1d,{roughness:.2,clearcoat:1}),[0,0,.05],[.06,.068,.032],ball);mesh(sph,mat(0x0a0605,{roughness:.1,clearcoat:1}),[0,0,.062],[.035,.04,.026],ball);
    mesh(sph,new T.MeshBasicMaterial({color:0xffffff}),[.02,.026,.083],.0135,ball);mesh(sph,new T.MeshBasicMaterial({color:0xffffff}),[-.016,-.018,.084],.006,ball);
    const lid=grp([0,0,0],e);mesh(new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),skin,[0,0,0],[.103,.122,.087],lid);
    if(S)for(let i=0;i<3;i++)mesh(new T.CapsuleGeometry(.0065,.035,4,6),hairM,[s*(.045+i*.022),.012,.083-i*.018],null,lid,[1.1,0,-s*(.5+i*.3)]);
    eyes.push({ball,lid});
    const b=mesh(new T.CapsuleGeometry(S?.012:.017,.085,6,12),hairM,[s*.15,.185,.35],null,head,[-.25,0,Math.PI/2+s*.16]);brows.push(b);}
  // 嘴：張開（深色口腔＋舌頭＋牙齒）與微笑線
  const mouth=grp([0,-.2,.338],head);mouth.rotation.x=.18;
  const open=grp([0,0,0],mouth);const half=new T.Shape();half.moveTo(-.1,.02);half.quadraticCurveTo(0,.0,.1,.02);half.bezierCurveTo(.09,-.1,-.09,-.1,-.1,.02);
  const mg=new T.ExtrudeGeometry(half,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,curveSegments:20});mesh(mg,mat(0x6d1220,{roughness:.4}),[0,0,.0],null,open).castShadow=false;
  mesh(sph,mat(0xff7d86,{roughness:.3}),[0,-.05,.014],[.045,.02,.01],open);mesh(new T.CapsuleGeometry(.011,.11,4,10),white,[0,.004,.014],null,open,[0,0,Math.PI/2]);
  const smile=mesh(new T.TorusGeometry(.1,.0095,10,30,1.9),mat(0xa33a35),[0,.075,.018],null,mouth,[0,0,Math.PI+ (Math.PI-1.9)/2]);
  // 頭髮
  const cap=new T.SphereGeometry(1,30,18,0,Math.PI*2,0,Math.PI*.56);mesh(cap,hairM,[0,.035,-.045],[R*1.07,R*1.08,R*1.02],head,[-.72,0,0]);
  if(S){for(const s of[-1,1]){mesh(sph,hairM,[s*.36,-.12,-.08],[.1,.3,.17],head,[0,0,s*.1]);mesh(sph,hairM,[s*.17,.3,.24],[.22,.09,.13],head,[.55,s*.35,-s*.45]);}
    mesh(sph,hairM,[0,-.08,-.22],[.36,.34,.2],head);mesh(sph,hairM,[0,.5,-.12],[.16,.14,.16],head);mesh(new T.TorusGeometry(.105,.03,12,30),mat(0xff6f91),[0,.41,-.09],null,head,[Math.PI/2-.2,0,0]);}
  else{const tf=[[-.2,.32,.2,.5],[-.05,.37,.23,.2],[.1,.37,.22,-.25],[.23,.3,.18,-.6],[-.28,.3,-.02,.9],[.28,.3,-.02,-.9],[0,.44,.02,.1],[-.13,.42,-.12,.4],[.14,.42,-.12,-.4]];
    for(const[x,y,z,r]of tf)mesh(sph,hairM,[x,y,z],[.085,.15,.1],head,[z*1.5,0,r]);mesh(sph,hairM,[0,-.05,-.2],[.36,.26,.2],head);}
  let ph=S?0:1.7;
  return{root,hip,head,neck,arms,H,
    // pose: {R:[肩x,肩z,肘], L:[…], look:[yaw,pitch], tilt, talk, happy, jump, sq}
    pose(t,p){const talk=p.talk||0,br=Math.sin(t*2.1+ph);root.position.y=(p.y||0)+(p.jump||0);
      hip.position.y=H*.78+br*.006;hip.rotation.set((p.lean||0)+talk*.02,(p.twist||0)+Math.sin(t*1.1+ph)*.025,Math.sin(t*1.4+ph)*.018);
      const l=p.look||[0,0];neck.rotation.set(l[1]*.7+Math.sin(t*3.1+ph)*.02-talk*.045,l[0]*.75,(p.tilt||0)+Math.sin(t*1.7+ph)*.03);
      for(const k of['R','L']){const a=p[k]||[.08,.14,.25],s=k==='R'?-1:1;arms[k].sh.rotation.set(-a[0]+br*.02,0,s*a[1]);arms[k].el.rotation.set(-a[2],0,s*(a[3]||0));arms[k].hd.rotation.set(a[4]||0,a[5]||0,0);}
      const bt=(t+ph)%3.3,bl=p.noblink?0:bt<.18?Math.sin(bt/.18*Math.PI):0,rest=p.happy?.17:.1;
      eyes.forEach(e=>{e.ball.rotation.set(clamp(l[1]*.35,-.25,.25),clamp(l[0]*.3,-.3,.3),0);e.lid.rotation.x=-1.05+ (rest+bl*(1-rest))*2.55;});
      brows.forEach((b,i)=>{b.position.y=.185+talk*.018+(p.wow||0)*.035-(p.sad||0)*.004;b.rotation.z=Math.PI/2+(i?1:-1)*(.16+(p.sad||0)*-.42);});
      const o=Math.max(talk,p.open||0);open.visible=o>.1;smile.visible=!open.visible;open.scale.set(.72+.3*(1-o*.5)+(p.happy?.15:0),.35+o*.95,1);
      smile.rotation.z=Math.PI+(Math.PI-1.9)/2+(p.sad?Math.PI:0);smile.position.y=p.sad?-.09:.075;}};
}

const REST=[.08,.14,.25,0,0,0],WAVE=t=>[.25,2.45,.25,.35+Math.sin(t*9)*.38,0,0],CHEER=t=>[.3,2.55+Math.sin(t*10)*.12,.2,.1,0,0],EAR=[.95,1.0,1.9,-.75,0,0],CAST=[1.35,.25,.2,0,0,0],WOW=[1.1,.95,2.1,-.9,0,0];
const lerpA=(a,b,k)=>a.map((x,i)=>x+((b[i]||0)-x)*k),bump=(t,a,b,f=.3)=>ss(a,a+f,t)*(1-ss(b-f,b,t));
export function createStage(kit,ep){
  const r=kit.renderer,s=new T.Scene(),cam=new T.PerspectiveCamera(30,16/9,.1,60),bin=[];
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMappingExposure=1.08;s.environment=kit.env;s.environmentIntensity=.55;
  const sun=new T.DirectionalLight(0xfff0d8,2.5);sun.position.set(-3.2,5.5,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-1.5,far:18});s.add(sun,new T.HemisphereLight(0xffffff,0xffc9a0,.6));
  const rim=new T.DirectionalLight(0xffe9d2,.6);rim.position.set(4,3,-4);s.add(rim);
  const box=(w,h,d,m,p,par)=>mesh(new T.BoxGeometry(w,h,d),m,p,null,par),grp=()=>{const g=new T.Group();s.add(g);return g;};
  const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;bin.push(x);return x;};
  const ST=grp(),CL=grp(),so=makeChar('sophia'),le=makeChar('leo');s.add(so.root,le.root);
  // ===== 故事舞台：布幕、木地板、聚光燈 =====
  const hue=ep.kind==='car'?['#1d4fa8','#123478','#0c2350']:['#c22a3c','#8f1828','#4a1040'];
  const cur=cv(512,256,(c,w,h)=>{for(let i=0;i<16;i++){const g=c.createLinearGradient(i*32,0,i*32+32,0);g.addColorStop(0,hue[1]);g.addColorStop(.45,hue[0]);g.addColorStop(1,hue[1]);c.fillStyle=g;c.fillRect(i*32,0,32,h);}});
  mesh(new T.PlaneGeometry(13,4.6),new T.MeshStandardMaterial({map:cur,roughness:.95}),[0,2.1,-2.2],null,ST).castShadow=false;
  const wood=cv(512,512,(c,w,h)=>{for(let i=0;i<8;i++){c.fillStyle=['#c98f58','#c1864f','#d09862'][i%3];c.fillRect(0,i*64,w,64);c.fillStyle='rgba(80,40,10,.35)';c.fillRect(0,i*64,w,3);}});wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(2,2);
  mesh(new T.PlaneGeometry(12,8),new T.MeshStandardMaterial({map:wood,roughness:.6}),[0,0,1.2],null,ST,[-Math.PI/2,0,0]);
  const val=mat(hue[0],{roughness:.9}),gold=mat(0xffc23d,{metalness:.4,roughness:.35});for(let i=0;i<13;i++)mesh(sph,val,[-6+i*1,3.35,-1.7],[.56,.42,.12],ST);box(9.4,.08,.1,gold,[0,3.0,-1.62],ST).visible=false;
  const st=(R,q)=>{const h=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,k=i%2?R*q:R;h[i?'lineTo':'moveTo'](Math.sin(a)*k,Math.cos(a)*k);}return h;};
  const sg=new T.ShapeGeometry(st(.13,.45)),sm=new T.MeshStandardMaterial({color:0xffd76a,emissive:0xffb020,emissiveIntensity:.5});for(const[x,y,k]of[[-2.6,2.5,1],[-1.5,2.85,.7],[-.4,2.45,.6],[1.2,2.8,.9],[2.3,2.4,.7],[2.9,2.8,1.1]])mesh(sg,sm,[x,y,-2.15],k,ST).castShadow=false;
  // 魔法箱／超跑
  const lid=new T.Group(),MB=grp();let car=null;
  if(ep.kind==='car'){car=kit.takeCar();if(car){car.scale.setScalar(.74);s.add(car);car.traverse(o=>{if(o.isMesh)o.castShadow=true;});}}
  if(!car){const b=mat(0x6a3fd0,{roughness:.45}),b2=mat(0x8a5cf0,{roughness:.45});box(1.0,.62,.72,b,[0,.35,0],MB);box(1.06,.08,.78,gold,[0,.05,0],MB);for(const x of[-.47,.47])box(.09,.62,.76,gold,[x,.35,0],MB);mesh(sg,sm,[0,.36,.37],1.5,MB);
    lid.position.set(0,.66,-.36);MB.add(lid);box(1.06,.14,.78,b2,[0,.07,.36],lid);box(1.08,.05,.8,gold,[0,.02,.36],lid);MB.position.set(0,0,.1);}
  const halo=cv(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.45,'rgba(255,225,130,.45)');g.addColorStop(1,'rgba(255,220,120,0)');c.fillStyle=g;c.fillRect(0,0,128,128);});
  const glow=mesh(new T.PlaneGeometry(2.6,2.2),new T.MeshBasicMaterial({map:halo,transparent:true,opacity:0,depthWrite:false,toneMapped:false}),[0,.8,.1],null,s);glow.castShadow=glow.receiveShadow=false;
  // ===== 教室 =====
  {const w=mat(0xc98a55),wt=cv(64,512,(c,W,h)=>{c.fillStyle='#ffe9b8';c.fillRect(0,0,W,h);c.fillStyle='#8ed3e8';c.fillRect(0,h*.68,W,h*.32);c.fillStyle='#fff';c.fillRect(0,h*.665,W,10);});
  mesh(new T.PlaneGeometry(12,4.4),new T.MeshStandardMaterial({map:wt,roughness:1}),[0,2.2,-1.5],null,CL);mesh(new T.PlaneGeometry(14,8),mat(0xe3b27e),[0,0,1.5],null,CL,[-Math.PI/2,0,0]);
  box(3.0,1.96,.1,w,[.72,1.72,-1.36],CL);box(2.9,.07,.2,w,[.72,.74,-1.25],CL);box(1.0,.05,.3,w,[-2.45,1.75,-1.35],CL);[0xe5322d,0xffc23d,0x3fb8c9,0x7a5bd0].forEach((c,i)=>box(.12,.4,.22,mat(c),[-2.8+i*.14,1.98,-1.35],CL));mesh(sph,mat(0x4fa8d8),[-2.13,1.95,-1.33],.15,CL);
  const f=new T.Shape();f.moveTo(-.14,0);f.lineTo(.14,0);f.lineTo(0,-.26);const fg=new T.ShapeGeometry(f);[0xff5a5f,0xffc23d,0x3fc7e6,0x6ed36e,0xc78bff,0xff8fa8].forEach((c,j)=>[0,1].forEach(k=>mesh(fg,new T.MeshStandardMaterial({color:c,side:T.DoubleSide}),[-2.8+(j+k*6)*.51,3.0-.09*Math.sin((j+k*6)*1.05)**2,-1.3],null,CL)));}
  let bc;const bt=cv(1024,662,c=>{bc=c;});mesh(new T.PlaneGeometry(2.78,1.796),new T.MeshStandardMaterial({map:bt,roughness:.9}),[.72,1.74,-1.3],null,CL).castShadow=false;let shown=null;
  const board=x=>{if(x===shown)return;shown=x;const c=bc,w=1024;c.fillStyle='#2f6b57';c.fillRect(0,0,w,662);const ws=x.split(' ');let L=[x];c.font='900 108px Arial, sans-serif';if(c.measureText(x).width>w-90&&ws.length>1){L=[''];ws.forEach(q=>{const n=(L[L.length-1]+' '+q).trim();if(L[L.length-1]&&n.length>Math.max(12,x.length/2+2))L.push(q);else L[L.length-1]=n;});}
    let fs=x==='ABC'?280:L.length>1?88:x.length>7?118:146;do{c.font='900 '+fs+'px "Arial Rounded MT Bold", Arial, sans-serif';fs-=4;}while(fs>30&&Math.max(...L.map(q=>c.measureText(q).width))>w-90);c.textAlign='center';c.textBaseline='middle';c.fillStyle=x[0]==='★'?'#ffd23d':'#fffdf2';L.forEach((q,i)=>c.fillText(q,w/2,(x==='ABC'?331:L.length>1?66:96)+i*94));bt.needsUpdate=true;};
  // ===== 單字立牌：表情圖或孩子拍的照片，疊幾層做出厚度 =====
  const cards=ep.target_words.map(w=>{const g=grp(),pic=w.img||(w.emo&&w.emo!=='🔤');let tx;
    const paint=(c,img)=>{c.clearRect(0,0,384,384);if(img){c.save();c.beginPath();c.roundRect?c.roundRect(28,28,328,328,56):c.rect(28,28,328,328);c.fillStyle='#fff';c.fill();c.clip();const k=Math.max(300/img.width,300/img.height);c.beginPath();c.rect(42,42,300,300);c.clip();c.drawImage(img,192-img.width*k/2,192-img.height*k/2,img.width*k,img.height*k);c.restore();}
      else if(pic&&!w.img){c.font='290px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(w.emo,192,206);}
      else{c.fillStyle='#fff';c.beginPath();c.roundRect?c.roundRect(12,92,360,200,44):c.rect(12,92,360,200);c.fill();c.fillStyle='#e5322d';let f=120;do{c.font='900 '+f+'px Arial, sans-serif';f-=4;}while(f>20&&c.measureText(w.en).width>320);c.textAlign='center';c.textBaseline='middle';c.fillText(w.en,192,196);}};
    tx=cv(384,384,c=>paint(c));if(w.img){const im=new Image();im.onload=()=>{paint(tx.image.getContext('2d'),im);tx.needsUpdate=true;};im.src=w.img;}
    const pg=new T.PlaneGeometry(1,1),front=new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.35,side:T.DoubleSide,toneMapped:false}),side=new T.MeshBasicMaterial({map:tx,color:0x9a9a9a,transparent:false,alphaTest:.5,side:T.DoubleSide});
    for(let i=0;i<7;i++){const m=mesh(pg,i===6||i===0?front:side,[0,0,(i-3)*.014],null,g);m.receiveShadow=false;m.castShadow=i===3;}return g;});
  const trophy=grp();for(let i=0;i<3;i++)mesh(new T.ExtrudeGeometry(st(.42,.45),{depth:.1,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3}),gold,[(i-1)*.85,i===1?.1:-.04,0],i===1?.95:.72,trophy);
  const rnd=(()=>{let a=7;return()=>(a=(a*16807)%2147483647)/2147483647;})();
  const cg=new T.PlaneGeometry(.07,.045),cm=[0xff5a5f,0xffc23d,0x3fc7e6,0x6ed36e,0xc78bff].map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));const conf=[...Array(60)].map((_,i)=>{const m=mesh(cg,cm[i%5],null,null,s);m.castShadow=m.receiveShadow=false;m.userData=[rnd()*6-3,rnd()*2.5,rnd()*2-.5,rnd()*6,rnd()];return m;});
  const kg=(()=>{const h=new T.Shape();for(let i=0;i<8;i++){const a=i*Math.PI/4,R=i%2?.22:1;h[i?'lineTo':'moveTo'](Math.sin(a)*R,Math.cos(a)*R);}return new T.ShapeGeometry(h);})(),km=new T.MeshBasicMaterial({color:0xfffbe0,transparent:true,toneMapped:false});const spk=[...Array(14)].map(()=>{const m=mesh(kg,km,null,null,s);m.castShadow=m.receiveShadow=false;m.userData=[rnd(),rnd(),rnd(),rnd()];return m;});
  const confetti=(t,t0)=>conf.forEach(m=>{const u=m.userData,d=t-t0;m.visible=d>0&&d<5;if(m.visible){m.position.set(u[0]+Math.sin(d*2+u[3])*.15,2.6+u[1]-d*(.9+u[4]*.7),u[2]);m.rotation.set(d*4+u[3],d*3*u[4],u[3]);}});
  const sparkle=(t,t0,c,w=1.6)=>spk.forEach(m=>{const u=m.userData,x=(t-t0-u[3]*.8)/.6;m.visible=x>0&&x<1;if(m.visible){m.position.set(c[0]+(u[0]-.5)*w,c[1]+(u[1]-.5)*1.1,c[2]+.4);m.scale.setScalar(.11*Math.sin(x*Math.PI)*(.6+u[2]));m.quaternion.copy(cam.quaternion);m.rotateZ(x);}});
  const shoot=(a,b,k)=>{const L=i=>a[i].map((x,j)=>x+(b[i][j]-x)*k);cam.position.set(...L(0));cam.lookAt(new T.Vector3(...L(1)));};
  const pops=ep.scenes.filter(x=>x.pop_at!=null);
  const wide=[[0,1.75,6.9],[0,1.32,0]],mid=[[0,1.6,6.0],[0,1.29,0]],near=[[0,1.6,5.55],[0,1.33,0]];
  const story=(t,c,who,lv)=>{const camL=[0,.02],P=c.pause_at||1e9,pa=c.pop_at??1e9,l=c.lines,ln=l.find(x=>t<x.end+.3)||l[l.length-1],k=ss(c.start,c.end,t);
    const X=car?1.95:1.25,Z=car?1.05:.1;so.root.position.set(-X,0,Z);le.root.position.set(X,0,Z+.1);so.root.rotation.y=.2;le.root.rotation.y=-.2;
    if(c.kind==='open')t<l[0].start+.2?shoot(wide,mid,ss(c.start,l[0].start,t)):shoot(mid,near,k);else shoot(mid,near,k);if(car){cam.position.z+=1.5;cam.position.y+=.1;}
    let tR=REST,tL=REST,kR=REST,kL=REST,tl=[.45,.08],kl=[-.45,-.05],tp={happy:1},kp={happy:1};
    if(c.kind==='open'){const mine=ln.speaker==='teacher';if(mine){tl=camL;tR=lerpA(REST,CHEER(t),bump(t,ln.start-.1,ln.end+.4));kl=[-.5,-.1];}else{kl=camL;kR=kL=lerpA(REST,CHEER(t),bump(t,ln.start-.1,ln.end+.4));kp.jump=Math.abs(Math.sin((t-ln.start)*5.2))*.08*(t>ln.start&&t<ln.end?1:0);}}
    if(c.kind==='pop'){const by=l[0].speaker,cast=bump(t,l[0].start-.1,pa+.5);if(by==='teacher'){tR=tL=lerpA(REST,CAST,cast);tl=[.6,-.15];kl=[-.6,-.2];}else{kR=kL=lerpA(REST,CAST,cast);kl=[-.6,-.12];tl=[.6,-.2];}
      if(t>pa){const e=ss(pa+.2,pa+.5,t);tl=[.55,.0];kl=[-.55,.1];tp.wow=kp.wow=1;const sp=l[1].speaker;if(sp==='kid')kR=lerpA(kR,WOW,e*(1-ss(l[1].end,l[1].end+.3,t))),kl=t>l[1].start?camL:kl;else tl=t>l[1].start?camL:tl;if(t<l[1].start)tp.open=kp.open=.5*e;}
      if(c.pause_at){const e=ss(l[1].end,l[1].end+.3,t)*(1-ss(P+.1,P+.35,t));tR=lerpA(tR,EAR,e);if(t>l[1].end){tl=camL;kl=camL;}if(t>P+.1){const q=ss(P+.1,P+.35,t);tR=tL=kR=kL=lerpA(REST,CHEER(t),q);tp.open=kp.open=.5;kp.jump=Math.abs(Math.sin((t-P)*5.4))*.09*q;}}}
    if(c.kind==='bye'){tR=WAVE(t);kL=WAVE(t+.2);tl=kl=camL;kp.open=.4;}
    const nb=Math.abs(t-P)<.4;so.pose(t,{R:tR,L:tL,look:tl,talk:who==='teacher'?lv:0,noblink:nb,...tp});le.pose(t,{R:kR,L:kL,look:kl,talk:who==='kid'?lv:0,noblink:nb,...kp});
    // 箱子或車子
    const op=c.kind==='pop'?bump(t,pa-.15,c.end+.1,.25):0,sh=c.kind==='pop'&&t<pa?ss(l[0].start+.4,pa,t):0;
    if(car){const x=c.kind==='open'?-6.5*(1-ss(c.start,c.start+1.3,t)):0;car.position.set(x,Math.abs(Math.sin(t*26))*.03*sh,-.75);car.rotation.set(0,0,Math.sin(t*22)*.012*sh);}
    else{MB.visible=true;MB.rotation.z=Math.sin(t*30)*.035*sh;MB.scale.set(1+op*.03,1-op*.04+Math.abs(Math.sin(t*24))*.04*sh,1);lid.rotation.x=-op*1.75;}
    glow.position.set(0,car?1.75:1.6,-1.1);glow.material.opacity=op*.9;glow.visible=op>.01;
    const n=pops.indexOf(c);if(n>=0&&t>pa){const g=cards[c.w],q=clamp((t-pa)/.55),y=1-(1-q)**3;g.visible=true;const e=1+Math.sin(q*Math.PI)*.25,talk=t>l[1].start&&t<l[1].end?lv*.06:0,ch=t>P?Math.sin(clamp((t-P)/.5)*Math.PI)*.15:0;g.scale.setScalar(Math.max(.01,(car?1.12:1.05)*(.2+.8*y)*e*(1+talk+ch)));g.position.set(0,(car?.7:.6)+y*(car?1.35:1.12)+Math.sin(t*2.2)*.03,(car?-.45:.15));g.rotation.y=(1-y)*6+Math.sin(t*1.4)*.28;}
    if(c.kind==='bye')cards.forEach((g,i)=>{const a=t*1.1+i*2.1;g.visible=true;g.scale.setScalar(car?.8:.62);g.position.set((i-(cards.length-1)/2)*(car?.85:.56),(car?1.75:1.25)+(i===1?(car?.2:.42):0)+Math.sin(a*2)*.06,.3);g.rotation.y=Math.sin(a)*.4;});
    if(t>P)sparkle(t,P+.1,[0,1.7,.2]);else sparkle(t,pa,[0,1.6,.2]);confetti(t,c.kind==='bye'?c.start:1e9);};
  const PX=[.74,1.4,-.6];
  const lesson=(t,c,who,lv)=>{const l=c.lines,P=c.pause_at||1e9,ln=l[l.length-1],two=c.board.length>14,cl=[-.12,0];
    c.kind==='intro'?shoot([[-.1,1.8,5.6],[-.15,1.47,0]],[[-.1,1.75,5.0],[-.15,1.47,0]],ss(c.start,c.end,t)):c.kind==='end'?shoot([[-.1,1.7,4.7],[-.1,1.47,0]],[[-.1,1.75,5.4],[-.1,1.47,0]],ss(c.start,c.end,t)):shoot([[-.12,1.7,4.8],[-.1,1.47,0]],[[-.05,1.67,4.55],[-.05,1.47,0]],ss(c.start,Math.min(P,c.end),t));
    board(c.board);so.root.position.set(-1.12,0,-.1);so.root.rotation.y=.22;let R=REST,L=REST,sl=cl,open=0,jump=0;
    if(c.kind==='word'){L=lerpA(REST,[1.15,1.05,.25,0,0,0],bump(t,c.start+.15,ln.start));if(t<l[0].start+.25)sl=[.62,.02];const e=ss(ln.end,ln.end+.25,t)*(1-ss(P+.05,P+.3,t)),f=bump(t,ln.start-.3,ln.end+.25);R=lerpA(lerpA(REST,[.75,.45,1.6,.1,0,0],f),EAR,e);if(t>P+.1){const q=ss(P+.1,P+.35,t);R=L=lerpA(REST,CHEER(t),q);open=.5;jump=Math.abs(Math.sin((t-P)*5.4))*.06*q;}}
    if(c.kind==='intro')R=t<ln.start-.2?lerpA(REST,CHEER(t),bump(t,c.start+.2,ln.start)):lerpA(REST,[.4,.35,1.9,.2,0,0],ss(ln.start-.1,ln.start+.2,t));
    if(c.kind==='end'){R=WAVE(t);L=lerpA(REST,CHEER(t),bump(t,c.start,c.start+1.4));open=lv>.1?0:.45;}
    so.pose(t,{R,L,look:sl,talk:who==='teacher'?lv:0,happy:1,open,jump,noblink:Math.abs(t-P)<.4});
    const g=c.kind==='end'?trophy:c.kind==='word'?cards[c.w]:null;if(g){const p=clamp((t-c.start)/.45),po=p<1?1+2.7*(p-1)**3+1.7*(p-1)**2:1,ch=t>P?Math.sin(clamp((t-P)/.5)*Math.PI)*.15:0;g.visible=true;g.scale.setScalar(Math.max(.01,po*(1+lv*.05+ch)*(g===trophy?1:two?.9:1.08)));g.position.set(PX[0],PX[1]-(two?.14:0)+Math.sin(t*2)*.025,PX[2]);g.rotation.y=Math.sin(t*1.4)*.3;}
    sparkle(t,c.kind==='end'?c.start+.3:P+.05,PX);confetti(t,c.kind==='end'?c.start+.2:1e9);};
  let W=0,H=0;
  const draw=(t,who,lv)=>{const w=kit.host.clientWidth||320,h=kit.host.clientHeight||180;if(w!==W||h!==H){W=w;H=h;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
    const c=ep.scenes.find(x=>t<x.end)||ep.scenes[ep.scenes.length-1],L=!!c.lesson;ST.visible=!L;CL.visible=L;le.root.visible=!L;MB.visible=!L&&!car;if(car)car.visible=!L;glow.visible=false;trophy.visible=false;cards.forEach(g=>{g.visible=false;});
    s.background=bg[L?1:0];(L?lesson:story)(t,c,who,lv);r.render(s,cam);};
  const bg=[new T.Color(hue[2]),new T.Color(0xffe9b8)];
  return{draw,info:()=>r.info.render,dispose(){if(car)s.remove(car);const seen=new Set();s.traverse(o=>{if(o.geometry&&o.geometry!==sph&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}for(const m of[].concat(o.material||[]))if(!seen.has(m)){seen.add(m);m.dispose();}});sun.shadow.map&&sun.shadow.map.dispose();bin.forEach(x=>x.dispose());sph.dispose();}};
}
