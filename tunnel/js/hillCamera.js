// 고가교의 어두운 전망대. 각 구멍마다 상 하나가 생긴다.
// 리안의 손은 구멍 자체가 아니라 창 밖에 있다. 판을 뒤로 밀면 손과 화살표가 함께 커진다.
const gold='#ffd468',mint='#90f0d6',ice='#b2ccdb',ink='#071726',white='#f3fcff';
const group=(x,y,k,items,extra='')=>'<g transform="translate('+x+' '+y+') scale('+k+')" '+extra+'>'+items+'</g>';
function glove(ui){
  const {line,box}=ui;
  let hand=line(13,3,46,3,'#507995',16)+box(8,-7,8,20,mint,'#204157',1);
  hand+=line(6,8,-1,13,gold,5)+box(-9,-6,19,17,gold,'#bc772d',5);
  for(let j=0;j<3;j++)hand+=line(-6,j*5-4,j===0?-24:-13,j*5-4,gold,5);
  return hand;
}
function viewMask(ui,q,left){
  const {box,txt,svg,line,dot}=ui,crack=left?-1:1,pinhole=-crack;
  const open=q.cover!==pinhole,spill=q.cover!==crack;
  const state=spill?(open?'표지판이 겹친다':'하나지만 번진다'):'윤곽이 또렷하다';
  let s=txt(95,20,'검은 천',ice)+txt(301,20,'관측판',ice);
  s+=box(8,31,172,118,'#102233','#496783',9)+box(195,31,217,118,'#203e50','#7b9aae',9);
  for(let x=22;x<=170;x+=18)s+=line(x,37,x-8,142,'#1f3447',1.5);
  for(let side of [-1,1]){
    const x=94+41*side,cover=q.cover===side;
    if(!cover)s+=dot(x,83,side===crack?24:15,'#456168');
    if(side===crack)s+=group(x,83,1,'<path d="M-8 -13L4 -8 10 -18 9 0 16 8 5 6 -3 18 -8 3 -17 2 -8 -3Z" fill="#fff4be"/>');
    else s+=dot(x,83,5,'#fff4be',white);
    const label=(side<0?'왼쪽':'오른쪽');
    s+=txt(x,129,label,cover?gold:ice,15);
    if(cover)s+=group(x,83,side,glove(ui));
  }
  const bridge=box(-34,-39,68,45,'#225849',mint,5)+line(-22,-21,6,-21,white,5)+
    line(-22,-10,-6,-10,white,4)+line(17,-30,17,-10,mint,7)+line(-15,10,-15,36,ice,4)+line(15,10,15,36,ice,4)+line(-40,36,40,36,ice,3);
  if(spill)for(const [u,v] of [[-4,-3],[2,4],[5,-2],[-5,3],[1,0]]){
    s+=group(303+crack*27+u,92+v,-1,bridge,'opacity=".24"');
  }
  if(open)s+=group(303+pinhole*27,92,-1,bridge);
  s+=txt(210,176,state,spill?ice:mint,18);
  const aria=(q.cover===0?'두 구멍이 열렸다':q.cover===-1?'왼쪽을 가렸다':'오른쪽을 가렸다')+'. '+state;
  return svg(188,s,aria);
}
function viewPlate(ui,q){
  const {box,line,dot,txt,svg}=ui,k=q.far?1:.42;
  const source=87-33*q.high,plate=87+33*k*q.high,end=105+78*k;
  // 왼쪽은 옆에서 본 광선, 오른쪽은 판 뒤에서 창을 향해 본 투영이다.
  let s=txt(48,19,'창밖',ice)+txt(146,19,'옆면',ice)+txt(307,19,'관측판',ice);
  s+=box(8,29,184,134,ink,'#4a7085',9)+box(202,29,210,134,'#102633','#6a8fa0',9);
  s+=box(14,34,87,123,'#304e66','none',5);
  s+=line(105,37,105,82,ice,5)+line(105,92,105,155,ice,5);
  s+=line(end,41,end,151,white,5)+line(119,152,184,152,'#789eb1',4)+dot(end,151,5,mint);
  // 창과 손 사이 78, 창과 판 사이 78*k. 양쪽 기울기를 같게 유지한다.
  s+=line(27,source,end,plate,gold,2.5)+dot(105,87,3,white);
  s+=group(27,source,.75,glove(ui),'opacity=".99" transform-origin="0 0"')+dot(end,plate,4,gold);
  s+=txt(59,94,q.high>0?'위쪽':'아래쪽',white,15);
  let sky=box(-95,-59,190,118,'#365669','none',4);
  for(let x=-86;x<=88;x+=29)sky+=line(x,-41,x,-58,'#547b8b',8);
  sky+=line(-95,-41,95,-41,'#9cc4ca',3);
  // 위를 가리키는 투영. 실제 표지는 거꾸로이며 방향은 두 사람이 판단한다.
  let sign=box(-65,-49,91,98,'#164834','#c9efe3',4);
  sign+=line(-18,-32,-18,9,mint,9)+line(-18,-32,-35,-14,mint,9)+line(-18,-32,-1,-14,mint,9);
  sign+='<g transform="rotate(180 -18 31)">'+txt(-18,38,'동문',white,22)+'</g>';
  let img=sky+sign+group(51,33*q.high+4,1,glove(ui));
  s+=group(307,96,k,img,q.far?'opacity=".83"':'');
  s+=txt(101,187,q.far?'판을 멀리':'판을 가까이',mint,16);
  s+=txt(307,187,q.far?'크고 옅게':'작고 밝게',ice,16);
  const where=q.high>0?'위':'아래',other=q.high>0?'아래':'위';
  return svg(199,s,'리안은 '+where+'로 손을 들고, 판에 비친 손은 '+other+'에 있다. '+(q.far?'크고 옅은 표지판의 화살표가 위로 향한다.':'화살표가 작고 밝다.'));
}
export function hillCamera(ui,{hill,tearLeft}){
  const {grid,btn}=ui,mask=hill==='B',crack=tearLeft?-1:1,side=tearLeft?'왼쪽':'오른쪽';
  const history=[];
  let q={cover:0,high:1,far:false};
  const initial=mask?'겨울 “실제로는 표지판이 하나였어. 빛이 어디로 들어오지?”':'리안 “내 손은 지금 위에 있어. 손끝이 화살촉이랑 나란해지면 말해 줘.”';
  const lab={
    title:mask?'관측창 차광막':'고가교 관측판',size:6,
    path:mask?[tearLeft?2:0,5]:[0,1,5],feedback:initial,
    get goal(){
      if(mask)return '구멍을 하나씩 가려 보고 또렷한 상 하나만 남기기';
      return q.far?'화살촉과 손끝을 나란히 맞춰 도윤에게 신호하기':'판을 움직여 동문 표지판 크게 보기';
    },
    get hint(){
      if(mask)return q.cover===crack?'선이 또렷해졌어. 손으로 가린 자리에 E로 천을 붙이자.':
        '큰 틈을 지나온 빛은 번져 보여. '+side+'의 찢어진 곳을 손으로 가려 봐.';
      if(!q.far)return 'D로 판을 구멍에서 더 멀리 밀어 봐. 판에 비친 장갑도 같이 커져.';
      if(q.high>0)return '손은 위에 있는데 판에서는 아래야. S로 리안에게 손을 내리라고 해 보자.';
      return '판에서 손이 화살촉과 같은 높이에 있어. E로 도윤에게 신호하자.';
    },
    view(){
      if(mask)return viewMask(ui,q,tearLeft)+grid(2,[btn(2,'왼쪽 가리기 A',q.cover<0?'fl-on':''),btn(0,'오른쪽 가리기 D',q.cover>0?'fl-on':''),
        btn(1,'손 떼기 S'),btn(5,'천 붙이기 E',q.cover===crack?'fl-warn':'')]);
      return viewPlate(ui,q)+grid(3,[btn(2,'판 당기기 A'),btn(3,'손 들기 W',q.high>0?'fl-on':''),btn(0,'판 밀기 D'),
        btn(4,'한 동작 전'),btn(1,'손 내리기 S',q.high<0?'fl-on':''),btn(5,'신호 E')]);
    },
    act(i){
      lab.cue=null;
      const tell=t=>{lab.feedback=t;};
      if(i===4){
        if(history.length)q=history.pop();
        return tell(history.length?'한 동작 전으로 돌아왔다. '+lab.goal+'.':initial);
      }
      if(i===5){
        if(mask){
          if(!q.cover)return tell('어디에 붙일까? 손으로 한쪽을 가려 보자.');
          if(q.cover!==crack)return tell('한 개만 남았는데 글자가 다 번져. 반대쪽을 가리면 어떨까?');
        }else{
          if(!q.far)return tell('도윤 “아직 너무 작아. 그 판, 레일 따라 움직이지 않아?”');
          if(q.high>0)return tell('도윤 “손은 위를 짚었는데 판에선 아래 있잖아. 손끝이랑 화살촉을 다시 봐 줘.”');
        }
        lab.cue='pick';lab.done=true;return;
      }
      const next={...q};
      if(mask){
        if(i===1||i===3){
          if(!q.cover)return tell('손을 뗀 상태다. 구멍 두 개로 빛이 들어온다.');
          next.cover=0;tell('손을 떼자 같은 표지판 두 개가 다시 겹쳤다.');
        }else{
          next.cover=i===2?-1:1;
          tell(next.cover===crack?'겨울 “찢어진 데를 막으니까 테두리가 또렷해.”':
            '동그란 구멍을 가렸더니 희뿌연 표지판만 남았다.');
        }
      }else if(i===0||i===2){
        next.far=i===0;
        if(q.far===next.far)return tell('레일 끝에 닿았다. '+lab.hint);
        tell(next.far?'판을 멀리 밀었다. 조금 어둡지만 동문 글자와 화살촉이 커졌다.':
          '판을 구멍 가까이 당겼다. 빛이 좁은 곳에 모여 더 밝아졌다.');
      }else{
        next.high=i===3?1:-1;
        tell(next.high>0?'리안 “손을 위로 들었어. 판의 어느 쪽에 보여?”':
          '리안 “지금은 밑을 짚고 있어. 내 손끝 보여?”');
      }
      if(q.cover===next.cover&&q.far===next.far&&q.high===next.high)return;
      history.push(q);q=next;lab.cue=mask?'mtick':i===0||i===2?'creak':'tick';
    }
  };
  return lab;
}
