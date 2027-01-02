// 1부 터널 사고의 외형 변화. 애니메이션 전의 모델 좌표를 써서 상처와 먼지가 피부에 붙어 움직인다.
import {THREE as T} from './lib.js';
import {BI} from './charanim.js';
import {studentStyles} from './outfits.js';

const TILE=176, COLS=6, ROWS=5;
const ramp=x=>Math.max(0,Math.min(1,x));
function random(seed){
  let n=seed;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
function texture(data,w,h){
  const map=new T.DataTexture(data,w,h,T.RGBAFormat);
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

// 섬유에 밴 그을음, 말라붙은 진흙, 가는 석회 가루를 서로 다른 크기로 찍는다.
function ashTile(){
  const side=256,pixels=new Uint8Array(side*side*4),rand=random(211);
  const noise=Float32Array.from({length:side*side},()=>rand());
  function level(x,y,cell){
    const i=x/cell|0,j=y/cell|0,n=side/cell,dx=x/cell-i,dy=y/cell-j;
    const a=i+side*j,b=(i+1)%n+side*j,c=i+side*((j+1)%n),d=(i+1)%n+side*((j+1)%n);
    return (noise[a]*(1-dx)+noise[b]*dx)*(1-dy)+(noise[c]*(1-dx)+noise[d]*dx)*dy;
  }
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const j=4*(y*side+x),fine=rand(),grain=level(x,y,2);
    pixels[j]=255*(level(x,y,32)*.48+level(x,y,8)*.28+grain*.13+fine*.11);
    pixels[j+1]=255*(level(x,y,4)*.64+fine*.36);
    pixels[j+2]=255*ramp((grain*.57+fine*.43-.81)*10);
    pixels[j+3]=255*fine;
  }
  return texture(pixels,side,side);
}

// 한 칸은 눈높이를 원점으로 한 176mm 사각형. 채널별로 재, 멍, 처치용 밴드, 가루를 저장한다.
// 9종 모델의 눈동자·흰자 최저점은 눈 본보다 14~25mm 아래다. 눈 주변과 입은 마스킹한다.
function faceSheet(){
  const W=TILE*COLS,H=TILE*ROWS,pixels=new Uint8Array(W*H*4);
  for(let id=0;id<COLS*ROWS;id++){
    const rand=random(9173+id*5101),ox=id%COLS*TILE+TILE/2,oy=Math.floor(id/COLS)*TILE+TILE/2;
    const side=((id*7+3)%13)<6?-1:1;
    function paint(x,y,channel,strength){
      if(Math.abs(x)>83||Math.abs(y)>82||(y>-27&&y<20)||(Math.abs(x)<28&&y<-41))return;
      const k=4*((oy+y)*W+ox+x)+channel;
      pixels[k]=Math.round(255-(255-pixels[k])*(1-ramp(strength)));
    }
    function dab(cx,cy,w,h,a,ch,opacity,hard=.08){
      const cs=Math.cos(a),sn=Math.sin(a);
      const rx=Math.ceil(Math.abs(w*cs)+Math.abs(h*sn)+2),ry=Math.ceil(Math.abs(w*sn)+Math.abs(h*cs)+2);
      for(let x=Math.floor(cx)-rx;x<=cx+rx;x++)for(let y=Math.floor(cy)-ry;y<=cy+ry;y++){
        const dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/w,v=(dy*cs-dx*sn)/h;
        const t=ramp((1-u*u-v*v)/(1-hard));
        if(t>0)paint(x,y,ch,opacity*t*(.42+.58*rand()));
      }
    }
    function smear(x,y,w,h,angle,opacity){
      const cs=Math.cos(angle),sn=Math.sin(angle);
      dab(x,y,w,h,angle,0,opacity*.59);
      for(let i=0;i<28;i++){
        const u=(rand()-.5)*w*1.7,v=(rand()-.5)*h*1.7;
        dab(x+u*cs-v*sn,y+u*sn+v*cs,1+rand()*w*.40,.6+rand()*2.05,angle+rand()*.51-.25,0,opacity*(.16+rand()*.44));
      }
      for(let j=0;j<64;j++){
        const u=(rand()-.5)*w*2.32,v=(rand()-.5)*h*2.30;
        paint(Math.round(x+cs*u-sn*v),Math.round(y+sn*u+cs*v),j%5?0:3,opacity*(.4+rand()*.57));
      }
    }
    const cheek=side*(42+rand()*6),y=-40-rand()*9,tilt=side*(.22+rand()*.4);
    smear(cheek,y,22+rand()*6,9+rand()*5,tilt,.88);
    smear(-side*(46+rand()*12),-35-rand()*14,13+rand()*7,6+rand()*6,-tilt*.55,.52+rand()*.27);
    smear((rand()-.5)*102,28+rand()*18,24,13,-tilt,.7);
    smear(side*(17+rand()*20),-69,14,6,-tilt,.41);
    if(id%4!==0)smear(-side*13,-32,11,4,.18*side,.38);
    // 모서리 쓸림은 선홍색 대신 눌린 자줏빛으로 얇게, 학생마다 방향과 폭을 달리한다.
    const cx=-side*44,cy=-40-rand()*6,angle=-side*(.21+rand()*.23);
    if(id%5!==2){
      dab(cx,cy,18,10,angle,1,.48);
      dab(cx,cy,11,1.65,angle,1,.98,.58);
      dab(cx+3,cy-3.6,6.2,1.2,angle+.08,1,.73,.4);
    }
    // 볼에 붙이는 작은 반창고. 종이 테이프의 천공과 흰 패드를 따로 그린다.
    if(id%4===1||id===6||id===13||id===22){
      const cs=Math.cos(angle),sn=Math.sin(angle);
      for(let x=-63;x<=63;x++)for(let y=-62;y<=-26;y++){
        const u=Math.abs((x-cx)*cs+(y-cy)*sn),v=Math.abs((y-cy)*cs-(x-cx)*sn);
        const edge=Math.hypot(Math.max(0,u-12),Math.max(0,v-3))-3;
        if(edge>.6)continue;
        const hole=Math.abs(u-10)<.7&&Math.abs(v-2)<.72;
        paint(x,y,2,ramp(.75-edge)*(edge>-.78?.23:hole?.31:u<5.6?.89+rand()*.105:.52+rand()*.1));
      }
    }
  }
  return texture(pixels,W,H);
}

// MToon 조명 계산과 기존 1인칭 노출 보정 직후, 톤 매핑 전에 한 번만 적용한다.
const common=`
varying vec3 vDebrisRest;
uniform vec4 uDebrisSize;    // 눈높이, 손목의 좌우 거리, 손목 높이, 무릎 높이
uniform vec4 uDebrisLook;    // 좌우, 패턴 시드, 거즈 종류, 먼지 농도
uniform float uDebrisCare;
uniform float uDebrisInjury;
uniform float uDebrisGlove;
uniform sampler2D uDebrisMap;
`;
const face=`
uniform vec2 uDebrisTile;
uniform vec2 uDebrisTear;
vec3 debrisShade(vec3 lit){
  vec3 p=vDebrisRest;
  vec2 xy=vec2(p.x,p.y-uDebrisSize.x);
  vec2 uv=(uDebrisTile+clamp(xy/.176+.5,.009,.991))/vec2(6.,5.);
  vec4 mask=texture2D(uDebrisMap,uv)*smoothstep(.018,.059,p.z);
  float soot=mask.r*(1.-.29*uDebrisCare);
  vec3 painted=lit*mix(vec3(1.),vec3(.125,.121,.119),min(1.,soot*1.29));
  painted*=mix(vec3(1.),vec3(.72,.25,.32),min(1.,mask.g*1.19));
  painted+=mask.a*(.016+lit*.11);
  float dressing=mask.b*uDebrisCare;
  vec3 pad=mix(vec3(.69,.52,.34),vec3(.99,.97,.88),smoothstep(.61,.84,dressing));
  pad*=smoothstep(.08,.47,dressing)*.7+.30;
  float light=min(1.3,lit.r*.76+lit.g*.32+.038);
  // 눈 아래 소량의 물기가 재를 닦아 낸 선과 가장자리의 반사광. 밴드와는 반대편 볼이다.
  float flow=(-xy.y-.021)/uDebrisTear.y;
  float bounded=clamp(flow,0.,1.);
  float path=xy.x*sign(uDebrisTear.x)-.056+.005*bounded+.002*sin(bounded*4.3);
  float line=(1.-smoothstep(.0006,.0025,abs(path)))*(1.-smoothstep(.89,1.03,flow))*smoothstep(-.06,.12,flow);
  float bead=length(vec2(path,(flow-1.)*.024));
  float wet=abs(uDebrisTear.x)*(1.-.76*uDebrisCare)*smoothstep(.032,.06,p.z);
  float pearl=1.-smoothstep(.001,.0032,bead);
  painted=mix(painted,lit*vec3(.91,.97,1.04),max(line,pearl)*wet*.78);
  painted+=vec3(.17,.20,.23)*wet*(.62*line+pearl)*min(1.,light*2.);
  return mix(painted,pad*light,smoothstep(.07,.30,dressing));
}
`;
const clothing=`
vec3 debrisShade(vec3 lit){
  vec3 p=vDebrisRest;float side=uDebrisLook.x;
  vec3 q=vec3(abs(p.x),p.y,p.z);
  float wrist=q.x-uDebrisSize.y;
  float knee=q.y-uDebrisSize.w;
  vec2 uv=(p.xy+vec2(.43,-.72)*p.z)*vec2(1.36,1.77)+uDebrisLook.y;
  vec4 grain=texture2D(uDebrisMap,uv);
  vec4 fine=texture2D(uDebrisMap,uv*2.42+vec2(.126,.428));
  float shoulder=1.-smoothstep(.07,.245,length(vec2(p.x-side*.145,p.y-uDebrisSize.z+.044)));
  float arms=smoothstep(-.27,.025,wrist);
  float legs=1.-smoothstep(.03,.16,abs(knee));
  float shoes=1.-smoothstep(.08,.255,q.y);
  float zone=.27+.65*max(shoulder,max(arms,max(legs,shoes)));
  float soot=smoothstep(.33,.70,grain.r*.70+fine.r*.30);
  float ash=smoothstep(.49,.75,grain.r*.49+fine.g*.51);
  float level=dot(lit,vec3(.31,.56,.13));
  float fade=zone*uDebrisLook.w*(1.-.14*uDebrisCare);
  float dull=clamp(fade*(soot*.71+fine.b*.35+grain.g*.21),0.,.9);
  vec3 dust=mix(lit,lit*vec3(.24,.21,.19),dull);
  float chalk=fade*(ash*.47+grain.b*.69+fine.b*.43);
  dust+=vec3(.91,.82,.71)*chalk*(.156+.16*min(level,1.));
  #ifdef DEBRIS_SKIN
    // 수복 전에는 손등에 얼룩과 살짝 쓸린 자국, 수복 뒤에는 그 손목에 감은 천이 보인다.
    float hand=smoothstep(-.096,.027,wrist);
    dust*=1.-hand*(.18+.35*soot);
    float scuff=1.-smoothstep(.002,.009,abs(wrist-.043+.29*(q.z-.02)));
    dust*=1.-vec3(.09,.37,.29)*scuff*smoothstep(.28,.63,grain.g);
    // 겨울이 구급함에서 꺼낸 장갑은 이미 있는 손가락 관절에 맞춰 늘어난다.
    float cuff=smoothstep(-.056,-.052,wrist);
    vec3 glove=vec3(.65,.88,.95)*(.38+.63*min(level,.96))*(1.-.16*(1.-smoothstep(.0,.005,abs(wrist+.045))));
    dust=mix(dust,glove,uDebrisGlove*cuff);
  #endif
  float oneSide=smoothstep(.001,.034,p.x*side);
  float gauze=0.;
  if(uDebrisLook.z<.5)gauze=abs(wrist+.014)-.024;
  else if(uDebrisLook.z<1.5)gauze=abs(knee+.022)-.041;
  else gauze=1.;
  float wrap=uDebrisCare*oneSide*(1.-smoothstep(-.0015,.0015,gauze));
  float seam=smoothstep(.84,.98,cos(412.*gauze+61.*p.z));
  vec3 cotton=vec3(.95,.906,.793)*(.76+.18*fine.a-.28*seam);
  // 차민서의 왼쪽 소매. UV가 뒤집히거나 팔이 돌아가도 원단의 같은 자리에 얼룩이 남는다.
  if(uDebrisInjury>.5&&p.x>0.){
    float outside=(wrist+.078+.009*sin(84.*p.z))/.065;
    float across=(q.y-uDebrisSize.z+.002)/.085;
    float edge=length(vec2(outside,across))+.43*(fine.r-.5)+.23*(grain.g-.5);
    float damp=1.-smoothstep(.85,1.14,edge);
    float dry=1.-smoothstep(.64,.93,edge);
    vec3 stain=mix(vec3(.093,.014,.025),vec3(.38,.031,.04),.22+fine.r*.62);
    dust=mix(dust,dust*vec3(.63,.34,.32),damp);
    dust=mix(dust,stain*(.21+.86*min(level,1.1)),.92*dry);
  }
  return mix(dust,cotton*(.215+.65*min(level,.94)),wrap);
}
`;
const hair=`
vec3 debrisShade(vec3 lit){
  vec3 p=vDebrisRest;
  vec4 grit=texture2D(uDebrisMap,(p.xy+vec2(.67,-.43)*p.z)*3.13+uDebrisLook.y);
  float side=smoothstep(.003,.09,p.x*uDebrisLook.x);
  float dust=(.30+.41*side)*smoothstep(.26,.74,grit.r);
  return lit*(1.-dust*.29)+vec3(.097,.083,.071)*dust*(.66+grit.b+.23*grit.a);
}
`;
// 0형과 1형 VRM을 같은 기준으로 다룬 뒤 모델 로컬 좌표로 되돌려 스키닝한다.
// 눈 위쪽 잔머리는 위로만 들리고 옆머리는 귀 밖으로 흐트러진다.
const ruffle=`
  vec3 afP=vDebrisRest-vec3(0.,uDebrisSize.x,0.);
  float afS=uDebrisLook.y*24.1;
  float afEdge=smoothstep(.046,.095,abs(afP.x));
  float afTip=smoothstep(.021,.085,afP.y);
  float afFront=smoothstep(.04,.105,afP.z);
  float afClump=sin(afP.x*112.+afP.z*27.+afS);
  float afWisp=sin(afP.y*47.+afP.z*118.+afS);
  vec3 afPush=vec3(
    afEdge*sign(afP.x)*(.004+.006*afWisp)+afFront*afTip*afClump*.008,
    afTip*(.005+.005*afClump)+afEdge*afWisp*.004,
    afEdge*(.007*afClump)+afFront*afTip*(.003+.005*afWisp));
  afPush*=1.-uDebrisHat*smoothstep(.023,.075,afP.y);
  transformed+=afPush*mat3(uDebrisFrame);
`;

function region(mt){
  const n=mt?.name||'';
  if(/_HAIR(?:_|\b)/i.test(n))return 'hair';
  if(mt?.isOutline)return null;
  if(/Face_\d+_SKIN/i.test(n))return 'face';
  if(/Body_\d+_SKIN/i.test(n))return 'skin';
  if(/_CLOTH/i.test(n))return 'cloth';
  return null;
}

function copyForDebris(source,kind,frame,person,maps,aid){
  const mt=source.clone(),isHair=kind==='hair',isFace=kind==='face';
  mt.name=source.name;
  if(source.isOutline){mt.isOutline=true;mt.side=source.side;}
  mt.update?.(0);
  const shader=isFace?face:isHair?hair:clothing;
  const values={
    uDebrisFrame:{value:frame}, uDebrisSize:{value:person.size},
    uDebrisLook:{value:person.look}, uDebrisHat:{value:person.hat},
    uDebrisTile:{value:person.tile}, uDebrisCare:aid,uDebrisTear:{value:person.tear},
    uDebrisInjury:person.injury,uDebrisGlove:person.glove,
    uDebrisMap:{value:isFace?maps.faces:maps.ash}
  };
  const key=source.customProgramCacheKey.bind(source);
  mt.customProgramCacheKey=()=>key()+'|t30-wreck-'+kind;
  mt.onBeforeCompile=(sh,renderer)=>{
    // MToon의 defines, 기존 softClip/1인칭 dimNear 보정을 살린다.
    source.onBeforeCompile(sh,renderer);
    Object.assign(sh.uniforms,values);
    sh.vertexShader=sh.vertexShader.replace('void main()',`
      varying vec3 vDebrisRest;
      uniform mat4 uDebrisFrame;
      uniform vec4 uDebrisSize;
      uniform vec4 uDebrisLook;
      uniform float uDebrisHat;
      void main()`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vDebrisRest=(uDebrisFrame*vec4(position,1.)).xyz;\n'+(isHair?ruffle:''));
    if(!source.isOutline){
      const prefix=kind==='skin'?'#define DEBRIS_SKIN\n':'';
      sh.fragmentShader=sh.fragmentShader.replace('void postCorrection()',prefix+common+shader+'\nvoid postCorrection()');
      sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',
        'gl_FragColor.rgb=debrisShade(gl_FragColor.rgb);\n#include <tonemapping_fragment>');
    }
  };
  return mt;
}

// VRoid의 '슬픔'과 '놀람'은 눈썹과 동시에 입을 벌린다. 사고 장면에서는 아래 얼굴만
// 다문 입 모프로 바꿔 두고 'aa'는 그대로 둬서 실제 목소리에 맞춰 입이 움직이게 한다.
function closedLips(md,i,mesh){
  const ex=md.expr;
  if(!ex?.angry||!mesh.geometry?.morphTargetsRelative)return null;
  const index=name=>ex[name]?.find(b=>b.mesh===i)?.index;
  const angry=index('angry'),sad=index('sorrow'),shock=index('surprised');
  if([angry,sad,shock].some(k=>k==null))return null;
  const g=mesh.geometry.clone(),p=g.attributes.position,frame=md.list[i].matrixWorld;
  const v=new T.Vector3(),src=new T.Vector3(),target=new T.Vector3();
  for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(frame);
    const w=ramp((md.eyeHeight-v.y-.026)/.016)*ramp((.065-Math.abs(v.x))/.023);
    if(w===0)continue;
    for(const attrs of [g.morphAttributes.position,g.morphAttributes.normal]){
      if(!attrs?.[angry])continue;
      src.fromBufferAttribute(attrs[angry],j);
      for(const k of [sad,shock]){
        if(!attrs[k])continue;
        target.fromBufferAttribute(attrs[k],j).lerp(src,w);
        attrs[k].setXYZ(j,target.x,target.y,target.z);
      }
    }
  }
  return g;
}

// 얇은 천의 양면을 한 번에 만든다. 가장자리의 접힘과 주름은 실루엣에도 남긴다.
function fabric(parent,name,across,down,sample,owned,foil=false){
  const pos=[],rgb=[],tri=[],p=new T.Vector3(),color=new T.Color();
  for(let j=0;j<=down;j++)for(let i=0;i<=across;i++){
    sample(i/across,j/down,p,color);
    pos.push(p.x,p.y,p.z);rgb.push(color.r,color.g,color.b);
    if(i&&j){
      const d=j*(across+1)+i,a=d-across-2;
      tri.push(a,a+1,d,a,d,d-1);
    }
  }
  const meshData=new T.BufferGeometry();
  meshData.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  meshData.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  meshData.setIndex(tri);meshData.computeVertexNormals();
  const mt=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:foil?.59:.95,metalness:foil?.18:0,emissive:foil?0x100e09:0x0c0806});
  const cloth=new T.Mesh(meshData,mt);
  cloth.name=name;cloth.visible=false;cloth.receiveShadow=true;
  parent.add(cloth);owned.add(meshData);owned.add(mt);
  return cloth;
}

// 장갑이나 손목에 붙이지 않고 팔꿈치와 손목 사이의 소매 곡면을 감싼다.
function dressing(c,attach,owned,fastened){
  const arm=attach(c.inst,'leftLowerArm');
  if(!arm)return null;
  const md=c.model,elbow=new T.Vector3().fromArray(md.restPos,BI.leftLowerArm*3);
  const axis=new T.Vector3().fromArray(md.restPos,BI.leftHand*3).sub(elbow);
  const length=axis.length(),rand=random(16221),wet=new T.Color(0x8f3f41);
  const band=fabric(arm,fastened?'MinseoWrap':'MinseoPad',64,32,(u,v,p,color)=>{
    const a=u*2*Math.PI,cs=Math.cos(a),sn=Math.sin(a);
    const border=Math.min(v,1-v);
    const seam=fastened?Math.pow(.5+.5*Math.cos(2*a+v*19),10):0;
    const hem=ramp(1-border*17);
    const width=fastened?.109:.089;
    const x=length*.617+(v-.5)*width+.0028*sn+.0016*Math.cos(a*3);
    const cuff=ramp((x-.135)/.051);
    const r=.067-.008*cs-.009*sn-.009*cuff+.0019*Math.sin(5*a+v*2)
      +.0018*seam-.013*hem+(fastened?0:.004);
    const pad=Math.pow(Math.sin(a+.27),4)*Math.sin(v*Math.PI);
    p.set(x,cs*(r+.003*pad),sn*(r+.005*pad));
    const center=Math.hypot((v-.46)*3.5,(cs-.12)*1.35)+.19*Math.sin(a*8+v*15)+.2*rand();
    const seep=ramp(((fastened?.93:1.03)-center)*2.36);
    color.setHex(fastened?0xf2e8d2:0xfff8ea).lerp(wet,seep*(fastened?.50:.76));
    color.multiplyScalar(.94+.075*rand()+.043*Math.sin(v*96)-.24*seam-.19*hem);
  },owned);
  band.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),axis.normalize());
  return band;
}

// 은박 보온포는 무릎 위를 둥글게 돌아 발등까지 내려온다. 허벅지 사이와 두 옆단은 아래로 처진다.
function thermalSheet(c,owned){
  const rand=random(3037),curve=new T.CatmullRomCurve3([
    [0,.518,.079],[0,.565,.139],[0,.589,.226],[0,.577,.308],[0,.502,.354],
    [0,.412,.347],[0,.300,.301],[0,.205,.267],[0,.119,.267]
  ].map(a=>new T.Vector3(...a)));
  return fabric(c.inst.root,'YuchanBlanket',48,36,(u,v,p,color)=>{
    const f=2*u-1,m=Math.abs(f),edge=Math.min(v,1-v,u,1-u);
    const side=ramp((m-.54)/.46),drop=side*side*(3-2*side);
    const hollow=Math.exp(-f*f*19);
    const fold=.009*Math.sin(20*f+4*v)+.006*Math.sin(36*f-v*2)+.004*Math.sin(60*f+v*11);
    const creases=Math.cos(f*32+v*9)*Math.sin(v*41-8*f);
    const crinkle=.003*creases+.004*(rand()-.5);
    curve.getPoint(v,p);
    p.x=f*(.347-.039*drop+.018*Math.sin(v*4)+fold);
    p.y+=.004*Math.cos(f*14)+crinkle+(fold-.024*hollow)*(1-v)-drop*(.195-.134*v);
    p.z+=fold+crinkle-.021*hollow*v-drop*(.06+.119*v);
    if(edge<.006)color.setHex(0x8a5630);
    else if(edge<.032||v>.916&&v<.948)color.setHex(0xf1af44);
    else if(v<.084)color.setHex(0xffce78);
    else color.setHex(0xe0e4e5);
    color.multiplyScalar(.84+.13*rand()+.10*creases+.07*Math.sin(23*f+5*v)-.12*drop);
  },owned,true);
}

export function createAftermath(students,attach){
  let active=false,built=false;
  const swaps=[],shapes=[],owned=new Set(),outlines=[],aid={value:0},untreated={value:0};
  const glove={value:0},wound={value:0},minseo=students[13],yuchan=students[11];
  let pad,wrap,blanket;
  // 2부 저장본에서 바로 시작할 때도 사고 재질과 담요를 만들지 않고 소매만 준비한다.
  function getWrap(){
    if(!wrap&&minseo&&attach)wrap=dressing(minseo,attach,owned,true);
    return wrap;
  }
  function prepare(){
    const maps={ash:ashTile(),faces:faceSheet()};
    const lipShapes=new Map();
    owned.add(maps.ash);owned.add(maps.faces);
    for(const c of students){
      const id=c.id%30,md=c.model,b=md.restPos;
      const person={
        injury:c===minseo?wound:untreated,glove:id===0?glove:untreated,
        size:new T.Vector4(md.eyeHeight,Math.abs(b[BI.leftHand*3]),b[BI.leftHand*3+1],b[BI.leftLowerLeg*3+1]),
        look:new T.Vector4(id%2?1:-1,(id*.618033989+.19)%1,id%3,.88+(id*7%9)*.04),
        hat:['cap','field','beret'].includes(studentStyles[id]?.item)?1:0,
        tear:new T.Vector2(([1,3,5,6,10,11,13,17,19,25,28].includes(id)?1:0)*(((id*7+3)%13)<6?-1:1),.019+.019*((id*.431)%1)),
        tile:new T.Vector2(id%COLS,Math.floor(id/COLS))
      };
      // 원본의 로컬 축과 정점 로컬 축은 VRM 0.x에서 서로 180도 다르다.
      const copies=new Map();
      for(let i=0;i<c.inst.meshes.length;i++){
        const mesh=c.inst.meshes[i],original=mesh.material;
        if(!c.me&&/FaceMouth|Face_\d+_SKIN/i.test((original[0]||original).name)){
          if(!lipShapes.has(mesh.geometry)){
            const g=closedLips(md,md.meshIdx[i],mesh);
            lipShapes.set(mesh.geometry,g);
            if(g)owned.add(g);
          }
          const shape=lipShapes.get(mesh.geometry);
          if(shape)shapes.push([mesh,mesh.geometry,shape]);
        }
        const frame=md.list[md.meshIdx[i]]?.matrixWorld||mesh.userData?.tripFrame;
        if(!frame)continue;
        function replace(mt){
          const kind=region(mt);
          if(!kind||(c.me&&(kind==='hair'||kind==='face')))return mt;
          if(copies.has(mt))return copies.get(mt);
          // 일반 구급함을 얻었다고 모두에게 붕대가 생기지 않는다. 두 부상자는 별도 단계로 처리한다.
          const care=c===minseo||c===yuchan||![1,5,6,9,17,21,22,25].includes(id)?untreated:aid;
          const copy=copyForDebris(mt,kind,frame.clone(),person,maps,care);
          copies.set(mt,copy);owned.add(copy);
          if(mt.isOutline)outlines.push([mt,copy]);
          return copy;
        }
        const worn=Array.isArray(original)?original.map(replace):replace(original);
        if(original!==worn)swaps.push([mesh,original,worn]);
      }
    }
    if(minseo&&attach){pad=dressing(minseo,attach,owned,false);getWrap();}
    if(yuchan)blanket=thermalSheet(yuchan,owned);
    built=true;
  }
  function update(ctx){
    const on=!!ctx?.aftermath;
    aid.value=on&&ctx.firstAid?1:0;
    if(on&&!built)prepare();
    wound.value=on?ctx.aidStage||0:0;
    glove.value=on&&ctx.story?.four&&ctx.treating&&wound.value>=2?1:0;
    if(pad)pad.visible=wound.value===2;
    if(wrap)wrap.visible=wound.value===3;
    if(blanket)blanket.visible=on&&!!ctx.warmYuchan&&yuchan.wSit>.95&&yuchan.wMove<.05;
    if(on)for(const [source,copy] of outlines)copy.visible=source.visible;
    if(on===active)return;
    for(const [mesh,original,worn] of swaps)mesh.material=on?worn:original;
    for(const [mesh,original,worn] of shapes)mesh.geometry=on?worn:original;
    active=on;
  }
  function dispose(){
    update(null);
    pad?.parent?.removeFromParent();wrap?.parent?.removeFromParent();blanket?.removeFromParent();
    pad=wrap=blanket=null;
    for(const thing of owned)thing.dispose();
    swaps.length=0;shapes.length=0;outlines.length=0;owned.clear();built=false;
  }
  return {update,dispose,getWrap};
}

