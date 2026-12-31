// 3호차 차창. 정면은 -Z, 열차가 달리면 바깥의 물체는 +Z로 이동한다.
// 유리 뒤는 시선과 각 풍경의 거리로 교점을 구한다. 한 풍경이 여러 창에 걸쳐 이어진다.
const tau = Math.PI * 2;
const sat = v => Math.max(0,Math.min(1,v));

function countryside(T,depth){
  const w=2048,h=512;
  const el=document.createElement('canvas');el.width=w;el.height=h;
  const g=el.getContext('2d');
  let seed=383737+depth;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function poly(color,points){
    g.fillStyle=color;g.beginPath();
    for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
    g.closePath();g.fill();
  }
  function box(color,x,y,a,b){g.fillStyle=color;g.fillRect(x,y,a,b)}
  function oval(color,x,y,a,b,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,angle,0,tau);g.fill();
  }
  function gradient(y0,y1,...colors){
    const f=g.createLinearGradient(0,y0,0,y1);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f;
  }
  function repeat(x,fn){
    const s=seed;fn(x);
    if(x<160||x>w-160){seed=s;fn(x+(x<160?w:-w));}
  }
  function ridge(k,base,amp,c0,c1,trees){
    const profile=x=>{
      const a=x/w*tau;
      return base+amp*(.46*Math.sin(k+a*3)+.21*Math.sin(k*.4+a*6)+.15*Math.cos(k+.5+a*11)+.12*Math.sin(a*17-k)+.05*Math.sin(2*k+a*37)+.025*Math.sin(a*83+k)+.014*Math.cos(a*175+k));
    };
    const pts=[-1,h];
    for(let x=-1;x<=w+1;x+=2)pts.push(x,profile(x));
    pts.push(w+1,h);
    poly(gradient(base-amp*.55,base+amp*.85,c0,c1),pts);
    if(trees)for(let x=0;x<w;x+=1+rand()*2){
      const y=profile(x)+1,sy=1+rand()*trees;
      poly(c0,[x-sy*.47,y+2,x,y-sy,x+sy*.45,y+2]);
    }
  }
  function pine(x,y,ht,base,lit){
    const k=ht*.19;
    box(base,x-ht*.016,y-ht,ht*.03,ht);
    for(let i=1;i<=5;++i){
      const a=.35+i*.13,py=y-ht*(1.07-i*.147),r=k*a;
      poly(base,[x,py-ht*.26,x-r,py+ht*.045,x,py,x+r,py+ht*.04]);
      poly(lit,[x,py-ht*.26,x-r,py+ht*.045,x-r*.34,py-ht*.045]);
    }
  }
  function leaves(x,y,r,shade,lit){
    box(shade,x-r*.11,y-r*1.45,r*.18,r*1.45);
    for(let i=0;i<8;++i){
      const b=r*(.32+rand()*.43),px=x+r*(rand()-.5)*1.3,py=y-r*(1+rand()*.94);
      oval(shade,px,py,b*.92,b);
      oval(lit,px-b*.22,py-b*.28,b*.78,b*.7);
    }
  }
  function house(x,y,s){
    const wide=(24+rand()*19)*s,high=(10+rand()*8)*s;
    const roof=['#596e88','#a06152','#5b88a2','#675e62'][Math.floor(rand()*4)];
    box('#b49d8b',x,y-high,wide,high);
    box('#f3d7ae',x,y-high,wide*.76,high);
    box('#c8a597',x,y-high,wide*.76,high*.19);
    for(let i=1;i<=3;i++)box('#535b6b',x+wide*(.19*i-.095),y-high*.62,wide*.082,high*.39);
    poly(roof,[x-s*4,y-high,x+s*6,y-high-s*8,x+wide-s*6,y-high-s*8,x+wide+s*3,y-high]);
    poly('#354e65',[x+wide*.72,y-high,x+wide-s*6,y-high-s*8,x+wide+s*3,y-high]);
    box('#ffe2b9',x+s*6,y-high-s*8,wide-s*12,.82*s);
  }
  if(depth===0){
    for(let i=0;i<32;i++)repeat(rand()*w,x=>{
      const y=40+rand()*165,b=20+rand()*104;
      for(let j=0;j<5;j++)oval('rgba(255,236,212,.22)',x+(rand()-.5)*b,y+rand()*7,b*rand()*.68,1.5+rand()*4,-.04);
    });
    ridge(1.5,187,58,'#ceabb5','#f8ccb9',0);
    ridge(5,214,44,'#9a94ae','#efd0bc',2.9);
    ridge(2,241,34,'#7488a3','#d6beac',3);
  }else if(depth===1){
    ridge(8,259,26,'#638386','#c4b694',7);
    box(gradient(266,326,'#d8c597','#80acb8','#c4cabe'),0,266,w,64);
    for(let j=0;j<310;j++)box('rgba(248,218,176,.6)',rand()*w,266+rand()*49,3+rand()*36,.4+rand());
    for(let j=0;j<15;j++)repeat(j*137+53,x=>{
      const y=268+rand()*7;
      for(let k=0;k<8;k++)pine(x+rand()*120,y,10+rand()*21,'#506e73','#859277');
      for(let k=0;k<3;k++)house(x+rand()*102,y+3,.57+rand()*.36);
    });
    for(let j=0;j<75;j++)repeat(j*27.4,x=>leaves(x,277+rand()*6,2+rand()*6,'#58797a','#839474'));
    box(gradient(279,284,'#648682','#85aaa5'),0,277,w,6);
    box(gradient(317,420,'#87a565','#728462','#506d61'),0,317,w,200);
    for(let i=0;i<6;i++)box('#cec285',0,319+i*i*4,w,1.3+i);
  }else{
    // 가까운 밭의 돌담과 붉은 소나무. 큰 나무 사이에 마을이 보이는 여백을 남긴다.
    box(gradient(354,475,'#7f945b','#486e56','#425c50'),0,354,w,161);
    for(let i=0;i<380;i++)repeat(rand()*w,x=>{
      const r=2+rand()*11;
      oval(rand()>.62?'#b7a056':'#819354',x,358+rand()*28,r*2,r);
    });
    for(let i=0;i<36;i++)repeat(rand()*w,x=>{
      const y=375+rand()*23;
      if(rand()<.48)pine(x,y,44+rand()*102,'#32555a','#537562');
      else leaves(x,y,10+rand()*23,'#42665e','#7c915d');
    });
    box('#385761',0,408,w,4);box('#d6bf91',0,406,w,2);
    for(let i=0;i<w;i+=58)box('#455558',i,410,4,94);
  }
  const tex=new T.CanvasTexture(el);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;
  tex.anisotropy=2;tex.flipY=false;
  return tex;
}

const vertexShader=`
varying vec3 point;
varying vec2 pane;
void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  pane=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;
const fragmentShader=`
varying vec3 point;
varying vec2 pane;
uniform sampler2D hills,village,field,spray;
uniform float travel,darkness,surge;
vec2 parallax(vec2 slope,float d,float phase){
  return vec2((point.z-travel)/d*.4+slope.x*.4+phase,.5-((point.y-1.13)/d+slope.y)*1.6);
}
float band(float x, float halfW, float blur) {
  return 1.-smoothstep(halfW,halfW+blur,abs(x));
}
// 차창과 함께 움직이는 물길. 한 줄마다 유리 위에 붙어 있다가 미끄러지는 시점이 다르다.
vec2 drip(vec2 p,float t,float density){
  float lane=floor(p.x*density);
  vec3 r=texture2D(spray,vec2(lane+.5,density+.5)/256.).rgb;
  float clock=t*(.24+.58*r.g)+r.x;
  float phase=fract(clock);
  float y=p.y-.52+1.27*phase*phase;
  float dx=fract(p.x*density)-.5+(r.z-.5)*.49+
           .048*sin(28.*p.y+lane)+.032*sin(63.*p.y+.4*lane);
  float stem=band(dx,.009,.052)*smoothstep(.0,.018,y)*(1.-smoothstep(.03,.39,y));
  vec2 q=vec2(dx,clamp(y*density,-3.,0.)*.72+max(y*density,0.)*.44);
  float radius=.058+.115*r.y;
  float drop=1.-smoothstep(radius*.68,radius+.03,length(q));
  float shine=1.-smoothstep(.012,.065,length(q+vec2(.033,-.047)));
  float on=step(.22,r.g)*smoothstep(.02,.20,t+r.b*.12);
  return on*vec2(drop+.5*stem,.28*stem+shine+.26*drop);
}
vec3 torrent(vec3 glass,vec2 p,float t){
  // 물보라가 차체를 따라 +Z 방향으로 번지고, 첫 파도가 내려간 후 아래쪽에서 다시 솟는다.
  float age=max(0.,t-.16*(p.x+.85));
  float rise=smoothstep(0.,.46,age);
  float crest=mix(-.30,.21,rise)-.31*smoothstep(.49,1.13,age);
  crest+=.092*sin(3.85*p.x-4.65*t)+.059*cos(8.5*p.x-8.1*t);
  vec2 flow=vec2(p.x-1.37*t,p.y-.21*sin(4.*t+2.*p.x));
  vec3 rapids=texture2D(spray,flow*vec2(.027,.054)).rgb;
  vec3 bubbles=texture2D(spray,flow*vec2(.106,.25)+rapids.rg*.012).rgb;
  float grit=texture2D(spray,vec2(p.x-.86*t,p.y)*.625).r;
  float height=crest-p.y+.145*(rapids.r-.5)+.086*(bubbles.r-.5)+.038*(grit-.5);
  float wet=smoothstep(-.015,.011,height);
  float froth=(1.-smoothstep(.018,.17,abs(height)))*(.20+.74*bubbles.g+.56*grit);
  float spindrift=(1.-smoothstep(0.,.31,-height))*smoothstep(.56,.79,grit+.4*(bubbles.b-.5));
  vec3 water=mix(vec3(.019,.079,.132),vec3(.11,.37,.44),rapids.b);
  water*=.65+.4*bubbles.r+.31*band(height,.14,.25);
  water+=vec3(.22,.34,.39)*smoothstep(.67,.92,bubbles.g*.6+grit*.4);
  vec3 col=mix(glass,water,wet*.91);
  col+=vec3(.54,.77,.88)*(froth*.65+.65*spindrift);
  vec2 runs=drip(p,t,16.)+drip(p+vec2(.17,-.04),t*.86,37.)*.69;
  // 파도가 지나간 자리에는 상대적으로 작은 물방울과 그 아래로 흐르는 밝은 꼬리가 남는다.
  vec2 bead=p*64.;
  vec3 seed=texture2D(spray,(floor(bead)+.5)/256.).rgb;
  vec2 v=fract(bead)-.5+.57*(seed.rg-.5);
  float speck=step(.79,seed.b)*(1.-smoothstep(.04,.19,length(v*vec2(1.,.78))));
  float splash=smoothstep(.04,.45,age);
  col*=1.-min(.62,.56*runs.x+.35*speck)*splash;
  col+=vec3(.53,.82,.96)*splash*(runs.y+speck*(.43+1.8*v.y));
  return col;
}
void main(){
  vec3 v=normalize(point-cameraPosition);
  vec2 slope=v.zy/max(.075,abs(v.x));
  vec3 sky=mix(vec3(1.04,.53,.32),vec3(.5,.66,.9),smoothstep(.02,.35,v.y));
  sky=mix(sky,vec3(.17,.44,.72),smoothstep(.26,.67,v.y));
  float phase=step(point.x,0.);
  vec4 a=texture2D(hills,parallax(slope,1050.,phase*.6+.15));
  vec4 b=texture2D(village,parallax(slope,164.,phase*.3+.23));
  vec4 c=texture2D(field,parallax(slope,32.,phase*.5+.04));
  vec3 morning=mix(sky,a.rgb,a.a);
  morning=mix(morning,b.rgb,b.a);
  vec3 sun=normalize(vec3(.88,.186,.47));
  float delta=length(v-sun);
  morning+=vec3(1.,.56,.17)*(.29*exp(-delta*2.7)+.69*exp(-delta*10.));
  morning+=vec3(2.4,1.96,.87)*(.99-smoothstep(.030,.039,delta));
  morning=mix(morning,c.rgb,c.a*.97);
  float pz=point.z-travel+4.6*slope.x;
  float py=point.y+4.6*slope.y;
  float off=mod(pz+9.,52.)-26.;
  float blur=.17+.3*fwidth(pz);
  float mast=max(band(off,.066,blur),band(off-.4,.035,blur)*.65);
  mast=max(mast,band(py-3.18,.052,.04)*band(off,.84,.09));
  float line=band(py-3.4+.00029*off*off,.008,.017);
  morning=mix(morning,vec3(.16,.23,.25),max(mast*.66,line*.38));
  float rib=mod(pz,2.7);
  vec3 night=vec3(.008,.013,.025)*(1.+.3*sin(py*6.)+.4*band(rib-1.3,.19,.23));
  float lamp=band(mod(pz+6.,24.)-12.,.51,.75);
  night+=vec3(.64,.37,.15)*lamp*exp(-abs(py-1.7)*2.1);
  vec3 col=mix(morning,night,darkness);
  if(surge>=0.)col=torrent(col,vec2(point.z+.4,point.y-1.25),surge);
  // 명암 전환 후 유리 위에 남는 선반 끝과 독서등의 반사광.
  float refl=point.y+slope.y*1.4;
  float edge=1.-smoothstep(.0,.11,min(1.-abs(pane.x),1.-abs(pane.y)));
  float shade=.5+.5*cos(11.*pane.y+2.3*pane.x);
  col*=1.-.15*edge;
  col+=vec3(.038,.051,.059)*(.3+.44*shade+.26*darkness);
  col+=vec3(.37,.33,.29)*band(refl-2.19,.022,.03)*(.24+.58*darkness);
  col+=vec3(.12,.12,.095)*band(refl-1.81,.012,.024);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createRailView(T,scene){
  const hills=countryside(T,0),village=countryside(T,1),field=countryside(T,2);
  // 처음 한 번 만드는 노이즈 한 장을 파도와 유리 위 작은 물방울이 공유한다.
  const data=new Uint8Array(256*256*4);
  let seed=28341;
  for(let i=0;i<data.length;i++)data[i]=(seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>24;
  const spray=new T.DataTexture(data,256,256);
  spray.wrapS=spray.wrapT=T.RepeatWrapping;
  spray.magFilter=T.LinearFilter;spray.minFilter=T.LinearMipmapLinearFilter;
  spray.generateMipmaps=true;spray.needsUpdate=true;
  const glass=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
    uniforms:{travel:{value:0},darkness:{value:0},surge:{value:-1},spray:{value:spray},hills:{value:hills},village:{value:village},field:{value:field}}});
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const wall={points:[],rgb:[]},windowPane={points:[],uv:[]};
  const colors=new Map();
  function color(code){
    if(!colors.has(code))colors.set(code,new T.Color(code).toArray());
    return colors.get(code);
  }
  function tri(a,b,c,mat){
    if(mat===null){
      for(const p of [a,b,c]){windowPane.points.push(p[0],p[1],p[2]);windowPane.uv.push(p[3],p[4]);}
    }else{
      const col=color(mat);
      for(const p of [a,b,c]){
        const shade=p[3]??1;
        wall.points.push(p[0],p[1],p[2]);
        wall.rgb.push(col[0]*shade,col[1]*shade,col[2]*shade);
      }
    }
  }
  function quad(a,b,c,d,mat){tri(a,b,c,mat);tri(c,d,a,mat);}
  for(const side of [-1,1]){
    const tilt=side===1?1:.86;
    function strip(x0,y0,x1,y1,c,q0,q1,z0=-8.8,z1=8.8){
      quad([x0*side,y0,z0,q0*tilt],[x0*side,y0,z1,q0*tilt],[x1*side,y1,z1,q1*tilt],[x1*side,y1,z0,q1*tilt],c);
    }
    function face(x,y0,y1,c,q0,q1,z0,z1){strip(x,y0,x,y1,c,q0,q1,z0,z1);}
    face(1.56,0,.125,0x6d7478,.45,1);
    face(1.56,.125,.155,0xa4a59d,1,.55);
    face(1.56,.155,.645,0xe9deca,.66,.94);
    face(1.56,.645,.70,0xddd1bc,.89,.43);
    strip(1.56,.69,1.488,.702,0x9b8d7e,.51,.7);
    face(1.488,.702,.72,0xada99e,.65,1);
    face(1.488,.72,.742,0xede2ce,.95,1);
    strip(1.488,.742,1.56,.746,0xfff3d8,1.21,1.02);
    face(1.56,.69,.746,0x9b8d7e,.68,.71);
    for(let i=0;i<8;++i){
      const center=2*i-6.4,cy=1.25;
      // 17 mm 고무 패킹, 은색 안쪽 몰딩, 그 뒤로 들어간 둥근 유리.
      function ring(x,w,h,r,bright){
        const pts=[];
        for(let k=0;k<4;k++){
          const sx=k===0||k===3?1:-1,sy=k<2?1:-1;
          for(let j=0;j<=8;j++){
            const a=(k+j/8)*tau/4;
            const z=(w-r)*sx+r*Math.cos(a),y=(h-r)*sy+r*Math.sin(a);
            const b=(bright[0]+.5*(1+y/h)*(bright[1]-bright[0]))*tilt;
            pts.push([side*x,cy+y,center+z,b]);
          }
        }
        return pts;
      }
      function link(p,q,c){
        for(let j=0;j<p.length;++j){
          const f=(j+1)%p.length;quad(p[j],p[f],q[f],q[j],c);
        }
      }
      const a=ring(1.56,1,.558,0,[1,.76]);
      const b=ring(1.56,.911,.515,.147,[1.13,.92]);
      const c=ring(1.565,.90,.503,.138,[1,.95]);
      const d=ring(1.577,.884,.492,.127,[1.15,.74]);
      const e=ring(1.62,.864,.472,.12,[1.18,.56]);
      const f=ring(1.632,.852,.46,.112,[1.01,.78]);
      const j=ring(1.633,.846,.454,.108,[1.17,.75]);
      link(a,b,0xf0e5d5);link(b,c,0x9ba9a8);link(c,d,0xe4e3d8);
      link(d,e,0xbbcccc);link(e,f,0x374e55);link(f,j,0x182d36);
      const base=[1.633*side,cy,center,0,0];
      const shape=j.map(p=>[p[0],p[1],p[2],(p[2]-center)/.846,(p[1]-cy)/.454]);
      for(let k=0;k<shape.length;k++)tri(base,shape[k],shape[(k+1)%shape.length],null);
      const seam=center-1;
      face(1.557,.155,1.805,0xbeb7a8,.73,.69,seam-.0027,seam+.0027);
      face(1.557,.155,1.805,0xfff4dd,1,.94,seam+.0027,seam+.007);
    }
    face(1.56,.692,1.808,0xece2d1,1.02,.78,-8.8,-7.4);
    face(1.56,.692,1.808,0xece2d1,1.02,.78,8.6,8.8);
    face(1.56,1.808,1.851,0x728888,1,.65);
    face(1.56,1.851,2.28,0xe6ddcf,.81,.68);
  }
  function mesh(data,material){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(data.points,3));
    if(data.rgb)geo.setAttribute('color',new T.Float32BufferAttribute(data.rgb,3));
    if(data.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
    const obj=new T.Mesh(geo,material);obj.name=data.uv?'해솔선 차창':'3호차 내장재';
    scene.add(obj);return obj;
  }
  const cabin=mesh(wall,paint),sky=mesh(windowPane,glass);
  return {
    update(time,tunnel=0,surge=-1){
      const f=sat(tunnel);
      glass.uniforms.travel.value=time*20;
      glass.uniforms.darkness.value=f;
      glass.uniforms.surge.value=surge;
      paint.color.setRGB(1-f*.7,1-f*.64,1-f*.56);
    },
    dispose(){
      for(const obj of [cabin,sky]){obj.removeFromParent();obj.geometry.dispose();obj.material.dispose();}
      for(const tex of [hills,village,field,spray])tex.dispose();
    }
  };
}
