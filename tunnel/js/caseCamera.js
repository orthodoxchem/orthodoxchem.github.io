// 6-3. 관찰창을 따라 도는 점검차. 카메라에서 본 가방 두 면과 앞쪽 창틀을 같은 좌표로 그린다.
const half=1.42,gap=.93,rail=half+gap,post=1.324,lip=.212;
const scale=66,center=116;
const front=1,side=2;
const aqua='#7dfade',gold='#ffcf6f',ice='#d7f6ff',dark='#10263b',steel='#5b7c90',pale='#fff7d6';
const n=v=>Math.round(v*1000)/1000;
function sight(at,lift){
  const a=at*Math.PI/8,c=Math.cos(a),s=Math.sin(a),p=lift*.483;
  // 면의 가로·세로를 화면에 투영한다. 앞면 가로는 +X, 옆면 가로는 -Z다.
  const point=(x,y,z)=>[n(210+scale*(x*c-z*s)),n(center+scale*((x*s+z*c)*p-y))];
  const face=(which,depth,art)=>{
    const first=which===front,k=first?c:s;
    if(k<.0001)return '';
    const [x,y]=first?point(0,0,depth):point(depth,0,0);
    return '<g transform="matrix('+n(k)+' '+n((first?s:-c)*p)+' 0 1 '+x+' '+y+')">'+art+'</g>';
  };
  // 글씨를 통과해 카메라로 가는 평행한 시선이 창틀 평면을 지나는 위치.
  // 각도 때문에 한쪽 끝이 기둥 뒤로 들어가거나 줄 전체가 가로대와 겹치면 읽을 수 없다.
  const clear=which=>{
    const first=which===front,look=first?c:s;
    if(look<.0001)return false;
    const reach=gap/look,dx=reach*(first?s:c),dy=reach*p;
    const entire=dx+58/scale<post;
    return entire&&(first?dy+13/scale < -lip:dy-13/scale > lip);
  };
  const open=clear(front)?front:clear(side)?side:0;
  return {point,face,open,p};
}
export function caseCamera({svg,txt,line,box,dot,btn,grid,note}){
  let at=2,lift=0,kept=0;
  const undo=[],name=x=>x===front?'앞면':'옆면';
  const facing=()=>['가방 정면','앞면 쪽','유리 모서리','옆면 쪽','가방 옆'][at];
  const height=()=>['낮게','가운데','높게'][1+lift];
  const reading=x=>x===front?'안내기 07':'송신기 별도';
  const album=()=>[front,side].map(k=>kept&k?reading(k):name(k)+' 빈칸').join('  ·  ');
  function guide(){
    const {open}=sight(at,lift);
    if(open&&!(kept&open))return name(open)+' 글씨가 다 보인다. E로 사진을 남기자.';
    if(kept===front&&at<=2)return '가방 오른쪽으로 돌아 옆주머니 글씨를 찾자.';
    if(kept===side&&at>=2)return '가방 왼쪽으로 돌아 앞면의 번호를 찾자.';
    if(at===2)return 'A나 D로 모서리를 돌아보자. W와 S로 렌즈를 옮길 수 있다.';
    return at<2?'앞면 글씨가 가로대 밑에 있다. 렌즈를 낮춰 보자.':'옆주머니 글씨가 가로대 위에 있다. 렌즈를 올려 보자.';
  }
  function reply(){
    const {open}=sight(at,lift);
    if(open&&(kept&open))return '리안 “'+reading(open)+'. 이쪽은 찍어 뒀어.”';
    if(open===front)return '리안 “보여! 안내기 07. 고개에 있던 드론이야.”';
    if(open===side)return '도윤 “송신기 별도… 빈 주머니에 카드만 있어. 방문객 안내실?”';
    if(at===2)return '민서 “모서리 기둥이 글씨 끝을 가려. 조금만 더 돌아 봐.”';
    return lift===0?'리안 “가까운 가로대랑 가방이 포개져 보여.”':
      at<2?'리안 “지금은 손잡이만 보여. 더 아래로!”':'민서 “이쪽은 거꾸로야. 주머니 위로 노란 게 보여.”';
  }
  function panel(first){
    // 주황색 방수 가방의 모서리, 박음질, 잠금쇠와 두 장의 실물 표찰.
    let d=box(-93,-55,186,110,first?'#eb772c':'#bb5422','#ffb45c',8)+
      line(-90,-42,90,-42,dark,4)+line(-88,49,87,49,'#733d2b',3);
    for(const sign of [-1,1]){
      const x=sign*76;
      d+=box(x-8,-52,16,106,'#243b49',dark,3)+box(x-10,17,20,16,steel,dark,2)+
         line(x-5,24,x+5,24,ice,2)+line(x-3,-48,x-3,11,steel,1,'stroke-dasharray="3 4"');
    }
    if(first){
      d+=box(-62,-19,124,38,pale,dark,4)+txt(-22,7,'안내기',dark,20)+txt(34,9,'07',dark,29)+
        line(-57,27,57,27,'#753412',2,'stroke-dasharray="3 4"');
      for(const dir of [-1,1]){
        d+=line(0,-31,dir*14,-35,dark,3)+line(dir*8,-37,dir*20,-37,dark,2);
      }
      d+=box(-8,-35,16,9,dark,dark,3)+dot(0,-25,3,dark);
    }else{
      d+=box(-64,-34,128,76,'#78361d','#ffbd73',6)+
        box(-59,-54,118,38,gold,dark,3)+txt(8,-39,'송신소 위치',dark,13)+txt(8,-23,'방문객 안내실',dark,15)+
        line(-46,-28,-46,-40,dark,2)+dot(-46,-40,3,dark)+
        '<path d="M-50 -46Q-57 -40 -50 -34 M-42 -46Q-35 -40 -42 -34" fill="none" stroke="'+dark+'" stroke-width="2"/>'+
        box(-62,-19,124,59,navy,ice,5)+txt(0,7,'송신기 별도',pale,21)+
        line(-51,20,50,20,steel,2,'stroke-dasharray="5 3"')+dot(0,29,4,gold);
    }
    return d;
  }
  const navy='#15384e';
  function glass(first){
    const y=first?-44:-14;
    const lower=first?9:39;
    let d=box(-rail*scale,y,2*rail*scale,58,'#395267',dark,2)+
      line(-rail*scale,y+4,rail*scale,y+4,'#80a1ad',3)+line(-rail*scale,lower,rail*scale,lower,'#12293b',4);
    for(let i=-2;i<3;i++)d+=dot(i*36,y+29,4,'#627e8d',dark)+line(i*36-2,y+29,i*36+2,y+29,ice,1);
    const edge=first?1:-1;
    d+=box(first?post*scale:-rail*scale,-235,(rail-post)*scale,470,'#27465b',dark,1)+
      line(edge*post*scale, -220,edge*post*scale,220,'#86a3ad',3)+
      line(edge*(post*scale+8),-223,edge*(post*scale+8),222,'#dba04d',4,'stroke-dasharray="14 12"');
    return d;
  }
  function render(){
    const {point,face,open,p}=sight(at,lift);
    const end=p>=0?.82:-.82;
    const pts=[[-half,-half],[half,-half],[half,half],[-half,half]].map(([x,z])=>point(x,end,z).join(',')).join(' ');
    let body='<defs><clipPath id="bag-glass"><rect x="4" y="3" width="412" height="224" rx="9"/></clipPath></defs>'+
      '<g clip-path="url(#bag-glass)">'+box(4,3,412,224,'#0c2639','#33576a',9);
    for(let i=0;i<8;i++)body+=line(i*76-80,2,i*76-135,224,'#143449',19);
    body+='<polygon points="'+pts+'" fill="'+(p>=0?'#efa347':'#77381c')+'" stroke="'+dark+'" stroke-width="3"/>';
    if(p>0){
      const a=point(-.64,.834,0),b=point(.64,.834,0);
      body+=line(...a,...b,dark,15)+line(...a,...b,'#8a5831',5);
    }else if(p<0){
      for(const d of [-.88,.88]){
        const a=point(d,-.824,-1.162),b=point(d,-.824,1.162);
        body+=line(...a,...b,dark,14)+line(...a,...b,'#a6673d',3);
      }
    }
    body+=face(front,half,panel(true))+face(side,half,panel(false))+
      face(front,rail,glass(true))+face(side,rail,glass(false));
    if(open){
      const selected=(kept&open)?gold:aqua;
      body+=face(open,half,'<rect x="-62" y="-19" width="124" height="38" fill="none" stroke="'+selected+'" stroke-width="3" rx="4"/>');
    }
    body+='</g>';
    for(const sign of [-1,1])for(const y of [17,213]){
      const x=210+sign*190;
      body+=line(x,y,x-sign*16,y,ice,2)+line(x,y,x,y+(y<100?12:-12),ice,2);
    }
    body+=txt(11,251,'앞면',ice,16,'start')+txt(409,251,'옆면',ice,16,'end')+
      line(83,245,337,245,steel,3);
    for(let i=0;i<5;i++)body+=dot(83+i*63.5,245,i===at?8:4,i===at?gold:steel,dark);
    const label=facing()+', 렌즈 '+height()+'. '+(open?reading(open)+(open===side?', 방문객 안내실 카드':''):'글씨가 가려져 있다.')+' 촬영 기록 '+album();
    return note(facing()+' · '+height(),album())+svg(262,body,label)+
      grid(3,[btn(2,'← 앞면 쪽 · A'),btn(3,'↑ 높이기 · W'),btn(0,'옆면 쪽 → D')])+
      grid(3,[btn(4,'되돌리기'),btn(1,'↓ 낮추기 · S'),btn(5,'촬영 · E',open&&!(kept&open)?'fl-on':'')]);
  }
  return {
    title:'관찰창 탐사차',size:6,path:[2,1,5,0,0,3,3,5],
    feedback:'도윤 “발판은 내가 잡고 있을게. 리안아, 뭐라고 쓰여 있어?”',
    get goal(){return guide();},
    get hint(){return '가까운 창틀은 뒤에 있는 글씨보다 빨리 움직여 보여. 앞면은 왼쪽으로 가서 아래로, 옆면은 오른쪽으로 돌아 위로 보면 가로대를 피할 수 있어.';},
    view:render,
    act(k){
      if(k===4){
        if(!undo.length){this.feedback='더 돌아갈 기록이 없다.';return false;}
        ({at,lift,kept}=undo.pop());this.feedback=reply();return;
      }
      const before={at,lift,kept};
      if(k===5){
        const {open}=sight(at,lift);
        if(!open){this.feedback=reply();return false;}
        if(kept&open){this.feedback=reply();return false;}
        kept|=open;
        this.done=kept===(front|side);
        this.feedback=name(open)+' 촬영. '+reading(open)+'.';
      }else{
        const x=at+(k===0?1:k===2?-1:0),h=lift+(k===3?1:k===1?-1:0);
        if(x<0||x>4){this.feedback='바퀴가 난간 끝에 닿았다. '+guide();return false;}
        if(h<-1||h>1){this.feedback='렌즈가 끝까지 움직였다. '+guide();return false;}
        at=x;lift=h;this.feedback=reply();
      }
      undo.push(before);
    }
  };
}
