// 동료와 해결하는 다섯 현장. 저장에는 숫자와 짧은 결과 문장만 남긴다.
// 도형과 성공 판정은 같은 수치에서 계산한다. 움직임·소리 없이도 상태를 읽을 수 있다.
const ink='#0d2231',dim='#8eabbc',paper='#f1f7ee',mint='#83edcd',warm='#ffbf77',blue='#82c8ff';
const box=(x,y,w,h,fill,edge='none',r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${edge}" stroke-width="2" rx="${r}"/>`;
const dot=(x,y,r,fill,edge='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
const path=(d,c,w=2,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const txt=(x,y,s,c=paper,size=16,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${size}" font-weight="700" fill="${c}">${s}</text>`;
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function frame(title,status,content,description){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 196" role="img" aria-label="${title}. ${status}. ${description}" style="display:block;width:100%;height:auto;background:#0d2231;border-radius:12px;font-family:inherit">${box(0,0,480,196,ink)}${txt(15,25,title,paper,17,'start')}${txt(465,25,status,mint,16,'end')}${path('M14 37H466','#305067',1)}${content}</svg>`;
}
function make(site,init,view,act){
  return {site,start:()=>({...init,mistakes:0,msg:''}),view,act(s,i){
    if(!Number.isInteger(i)||s.done||!view(s).buttons[i])return;
    s.msg='';
    const result=act(s,i);
    if(result){s.done=true;return result;}
  }};
}
function retry(s,msg){s.mistakes++;s.msg=msg;}
function success(s,text,extra=true){return {text,bonus:!s.mistakes&&extra};}

// 2일차. 큰 진동에 가려진 작은 진동. 완충재를 흔들림의 배에 대면 그 부분의 진폭이 준다.
const amplitudes=[[3,8,2,5,3],[1,0,2,5,3],[0,0,0,0,0]];
const hush=make(0,{x:2,n:0,moves:0},s=>{
  const amp=amplitudes[s.n],X=i=>72+i*84;
  let v=path('M25 103H455',dim,1,'stroke-dasharray="4 6"');
  for(let i=0;i<5;i++){
    const x=X(i),a=amp[i]*4;
    v+=box(x-36,99-a,72,a*2+8,a?'#2f3840':'#174743',a?'#775740':mint)+
      path('M'+(x-33)+' 103h66',a?warm:mint,4,'class="lodge-plate" style="--rise:-'+a+'px;--fall:'+a+'px"')+
      txt(x,88-a,amp[i]||'고정',a?warm:mint,17);
  }
  v+='<style>@media(prefers-reduced-motion:no-preference){.lodge-plate{animation:lodge-ring .8s linear infinite}@keyframes lodge-ring{0%,50%,100%{transform:translateY(0)}25%{transform:translateY(var(--fall))}75%{transform:translateY(var(--rise))}}}</style>';
  v+=box(X(s.x)-33,146,66,13,mint)+path('M'+X(s.x)+' 157v10',mint,3)+txt(X(s.x),186,'완충재',mint);
  return {scene:frame('숙직실 · 발판 흔들림','고정 '+s.n+' / 2',v,'왼쪽부터 흔들림 '+amp.join(', ')+'. 완충재는 '+(s.x+1)+'번째.'),
    line:s.msg||(s.n?'도윤 “발판 소리는 작아졌는데… 똑, 똑. 너도 들려?”':'도윤 “내가 멈춰도 여기가 덜컹거려. 이 소리부터 줄여 보자.”'),
    goal:'흔들림이 가장 큰 칸 아래로 완충재를 옮겨 두 군데를 차례로 잡자.',
    buttons:[s.x?'← 왼쪽':null,s.x<4?'오른쪽 →':null,'도윤과 받치기'],
    hint:'숫자가 클수록 위아래로 크게 흔들려. 가장 많이 움직이는 곳에 푹신한 재료를 대면 진동 에너지를 잘 흡수해. 세 칸 안에 두 곳을 찾아보자.'};
},(s,i)=>{
  if(i<2){s.x+=i?1:-1;s.moves++;return;}
  const a=amplitudes[s.n];
  if(a[s.x]!==Math.max(...a))return retry(s,'도윤 “거긴 소리가 그대로야. 주황색으로 더 크게 흔들리는 쪽 봐.”');
  if(++s.n===2)return success(s,'발판이 멎었다. 똑, 똑. 벽을 타고 작은 울림이 두 번 더 온다.',s.moves<=3);
});

// 6일차. 물이 한 줄 흐를 때마다 표식이 화살표 방향으로 한 칸 밀린다.
const channels=[{flow:[1,0,1],goal:6},{flow:[-1,1,-1],goal:2}];
function drift(s){
  const {flow,goal}=channels[Math.min(s.n,1)],xs=[s.x];
  for(const f of flow)xs.push(xs.at(-1)+f);
  return {flow,goal,xs};
}
const current=make(1,{n:0,x:3},s=>{
  const {flow,goal,xs}=drift(s),X=k=>45+(k-1)*78;
  let v=box(6,75,468,84,'#16384e')+row(6,k=>txt(X(k+1),62,k+1,k+1===s.x?ink:dim));
  v+=row(3,j=>row(6,k=>txt(X(k+1),96+j*27,flow[j]>0?'→':flow[j]<0?'←':'↓',blue,21)));
  v+=row(5,k=>path('M'+(84+k*78)+' 75v84','#3c5c74',1));
  v+=dot(X(s.x),57,14,mint)+txt(X(s.x),63,s.x,ink,17)+box(X(goal)-32,163,64,26,'#543e2c',warm)+txt(X(goal),182,'받이 '+goal,warm);
  if(s.tried){
    const coords=xs.map((p,k)=>Math.max(3,Math.min(477,X(p)))+','+(72+k*28));
    v+=path('M'+coords.join('L'),paper,3,'stroke-dasharray="4 5"')+dot(Math.max(5,Math.min(475,X(xs.at(-1)))),156,5,paper);
  }
  return {scene:frame('물순환 체험장 · 모형 수로','확인 '+s.n+' / 2',v,'출발 '+s.x+'번. 물살 '+flow.map(f=>f>0?'오른쪽':f<0?'왼쪽':'직진').join(', ')+'. 받이 '+goal+'번.'),
    line:s.msg||(s.n?'민서 “두 번째 물길은 방향이 또 달라. 반대쪽 받이까지 보내 줘.”':'민서 “어느 쪽으로 가야 리안이 안 젖을까? 모형에 표식을 띄워서 물살부터 보자.”'),
    goal:'출발 칸을 골라 표식을 띄우자. 한 줄 내려갈 때마다 화살표만큼 밀린다.',
    buttons:[s.x>1?'← 한 칸':null,s.x<6?'한 칸 →':null,'표식 띄우기'],
    hint:'가로 화살표는 옆으로 한 칸, ↓는 그대로 내려와. 받이에서 거꾸로 따라가면 돼. 두 번 다 흘려보내지 않고 받으면 여유가 생겨.'};
},(s,i)=>{
  if(i<2){s.x+=i?1:-1;s.tried=false;return;}
  const {xs,goal}=drift(s);s.tried=true;
  if(xs.some(x=>x<1||x>6))return retry(s,'민서 “옆 벽에 걸렸어. 출발을 안쪽으로 옮겨 보자.”');
  if(xs.at(-1)!==goal)return retry(s,'표식이 '+xs.at(-1)+'번으로 흘렀다. 출발을 '+(xs.at(-1)>goal?'왼쪽':'오른쪽')+'으로 옮기자.');
  s.tried=false;
  if(++s.n===2)return success(s,'표식 두 개가 모두 받이에 걸렸다. 민서가 물이 닿지 않는 쪽을 가리켰다.');
});

// 9일차. 유입량은 보존된다. 두 배수로는 각자 한정된 유량만 처리할 수 있다.
const flow9=({a,b})=>9-a-b;
const sluice=make(0,{a:1,b:1},s=>{
  const c=flow9(s);
  let v=txt(240,59,'위에서 매초 9칸',blue)+path('M240 66V77M83 78H397',blue,6);
  [s.a,c,s.b].forEach((n,i)=>{
    const x=83+i*157,cap=[4,3,3][i],tag=['왼쪽 배수로','리안 쪽','오른쪽 배수로'][i];
    v+=path('M'+x+' 78v26',i===1?(n>cap?warm:mint):blue,n*3)+
      box(x-70,101,140,85,i===1?'#18394c':'#102c40')+txt(x,123,tag,dim)+
      row(i===1?9:cap,j=>box(x-57+13*j,134,10,13,j<n?(j<cap?mint:warm):'#355269','none',2))+
      txt(x,173,n+' / '+cap+'칸',n>cap?warm:mint,18);
  });
  // 어젯밤 쓴 분필로 도윤이 리안이 맡을 수 있는 세 칸의 경계를 짚는다.
  if(s.chalk)v+=path('M221 129L222 151M215 130L221 127L228 129',paper,3)+
    path('M222 153L221 157',paper,2);
  return {scene:frame(s.chalk?'도윤의 분필선 · 세 칸':'안내소 · 튀어 오르는 물',c>3?'가운데 물살이 세다':'이제 얼릴 수 있다',v,
      (s.chalk?'가운데 세 칸 끝에 분필선. ':'')+'왼쪽 '+s.a+' / 4, 리안 쪽 '+c+' / 3, 오른쪽 '+s.b+' / 3'),
    line:s.msg||(s.chalk?(c>3?'도윤이 어젯밤 분필로 세 칸에 선을 그었다. “리안아, 내가 여기까지 줄일게.”':
      '리안 “도윤아, 선 안에 들어왔어. 가운데만 얼릴게.”'):
      c>3?'리안 “물이 계속 튀어서 방송이 안 들려. 양옆으로 조금만 빼 줄래?”':'리안 “이 정도면 내가 막을 수 있어. 물살이 더 약하면 힘도 덜 들고.”'),
    goal:'양쪽 배수로로 물을 나눠 가운데만 매초 3칸 이하로 줄인 뒤 리안과 얼리자.',
    buttons:[s.a<4?'왼쪽 더 열기':null,s.b<3?'오른쪽 더 열기':null,s.a?'왼쪽 줄이기':null,s.b?'오른쪽 줄이기':null,'리안과 얼리기'],
    hint:'위에서 온 물 9칸은 세 갈래로 나뉘어. 양옆으로 매초 6칸을 보내면 버틸 수 있고, 둘 다 끝까지 열면 리안의 힘을 더 아낄 수 있어.'};
},(s,i)=>{
  if(i<4){s[i%2?'b':'a']+=i<2?1:-1;return;}
  const n=flow9(s);
  if(n>3)return retry(s,'물보라가 얼음을 밀어냈다. 리안 “괜찮아. 옆으로 '+(n-3)+'칸만 더 빼 줄래?”');
  return success(s,'양쪽으로 물을 나눠 보내자 리안이 가늘어진 물줄기를 얼렸다. 수신기 소리가 들린다.',n===2);
});

// 11일차. 원래 진동과 도윤의 진동은 같은 주기다. 두 파형은 같은 위치에서 더해진다.
const waveState=s=>{
  const shift=s.phase*Math.PI/2,at=t=>[3*Math.sin(t),s.mag*Math.sin(t+shift)];
  const rem=Math.sqrt(Math.max(0,9+s.mag*s.mag+6*s.mag*Math.cos(shift)));
  return {at,rem};
};
function sine(y,f,h,col){
  return path('M'+Array.from({length:101},(_,k)=>(18+k*4.44).toFixed(1)+','+(y-h*f(k*.04*Math.PI)).toFixed(1)).join('L'),col,3);
}
const silence=make(5,{phase:1,mag:1},s=>{
  const {at,rem}=waveState(s);
  let v=txt(22,59,'받침 3',warm,16,'start')+txt(147,59,'도윤 '+s.mag,blue,16,'start')+txt(458,59,'박자 차 '+s.phase+' / 4',paper,16,'end');
  v+=path('M18 88H462M18 161H462','#466373',1)+sine(88,t=>at(t)[0],6,warm)+sine(88,t=>at(t)[1],6,blue);
  v+=txt(22,131,'합친 뒤',dim,15,'start')+box(18,156,444,10,'#165044','none',0)+sine(161,t=>at(t)[0]+at(t)[1],4,rem<=1?mint:paper);
  return {scene:frame('창가 수신대 · 진동','남은 흔들림 '+rem.toFixed(1),v,'받침 세기 3. 도윤 세기 '+s.mag+'. 박자 차 '+s.phase+' / 4.'),
    line:s.msg||(rem<=1?'도윤 “가라앉았어. 지금 내가 눌러 둘까?”':'도윤 “바람 불 때마다 받침이 울려. 내 진동으로 반대로 밀어 볼게.”'),
    goal:'주황색 마루와 파란색 골을 겹치고 세기를 조절하자. 흔들림이 1 이하면 고정할 수 있다.',
    buttons:['한 칸 앞당기기','한 칸 늦추기',s.mag<4?'더 세게':null,s.mag?'더 약하게':null,'받침 고정'],
    hint:'두 진동은 위아래 움직임을 더한 만큼만 남아. 반 주기 어긋나면 마루와 골이 겹쳐. 세기까지 같으면 남은 진동은 0이야.'};
},(s,i)=>{
  if(i<2){s.phase=(s.phase+(i?3:1))%4;return;}
  if(i<4){s.mag+=i===2?1:-1;return;}
  const {rem}=waveState(s);
  if(rem>1)return retry(s,s.phase===2?'도윤 “방향은 맞았어. 이제 세기만 맞춰 줘.”':'도윤 “더 흔들려. 주황색이 높을 때 파란색은 낮아야 해.”');
  return success(s,'두 진동이 서로를 줄였다. 도윤이 조용해진 발판을 붙들자 수신대가 멎었다.',rem===0);
});

// 13일차. 바닥의 흙 돌기(높이 1)와 광원 사이의 수평 거리 120.
// 닮은 삼각형에 따라 그림자의 길이는 120 / (광원 높이 - 1).
function shadow(s){
  const sign=s.side?-1:1,foot=240+sign*120/(s.h-1);
  return {lamp:240-sign*120,foot,target:s.n?120:300};
}
const print=make(2,{h:5,side:1,n:0},s=>{
  const {lamp,foot,target}=shadow(s),y=146-s.h*18;
  let v=path('M26 146H454',dim,3)+box(235,128,10,18,'#c5986a','none',2)+
    path('M'+lamp+' '+y+'L'+foot+' 146',warm,2)+
    path('M240 144H'+foot,'#030b11',9)+dot(foot,144,4,warm)+
    path('M'+lamp+' '+y+'V146',blue,1,'stroke-dasharray="3 4"')+
    dot(lamp,y,9,warm,paper)+txt(lamp+(s.side?22:-22),y+6,'높이 '+s.h,blue,16,s.side?'start':'end')+
    txt(240,118,'흙',dim,15)+box(target-11,134,22,22,'none',mint,4)+txt(target,180,'발자국 끝',mint);
  return {scene:frame('창가 · 옆에서 비추기','발자국 '+s.n+' / 2',v,'빛은 '+(s.side?'오른쪽':'왼쪽')+' 높이 '+s.h+'. 발자국 끝은 '+(target>240?'오른쪽':'왼쪽')+' '+Math.abs(target-240)+', 그림자 길이 '+Math.abs(foot-240)+'.'),
    line:s.msg||(s.n?'민서 “다른 발은 반대쪽이야. 이번엔 자국이 훨씬 길어.”':'민서 “창이 뿌예서 안 보여. 바닥에 눌린 흙이라도 좀 비춰 줄래?”'),
    goal:'빛을 비스듬히 비춰 그림자 끝의 주황 점을 초록 네모 안에 넣고 자국을 확인하자.',
    buttons:[s.side?'왼쪽에서 비추기':'오른쪽에서 비추기',s.h>2?'빛 낮추기':null,s.h<5?'빛 올리기':null,'자국 확인'],
    hint:'그림자는 빛을 비춘 쪽의 반대편에 생겨. 빛을 낮출수록 그림자는 길어져. 두 자국 모두 처음에 맞춰 보자.'};
},(s,i)=>{
  if(!i){s.side=1-s.side;return;}
  if(i<3){s.h+=i===1?-1:1;return;}
  const {foot,target}=shadow(s);
  if(Math.abs(foot-target)>11)return retry(s,(foot-240)*(target-240)<0?'그림자가 자국 반대편으로 뻗었다. 손전등 위치를 바꿔 보자.':
    Math.abs(foot-240)<Math.abs(target-240)?'그림자가 짧아 자국에 닿지 않는다. 손전등을 더 낮춰 보자.':'그림자가 자국 너머로 갔다. 손전등을 조금 높여 보자.');
  if(++s.n===2)return success(s,'옆으로 길게 드리운 그림자 사이에 같은 밑창 무늬가 두 번 드러났다.');
});

export const waves={2:hush,6:current,9:sluice,11:silence,13:print};
