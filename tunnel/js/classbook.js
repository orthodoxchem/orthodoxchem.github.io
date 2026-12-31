// 겨울이의 수학여행 수첩. 번호등과 첫 분배는 해당 노트를 읽은 뒤에만 공개한다.
import { CLASS, CENTRAL, REAR } from './story.js';
import { studentStyles } from './outfits.js';
import { RELAYS } from './relay.js';

const memories={
  한겨울:'내 안경을 벗고 찾는 버릇. 오늘도 리안이가 내 손을 가리켰다.',
  홍리안:'사진 찍기 전에 꼭 “잠깐.” 내 앞머리를 정리하고 나서야 자기 핀을 만진다.',
  류시온:'손목시계를 삼 분 빨리 맞춘다. 나한테 시간 알려 줄 땐 삼 분을 뺀다.',
  고은채:'기차 출발 소리를 녹음한다더니 내 배에서 난 소리만 따로 저장했다.',
  전시우:'번개 자수가 정면에 와야 모자를 다 쓴 거란다.',
  김하람:'“지금부터 진짜로 할게.” 녹음 시작할 때마다 제일 먼저 들어가는 말.',
  장하율:'체육 시간에 꼴찌랑 보폭을 맞춘다. 자기 신발 끈이 또 풀렸대.',
  안다온:'양갈래 묶을 때 왼손이 모자라면 내 새끼손가락에 머리끈을 걸어 둔다.',
  허준영:'“잠수 준비 끝.” 고글까지 내리고 매점 인파에 들어간다.',
  박이든:'달 모양 과자부터 골라 먹는다. 별은 마지막에 딱 하나씩 나눠 준다.',
  조은결:'방송 전에 마이크에 대고 “하나, 둘, 감자.” 셋은 늘 감자다.',
  신유찬:'보라색 꽃핀 두 개 중 하나는 체육 끝나면 꼭 옆자리 애 머리에 있다.',
  노아인:'풍경 그리겠다고 창가에 앉더니 유리에 비친 우리 반을 그렸다.',
  차민서:'귤껍질을 한 줄로 벗겨서 옆 사람 접시에 웃는 입을 그려 준다.',
  정다솔:'체육복 소매를 양쪽 똑같이 걷고 나서야 가위바위보를 한다.',
  배소율:'준비물 목록 맨 아래에 매번 ‘목록 챙기기’까지 써 놓는다.',
  윤도겸:'한쪽 이어폰을 건네고는 내가 후렴을 틀릴 때까지 기다린다.',
  민재하:'리본 끝을 만지작거리다가 손을 딱 놓는 순간, 웃긴 얘기가 시작된다.',
  유나래:'내가 안경 닦는 천을 빌리면 자기도 옆에서 같이 닦는다.',
  문가온:'단체 사진 찍을 때 “한 발만 뒤로.” 말한 본인이 제일 멀리 간다.',
  남지후:'등산모에 붙은 잎사귀를 보고 진짜냐고 물으면 매번 다른 나무래.',
  서라온:'책갈피 대신 승차권을 쓴다. 책을 빌리면 지난번 여행지도 따라온다.',
  권도윤:'하키채에 테이프 감을 때만 왼손잡이다. 이유를 물으니까 “예뻐서.”',
  백건우:'노란 클립 하나만 달라고 하면 두 개를 엮어서 준다. “하나는 잃어버리잖아.”',
  이채운:'테니스 공을 손바닥에서 굴리다가 내기할 때는 꼭 주머니에 넣는다.',
  양지안:'누가 매듭을 묶어 달라면 마주 서지 않고 옆에 와서 천천히 보여 준다.',
  강서준:'모자 안쪽에 오늘 먹을 간식 순서를 적어 뒀다. 벌써 두 번 고쳤다.',
  손예담:'별자리 이름이 기억 안 나면 옆 사람 이름을 붙인다. 겨울자리도 있다.',
  임로운:'헤드폰을 벗어도 왼발 뒤꿈치는 한 소절을 더 듣는다.',
  송태린:'단체 사진 맨 뒤에서 다들 눈 뜬 걸 확인하다 혼자 눈을 감는다.'
};
const cafe=new Set([3,7,9,10,13,15,17]);
const styles=new Map(studentStyles.map(s=>[s.name,s]));
const groups=['전체','앞쪽','5호차','후미'];

export function classEntries(found,seen){
  const numbered=found.has('response'),allocated=found.has('capacity');
  const rows=CLASS.map((name,id)=>{
    const style=styles.get(name), replies=RELAYS.filter(r=>r.who===id);
    const group=CENTRAL.includes(id)?2:REAR.includes(id)||(allocated&&id===1)?3:1;
    const where=group===1&&!allocated?(cafe.has(id)?'카페칸':'3호차'):groups[group];
    return {name,number:numbered?String(id).padStart(2,'0'):'',group,where,
      accent:'#'+style.accent.toString(16).padStart(6,'0'),look:style.label,memory:memories[name],
      received:replies.filter(r=>seen.has(r.id)).length,total:replies.length};
  });
  // 번호를 가려도 명단 순서로 답이 드러나지 않도록 한다.
  return numbered?rows:rows.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
}

export function renderClassbook(box,found,seen,el){
  const rows=classEntries(found,seen);
  const heading=el('div','cb-heading');
  heading.append(el('strong',null,'2학년 3반 · 겨울이의 수학여행 수첩'),
    el('p',null,(found.has('capacity')?'첫 분배 기준':'사고 직후 위치')+
      (found.has('response')?' · 번호등 순':' · 가나다순. 민서를 구하면 구조등 번호가 보여.')));
  const bar=el('div','cb-filter'), list=el('div','cb-grid');
  bar.setAttribute('role','group');bar.setAttribute('aria-label','친구들 위치');
  function showGroup(which){
    Array.from(bar.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===which)));
    list.replaceChildren();
    for(const r of rows){
      if(which&&r.group!==which)continue;
      const card=el('article','cb-person'), head=el('h3');
      card.style.setProperty('--student-color',r.accent);
      if(r.number)head.append(el('span','cb-num',r.number));
      head.append(el('strong',null,r.name),el('small','cb-place',r.where));
      if(r.total)head.append(el('small',r.received?'cb-echo heard':'cb-echo',
        r.received?'잔향 '+r.received+'/'+r.total:'미수신'));
      card.append(head,el('p','cb-look',r.look),el('p','cb-memory',r.memory));
      list.append(card);
    }
    box.scrollTop=0;
  }
  groups.forEach((label,i)=>{
    const b=el('button',null,label+' '+rows.filter(r=>!i||r.group===i).length);
    b.type='button';b.addEventListener('click',()=>showGroup(i));bar.append(b);
  });
  box.append(heading,bar,list);showGroup(0);
}
