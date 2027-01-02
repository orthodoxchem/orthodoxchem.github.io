// 카페칸에서 물살이 수하물과 선반을 밀어낸다. 좌표는 본편 월드 단위다.
// 시뮬레이션이 결정한 통과 가능 시점과 똑같은 진행값을 사용한다.
export function createCounterArt(engine,sim){
  const T=engine?.THREE;
  if(!T?.Group||!engine.scene?.add)return {update(){},dispose(){}};
  const root=new T.Group(),owned=new Set(),paints=new Map(),parts=new Map();
  root.name='카페칸 · 뒤 선반과 수하물';engine.scene.add(root);
  const ground=engine.heightAt?.(55.6,16.8)??0;
  root.position.y=ground;root.visible=false;
  const keep=a=>(owned.add(a),a);
  const dark=0x172433,steel=0x8b9da3,warm=0xe1984b,amber=0xffb34d,mint=0x75efd1,ivory=0xeee2c2;
  const cube=keep(new T.BoxGeometry()),pole=keep(new T.CylinderGeometry(1,1,1,10)),up=new T.Vector3(0,1,0);
  const vec=new T.Vector3();
  function group(parent,name){
    const g=new T.Group();parent.add(g);g.name=name;return g;
  }
  function paint(c,glow){
    const key=String(c)+'/'+Number(glow);
    if(!paints.has(key)){
      const metal=c===steel;
      const mat=glow?new T.MeshBasicMaterial({color:c,toneMapped:false}):
        new T.MeshStandardMaterial({color:c,roughness:metal?.36:.71,metalness:metal?.63:.09,emissive:c,emissiveIntensity:metal?.04:.13});
      paints.set(key,keep(mat));
    }
    return paints.get(key);
  }
  function mesh(g,geo,c,x,y,z,lit=false){
    const obj=new T.Mesh(geo,paint(c,lit));obj.position.set(x,y,z);g.add(obj);return obj;
  }
  function box(g,x,y,z,w,h,d,c,lit=false){
    const o=mesh(g,cube,c,x,y,z,lit);o.scale.set(w,h,d);return o;
  }
  function line(o,x,y,z,u,v,w,r){
    vec.set(u-x,v-y,w-z);
    const h=vec.length();o.position.set((x+u)/2,(y+v)/2,(z+w)/2);
    o.scale.set(r,Math.max(h,.001),r);
    if(h>.001)o.quaternion.setFromUnitVectors(up,vec.normalize());
  }
  function rod(g,c,...coords){
    const o=mesh(g,pole,c,0,0,0);line(o,...coords);return o;
  }
  function loop(g,x,y,z,c,r=.102){
    const o=mesh(g,keep(new T.TorusGeometry(r,.017,7,28)),c,x,y,z,true);
    o.rotation.y=Math.PI/2;return o;
  }
  // 수레용 원형 고리와 통행용 가로 손잡이는 모양도 다르다.
  const frame=group(root,'뒤 선반');
  const shelf=group(frame,'아래쪽 턱');
  for(const x of [54.36,56.83]){
    box(frame,x,2.043,14.023,.091,1.682,.13,dark);
    box(frame,x,2.019,14.096,.026,1.573,.039,steel);
    box(shelf,x,.105,14.167,.151,.283,.14,steel);
    for(const z of [14.26,14.81])box(shelf,x,.123,z,.063,.17,.067,dark);
  }
  box(shelf,55.596,.09,14.539,2.595,.116,.766,0x604438);
  box(shelf,55.59,.168,14.895,2.63,.169,.085,0x2a4350);
  box(shelf,55.59,.008,14.893,2.627,.048,.079,steel);
  for(let j=0;j<13;j++){
    box(shelf,54.413+.194*j,.168,14.943,.116,.148,.012,j%2?warm:dark).rotation.z=-.42;
    box(shelf,54.413+.194*j,.08,14.115,.116,.128,.017,j%2?warm:dark).rotation.z=.42;
  }
  for(const x of [54.27,56.918]){
    box(shelf,x,.13,14.543,.061,.129,.789,amber,true);
    for(const z of [14.31,14.59,14.81])box(shelf,x-.006,.015,z,.077,.033,.094,dark);
  }
  // 선반 너머로 뻗은 가로 손잡이와 양쪽 지지대.
  const handle=group(frame,'선반 받침');
  const rods=[rod(frame,steel,56.87,1.7,14.858,57.947,1.27,15.024,.052),
    rod(frame,steel,56.86,1.67,14.216,57.86,1.27,14.898,.039)];
  rod(handle,dark,57.98,0,14.8,57.98,0,15.232,.07);
  const grip=rod(handle,amber,57.98,0,14.87,57.98,0,15.17,.074);grip.name='뒤 선반 손잡이';
  const pin=box(handle,57.98,.076,15.02,.104,.022,.27,amber,true);
  const lifts=[54.36,56.83].map(x=>rod(frame,steel,x,2.79,14.15,x,1.44,14.848,.024));
  const magnets=[54.36,56.83].map(x=>box(frame,x,2.706,14.16,.168,.087,.055,mint,true));
  function shell(w,h,d){
    const key=w+'/'+h+'/'+d;
    if(parts.has(key))return parts.get(key);
    const p=new T.Shape(),a=w*.5-.025,b=h*.5-.025,r=Math.min(.11,h*.23);
    p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r);
    p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);
    p.lineTo(-a+r,b);p.quadraticCurveTo(-a,b,-a,b-r);
    p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo=keep(new T.ExtrudeGeometry(p,{depth:d-.054,bevelSize:.024,bevelThickness:.027,bevelSegments:2,curveSegments:4,steps:1}));
    geo.translate(0,0,-(d-.054)/2);parts.set(key,geo);return geo;
  }
  // 창가 맨 아래 두 개와 통로 쪽 네 개. 각 층의 가방 두께만큼 쌓인다.
  const rows=[];
  for(let i=0;i<6;i++){
    const row=i>>1,o=group(root,'수하물 '+(i+1));
    const color=[0x176669,0xae5632,0x4a6285,0x783b4c,0x324760,0x9e7545][i];
    const w=.73,h=.586,d=.572;
    mesh(o,shell(w,h,d),color,0,0,0);
    for(const dir of [-1,1]){
      box(o,dir*.249,0,0,.044,h+.017,d+.006,dark);
      box(o,dir*.249,.152,-.301,.05,.069,.027,steel);
      for(const side of [-1,1]){
        const wheel=mesh(o,pole,dark,dir*.31,-.282,side*.188);
        wheel.scale.set(.055,.07,.055);wheel.rotation.x=Math.PI/2;
      }
      box(o,dir*.125,.312,0,.036,.082,.065,steel);
    }
    box(o,0,.35,0,.269,.043,.084,dark);
    // 모서리 보강재, 앞판의 세로 골과 번호표는 양쪽에서 구별된다.
    for(const end of [-1,1]){
      for(const yy of [-.163,.163])box(o,end*.361,yy,.004,.021,.086,.43,dark);
      box(o,end*.367,.045,-.063,.016,.112,.148,ivory);
      for(let k=0;k<=row;k++)box(o,end*.379,.052,-.102+k*.043,.008,.074,.017,0x164150);
    }
    for(const off of [-.155,0,.155])box(o,off,.007,-.287,.021,.417,.024,steel);
    const ticket=box(o,-.073,.079,.296,.212,.103,.011,ivory);ticket.rotation.z=.13;
    box(o,-.12,.078,.305,.049,.072,.012,color).rotation.z=.13;
    rows.push(o);
  }
  // 수하물 왼쪽에 달린 고리도 같은 가방과 함께 들어 올린다.
  rod(rows[0],steel,-.32,.15,0,-.415,.497,0,.024);
  const nearRing=loop(rows[0],-.419,.549,0,amber);
  nearRing.name='민서 쪽 창가 고리';
  const weight=group(root,'여행용 배낭');
  mesh(weight,shell(.69,.45,.485),0x285572,0,0,0);
  box(weight,0,.096,.24,.47,.047,.042,ivory);
  for(const x of [-.258,.258])box(weight,x,0,-.24,.053,.389,.067,dark);
  rod(weight,steel,.3,.03,0,.454,.151,0,.029);
  const ring=loop(weight,.454,.151,0,amber);ring.name='겨울이 띄울 고리';
  const hook=loop(root,58.11,1.26,15.86,amber,.09);hook.name='리안 쪽 당김 고리';
  const cord=Array.from({length:5},()=>mesh(root,pole,0xd6aa5f,0,0,0));
  // 색상과 기하가 같은 부품은 하나의 인스턴스 묶음으로 그린다.
  const batches=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o===pin||o===ring||o===nearRing||o===hook||magnets.includes(o))return;
    const key=o.geometry.id+'-'+o.material.id;
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(o);
  });
  const draws=[];
  for(const set of batches.values())if(set.length>=3){
    const batch=keep(new T.InstancedMesh(set[0].geometry,set[0].material,set.length));
    batch.frustumCulled=false;root.add(batch);batch.name='카페칸 부품';
    for(const o of set)o.visible=false;
    draws.push([batch,set]);
  }
  const sat=n=>Math.min(1,Math.max(0,Number(n)||0));
  const ease=n=>n*n*(3-2*n);
  const temp=new T.Matrix4(),inverse=new T.Matrix4();
  let disposed=false;
  function update(q){
    if(disposed)return;
    root.visible=!!q;
    if(!q)return;
    const f=sat(q.fall),s=sat(q.shelf),c=sat(q.cargo),t=q.t||0;
    const h=1.607+.95*s+.95*(1-f);
    shelf.position.y=h;
    const hy=handle.position.y=1.27+.70*s+1.12*(1-f);
    line(rods[0],56.87,h+.117,14.858,57.947,hy,15.024,.052);
    line(rods[1],56.86,h+.095,14.216,57.86,hy,14.898,.039);
    pin.material=paint(s>.955?mint:amber,true);
    for(let i=0;i<2;i++){
      const x=i?56.83:54.36;
      line(lifts[i],x,2.79,14.15,x,h+.17,14.848,.024);
      magnets[i].visible=s>.955;
    }
    const drift=.018*Math.sin(t*3.36)*f*(1-c);
    rows.forEach((o,i)=>{
      const row=i>>1,right=i%2,layer=2-row;
      const drop=ease(sat(f*1.32-(2-row)*.14));
      const take=ease(sat(c*1.5-(2-row)*.21));
      const raised=Math.max(1-drop,take);
      const bump=Math.sin(Math.PI*drop)*.085+Math.sin(take*Math.PI)*(.18+layer*.23);
      o.position.set(55.37+right*1.26,
        .342+.686*layer*raised+bump+drift*layer,
        16.645+.847*row+layer*.847*raised);
      o.rotation.set(-.19*Math.sin(drop*Math.PI)+drift,.064*(right?1:-1)*(1-raised),.037*Math.sin(i*4)*(1-raised));
    });
    const lift=Math.max(1-ease(sat(f*1.32-.28)),ease(c)),wave=Math.sin(Math.PI*c);
    weight.position.set(56.486+.135*lift,.989+1.35*lift+.59*wave+drift,16.69+lift*1.646);
    weight.rotation.z=.16*wave;
    ring.material=paint(q.route==='front'||c>.7?mint:amber,true);
    nearRing.material=ring.material;
    hook.position.y=1.26+.24*c;
    hook.material=paint(c>.93?mint:amber,true);
    const x=weight.position.x+.31,y=weight.position.y+.04,z=weight.position.z;
    let px=x,py=y,pz=z;
    for(let i=0;i<cord.length;i++){
      const v=(i+1)/cord.length,dx=x+(58.11-x)*v,dy=y+(hook.position.y-y)*v-(.24-.19*wave)*Math.sin(Math.PI*v),dz=z+(15.86-z)*v;
      line(cord[i],px,py,pz,dx,dy,dz,.013);px=dx;py=dy;pz=dz;
    }
    hook.visible=c>0&&c<1;
    for(const l of cord)l.visible=false;
    root.updateMatrixWorld(true);
    inverse.copy(root.matrixWorld).invert();
    for(const [batch,set] of draws){
      let visible=0;
      for(const o of set){
        if(cord.includes(o)&&!hook.visible)continue;
        o.visible=false;
        batch.setMatrixAt(visible++,temp.multiplyMatrices(inverse,o.matrixWorld));
      }
      batch.count=visible;batch.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose(){
    if(disposed)return;disposed=true;root.removeFromParent();
    for(const a of owned)a.dispose();owned.clear();parts.clear();paints.clear();
  }
  return {update,dispose};
}
