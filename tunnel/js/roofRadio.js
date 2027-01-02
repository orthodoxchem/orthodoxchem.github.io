// 14-1. 겨울은 철판 사이로 수신기만 띄운다. 몸은 지붕길 안쪽에 남는다.
// 표식의 위치는 전날 서관이 열렸던 순서에서 결정된다. 시간제한 없이 물러났다 다시 시도할 수 있다.
const ink='#112535',slate='#365064',ice='#d3f6ff',gold='#ffd07a',mint='#6afacf';
const X=i=>36+i*58,Y=j=>219-48*j;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function roofRadio({svg,line,box,dot,txt,grid,btn},west){
  let x=0,y=0,read=false,hand='',end=false,undo=[];
  const aperture=west?1:2,second=west?3:2;
  const atWindow=()=>x===5&&y===second;
  const path=[3,3,0,0,0,...(west?[1]:[]),0,0,...(west?[3,3]:[]),5,
    ...(west?[1,1]:[]),2,2,...(west?[3]:[]),2,2,2,1,1,2,5];
  function draw(){
    const u=X(x),v=Y(y);
    let a=box(6,5,408,259,'#142e41','#355873',12);
    // 비 오는 역 지붕, 건너편 목소리가 들어오는 창, 철판 한 장과 비좁은 틈.
    a+=box(12,39,396,202,'#26475a',slate);
    for(let i=0;i<28;i++){
      const k=16+(i*83)%382,j=41+(i*53)%163;
      a+=line(k+5,j,k,j+12,'#588195',1);
    }
    for(let i=0;i<7;i++){
      const j=174+(17*i)%43;
      a+=box(X(i)-23,j,46,238-j,'#234050','#234050',0);
      for(const k of [-1,0,1])a+=box(X(i)+11*k-3,j+7,5,9,'#516875','none',1);
    }
    const beam=(i,b,t)=>{
      const l=X(i)-25,top=Y(t)-23,H=48*(t-b)+46;
      a+=box(l,top,50,H,slate,'#8ca7ba',3);
      for(let j=0;j<3;j++)a+=line(l+10+15*j,top+4,l+10+15*j,top+H-4,'#526e82',5);
      a+=line(l+4,top+4,l+46,top+4,gold,3);
    };
    beam(1,0,1);beam(3,3,3);beam(4,0,aperture-1);beam(4,aperture+1,3);
    for(let i=0;i<7;i++)for(let j=0;j<4;j++){
      if(blocked(i,j))continue;
      a+=dot(X(i),Y(j),2.4,'#88adba');
    }
    const wx=X(5),wy=Y(second);
    a+=box(wx-24,wy-23,48,46,'#195655',mint,6)+line(wx-18,wy,wx+18,wy,mint,2)+line(wx,wy-17,wx,wy+17,mint,2);
    for(let i=0;i<3;i++)a+=line(wx+33+i*10,wy+14,wx+33+i*10,wy+4-10*i,mint,6);
    if(read){
      a+=box(12,196,49,46,'#0d433e',mint,8)+txt(36,226,'손',mint,19);
    }
    if(!y&&!x&&read){
      a+=box(18,56,384,176,ink,mint,12)+txt(210,86,'“민서야, 들리니?”',ice,20);
      for(const [id,px,who,quote] of [['min',116,'민서','“나도 목소리 듣고 싶어.”'],['winter',304,'겨울','“같이 들을까?”']]){
        const c=hand===id?mint:ice;
        a+=box(px-86,101,172,110,hand===id?'#16514d':'#223c50',hand===id?mint:slate,9);
        a+=txt(px,135,(id==='min'?'A  ':'D  ')+who,c,20)+txt(px,172,quote,c,14);
        if(hand===id)a+=line(px-44,192,px+44,192,mint,4);
      }
    }else{
      const strong=atWindow(),c=strong?mint:gold;
      a+=dot(u,v,22,'#162e3b',c);
      a+=line(u-7,v-6,u-9,v-21,ice,3)+box(u-13,v-10,26,30,ink,c,4)+box(u-8,v-5,16,10,'#396868',mint,1);
      for(let i=0;i<(strong?4:1);i++)a+=line(u-6+4*i,v+3,u-6+4*i,v+1-i,mint,2);
      a+=line(u-6,v+10,u+6,v+10,ice,2)+line(u-6,v+14,u+6,v+14,ice,2);
    }
    a+=txt(210,28,read?(!x&&!y?'수신기를 누가 잡을까?':'겨울의 손으로 가져오기'):'철판 사이로 수신기 띄우기',ice,18);
    a+=txt(210,258,!x&&!y&&read?'A 민서 먼저  ·  D 같이 듣기':read?'왼쪽 아래 손으로 돌아오자':atWindow()?'수신 네 칸  ·  E 녹음':'민트색 창문에 닿으면 E',mint,16);
    return svg(269,a,'왼쪽 아래에서 철판을 피해 오른쪽 창까지 수신기를 움직인다. 현재 왼쪽부터 '+(x+1)+'칸, 바닥부터 '+(y+1)+'칸.');
  }
  function blocked(i,j){return i===1&&j<2||i===3&&j===3||i===4&&j!==aperture;}
  function remember(){undo.push({x,y,read,hand});}
  return {
    title:'지붕 위 수신기',size:6,path,
    feedback:'민서 “선생님! …어떡해. 우리 이름만 부르고 또 끊겨.”',
    get goal(){return !read?'오른쪽 창에서 선생님 말 끝까지 듣기':!x&&!y?'수신기를 건네고 E로 듣기':'목소리를 녹음했다. 왼쪽 아래로 가져오자.';},
    get hint(){
      if(atWindow()&&!read)return '지금 E. 수신 표시 네 칸이 켜졌다.';
      if(!x&&!y&&read)return '민서가 혼자 먼저 듣게 하려면 A, 옆에 서서 같이 들으려면 D. E로 재생해.';
      if(x<2&&!(read&&x===0))return read?'수신기를 왼쪽 끝까지 옮긴 뒤 아래로 내려.':'왼쪽 벽은 두 칸 높이야. W를 두 번 눌러 넘기자.';
      if(!x&&read)return 'S로 왼쪽 아래 손까지 내리자.';
      if(x===4)return read?'A로 틈을 마저 빠져나오자.':'D로 틈을 마저 빠져나오자.';
      if(read&&x===6)return 'A로 창까지 한 칸 왼쪽으로. 빈틈을 찾아 돌아오자.';
      if((x<4)!==read)return '세로 철판의 틈은 아래에서 '+(aperture+1)+'칸째야. 높이를 맞춰 '+(read?'왼쪽':'오른쪽')+'으로 옮겨.';
      return read?'왼쪽 벽 위로 넘어가자. 아래에서 세 번째 높이에 맞춰.':'오른쪽에서 두 번째 줄, 민트색 창까지 '+(second===3?'맨 위로 띄우자.':'아래에서 세 번째 높이로 올리자.');
    },
    act(i){
      if(i===4){
        const q=undo.pop();
        if(q)({x,y,read,hand}=q);
        this.feedback=q?'한 동작 전으로 돌렸다.':'민서가 옆에서 안테나를 세웠다.';return;
      }
      if(read&&!x&&!y){
        if(i===0||i===2){
          remember();hand=i===2?'min':'winter';
          this.feedback=hand==='min'?'민서가 수신기를 귀에 꼭 붙였다.':'민서가 내 쪽으로 한 발 다가왔다.';return;
        }
        if(i!==5||!hand){this.feedback='민서 “한 번만 더 들을 수 있어?” A로 건네거나 D로 같이 듣자.';return;}
        end=true;return;
      }
      if(i===5){
        if(!atWindow()||read){this.feedback=read?'녹음은 됐어. 왼쪽 아래까지 데려와.':'“…치직… 너희…” 철판 밖 민트색 창에 대면 잘 들릴 거야.';return;}
        remember();read=true;
        this.feedback='“계단 말고 버스 대합실로 가. 송신실은 건너편이야. 민서야…” 뒷말까지 녹음했다.';return;
      }
      const a=clamp(x+[1,0,-1,0][i],0,6),b=clamp(y+[0,-1,0,1][i],0,3);
      if(a===x&&b===y){this.feedback='여기가 끝이야. 철판 사이 빈칸으로 옮기자.';return;}
      if(blocked(a,b)){this.feedback=a===1?'왼쪽 철판에 걸렸다. 아래에서 세 번째 칸까지 띄우자.':a===3?'위쪽에 들보가 있다. 한 칸 내려 보자.':'철판에 막혔다. 한 칸 열린 틈 높이에 맞춰.';return;}
      remember();x=a;y=b;
      this.feedback=atWindow()&&!read?'“겨울아!” 잡음이 걷혔다. 지금 녹음하자.':read?!x&&!y?'민서가 손을 내밀었다.':'수신기 화면에 녹음 표시가 남아 있다.':
        x===4?'“대합… 실…” 여기서부터 들려!':x<2?'겨울 “내가 수신기만 띄울게. 불 들어오면 알려 줘.”':'민서 “조금만 더. 안테나 한 칸이야.”';
    },
    get done(){return end;},
    get receipt(){
      if(!end)return null;
      const solo=hand==='min';
      return {fact:solo?'minFirst':'withMin',memory:'선생님 “버스 대합실 건너편이 송신실이야. 민서야, 어제 손 흔들 때 왼팔 못 들던데… 많이 아파?”\n'+(solo?
        '민서가 수신기를 오른쪽 귀에 꼭 붙였다. “우리 저만큼 멀리 있었는데… 나 보셨대.”':
        '민서가 내 쪽으로 바짝 붙었다. “다시 틀어 줘. 선생님이 내 이름 부르는 데부터.”')};
    },
    view(){
      const ask=read&&!x&&!y;
      const buttons=ask?[btn(2,'A 민서 먼저'),btn(0,'D 같이 듣기'),btn(5,'E 재생','fl-ok')]:
        [btn(2,'A 왼쪽'),btn(3,'W 띄우기'),btn(0,'D 오른쪽'),btn(4,'한 칸 전'),btn(1,'S 내리기'),read?'<span></span>':btn(5,'E 녹음','fl-ok')];
      return draw()+grid(3,buttons);
    }
  };
}
