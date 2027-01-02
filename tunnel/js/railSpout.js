// 안내기 위 빗물통. 가로로 난 작은 구멍, 저항이 없는 이상화.
// 수면과 구멍의 차 h, 낙차 H에 대해 v²=2gh, t²=2H/g. 거리=2√(hH).
export const runout=(h,H)=>2*Math.sqrt(h*H);
export function railSpout({svg,box,line,dot,txt,btn,grid}){
  const aqua='#78d6f9',mint='#77f1c5',gold='#ffc67d',grey='#9eb6c4',white='#fff9ea',ink='#122635';
  const heads=[72,40.5,18],nozzle=[100,108],trayY=208;
  const edge=h=>nozzle[0]+runout(h,trayY-nozzle[1]);
  const marks=[18,40.5,72].map(edge);
  const log=[{i:1,up:false,stage:0}],read=()=>log.at(-1);
  const ready=q=>q.up&&q.i===2-q.stage;
  function hint(q){
    if(!q.up)return '겨울의 힘으로 바닥에 떨어진 물받이를 들어 올려. W를 한 번 누르면 돼.';
    if(ready(q))return '물받이에 떨어지기 시작했어. E로 도윤이가 종이를 당길 시간을 벌어 줘.';
    return '물줄기는 통 속 물이 줄면 가까이 떨어져. 물받이를 '+(q.i>2-q.stage?'왼쪽 A':'오른쪽 D')+'로 옮겨.';
  }
  const goal=q=>q.stage===3?'출력구가 열렸다.':!q.up?'겨울의 힘으로 떨어진 물받이 띄우기':
    ready(q)?['물이 튀지 않을 때 덮개 열기','도윤과 걸린 종이 당기기','마지막 모서리 꺼내기'][q.stage]:'물줄기 아래로 물받이 옮기기';
  function draw(q){
    const h=heads[Math.min(q.stage,2)],top=nozzle[1]-h;
    const done=q.stage===3,y=q.up?trayY:247,x=marks[q.i],r=edge(h),ok=ready(q);
    let s=txt(10,22,'4번 문 위 빗물통',white,17,'start')+txt(406,22,['닫힌 덮개','출력구','걸린 모서리','내일 시간표'][q.stage],gold,16,'end');
    s+=box(10,30,75,125,ink,grey,6)+box(14,top,67,151-top,'#21577a','none',2)+
       line(14,top,81,top,aqua,3)+line(80,108,100,108,grey,10);
    for(const k of heads)s+=line(16,108-k,27,108-k,grey);
    s+=line(39,top,39,108,gold,2)+line(32,108,47,108,gold,2)+
      txt(47,138,['높음','중간','낮음','낮음'][q.stage],white,16);
    // 안내기 아래로 시간표가 조금씩 풀린다.
    s+=box(308,57,99,166,ink,grey,7)+box(318,70,79,26,'#051621',grey,4)+txt(357,89,'04',gold,19)+
      line(319,118,396,118,grey,7);
    if(q.stage){
      const length=[0,27,60,91][q.stage];
      s+=box(325,118,65,length,'#ffe7b3','none',1);
      for(let i=0;i<q.stage;i++)s+=txt(357,139+28*i,['06:00','↔','06:05'][i],'#183047',16);
    }else s+=box(317,111,81,47,'#355571',grey,4)+txt(357,141,'덮개',white,17);
    // 낙하 지점과 현재 물받이 가장자리가 겹치는지 바로 보인다.
    for(const p of marks)s+=line(p,216,p,223,grey,2);
    {
      const endY=ok||done?trayY:232,length=runout(h,endY-108);
      const path='M100 108 Q'+(100+length/2)+' 108 '+(100+length)+' '+endY;
      s+='<path d="'+path+'" fill="none" stroke="'+aqua+'" stroke-width="5" stroke-linecap="round"/>';
      if(!ok&&!done)for(let k=0;k<6;k++)s+=dot(100+length+4+k*7,229-14*Math.sin(Math.PI*k/6),2.5,aqua);
      s+=dot(r,trayY,4,ok?mint:white);
    }
    s+=line(8,257,410,257,grey,2)+line(133,232,298,232,'#476880',6);
    const rim=ok||done?mint:gold;
    s+='<path d="M'+(x-19)+' '+y+'l6 10h26l6 -10" stroke="'+rim+'" stroke-width="5" stroke-linejoin="round" fill="#315461"/>';
    if(q.up&&!done)s+=line(x-9,y+15,x+9,y+15,mint,3)+line(x-6,y+20,x+6,y+20,mint,2);
    s+=txt(9,190,'물받이',rim,16,'start')+txt(9,213,!q.up?'바닥':q.i===0?'통 쪽':q.i===1?'가운데':'덮개 쪽',white,16,'start');
    const aria='빗물통 '+['높은 수위','중간 수위','낮은 수위','시간표 회수'][q.stage]+'. '+(done?goal(q):hint(q));
    return svg(265,s,aria)+grid(2,[btn(2,'왼쪽 A'),btn(0,'오른쪽 D'),btn(4,'한 수 뒤로'),
      q.up?btn(5,['덮개 열기 E','당기기 E','꺼내기 E','끝'][q.stage],ok?'fl-on':''):btn(3,'띄우기 W','fl-on')]);
  }
  return {
    title:'빗물통 아래 시간표',size:6,path:[3,0,5,2,5,2,5],
    feedback:'도윤 “저기 종이 걸렸어. 겨울아, 물받이 좀 들어 줘. 내가 꺼낼게.”',
    get goal(){return goal(read());},get hint(){return hint(read());},view(){return draw(read());},
    act(i){
      if(i===4){if(log.length===1)return false;log.pop();this.feedback='한 동작 전으로 돌아왔다.';return true;}
      const q={...read()},miss=word=>{this.feedback=word;return false;};
      if(i===3&&!q.up){q.up=true;this.feedback='겨울이 물받이를 띄웠다. 물이 그 너머로 떨어진다.';}
      else if((i===0||i===2)&&q.up){
        q.i+=i===0?1:-1;
        if(!marks[q.i])return miss('거기까지야. '+hint(read()));
        this.feedback=ready(q)?'물이 물받이에 들어온다. 도윤이 손을 뻗었다.':hint(q);
      }else if(i===5&&ready(q)){
        this.feedback=['덮개가 열렸다. 도윤 “어? 물이 덜 멀리 나가!”','종이가 반쯤 빠졌다. 수면이 더 내려가자 물줄기가 짧아진다.','도윤이 시간표를 꺼냈다. “여섯 시부터 딱 오 분이야.”'][q.stage++];
        this.done=q.stage===3;
      }else return miss(hint(q));
      log.push(q);
      return true;
    }
  };
}
