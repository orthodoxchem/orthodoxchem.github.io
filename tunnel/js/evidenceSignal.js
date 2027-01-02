// 마지막 네 날. 녹음함에서 챙긴 표식, 답장과 네 사람이 창에 보낸 신호를 이어 쓴다.
// 그림과 판정은 같은 값을 쓴다. 소리가 없어도 기록과 파형으로 해결할 수 있다.
const ink='#0d2231',panel='#193a4e',edge='#426278',paper='#f2f7fa',dim='#b0c5d1',mint='#86efd1',amber='#ffc17c';
const box=(x,y,w,h,fill=panel,c='none',r=7)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${c}" stroke-width="2" rx="${r}"/>`;
const text=(x,y,t,c=paper,size=17,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${size}" font-weight="700" fill="${c}">${t}</text>`;
const stroke=(d,c=dim,w=2,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function frame(title,status,body,access){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 196" role="img" aria-label="${title}. ${status}. ${access}" style="width:100%;height:auto;display:block;background:#0d2231;border-radius:12px;font-family:inherit">${box(0,0,480,196,ink)}${text(15,25,title,paper,17,'start')}${text(465,25,status,mint,16,'end')}${stroke('M14 36H466',edge,1)}${body}</svg>`;
}
function device(title,job,instrument,start,view,act){
  return {title,job,instrument,start:(facts={})=>({step:0,msg:'',...start(facts)}),view,act(s,i){
    if(s.done||!Number.isInteger(i)||!view(s).buttons[i])return;
    s.msg='';
    const result=act(s,i);
    if(result){s.done=true;return result;}
  }};
}
function found(text,fact,route,memory){return {text,fact,route,memory};}
const stamp='3일 · 6일 · 9일',folder='204';
const seals=['1일 · 3일 · 6일',stamp,'3일 · 6일 · 9일'];
const tags=['204','204','240'];
const wave=x=>stroke('M'+x+' 122q9 -12 18 0t18 0t18 0',mint,3);
const drawer=device('세 번 찾아온 아이','음의 순서를 뒤집고 은결이 기록을 찾자','보관함 · 접수 원장',
  ()=>({code:''}),s=>{
    const keypad=s.step===0,matched=s.step===2;
    const body=keypad?text(240,63,'손잡이에서 들린 순서',dim)+
      row(3,i=>{const x=155+85*i;return box(x-34,76,68,39)+text(x,103,'402'[i],amber,23)+
        box(x-34,138,68,40,ink,i===s.code.length?mint:edge)+text(x,166,s.code[i]||'·',mint,23);})+
      text(70,165,'입력',dim):
      text(240,60,'손잡이의 도장   '+stamp,amber)+
      row(3,i=>{const x=90+i*150,c=matched&&i===1?mint:edge;return box(x-70,75,140,103,panel,c)+
        text(x,100,tags[i]+'번',paper,19)+(i===1?wave(x-27):text(x,128,i?'○':'△',dim,18))+text(x,153,seals[i],dim,16);});
    return {
      scene:frame(keypad?'서랍 손잡이':'접수 원장',keypad?'병원 이름표  204번':'조은결 · 204번',body,
        keypad?'들은 순서 4 0 2. 입력 '+(s.code||'없음'):'왼쪽부터 '+tags.map((n,i)=>n+'번 '+['삼각형','파도','동그라미'][i]+' '+seals[i]).join(', ')),
      line:s.msg||(keypad?'민서 “손잡이에 불이 들어와. 마지막에 켜진 것부터 누르래.”':matched?
        '리안 “종이가 젖어. 글씨부터 베낄까, 저 파도부터 뜰까?”':'민서 “번호를 다시 쓰나 봐. 이 손잡이에 찍힌 날짜도 다 맞아야 돼.”'),
      goal:keypad?'4, 0, 2를 끝에서부터 누르자.':matched?'다음에 봉투를 찾을 때 쓸 단서를 하나 챙기자.':'번호와 날짜 세 개가 모두 맞는 기록을 고르자.',
      buttons:keypad?['0번','2번','4번',s.code?'한 칸 지우기':null]:matched?['날짜 옮기기 · 지도','파도 본뜨기 · 샛문']:['왼쪽 기록','가운데 기록','오른쪽 기록'],
      hint:keypad?'204번. 누른 숫자가 비어 있는 칸에 차례로 들어가.':'204번과 3일, 6일, 9일이 겹치는 기록은 가운데야. 어느 쪽을 챙겨도 편지는 찾을 수 있어.'
    };
  },(s,i)=>{
    if(!s.step){
      if(i===3){s.code=s.code.slice(0,-1);return;}
      const n='024'[i];
      if(n!==folder[s.code.length]){s.msg='손잡이가 짧게 떨렸다. '+(s.code?'맞은 숫자는 남았다.':'맨 끝에 들린 2부터 누르자.');return;}
      s.code+=n;
      if(s.code===folder)s.step++;
      return;
    }
    if(s.step===1){
      if(i===1)s.step++;
      else s.msg=i===0?'이건 9일 도장이 없어. 마지막 도장까지 맞춰 보자.':'240번이네. 병원에서 본 건 204번이었어.';
      return;
    }
    return i?found('민서가 종이를 대고 파도 모양을 연필로 떴다.','seal','trail','은결이의 204번 기록에는 파도 도장이 있다.'):
      found('리안이 손등에 날짜 세 개를 옮겨 적었다.','dates','scan','은결이가 204번을 쓴 날은 3일, 6일, 9일이다.');
  });

// 같은 안내 방송의 두 녹음에서 시간차와 크기를 맞춰 끊긴 부분을 이어 듣는다.
const reply=fromDoyun=>fromDoyun?'도윤 “민서야, 그때 네가 다 건널 때까지 보고 있겠다고 했잖아. 나, 아직도 문을 지날 때마다 네가 따라오나 돌아봐.”':'민서 “은결아, 나 민서야. 겨울이랑 리안이, 도윤이도 옆에 있어. 우리 넷 다 무사해.”';
const samples=[0,0,0,0,0,1,-1,2,-2,0,0,1,0,-2,3,-1,0,0,0,0,0];
const trace=(shift,gain,color,attr='')=>stroke(samples.map((v,i)=>(i?'L':'M')+(76+16*(i+shift))+' '+(116-v*gain*7)).join(''),color,3,attr);
// 11-5. 재생 버튼과 통화 스위치가 같은 상자에 있다.
// 음성은 자막으로도 보이고, 말을 해도 송신 표시등에는 닿지 않는다.
const listening=device('민서가 대답한 자리','민서와 9일 녹음 끝까지 듣기','청취대',
  facts=>({first:facts['11-4']?.fact||'',looked:false,again:false}),s=>{
    const six=s.first==='six',nine=s.first==='nine';
    const word=six?'홍리안… (숨) 차민서, 권도윤.':nine?'…차민서, 권도윤.':'한겨울, 홍리안, 차민서, 권도윤.';
    const mic=s.step===2,play=s.step!==2&&s.step!==0;
    const phrase=mic?'민서 “나 여기 있어!”':s.step===0?'204번 카드　·　이은 자리부터':s.step===1?word:'“듣고 있으면… 민서야, 나 은결이야.”';
    const led=(x,y,on,c)=>box(x-5,y-5,10,10,on?c:ink,on?c:dim,5);
    const dots=(x,y,on,c)=>row(5,i=>{
      const bulb=led(x+i*17,y,on,c);
      return on?'<g>'+bulb+'<animate attributeName="opacity" values=".35;1;1" begin="'+(i*.09)+'s" dur=".34s" fill="freeze"/></g>':bulb;
    });
    const track=(x,y,w,c)=>stroke('M'+x+' '+y+'h'+w,c,3);
    const phone=mic?'말하는 중':'마이크';
    let body=text(240,62,phrase,play?mint:mic?amber:paper,17);
    body+=box(16,78,140,43,panel,edge)+text(86,105,'204번 카드',paper,16)+
      track(157,99,162,play?mint:edge)+dots(198,99,play,mint)+
      stroke('M304 93l9 6 -9 6',play?mint:dim,2)+
      box(320,78,144,43,panel,edge)+text(392,105,'이어폰 두 쪽',paper,16);
    if(s.step!==4)body+=box(16,136,140,43,panel,edge)+text(86,163,phone,mic?amber:paper,16)+
      track(157,157,16,mic?amber:edge)+led(171,157,mic,amber)+
      stroke(mic?'M171 157h23':'M171 157l22 -14',mic?amber:dim,3)+
      track(193,157,48,mic?amber:edge)+led(194,157,mic,amber)+led(214,157,mic,amber)+led(235,157,mic,amber)+
      stroke('M241 157l5 -6m12 12l5 -6',mic?amber:dim,3)+
      track(263,157,56,edge)+led(291,157,false,amber)+
      box(320,136,144,43,panel,edge)+text(392,163,'송신실',dim,16);
    if(mic&&s.looked)body+=box(226,131,90,55,ink,amber)+
      track(232,151,23,amber)+track(283,151,26,edge)+stroke('M262 144l14 14m0 -14l-14 14',amber,3)+text(271,179,'끊긴 선',amber,15);
    if(s.step===4){
      body+=stroke('M45 155h121l37 9',amber,20)+stroke('M436 155H315l-37 9',mint,20)+
        stroke('M199 163l23 -7 28 3','#f4bb94',19)+stroke('M282 163l-24 -7 -25 5','#ffe3bf',19)+
        stroke('M222 154l16 -7','#f4bb94',8)+stroke('M260 154l-20 3','#ffe3bf',8)+
        stroke('M196 153l-3 18',paper,4)+stroke('M284 153l3 18',paper,4)+
        text(88,184,'겨울',paper,15)+text(389,184,'민서',paper,15);
    }
    const scene=frame('청취대',mic?'송신등 꺼짐':s.step===4?'두 손을 잡았다':s.again?'같은 구절 재생':play?'재생등 켜짐':'재생 대기',body,
      phrase+' '+(mic?'민서의 목소리는 끊어진 선 앞에서 멈춘다.':play?'카드에서 이어폰으로만 소리가 온다.':'카드와 이어폰, 마이크와 송신실은 다른 선이다.'));
    const lines=[
      six?'리안 “내 이름 뒤에 숨 들이마시는 데부터 틀어 봐.”':nine?'도윤 “맨 뒤에 내 이름 들리지? 거기서부터야.”':'민서가 이어폰 한쪽을 내 귀에 꽂았다. “이번엔 끝까지 들을 수 있겠다.”',
      '은결 “듣고 있으면… 민서야, 나 은결이야.” 민서가 벌떡 일어나 마이크를 잡았다.',
      s.looked?'겨울 “여기 봐. 송신실로 가는 선이 중간에서 끊겨 있어.”':'민서가 마이크를 더 가까이 당겼다. “은결아? …내 말 들려?”',
      s.again?'같은 숨, 같은 기다림. 민서가 천천히 마이크를 내려놓았다.':'아까와 똑같은 숨소리 뒤에 다시 “민서야”가 들린다. 민서 “…아, 이거 녹음이지.”',
      '민서가 내 손을 잡았다. “이 다음에 뭐라고 했는지 같이 들어 줘.”'
    ];
    const buttons=[
      ['이어 붙인 부분 재생'],
      ['통화 스위치 누르기'],
      [s.looked?null:'마이크 선 따라가기','통화 스위치 놓기'],
      [s.again?null:'같은 구절 다시 듣기','민서 손 잡기'],
      ['마저 듣기','한 번 더 돌리기']
    ][s.step];
    const goals=['민서와 이어폰을 한쪽씩 끼고 재생하자.','민서가 말할 때 스위치를 눌러 보자.',
      '민서의 목소리가 어느 등까지 가는지 보자.','은결이가 남긴 말은 더 있다.','손을 놓지 않고 녹음 끝까지 듣자.'];
    const tips=['이름을 맞춘 자리에서 9일 녹음 끝까지 이어 들어 보자.','마이크 쪽에 불이 들어오는지 봐.',
      '아래쪽 불이 송신실에 닿지 않아. 스위치를 놓고 재생등을 확인하자.','다시 들어도 호흡까지 똑같아. 민서 손을 잡고 기다려 줘.','마저 듣기를 누르면 다음 구절이 나와.'];
    return {scene,line:lines[s.step],buttons,goal:goals[s.step],hint:tips[s.step]};
  },(s,i)=>{
    if(s.step<2){s.step++;return;}
    if(s.step===2){if(!i)s.looked=true;else s.step++;return;}
    if(s.step===3){if(!i)s.again=true;else s.step++;return;}
    if(i){s.again=true;s.step=3;return;}
    return found('은결 “터널 반대편에 쪽지 맡겼어. 거기서 만나.”','playback',s.looked?'trail':'listen',
      '은결이가 터널 반대편에 쪽지를 맡겼다. '+(s.looked?'끊긴 마이크 선 옆에 창가로 통하는 작은 문이 있다.':'방송이 끝나기 전에 도윤이 먼저 수신대 가는 길을 살피고 왔다.'));
  });

const receiver=device('아직 보낼 수 없는 답장','끊긴 안내 방송을 이어 듣고 답장 녹음하기','휴대 녹음기',
  ()=>({offset:2,gain:1}),s=>{
    if(s.step){
      const body=text(240,62,'“송신실 이전 안내입니다…”',amber,18)+
        stroke('M90 87h300',edge,2)+
        row(2,i=>{const x=130+i*220;return box(x-99,91,198,72,panel,edge)+
          text(x,119,i?'도윤 → 민서':'민서 → 은결',paper,18)+
          text(x,146,i?'열차에서 못 한 말':'넷이 다 무사하다고',mint,16);})+
        text(240,186,'휴대 녹음기에는 목소리만 저장돼. 전송은 안 돼.',dim,15);
      return {
        scene:frame('휴대 녹음기','빈칸 한 개',body,'송신실 이전 안내. 민서가 은결에게, 또는 도윤이 민서에게.'),
        line:'민서 “은결이한테 답장이라도 남겨 둘래.” 도윤이 손을 들었다. “민서야, 나도… 너한테 하고 싶은 말이 있어.”',
        goal:'녹음 한 건이 더 들어간다. 누구 목소리를 담을까?',
        buttons:['민서의 안부 · 지도','도윤의 속마음 · 구조판'],
        hint:'민서는 은결이를 만나서, 도윤은 민서와 이어폰을 나눠 낄 때 들려줄 거야. 구조 방송과는 따로 저장돼.'
      };
    }
    const locked=!s.offset&&s.gain===2;
    const body=row(21,i=>stroke('M'+(76+i*16)+' 64v90',edge,1))+
      stroke('M20 116H460',dim,1)+trace(0,2,mint)+trace(s.offset,s.gain,amber,'stroke-dasharray="4 5"')+
      text(135,58,'기준 녹음  ━',mint)+text(338,58,'수신음  · · ·',amber)+
      text(240,182,locked?'파형 일치   ·   이어 듣기 가능':'시간차 '+(s.offset>0?'+':'')+s.offset+'칸      ·      높이 '+s.gain+' / 기준 2',locked?mint:amber);
    return {
      scene:frame('수신대 · 듣기','안내 방송 비교',body,'시간차 '+s.offset+'칸, 수신 높이 '+s.gain+', 기준 높이 2'),
      line:s.msg||'겨울 “수신대에선 안내만 들을 수 있어. 녹음기 속 앞부분이랑 겹치는 데부터 이어 볼게.”',
      goal:'같은 소리가 겹치게 점선의 위치와 높이를 맞춘 뒤 이어 듣자.',
      buttons:[s.offset>-3?'← 한 칸':null,s.offset<3?'한 칸 →':null,s.gain<3?'높이 +':null,s.gain>1?'높이 −':null,'이어 듣기'],
      hint:'같은 소리가 늦게 들어오면 봉우리가 오른쪽으로 밀려. 시간차를 0칸으로 줄이고 높이를 2로 맞춰.'
    };
  },(s,i)=>{
    if(s.step)return found(reply(i===1),i?'sorry':'safe',i?'bridge':'scan',i?'도윤은 문을 지날 때마다 민서가 따라오는지 돌아본다고 털어놓았다.':'민서가 은결이에게 넷 다 무사하다고 녹음했다.');
    if(i<2)s.offset+=i?1:-1;
    else if(i<4)s.gain+=i===2?1:-1;
    else if(s.offset)s.msg=s.offset>0?'두 목소리가 겹쳐 들려. 점선을 왼쪽으로 당겨 봐.':'점선이 먼저 시작해. 조금만 오른쪽으로.';
    else if(s.gain!==2)s.msg=s.gain<2?'시작은 맞았어. 뒤가 너무 작아.':'뒤가 갑자기 커져. 높이를 한 칸 낮춰.';
    else s.step++;
  });

// 12일. 여덟 음을 두 신호로 구별한다. 전날 본뜬 표식에 따라 거를 편지가 바뀐다.
const tones=[0,1,0,1,0,0,1,1];
const sound=i=>['열차','봉투'][i];
const note=(x,y,i,c)=>i?box(x-16,y-10,32,21,ink,c,3)+stroke('M'+(x-14)+' '+(y-8)+'l14 10 14 -10',c):
  box(x-12,y-13,24,23,ink,c,4)+box(x-8,y-9,16,9,c,'none',2)+stroke('M'+(x-9)+' '+(y+14)+'l4 -4h10l4 4M'+(x-6)+' '+(y+5)+'h1m10 0h1',c,3);
const mail=device('젖지 않은 편지 세 통','신호로 우편함을 열고 우리 편지를 찾자','이동 안내소 · 분류함',
  facts=>({seal:facts['11-3']?.fact==='seal',beat:0}),s=>{
    const pattern=s.step===0,opened=s.step===2;
    const tonesRead=tones.map(sound).join(', ');
    const criterion=s.seal?'파도 도장':'9일 도장';
    const marks=s.seal?['파도','별','파도']:['9일','6일','9일'];
    const addressees=['두 명','네 명','네 명'];
    const body=pattern?
      note(38,65,0,mint)+text(132,72,'낮은음 · 열차',mint)+note(279,65,1,amber)+text(375,72,'높은음 · 봉투',amber)+
      row(8,i=>{const x=44+56*i,t=tones[i],hot=i===s.beat,played=i<s.beat,c=t?amber:mint;return box(x-23,93,46,88,played?'#204e50':panel,hot?paper:edge)+
        text(x,120,t?'높':'낮',c)+note(x,146,t,c)+text(x,175,played?'✓':hot?'▲':i+1,paper,15);}):
      text(240,60,criterion+'   /   열차에 남은 친구 네 명에게',mint)+
      row(3,i=>{const x=90+i*150;return box(x-67,77,134,93,panel,opened&&i===2?mint:edge)+stroke('M'+(x-64)+' 82l64 33 64 -33',edge)+
        box(x-33,95,66,31,ink,i===1?edge:amber)+text(x,117,marks[i],amber)+text(x,154,addressees[i],paper,18);});
    return {
      scene:frame(pattern?'분류함 · 두 음':'도장과 받는 사람',pattern?s.beat+' / 8':criterion,body,
        pattern?tonesRead+'. 다음 '+sound(tones[s.beat]):marks.map((v,i)=>v+' '+addressees[i]).join(', ')),
      line:s.msg||(pattern?'리안 “높은 소리 날 때마다 봉투에 불이 들어와. 순서대로 해 볼게.”':opened?
        '민서 “봉투 뒤에 은박지가 붙어 있어. 비추면 번쩍거려.”':s.seal?
        '민서 “이 파도야. 어제 본뜬 거랑 똑같아. 받는 사람이 몇 명이지?”':'리안 “마지막 방송이 9일이었지. 우린 넷이니까…”'),
      goal:pattern?'왼쪽부터 낮은음은 열차, 높은음은 봉투로 답하자.':opened?'편지를 펼치기 전에 은박지를 어떻게 쓸지 정하자.':criterion+'과 네 명이 모두 맞는 편지를 열자.',
      buttons:pattern?['낮은음 · 열차','높은음 · 봉투']:opened?['조준 구멍 뚫기 · 지도','반사판 접기 · 구조판']:['왼쪽 편지','가운데 편지','오른쪽 편지'],
      hint:pattern?'앞 네 번은 열차와 봉투를 번갈아, 뒤 네 번은 열차 두 번 다음 봉투 두 번.':opened?'작은 구멍은 방향을 겨눌 때, 접은 은박지는 넓은 면으로 반사광을 받을 때 쓸 수 있어.':'왼쪽 편지는 받는 사람이 둘이야. 오른쪽 편지에서 도장과 인원 둘 다 확인해.'
    };
  },(s,i)=>{
    if(s.step===0){
      if(i!==tones[s.beat]){s.msg=(s.beat+1)+'번째 음에서 걸렸다. '+sound(tones[s.beat])+' 그림이 깜빡인다.';return;}
      if(++s.beat===tones.length)s.step++;
      return;
    }
    if(s.step===1){
      if(i===2)s.step++;
      else s.msg=!i?'두 명 앞으로 온 거야. 우리 넷이잖아.':s.seal?'별이야. 어제 보관함에서 베낀 건 파도였어.':'6일 거야. 마지막 녹음이 있던 9일 걸 찾아야 해.';
      return;
    }
    return i?found('은박지를 네모나게 접어 반짝이는 면이 밖으로 오게 했다.','foil','bridge','접어 둔 은박지는 거울빛을 넓게 받는다.'):
      found('리안이 은박지 한가운데 작은 구멍을 냈다.','sight','scan','작은 구멍 너머로 빛이 닿을 곳을 겨눌 수 있다.');
  });

// 13일. 수평으로 들어온 광선은 거울이 θ만큼 돌아가면 2θ만큼 돈다.
const windowSignal=device('넷 다 여기 있어','거울로 숫자판의 수광판 비추기','서관 창 · 신호 거울',
  facts=>({angle:-60,foil:facts['12-4']?.fact==='foil',sight:facts['12-4']?.fact==='sight',sorry:facts['11-6']?.fact==='sorry'}),s=>{
    const a=s.angle*Math.PI/180,dx=Math.cos(a)*36,dy=Math.sin(a)*36;
    const mirror=s.angle+45,reflected=mirror*2,hit=reflected===0;
    const x=240+84*Math.tan(reflected*Math.PI/180);
    const aim=hit?'가운데에 닿음':(reflected>0?'오른쪽 ':'왼쪽 ')+Math.abs(reflected)+'° 벗어남';
    const body=row(4,i=>{const x=111+86*i;return box(x-26,43,52,27,s.step?mint:panel,edge)+
      text(x,63,['도윤','민서','리안','겨울'][i],s.step?ink:paper,16);})+
      box(225,72,30,9,hit?mint:amber)+stroke('M36 160H240L'+x+' 76',amber,s.foil?7:3)+
      stroke('M'+(240-dx)+' '+(160-dy)+'L'+(240+dx)+' '+(160+dy),paper,6)+
      (s.foil?'':stroke('M240 88V144',mint,2,'stroke-dasharray="4 4"'))+
      text(74,130,'입사광 →',amber)+text(388,128,'거울 회전 '+mirror+'°',paper)+
      text(388,155,'반사광 회전 '+reflected+'°',hit?mint:amber)+text(75,187,s.foil?'은박 반사판':s.sight?'조준 구멍':'기준선',mint,15);
    return {
      scene:frame('신호 거울',aim,body,'기준 각도에서 거울 '+mirror+'도. 반사광 '+reflected+'도.'),
      line:s.msg||(s.step?(s.sorry?'민서 “도윤아, 뒤돌아보지 마. 오늘은 나 여기, 네 옆에 있어.”':'민서 “은결아, 여기야! 잠깐, 겨울이 너도 옆에 서. 넷이 다 보여야 돼.”'):
        s.foil?'리안 “은박지에 반사된 빛 좀 봐. 저 위 작은 판에 맞춰 볼래?”':s.sight?'리안 “어제 구멍 낸 은박지로 봐. 가운데 점선이 보여?”':'리안 “저 점선 끝에 조그만 판 보여? 거길 비춰 줘.”'),
      goal:s.step?'네 명 모두 창가에 서자. 누가 거울을 받칠까?':'빛이 네 이름 사이의 작은 판에 닿으면 거울을 고정하자.',
      buttons:s.step?['민서와 도윤 · 샛문','리안과 겨울 · 지도']:[s.angle>-67.5?'왼쪽으로 돌리기':null,s.angle<-22.5?'오른쪽으로 돌리기':null,'거울 고정'],
      hint:s.step?'누가 받치든 네 명 다 나란히 서자. 반대편에서 얼굴이 보이게.':hit?'반사광이 0도 눈금에 맞았어. 이제 거울을 고정해.':
        '거울이 7.5도 돌 때 반사광은 15도 돌아. 여기서 '+(mirror<0?'오른쪽':'왼쪽')+'으로 '+['','한','두','세'][Math.abs(mirror)/7.5]+' 번 돌리면 돼.'
    };
  },(s,i)=>{
    if(s.step)return i?found('리안이 내 손을 잡아 거울 밑에 댔다. 이제 내 얼굴도 창에 비친다.','winter','scan','겨울도 뒤에 숨지 않고 창가에 섰다.'):
      found('민서가 손을 뗄 때까지 도윤이 거울을 받쳤다. 둘이 어깨를 맞댔다.','together','trail','도윤과 민서가 함께 거울을 받쳤다.');
    if(i<2)s.angle+=i?7.5:-7.5;
    else if(s.angle!==-45)s.msg=s.angle<-45?'판 왼쪽 벽만 밝아졌어. 오른쪽으로 돌려.':'판을 지나쳤어. 왼쪽으로 조금만.';
    else s.step++;
  });

// 14일. 개인 답장은 현장에서만 듣고 구조 채널에는 위치와 인원만 전한다.
const contacts=[[1,2],[2,3],[3,4]];
const forms=[
  {question:'중앙 홀에서 기다리는 인원은?',source:'쪽지판   ·   학생 26명과 선생님 한 분',buttons:['26명','27명','31명'],answer:1,
    retry:['선생님이 빠졌어. 선생님도 중앙 홀에 계셔.','','우린 아직 중앙 홀에 안 갔어. 거기 있는 사람만 세자.']},
  {question:'송신실에 있는 우리 일행은?',source:'창가에 섰던 사람   ·   겨울, 리안, 민서, 도윤',buttons:['4명','3명','0명'],answer:0,
    retry:['','겨울아, 너도 넣어야지. 우리랑 갈 거잖아.','송신실에 있는 우리 수도 말해야 열차가 기다려 줄 거야.']},
  {question:'중앙 홀에서 갈 수 있는 승강장은?',source:'역 방송   ·   2번 승강장만 이용해 주십시오',buttons:['4번','2번','1번'],answer:1,
    retry:['4번은 동관에서 나온 문 번호야.','','1번은 막혔어. 역 방송이 뭐라고 했지?']}
];
// 14-4에서 겨울과 민서가 같이 듣고, 민서가 수첩에 그려 둔 기차와 승강장 표지.
function platformNote(){
  const navy='#193850',blue='#216184',page='#ffedb7';
  return box(30,118,420,68,page,amber,6)+
    row(5,j=>stroke('M26 '+(126+j*13)+'h13',dim,4))+
    text(117,159,'민서의 수첩',navy,21)+
    box(190,129,41,39,navy,navy,5)+box(196,133,29,12,page,navy,2)+
    stroke('M201 154h3M217 154h3',page,4)+stroke('M201 168l-5 6M220 168l5 6',navy,4)+
    text(281,160,'중앙 홀',navy,21)+stroke('M328 151h39m-11 -9l11 9 -11 9',blue,4)+
    box(382,128,47,47,blue,navy,5)+text(405,162,'2',paper,29);
}
const connected=s=>s.on.every(Boolean);
const call=device('해솔역, 응답 바랍니다','마이크에 전원을 넣고 구조 열차 부르기','해솔역 비상 송신기',
  facts=>({on:[false,false,false,false],bell:facts['14-4']?.fact||'',record:facts['11-6']?.fact||'',recording:facts['11-6']?.text||'',together:facts['13-5']?.fact==='together',answer:-1}),s=>{
    if(!s.step){
      const body=stroke('M39 97H441',edge,5)+row(4,i=>{const x=66+116*i;return box(x-35,58,70,66,panel,s.on[i]?mint:edge)+
        text(x,84,(i+1)+'번',paper)+text(x,110,s.on[i]?'켜짐':'꺼짐',s.on[i]?mint:amber);})+
        row(3,i=>{const x=124+i*116;return stroke('M'+(x-52)+' 128v7h104v-7',dim)+text(x,166,contacts[i].join(' · ')+' 전환',paper,16);});
      return {
        scene:frame('마이크 접점',connected(s)?'전원 연결 가능':'수신만 가능',body,'1번부터 '+s.on.map(v=>v?'켜짐':'꺼짐').join(', ')),
        line:s.msg||(s.together?'도윤 “민서야, 창가에서처럼 내가 받칠게. 이쪽 두 개 보여?”':'리안 “겨울아, 여기 마이크. 스위치 옆에 숫자 두 개씩 보여?”'),
        goal:'스위치 하나가 접점 두 개를 뒤집는다. 네 개를 다 켜고 전원을 연결하자.',
        buttons:['1 · 2 전환','2 · 3 전환','3 · 4 전환','전원 연결'],
        hint:'다 꺼진 상태에서 양 끝 스위치를 한 번씩 누르면 네 개가 다 켜져. 가운데 스위치를 눌렀다면 한 번 더 눌러 되돌려.'
      };
    }
    const form=forms[s.step-1],sorry=s.record==='sorry',saved=s.record==='safe'||sorry;
    const note=s.step===3&&(s.bell==='bellWest'||s.bell==='bellEast');
    const direction=s.bell==='bellWest'?'서쪽':'동쪽';
    const head=s.step===1?'중앙 홀':s.step===2?'송신실':s.step===3?'승강장':'호출 대기';
    const body=row(3,i=>{const x=88+152*i;return box(x-69,47,138,64,panel,i===s.step-1?amber:edge)+
      text(x,70,['중앙 홀','송신실','승강장'][i],dim,16)+text(x,99,s.step>i+1?['27명','4명','2번'][i]:'?',mint,21);})+
      (note?platformNote():text(240,139,form?form.question:'구조 채널   ·   31명 전원 탑승 요청',paper)+
      text(240,175,form?form.source:s.answer===-1?saved?'휴대 녹음기   ·   '+(sorry?'도윤의 속마음':'민서의 안부'):'송신 대기 중':s.answer===0&&saved?'녹음기 정지   ·   송신 준비':'마이크 대기   ·   송신 준비',amber,16));
    return {
      scene:frame('해솔역에서 구조 열차로',head,body,note?'민서의 수첩. 기차 그림, 중앙 홀에서 2번 승강장으로 향하는 화살표.':form?form.source:'중앙 홀 27명, 송신실 4명, 2번 승강장'),
      line:s.msg||(note?'민서 “겨울아, 우리 둘이 '+direction+' 방송 들었잖아. 그때 그린 거야.”':form?['겨울 “중앙 홀에… 잠깐, 선생님이 적어 준 쪽지 좀 줘.”','민서 “겨울아, 우린 송신실에 있다고 따로 얘기해 줘.”','도윤 “중앙 홀에 스물일곱, 여기 우리 넷. 몇 번 승강장이라고 했지?”'][s.step-1]:
        s.answer===0?(saved?s.recording||reply(sorry):'민서 “저쪽에 도착하면 내가 직접 말할래.”'):
        s.answer===1?'리안 “이제 들릴 거야. 자, 네 이름부터.”':
        saved?'리안 “이건 우리끼리 듣자. 무전엔 구조대가 기다리는 얘기만.”':'민서 “이름부터 얘기하자. 한겨울, 크게!”'),
      goal:form?form.question:s.answer===-1?(saved?'녹음은 이어폰으로만 듣는다. 준비가 되면 마이크를 잡자.':'마이크를 잡고 구조대에 송신하자.'):'인원과 승강장을 확인했다. 이제 구조 열차를 호출하자.',
      buttons:form?form.buttons:[saved?'이어폰으로 듣기':'민서에게 말 걸기',s.answer===0?'마이크 잡기':'바로 마이크 잡기',s.answer===-1?null:'구조 열차에 송신'],
      hint:form?'중앙 홀은 선생님까지 27명, 송신실은 우리 넷. 2번 승강장만 열려 있어.':saved?'이어폰은 구조 채널과 분리돼 있어. 구조대에 전할 인원은 31명이야.':'준비됐으면 마이크를 잡고 구조 열차에 송신해. 우리까지 모두 31명이야.'
    };
  },(s,i)=>{
    if(!s.step){
      if(i<3){for(const n of contacts[i])s.on[n-1]=!s.on[n-1];}
      else if(connected(s))s.step++;
      else s.msg='마이크가 안 켜져. '+s.on.map((v,j)=>v?'':j+1).filter(Boolean).join(', ')+'번이 꺼져 있어.';
      return;
    }
    if(s.step<=3){
      const form=forms[s.step-1];
      if(i===form.answer)s.step++;
      else s.msg=form.retry[i];
      return;
    }
    // 이어폰을 들은 뒤 마이크를 잡아도 먼저 나눈 대화를 남긴다.
    if(i<2){if(s.answer===0)s.listened=true;s.answer=i;return;}
    if(s.answer===0||s.listened){
      if(s.record==='sorry')return found('민서가 이어폰을 돌려줬다. “도윤아, 아까 문 잡아 준 거 봤어. 나갈 땐 내가 잡을게.” 송신등이 켜졌다.','heard','','민서는 이번엔 자기가 문을 잡아 주겠다고 했다.');
      if(s.record==='safe')return found('민서가 녹음기를 주머니에 넣었다. “은결이한텐 내가 들려줄게.” 송신등이 켜졌다.','pocket','','민서가 은결이에게 들려줄 답장을 챙겼다.');
      return found('민서가 내 옆에서 고개를 끄덕였다. 송신등이 켜졌다.','near','','민서가 곁에서 송신을 지켜봤다.');
    }
    return found('나는 마이크를 잡았다. 한 번 길게 숨을 내쉬고 송신 버튼을 눌렀다.','live','','겨울이 구조 열차를 직접 불렀다.');
  });

export const signal={'11-3':drawer,'11-5':listening,'11-6':receiver,'12-4':mail,'13-5':windowSignal,'14-6':call};
