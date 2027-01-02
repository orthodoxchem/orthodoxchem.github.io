// 능선. 플레이어가 보는 물체와 놓을 곳, 물높이와 판정은 모두 미터 단위다.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const bar=1.02,top=.445,landing=1.99,floor=.475,width=.91;
const footprint=p=>p.pick?.185:.145;
const fits=p=>Math.abs(p.x-landing)<=width/2-footprint(p);
const water=p=>.097+.176*Math.min(1,p.t/p.limit)+.012*Math.sin(4*p.t);

export function takeSupply(pick,strap,miss=0){
  return {v:1,pick,strap:!!strap,miss,t:0,limit:18+(strap?5:0)+Math.min(2,miss)*7,
    phase:'ready',x:pick?.39:.24,y:.097,vx:0,vy:0,raised:false,bump:false,near:false};
}
export function reviveSupply(raw,trail){
  if(!raw||raw.v!==1||![0,1].includes(raw.pick)||!!raw.strap!==!!trail?.strap||
     !Number.isInteger(raw.miss)||raw.miss<0||!['ready','play','lost','safe'].includes(raw.phase))return null;
  const p=takeSupply(raw.pick,raw.strap,raw.miss);
  if(![raw.t,raw.x,raw.y,raw.vx,raw.vy].every(Number.isFinite)||raw.t<0||raw.t>p.limit||
     raw.x<-.23||raw.x>2.78||raw.y<0||raw.y>1.2)return null;
  Object.assign(p,{phase:raw.phase,x:raw.x,y:raw.y,t:raw.t,vx:raw.vx,vy:raw.vy,
    raised:!!raw.raised,bump:!!raw.bump,near:!!raw.near});
  return p;
}
export function catchControl(p,cmd){
  if(p.phase==='lost'||p.phase==='safe')return;
  if(cmd===0){
    if(p.phase==='ready')p.phase='play';
    // 양쪽 판을 함께 들 수 있는 순간은 물이 턱에 부딪혀 판을 위로 밀 때다.
    if(p.pick&&!p.raised&&p.x<.69){p.bump=true;return 'splash';}
    p.raised=!p.raised;p.bump=false;
    if(!p.raised&&fits(p)&&p.y>=floor)p.vx=0;
    return p.raised?'whoosh':'lever';
  }
  if(p.phase==='play'&&p.raised&&[-1,1].includes(cmd)){
    p.vx=clamp(.51*p.vx+cmd*(p.pick?.85:1.05),-1.6,1.6);
    return 'mtick';
  }
}
export function flowCatch(p,dt){
  if(p.phase!=='play')return;
  let sound;
  // 낮은 프레임률에서도 한 번의 이동으로 쇠턱과 작업대 양쪽을 넘지 않는다.
  for(let left=Math.min(.25,dt);left>.000001;){
    const h=Math.min(left,1/100);left-=h;
    p.t=Math.min(p.limit,p.t+h);
    const r=footprint(p),wet=p.y<=water(p)+.024;
    if(p.t>=p.limit){
      p.phase='lost';p.raised=false;return 'splash';
    }
    const vx=wet?.56:(p.raised&&!p.pick&&!fits(p)?.165:0);
    p.vx+=(vx-p.vx)*(1-Math.exp(-h*(wet?5.8:p.pick?2.4:3.18)));
    const height=p.pick?.704:.836;
    p.vy+=h*(p.raised?(height-p.y)*52-p.vy*12:-5.8);
    const last=p.x;
    let x=clamp(last+p.vx*h,-.22,2.77),y=p.y+p.vy*h;
    const impact=(from,to,level)=>{
      if(y>=level)return;
      if(last<=from){if(x>from){x=from;p.vx=0;}}
      else if(last>=to){if(x<to){x=to;p.vx=0;}}
      else{y=level;p.vy=Math.max(0,p.vy);}
    };
    impact(bar-r-.045,bar+r+.045,top);
    impact(landing-width/2-r,landing+width/2+r,floor);
    if(y<=water(p)){
      if(!wet&&p.vy<-.2)sound='splash';
      y=water(p);p.vy=0;
    }
    p.x=x;p.y=y;
    if(x>=bar-r-.06&&!p.near){p.near=true;if(!p.raised)sound='clunk';}
    if(!p.raised&&fits(p)&&y===floor){p.phase='safe';p.vx=0;p.vy=0;return 'solve';}
    if(!p.raised&&x>bar+r&&y<floor)p.near=true;
  }
  return sound;
}
export function catchCue(p){
  const item=p.pick?'구조판':'지도';
  if(p.phase==='safe')return [p.pick?'구조판 두 장을 건졌다':'지도를 건졌다',
    p.pick?'도윤 “두 장이 묶여 있어. 저 위에 드론 보여? 거울 쪽이야!”':
    '리안 “지도에 정차대가 있어. 드론이 거기서 맴도는 중이야!”','정차대로 가기'];
  if(p.phase==='lost')return ['물이 작업대를 덮쳤다',p.miss<2?'도윤 “다시 오면 내가 옆에서 더 오래 잡아 줄게.”':'도윤 “불빛이 초록색으로 바뀌면 바로 내려놔!”','다시 건지기'];
  if(p.phase==='ready')return [item+' → 주황 작업대',p.pick?
    '리안 “두 장은 무거워. 물이 노란 턱까지 밀어 주면 같이 띄워!”':
    '민서 “비닐 안에 지도가 있어. 물에 쓸려 가기 전에 띄워!”',p.pick?'물에 실어 보내기':'지도 띄우기'];
  if(!p.raised){
    if(fits(p)&&p.y>floor)return ['작업대에 내리는 중','도윤 “거기야, 그대로!”','다시 띄우기'];
    if(p.pick&&p.x<.69)return ['물이 판을 밀고 있다','노란 턱에 부딪히면 바로 띄우자.','물살 기다리기'];
    if(p.x>landing&&!fits(p))return [item+' 다시 띄우기','작업대를 지나쳤어. 먼저 띄운 다음 왼쪽으로 당겨!','띄우기'];
    return [item+' 띄우기',p.x>bar?'작업대 위까지 조금만 더! 다시 띄워.':'지금이야. 노란 턱 위로 띄워!','띄우기'];
  }
  if(fits(p)&&p.y>=floor)return ['지금 내려놓기','바닥에 비친 빛이 작업대 안에 들어왔어!','내려놓기'];
  const right=p.x<landing;
  return [right?'오른쪽으로 밀기　→':'←　왼쪽으로 당기기',
    p.y<top?'조금 더 뜨면 노란 턱을 넘길 수 있어.':!right?'지나쳤어. 왼쪽으로 조금만!':
    p.pick?'구조판 아래 빛을 주황 작업대에 맞춰.':'바람에도 밀려. 아래 빛이 초록색이 되면 놓자.','내려놓기'];
}

// 카메라만 해치의 오른쪽으로 돌린다. 장비 선택, 물이 솟는 장면, 인수까지 같은 위치를 쓴다.
export function makeCatchScene({T,m,deck,box,pole,painted,steel,ink,emit}){
  const group=(name,parent)=>{
    const g=new T.Group();g.name=name;parent.add(g);return g;
  };
  const g=group('ridge-runoff',deck);g.visible=false;
  const blue=painted(0x27758b),orange=painted(0xfe6931),cork=painted(0xe4bf86),white=painted(0xfff3ce);
  const signal=emit(0xffbb58),glint=emit(0xb5eceb),w=group('surge',g);
  const rear=group('hatch-locker',g);rear.position.set(-.64,.187,-.266);rear.rotation.y=.34;
  box(0,.022,0,.53,.056,.414,steel,rear);
  for(const side of [-1,1]){
    box(side*.252,.106,0,.03,.19,.407,blue,rear);
    box(0,.106,.195*side,.49,.178,.022,blue,rear);
    box(.166*side,.196,.201,.054,.095,.025,cork,rear);
  }
  const lid=group('open-cover',rear);lid.position.set(0,.192,-.202);lid.rotation.x=-.39;
  box(0,.197,0,.535,.39,.045,ink,lid);
  box(0,.195,.026,.5,.354,.03,blue,lid);
  for(const d of [-1,1])box(d*.092,.193,.052,.044,.186,.014,white,lid).rotation.z=-.61;
  box(0,.2,.052,.046,.188,.014,white,lid).rotation.z=-.61;
  box(0,.013,0,.27,.024,.071,cork,lid);
  const surface=new T.MeshStandardMaterial({color:0x357f92,transparent:true,opacity:.85,roughness:.29,metalness:.24,depthWrite:false});
  const pool=new T.Mesh(new T.PlaneGeometry(13,12,72,62).rotateX(-Math.PI/2),surface);
  const pos=pool.geometry.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  const wave=new Float32Array(pos.count*4);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),k=i*4;
    wave[k]=Math.hypot(x,z);wave[k+1]=.012+.035*Math.max(0,1-wave[k]*.96);
    wave[k+2]=3.7*x+1.3*z;wave[k+3]=x*9-z*6;
  }
  w.add(pool);
  // 거품과 가는 포말은 물이 오르면 함께 올라온다.
  const ripples=[],bubbles=[];
  for(let i=0;i<30;i++){
    const line=box(0,.007,0,.04+(i%6)*.031,.006,.007+i%2*.007,i%3?blue:glint,w);
    line.position.z=.79-(i*13%31)*.043;ripples.push(line);
  }
  for(let i=0;i<4;i++){
    const ring=new T.Mesh(new T.TorusGeometry(1,.012,6,40),glint);
    ring.rotation.x=Math.PI/2;ring.position.y=.012;w.add(ring);bubbles.push(ring);
  }
  const gate=group('yellow-sill',g);
  box(bar,top/2,.217,.09,top,1.19,steel,gate);
  for(let i=0;i<10;i++)box(bar,top-.038,-.319+i*.119,.102,.08,.119,i%2?ink:cork,gate);
  const tray=group('orange-dock',g);
  box(landing,floor-.088,.21,width,.17,1.2,orange,tray);
  for(let i=0;i<6;i++)box(landing+.077*i-.192,floor-.089,.812,.056,.065,.014,ink,tray);
  for(let i=0;i<7;i++)box(landing+.076*i-.228,floor-.002,.21,.014,.005,.3,cork,tray);
  for(const side of [-1,1]){
    box(landing+.35*side,.195,.21,.092,.39,1.04,steel,tray);
    box(landing+.4*side,floor,.21,.052,.013,1.09,signal,tray);
    box(landing,floor,.21+.54*side,.808,.014,.052,signal,tray);
    for(const end of [-1,1]){
      box(landing+.23*side,floor+.004,.21+.26*end,.13,.01,.021,white,tray);
      box(landing+.285*side,floor+.004,.21+.21*end,.021,.01,.1,white,tray);
    }
    box(landing+.39*side,floor-.067,.823,.056,.049,.018,steel,tray);
  }
  // 방수 지도와 한 쌍으로 묶인 접이식 구조판.
  const map=group('sealed-map',g),boards=group('two-planks',g);
  box(0,.021,0,.29,.039,.37,ink,map);
  box(0,.044,0,.276,.009,.345,white,map);
  for(let i=0;i<4;i++){
    const line=box(Math.sin(i)*.047,.052,(i-1.5)*.077,.014,.005,.115,i===3?orange:blue,map);
    line.rotation.y=Math.cos(i+.5)*.56;
  }
  box(-.11,.054,0,.034,.008,.36,orange,map);
  pole(.042,.058,.099,.028,.009,signal,map);
  for(const side of [-1,1]){
    for(let k=0;k<2;k++){
      box(0,.042+k*.086,side*.164,.37,.077,.317,orange,boards);
      box(0,.048+k*.086,side*.319,.246,.03,.027,white,boards);
    }
    box(side*.115,.09,0,.044,.183,.673,ink,boards);
    box(side*.115,.19,.007,.06,.018,.096,cork,boards);
  }
  const under=emit(0x9cf5e5),spot=group('catch-mark',g);
  const ring=new T.Mesh(new T.TorusGeometry(.18,.013,8,32),under);
  ring.rotation.x=Math.PI/2;spot.add(ring);
  const drops=[];
  for(let i=1;i<=6;i++)drops.push(pole(0,i/7,0,.009,.037,under,spot));
  const knot=new T.Vector3(.254,.66,-.526),bend=new T.Vector3(),end=new T.Vector3();
  const dir=new T.Vector3(),up=new T.Vector3(0,1,0);
  const cords=[0,1].map(()=>pole(0,0,0,.012,1,painted(0xeaaa42),g));
  const corners=[[-.11,.08,.56],[2.46,.294,.815],[2.46,.49,.815],[1.54,.49,-.4],
    [.97,.077,.84],[.98,.46,-.41],[-.13,.91,-.15],[2.67,.91,-.15],[2.96,.91,.54],[-.41,.91,.54]];
  function draw(p,t,cam,aspect,h){
    g.visible=!!p;
    if(!p)return;
    const y=water(p)+(p.phase==='lost'?.40:0),z=.21;
    w.position.y=y;
    // 해치에서 퍼지는 잔물결과 작업대 방향으로 흐르는 물의 하이라이트.
    for(let i=0;i<pos.count;i++){
      const k=i*4;
      pos.setY(i,wave[k+1]*Math.sin(11*wave[k]-7*t)+.012*Math.cos(wave[k+2]-3.4*t)+.006*Math.sin(wave[k+3]-5.3*t));
    }
    pos.needsUpdate=true;pool.geometry.computeVertexNormals();
    const inside=p.phase==='safe'||fits(p)&&p.y>=floor;
    signal.color.setHex(inside?0x56f6b2:0xffc16d);
    const height=p.x>=landing-width/2&&p.x<=landing+width/2?floor:Math.abs(p.x-bar)<.05?top:y+.016;
    spot.position.set(p.x,height+.027,z);spot.visible=p.phase!=='lost';
    for(let i=0;i<6;i++){
      const d=drops[i];d.visible=p.y-height>.15;d.position.y=(p.y-height)*(i+1)/7;
    }
    under.color.setHex(inside?0x50ffc7:0xbef7ff);
    for(let i=0;i<2;i++){
      const obj=i?boards:map,active=i===p.pick;
      const surge=p.phase==='ready'?0:p.t;
      obj.visible=p.phase!=='lost'&&(active||surge<2.2);
      obj.position.set(active?p.x:-.34-surge*1.5,active?p.y:y+.018,active?z:.28+.99*surge);
      obj.rotation.z=active&&p.raised?-.081*p.vx:.031*Math.sin(5*t+i);
      obj.rotation.y=active?(p.phase==='safe'?0:.079*Math.sin(t*3+i)):-.13-surge;
      if(active&&p.phase==='ready')obj.position.y+=.009*Math.sin(t*4);
    }
    for(let i=0;i<2;i++){
      const l=cords[i];
      l.visible=!!p.strap&&p.phase!=='lost';
      if(l.visible){
        const a=i?bend:knot,b=i?end:bend;
        end.set(p.x-.13,p.y+(p.pick?.19:.064),z);
        bend.copy(knot).lerp(end,.52);bend.y=Math.max(y+.022,bend.y-.186);
        if(end.x>bar-.04)bend.set(bar,Math.max(top+.035,bend.y),z-.12);
        l.position.copy(a).lerp(b,.5);l.scale.y=dir.copy(b).sub(a).length();
        l.quaternion.setFromUnitVectors(up,dir.normalize());
      }
    }
    ripples.forEach((r,i)=>{r.position.x=-.46+(i*.357+t*(.96+(i%5)*.07))%4.6;r.position.y=.025+.012*Math.cos(i+t*5.3);});
    bubbles.forEach((r,i)=>{const k=(t*.91+i/4)%1;r.scale.setScalar(.26+.54*k);});
    // 위·아래 조작판이 남기는 화면 안에 물체의 최고점과 작업대 앞 모서리를 모두 넣는다.
    const over=aspect*h;
    const wide=h<=510&&over>=460;
    const above=wide?53:over<540?59:71,below=wide?88:over<540?166:153;
    const half=Math.max(51,(h-above-below)/2-6),focal=h/(2*Math.tan(50*Math.PI/360));
    const sin=.733,cos=Math.sqrt(1-sin*sin),cx=1.21,cy=.445,cz=.17;
    let dist=1.96;
    for(const [x,ay,az] of corners){
      const y=ay-cy,z=az-cz,close=y*sin+z*cos;
      dist=Math.max(dist,close+Math.abs(y*cos-z*sin)*focal/half,close+Math.abs(x-cx)*focal/(.477*over));
    }
    cam.fov=50;cam.aspect=aspect;
    cam.setViewOffset(over,h,0,(below-above)/2,over,h);
    cam.position.set(m(cx),m(cy+dist*sin),m(cz+dist*cos));
    cam.lookAt(m(cx),m(cy),m(cz));
  }
  return draw;
}
