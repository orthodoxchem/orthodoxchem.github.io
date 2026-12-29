'use strict';
(() => {
  // ───────── 활성화 에너지 그래프 ─────────
  const figure = document.querySelector('#curve'), svg = figure.querySelector('svg');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let played = false, frame = 0;
  const make = (tag, attributes, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    svg.append(node);
    return node;
  };

  function draw() {
    cancelAnimationFrame(frame);
    const w = figure.clientWidth, height = figure.clientHeight, narrow = w <= 720;
    if (!w || !height) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${height}`);
    svg.replaceChildren();
    const center = narrow ? .5 : .66, width = narrow ? .115 : .085;
    const start = height * (narrow ? .7 : .77), end = height * (narrow ? .85 : .9);        // 아래로 갈수록 에너지가 낮고 안정하다
    const level = t => { const s = 1 / (1 + Math.exp(-(t - center) / (width * .5))); return start + (end - start) * s; };
    const y = (t, peak) => level(t) - peak * Math.exp(-((t - center) ** 2) / (2 * width * width));
    const tall = height * (narrow ? .62 : .7), low = height * (narrow ? .3 : .29);
    const path = peak => Array.from({length: 161}, (_, i) => `${i ? 'L' : 'M'}${(w * i / 160).toFixed(1)} ${y(i / 160, peak).toFixed(1)}`).join('');
    make('path', {class: 'alone', d: path(tall)});
    make('path', {class: 'with', d: path(low)});

    // 낮아진 만큼
    const summit = peak => Array.from({length: 401}, (_, i) => i / 400).reduce((best, t) => y(t, peak) < y(best, peak) ? t : best, 0);
    const peak = summit(tall), x = w * peak, top = y(peak, tall), pass = y(peak, low);
    make('path', {class: 'drop', d: `M${x} ${top + 12}V${pass - 16}m-6 -9l6 9l6 -9`});
    make('text', {x: x + (narrow ? 34 : w * .05), y: top + (narrow ? 14 : 26)}, '혼자 넘을 때');
    make('text', {class: 'strong', x, y: pass + (narrow ? 50 : 62), 'text-anchor': 'middle'}, '함께 넘을 때');
    const left = Math.min(72, Math.max(20, w * .05));
    make('text', {class: 'strong', x: left, y: start - 18}, '지금');
    make('text', {class: 'goal', x: w - left, y: end - 24, 'text-anchor': 'end'}, '합격');

    // 공은 낮아진 봉우리를 한 번 넘어 합격에 선다
    const ball = make('circle', {class: 'ball', r: narrow ? 9 : 13});
    const stop = narrow ? .76 : .885, lift = narrow ? 11 : 15.5;
    const place = t => {                                                  // 선에 수직인 방향으로 반지름만큼 띄운다
      const slope = (y(t + .001, low) - y(t - .001, low)) / (w * .002), size = Math.hypot(1, slope);
      ball.setAttribute('cx', w * t + lift * slope / size); ball.setAttribute('cy', y(t, low) - lift / size);
    };
    if (still || played) { place(stop); return; }
    let first = 0;
    const from = narrow ? .16 : .1;
    place(from);
    const move = now => {
      first ||= now + 500;
      const p = Math.min(1, Math.max(0, (now - first) / 2600));
      const eased = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      place(from + (stop - from) * eased);
      if (p < 1) frame = requestAnimationFrame(move); else played = true;
    };
    frame = requestAnimationFrame(move);
  }
  new ResizeObserver(draw).observe(figure);

  // ───────── 드라이브에서 온 시험지 ─────────
  async function papers() {
    const items = (await (await fetch('tests.json', {cache: 'no-cache'})).json()).items || [];
    if (!items.length) return;
    const list = document.querySelector('#tests-list'), pick = document.querySelector('#tests-pick'), groups = [...new Set(items.map(one => one.group))];
    const add = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
    const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}/${d}`; }, fresh = text => Date.now() - new Date(text) < 4 * 86400000;
    let now = '', all = false;
    const draw = () => {
      const rows = items.filter(one => !now || one.group === now), some = all ? rows : rows.slice(0, 6);
      list.replaceChildren(...some.map(one => add('li', {}, add('a', {href: one.url, target: '_blank', rel: 'noopener', className: fresh(one.date) ? 'new' : ''}, add('time', {dateTime: one.date}, day(one.date)), add('b', {}, one.title), add('span', {}, one.kind === 'form' ? '응시하기' : '시험지 열기')))));
      if (rows.length > some.length) list.append(add('li', {}, add('button', {type: 'button', className: 'link', onclick: () => { all = true; draw(); }}, `지난 시험지 ${rows.length - some.length}개 더 보기`)));
      if (groups.length > 1) pick.replaceChildren(...['', ...groups].map(name => { const node = add('button', {type: 'button', onclick: () => { now = name; all = false; draw(); }}, name || '모두'); node.setAttribute('aria-pressed', String(now === name)); return node; }));
    };
    draw();
    document.querySelector('#tests').hidden = document.querySelector('#to-tests').hidden = false;
  }
  papers().catch(() => {});                 // 목록이 없으면 자리를 숨긴 채로 둔다

  // ───────── 맛보기 세 문항 ─────────
  const QUESTIONS = [
    {unit: '반응 속도', text: '촉매를 넣었을 때 달라지는 것은?', choices: ['활성화 에너지', '반응 엔탈피', '평형 상수', '평형에서 생성물의 양'], answer: 0,
      why: '촉매는 활성화 에너지가 더 낮은 다른 길을 엽니다. 반응물과 생성물의 에너지는 그대로이므로 반응 엔탈피와 평형 상수는 바뀌지 않습니다.'},
    {unit: '산과 염기', text: '25 °C에서 pH가 3인 수용액의 [OH⁻]는?', choices: ['10⁻³ M', '10⁻⁷ M', '10⁻¹¹ M', '10⁻¹⁴ M'], answer: 2,
      why: 'pH가 3이면 [H⁺]는 10⁻³ M입니다. 25 °C에서 [H⁺][OH⁻] = 10⁻¹⁴이므로 [OH⁻]는 10⁻¹¹ M입니다.'},
    {unit: '반응 속도', text: '반감기가 10분인 1차 반응에서 30분 뒤에 남는 반응물의 농도는 처음의 몇 배인가?', choices: ['1/2', '1/4', '1/6', '1/8'], answer: 3,
      why: '30분은 반감기가 세 번 지난 시간입니다. 1/2을 세 번 곱하면 1/8이 남습니다.'},
  ];
  const sheet = document.querySelector('#sheet'), marks = document.querySelector('#marks');
  const h = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };
  let results = [], queue = [0, 1, 2], retry = false;

  const drawMarks = now => marks.replaceChildren(...QUESTIONS.map((_, i) => {
    const node = h('li', {}, String(i + 1)), state = i === now ? 'now' : results[i] === undefined ? '' : results[i] ? 'right' : 'wrong';
    node.dataset.state = state;
    node.setAttribute('aria-label', `${i + 1}번 ${results[i] === undefined ? '아직 안 풂' : results[i] ? '맞음' : '틀림'}`);
    return node;
  }));

  function question(index) {
    const one = QUESTIONS[index];
    drawMarks(index);
    const go = h('div', {className: 'go'}), why = h('div', {className: 'why'});
    const buttons = one.choices.map((text, i) => h('button', {type: 'button', onclick: () => {
      const right = i === one.answer;
      results[index] = right;
      buttons.forEach((button, k) => { button.disabled = true; if (k === one.answer) button.classList.add('right'); });
      if (!right) buttons[i].classList.add('wrong');
      why.append(h('b', {}, right ? '맞았습니다' : '틀렸습니다. 다시 풀 문항에 담았습니다'), h('span', {}, one.why));
      drawMarks(-1);
      const next = h('button', {type: 'button', className: 'btn main', onclick: step}, queue.length ? '다음 문항' : '결과 보기');
      go.append(next);
      next.focus({preventScroll: true});
    }}, h('i', {}, String(i + 1)), h('span', {}, text)));
    sheet.replaceChildren(h('p', {className: 'unit'}, one.unit), h('h3', {}, `${index + 1}. ${one.text}`), h('div', {className: 'choices'}, ...buttons), why, go);
  }

  function finish() {
    drawMarks(-1);
    const right = results.filter(Boolean).length, wrong = QUESTIONS.map((one, i) => ({one, i})).filter(({i}) => !results[i]);
    const list = h('ul', {className: 'again'}, ...wrong.map(({one, i}) =>
      h('li', {}, h('span', {}, `${i + 1}번 ${one.unit}`), h('button', {type: 'button', className: 'btn small', onclick: () => { retry = true; queue = []; question(i); }}, '다시 풀기'))));
    const first = h('p', {className: 'score'}, `${right}`);
    first.append(h('small', {}, '/ 3'));
    sheet.replaceChildren(first, h('p', {className: 'why'}, wrong.length ? '틀린 문항만 다시 풀 수 있습니다.' : retry ? '틀린 문항까지 모두 맞혔습니다.' : '모두 맞혔습니다.'), list,
      h('div', {className: 'go'}, h('a', {className: 'btn main', href: 'app/'}, '내 시험 보러 가기'),
        h('button', {type: 'button', className: 'btn quiet', onclick: () => { results = []; queue = [0, 1, 2]; retry = false; step(); }}, '처음부터')));
  }
  function step() { queue.length ? question(queue.shift()) : finish(); }
  step();
})();

// 수업: 칸을 누르면 배우는 단원이 아래에 펼쳐진다.
(() => {
  const all = [...document.querySelectorAll('#elements button')], box = document.querySelector('#class-units');
  all.forEach(one => one.addEventListener('click', () => {
    const open = one.getAttribute('aria-expanded') !== 'true';
    all.forEach(other => other.setAttribute('aria-expanded', String(other === one && open)));
    box.hidden = !open;
    box.replaceChildren(...(open ? [one.nextElementSibling.content.cloneNode(true)] : []));
  }));
})();

// 과제, 틀린 문항, 성적은 선생님 컴퓨터가 이어져 있을 때만 보인다. 눌러도 안 열리는 메뉴를 두지 않는다.
(async () => {
  const live = document.querySelectorAll('[data-live]'), show = () => live.forEach(one => { one.hidden = false; });
  if (!/(^|\.)oxchem\.co\.kr$|\.github\.io$/.test(location.hostname)) return show();
  try { if ((await (await fetch('/connect.json', {cache: 'no-store'})).json()).url) show(); } catch { /* 닫혀 있는 것으로 본다 */ }
})();
