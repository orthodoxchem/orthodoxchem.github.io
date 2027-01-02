// 1-1. 겨울은 착륙 신호를 보낸 반사경 앞에, 리안은 착륙대 옆에 있다.
// 협동 중에만 F 조작 위치를 반사경 자리로 옮긴다. 원래 지형과 발자국은 보존한다.
export function alignRescue(map,s){
  const active=s.photoBeam===1;
  if(!active&&!map.beamOrigin)return;
  map.beamOrigin??=map.marks.F;
  const [ax,az]=map.marks.A,[fx,fz]=map.beamOrigin;
  map.marks.F=active?map.marks.A:map.beamOrigin;
  function tile(x,z,k){
    const row=s.tiles[z];
    if(row[x]!==k)s.tiles[z]=row.slice(0,x)+k+row.slice(x+1);
  }
  tile(fx,fz,active?'.':'F');
  tile(ax,az,active?'F':'A');
}

// 겨울이 신호 거울로 향할 때 리안은 (7,5)에서 착륙대 쪽으로 먼저 걷는다.
const ridgePath=[[7,5],[6,5],[5,5],[5,4],[5,3],[5,2],[5,1],[4,1],[3,1],[2,1],[1,1]];
export function padWalk(s){
  if(s.visited?.includes('B'))return null;
  if(s.photoBeam)return ridgePath.at(-1);
  if(!Number.isInteger(s.padStart))return null;
  return ridgePath[Math.max(0,Math.min(ridgePath.length-1,s.step-s.padStart))];
}

const spot=q=>q.row*3+q.col;
const label=['고정쇠','빨간 끈','리안 손','들어오는 물','하얀 모서리','빠지는 틈'];
const shift=[[0,-1],[1,0],[0,1],[-1,0]];
const startLine='‘등산로 안내용 · 무전기 배달. 구조 요청은…’ 리안 “사진 잡았어! 아래가 틈에 빨려 들어가!”';
const ask='리안 “모서리가 따라 올라왔어! 어디를 얼려야 물이 덜 들어올까?”';

export const mirrorRescue={
  title:'리안이 붙든 사진',
  start(){return {v:1,col:0,row:0,found:false,line:startLine};},
  view(q){
    const found=q.found;
    const goal=found?'물결을 따라가며 얼릴 곳에 빛을 비추자.':'반사경으로 사진의 젖은 귀퉁이를 찾아 비추자.';
    const hint=found?'오른쪽 틈은 물이 나가는 곳이야. 왼쪽에서 밀려드는 물부터 막아야 해.':
      '왼쪽 고정쇠도 하얗게 빛나. 사진 테두리를 따라 아래 가운데를 비추고 리안에게 살짝 들어 달라고 해 봐.';
    const buttons=['위','오른쪽','아래','왼쪽',found?'여기 얼리기':'살짝 들기'];
    return {scene:picture(q),goal,line:q.line,hint,buttons};
  },
  act(q,i){
    if(i<4){
      const [dx,dz]=shift[i];
      const x=q.col+dx,z=q.row+dz;
      if(x<0||x>2||z<0||z>1){
        q.line='거울이 끝에 닿았어. 지금 비추는 건 '+label[spot(q)]+' 쪽이야.';return;
      }
      q.col=x;q.row=z;q.pooled=false;
      const k=spot(q);
      q.line=[
        '겨울 “왼쪽에도 하얗게 반짝이는 게 있어. 이것도 종이인가?”',
        '민서 “기체가 누른 끈이야. 지금 잡아당기면 사진 찢어져.”',
        '리안 “여기, 윗부분은 내가 잡고 있어. 손 아래를 좀 봐 줘!”',
        '겨울 “여기서 거품이 밀려와. 사진 아래로 쏟아지고 있어.”',
        q.found?'리안 “종이랑 물이 붙어 있어. 여길 얼리면 사진이 안 빠져.”':
          '겨울 “물속에서 흰 테두리가 펄럭여. 윗부분을 들면 같이 움직일까?”',
        '민서 “거품이 다 저 틈으로 빠져. 종이 끝도 따라 들어가잖아!”'
      ][k];
      return;
    }
    const k=spot(q);
    if(!q.found){
      if(k===4){q.found=true;q.line=ask;return;}
      q.line=k===0?'리안 “사진을 들어도 저건 그대로야. 판에 박힌 고정쇠네.”':
        k===1?'리안 “끈이 팽팽해. 아래쪽에 빛을 대 봐!”':
        k===2?'리안 “내 손만 보여. 물속을 비춰 줘!”':'겨울 “거품만 흘러가고 있어. 물에 잠긴 흰 테두리를 찾아볼게.”';
      return;
    }
    if(k!==3){
      q.line=k===5?'리안 “그쪽을 막으니까 물이 차올라! 놨어. 반대쪽 좀 비춰 줘!”':
        k===4?'리안 “사진까지 얼어붙겠어. 그쪽 말고, 물이 오는 쪽!”':
          '민서 “여긴 물이 안 닿아. 사진 밑에 거품 흐르는 거 보여?”';
      q.pooled=k===5;
      return;
    }
    return {text:'들어오던 물줄기가 얼자 남은 물이 틈으로 빠져나갔다. 리안이 사진을 얼음 위에 올렸다.',
      scene:picture({...q,safe:true})};
  }
};

function picture(q){
  const k=spot(q),x=[77,208,338][q.col],y=[64,147][q.row];
  const safe=q.safe,raised=q.found,pooled=!safe&&q.pooled&&k===5;
  const water=pooled?82:safe?155:112;
  const glow='#ffce65',ice='#a1f1ff';
  const text=(x,y,t,fill='#eff9fc',size=15)=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="700" text-anchor="middle">${t}</text>`;
  const bolt=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="11" fill="#355066" stroke="#cedbe1" stroke-width="3"/><path d="M${cx-6} ${cy+6}l12 -12" stroke="#eee" stroke-width="3"/>`;
  const gleam=(cx,cy)=>`<path d="M${cx} ${cy-11}l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff9d7"/>`;
  const flow=(cx,cy)=>`<path d="M${cx-32} ${cy}q14 -6 27 0t25 0m-9 -5 10 5-10 6" stroke="#94e3f6" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="${cx-41}" cy="${cy-4}" r="3" fill="#cff1fa"/>`;
  // 입사광은 오른쪽 수평이다. 거울면을 반사 방향 각도의 절반만큼 회전한다.
  const tilt=90/Math.PI*Math.atan2(y-213,x-210);
  const lamp=`<path d="M10 208H198L${x-16} ${y}H${x+16}L221 219H10Z" fill="#ffd579" opacity=".20"/>
    <path d="M8 213H210L${x} ${y}" fill="none" stroke="${glow}" stroke-width="3.8"/>
    <path transform="rotate(${tilt} 210 213)" d="M196 213H224" stroke="#e9f8ff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="${x}" cy="${y}" r="26" fill="#fff4af" fill-opacity=".18" stroke="${glow}" stroke-width="3"/>`;
  const cover=(k===4||safe||raised)?.38:.76;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 232" role="img" aria-label="${safe?'사진 아래로 얼음이 받쳤다.':'왼쪽에서 들어온 물이 사진을 지나 오른쪽 틈으로 빠진다. 빛이 닿은 곳은 '+label[k]}">
    <rect width="420" height="232" rx="12" fill="#102338"/>
    <path d="M0 39H420V180H0Z" fill="#47657a"/>
    <path d="M8 52H404M8 91H404M8 163H404" stroke="#29475e" stroke-width="3"/>
    <path d="M126 39H286L271 64H141Z" fill="#bed5d7"/>
    <path d="M155 38L163 56H241L254 38" fill="none" stroke="#122135" stroke-width="10"/>
    ${bolt(77,64)}
    <path d="M207 55Q205 72 238 ${raised?64:77}" stroke="#ff5849" stroke-width="6" fill="none"/>
    <path d="M0 ${water}H420V180H0Z" fill="#1578a0"/>
    <rect x="313" y="131" width="64" height="32" rx="12" fill="#09182c" stroke="#9abed4" stroke-width="3"/>
    <path d="M330 132v30m14 -30v30m14 -30v30" stroke="#6f99a7" stroke-width="5"/>
    ${safe?'<path d="M0 122L80 107 103 121 182 108 272 130 249 155 184 165 122 151 94 176 0 165Z" fill="#a6f1ff" stroke="#d9ffff" stroke-width="4"/><path d="M47 130l28 -11 13 42m17 -20 55 -21 44 13" fill="none" stroke="#639cc3" stroke-width="4"/>':''}
    <g transform="translate(0 ${safe?-21:raised?-11:0})">
      <path d="M153 72L241 65 291 151 205 164Z" fill="#f9f4d5" stroke="#ffeac1" stroke-width="2"/>
      <path d="M164 78L238 72 273 133 201 144Z" fill="#22587b"/>
      <path d="M187 116L205 92 228 113 240 97 269 131 200 141Z" fill="#73b0a5"/>
      <circle cx="227" cy="86" r="7" fill="#ffdf83"/>
      <circle cx="235" cy="76" r="5" fill="#bb352d"/>
      <path d="M367 40L313 45Q289 39 260 49L233 61Q224 65 232 75L270 65 248 86Q242 96 257 96L298 78 328 74 367 79Z" fill="#ffc6a1" stroke="#b3715a" stroke-width="2"/>
      <path d="M316 38H420V92L313 83Z" fill="#269484"/><path d="M314 38L309 83H325L329 38Z" fill="#76d4b8"/>
    </g>
    ${safe?'':`<rect y="${water}" width="420" height="${180-water}" fill="#075586" opacity="${cover}"/>
      ${flow(66,water+16)}${flow(132,water+41)}${flow(274,water+18)}
      ${gleam(78,66)}${gleam(210,raised?138:146)}`}
    ${pooled?'<path d="M300 120L379 125 387 157 343 174 308 160Z" fill="#a2ecfc" stroke="#e3fdff" stroke-width="3"/>':''}
    ${safe?flow(287,165):lamp}
    <path d="M236 0H407Q420 0 420 13V34H236Z" fill="#102338"/>
    ${text(75,24,'착륙대')}${text(206,24,'드론 왼발')}${text(344,24,'리안',ice)}
    ${safe?text(210,213,'사진은 얼음 위에 · 끈은 아직 왼발 밑에',ice,17):
       text(83,200,'반사경',glow)+text(323,209,label[k],glow,18)}
  </svg>`;
}
