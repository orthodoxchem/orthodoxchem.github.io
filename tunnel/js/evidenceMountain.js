// A형 장치가 남긴 기록을 직접 복구한다. 첫날의 메모는 다음 조사에서 다시 꺼내 쓴다.
// SVG와 힌트는 판정에 쓰는 상태에서 그린다. 한 동작씩 이전 상태를 되돌릴 수 있다.
const ink='#0b202e',dim='#9fb8c8',line='#406073',mint='#81eed7',sun='#ffbf74',paper='#edf4f5',rose='#ff9f99',blue='#83caff';
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const box=(x,y,w,h,c=ink,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,w=2,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+(dash||'none')+'" stroke-linecap="round" stroke-linejoin="round"/>';
const seg=(x,y,x2,y2,c=line,w=2,dash='')=>path('M'+x+' '+y+'L'+x2+' '+y2,c,w,dash);
const label=(x,y,t,c=paper,size=16,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="700" fill="'+c+'">'+t+'</text>';
const frame=(alt,body)=>'<svg role="img" aria-label="'+alt+'" viewBox="0 0 480 200" xmlns="http://www.w3.org/2000/svg">'+box(0,0,480,200)+body+'</svg>';
const strip=(a,b)=>label(14,23,a,mint,16,'start')+label(466,23,b,sun,16,'end')+seg(12,34,468,34);
const clock=t=>'17:'+String(t).padStart(2,'0');
const result=(text,fact,route,memory)=>({text,fact,route,memory});
const ready=(s,line)=>{s.ready=true;s.msg=line;};
const choose=(s,i,answers)=>i===0||i===1?answers[i]:undefined;
const lodgeVoice='선생님 “과학고 인솔 교사입니다. 학생 스물여섯 명은 산장에 도착했습니다. 3호차로 돌아가다 길이 막혔어요. 열차에 남은 네 명도 찾아 주세요. 대기실은 밤새 열어 둬 주세요.”';

// 산장 무전함. 싱크 신호의 같은 폭과 같은 위치를 구분한다.
// 단순 합성파를 보정하는 장면으로, 실제 음성이 이 두 수치로 복원된다는 뜻은 아니다.
const lodge={
 title:'꺼지기 전 마지막 녹음',job:'녹음과 수신기의 기준음 맞추기',instrument:'무전함 녹음기',
 start:()=>({cycles:2,shift:2,msg:'',call:0}),
 view(s){
   if(s.call===1){
     const antenna=seg(104,135,104,75,paper,6)+circle(104,72,7,mint)+seg(80,139,128,139,paper,5)+
       [14,25,36].map(r=>path('M'+(104+r*.6)+' '+(72-r*.8)+' a'+r+' '+r+' 0 0 1 0 '+r*1.6,mint,2)).join('');
     const body=strip('산장 무전함','일몰 직전')+antenna+label(104,165,'산장',mint)+
       seg(160,95,320,95,line,3,'6 8')+box(328,65,112,58,'#152e40')+label(384,100,'중계소',paper)+
       label(240,138,'호출 대기',sun);
     return {scene:frame('산장에서 중계소로 구조 요청 전송 대기',body),line:lodgeVoice,
       goal:'리안 “우리 여기까지 왔다고… 선생님한테 좀 전해 달라고 해 줘.”',
       buttons:['산장 무전함으로 구조대 호출 · 학생 4명'],hint:'벽의 호출 버튼을 누르면 지붕 안테나로 우리 위치를 보낼 수 있어.'};
   }
   const aligned=s.cycles===3&&s.shift===0;
   const wave=(n,k,c,d)=>path(times(145,i=>(i?'L':'M')+(34+i*2.85).toFixed(1)+' '+(101-31*Math.sin((i/144*n-k/8)*Math.PI*2)).toFixed(1)),c,3,d);
   let body=strip('기준음  3번 진동','수신기  '+s.cycles+'번 진동');
   body+=times(13,i=>seg(34+i*34.2,52,34+i*34.2,147,'#203d4e',1))+seg(34,101,444,101)+
     wave(3,0,mint,'4 4')+wave(s.cycles,s.shift,sun)+label(100,166,'녹음 · 점선',mint)+label(368,166,'수신기 · 실선',sun);
   if(s.ready)body=strip('무전함 · 숙박표 사본','과학고')+
    times(2,i=>box(19+i*229,51,212,85,'#dfdbc6')+label(125+i*229,79,'출발 도장 '+(i+1),'#3f5361')+
      label(125+i*229,119,clock(30*i),'#203c4c',31))+label(240,167,'옆에 숙직실 안내도가 접혀 있다.',mint);
   else body+=label(240,190,aligned?'기준음 일치':s.cycles===3?'오른쪽으로 '+s.shift+'칸 어긋남':'주기부터 조절',aligned?mint:paper,15);
   return {scene:frame(s.ready?'숙박표 출발 도장 17시와 17시 30분':'녹음은 세 번, 수신기는 '+s.cycles+'번 진동. 오른쪽으로 '+s.shift+'칸 밀림',body),
    line:s.ready?(s.call===2?'겨울 “산장에 학생 넷 있습니다. 들리세요? …여보세요?”　중계소 응답 없음 · 구조 요청은 무전함에만 저장됨':lodgeVoice):s.msg||'민서 “선생님 목소리야. 겨울아, 끊긴 데부터 다시 틀어 봐.”',
    goal:s.ready?'민서 “아침에 문 열리면 숙직실 전화로 해 보자. 여기, 우리 반 출발 도장도 두 개야.”':aligned?'선이 겹쳤어. 녹음을 재생해 보자.':'먼저 두 줄의 봉우리 수를 맞추고, 노란 선을 왼쪽으로 옮겨 겹치자.',
    buttons:s.ready?['층별 약도 옮기기 · 지도','직원 통로 표시 · 샛문']:['진동 수 바꾸기','노란 선 ←','녹음 재생'],
    hint:s.ready?'약도는 숙직실 전체를 보여 주고, 직원 통로는 막힌 벽에 샛문을 열어.':'진동 수는 2 → 3 → 4 → 2 순서야. 세 번일 때 왼쪽으로 두 칸. 한 바퀴 돌면 다시 같은 선이 돼.'};
 },
 act(s,i){
   if(s.ready)return choose(s,i,[
    result('숙직실 약도를 베끼고 전화기 자리에 동그라미를 쳤다.','phoneMap','scan','선생님과 스물여섯 명이 산장에 도착했다. 출발 도장은 17:00과 17:30. 숙직실 약도에 내선 전화가 있다.'),
    result('숙직실로 통하는 직원 통로를 수첩에 옮겼다.','phoneDoor','trail','선생님과 스물여섯 명이 산장에 도착했다. 출발 도장은 17:00과 17:30. 직원 통로로 숙직실에 갈 수 있다.')]);
   if(s.call===1){if(i===0){s.call=2;ready(s,lodgeVoice);}return;}
   if(i===0)s.cycles=s.cycles===4?2:s.cycles+1;
   if(i===1)s.shift=(s.shift+7)%8;
   const match=s.cycles===3&&s.shift===0;
   if(i===2&&match){s.call=1;return;}
   s.msg=match?'잡음이 걷히고 누군가 숨을 고르는 소리가 난다.':s.cycles!==3?'“…고…스…”　같은 시간에 흔들리는 횟수가 달라.':'“과학…스물…”　목소리가 두 겹으로 들린다.';
 }
};

// 기록실. 표시판 한 칸에만 전원이 들어온다. 전원과 읽기 헤드를 따로 옮긴다.
const archive={
 title:'두 번째 운행',job:'두 운행 기록에서 도착 도장 복구하기',instrument:'운행 기록 전원판',
 start:facts=>({row:1,col:0,logged:[false,false],msg:'',note:facts?.['1-6']?.fact||''}),
 view(s){
   const p=s.row,marked=s.logged.filter(Boolean).length;
   const body=strip('도착 도장  '+marked+' / 2','전원  한 줄씩')+
    times(4,i=>label(146+i*88,57,clock(10+i*10),dim,15))+
    times(2,r=>{
     const y=70+r*47;
     return box(12,y,85,39,r===p?sun:line)+label(54,y+25,clock(30*r),r===p?ink:paper)+
      times(4,i=>{
        const selected=p===r&&s.col===i,visible=s.logged[r]&&i===r*3;
        return box(106+88*i,y,80,39,visible?'#1b614f':selected?'#8b6034':'#1b384b')+
          label(146+i*88,y+25,visible?'도착 ✓':selected?'검사':i===r*3?'•':'–',visible?mint:selected?paper:dim,15);
      });
    })+
    label(240,188,s.ready?'두 번째 운행 뒤 복귀등이 꺼졌다.':'출발에서 도착까지 10분 · 왼쪽이 출발',s.ready?mint:paper,15);
   return {scene:frame('출발 17:00, 17:30. 운행 시간 10분. 현재 출발 '+clock(30*p)+', 검사 위치 '+clock(10+s.col*10)+', 도착 도장 '+marked+'개',body),
    line:s.msg||(s.note==='phoneDoor'?'도윤 “어제 적어 둔 시간이랑 같아. 두 번째 거, 진짜 도착한 건지 보자.”':s.note?'겨울 “숙박표에 있던 도장 두 개, 여기에도 있어. 도착은?”':'도윤 “두 번째 출발 기록은 있어. 도착한 건지부터 보자.”'),
    goal:s.ready?'뒤뜰로 가는 화물길이 둘이다. 무엇을 먼저 챙길까?':'전원은 노란 줄에만 들어온다. 출발 10분 뒤 칸을 골라 도착 도장을 한 줄씩 읽자.',
    buttons:s.ready?['손수레 밑판 떼기 · 구조판','화물고 문 찾기 · 샛문']:['전원 줄 전환','이전 칸','다음 칸','도장 읽기'],
    hint:s.ready?'밑판은 물에 놓을 수 있어. 화물고 문은 마당으로 돌아 나오는 길을 줄여.':'첫 줄은 17:10, 둘째 줄은 17:40이야. 노란 줄과 검사 칸을 맞추고 도장 읽기를 눌러. 각 줄의 도장은 한 번만 읽어도 돼.'};
 },
 act(s,i){
   if(s.ready)return choose(s,i,[
    result('도윤이 노란 손잡이를 들어 짐수레 밑판을 뺐다. 두 줄의 불이 동시에 들어왔다.','cargoBoard','bridge','승강기는 17:10과 17:40에 도착했다. 짐수레에서 물에 놓을 밑판을 챙겼다.'),
    result('민서가 파란 빗금 세 줄을 짚었다. “뒤뜰 화물고로 가는 샛문이야.” 기록지의 마지막 줄이 인쇄됐다.','cargoDoor','trail','승강기 도착은 17:10과 17:40. 화물고 문으로 마당을 가로지를 수 있다.')]);
   const r=s.row;
   if(i===0)s.row=1-r;
   if(i===1||i===2)s.col=(s.col+(i===1?3:1))%4;
   if(i===3){
     if(s.logged[r]){s.msg='이미 읽은 도장이야. 다른 줄로 전원을 넘기자.';return;}
     if(s.col!==3*r){s.msg='여긴 비어 있어. 출발 시각에서 딱 10분 뒤를 보자.';return;}
     s.logged[r]=true;
     if(s.logged.every(Boolean))ready(s,'리안 “이상한데. 돌아오는 칸엔 불이 안 들어와. 우리도 고가교에 가야 하잖아.”');
     else s.msg=clock(10+s.col*10)+' 도착. 다른 줄의 기록도 켜 보자.';
     return;
   }
   s.msg='전원 '+clock(30*s.row)+' 출발　·　검사 위치 '+clock(10+s.col*10);
 }
};

// 두 층의 승강장. 두 선을 함께 뒤집는 교차 커넥터로 단선된 표지판을 잇는다.
const levels={
 title:'꺼진 두 층의 불',job:'도착선을 따라 층별 표시등 연결하기',instrument:'승강장 점검판',
 start:facts=>({switches:[0,1,1],msg:'',known:!!facts?.['2-5']}),
 view(s){
   const wanted=[1,1,0],y=r=>r?135:77;
   let a=0;
   const leads=s.switches.map((k,i)=>{
     const x=117+i*83,z=x+61,b=a^k;
     const wires=times(2,r=>seg(x,y(r),z,y(r^k),a===r?sun:blue,4));
     const plugs=times(2,r=>circle(x,y(r),5,paper)+circle(z,y(r),5,paper)+
       seg(z+2,y(r),z+20,y(r),b===r?sun:blue,3));
     a=b;
     return box(x-5,64,71,83,'#163748')+wires+plugs+label(x+30,56,String.fromCharCode(65+i),paper)+
       label(x+30,168,k?'교차':'나란히',s.switches[i]===wanted[i]?mint:sun,14);
   }).join('');
   const linked=s.switches.every((v,i)=>v===wanted[i]);
   const body=strip('점검표   A ×    B ×    C ＝',linked?'두 층 점등':'불이 꺼져 있다')+
     times(2,r=>label(53,y(r)-2,clock(10+30*r),r?blue:sun,18)+label(53,y(r)+18,r?'12명':'14명',paper,15)+seg(87,y(r),115,y(r),r?blue:sun,3))+
     leads+times(2,r=>box(367,y(r)-19,102,40,linked?'#205849':'#293e4a')+label(418,y(r)+5,r?'하층 · 서문':'상층 · 동문',linked?mint:dim,15))+
     label(240,192,'× 두 선을 교차   /   ＝ 그대로 직진',dim,14);
   return {scene:frame('점검표 A 교차 B 교차 C 나란히. 현재 '+s.switches.map(i=>i?'교차':'나란히').join(' ')+'. 17:10 열네 명과 17:40 열두 명의 경로',body),
    line:s.msg||(s.known?'겨울 “기록실에서 본 시간이랑 같아. 두 줄을 따로 따라가 보자.”':'민서 “누가 어느 문으로 나갔는지 이 불만 켜지면 알 텐데.”'),
    goal:s.ready?'교각 방송함에서 동문과 서문 녹음을 들어 보자. 가는 길에 뭘 챙길까?':s.trace?'방송에서 빠진 열네 명은 어느 문으로 향했을까? 17:10의 노란 선을 따라가 보자.':linked?'불빛 두 개가 켜졌다. 점검판에서 경로를 읽자.':'맨 위 점검표와 커넥터 방향을 맞추자. 두 선은 교차할 때마다 층이 바뀐다.',
    buttons:s.ready?['교각 약도 · 지도','서문 접이식 판 · 구조판']:s.trace?['상층 · 동문','하층 · 서문','점검판 다시 보기']:['A 뒤집기','B 뒤집기','C 뒤집기','경로 읽기'],
    hint:s.ready?'교각 약도로 방송함 주변을 전부 볼 수 있어. 서문에 남은 판은 흔들리는 곳이나 급류 위에 놓을 수 있어.':s.trace?'17:10 열네 명은 노란 선이야. 교차점을 두 번 지나면 다시 위쪽으로 이어져.':'A와 B는 교차, C는 나란히. 점검표와 맞는 부분은 아래 글씨가 초록색이 돼.'};
 },
 act(s,i){
   if(s.ready)return choose(s,i,[
    result('민서가 약도 위에서 교각을 짚었다. “여기야. 동문이랑 서문 주파수가 둘 다 적혀 있어.”','eastMap','scan','17:10에 온 열넷은 상층 동문으로 갔다. 교각 방송함에서 동문과 서문 녹음을 들을 수 있다.'),
    result('서문 난간에 있던 접이식 판을 폈다. 점검판에 양쪽 행선지가 떴다.','westPanel','bridge','17:40 도착한 열두 명은 서문 쪽. 난간 옆에 남은 접이식 판을 가져왔다.')]);
   if(s.trace){
     if(i===0)ready(s,'민서 “열넷은 동문! 저기 교각에 방송함이 있어. 어느 쪽에서 한 방송인지 들어 보자.”');
     if(i===1)s.msg='그쪽은 파란 선, 뒤에 온 열두 명이야. 첫 번째는 노란 선이야.';
     if(i===2){s.trace=false;s.msg='점검판으로 돌아왔다. 경로 읽기를 누르면 다시 따라갈 수 있어.';}
     return;
   }
   if(i<3)s.switches[i]^=1;
   const matched=[1,1,0].filter((v,j)=>s.switches[j]===v).length;
   if(i===3&&matched===3){s.trace=true;s.msg='도윤 “먼저 간 열넷이 안 보였잖아. 이 선 어디로 가?”';return;}
   s.msg=matched===3?'두 줄에 불이 들어온다. 먼저 떠난 애들부터 찾아보자.':
     i===3?'끝만 맞아도 중간 점검등이 꺼져 있으면 읽히지 않아.':'점검표에 맞는 곳 '+matched+' / 3. 꺼진 구간부터 이어 보자.';
 }
};

// 인화지. 카메라의 좁은 화각으로 세 구역을 읽고 반사된 부분은 다른 각도에서 다시 본다.
const photo={
 title:'한 글자 뒤의 경고',job:'로봇으로 쪽지의 세 구역 찍기',instrument:'접사 카메라',
 start:()=>({pos:1,beam:0,read:[false,false,false],msg:''}),
 view(s){
   const bands=['마중길로','오지 마','꽃집 뒤'],ok=s.pos===1?s.beam===1:s.beam===0;
   const body=strip('수거대 안쪽  '+s.read.filter(Boolean).length+' / 3','조명  '+(s.beam?'옆에서':'위에서'))+
     times(3,i=>{
       const x=14+i*153,here=s.pos===i,seen=s.read[i];
       return box(x,48,145,76,here?sun:line)+box(x+3,51,139,70,seen||here?'#dfd6b8':'#152d3d')+
         label(x+72,78,(i+1)+'구역',seen||here?'#506074':dim,14)+
         label(x+72,105,seen||here&&ok?bands[i]:here?'빛 반사':'···',seen||here?ink:dim,20)+
         (here&&!ok&&!seen?times(5,j=>seg(x+36+j*17,114,x+63+j*17,76,'#f5ffff',4)):'')+
         (seen?circle(x+126,65,9,'#357462')+label(x+126,70,'✓',paper,13):'');
     })+seg(16,175,464,175,line,5)+
     box(58+s.pos*153,143,58,27,blue)+circle(87+s.pos*153,143,13,ink)+circle(87+s.pos*153,143,8,mint)+
     times(2,i=>circle(70+s.pos*153+i*34,174,7,paper))+
     label(240,195,s.edge?(s.edge==='right'?'오른쪽':'왼쪽')+' 틈으로 진입 · 종이는 집게에 그대로':'달라붙은 종이는 그대로 둔다',dim,14);
   return {scene:frame('카메라 '+(s.pos+1)+'구역. '+(s.beam?'옆 조명':'위 조명')+'. '+bands.map((v,i)=>s.read[i]?v:i===s.pos&&ok?v:'안 보임').join(' / '),body),
    line:s.msg||'도윤 “나 종이 안 건드릴게. 로봇 밑에 불빛 보여? 그걸 옆으로 돌려 봐.”',
    goal:s.ready?'마중길은 끊겼다. 꽃집까지 가려면 물골목의 어떤 흔적을 따라갈까?':'조명을 바꿔 반사를 피하고 세 구역의 글씨를 한 번씩 찍자.',
    buttons:s.ready?['배달 지도 챙기기 · 지도','가게 쪽문 찾기 · 샛문']:['왼쪽으로','오른쪽으로','조명 바꾸기','찍기'],
    hint:s.ready?'지도는 골목 전체를 보여 줘. 가게 쪽문은 골목을 가로지를 수 있는 곳이야.':'가운데는 옆에서 빛을 비추고, 양 끝은 위에서 비춰 봐. 글자가 보일 때마다 찍기를 눌러.'};
 },
 act(s,i){
   if(s.ready)return choose(s,i,[
    result('도윤이 꽃집 배달 지도를 폈다. 겨울이 로봇 화면에 찍은 세 칸을 붙였다.','flowerMap','scan','마중길로 오지 말라는 경고였다. 꽃집 배달 지도로 온실 가는 길을 찾는다.'),
    result('사진관 쪽문 너머에 어시장이 보인다. 도윤이 로봇 화면을 내게 돌렸다.','shopDoor','trail','두 번째 조각에 ‘오지 마’가 적혀 있다. 가게 쪽문으로 물골목을 가로지른다.')]);
   if(i<2){
     const n=s.pos+(i===0?-1:1);
     if(n<0||n>2){s.msg='여기가 종이 끝이야. 반대쪽을 보자.';return;}
     s.pos=n;
   }
   if(i===2)s.beam^=1;
   const ok=s.pos===1?s.beam===1:s.beam===0;
   if(i!==3){s.msg=s.read[s.pos]?'여긴 이미 찍었어.':ok?'글씨가 보여! 움직이기 전에 찍자.':'번들거려서 안 보인다. 조명 각도를 바꿔 보자.';return;}
   if(!ok){s.msg='사진에 빛만 찍혔어. 불빛을 돌리면 어떨까?';return;}
   if(s.read[s.pos]){s.msg='찍어 둔 곳이야. 표시 없는 칸을 보자.';return;}
   s.read[s.pos]=true;
   if(s.read.every(Boolean))ready(s,'도윤 “봐, ‘마중길로 오지 마’. 끊어졌대. 꽃집 뒤로 돌아가자.”');
   else s.msg='사진을 저장했다. 빛이 닿는 모서리가 조금씩 다르다.';
 }
};

// 지나가는 바람에 수신대 관절이 한 칸씩 돌아간다. 우산에 달린 종이띠가 그 방향을 알려 준다.
const antenna={
 title:'잡음 뒤의 길 안내',job:'종이띠를 보며 부두 방송 두 구간 녹음하기',instrument:'옥상 수신대',
 start:facts=>({dial:2,clip:0,msg:'',shop:facts?.['4-3']?.fact||''}),
 view(s){
   const d=s.clip?-1:1,target=s.clip?3:1,tip=s.dial+d,match=target===tip;
   const x=n=>156+60*n;
   const direction=tip<0?'첫 눈금 왼쪽':tip>4?'마지막 눈금 오른쪽':(tip+1)+'번';
   const body=strip('부두 방송 '+(s.ready?'2 / 2':s.clip+' / 2'),s.ready?'녹음 완료':d>0?'종이띠 → 오른쪽 한 칸':'종이띠 ← 왼쪽 한 칸')+
    path('M13 104 Q48 39 83 104 Z','#ffcf58',6)+seg(48,81,48,151,paper,3)+
    path('M48 151 Q48 167 37 153',paper,3)+
    path(d>0?'M48 84 Q60 59 86 66 L95 61':'M48 84 Q34 59 13 66 L5 61',sun,5)+
    label(48,187,'우산',sun,14)+
    times(5,i=>circle(x(i),80,6,line)+label(x(i),55,String(i+1),dim,14))+
    circle(x(target),80,17,mint)+circle(x(target),80,12,ink)+
    seg(x(s.dial),143,x(s.dial),83,line,2,'3 4')+seg(x(s.dial),143,x(tip),80,sun,4)+
    circle(x(tip),80,8,sun)+box(x(s.dial)-17,136,34,16,blue)+
    label(271,177,s.ready?'“아침에만…” 뒷부분까지 담겼다.':match?'수신 양호 · 지금 녹음!':tip<0||tip>4?'안테나 끝이 '+direction+'으로 벗어났다.':'● 수신대 끝      /      ◎ 방송 방향',match?mint:paper,15);
   return {scene:frame('우산 종이띠가 '+(d>0?'오른쪽':'왼쪽')+'으로 한 칸. 받침 '+(s.dial+1)+'번, 실제 수신 방향 '+direction+', 방송 방향 '+(target+1)+'번.',body),
    line:s.msg||(s.shop?'민서 “쪽지에 마중길이 끊겼다고 했지? 우회로 안내부터 듣자. 봐, 종이띠랑 안테나가 같이 움직여!”':'도윤 “받침을 돌려 봐. 우산에 매달린 종이랑 안테나가 같이 흔들려.”'),
    goal:s.ready?'리안이 녹음기를 받아 들려다 손을 거뒀다. 내일은 얼리지 않고 건널 길을 챙기자.':'바람에 수신대가 한 칸씩 기울어. 받침을 옮겨 노란 끝이 초록 고리 안에 오면 녹음하자.',
    buttons:s.ready?['견학로 옆길 표시 · 샛문','운반대 판 떼기 · 구조판']:['받침 ←','받침 →','구간 녹음'],
    hint:s.ready?'옆길로 가면 물이 찬 견학로의 벽을 돌아갈 수 있어. 운반대 판은 물살 위에 놓을 수 있어.':s.clip?'이번엔 왼쪽으로 기울어. 받침을 5번에 두면 안테나는 4번을 향해.':'종이띠가 오른쪽으로 날려. 받침을 1번에 두면 안테나는 2번을 향해.'};
 },
 act(s,i){
   if(s.ready)return choose(s,i,[
    result('민서가 온실에서 견학로로 이어지는 옆문을 표시했다. 나는 녹음기를 다시 켰다.','tourGate','trail','우산의 종이띠로 바람이 바뀐 걸 알아냈다. 온실 옆문이 아침에 갈 견학로로 이어진다.'),
    result('도윤이 짐을 내린 모종 운반대에서 널판을 뺐다. “내일은 이걸 물에 걸치자.”','cartBoard','bridge','바람에 밀린 수신대를 돌려 길 안내를 들었다. 내일은 널판을 놓고 리안 손을 쉬게 하자.')]);
   if(i<2){
     const n=s.dial+(i===0?-1:1);
     if(n<0||n>4){s.msg='받침이 끝에 닿았어. 노란 점이 고리 안에 있는지 보자.';return;}
     s.dial=n;
   }
   const ok=s.dial===(s.clip?4:0);
   if(i!==2){s.msg=ok?'목소리가 또렷해졌다. 얼른 녹음하자.':'“…동…부…” 받침이 아니라 노란 끝을 고리에 맞추자.';return;}
   if(!ok){s.msg='잡음만 찍힌다. 안테나 끝이 바람을 따라 한 칸 밀렸어.';return;}
   if(!s.clip){s.clip=1;s.msg='“정수장 견학로를…” 바람이 바뀌었다! 다음 방송은 옆 중계기에서 나와.';return;}
   ready(s,'겨울 “리안아, 녹음기는 내가 넣을게. 아침에만 열린대.”');
 }
};

export const mountain={'1-6':lodge,'2-5':archive,'3-1':levels,'4-3':photo,'5-6':antenna};
