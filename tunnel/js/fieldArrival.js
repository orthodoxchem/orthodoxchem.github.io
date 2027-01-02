// 해솔역 2번 승강장. 단체사진 뒤 카메라를 든 담임을 겨울의 시선으로 본다.
export function arrivalStage(T,kind,batch,keep,borrow,stride){
  const scene=new T.Scene(),b=batch(scene),{box,light,rod}=b;
  const walk=kind==='platform',snap=kind==='teacher';
  const ink=0x152d43,teal=0x19606b,yellow=0xffc357,cream=0xf6e7c9;
  scene.background=new T.Color(0xffd698);
  const sun=new T.DirectionalLight(0xffe1ba,2.08),rim=new T.DirectionalLight(0xffbb75,2.5);
  sun.position.set(-3,4,4);rim.position.set(2,3,-3);
  scene.add(new T.HemisphereLight(0xfffaf4,0x82766c,1.62),sun,rim);
  const w=walk?4.64:snap?1.55:3.46,cy=walk?.955:snap?.94:.727;
  const cam=new T.OrthographicCamera(-w/2,w/2,w/4,-w/4,.02,15);
  cam.position.set(0,cy+(walk?1:snap?.1:1.04),5);cam.lookAt(0,cy,0);
  const mesh=(parent,shape,material,x,y,z)=>{
    const obj=new T.Mesh(shape,material);obj.position.set(x,y,z);parent.add(obj);return obj;
  };
  const plane=keep(new T.PlaneGeometry(1,1));
  function sign(label,x,y,z,width,height){
    const el=document.createElement('canvas');el.width=Math.round(128*width/height);el.height=128;
    const c=el.getContext('2d');
    c.fillStyle='#15364b';c.fillRect(0,0,el.width,128);
    c.fillStyle='#ffc45a';c.fillRect(0,112,el.width,8);
    c.fillStyle='#fff5df';c.textAlign='center';c.textBaseline='middle';c.font='bold 76px sans-serif';
    c.fillText(label,el.width/2,62,el.width-28);
    const tex=keep(new T.CanvasTexture(el));tex.colorSpace=T.SRGBColorSpace;
    mesh(scene,plane,keep(new T.MeshBasicMaterial({map:tex,toneMapped:false})),x,y,z).scale.set(width,height,1);
  }
  const shade=keep(new T.MeshBasicMaterial({color:0x1e2a36,transparent:true,opacity:.38,depthWrite:false}));
  const disk=keep(new T.CircleGeometry(1,24));
  function shadow(){
    const o=mesh(scene,disk,shade,0,0,0);o.rotation.x=-Math.PI/2;o.scale.set(.225,.144,1);return o;
  }
  const base=walk||snap?0:-.072;
  box(0,base-.1,-.35,6,.2,4,0x75838a);
  for(let x=-3;x<=3;x+=.48)box(x,base,-.3,.008,.005,3.5,0x576c79);
  for(let i=-3;i<=3;i++){
    const x=i*.91;
    box(x,.94,-1.367,.91,2.37,.13,cream);
    box(x,1.24,-1.28,.79,1.12,.05,ink);
    light(x,1.24,-1.25,.732,1.05,.024,0xffd69c);
    box(x,1.24,-1.21,.034,1.076,.048,teal);
    box(x,.44,-1.26,.91,.127,.058,teal);
    light(x,1.697,-1.17,.69,.032,.021,0xfff4ce);
  }
  if(walk||snap){
    for(let x=-2.6;x<2.6;x+=.105)box(x,.002,.615,.10,.01,.176,yellow);
    if(walk){
      for(const x of [-1.37,1.14])rod(x,1.59,-.81,x,2.3,-.81,.026,ink);
      sign('중앙 홀',-1.37,1.544,-.78,1.12,.302);
      sign('2번 승강장  →',1.14,1.544,-.78,1.75,.302);
      box(-2.24,.87,-.885,.66,1.8,.17,teal);
      rod(-1.96,.49,-.752,-1.96,1.06,-.752,.035,yellow);
      sign('3호차',2.07,1.125,-.96,.43,.193);
    }else{
      sign('해솔역',-.503,1.13,-1.03,.438,.171);
      sign('2',.564,1.155,-1.03,.191,.22);
    }
  }else{
    // 3호차 안에서 열린 문을 본다. 선생님의 두 발이 같은 턱에 차례로 닿는다.
    for(const d of [-1,1]){
      box(d*1.18,.77,.075,1.23,1.64,.13,cream);
      box(d*1.17,.85,.168,1.11,1.05,.09,ink);
      light(d*1.17,.85,.218,1.021,.962,.02,0xffd293);
      box(d*.586,.774,.149,.103,1.6,.136,teal);
      box(d*1.18,.199,.177,1.2,.133,.063,teal);
      rod(d*.694,.33,.295,d*.694,1.31,.295,.031,yellow);
      for(const y of [.33,1.31])rod(d*.694,y,.164,d*.694,y,.295,.029,yellow);
    }
    box(0,-.097,.893,4,.194,1.786,0x3f5969);
    light(0,.001,.046,1.096,.01,.077,0xffc85e);
    box(0,1.546,.12,4,.22,.15,teal);
    sign('3호차',1.146,1.319,.287,.635,.195);
    sign('해솔역',-1.135,1.319,.287,.635,.195);
    for(let i=-4;i<=4;i++)box(i*.126,base+.002,-.267,.119,.01,.103,yellow);
  }
  keep(b.finish());
  if(walk){
    const party=[0,1,22,13,10].map((id,i)=>{
      const a=borrow(id),s=shadow(),z=(i%2?-.29:.154);
      scene.add(a.node);
      return t=>{
        const x=-1.868+i*.58+1.39*t;
        stride(a,x,z,.17*i+2.1*t,Math.min(1,t*8,(1-t)*8));s.position.set(x,.008,z);
      };
    });
    return {scene,cam,update:t=>party.forEach(f=>f(t))};
  }

  // 담임은 학생 모델과 별도로 그린다. 반백 머리, 둥근 안경, 교직원증과 목에 건 카메라.
  const mats=new Map(),sphere=keep(new T.SphereGeometry(1,24,15)),cube=keep(new T.BoxGeometry(1,1,1));
  const cylinder=keep(new T.CylinderGeometry(1,1,1,20)),up=new T.Vector3(0,1,0);
  function mat(color){
    if(!mats.has(color))mats.set(color,keep(new T.MeshStandardMaterial({color,roughness:.74})));
    return mats.get(color);
  }
  function part(p,g,x,y,z,dx,dy,dz,color){
    const m=mesh(p,g,mat(color),x,y,z);m.scale.set(dx,dy,dz);return m;
  }
  const oval=(p,...args)=>part(p,sphere,...args),block=(p,...args)=>part(p,cube,...args);
  function section(m,x,y,z,X,Y,Z,r){
    const v=new T.Vector3(X-x,Y-y,Z-z);
    m.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);m.scale.set(r,v.length(),r);
    m.quaternion.setFromUnitVectors(up,v.normalize());
  }
  function link(p,color,...args){
    const m=mesh(p,cylinder,mat(color),0,0,0);section(m,...args);return m;
  }
  function arc(p,color,r,points){
    const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    return mesh(p,keep(new T.TubeGeometry(curve,14,r,7,false)),mat(color),0,0,0);
  }
  function joint(p,name,x=0,y=0,z=0){
    const a=new T.Group();p.add(a);a.name=name;a.position.set(x,y,z);return a;
  }
  const teacher=joint(scene,'haesol-teacher'),body=joint(teacher,'teacher-body'),head=joint(body,'teacher-head',0,1.083,.014);
  const skin=0xeaab85,hair=0x383943,grey=0x727683,pants=0x334153,shirt=0xffefcf,shoe=0x302b32;
  const lens=keep(new T.TorusGeometry(.044,.0039,8,38));
  oval(head,0,.004,0,.128,.155,.125,skin);
  oval(head,0,-.055,.012,.113,.101,.108,skin);
  oval(head,0,.085,-.019,.142,.104,.14,hair);
  oval(head,-.05,.117,.058,.104,.049,.072,hair).rotation.z=.46;
  oval(head,.073,.112,.052,.08,.048,.071,hair).rotation.z=-.54;
  for(const d of [-1,1]){
    oval(head,d*.124,-.032,-.008,.023,.038,.023,skin);
    oval(head,d*.119,.047,-.022,.027,.076,.081,grey).rotation.z=d*-.12;
    oval(head,d*.051,-.012,.116,.019,.013,.008,0xfff0d9);
    oval(head,d*.05,-.011,.122,.0095,.012,.005,0x29303c);
    oval(head,d*.05-.003,-.007,.127,.003,.003,.002,0xffffff);
    const ring=mesh(head,lens,mat(ink),d*.053,-.016,.126);ring.scale.y=.801;
    link(head,ink,d*.096,-.011,.123,d*.133,.002,.005,.0037);
    arc(head,hair,.0054,[[d*.024,.037,.122],[d*.056,.043,.111],[d*.086,.033,.088]]);
    arc(head,0xb27461,.0022,[[d*.077,-.037,.095],[d*.085,-.044,.086],[d*.086,-.048,.08]]);
    arc(head,grey,.0038,[[d*.118,.08,.082],[d*.072,.139,.11],[d*.035,.157,.097]]);
  }
  arc(head,ink,.0037,[[-.011,-.011,.128],[0,-.006,.131],[.011,-.011,.128]]);
  oval(head,0,-.042,.126,.015,.013,.014,0xe3986d);
  arc(head,0x773f3a,.004,[[-.041,-.077,.108],[-.019,-.09,.112],[.009,-.091,.112],[.04,-.076,.108]]);
  link(body,skin,0,.861,0,0,.962,0,.063);
  const torso=part(body,keep(new T.CylinderGeometry(.171,.148,.346,24)),0,.699,0,1,1,.657,shirt);
  torso.name='teacher-shirt';
  oval(body,0,.844,0,.191,.058,.11,shirt);
  oval(body,0,.509,0,.151,.071,.098,pants);
  block(body,0,.532,.006,.298,.032,.185,shoe);
  for(const d of [-1,1]){
    const collar=block(body,d*.04,.855,.105,.071,.055,.018,cream);collar.rotation.z=d*-.45;
    arc(body,ink,.006,[[d*.074,.887,.078],[d*.078,.827,.111],[d*.079,.681,.147]]);
  }
  block(body,0,.842,.121,.032,.037,.015,teal).rotation.z=.77;
  block(body,0,.719,.119,.044,.201,.015,teal);
  block(body,.101,.778,.094,.072,.05,.012,ink);
  block(body,.101,.777,.102,.063,.041,.006,cream);
  block(body,.083,.778,.107,.02,.028,.006,teal);
  block(body,.11,.78,.107,.023,.005,.006,ink);
  const camera=joint(body,'teacher-camera',0,.675,.155);
  block(camera,0,0,0,.207,.119,.067,ink);block(camera,0,.049,.005,.206,.024,.071,grey);
  block(camera,-.074,.067,.006,.037,.018,.039,shoe);
  block(camera,0,.064,.009,.057,.029,.041,ink);
  for(const [z,r,c] of [[.031,.052,shoe],[.068,.046,grey],[.079,.039,ink],[.085,.029,teal]]){
    link(camera,c,0,-.006,z,0,-.006,z+.013,r);
  }
  oval(camera,-.009,.005,.1,.009,.008,.003,0xe4ffff);
  const legs=[],swing=joint(body,'teacher-wave',.227,.674,.064),grip=joint(body,'teacher-grip');
  for(const d of [-1,1]){
    const x=d*.076;
    oval(body,d*.171,.819,0,.064,.066,.065,shirt);
    link(body,shirt,d*.174,.83,0,d*.224,.698,.055,.056);
    oval(body,d*.224,.698,.055,.056,.056,.056,shirt);
    const arm=d>0?swing:body,hand=d>0?grip:body;
    link(hand,skin,d*.225,.685,.055,d*.106,.659,.177,.033);
    oval(hand,d*.099,.655,.177,.04,.045,.031,skin);
    for(let i=0;i<4;i++)oval(hand,d*.088,.626+i*.017,.199,.025,.009,.009,skin);
    if(d>0){
      link(arm,skin,0,0,0,.026,.152,.051,.032);
      oval(arm,.027,.184,.057,.048,.055,.024,skin);
      for(let i=0;i<4;i++)oval(arm,-.005+i*.022,.24+.006*Math.sin(i),.059,.01,.041,.011,skin);
      oval(arm,-.017,.191,.062,.012,.036,.013,skin).rotation.z=.6;
    }
    const upper=mesh(teacher,cylinder,mat(pants),0,0,0),lower=mesh(teacher,cylinder,mat(pants),0,0,0);
    const knee=oval(teacher,x,0,0,.056,.055,.056,pants);
    const foot=joint(teacher,d>0?'teacher-left-foot':'teacher-right-foot',x);
    oval(foot,0,.045,.029,.056,.046,.106,shoe);
    oval(foot,0,.019,.028,.058,.019,.113,ink);
    legs.push({x,upper,lower,knee,foot});
  }
  const shadeFoot=shadow();
  function update(t){
    swing.visible=snap&&!!t;grip.visible=!swing.visible;
    if(snap){
      head.rotation.z=t?-.099:.042;
      swing.rotation.z=-.38;
      body.rotation.y=t?-.079:0;
      teacher.position.x=t?-.051:0;
    }
    const s=snap?1:t,offset=snap?0:-.755+1.186*s;
    teacher.position.z=offset;
    const feet=legs.map(({foot},i)=>{
      // 양발을 번갈아 고정한다. 한 발이 노란 문턱을 지나는 동안 뒤쪽 발은 승강장에 남는다.
      const stops=i?[-.755,-.755,-.207,-.207,.431,.431]:[-.755,-.477,-.477,.122,.122,.431];
      const k=Math.min(4,Math.floor(5*s)),u=5*s-k;
      const a=stops[k],b=stops[k+1],lift=a===b?0:Math.sin(Math.PI*u);
      const z=snap?0:a+(b-a)*u,y=snap?0:(a<0?base:0)*(1-u)+(b<0?base:0)*u+.093*lift;
      foot.position.y=y;foot.position.z=z-offset;return y;
    });
    body.position.y=snap?0:Math.min(...feet)+.018*Math.sin(s*Math.PI*5);
    if(!snap)head.rotation.z=.048*Math.sin(Math.PI*s);
    for(const {x,upper,lower,knee,foot} of legs){
      const h=body.position.y+.5,y=foot.position.y+.063,z=foot.position.z;
      const bend=Math.sqrt(Math.max(0,.225**2-((h-y)**2+z*z)/4));
      const fy=(h+y)/2+z*bend/.45,fz=z/2+(h-y)*bend/.45;
      knee.position.set(x,fy,fz);
      section(upper,x,h,0,x,fy,fz,.06);section(lower,x,fy,fz,x,y,z,.053);
    }
    shadeFoot.position.set(0,offset<0?base+.007:.007,offset);
  }
  return {scene,cam,update};
}
