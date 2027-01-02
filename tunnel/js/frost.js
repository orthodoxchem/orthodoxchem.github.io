import {reliefValve} from './relief.js';

// 5호차 앞 붕괴면. 열차의 유리문을 제외하고 선로와 배수로까지 막혀 있다.
// 정면을 비워 둬 유리문 너머에서 카트를 버티는 도윤이 보이게 한다.
export function createCollapse(engine,car,closed){
  const T=engine?.THREE,scene=engine?.scene;
  if(!scene?.add||!T?.InstancedMesh)return;
  const root=new T.Group(),door=new T.Group(),owned=new Set();
  root.name='5호차 양옆 · 무너진 외벽';root.add(door);
  const x=car.x0+.5,z=car.y0+3.5;
  const pile=new T.DodecahedronGeometry(1),slab=new T.BoxGeometry();
  const stone=new T.MeshStandardMaterial({roughness:1,flatShading:true});
  const iron=new T.MeshStandardMaterial({roughness:.72,metalness:.26});
  const random=i=>{const n=Math.sin(i*83.19+12.13)*11783.4;return n-Math.floor(n);};
  const debris=[],beams=[];
  for(let j=2;j<28;j++){
    if(j>=car.y0&&j<=car.y1)continue;
    const color=new T.Color();
    for(let k=0;k<6;k++){
      const i=j*41+k*5,u=random(i),v=random(i+1),w=random(i+2);
      debris.push([x+(u-.5)*.37,k*.48+.02,j+.5+(v-.5)*.4,
        .54+w*.25,.66+u*.19,.82+v*.21,u*2,w*5,v*4,
        color.setHex(k%2?0x776a60:0x605b56).multiplyScalar(.62+.57*v).clone()]);
    }
    if(j%3===0)beams.push([x-.45,1+random(j),j+.37,.23,.26,2.1,random(j)*1.1-.55,.05,.08,new T.Color(0x9f6644)]);
  }
  for(const [geo,mat,list] of [[pile,stone,debris],[slab,iron,beams]]){
    const field=new T.InstancedMesh(geo,mat,list.length),tmp=new T.Object3D();
    list.forEach(([a,b,c,sx,sy,sz,rx,ry,rz,col],i)=>{
      tmp.position.set(a,b,c);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);
      tmp.updateMatrix();field.setMatrixAt(i,tmp.matrix);field.setColorAt(i,col);
    });
    owned.add(field);owned.add(mat);owned.add(geo);root.add(field);
  }
  if(closed){
    door.position.set(x-.062,(engine.heightAt?.(x,z)??.467)+.018,z);
    const panel=(y,h,d,color,opacity=1)=>{
      const mat=new T.MeshStandardMaterial({color,roughness:.4,transparent:opacity<1,opacity});
      const obj=new T.Mesh(slab,mat);obj.scale.set(.07,h,d);obj.position.y=y;
      owned.add(mat);door.add(obj);return obj;
    };
    panel(.465,.93,.93,0x446271);panel(1.84,1.84,.92,0x83c0d4,.32);
    for(const side of [-1,1])panel(1.39,2.78,.053,0x446271).position.z=side*.464;
    panel(1.405,.063,.91,0x446271);
  }
  scene.add(root);
  return {reveal(){door.visible=false;},dispose(){scene.remove(root);for(const o of owned)o.dispose?.();}};
}

// 5호차 끝벽의 파열관. 원점은 왼쪽으로 벌어진 관의 이음쇠, 단위는 월드 좌표다.

export function createFrost(engine,x=64,z=16.5){
  const T=engine?.THREE,scene=engine?.scene;
  if(!scene?.add||!T?.InstancedMesh)return {update(){},dispose(){}};
  const owned=new Set(),keep=o=>(owned.add(o),o);
  const root=new T.Group(),jet=new T.Group(),ice=new T.Group();
  const TAU=2*Math.PI,sat=t=>Math.max(0,Math.min(1,t));
  const random=i=>{const f=Math.sin(i*71.412+12)*4679.4;return f-Math.floor(f)};
  const height=engine.heightAt?.(x+.5,z)??.467;
  root.name='5호차 · 파열관';root.position.set(x,height+1.46,z);
  root.add(jet,ice);scene.add(root);
  const low=engine.soft||engine.quality==='low';
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
  function make(parent,geometry,material,n){
    const obj=n?new T.InstancedMesh(geometry,material,n):new T.Mesh(geometry,material);
    if(n){keep(obj);obj.frustumCulled=false;}
    parent.add(obj);keep(geometry);keep(material);return obj;
  }
  function place(o,i,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);
    dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);
  }
  const alloy=new T.MeshStandardMaterial({roughness:.42,metalness:.34,emissive:0x331905,emissiveIntensity:.42});
  const pipe=make(root,new T.CylinderGeometry(1,1,1,low?12:20),alloy,36);
  const rust=0xff6718,light=0xffb03d,steel=0xadc2c8,coal=0x2b3e48;
  let count=0;
  function tube(col,r,len,x,y,z,side=false){
    place(pipe,count,x,y,z,r,len,r,0,0,side?Math.PI/2:0);
    pipe.setColorAt(count++,new T.Color(col));
  }
  // 세로관을 차체에 고정하고 파열된 이음쇠 둘레에 볼트를 남긴다.
  tube(rust,.106,2.77,0,.061,0);
  for(const sign of [-1,1]){
    tube(steel,.122,.076,0,.927*sign,0);
    tube(coal,.049,.422,.239,.927*sign,0,true);
    tube(steel,.119,.05,.414,.927*sign,0,true);
    tube(coal,.119,.051,0,1.28*sign,0);
    tube(rust,.124,.25,0,1.326*sign,0);
    tube(light,.108,.052,0,.48*sign,0);
    tube(light,.108,.026,0,.553*sign,0);
    tube(steel,.127,.055,0,.223*sign,0);
  }
  tube(rust,.139,.39,-.041,0,0,true);
  tube(coal,.184,.072,-.172,0,0,true);
  tube(light,.174,.035,-.216,0,0,true);
  tube(coal,.112,.021,-.231,0,0,true);
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    tube(steel,.015,.04,-.234,.146*Math.cos(a),.146*Math.sin(a),true);
  }
  // 위아래 관이 벽 안으로 휘어 들어가도록 양 끝을 마감한다.
  const bend=new T.TorusGeometry(.211,.106,10,12,Math.PI/2);
  const elbows=make(root,bend,new T.MeshStandardMaterial({color:rust,roughness:.47,emissive:0x361609}),2);
  place(elbows,0,.211,1.445,0,1,1,1,0,Math.PI,0);
  place(elbows,1,.211,-1.323,0,1,1,1,0,0,Math.PI);
  tube(rust,.106,.231,.326,1.656,0,true);
  tube(rust,.106,.231,.326,-1.534,0,true);pipe.count=count;
  const relief=reliefValve(T,root,make);

  // 분출구에서 수면까지 중력 낙하를 적분한 중심선을 따라, 유선 가장자리를 흔든다.
  const rows=low?17:26,cols=low?7:10;
  const streamGeo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array((rows+1)*cols*3),3);
  const color=new T.BufferAttribute(new Float32Array(xyz.array.length),3),tri=[];
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*cols+j,b=i*cols+(j+1)%cols;
    tri.push(a,b,a+cols,b,a+cols,b+cols);
  }
  streamGeo.setAttribute('position',xyz);streamGeo.setAttribute('color',color);streamGeo.setIndex(tri);
  const waterMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.84});
  waterMat.forceSinglePass=true;
  const stream=make(jet,streamGeo,waterMat);stream.frustumCulled=false;stream.renderOrder=3;
  const n=low?63:116;
  const spray=make(jet,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xc8f7ff,transparent:true,opacity:.82,depthWrite:false}),n);
  spray.renderOrder=4;
  const foam=make(jet,new T.RingGeometry(.925,1,28),new T.MeshBasicMaterial({color:0xa5ecff,transparent:true,opacity:.5,depthWrite:false}),3);
  foam.renderOrder=3;
  const parts=new T.IcosahedronGeometry(1);
  const crystal=new T.MeshStandardMaterial({color:0xb4ebff,roughness:.2,metalness:.21,flatShading:true,
    emissive:0x4489ac,emissiveIntensity:.7});
  const cap=make(ice,parts,crystal);cap.position.x=-.222;cap.scale.set(.258,.274,.249);
  const crust=make(ice,parts,crystal,28);
  for(let j=0;j<28;j++){
    const a=j*TAU/28,r=.137+.072*random(j);
    place(crust,j,-.16-.129*random(j+9),r*Math.cos(a),r*Math.sin(a),
      .081+.109*random(j+2),.075+.076*random(j+3),.084+.093*random(j+4),a,random(j),-a*.38);
  }
  const icicle=make(ice,new T.ConeGeometry(1,1,5),crystal,10);
  for(let j=0;j<10;j++){
    const L=.093+.26*random(j+14);
    place(icicle,j,-.237+.084*Math.sin(j*3),-.122-L*.5,(j-4.5)*.034,.041,L,.046,Math.PI,0,.14*Math.sin(j));
  }
  const cracks=make(ice,new T.CylinderGeometry(1,1,1,4),new T.MeshBasicMaterial({color:0x113853}),25);
  const p=new T.Vector3(),q=new T.Vector3();
  for(let j=0;j<5;j++){
    p.set(-.503,0,0);
    for(let k=0;k<5;k++){
      const a=j*TAU/5+.42*random(j+k*17),r=(k+1)*.049;
      q.set(-.504+.117*(r/.245)**2,r*Math.cos(a),r*Math.sin(a));
      dir.subVectors(q,p);dummy.position.lerpVectors(p,q,.5);
      dummy.scale.set(.008-k*.001,dir.length()+.004,.008-k*.001);
      dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix();
      cracks.setMatrixAt(5*j+k,dummy.matrix);p.copy(q);
    }
  }
  const chips=make(root,parts,crystal,17);
  const glow=keep(new T.DataTexture(new Uint8Array(32*32*4),32,32));
  for(let j=0;j<1024;j++){
    const f=sat(1-Math.hypot(j%32-15.5,Math.floor(j/32)-15.5)/16);
    glow.image.data.set([255,255,255,Math.round(244*f*f)],4*j);
  }
  glow.magFilter=T.LinearFilter;glow.needsUpdate=true;
  const halo=new T.Sprite(keep(new T.SpriteMaterial({map:glow,color:0x62f6ff,depthWrite:false,blending:T.AdditiveBlending})));
  halo.position.set(-.49,0,-.075);halo.scale.setScalar(1.41);halo.renderOrder=5;root.add(halo);
  let clock=0,previous=0,breakAge=9,breakSize=1,broken=false,water,disposed=false;
  function update(dt,freeze=0){
    if(disposed)return;
    dt=Math.max(0,Number(dt)||0);clock+=dt;
    const f=sat(freeze);
    // 첫 시도는 얇은 성에만 부서지므로 우회관과 굵은 물줄기는 그대로 둔다.
    if(previous>.4&&f<previous&&!broken){
      breakSize=previous>.94?1:previous;broken=true;breakAge=0;
    }
    if(f>.99&&f>=previous)broken=false;
    previous=f;breakAge+=dt;
    const pulse=Math.sin(f*Math.PI),breaking=breakAge<.88;
    // 첫 복귀 프레임에 1 → 0으로 뛰어도 파단 전 약 0.2초는 균열이 먼저 보인다.
    const solid=breaking?Math.max(f,breakSize*sat((.41-breakAge)/.21)):f;
    const flow=(1-solid)*(1-relief.update(dt,breaking&&breakSize===1));
    root.visible=true;ice.visible=solid>.015;
    ice.scale.set(Math.sqrt(solid),Math.sqrt(solid),Math.sqrt(solid));
    ice.position.x=-.222*(1-ice.scale.x);
    cracks.visible=breaking&&solid>.16;
    crystal.emissiveIntensity=.53+.69*pulse+(breaking?.19:.053*Math.sin(clock*3));
    halo.material.opacity=.3*solid+.35*pulse+(breaking?.32*sat(1-breakAge*3):0);
    halo.visible=halo.material.opacity>.006;
    chips.visible=breakAge>.185&&breakAge<.71;
    if(chips.visible){
      const t=breakAge-.185;
      for(let j=0;j<17;j++){
        const r=Math.sqrt(breakSize)*(.016+.051*random(j+45))*sat(1.1-t*2.1);
        place(chips,j,-.32-(.45+1.55*random(j))*t,.147*Math.cos(j)+(random(j+44)*1.92-.27)*t-6.54*t*t,
          .165*Math.sin(j)+t*(random(j+71)-.5)*1.24,r,r*1.76,r*.66,t*8+j,j,t*11);
      }
      chips.instanceMatrix.needsUpdate=true;
    }
    jet.visible=flow>.035;
    if(!jet.visible)return;
    if(!water?.parent)water=scene.getObjectByName?.('침수 · 객차와 터널');
    const floor=(water?.visible?water.position.y:engine.heightAt?.(x-1.55,z-.22)||0)+.015-root.position.y;
    const end=(Math.sqrt(.81+26.16*Math.max(.01,-floor))-.9)/13.08;
    const vx=-(.26+3.15*flow)*(1+.046*Math.sin(clock*16)),vz=-.79*flow;
    const size=.076*Math.sqrt(flow);
    for(let i=0;i<=rows;i++){
      const u=i/rows,t=u*end,phase=19*u-clock*26;
      const X=-.245+vx*t,Y=-.9*t-6.54*t*t,Z=vz*t+.019*Math.sin(phase)*u;
      const angle=Math.atan2(.9+13.08*t,-vx),cs=Math.cos(angle),sn=Math.sin(angle);
      for(let j=0;j<cols;j++){
        const a=j*TAU/cols,r=size*(1+u*.63+.185*Math.sin(phase+3*a)),k=i*cols+j;
        const b=.5+.5*Math.sin(a*3+.46*phase+Math.sin(phase+a));
        const shine=.65*b**3+.41*u**3;
        xyz.setXYZ(k,X-sn*r*Math.cos(a),Y+cs*r*Math.cos(a),Z+r*Math.sin(a));
        color.setXYZ(k,.063+shine,.38+shine,.61+shine);
      }
    }
    xyz.needsUpdate=color.needsUpdate=true;
    for(let i=0;i<n;i++){
      const u=(clock*(1.98+random(i)*1.72)+random(i+97))%1,a=i*2.4;
      const r=(.006+.014*random(i+1))*Math.sqrt(flow);
      if(i<n*.56){
        const t=u*end,d=size*(.7+random(i+8)*2.5*u);
        place(spray,i,-.245+vx*t+d*Math.cos(a),-.9*t-6.54*t*t+d*Math.sin(a),
          vz*t+d*Math.sin(a+.51),r,r*3.5,r,0,0,-Math.atan2(-vx,.9+13*t));
      }else{
        const d=size*(1+4*u);
        place(spray,i,-.245+vx*end+d*Math.cos(a),floor+4*u*(1-u)*size*(.72+2*random(i+5)),
          vz*end+d*Math.sin(a),r,r*1.52,r,0,a,u*3);
      }
    }
    spray.instanceMatrix.needsUpdate=true;
    for(let j=0;j<3;j++){
      const r=size*(.9+((clock*1.84+j/3)%1)*4.66);
      place(foam,j,-.245+vx*end,floor+.008,vz*end,r*1.16,r,1,-Math.PI/2);
    }
    foam.instanceMatrix.needsUpdate=true;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;root.removeFromParent();for(const o of owned)o.dispose();owned.clear();
  }
  update(0);
  return {update,dispose,relief:relief.set};
}
