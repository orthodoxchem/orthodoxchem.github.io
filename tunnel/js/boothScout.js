// 8일 여객선 방송실. 로봇의 카메라만 올리고 내린다. 두 곳은 어느 순서로 조사해도 된다.
export function boothScout({svg,box,line,txt,dot,note,grid,btn}){
  const mint='#87efd6',amber='#ffd285',white='#e6f4f7',grey='#99b7cb',ink='#0b1c2b',red='#ff876d';
  const past=[{x:4,h:1,seen:0}],read=()=>past.at(-1);
  const ceiling=x=>x===1||x===7?0:x===2||x===6?1:2;
  const side=s=>s.x===8?1:s.x===0?2:0;
  const place=s=>['선곡기','의자 밑','책상 밑'][side(s)];
  const low=s=>s.seen&side(s);
  const seen=s=>s.seen&(side(s)<<2);
  const labels=['바닥','가운데','위'];
  const clear=s=>s.seen===15;
  const sockets=s=>s.x===0&&s.h===2&&low(s)&&!seen(s);
  function goal(s){
    if(sockets(s))return s.aim?'선이 꽂힌 단자를 비춰 확인하기':'좌우로 렌즈를 돌려 마이크 단자 찾기';
    if(side(s)&&!seen(s)){
      if(!low(s))return s.h?'바닥이 보이게 렌즈 내리기':side(s)===1?'바퀴 옆 흰 물체 비추기':'바닥에 늘어진 선 비추기';
      if(s.h<2)return side(s)===1?'소매를 따라 렌즈 올리기':'노란 선의 끝까지 렌즈 올리기';
      return side(s)===1?'등받이 쪽에서 옷 안쪽 확인하기':'노란 선이 들어가는 단자 살피기';
    }
    if(clear(s)){
      if(s.x!==4)return s.h===0?'가운데 선곡기 밑으로 돌아오기':'렌즈를 바닥까지 내리고 가운데로 돌아오기';
      return s.h===2?'빨간 불 옆 표시 읽기':'렌즈를 위로 올려 ‘사용 중’ 불 확인하기';
    }
    if(s.h>0&&s.x!==0&&s.x!==8)return '낮은 가로대에 걸리지 않게 렌즈 내리기';
    if(side(s))return s.h?'렌즈를 내리고 가로대 아래로 돌아가기':'반대편 끝까지 이동하기';
    if(s.seen&4)return '왼쪽 책상 밑에서 마이크 선 찾기';
    return s.x<4&&!(s.seen&8)?'왼쪽 끝까지 가서 검은 틈 살피기':'오른쪽 의자 밑으로 들어가기';
  }
  function help(s){
    if(sockets(s))return '노란 선은 왼쪽 구멍 아래를 지나 오른쪽 R로 꺾여. 오른쪽으로 돌리고 E로 확대하자.';
    if(clear(s)&&s.x===4)return s.h===2?'E를 눌러 빨간 불 옆의 작은 글씨를 읽어 봐.':'가운데서 렌즈를 끝까지 올린 다음 E로 선곡기 표시를 읽어 봐.';
    if(side(s)&&!seen(s)){
      if(!low(s))return s.h===0?'E로 바닥을 비춰 봐.':'렌즈를 바닥까지 내리고 E로 살펴봐.';
      if(s.h===2)return '등받이가 다 보여. E로 소매 안쪽을 비춰 봐.';
      return (s.h===0?'두 칸':'한 칸 더')+' 올린 뒤 E로 빛을 비춰 봐.';
    }
    return '렌즈를 맨 아래로 내리면 가로대 밑을 지날 수 있어. '+(clear(s)?'가운데 노란 선까지 되돌아와.':s.seen&4?'책상은 왼쪽 끝이야.':s.seen&8?'오른쪽 끝에 의자가 있어. 바퀴 옆을 비춰 봐.':'왼쪽 끝은 책상, 오른쪽 끝은 의자야.');
  }
  function inspect(s){
    const k=side(s);
    if(!k){
      if(s.x!==4)return '가로대가 앞을 가린다. '+goal(s);
      if(s.h<2)return '선곡기는 머리 위에 있다. 렌즈를 더 올려 보자.';
      if(!clear(s))return '재생 중인 25번 옆에만 빨간 불이 들어온다. 민서 “아직 안 본 데가 있어.”';
      return '‘사용 중’ 표시와 25번이 같이 깜빡인다.';
    }
    if(sockets(s)&&s.aim!==1)return s.aim===-1?'민서 “여긴 꽂힌 게 없어. 노란 선이 옆으로 꺾였어.”':'양쪽 구멍 중에 마이크 선이 어디로 가는지 좌우로 돌려 보자.';
    if(seen(s))return k===1?'의자에는 옷만 남았다.':'노란 마이크 선이 오른쪽 입력에 꽂혀 있다.';
    if(!low(s)){
      if(s.h)return '먼저 바닥부터 비춰 보자.';
      s.seen|=k;
      return k===1?'민서 “손인 줄 알았어. 소매네. 위에 누가 걸쳐 놓은 거야?”':'도윤 “저거 마이크잖아. 노란 선이 책상 위로 올라가.”';
    }
    if(s.h!==2)return k===1?'소매 끝은 비었다. 등받이까지 살펴보자.':'마이크 선이 두 가닥 사이로 지나간다. 맨 위까지 따라가자.';
    s.seen|=k<<2;
    return k===1?'리안 “후드만 등받이에 걸려 있어.” 민서가 그제야 숨을 내쉰다.':'도윤 “오른쪽에만 마이크가 꽂혀 있어. 이쪽에 목소리도 녹음됐을까?”';
  }
  function draw(s){
    const x=i=>38+43*i,y=i=>118-i*30;
    let out=box(2,2,416,147,'#102a3d','#385869',10)+box(6,133,408,10,'#30495a','none',4);
    for(let i=0;i<=8;i++){
      const a=x(i),b=y(ceiling(i))-17;
      if([1,2,6,7].includes(i)){
        out+=box(a-20,34,40,b-34,'#3a5568','#6d8c99',3)+line(a-14,b-4,a+14,b-4,amber,3);
      }
      out+=line(a-10,138,a+10,138,i===s.x?mint:'#618195',3);
    }
    out+=txt(76,24,(s.seen&8?'✓ ':'')+'책상',s.seen&8?mint:white,16)+txt(342,24,(s.seen&4?'✓ ':'')+'의자',s.seen&4?mint:white,16);
    out+=box(151,10,118,30,'#142534',grey,5)+dot(165,25,5,red)+txt(218,30,'사용 중',red,15);
    out+=box(17,35,76,8,'#96adbf',ink,2)+box(368,30,26,36,'#347284',ink,6)+box(335,59,59,8,'#4d97a2',ink,3);
    out+='<path d="M76 37H53Q29 39 29 62V104Q29 115 41 115" fill="none" stroke="'+amber+'" stroke-width="4"/>';
    out+='<path d="M390 33L374 37L364 62L367 106L379 105L380 65L395 54Z" fill="#9a565a" stroke="#da8c73" stroke-width="2"/>'+box(365,100,16,9,white,'none',2);
    for(const i of [0,4,8])out+=line(x(i)-13,137,x(i)+13,137,i===s.x?mint:amber,4);
    const X=x(s.x),Y=y(s.h);
    out+=line(X,Y,X,126,grey,4)+box(X-16,117,32,13,mint,ink,4);
    out+=box(X-10,Y-10,20,16,'#163344',mint,4)+dot(X,Y-2,5,white)+dot(X,Y-2,2,ink);
    out+=dot(X-10,131,5,ink,grey)+dot(X+10,131,5,ink,grey);
    return out;
  }
  function screen(s){
    const light=!!low(s),go=!!seen(s);
    let out=box(2,154,416,113,'#091720','#426075',10);
    const k=side(s),tag=k?place(s):s.x===4?'선곡기':'가로대';
    let desc;
    if(k===1){
      const cy=226+s.h*11;
      desc=!light?'바퀴 옆에 흰 게 있다':s.h===0?'빈 소매 끝':s.h===1?'천 너머로 등받이':go?'빈 후드와 등받이':'걸린 옷 안쪽';
      out+=box(245,163,149,85,'#294157','#568394',9);
      for(const i of [265,284,303])out+=line(i,169,i,239,'#3e5e6b',3);
      if(!s.h)out+=dot(277,226,20,ink,grey)+dot(277,226,7,grey)+line(277,172,277,210,grey,7);
      out+='<path d="M292 163H346L'+(s.h===2?'356 196':'332 204')+'L332 '+cy+'H305L306 193L288 185Z" fill="'+(light?'#ac535a':'#512f39')+'"/>';
      if(s.h===2)out+='<path d="M302 189Q301 160 327 164Q350 165 350 190L334 208L322 224L308 207Z" stroke="#e3967b" stroke-width="4" fill="#182837"/>'+
        line(326,223,326,248,white,2)+line(315,198,315,218,white,2)+line(338,198,338,218,white,2);
      if(!s.h)out+=box(302,cy-8,33,16,light?white:grey,'none',3)+line(306,cy+3,331,cy+3,ink,4);
      if(light&&s.h===0)out+=box(289,203,61,44,'none',mint,5);
    }else if(k===2){
      desc=!light?'책상 밑 둥근 물체':!s.h?'마이크와 노란 선':s.h===1?'회색 선 뒤로 간다':go?'오른쪽 입력 R':'어느 단자에 꽂혔지?';
      if(!s.h){
        out+=line(268,219,331,207,grey,17)+dot(261,220,20,'#62859d',white);
        for(let i=0;i<4;i++)out+=line(251+i*6,207,256+i*6,232,ink,2);
        out+='<path d="M332 207Q382 202 369 165" stroke="'+(light?amber:grey)+'" fill="none" stroke-width="6"/>';
      }else if(s.h===1){
        out+='<path d="M366 251Q357 202 280 194Q258 190 258 164" fill="none" stroke="'+amber+'" stroke-width="6"/>'+
          '<path d="M287 251L368 164" stroke="#869ea8" stroke-width="9"/>';
      }else{
        for(const [i,x] of [260,352].entries())out+=txt(x,183,i?'R':'L',white)+dot(x,205,15,ink,grey)+dot(x,205,5,i?amber:ink);
        out+='<path d="M258 251Q262 214 321 222Q356 226 352 205" fill="none" stroke="'+amber+'" stroke-width="6"/>';
        if(go)out+=dot(352,205,21,'none',mint);
        if(sockets(s))out+=dot(306+46*(s.aim||0),205,23,'none',mint)+dot(306+46*(s.aim||0),205,2,mint);
      }
    }else if(s.x===4){
      desc=s.h===2?'25번이 계속 나온다':'바로 위에 빨간 불';
      out+=box(236,166,161,84,'#34495a','#658093',6);
      if(s.h===2)out+=dot(258,188,6,red)+txt(329,193,'사용 중',red,17)+box(248,205,136,36,ink,'none')+txt(318,229,'25　↻ 반복',amber,19);
      else for(let i=0;i<6;i++)out+=line(253+i*25,180,253+i*25,236,ink,6)+box(245+i*25,185+i%3*15,15,9,grey,ink,2);
    }else{
      desc='아래 틈으로 지나가자';
      out+=box(241,165,149,46,'#3e5063','#617989',2);
      for(let i=0;i<5;i++)out+=line(251+i*28,201,264+i*28,183,amber,6);
      out+=line(247,246,381,246,grey,3);
    }
    return out+txt(18,182,'렌즈　'+labels[s.h],mint,15,'start')+txt(18,211,tag,white,18,'start')+txt(18,242,desc,amber,15,'start');
  }
  return {
    title:'방송실 수색 로봇',size:6,
    path:[1,0,0,0,0,5,3,3,5,1,1,2,2,2,2,2,2,2,2,5,3,3,0,5,1,1,0,0,0,0,3,3,5],
    feedback:'민서 “의자 밑에 하얀 거 보여? 저거 손 아니야?”',
    get goal(){return goal(read());},get hint(){return help(read());},
    act(i){
      if(i===4){
        if(past.length===1){this.feedback='로봇이 아직 출발점에 있어.';return false;}
        past.pop();this.feedback='한 동작 전으로 돌아왔다.';return;
      }
      const s={...read()},x=s.x+Number(i===0)-Number(i===2),h=s.h+Number(i===3)-Number(i===1);
      if(sockets(s)&&(i===0||i===2)){
        s.aim=i===0?1:-1;
        this.feedback=s.aim===1?'오른쪽에 노란 플러그가 보인다. 빛을 좁혀 보자.':'왼쪽 입력에 렌즈를 맞췄다. 구멍 속이 어둡다.';
      }else if(i===5){
        const before=s.seen;
        this.feedback=inspect(s);
        if(clear(s)&&s.x===4&&s.h===2)this.done=true;
        if(before===s.seen&&!this.done)return false;
      }else{
        if(x<0||x>8||h<0||h>2){this.feedback=goal(s);return false;}
        if(h>ceiling(x)){this.feedback=i===3?'가로대 아래에선 렌즈를 올릴 수 없어. 끝까지 빠져나가자.':'카메라가 가로대에 걸린다. 렌즈를 바닥까지 내려 줘.';return false;}
        s.x=x;s.h=h;s.aim=0;
        this.feedback=sockets(s)?'민서 “노란 게 맞아. 그 선 끝을 잘 봐 봐.”':side(s)?(low(s)?goal(s):'겨울 “잠깐, 여기 뭐가 있어. 불 좀 비춰 볼게.”'):
          clear(s)?(x!==4?'가운데 노란 표시까지 '+Math.abs(x-4)+'칸.':h===0?'민서 “사람은 없는데 왜 사용 중이라고 떠?”':h===1?'빨간 불 옆에 작은 글씨가 있다.':'표시가 보인다. E로 확대하자.'):s.h===0?'렌즈가 바닥 가까이 내려왔다. 낮은 틈도 통과할 수 있다.':goal(s);
      }
      past.push(s);
    },
    view(){
      const s=read();
      return note('의자 '+(s.seen&4?'✓':'○')+'　책상 '+(s.seen&8?'✓':'○'),(s.x===4?'선곡기 앞':(s.x<4?'왼쪽 ':'오른쪽 ')+Math.abs(s.x-4)+'칸'))+
        svg(270,draw(s)+screen(s),'방송실 로봇. '+labels[s.h]+' 높이. '+goal(s))+
        grid(3,[2,3,0,4,1,5].map(i=>btn(i,[sockets(s)?'R 보기 →':'오른쪽 →','렌즈 ↓',sockets(s)?'← L 보기':'← 왼쪽','렌즈 ↑','되돌리기',clear(s)&&s.x===4?'표시 읽기 E':'비추기 E'][i],i===5?'fl-warn':i===4?'':'fl-on')));
    }
  };
}
