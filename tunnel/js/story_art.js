// 이야기 모드에서만 만드는 소품과 측정창. 카메라, 조명, 길찾기는 원래 월드를 공유한다.
import { m, clamp } from './const.js';

export function createFieldArt(engine,sim,view) {
  const T=engine.THREE;
  const nil=()=>{};
  if(!T||!engine.scene||typeof document==='undefined') return {set:nil,read:nil,clear:nil,dispose:nil,update:nil,hideRoute:nil,route:g=>g};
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
    for(const o of parent.children){o.geometry?.dispose();o.material?.dispose();}
    parent.clear();
  }
  let gateState=null;
  function clear() { empty(props); updateProp=nil; graphic=null;gateState=null;card.hidden=true; }
  function set(kind,x,z) {
    empty(props); updateProp=nil;gateState=null;
    props.position.set(x,floor(x,z)+.018,z);
    if(kind==='glass'){
      box(.035,1.52,2.35,0x9cdadd,0,.76,0,true,.17);
      for (const i of [-1,1]) box(.045,1.55,.065,0x747989,0,.775,i*1.15);
      for(let i=-4;i<=4;i++) box(.05,.035,.018,0xb0eee6,.012,.38,i*.25,true);
      const dot=orb(.062,0xffcd5c,.035,.42,0,true);
      box(.65,.29,.56,0x453344,1.35,.15,.16);
      orb(.072,0xffd565,1.33,.12,-.16,true);
      updateProp=()=>{dot.position.z=clamp((sim.me.y-z-.16)*.5,-1.08,1.08); dot.scale.setScalar(.87+.12*Math.sin(6*clock));};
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
      box(.62,.44,.54,0xb48860,-.18,.5,0);
      box(.72,.23,.61,0x654263,.15,1.12,0);
      // 객차 끝문이 원점이다. 카트가 움직여도 유리와 걸쇠의 위치는 바뀌지 않는다.
      const trolley=props.children.map(o=>[o,o.position.x,o.position.z]);
      const state=gateState={slot:0,open:0,tag:0,aside:0,roll:0};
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
      const ball=orb(.17,0xe18137,-.56,.17,.32);
      const bottle=mesh(props,new T.CylinderGeometry(.09,.09,.36,10),0xadd9e8,1.42,.1,-.59);
      bottle.rotation.x=Math.PI/2;
      updateProp=()=>{
        const v=graphic?.kind==='slope'?graphic.value:0;
        const {open,slot,aside,roll}=state;
        for(const [o,ox,oz] of trolley){
          o.position.x=ox+1.92-roll*(1-open)*1.13;
          o.position.z=oz-aside*.82;
        }
        for(const [o,oz] of leaf){o.visible=open<.99;o.position.z=oz+open*.985;}
        low.position.y=1.15-slot*.47;rim.position.y=.948-slot*.47;latch.position.y=1.28-slot*.47;
        tag.visible=ribbon.visible=state.tag>.01;
        tag.position.x=-.09-.185*state.tag;tag.scale.y=ribbon.scale.x=state.tag;
        tag.rotation.x=-.14+.05*Math.sin(clock*2.6);
        ball.visible=bottle.visible=graphic?.kind==='slope';
        ball.position.x=-.56-v*.95; bottle.position.x=1.42-v*.68;
        ball.position.y=.17+(graphic?.shot?Math.sin(v*Math.PI)*1.55:0);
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
  function guide(g,dt,near){
    const me=sim.me, eye=engine.heightAt(me.x,me.y);
    if(lastGoal!==g.id || clock>=stepAt){
      lastGoal=g.id; stepAt=clock+.29;
      path=near?[]:sim.findPath(me.x,me.y,g.x,g.y,me,6000)||[];
    }
    route.visible=g.act!=='dial';
    dots.forEach((o,i)=>{
      const p=path[i+1];o.visible=!!p&&!near;
      if(o.visible){
        o.position.set(p[0],floor(...p)+.08,p[1]);
        o.scale.setScalar(.65+.33*Math.cos(i*.7-clock*4.3));
      }
    });
    const base=floor(g.x,g.y);end.position.set(g.x,base+.065,g.y);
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
    route:guide,hideRoute(){route.visible=false;},set,clear,
    gate(values){if(gateState)Object.assign(gateState,values);},
    read(kind,data={}){graphic=kind?{kind,...data}:null;card.hidden=!graphic;if(graphic) paint(ctx,graphic);},
    update(dt){clock+=dt; updateProp();},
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
  if(g.kind==='glass'){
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
