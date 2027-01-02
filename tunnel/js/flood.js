// 3호차에서 사다리까지 같은 수면을 쓴다. 객차 바닥은 터널보다 35cm 높다.
import { THREE } from './lib.js';
import { G, m, clamp } from './const.js';

// m 단위. 같은 함수로 수면, 길 표시, 수위계를 계산한다.
export const waterDepth=rise=>.018+.78*clamp(rise,0,1);
export const exitDepth=rise=>.35+waterDepth(rise);
// 정비로 수위계의 파란 띠는 휴대용 비상등, 붉은 띠는 퇴로의 한계다.
export const signalLine=.94;
export const signalDry=rise=>exitDepth(rise)<signalLine;
// 정비로에서는 사다리에 들어서는 순간 유입 속도가 달라진다.
// 시간은 덮개를 미는 구간에서만 예측하고, 그 전에는 파란 고리까지의 높이를 보여 준다.
export function lampGauge(f){
  if(!['rail','hatch'].includes(f.zone)||f.lost)return '';
  const gap=signalLine-exitDepth(f.level);
  if(gap<=0)return '비상등 잠김 · 탈출 가능';
  const speed=(exitDepth(f.end)-exitDepth(f.start))/f.duration;
  if(f.zone==='hatch'&&speed>0&&exitDepth(f.end)>=signalLine){
    const left=gap/speed;
    return '비상등 침수 '+(left<1?'임박':Math.ceil(left)+'초 전');
  }
  return '비상등 침수 '+Math.ceil(gap*100)+'cm 전';
}

export function blockedByWater(S){
  const f=S.flood;
  if(f.zone==='hatch')return '사다리 아래 친구들이 고립됐다';
  if(f.zone==='rail')return '정비로의 붉은 선까지 물이 찼다';
  if(S.id==='signal')return S.safePoint?.kind==='lift'?'민서를 누른 짐이 잠겼다':'카페칸으로 가는 길이 잠겼다';
  if(S.id==='counter')return '매점 통로가 막혔다';
  if(S.id==='door')return S.cartReady?'카트 앞에서 길이 끊겼다':'5호차 입구가 잠겼다';
  if(S.id==='last')return '리안이 버티던 옆문이 닫혔다';
  return '5호차 옆문이 잠겼다';
}

function makeWater() {
  const width=G.W-3, depth=G.H-1;
  const geo=new THREE.PlaneGeometry(width,depth,width*2,depth*2).rotateX(-Math.PI/2);
  const mat=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{time:{value:0},rise:{value:0}},
    vertexShader:`
      uniform float time, rise;
      varying vec3 world;
      void main(){
        vec3 p=position;
        float a=sin(2.7*p.x+1.3*p.z-2.1*time);
        float b=sin(4.3*p.z-1.2*p.x+1.7*time);
        p.y+=(a+.56*b)*(.006+.011*rise);
        world=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float time, rise;
      varying vec3 world;
      void main(){
        vec3 ray=cameraPosition-world;
        float d=length(ray);
        vec2 p=world.xz;
        float t=time;
        // 교차하는 잔물결과 천장에서 떨어지는 물방울의 원형 파문
        float a=sin(dot(p,vec2(5.2,1.7))-2.4*t);
        float b=sin(dot(p,vec2(-2.8,7.1))+1.6*t+.87*a);
        float c=sin(dot(p,vec2(11.3,17.2))+2.7*t+a+1.5*b);
        vec2 cell=p/3.8;
        float seed=fract(dot(floor(cell),vec2(.713,.387)));
        float phase=fract(.34*t+seed);
        vec2 radial=(fract(cell)-vec2(.32+.31*seed,.43+.17*seed))*3.8;
        float arc=length(radial)-phase*1.13;
        float ring=(1.-smoothstep(.0,.12,abs(arc)))*(1.-phase);
        vec2 ripple=vec2(.7*a+.4*b,b+.55*c)+ring*radial*3.;
        vec3 n=normalize(vec3(.095*ripple.x,1.,.124*ripple.y));
        vec3 eye=normalize(ray);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        vec3 r=reflect(-eye,n);
        vec2 lamp=p+r.xz*(2.7/max(.13,r.y));
        vec2 streak=abs(fract(lamp/vec2(4.3,3.3))-.5);
        float shine=(1.-smoothstep(.008,.064,streak.y))*(1.-smoothstep(.12,.42,streak.x));
        shine*=smoothstep(.02,.44,r.y);
        vec3 water=mix(vec3(.013,.05,.069),vec3(.044,.153,.181),.48+.22*b+.22*a);
        water+=vec3(.09,.195,.25)*edge+vec3(.25,.48,.56)*ring;
        water+=vec3(.82,.87,.76)*shine*(.57+.13*c);
        float alpha=.36+.20*rise+.12*edge+.19*shine+.16*ring;
        alpha*=smoothstep(.02,.28,ray.y)*(1.-smoothstep(12.,33.,d));
        gl_FragColor=vec4(water,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='침수 · 객차와 터널';mesh.renderOrder=1;mesh.visible=false;
  mesh.position.set(G.W/2,0,G.H/2);
  return mesh;
}

// 우측 조작부에 같이 배치하면 미니맵이 남은 공간을 계산할 때 시계도 고려한다.
function makeClock() {
  const row=globalThis.document?.querySelector?.('#ui .hud .tr');
  if(!row)return null;
  const root=document.createElement('div');
  root.className='flood-clock';root.hidden=true;
  root.innerHTML=`
    <style>
    #ui .flood-clock{--alert:#ffda83;color:#f8fbff;background:linear-gradient(115deg,#102331f7,#121b28f0);
      width:184px;padding:8px 12px 10px;position:relative;overflow:hidden;border-radius:12px;
      border:1px solid #bacfdc52;box-shadow:0 4px 14px #05091742;pointer-events:none}
    #ui .flood-clock[data-urgent="1"]{--alert:#ffb08f;border-color:#e98257;background:#331e1bf5}
    #ui .flood-clock[data-urgent="2"]{--alert:#ffcec0;border-color:#ff876f;background:#551918f5}
    #ui .flood-clock div{display:flex;align-items:center;gap:6px;justify-content:space-between;color:var(--alert)}
    #ui .flood-clock strong{font-size:12px;white-space:nowrap}
    #ui .flood-clock time{font-size:26px;font-variant-numeric:tabular-nums;letter-spacing:.02em;line-height:1.1;font-weight:850}
    #ui .flood-clock span{display:block;margin-top:3px;font-size:13px;line-height:1.34;word-break:keep-all;overflow-wrap:anywhere}
    #ui .flood-clock i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--alert);transform-origin:left}
    @media(max-width:760px),(max-height:510px){
      #ui .flood-clock{width:min(130px,36vw);padding:6px 8px 8px;border-radius:9px}
      #ui .flood-clock time{font-size:20px}
      #ui .flood-clock strong,#ui .flood-clock span{font-size:11px}
    }
    #ui .flood-clock small{display:block;color:#94e3ff;font-size:11px;line-height:1.45}
    #ui .flood-clock small:empty{display:none}
    @media(max-width:410px){#ui .flood-clock strong{font-size:10px}}
    @media(max-width:360px){#ui .flood-clock time{font-size:18px}#ui .flood-clock div{gap:2px}}
    </style>
    <div><strong>침수 경보</strong><time role="timer" aria-label="남은 시간"></time></div>
    <span></span><small></small><i></i>`;
  row.append(root);
  return {root,time:root.querySelector('time'),text:root.querySelector('span'),signal:root.querySelector('small'),bar:root.querySelector('i'),depth:root.querySelector('strong')};
}

export function createFlood(scene,snd=()=>{}) {
  const water=makeWater(), uniforms=water.material.uniforms;
  scene.add(water);
  let clock=null,prev=Infinity,disposed=false,shown=null;
  function update(S,dt){
    if(disposed)return;
    const f=S?.flood;
    water.visible=!!f;
    if(!f){
      if(clock&&!clock.root.hidden)clock.root.hidden=true;
      prev=Infinity;shown=null;return;
    }
    const target=clamp(Number(f.level)||0,0,1);
    // 다음 구간의 밀려드는 물도 컷이 바뀌는 한 프레임에 수면이 튀지 않게 한다.
    shown=shown===null||shown>target?target:Math.min(target,shown+dt*.084);
    f.visibleLevel=shown;
    const rise=shown;
    uniforms.rise.value=rise;
    uniforms.time.value+=Math.max(0,dt||0);
    water.position.y=m(exitDepth(rise));
    const seconds=Math.max(0,Math.ceil(f.remaining||0));
    const quiet=(!f.active||S.lock||S.choice)&&!f.lost||dt<=0;
    if(quiet){
      if(clock&&!clock.root.hidden)clock.root.hidden=true;
      if(!f.running&&!f.active)prev=Infinity;
      return;
    }
    if(!clock)clock=makeClock();
    if(clock){
      const {root,time,text,bar}=clock;
      // 표시 수심은 위험 지점 기준이다. 사다리를 오르는 겨울의 발밑은 이미 물 밖이다.
      const below=f.zone==='hatch',outside=below||f.zone==='rail';
      const depth=(outside?(below?'아래 ':'통로 '):'객차 ')+Math.floor((outside?exitDepth(rise):waterDepth(rise))*100)+'cm';
      if(clock.depth&&clock.depth.textContent!==depth)clock.depth.textContent=depth;
      const hint=lampGauge(f);
      if(clock.signal&&clock.signal.textContent!==hint)clock.signal.textContent=hint;
      const warning=f.lost?f.blocked:f.warning||'수위가 올라간다';
      const urgent=seconds<=10?'2':seconds<=30?'1':'0';
      const resumed=root.hidden;
      if(resumed)root.hidden=false;
      if(root.dataset.urgent!==urgent)root.dataset.urgent=urgent;
      if(text.textContent!==warning)text.textContent=warning;
      if(resumed||seconds!==prev||!time.textContent){
        time.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        bar.style.transform='scaleX('+clamp(seconds/Math.max(1,f.duration||1),0,1)+')';
      }
    }
    if(seconds<prev&&seconds>0){
      if([60,30,15,10,5].some(t=>seconds===t||(prev!==Infinity&&prev>t&&seconds<t))) snd('alarm');
      else if(seconds<10)snd('tick');
    }
    prev=seconds;
  }
  return {update,dispose(){
    if(disposed)return;
    disposed=true;clock?.root.remove();
    scene.remove(water);water.geometry.dispose();water.material.dispose();
  }};
}
