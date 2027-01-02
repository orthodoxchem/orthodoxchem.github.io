// 10-5B. 점검창 걸쇠에서 이어폰 선을 먼저 빼야 한다.
// 북쪽은 도윤이 이어폰을 쥐고 있다. 동쪽은 빈자리 쪽 집게에 선이 물려 있다.
// 걸쇠의 열린 쪽은 가운데다. 잭을 꽂고 둘이 듣는 행동은 다음 청취석에서 한다.
export function earLead({svg,line,box,dot,txt,grid,btn},north){
  const ink='#102230',white='#eef8ff',muted='#91acbe',blue='#79d4ff',gold='#ffd580',mint='#75f4d0',red='#ff9279';
  const side=north?'오른쪽':'왼쪽',out=north?0:2;
  const initial={pick:-1,step:0,clip:!north},past=[];
  let q={...initial};
  function goal(){
    if(!q.step)return 'A·D로 파도표를 골라 E로 점검창을 열어 보자.';
    if(q.step===1)return q.clip?'동쪽 집게가 선을 잡고 있다. 먼저 집게부터 풀자.':
      north?'도윤에게 선을 조금 늦춰 달라고 하자.':'선 끝을 걸쇠 쪽으로 보내 여유를 만들자.';
    if(q.step===2)return '느슨해진 고리를 걸쇠보다 높이 들어 보자.';
    if(q.step===3)return '고리를 든 채 열린 쪽으로 빼자.';
    if(q.step===4)return north?'도윤이 한쪽을 챙기는 동안 점검창을 열자.':'이어폰을 단자 옆에 놓고 점검창을 열자.';
    return '점검창 안쪽을 보고 목록 전원으로 가자.';
  }
  function hint(){
    if(!q.step)return '민서가 본 파도 옆에 204라고 적혀 있었어. A로 고르고 E로 점검창을 들어 봐.';
    if(q.clip)return '오른쪽 집게가 닫혀 있어. D로 풀고 S로 선을 내주자.';
    if(q.step===1)return north?'S로 도윤에게 이어폰 쥔 손을 가까이 가져와 달라고 하자.':'집게를 풀어도 아직 팽팽해. S로 선을 더 내줘.';
    if(q.step===2)return '손잡이 위의 빈틈으로 빼야 해. W로 고리를 들어 올려.';
    if(q.step===3)return (north?'왼':'오른')+'쪽은 막혀 있어. '+(north?'D':'A')+'로 '+side+' 틈에 넣어.';
    if(q.step===4)return '걸쇠 위에 걸린 선이 없어. E로 점검창을 열어 봐.';
    return '마이크 전원은 들어와 있어. 점검창 안쪽에서 목록 쪽 금속판만 떨어져 있어.';
  }
  const cable=(d,c=white,w=6)=>'<path fill="none" d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
  const mirror=p=>north?p:'<g transform="translate(420 0) scale(-1 1)">'+p+'</g>';
  const x=u=>north?u:420-u;
  function tag(left){
    const a=left?4:215,active=q.pick===(left?0:1);
    const color=active?(left?mint:red):muted;
    let p=box(a,4,201,49,active?'#22495b':'#142838',color,7);
    if(left){
      p+=cable('M18 30q8-13 16 0t16 0t16 0',blue,5);
    }else p+=dot(a+33,28,13,'none',gold);
    p+=txt(a+115,36,left?'204번':'240번',left?blue:white,25);
    if(active)p+=cable('M'+(a+166)+' 22l8 10 8-10',color,4);
    return p;
  }
  function cabinets(){
    let p='';
    for(const i of [0,1]){
      const a=i?215:4,c=q.pick===i?i?red:mint:muted;
      p+=box(a,61,201,218,'#253b4c',c)+box(a+13,75,175,145,ink,'#608192');
      for(let n=0;n<3;n++)p+=line(a+47,94+8*n,a+154,94+8*n,'#436275',3);
      p+=dot(a+100,144,20,'#5e8296',white)+dot(a+100,144,9,ink);
      p+=cable('M'+(a+51)+' 196Q'+(a+50)+' 119 '+(a+99)+' 119T'+(a+149)+' 194',i?muted:blue,5);
      for(const u of [51,149])p+=box(a+u-4,191,9,21,white,ink,2)+dot(a+u,192,9,white)+dot(a+u,192,5,i?muted:blue);
      p+=txt(a+100,254,i?'동그라미표':'파도표',c,20);
      if(i&&q.pick===1)p+=box(a+32,126,138,41,ink,red)+txt(a+101,153,'다른 가족',red,19);
    }
    return p;
  }
  function grip(t){
    const x0=t?97:60;
    let p='';
    if(!north&&q.step<4){
      p+=box(31,209,61,26,'#688190',ink);
      p+=line(40,223,81,q.clip?223:193,q.clip?red:mint,10)+dot(39,223,7,white,ink);
    }
    if(north||!q.clip){
      p+=box(x0-58,211,48,27,north?'#6483cb':'#aa6b35',ink,4)+box(x0-25,196,32,37,'#ffd2a2',ink,7);
      for(let i=0;i<3;i++)p+=line(x0-14,207+i*9,x0+4,207+i*9,'#b8805b',2);
    }
    const y=q.clip?221:205;
    p+=line(x0,y,x0+19,182,white,4)+line(x0,y,x0-10,181,white,4);
    for(const u of [x0+19,x0-10])p+=dot(u,179,10,white,ink)+dot(u,179,5,blue,ink);
    if(!q.clip)p+=line(x0-9,207,x0+5,202,'#ffd2a2',8);
    return p;
  }
  function snag(){
    const lifted=q.step===3,clear=q.step===4,loose=q.step>=2;
    const color=clear?mint:loose?blue:red;
    let p=box(4,61,412,218,'#1a3346','#465f75');
    p+=txt(210,86,clear?'걸쇠가 비었다':lifted?'선이 걸쇠 위에 떴다':loose?'느슨해진 선':'팽팽한 선',color,19);
    // 손잡이 위 보호판은 한쪽 끝만 열려 있다. 위 틈으로 빼기 전에는 옆으로 당겨도 걸린다.
    let art=box(136,101,128,13,'#67899b',ink,3)+box(136,101,13,70,'#67899b',ink,3);
    art+=dot(207,179,25,'#587d92',muted)+dot(207,179,18,ink,gold)+line(198,179,216,179,gold,4);
    art+=box(352,173,32,61,'#3d596a',ink,5)+dot(368,189,10,ink,white);
    art+=line(341,201,341,216,gold,7)+line(338,207,344,207,ink,2)+box(333,216,16,18,blue,ink,3);
    const d=clear?'M97 205Q120 244 198 230Q267 211 300 229L341 230':
      lifted?'M97 205Q124 245 162 162Q172 132 206 132Q248 132 271 193Q294 243 341 230':
      loose?'M97 205Q124 254 166 184Q204 121 253 187Q291 243 341 230':
      (q.clip?'M60 221':'M60 205')+'L194 151Q207 146 220 152L341 230';
    art+=cable(d,ink,11)+cable(d,loose?mint:white,6);
    art+=grip(loose);
    if(lifted)art+=cable('M267 131H309M298 120L309 131L298 142',gold,5);
    if(q.step===1)art+=cable('M119 156l-5-13m-10 22-10-9M293 170l6-12m8 19 10-8',red,3);
    p+=mirror(art);
    p+=txt(x(77),262,north?'도윤 · 북쪽':q.clip?'동쪽 집게':'겨울 · 동쪽',north?blue:gold,17);
    p+=txt(x(343),262,'잭 · 분리',muted,17);
    return p;
  }
  function open(){
    let p=box(4,61,412,218,'#1a3346',mint)+txt(210,88,'열린 점검창',mint,19);
    p+=box(23,101,176,113,ink,'#4b6b7f')+box(221,101,176,113,ink,'#4b6b7f');
    for(const [x,closed] of [[111,true],[309,false]]){
      const c=closed?mint:gold;
      p+=txt(x,129,closed?'마이크':'녹음 목록',white,18);
      p+=dot(x-57,169,9,c)+dot(x+57,169,9,c)+line(x-57,169,x+51,closed?169:145,c,6);
      p+=txt(x,202,closed?'접점 닫힘':'접점 열림',c,17);
    }
    return p+txt(210,253,north?'북쪽에서 도윤이 한쪽을 들고 있다':'이어폰을 단자 옆에 놓았다',blue,18);
  }
  return {
    title:'이어폰 걸쇠',size:6,path:north?[2,5,1,3,0,5,5]:[2,5,0,1,3,2,5,5],done:false,
    get goal(){return goal();},get hint(){return hint();},
    feedback:north===undefined?'겨울 “204번 옆에 파도가 있었지. 동쪽 빈자리에 가져갈 이어폰부터 찾아보자.”':
      north?'도윤 “수첩에 베낀 파도야. 내가 북쪽에서 이어폰 끝을 잡을게.”':
      '겨울 “도윤이가 민서 옆에 있어 줬잖아. 동쪽 자리는 내가 준비해 둘게.”',
    act(i){
      const say=text=>{this.feedback=text;};
      const change=(patch,text)=>{
        past.push(q);if(past.length>24)past.shift();
        q={...q,...patch};say(text);
      };
      if(i===4){
        if(!past.length)return say('아직 움직인 게 없다.');
        q=past.pop();return say('한 동작 전으로 돌아왔다.');
      }
      if(!q.step){
        if(i===0||i===2){
          const pick=i===2?0:1;
          return change({pick},pick?'240번은 동그라미표다. 다른 가족의 보관함은 닫아 두자.':'파도표 옆에 204라고 적혔다.');
        }
        if(q.pick===1)return say('240번은 다른 가족 번호다. 이쪽은 열지 않는다.');
        if(i!==5||q.pick<0)return say('두 표찰이 다르다. 민서가 본 무늬와 번호를 찾자.');
        return change({step:1},north?'도윤 “열려고 하니까 이쪽까지 당겨져! 내가 선을 좀 내줄까?”':
          '겨울 “문을 들면 선이 당겨져. 끝이 오른쪽 집게에 물렸어.”');
      }
      if(q.step===5){
        if(i!==5)return say('이제 목록의 전원을 확인하러 가자.');
        this.done=true;return say('목록 장치의 접점이 보인다.');
      }
      if(q.step===4){
        if(i!==5)return say('선이 다 빠졌다. E로 덮개를 열어 보자.');
        return change({step:5},north?'도윤 “한쪽은 내가 갖고 있어. 목록은 왜 깜깜하지?”':'겨울 “도윤아, 같이 듣자. 일단 내가 목록부터 켤게.”');
      }
      if(q.clip){
        if(i===0)return change({clip:false},'딸깍. 집게가 벌어졌다. 선을 손잡이 쪽으로 더 내줄 수 있다.');
        return say('집게가 선을 잡고 있다. 오른쪽 빨간 집게부터 열어야 한다.');
      }
      if(q.step===1){
        if(i===1)return change({step:2},north?'도윤 “손을 가까이 가져왔어. 이제 위로 들 수 있겠어?”':'선을 내주니 손잡이 양쪽에 여유가 생겼다.');
        return say('팽팽하게 당겨져 걸쇠에서 빠지지 않는다. 선을 더 내주자.');
      }
      if(q.step===2){
        if(i===3)return change({step:3},'걸쇠와 고리 사이에 틈이 생겼다. 한쪽으로만 빠질 수 있다.');
        return say('옆으로 당기면 걸쇠에 더 걸린다. 선을 먼저 들어 보자.');
      }
      if(i===1)return change({step:2},'고리를 내려놓았다. 걸쇠 위에 다시 걸렸다.');
      if(i===out)return change({step:4},'고리가 '+side+'으로 빠졌다. 점검창 손잡이가 움직인다.');
      return say(i===0||i===2?'막힌 쪽에 닿았다. 보호판이 없는 쪽으로 빼자.':'들어 올린 고리를 열린 쪽으로 밀자.');
    },
    view(){
      const buttons=!q.step?[btn(2,'A 왼쪽 표찰'),btn(0,'D 오른쪽 표찰'),btn(4,'되돌리기'),btn(5,'E 점검창 열기','fl-on')]:
        q.step>=4?[btn(4,'되돌리기'),btn(5,q.step===4?'E 점검창 열기':'E 전원으로','fl-on')]:
        [btn(2,'A 왼쪽'),btn(0,q.clip?'D 집게 열기':'D 오른쪽',q.clip?'fl-warn':''),
          btn(3,'W 고리 들기'),btn(1,q.step===3?'S 내려놓기':north?'S 도윤에게 부탁':'S 선 내주기'),
          btn(4,'되돌리기'),btn(5,'E 점검창 열기')];
      const desc='왼쪽 파도표 204번, 오른쪽 동그라미표 240번. '+(q.step===0?'점검창이 닫혔다.':q.step===5?'녹음 목록 쪽 접점이 열렸다.':goal()+' 보호판의 '+side+'이 열렸다.');
      return svg(284,tag(true)+tag(false)+(!q.step?cabinets():q.step===5?open():snag()),desc)+grid(2,buttons);
    }
  };
}
