// 병원 중정. 물레를 앞에서 보는 옆문과 뒤에서 보는 구조판 길은 좌우가 뒤집힌다.
const ink='#102636',paper='#f6f1d5',mint='#84f0d0',sky='#87d9ff',gold='#ffc567',
  red='#ff9385',dark='#091923',steel='#47687b',pale='#d5e6e9',slate='#233e50';
const shape=(d,fill,stroke='none',w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const sign=d=>d<0?'왼쪽':'오른쪽';
const icon=(x,y,type,c=ink)=>{
  let p;
  if(type==='우산')p=shape('M-17 2Q-16-12 0-12Q16-12 17 2Q10-2 5 2Q0-2-5 2Q-10-2-17 2Z',c)+shape('M0-15V9Q0 17 6 13','none',c,3);
  if(type==='파도')p=shape('M-17 0q5 5 11 0t11 0t12 0M-17 9q5 5 11 0t11 0t12 0M-14-8q6 5 12 0t12 0','none',c,4);
  if(type==='책')p=shape('M0-8Q-7-13-17-11V10Q-9 8 0 12Q9 8 17 10V-11Q7-13 0-8Z',c)+shape('M0-5V8','none',dark,2);
  if(type==='병동')p=shape('M-5-15h10v10h10v10H5v10H-5V5H-15V-5H-5Z',c);
  return `<g transform="translate(${x} ${y})">${p}</g>`;
};
const controls=(ui,list)=>ui.grid(list.length===3?3:2,list.map((name,i)=>ui.btn(i,name)));
function plan(ui,plank,rain){
  const {svg,box,line,dot,txt}=ui;
  const mark=rain?'우산':'파도',match=rain?1:-1,book=plank?1:-1;
  const entry=plank?'민서의 구조판':'도윤이 연 옆문';
  let slide=0,aligned=false,finger=0;
  return {
    title:'중정 약도',size:3,path:[+rain,2,+plank,2],done:false,
    get goal(){return aligned?'갈림길에서 손가락으로 휴게동까지 짚어 보자.':'사진 속 '+mark+' 그림을 약도 위의 같은 표지에 겹치자.';},
    get hint(){return aligned?entry+'에서 물레를 보면 책 그림이 '+sign(book)+'이야. 손가락으로 짚고 확인해 봐.':
      '게시판에서 찍은 '+mark+' 그림을 '+sign(match)+' 표지에 맞추면 찢긴 부분이 이어져.';},
    feedback:plank?'민서 “판을 놓고 맞은편으로 건너왔어. 여긴 물레 뒤쪽이야.”':
      '도윤 “아까 열어 둔 옆문이 여기야. 물레 앞쪽으로 나왔네.”',
    act(i){
      if(!aligned){
        if(i<2){
          slide=Math.max(-1,Math.min(1,slide+(i?1:-1)));
          this.feedback=slide===match?'두 그림이 포개졌다. 끊어진 선도 이어질까?':'사진의 '+mark+' 그림이 따로 보인다.';
        }else if(slide!==match)this.feedback=slide?'민서 “그림이 두 개야. 반대쪽을 봐 줘.”':'아직 사진이 가운데 떠 있다.';
        else{
          aligned=true;
          this.feedback='병동과 휴게동은 반대쪽이다. '+entry+'에서 어느 쪽으로 가야 할까?';
        }
        return;
      }
      if(i<2){
        finger=i?1:-1;
        this.feedback=finger===book?'민서 “펼친 책이야. 그 밑에 뭐라고 적혔어?”':'빨간 십자다. 손가락 끝이 병동에 닿았다.';
      }else if(!finger)this.feedback='갈림길에서 왼쪽이나 오른쪽으로 짚어 보자.';
      else if(finger!==book)this.feedback='병동이다. 이름표를 찾으려면 휴게동으로 가야 한다.';
      else this.done=true;
    },
    view(){
      let p=box(4,4,412,216,slate,steel,11);
      if(!aligned){
        p+=txt(210,29,'중정 약도',paper,19);
        for(const d of [-1,1]){
          const x=210+99*d;
          p+=line(x,89,x,131,pale,8)+line(x,131,210,131,pale,8)+dot(x,78,28,paper)+
            icon(x,78,d<0?'파도':'우산',steel);
        }
        p+=line(210,131,210,166,pale,8)+dot(210,151,12,ink,gold);
        const x=210+99*slide;
        const ok=slide===match;
        p+=box(x-43,39,86,83,'#11293177',ok?mint:gold,7)+icon(x,78,mark,ok?mint:gold)+
          line(x,101,x,116,ok?mint:gold,7)+txt(210,198,'사진  ·  '+mark+' 표지',gold,19);
      }else{
        p+=txt(210,29,(plank?'물레 뒤':'물레 앞')+'에서 본 길',paper,19);
        for(const d of [-1,1]){
          const x=210+d*128,isBook=d===book,c=isBook?mint:red;
          p+=shape('M210 126H'+x+'V98','none',finger===d?gold:steel,10)+
            box(x-61,44,122,54,ink,c,9)+icon(x-35,71,isBook?'책':'병동',c)+txt(x+21,78,isBook?'휴게동':'병동',c,18);
        }
        p+=line(210,126,210,175,sky,9)+dot(210,126,25,ink,sky)+txt(210,132,'물레',sky,16)+
          box(93,173,234,38,ink,sky,10)+txt(210,198,entry,paper,18);
        if(finger)p+=shape('M'+(210+finger*128)+' 102v21l-8-4q-7-1-3 6l12 15h20v-20l-11-4v-14q-5-6-10 0Z',gold,dark,2);
      }
      return svg(224,p,aligned?entry+' 쪽에서 보면 '+sign(book)+'이 휴게동, 반대편은 병동이다.':
        '왼쪽 파도, 오른쪽 우산. '+mark+' 사진은 '+(slide?sign(slide):'가운데')+'에 있다.')+
        controls(ui,aligned?['A 왼쪽 짚기','D 오른쪽 짚기','E 글 읽기']:['A 왼쪽','D 오른쪽','E 겹치기']);
    }
  };
}

// 바퀴의 홈 간격은 45도. 물 한 컵이 가장자리 날개를 누르면 한 홈만큼 움직인다.
// 중심을 지나는 힘은 축을 돌리지 못한다. 민서는 다음 홈에만 걸리는 안전 레버를 쓴다.
function wheel(ui,plank){
  const {svg,box,line,dot,txt}=ui;
  const dir=plank?1:-1,target=dir===1?2:6;
  let pos=0,cup=0,ready=false,brake=false,move=0,poured=false;
  const name=()=>pos===target?'휴게동':pos===8-target?'병동':pos===0?'중정':'빈 홈';
  const step=()=>((target-pos+12)%8)-4;
  const short=()=>Math.sign(step());
  const hand=()=>brake?'걸림':ready?'다음 홈':'대기';
  return {
    title:'물시계 물레',size:4,path:[+plank,2,3,2,2],done:false,
    get goal(){
      if(brake)return pos===target?'멈춘 안내판의 글을 읽자.':'레버를 풀고 책 그림을 찾아보자.';
      return ready?'물 한 컵을 부으면 민서가 다음 홈에 레버를 걸어 준다.':'책 그림 한 칸 전에 민서에게 신호를 보내자.';
    },
    get hint(){
      if(brake)return pos===target?'E로 가족 찾기 녹음실 방향을 확인해 보자.':'F로 고정을 풀면 반대 방향으로도 돌릴 수 있어.';
      if(!step())return '한 칸 물렸다가 신호를 보내고 다시 돌려. 레버가 다음 홈에 걸릴 때만 글씨 덮개가 열려.';
      if(ready&&Math.abs(step())!==1)return '한 칸 더 가야 해. F로 민서에게 잠시 기다리라고 하자.';
      if(!ready&&Math.abs(step())===1)return '책까지 한 칸이야. F로 신호부터 보내고 '+sign(short())+'에 부어 봐.';
      return '축에서 벗어나 힘이 작용해야 돌아. '+sign(short())+' 날개까지 컵을 옮기고 한 컵씩 부어 봐.';
    },
    feedback:'민서 “내가 레버 맡을게. 물 부을 때 옆 날개가 어떻게 도는지 봐 줘.”',
    act(i){
      move=0;poured=false;
      if(brake){
        if(i===3){brake=false;this.feedback='민서 “풀었어. 다시 해 보자.”';}
        else if(i===2&&pos===target)this.done=true;
        else this.feedback='레버가 '+name()+'에 걸려 있다. '+(pos===target?'멈췄을 때 글을 읽자.':'먼저 민서에게 풀어 달라고 하자.');
      }else if(i<2){
        cup=Math.max(-1,Math.min(1,cup+(i?1:-1)));
        this.feedback='겨울이 컵을 띄워 '+(cup?sign(cup)+' 날개':'축 한가운데')+' 위로 옮겼다.';
      }else if(i===3){
        ready=!ready;
        this.feedback=ready?'민서 “다음 홈에 걸게. 물 한 컵만 더 부어 줘.”':'민서 “알겠어. 조금 더 돌려 봐.”';
      }else{
        move=cup;poured=true;
        if(!cup){this.feedback='물이 축 바로 위로 떨어졌다. 물레는 꼼짝하지 않는다.';return;}
        pos=(pos+cup+8)%8;
        if(ready){
          ready=false;brake=true;
          this.feedback=pos===target?'철컥! 덮개가 열렸다. 민서 “녹음… 뭐라고?”':'민서 “걸었는데 '+(name()==='병동'?'병동 쪽이야.':'책이 안 보여.')+' 다시 풀까?”';
        }else if(!step())this.feedback='민서 “덮개가 안 열렸어! 한 칸 되돌리면 이번엔 내가 걸게.”';
        else if(Math.abs(step())===1)this.feedback='민서 “한 칸 남았어. 지금 신호 줄래?”';
        else this.feedback=sign(cup)+' 날개가 내려가며 바늘이 한 칸 돌았다. '+(pos===8-target?'이쪽은 병동이다.':'');
      }
    },
    view(){
      const x=119,y=144,r=79,angle=pos*45,spout=x+cup*58;
      const locked=brake&&pos===target;
      const color=locked?mint:gold;
      let p=box(4,3,412,237,dark,steel,12)+box(37,16,164,6,steel,steel);
      for(const d of [-1,0,1])p+=dot(x+58*d,19,5,d===cup?gold:pale);
      p+=dot(x,y,r+12,ink,steel)+dot(x,y,r-13,dark,steel);
      let rotor='';
      for(let i=0;i<8;i++)rotor+='<g transform="rotate('+i*45+' '+x+' '+y+')">'+
        line(x,y,x,y-r+6,i===0?gold:steel,i===0?9:5)+box(x-14,y-r-3,28,10,i===0?gold:sky,dark,3)+
        (i===0?shape('M107 92L119 72L131 92Z',gold):'')+'</g>';
      const anim=move?'<animateTransform attributeName="transform" type="rotate" from="'+(angle-45*move)+' '+x+' '+y+'" to="'+angle+' '+x+' '+y+'" dur=".28s" fill="freeze"/>':'';
      p+='<g transform="rotate('+angle+' '+x+' '+y+')">'+anim+rotor+'</g>'+dot(x,y,16,steel,sky)+dot(x,y,6,gold);
      for(const d of [-1,1])p+=icon(x+91*d,y,d===dir?'책':'병동',d===dir?mint:red);
      p+=shape('M'+(spout-19)+' 18h38l-6 28h-26Z',ink,gold,3)+
        shape('M'+(spout-14)+' 26h28l-4 16h-20Z',sky);
      const bottom=cup?80:123;
      p+=line(spout,51,spout,bottom,sky,poured?6:2,poured?'':'stroke-dasharray="4 7"');
      if(poured)p+=shape('M'+(spout-7)+' '+(bottom+4)+'l-8-6m22 6l8-6','none',sky);
      p+=box(227,12,179,92,slate,steel,9)+txt(316,35,plank?'물레 뒷면':'물레 앞면',pale,17)+
        txt(316,65,locked?'가족 찾기':name(),color,21)+txt(316,89,locked?'녹음실 · 도서대 뒤':(cup?sign(cup)+' 날개':'축 위'),locked?mint:sky,17);
      if(!brake&&pos===target)p+=box(232,41,169,55,steel,ink,6)+
        line(239,50,399,50,slate,3)+line(239,87,399,87,slate,3)+txt(316,75,'덮개 닫힘',paper,18);
      const reach=brake?183:ready?208:241;
      p+=box(232,112,168,118,slate,steel,9)+txt(316,137,'민서  ·  '+hand(),brake?mint:paper,17)+
        line(193,184,308,184,steel,12)+line(reach,184,310,184,color,7)+
        line(308,187,reach+86,157,gold,9)+dot(308,187,10,ink,gold)+
        shape('M390 181L'+(reach+85)+' 157','none','#8b9acf',22)+
        shape('M'+(reach+85)+' 145q-12-5-17 5l-4 10q-1 6 5 7q8 4 15 0l6-5z',paper,ink,2)+
        line(reach+80,153,reach+77,161,steel,2)+line(reach+75,152,reach+72,159,steel,2)+
        txt(316,220,locked?'책 표지 고정':'다음 홈에서 멈춤',locked?mint:pale,16);
      const desc=(plank?'물레 뒤. ':'물레 앞. ')+sign(dir)+' 책, '+sign(-dir)+' 병동. '+(cup?sign(cup):'중앙')+'에 컵. 바늘 '+name()+
        '. 책까지 '+Math.abs(step())+'칸. 민서 '+hand();
      return svg(244,p,desc)+controls(ui,['A 컵 왼쪽','D 컵 오른쪽',locked?'E 글 읽기':'E 한 컵 붓기',
        brake?'F 고정 풀기':ready?'F 신호 취소':'F 민서에게 신호']);
    }
  };
}
export const waterDial=(ui,options)=>options.waterDial==='B'?
  plan(ui,!!options.plank,!!options.rain):wheel(ui,!!options.plank);
