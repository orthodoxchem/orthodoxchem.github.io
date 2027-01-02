// 부두에서 병원까지. 선택한 증거의 출처가 다음 장치의 실제 배치를 바꾼다.
// 저장한 증거가 없는 이전 판에서는 장치에 남은 원본을 다시 읽을 수 있다.
const bg='#0c202e',panel='#19364b',ink='#f3f6f1',teal='#7af0cd',amber='#ffc071',sky='#8bcaff',dim='#98b2c3';
const text=(x,y,t,c=ink,size=17,a='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+a+'" font-weight="700">'+t+'</text>';
const box=(x,y,w,h,c=panel,stroke='none',r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="2"/>';
const path=(d,c=dim,w=2)=>'<path d="'+d+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+w+'" stroke="'+c+'" fill="none"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function frame(name,status,alt,shapes){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 196" role="img" aria-label="'+name+'. '+status+'. '+alt+'" style="display:block;width:100%;height:auto;background:#0c202e;border-radius:12px;font-family:inherit">'+
    box(0,0,480,196,bg)+text(15,25,name,ink,17,'start')+text(465,25,status,teal,16,'end')+path('M14 37H466','#315166',1)+shapes+'</svg>';
}
function device(title,job,instrument,init,view,act){
  return {title,job,instrument,start:(facts={})=>({...init(facts||{}),msg:''}),view,act(s,i){
    if(s.done||!Number.isInteger(i)||!view(s).buttons[i])return;
    s.msg='';
    const result=act(s,i);
    if(result){s.done=true;return result;}
  }};
}
function warn(s,t){s.msg=t;}
const found=(fact,route,text,memory)=>({text,fact,route,memory});

// 6-6. 축에서 떨어진 거리와 질량의 곱이 양쪽에서 같아야 한다.
const cart=device('바퀴가 문에 끼었다','장부 상자로 견학차 수평 맞추기','짐받이 저울',()=>({kg:0,x:1}),s=>{
  const torque=s.kg*s.x,tilt=Math.sign(torque-6)*5;
  const side=torque===6?'수평':(torque>6?'오른쪽':'왼쪽')+'이 무거움';
  const load=(x,label,k,c)=>box(x-42,57,84,47,panel,c)+text(x,76,label,c,15)+text(x,96,k+' kg');
  const top='<g transform="rotate('+tilt+' 240 108)">'+load(63,'고정 짐',2,amber)+
    path('M35 108H445',ink,6)+repeat(7,i=>i===3?'':dot(63+i*59,108,5,sky)+text(63+i*59,134,Math.abs(3-i),dim))+
    (s.kg?load(240+59*s.x,(s.kg-1)+'부두',s.kg,teal):'')+'</g>';
  return {scene:frame('견학차 · 축에서 잰 거리',side,'왼쪽 2 kg은 세 칸에 고정. '+(s.kg?'오른쪽 '+s.kg+' kg은 '+s.x+'칸.':'오른쪽은 비었다.'),
    path('M240 108l-17 33h34z',sky,3)+top+dot(240,108,7,sky)+
    text(120,180,'왼쪽  2 × 3 = 6',amber)+text(354,180,s.kg?'오른쪽  '+s.kg+' × '+s.x+' = '+torque:'상자를 하나 고르자',teal)),
    line:s.msg||(s.kg?'도윤 “상자를 바깥으로 밀어 봐. 멀리 놓을수록 이쪽이 더 내려가.”':'민서 “차가 왼쪽으로 기울어서 문에 걸렸어. 오른쪽에 상자 하나만 올려 줘!”'),
    goal:s.kg?'양쪽 값이 같아지면 차를 밀자. 상자는 바꿔도 돼.':'경적 기록이 든 상자 하나를 고르자. 뚜껑에 부두 지도나 받침판이 붙어 있다.',
    buttons:['1부두 2 kg · 지도','2부두 3 kg · 판',s.kg&&s.x>1?'← 축 쪽':null,s.kg&&s.x<3?'바깥쪽 →':null,s.kg?'같이 밀기':null],
    hint:'축까지의 칸 수에 무게를 곱해 봐. 왼쪽은 2 × 3이야. 오른쪽은 2 kg을 세 칸 밖에 두거나 3 kg을 두 칸 밖에 두면 돼.'};
},(s,i)=>{
  if(i<2){s.kg=2+i;return;}
  if(i<4){s.x+=i===2?-1:1;return;}
  if(s.kg*s.x!==6)return warn(s,s.kg*s.x<6?'민서 “아직 왼쪽이 걸려. 상자를 더 멀리!”':'도윤 “이번엔 오른쪽이 닿아. 한 칸만 안으로!”');
  return s.kg===2?found('pierOne','scan','1부두 지도를 펼쳤다. 장부에 경적이 울린 시각도 적혀 있다.','1부두 녹음에서 긴 경적은 06시 15분 08초에 시작한다.'):
    found('pierTwo','bridge','2부두 상자에서 받침판을 뺐다. 뚜껑 안쪽에 경적 시각이 찍혀 있다.','2부두 녹음에서 긴 경적은 06시 15분 10초에 시작한다.');
});

// 7-2. 같은 경적의 시작을 기준으로 서로 다른 시계의 녹음을 겹친 뒤
// 각자 잡음이 없는 구간을 이어야 방송 첫머리가 온전히 남는다.
const radio=device('두 배가 비었다고?','경적을 맞추고 잡음 없는 말을 잇기','부두 녹음기',f=>({
  second:f['6-6']?.fact==='pierTwo',backup:!f['6-6'],offset:0,cut:0
}),s=>{
  const shift=s.second?2:-2,match=s.offset===shift;
  const base=s.second?10:8,other=s.second?8:10,first=s.second?2:1;
  // 시계를 끝까지 당겨도 첫 경적의 앞부분이 부두 번호와 겹치지 않게 한다.
  const tick=n=>164+(n-5)*24;
  const track=(port,at,y,c)=>text(39,y+6,port+'부두',c,15)+path('M68 '+y+'H458',dim,1)+
    repeat(3,i=>box(tick(at)+[-86,-44,0][i],y-(i===2?14:9),i===2?75:13,i===2?28:18,c,'none',4));
  const wave=repeat(8,i=>text(tick(2+2*i),62,(2+2*i)+'초',dim,15))+
    path('M'+tick(base)+' 68V152',teal,2)+track(first,base,90,teal)+track(3-first,other+s.offset,134,match?teal:amber)+
    text(240,182,(s.backup?'기기 기록':'어제 장부')+' · '+first+'부두 긴 경적  06:15:'+String(base).padStart(2,'0'),sky);
  const opening='“선실은…”',ending='“…두 배 모두 비웠습니다.”';
  const transcript=s.cut===3?opening+'  '+ending:s.cut===2?opening:'선명한 쪽을 이어 듣자.';
  const cut=repeat(2,k=>text(41,95+k*48,(k+1)+'부두',sky,15)+repeat(3,j=>{
    const noise=k===1-j,chosen=j<s.cut-1;
    return box(80+j*128,70+k*48,117,36,noise?'#48312d':panel,chosen&&!noise?teal:'none')+
      text(138+j*128,94+k*48,noise?'치지직':j<2?'목소리':k?'판 보관함':'옆 통로',noise?amber:teal,16);
  }))+repeat(3,j=>text(138+j*128,60,['첫마디','뒷마디','안내'][j],j===s.cut-1?teal:dim,16))+
    text(240,181,transcript,ink,18);
  return {scene:frame('두 녹음 · 06시 15분',s.cut?'이어 듣기 '+s.cut+' / 3':(3-first)+'부두 '+(s.offset>0?'+':'')+s.offset+'초',
    s.cut?'1부두는 첫마디만, 2부두는 뒷마디만 온전하다. '+transcript:first+'부두 긴 경적 '+base+'초, '+(3-first)+'부두 긴 경적 '+(other+s.offset)+'초.',s.cut?cut:wave),
    line:s.msg||(s.cut===3?'2부두 '+ending+'  민서 “선실만 비웠구나! 그럼 사람들은 어디로 갔대?”':s.cut===2?'1부두 '+opening+'  겨울 “잠깐, 선실이라고 했어?”':s.cut?'리안 “같은 방송이야. 이쪽에서 안 들리는 말이 저쪽엔 남아 있어.”':'민서 “창문이 열렸잖아.”  도윤 “두 군데서 녹음했네. 경적부터 맞춰 볼게.”'),
    goal:s.cut===3?'대피 장소는 두 녹음에 다 남았다. 가는 길에 쓸 안내를 하나 고르자.':s.cut===2?'잡음 없이 뒷마디가 들리는 부두를 고르자.':s.cut?'잡음 없이 첫마디가 들리는 부두를 고르자.':'아래 녹음을 움직여 긴 경적이 시작되는 곳을 맞추자.',
    buttons:s.cut?(s.cut===3?['옆 통로 열기','구조판 챙기기']:['1부두 이어 듣기','2부두 이어 듣기']):[s.offset>-3?'← 1초 당기기':null,s.offset<3?'1초 늦추기 →':null,'같이 재생'],
    hint:'두 기기의 시계가 달라도 같은 경적을 기준으로 맞출 수 있어. 긴 막대의 왼쪽 끝을 일치시킨 뒤 1부두 첫마디와 2부두 뒷마디를 이어 봐.'};
},(s,i)=>{
  if(!s.cut){
    if(i<2){s.offset+=i?1:-1;return;}
    if(s.offset!==(s.second?2:-2))return warn(s,'리안 “경적이 두 번 울려. 긴 막대가 시작하는 자리를 맞춰 봐.”');
    s.cut=1;return;
  }
  if(s.cut<3){
    if(i!==s.cut-1)return warn(s,'도윤 “여긴 잡음만 들려. 같은 자리에서 다른 녹음을 틀어 봐.”');
    s.cut++;return;
  }
  return i===0?found('pierLane','trail','옆 통로의 잠금이 풀렸다. 리안이 방금 이은 방송을 다시 틀었다.','1부두와 2부두의 경적을 겹쳐 잔교로 가는 옆문 안내를 찾았다.'):
    found('pierBoard','bridge','보관함에서 판을 꺼내자 민서가 다시 듣기 버튼을 눌렀다.','경적을 맞춰 이은 방송 끝에 구조판 보관함 안내가 남아 있었다.');
});

// 8-4. 선곡기 스위치는 연결된 모든 접점을 뒤집는다.
// 두 채널에 같은 세기로 같은 음악이 녹음돼 있다. 오른쪽에서 왼쪽을 빼면 음성만 남는다.
const labels=['번호','전환','재생'],links=[6,3,2];
const player=device('반복되는 한 곡','26번을 골라 은결의 목소리 찾기','여객선 선곡기',f=>({lights:0,stage:0,copied:f['8-2']?.fact==='track26'}),s=>{
  const on=i=>!!(s.lights&(4>>i));
  const lamps=repeat(3,i=>{
    const x=88+152*i,hot=on(i);
    return box(x-65,51,130,49,panel,hot?teal:dim)+dot(x-46,75,8,hot?teal:dim)+text(x+10,81,labels[i]+(hot?' 켬':' 끔'),hot?teal:ink,16)+
      box(x-65,138,130,37,panel,sky)+text(x,162,['가','나','다'][i]+' 스위치',sky,16);
  })+repeat(3,k=>repeat(3,i=>links[k]&(4>>i)?path('M'+(88+152*k)+' 138L'+(88+152*i)+' 100',on(i)?teal:dim,3):''));
  const track=box(36,52,186,121,'#ffdfa0')+text(129,83,s.copied?'민서가 베낀 두 자리':'은결이 남긴 쪽지',bg,16)+text(129,115,'다음 곡은',bg,18)+text(129,151,'26번',bg,28)+
    repeat(3,i=>box(244,50+i*45,203,36,panel)+text(345,74+i*45,(25+i)+'번  ·  '+['반복 중','미등록','뱃고동'][i],ink));
  const voice=[0,0,1,5,6,0,1,2,0,8,4];
  const mix=repeat(2,i=>text(49,86+i*67,i?'왼쪽':'오른쪽',sky)+box(99,54+i*67,203,49,panel)+
    repeat(11,j=>{
      const y=78+i*67,x=114+j*17,h=[7,11,15,8,5,18][j%6],r=h+(i?0:voice[j]);
      const difference=!i&&r>h?path('M'+x+' '+(y-r)+'v'+(2*r),amber,7):'';
      return difference+path('M'+x+' '+(y-h)+'v'+(2*h),teal,7);
    })+text(380,86+i*67,i?'음악만':'음악 + 목소리',i?teal:amber));
  const drone=path('M40 141H440M40 55V141M440 55V141',dim,4)+
    box(217,105,50,25,sky)+dot(225,133,9,dim)+dot(260,133,9,dim)+dot(242,105,7,teal)+
    path('M235 103L93 129M249 99L409 62',teal,3)+text(119,83,'바닥 · 샛문',sky)+text(361,121,'벽 · 안내도',sky)+
    text(240,177,'로봇 렌즈가 기억할 방향',ink);
  const titles=['선곡 회로','곡 목록','26번 두 채널','목소리 분리 완료'];
  const lines=['민서 “은결이는 다음 곡을 틀랬는데, 번호가 안 넘어가.”','리안 “여기, 은결이가 적어 둔 번호!”','민서 “오른쪽 이어폰에서 누가 말하고 있어. 노래 때문에 안 들려!”','도윤 “민서야, 이제 다시 틀어 봐. 난 로봇으로 나갈 길 찾을게.”'];
  const goals=['스위치를 누르면 연결된 불이 반대로 바뀐다. 세 불을 모두 켜자.','쪽지와 같은 번호를 재생하자.','두 채널에 똑같이 든 음악을 없애고 주황색 목소리만 남기자.','바닥의 샛문이나 벽의 지도를 확인하자. 렌즈는 그 높이에 고정된다.'];
  const buttons=[['가 · 번호와 전환','나 · 전환과 재생','다 · 전환','목록 열기'],['25번','26번','27번'],['두 채널 더하기','오른쪽 − 왼쪽','왼쪽만 듣기'],['바닥 · 샛문','벽 · 지도']];
  const descriptions=[labels.map((v,i)=>v+(on(i)?' 켬':' 끔')).join(', '),'은결의 쪽지에 다음 곡 26번이라고 적혔다.','오른쪽은 음악과 목소리, 왼쪽은 같은 음악만 녹음됐다.','바닥 옆문과 벽의 안내도.'];
  return {scene:frame(titles[s.stage],'은결의 쪽지 · 26번',descriptions[s.stage],[lamps,track,mix,drone][s.stage]),
    line:s.msg||(s.copied&&s.stage===1?'민서 “창가에서 내가 베낀 쪽지 여기 있어. 이 번호로 바꿔 봐.”':lines[s.stage]),goal:goals[s.stage],buttons:buttons[s.stage],
    hint:s.stage===0?'양 끝은 가와 나로 각각 켜고, 가운데만 다로 고치면 돼.':s.stage===1?'쪽지에 26번이라고 쓰여 있어.':s.stage===2?'두 귀에 똑같이 녹음된 노래는 한쪽에서 다른 쪽을 빼면 사라져. 오른쪽의 목소리만 남겨 보자.':'바닥을 찍으면 렌즈가 낮아져. 벽을 찍으면 다음 셔터 앞에서 렌즈를 내려야 해.'};
},(s,i)=>{
  if(!s.stage){
    if(i<3){s.lights^=links[i];return;}
    if(s.lights!==7)return warn(s,'리안 “'+labels.filter((_,k)=>!(s.lights&(4>>k))).join(', ')+' 쪽이 아직 꺼져 있어.”');
  }else if(s.stage===1&&i!==1)return warn(s,i?'도윤 “뱃고동만 나와. 쪽지에 몇 번이랬지?”':'민서 “이건 아까부터 듣던 노래야.”');
  else if(s.stage===2&&i!==1)return warn(s,i?'민서 “노래만 남았어. 오른쪽에 말이 들렸는데.”':'민서 “노래가 두 배로 커졌어!”');
  else if(s.stage===3)return i===0?found('lowLens','trail','로봇이 문 아래의 해제 단추를 찾았다. 민서가 노래를 지운 녹음을 틀었다.','방송실 로봇의 렌즈를 바닥까지 내리고 샛문을 열었다.'):
    found('highLens','scan','로봇이 벽의 안내도를 저장했다. 민서가 노래를 지운 녹음을 틀었다.','벽의 안내도를 찍느라 로봇 렌즈를 위로 세워 뒀다.');
  s.stage++;
});

// 9-6. 셔터를 통과하고 나면 카메라가 보는 쪽의 코팅에 반대편 등의 빛이 반사된다.
// 화면은 좌우 대칭인 두 촬영 위치를 위에서 내려다본다.
const robot=device('셔터 밑 한 뼘','반사광을 피해 학교 쪽지 찍기','점검 로봇',f=>{
  const fromWall=f['8-4']?.fact==='highLens';
  return {raised:fromWall,fromWall,saved:!!f['8-4'],glass:f['9-5']?.fact==='glassMark',inside:false,x:0,lamp:0};
},s=>{
  const side=s.x<0?'왼쪽':s.x>0?'오른쪽':'가운데';
  const cam=240+146*s.x;
  if(!s.inside){
    // 바닥에서 1 cm당 10픽셀. 렌즈 맨 위를 따라 그린 선은 막히면 셔터에서 멈춘다.
    const height=s.raised?8:4,top=167-height*10,color=s.raised?amber:teal;
    const entrance=box(211,47,63,70,'#667c8b')+repeat(4,i=>path('M214 '+(58+i*15)+'h57',bg,3))+
      path('M20 169H460',dim,4)+box(65,141,99,16,sky)+dot(82,157,10,dim)+dot(146,157,10,dim)+
      path('M114 141V'+(top+8),sky,8)+box(98,top,33,16,teal)+path('M136 '+top+'H'+(s.raised?211:298),color,3)+
      (s.raised?dot(211,top,5,amber):path('M290 121l8 6-8 6',teal,3))+
      path('M300 117h20m-10 0v50m-10 0h20',dim)+text(390,149,'틈 5 cm',ink)+
      text(390,88,s.raised?'셔터에 걸림':'통과 가능',color)+text(116,68,'높이 '+height+' cm',color);
    return {scene:frame('셔터 옆면',s.saved?'방송실에서 쓰던 렌즈':'예비 렌즈','틈 5 cm, 로봇 높이 '+height+' cm.',entrance),
      line:s.msg||(s.raised?(s.fromWall?'도윤 “배에서 안내도 찍을 때 올린 렌즈야. 저러다 걸려!”':'도윤 “렌즈를 위로 세우면 셔터에 걸리겠어!”'):'민서 “쪽지 끝이 보여. 로봇만 들여보내자.”'),
      goal:'렌즈 높이가 틈보다 낮을 때 셔터 밑으로 들어가자.',buttons:[s.raised?'렌즈 내리기':'렌즈 세우기','셔터 통과'],
      hint:'로봇 전체가 5 cm보다 낮아야 해. 렌즈를 내리면 4 cm야.'};
  }
  const glare=s.lamp===-s.x&&s.x!==0,good=s.x&&s.lamp===s.x;
  const status=!s.x?'접힌 선이 글씨를 가린다':!s.lamp?'옆면이 어둡다':glare?'렌즈에 빛이 튄다':(s.x<0?'파도':'우산')+' 표시가 드러났다';
  const plan=box(139,48,202,31,'#ffe6ad')+text(240,70,'접힌 학교 쪽지',bg)+
    repeat(2,k=>{const x=k?410:70,lit=s.lamp===(k?1:-1);return box(x-58,48,116,31,panel,lit?amber:dim)+text(x,69,(k?'오른쪽':'왼쪽')+' 등 '+(lit?'켬':'끔'),lit?amber:dim,15);})+
    (s.lamp?path('M'+(240+146*s.lamp)+' 133L240 79L'+(240-146*s.lamp)+' 133',amber,good?6:3):'')+
    path('M'+cam+' 133L240 79',glare?amber:sky,3)+box(cam-28,131,56,18,sky)+dot(cam,135,6,bg)+
    text(240,182,status,good?teal:amber);
  return {scene:frame('셔터 안 · 위에서 보기','카메라 '+side,(s.lamp?(s.lamp<0?'왼쪽':'오른쪽')+' 등 켬. ':'조명 꺼짐. ')+status,plan),
    line:s.msg||(good?'민서 “그대로 찍어! 모서리 그림까지 보여.”':s.glass?'리안 “아까 유리문에서 봤지? 옆으로 가면 반사된 불빛도 따라 움직여. 렌즈를 비켜 봐.”':'리안 “옆으로 비켜 봐. 코팅에 불빛이 튀면 아무것도 안 보여.”'),
    goal:'옆에서 찍자. 왼쪽은 옆문 암호, 오른쪽은 병원 지도가 보인다.',
    buttons:[s.x>-1?'← 왼쪽 이동':null,s.x<1?'오른쪽 이동 →':null,'왼쪽 등 켜기','오른쪽 등 켜기','확대 촬영'],
    hint:'빛이 코팅에 닿으면 반대편으로 같은 각도만큼 튕겨. 카메라와 같은 편 등을 켜 봐. 가운데에선 접힌 선에 가려서 못 읽어.'};
},(s,i)=>{
  if(!s.inside){
    if(i===0){s.raised=!s.raised;return;}
    if(s.raised)return warn(s,'도윤 “걸려. 먼저 렌즈를 접어야 해.”');
    s.inside=true;return;
  }
  if(i<2){s.x+=i?1:-1;return;}
  if(i<4){s.lamp=i===2?-1:1;return;}
  if(!s.x)return warn(s,'민서 “접힌 데가 가려. 옆에서 봐 줘.”');
  if(!s.lamp)return warn(s,'겨울 “셔터등이 여기까진 안 닿아. 로봇 등을 켜자.”');
  if(s.lamp!==s.x)return warn(s,'리안 “카메라에 흰빛이 튄다. 등만 반대로 바꿔 봐.”');
  return s.x<0?found('waveNote','trail','왼쪽 귀퉁이에서 파도 그림과 병원 옆문 암호가 잡혔다. 사진을 확대했다.','역에서 찍은 학교 쪽지 왼쪽 귀퉁이에는 파도 그림이 있다.'):
    found('rainNote','scan','오른쪽 귀퉁이의 우산 그림 옆에 병원 약도가 있다. 나란히 선 글자가 보인다.','역에서 찍은 학교 쪽지 오른쪽 귀퉁이에는 우산 그림이 있다.');
});

// 10-1. 게시판과 로봇 사이의 중간에 의자가 쓰러져 있다.
// 멀리 있는 그림과 렌즈의 중점이 의자 틈에 들어갈 때만 그 귀퉁이가 보인다.
const board=device('하나 남은 빈칸','역에서 찍은 그림을 찾아 쪽지 뒷줄 읽기','의자 밑 카메라',f=>({
  right:f['9-6']?.fact==='rainNote',backup:!f['9-6'],x:0,pinned:false
}),s=>{
  const symbol=s.right?'우산':'파도',target=s.right?320:160,cam=240+s.x*80,mid=(target+cam)/2;
  const clear=mid===240;
  const marks=box(92,46,296,33,'#ffdfa3')+text(160,69,'파도',s.right?bg:'#543311')+text(320,69,'우산',s.right?'#543311':bg)+
    box(target-39,44,78,37,'none',teal)+path('M240 52v19',bg);
  const ray=path('M'+cam+' 161L'+target+' 79',clear?teal:amber,4);
  const legs=repeat(2,i=>box(i?273:31,105,176,30,'#48596a',dim)+text(i?437:43,126,'의자 다리',ink,15,i?'end':'start'));
  const camera=repeat(5,i=>dot(80+i*80,161,4,dim))+box(cam-24,151,48,20,sky)+dot(cam,161,7,bg);
  const strip=repeat(3,i=>box(44+132*i,58,121,52,panel,teal)+text(104+132*i,90,['25명','먼저','이동'][i]))+
    path('M240 110V129M115 129H365M115 129V144M365 129V144',sky)+text(117,166,'도윤 · 옆문',sky)+text(363,166,'민서 · 구조판',sky);
  return {scene:frame(s.pinned?'뒷줄 · 확대 사진':'의자 뒤 · 위에서 보기',(s.backup?'역의 사본':'어제 사진')+' · '+symbol,
      s.pinned?'25명 먼저 이동. 도윤과 샛문을 찾거나 민서와 구조판을 챙긴다.':symbol+(s.right?'은 ':'는 ')+(s.right?'오른쪽':'왼쪽')+'에 있다. 렌즈는 중앙에서 '+(s.x===0?'이동 전':(s.x>0?'오른쪽 ':'왼쪽 ')+Math.abs(s.x)+'칸')+'. '+(clear?'틈 사이로 보인다.':'다리에 가렸다.'),
      s.pinned?strip:marks+ray+legs+(clear?'':dot(mid,120,7,amber))+camera+text(240,190,clear?'시야 확보':'가려짐',clear?teal:amber,15)),
    line:s.msg||(s.pinned?'도윤 “스물다섯 명… 그럼 한 명은?”  민서 “잠깐, 먼저 갔다잖아. 밑에 더 있어!”':'도윤 “민서야, 내가 카메라 옮길게. 보이면 말해 줘.”  민서 “여기! 어제 본 '+symbol+' 그림이야.”'),
    goal:s.pinned?'글을 끝까지 읽고 병원 안을 찾을 준비를 하자.':symbol+' 그림과 렌즈 사이의 선이 의자 다리 틈을 지나게 하자.',
    buttons:s.pinned?['도윤과 옆문 찾기','민서와 판 챙기기']:[s.x>-2?'← 왼쪽 이동':null,s.x<2?'오른쪽 이동 →':null,'그림 대조하기'],
    hint:s.pinned?'옆문을 열면 다음 현장에 샛길이 생겨. 판은 끊어진 바닥을 이을 수 있어.':'의자가 가까워서 카메라를 옮길 때 멀리 있는 쪽지보다 더 많이 움직여 보여. '+symbol+' 그림 반대편으로 가운데에서 한 칸 움직여 봐.'};
},(s,i)=>{
  if(!s.pinned){
    if(i<2){s.x+=i?1:-1;return;}
    if(s.x!==(s.right?-1:1))return warn(s,'민서 “다리만 보여. '+(s.x<(s.right?-1:1)?'오른쪽':'왼쪽')+'으로 조금만 옮겨 줘.”');
    s.pinned=true;return;
  }
  const mark=s.right?'우산':'파도';
  return i===0?found('clinicDoor','trail','도윤이 옆문을 열어 두고 민서 옆에 앉았다. 둘이 쪽지 끝을 함께 읽었다.',mark+' 그림을 맞춰 읽은 뒤 도윤과 병원 안쪽 샛길을 열었다.'):
    found('clinicPlank','bridge','민서가 구조판 한 장을 건넸다. 도윤이 민서 옆에서 쪽지 끝을 소리 내 읽었다.',mark+' 그림을 대조한 뒤 민서와 중정으로 갈 구조판을 챙겼다.');
});

export const coast={'6-6':cart,'7-2':radio,'8-4':player,'9-6':robot,'10-1':board};
