// 단편은 비상 해치의 새벽, 장편은 부서진 달이 보이는 야영지.
import { THREE } from './lib.js';
import {makeCatchScene} from './ridgeCatch.js';
import { m, hash, clamp } from './const.js';

// 침수 열차 밖. 배경과 시설은 m 단위로 만들고 학생과 카메라는 본편 좌표계를 유지한다.
function rescueDeck(engine){
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.035,460);
  const deck=new T.Group();deck.scale.setScalar(m(1));scene.add(deck);
  scene.fog=new T.FogExp2(0xc4d0d6,.018);
  scene.environment=engine.scene.environment;scene.environmentIntensity=.35;
  const hemi=new T.HemisphereLight(0xffefdc,0x808fa3,1.8),sun=new T.DirectionalLight(0xffcf9b,2.55);
  sun.position.set(6,2,-7);
  const fill=new T.DirectionalLight(0xd5edff,.96);fill.position.set(-4,5,5);scene.add(hemi,sun,fill);
  const sky=new T.Mesh(new T.SphereGeometry(260,36,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float e=max(0.,d.y);
        vec3 c=mix(vec3(1.,.65,.39),vec3(.37,.56,.72),smoothstep(.005,.27,e));
        c=mix(c,vec3(.06,.21,.44),smoothstep(.19,.84,e));
        float r=length(d-normalize(vec3(.333,.114,-1.)));
        c+=vec3(1.,.64,.35)*(.56*exp(-r*7.)+1.3*(1.-smoothstep(.016,.018,r)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));sky.renderOrder=-10;scene.add(sky);
  const mesh=(g,mat,x,y,z,parent=deck)=>{
    const o=new T.Mesh(g,mat);o.position.set(x,y,z);parent.add(o);return o;
  };
  const painted=(color,metalness=.14,roughness=.46)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const steel=painted(0x687989,.54),gold=painted(0xe59b34),dark=painted(0x2d414c),edge=painted(0xb4c1c9,.53,.25);
  const box=(x,y,z,w,h,d,mat,parent)=>mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const pole=(x,y,z,r,h,mat,parent)=>mesh(new T.CylinderGeometry(r,r,h,12),mat,x,y,z,parent);
  // 능선과 저지대에 옅은 안개가 걸리도록 원경부터 세 겹을 만든다.
  for(let k=0;k<3;k++){
    const z=[-88,-49,-24][k],xyz=[],idx=[];
    for(let i=0;i<=168;i++){
      const x=(i-84)*(-z/48),p=i*.084+2.6*k;
      const y=1-z*(.053+.039*Math.sin(p)+.018*Math.sin(2.9*p)+.011*hash(i,k));
      xyz.push(x,-14,z,x,y,z);
      if(i){const n=2*i;idx.push(n-2,n,n+1,n-2,n+1,n-1);}
    }
    const ridge=new T.BufferGeometry();
    ridge.setAttribute('position',new T.Float32BufferAttribute(xyz,3));ridge.setIndex(idx);
    mesh(ridge,new T.MeshBasicMaterial({color:[0xc5aeb3,0x8197a6,0x486271][k]}),0,0,0);
  }
  const floor=engine.tex.mat('ballast',{bake:false,color:0x8796a2,normalScale:new T.Vector2(.72,.72)});
  const disk=new T.RingGeometry(.686,22,96).rotateX(-Math.PI/2);
  const {position,uv}=disk.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)*.49,position.getZ(i)*.49);
  mesh(disk,floor,0,0,0);
  // 젖은 출구의 턱과 접힌 덮개. 카메라는 열린 쪽에서 올라온다.
  mesh(new T.CylinderGeometry(.69,.69,2.5,48,1,true),new T.MeshStandardMaterial({color:0x172a33,side:T.DoubleSide}),0,-1.15,0);
  mesh(new T.RingGeometry(.68,.835,48).rotateX(-Math.PI/2),steel,0,.096,0);
  mesh(new T.CylinderGeometry(.835,.835,.095,48,1,true),dark,0,.047,0);
  mesh(new T.TorusGeometry(.698,.029,8,56).rotateX(Math.PI/2),edge,0,.1,0);
  const lid=new T.Group();lid.position.set(-1.45,.108,.175);deck.add(lid);
  pole(0,0,0,.682,.092,steel,lid);
  mesh(new T.TorusGeometry(.594,.019,7,40).rotateX(Math.PI/2),dark,0,.05,0,lid);
  for(const x of [-.144,.144])box(x,.076,0,.023,.08,.026,edge,lid);
  box(0,.12,0,.313,.022,.026,edge,lid);
  for(const x of [-.254,.254]){
    pole(x,-.55,-.526,.032,2.45,gold);
    mesh(new T.TorusGeometry(.127,.031,8,16,Math.PI).rotateY(Math.PI/2),gold,x,.675,-.653);
    pole(x,.36,-.78,.031,.63,gold);
  }
  for(let i=0;i<6;i++)pole(0,.144-.285*i,-.524,.021,.51,edge).rotation.z=Math.PI/2;
  const rails=new T.InstancedMesh(new T.CylinderGeometry(.025,.025,1,10),steel,20),d=new T.Object3D();
  for(let i=0;i<18;i++){
    d.position.set((i-8.5)*1.15,.54,-4.8);d.scale.y=1.08;d.updateMatrix();rails.setMatrixAt(i,d.matrix);
  }
  for(let i=0;i<2;i++){
    d.rotation.z=Math.PI/2;d.scale.y=19.55;d.position.set(0,.48+i*.6,-4.8);d.updateMatrix();rails.setMatrixAt(18+i,d.matrix);
  }
  deck.add(rails);
  const lamps=[];
  for(const side of [-1,1]){
    const x=side*1.86,z=-2.2,mat=new T.MeshBasicMaterial({color:0xff963d,toneMapped:false});
    pole(x,.46,z,.047,.93,steel);pole(x,.96,z,.104,.101,dark);
    pole(x,1.051,z,.073,.11,mat);pole(x,1.121,z,.086,.034,dark);
    const light=new T.PointLight(0xff913a,1.4,4);
    light.position.set(x,1.045,z);deck.add(light);
    const glow=new T.Sprite(new T.SpriteMaterial({map:engine.tex.load('assets/tex/glow.webp',true),color:0xffaa52,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    glow.position.set(x,1.064,z+.097);glow.scale.setScalar(.7);deck.add(glow);
    lamps.push({light,glow});
  }
  // 1일차의 길 안내용 07호. 물건을 내리는 줄은 기체 아래 윈치와 무전기 걸쇠 사이를 잇는다.
  const flight=new T.Group(),airframe=new T.Group(),radio=new T.Group(),rotors=[];
  flight.name='rescue-delivery';airframe.name='relay-drone-07';radio.name='damaged-radio';
  deck.add(flight);flight.add(airframe,radio);flight.visible=false;
  const ivory=painted(0xeee7ca),ink=painted(0x192c3b,.27),amber=painted(0xf7b843);
  const emit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const mint=emit(0x6bf5cd),red=emit(0xff6651),white=emit(0xffefae);
  function strut(a,b,r,mat,parent){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A);
    const shaft=pole((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,r,dir.length(),mat,parent);
    shaft.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return shaft;
  }
  box(0,.008,0,.312,.103,.231,ivory,airframe);
  box(0,.064,0,.242,.053,.167,amber,airframe);
  box(0,-.057,0,.273,.044,.193,ink,airframe);
  const rotorGlass=new T.MeshBasicMaterial({color:0xb0c6cd,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const x=side*.238,z=end*.168;
      strut([0,.006,0],[x,.038,z],.019,ink,airframe);
      pole(x,.046,z,.037,.091,steel,airframe);pole(x,.016,z,.041,.028,side<0?mint:red,airframe);
      const rotor=new T.Group();rotor.position.set(x,.103,z);airframe.add(rotor);rotors.push(rotor);
      mesh(new T.CircleGeometry(.145,18).rotateX(-Math.PI/2),rotorGlass,0,0,0,rotor);
      box(0,.002,0,.297,.007,.027,ink,rotor);box(0,.002,0,.027,.006,.297,ink,rotor);
      for(const s of [-1,1])box(s*.13,.007,0,.033,.006,.027,amber,rotor);
    }
    strut([side*.112,-.043,0],[side*.163,-.176,0],.011,steel,airframe);
    box(side*.163,-.181,0,.033,.024,.246,ink,airframe);
  }
  const sensor=new T.Group();sensor.rotation.x=.31;sensor.position.set(0,-.049,.145);airframe.add(sensor);
  for(const [z,k,mat] of [[0,.135,ink],[.018,.111,mint],[.028,.067,dark]]){
    box(0,0,z,k,k,.019,mat,sensor).rotation.z=Math.PI/4;
  }
  pole(0,-.096,0,.042,.049,steel,airframe);
  // 정차대에서 다리에 끼이는 빨간 끈. 무전기와 함께 내리지 않고 기체 쪽 배달 고리에 남는다.
  const picture=new T.Group();picture.name='red-cord-photo';airframe.add(picture);
  picture.position.set(-.049,-.095,.081);
  strut([0,0,0],[-.085,-.148,.046],.0046,red,picture);
  const print=new T.Group();print.position.set(-.085,-.148,.046);picture.add(print);
  box(0,-.055,0,.159,.119,.005,ivory,print);
  box(0,-.05,.004,.14,.074,.003,painted(0x396882),print);
  box(.04,-.037,.007,.032,.03,.003,amber,print);
  box(-.019,-.078,.007,.071,.017,.003,dark,print);
  box(0,-.006,.006,.018,.014,.004,red,print);
  const beacon=new T.Sprite(new T.SpriteMaterial({map:engine.tex.load('assets/tex/glow.webp',true),
    color:0xffce7e,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));
  beacon.position.set(0,.047,.158);airframe.add(beacon);
  const cable=pole(0,0,0,.0046,1,ink,flight),up=new T.Vector3(0,1,0),hook=new T.Vector3(),winch=new T.Vector3();
  // 방수 고무 모서리, 주황 띠, 작은 수신 표시와 대각선으로 꺾인 안테나.
  box(0,0,0,.139,.229,.074,ink,radio);box(0,.009,.037,.119,.167,.014,amber,radio);
  box(0,.042,.048,.102,.067,.012,dark,radio);
  // 켜진 화면과 통신 성공을 구분한다. 송신을 누르면 대기 점 대신 끊김 표시가 남는다.
  const waiting=new T.Group(),offline=new T.Group();
  radio.add(waiting,offline);offline.name='lost-link';offline.visible=false;
  box(0,.044,.055,.085,.042,.007,mint,waiting);
  for(const d of [-1,0,1])box(d*.019,.044,.06,.007,.007,.003,ink,waiting);
  box(0,.044,.055,.085,.042,.007,red,offline);
  for(const d of [-1,1])strut([-.015,.044+d*.015,.061],[.015,.044-d*.015,.061],.0036,ink,offline);
  for(let i=0;i<4;i++){
    box(0,-.012-i*.015,.047,.088,.007,.008,ink,radio);
  }
  box(.042,.086,.047,.017,.011,.008,red,radio);
  pole(.048,.129,0,.018,.033,steel,radio);
  mesh(new T.TorusGeometry(.024,.005,6,16),edge,0,.128,0,radio);
  pole(-.052,.145,0,.012,.081,ink,radio);
  strut([-.052,.182,0],[-.073,.19,0],.006,white,radio);
  strut([-.073,.19,0],[-.15,.136,.004],.011,ink,radio).name='bent-aerial';
  strut([-.146,.139,.004],[-.165,.125,.006],.011,amber,radio);
  let cargo=null,drawCargo=null,ridgePanel=false;
  let flying=false,unroll=false,airtime=0,progress=0,drop=0;
  let leaving=false,flightTime=0;
  let searching=false,turning=false,ack=-1,approachX=null,arm=false,away=0;
  function drone(beat){
    if(beat?.supply){
      ridgePanel=false;camera.zoom=1;camera.clearViewOffset();
      cargo=beat.supply;drawCargo??=makeCatchScene({T,m,deck,box,pole,painted,steel,ink,emit});return;
    }
    if(beat==='called'){leaving=true;waiting.visible=false;offline.visible=true;return;}
    flying=true;flight.visible=true;
    if(beat==='search'){searching=true;return;}
    if(beat==='wave'){arm=true;return;}
    if(beat==='lamp'||beat==='phone'){
      turning=true;ctx.flash=beat;ctx.signalTime=0;return;
    }
    if(beat==='radio'||beat==='ridge')unroll=true;
    if(beat==='ridge'){
      ridgePanel=true;
      // 2부 첫 입력은 1부에서 무전기가 내려온 바로 그 높이에서 시작한다.
      leaving=false;flightTime=0;cable.visible=true;airtime=1.25;
      progress=drop=1;ctx.answered=true;ctx.wave=0;ctx.signalTime=4;
    }
  }
  const ease=x=>x*x*(3-2*x);
  function deliver(dt,z,aperture){
    if(!flying)return 0;
    airtime+=dt;
    if(arm)away=Math.min(1,away+dt*.86);
    if(turning)ctx.signalTime+=dt;
    // 기체가 옆을 지나가다가 빛이 도달한 위치에서만 진행 방향을 바꾼다.
    const pass=clamp(airtime/1.36,0,1);
    const sweep=-.91+1.15*ease(pass)+.61*ease(away)+.056*Math.sin(airtime*1.7);
    if(searching&&turning&&ctx.signalTime>=(ctx.flash==='lamp'?1.43:.57)){
      searching=false;approachX=sweep;ack=0;
    }
    if(ack>=0)ack+=dt;
    if(!searching)progress=Math.min(1,progress+dt*(unroll?1.35:.52));
    // 좁은 화면에서는 아이들의 얼굴을 가리지 않도록 카메라와의 거리를 맞춘다.
    const dist=clamp(.96/aperture,2.22,3.25),nearX=.48*dist/(z+1.33),extra=(dist-2.22)*.35;
    const u=ease(progress),phase=Math.sin(airtime*2.75);
    const farX=(searching?sweep:approachX??-1)*Math.min(4.65,aperture*(13.7+z)*.78);
    const x=farX+(nearX-farX)*u+.49*Math.sin(progress*Math.PI)+phase*.029;
    const y=4.62+(2.155+extra-4.62)*u+.024*Math.sin(airtime*3.4);
    picture.rotation.z=-.095+.12*Math.sin(airtime*3.9)-.21*(1-u);
    print.rotation.y=.11+.26*Math.sin(airtime*2.05);print.rotation.x=.21+.12*Math.sin(airtime*4.3);
    const az=-13.7+(z-dist+13.7)*u;
    airframe.position.set(x,y,az);airframe.rotation.set(.021+.16*(1-u),-.34+.24*u,.056*Math.cos(airtime*2.04));
    for(let i=0;i<rotors.length;i++)rotors[i].rotation.y+=dt*(i%2?-1:1)*(64+i*2.4);
    beacon.scale.setScalar(.12+1.15*(1-u));beacon.material.opacity=(.64+.32*Math.cos(airtime*7))*(1-.78*u);
    if(ack>=0&&ack<1.2){beacon.material.color.setHex(0x7efadc);beacon.material.opacity=.96;}
    else beacon.material.color.setHex(0xffce7e);
    if(unroll&&progress>.79)drop=Math.min(1,drop+dt*1.36);
    const fall=ease(drop),swing=.034*Math.sin(airtime*5.4)*(.46+.54*fall);
    radio.position.set(x+swing,y-.357-(.472+extra)*fall,az+.042+fall*.065);
    radio.rotation.set(.05-.076*fall,-.27+.14*Math.sin(airtime*2.8),-.052+2.2*swing);
    if(leaving){
      // 무전기를 받아 든 뒤 기체는 비탈로 돌아간다. 한 번 짧게 멎었다가 떠난다.
      flightTime+=dt;
      const a=ease(clamp(flightTime/.63,0,1)),b=ease(clamp((flightTime-1.08)/2.74,0,1));
      cable.visible=false;
      const lower=ease(clamp((flightTime-.55)/.63,0,1));
      radio.position.y-=.51*lower;radio.position.z+=lower*.48;
      airframe.position.x-=a*.46+b*2.8;
      airframe.position.z-=a*.91+b*6.4;
      airframe.position.y+=a*.36+b*1.56;
      airframe.rotation.x+=b*.15;
      beacon.material.opacity=flightTime>.65&&flightTime<1.06?.97:.34;
    }
    hook.set(0,.15,0).applyQuaternion(radio.quaternion).add(radio.position);
    winch.set(0,-.115,0).applyQuaternion(airframe.quaternion).add(airframe.position);
    cable.position.copy(winch).lerp(hook,.5);
    cable.scale.y=hook.sub(winch).length();cable.quaternion.setFromUnitVectors(up,hook.normalize());
    return ease(Math.min(1,airtime*.8));
  }
  const ctx={four:true,aftermath:true,firstAid:true};
  function enter(c,flags){
    cargo=null;ridgePanel=false;drawCargo?.(null);camera.zoom=1;camera.clearViewOffset();radio.visible=true;
    leaving=false;flightTime=0;cable.visible=true;
    waiting.visible=true;offline.visible=false;
    flying=unroll=flight.visible=false;airtime=progress=drop=0;
    arm=searching=turning=false;ack=-1;away=0;approachX=null;ctx.flash='';
    ctx.aidStage=flags?.aidStage||0;
    ctx.signalDry=!!flags?.signalDry;ctx.signalTime=0;
    ctx.answered=false;ctx.wave=0;
    c?.stage?.(13,scene,m(-.94),.004,m(-1.55),.36);
    c?.stage?.(1,scene,m(-.034),.004,m(-1.094),.03);
    c?.stage?.(22,scene,m(.921),.004,m(-1.134),-.45);
  }
  function draw(c,dt,t){
    ctx.speaker=window.T30?.story?.S?.speaker??-1;
    if(ctx.speaker===1)ctx.answered=true;
    ctx.wave=clamp(ctx.wave+(arm&&ack<.3?2.6:-1.85)*dt,0,1);
    const ratio=engine.size.w/Math.max(1,engine.size.h);
    const u=clamp(t/2.84,0,1),v=u*u*(3-2*u);
    // 2부 송신 패널에만 적용한다. 건지기와 1부 재시작 시 원래 투영으로 돌아간다.
    camera.aspect=ratio;camera.fov=ratio<1?66:53;
    if(ridgePanel){
      const {w,h}=engine.size;
      camera.zoom=1;
      // field.css .summit과 같은 폭의 오른쪽 패널을 제외한 영역에 드론과 세 사람을 맞춘다.
      if(w>0&&h>0&&h<=620&&ratio>=13/9){
        const card=Math.max(Math.min(300,w*.56),w*.48);
        camera.zoom=clamp((w-card-20)/(.8*h),.6,1);
        camera.setViewOffset(w,h,card/2+.023*h*camera.zoom,-h*.15,w,h);
      }else if(w>0&&h>0&&h<640){
        // 정사각형 근처에서 시야각이 달라져도 상단 버튼과 송신창 사이에 담는다.
        const top=54,bottom=200,span=ratio>=1?.58:.44;
        camera.zoom=clamp((h-top-bottom)/(span*h),.35,1);
        camera.setViewOffset(w,h,0,(bottom-top)/2-.09*h*camera.zoom,w,h);
      }else camera.clearViewOffset();
    }else camera.updateProjectionMatrix();
    const aperture=Math.tan(camera.fov*Math.PI/360)*ratio;
    const z0=Math.max(.36,1.34/aperture-1.1),z=Math.max(1.15,1.71/aperture-1.35);
    camera.position.set(m(.037*Math.sin(t*1.26)),m(.51+1.102*v+.011*Math.sin(t*2)),m(z0+v*(z-z0)));
    const pan=deliver(dt,z,aperture);
    camera.lookAt(0,m(1.395-.2*v+.34*pan),m(-1.36));
    for(const {light,glow} of lamps){
      const bright=.5+.5*Math.sin(t*3.65);
      light.intensity=.18+1.15*bright;glow.material.opacity=.34+.51*bright;
    }
    c?.tickStage?.(dt,t,ctx);
    if(cargo){radio.visible=false;drawCargo(cargo,t,camera,ratio,engine.size.h);}
  }
  return {scene,camera,enter,draw,drone};
}

export async function createEnding(engine) {
  let deck=null,four=false;
  let campOn = false, ct = 0; let scene = null, cam = null, t = 0, on = false, U = null, rain = null, moonG = null, fire = null, fireL = null, still = null, drops = null, camp = null; const N = 260, dummy = new THREE.Object3D();
  const COL = ['#e65aa0', '#2f8fdd', '#6cc5de', '#d3362b', '#e8b900', '#1c9a5b'].map(c => new THREE.Color(c));
  const hill = (x, z) => Math.sin(x * .06 + 1) * 1.6 + Math.sin(z * .05) * 1.8 + Math.sin(x * .17 + z * .11) * .45 - Math.exp(-(x * x + z * z) / 160) * (Math.sin(1) * 1.6);
  function build() {
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0a1226, .0115); scene.environment = engine.scene.environment; scene.environmentIntensity = .06; cam = new THREE.PerspectiveCamera(56, 1, .05, 900); cam.rotation.order = 'YXZ'; U = { uTime: { value: 0 } };
    scene.add(new THREE.HemisphereLight(0x6f8fd0, 0x1a1624, .75)); const key = new THREE.DirectionalLight(0xbfd2ff, 1.7); key.position.set(-30, 40, -60); scene.add(key); const rim = new THREE.DirectionalLight(0x6fffd0, .5); rim.position.set(40, 20, -30); scene.add(rim);
    // 하늘: 별, 은하수, 오로라
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uTime; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = h(vec3(i, 1.)), b = h(vec3(i + vec2(1., 0.), 1.)), c = h(vec3(i + vec2(0., 1.), 1.)), d = h(vec3(i + vec2(1., 1.), 1.)); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); } float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.03) * .25 + vn(p * 4.1) * .125 + vn(p * 8.2) * .0625; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = mix(vec3(.035, .06, .13), vec3(.004, .008, .028), pow(y, .45)); c += vec3(.12, .05, .05) * exp(-y * 12.) * smoothstep(-.6, .9, d.x);
        vec3 q = d * 190.; vec3 id = floor(q); float s = h(id); vec3 f = fract(q) - .5; float st = smoothstep(.32, .0, length(f)) * step(.982, s) * (.35 + .65 * h(id + 3.)) * (.75 + .25 * sin(uTime * 2. + s * 90.)); c += mix(vec3(1., .86, .74), vec3(.72, .86, 1.), h(id + 9.)) * st * 1.5 * smoothstep(0., .12, d.y);
        float mw = exp(-pow((d.x * .55 + d.y * .8 - .3) * 3.6, 2.)); c += vec3(.12, .13, .2) * mw * fb(d.xz * 7. + 3.) * .8;
        float az = atan(d.x, -d.z); for (int i = 0; i < 3; i++) { float k = float(i); float b = fb(vec2(az * 2.1 + k * 4.7 + uTime * .025, k * 3. + uTime * .02)); float yy = .2 + k * .085 + (b - .42) * .55; float w = d.y - yy; float r = .55 + .45 * vn(vec2(az * 46. + k * 11. + uTime * .5, uTime * .15)); float a = smoothstep(-.012, .012, w) * exp(-max(w, 0.) * (8.5 - k * 1.5)) * r * (.25 + 1.3 * b); c += mix(vec3(.08, 1.0, .56), vec3(.6, .22, .95), clamp(w * 5.5, 0., 1.)) * a * (.5 - k * .1); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sky.renderOrder = -10; scene.add(sky);
    // 부서진 달
    moonG = new THREE.Group(); const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 512; const g = mc.getContext('2d'); g.fillStyle = '#b9bcc4'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${70 + hash(i, 1) * 40 | 0},${74 + hash(i, 1) * 40 | 0},${90 + hash(i, 1) * 40 | 0},.16)`; g.beginPath(); g.ellipse(hash(i, 2) * 1024, hash(i, 3) * 512, 30 + hash(i, 4) * 110, 20 + hash(i, 5) * 60, hash(i, 6) * 3, 0, 7); g.fill(); } for (let i = 0; i < 420; i++) { const x = hash(i, 7) * 1024, y = hash(i, 8) * 512, r = 2 + hash(i, 9) ** 5 * 34; g.fillStyle = 'rgba(60,62,76,.32)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = Math.max(.8, r * .12); g.beginPath(); g.arc(x, y, r, 2.4, 5.2); g.stroke(); }
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; const cut = `float cn(vec3 p){ return sin(p.x * 9.1 + p.y * 3.) * .045 + sin(p.y * 14.3 - p.z * 6.) * .035 + sin(p.z * 21. + p.x * 13.) * .02; }`;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: { map: { value: mt } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; varying vec3 vP; varying vec2 vUv; ${cut} void main(){ vec3 p = normalize(vP); float c = dot(p, normalize(vec3(.78, .42, .34))) + cn(p) - .36; if (c > 0.) discard; vec3 L = normalize(vec3(-.5, .35, .8)); float l = clamp(dot(p, L), 0., 1.); vec3 col = texture2D(map, vUv).rgb * (pow(l, .7) * 1.35 + .05); float e = smoothstep(-.09, 0., c); col = mix(col, vec3(2.6, .85, .3), e * e * .95); if (!gl_FrontFacing) { float hot = exp(-length(vP) * 0.) * .8; col = mix(vec3(.75, .16, .05), vec3(.1, .03, .03), smoothstep(-.7, .5, p.y)) * hot; } gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); moonG.add(moon); const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .7, .22), fog: false })); core.position.set(.08, .05, .05); moonG.add(core);
    const dg = new THREE.DodecahedronGeometry(1, 0), dm = new THREE.MeshStandardMaterial({ color: 0xaab0bd, roughness: 1, flatShading: true, fog: false, emissive: 0x2a2f3a }), deb = new THREE.InstancedMesh(dg, dm, 520); for (let i = 0; i < 520; i++) { const near = i < 170, a = near ? hash(i, 1) * 1.7 - .55 : hash(i, 1) * Math.PI * 2, r = near ? .75 + hash(i, 2) * 1.05 : 1.75 + hash(i, 2) * 1.3, th = near ? (hash(i, 3) - .5) * .75 : (hash(i, 3) - .5) * .1, sz = near ? .012 + hash(i, 4) ** 3 * .13 : .006 + hash(i, 4) ** 4 * .05; if (near) dummy.position.set(Math.cos(a) * r, Math.sin(a) * r * .85, th + .2); else { dummy.position.set(Math.cos(a) * r, Math.sin(a) * r * .24 + Math.cos(a) * r * .28, Math.sin(a) * r * .9 + th); } dummy.rotation.set(i, i * 2, i * 3); dummy.scale.set(sz, sz * (.6 + hash(i, 5) * .6), sz * .9); dummy.updateMatrix(); deb.setMatrixAt(i, dummy.matrix); } moonG.add(deb);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: engine.tex.load('assets/tex/glow.webp', true), color: 0x9db8ff, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5, fog: false })); gl.scale.setScalar(5.2); moonG.add(gl); moonG.scale.setScalar(62); moonG.position.set(95, 128, -330); scene.add(moonG);
    // 땅
    const tg = new THREE.PlaneGeometry(420, 420, 150, 150).rotateX(-Math.PI / 2), P = tg.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hill(P.getX(i), P.getZ(i)) - Math.max(0, Math.hypot(P.getX(i), P.getZ(i)) - 60) * .02); tg.computeVertexNormals(); const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) * .16, P.getZ(i) * .16); const gm = engine.tex.mat('ballast', { bake: false, color: 0x6d6a72, normalScale: new THREE.Vector2(1.4, 1.4) }); scene.add(new THREE.Mesh(tg, gm));
    const rm = engine.tex.mat('rock', { bake: false, color: 0x77757c }), rk = new THREE.InstancedMesh(dg, rm, 240); for (let i = 0; i < 240; i++) { const a = hash(i, 11) * 6.28, r = 7 + hash(i, 12) * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .15 + hash(i, 13) ** 3 * 2.2; dummy.position.set(x, hill(x, z) + s * .2, z); dummy.rotation.set(i, i * 1.7, i * .6); dummy.scale.set(s, s * .65, s * .9); dummy.updateMatrix(); rk.setMatrixAt(i, dummy.matrix); } scene.add(rk);
    // 불 꺼진 도시
    const bm = new THREE.MeshStandardMaterial({ color: 0x0b0e18, roughness: 1 }), bl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), bm, 190); for (let i = 0; i < 190; i++) { const x = -190 + hash(i, 21) * 380, z = -150 - hash(i, 22) * 60, h = 8 + hash(i, 23) ** 2.4 * 50 * Math.exp(-((x + 20) ** 2) / 14000); dummy.position.set(x, -6, z); dummy.rotation.set((hash(i, 24) - .5) * .05, hash(i, 25), (hash(i, 26) < .16 ? (hash(i, 27) - .5) * .5 : 0)); dummy.scale.set(4 + hash(i, 28) * 7, h, 4 + hash(i, 29) * 7); dummy.updateMatrix(); bl.setMatrixAt(i, dummy.matrix); } scene.add(bl);
    // 선로와 기운 전차선 기둥
    const sm = engine.tex.mat('metal_dark', { bake: false, color: 0x9a9fa8 }); for (let k = 0; k < 6; k++) { const x = 12 + k * 5, z = -12 - k * 16, gy = hill(x, z), p = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.13, .18, 9, 8), sm); c.position.y = 4.5; const a = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 4.6, 6), sm); a.rotation.z = Math.PI / 2; a.position.set(-2, 8.2, 0); p.add(c, a); p.position.set(x, gy - .2, z); p.rotation.set((hash(k, 1) - .5) * .3, 0, (hash(k, 2) - .5) * .5); scene.add(p); }
    // 해치
    const rust = engine.tex.mat('rust', { bake: false }), h = new THREE.Group(), rim2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, .4, 28, 1, true), rust), rt = new THREE.Mesh(new THREE.TorusGeometry(1.25, .08, 8, 30).rotateX(Math.PI / 2), rust); rt.position.y = .2; const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .13, 28), rust); lid.position.set(-2.05, .85, 0); lid.rotation.z = 1.05; const hole = new THREE.Mesh(new THREE.CircleGeometry(1.24, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x020203 })); hole.position.y = .02; h.add(rim2, rt, lid, hole); for (const s of [-.3, .3]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.7, 8), sm); q.position.set(s, .5, -1.0); h.add(q); } h.position.set(-3.2, hill(-3.2, 1.2) + .1, 1.2); scene.add(h);
    // 야영지: 배낭 둘, 목도리, 돌 화덕, 태양열 증류기, 찌그러진 주전자
    camp = new THREE.Group(); const cx = 2.4, cz = -1.4, gy = hill(cx, cz); camp.position.set(cx, gy, cz); const M = (c, r = .8, me = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me }); const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); camp.add(q); return q; };
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(new THREE.DodecahedronGeometry(.16, 0), rm, Math.cos(a) * .55, .08, Math.sin(a) * .55, i, i * 2, i); } for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.03, .045, .75, 6), M(0x5a4030), Math.cos(i) * .06, .2, Math.sin(i) * .06, Math.cos(i * 1.05) * .9, 0, Math.sin(i * 1.05) * .9);
    for (const [x, c] of [[1.7, 0x2e4470], [2.35, 0x5c2a3e]]) { add(new THREE.CapsuleGeometry(.24, .3, 5, 12), M(c), x, .4, .55, 0, .3, 0); add(new THREE.CapsuleGeometry(.15, .16, 4, 10), M(c), x - .06, .28, .82, 0, .3, 0); } const sc = M(0xd9261c, .95); add(new THREE.TorusGeometry(.24, .065, 8, 18), sc, 1.7, .66, .55, 1.4, 0, .1); add(new THREE.BoxGeometry(.13, .5, .035), sc, 1.62, .42, .86, .1, .2, .05); add(new THREE.CylinderGeometry(.14, .19, .28, 16), M(0x6d7278, .75, .35), -.85, .16, .5, .1, 0, .12);
    still = new THREE.Group(); still.position.set(-1.7, .02, -1.0); const pit = new THREE.Mesh(new THREE.CircleGeometry(.85, 26).rotateX(-Math.PI / 2), M(0x18151a, 1)); const sheet = new THREE.Mesh(new THREE.ConeGeometry(.95, .3, 30, 6, true).rotateX(Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, roughness: .1, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false })); sheet.position.y = .1; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.09), rm); st.position.y = .02; still.add(pit, sheet, st); drops = new THREE.Group(); for (let i = 0; i < 46; i++) { const a = hash(i, 71) * 6.28, r = .15 + hash(i, 72) * .75, q = new THREE.Mesh(new THREE.SphereGeometry(.014 + hash(i, 73) * .012, 6, 5), M(0xcfeaff, .05)); q.position.set(Math.cos(a) * r, .24 - (1 - r / .95) * .3, Math.sin(a) * r); drops.add(q); } still.add(drops); camp.add(still); scene.add(camp);
    fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: engine.tex.load('assets/tex/glow.webp', true), color: new THREE.Color(3, 1.2, .3), blending: THREE.AdditiveBlending, depthWrite: false })); fire.scale.set(.62, .95, 1); fire.position.set(cx, gy + .42, cz); fire.visible = false; scene.add(fire); fireL = new THREE.PointLight(0xff8a3c, 0, 14, 2); fireL.position.set(cx, gy + .8, cz); scene.add(fireL);
    // 비처럼 내리는 돌
    rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(.02, .16, 1, 5, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N); for (let i = 0; i < N; i++) rain.setColorAt(i, COL[i % 6].clone().multiplyScalar(2.6)); rain.frustumCulled = false; scene.add(rain);
    const gs = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshBasicMaterial({ fog: true }), 90); for (let i = 0; i < 90; i++) { const a = hash(i, 81) * 6.28, r = 5 + hash(i, 82) ** .8 * 55, x = Math.cos(a) * r, z = Math.sin(a) * r; dummy.position.set(x, hill(x, z) + .08, z); dummy.rotation.set(i, i, 0); dummy.scale.setScalar(.5 + hash(i, 83)); dummy.updateMatrix(); gs.setMatrixAt(i, dummy.matrix); gs.setColorAt(i, COL[i % 6].clone().multiplyScalar(2.4)); } scene.add(gs);
    api.anchors = { fire: { x: cx, y: gy + .4, z: cz }, still: { x: cx - 1.7, y: gy + .3, z: cz - 1 }, seat: { x: cx, y: gy, z: cz + 1.6 } }; setStill(0); setFire(false);
  }
  function setFire(v) { if (fire) { fire.visible = !!v; fireL.intensity = v ? 26 : 0; } } function setStill(s) { if (still) { still.visible = s > 0; drops.visible = s > 1; } }
  const chars = () => window.T30 && window.T30.chars;
  function frame(dt) {
    if(four){t+=dt;deck.draw(chars(),dt,t);return;}
    t += dt; U.uTime.value = t; const k = clamp(t / 16, 0, 1), e = k * k * (3 - 2 * k), z = engine.size; cam.aspect = z.w / z.h; const tall = cam.aspect < 1; cam.fov = tall ? 74 : 56; cam.updateProjectionMatrix();
    const x0 = -3.2, y0 = hill(-3.2, 1.2) + .5; if (campOn) { const a = api.anchors.fire; ct += dt; const s = clamp(ct / 10, 0, 1); cam.position.set(a.x - .28 + Math.sin(t * .13) * .08, a.y + m(.5) + Math.sin(t * .21) * .03, a.z + 2.3 - s * .3); cam.rotation.set(tall ? -.07 : -.035, .03 + Math.sin(t * .11) * .02, 0); if (tall) cam.fov = 62; cam.updateProjectionMatrix(); } else cam.position.set(x0 + e * 2.7 + Math.sin(t * .13) * .12, y0 + e * 1.75 + Math.sin(t * .21) * .05, 3.0 + e * 2.7); if (!campOn) cam.rotation.set(.62 - e * .5 + Math.sin(t * .17) * .008, -.16 - e * .1, 0);
    moonG.rotation.set(.1, t * .006, .05); for (let i = 0; i < N; i++) { const far = i > 60, sp = 5 + hash(i, 31) * 8, h = 120, y = h - ((t * sp + hash(i, 32) * h) % h), x = (hash(i, 33) - .5) * (far ? 260 : 60) + y * .22, zz = -6 - hash(i, 34) * (far ? 190 : 46); dummy.position.set(x, y - 3, zz); dummy.rotation.set(0, 0, -.22); const s = far ? 1.7 : .8; dummy.scale.set(s, (far ? 9 : 4.5) * (.6 + hash(i, 35)), s); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix); } rain.instanceMatrix.needsUpdate = true;
    if (fire.visible) { fire.scale.y = .95 + Math.sin(t * 13) * .1; fireL.intensity = 24 + Math.sin(t * 17) * 4 + Math.sin(t * 7) * 3; }
    const c = chars(); if (c && c.tickStage) c.tickStage(dt, t);
  }
  const api = { anchors: null, setFire, setStill, get camera() { return four?deck.camera:cam; }, get scene() { return four?deck.scene:scene; },
    drone(beat){if(four&&on){deck.drone(beat);if(beat==='ridge'){t=4;frame(.001);}}},
    // 야영지: 불 건너편에 리안이 앉아 있다
    setCamp() { campOn = true; ct = 0; const c = chars(), a = api.anchors.fire; if (c && c.stage) c.stage(1, scene, a.x - .95, hill(a.x - .95, a.z - .5) + .02, a.z - .5, .42, 'sit'); },
    show(data={}) {
      if(on)api.hide();
      four=!!data.four;t=0;on=true;campOn=false;
      if(four){
        deck??=rescueDeck(engine);
        engine.alt={scene:deck.scene,camera:deck.camera};
        deck.enter(chars(),data.ridgeTrail??window.T30?.story?.S?.flags);frame(.001);return;
      }
      if(!scene)build();setStill(0);setFire(false);engine.alt={scene,camera:cam};
      const c=chars();if(c&&c.stage){const x=.55,z=.2;c.stage(1,scene,x,hill(x,z)+.02,z,2.75);}
      frame(.001);
    },
    hide() { on = false; engine.alt = null; const c = chars(); if (c && c.unstage) c.unstage(); }, update(dt) { if (on) frame(dt); } };
  return api;
}
