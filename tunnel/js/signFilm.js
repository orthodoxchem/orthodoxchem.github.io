// 9-2. 앞면 편광판이 들뜬 두 LCD를 한 장의 필름으로 읽는다.
// 두 줄은 따로 설치된 패널이다. 글자와 바탕에 직교하는 편광을 가정한다.
// 각도는 필름을 정면에서 본 값. 90도 회전하면 양화와 음화가 바뀐다.
const mint='#78f4d0',amber='#ffd07c',paper='#ecf6fb',night='#0b1b2c';
const gray=t=>'rgb('+[18+204*t,36+202*t,54+192*t].map(Math.round).join(',')+')';
const labels=['상층 보행 통로  ·  개방','승강장 ↓  ·  운행 중지'];
const name=['윗줄','아랫줄'];
export function signFilm({svg,box,line,txt,dot,grid,btn},options){
  const left=options.channel==='left';
  // 물이 흐르지 않는 쪽에서 도윤이 필름을 건네받는다. 시작 각도만 달라진다.
  const axis=[0,45];
  let row=1,turn=left?0:4,read=0,choice='',done=false;
  const undo=[];
  function contrast(j=row){
    const angle=(turn*22.5-axis[j])*Math.PI/180;
    const back=Math.cos(angle)**2;
    return {back,strength:Math.round(100*Math.abs(2*back-1))};
  }
  function remember(){undo.push({row,turn,read,choice});}
  const saved=j=>!!(read&(1<<j));
  const path=[0,0,5,3,2,2,5,2,5];
  function draw(){
    let s=box(5,5,410,260,'#10293c','#365569',14);
    for(const x of [40,376])s+=line(x,6,x,38,'#47728a',7)+line(x-1,7,x-1,36,'#a4bfca',1);
    s+=box(15,29,390,132,night,'#516c80',7);
    s+=box(22,37,376,115,'#26394c','#536c82',4);
    for(let i=0;i<2;i++){
      const y=43+54*i,active=row===i&&read!==3;
      // 맨눈으로 보면 각 픽셀에서 오는 빛의 양이 같다. 필름 뒤에서만 대비가 생긴다.
      const {back,strength}=contrast(i);
      s+=box(30,y,243,48,active?gray(back):'#bdcfd6',active?mint:'#69899a',3);
      if(active&&strength>0)s+=txt(151.5,y+31,labels[i],gray(1-back),19);
      if(active){
        s+=box(25,y-4,253,56,'none',mint,5)+line(14,y+15,14,y+33,amber,5);
        s+=line(32,y+2,67,y+2,'#ffffff',1.5);
      }
      for(let j=0;j<5;j++)s+=line(31,y+7+8*j,272,y+7+8*j,'#1e4c61',.65,'opacity=".24"');
    }
    s+=box(282,43,109,48,'#1c4554','#4f7582',3)+txt(337,74,'병원행 ↗',paper,20);
    s+=box(282,97,109,48,'#254258','#4f7582',3)+txt(337,128,'지하역',paper,17);
    const edge=left?12:408;
    for(let j=0;j<5;j++)s+=line(edge,53+j*19,edge,65+j*19,'#60bbec',2);
    if(read===3){
      s+=box(19,37,382,116,night,mint,7);
      s+=txt(210,64,'도윤이 찍은 두 줄',mint,15);
      s+=txt(210,96,labels[0]+'  ·  병원행 ↗',paper,19);
      s+=txt(210,129,labels[1],amber,18);
      s+=txt(210,186,'다음 사람도 길을 볼 수 있게',paper,17);
      for(const [x,id,title,small] of [[111,'leave','A  필름 붙이기','전광판 윗줄에'],[309,'keep','D  화살표 그리기','필름은 가져간다']]){
        const on=id===choice;
        s+=box(x-91,197,182,58,on?'#174e4c':night,on?mint:'#52718b',8);
        s+=txt(x,220,title,on?mint:paper,17)+txt(x,243,small,paper,14);
      }
      return svg(270,s,'도윤이 찍은 사진. '+labels.join(', ')+'. 전광판에 필름을 붙이거나 화살표를 그리고 필름을 챙길 수 있다.');
    }
    const {strength}=contrast();
    const a=turn*Math.PI/8,x=58,y=211,c=strength===100?mint:amber;
    s+=dot(x,y,38,night,'#5e899f');
    for(let i=0;i<16;i++){
      const j=i*Math.PI/8,dx=Math.cos(j),dy=Math.sin(j);
      s+=line(x+31*dx,y+31*dy,x+35*dx,y+35*dy,'#8faab5',1.6);
    }
    s+=line(x-27*Math.cos(a),y-27*Math.sin(a),x+27*Math.cos(a),y+27*Math.sin(a),c,4)+dot(x,y,5,paper);
    s+=txt(106,191,'필름 '+turn*22.5+'°',paper,16,'start');
    s+=txt(106,218,'대비 '+strength+'%',c,16,'start');
    s+=box(106,232,96,9,night,'#456376',4);
    if(strength)s+=box(106,232,.96*strength,9,c,'none',4);
    for(let i=0;i<2;i++){
      const v=171+i*42;
      s+=box(219,v,177,36,row===i?'#245463':night,row===i?mint:'#496879',5);
      s+=txt(231,v+24,name[i],paper,15,'start')+txt(385,v+24,saved(i)?'촬영 완료':row===i&&strength===100?'E 촬영':'미촬영',saved(i)?mint:amber,15,'end');
    }
    return svg(270,s,'필름은 '+name[row]+' 위, 각도 '+turn*22.5+'도. 대비 '+strength+'퍼센트. '+(strength?labels[row]:'글자가 보이지 않는다.'));
  }
  return {
    title:'사라진 두 줄',size:6,path,
    feedback:left?'도윤 “거기 멈춰 봐. 내가 찍을게.” 겨울이 필름을 아랫줄에 띄웠다.':'리안 “떨어진 막이 이거였네.” 겨울이 필름을 띄우자 도윤이 카메라를 들었다.',
    get goal(){
      if(read===3)return '전광판 아래에 길 안내를 남기자.';
      if(saved(row))return (row?'W로 윗줄':'S로 아랫줄')+'에 필름을 옮기자.';
      return contrast().strength===100?'글자가 또렷하다. E로 촬영하자.':'A나 D로 필름을 돌려 '+name[row]+' 글자 대비를 100%로 맞추자.';
    },
    get hint(){
      if(read===3)return 'A로 윗줄에 필름을 남기거나 D로 직접 그리자. E로 결정해.';
      if(saved(row))return row?'W로 윗줄에 띄워서 다시 돌려 보자.':'S로 아래쪽 표시도 찍어 두자.';
      if(contrast().strength===100)return '하얀 바탕에 검은 글자도, 그 반대도 괜찮아. E로 찍자.';
      return '가장 밝은 곳과 어두운 곳의 차이가 클수록 읽기 쉬워. '+(row?'아랫줄은 45°나 135°':'윗줄은 0°나 90°')+'로 맞춰 봐.';
    },
    act(i){
      if(i===4){
        const prev=undo.pop();
        if(prev)({row,turn,read,choice}=prev);
        this.feedback=prev?'바로 전 모습으로 돌렸다.':'겨울이 필름을 든 손을 폈다.';return;
      }
      if(read===3){
        if(i===2||i===0){
          remember();choice=i===2?'leave':'keep';
          this.feedback=i===2?'민서 “우리처럼 기차 기다릴까 봐. ‘보행 통로’가 보이게 붙이자.”':'도윤 “물에 지워지니까 여기, 위에 그려. 필름은 또 필요할지 몰라.”';
          return;
        }
        if(i===5&&choice){done=true;return;}
        this.feedback='리안 “우리 뒤에 누가 또 올 수도 있잖아.” 왼쪽이나 오른쪽을 골라 보자.';return;
      }
      if(i===5){
        if(saved(row)){this.feedback='도윤 “그건 찍었어. 다른 줄 보여 줘.”';return;}
        const c=contrast().strength;
        if(c<100){this.feedback=c?'도윤 “조금만 더. 지금보다 더 또렷하게 찍고 싶어.”':'도윤 “지금은 글자고 뭐고 다 회색이야.”';return;}
        remember();read|=1<<row;
        this.feedback=read===3?'도윤 “나 아까… 기차 온다고 우겼잖아. 미안. 위로 걸어가야 돼.”':
          row?'도윤 “운행 중지… 방송이 맞았어. 그럼 저 병원행은?”':'민서 “걸어서 갈 수 있대! 잠깐, 밑에 줄은?”';
        return;
      }
      if(i===1||i===3){
        const next=Number(i===1);
        if(row===next){this.feedback=name[row]+' 위에 필름이 있다.';return;}
        remember();row=next;
        this.feedback='겨울이 필름을 '+name[row]+'로 옮겼다. '+(contrast().strength?'글자가 떠오른다.':'리안 “두 화면에서 잘 보이는 각도가 다른가 봐.”');
        return;
      }
      const old=contrast().strength;
      remember();turn=(turn+(i===0?1:7))%8;
      const c=contrast().strength;
      this.feedback=c===100?name[row]+'에 ‘'+labels[row]+'’가 보인다.':c>old?'바탕과 글자의 밝기가 달라진다.':'글자와 바탕의 밝기가 비슷해졌다.';
    },
    get done(){return done;},
    get receipt(){
      if(!done)return null;
      const memory='승강장은 운행 중지. 병원으로 가는 상층 보행 통로는 열려 있다. '+
        (choice==='leave'?'민서가 다음 사람도 읽을 수 있게 필름을 윗줄에 붙였다.':'도윤이 높은 곳에 ‘병원 가는 길’을 그렸다. 편광 필름은 내가 넣어 뒀다.');
      return {fact:choice==='leave'?'filmLeft':'filmKept',channel:options.channel,text:memory,memory};
    },
    view(){
      return draw()+(read===3?grid(3,[btn(2,'A 필름 남기기'),btn(0,'D 길 그리기'),btn(5,'E 결정','fl-ok')]) :
        grid(3,[btn(2,'A ↶ 돌리기'),btn(3,'W 윗줄'),btn(0,'D ↷ 돌리기'),btn(4,'한 동작 전'),btn(1,'S 아랫줄'),btn(5,'E 촬영','fl-ok')]));
    }
  };
}
