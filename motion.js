// 움직임: 첫 화면과 학생 화면이 함께 쓴다. 선 하나와 빨간 점 하나, 그리고 점 스무 개만 쓴다.
// '동작 줄이기'를 켠 기기에서는 다 그려진 그림만 보여 주고 움직이지 않는다.

const still = matchMedia('(prefers-reduced-motion: reduce)');
const NS = 'http://www.w3.org/2000/svg';
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const x = clamp(value); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const part = (now, from, to) => ease((now - from) / (to - from));
const mix = (a, b, m) => a + (b - a) * m;

// ───────── 선 하나 ─────────
const COUNT = 260, TURN = Math.PI * 2, LOOP = 8.2;
/** 활성화 에너지: 높던 봉우리가 낮아지고 점이 넘어간다. u 는 0~1. */
const energy = (u, w, h, peak) => {
  const x = u * w * 1.04 - w * .02, t = u - .54, fall = 1 / (1 + Math.exp(-t / .05));
  return [x, h * mix(.7, .84, fall) - h * peak * Math.exp(-t * t / .018)];
};
/** 원자: 타원이 조금씩 돌며 세 바퀴를 돈다. */
const atom = (u, w, h, now) => {
  const a = Math.min(w * .4, h * .46), turn = u * TURN * 3, tilt = u * Math.PI + now * .12, x = a * Math.cos(turn), y = a * .33 * Math.sin(turn);
  return [w * .5 + x * Math.cos(tilt) - y * Math.sin(tilt), h * .5 + x * Math.sin(tilt) + y * Math.cos(tilt)];
};
/** 이중 나선: 앞 가닥으로 갔다가 뒤 가닥으로 돌아온다. 이어지는 곳은 화면 밖이다. */
const helix = (u, w, h, now) => {
  const back = u > .5, x = back ? 2 - u * 2 : u * 2;
  return [mix(-.06, 1.06, x) * w, h * .5 + (back ? -1 : 1) * h * .24 * Math.sin(x * TURN * 1.6 + now * .7)];
};
const SHAPES = {transfer: 'energy', school: 'atom', csat: 'helix'};

/** 검은 면에 선 그림을 건다. to('transfer' | 'school' | 'csat') 로 모양을 바꾼다. */
export function lineArt(host, track = 'transfer') {
  const make = (tag, props) => { const node = document.createElementNS(NS, tag); for (const [key, value] of Object.entries(props)) node.setAttribute(key, value); svg.append(node); return node; };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  host.replaceChildren(svg);
  const ghost = make('path', {fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round'}), rungs = make('path', {fill: 'none', stroke: '#fff', 'stroke-width': 1});
  const core = make('circle', {r: 4, fill: '#fff'}), main = make('path', {fill: 'none', stroke: '#fff', 'stroke-width': 1.7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'});
  const ring = make('circle', {fill: 'none', stroke: '#ff4a64', 'stroke-width': 1.5}), ball = make('circle', {r: 6, fill: '#ff4a64'});
  let w = 0, h = 0, from = SHAPES[track] || 'energy', to = from, moved = -9, first = null, frame = 0, seen = true, drawn = 0;
  const path = points => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

  function draw(now) {
    const at = now % LOOP, stop = still.matches, low = .25, tall = .56;
    const drop = stop ? 1 : at < 6.9 ? part(at, 1, 2.3) : 1 - part(at, 7, 8.1), peak = mix(tall, low, drop);
    const roll = stop ? .9 : at < 5 ? mix(.12, .9, part(at, 1.5, 4.6)) : .9, show = stop ? 1 : at < 7 ? clamp(at / .5) : 1 - clamp((at - 6.9) / .4);
    const m = stop ? 1 : ease((now - moved) / 1.2), weight = name => (from === name ? 1 - m : 0) + (to === name ? m : 0);
    const point = {energy: u => energy(u, w, h, peak), atom: u => atom(u, w, h, stop ? 0 : now), helix: u => helix(u, w, h, stop ? 0 : now)};
    const place = u => { const a = point[from](u), b = point[to](u); return [mix(a[0], b[0], m), mix(a[1], b[1], m)]; };
    const run = name => name === 'energy' ? roll : stop ? .2 : now * .045 % 1;
    main.setAttribute('d', path(Array.from({length: COUNT + 1}, (_, i) => place(i / COUNT))));
    // 처음 한 번은 선이 왼쪽부터 그려진다
    if (!stop && now < 1.6) { const long = main.getTotalLength(); main.style.strokeDasharray = long; main.style.strokeDashoffset = long * (1 - part(now, 0, 1.5)); } else if (!drawn) { main.style.strokeDasharray = main.style.strokeDashoffset = ''; drawn = 1; }
    const e = weight('energy'), x = weight('helix');
    ghost.setAttribute('d', e > .02 ? path(Array.from({length: 131}, (_, i) => energy(i / 130, w, h, tall))) : ''); ghost.style.opacity = e * drop * .55;
    rungs.setAttribute('d', x > .02 ? Array.from({length: 27}, (_, i) => { const u = (i + .5) / 54, a = helix(u, w, h, stop ? 0 : now), b = helix(1 - u, w, h, stop ? 0 : now); return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}V${b[1].toFixed(1)}`; }).join('') : ''); rungs.style.opacity = x * .3;
    core.setAttribute('cx', w * .5); core.setAttribute('cy', h * .5); core.style.opacity = weight('atom');
    const u = mix(run(from), run(to), m), [bx, by] = place(u), lift = e * 7;
    ball.setAttribute('cx', bx); ball.setAttribute('cy', by - lift); ball.style.opacity = mix(1, show, e) * (stop ? 1 : clamp((now - .9) / .5));
    const pulse = e > .9 && !stop ? clamp((at - 4.5) / 1.1) : 0;
    ring.setAttribute('cx', bx); ring.setAttribute('cy', by - lift); ring.setAttribute('r', 6 + pulse * 26); ring.style.opacity = pulse && pulse < 1 ? 1 - pulse : 0;
  }
  const tick = time => { first ??= time; draw((time - first) / 1000); frame = still.matches ? 0 : requestAnimationFrame(tick); };
  const wake = () => { cancelAnimationFrame(frame); if (seen && !document.hidden && w && h) frame = requestAnimationFrame(tick); };
  new ResizeObserver(([row]) => { w = row.contentRect.width; h = row.contentRect.height; if (w && h) svg.setAttribute('viewBox', `0 0 ${w} ${h}`); wake(); }).observe(host);
  new IntersectionObserver(([row]) => { seen = row.isIntersecting; wake(); }).observe(host);
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);
  return {to(next) { const shape = SHAPES[next]; if (!shape || shape === to) return; from = to; to = shape; moved = first === null ? -9 : (performance.now() - first) / 1000; wake(); }};
}

// ───────── 점 스무 개 ─────────
const SCENES = ['테스트', '채점', '분석', '다시 풀기'], UNITS = ['화학평형', '반응 속도', '산과 염기', '전기화학'], MISS = [6, 12, 14];
/** 한 주: 스무 문항이 채점되고, 단원별로 모이고, 틀린 것만 다시 채워진다. 같은 점이 끝까지 이어진다. */
export function weekDots(host) {
  const node = (tag, name, text) => { const made = document.createElement(tag); made.className = name; if (text) made.textContent = text; return made; };
  const steps = node('div', 'steps'), stage = node('div', 'dots20'), hold = node('button', 'hold', '멈춤');
  steps.setAttribute('role', 'group'); steps.setAttribute('aria-label', '한 주의 순서'); hold.type = 'button';
  const buttons = SCENES.map((name, i) => { const one = node('button', '', name); one.type = 'button'; one.onclick = () => { stopped(true); go(i); }; steps.append(one); return one; });
  const dots = Array.from({length: 20}, (_, i) => { const one = node('i', MISS.includes(i) ? 'miss' : ''); one.style.setProperty('--n', i); stage.append(one); return one; });
  const labels = UNITS.map((name, i) => { const one = node('span', i === 2 ? 'unit weak' : 'unit', name); stage.append(one); return one; });
  const score = node('strong', 'sum'); stage.append(score); stage.setAttribute('aria-hidden', 'true');
  steps.append(hold); host.replaceChildren(steps, stage);
  let now = 0, timer = 0, held = false, visible = false;

  /** 점의 자리. 앞의 두 장면은 한 줄(좁으면 두 줄), 뒤의 두 장면은 단원마다 한 기둥. */
  function lay() {
    const wide = stage.clientWidth, narrow = wide < 560, size = narrow ? 22 : 24, tall = stage.clientHeight;
    stage.style.setProperty('--size', `${size}px`);
    dots.forEach((one, i) => {
      let x, y;
      if (now < 2) { const per = narrow ? 10 : 20, gap = (wide - size) / (per - 1); x = i % per * gap; y = tall * (narrow ? .42 : .55) + Math.floor(i / per) * (size + 14); }
      else {
        const column = Math.floor(i / 5), miss = MISS.filter(m => Math.floor(m / 5) === column), order = [...[0, 1, 2, 3, 4].map(k => column * 5 + k).filter(k => !miss.includes(k)), ...miss];
        x = column * wide / 4; y = tall - 34 - size - order.indexOf(i) * (size + 5);
      }
      one.style.transform = `translate(${x}px, ${y}px)`;
    });
    labels.forEach((one, i) => { one.style.left = `${i * 25}%`; });
  }
  let counting = 0;
  function count(from, to, unit) {
    cancelAnimationFrame(counting);
    if (still.matches || from === to) { score.textContent = `${to}${unit}`; return; }
    const start = performance.now(), step = time => { const m = part((time - start) / 1000, .1, 1.3); score.textContent = `${Math.round(mix(from, to, m))}${unit}`; if (m < 1) counting = requestAnimationFrame(step); };
    counting = requestAnimationFrame(step);
  }
  function go(next) {
    const before = now; now = next;
    stage.dataset.scene = next;
    buttons.forEach((one, i) => { one.setAttribute('aria-pressed', String(i === next)); one.classList.toggle('past', i < next); });
    if (next === 1) count(0, 85, '점'); else if (next === 2 && before !== 1) count(85, 85, '점'); else if (next === 3) count(85, 100, '점');
    lay(); plan();
  }
  function plan() { clearTimeout(timer); steps.classList.toggle('run', visible && !held && !still.matches); if (visible && !held && !still.matches) timer = setTimeout(() => go((now + 1) % 4), [3200, 3000, 3400, 3600][now]); }
  const stopped = value => { held = value; hold.textContent = held ? '재생' : '멈춤'; plan(); };
  hold.onclick = () => { stopped(!held); if (!held) go((now + 1) % 4); };
  new ResizeObserver(lay).observe(stage);
  new IntersectionObserver(([row]) => { const on = row.isIntersecting; if (on === visible) return; visible = on; if (on && !stage.dataset.scene) go(still.matches ? 2 : 0); else plan(); }, {threshold: .35}).observe(stage);
}

// ───────── 작은 움직임 ─────────
/** 숫자가 올라간다. 소수 한 자리까지. */
export function countUp(node, to, {unit = '', from = 0, seconds = .9} = {}) {
  const say = value => { node.firstChild?.nodeType === 3 ? node.firstChild.data = value : node.prepend(value); }, digits = Number.isInteger(to) ? 0 : 1;
  say(`${to.toFixed(digits)}${unit}`);
  if (still.matches || document.hidden) return node;
  let start = null;
  const step = time => { start ??= time; const m = 1 - (1 - clamp((time - start) / 1000 / seconds)) ** 4; say(`${mix(from, to, m).toFixed(m < 1 ? 0 : digits)}${unit}`); if (m < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  return node;
}
/** 화면에 들어올 때 한 번 'in' 을 붙인다. */
const enter = new IntersectionObserver(rows => rows.forEach(row => { if (row.isIntersecting) { row.target.classList.add('in'); enter.unobserve(row.target); } }), {threshold: .2});
export const onView = node => { enter.observe(node); return node; };
/** 메뉴의 표시가 지금 항목으로 미끄러진다. */
export function slide(box, item, vertical = false) {
  if (!item) return box.style.setProperty('--on', 0);
  box.style.setProperty('--on', 1); box.style.setProperty('--at', `${vertical ? item.offsetTop : item.offsetLeft}px`); box.style.setProperty('--long', `${vertical ? item.offsetHeight : item.offsetWidth}px`);
}
