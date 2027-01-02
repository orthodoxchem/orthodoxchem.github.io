// VRM 정규화 공간의 현장 이동과 손동작. 입력 높이와 속력은 m, 보행 누적 거리는 맵 단위.
import { THREE } from './lib.js';
import { M, clamp, lerp, smooth } from './const.js';
import { BI, newPose, poseIdentity, poseMix, aimBone, setWorldRot, rotX, rotY, rotZ, worldRot } from './charanim.js';

const sides=['left','right'], tau=2*Math.PI;
const prone=newPose(), joint=new Float32Array(3), rot=new Float32Array(4);
const hand=new THREE.Quaternion(), foot=new THREE.Vector3(), turn=new THREE.Quaternion();
const toeHeights=new WeakMap();
const toePitch=1.38;
// 신발 종류마다 길이와 밑창 모양이 다르다. 최초 포복 때만 각 모델의 발끝 접촉 높이를 찾는다.
function toeHeight(md){
  if(toeHeights.has(md))return toeHeights.get(md);
  const y=md.restPos[BI.leftFoot*3+1],z=md.restPos[BI.leftFoot*3+2];
  let h=0;
  for(const i of md.meshIdx){
    const mesh=md.list[i],p=mesh.geometry?.attributes.position;
    if(!p)continue;
    for(let j=0;j<p.count;j++){
      foot.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld);
      if(foot.y>y+.018)continue;
      h=Math.max(h,(foot.z-z)*Math.sin(toePitch)+(y-foot.y)*Math.cos(toePitch));
    }
  }
  h=clamp(h,.135,.265);toeHeights.set(md,h);return h;
}

export function createMotion(P,jointPos,ikArm,handQuat,curl) {
  function state(c,e,dt,distance,back){
    const low=e.stance==='crawl'&&!e.down&&!e.pose;
    const speed=1-Math.exp(-dt*12);
    if(!low&&e.stance!=='sit')c.switchLow=false;
    else if((low&&c.wSit>.45)||(!low&&c.crawl>.45))c.switchLow=true;
    c.crawl=c.switchLow?clamp(c.crawl+(low?1:-1)*dt*2.75,0,1):c.crawl+((low?1:0)-c.crawl)*speed;
    if(c.crawl<.001)c.crawl=0;else if(c.crawl>.999)c.crawl=1;
    if(c.crawl===0||c.crawl===1)c.switchLow=false;
    c.stroke=(c.stroke+back*distance/(.58*M)+1)%1;
    // 양쪽 화면이 같은 걸음 거리를 사용한다. 한 주기 0.96칸은 두 걸음 72cm다.
    c.duckPhase=((e.walk||0)/.96)%1;
    c.duck=e.stance==='sit'&&!e.down&&!e.pose&&!(e.root>0)?smooth(.037,.89,c.sp):0;
    const speedNow=Math.hypot(e.vx,e.vy);
    if(speedNow>.015){
      const yaw=!c.me&&Number.isFinite(c.yaw)?c.yaw:Math.PI/2-e.dir;
      c.duckForward=(e.vx*Math.sin(yaw)+e.vy*Math.cos(yaw))/speedNow;
      c.duckSide=(e.vx*Math.cos(yaw)-e.vy*Math.sin(yaw))/speedNow;
    }
    c.sprint+=((e.sprint&&!low?1:0)-c.sprint)*speed;
  }

  // 발목의 목표 위치와 각 학생의 다리 길이로 두 관절을 푼다. 무릎은 앞·바깥으로 접는다.
  function placeAnkle(q,md,u,l,dx,dy,dz,pole,w){
    const a=md.boneLen[u],b=md.boneLen[l],dist=Math.max(.0001,Math.hypot(dx,dy,dz));
    const ex=dx/dist,ey=dy/dist,ez=dz/dist;
    const along=(a*a-b*b+dist*dist)/(2*dist),bend=Math.sqrt(Math.max(0,a*a-along*along));
    const dot=ex*pole+ez,px=pole-ex*dot,py=-ey*dot,pz=1-ez*dot;
    const reach=bend/Math.max(.0001,Math.hypot(px,py,pz));
    const x=ex*along+px*reach,y=ey*along+py*reach,z=ez*along+pz*reach;
    aimBone(q,u,md.restDir.subarray(u*3),x,y,z,w);
    aimBone(q,l,md.restDir.subarray(l*3),dx-x,dy-y,dz-z,w);
  }

  // 진행 방향을 몸 기준으로 바꿔 뒷걸음과 옆걸음을 구분한다. 발마다 별도의 보행선을 유지한다.
  function gait(c,dt){
    const w=c.wMove*(1-c.wSit)*(1-c.crawl);
    if(!c.doorStep||w<.8)c.doorFeet=null;
    if(!(w>.001)){
      if(c.wSit>.01||c.crawl>.01||c.wHover>.01)return;
      const md=c.model;
      let floor=-Infinity;
      for(const f of [BI.leftFoot,BI.rightFoot]){
        floor=Math.max(floor,md.restPos[f*3+1]-jointPos(P,md,f,joint)[1]);
      }
      P.hips[1]+=floor/md.hipsHeight;
      return;
    }
    const step=1-Math.exp(-dt*15),forward=c.duckForward??1,sideways=c.duckSide??0;
    const fw=c.walkZ=lerp(c.walkZ??forward,forward,step);
    const sideway=c.walkX=lerp(c.walkX??sideways,sideways,step);
    const md=c.model,k=1/c.mscale,H=md.hipsHeight,q=P.q,t=c.phase;
    const run=c.wRun,lateral=Math.abs(sideway),contact=lerp(.45,.326,run);
    const balance=Math.sin(t*tau),motion=Math.cos(t*tau)*fw;
    setWorldRot(q,BI.hips,0,0,0,1,w);
    rotY(q,BI.hips,-.033*motion*w);
    rotY(q,BI.chest,.079*motion*w);rotY(q,BI.neck,-.032*motion*w);
    P.hips[0]=lerp(P.hips[0],.010*balance*k/H,w);
    P.hips[1]=lerp(P.hips[1],1-(.053+.023*Math.cos(t*tau*2)+run*.013)*k/H,w);
    P.hips[2]=lerp(P.hips[2],0,w);
    let floor=-Infinity;
    for(const side of sides){
      const sign=side==='left'?1:-1,phase=(t+(sign>0?0:.5))%1;
      const swing=clamp((phase-contact)/(1-contact),0,1);
      const arc=Math.sin(Math.PI*swing)**2,lift=arc*(.078+.114*run);
      const travel=c.stride*(phase<contact?contact/2-phase:contact*(smooth(0,1,swing)-.5));
      const u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
      jointPos(P,md,u,joint);
      let dx=(sign*(.083+.084*lateral)+sideway*travel*.246)*k-joint[0],dz=fw*travel*k-joint[2];
      const dy=md.restPos[f*3+1]+lift*k-joint[1];
      // 좁은 유리문 앞에서 방향을 바꿀 때, 디딘 발은 발을 들 때까지 그 바닥에 남긴다.
      if(c.doorStep&&w>=.8){
        const feet=c.doorFeet??={},anchor=feet[side],p=c.inst.root.position;
        const a=Math.cos(c.yaw),b=Math.sin(c.yaw),s=c.scale;
        if(phase>=contact){
          if(anchor&&swing<.3){
            const ease=1-smooth(0,.3,swing);
            dx+=(anchor.dx||0)*ease;dz+=(anchor.dz||0)*ease;
          }else feet[side]=null;
        }else if(!anchor){
          const x=dx+joint[0],z=dz+joint[2];
          feet[side]={x:p.x+s*(a*x+b*z),z:p.z+s*(a*z-b*x)};
        }else{
          const x=(anchor.x-p.x)/s,z=(anchor.z-p.z)/s;
          anchor.dx=clamp(a*x-b*z-joint[0]-dx,-.18*k,.18*k);
          anchor.dz=clamp(b*x+a*z-joint[2]-dz,-.18*k,.18*k);
          dx+=anchor.dx;dz+=anchor.dz;
        }
      }
      placeAnkle(q,md,u,l,dx,dy,dz,sign*.055,w);
      const pitch=.5*(.23+.34*run)*arc*(1-swing);
      setWorldRot(q,f,Math.sin(pitch),0,0,Math.cos(pitch),w);
      floor=Math.max(floor,md.restPos[f*3+1]-jointPos(P,md,f,joint)[1]);
      // 반대발과 함께 앞으로 내밀되, 손목은 팔뚝의 연장선에 둔다.
      const arm=BI[side+'UpperArm'],elbow=BI[side+'LowerArm'];
      const upper=-.092-.14*run-((.31+.23*run)*motion+.091*sideway*balance)*sign;
      const fore=upper+.322+.80*run;
      aimBone(q,arm,md.restDir.subarray(arm*3),sign*(.159+.042*lateral)+.043*sideway*balance,-Math.cos(upper),Math.sin(upper),w);
      aimBone(q,elbow,md.restDir.subarray(elbow*3),sign*.018,-Math.cos(fore),Math.sin(fore),w);
      handQuat(hand,sign<0,-sign*.012,-Math.cos(fore),Math.sin(fore),-sign,0,.035);
      setWorldRot(q,BI[side+'Hand'],hand.x,hand.y,hand.z,hand.w,w);
      curl(q,side,.16*w,.168*w,.11*w,.17*w);
    }
    P.hips[1]+=Math.max(floor*(1-run*w),floor)*(1-c.wSit)*(1-c.crawl)/H;
  }

  // C 자세에서 양발을 번갈아 딛는다. 정지 자세에서 일어서는 대신 골반만 조금 높인다.
  // 캐릭터마다 다른 허벅지·정강이 길이와 밑창 높이를 써서 무릎 위치를 역산한다.
  function duckWalk(c){
    const w=c.duck*smooth(.17,.72,c.wSit);
    if(!(w>.001))return;
    const md=c.model,k=1/c.mscale,q=P.q,t=c.duckPhase;
    const fw=c.duckForward??1,sideways=c.duckSide??0;
    const balance=Math.sin(t*tau),motion=Math.cos(t*tau);
    const lateral=Math.abs(sideways);
    setWorldRot(q,BI.hips,0,0,0,1,w);
    P.hips[0]=lerp(P.hips[0],.037*balance*k/md.hipsHeight,w);
    P.hips[2]=lerp(P.hips[2],-.111*k/md.hipsHeight,w);
    const height=(.411+.029*balance*balance)*k;
    P.hips[1]+=(height-jointPos(P,md,BI.leftUpperLeg,joint)[1])*w/md.hipsHeight;
    rotX(q,BI.spine,.124*w);rotX(q,BI.head,-.105*w);
    rotZ(q,BI.chest,-.084*balance*w);rotZ(q,BI.head,.057*balance*w);
    rotY(q,BI.chest,-.105*motion*w);
    for(const side of sides){
      const sign=side==='left'?1:-1,phase=(t+(sign>0?0:.5))%1;
      const swing=clamp((phase-.54)/.46,0,1);
      const lift=.073*Math.sin(Math.PI*swing)**2;
      const travel=.72*(phase<.54?.27-phase:.54*smooth(0,1,swing)-.27);
      const u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
      jointPos(P,md,u,joint);
      const dx=(sign*(.128+.042*lateral)+sideways*travel*.58)*k-joint[0];
      const dy=md.restPos[f*3+1]+lift*k-joint[1],dz=fw*travel*k-joint[2];
      placeAnkle(q,md,u,l,dx,dy,dz,sign*(.215+.14*lateral),w);
      const toe=sign*(.091+.022*lateral);
      setWorldRot(q,f,0,Math.sin(toe),0,Math.cos(toe),w);
      const arm=BI[side+'UpperArm'],elbow=BI[side+'LowerArm'];
      const counter=sign*motion;
      aimBone(q,arm,md.restDir.subarray(arm*3),sign*(.31+.13*lateral),-.76,.39-.34*counter,w);
      aimBone(q,elbow,md.restDir.subarray(elbow*3),-sign*.267,.16-.172*counter,.883,w);
    }
    // 서기·정지와 섞는 중간 프레임도 낮은 쪽 발의 밑창이 땅을 통과하지 않는다.
    let floor=0;
    for(const side of sides){
      const f=BI[side+'Foot'];
      floor=Math.max(floor,md.restPos[f*3+1]-jointPos(P,md,f,joint)[1]);
    }
    P.hips[1]+=floor/md.hipsHeight;
  }

  function crawl(c){
    const md=c.model,k=1/c.mscale,H=md.hipsHeight,q=prone.q,t=c.stroke;
    const effort=c.wMove,roll=Math.sin(t*tau)*effort;
    poseIdentity(prone);
    prone.hips[0]=.026*roll*k/H;
    prone.hips[1]=(.174+.009*roll*roll)*k/H;
    prone.hips[2]=-.31*k/H;
    rotX(q,BI.hips,1.59);rotY(q,BI.hips,.108*roll);
    rotX(q,BI.spine,-.168);rotX(q,BI.chest,-.156);
    rotZ(q,BI.chest,.08*roll);
    rotX(q,BI.neck,-.492);rotX(q,BI.head,-.486);
    rotY(q,BI.head,-.10*roll);
    // 한쪽 손바닥과 반대쪽 무릎이 몸을 지지한다. 뒤로 미는 구간은 실제 이동 거리와 맞춘다.
    for(const side of sides){
      const s=side==='left'?1:-1;
      const ph=(t+(s>0?0:.5))%1,ret=clamp((ph-.53)/.47,0,1);
      const pull=ph<=.53?1-ph/.53:smooth(0,1,ret);
      const lift=Math.sin(ret*Math.PI)*effort;
      const leg=(ph+.5)%1,step=clamp((leg-.53)/.47,0,1);
      const tuck=leg<=.53?1-leg/.53:smooth(0,1,step);
      const kneeLift=Math.sin(step*Math.PI)*effort;
      const u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
      jointPos(prone,md,u,joint);
      const y=(.077+.055*kneeLift)*k,dy=y-joint[1];
      const dx=md.boneLen[u]*s*(.18+.52*lerp(.18,tuck,effort));
      const dz=-Math.sqrt(Math.max(.001,md.boneLen[u]**2-dx*dx-dy*dy));
      aimBone(q,u,md.restDir.subarray(u*3),dx,dy,dz);
      const ay=toeHeight(md)+.025*kneeLift*k-y;
      const ax=-dx*.62;
      aimBone(q,l,md.restDir.subarray(l*3),ax,ay,-Math.sqrt(Math.max(.001,md.boneLen[l]**2-ax*ax-ay*ay)));
      setWorldRot(q,f,Math.sin(toePitch*.5),0,0,Math.cos(toePitch*.5));
      const wrist=BI[side+'Hand'],shoulder=BI[side+'UpperArm'];
      jointPos(prone,md,shoulder,joint);
      const reach=lerp(.19,.295*pull-.009,effort)+(c.me?.07:0);
      ikArm(prone,md,side,s*(.201+.055*lift)*k,(.031+.074*lift)*k,joint[2]+reach*k,s*.60,-.87,-.74,1);
      handQuat(hand,s<0,-s*.14,-.035+.23*lift,1,0,-1,0);
      setWorldRot(q,wrist,hand.x,hand.y,hand.z,hand.w);
      curl(q,side,.036+.13*lift,.048,.029,.16);
    }
    poseMix(P,prone,c.crawl);
    if(c.switchLow){
      // 포복과 앉기를 바로 잇는다. 무릎을 먼저 땅에 대고 허리를 세우는 동안 발을 뒤로 접는다.
      // 두 자세의 회전만 섞으면 허벅지가 수직이 되는 순간 발이 바닥 아래로 한 다리 길이만큼 내려간다.
      const v=c.crawl;
      for(const side of sides){
        const u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
        const s=side==='left'?1:-1;
        const start=Math.acos(clamp((.305*k-md.restPos[f*3+1]-md.boneLen[l]*.85)/md.boneLen[u],-.9,.9));
        const angle=lerp(start,-1.30,v);
        const outward=s*lerp(.13,.28,v);
        aimBone(P.q,u,md.restDir.subarray(u*3),outward,-Math.cos(angle),Math.sin(angle));
        const knee=jointPos(P,md,l,joint)[1];
        P.hips[1]+=Math.max(0,.077*k-knee)/H;
      }
      for(const side of sides){
        const l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
        const s=side==='left'?1:-1;
        const pitch=toePitch*v;
        const height=toeHeight(md)*Math.sin(pitch)+md.restPos[f*3+1]*Math.cos(pitch)*(1-v);
        const dy=height-jointPos(P,md,l,joint)[1],dx=-s*.065*k*v;
        aimBone(P.q,l,md.restDir.subarray(l*3),dx,dy,-Math.sqrt(Math.max(.001,md.boneLen[l]**2-dy*dy-dx*dx)));
        setWorldRot(P.q,f,Math.sin(pitch*.5),0,0,Math.cos(pitch*.5));
      }
    }
    // 서기 ↔ 포복 사이의 보간 자세도 조준한 발끝이 바닥을 통과하지 않게 한다.
    if(c.crawl<1){
      let delta=0;
      for(const side of sides){
        const f=BI[side+'Foot'];
        worldRot(P.q,f,rot);
        turn.fromArray(rot);
        jointPos(P,md,f,joint);
        const h=md.restPos[f*3+1];
        foot.set(0,-h,.94*toeHeight(md)).applyQuaternion(turn);
        delta=Math.max(delta,-joint[1]-foot.y);
      }
      P.hips[1]+=delta/H;
    }
  }

  function body(c,e){
    const md=c.model,q=P.q;
    const air=smooth(.002,.21,e.jumpH||0);
    const land=Math.sin(Math.PI*clamp((e.landT||0)/.22,0,1));
    if(c.wRun>.01&&c.wMove>.1){
      const w=c.wRun*c.wMove*(1-c.wSit)*(1-c.crawl);
      rotX(q,BI.spine,.088*w);rotX(q,BI.neck,-.064*w);
      rotY(q,BI.chest,.026*Math.sin(c.phase*tau)*w);
    }
    if(air>.001||land>.001){
      const rise=clamp((e.jumpV||0)/2.9,-1,1);
      for(const side of sides){
        const s=side==='left'?1:-1,u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
        const lead=s*(.77+.23*rise);
        if(air>.001){
          const knee=.62+.35*lead+.14*rise;
          aimBone(q,u,md.restDir.subarray(u*3),s*.045,-Math.cos(knee),Math.sin(knee),air);
          aimBone(q,l,md.restDir.subarray(l*3),s*.014,-.91,-.64+.16*lead,air);
          const toe=.12+.17*rise;
          setWorldRot(q,f,Math.sin(toe),0,0,Math.cos(toe),air);
          const arm=BI[side+'UpperArm'],elbow=BI[side+'LowerArm'];
          aimBone(q,arm,md.restDir.subarray(arm*3),s*.56,-.72,-.72*lead,air);
          aimBone(q,elbow,md.restDir.subarray(elbow*3),-s*.22,.22-.58*lead,.91,air);
        }
        if(land>.001){
          const depth=.085*land/c.mscale;
          const thigh=md.boneLen[u],calf=md.boneLen[l],h=thigh+calf-depth;
          const down=(h*h+thigh*thigh-calf*calf)/(2*h);
          const forward=Math.sqrt(Math.max(0,thigh*thigh-down*down));
          const w=smooth(0,.42,land);
          aimBone(q,u,md.restDir.subarray(u*3),s*.014,-down,forward,w);
          aimBone(q,l,md.restDir.subarray(l*3),-s*.014,down-h,-forward,w);
          setWorldRot(q,f,0,0,0,1,w);
        }
      }
      if(land>.001){
        let delta=-Infinity;
        for(const side of sides){
          const f=BI[side+'Foot'];jointPos(P,md,f,joint);
          delta=Math.max(delta,md.restPos[f*3+1]-joint[1]);
        }
        P.hips[1]+=delta*smooth(0,.42,land)/md.hipsHeight;
      }
      rotX(q,BI.spine,.11*air+.24*land);rotX(q,BI.neck,-.12*land);
    }
    if(c.duck&&!c.crawl&&!air&&!land)duckWalk(c);
    if(c.crawl)crawl(c);
  }

  function signal(c,e,fp,cy=0,cz=0,p=0){
    const kind=e.gesture,t=e.gestureT||0;
    if(!t||!kind)return;
    const wave=kind==='wave',point=kind==='point',reach=kind==='reach';
    if(!wave&&!point&&!reach)return;
    const span=wave?1.60:point?1.35:.65,a=clamp(1-t/span,0,1);
    const w=smooth(0,.22,a)*(1-smooth(.74,1,a));
    if(!w)return;
    const md=c.model,q=P.q,k=1/c.mscale,swing=Math.sin(a*tau*3);
    jointPos(P,md,BI.leftUpperArm,joint);
    let x,y,z;
    if(wave){
      x=fp?.195+.069*swing:.27+.085*swing;
      y=fp?-.064+.019* Math.cos(a*tau*3):.283;
      z=fp?.315:.135;
      handQuat(hand,false,.49*swing,1,.02,0,0,1);
    }else if(point){
      x=fp?.145:.115;y=fp?-.074:.054;z=fp?.47:.53;
      handQuat(hand,false,-.12,.06,1,0,-1,0);
      for(const f of ['Middle','Ring','Little']){
        rotZ(q,BI['left'+f+'Proximal'],-1.27*w);
        rotZ(q,BI['left'+f+'Intermediate'],-1.42*w);
        rotZ(q,BI['left'+f+'Distal'],-.78*w);
      }
      rotZ(q,BI.leftThumbProximal,-.46*w);
    }else{
      const pick=Math.sin(a*Math.PI);
      x=.135-.061*pick;y=fp?-.24+.14*pick:-.28-.046*pick;z=.22+.22*pick;
      handQuat(hand,false,-.17,-.3,1,0,-1,0);
      const close=smooth(.30,.59,a)*w;
      curl(q,'left',.94*close,1.08*close,.57*close,.42*close);
      if(!fp)rotX(q,BI.chest,.16*w);
    }
    if(fp){
      const ty=y*Math.cos(p)+z*Math.sin(p),tz=z*Math.cos(p)-y*Math.sin(p);
      y=cy+ty*k;z=cz+Math.max(.18,tz)*k;
    }else{
      y=joint[1]+y*k;z=joint[2]+z*k;
    }
    ikArm(P,md,'left',x*k,Math.max(.042*k,y),z,.67,-.86,-.36,w);
    setWorldRot(q,BI.leftHand,hand.x,hand.y,hand.z,hand.w,w);
  }
  return {state,gait,body,signal};
}
