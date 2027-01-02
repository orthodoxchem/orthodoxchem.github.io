// 탈선한 열차 8량: 객차 내부, 카페칸, 화물칸, 겉모습, 퀘스트 소품. world.js 가 불러 조명을 굽는다.
import { THREE } from './lib.js';
import { G, m, clamp, hash, smooth } from './const.js';
import { getAnchors } from './anchors.js';
import { Builder, xf, decalTable, textPlate } from './build.js';

const FH = m(0.35);                         // 바닥 높이
const WT = m(0.10);                         // 벽 두께
const SILL = m(0.92), HEAD = m(1.98), DOORH = m(2.12), CEIL = m(2.5);   // 바닥 위 높이
const TILES = { paint: 2, panel: 2, floor: 1, fabric: .5, metal: 1, rust: 1.5, wood: 1, dark: 1, glass: 1, lit: 1, flick: 1, green: 1, red: 1, screen: 1, chrome: 1, soft: 1, steel: 1 };

export async function buildTrain(engine, sim, env) {
  const { W, T } = G, tex = engine.tex, A = getAnchors(sim), D = await decalTable(), out = [], lamps = [], tAt = env.tileAt;
  const V2 = a => new THREE.Vector2(a, a), basic = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: true });
  const flat = (c, r, me) => engine.bakeMaterial(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, vertexColors: true }));
  const mats = {
    paint: tex.mat('metal_paint', { vertexColors: true, normalScale: V2(.9), envMapIntensity: 1.5 }), panel: tex.mat('panel', { vertexColors: true, color: 0xe9e4da }), floor: tex.mat('car_floor', { vertexColors: true, color: 0xb4b9c2 }), fabric: tex.mat('fabric', { vertexColors: true, color: 0xffffff }),
    metal: tex.mat('metal_dark', { vertexColors: true, color: 0xc0c4c8 }), rust: tex.mat('rust', { vertexColors: true }), wood: tex.mat('wood', { vertexColors: true }), dark: flat(0x17181b, .7, .1), soft: flat(0xffffff, .85, 0), steel: flat(0xb9bec6, .28, .85),
    glass: new THREE.MeshStandardMaterial({ color: 0x0d1a1f, roughness: .08, metalness: .1, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 3 }),
    lit: basic(0xe3e9f0, 1.15), flick: basic(0xedf2ed, .94), green: basic(0x39ff96, 1.2), red: basic(0xff3322, 1.3), screen: basic(0x9fd0ff, 1.1),
    decal: engine.bakeMaterial(new THREE.MeshStandardMaterial({ map: tex.load('assets/tex/decals.webp', true), alphaTest: .4, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  };
  const BAGS = [0x2f4a7a, 0xa33b3b, 0x3d3f47, 0xd8a23a, 0x5a7d5a, 0x7b5aa0, 0xe2dccf];
  const shard=new THREE.BoxGeometry(1,1,1);
  // 기존 표지판 아틀라스를 공유한다. 추가 조명이나 프레임별 파티클은 필요 없다.
  mats.dust=engine.bakeMaterial(new THREE.MeshStandardMaterial({map:mats.decal.map,transparent:true,
    opacity:.52,depthWrite:false,roughness:1,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  function floorDust(b,x,z,w,h,angle){
    if(!D.stain)return;
    const bucket=b.bk('dust'),start=bucket.p.length,cs=Math.cos(angle),sn=Math.sin(angle);
    b.hex(0x8d8173);b.decal('dust',D.stain.uv,0,0,0,0,1,w,h);
    for(let i=start;i<bucket.p.length;i+=3){
      const u=bucket.p[i],v=bucket.p[i+1];
      bucket.p[i]=x+u*cs+v*sn;bucket.p[i+1]=FH+.005;bucket.p[i+2]=z+u*sn-v*cs;
      bucket.n[i+1]=1;bucket.n[i+2]=0;
    }
    b.tint(1);
  }

  // 3호차 안쪽은 창가와 통로석 중심을 출발 장면과 맞춘다. 측벽이 찌그러진 자리는 창턱과 벽체로 채운다.
  const parts = new Map();
  function rounded(dx, dy, dz, radius) {
    const key = [dx,dy,dz,radius].join('/');
    if (parts.has(key)) return parts.get(key);
    const geo = new THREE.BoxGeometry(dx,dy,dz,3,3,3);
    const p=geo.attributes.position,n=geo.attributes.normal;
    const half=[dx/2,dy/2,dz/2], v=new THREE.Vector3();
    for(let i=0;i<p.count;i++){
      const pos=[p.getX(i),p.getY(i),p.getZ(i)];
      const center=pos.map((a,k)=>Math.sign(a)*(half[k]-radius));
      v.set(...pos.map((a,k)=>Math.abs(a)>half[k]*.8?Math.sign(a):0)).normalize();
      p.setXYZ(i,center[0]+v.x*radius,center[1]+v.y*radius,center[2]+v.z*radius);
      n.setXYZ(i,v.x,v.y,v.z);
    }
    parts.set(key,geo);return geo;
  }
  // 유리 조각은 안쪽 창틀 안에만 그린다. 면으로 붙여서 한 줄마다 원통을 만들지 않는다.
  function fracture(b,x,y,z,s,seed,large){
    const r=i=>hash(seed,i+19), nx=x+.33+.28*r(2), ny=y+.39+.53*r(5);
    const face=z-.007*s;
    function line(a,c,width){
      const dx=c[0]-a[0],dy=c[1]-a[1],d=Math.hypot(dx,dy);
      if(d<.003)return;
      const wx=dy*s*width/d,wy=-dx*s*width/d;
      b.quad('soft',[a[0]-wx*.5,a[1]-wy*.5,face],[dx,dy,0],[wx,wy,0]);
    }
    const rim=[];
    for(let j=0;j<(large?9:5);j++){
      const a=j*(large?.699:1.257)+r(18+j)*.38;
      const radius=(large?.34:.16)*(.67+1.22*r(j));
      let last=[nx,ny];
      for(let k=1;k<=5;k++){
        const ang=a+(r(j*5+k+47)-.5)*.31;
        const p=[clamp(nx+Math.cos(ang)*radius*k/5,x+.052,x+.948),
          clamp(ny+Math.sin(ang)*radius*k/5,y+.10,y+1.18)];
        b.hex(0xccdfdf,.4+.45*r(j+k));line(last,p,.002+.0015*(5-k));
        if(k===2)rim.push(p);
        if(k===3&&r(j+37)>.32)line(last,[p[0]+.053*Math.sin(a),p[1]-.053*Math.cos(a)],.003);
        last=p;
      }
    }
    b.hex(0xb5c2bf,.51);
    for(let i=1;i<rim.length;i++)if(r(i+90)>.4)line(rim[i-1],rim[i],.003);
    b.tint(1);
  }
  // 천장의 벌어진 이음매. 남은 철판과 지지대는 모두 캐릭터 머리보다 위에 둔다.
  function brokenCeiling(b,x,z,y,scale){
    const length=1.28*scale,w=.59*scale;
    b.hex(0x24262c);b.cbox('soft',x,y-.049,z,length,.044,w);
    for(const side of [-1,1]){
      b.tint(.44);b.cbox('steel',x+side*.39*length,y-.092,z,.029,.118,w);
      b.hex(0x73684f);b.cbox('soft',x,y-.077,z+side*w*.476,length,.047,.019);
    }
    for(let i=0;i<3;i++){
      const zz=z+(i-1)*.086;
      b.hex([0x313238,0x60483b,0x5f7475][i]);
      const joint=[x+.16,y-.26-i*.056,zz];
      b.tube('soft',[x-.31,y-.077,zz],joint,.013,5);
      b.tube('soft',joint,[x+.45,y-.082,zz+.012],.013,5);
    }
    // 부러진 쪽의 길이가 제각각이고 한쪽 나사만 남아 있다.
    for(let i=0;i<4;i++){
      const span=length*(.50+.12*hash(i,63)),a=-.43-.04*hash(1,i);
      b.hex(0xb9b5a8);
      b.geo('soft',rounded(span,.038,w*.245,.009),
        xf(x-length*.48+Math.cos(a)*span/2,y-.084+Math.sin(a)*span/2,z+(i-1.5)*w*.25,0,0,a));
    }
    b.tint(.76);b.tube('steel',[x-.52*scale,y-.118,z-w*.45],[x-.52*scale,y-.118,z+w*.45],.022,5);
    b.tint(1);
  }
  // 찢어진 솔기 아래의 밝은 충전재와 실밥. 쿠션을 제외한 등판·커버·번호판·테이블을 같은 경첩으로 회전한다.
  function tornSeat(b,cx,cy,cz,mark,angle){
    const hole=[[-.11,.057],[-.066,.032],[-.032,.043],[.014,.009],[.023,-.023],[.092,-.057]];
    for(let i=1;i<hole.length;i++){
      const point=([z,y])=>[cx+.174+y*.105,cy+y,cz+z];
      const a=point(hole[i-1]),d=point(hole[i]);
      b.hex(0x101d24);b.tube('soft',a,d,.017,5);
      b.hex(i===3?0x9eb4b1:0xd2ad7f);a[0]-=.016;d[0]-=.015;
      b.tube('soft',a,d,.008,4);
      b.hex(0xdacfc0);b.tube('soft',a,[a[0]-.012,a[1]-.038,a[2]+.009],.0028,4);
    }
    const pivot=FH+m(.43),dx=cx+.25,cs=Math.cos(angle),sn=Math.sin(angle);
    for(const [key,start] of mark){
      const {p,n}=b.bk(key);
      for(let i=start;i<p.length;i+=3){
        const x=p[i]-dx,y=p[i+1]-pivot,nx=n[i],ny=n[i+1];
        p[i]=dx+cs*x-sn*y;p[i+1]=pivot+sn*x+cs*y;
        n[i]=cs*nx-sn*ny;n[i+1]=sn*nx+cs*ny;
      }
    }
  }
  // 가방은 비어 있는 통로석 방석 위에 놓인다. 전화기와 혼동하지 않게 발광 표시는 쓰지 않는다.
  function openPack(b,x,y,z,s){
    const bag=0x923f3c;
    b.hex(bag);b.geo('soft',rounded(.47,.225,.49,.07),xf(x,y+.109,z));
    b.hex(0x242734);b.geo('soft',rounded(.39,.049,.418,.024),xf(x,y+.211,z));
    for(const d of [-1,1]){
      b.tint(.65);b.cbox('steel',x+d*.197,y+.238,z,.016,.016,.397);
      b.hex(0x4b2928);b.cbox('soft',x+d*.17,y+.086,z-s*.246,.04,.14,.011);
    }
    b.hex(0xe1c49a);b.cbox('soft',x-.195,y+.252,z-s*.144,.031,.013,.076);
    b.hex(bag);b.geo('soft',rounded(.43,.053,.24,.022),xf(x-.045,y+.27,z+s*.282,-s*.48,0,.059));
    b.hex(0xe6d3c2);b.geo('soft',rounded(.227,.112,.323,.052),xf(x+.049,y+.269,z-.034,.078,.12,.08));
    b.hex(0x4e948b);b.geo('soft',rounded(.135,.146,.304,.059),xf(x-.10,y+.289,z+.027,-.16,-.08,.14));
    b.hex(0xfbe3be);b.geo('soft',rounded(.188,.028,.239,.011),xf(x+.062,y+.343,z-.082,.076,.28,-.08));
    b.hex(0x9f6455);b.cbox('soft',x+.068,y+.36,z-.093,.09,.006,.049);
    b.hex(0x462c33);
    for(const d of [-1,1])b.tube('soft',[x+d*.116,y+.138,z-s*.228],[x+d*.086,y-.126,z-s*.31],.014,5);
    b.cbox('soft',x,y-.127,z-s*.31,.175,.026,.024);
    b.tint(1);
  }
  function seatPair(b,x,z,side,row,ci){
    const cx=x+.5, y=h=>FH+m(h), bend=-.105;
    // 통로는 한 칸. 좌석은 출발 때와 마찬가지로 55cm 간격.
    b.hex(0x292f3c);
    b.cbox('soft',cx+.03,y(.185),z,.32,m(.365),.64,'xXzZ');
    b.hex(0x505966);b.cbox('soft',cx,y(.33),z,.54,.11,1.28);
    b.hex(0x1a242c);b.cbox('soft',cx,y(.027),z,.48,.06,1.1);
    for(const j of [-1,1]){
      const cz=z+j*m(.275);
      b.hex(0x246381);
      b.geo('weave',rounded(.685,.165,.668,.060),xf(cx-.06,y(.393),cz,0,0,bend*.34));
      const broken=ci===2?((side>0&&row===8&&j<0)||(side<0&&row===6&&j>0)||(side<0&&row===9&&j<0)):
        (ci===4&&row===3&&side>0&&j<0);
      const mark=broken?['soft','weave','guide'].map(key=>[key,b.bk(key).p.length]):null;
      b.hex(0x204659);
      b.geo('soft',rounded(.155,1.045,.694,.054),xf(cx+.325,y(.816),cz,0,0,bend));
      b.hex(broken?0x285266:0x246381);
      b.geo('weave',rounded(.153,.93,.669,.065),xf(cx+.259,y(.798),cz,0,0,bend));
      b.hex(0x3b7e98);
      for(const k of [-1,1])b.cbox('weave',cx-.05,y(.443),cz+k*.242,.576,.013,.012);
      // 아이보리 천, 청록 띠, 덮개 아래에 보이는 번호판.
      b.hex(broken?0xc0b7a0:0xfff3dc);
      b.geo('soft',rounded(.228,.258,.561,.043),xf(cx+.344,y(1.085),cz,0,0,bend));
      b.hex(0x39a69c);
      b.geo('soft',rounded(.235,.027,.514,.012),xf(cx+.337,y(1.009),cz,0,0,bend));
      b.tint(1);
      const idx=row*4+(side>0?0:2)+(j>0?0:1);
      b.decal('guide',cards[idx],cx+.221,y(1.086),cz,-1,0,.173,.086);
      // 반대 방향에서 보이는 등판과 래치가 있는 접이식 테이블.
      b.hex(0xc9d1cc);
      b.geo('soft',rounded(.045,.35,.502,.02),xf(cx+.421,y(.81),cz,0,0,bend));
      b.hex(0x445362);b.cbox('soft',cx+.47,y(.935),cz,.03,.053,.105);
      b.hex(0x142d42);b.cbox('soft',cx+.385,y(.512),cz,.077,.26,.468);
      b.hex(0x517382);b.cbox('soft',cx+.392,y(.612),cz,.085,.02,.483);
      if((row+j+side)%3===0){
        b.hex(0xece1c8);b.cbox('soft',cx+.408,y(.64),cz-.02,.014,.062,.275);
        b.hex(0xdc7863);b.cbox('soft',cx+.418,y(.645),cz-.08,.012,.052,.088);
      }
      if(mark)tornSeat(b,cx,y(.792),cz,mark,ci===4?.165:side>0?.342:.226);
    }
    for(const off of [-.733,0,.733]){
      b.tint(.65);b.cbox('steel',cx+.19,y(.55),z+off,.08,.233,.045);
      b.hex(0x2e414d);b.geo('soft',rounded(.544,.084,.079,.025),xf(cx-.022,y(.634),z+off));
    }
    b.hex(0x2f6573);b.cbox('soft',cx+.284,y(.568),z-side*.732,.14,.438,.034);
    b.tint(1);
  }
  function bag(b,x,y,z,k) {
    const color=BAGS[k%BAGS.length],w=.57+.15*hash(k,6),h=.33+.09*hash(k,7);
    b.hex(color,.75);b.geo('soft',rounded(.66,.38,.44,.083),xf(x,y+h/2,z,0,0,0,w/.66,h/.38,1));
    b.hex(0x1b2533);b.cbox('soft',x,y+h*.50,z,w+.006,.022,.441);
    const tan=k%3===0?0xe9b24d:0x354652;
    b.hex(tan);for(const side of [-1,1])b.cbox('soft',x+side*w*.248,y+h/2,z,.035,h+.006,.453);
    b.hex(0x192734);for(const side of [-1,1])b.cbox('soft',x+side*.091,y+h+.025,z,.026,.054,.035);
    b.cbox('soft',x,y+h+.055,z,.209,.026,.036);b.tint(1);
  }
  // 객차별 번호·연결문·화재 구획표를 한 장에 모아 좌석 숫자마다 드로콜이 늘지 않게 한다.
  const cards={};
  if(typeof document!=='undefined'){
    const atlas=textPlate([],{w:1024,h:1024,bg:'#19333f',draw(ctx){
      const label=(key,x,y,w,h,bg,fg,str,size)=>{
        ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);
        ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='800 '+size+'px system-ui, "Malgun Gothic",sans-serif';
        ctx.fillText(str,x+w/2,y+h/2,w*.9);
        cards[key]=[(x+2)/1024,1-(y+h-2)/1024,(x+w-2)/1024,1-(y+2)/1024];
      };
      // 3호차의 보행 구간은 두 비상 격벽 사이인 6~10열이다. 가운데가 출발 장면의 8열.
      for(let i=0;i<40;i++) label(i,(i%8)*128,Math.floor(i/8)*64,128,64,'#153d4a','#fbf5dc',String(1+Math.floor(i/4))+'ABCD'[i%4],43);
      label('front',0,320,512,72,'#19333f','#fff3dc','비상 격벽  |  1–5열',44);
      label('rear',512,320,512,72,'#19333f','#fff3dc','비상 격벽  |  11–15열',44);
      for(let i=0;i<8;i++) label('c'+i,i%4*256,392+Math.floor(i/4)*84,256,84,'#16333e','#d2f5de',sim.cars[i]?.name||'',46);
      label('shut',0,560,364,80,'#81291c','#ffe7ac','통행 금지',45);
      label('exit',364,560,360,80,'#195949','#e5ffe3','승객 출입문',42);
      label('control',724,560,300,80,'#30383d','#ffe197','출입문 제어함',37);
      cards.plan=[.003,.004,.997,.371];
      ctx.fillStyle='#f5eddc';ctx.fillRect(0,640,1024,384);
      ctx.fillStyle='#193b4a';ctx.fillRect(0,640,1024,88);
      ctx.fillStyle='#ffffff';ctx.font='bold 48px system-ui';ctx.fillText('03      화재 구획도   /   승객 대피 경로',512,684);
      // 남쪽 벽을 보고 서면 동쪽 출입문은 왼쪽 뒤에 있다.
      ctx.save();ctx.translate(1024,1692);ctx.scale(-1,-1);
      ctx.fillStyle='#24434d';ctx.fillRect(52,778,920,136);
      ctx.fillStyle='#fbfaf5';ctx.fillRect(60,786,904,120);
      ctx.fillStyle='#cf4336';ctx.fillRect(900,786,64,120);
      ctx.save();ctx.beginPath();ctx.rect(900,786,64,120);ctx.clip();
      ctx.strokeStyle='#fff0cb';ctx.lineWidth=9;ctx.beginPath();
      for(let dy=8;dy<184;dy+=31){ctx.moveTo(900,786+dy);ctx.lineTo(964,722+dy);}
      ctx.stroke();ctx.restore();
      ctx.fillStyle='#c1c9cd';
      for(let j=0;j<5;j++)for(let y of [786,875])ctx.fillRect(266+65*j,y,44,31);
      ctx.fillStyle='#097c62';ctx.beginPath();ctx.arc(168,843,17,0,2*Math.PI);ctx.fill();
      ctx.fillRect(180,834,600,18);ctx.fillRect(762,782,18,64);
      ctx.beginPath();ctx.moveTo(732,790);ctx.lineTo(810,790);ctx.lineTo(771,737);ctx.fill();
      ctx.restore();ctx.fillStyle='#097c62';
      ctx.font='bold 39px system-ui';ctx.fillText('현재 위치',857,961);ctx.fillText('승객 출입문',270,974);
      ctx.fillStyle='#b1281e';ctx.fillText('폐쇄',91,961);
    }});
    mats.guide=engine.bakeMaterial(new THREE.MeshStandardMaterial({map:atlas,roughness:.82}));
  }else{
    // 브라우저 없이 지형만 검사하는 경우.
    for(let i=0;i<40;i++)cards[i]=[0,0,1,1];
    for(let i=0;i<8;i++)cards['c'+i]=cards[0];
    for(const key of ['exit','plan','shut','control','front','rear'])cards[key]=cards[0];
    mats.guide=mats.soft;
  }
  mats.weave=tex.mat('fabric',{vertexColors:true,map:null,roughness:.96,normalScale:V2(.62)});

  // 세계는 한 번만 만들고 본편, 재시작, 대전마다 다른 Sim을 사용한다.
  // 문틀과 표시는 미리 만들되 통행을 판정한 타일 쪽만 그린다.
  let active=sim;
  const gates=[];
  const current=(x,z)=>active.t[(z|0)*W+(x|0)];
  for (let ci = 0; ci < sim.cars.length; ci++) {
    const c = sim.cars[ci], cafe = c.name === '카페칸', cargo = c.name === '화물칸', b = new Builder(TILES);
    const g=new THREE.Group(),opt={name:'car'+(ci+1),cast:['paint','weave','wood','soft']};
    g.name=opt.name;
    function gate(col,row,draw){
      const parts=[false,true].map(closed=>{
        const part=new Builder(TILES),group=new THREE.Group();
        draw(part,closed);
        group.name=g.name+'_'+col+'_'+row+(closed?'_closed':'_open');
        for(const mesh of part.meshes(mats,opt))group.add(mesh);
        g.add(group);
        return group;
      });
      const sync=()=>{
        const open=current(col,row)===T.CAR;
        parts[0].visible=open;parts[1].visible=!open;
      };
      sync();gates.push(sync);
    }
    const xa = c.x0 + .5, xb = c.x1 + .5, za = c.y0 + .5, zb = c.y1 + .5, eav = FH + m(2.36), crown = FH + m(2.78), bot = m(.22), y = v => FH + v;
    const body = cargo ? [.42, .47, .5] : [.93, .91, .86], band = [.62, .13, .12], inC = cargo ? 'metal' : 'panel';
    // ── 긴 벽: 칸마다 벽 / 창 / 문 ──
    const wallRun = (b, z, s, row, tAt) => {        // s: 바깥쪽 방향 (-1: 북, +1: 남)
      const zo = z + s * WT / 2, zi = z - s * WT / 2, fo = s < 0 ? 'z' : 'Z', fi = s < 0 ? 'Z' : 'z';
      const slab = (x0, x1, y0, y1, edge = '') => { // 겉(도장)과 안(패널)
        b.tint(...body); b.box('paint', x0, y0, Math.min(zo, z), x1, y1, Math.max(zo, z), fo + edge, 1); b.tint(cargo ? .9 : 1); if (y1 > FH) b.box(inC, x0, Math.max(FH, y0), Math.min(zi, z), x1, y1, Math.max(zi, z), fi + edge, 1); };
      for (let x = c.x0; x <= c.x1; x++) {
        const t = tAt(x, row), x0 = Math.max(xa, x), x1 = Math.min(xb, x + 1); if (x1 <= x0) continue;
        if (t === T.CAR) { slab(x0, x1, y(DOORH), eav, 'y'); b.tint(.6); b.box('metal', x0, bot, Math.min(zo, zi), x1, FH, Math.max(zo, zi), 'zZY'); }
        else if (t === T.WINDOW && !cargo) {
          slab(x0, x1, bot, y(SILL), 'Y'); slab(x0, x1, y(HEAD), eav, 'y'); b.tint(1); b.quad('glass', [x0, y(SILL), z], [x1 - x0, 0, 0], [0, HEAD - SILL, 0]);
          b.tint(.5); for (const q of [x0, x1 - .05]) b.box('metal', q, y(SILL), Math.min(zo, zi), q + .05, y(HEAD), Math.max(zo, zi), 'xXzZ');
          b.hex(0x8f9aa8); b.box('soft', x0, y(SILL) - .03, Math.min(zi, zi - s * .12), x1, y(SILL) + .01, Math.max(zi, zi - s * .12), 'Yy' + fi);     // 창턱
        } else slab(x0, x1, bot, eav);
      }
      // 띠, 번호판, 문틀
      b.tint(...band);
      for(let x=c.x0;x<=c.x1;x++)if(tAt(x,row)!==T.CAR){
        b.box('paint',Math.max(xa,x),y(m(.42)),Math.min(zo,zo+s*.012),Math.min(xb,x+1),y(m(.62)),Math.max(zo,zo+s*.012),fo);
      }
      for (let x = c.x0; x <= c.x1; x++) if (tAt(x, row) === T.CAR) { // 문 자리의 띠를 가리지 않게 문짝을 옆으로 밀어 둔다
        const first = tAt(x - 1, row) !== T.CAR, last = tAt(x + 1, row) !== T.CAR; b.tint(.35);
        if (first) b.box('metal', x - .06, FH, Math.min(zo, zi) - .02, x + .05, y(DOORH), Math.max(zo, zi) + .02, 'xXzZ'); if (last) b.box('metal', x + .95, FH, Math.min(zo, zi) - .02, x + 1.06, y(DOORH), Math.max(zo, zi) + .02, 'xXzZ');
        if(first) {
          b.hex(0xd2d4cb);b.cbox('soft',x-.074,y(DOORH*.5),zi-s*.025,.16,DOORH,.04);
          b.hex(0xffd23c);b.cbox('soft',x+(tAt(x+1,row)===T.CAR?1:.5),FH+.012,z,tAt(x+1,row)===T.CAR?2:1,.02,.12,'Y');
          b.tint(1);
          if(!cargo){
            const pair=tAt(x+1,row)===T.CAR;
            const sign=(part,closed)=>{
              part.tint(1);
              part.decal('guide',closed?cards.shut:cards.exit,x+(pair?1:.5),y(DOORH)+.145,zi-s*.115,0,-s,.89,.205);
              if(pair)part.box(closed?'red':'green',x+.7,y(DOORH)+.06,zi-s*.05-.02,x+1.3,y(DOORH)+.24,zi-s*.05+.02,'zZ');
            };
            // 가방이 낀 3호차 문짝은 sideLatch가 그린다. 표지만 통행 여부를 따른다.
            if(ci===2&&s<0&&x===c.x0+9)gate(x,row,sign);
            else sign(b,false);
          }
        }
        // 디딤판
        b.tint(.55); b.box('metal', x, 0, s < 0 ? c.y0 - .15 : zo, x + 1, FH * .52, s < 0 ? zo : c.y1 + 1.15, 'xXYzZ');
      }
      const dn = D['car' + (ci + 1)]; if (dn) { b.tint(1); b.decal('decal', dn.uv, c.x0 + 1.45, y(m(1.45)), zo + s * .02, 0, s, m(.42), m(.21)); }
    };
    if(ci===4){
      // 북쪽은 낙석으로 두 출입구가 함께 막힌다. 남쪽 옆문과 서쪽의 유리문은 그대로 둔다.
      gate(c.x0+2,c.y0,(part,closed)=>{
        const north=(x,z)=>closed&&tAt(x,z)===T.CAR?T.HULL:tAt(x,z);
        wallRun(part,za,-1,c.y0,north);
        if(!closed)return;
        const z=za+WT/2;
        for(const x of [c.x0+3,c.x0+10]){
          if(tAt(x,c.y0)!==T.CAR)continue;
          part.hex(0x304152);part.cbox('soft',x,y(DOORH*.5),z+.025,1.998,DOORH,.049);
          for(const s of [-1,1]){
            part.hex(0xa9b9bc);part.cbox('soft',x+.484*s,y(DOORH*.5),z+.067,.926,DOORH*.96,.041);
            part.tint(1);part.cbox('red',x+.484*s,y(m(1.95)),z+.11,.48,.055,.03);
          }
          part.decal('guide',cards.shut,x,y(m(1.44)),z+.115,0,1,1.28,.297);
        }
      });
    }else wallRun(b,za,-1,c.y0,tAt);
    wallRun(b,zb,1,c.y1,tAt);
    // ── 끝벽 (가운데 통로문) ──
    function endWall(b,x,s,open){
      const zd0 = c.y0 + 3, zd1 = c.y0 + 4, xo = x + s * WT / 2, xi = x - s * WT / 2, f = s < 0 ? 'x' : 'X', g = s < 0 ? 'X' : 'x';
      const slab = (z0, z1, y0, y1, e = '') => { b.tint(...body); b.box('paint', Math.min(x, xo), y0, z0, Math.max(x, xo), y1, z1, f + e, 1); b.tint(cargo ? .9 : 1); if (y1 > FH) b.box(inC, Math.min(x, xi), Math.max(FH, y0), z0, Math.max(x, xi), y1, z1, g + e, 1); };
      if (open) { slab(za, zd0, bot, eav, 'Z'); slab(zd1, zb, bot, eav, 'z'); slab(zd0, zd1, y(DOORH), eav, 'y'); b.tint(.35); for (const z of [zd0 - .05, zd1 - .05]) b.box('metal', Math.min(xo, xi) - .02, FH, z, Math.max(xo, xi) + .02, y(DOORH), z + .1, 'xXzZ'); b.tint(.5); b.box('metal', s < 0 ? c.x0 - .15 : xo, 0, zd0, s < 0 ? xo : c.x1 + 1.15, FH * .52, zd1, 'xXYzZ'); // 디딤판
        b.tint(.5); for (let k = 0; k < 4; k++) { const q = xo + s * (.07 + k * .13); b.box('dark', q - .03, FH - .06, zd0 - .2, q + .03, y(DOORH) + .15, zd0 - .06, 'xXzZ'); b.box('dark', q - .03, FH - .06, zd1 + .06, q + .03, y(DOORH) + .15, zd1 + .2, 'xXzZ'); b.box('dark', q - .03, y(DOORH) + .02, zd0 - .2, q + .03, y(DOORH) + .15, zd1 + .2, 'xXzZyY'); } }
      else {
        slab(za,zb,bot,eav);
        // 이음매가 끊긴 연결문은 닫힌 두 짝의 문과 정지등으로 표시한다.
        const center=(zd0+zd1)/2;
        b.hex(0x253541);b.cbox('soft',xi-s*.035,y(DOORH*.5),center,.07,DOORH,1.59);
        for(const a of [-1,1]){
          const mid=center+a*.362;
          b.hex(0xc0c9c9);b.cbox('soft',xi-s*.077,y(DOORH*.49),mid,.045,DOORH*.96,.70);
          b.hex(0x314352);b.geo('soft',rounded(.055,1.10,.52,.024),xf(xi-s*.093,y(m(1.45)),mid));
          b.hex(0x152028);b.geo('soft',rounded(.045,.99,.443,.022),xf(xi-s*.115,y(m(1.45)),mid));
          b.tint(1);b.cbox('red',xi-s*.128,y(m(1.95)),mid,.036,.045,.32);
          b.cbox('steel',xi-s*.136,y(m(.86)),center+a*.081,.046,.225,.033);
        }
        b.tint(1);b.decal('guide',cards.shut,xi-s*.149,y(m(1.44)),center,-s,0,.99,.23);
        if(c.name==='3호차')b.decal('guide',s<0?cards.front:cards.rear,xi-s*.149,y(m(1.24)),center,-s,0,1.325,.186);
      }
      b.tint(1);b.decal('guide',cards['c'+ci],xi-s*.105,y(DOORH)+.145,zd0+.5,-s,0,.79,.246);
      for(const side of [-1,1]){
        const cut=zd0+.5+side*1.51;
        b.hex(0x527477);b.cbox('soft',xi-s*.024,y(m(1.17)),cut,.032,m(2.34),.025);
        b.hex(0x274954);b.cbox('soft',xi-s*.03,y(m(.8)),cut,.032,m(.052),1.28);
      }
      b.tint(1);
    }
    endWall(b,xa,-1,tAt(c.x0,c.y0+3)===T.CAR);
    if(ci===4)gate(c.x1,c.y0+3,(part,closed)=>endWall(part,xb,1,!closed));
    else endWall(b,xb,1,tAt(c.x1,c.y0+3)===T.CAR);
    // ── 지붕과 천장 ──
    { const n = 10, roof = b.bk('paint'), base = roof.p.length / 3, nx = 12; b.tint(body[0] * .7, body[1] * .7, body[2] * .72);
      for (let j = 0; j <= n; j++) for (let i = 0; i <= nx; i++) { const a = j / n * Math.PI, z = (za + zb) / 2 - Math.cos(a) * ((zb - za) / 2 + WT / 2), yy = eav + Math.sin(a) * (crown - eav), x = xa + (xb - xa) * i / nx, ny = Math.sin(a) * 1.6, nz = -Math.cos(a), l = Math.hypot(ny, nz); roof.p.push(x, yy, z); roof.n.push(0, ny / l, nz / l); roof.u.push(x / m(2), z / m(2)); roof.c.push(...b.c); }
      b.grid(roof, base, nx, n); // 앞뒤 방향: 바깥에서 보이게
      const I = roof.i; for (let k = I.length - nx * n * 6; k < I.length; k += 3) { const q = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = q; }
      b.tint(cargo ? .6 : .95); b.box(inC, xa, y(CEIL) - .02, za, xb, y(CEIL), zb, 'y', 1);
      b.tint(.4); b.box('metal', xa, bot - .1, za + .1, xb, bot, zb - .1, 'yxXzZ', 2); }
    // ── 바닥 ──
    b.tint(1); b.quad(cargo ? 'metal' : 'floor', [xa, FH, za], [0, 0, zb - za], [xb - xa, 0, 0], 6, 12);
    // ── 조명 ──
    const nL = 3; for (let k = 0; k < nL; k++) {
      const x = c.x0 + 2.5 + k * 4, dead = ci !== 2 && ci !== 3 && ci !== 4 && hash(ci, k + 40) < .34, fl = !dead && (ci === 2 ? k === 1 : hash(ci, k + 60) < .35);
      for(const z of cargo?[c.y0+3.5]:[c.y0+2.3,c.y0+4.7]){
        const loose=(ci===2&&k===1&&z>c.y0+3.5)||(ci===4&&k===0&&z<c.y0+3.5);
        if(loose){
          const h=y(CEIL)-.228;
          b.hex(0x44505b);b.geo('soft',rounded(1.96,.062,.193,.019),xf(x,h,z,.092,.072,-.16));
          b.hex(0x92969a);b.geo('soft',rounded(1.83,.029,.132,.011),xf(x,h-.041,z,.092,.072,-.16));
          for(const d of [-1,1])b.tube('steel',[x+d*.82,y(CEIL)-.03,z],[x+d*.805,h-d*.131,z-d*.058],.013,5);
          continue;
        }
        if(dead)b.hex(0x60626a);else b.tint(1);
        b.box(dead?'soft':fl?'flick':'lit',x-.95,y(CEIL)-.05,z-.07,x+.95,y(CEIL)-.02,z+.07,'yxXzZ');
        b.tint(.5);
        for(const d of [-1,1])b.cbox('metal',x,y(CEIL)-.04,z+d*.085,2,.04,.03,'yzZ');
      }
      // 길을 찾을 수 있는 조명은 두되 꺼진 등과 흔들리는 등에서 확산되는 빛은 줄인다.
      const intensity=ci===2?[7.3,9.8,9.1][k]:ci===4?[8.2,11.8,10.3][k]:cafe?16.5:cargo?11:13.6;
      if(!dead)lamps.push({x,y:y(CEIL)-.35,z:c.y0+3.5,color:cafe?0xffe2b8:ci===2?0xc5d2de:0xdfeaff,
        intensity,distance:ci===2?7.6:8.6,flicker:fl?1:0,emissive:fl?mats.flick:mats.lit});

    }
    // ── 내부 ──
    if (!cargo && !cafe) {
      if(ci===2) {
        brokenCeiling(b,c.x0+8.21,c.y0+2.83,y(CEIL),1);
        openPack(b,c.x0+7.408,y(m(.393))+.09,c.y0+2.60,-1);
        floorDust(b,c.x0+8.16,c.y0+3.09,1.72,.91,.33);
        floorDust(b,c.x0+4.22,c.y0+3.92,1.17,.65,-.46);
      } else if(ci===4){
        brokenCeiling(b,c.x0+3.57,c.y0+4.16,y(CEIL),.78);
        floorDust(b,c.x0+3.51,c.y0+4.09,1.15,.73,-.55);
      }
      for (let x=c.x0+4;x<=c.x0+8;x++){
        for (const s of [-1,1]){
          if(tAt(x,s<0?c.y0+1:c.y1-1)===T.SEAT)seatPair(b,x,c.y0+3.5+s*m(.95),s,x-c.x0-4+(ci===2?5:0),ci);
        }
      }
      for(const s of [-1,1]){
        const z=c.y0+3.5+s*m(1.565), yy=y(m(1.887)), a=c.x0+4;
        const outer=s<0?za+WT/2:zb-WT/2,midZ=(z+outer)/2,dz=Math.abs(outer-z);
        b.hex(0xaba89f); b.cbox('panel',a+2.5,y(SILL*.5),midZ,5,SILL,dz);
        b.hex(0xd5d4c6); b.cbox('soft',a+2.5,y(SILL),midZ,5,.055,dz+.105);
        b.hex(0x777e87); b.cbox('panel',a+2.5,(y(HEAD)+y(CEIL))/2,midZ,5,CEIL-HEAD,dz);
        for(let q=0;q<=5;q++){
          b.hex(0xb6b4a8); b.cbox('panel',a+q,y((HEAD+SILL)/2),midZ,.09,HEAD-SILL,dz);
          if(q===5)continue;
          b.hex(0x263f4c);b.cbox('soft',a+q+.5,y(SILL)+.063,z,1,.068,.084);
          const severe=ci===2&&((s<0&&q===3)||(s>0&&q===1));
          const chipped=(ci===2&&(q===0||q===4))||(ci===4&&q===2&&s<0)||(ci===6&&q===0&&s>0);
          if(severe||chipped)fracture(b,a+q,y(SILL),z,s,ci*7+q+s*13,severe);
          if(severe&&D.stain){
            b.hex(0xc0b4a4);b.decal('dust',D.stain.uv,a+q+.5,y(SILL)+.32,z-.004*s,0,-s,.91,.48);b.tint(1);
          }
          if(severe||chipped)for(let i=0;i<(severe?14:5);i++){
            const w=.009+.033*hash(i,q+4),xx=a+q+.098+.80*hash(q+s,i+5);
            b.hex(i%4?0xc4cecc:0x7d756e);
            b.geo('soft',shard,xf(xx,y(SILL)+.034,z+s*(.081+.26*hash(i,q)),.04,hash(i,q+7)*3,.17,w,.011,w*.59));
          }
        }
        if(ci===2){
          // 끊어진 내장재와 떨어진 짐. 대피로와 표식 옆은 비운다.
          b.hex(0x655e52);
          b.geo('soft',rounded(1.56,.071,.26,.016),xf(a+1.18,y(m(1.82)),z-s*.39,.066,0,s*.21));
          bag(b,s>0?43.53:37.5,FH,s>0?19.52:15.38,s>0?3:7);
          for(let i=0;i<24;i++){
            const xx=a+.04+hash(i,31+s)*4.92,zz=c.y0+3.5+s*(.08+.43*hash(i,17));
            b.hex([0x635b51,0x869294,0xbda890,0x383c40][i%4]);
            b.geo('soft',shard,xf(xx,FH+.02,zz,.1,hash(i,13)*5.1,.04,.034+.128*hash(i,47),.025,.045));
          }
        }
        // 승객 출입문 앞에서는 짐 선반을 끊어 위쪽 출구 표시가 가려지지 않게 한다.
        const row=s<0?c.y0:c.y1;
        const lo=tAt(c.x0+3,row)===T.CAR?c.x0+4.08:xa+.16;
        const hi=tAt(c.x0+9,row)===T.CAR?c.x0+8.92:xb-.16;
        const length=hi-lo, mid=(lo+hi)/2, spans=Math.ceil(length/2);
        b.hex(0xdedccf);b.cbox('soft',mid,yy,z-s*.427,length,.071,.865);
        b.hex(0x41606b);b.cbox('soft',mid,yy+.018,z-s*.845,length,.118,.058);
        b.tint(.92);b.cbox('steel',mid,yy+.105,z-s*.845,length,.038,.044);
        b.hex(0x354656);b.cbox('soft',mid,yy-.053,z-s*.675,length,.034,.095);
        for(let i=0;i<=spans;i++){
          const x=lo+length*i/spans;
          b.tint(.82);b.cbox('steel',x,yy+.236,z-s*.31,.027,.47,.6);
          b.tube('steel',[x,yy+.07,z-s*.844],[x,yy+.543,z-s*.264],.029,5);
          if(i<spans&&hash(ci*13+i,3+s)<.82)bag(b,x+length/(2*spans),yy+.038,z-s*.405,ci*8+i+(s>0?7:0));
        }
        // 낮은 바닥 안내 띠와 천장 마감
        b.hex(0x29444d);b.cbox('soft',(xa+xb)/2,FH+.006,c.y0+3.5+s*.51,xb-xa-.3,.006,.046,'Y');
        b.hex(0x6e797a);b.cbox('soft',(xa+xb)/2,y(CEIL)-.06,c.y0+3.5+s*1.73,xb-xa-.2,.09,.035);
        b.hex(0xdadbd3);b.cbox('soft',(xa+xb)/2,y(CEIL)-.076,c.y0+3.5+s*2.1,xb-xa-.2,.104,.684);
      }
      // 남은 짐은 벽 쪽에 붙여 시뮬레이션에서 비워 둔 통로로 튀어나오지 않게 한다.
      if(ci!==2)bag(b,xa+.57,FH,zb-.44,ci+1);
      b.hex(0x9fd0ff); const px = c.x0 + 5 + hash(ci, 8) * 3; b.geo('dark', new THREE.BoxGeometry(.11, .015, .21), xf(px, FH + .012, c.y0 + 3.4, 0, hash(ci, 6) * 6, 0)); b.tint(1); b.geo('screen', new THREE.BoxGeometry(.092, .004, .185), xf(px, FH + .022, c.y0 + 3.4, 0, hash(ci, 6) * 6, 0));   // 떨어진 휴대폰
    }
    if (cafe) {
      const x0 = c.x0 + 4, x1 = c.x0 + 9, z0 = c.y0 + 2, H = m(1.0); b.hex(0x5d3b2a); b.box('soft', x0 + .05, FH, z0 + .12, x1 - .05, y(H) - .05, z0 + .92, 'xXzZ', 1); b.tint(.85); b.box('wood', x0 + .1, FH + .1, z0 + .92, x1 - .1, y(H) - .12, z0 + .945, 'Z', 1);
      b.hex(0xe8dfd2); b.box('soft', x0 - .05, y(H) - .05, z0 + .02, x1 + .05, y(H), z0 + 1.04, 'xXyYzZ', 1);
      b.tint(.8); b.box('wood', x0, y(m(1.45)), za + .06, x1, y(m(1.45)) + .05, za + .42, 'xXyYZ', 1); b.box('wood', x0, y(m(1.05)), za + .06, x1, y(m(1.05)) + .05, za + .42, 'xXyYZ', 1);          // 뒤 선반
      for (let q = 0; q < 15; q++) { const xx = x0 + .25 + q * .32, r = .05 + hash(q, 2) * .03, h = .2 + hash(q, 5) * .16; b.hex([0x7a2e2e, 0x2e5a4a, 0xc7a45a, 0x44506e, 0xd9d2c4][q % 5]); b.cyl('steel', xx, y(m(1.45)) + .05 + h / 2, za + .24, r, h, { seg: 10 }); }
      for (let q = 0; q < 11; q++) { b.hex(0xf4efe6); b.cyl('soft', x0 + .3 + q * .42, y(m(1.05)) + .05 + .06, za + .24, .06, .12, { seg: 10, r2: .07 }); }
      // 커피 머신
      b.tint(.55); b.box('steel', x0 + .15, y(H), z0 + .15, x0 + .85, y(H) + .52, z0 + .65, 'xXYzZ'); b.tint(.12); b.box('dark', x0 + .22, y(H) + .12, z0 + .65, x0 + .78, y(H) + .34, z0 + .67, 'Z'); b.tint(1); b.box('red', x0 + .3, y(H) + .42, z0 + .655, x0 + .34, y(H) + .45, z0 + .665, 'Z'); for (const q of [.38, .62]) { b.tint(.8); b.cyl('steel', x0 + q, y(H) + .3, z0 + .74, .03, .06); b.hex(0xf4efe6); b.cyl('soft', x0 + q, y(H) + .06, z0 + .8, .045, .1, { r2: .055 }); }
      // 전기 주전자 + 인덕션 + 계량컵 + 호스
      const k = A.kettle, ky = y(H); b.tint(.1); b.box('dark', k.x - .24, ky, k.z - .22, k.x + .24, ky + .04, k.z + .22, 'xXYzZ'); b.tint(1); b.box('red', k.x + .14, ky + .042, k.z + .14, k.x + .18, ky + .045, k.z + .18, 'Y');
      b.tint(1.0); b.cyl('steel', k.x, ky + .04 + .14, k.z, .15, .28, { r2: .11, seg: 22 }); b.tint(.2); b.cyl('dark', k.x, ky + .34, k.z, .1, .04, { seg: 18 }); b.ball('dark', k.x, ky + .38, k.z, .03); b.geo('dark', new THREE.TorusGeometry(.13, .02, 6, 14, Math.PI), xf(k.x - .15, ky + .2, k.z, 0, 0, Math.PI / 2)); b.tint(.95); b.geo('steel', new THREE.CylinderGeometry(.018, .035, .16, 8), xf(k.x + .17, ky + .27, k.z, 0, 0, -.9));
      const pts = []; for (let q = 0; q <= 12; q++) { const t = q / 12; pts.push([k.x + .23 + t * .5, ky + .32 + Math.sin(t * Math.PI) * .2 - t * .16, k.z + Math.sin(t * 5) * .04]); } b.hex(0xcfe6ee); for (let q = 0; q < 12; q++) b.tube('soft', pts[q], pts[q + 1], .018, 6);
      b.hex(0xdff2f8); b.cyl('glass', k.x + .78, ky + .11, k.z, .085, .22, { seg: 16 }); b.hex(0x9fd4ea); b.cyl('glass', k.x + .78, ky + .05, k.z, .078, .08, { seg: 16 });
      // 카운터 위의 병들 (맛술 등)
      const s = A.shelf; [[-.34, 0x8a5a24, .3, .05], [-.18, 0xb23a2e, .24, .045], [0, 0xe7e2d4, .2, .06], [.17, 0x4aa58a, .26, .045], [.33, 0x7a5a34, .32, .05]].forEach(([dx, col, h, r], q) => { b.hex(col); b.cyl('steel', s.x + dx, ky + h / 2, s.z + (q % 2) * .1 - .05, r, h, { seg: 12 }); b.cyl('steel', s.x + dx, ky + h + .035, s.z + (q % 2) * .1 - .05, r * .42, .08, { seg: 8 }); b.hex(0xf6efe0); b.cyl('soft', s.x + dx, ky + h * .45, s.z + (q % 2) * .1 - .05, r * 1.03, h * .4, { seg: 12 }); });
      // 스툴과 창가 바
      for (let q = 0; q < 4; q++) { const xx = c.x0 + 3.6 + q * 1.7, zz = c.y1 - .55; b.tint(.8); b.cyl('steel', xx, FH + m(.32), zz, .035, m(.64)); b.cyl('steel', xx, FH + .02, zz, .19, .04); b.hex(0xb23a34); b.cyl('soft', xx, FH + m(.66), zz, .2, .09, { seg: 18 }); }
      b.tint(.9); b.box('wood', c.x0 + 2.6, y(m(.95)), zb - .55, c.x0 + 9, y(m(.95)) + .06, zb - WT / 2, 'xXyYz', 1); for (let q = 0; q < 4; q++) { b.hex([0xff6b5a, 0xf4efe6, 0x5ab0d8, 0xf0c04a][q]); b.cyl('soft', c.x0 + 3.4 + q * 1.5, y(m(.95)) + .12, zb - .32, .05, .12, { r2: .06 }); }
      lamps.push({ x: x0 + 2.5, y: y(m(1.9)), z: z0 + .5, color: 0xffc583, intensity: 15, distance: 6, flicker: 0, emissive: mats.lit }); for (let q = 0; q < 3; q++) { b.tint(.2); b.tube('dark', [x0 + 1 + q * 1.5, y(CEIL), z0 + .5], [x0 + 1 + q * 1.5, y(m(2.02)), z0 + .5], .012, 4); b.cyl('dark', x0 + 1 + q * 1.5, y(m(1.96)), z0 + .5, .17, .14, { r2: .05 }); b.tint(1); b.ball('lit', x0 + 1 + q * 1.5, y(m(1.9)), z0 + .5, .055); }
    }
    if (cargo) {
      for (let x = c.x0 + 1; x < c.x1; x++) for (let z = c.y0 + 1; z < c.y1; z++) if (tAt(x, z) === T.RUBBLE) { const s = .78 + hash(x, z) * .14, hh = .75 + hash(z, x) * .3, cx = x + .5, cz = z + .5; b.tint(.8 + hash(x, z + 3) * .3); b.geo('wood', new THREE.BoxGeometry(s, hh, s), xf(cx, FH + hh / 2, cz, 0, (hash(x, z) - .5) * .3, 0)); b.tint(.55); for (const q of [-1, 1]) for (const r of [-1, 1]) b.cbox('wood', cx + q * s * .46, FH + hh / 2, cz + r * s * .46, .08, hh + .03, .08); if (hash(x, z + 1) < .5) { b.tint(.9); b.geo('wood', new THREE.BoxGeometry(s * .7, .5, s * .7), xf(cx + .03, FH + hh + .25, cz, 0, .5, 0)); } }
      for (let x = xa + 1; x < xb; x += 1.5) for (const z of [za + .1, zb - .1]) { b.tint(.5); b.box('metal', x - .05, FH, z - .05, x + .05, y(CEIL), z + .05, 'xXzZ'); }
    }
    // ── 차 아래: 대차, 바퀴, 상자 ──
    for (const bx of [xa + 2, xb - 2]) for (const s of [-1, 1]) { const zz = (za + zb) / 2 + s * 1; b.tint(.55); b.box('metal', bx - 1, m(.12), zz + s * .16 - .05, bx + 1, m(.3), zz + s * .16 + .05, 'xXyYzZ'); for (const w of [-.65, .65]) { b.tint(.8); b.cyl('metal', bx + w, .194, zz, .188, .12, { rx: Math.PI / 2, seg: 20 }); b.tint(.35); b.cyl('rust', bx + w, .194, zz + s * .08, .095, .1, { rx: Math.PI / 2 }); } }
    b.tint(.3); b.box('metal', xa + 4, m(.05), za + .7, xb - 4, bot, zb - .7, 'xXyzZ', 2); for (const [x, s] of [[xa, -1], [xb, 1]]) { b.tint(.5); b.box('metal', Math.min(x, x + s * .55), m(.2), (za + zb) / 2 - .12, Math.max(x, x + s * .55), m(.30), (za + zb) / 2 + .12); }
    b.tint(.6); b.box('paint', xa + 2.5, crown - .02, (za + zb) / 2 - .7, xa + 5.5, crown + .22, (za + zb) / 2 + .7, 'xXYzZ', 1); b.box('paint', xb - 4.5, crown - .02, (za + zb) / 2 - .6, xb - 2, crown + .18, (za + zb) / 2 + .6, 'xXYzZ', 1);
    if (ci === 1 || ci === 6) { const px = xb - 1.5, zc = (za + zb) / 2; b.tint(.6); for (const s of [-1, 1]) { b.tube('metal', [px, crown, zc + s * .5], [px + .8, crown + .7, zc + s * .4], .03); b.tube('metal', [px + .8, crown + .7, zc + s * .4], [px + .1, crown + 1.3, zc + s * .3], .025); } b.tube('metal', [px + .1, crown + 1.3, zc - .9], [px + .1, crown + 1.3, zc + .9], .035); }
    if (ci === 0 || ci === 7) { const x = ci ? xb + .06 : xa - .06, s = ci ? 1 : -1; for (const z of [za + .7, zb - .7]) { b.tint(1); b.box('red', Math.min(x, x + s * .03), y(m(.5)), z - .13, Math.max(x, x + s * .03), y(m(.68)), z + .13, s > 0 ? 'X' : 'x'); lamps.push({ x: x + s * .6, y: y(m(.6)), z, color: 0xff3a22, intensity: 5, distance: 6, flicker: 0, emissive: mats.red }); } }
    // ── 퀘스트 소품 ──
    if (c.name === '3호차' && tAt(c.x0+2,c.y1)===T.HULL && tAt(c.x0+3,c.y1)===T.HULL) {
      const p=A.panel3,py=y(m(p.h));
      b.hex(0x54656a);b.cbox('soft',p.x,py,p.z-.046,.798,.917,.094);
      b.hex(0xaab4b5);b.cbox('soft',p.x,py,p.z,.748,.862,.025);
      b.tint(1);b.decal('guide',cards.control,p.x,py+.192,p.z+.016,0,1,.625,.171);
      b.cbox('red',p.x-.272,py-.082,p.z+.027,.061,.032,.035);
      b.hex(0x233e45);b.cbox('soft',p.x+.194,py-.183,p.z+.029,.154,.043,.035);
      const e = A.ext3, ey = y(m(.7)), ez = zb - WT / 2 - .17; b.hex(0xc42a20); b.cyl('steel', e.x, ey, ez, .11, m(.42), { seg: 18 }); b.ball('steel', e.x, ey + m(.21), ez, .11, .07, .11); b.tint(.12); b.cyl('dark', e.x, ey + m(.3), ez, .03, .12); b.cbox('dark', e.x + .05, ey + m(.36), ez, .22, .035, .05); for (let q = 0; q < 8; q++) { const t = q / 8, u = (q + 1) / 8, f = v => [e.x + .1 + Math.sin(v * Math.PI) * .13, ey + m(.32) - v * m(.42), ez - .06]; b.tube('dark', f(t), f(u), .02, 6); } b.geo('dark', new THREE.CylinderGeometry(.03, .075, .3, 12), xf(e.x + .13, ey - m(.2), ez - .06)); b.hex(0xf2ede2); b.box('soft', e.x - .07, ey - .1, ez - .116, e.x + .07, ey + .1, ez - .112, 'z'); const ed = D.extinguisher;
      if(ed){b.tint(1);b.decal('decal',ed.uv,e.x-.44,y(m(.72)),zb-WT/2-.02,0,-1,m(.22),m(.245));}
      b.hex(0x344e54);b.cbox('soft',e.x,y(m(e.h)),e.z+.028,1.928,.765,.068);
      b.tint(1);b.decal('guide',cards.plan,e.x,y(m(e.h)),e.z-.008,0,-1,1.869,.7);
    }
    if (c.name === '5호차') { const f = A.fan5, fy = y(CEIL); b.tint(.35); b.box('metal', f.x - .75, fy - .12, f.z - .75, f.x + .75, fy - .02, f.z + .75, 'xXzZ'); b.tint(.08); b.box('dark', f.x - .7, fy - .03, f.z - .7, f.x + .7, fy - .025, f.z + .7, 'y'); b.tint(.75); for (let q = 0; q < 11; q++) b.box('steel', f.x - .7, fy - .12, f.z - .68 + q * .133, f.x + .7, fy - .1, f.z - .64 + q * .133, 'yzZ'); b.hex(0xffd23c); for (const s of [-1, 1]) b.box('soft', f.x + s * .8 - .03, fy - .125, f.z - .8, f.x + s * .8 + .03, fy - .02, f.z + .8, 'y'); }

    for(const mesh of b.meshes(mats,opt))g.add(mesh);
    // 탈선으로 살짝 기운 차체
    const roll = (hash(ci, 77) - .5) * .022, cx = (xa + xb) / 2, cz = (za + zb) / 2; g.position.set(cx, FH, cz); g.rotation.x = roll; for (const me of g.children) me.position.set(-cx, -FH, -cz); g.updateMatrixWorld(true); out.push(g);
  }

  function heightAt(x, z) {
    const step=active.stepHeight?.(x,z);
    if(step!=null)return step;
    for (let k = 0; k < sim.cars.length; k++) {
      const c = sim.cars[k]; if (x < c.x0 - .6 || x > c.x1 + 1.6 || z < c.y0 - .6 || z > c.y1 + 1.6) continue;
      if (x >= c.x0 + .5 && x <= c.x1 + .5 && z >= c.y0 + .5 && z <= c.y1 + .5) return FH;
      const row = z < c.y0 + .5 ? c.y0 : z > c.y1 + .5 ? c.y1 : -1, col = x < c.x0 + .5 ? c.x0 : x > c.x1 + .5 ? c.x1 : -1;
      if (row >= 0 && col < 0 && current(x,row) === T.CAR) return FH * smooth(-.55, .45, row === c.y0 ? z - c.y0 : c.y1 + 1 - z);
      if (col >= 0 && row < 0 && current(col,z) === T.CAR) return FH * smooth(-.55, .45, col === c.x0 ? x - c.x0 : c.x1 + 1 - x);
    }
    return null;
  }
  return { meshes: out, lamps, heightAt, update(dt, ctx) {
    active=ctx.sim||sim;
    for(const sync of gates)sync();
    const far = engine.quality === 'low' ? 38 : engine.quality === 'mid' ? 62 : 90; for (let k = 0; k < out.length; k++) { const c = sim.cars[k], d = Math.max(c.x0 - ctx.view.x, ctx.view.x - c.x1 - 1, 0); out[k].visible = d < far; } } };
}
