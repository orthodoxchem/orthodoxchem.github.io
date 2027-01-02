// 2D 인터페이스 전부 (ui 담당): 제목, 대사창, 선택지, HUD, 터치 조작, 멈춤, 과학 노트, 결과.
// DOM 으로만 그린다. 규격은 SPEC.md 10.2. 모양은 ui.css.
import { RELAYS } from './relay.js';
import { CLASS } from './story.js';
import { renderClassbook } from './classbook.js';
import { THREE } from './lib.js';
import { G, m, clamp } from './const.js';
import { witnessControls } from './doorWitness.js';

const { ITEMS, STONES, NOTES } = G;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = (vb, body, cls) => `<svg class="${cls || 'ic'}" viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;

// ── 그림(전부 SVG) ──
const HEART = 'M12 20.6s-7.6-4.5-9.7-9.2C.8 8 2.8 4.3 6.5 4.3c2.2 0 3.7 1.1 5.5 3 1.8-1.9 3.3-3 5.5-3 3.7 0 5.7 3.7 4.2 7.1-2.1 4.7-9.7 9.2-9.7 9.2z';
const IC = {
  heart: svg('0 0 24 24', `<path d="${HEART}"/>`),
  flask: svg('0 0 24 24', '<path class="fill" d="M7.4 15.2h9.2l2 3.7a1 1 0 0 1-.9 1.5H6.3a1 1 0 0 1-.9-1.5z"/><path class="ln" d="M9 3.2h6M10 3.4v5.8l-5.2 9.4a1.6 1.6 0 0 0 1.4 2.4h11.6a1.6 1.6 0 0 0 1.4-2.4L14 9.2V3.4"/>'),
  bubble: svg('0 0 24 24', '<path class="ln" d="M5 4.5h14a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L8 20.5v-4H5A2.5 2.5 0 0 1 2.5 14V7A2.5 2.5 0 0 1 5 4.5z"/><path class="ln" d="M8 9.3h8M8 12.3h5"/>'),
  tick: svg('0 0 16 16', '<path class="ln" d="M3.2 8.6l3.1 3 6.4-7"/>', 'ic tick'),
  note: svg('0 0 24 24', '<path class="ln" d="M6 3.5h10.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6z"/><path class="ln" d="M6 3.5v17M9.5 8h5.5M9.5 11.5h5.5M3.8 7h3M3.8 12h3M3.8 17h3"/>'),
  pause: svg('0 0 24 24', '<path class="ln" d="M8.5 5.5v13M15.5 5.5v13"/>'),
  hand: svg('0 0 24 24', '<path class="ln" d="M8.5 12.5V5.6a1.6 1.6 0 0 1 3.2 0v5M11.7 10.5V4.4a1.6 1.6 0 0 1 3.2 0v6.3M14.9 10.9V6.2a1.6 1.6 0 0 1 3.2 0v8.3c0 3.7-2.4 6.3-6.1 6.3-2.6 0-4.1-1-5.5-3.2l-2.4-3.9a1.5 1.5 0 0 1 2.5-1.7l1.9 2.3"/>'),
  snow: svg('0 0 24 24', '<path class="ln" d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 6.6l2.5-2.1M9.5 19.5l2.5-2.1 2.5 2.1"/>'),
  bulb: svg('0 0 24 24', '<path class="ln" d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.1 1 1.9h5.2c0-.8.4-1.4 1-1.9A6 6 0 0 0 12 3.5z"/>'),
  up: svg('0 0 24 24', '<path class="ln" d="M12 16V5M7.5 9.5L12 5l4.5 4.5M6 20h12"/>'),
  star: svg('0 0 24 24', '<path d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>'),
  clock: svg('0 0 24 24', '<circle class="ln" cx="12" cy="13" r="7.5"/><path class="ln" d="M12 9v4.2l2.8 1.8M9.5 3h5"/>'),
  air: svg('0 0 24 24', '<path class="ln" d="M3 9h10.5a2.7 2.7 0 1 0-2.6-3.4M3 13h15a2.7 2.7 0 1 1-2.6 3.4M3 17h7"/>'),
};
const MOOD = {
  joy: svg('0 0 24 24', '<circle cx="8" cy="17.4" r="2.8"/><path class="ln" d="M10.7 17.4V5.2l7-1.9v4l-7 2"/>', 'ic mood'),
  angry: svg('0 0 24 24', '<path class="ln" d="M9.5 4c0 3.2-2.3 5.5-5.5 5.5M14.5 4c0 3.2 2.3 5.5 5.5 5.5M9.5 20c0-3.2-2.3-5.5-5.5-5.5M14.5 20c0-3.2 2.3-5.5 5.5-5.5"/>', 'ic mood'),
  sorrow: svg('0 0 24 24', '<path d="M12 3.2c3 4.4 5.6 7.5 5.6 10.9a5.6 5.6 0 0 1-11.2 0c0-3.4 2.6-6.5 5.600-10.900z"/>', 'ic mood'),
  surprised: svg('0 0 24 24', '<path class="ln" d="M8.5 4v10.500M16.500 5.500l-1.200 8"/><circle cx="8.5" cy="19" r="1.7"/><circle cx="14.8" cy="18.300" r="1.500"/>', 'ic mood'),
  shy: svg('0 0 24 24', '<path class="ln" d="M5 17l3.500-10M10.500 17L14 7M16 17l3.500-10"/>', 'ic mood'),
  fear: svg('0 0 24 24', '<path class="ln" d="M7 4.500c-2.200 2.800 2.200 4.200 0 7.500s2.200 4.700 0 7.500M12 4.500c-2.200 2.800 2.200 4.200 0 7.500s2.200 4.700 0 7.500M17 4.500c-2.200 2.800 2.200 4.200 0 7.500s2.200 4.700 0 7.500"/>', 'ic mood'),
};
const AVATAR = `<svg class="ava" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="t30ava"><circle cx="24" cy="24" r="24"/></clipPath></defs><g clip-path="url(#t30ava)"><rect width="48" height="48" fill="#4a2338"/><path d="M7 33C3.500 17 11 5.500 24 5.500S44.500 17 41 33l-2 15H9z" fill="#1b1520"/><path d="M17 36h14v12H17z" fill="#f6cfbd"/><path d="M6 48c1-7 8-9.500 18-9.500S41 41 42 48z" fill="#e9e4dc"/><path d="M19 39.500l5 4 5-4" fill="none" stroke="#e23b2e" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="24" cy="26.500" rx="10.800" ry="11.300" fill="#ffe4d6"/><path d="M12 26c-.5-10 5-15.500 12-15.500S36.500 16 36 26c-3.300-1.200-5.800-3.800-7.200-7.500C26 22.300 20.500 25.300 12 26z" fill="#1b1520"/><ellipse cx="19.300" cy="28.300" rx="1.500" ry="2.100" fill="#35202c"/><ellipse cx="28.700" cy="28.300" rx="1.500" ry="2.100" fill="#35202c"/><path d="M16.500 24.800l4.300.700M31.500 24.800l-4.300.700" stroke="#1b1520" stroke-width="1.300" stroke-linecap="round"/><ellipse cx="16.600" cy="32" rx="2.300" ry="1.300" fill="#ff8fb0" opacity=".75"/><ellipse cx="31.400" cy="32" rx="2.300" ry="1.300" fill="#ff8fb0" opacity=".75"/><path d="M22.300 34.300q1.700 1 3.400 0" stroke="#a8455c" stroke-width="1.200" fill="none" stroke-linecap="round"/></g></svg>`.replace(/(\d)\.(\d)00\b/g, '$1.$2');
const HEART5 = n => { let s = ''; for (let i = 0; i < n; i++) s += `<i class="hrt"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="hb" d="${HEART}"/></svg><b><svg viewBox="0 0 24 24" aria-hidden="true"><path class="hf" d="${HEART}"/></svg></b></i>`; return s; };

const KEYS = [['W A S D', '이동'], ['마우스', '시점'], ['E / F', '조사 · 사용'], ['Enter', '대사 넘기기'], ['1 – 6', '물건 쓰기 · 던지기'], ['스페이스', '초능력'], ['R', '리안에게 부탁'], ['G', '길 따라 걷기'], ['H', '힌트'], ['N', '과학 노트'], ['Esc', '메뉴'], ['클릭 · Q', '공격 (배틀로얄)'], ['M','동작'], ['Tab','전체 지도 열기 · 닫기'], ['K','미니맵 접기 · 펼치기'],['C / Z', '앉기와 오리걸음 / 포복'], ['J / Shift','점프 / 달리기'], ['T / X','손 흔들기 / 앞 가리키기'], ['V','1인칭과 3인칭 전환'], ['B','소지품 보기'], ['← →','장비 한 칸씩 조절']];
const TOUCHES = [['왼쪽 화면', '끌어서 이동'], ['오른쪽 화면', '끌어서 둘러보기'], ['조사', '가까운 것을 조사 · 사용'], ['능력', '초능력 사용'], ['지원', '리안에게 도움 요청'], ['힌트', '리안의 힌트'], ['대사창', '눌러서 넘기기'], ['물건 칸', '눌러서 쓰기'], ['지도','지도를 누르면 전체 보기, 꺾쇠로 접기'],['동작','앉기와 오리걸음, 포복, 점프, 달리기, 신호, 시점, 가방']];
const QUAL = [['low', '낮음'], ['mid', '보통'], ['high', '높음']];
const SPEAKER = { '한겨울': 'me', '홍리안': 'pal' };

const TEMPLATE = `
<div class="fxl" aria-hidden="true"><i class="fx-gasp"></i><i class="fx-burn"></i><i class="fx-frost"></i><i class="fx-hurt"></i><i class="fx-zap"></i><i class="fx-white"></i></div>
<div class="tags" aria-hidden="true"></div>
<div class="hot" aria-hidden="true"><i class="hot-ring"></i><span class="hot-label"></span></div>
<div class="cross" aria-hidden="true"></div>
<div class="touch" aria-hidden="true"><div class="tz tz-move"></div><div class="tz tz-look"></div><div class="stick"><i></i></div></div>
<div class="hud">
  <section class="quest glass" hidden>
    <div class="q-head"><span class="q-chip">${IC.star}<span>퀘스트</span></span><span class="q-prog"></span></div>
    <h2 class="q-title"></h2><p class="q-text"></p><ul class="q-steps"></ul>
    <div class="q-hint"><kbd class="key">H</kbd><span class="q-hint-t">힌트</span><span class="q-bulbs"></span></div>
  </section>
  <div class="tr">
    <button class="tb tb-pause" type="button" tabindex="-1" aria-label="멈춤">${IC.pause}</button>
    <section class="pal glass" hidden>
      <div class="pal-top">${AVATAR}<div class="pal-who"><b>홍리안</b><span class="pal-st">곁에 있음</span></div></div>
      <div class="pal-aff" role="img" aria-label="체력"><span class="pal-aff-l">체력</span><span class="hearts">${HEART5(5)}</span></div>
      <div class="pal-pow" hidden><kbd class="key">R</kbd>${IC.snow}<span class="pal-pow-t">영하 10도 손</span><i class="pal-pow-bar"></i></div>
    </section>
  </div>
  <section class="vit">
    <div class="bar bar-hp"><span class="bar-l">${IC.heart}체력</span><span class="bar-track"><i></i></span><span class="bar-n">100</span></div>
    <div class="bar bar-air" hidden><span class="bar-l">${IC.air}공기</span><span class="bar-track"><i></i></span><span class="bar-n">100</span></div>
    <div class="timer" hidden>${IC.clock}<span class="timer-n">0:00</span></div>
  </section>
  <section class="inv">
    <div class="bag"></div>
    <div class="slots">
      <button class="slot" type="button" tabindex="-1" data-i="0"><kbd>1</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot" type="button" tabindex="-1" data-i="1"><kbd>2</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot" type="button" tabindex="-1" data-i="2"><kbd>3</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot" type="button" tabindex="-1" data-i="3"><kbd>4</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot" type="button" tabindex="-1" data-i="4"><kbd>5</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot" type="button" tabindex="-1" data-i="5"><kbd>6</kbd><span class="s-sym"></span><span class="s-name"></span><b class="s-n"></b></button>
      <button class="slot stone" type="button" tabindex="-1"><kbd>스페이스</kbd><i class="st-cd"></i><span class="s-sym"></span><span class="s-name"></span></button>
    </div>
  </section>
  <button class="prompt" type="button" tabindex="-1" hidden><kbd class="key">F</kbd><span class="prompt-t"></span></button>
  <div class="tbtns">
    <button class="tb tb-hint" type="button" tabindex="-1">${IC.bulb}<span>힌트</span></button>
    <button class="tb tb-pal" type="button" tabindex="-1">${IC.snow}<span>리안</span></button>
    <button class="tb tb-pow" type="button" tabindex="-1">${IC.up}<span>5cm</span></button>
    <button class="tb tb-act" type="button" tabindex="-1">${IC.hand}<span>조사</span></button>
  </div>
</div>
<div class="strip" aria-hidden="true" hidden><i class="sp-safe"></i><i class="sp-next"></i><i class="sp-vent"></i><i class="sp-pal"></i><i class="sp-me"></i></div>
<div class="feed" aria-live="off"></div>
<div class="fade" aria-hidden="true"></div>
<div class="notices" aria-live="polite"></div>
<div class="vn">
  <section class="coach" hidden aria-live="polite"></section>
  <div class="choice" hidden><div class="ch-prompt"><span class="ch-ic"></span><span class="ch-who"></span><span class="ch-q"></span></div><div class="ch-list"></div></div>
  <div class="dlg" hidden><div class="dlg-name"><span class="dlg-who"></span><span class="dlg-mood"></span></div><div class="dlg-box"><p class="dlg-text"><span class="dlg-typed"></span><span class="dlg-ghost" aria-hidden="true"></span></p><i class="dlg-next" aria-hidden="true"></i></div></div>
</div>
<div class="chapter" hidden aria-live="polite"><i class="lb lb-t"></i><i class="lb lb-b"></i><div class="chap-in"><span class="chap-rule"></span><h2 class="chap-t"></h2><p class="chap-s"></p></div></div>
<section class="title" hidden>
  <div class="title-in">
    <p class="title-kick"><i></i> 해솔행 &nbsp; / &nbsp; 03호차 &nbsp; / &nbsp; 07:42</p>
    <h1 class="logo"><span class="logo-a">터널</span><span class="logo-b">30</span><svg class="logo-scarf" viewBox="0 0 220 18" aria-hidden="true"><path d="M3 9c22-8 38 8 60 1s40-8 62 0 44 6 92-3"/></svg></h1>
    <p class="title-sub"><span>T U N N E L &nbsp; / &nbsp; 3 0</span></p>
    <p class="title-hook">수학여행 첫날, 열차가 터널 안에서 멈췄다.<br>물에 잠기기 전에 친구들을 데리고 탈출하라.</p>
    <div class="title-go"><button class="btn-start" type="button"><b>스토리 시작</b><span>1인</span></button><button class="btn-cont" type="button" hidden><b>이어서 하기</b><span></span></button><button class="btn-battle" type="button"><b>배틀로얄</b><span>온라인 · 2~30인</span></button></div>
    <div class="title-row"><button class="pill view-pref" type="button">시점 · 1인칭</button><button class="pill" type="button" data-act="notes">${IC.note}<span>과학 노트</span><b class="notes-count">0/0</b></button><button class="pill" type="button" data-act="help"><span>조작법</span></button></div>
    <div class="title-row set-slot"></div>
  </div>
  <p class="title-keys" aria-hidden="true"></p>
</section>
<section class="result" hidden>
  <div class="res-in">
    <p class="res-kick">1부. 터널 · 끝</p><h2 class="res-title"></h2><div class="res-lines"></div>
    <dl class="res-stats"></dl><p class="res-next" hidden></p>
    <div class="res-btns"><button class="btn-main" type="button" data-act="restart">다시 하기</button><button class="btn-sub" type="button" data-act="title">처음으로</button></div>
  </div>
</section>
<section class="pause" hidden>
  <div class="card" role="dialog" aria-label="멈춤">
    <h2 class="card-t">잠깐 멈춤</h2><p class="card-s">숨 고르고 가자. 리안도 기다려 준다.</p>
    <div class="card-btns"><button class="btn-main" type="button" data-act="resume">계속</button><button class="btn-sub" type="button" data-act="restart">저장 지점부터 다시</button><button class="btn-sub" type="button" data-act="title">처음으로</button></div>
    <div class="title-row set-slot"></div>
    <div class="title-row"><button class="pill dark" type="button" data-act="help"><span>조작법</span></button><button class="pill dark" type="button" data-act="notes">${IC.note}<span>과학 노트</span></button></div>
  </div>
</section>
<section class="modal m-notes" hidden><div class="sheet" role="dialog" aria-label="과학 노트"><header class="sheet-h"><h2>${IC.note}과학 노트 <b class="notes-count"></b></h2><button class="x" type="button" aria-label="닫기"></button></header><div class="nt-tabs" role="group" aria-label="노트 분류"><button type="button">과학 원리</button><button type="button">잔향 기록</button><button type="button">초능력</button><button type="button">재난</button></div><div class="sheet-b notes-list"></div></div></section>
<section class="modal m-help" hidden><div class="sheet small" role="dialog" aria-label="조작법"><header class="sheet-h"><h2>조작법</h2><button class="x" type="button" aria-label="닫기"></button></header><div class="sheet-b help-list"></div></div></section>
`;

const escapeKeys=[
  ['G','목표까지 걷기 · 한 번 더 누르면 멈춤'],['E','행동 · 위치 확정'],['R','리안에게 부탁하기'],['H','힌트 보기'],
  ['W A S D','이동'],['마우스','둘러보기'],['Enter','대사 넘기기'],['1 – 4','선택지 고르기'],
  ['A / D','장비 좌우 조절'],['← →','한 칸씩 조절'],['R','장비 미세 조절'],
  ['C → E','앉아서 낮은 곳 조사'],['Shift','달리기'],['V','시점 변경'],
  ['Tab','전체 지도'],['K','미니맵 접기 · 펼치기'],['Esc','일시 정지']
];
const escapeTouch=[
  ['목표 버튼','목표까지 걷기'],['사용','가까이서 행동하기'],['지원','리안에게 부탁하기'],['확인','장비 위치 확정'],['힌트','다음 행동 보기'],
  ['왼쪽 화면','이동 · 장비 좌우 조절'],['오른쪽 화면','둘러보기'],['동작','자세와 시점 바꾸기'],
  ['대사창','누르면 다음 대사'],['지도','전체 지도 보기 · 꺾쇠로 접기']
];

// 한 줄을 세 동작이 공유한다. 자동으로 재생되는 노크 자막은 이 입력 안내와 별개다.
function createActionCue(root){
  const row=el('div','action-cue'),marks=el('span','cue-beats'),dots=[el('i'),el('i'),el('i')];
  const label=el('b'),quantity=el('span','cue-quantity'),track=el('i','cue-track'),fill=el('i'),key=el('span','cue-key');
  row.hidden=true;
  marks.setAttribute('aria-hidden','true');marks.append(...dots);
  label.setAttribute('role','status');
  track.setAttribute('aria-hidden','true');track.append(fill);
  row.append(marks,quantity,label,key,track);root.append(row);
  let previousRatio=-1,previousCount=-1;
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  return (state,touch)=>{
    const near=state?.nav?.near!==false;
    const kind=state?.lift?'lift':near&&state?.beats?'beats':near&&state?.tug?'tug':'';
    if(!kind){
      if(!row.hidden){row.hidden=true;row.dataset.tone='';root.classList.remove('cue-active','cue-wait');}
      return;
    }
    if(row.hidden){row.hidden=false;root.classList.add('cue-active');}
    if(row.dataset.kind!==kind){
      row.dataset.kind=kind;marks.hidden=kind!=='beats';track.hidden=kind==='beats';quantity.hidden=kind==='beats';
    }
    let message='',value='',tone='',action='';
    if(kind==='beats'){
      const {count,rest}=state.beats;
      if(count!==previousCount){
        previousCount=count;
        for(let i=0;i<3;i++)dots[i].classList.toggle('filled',i<count);
      }
      message=count>=3?'대답을 기다려':rest?'잠깐, 한 박자 쉬어':count===2?'이제 마지막 한 번':count===1?'한 번 더':'두 번 두드려';
      if(rest||count>=3)tone='wait';
      else{tone='ready';action=touch?'사용':'E';}
    }else if(kind==='lift'){
      const {remaining,duration,helped}=state.lift;
      const wet=state.flood?.running&&state.flood.remaining<remaining;
      const time=Math.max(0,wet?state.flood.remaining:remaining),ratio=Math.round(clamp(time/Math.max(.01,duration),0,1)*200);
      if(previousRatio!==ratio){fill.style.transform='scaleX('+(ratio/200)+')';previousRatio=ratio;}
      message=wet?'침수까지':state.lift.pulling?'뒤로 당겨!':!near?'짐 가까이 붙어!':helped?'리안이 받치는 중':'짐을 버티는 중';
      value=(Math.ceil(time*10)/10).toFixed(1)+'초';
      if(time<=2||!near&&!state.lift.pulling)tone='urgent';
    }else{
      const {left,ready,miss,fit,rise,lead,step,arrow}=state.tug;
      const ratio=Math.floor(clamp(rise||0,0,1)*200);
      if(previousRatio!==ratio){fill.style.transform='scaleX('+(ratio/200)+')';previousRatio=ratio;}
      value=left===0?'가운데':(lead>0?'오른쪽':'왼쪽')+' 바퀴';
      message=!fit?'가방 옮기기':ready?'지금 밀어 넣어!':miss?'아직 낮아!':'눈금까지 기다려';
      tone=ready&&fit?'ready':'wait';
      if(!fit)action=touch?arrow:step;
      else if(ready)action=touch?'사용':'E';
    }
    if(row.dataset.tone!==tone){
      row.dataset.tone=tone;root.classList.toggle('cue-wait',tone==='wait');
    }
    write(quantity,value);write(label,message);write(key,action);
  };
}

export async function createUI(root, api) {
  root.classList.add('t30');
  root.innerHTML = TEMPLATE;
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s);
  const input = { mx: 0, my: 0, lookX: 0, lookY: 0, use: -1, pow: false, pal: false, interact: false, hatchHeld: false, next: false, hint: false, pause: false, atk: false };
  const ui = { input, lineDone: true, choiceOpen: false, quizOpen: false, notesOpen: false };
  let mode = 'boot', touchOn = false, disposed = false;
  const timers = new Set(), later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); if (!disposed) f(); }, ms); timers.add(id); return id; }, cancel = id => { clearTimeout(id); timers.delete(id); };
  const show = (e, v) => { if (e.hidden === v) e.hidden = !v; };
  const cls = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
  const blur = () => { const a = document.activeElement; if (a && a !== document.body && root.contains(a)) a.blur(); };
  const setMode = s => { mode = s; root.dataset.mode = s; };
  const allNotes = () => (api.notes && api.notes.length ? api.notes : NOTES);

  // ── 화질 / 소리 (제목과 멈춤 메뉴가 같이 쓴다) ──
  const setRefresh = [];
  for (const slot of $$('.set-slot')) {
    const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '화질'); seg.append(el('span', 'seg-l', '화질'));
    const qb = QUAL.map(([q, name]) => { const b = el('button', null, name); b.type = 'button'; b.addEventListener('click', () => { api.setQuality(q); refreshSettings(); }); seg.append(b); return [q, b]; });
    const snd = el('button', 'pill snd'); snd.type = 'button'; snd.addEventListener('click', () => { api.setMute(!api.mute); refreshSettings(); });
    slot.append(seg, snd);
    setRefresh.push(() => { for (const [q, b] of qb) { cls(b, 'on', api.quality === q); b.setAttribute('aria-pressed', api.quality === q); } snd.textContent = api.mute ? '소리 꺼짐' : '소리 켜짐'; cls(snd, 'off', api.mute); snd.setAttribute('aria-pressed', !api.mute); });
  }
  function refreshSettings() { for (const f of setRefresh) f(); }

  // ── 제목 ──
  const titleEl = $('.title');
  const shortStory=()=>api.short&&api.mode!=='battle';
  const actionCue=api.short?createActionCue(root):null;
  const signal=el('div','knock-caption'),source=el('span'),beat=el('b');
  signal.hidden=true;
  if(api.short){
    signal.setAttribute('role','status');
    signal.append(source,beat);root.append(signal);
  }
  $('.title-keys').innerHTML = (api.short?escapeKeys.slice(0,3):KEYS.slice(0,13)).map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('');
  const edition=el('button','pill',api.short?'이전 장편 이어하기':'새 이야기로');
  edition.type='button';
  edition.addEventListener('click',()=>api.switchEdition());
  $('.title-row').append(edition);
  if(api.short){
    $('.title-hook').innerHTML='터널에 물이 차오른다.<br>한겨울이 되어 친구 셋과 함께 탈출하라.';
    $('.btn-start b').textContent='1부 · 터널 탈출';
    // 위험과 행동은 넓게, 조작과 위치는 같은 줄에 둔다. 미니맵은 이 카드의 실제 크기를 읽는다.
    const style=el('style');
    style.textContent=`
      #ui .knock-caption{position:absolute;bottom:29%;left:50%;transform:translateX(-50%);z-index:8;
        display:flex;align-items:center;gap:1em;font-size:clamp(13px,1.3vw,18px);font-weight:600;color:#b8e5e4;
        white-space:nowrap;pointer-events:none;text-shadow:0 1px 5px #000;
        padding:.45em 1.4em;background:linear-gradient(90deg,transparent,#071826de 14%,#071826de 86%,transparent)}
      #ui .knock-caption b{display:inline-block;min-width:5.4em;letter-spacing:.14em;color:#fff5d8;font-size:1.22em}
      #ui:not([data-mode=play]) .knock-caption,#ui.is-paused .knock-caption{display:none}
      #ui .action-cue{--cue:#9ff5dd;position:absolute;z-index:5;left:50%;top:62%;transform:translateX(-50%);
        display:flex;align-items:center;justify-content:center;gap:.75em;padding:.56em 1em;max-width:94vw;
        overflow:hidden;white-space:nowrap;font-size:clamp(14px,1.35vw,19px);line-height:1.3;pointer-events:none;
        border-radius:12px;color:#fff9ed;background:#091a29f5;border:1px solid #bbddeb69;box-shadow:0 4px 15px #030e1c77}
      #ui:not([data-mode=play]) .action-cue,#ui:is(.is-paused,.is-vn,.is-ride,.is-battle) .action-cue,
      #ui:has(.modal:not([hidden])) .action-cue{display:none}
      #ui .action-cue[data-tone=ready]{background:#0c3834f5;border-color:#8df4db}
      #ui .action-cue[data-tone=wait]{--cue:#ffda8b}
      #ui .action-cue[data-tone=urgent]{--cue:#ffad91;background:#431e1af5;border-color:#ff997d}
      #ui .cue-quantity{min-width:3.2em;text-align:center;font-weight:800;font-variant-numeric:tabular-nums;color:var(--cue)}
      #ui .cue-key{display:grid;place-items:center;min-width:1.6em;background:var(--cue);border-radius:5px;
        color:#102938;font-size:.89em;font-weight:850;padding:.16em .34em}
      #ui .cue-key:empty{display:none}
      #ui .cue-beats{display:flex;align-items:center;gap:.25em}
      #ui .cue-beats i{width:.85em;height:.85em;border-radius:50%;border:2px solid #c6d4d8a1}
      #ui .cue-beats i:nth-child(2)::after{content:"";display:block;width:.87em;margin:.25em 0 0 1.03em;border-top:1px dashed #c6d4d8bf}
      #ui .cue-beats i:last-child{margin-left:1.25em}
      #ui .cue-beats .filled{background:#95f5dc;border-color:#95f5dc;box-shadow:0 0 8px #91f9dd66}
      #ui .cue-track{position:absolute;inset:auto 0 0;height:4px;background:#8095a34d}
      #ui .cue-track i{display:block;height:100%;background:var(--cue);transform-origin:left}
      #ui .action-cue[data-kind=tug] .cue-track{height:6px}
      #ui .action-cue[data-kind=tug] .cue-track:after{content:"";position:absolute;left:52%;bottom:0;height:9px;border-left:2px solid white;box-shadow:-1px 0 #192331}
      #ui.cue-wait:not(.is-battle) .walk-to.arrived{color:#ffdf99;background:#292319f2;border-color:#f6cf8677}
      #ui.cue-wait:not(.is-battle) .walk-to.arrived kbd{display:none}
      @media(max-width:600px),(max-height:530px){
        #ui .action-cue{top:60%;gap:.6em;font-size:13px;padding:.48em .8em;border-radius:9px}
      }
      @media(orientation:landscape) and (max-height:450px){
        #ui.cue-active:not(.is-battle) .walk-to{bottom:calc(28px + var(--sb));max-width:48vw}
      }
      #ui .quest.focused.four {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 8px;align-items:center}
      #ui .quest.focused.four .q-head{display:contents}
      #ui .quest.focused.four .q-chip{grid-area:1 / 1 / 2 / -1;display:block;line-height:1.4;text-wrap:pretty}
      #ui .quest.focused.four .q-chip svg,#ui .quest.focused.four .q-bulbs{display:none}
      #ui .quest.focused.four .q-title{grid-area:2 / 1 / 3 / -1;margin:0!important;line-height:1.3}
      #ui .quest.focused.four .q-text{grid-area:3 / 1;margin:0!important}
      #ui .quest.focused.four .q-prog{grid-area:3 / 2;font-size:12px;max-width:118px;font-weight:600}
      #ui .quest.focused.four .q-hint{grid-area:4 / 1 / 5 / -1;margin:0;line-height:1.25}
      #ui .door-witness:not([hidden]){position:absolute;left:50%;top:65%;transform:translate(-50%,-50%);display:flex;gap:clamp(10px,7vw,74px);z-index:7;pointer-events:auto}
      #ui .door-witness button{font-size:clamp(12px,2.7vw,15px);font-weight:750;white-space:nowrap;min-height:44px;padding:7px 14px;color:#fff;border:1px solid #8fcedd;background:#11293df5;border-radius:9px;touch-action:manipulation}
      #ui .door-witness button[aria-pressed=true]{background:#143b37;border-color:#a6ffdd;color:#a6ffdd}
      #ui:not([data-mode=play]) .door-witness,#ui.is-paused .door-witness,#ui:has(.modal:not([hidden])) .door-witness{display:none}
      #ui.is-touch .quest.focused.four .q-hint{display:none}
      @media(max-width:520px){
        #ui .quest.focused.four{gap:4px 5px;width:calc(60vw - 6px);padding:8px 9px}
        #ui .quest.focused.four .q-prog{max-width:24vw;font-size:11px}
      }`;
    root.append(style);
    $('.title [data-act=notes]').hidden=true;
  }
  $('.btn-start').addEventListener('click', () => { blur(); api.start(); }); const contEl = $('.btn-cont'); contEl.addEventListener('click', () => { blur(); api.start({ cont: true }); });
  $('.btn-battle').addEventListener('click',()=>{blur();api.startBattle();});
  let fieldButton,continueField;
  if(api.short&&api.startFields){
    fieldButton=el('button','btn-field');fieldButton.type='button';
    fieldButton.append(el('b',null,'2부 · 지상 생존'),el('span',null,'14일 생존'));
    $('.btn-battle').before(fieldButton);
    continueField=el('button','btn-main','2부로 이어서 · 지상 생존');continueField.type='button';continueField.hidden=true;
    $('.res-btns').prepend(continueField);
    for(const button of [fieldButton,continueField])button.addEventListener('click',()=>{blur();api.startFields();});
  }
  function showTitle(o) {
    o = o || {}; closeAll(); setMode('title'); show(titleEl, true); show(resEl, false); show(pauseEl, false); fade(0, 0);
    const total = o.total != null ? o.total : allNotes().length, found = o.found != null ? o.found : (api.found ? api.found.size : 0);
    for (const c of $$('.notes-count')) c.textContent = `${found}/${total}`;
    refreshSettings(); const sv = api.saved; show(contEl, !!sv); if (sv) contEl.querySelector('span').textContent = sv.title;
    if(fieldButton)fieldButton.querySelector('span').textContent=api.fieldLabel;
    show(edition,api.short?!!api.legacySaved:!!api.switchEdition);
    if(api.short&&api.legacySaved)edition.title=api.legacySaved.title||'이전 장편 이어하기';
    try { (sv?contEl:$('.btn-start')).focus({ preventScroll: true }); } catch { }
  }

  // ── 과학 노트 / 조작법 ──
  const notesEl = $('.m-notes'), helpEl = $('.m-help');
  const classTab=el('button',null,'우리 반');classTab.type='button';
  notesEl.querySelector('.nt-tabs').append(classTab);
  const noteTabs=[...notesEl.querySelectorAll('.nt-tabs button')];
  let page=0;
  noteTabs.forEach((b,i)=>b.addEventListener('click',()=>{page=i;notes(true);}));
  function notes(v) {
    if(shortStory()&&v!==false)return;
    const opening=notesEl.hidden,open = v == null ? opening : !!v; ui.notesOpen = open;
    if (open) {
      const list = allNotes(), found = api.found || new Set(), box = $('.notes-list'); box.replaceChildren(); let n = 0;
      const seen=new Set(api.store.get('echoLog',[]));
      box.tabIndex=0;
      box.classList.toggle('classbook',page===4);
      noteTabs[1].textContent='잔향 '+seen.size+'/'+RELAYS.length;
      noteTabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===page));
      if(page===0)for (const nt of list) {
        const has = found.has(nt.id), a = el('article', 'nt' + (has ? ' has' : ''));
        if (has) { n++; a.append(el('h3', null, nt.t)); if (nt.eq) a.append(el('code', 'eq', nt.eq)); if (nt.x) a.append(el('p', null, nt.x)); }
        else { a.append(el('h3', null, '아직 모르는 원리')); if (nt.hint) a.append(el('p', 'nt-hint', nt.hint)); }
        box.append(a);
      }
      else if(page===4)renderClassbook(box,found,seen,el);
      else {
        const intro=[
          '', '1부에서 들을 수 있는 아홉 묶음의 가상 교신이야. 본편으로 돌아가기를 눌러 건너뛸 수 있어. 답장을 받으면 여기서 다시 읽을 수 있어.',
          '배틀로얄 대기실에서 한 가지를 골라. 경기 중엔 스페이스나 능력 버튼으로 써. 재사용 시간은 초 단위야.',
          '배틀로얄 중에 벌어지는 사건과 게임 속 회피 규칙이야. 실제 재난에서는 현장 안내를 따라 줘.'
        ];
        box.append(el('p','nt-info',intro[page]));
        for(const r of RELAYS){
          const found=seen.has(r.id),p=STONES[r.power],h=G.SITS[r.id],a=el('article','nt'+(page===1&&!found?'':' has'));
          const code=String(r.index+1).padStart(2,'0');
          if(page===1){
            a.append(el('h3',null,code+'　'+CLASS[r.who]+' · '+r.title));
            if(found)a.append(el('p',null,r.call),el('p','nt-reply','“'+r.reply+'”'));
            else a.append(el('p','nt-hint','미수신 · 잔향 '+(1+Math.floor(r.index/6))+'번째 묶음'));
          }else if(page===2){
            a.append(el('h3',null,code+'　'+p.name),el('small','nt-reply',p.group+' · 재사용 '+p.cd+'초'),el('p',null,p.desc));
          }else a.append(el('h3',null,code+'　'+h.name),el('p',null,h.text));
          box.append(a);
        }
      }
      notesEl.querySelector('.notes-count').textContent = page===0?n+'/'+list.length:page===1?'':page===4?CLASS.length+'명':RELAYS.length+'종';box.scrollTop=0;
    }
    show(notesEl, open); if (open) show(helpEl, false);
    if(open&&opening)noteTabs[page].focus({preventScroll:true});
  }
  function help(v) {
    const open = v == null ? helpEl.hidden : !!v;
    if (open) {
      const box = $('.help-list'); box.replaceChildren();
      const sect = (name, rows) => { box.append(el('h3', null, name)); const dl = el('dl', 'keys'); for (const [k, t] of rows) { const dt = el('dt'); dt.append(el('kbd', 'key', k)); dl.append(dt, el('dd', null, t)); } box.append(dl); };
      const keyboard=shortStory()?escapeKeys:KEYS,touch=shortStory()?escapeTouch:TOUCHES;
      if (touchOn) { sect('터치', touch); sect('키보드와 마우스', keyboard); } else { sect('키보드와 마우스', keyboard); sect('터치', touch); }
      box.append(el('p','help-tip',api.mode==='battle'?'클릭 또는 Q로 공격해. F나 E로 보급함을 열거나 여진석을 바꿔. 스페이스로 초능력을 쓰고, 물건은 숫자 키로 사용해. 방장이 나가면 경기가 끝나.':shortStory()?'낮은 곳은 앉아서 살펴봐. 거즈나 손을 좌우로 옮긴 뒤 '+(touchOn?'확인을 눌러.':'E를 눌러.'):'G를 누르면 목적지까지 걸어가. 이동 키로 멈추고 H로 힌트를 받아. 이야기 도중 여진석에 깃든 54개의 잔향을 선택해서 들을 수 있어.'));
    }
    show(helpEl, open); if (open) show(notesEl, false), ui.notesOpen = false;
  }
  notesEl.querySelector('.x').addEventListener('click', () => notes(false)); helpEl.querySelector('.x').addEventListener('click', () => help(false));
  for (const md of [notesEl, helpEl]) md.addEventListener('click', e => { if (e.target === md) { notes(false); help(false); } });
  root.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'notes') notes(true); else if (a === 'help') help(true);
    else if (a === 'resume') { blur(); api.resume(); } else if (a === 'restart') { blur(); api.restart(); } else if (a === 'title') { blur(); api.toTitle(); }
  });

  // ── 대사창 ──
  const dlg = $('.dlg'), dlgNext = $('.dlg-next'), dlgName = $('.dlg-name'), dlgWho = $('.dlg-who'), dlgMood = $('.dlg-mood'), dlgTyped = $('.dlg-typed'), dlgGhost = $('.dlg-ghost');
  const tTyped = document.createTextNode(''), tGhost = document.createTextNode(''); dlgTyped.append(tTyped); dlgGhost.append(tGhost);
  const ln = { open: false, who: null, text: '', n: 0, wait: true, bark: false, done: true, acc: 0, last: 0, hold: 0, raf: 0 };
  const CPS = 45, PAUSE = { '.': .16, ',': .09, '?': .18, '!': .16, '…': .2, '~': .08 };
  function line(who, text, opts) {
    if (text == null || text === '') { closeLine(); return; }
    opts = opts || {}; text = String(text); who = who == null || who === '' ? null : String(who);
    if (ln.open && ln.who === who && ln.text === text) return;
    if (hintEl && opts.wait !== false) hint(0, 0, '');
    ln.open = true; ln.who = who; ln.text = text; ln.wait = opts.wait !== false; ln.bark = opts.wait === false; ln.n = 0; ln.acc = 0; ln.hold = 0; ln.done = false; ui.lineDone = false;
    const kind = who == null ? 'narr' : SPEAKER[who] || 'other';
    dlg.className = 'dlg k-' + kind + (ln.bark ? ' bark' : '') + (ln.wait ? ' wait' : '');
    if(opts.joinPhoto)dlg.classList.add('join-photo');
    dlg.style.setProperty('--sp', opts.color || '');
    if (!opts.color) dlg.style.removeProperty('--sp');
    show(dlgName, who != null); dlgWho.textContent = who || '';
    const mood = opts.mood && MOOD[opts.mood] ? opts.mood : null; dlgMood.innerHTML = mood ? MOOD[mood] : ''; dlgMood.className = 'dlg-mood' + (mood ? ' m-' + mood : '');
    tTyped.data = ''; tGhost.data = text; show(dlg, true);
    if (!RM.matches) { dlg.classList.remove('in'); void dlg.offsetWidth; dlg.classList.add('in'); }
    syncVN();
    if (RM.matches) { finishLine(); if (ln.bark) startTick(); } else startTick();
  }
  function startTick() { if (!ln.raf) { ln.last = performance.now(); ln.raf = requestAnimationFrame(typeTick); } }
  function typeTick(now) {
    ln.raf = 0; if (!ln.open || disposed) return; const dt = Math.min(.1, (now - ln.last) / 1000); ln.last = now;
    if (!ln.done) {
      ln.acc += dt; const t = ln.text; let n = ln.n;
      for (; ;) { const cost = 1 / CPS + (n > 0 ? PAUSE[t[n - 1]] || 0 : 0); if (n >= t.length || ln.acc < cost) break; ln.acc -= cost; n++; }
      if (n !== ln.n) { ln.n = n; tTyped.data = t.slice(0, n); tGhost.data = t.slice(n); }
      if (n >= t.length) finishLine();
    } else if (ln.bark) { ln.hold += dt; if (ln.hold > 2.4 + ln.text.length * .07) { closeLine(); return; } }
    if (!ln.done || ln.bark) ln.raf = requestAnimationFrame(typeTick);
  }
  function finishLine() { if (!ln.open) return; ln.n = ln.text.length; tTyped.data = ln.text; tGhost.data = ''; ln.done = true; ui.lineDone = true; dlg.classList.add('done'); }
  function closeLine() { if (ln.raf) { cancelAnimationFrame(ln.raf); ln.raf = 0; } if (!ln.open) { ui.lineDone = true; return; } ln.open = false; ln.done = true; ln.who = null; ln.text = ''; ui.lineDone = true; show(dlg, false); syncVN(); }
  // 터치: 대사창(또는 화면)을 누르면 넘긴다. 마우스 클릭은 main 이 받는다.
  const tapNext = e => { if (!ln.open || ln.bark || ch.open) return; e.preventDefault(); input.next = true; };
  dlg.addEventListener('pointerdown', tapNext);

  // ── 선택지 ──
  const chEl = $('.choice'), chList = $('.ch-list'), chQ = $('.ch-q'), chWho = $('.ch-who'), chIc = $('.ch-ic');
  const ch = { open: false, cb: null, n: 0, t0: 0, hideT: 0 };
  function choice(prompt, options, cb, opts) {
    opts = opts || {}; options = Array.isArray(options) ? options.slice(0, 4) : [];
    if (ch.hideT) { cancel(ch.hideT); ch.hideT = 0; }
    const kind = opts.kind === 'science' ? 'science' : 'talk';
    ch.open = true; ch.cb = cb; ch.n = options.length; ch.t0 = performance.now(); ui.choiceOpen = ui.quizOpen = true;
    chEl.className = 'choice k-' + kind + (options.length > 2 ? ' many' : ''); chIc.innerHTML = kind === 'science' ? IC.flask : IC.bubble;
    chWho.textContent = opts.who || ''; show(chWho, !!opts.who); chQ.textContent = prompt || ''; show(chEl.querySelector('.ch-prompt'), !!prompt);
    chList.replaceChildren();
    options.forEach((o, i) => {
      const b = el('button', 'ch-btn'); b.type = 'button'; b.style.setProperty('--i', i); b.append(el('kbd', null, String(i + 1)), el('span', null, String(o)));
      b.addEventListener('click', () => pick(i)); chList.append(b);
    });
    show(chEl, true); syncVN();
  }
  function pick(i) {
    if (!ch.open || !(i >= 0 && i < ch.n) || performance.now() - ch.t0 < 220) return false;
    const cb = ch.cb, b = chList.children[i]; ch.open = false; ch.cb = null; ui.choiceOpen = ui.quizOpen = false;
    if (b) b.classList.add('picked'); chEl.classList.add('out'); ch.hideT = later(() => { ch.hideT = 0; show(chEl, false); }, RM.matches ? 0 : 240); blur(); syncVN();
    try { if (typeof cb === 'function') cb(i); else if (api.answer) api.answer(i); } catch (e) { console.error('[ui.choice]', e); }
    return true;
  }
  function closeChoice() { if (ch.hideT) { cancel(ch.hideT); ch.hideT = 0; } if (ch.open) { ch.open = false; ch.cb = null; } ui.choiceOpen = ui.quizOpen = false; if (!chEl.classList.contains('out')) show(chEl, false); else ch.hideT = later(() => { ch.hideT = 0; show(chEl, false); }, 200); syncVN(); }

  let vnOn = false, storyTalk = false;
  function syncVN() { const v = (ln.open && !ln.bark) || ch.open || storyTalk; if (v !== vnOn) { vnOn = v; cls(root, 'is-vn', v); } cls(root, 'is-line', ln.open); cls(root, 'is-bark', ln.open && ln.bark); }

  // 키: 선택지가 떠 있으면 1~4 는 여기서 받는다(다른 곳으로 흘리지 않는다). 노트/조작법이 떠 있으면 Esc 로 닫는다.
  function onKey(e) {
    if(root.hidden||document.getElementById('lobby')?.open)return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
    if (k === 'Escape' && (!notesEl.hidden || !helpEl.hidden)) { notes(false); help(false); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if(!notesEl.hidden){
      // 노트 안에서는 버튼·스크롤의 기본 동작만 유지한다. N으로 닫기는 메인 루프에서 처리한다.
      if(k!=='KeyN'||e.repeat)e.stopImmediatePropagation();
      if(k==='Tab'){
        const first=notesEl.querySelector('.x'), buttons=notesEl.querySelectorAll('button,[tabindex="0"]');
        const last=buttons[buttons.length-1];
        if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault();}
        else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault();}
      }
      return;
    }
    if(!helpEl.hidden)return;
    if (ch.open && pauseEl.hidden && /^(Digit|Numpad)[1-4]$/.test(k)) { const i = +k[k.length - 1] - 1; if (i < ch.n) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) pick(i); } }
  }
  addEventListener('keydown', onKey, true);

  // ── 알림: 토스트, 힌트 ──
  const notices = $('.notices');
  function dropNotice(n) { if (!n.isConnected || n.dataset.out) return; n.dataset.out = 1; n.classList.add('out'); later(() => n.remove(), RM.matches ? 0 : 260); }
  function toast(title, text, seconds, kind) {
    if (title == null && text == null) return; title = title == null ? '' : String(title); text = text == null ? '' : String(text);
    for (const o of notices.children) if (o.dataset.key === title + '|' + text && !o.dataset.out) return; // 같은 알림이 겹치지 않게
    const live = notices.querySelectorAll('.toast:not(.out)'); if (live.length >= 3) dropNotice(live[0]);
    const note = kind === 'item' ? null : allNotes().find(n => n.t === text) || (/노트/.test(title) ? allNotes().find(n => text && n.t.includes(text)) : null);
    const t = el('div', 'toast' + (note ? ' t-note' : kind ? ' t-' + kind : '')); t.dataset.key = title + '|' + text;
    if (note) { const ic = el('span', 't-ic'); ic.innerHTML = IC.note; const b = el('div', 't-b'); b.append(el('span', 't-k', title || '과학 노트에 적었다.'), el('b', 't-t', note.t)); if (note.eq) b.append(el('code', 'eq', note.eq)); t.append(ic, b); }
    else { const b = el('div', 't-b'); if (title) b.append(el('b', 't-t', title)); if (text) b.append(el('span', 't-s', text)); t.append(b); }
    notices.append(t); later(() => dropNotice(t), Math.max(1.2, +seconds || (note ? 4.6 : 3.4)) * 1000); return t;
  }
  function itemToast(sym, name, col) {
    const live = notices.querySelectorAll('.toast.t-item:not(.out)'); if (live.length >= 2) dropNotice(live[0]);
    const t = el('div', 'toast t-item'), s = el('span', 't-sym', sym); if (col) s.style.setProperty('--c', col); t.append(s, el('b', 't-t', name), el('span', 't-s', '챙겼다')); notices.append(t); later(() => dropNotice(t), 2400);
  }
  let hintEl = null, hintT = 0;
  function hint(n, max, text) {
    if (hintEl) { hintEl.remove(); hintEl = null; } if (hintT) { cancel(hintT); hintT = 0; } if (text == null || text === '') return;
    const h = el('div', 'hintcard'); const hd = el('div', 'hint-h'); hd.innerHTML = IC.bulb; hd.append(el('b', null, '리안의 힌트'), el('span', 'hint-n', max ? `${n}/${max}` : String(n || '')));
    h.append(el('i', 'tape'), hd, el('p', null, String(text))); notices.prepend(h); hintEl = h; hintT = later(() => { hintT = 0; if (hintEl === h) hintEl = null; dropNotice(h); }, 8000);
  }
  // 예전 대본의 이벤트도 받을 수 있게 호출부만 남긴다.
  function affection() {}

  // ── 장 제목, 암전 ──
  const chapEl = $('.chapter'), fadeEl = $('.fade'); let chapT = 0, chapT2 = 0;
  function chapter(title, sub, seconds) {
    if (chapT) cancel(chapT); if (chapT2) cancel(chapT2); chapT = chapT2 = 0;
    if (title == null) { show(chapEl, false); return; }
    $('.chap-t').textContent = title; $('.chap-s').textContent = sub || ''; show($('.chap-s'), !!sub);
    chapEl.classList.remove('out'); show(chapEl, true); void chapEl.offsetWidth; chapEl.classList.add('on');
    chapT = later(() => { chapT = 0; chapEl.classList.add('out'); chapEl.classList.remove('on'); chapT2 = later(() => { chapT2 = 0; show(chapEl, false); chapEl.classList.remove('out'); }, RM.matches ? 0 : 900); }, Math.max(.8, +seconds || 3) * 1000);
  }
  function fade(alpha, seconds) { alpha = clamp(+alpha || 0, 0, 1); seconds = Math.max(0, +seconds || 0); fadeEl.style.transition = seconds > 0 ? `opacity ${seconds}s linear` : 'none'; if (seconds > 0) void fadeEl.offsetWidth; fadeEl.style.opacity = alpha; cls(fadeEl, 'on', alpha > 0); }

  // ── 멈춤 ──
  const pauseEl = $('.pause');
  function setPaused(v) { v = !!v;
    const net=api.mode==='battle';
    show(pauseEl.querySelector('[data-act=notes]'),!shortStory());
    pauseEl.querySelector('.card-t').textContent=net?'경기 중':'잠깐 멈춤';
    pauseEl.querySelector('.card-s').textContent=net?(api.sim.seatOrder[0]===0?'경기는 계속돼. 방장이 나가면 방이 닫혀.':'경기는 계속돼. 지금 나가면 탈락 처리돼.'):shortStory()?'멈춘 동안에는 물이 차오르지 않습니다.':'숨 고르고 가자. 리안도 기다려 준다.';
    show(pauseEl.querySelector('[data-act=restart]'),!net);
    pauseEl.querySelector('[data-act=title]').textContent=net?'방 나가기':'처음으로'; show(pauseEl, v); cls(root, 'is-paused', v); if (v) { refreshSettings(); resetTouch(); try { pauseEl.querySelector('[data-act=resume]').focus({ preventScroll: true }); } catch { } } else { notes(false); help(false); blur(); } }

  // ── 결과 ──
  const resEl = $('.result');
  const fmtTime = s => { s = Math.max(0, Math.round(+s || 0)); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };
  function result(d) {
    d = d || {}; closeAll(); setMode('result'); show(titleEl, false); show(pauseEl, false);
    resEl.querySelector('[data-act=restart]').textContent=api.mode==='battle'?'새 방으로':'다시 하기';
    cls(root,'is-paused',false);
    $('.res-title').textContent = d.title || '끝'; $('.res-kick').textContent = d.kick || '1부. 터널 · 끝';
    const lines = Array.isArray(d.lines) ? d.lines : d.text ? String(d.text).split('\n') : [], lb = $('.res-lines'); lb.replaceChildren();
    lines.forEach((s, i) => { const p = el('p', null, s); p.style.setProperty('--i', i); lb.append(p); });
    const st = $('.res-stats'); st.replaceChildren(); let k = lines.length;
    show(st,!d.four);show(resEl.querySelector('[data-act=restart]'),!d.four);
    const home=resEl.querySelector('[data-act=title]');
    if(continueField)show(continueField,!!d.four);
    home.className=d.four&&!continueField?'btn-main':'btn-sub';
    home.textContent=d.four?'처음 화면으로':'처음으로';
    if(d.four){
      if(d.escape?.version===1)api.store.set('escapeTrail',d.escape);
      api.store.set('four',null);
      $('.res-kick').textContent='1부 끝 · 터널 탈출';
      show($('.res-next'),false);
      $('.res-btns').style.setProperty('--i',k);
      show(resEl,true);resEl.classList.add('in');return;
    }
    const stat = (name, val, extra) => { const w = el('div', 'stat'); w.style.setProperty('--i', k++); const dd = el('dd'); if (extra) dd.append(extra); dd.append(typeof val === 'string' ? document.createTextNode(val) : val); w.append(el('dt', null, name), dd); st.append(w); };
    const frac = (a, b) => { const s = el('span', 'frac'); s.append(el('b', null, String(a)), el('small', null, ' / ' + b)); return s; };
    for (const [n, v] of d.stats || []) if(api.mode==='battle'||!/호감|♥|하트/.test(n)) stat(n, String(v));
    if (d.saved != null) stat('구한 친구', frac(d.saved, d.total != null ? d.total : d.saved));
    if (d.notes != null) stat('찾은 과학 노트', frac(d.notes, d.noteTotal != null ? d.noteTotal : allNotes().length));
    if (d.time != null) stat('걸린 시간', fmtTime(d.time));
    if (d.hints != null) stat('쓴 힌트', `${d.hints}번`);
    const nx = $('.res-next'); show(nx, !!d.next); if (d.next) { nx.replaceChildren(el('small', null, '다음 이야기'), el('b', null, d.next)); nx.style.setProperty('--i', k++); }
    $('.res-btns').style.setProperty('--i', k);
    show(resEl, true); resEl.classList.remove('in'); void resEl.offsetWidth; resEl.classList.add('in');
  }

  // ── HUD ──
  const qEl = $('.quest'), qTitle = $('.q-title'), qText = $('.q-text'), qSteps = $('.q-steps'), qProg = $('.q-prog'), qHint = $('.q-hint'), qHintT = $('.q-hint-t'), qBulbs = $('.q-bulbs');
  const palSt = $('.pal-st'), palHearts = $('.pal .hearts'), palPow = $('.pal-pow'), palBar = $('.pal-pow-bar'), palEl = $('.pal'), tbPal = $('.tb-pal');
  const hpBar = $('.bar-hp'), hpFill = $('.bar-hp i'), hpN = $('.bar-hp .bar-n'), airBar = $('.bar-air'), airFill = $('.bar-air i'), airN = $('.bar-air .bar-n'), timerEl = $('.timer'), timerN = $('.timer-n');
  const slotEls = [...$$('.slot:not(.stone)')].map(b => ({ b, sym: b.querySelector('.s-sym'), name: b.querySelector('.s-name'), n: b.querySelector('.s-n'), id: undefined, cnt: -1 }));
  const stoneEl = $('.slot.stone'), stSym = stoneEl.querySelector('.s-sym'), stName = stoneEl.querySelector('.s-name'), stCd = stoneEl.querySelector('.st-cd'), bagEl = $('.bag');
  const promptEl = $('.prompt'), promptKey = promptEl.querySelector('kbd'), promptT = $('.prompt-t'), hotEl = $('.hot'), hotLabel = $('.hot-label'), tbAct = $('.tb-act');
  const fxHurt = $('.fx-hurt'), fxWhite = $('.fx-white'), fxFrost = $('.fx-frost'), fxBurn = $('.fx-burn'), fxGasp = $('.fx-gasp'), fxZap = $('.fx-zap');
  const C = {}; // 마지막으로 그린 값 (바뀔 때만 DOM 을 건드린다)
  const steps = []; let stepSig = null, affShown = -1, bagSig = '';
  const setOp = (e, key, v) => { v = Math.round(clamp(v, 0, 1) * 25) / 25; if (C[key] !== v) { C[key] = v; e.style.opacity = v; } };
  const setTxt = (e, key, v) => { if (C[key] !== v) { C[key] = v; e.textContent = v; } };

  function setHearts(box, aff) { const k = box.children; for (let i = 0; i < k.length; i++) { const f = clamp((aff - i * 20) / 20, 0, 1); k[i].lastElementChild.style.width = Math.round(f * 100) + '%'; k[i].classList.toggle('full', f >= 1); } }
  function palAff(v, pop) { v = Math.round(clamp(+v || 0, 0, 100)); if (v === affShown) return; affShown = v; setHearts(palHearts, v); palEl.querySelector('.pal-aff').setAttribute('aria-label', `체력 ${v}`); if (pop && !RM.matches) { palEl.classList.remove('pop'); void palEl.offsetWidth; palEl.classList.add('pop'); } }

  const stripEl = $('.strip'), spI = { safe: $('.sp-safe'), next: $('.sp-next'), vent: $('.sp-vent'), pal: $('.sp-pal'), me: $('.sp-me') }, feedEl = $('.feed'); let spLast = null;
  function updStrip(st) { const s = st && st.strip; show(stripEl, !!s); if (!s || s === spLast) return; spLast = s; const pc = v => (clamp(v, 0, 1) * 100).toFixed(1) + '%'; spI.safe.style.left = pc(s.L); spI.safe.style.width = pc(s.R - s.L); spI.next.style.left = pc(s.tL); spI.next.style.width = pc(s.tR - s.tL); spI.vent.style.left = pc(s.vent); spI.me.style.left = pc(s.me); spI.pal.style.left = pc(s.pal); show(spI.pal, s.pal >= 0); }
  function feed(text, mine) { const d = el('div', mine ? 'mine' : '', text); feedEl.append(d); while (feedEl.children.length > 4) feedEl.firstChild.remove(); later(() => d.remove(), 5200); }
  const qChip = $('.q-chip span'), palButtonText = $('.tb-pal span'),actButtonText=$('.tb-act span');
  qHint.setAttribute('role','button');
  qHint.setAttribute('aria-keyshortcuts','H');
  qHint.addEventListener('click',()=>{ if(!vnOn)input.hint=true; });
  const showWitness=witnessControls(root,input);
  function updQuest(st) {
    const nav = st?.nav;
    if(nav){
      if(!C.focused){
        C.focused=true; show(qEl,true); qEl.classList.add('focused'); qEl.classList.remove('new');
        show(qText,true);
      }
      const support=st.hot?.key==='R';
      const request=touchOn?'지원 버튼으로 리안에게 부탁하기':'R로 리안에게 도움 요청';
      setTxt(qChip,'questRole',st.four?(nav.reason||st.quest?.title||nav.place):support?'리안의 지원':'지금 할 일');
      setTxt(qProg,'destination',nav.place+'  ·  '+nav.range);
      setTxt(qTitle,'objective',nav.title);
      const waitHint=st.four&&nav.near&&(st.beats?.rest?(st.beats.assist?'조금 빨랐어. ‘마지막’이 뜨면 한 번 더!':'한 박자 쉬어'):'');
      setTxt(qText,'nextAction',waitHint||(support&&!st.four?(nav.near?request:touchOn?'목표에 도착하면 지원 누르기':'목표에 도착하면 R로 리안에게 부탁'):nav.help));
      cls(qEl,'arrived',!!nav.near);
      const available=st.hintMax|0;
      show(qHint,available>0);
      setTxt(qHintT,'hintAction',available&&st.hintN>=available?'힌트 다시 보기':st.hintN?'다음 힌트':'힌트 보기');
      return;
    }
    if(C.focused||qEl.classList.contains('focused')){
      qEl.classList.remove('focused','arrived'); C.focused=false;
      C.questRole=C.destination=C.objective=C.nextAction=C.hintAction=C.qt=C.qx=C.hm=C.hn=C.q=null; C.qcur=-2;
      qChip.textContent=root.classList.contains('is-battle')?'배틀로얄':'퀘스트';
    }
    const q = st && st.quest; if (!q) { if (C.q !== 0) { C.q = 0; show(qEl, false); stepSig = null; C.qt = C.qx = null; } return; }
    if (C.q !== 1) { C.q = 1; show(qEl, true); }
    if (C.qt !== q.title) { C.qt = q.title; qTitle.textContent = q.title || ''; if (!RM.matches) { qEl.classList.remove('new'); void qEl.offsetWidth; qEl.classList.add('new'); } }
    if (C.qx !== q.text) { C.qx = q.text; qText.textContent = q.text || ''; show(qText, !!q.text); }
    const ss = st.steps || []; let same = ss.length === steps.length;
    if (same) for (let i = 0; i < ss.length; i++) if (steps[i].text !== ss[i].text) { same = false; break; }
    if (!same) {
      steps.length = 0; qSteps.replaceChildren(); stepSig = q.title;
      for (const s of ss) { const li = el('li', s.done ? 'done' : ''), bx = el('i', 'cb'); bx.innerHTML = IC.tick; li.append(bx, el('span', null, s.text)); qSteps.append(li); steps.push({ text: s.text, done: !!s.done, li }); }
      C.qcur = -2;
    } else for (let i = 0; i < ss.length; i++) if (steps[i].done !== !!ss[i].done) { steps[i].done = !!ss[i].done; steps[i].li.className = steps[i].done ? 'done pop' : ''; C.qcur = -2; }
    if (C.qcur === -2) { let cur = -1, dn = 0; for (let i = 0; i < steps.length; i++) { if (steps[i].done) dn++; else if (cur < 0) cur = i; } C.qcur = cur; for (let i = 0; i < steps.length; i++) steps[i].li.classList.toggle('cur', i === cur); qProg.textContent = steps.length ? `${dn}/${steps.length}` : ''; }
    const hm = st.hintMax | 0, hn = st.hintN | 0;
    if (C.hn !== hn || C.hm !== hm) { C.hn = hn; C.hm = hm; show(qHint, hm > 0); qHintT.textContent = `힌트 (${hn}/${hm})`; let s = ''; for (let i = 0; i < Math.min(hm, 6); i++) s += `<i${i < hn ? ' class="used"' : ''}></i>`; qBulbs.innerHTML = s; }
  }
  function updPal(sim, me, st) {
    if(sim.story){
      // R은 부탁할 일이 있을 때만 보여 준다. 장비를 볼 때는 미세 조절 키로 바뀐다.
      const witness=st?.nav?.witness,fine=!!st?.instrument&&!witness;
      hatchAvailable=fine&&!!st?.nav?.hold;
      if(!hatchAvailable){input.holdCancel=input.hatchHeld=false;hatchFinger=null;}
      if(st?.four)setTxt(actButtonText,'actionButton',st.nav?.firstWindow?'비추기':st.nav?.useLabel|| (witness?witness.phase===2&&witness.side===0?'손잡기':'부르기':hatchAvailable?(st.nav.liftLabel||'밀기'):fine?'확인':'사용'));
      show(tbPal,fine||!!(st?.hot?.near&&st.hot.key==='R'));
      setTxt(palButtonText,'palButton',st?.nav?.liftLabel?'리안':fine?'미세 조절':'지원');
      return;
    }
    const pal = sim.ents[1]; if (!pal) return;
    palAff(st ? st.aff : 0, C.affInit === 1); C.affInit = 1;
    const d = Math.hypot(pal.x - me.x, pal.y - me.y), sp = Math.hypot(pal.vx || 0, pal.vy || 0);
    const s = st?.remote ? '후미 회선' : pal.alive === false ? '쓰러짐' : pal.down ? '주저앉음' : d < 4.5 ? '곁에 있음' : d < 14 ? (sp > .4 ? '따라오는 중' : '기다리는 중') : '멀리 있음';
    if (C.ps !== s) { C.ps = s; palSt.textContent = s; palSt.className = 'pal-st' + (d < 4.5 ? ' near' : d >= 14 ? ' far' : ''); }
    const has = !!st && (st.palReady || st.palCd>0);
    if (C.pp !== has) { C.pp = has; show(palPow, has);show(tbPal, has); }
    if (has) {
      const cd = clamp(+st.palCd || 0, 0, 1), ready = st.palReady != null ? !!st.palReady : cd <= 0;
      if (C.pr !== ready) { C.pr = ready; cls(palPow, 'ready', ready); cls(tbPal, 'ready', ready); cls(tbPal, 'cool', !ready); }
      const w = ready ? 100 : Math.round((1 - cd) * 50) * 2; if (C.pw !== w) { C.pw = w; palBar.style.transform = `scaleX(${w / 100})`; }
    }
  }
  function updVit(me, st) {
    const hp = Math.ceil(clamp(me.hp, 0, 100)); if (C.hp !== hp) { C.hp = hp; hpFill.style.transform = `scaleX(${hp / 100})`; hpN.textContent = hp; cls(hpBar, 'low', hp <= 30); }
    const air = st && st.air != null ? clamp(+st.air, 0, 1) : null, ap = air == null ? -1 : Math.round(air * 100);
    if (C.air !== ap) { C.air = ap; show(airBar, ap >= 0); if (ap >= 0) { airFill.style.transform = `scaleX(${ap / 100})`; airN.textContent = ap; cls(airBar, 'amber', ap <= 50 && ap > 25); cls(airBar, 'red', ap <= 25); } }
    const tm = st && st.timer != null ? Math.max(0, Math.ceil(+st.timer)) : -1;
    if (C.tm !== tm) { C.tm = tm; show(timerEl, tm >= 0); if (tm >= 0) { timerN.textContent = `${Math.floor(tm / 60)}:${String(tm % 60).padStart(2, '0')}`; cls(timerEl, 'red', tm <= 10); } }
  }
  function updSlots(me, st) {
    const inv = me.inv || [];
    for (let i = 0; i < slotEls.length; i++) {
      const s = slotEls[i], v = inv[i], id = v ? v.id : null, n = v ? v.n | 0 : 0;
      if (s.id !== id) { s.id = id; const it = id && ITEMS[id]; s.sym.textContent = it ? it.sym : ''; s.name.textContent = it ? it.name : ''; s.b.style.setProperty('--c', it ? it.col : 'transparent'); cls(s.b, 'has', !!it); s.b.setAttribute('aria-label', it ? `${i + 1}번 ${it.name}` : `${i + 1}번 빈칸`); if (it && !RM.matches && C.slotsInit) { s.b.classList.remove('got'); void s.b.offsetWidth; s.b.classList.add('got'); } }
      if (s.cnt !== n) { s.cnt = n; s.n.textContent = n > 1 ? '×' + n : ''; }
    }
    C.slotsInit = 1;
    const sid = me.stone || null; if (C.stone !== sid) { C.stone = sid; const s = sid && STONES[sid]; cls(stoneEl, 'has', !!s); stoneEl.style.setProperty('--c', s ? s.col : 'transparent'); const nm = s ? s.name : ''; const sp = nm.indexOf(' '); stSym.textContent = s ? (sp > 0 ? nm.slice(0, sp) : nm) : ''; stName.textContent = s && sp > 0 ? nm.slice(sp + 1) : ''; stoneEl.setAttribute('aria-label', s ? s.name : '능력 없음'); }
    const s = sid && STONES[sid], cd = s ? Math.round(clamp((me.scd || 0) / (s.cd || 1), 0, 1) * 40) / 40 : 0, act = !!(s && me.act > 0);
    if (C.scd !== cd) { C.scd = cd; stCd.style.setProperty('--cd', cd); cls(stoneEl, 'cool', cd > 0); cls(tbPow, 'cool', cd > 0 && !act); }
    if (C.sact !== act) { C.sact = act; cls(stoneEl, 'act', act); cls(tbPow, 'act', act); }
    const bag = (st && st.bag) || null; let sig = ''; if (bag) for (let i = 0; i < bag.length; i++) sig += bag[i].id + ',';
    if (sig !== bagSig) { bagSig = sig; bagEl.replaceChildren(); if (bag) for (const b of bag) { const c = el('span', 'chip'); if (b.sym) c.append(el('i', null, b.sym)); c.append(document.createTextNode(b.name || b.id)); bagEl.append(c); } }
  }
  let hurtA = 0, lastHp = -1;
  function updFeedback(dt, me) {
    if (lastHp < 0) lastHp = me.hp; const drop = lastHp - me.hp; lastHp = me.hp;
    if (drop > .4) hurtA = Math.min(1, hurtA + .35 + drop / 22); hurtA = Math.max(0, hurtA - dt * (RM.matches ? 3 : 1.5));
    setOp(fxHurt, 'fh', Math.max(hurtA, me.hp < 30 ? (30 - me.hp) / 30 * .55 : 0));
    setOp(fxWhite, 'fw', me.blind > 0 ? me.blind / 1.1 : 0); setOp(fxFrost, 'ff', me.root > 0 ? me.root / .45 : 0); setOp(fxBurn, 'fb', me.burn > 0 ? .55 + me.burn * .3 : 0);
    const g = !!me.gasp; if (C.gasp !== g) { C.gasp = g; cls(fxGasp, 'on', g); }
  }
  const scr = { x: 0, y: 0, z: 0 }, v3 = new THREE.Vector3();
  function updHot(ctx, st) {
    const hot = st?.nav?.witness||st?.nav?.showLight?null:st && st.hot, talk = vnOn, pr = !hot && ctx.prompt ? ctx.prompt : null;
    let ring = false;
    if (hot && !talk && ctx.toScreen(hot.x, hot.y, hot.z, scr)) {
      const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
      if (scr.x > -40 && scr.x < w + 40 && scr.y > -40 && scr.y < h + 40) { ring = true; const x = Math.round(scr.x), y = Math.round(scr.y); if (C.hx !== x || C.hy !== y) { C.hx = x; C.hy = y; hotEl.style.transform = `translate3d(${x}px,${y}px,0)`; } }
    }
    if (C.hr !== ring) { C.hr = ring; cls(hotEl, 'on', ring); }
    if (ring) { setTxt(hotLabel, 'hl', hot.label || ''); const nr = !!hot.near; if (C.hn2 !== nr) { C.hn2 = nr; cls(hotEl, 'near', nr); } }
    const near = !talk && ((hot && hot.near && !hot.guided) || pr), label = near ? (hot && hot.near ? hot.label : pr.text) || '' : '', key = near ? (hot && hot.near ? hot.key : pr.key) || 'F' : 'F';
    if (C.pn !== !!near) { C.pn = !!near; show(promptEl, !!near); }
    const waiting=st?.four&&(st.beats?.rest||st.tug&&(!st.tug.ready||!st.tug.fit));
    const action=!talk&&!waiting&&(st?.nav?.near||st?.nav?.firstWindow)?st.nav.key:'';
    cls(tbAct,'hot',!!near||action==='E');
    cls(tbPow,'hot',action==='Space');
    cls(tbPal,'hot',action==='R');
    if (near) { setTxt(promptT, 'pt', label); setTxt(promptKey, 'pk', key); }
  }
  // 3D 이름표: 가까운 순으로 10개까지. 시야 검사는 0.12초마다, 위치는 매 프레임(transform 만).
  const TAGN = 10, tagBox = $('.tags'), tags = [], tagId = new Int16Array(TAGN).fill(-1), candId = new Int16Array(TAGN), candD = new Float32Array(TAGN); let candN = 0, tagT = 0, tagsOn = false;
  for (let i = 0; i < TAGN; i++) { const t = el('div', 'tag'), s = el('span'); t.append(s); tagBox.append(t); tags.push({ el: t, name: s, x: -1, y: -1, op: -1, pal: false }); }
  function scanTags(sim, me) {
    candN = 0; const ents = sim.ents;
    for (let i = 1; i < ents.length; i++) {
      const e = ents[i]; if (!e || e.inactive || e.alive === false) continue; const d = Math.hypot(e.x - me.x, e.y - me.y); if (d > 10 || d < .05) continue; if (candN === TAGN && d >= candD[TAGN - 1]) continue; if (sim.los && !sim.los(me.x, me.y, e.x, e.y)) continue;
      let k = candN < TAGN ? candN++ : TAGN - 1; while (k > 0 && candD[k - 1] > d) { candD[k] = candD[k - 1]; candId[k] = candId[k - 1]; k--; } candD[k] = d; candId[k] = i;
    }
    for (let s = 0; s < TAGN; s++) { if (tagId[s] < 0) continue; let keep = false; for (let k = 0; k < candN; k++) if (candId[k] === tagId[s]) { keep = true; break; } if (!keep) { tagId[s] = -1; hideTag(tags[s]); } }
    for (let k = 0; k < candN; k++) { const id = candId[k]; let has = false, free = -1; for (let s = 0; s < TAGN; s++) { if (tagId[s] === id) { has = true; break; } if (tagId[s] < 0 && free < 0) free = s; } if (!has && free >= 0) { tagId[free] = id; const t = tags[free], pal = !sim.story && !sim.multiplayer && id === 1; t.name.textContent = ents[id].name || ''; if (t.pal !== pal) { t.pal = pal; t.el.className = pal ? 'tag pal' : 'tag'; } } }
  }
  function hideTag(t) { t.el.setAttribute("aria-hidden","true"); if (t.op !== 0) { t.op = 0; t.el.style.opacity = 0; } }
  function hideTags() { if (!tagsOn) return; tagsOn = false; for (let s = 0; s < TAGN; s++) { tagId[s] = -1; hideTag(tags[s]); } }
  function updTags(dt, ctx, sim, me) {
    if (ln.open || vnOn || ctx.paused || ctx.ride || ctx.story?.instrument || ctx.story?.hideNames) { hideTags(); tagT = 0; return; }
    tagsOn = true; tagT -= dt; if (tagT <= 0) { tagT = .12; scanTags(sim, me); }
    const placed=[];
    const chars = ctx.chars, w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, eng = api.engine;
    for (let s = 0; s < TAGN; s++) {
      const id = tagId[s]; if (id < 0) continue; tags[s].el.removeAttribute("aria-hidden"); const e = sim.ents[id], t = tags[s]; let ok = false;
      if(!e||e.inactive||!e.alive){hideTag(t);continue;}
      if (e && sim.story && !sim.multiplayer) {
        const dx=e.x-me.x,dy=e.y-me.y,d2=dx*dx+dy*dy;
        let blocked=false;
        for(let j=1;j<sim.ents.length;j++){
          const b=sim.ents[j];if(j===id||!b?.alive||b.inactive||b.pose==='sit'||b.pose==='crouch')continue;
          const bx=b.x-me.x,by=b.y-me.y,depth=bx*dx+by*dy;
          if(depth>0&&depth<d2-.12&&(dx*by-dy*bx)**2<d2*.14){blocked=true;break;}
        }
        if(blocked){hideTag(t);continue;}
      }
      if (e) { ok = chars && chars.headPos ? chars.headPos(id, v3) !== false : (v3.set(e.x, (eng && eng.heightAt ? eng.heightAt(e.x, e.y) : 0) + m(1.62), e.y), true); }
      if (ok && ctx.toScreen(v3.x, v3.y + m(.2), v3.z, scr) && scr.x > 45 && scr.x < w - 45 && scr.y > 36 && scr.y < h - 140) {
        const x = Math.round(scr.x), y = Math.round(scr.y), d = Math.hypot(e.x - me.x, e.y - me.y), op = Math.round(clamp((10 - d) / 3, 0, 1) * 10) / 10;
        if(placed.some(([px,py])=>Math.abs(x-px)<69&&Math.abs(y-py)<25)){hideTag(t);continue;}
        placed.push([x,y]);
        if (t.x !== x || t.y !== y) { t.x = x; t.y = y; t.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`; }
        if (t.op !== op) { t.op = op; t.el.style.opacity = op; }
      } else hideTag(t);
    }
  }

  const coach=$('.coach');
  let lastPanel='';
  function updateCoach(p) {
    const visible=p?.kind==='coach';
    show(coach,visible);
    if(!visible){lastPanel='';return;}
    const key=JSON.stringify(p);
    if(key===lastPanel)return;
    lastPanel=key;
    const mask=p.preview?p.plan:p.current, moved=(mask&1)+((mask>>1)&1);
    const middle=7+moved, tail=(p.seen?8:7)-moved;
    const gauge=(label,n,a,blind)=>{
      const node=el('div',n>a?'short':'');
      const need=n-a;
      node.append(el('small',null,label),el('b',null,n+(blind?' + ?':'')+'명'),el('span',null,'공급 '+a+' · '+(need>0?need+' 부족':need<0?-need+' 여유':'일치')));
      const rail=el('div','seats');
      for(let i=0;i<Math.max(n,a);i++)rail.append(el('i',i>=a?'empty':i>=n?'spare':''));
      node.append(rail);return node;
    };
    const rows=el('div','coupled');
    rows.append(gauge('중앙',middle,p.left+(p.extra===1?3:0),false),gauge('후미',tail,12-p.left+(p.extra===2?3:0),!p.seen));
    coach.replaceChildren(el('header',null,'05  /  '+(p.sent?'전환 완료':p.preview?'이동 예상':'현재 회선')+'　'+(p.extra===1?'L8 음성 보존':p.extra===2?'C5 영상 보존':p.seen?'촬영자 포함':'촬영자 미확인')),rows,
      el('footer',null,(mask&1?'준영 → 중앙':'준영 · 후미')+'　　 '+(mask&2?'가온 → 중앙':'가온 · 후미')));
  }
  function update(dt, ctx) {
    if (disposed || !ctx || !ctx.sim) return; const sim = ctx.sim, me = sim.me || ctx.me, st = ctx.story || null;
    if (mode !== 'play' || !me) { hideTags(); return; }
    if(dlgNext.hidden!==!!st?.waitNext)dlgNext.hidden=!!st?.waitNext;
    const talk = !!(st && st.talk); if (talk !== storyTalk) { storyTalk = talk; syncVN(); }
    const riding=sim.story&&!!ctx.ride;
    cls(root,'is-ride',riding);
    cls(root,'is-waking',sim.story&&!!ctx.glassesOffer);
    const knock=st?.knock;
    showWitness(!ctx.paused&&!talk&&!riding&&st?.nav?.witness);
    actionCue?.(shortStory()&&st?.four&&!riding&&!knock&&!talk&&!ctx.paused?st:null,touchOn);
    if(knock){
      setTxt(source,'knockSource',knock.source);
      setTxt(beat,'knockBeat',['','똑','똑똑','똑똑 … 똑'][knock.beat]);
      signal.hidden=false;
    }else if(!signal.hidden)signal.hidden=true;
    if(riding){hideTags();updateCoach(null);return;}
    updateCoach(st?.panel);
    updQuest(st); updPal(sim, me, st); updStrip(st); updVit(me, st); updSlots(me, st); updFeedback(dt, me); updHot(ctx, st); updTags(dt, ctx, sim, me);
  }
  function onEvent(ev, ctx) {
    if (!ev || mode !== 'play') return; const me = ctx && ctx.me;
    if(shortStory()&&['checkpoint','got','stone'].includes(ev.k))return;
    if (ev.k === 'zap') { if (me && Math.hypot(ev.x - me.x, ev.y - me.y) < 3.5) { fxZap.classList.remove('go'); void fxZap.offsetWidth; fxZap.classList.add('go'); } }
    else if (ev.k === 'got') { const it = ITEMS[ev.id]; if (it) itemToast(it.sym, it.name, it.col); }
    else if (ev.k === 'stone') { const s = STONES[ev.id]; if (s) toast('여진석: ' + s.name, s.desc, 4.5); }
    else if (ev.k === 'checkpoint' && !(ctx?.sim?.story&&(ev.id==='intro'||ctx.ride||ctx.glassesOffer))) toast('여기까지 저장했다', '', 2, 'save');
  }
  function startMatch(sm) {
    const bat = sm && !sm.story;
    actionCue?.(null);
    root.classList.remove('is-ride','is-waking');
    cls(root,'is-battle',bat);
    show($('.tb-pow'),!shortStory());
    show($('.inv'),!shortStory());
    show($('.vit'),!shortStory());
    cls(qEl,'four',shortStory());
    $('.q-chip span').textContent=bat?'배틀로얄':'퀘스트';
    $('.tb-pow span').textContent=bat?'능력':'5cm';
    actButtonText.textContent=bat?'휘두르기':shortStory()?'사용':'조사';
    palButtonText.textContent=bat?'리안':'지원';
    tbPal.classList.remove('hot','ready','cool');
    if(bat&&sm.duo){$('.tr').append(palEl);show(palEl,true);}
    else palEl.remove();
    feedEl.replaceChildren(); spLast = null;
    closeAll(); setMode('play'); show(titleEl, false); show(resEl, false); show(pauseEl, false); cls(root, 'is-paused', false); fade(0, 0); blur();
    notices.replaceChildren(); hintEl = null; for (const k in C) delete C[k]; for (const s of slotEls) { s.id = undefined; s.cnt = -1; } steps.length = 0; qSteps.replaceChildren(); bagSig = '\u0000'; affShown = -1; lastHp = -1; hurtA = 0; storyTalk = false; syncVN();
    for (const e of [fxHurt, fxWhite, fxFrost, fxBurn]) e.style.opacity = 0; cls(fxGasp, 'on', false); show(promptEl, false); show(qEl, false); hideTags(); resetTouch();
  }
  function closeAll() { hideTags();show(coach,false); closeLine(); closeChoice(); show(chEl, false); chapter(null); notes(false); help(false); }

  // ── 터치 조작 ──
  const touchEl = $('.touch'), zMove = $('.tz-move'), zLook = $('.tz-look'), stick = $('.stick'), knob = stick.firstElementChild, tbPow = $('.tb-pow');
  const mv = { id: -1, ox: 0, oy: 0 }, lk = { id: -1, x: 0, y: 0 }, SR = 54;
  function enableTouch() { if (touchOn) return; touchOn = true; root.classList.add('is-touch'); }
  let hatchFinger=null,hatchAvailable=false;
  function resetTouch() { hatchFinger=null;hatchAvailable=false;input.hatchHeld=input.atk=input.interact=input.pow=input.hint=input.pal=input.next=false;input.use=-1;mv.id = lk.id = -1; input.mx = input.my = 0; stick.classList.remove('on'); }
  const endMove = e => { if (e.pointerId !== mv.id) return; mv.id = -1; input.mx = input.my = 0; stick.classList.remove('on'); };
  zMove.addEventListener('pointerdown', e => { if (mv.id !== -1) return; mv.id = e.pointerId; mv.ox = e.clientX; mv.oy = e.clientY; try { zMove.setPointerCapture(e.pointerId); } catch { } stick.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; knob.style.transform = 'translate3d(0,0,0)'; stick.classList.add('on'); e.preventDefault(); });
  zMove.addEventListener('pointermove', e => { if (e.pointerId !== mv.id) return; let dx = e.clientX - mv.ox, dy = e.clientY - mv.oy; const l = Math.hypot(dx, dy); if (l > SR) { dx *= SR / l; dy *= SR / l; } const dead = l < 7; input.mx = dead ? 0 : dx / SR; input.my = dead ? 0 : dy / SR; knob.style.transform = `translate3d(${dx}px,${dy}px,0)`; });
  zMove.addEventListener('pointerup', endMove); zMove.addEventListener('pointercancel', endMove); zMove.addEventListener('lostpointercapture', endMove);
  const endLook = e => { if (e.pointerId === lk.id) lk.id = -1; };
  zLook.addEventListener('pointerdown', e => { if (lk.id !== -1) return; lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; try { zLook.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
  zLook.addEventListener('pointermove', e => { if (e.pointerId !== lk.id) return; input.lookX += e.clientX - lk.x; input.lookY += e.clientY - lk.y; lk.x = e.clientX; lk.y = e.clientY; });
  zLook.addEventListener('pointerup', endLook); zLook.addEventListener('pointercancel', endLook); zLook.addEventListener('lostpointercapture', endLook);
  const press = (b, f) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (mode !== 'play') return; f(); if (!RM.matches) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } });
  // 이동 스틱은 다른 손으로 계속 쓸 수 있다. 버튼에서 벗어나거나 터치가 취소돼도 누름을 해제한다.
  tbAct.addEventListener('pointerdown',e=>{
    if(mode!=='play'||api.mode==='battle'||!hatchAvailable||input.hatchHeld)return;
    hatchFinger=e.pointerId;input.hatchHeld=true;input.holdCancel=false;
    try{tbAct.setPointerCapture(e.pointerId);}catch{}
  });
  const endHatch=e=>{
    if(e.pointerId!==hatchFinger)return;
    input.hatchHeld=false;hatchFinger=null;
    if(e.type==='pointercancel'||e.type==='lostpointercapture')input.holdCancel=true;
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])tbAct.addEventListener(type,endHatch);
  press(tbAct, () => { if(api.mode==='battle')input.atk=true;else input.interact = true; }); press(tbPow, () => { input.pow = true; }); press(tbPal, () => { input.pal = true; }); press($('.tb-hint'), () => { input.hint = true; }); press($('.tb-pause'), () => { input.pause = true; });
  press(promptEl, () => { input.interact = true; }); press(stoneEl, () => { input.pow = true; });
  slotEls.forEach((s, i) => press(s.b, () => { if (s.id) input.use = i; }));
  const noCtx = e => { if (touchOn) e.preventDefault(); }; root.addEventListener('contextmenu', noCtx);
  const noZoom = e => e.preventDefault(); document.addEventListener('gesturestart', noZoom);
  const firstTouch = () => enableTouch();
  if (api.touch) enableTouch(); else addEventListener('touchstart', firstTouch, { once: true, passive: true });

  Object.assign(ui, {
    showTitle, startMatch, update, onEvent, line, skipLine: finishLine, choice, closeChoice, pick, quiz: (q, o, cb) => choice(q, o, cb, { kind: 'science' }), closeQuiz: closeChoice,
    feed, toast, narr: toast, hint, affection, chapter, fade, setPaused, result, notes, help,
    loading() { }, prompt() { }, hurt() { }, flashWhite() { },
    dispose() { disposed = true; actionCue?.(null); removeEventListener('keydown', onKey, true); removeEventListener('touchstart', firstTouch); document.removeEventListener('gesturestart', noZoom); if (ln.raf) cancelAnimationFrame(ln.raf); for (const id of timers) clearTimeout(id); timers.clear(); root.replaceChildren(); root.classList.remove('t30', 'is-touch', 'is-vn', 'is-line', 'is-bark', 'is-paused', 'is-waking', 'is-ride'); delete root.dataset.mode; },
  });
  setMode('boot'); refreshSettings();
  return ui;
}
