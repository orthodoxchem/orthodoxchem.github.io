// 수학여행 열차. 좌표와 카메라는 미터 기준, 창밖 이동 방향은 +Z다.
import {makeSatchel} from './story_art.js';
import {M} from './const.js';
import {createRailView} from './railview.js';

// 안쪽 유리면 3mm 앞. 한 번만 그린 자국이 터널의 어둠 속에서 서서히 드러난다.
function childPrint(g,w,h){
  let seed=37126;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const tau=2*Math.PI;
  function haze(x,y,a,b,alpha,angle=0){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(a,b);
    const fog=g.createRadialGradient(0,0,0,0,0,1);
    fog.addColorStop(0,'rgba(219,236,241,'+alpha+')');
    fog.addColorStop(.63,'rgba(207,225,234,'+alpha*.76+')');
    fog.addColorStop(.87,'rgba(176,209,220,'+alpha*.37+')');
    fog.addColorStop(1,'rgba(146,195,215,0)');
    g.fillStyle=fog;g.fillRect(-1,-1,2,2);g.restore();
  }
  haze(254,303,237,259,.15);
  haze(230,371,192,170,.14,-.4);
  g.save();g.translate(260,320);g.rotate(-.106);g.translate(-260,-320);
  // 손바닥 가운데가 비고 손날·엄지두덩·손가락 뿌리가 진한 눌린 자국
  haze(265,355,122,139,.46);
  haze(267,300,103,47,.69,.049);
  haze(216,382,53,85,.76,-.56);
  haze(320,381,39,94,.75,.29);
  haze(278,444,63,34,.65,.06);
  for(let i=0;i<4;i++)haze(197+i*47,278+(i===3?14:0),24,26,.46);
  // 손가락의 세 마디, 손끝 지문, 관절 옆에 얇게 번진 수분
  function digit(x,y,len,r,angle){
    g.save();g.translate(x,y);g.rotate(angle);
    haze(0,len*.48,r*1.2,len*.67,.29);
    haze(0,0,r*1.16,r*1.5,.93);
    haze(-1,len*.43,r*.94,len*.19,.68);
    haze(1,len*.79,r*1.04,len*.22,.66);
    g.lineWidth=1.45;
    for(let j=1;j<10;j++){
      g.beginPath();g.ellipse(0,2,j*r*.096,j*r*.12,.13,.39,tau-.3-rand()*.6);
      g.strokeStyle=j%2?'#506c803d':'#ffffff45';g.stroke();
    }
    g.restore();
  }
  digit(99,310,108,23,-.92);
  digit(155,131,136,20,-.28);
  digit(227,88,173,21,-.08);
  digit(305,116,149,20,.13);
  digit(385,183,107,18,.4);
  g.globalCompositeOperation='destination-out';
  g.lineCap='round';
  for(const [x,y,u,v,m,n,l] of [[176,326,250,305,349,334,5],[179,339,255,324,258,424,5],[214,380,290,343,348,351,3],[236,437,267,453,300,447,2]]){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(u,v,m,n);g.strokeStyle='#0008';g.lineWidth=l;g.stroke();
  }
  g.restore();
  // 매 프레임 바뀌지 않는 결로 입자와 손목 아래 물방울
  const pixels=g.getImageData(0,0,w,h),data=pixels.data;
  for(let j=3;j<data.length;j+=4)if(data[j])data[j]*=.48+.82*rand();
  g.putImageData(pixels,0,0);
  for(const [x,y,len] of [[188,421,43],[243,448,73],[306,438,23]]){
    const run=g.createLinearGradient(x,y,x,y+len);
    run.addColorStop(0,'#b1e0ea00');run.addColorStop(1,'#d4f0f578');
    g.fillStyle=run;g.fillRect(x,y,2.3,len);
    haze(x+1,y+len,4.1,7,.75);
  }
  for(let j=0;j<730;j++){
    const a=rand()*tau,d=rand()**.63,r=.4+rand()**3*2.8;
    g.fillStyle=j%4?'#daf6fb57':'#e3faffab';
    g.beginPath();g.arc(252+207*d*Math.cos(a),292+245*d*Math.sin(a),r,0,tau);g.fill();
  }
}

export function createCoach(engine,chars) {
  const T=engine.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.025,150);
  const pi=Math.PI, sin=Math.sin, low=engine.quality==='low';
  const spent=new Set(), keep=v=>(spent.add(v),v);
  scene.background=new T.Color(0x96c6df);
  scene.environment=engine.scene.environment;scene.environmentIntensity=.29;
  const scenery=createRailView(T,scene);
  const hemi=new T.HemisphereLight(0xfff9ee,0xc6d8ea,1.71);
  const sun=new T.DirectionalLight(0xffdda3,2.15);
  const fill=new T.DirectionalLight(0xfff9f1,.73);
  sun.position.set(3.4,2.7,-1.2);fill.position.set(-2,1.5,-2.7);
  if(!low){
    sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-4.8,right:4.8,top:3.8,bottom:-3.8,near:.05,far:13});
    sun.shadow.bias=-.00045;sun.shadow.normalBias=.011;
    sun.shadow.camera.updateProjectionMatrix();
  }
  scene.add(hemi,sun,fill);
  const tex=(w,h,paint)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  };
  const solid=(color,other={})=>keep(new T.MeshStandardMaterial({color,roughness:.76,...other}));
  const print=(map,options={})=>keep(new T.MeshBasicMaterial({map,toneMapped:false,...options}));
  const light=color=>keep(new T.MeshBasicMaterial({color,toneMapped:false}));
  const white=solid(0xf3ecdc), shell=solid(0xc6d1d0), seam=solid(0x829996), ink=solid(0x253641);
  const chrome=solid(0xb1c3cb,{metalness:.62,roughness:.37}), rub=solid(0x1c2a36), trim=solid(0x427880);
  const led=light(0xfff3db),led2=light(0xfdfaf1), floor=solid(0x535961);
  const carpet=solid(0x294c5b),teal=solid(0x47acaa), red=solid(0xcf4c33);
  const cotton=solid(0xfff4dd,{roughness:1}), bolster=solid(0x12354f), piping=solid(0x426b7b);
  const weave=tex(256,256,(g,w,h)=>{
    g.fillStyle='#204863';g.fillRect(0,0,w,h);
    for(let i=0;i<256;i+=3){
      g.fillStyle=i%2?'#b5d9ff0c':'#041d3429';g.fillRect(0,i,w,1);g.fillRect(i,0,1,h);
    }
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      g.fillStyle=(i+j)%3?'#4c899c':'#b89168';g.fillRect(i*16+3+j%2*7,j*16+5,3,1.7);
      g.fillStyle='#0f354f';g.fillRect(i*16+5+j%2*7,j*16+7,2,2);
    }
  });
  const wool=solid(0xffffff,{map:weave,roughness:.96});
  // 곡면이 있는 부품도 동일한 형상은 한 번만 올린다.
  const groups=new Map(),shapes=new Map(),dummy=new T.Object3D();
  function geometry(w,h,d,r){
    const key=[w,h,d,r].join('/');
    if(shapes.has(key))return shapes.get(key);
    const n=r?4:1,g=keep(new T.BoxGeometry(w,h,d,n,n,n));
    if(r){
      const p=g.attributes.position,no=g.attributes.normal,v=new T.Vector3(),q=new T.Vector3();
      const radi=Math.min(w*.49,h*.49,d*.49,r),a=new T.Vector3(w/2-radi,h/2-radi,d/2-radi),b=a.clone().negate();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        for(const k of ['x','y','z'])if(Math.abs(v[k])>1e-6 && Math.abs(v[k])<a[k]+radi*.98)v[k]=Math.sign(v[k])*a[k];
        q.copy(v).clamp(b,a);v.sub(q).normalize();no.setXYZ(i,v.x,v.y,v.z);
        q.addScaledVector(v,radi);p.setXYZ(i,q.x,q.y,q.z);
      }
    }
    shapes.set(key,g);return g;
  }
  function place(geo,mat,x,y,z,rx=0,ry=0,rz=0){
    const k=geo.id+'-'+mat.id;
    if(!groups.has(k))groups.set(k,{geo,mat,poses:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    groups.get(k).poses.push(dummy.matrix.clone());
  }
  const box=(mat,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>place(geometry(w,h,d,r),mat,x,y,z,rx,ry,rz);
  const planes=new Map();
  function panel(mat,x,y,z,w,h,ry=0,rx=0){
    const k=w+'/'+h;if(!planes.has(k))planes.set(k,keep(new T.PlaneGeometry(w,h)));
    place(planes.get(k),mat,x,y,z,rx,ry);
  }
  const shade=print(tex(64,64,g=>{
    const grad=g.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'rgba(4,17,34,.68)');grad.addColorStop(.55,'rgba(4,17,34,.4)');grad.addColorStop(1,'rgba(4,17,34,0)');
    g.fillStyle=grad;g.fillRect(0,0,64,64);
  }),{transparent:true,depthWrite:false});
  const logo=print(tex(256,72,g=>{
    g.fillStyle='#23717b';g.beginPath();g.moveTo(9,52);g.lineTo(44,13);g.lineTo(88,52);g.lineTo(45,31);g.fill();
    g.fillStyle='#d68943';g.beginPath();g.arc(76,19,9,0,2*pi);g.fill();
    g.font='bold 35px sans-serif';g.fillStyle='#315161';g.fillText('해솔열차',100,46);
  }),{transparent:true,depthWrite:false});
  const folder=print(tex(144,120,g=>{
    g.fillStyle='#faf5e4';g.fillRect(0,0,144,120);g.fillStyle='#277f82';g.fillRect(0,0,8,120);
    g.font='bold 22px sans-serif';g.fillStyle='#24455c';g.fillText('바다로',16,30);
    g.fillStyle='#d88954';g.beginPath();g.arc(108,53,25,0,2*pi);g.fill();g.fillStyle='#76b8bc';g.fillRect(8,55,144,65);
  }));
  scene.add(camera);
  box(floor,0,-.045,0,3.14,.09,17.7);
  box(carpet,0,.004,0,.79,.01,17.55);
  box(white,0,2.33,0,3.15,.10,17.65);
  const clear=solid(0x96b2bc,{metalness:.1,roughness:.3});
  const bags=[0x493d40,0xc8694e,0xd49743,0x9cb7b0,0x273651,0x7b465b,0x3e6b73,0xdabca6].map(c=>solid(c));
  const seats=[];
  function seat(x,z){
    // 패브릭 쿠션, 쉘, 헤드레스트와 타공 밴드. 양옆 날개를 팔과 겹치지 않게 놓는다.
    box(ink,x,.246,z,.42,.135,.425,.025);
    box(bolster,x,.334,z-.003,.503,.092,.505,.035);
    box(wool,x,.398,z-.012,.491,.094,.493,.042);
    box(shell,x,.765,z+.296,.508,.797,.09,.042,.115);
    box(bolster,x,.786,z+.235,.49,.755,.132,.061,.115);
    box(wool,x,.73,z+.184,.413,.577,.092,.041,.12);
    for(const sign of [-1,1]){
      box(wool,x+sign*.209,.75,z+.171,.075,.6,.14,.037,.115,sign*.16);
      box(piping,x+sign*.173,.735,z+.14,.006,.47,.008,0,.115);
      box(bolster,x+sign*.21,1.03,z+.182,.079,.255,.179,.039,.02,sign*.18);
    }
    box(wool,x,1.04,z+.235,.462,.27,.19,.07,.07);
    box(cotton,x,1.085,z+.252,.365,.194,.212,.039,.075);
    box(teal,x,1.002,z+.136,.361,.009,.006,.002,.075);
    panel(logo,x,1.083,z+.144,.142,.04,pi,-.075);
    box(cotton,x,1.085,z+.365,.356,.17,.026,.012,.073);
    box(teal,x,1.013,z+.374,.346,.009,.006,.002,.073);
    panel(logo,x,1.089,z+.38,.142,.04,0,.075);
    // 접이식 테이블과 망사 주머니가 있는 좌석 뒷면
    box(seam,x,.832,z+.358,.425,.345,.037,.014,.115);
    box(white,x,.832,z+.371,.411,.316,.035,.016,.115);
    box(chrome,x,.986,z+.408,.085,.037,.023,.01);
    box(ink,x,.976,z+.419,.052,.015,.008,.004);
    box(ink,x,.565,z+.294,.386,.195,.064,.02);
    panel(folder,x-.052,.633,z+.327,.219,.159,0,.07);
    box(trim,x,.563,z+.334,.392,.176,.011,.005);
    box(piping,x,.654,z+.334,.396,.013,.023,.005);
  }
  for(const sign of [-1,1]){
    box(chrome,sign*.387,.012,0,.019,.009,17.46);
    box(trim,sign*.356,.01,0,.011,.006,17.46);
    box(shell,sign*1.444,2.171,0,.37,.39,17.55,0,0,0,sign*.69);
    box(seam,sign*.63,2.274,0,.218,.025,17.5);
    box(led,sign*.63,2.252,0,.169,.029,17.5,.012);
    box(chrome,sign*.315,2.267,0,.017,.03,17.5);
    box(chrome,sign*.968,2.267,0,.038,.028,17.5);
    box(clear,sign*1.284,1.864,0,.533,.046,15.72);
    box(white,sign*1.033,1.893,0,.063,.112,15.74,.023);
    box(chrome,sign*1.002,1.877,0,.015,.026,15.72);
    box(led2,sign*1.267,1.831,0,.106,.018,15.72);
    for(let i=-7;i<=7;i++){
      seat(sign*.675,i); seat(sign*1.225,i);
      for(const q of [.405,.95,1.49]){
        box(seam,sign*q,.488,i+.06,.033,.25,.088,.012,-.24);
        box(ink,sign*q,.61,i-.036,.064,.065,.394,.028);
        box(piping,sign*q,.64,i-.036,.06,.012,.332,.005);
      }
      box(ink,sign*.95,.18,i,1.026,.052,.32,.009);
      for(const q of [.624,1.29])box(seam,sign*q,.091,i,.078,.182,.207,.017);
      panel(shade,sign*.91,.014,i,1.57,1.34,0,-pi/2);
      const n=8+i, face=sign<0?'A    B':'C    D';
      const plate=print(tex(288,70,g=>{
        g.fillStyle='#204255';g.fillRect(0,0,288,70);
        g.fillStyle='#fff6dd';g.font='bold 50px sans-serif';g.fillText(String(n).padStart(2,'0'),10,54);
        g.fillStyle='#8dc8c6';g.fillRect(88,12,3,46);g.fillStyle='#f5fbff';g.font='bold 40px sans-serif';g.fillText(face,116,51);
      }));
      panel(plate,sign*.994,1.897,i,.315,.077,-sign*pi/2);
      box(seam,sign*.629,2.253,i-.5,.20,.04,.015);
      if(n%2===0){
        box(shell,sign*1.117,2.041,i-.5,.068,.423,.048,.018,0,0,-sign*.36);
        box(seam,sign*1.253,1.925,i-.5,.47,.083,.057,.022);
      }
      // 같은 가방을 반복하지 않고 칸마다 색과 방향, 짐표를 달리한다
      if((n+(sign+1)*2)%5===0)continue;
      const b=bags[(n*3+(sign+1)*2)%bags.length],x=sign*1.28,z=i+.013*(n%4);
      if(n%3){
        box(b,x,2.014,z,.345,.238,.594,.07);
        for(const k of [-1,1]){
          box(ink,x,2.013,z+k*.17,.356,.245,.026,.011);
          box(chrome,x-sign*.18,2.005,z+k*.17,.013,.052,.028,.006);
        }
        box(ink,x-sign*.179,2.07,z,.027,.033,.16,.013);
        box(n%2?red:cotton,x-sign*.188,2.017,z+.061,.013,.102,.048,.005,-.27);
      }else{
        box(b,x,2.03,z,.293,.283,.456,.099);box(b,x-sign*.136,1.995,z,.095,.196,.324,.041);
        box(ink,x-sign*.181,2.05,z,.01,.011,.27);
        box(chrome,x-sign*.187,2.033,z+.11,.012,.041,.009);
        box(ink,x,2.171,z,.052,.043,.138,.016);
      }
    }
  }
  const route=print(tex(1024,184,(g,w,h)=>{
    g.fillStyle='#0e2130';g.fillRect(0,0,w,h);g.fillStyle='#64d8ce';g.fillRect(8,9,161,h-18);
    g.textAlign='center';g.font='bold 102px sans-serif';g.fillStyle='#0b2b3d';g.fillText('03',88,125);
    g.font='bold 72px sans-serif';g.fillStyle='#fff2d3';g.fillText('해 솔 행',491,98);
    g.font='500 38px sans-serif';g.fillStyle='#8ed7dc';g.fillText('H A E S O L',491,152);
    g.font='bold 69px monospace';g.fillStyle='#ffb469';g.fillText('07:42',866,115);
  }));
  const poster=print(tex(320,456,(g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'#2a8798');gradient.addColorStop(1,'#ffe3b7');
    g.fillStyle=gradient;g.fillRect(0,0,w,h);g.fillStyle='#fffbe5';g.font='bold 45px sans-serif';g.fillText('바다로 가는',27,77);g.fillText('첫 기차',27,135);
    g.beginPath();g.arc(218,282,55,0,pi*2);g.fill();g.fillStyle='#2b7388';g.fillRect(0,310,w,h-310);
    for(let j=0;j<18;j++){g.fillStyle=j%2?'#ffc580':'#f6ede4';g.fillRect(197+sin(j*4)*32,313+j*6,15+(j*7)%42,2);}
  }));
  for(const s of [-1,1]){
    const z=s*8.78,ry=s===1?pi:0;
    box(shell,0,1.164,z,3.135,2.324,.075);
    box(ink,0,1.014,z-s*.045,1.115,2.04,.091,.044);
    for(const k of [-1,1]){
      box(white,k*.261,1,z-s*.10,.51,2,.035);
      box(trim,k*.261,.89,z-s*.128,.51,.086,.009);
      box(ink,k*.261,1.36,z-s*.133,.38,.82,.043,.021);
      box(clear,k*.261,1.36,z-s*.15,.335,.779,.018);
    }
    panel(route,0,2.126,z-s*.088,1.25,.22,ry);
    panel(poster,.994*s,1.36,z-s*.063,.48,.685,ry);
  }
  for(const {geo,mat,poses} of groups.values()){
    const obj=keep(new T.InstancedMesh(geo,mat,poses.length));
    poses.forEach((m,i)=>obj.setMatrixAt(i,m));obj.receiveShadow=true;
    obj.castShadow=mat===bolster||mat===wool||mat===cotton||mat===ink;
    scene.add(obj);
  }
  const dew=print(tex(512,576,childPrint),{transparent:true,depthWrite:false,opacity:0});
  const handprint=new T.Mesh(keep(new T.PlaneGeometry(.23,.259)),dew);
  handprint.name='8번 창가 유리에 맺힌 작은 손자국';
  handprint.position.set(1.63,1.265,-.342);
  handprint.rotation.y=-pi/2;
  handprint.visible=false;
  scene.add(handprint);
  // 선생님이 찍는 사진. 8C의 겨울, 민서 앞에서 반을 모으는 도윤도 함께 담긴다.
  const riders=[
    [1,1.225,0,'rian'],[2,-.675,0,'chat',-.96],[14,-1.225,0,'look',.99],
    [13,.675,1,'peek',.52],[12,1.225,1,'look',.63],[5,-.675,1,'phone'],[17,-1.225,1,'chat',-.92],
    [10,.675,2,'sleep',-.64],[15,1.225,2,'look',.57],[3,-.675,2,'peek',-.6],[11,-1.225,2,'chat',-.56],
    [4,.675,3,'chat',-.93],[21,1.225,3,'chat',1.02],[9,-.675,3,'look',-.74],[6,-1.225,6,'phone'],
    [19,.675,4,'peek',.84],[27,1.225,4,'look',.9],[8,-.675,4,'chat',.74],[25,-1.225,4,'chat',-.68],
    [18,.675,5,'chat',-.72],[29,1.225,5,'look',1],[26,-.675,5,'peek',-.98],[28,-1.225,5,'phone'],
    [24,.675,6,'chat',.7],[20,-.675,6,'look',-.6],
    [22,-.177,-.47,'snap',-.08,[-1.225,3]],[7,.18,1.42,'call',.12,[1.225,6]],
    [23,-.20,2.65,'lean',1.36,[-.675,7]],[16,.28,3.48,'stow',-1.57,[.675,7]]
  ];
  if(new Set(riders.map(r=>r[0])).size!==29)throw Error('3호차 출발 명단을 확인하세요');
  for(const [id,x,z,pose,turn=0,home] of riders)seats.push({id,x,z,pose,turn,home});
  // 사진을 찍을 동안만 민서는 도윤 곁으로, 반대편 친구는 민서 자리로 옮겼다.
  seats.find(a=>a.id===13).photo=[-.675,0];
  seats.find(a=>a.id===2).photo=[.675,1];
  seats.push({id:0,x:.675,z:0,pose:'winter'});
  // 구출 때의 가방을 그대로 쓴다. 손에 들면 좁은 면이 통로를 향한다.
  const bag=makeSatchel(T,(parent,g,color,x,y,z,bright)=>{
    const mat=bright?light(color):solid(color);
    const obj=new T.Mesh(keep(g),mat);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  });
  bag.root.scale.setScalar(1/M);
  bag.body.rotation.z=Math.PI/2;bag.body.position.y=-.421;bag.loop.rotation.y=.24;
  bag.root.visible=false;scene.add(bag.root);
  let leftSeat=false,tapTime=0;
  const pv=new T.Vector3(),pt=new T.Vector3(),aim=new T.Vector3();
  let board=null,clock=0,beat=null,since=0,tunnel=0,surge=-1;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function exit(){
    if(engine.alt?.scene===scene)engine.alt=null;
    board?.dispose();board=null;clock=0;beat=null;since=0;tunnel=0;surge=-1;
    handprint.visible=bag.root.visible=leftSeat=false;
  }
  function update(dt,shot,rian){
    if(!board){board=chars.board(scene,seats);engine.alt={scene,camera};}
    const first=beat==null;
    if(shot===beat)tapTime+=dt;else tapTime=0;
    if(shot!==beat){
      beat=shot;since=0;
      if(beat==='satchel')leftSeat=true;
      else if(beat==='ride'||beat==='title'||beat==='classPic'||beat==='classJoin')leftSeat=false;
      if(beat==='torrent')surge=0;
      else if(beat!=='impact')surge=-1;
    }
    since+=dt;clock+=dt;
    const sw=reduced?0:1, jolt=beat==='impact'?Math.min(1,since*2.4):0;
    const drift=sw*sin(clock*.86)*.013, pulse=sw*sin(clock*7)*.0025;
    const hit=(s)=>Math.exp(-Math.abs(since-s)*9.2);
    const slam=jolt?hit(.55)+.71*hit(1.32)+.42*hit(2.16)+hit(3.12)+.67*hit(4.51):0;
    const burst=beat==='impact'?Math.exp(-since*14)+.84*slam:0;
    const wet=surge>=0,night=wet||beat==='palm'||beat==='impact';
    if(wet)surge+=dt;
    tunnel=night?Math.min(1,Math.max(beat==='impact'?1:.78,tunnel+dt*1.33)):0;
    scenery.update(clock,tunnel,wet?(reduced?.66+surge*.33:surge):-1);
    dew.opacity=wet?0:T.MathUtils.smoothstep(tunnel,.38,.89);
    handprint.visible=dew.opacity>0;
    sun.intensity=(1-tunnel)*2.12;fill.intensity=(night?.48:.68)+burst*sw*2.9;
    hemi.intensity=(1.73-.76*tunnel)*(jolt>.28?.24:1);
    scene.environmentIntensity=.29-.19*tunnel;
    const ar=engine.camera.aspect, narrow=ar<.93, portrait=ar<.66;
    const portraitShot=beat==='classPic'||beat==='classJoin',aisle=beat==='ride'||portraitShot,title=beat==='title';
    const reply=beat==='ear',behind=reply||beat.startsWith('backrest'),pass=beat==='satchel';
    const fov=behind?(portrait?79:63):pass?(portrait?75:66):aisle?(narrow?74:portraitShot?48:ar>1.87?53:57):title?(narrow?66:55):portrait?69:narrow?64:51;
    if(behind){
      pv.set(.058+drift,1.182+pulse,.245);
      if(reply)pt.set(.654,portrait?.719:.776,.82);else pt.set(.545,1.06,.592);
    }else if(pass){
      pv.set(.314+drift,1.245+pulse,-.11);
      pt.set(.032,1.055,-.986-since*1.04);
    }else if(aisle){
      // 통로로 들어서서 반 전체를 보는 첫 장면
      // classPic에서 classJoin으로 넘어갈 때도 선생님의 시선은 그대로 둔다.
      const push=sw*(1-Math.exp(-.36*since));
      const fit=Math.max(0,1.34/(ar*Math.tan(fov*Math.PI/360))-1.93);
      if(portraitShot){
        pv.set(.16,1.61,-2.02-fit);
        pt.set(.29,1.088,.53);
      }else{
        pv.set(.035+drift,1.904+pulse,-1.9-fit+push*.14);
        pt.set(.02,1.132,1.02);
      }
    }else{
      const x=title?.11:narrow?.09:.30;
      pv.set(x+drift,1.165+pulse,title?-.61:-.54);
      pt.set(1.195,1.067,-.06);
      if(title){pt.x+=.28;pt.z-=.33;pt.y=1.075;}
      if(beat==='voice')pt.y-=.058;
      if(beat==='palm'){pt.x+=.1;pt.y+=.09;}
      if(wet){pt.x+=.145;pt.z-=portrait?.195:.24;}
    }
    camera.fov=fov;camera.aspect=ar;camera.updateProjectionMatrix();
    const cue={title,leftSeat,since,tapTime,beat:title?'ride':reply?'snackReply':beat==='torrent'?'palm':beat,talk:!title&&rian?.talk>0,mood:rian?.mood,look:pv.toArray()};
    // 셔터 이후 암전할 때까지는 같은 표정과 손동작을 유지한다.
    if(beat!=='classJoin'||since-dt<1.65)board.update(dt,clock,cue);
    bag.root.visible=pass||portraitShot;
    if(bag.root.visible){
      const palm=board.joint(13,'rightHand'),knuckle=board.joint(13,'rightMiddleProximal');
      if(palm){
        bag.root.position.copy(palm);
        if(knuckle)bag.root.position.lerp(knuckle,.84);
        // 고리의 윗둘레가 쥔 손의 끝마디에 닿는다.
        bag.root.position.x+=.016;bag.root.position.y-=.101;bag.root.position.z+=.004;
        bag.root.rotation.x=pass?.07*Math.sin(6*since):0;
      }else bag.root.visible=false;
    }
    const eye=board.eyePos?.(1);
    if(eye&&!aisle&&!behind&&!pass){
      pt.y=eye.y-(title&&!narrow?.075:portrait?.21:.168)-(beat==='voice'?.055:0)+(beat==='palm'||wet?.10:0);
      if(title&&narrow)pt.y=eye.y-.41;
    }
    if(first||aisle||title||behind||pass||since<=dt&&(beat==='ear'||leftSeat&&beat==='torrent'))aim.copy(pt);
    else aim.lerp(pt,1-Math.exp(-dt*5.8));
    camera.position.copy(pv);camera.lookAt(aim);
    if(!portraitShot)camera.rotateZ(sw*(sin(clock*1.54)*.0038+jolt*(.17+sin(clock*45)*.039)));
    if(jolt){
      const slide=jolt*T.MathUtils.smoothstep(since,.57,3.14);
      camera.position.y-=sw*(jolt*.105+slide*.21+.037*slam);
      camera.position.x+=sw*(jolt*.065+sin(7*since)*.037*slide);
      camera.rotateZ(sw*(slide*.33+slam*.089));
      camera.rotateX(sw*(-.135*slide+.042*slam+sin(33*since)*slide*.011));
      if(since>.78){fill.intensity*=.13+.42*slam;hemi.intensity*=.36;scene.environmentIntensity=.034;}
    }
  }
  function dispose(){exit();scenery.dispose();sun.shadow.dispose();for(const a of spent)a.dispose();}
  return {update,exit,dispose,scene,camera,get active(){return !!board;}};
}
