import { m, EYE } from './const.js';
import { exitDepth } from './flood.js';

// 같은 휴대폰에 재통화 결과와 사고 전에 찍어 둔 객차 대피도를 차례로 보여 준다.
function paint(c,state){
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(s,x,y,size,color='#f4fbff')=>{
    c.font='bold '+size+'px "Malgun Gothic", sans-serif';
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);
  };
  const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  if(state==='plan'){
    c.save();c.translate(360,0);c.rotate(Math.PI/2);
    fill(0,0,720,360,'#064b46');
    const white='#f0ffff',yellow='#ffdf50';
    for(const x of [24,318]){
      fill(x,19,278,154,white);
      text(x===24?'4호차':'5호차',x+139,71,66,'#063031');
    }
    fill(158,122,387,22,'#057464');fill(523,122,22,56,'#057464');
    dot(158,132,27,'#f76927');dot(158,132,12,white);
    text('매점',155,244,57);text('옆문',407,245,58);
    fill(523,173,22,79,yellow);fill(523,230,63,22,yellow);
    c.fillStyle=yellow;c.beginPath();c.moveTo(580,204);c.lineTo(619,241);c.lineTo(580,278);c.fill();
    for(const x of [631,688])fill(x,112,13,200,yellow);
    for(let y=126;y<307;y+=39)fill(633,y,65,12,yellow);
    text('↑',666,61,78,yellow);
    c.restore();return;
  }
  const fail=state==='failed',calling=state==='calling';
  fill(0,0,360,720,'#112234');
  for(let i=0;i<4;i++)fill(33+i*24,88-15*i,16,17+15*i,'#8497ac');
  text('×',155,72,68,'#ff897c');
  text('119',180,213,158);
  text(fail?'연결 실패':calling?'연결 중':'긴급 통화',180,356,63,fail?'#ff897c':'#dfedfe');
  if(!fail){
    dot(180,550,89,calling?'#d9892f':'#18ba79');
    if(calling)text('…',180,535,146);
    else{
      c.strokeStyle='#f4fbff';c.lineWidth=17;
      c.beginPath();c.arc(180,550,47,-.87,4.84);c.stroke();
      c.fillStyle='#f4fbff';c.beginPath();c.moveTo(196,490);c.lineTo(236,526);c.lineTo(188,541);c.fill();
    }
  }else text('×',180,538,178,'#ff897c');
}

function props({engine}){
  const T=engine.THREE,parent=engine.scene?.getObjectByName('T30 · 야간 점검');
  if(!T||!parent||typeof document==='undefined')return;
  const root=new T.Group(),phone=new T.Group(),cup=new T.Group();
  parent.add(root);root.add(phone,cup);
  phone.name='리안의 긴급 통화';cup.name='발판에 밀려온 종이컵';
  function add(group,geometry,color,y=0,z=0){
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,toneMapped:false}));
    mesh.position.set(0,y,z);group.add(mesh);return mesh;
  }
  add(cup,new T.CylinderGeometry(.063,.046,.153,20),0xeacb9d);
  add(cup,new T.CylinderGeometry(.065,.062,.043,20),0xb44231,.034);
  add(cup,new T.CylinderGeometry(.069,.069,.016,20),0xfff9df,.081);
  const canvas=document.createElement('canvas');canvas.width=360;canvas.height=720;
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  add(phone,new T.BoxGeometry(.145,.275,.019),0x283f4a);
  add(phone,new T.BoxGeometry(.140,.270,.007),0x040811,0,.011);
  const glass=add(phone,new T.PlaneGeometry(.128,.256),0xffffff,0,.015);
  glass.material.map=texture;
  const dispose=()=>{
    parent.removeEventListener('removed',dispose);
    parent.remove(root);texture.dispose();
    root.traverse(o=>{o.material?.dispose();o.geometry?.dispose();});
  };
  parent.addEventListener('removed',dispose);
  return {
    dispose,
    display(state){paint(canvas.getContext('2d'),state);texture.needsUpdate=true;phone.userData.status=state;},
    move(x,y,z,angle,scale){
      const floor=engine.heightAt(51.29,17.70);
      phone.position.set(x,y+floor,z);
      phone.lookAt(51.29,floor+m(EYE-.35),17.70);
      phone.rotateY(-1.92*Math.sin(angle*2));
      phone.rotateZ(angle);phone.scale.setScalar(scale);
    },
    drift(k,f){
      const level=m(exitDepth(f.visibleLevel??f.level));
      cup.position.set(52.27-.745*k,level+.014,18.73-.54*k);
      cup.rotation.z=.32+.56*Math.sin(Math.PI*k*1.4);
      cup.rotation.x=.17+.53*k;
    }
  };
}

export function* cafePhone(t,reach){
  const {me,pal,S,api,view,say,shift,animate,snd}=t;
  const art=props(t),ease=v=>v*v*(3-2*v);
  const a=view.yaw,b=view.pitch;
  const grip=pal.counterHand={kind:'aid',w:0,fx:-.04,fy:.8,fz:.37,roll:2.5,curl:.24};
  const hold=(v,turn=0)=>{
    const x=51.39-.13*v,y=.86+.484*v,z=18.45-.39*v;
    Object.assign(grip,{x:x+.073-.02*turn,y:y-.074+.039*turn,z:z+.008,w:v});
    art?.move(x,y,z,Math.PI*.5*turn,Math.min(1,v*4));
  };
  const frame=k=>{
    const yaw=a+(1.654-a)*k;
    shift(me,51.29,17.70,yaw);me.stance='stand';me.jumpH=0;
    view.yaw=yaw;view.pitch=b+(-.512-b)*k;
    shift(pal,51.39+.077*k,18.73-.11*k,-2.62+.52*k);
  };
  pal.lookId=0;snd('cloth');art?.display('ready');art?.drift(0,S.flood);
  yield* animate(.57,v=>{frame(ease(v));hold(ease(v));});
  yield* say(1,'내 쪽에선 신고가 안 돼. 겨울아, 거기서 다시 걸어 봐.');
  const help=api.touch?'사용을 눌러 119에 다시 걸어 봐.':'E로 119에 다시 걸어 봐.';
  yield* reach([51.26,18.06,1],'119에 다시 걸기',[help],{
    r:.9,place:'리안의 휴대폰',reason:'민서가 다쳤다',atHint:help,tick(){frame(1);}
  });
  const tap=me.doorHelp={kind:'aid',w:0,fx:-.43,fy:.2,fz:.85,curl:.06};
  const touch=k=>Object.assign(tap,{x:51.45-.146*k,y:1.12+.16*k,z:17.77+.163*k,w:k});
  yield* animate(.29,v=>touch(ease(v)));
  snd('mtick');art?.display('calling');
  yield* animate(.45,v=>touch(1-ease(v)));
  me.doorHelp=null;art?.display('failed');snd('mtick');
  yield* say(0,'여기도 안 돼. 구조대가 우리가 어딨는지 알까?');
  snd('cloth');
  let pictured=false;
  yield* animate(.54,v=>{
    if(v>=.45&&!pictured){art?.display('plan');pictured=true;}
    hold(1-.23*Math.sin(Math.PI*v),ease(v));
  });
  yield* say(1,'아까 찍은 대피도야. 5호차 끝 옆문 밖에 사다리가 있어. 지상에서 신고하자.');
  // 실시간 수위와 남은 시간을 건드리지 않고 발판에 걸린 컵으로 물살을 드러낸다.
  snd('drip');
  yield* animate(1.4,v=>{
    const k=ease(Math.min(1,v*1.75));
    hold(1-k,1);
    art?.drift(ease(v),S.flood);
    shift(me,51.29+.45*k,17.70,1.654+.1*k);
    view.yaw=me.dir;view.pitch=-.512-.647*k;
  });
  pal.counterHand=null;pal.lookId=13;
  yield* say(0,'저 컵 좀 봐. 여기서 기다리면 민서 앉은 데까지 잠기겠어.');
  yield* animate(.53,v=>{
    const k=ease(v);
    shift(me,51.74-.45*k,17.70,1.754-.1*k);
    view.yaw=me.dir;view.pitch=-1.159+.647*k;
    shift(pal,51.467-.077*k,18.62+.11*k,-2.1-.52*k);
  });
  art?.dispose();
}
