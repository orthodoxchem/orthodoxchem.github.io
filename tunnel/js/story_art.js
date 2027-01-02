// 이야기 모드에서만 만드는 소품과 측정창. 카메라, 조명, 길찾기는 원래 월드를 공유한다.
import { m, clamp } from './const.js';
import { makeDoorTrace } from './doorTrace.js';
import { waterDepth } from './flood.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

// 앞뒤 축 간격 1.1, 바닥에서 앞바퀴 밑까지 .005, 누운 가방의 윗면 .234.
// v=.62일 때 앞바퀴 밑이 가방을 통과한다. 손잡이는 뒷축 바로 위에 있다.
export const cartStop=(.234-.005)/(1.1*.336),cartBagX=1.16;
export function cartTilt(v=0){
  const sin=.336*clamp(v,0,1),cos=Math.sqrt(1-sin*sin);
  return {sin,cos,angle:Math.asin(sin),dx:1.015*sin,dy:1.015*(cos-1)};
}

// 고리 중심을 손좌표에 맞춘다. 끈을 뺀 뒤에도 두 줄의 남색 띠로 같은 가방을 알아볼 수 있다.
function bagTrim(T,mesh,body){
  for(const side of [-1,1]){
    mesh(body,new T.BoxGeometry(.563,.232,.048),0x23394a,0,0,side*.226);
    mesh(body,new T.BoxGeometry(.025,.067,.088),0xe4d4ab,-.281,.027,side*.226);
  }
  mesh(body,new T.BoxGeometry(.459,.006,.028),0x904323,0,.115,0);
}
export function makeSatchel(T,mesh){
  const root=new T.Group();root.name='민서의 주황 가방';
  const body=mesh(root,new T.BoxGeometry(.56,.23,.8),0xde853b,0,-.306,0);
  bagTrim(T,mesh,body);
  for(const side of [-1,1]){
    const handle=mesh(root,new T.BoxGeometry(.046,.26,.036),0x343c44,0,-.119,side*.122);
    handle.rotation.x=-side*.85;
  }
  mesh(root,new T.BoxGeometry(.068,.045,.106),0x243346,0,-.054,0);
  const loop=mesh(root,new T.TorusGeometry(.092,.021,8,28),0xffc43c,0,0,0,true);
  loop.name='가방끈 노란 고리';loop.rotation.y=Math.PI/2;
  mesh(loop,new T.BoxGeometry(.036,.064,.031),0xfff2bc,.091,0,0,true);
  return {root,body,loop};
}

export function createFieldArt(engine,sim,view) {
  const T=engine.THREE;
  const nil=()=>{};
  if(!T||!engine.scene||typeof document==='undefined') return {set:nil,chair:nil,read:nil,clear:nil,dispose:nil,update:nil,hideRoute:nil,route:g=>g};
  const all=new T.Group(), route=new T.Group(), props=new T.Group();
  all.name='T30 · 야간 점검'; all.add(props,route); engine.scene.add(all);
  const scale=m(1), floor=(x,y)=>engine.heightAt(x,y);
  let clock=0, stepAt=0, path=[], lastGoal=0, updateProp=nil, graphic=null;
  const mesh=(parent,geo,color,x,y,z,glow=false,alpha=1)=>{
    const base={color,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1};
    const mat=glow?new T.MeshBasicMaterial({...base,toneMapped:false}):
      new T.MeshStandardMaterial({...base,roughness:.64,metalness:.14,emissive:color,emissiveIntensity:.13});
    const obj=new T.Mesh(geo,mat); obj.position.set(x,y,z); parent.add(obj); return obj;
  };
  const box=(w,h,d,c,x,y,z,on=false,a=1)=>mesh(props,new T.BoxGeometry(w,h,d),c,x,y,z,on,a);
  const orb=(r,c,x,y,z,on=false)=>mesh(props,new T.SphereGeometry(r,16,10),c,x,y,z,on);
  const ring=(r,t,c)=>mesh(route,new T.TorusGeometry(r,t,6,24),c,0,0,0,true);
  const dots=Array.from({length:14},()=>{const o=ring(.112,.023,0x90f4eb);o.rotation.x=Math.PI/2;return o;});
  const end=ring(.34,.037,0xffb951); end.rotation.x=Math.PI/2;
  const beacon=mesh(route,new T.OctahedronGeometry(.104),0xffdf98,0,0,0,true);
  const card=document.createElement('canvas');
  card.width=900;card.height=400;card.hidden=true;
  card.style.cssText='position:absolute;pointer-events:none;left:50%;top:26%;transform:translateX(-50%);width:min(430px,84vw,72vh);border-radius:15px;box-shadow:0 8px 34px #06162075;max-height:33vh;';
  (document.querySelector('#ui .hud')||document.body).append(card);
  const ctx=card.getContext('2d'); ctx.scale(2,2);
  function empty(parent) {
    parent.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    parent.clear();
  }
  let roll=null,gateState=null,released=0,seat=null,levitation=0,tension=0,ping=null,bag=null;
  function satchel(pose){
    if(!pose){if(bag){bag.pose=null;bag.root.visible=false;}return;}
    if(!bag){
      bag=makeSatchel(T,mesh);props.add(bag.root);
    }
    bag.pose=pose;
  }
  function moveBag(){
    if(!bag?.pose)return;
    const {root,pose,loop}=bag;
    root.visible=true;loop.visible=!pose.detached;
    if(pose.back){
      const e=sim.me,a=e.dir,step=Math.min(1,Math.hypot(e.vx,e.vy)/2);
      const height=e.stance==='crawl'?.69:e.stance==='sit'?1.28:1.68;
      root.position.set(e.x-.38*Math.cos(a)-props.position.x,
        floor(e.x,e.y)-props.position.y+height+.026*step*Math.sin(e.walk*6),e.y-.38*Math.sin(a)-props.position.z);
      root.rotation.set(0,-a,-1.29,'YXZ');
    }else{
      root.position.set(pose.x-props.position.x,pose.y,pose.z-props.position.z);
      root.rotation.set(0,pose.turn||0,0);
    }
  }
  // 좌판 중심이 (x,z)다. 차체는 +X 방향이고 손잡이는 뒤에서 미는 학생 쪽을 향한다.
  // 접힌 천, 프레임, 앞뒤 차축을 각각 한 메시로 묶어 이동 중에는 변환만 갱신한다.
  function buildChair(){
    const root=new T.Group(), up=new T.Vector3(0,1,0), wheels=[];
    root.name='운반판 · 접이식 이동 의자';props.add(root);
    const frame=[],fabric=[], alloy=0xb5c5cc,hinge=0x536475,grip=0x212b35;
    const web=0x105464,canvas=0x297986,trim=0xeaad53;
    function piece(group,geo,c,x,y,z){
      const attr=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
      const tint=new T.Color(c);
      for(let i=0;i<attr.count;i++)attr.setXYZ(i,tint.r,tint.g,tint.b);
      geo.setAttribute('color',attr);group.push(geo.translate(x,y,z));
    }
    function finish(parts,metal,rough){
      const obj=mesh(root,mergeGeometries(parts),0xffffff,0,0,0);
      for(const geo of parts)geo.dispose();
      Object.assign(obj.material,{vertexColors:true,metalness:metal,roughness:rough,emissiveIntensity:0});
      return obj;
    }
    function block(parts,c,x,y,z,w,h,d,angle=0){
      piece(parts,new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z);
    }
    function tube(parts,c,r,a,b){
      const d=new T.Vector3().subVectors(b,a);
      const geo=new T.CylinderGeometry(r,r,d.length(),8);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
      piece(parts,geo,c,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5);
    }
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    // 살짝 처진 좌판과 등판, 가장자리의 다른 색 직조 띠.
    function sling(back,h,at,c){
      const geo=new T.BoxGeometry(back?.036:h,back?h:.044,.64,1,1,12);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const sag=.033*(1-(p.getZ(i)/.32)**2);
        if(back)p.setX(i,p.getX(i)-sag);
        else p.setY(i,p.getY(i)-sag);
      }
      geo.computeVertexNormals();
      if(back)geo.rotateZ(.104);
      piece(fabric,geo,c,back?-.264-(at-.64)*.104:at,back?at:.628,0);
    }
    sling(false,.52,.013,web);sling(false,.04,.293,trim);
    sling(true,.484,.925,canvas);sling(true,.045,1.19,trim);
    sling(true,.053,.656,web);
    const rear=[],front=[];
    for(const side of [-1,1]){
      const z=side*.32;
      const rail=(c,r,x,y,xx,yy)=>tube(frame,c,r,V(x,y,z),V(xx,yy,z));
      rail(alloy,.019,-.224,.215,-.328,1.241);
      rail(alloy,.018,-.328,1.241,-.53,1.241);
      rail(grip,.028,-.389,1.241,-.556,1.241);
      rail(hinge,.014,-.364,1.238,-.505,1.178);
      rail(alloy,.019,-.232,.289,.339,.289);
      rail(alloy,.017,-.264,.618,.34,.618);
      rail(alloy,.017,.339,.232,.339,.619);
      rail(hinge,.016,.339,.619,.263,.886);
      rail(alloy,.017,-.29,.881,.263,.881);
      block(fabric,grip,.006,.909,z,.568,.054,.077);
      block(fabric,trim,.251,.91,z,.039,.055,.078);
      // X자형 가새와 축 고정 핀
      const x=.06+side*.024;
      tube(frame,hinge,.019,V(x,.29,z),V(x,.618,-z));
      tube(frame,alloy,.024,V(-.224,.215,z),V(-.224,.215,side*.418));
      for(const [a,b] of [[-.26,.615],[.34,.61],[.34,.289]])tube(frame,hinge,.032,V(a,b,z-.026),V(a,b,z+.026));
      rail(alloy,.017,.336,.58,.523,.151);
      block(fabric,grip,.563,.143,side*.181,.266,.033,.309);
      for(let j=0;j<4;j++)block(frame,hinge,.474+.05*j,.163,side*.184,.018,.009,.267);
      // 작은 앞바퀴의 포크는 고정하고 좌우 바퀴만 같은 축을 따라 굴린다.
      for(const k of [-1,1])tube(frame,alloy,.015,V(.337,.257,z+.044*k),V(.304,.107,z+.044*k));
      for(const [axle,r,cz] of [[rear,.215,side*.387],[front,.107,z]]){
        const t=r>.15?.031:.024;
        piece(axle,new T.TorusGeometry(r-t,t,8,28),grip,0,0,cz);
        piece(axle,new T.TorusGeometry(r-1.81*t,.012,6,24),alloy,0,0,cz);
        tube(axle,hinge,.033,V(0,0,cz-.04),V(0,0,cz+.04));
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          tube(axle,alloy,.009,V(0,0,cz),V((r-1.81*t)*Math.cos(a),(r-1.81*t)*Math.sin(a),cz));
        }
      }
    }
    finish(frame,.48,.41);finish(fabric,.02,.89);
    for(const [parts,x,r] of [[rear,-.224,.215],[front,.304,.107]]){
      const wheel=finish(parts,.17,.58);wheel.position.set(x,r,0);
      wheels.push({wheel,r});
    }
    return {root,wheels};
  }
  function chair(x,z,visible=true){
    if(!visible){if(seat)seat.root.visible=false;return;}
    if(!Number.isFinite(x)||!Number.isFinite(z))return;
    const {root,wheels}=seat??=buildChair();
    root.visible=true;
    root.position.set(x-props.position.x,floor(x,z)-props.position.y,z-props.position.z);
    for(const {wheel,r} of wheels)wheel.rotation.z=-root.position.x/r;
  }

  function clear() { empty(props); roll=seat=bag=null; updateProp=nil; graphic=null;gateState=ping=null;card.hidden=true; }
  function set(kind,x,z) {
    empty(props); roll=seat=bag=null; updateProp=nil;gateState=ping=null;
    props.position.set(x,floor(x,z)+.018,z);
    if(kind==='daylight'){
      // 카메라가 덮개 바로 밑까지 올라온다. 뚫린 환기구로 엔딩과 같은 새벽 하늘을 보여 준다.
      // 덮개 끝이 하늘 판에 가려지지 않도록 완전히 열리는 높이 너머에 둔다.
      props.position.y=0;
      const sky=new T.CircleGeometry(4.45,64);
      const colors=[],p=sky.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=clamp(.60-.18*p.getY(i),0,1);
        const c=new T.Color(0xfff3da).lerp(new T.Color(0x9bcce5),u);
        colors.push(c.r,c.g,c.b);
      }
      sky.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const skyCap=mesh(props,sky,0xffffff,0,m(11.04),0,true);
      skyCap.material.vertexColors=true;skyCap.material.fog=false;
      skyCap.rotation.x=Math.PI/2;
      const rim=mesh(props,new T.TorusGeometry(1.16,.044,8,64),0xb3a796,0,m(9.06),0);
      rim.rotation.x=Math.PI/2;
      // 아래판에 닿은 자리. 겨울은 노랑, 도윤은 민트색으로 표시한다.
      const pivot=new T.Group();props.add(pivot);pivot.position.set(1.15,m(9.1),0);
      const spot=(color,z)=>{
        const o=mesh(pivot,new T.TorusGeometry(.083,.013,8,28),color,-.5,-.093,z,true);
        o.rotation.x=Math.PI/2;return o;
      };
      const me=spot(0xffc669,0),friend=spot(0x84ebd2,.25);
      pivot.visible=false;
      updateProp=()=>{
        if(graphic?.kind!=='hatch'){pivot.visible=false;return;}
        pivot.visible=true;pivot.rotation.z=-1.55*graphic.open;
        me.position.x=-.11-2.08*graphic.value;
        me.scale.setScalar(graphic.press?.82:1);
        friend.visible=!!graphic.partner;friend.position.x=-1.26;
        const k=Math.sqrt(graphic.open);
        rim.material.emissiveIntensity=.08+.89*k;
        skyCap.material.color.setRGB(.5+.5*k,.6+.4*k,.8+.2*k);
      };
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        orb(.042,0x424d57,1.185*Math.cos(a),m(9.03),1.185*Math.sin(a));
      }
    } else if(kind==='aidStep'){
      // 카운터 발판 윗면과 민서 신발의 높이를 맞춘다. 최대 수위 24cm보다 높다.
      box(1.48,.38,1.52,0x244350,.04,.19,0);
      box(1.52,.052,1.56,0x74878c,.04,.399,0);
      for(let i=-6;i<=6;i++)box(1.3,.012,.016,0x324449,.01,.431,i*.107);
      for(const d of [-1,1])box(1.52,.019,.045,0xe7ba52,.04,.43,d*.73);
      box(.053,.065,1.54,0xf8bd41,.797,.394,0);
      // 거즈를 받은 뒤 리안이 집어 오는 붕대. 다음 장의 같은 발판에는 빈 구급함만 남긴다.
      roll=new T.Group();roll.name='리안의 붕대';props.add(roll);roll.visible=false;
      mesh(roll,new T.CylinderGeometry(.057,.057,.108,20),0xe9e4d1,0,0,0).rotation.z=Math.PI/2;
      for(const edge of [-1,1]){
        mesh(roll,new T.CylinderGeometry(.024,.024,.008,16),0x937e63,.054*edge,0,0).rotation.z=Math.PI/2;
        mesh(roll,new T.CylinderGeometry(.056,.056,.006,20),0xd5c6ad,.049*edge,0,0).rotation.z=Math.PI/2;
      }
      const kit=new T.Group();props.add(kit);kit.position.set(.37,.44,.47);kit.rotation.y=.42;
      mesh(kit,new T.BoxGeometry(.43,.197,.287),0xb23b35,0,.1,0);
      mesh(kit,new T.BoxGeometry(.444,.03,.295),0x751e23,0,.184,0);
      for(const side of [false,true])mesh(kit,new T.BoxGeometry(side?.162:.046,.009,side?.046:.162),0xfff9e9,0,.205,0,true);
      for(const i of [-1,1])mesh(kit,new T.BoxGeometry(.05,.066,.012),0xd9dee1,i*.158,.157,-.145);
    } else if(kind==='glass'){
      released=levitation=tension=0;
      box(.035,1.52,2.35,0x9cdadd,0,.76,0,true,.17);
      for (const i of [-1,1]) box(.045,1.55,.065,0x747989,0,.775,i*1.15);
      for(let i=-4;i<=4;i++) box(.05,.035,.018,0xb0eee6,.012,.38,i*.25,true);
      const dot=orb(.062,0xffcd5c,.035,.42,0,true);
      const bags=[];
      function caseAt(x,y,z,w,h,d,color,angle){
        const i=props.children.length;
        box(w,h,d,color,x,y,z).rotation.x=angle;
        for(const k of [-1,1]){
          box(w+.016,.044,d+.012,0x212d36,x,y+k*h*.314,z+k*h*.314*angle).rotation.x=angle;
          box(.068,.044,.043,0x929793,x+w*.51,y+k*h*.314,z+k*h*.314*angle);
        }
        box(.052,.05,.21,0x302b2e,x,y+h/2+.028,z);
        for(const o of props.children.slice(i))bags.push([o,o.position.y,o.position.z,o.rotation.x]);
      }
      caseAt(.968,.23,-.3,.47,.44,.78,0x173849,.058);
      caseAt(.955,.35,sim.fourGate?.22:.396,.43,.7,sim.fourGate?.3:.57,0x593638,-.085);
      caseAt(.89,.832,sim.fourGate?-.12:.024,.445,.4,.94,0xb06936,.195);
      const loop=mesh(props,new T.TorusGeometry(.092,.021,8,28),0xffc43c,1.245,.34,-.13,true);
      loop.rotation.y=Math.PI/2;
      // 민서가 안쪽에서 느슨한 끈을 당기면 박힌 고리의 끝만 가방 밖으로 돌아 나온다.
      const tie=sim.fourGate?box(.063,.05,.425,0xf4b548,.732,.6,.28):null;
      const band=sim.fourGate?box(.606,.048,.067,0xbf812f,1.021,.46,.094):null;
      if(tie){
        tie.name='민서가 당긴 끈';
        band.rotation.y=.63;band.rotation.z=-.184;
        loop.name='짐 밑의 노란 고리';
      }
      const light=orb(.065,0xffca4e,1.253,.19,-.14,true);
      // 카페칸의 같은 짐받이 양 끝. 3호차에서는 보이지도, 들리지도 않는다.
      let rail=null;
      if(sim.fourGate){
        rail=new T.Group();props.add(rail);rail.name='카페칸 · 짐받이 난간';
        rail.position.z=.85;
        const tube=(x,y,h,rot=false)=>{
          const p=mesh(rail,new T.CylinderGeometry(.038,.038,h,10),0xffb72b,x,y,-.41);
          if(rot)p.rotation.z=Math.PI/2;
        };
        tube(.89,1.04,1.14,true);
        for(const x of [.35,1.43]){
          tube(x,.52,1.04);
          mesh(rail,new T.CylinderGeometry(.087,.087,.095,10),0x374552,x,.05,-.41);
          for(const dx of [-.048,.048]){
            const stripe=mesh(rail,new T.CylinderGeometry(.043,.043,.028,10),0x233340,x+.26*(x<1?1:-1)+dx,1.04,-.41);
            stripe.rotation.z=Math.PI/2;
          }
        }
        const waves=Array.from({length:3},()=>mesh(rail,new T.TorusGeometry(.14,.011,5,30),0xffe69e,0,1.04,-.41,true,.8));
        for(const wave of waves)wave.rotation.y=Math.PI/2;
        let hit=-10,from=0;
        ping={start(who){hit=clock;from=who==='min'?.39:1.37;},animate(){
          const t=clock-hit;
          rail.position.y=-.018*Math.sin(t*49)*Math.exp(-t*9);
          waves.forEach((wave,i)=>{
            const u=(t-i*.052)/.39;
            wave.visible=u>=0&&u<1;
            if(wave.visible){wave.position.x=from+(1.76-2*from)*u;wave.scale.setScalar(.32+1.5*u);wave.material.opacity=1-u;}
          });
        }};
      }
      const field=[];
      for(let i=0;i<3;i++){
        const rim=mesh(props,new T.TorusGeometry(.55,.011,6,40),0xffb6c7,.91,.3,0,true,.76);
        rim.rotation.x=Math.PI/2;field.push(rim);
      }
      updateProp=()=>{
        ping?.animate();
        field.forEach((o,i)=>{
          const u=(clock*.8+i/3)%1;
          o.visible=levitation>.02;o.position.y=.1+u*1.22;
          o.scale.set(.8,1.34,1);o.material.opacity=(1-u)*levitation*.9;
        });
        dot.position.z=clamp((sim.me.y-z-.16)*.5,-1.08,1.08);
        dot.scale.setScalar(.87+.12*Math.sin(6*clock));light.scale.copy(dot.scale);
        if(sim.fourGate){
          const k=tension*(1-released);
          if(tie){
            tie.visible=band.visible=k>.006;tie.rotation.x=.45*k;tie.scale.z=k;
            band.scale.x=.84+.16*k;
          }
          loop.position.set(1.245+.16*released+.094*k,.34+.28*released+.072*k,-.13+.41*released);
          loop.rotation.y=Math.PI/2-.63*released-.44*k;
          light.visible=released<.14;
        }
        for(const [o,y,z,r]of bags){
          const d=z<0?-1:1;o.position.z=z+released*d*.78;
          o.position.y=y-Math.max(0,y-.38)*released+levitation*(.29+.029*Math.sin(5*clock));o.rotation.x=r-d*released*.35;
        }
      };
    } else if(kind==='stone'){
      for(let i=0;i<2;i++){
        const stone=mesh(props,new T.OctahedronGeometry(.135),i?0x92efff:0xff8ac1,i*.35,.14,0,true);
        stone.scale.y=1.65; stone.rotation.z=i?.4:-.24;
      }
      updateProp=()=>props.children.forEach((p,i)=>{p.rotation.y=clock*.9+i;p.position.y=.26+.05*Math.sin(clock*3+i);});
    } else if(kind==='cold'){
      const frost=[];
      for (let i=0;i<2;i++){
        const u=i*.75-.375;
        box(.67,.46,.32,0x52647a,u,1.55,0);
        frost.push(box(.60,.38,.02,0xacffff,u,1.55,.18,true,.7));
        box(.38,.026,.034,0x252f40,u,1.53,.20);
        box(.25,.14,.16,0xe7dfc4,u,1.22,.17);
      }
      updateProp=()=>frost.forEach((o,i)=>{o.material.opacity=clamp((15-(graphic?.values?.[i]??14))/9,.05,.9);});
    } else if(kind==='light'){
      box(.08,1.35,.08,0x51495c,0,.67,0);
      const mirror=box(.5,.56,.045,0xd8feff,0,1.35,0,true);
      const beam=box(.026,.032,2.4,0xffeba8,0,1.36,1.2,true,.74);
      updateProp=()=>{const angle=(graphic?.value??.5)-.5;mirror.rotation.y=angle;beam.rotation.y=2*angle;beam.position.x=1.2*Math.sin(2*angle);beam.position.z=1.2*Math.cos(2*angle);};
    } else if(kind==='cart'){
      const steel=0x7f8fa3;
      for(const a of [-1,1])for(const b of [-1,1]){
        box(.055,1,.055,steel,a*.55,.66,b*.34);
        const wheel=mesh(props,new T.CylinderGeometry(.11,.11,.07,12),0x252431,a*.55,.115,b*.34);
        wheel.rotation.x=Math.PI/2;
      }
      for(const y of [.24,.96]) box(1.2,.075,.8,steel,0,y,0);
      const handle=box(.075,.078,.77,0x3b4c5c,.55,1.13,0);
      box(.62,.44,.54,0xb48860,-.18,.5,0);
      box(.72,.23,.61,0x654263,.15,1.12,0);
      // 객차 끝문이 원점이다. 카트가 움직여도 유리와 걸쇠의 위치는 바뀌지 않는다.
      const trolley=props.children.map(o=>[o,o.position.x,o.position.z,o.position.y]);
      const state=gateState={slot:0,open:0,tag:0,aside:0,roll:0};
      const pack=box(.56,.23,.8,0xde853b,1.058,.119,-.82);
      if(sim.fourGate!==undefined)bagTrim(T,mesh,pack);
      // 가방끈을 빌린 경우에만 만든다. 기둥은 5호차 북쪽 옆문의 고정 벽 쪽
      // (65.84,12.81)에 붙이고, 두 손이 닿는 자리보다 바깥쪽에 고리를 건다.
      function tieStrap(){
        const gear=new T.Group();props.add(gear);
        const anchor=new T.Vector3(1.34,1.24,-2.69),toHook=new T.Vector3(),axis=new T.Vector3(0,0,1);
        const poleHeight=m(2.5),orange=0xff8629;
        const parts=[
          new T.CylinderGeometry(.039,.039,poleHeight+.06,12).translate(0,poleHeight/2-.024,0),
          ...[.015,poleHeight-.061].map(h=>new T.CylinderGeometry(.093,.093,.09,12).translate(0,h,0))
        ];
        mesh(gear,mergeGeometries(parts),steel,anchor.x,0,anchor.z);
        parts.forEach(g=>g.dispose());
        mesh(gear,new T.CylinderGeometry(.061,.061,.105,12),orange,anchor.x,anchor.y,anchor.z,true);
        const loop=mesh(gear,new T.TorusGeometry(.092,.021,8,28),0xffc43c,0,0,0,true);
        const webbing=mesh(gear,new T.BoxGeometry(.02,.069,1),orange,0,0,0,true);
        const buckle=mesh(gear,new T.BoxGeometry(.037,.089,.085),0x344555,0,0,0);
        const tail=mesh(gear,new T.BoxGeometry(.019,1,.064),orange,anchor.x-.05,0,anchor.z,true);
        return enabled=>{
          gear.visible=enabled;if(!enabled)return;
          loop.position.copy(handle.position);loop.position.z-=.369;
          toHook.subVectors(loop.position,anchor);
          const span=toHook.length();
          webbing.position.copy(anchor).addScaledVector(toHook,.5);
          webbing.scale.z=span;
          webbing.quaternion.setFromUnitVectors(axis,toHook.normalize());
          buckle.position.copy(anchor).addScaledVector(toHook,.103);
          buckle.quaternion.copy(webbing.quaternion);
          // 조여지는 만큼 버클 아래로 남는 끝이 내려온다.
          tail.scale.y=Math.max(.08,2.72-span);
          tail.position.y=anchor.y-tail.scale.y*.5;
        };
      }
      let strap=null;
      const leafStart=props.children.length;
      const trim=0x446271;
      for(const edge of [-1,1])box(.08,2.78,.053,trim,-.062,1.39,edge*.464);
      box(.065,.93,.91,trim,-.062,.465,0);
      box(.065,.063,.91,steel,-.062,1.405,0);
      box(.065,.069,.91,trim,-.062,2.74,0);
      box(.022,1.27,.88,0xaadae4,-.062,2.08,0,true,.094);
      const low=box(.024,.43,.87,0xaad8d8,-.062,1.15,0,true,.26);
      const latch=box(.082,.08,.18,0xf7b34e,-.116,1.28,-.24);
      const rim=box(.062,.045,.85,steel,-.079,.948,0);
      const leaf=props.children.slice(leafStart).map(o=>[o,o.position.z]);
      const tag=box(.019,.215,.246,0xffe7a2,-.26,1.052,-.168,true);
      const ribbon=box(.18,.042,.065,0xdd5360,-.176,1.156,-.168);
      let looseEnd=null;
      const trace=sim.fourGate!==undefined?makeDoorTrace(T,props,mesh):null;
      const ball=orb(.17,0xe18137,-.56,.17,.32);
      const bottle=mesh(props,new T.CylinderGeometry(.09,.09,.36,10),0xadd9e8,1.42,.1,-.59);
      bottle.rotation.x=Math.PI/2;
      let cap;
      updateProp=()=>{
        const v=graphic?.kind==='slope'?graphic.value:0;
        const {open,slot,aside,roll}=state;
        trace?.(state,clock);
        const {sin,cos,angle}=cartTilt(state.tilt);
        pack.visible=!!state.jammed;
        pack.position.x=(sim.fourGate!==undefined?cartBagX:1.058)-roll*(1-open)*1.13;
        pack.position.z=(state.bagOffset||0)-.82*aside;
        const slew=state.slew||0,cs=Math.cos(slew),sn=Math.sin(slew);
        for(const [o,ox,oz,oy] of trolley){
          // X가 큰 쪽이 뒷바퀴다. 1번은 통째로 들고 2번은 뒷축에서만 회전한다.
          const x=ox-.55,y=oy-.115;
          const dx=x*cos+y*sin;
          o.position.x=2.47-roll*(1-open)*1.13+dx*cs-oz*sn;
          o.position.z=dx*sn+oz*cs-aside*.82;
          o.position.y=.115-x*sin+y*cos+(state.lift||0)*.15;
          o.rotation.set(o.rotation.x,-slew,-angle,'YZX');
        }
        if(state.strap&&!strap)strap=tieStrap();
        strap?.(!!state.strap);
        const passage=state.crossing??Math.max(open,state.passage||0);
        for(const [o,oz] of leaf){o.visible=passage<.99;o.position.z=oz+passage*.985;}
        low.position.y=1.15-slot*.47;rim.position.y=.948-slot*.47;latch.position.y=1.28-slot*.47;
        // 장편은 쪽지를 건넨다. 본편에서는 열린 문틈에 같은 주황 끈을 먼저 건다.
        const gap=roll>0&&open>0;
        const passing=state.tag>.01&&gap&&!state.strap;
        tag.visible=ribbon.visible=state.tag>.01&&!gap;
        tag.position.x=-.09-.185*state.tag;tag.scale.y=ribbon.scale.x=state.tag;
        tag.rotation.x=-.14+.05*Math.sin(clock*2.6);
        if(passing&&!looseEnd){
          looseEnd=new T.Group();props.add(looseEnd);
          mesh(looseEnd,new T.BoxGeometry(.61,.069,.02),0xff8629,0,0,0,true);
          mesh(looseEnd,new T.BoxGeometry(.02,.226,.067),0xff8629,-.30,-.101,0,true);
          mesh(looseEnd,new T.TorusGeometry(.092,.021,8,28),0xffc43c,-.30,-.233,0,true).rotation.y=Math.PI/2;
        }
        if(looseEnd){
          looseEnd.visible=passing;
          looseEnd.position.set(-.83+.75*state.tag,1.523-.393*state.tag,-.37-.006*state.tag);
        }
        ball.visible=bottle.visible=graphic?.kind==='slope';
        ball.position.x=-.56-v*.95; bottle.position.x=1.42-v*.68;
        ball.position.y=.17+(graphic?.shot?Math.sin(v*Math.PI)*1.55:0);
        const f=state.flask;
        if(f){
          if(!cap){
            // 5호차에 떠다니는 은색 보온병. 처음 두드렸던 난간과 같은 색의 가는 띠.
            bottle.name='5호차 · 은색 보온병';
            bottle.material.color.setHex(0xdde2eb);bottle.material.emissive.setHex(0xbcc5d8);
            bottle.material.metalness=.32;bottle.material.roughness=.32;
            cap=mesh(bottle,new T.CylinderGeometry(.057,.071,.065,16),0x445470,0,.21,0);
            mesh(cap,new T.CylinderGeometry(.061,.061,.026,16),0xffcb54,0,.027,0,true);
            for(const d of [-1,1])mesh(bottle,new T.CylinderGeometry(.093,.093,.022,16),0x626a7d,0,.13*d,0);
            mesh(bottle,new T.BoxGeometry(.012,.202,.016),0xfff7e9,0,0,.089,true);
          }
          bottle.visible=true;
          bottle.position.set(f.x-props.position.x,f.y-props.position.y,f.z-props.position.z);
          bottle.rotation.set(0,f.yaw,-Math.PI/2+f.tilt,'YZX');
          if(f.drift){
            f.released??=clock;
            const t=clock-f.released,v=1-Math.exp(-1.44*t);
            bottle.position.x-=.29*v;bottle.position.z+=.995*v;
            bottle.position.y=m(.35+waterDepth(f.drift.visibleLevel??f.drift.level))+.028+.019*Math.sin(t*4)-props.position.y;
            bottle.rotation.y+=1.78*v;
          }
        }
      };
    } else if(kind==='pump'){
      const levels=[];
      for(let i=0;i<3;i++){
        const a=(i-1)*.95;
        box(.91,1.08,.55,0xf0fffe,a,.81,0,true,.12);
        levels.push(box(.82,.98,.47,0x5497b5,a,.81,0,true,.64));
        for(let k=0;k<6;k++)box(k%2?.11:.22,.013,.022,0xefe7bf,a-.27,.45+k*.146,.28,true);
      }
      updateProp=()=>levels.forEach((o,i)=>{const v=clamp(graphic?.values?.[i]??.52,.07,1);o.scale.y=v;o.position.y=.31+v*.49;});
    } else if(kind==='wind'){
      const cloth=[];
      for(const i of [-1,1]){
        box(.037,1.6,.037,0xe2d1ba,i*.78,.8,0);
        cloth.push(box(.075,.71,.021,i<0?0x7ff4d7:0xffc468,i*.78,1.22,0,true));
      }
      updateProp=()=>cloth.forEach((o,i)=>{
        const a=(graphic?.values?.[i]??[3,.2][i])*.43+.035*Math.sin(clock*9);
        o.rotation.z=a; o.position.x=(i?.78:-.78)+.355*Math.sin(a);o.position.y=1.58-.355*Math.cos(a);
      });
    } else if(kind==='bridge'){
      const n=14, span=m(2.4);
      for(let i=0;i<n;i++){
        const wheel=mesh(props,new T.CylinderGeometry(.076,.076,1.8,12),i%2?0x596c80:0x415367,i*span/n,.013,0);
        wheel.rotation.x=Math.PI/2;
      }
      for(const s of [-1,1])box(span+.22,.035,.052,0xffc862,span*.5,.068,s*.94,true);
      box(m(.8),.08,1.90,0x65574e,span+m(.4),.02,0);
    }
  }
  function guide(g,dt,near,flood){
    const routeHeight=(x,y)=>Math.max(floor(x,y),flood?m(.35+waterDepth(flood.visibleLevel??flood.level)):0);
    const me=sim.me, eye=engine.heightAt(me.x,me.y);
    if(lastGoal!==g.id || clock>=stepAt){
      lastGoal=g.id; stepAt=clock+.29;
      path=near?[]:sim.findPath(me.x,me.y,g.x,g.y,me,6000)||[];
    }
    route.visible=g.act!=='dial'&&!(near&&(g.rhythm||g.low));
    dots.forEach((o,i)=>{
      const p=path[i+1];o.visible=!!p&&!near;
      if(o.visible){
        o.position.set(p[0],routeHeight(...p)+.08,p[1]);
        o.scale.setScalar(.65+.33*Math.cos(i*.7-clock*4.3));
      }
    });
    const base=floor(g.x,g.y);end.position.set(g.x,routeHeight(g.x,g.y)+.065,g.y);
    beacon.position.set(g.x,base+g.h*scale+.18+.08*Math.sin(clock*3),g.y);
    beacon.rotation.y=clock*1.8; beacon.visible=!near;
    const front=path[Math.min(4,path.length-1)];
    if (!near&&front){
      const a=Math.atan2(front[1]-me.y,front[0]-me.x);
      const delta=Math.atan2(Math.sin(a-view.yaw),Math.cos(a-view.yaw));
      if(Math.abs(delta)>.70){
        const angle=view.yaw+Math.sign(delta)*.18;
        return {x:me.x+Math.cos(angle)*2.5,y:me.y+Math.sin(angle)*2.5,h:1.3,turn:delta>0?'↷ ':'↶ '};
      }
      return {x:front[0],y:front[1],h:.48};
    }
    return g;
  }
  return {
    route:guide,hideRoute(){route.visible=false;},set,clear,chair,satchel,
    aidRoll(x,y,z,size=1){
      if(!roll)return;
      roll.visible=size>0;
      roll.position.set(x-props.position.x,y-.018,z-props.position.z);
      roll.rotation.set(0,.65,(size-1)*1.9);
      roll.scale.setScalar(size);
    },
    release(v){released=v;},lift(v){levitation=v;},taut(v){tension=v;},
    tap(who){ping?.start(who);},
    gate(values){if(gateState)Object.assign(gateState,values);},
    read(kind,data={}){
      graphic=kind?{kind,...data}:null;card.hidden=!graphic;
      if(graphic){
        card.className=kind==='care'&&!graphic.wind?'care-instrument':'';
        card.style.top=graphic.overhead?'5%':'26%';
        paint(ctx,graphic);
      }
    },
    update(dt){clock+=dt; updateProp();moveBag();},
    dispose(){clear();empty(route);engine.scene.remove(all);card.remove();}
  };
}

function paint(c,g){
  const mint='#84ebd2', amber='#ffc669', paper='#f9f6ee', grey='#a1b4c5', shade='#304357';
  const text=(s,x,y,size=15,color=paper,align='left')=>{
    c.font='700 '+size+'px "Malgun Gothic",sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);
  };
  const line=(x,y,a,b,color,w=2)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();};
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const v=g.value??0;
  c.clearRect(0,0,450,200);rect(0,0,450,200,'rgba(13,29,45,.96)');
  rect(0,0,5,200,mint);text(g.title||'관측 기록',20,28,17,mint);text(g.tag||'',430,28,14,amber,'right');
  line(18,42,432,42,shade,1);text(g.hint||'',21,182,15,paper);
  if(g.kind==='hatch'){
    const k=g.open||0,dx=314*Math.cos(1.55*k),dy=-66*Math.sin(1.55*k);
    const x=62+dx*v,y=128+dy*v;
    // 경첩을 축으로 한 옆모습. 바닥의 손잡이 위치와 실제 올라간 높이를 함께 보여 준다.
    line(30,128,414,128,shade,4);
    for(let i=0;i<18;i++){
      const t=i/18;
      line(62+314*t,126,62+dx*t,128+dy*t,'rgba(255,223,163,'+(.12+.54*k)+')',10);
    }
    line(62,128,62+dx,128+dy,grey,11);
    dot(62,128,12,paper);dot(62,128,6,shade);
    text('경첩',16,91,14,grey);
    const push=(x,y,color,pressed)=>{
      dot(x,y,6,color);
      line(x,y+33,x,y+8,color,pressed?5:2);
      line(x-9,y+19,x,y+8,color,3);line(x+9,y+19,x,y+8,color,3);
    };
    if(g.partner){
      const b=62+dx*.55,h=128+dy*.55;
      line(b,h,b-20,h-25,mint,2);
      dot(b,h,7,mint);text('도윤',b-19,h-31,14,mint,'center');
    }
    push(x,y,amber,g.press);
    text('겨울',x+12,y+30,14,amber);
  }else if(g.kind==='tow'){
    const {angle,sin,cos}=cartTilt(v);
    const target=g.target??.72,radius=g.tolerance??.1;
    const fit=Math.abs(v-target)<=radius+1e-8,high=!fit&&v>target;
    const warn='#ff9383',col=fit?mint:high?warn:amber;
    const axle=274,y=141,span=120,front=axle-span*cos,fy=y-span*sin;
    const floor=y+12,top=floor-span*cartTilt(target-radius).sin;
    // 옆에서 본 앞바퀴와 뒷바퀴. 윗단의 짐은 한계선 너머에서만 오른쪽으로 밀린다.
    line(22,floor+2,309,floor+2,grey,3);
    c.save();c.translate(axle,y);c.rotate(angle);
    rect(-span-6,-15,span+12,7,grey);
    rect(-span-6,-38,span+12,5,grey);
    rect(-span-2,-42,4,43,grey);rect(-2,-46,4,47,grey);
    rect(-3,-48,19,5,paper);
    rect(-92,-32,46,17,'#b79675');rect(-73,-32,7,17,'#e5c796');
    const load=-74+(high?clamp((v-target-radius)*94,0,17):0);
    rect(load,-58,55,20,high?warn:'#ba91a9');rect(load+21,-58,10,20,'#ecd3c2');
    c.restore();
    for(const [x,h,color] of [[front,fy,col],[axle,y,grey]]){
      dot(x,h,12,color);dot(x,h,8,shade);dot(x,h,3,paper);
    }
    const bag=fit?front-57:31;
    rect(bag,top,59,floor-top,amber);
    for(const side of [5,50])rect(bag+side,top,4,floor-top,'#986039');
    text('가방',bag+29,floor-7,14,'#152234','center');
    if(fit){
      line(front+8,top+11,front+40,top+11,mint,3);
      for(const dy of [-7,7])line(front+31,top+11+dy,front+40,top+11,mint,3);
    }else{
      for(let x=94;x<front-16;x+=8)line(x,top,x+4,top,amber,2);
      const tip=high?fy+13:fy-24;
      line(120,high?fy-15:fy-1,120,tip,col,3);
      for(const dx of [-6,6])line(120+dx,tip+(high?-7:7),120,tip,col,3);
    }
    // 2D 눈금과 판정이 같은 범위를 쓴다. 색을 구별하지 않아도 현재 위치가 보인다.
    const scale=v=>153-100*v,upper=scale(target+radius),lower=scale(target-radius);
    rect(328,53,11,100,shade);rect(328,53,11,upper-53,'#9c514b');
    rect(328,upper,11,lower-upper,mint);
    text('짐 쏠림',355,67,14,high?warn:grey);
    text('맞음',355,scale(target)+5,14,mint);
    text('낮음',355,141,14,!fit&&!high?amber:grey);
    line(317,scale(v),347,scale(v),'#0c1d2c',7);
    line(317,scale(v),347,scale(v),paper,3);
    dot(317,scale(v),4,col);
  }else if(g.kind==='brake'){
    // 위에서 본 두 앞바퀴. 실제 앞축이 돈 각도만큼 둘의 문턱 거리가 달라진다.
    const a=g.angle,dx=68*Math.cos(a),dy=68*Math.sin(a),mid=163-72*Math.sin(a);
    const y=85-7*v,bagX=163+g.side*57;
    const wrong=g.wrong&&g.open,ink=wrong?'#ff9484':g.fit&&g.open?mint:amber;
    line(22,117,293,117,grey,3);text('문턱',24,108,14,grey);
    line(mid-dx,y-dy,mid+dx,y+dy,paper,8);
    for(const sign of [-1,1]){
      const x=mid+sign*dx,h=y+sign*dy;
      rect(x-10,h-16,20,32,grey);rect(x-8,h-13,16,26,'#172633');
      for(const i of [-8,0,8])line(x-6,h+i,x+6,h+i,shade,3);
      line(x,h+17,x,115,wrong&&sign!==g.side?'#ff9484':paper,2);
      text(sign<0?'왼쪽':'오른쪽',sign<0?20:300,64,14,paper,sign<0?'left':'right');
    }
    rect(bagX-60,130,120,28,ink);rect(bagX-10,126,20,4,ink);
    for(const i of [-43,37])rect(bagX+i,130,6,28,shade);
    text('가방',bagX,150,15,'#152234','center');
    // 오른쪽 작은 옆모습은 높이만 알려 준다. 어느 쪽이 먼저 오는지는 앞축에서 읽는다.
    line(306,50,306,157,shade,2);
    line(322,131,429,131,grey,3);
    const h=111-39*v;
    dot(385,h,18,grey);dot(385,h,12,shade);dot(385,h,4,paper);
    rect(331,111,35,18,amber);
    if(g.open)line(371,121,405,121,mint,4);
    text(g.open?'들렸다':'기다려',373,153,15,g.open?mint:amber,'center');
  }else if(g.kind==='care'){
    const x=58+334*v;
    if(g.wind){
      const cover=Math.abs(v-.26)<=.088, air=cover?grey:mint;
      rect(40,57,369,14,grey);rect(113,57,64,14,'#112132');
      for(const f of [121,145,169]){
        line(f,52,f,cover?72:114,air,2);
        if(!cover){line(f-4,107,f,115,air);line(f+4,107,f,115,air);}
      }
      rect(x-60,75,120,14,cover?mint:amber);
      for(let i=0;i<6;i++)line(x-50+i*18,77,x-44+i*18,87,'#4b535b',2);
      for(let a=0;a<280;a+=4){
        const y=cover?127:127-14*Math.sin((a+38)*.058)*Math.exp(-a*.009);
        rect(88+a,y,4,151-y,'#3a7084');rect(88+a,y,4,3,air);
      }
      text('담요',300,146,13,paper);
    }else{
      rect(50,87,335,44,'#c98d70');dot(386,109,22,'#c98d70');
      rect(43,79,106,60,'#4c7883');rect(130,79,19,60,'#7497a1');
      const wound=58+334*.66,match=Math.abs(v-.66)<=(g.tolerance??.066)+1e-8;
      dot(wound,109,12,'#862e34');line(wound,55,wound,76,amber,3);
      line(wound,142,wound,158,amber,3);
      const edge=match?mint:paper;
      rect(x-42,76,84,66,edge);rect(x-39,79,78,60,'#ede7dcce');
      for(let i=0;i<10;i++)line(x-37,82+6*i,x+37,82+6*i,'#9a958a66',1);
      for(let i=0;i<12;i++)line(x-33+6*i,82,x-33+6*i,136,'#9a958a66',1);
      line(x-9,109,x+9,109,'#0b514d',3);line(x,100,x,118,'#0b514d',3);
      text('‹',x-51,116,24,edge,'center');text('›',x+51,116,24,edge,'center');
    }
  } else if(g.kind==='glass'){
    const eye=120+v*210;
    line(50,102,400,102,grey,3);text('유리',18,107,12,grey);
    for(const x of [120,eye]){
      const z=(225+x)*.5; line(x,146,z,102,mint);line(z,102,225,58,grey);
      dot(z,102,4,amber);dot(x,146,4,mint);
    }
    line(225,58,225,146,shade);dot(225,58,6,grey); if(v>.9) dot(225,146,6,amber);
  } else if(g.kind==='wave'){
    for(let row=0;row<2;row++){
      const off=row?(v*24-18)*12:0;
      for(let i=0;i<346;i+=3){
        const t=i/19.2, peak=Math.exp(-((t-6.4)**2)*3)*20+Math.exp(-((t-10)**2)*.5)*12;
        const h=3+Math.abs(Math.sin(i*3.7))*(5+peak);
        if(i+off>=0&&i+off<358)line(68+i+off,75+row*56-h,68+i+off,75+row*56+h,row?amber:mint,1.6);
      }
      text(row?'두 번':'한 번',16,80+row*56,13,grey);
      const p=68+(row?11.8:7.1)*19.2+off;line(p,53+row*56,p,99+row*56,paper,2);
    }
  } else if(g.kind==='beam'){
    const x=225+300*Math.tan((v-.63)*1.68);
    rect(185,57,80,10,amber);line(225,146,clamp(x,14,436),68,mint,4);dot(225,146,5,paper);
    if(Math.abs(x-225)<40)line(x,68,238,146,amber,3);
    text('램프',252,151,13,grey);
  } else if(g.kind==='slope'){
    line(26,141,422,83,grey,3);line(225,62,225,144,paper,4);
    text('카페칸',27,70,15);text('5호차',422,70,15,paper,'right');
    for(const [x,r,color] of [[169-88*v,13,amber],[396-90*v,9,mint]]) dot(x,144-x*.146-r,r,color);
  } else if(g.kind==='bars'){
    const vals=g.values;
    vals.forEach((value,i)=>{
      const w=356/vals.length,x=52+w*i;
      rect(x,67,w-14,61,shade);
      const h=61*clamp(value/(g.max||1),0,1);
      rect(x,128-h,w-14,h,i===1?amber:mint);
      text(g.labels[i],x+(w-14)/2,150,14,paper,'center');
    });
  } else if(g.kind==='list'){
    g.rows.forEach((s,i)=>{
      rect(22,54+i*27,406,24,g.active===i?shade:'#1b3044');
      text(s,32,71+i*27,14,i===g.active?amber:paper);
    });
  } else {
    const pos=33+v*384;
    line(33,115,417,115,shade,9);
    for(let i=0;i<21;i++) line(33+i*19.2,96,33+i*19.2,i%5===0?109:103,grey,1.8);
    if(g.zone) rect(33+384*g.zone[0],109,384*(g.zone[1]-g.zone[0]),12,mint);
    dot(pos,115,8,amber);
    text(g.read||'',225,78,21,paper,'center');text(g.left||'',32,147,13,grey);text(g.right||'',418,147,13,grey,'right');
  }
}
