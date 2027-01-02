// 13일 밤. 같은 작업등의 높이만 바꾼다. 계단에선 빛의 폭, 젖은 턱에선 바닥의 밝기가 관건이다.
const dx=[0,1,0,-1],dy=[-1,0,1,0],arrows=['↑','→','↓','←'];
const left=[[0,3],[0,2],[1,2],[2,2],[3,2],[3,1],[3,0]];
const right=[[8,3],[8,2],[7,2],[6,2],[5,2],[5,1],[5,0]];
const height=q=>q.high?2.36:1.18;
const wet=([x,y])=>y===2&&(x===6||x===7);
const direct=(q,[x,y])=>{
  const d=(q.x-x)**2+(q.y-y)**2,h=height(q);
  // 수직 아래에서 반각 45도까지 비추는 작은 광원. 거리의 제곱과 바닥에 들어오는 각도를 함께 본다.
  return d<=h*h?h/(h*h+d)**1.5:0;
};
const visible=(q,p)=>direct(q,p)>=(wet(p)?.27:.055);
const spread=q=>visible(q,[0,2])&&visible(q,[3,2]);
const both=q=>q.ri===6&&q.min===6;
const waiting=q=>q.who==='rian'?3:5;
const shades=q=>q.who==='rian'?-1:1;
const partner=q=>q.who==='rian'?'리안':'도윤';
const held=q=>q.phase==='back'||q.phase==='walk'||q.phase==='hand';
const canGrip=q=>q.y===0&&!q.high&&(q.x===3||q.x===4);
const titleTime=min=>Number.isInteger(min)&&min>=0&&min<=4?'06:0'+min:'아침';
function start(run={}){
  const plan=run.facts?.['13-6'],look=run.facts?.['13-5']?.fact||'';
  return {v:1,phase:'dusk',x:4,y:4,high:false,ri:0,min:0,px:4,py:4,who:'',warn:'',
    plan:plan?.fact||'',hour:titleTime(plan?.eastAt),look,
    line:'창에서 손을 떼고 내일 챙길 걸 가지러 흩어졌다. 복도등이 꺼졌다. 도윤 “문 열 배터리 아끼려고 밤엔 불이 안 들어온대.”'};
}
function instructions(q){
  const one=(e,f=null)=>[null,null,null,null,e,f];
  switch(q.phase){
    case 'dusk':return ['동관 식당에서 작업등 띄우기','민서는 창가에 우산을, 리안은 식당에 담요를 가지러 갔어. 난 문 맞은편에 있어.',one('작업등 띄우기')];
    case 'lamp':{
      const stairs=q.ri<6&&(q.min===6||q.x<4);
      const window=q.min<6&&(q.ri===6||q.x>4);
      const goal=stairs?(q.ri<4?'계단 양 끝을 한꺼번에 비추기':'리안 앞에서 문까지 비추기'):window?(q.min<4?'창가의 젖은 턱을 밝게 비추기':'민서 앞에서 문까지 비추기'):'작업등을 움직여 둘을 4번 문 앞으로';
      const hint=stairs?(q.ri<4?'왼쪽 계단 가운데까지 등을 옮기고 높여. 양 끝이 보여야 리안이 건너.':'리안 머리 위에서 4번 문 왼쪽까지 길을 비춰 줘.'):
        window?(q.min<4?'창가로 간 다음 등을 낮춰서 검은 물자국을 따라 왼쪽으로 움직여.':'민서 발밑에서 위쪽 4번 문까지 천천히 옮겨.'):'어느 쪽을 먼저 도와도 좋아. 친구의 발밑과 다음 발 디딜 곳을 같이 비춰 봐.';
      return [goal,hint,[...arrows,'친구 부르기',q.high?'가까이 내리기':'높이 띄우기']];
    }
    case 'quiet':return ['어둠 속에서 친구들에게 대답하기','지금도 등을 띄우는 중이야. 도움을 청해 보자.',one('나 아직 여기 있어')];
    case 'offer':return ['리안이나 도윤에게 작업등 건네기','4번 문 왼쪽 리안이나 문 앞 도윤 위로 작업등을 옮겨. 손이 닿게 낮추고 E.',
      [...arrows,canGrip(q)?(q.x===3?'리안에게 넘기기':'도윤에게 넘기기'):'손 뻗기',q.high?'가까이 내리기':'높이 띄우기']];
    case 'back':return ['작업등이 닿지 않는 식탁 뒤에 빛 보내기','민서가 우산 안쪽에 흰 천을 펴면 등에서 나온 빛이 그늘로 퍼질 수 있어.',one('우산 좀 펴 줘')];
    case 'shade':return ['민서와 함께 우산 기울이기',q.who==='rian'?'불을 든 리안과 겨울 사이, 식탁 왼쪽 바닥으로 빛을 보내자.':'도윤이 붙잡은 발판은 식탁 오른쪽에 있어. 그쪽을 비춰 달라고 하자.',
      [null,'오른쪽으로',null,'왼쪽으로',null,null]];
    case 'walk':return ['이번에는 겨울이 직접 걷기',q.who==='rian'?'식탁 왼쪽 바닥에 빛이 번졌어. ←로 돌아 ↑를 눌러 리안 쪽으로 가자.':
      '도윤이 덜컹이는 발판을 잡았어. 식탁 오른쪽으로 → 한 걸음, 빛을 따라 ↑로 올라가자.',
      [...arrows,null,null]];
    case 'hand':return ['내 손을 잡은 친구와 4번 문으로','앞에서 손을 내민 친구와 같이 가자.',one('같이 걸어가기')];
    default:return ['문 앞에서 다시 만났다.','아침을 기다리자.',one(null)];
  }
}
function call(q){
  if(q.ri<6&&(q.min===6||q.x<4))return q.ri<4?'리안 “손목 때문에 짚고 내려갈 수가 없어. 계단이 어디서 시작해서 어디서 끝나는지 보고 갈게.”':
    '리안 “다 내려왔어. 위쪽 문까지 조금만 더 비춰 줘.”';
  if(q.min<6&&(q.ri===6||q.x>4))return q.min<4?'민서 “물이 있는 건 보이는데 턱이 어디서 끝나는지 모르겠어. 더 밝게 해 줄래?”':
    '민서 “도윤아, 네 옆에 내 자리 좀 비워 줘.”';
  return '왼쪽 식당에서 리안이, 오른쪽 창가에서 민서가 대답한다. 도윤 “난 4번 문 앞이야. 여기서 기다릴게.”';
}
function follow(q){
  const before=q.ri,other=q.min;
  // 다음 발을 디딜 곳이 보이는 동안만 움직인다. 계단 한가운데서 빛이 사라지지 않도록 먼저 전 구간을 본다.
  while(q.ri<6&&visible(q,left[q.ri])&&visible(q,left[q.ri+1])){
    if(q.ri===1&&!spread(q))break;
    q.ri++;
  }
  while(q.min<6&&visible(q,right[q.min])&&visible(q,right[q.min+1]))q.min++;
  if(q.ri!==before)q.came=['ri',before];
  if(q.min!==other)q.came=['min',other];
  if(both(q)){
    q.phase='quiet';
    q.line=q.look==='winter'?'리안 “자, 다 왔… 잠깐. 겨울이는? 아까 거울에서도 맨 뒤에 숨더니.”':
      '도윤 “문 앞에 다 왔지?” 민서가 내 쪽을 가리켰다. “그럼 저 등을 누가 띄우고 있는데?”';
  }else if(q.ri!==before)q.line=q.ri===6?'리안이 도윤 곁에 섰다. “민서야, 거기서 우산 흔들어 봐.”':
    q.ri<4?'리안 “여기부터 계단이야. 끝이 안 보여.”':'담요를 목에 두른 리안이 한 계단씩 내려와 끝에 섰다.';
  else if(q.min!==other)q.line=q.min===6?'민서가 문 앞에서 고개를 돌렸다. “리안아, 손목으로 짚지 마!”':
    q.min===1?'민서가 물가에서 멈췄다. “어디부터 턱이야? 우산 끝으로 짚어 볼게.”':
    q.min<4?'민서 “빛을 가까이 대니까 턱이 하얗게 보여. 우산 끝으로 짚고 갈게.”':'민서가 물자국을 건너 우산을 들었다. “여기까지 왔어!”';
  else if(q.x<=3&&q.ri<4&&q.y<=3)q.line=q.high?'리안 “양쪽 난간 아래가 같이 보이면 갈게. 내 발도 보여야 해.”':'작업등을 낮추니 한 단만 또렷해졌다. 계단 건너편은 어둡다.';
  else if(q.x>=5&&q.min<4&&q.y<=3)q.line=q.high?'빛은 넓게 번지는데 젖은 턱이 바닥과 구별되지 않는다.':'민서 “발끝이랑 바로 앞의 하얀 선, 같이 비춰 줘.”';
  else q.line=q.high?'불빛이 넓게 퍼졌다. 바닥에 비친 빛은 옅어졌다.':'작업등 밑이 환해졌다. 불빛이 닿는 곳은 좁아졌다.';
}
function aim(q,i){
  if(i===5)q.high=!q.high;
  else{
    const x=q.x+dx[i],y=q.y+dy[i];
    if(x<0||x>8||y<0||y>4){q.warn='벽에 닿았다. 등을 안쪽으로 옮겨 보자.';return;}
    q.x=x;q.y=y;
  }
  if(q.phase==='lamp')follow(q);
  else q.line=canGrip(q)?(q.x===3?'리안이 안 다친 손을 내밀었다. “겨울아, 이번엔 내가 너 비춰 줄게.”':'도윤 “나한테 줘. 너 혼자 마지막에 오는 거 싫어.”'):
    q.y===0&&[3,4].includes(q.x)?'손끝이 작업등에 닿지 않는다. 조금 더 낮추자.':'리안과 도윤이 문 앞에서 손을 뻗는다. 민서가 노란 우산을 뒤집었다.';
}
function walk(q,i){
  const x=q.px+dx[i],y=q.py+dy[i],to=waiting(q);
  if(x===4&&y===3){q.warn='식탁 모서리에 무릎이 닿았다. 불빛이 번진 쪽으로 한 걸음 돌아가자.';return;}
  if(!(x===4&&y===4||x===to&&(y===4||y===3))){
    q.warn='발밑의 불빛이 끊긴다. '+partner(q)+'이 내민 손 쪽으로 가자.';return;
  }
  q.px=x;q.py=y;
  if(q.py===3){
    q.phase='hand';
    q.line=q.who==='rian'?'리안 “전에는 네가 내 손목 안 당기고 기다려 줬잖아. 나도 여기서 기다릴게.”':
      '도윤이 발판 진동을 눌렀다. “겨울아. 문은 저쪽에 있어. 아직 아무도 안 탔어.”';
  }else q.line=x===4?'겨울 “한 번만 더 비춰 줘.”':q.who==='rian'?'발밑에서 식탁 그림자가 물러났다. 리안이 빈손을 내밀었다.':'도윤이 발판에 발을 대자 덜컹임이 잦아들었다. 한 걸음만 더 가면 된다.';
}
function act(q,i){
  if(!instructions(q)[2][i])return;
  q.warn='';
  delete q.came;
  switch(q.phase){
    case 'dusk':
      q.phase='lamp';q.line='작업등을 띄웠다. 도윤 “'+(q.plan==='westFirst'?'서관이 먼저야. 우린 내일 여기서 기다렸다 가.':q.plan==='eastFirst'?'내일 우리부터 나가야 해. 여기서 자자.':'4번 문 여기야.')+' 다들 등 따라와.”';break;
    case 'lamp':
      if(i===4)q.line=call(q);else aim(q,i);break;
    case 'quiet':
      q.phase='offer';q.line='“나 아직 안 탔….” 열차도 없는데 그 말부터 나왔다. “나 아직 여기 있어. 이걸 놓으면 너희 발밑이 안 보여.”';break;
    case 'offer':
      if(i!==4){aim(q,i);break;}
      if(!canGrip(q)){q.warn='손이 닿지 않는다. 문 앞에서 손을 뻗은 사람 위로 등을 낮춰야 한다.';break;}
      q.who=q.x===3?'rian':'doyun';q.phase='back';q.x=waiting(q);q.y=2;
      q.line=q.who==='rian'?'리안이 내 쪽으로 돌아왔다. “너는 왜 꼭 맨 뒤에 남아? 등은 내가 들게. 이리 와.”':
        '도윤이 내 쪽으로 돌아왔다. “다들 그냥 출발하라고 웃던 거 기억나. 나도 웃었어. 미안해.”';break;
    case 'back':
      q.phase='shade';q.shade=0;q.line='민서가 노란 우산 안쪽에 흰 천을 펼쳤다. “겨울아, 네 안경 보여! 불은 어느 쪽으로 보내 줄까?”';break;
    case 'shade':
      q.shade=dx[i];
      if(q.shade!==shades(q)){q.line='식탁 반대편이 환해졌다. '+partner(q)+'이 내민 손 아래는 아직 어둡다.';break;}
      q.phase='walk';q.line='우산 안쪽 흰 천에 되비친 빛이 식탁 옆 그늘까지 퍼졌다. '+partner(q)+'의 신발이 보인다.';break;
    case 'walk':walk(q,i);break;
    case 'hand':{
      const r=q.who==='rian',name=partner(q);
      q.phase='done';q.py=0;q.px=4;
      q.line='문 앞에 담요 네 장을 나란히 폈다. 민서 “낮에 했던 것처럼 손 대 봐.” 이번엔 유리 대신 서로의 손바닥을 맞댔다.';
      return {done:true,result:{fact:r?'lampRian':'lampDoyun',
        memory:'겨울이 등을 띄워 친구들의 길을 비췄다. 마지막에 불빛 밖에 남은 겨울을 '+name+'이 데리러 왔다.',
        morning:(q.hour==='아침'?'동관 4번 문 앞.':'동관 4번 문은 '+q.hour+'에 열린다.')+
          (r?' 리안이 담요를 접으며 내 옆에 섰다. “너 갈 때 나도 갈게.”':' 도윤이 문 앞에서 자리를 한 뼘 비웠다. “겨울아, 여기 네 자리.”')}};
    }
  }
  return {done:false};
}

const ink='#09172a',dim='#456078',warm='#ffd37b',paper='#fff3d8',ice='#76dded',mint='#89f1c6';
const box=(x,y,w,h,c,r=3,edge='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}"/>`;
const circle=(x,y,r,c,op=1,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${op}" stroke="${s}" stroke-width="${w}"/>`;
const line=(d,c,n=2,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linejoin="round" stroke-linecap="round" ${attrs}/>`;
const text=(x,y,s,c=paper,n=15)=>`<text x="${x}" y="${y}" font-size="${n}" font-weight="700" text-anchor="middle" fill="${c}">${s}</text>`;
const X=x=>50+x*40,Y=y=>62+y*40;
const names=['겨울','리안','민서','도윤'],coats=['#ef9640','#c56059','#936187','#53699d'];
function face(x,y,i,hot=false){
  const c=coats[i];
  return `<g transform="translate(${x},${y})">`+
    circle(0,-2,15,ink,.93,hot?warm:dim,hot?2:1)+
    box(-10,1,20,8,c,4)+circle(0,-5,10,c)+circle(0,-4,8.5,'#ffdebc')+
    line(i===1?'M-9-5Q-5-19 6-12L9-6 4-9 2-6 -1-8 -8-5':'M-9-7Q-2-18 8-9L3-9 -3-7',c,4)+
    circle(-3,-4,1,ink)+circle(3,-4,1,ink)+line('M-2 0Q0 2 2 0','#a85b4a',1)+
    (!i?line('M-8-6h6v5h-6zM2-6h6v5H2zM-2-5H2',ink,1.3):'')+
    box(-17,10,34,17,ink,3)+text(0,23,names[i],hot?warm:paper,14)+'</g>';
}
function lamp(q){
  const x=X(q.x),y=Y(q.y),t=q.high?2.36:1.18,r=40*t;
  let s=circle(x,y,r,warm,q.high?.093:.21,q.high?'#dcb862':'#ffe5a2',1.7);
  for(let i=1;i<=5;i++)s+=circle(x,y,r*i/6,warm,q.high?.04:.08);
  return s;
}
function lightIcon(x,y){
  return `<g transform="translate(${x+12},${y-19})">`+
    circle(0,0,14,warm,.16)+line('M-5-6V-9Q0-13 5-9V-6',warm,2)+
    box(-8,-7,16,12,'#80552a',3,warm)+box(-6,-4,12,7,'#fffce2',2)+
    line('M-10 2l-4 3M10 2l4 3M0 7v3',warm,1.7)+'</g>';
}
function brolly(x,y,open){
  if(!open)return line(`M${x} ${y-10}v25q-5 4-6-1`,warm,2)+line(`M${x-2} ${y}l2-9 2 9v6h-4z`,'#ffcb39',2);
  return `<g transform="translate(${x},${y})">`+
    line('M0-20v46q-7 4-8-1',warm,3)+
    '<path d="M-27 0Q-24-24 0-21Q24-24 27 0Q12-6 0 1Q-12-6-27 0" fill="#ffcf41" stroke="#ffea9a" stroke-width="2"/>'+
    '<path d="M-25 0Q-12-11 0-2Q12-11 25 0Q0 14-25 0" fill="#fff1ce"/>'+
    line('M0-21Q9-18 12-5M0-21Q-9-18-12-5','#ce7e32',1.6)+'</g>';
}
function finalArt(q){
  let s=box(8,8,404,264,'#102b42',13,dim)+line('M34 60h352',dim)+text(210,42,'동관 4번 문 앞',paper,20);
  for(let i=0;i<4;i++){
    const n=[1,0,3,2][i],x=62+i*99;
    s+=box(x-40,92,80,132,'#091c2e',9,dim)+box(x-32,100,64,35,paper,8)+
      box(x-35,131,70,82,coats[n],6)+line(`M${x-33} 147h66m-66 50h66`,paper,3)+
      face(x,116,n,n===0);
  }
  return s+text(210,251,'“잘 자. 아침에 같이 일어나자.”',warm,17);
}
function trace(path,model){
  if(path.length<2||globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches)return model;
  const [x,y]=path.at(-1);
  const values=path.map(([a,b])=>[40*(a-x),40*(b-y)].join(' ')).join(';');
  return `<g><animateTransform attributeName="transform" type="translate" values="${values}" dur="${(path.length-1)*.14}s" fill="freeze"/>${model}</g>`;
}
function scene(q){
  const across=held(q)||q.phase==='shade',open=across&&q.phase!=='back';
  const ri=left[q.ri],min=right[q.min],who=waiting(q);
  const label=q.phase==='done'?'문 앞에 나란히 누운 네 친구':across?partner(q)+'이 겨울에게 돌아왔다. 식탁 옆까지 빛이 번진다.':
    '리안은 왼쪽 식당, 민서는 오른쪽 창가에서 4번 문으로 간다. 겨울은 아래쪽 식탁 뒤에 남았다.';
  const begin=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 286" width="420" height="286" role="img" aria-label="${label}">`;
  if(q.phase==='done')return begin+finalArt(q)+'</svg>';
  let s=begin+box(0,0,420,286,ink,0)+box(12,8,396,240,'#12293d',9,dim);
  for(let x=0;x<9;x++)for(let y=0;y<5;y++){
    const seat=y===1&&(x<3||x>5)||y===3&&(x===1||x===7);
    s+=box(X(x)-19,Y(y)-19,38,38,seat?'#132536':'#1f384c',3,'#294357');
    if(seat)s+=box(X(x)-14,Y(y)-11,28,22,'#385169',4)+line(`M${X(x)-10} ${Y(y)+5}h20`,dim,2);
  }
  s+=box(130,10,160,27,'#27475a')+text(210,30,'4번 문 앞',paper,17)+
    text(72,30,'공동 식당',ice,15)+text(350,30,'동관 창가',ice,15);
  for(const x of [40,80,320,360])s+=box(x,49,24,30,'#376380',1)+line(`M${x+5} 66l11-10`,'#85bed6',2);
  s+=box(30,126,160,33,'#233c54',3,dim);
  for(let i=0;i<8;i++)s+=line(`M${43+i*19} 129v27`,i%2?'#425d6b':'#60818a',3);
  for(const x of [0,3])s+=box(X(x)-11,131,22,22,visible(q,[x,2])?mint:'#416475',2);
  s+=box(264,122,99,39,'#0d2437',9,'#2d576d');
  for(const x of [6,7]){
    const edge=visible(q,[x,2]);
    s+=line(`M${X(x)-14} 155h28`,edge?mint:'#355264',edge?5:2)+
      line(`M${X(x)-12} 137q7-5 13 0t13 0`,edge?ice:'#305166',2);
  }
  s+=box(192,123,36,81,'#112335',4,dim)+box(196,126,28,73,'#785646',3)+
    line('M201 130v64m17-65v65','#966f52',1)+circle(210,139,8,paper)+circle(210,139,5,'#74868b');
  if(!across){
    s+=line('M50 182V142h120V62M370 182V142H250V62','#b0c8d4',1.8,'stroke-dasharray="3 7"');
    if(q.phase!=='dusk')s+=lamp(q);
    if(!both(q)){
      s+=box(19,9,107,28,ink,4)+text(72,29,q.ri===6?'공동 식당':'계단 양 끝',spread(q)?mint:paper,15)+
        box(296,9,105,28,ink,4)+text(349,29,q.min===6?'동관 창가':'젖은 턱',right.slice(2,4).some(p=>visible(q,p))?mint:paper,15);
    }
    const rian=face(X(ri[0]),Y(ri[1]),1);
    const minseo=face(X(min[0]),Y(min[1]),2)+brolly(X(min[0])+(q.min===6?23:-21),Y(min[1]),false);
    s+=q.came?.[0]==='ri'?trace(left.slice(q.came[1],q.ri+1),rian):rian;
    s+=q.came?.[0]==='min'?trace(right.slice(q.came[1],q.min+1),minseo):minseo;
    s+=face(210,62,3)+face(210,222,0,q.phase==='quiet');
    if(q.phase!=='dusk')s+=lightIcon(X(q.x),Y(q.y)+(q.y===1?19:0));
    if(q.phase==='offer')for(const x of [170,210])s+=line(`M${x-4} 96l4-4 4 4`,mint,3);
  }else{
    const x=X(who);
    s+=lamp(q);
    if(open){
      const ray=X(4+q.shade);
      s+=`<path d="M210 151 L${ray-23} 236 H${ray+23} L${210+q.shade*10} 151 Z" fill="#ffe096" fill-opacity=".26"/>`;
      if(q.shade){
        for(const y of [182,222])s+=box(ray-16,y-14,32,29,'#8c774e',3,warm);
        if(q.shade===shades(q))s+=line(`M210 222H${ray}V182`,warm,3,'stroke-dasharray="4 6"');
      }
    }
    const r=q.who==='rian',helper=face(x,142,r?1:3)+lightIcon(x,142);
    s+=face(r?250:170,62,r?3:1)+face(210,99,2)+brolly(210,149,open);
    s+=q.phase==='back'?trace(r?[[3,0],[3,1],[3,2]]:[[4,0],[5,0],[5,1],[5,2]],helper):helper;
    if(q.phase==='hand')s+=line(`M${x-11} 149l-10 11 10 14`,'#ffce98',5);
    s+=face(X(q.px),Y(q.py),0,true);
  }
  const status=q.phase==='dusk'?'식탁 밑 작업등':q.phase==='quiet'?'불빛 밖에 남은 한 사람':
    q.phase==='shade'?'우산   ·   바닥으로 빛 보내기':across?open?'겨울   ·   식탁 옆으로 걷기':'우산 안쪽의 흰 천':q.phase==='offer'?'작업등   ·   손높이에서 넘기기':
      q.high?'높이   ·   넓고 옅은 빛':'가까이   ·   좁고 밝은 빛';
  return s+text(210,274,status,warm,16)+'</svg>';
}
function view(q){
  const [goal,hint,buttons]=instructions(q);
  return {scene:scene(q),goal,hint,buttons,line:q.warn||q.line};
}
export const thirteenthNight={day:13,place:'동관 공동 식당',title:'나 아직 여기 있어',offer:'13일 밤 · 불 꺼진 식당에서 친구들 만나기',
  start,view,act,closing:q=>({scene:scene(q),line:q.line})};
