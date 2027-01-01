// 내 화면: 학생(시험, 채점, 틀린 문항 다시 풀기)과 학부모. 과제·질문은 work.js, 성적·반 분석·취약단원·공지·자료실은 study.js, 성적분석표는 sheet.js, 내 정보와 학부모 화면은 mine.js 에 있다.
import {api, ask, h, load, net, onSignedOut, run, select, toast} from '/static/studio/lib.js';
import {tiles, uploader} from '../photos.js';
import {countUp, lineArt, slide} from '../motion.js';
import {connect, first, forget, leave, remember, store, who} from '../session.js';
import minePages, {TRACKS} from './mine.js';
import {analysis} from './sheet.js';
import studyPages from './study.js';
import workPages from './work.js';

const $ = query => document.querySelector(query), app = $('#app'), nav = $('#nav'), side = $('#side'), dock = $('#dock'), all = $('#all');
const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}월 ${d}일`; };
const trim = value => String(Math.round(value * 10) / 10);
let me = null, read = 0, timer = 0, keys = null;             // read: 내 자료를 읽은 때. 그림을 읽는 열쇠가 여섯 시간짜리라 그 전에 다시 읽는다.

const fill = (node, ...children) => node.replaceChildren(...children.flat(9).filter(Boolean));
function show(...nodes) { clearInterval(timer); keys = null; fill(app, ...nodes); app.classList.remove('fresh'); void app.offsetWidth; app.classList.add('fresh'); scrollTo({top: 0, behavior: 'instant'}); }
const tell = news => Object.entries(news).forEach(([key, count]) => document.querySelectorAll(`[data-news=${key}]`).forEach(one => { one.hidden = !count; one.textContent = count; }));
let art = null;
/** 왼쪽 틀. 들어온 뒤에는 메뉴, 분류를 고를 때는 첫 화면과 같은 선 그림, 시험을 볼 때는 비운다. news 는 메뉴에 붙일 새 소식 수. */
function frame(signed, news = {}, plain = false) {
  document.body.dataset.mode = plain ? 'exam' : signed ? 'in' : 'gate';
  if (!signed) { art ||= lineArt($('#art'), me?.student?.track || 'transfer'); return; }
  tell(news);
  menu(false);
  if (me) $('#me').replaceChildren(...(me.role === 'parent' ? parentName() : studentName()));
  const here = location.hash.split('/')[0] || '#home', now = {'#notebook': '#wrong', '#result': '#scores', '#growth': '#scores', '#drill': '#weak'}[here] || here;
  for (const box of [nav, dock]) box.querySelectorAll('a').forEach(link => link.toggleAttribute('aria-current', link.getAttribute('href') === now && (link.dataset.for || me?.role) === me?.role));
  slide(nav, nav.querySelector('[aria-current]'), true); slide(dock, dock.querySelector('[aria-current]') || all);
}
function studentName() {
  const {name, group, track: kind} = me.student, title = TRACKS[kind]?.[0];
  return [h('b', {}, name), h('span', {}, group?.startsWith(title) ? group : [title, group].filter(Boolean).join(' · ')), work.aim(me.student)];
}
/** 학부모: 지금 보는 자녀. 둘 이상이면 여기에서 바꾼다. */
function parentName() {
  const kids = me.children;
  return [h('b', {}, me.student?.name || me.parent.name), h('span', {}, me.student ? me.student.group || '' : '학부모'),
    kids.length > 1 ? select(kids.map(one => [one.id, `${one.name} 보기`]), me.child, value => { net.child = Number(value); me = null; location.hash = ''; route(); }, {'aria-label': '자녀 바꾸기'}) : null].filter(Boolean);
}
/** 휴대폰의 '전체': 왼쪽 메뉴가 화면을 덮으며 열린다. */
function menu(open) { side.classList.toggle('open', open); all.setAttribute('aria-expanded', String(open)); all.firstChild.data = open ? '닫기' : '전체'; }
all.addEventListener('click', () => { menu(!side.classList.contains('open')); slide(nav, nav.querySelector('[aria-current]'), true); });
addEventListener('resize', () => { slide(nav, nav.querySelector('[aria-current]'), true); slide(dock, dock.querySelector('[aria-current]') || all); });

// ───────── 답 칸 ─────────
/** 문항 답 칸. value 는 지금 답, put(새 답) 은 바꿀 때 부른다. */
function answerBox(slot, value, put, locked = false) {
  const press = (label, on, click, name) => h('button', {type: 'button', disabled: locked, 'aria-pressed': String(on), 'aria-label': name || label, onclick: click}, label);
  if (slot.type === 'mc') return h('div', {class: 'answer', role: 'group', 'aria-label': '답 고르기'},
    Array.from({length: slot.options || 5}, (_, i) => press(String(i + 1), value === i + 1, () => put(value === i + 1 ? null : i + 1), `${i + 1}번`)));
  if (slot.type === 'mcm') return h('div', {class: 'answer', role: 'group', 'aria-label': '답 모두 고르기'},
    Array.from({length: slot.options || 5}, (_, i) => { const list = value || [], on = list.includes(i + 1);
      return press(String(i + 1), on, () => { const next = on ? list.filter(n => n !== i + 1) : [...list, i + 1].sort((a, b) => a - b); put(next.length ? next : null); }, `${i + 1}번`); }));
  if (slot.type === 'ox') return h('div', {class: 'answer'}, ['O', 'X'].map(mark => press(mark, value === mark, () => put(value === mark ? null : mark))));
  if (slot.type === 'oxs') return h('div', {class: 'answer'}, Array.from({length: slot.parts || 1}, (_, i) => { const list = Array.from({length: slot.parts || 1}, (_, k) => value?.[k] ?? null);
    return h('div', {class: 'part'}, h('span', {}, `(${i + 1})`), ['O', 'X'].map(mark => press(mark, list[i] === mark, () => { list[i] = list[i] === mark ? null : mark; put(list.some(Boolean) ? list : null); }, `(${i + 1}) ${mark}`))); }));
  if (slot.type === 'essay') return null;
  return h('div', {class: 'answer'}, h('input', {type: 'text', value: value ?? '', disabled: locked, autocomplete: 'off', 'aria-label': '답', maxLength: 300,
    placeholder: slot.parts > 1 ? `답 ${slot.parts}개를 쉼표로 나눠 적기` : '답 적기', oninput: event => put(event.target.value.trim() || null, true)}));
}

/** 문항 본문. 선지 글을 눌러도 답이 골라진다. */
function paper(question, value, put, marks) {
  const node = h('div', {class: marks ? 'paper scroll locked' : 'paper scroll', html: question.html});
  if (question.type === 'mc' || question.type === 'mcm') {
    const rows = [...node.querySelectorAll('.ch, .choices-table tr:not(.hd)')];
    rows.forEach((row, i) => {
      const no = i + 1, on = Array.isArray(value) ? value.includes(no) : value === no;
      if (marks) { if (marks.right.includes(no)) row.classList.add('right'); else if (on) row.classList.add('missed'); return; }
      if (on) row.classList.add('picked');
      row.addEventListener('click', () => {
        if (question.type === 'mc') return put(on ? null : no);
        const list = value || [], next = on ? list.filter(n => n !== no) : [...list, no].sort((a, b) => a - b);
        put(next.length ? next : null);
      });
    });
  }
  return node;
}
const rightNumbers = text => [...String(text || '')].map(c => '①②③④⑤⑥⑦⑧⑨⑩'.indexOf(c) + 1).filter(Boolean).concat((String(text || '').match(/\d+/g) || []).map(Number));

// ───────── 오늘 ─────────
async function home() {
  const [mine, extra] = await Promise.all([fresh(), work.extra()]);
  if (!mine || !extra) return;
  const [shelf, growth] = await study.newest();
  if (!shelf || !growth) return;
  frame(true, extra.news);
  const now = me.waiting.filter(one => !one.early), old = me.waiting.filter(one => one.early), last = growth.exams.find(one => one.rate !== null), before = growth.trend.slice(-8);
  const card = exam => work.line('테스트', exam.title, `${exam.count}문항${exam.minutes ? ` · ${exam.minutes}분` : ''}`, h('a', {class: exam.early ? 'btn' : 'btn main', href: `#exam/${exam.id}`}, localStorage.getItem(saveKey(exam.id)) ? '이어서 풀기' : '시험 시작'));
  const rows = [...now.map(card), ...work.todo(extra), ...work.makeups(extra), work.today(extra)];
  if (extra.answered) rows.push(work.line('질문', `선생님이 질문 ${extra.answered}개에 답했습니다`, null, h('a', {class: 'btn', href: '#questions'}, '답 보기')));
  if (extra.news.videos) rows.push(work.line('영상', extra.news.videos > 1 ? `새 강의 영상 ${extra.news.videos}개` : '새 강의 영상', null, h('a', {class: 'btn', href: '#videos'}, '보기')));
  if (me.wrong.left) rows.push(work.line('오답', `다시 풀 문항 ${me.wrong.left}개`, `지금까지 ${me.wrong.done}개를 정복했습니다.`, h('a', {class: 'btn', href: '#wrong'}, '다시 풀기')));
  show(h('div', {class: 'title top-line'}, h('h1', {}, '오늘'), h('p', {class: 'muted'}, new Date().toLocaleDateString('ko-KR', {month: 'long', day: 'numeric', weekday: 'long'}))),
    h('section', {class: 'lines first'}, rows),
    old.length ? h('details', {class: 'other'}, h('summary', {}, `들어오기 전에 본 테스트 ${old.length}개 풀어 보기`), old.map(card)) : null,
    last ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '최근 성적'), h('a', {class: 'link', href: '#scores'}, '모두 보기')),
      h('a', {class: 'recent', href: `#result/${last.id}`}, h('strong', {}, countUp(h('b', {}, ''), last.rate), h('small', {}, '점')), h('span', {}, h('b', {}, last.title), last.average === null ? day(last.date) : `반 평균 ${trim(last.average)}점 · ${last.people}명 중 ${last.place}번째`), before.length > 1 ? spark(before) : null)) : null,
    extra.notices.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '공지'), h('a', {class: 'link', href: '#notices'}, '모두 보기')), extra.notices.slice(0, 2).map(study.notice)) : null,
    shelf.items.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '새 자료'), h('a', {class: 'link', href: '#files'}, '자료실')), h('div', {class: 'files small'}, shelf.items.slice(0, 5).map(one => study.book(one, true)))) : null,
    work.absence(extra));
}
/** 최근 점수의 흐름만 보이는 작은 선. 마지막 점이 지금이다. */
function spark(rows) {
  const W = 240, H = 64, low = Math.min(...rows.map(one => one.rate)), high = Math.max(...rows.map(one => one.rate)), at = (one, i) => [6 + (W - 12) * i / (rows.length - 1), H - 8 - (H - 16) * (one.rate - low) / Math.max(1, high - low)];
  const points = rows.map(at), [x, y] = points.at(-1);
  return h('span', {class: 'spark', html: `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${points.map(one => one.map(value => value.toFixed(1)).join(',')).join(' ')}" pathLength="1" fill="none" stroke="#0a0a0a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="#c8102e"/></svg>`});
}

// ───────── 시험 보기 ─────────
const saveKey = id => `ox-exam-${me?.student.code}-${id}`;
async function exam(id) {
  const data = await load(() => api(`/api/home/student/exams/${id}`));
  if (!data) { location.hash = '#home'; return; }
  let state;
  try { state = JSON.parse(localStorage.getItem(saveKey(id))); } catch { state = null; }
  state ||= {answers: {}, flags: [], started: Date.now(), now: 0, view: 'one'};
  const save = () => localStorage.setItem(saveKey(id), JSON.stringify(state));
  save();
  const clock = h('span', {class: 'clock', role: 'timer'}), count = h('span', {class: 'muted'});
  const body = h('div'), cells = h('div', {class: 'cells'}), essays = new Map();
  if (data.file) state.view = 'sheet';
  /** 서술형: 종이에 푼 풀이를 찍어 올린다. 다시 그려도 올리는 중인 사진이 끊기지 않게 문항마다 한 번만 만든다. */
  const essay = q => {
    if (essays.has(q.no)) return essays.get(q.no);
    const path = `/api/home/student/exams/${id}/essays/${q.no}/photos`, shown = h('div'), node = h('div', {class: 'essay-box'}, h('p', {}, h('b', {}, '서술형 '), `${trim(q.points)}점. 종이에 풀고 사진으로 찍어 올려 주세요.`), shown);
    const drawShots = () => { fill(shown, q.photos.length ? tiles(q.photos, async one => { const got = await run(() => api(`${path}/${one.id}`, {method: 'DELETE'})); if (got) { q.photos = got.photos; drawShots(); } }) : null); drawPad(); };
    node.append(uploader({path: () => path, done: photo => { q.photos.push(photo); drawShots(); }, busy: count => { uploading = count > 0; }}));
    essays.set(q.no, node); drawShots();
    return node;
  };
  let uploading = false;
  const box = (q, put) => q.type === 'essay' ? essay(q) : answerBox(q, state.answers[q.no], put);
  const filled = q => q.type === 'essay' ? q.photos.length > 0 : state.answers[q.no] !== undefined && state.answers[q.no] !== null;
  const answered = () => data.questions.filter(filled).length, need = data.questions.length;
  const put = (no, value, quiet = false) => { if (value === null) delete state.answers[no]; else state.answers[no] = value; save(); if (quiet) drawPad(); else draw(); };
  let sending = false;
  const send = async forced => {
    if (sending) return;
    if (uploading && !forced) return toast('사진을 올리는 중입니다. 다 올라간 뒤에 내 주세요.', true);
    const blank = need - answered();
    if (!forced && !await ask('답안을 낼까요?', blank > 0 ? `아직 답하지 않은 문항이 ${blank}개 있습니다. 내고 나면 고칠 수 없습니다.` : '내고 나면 고칠 수 없습니다. 바로 채점합니다.', '내기')) return;
    sending = true;
    app.classList.add('sending');                           // 느린 인터넷에서도 두 번 누르지 않게 한다
    toast('답안을 내는 중입니다.');
    const done = await run(() => api(`/api/home/student/exams/${id}`, {body: {answers: state.answers}}));
    sending = false;
    app.classList.remove('sending');
    if (done) { clearInterval(timer); localStorage.removeItem(saveKey(id)); me = null; location.hash = `#result/${id}`; }
  };
  const drawPad = () => {
    count.textContent = `${answered()} / ${need}`;
    cells.replaceChildren(...data.questions.map((q, i) => h('button', {type: 'button', 'aria-label': `${q.no}번으로`,
      class: [filled(q) ? 'done' : '', state.now === i && state.view === 'one' ? 'now' : '', state.flags.includes(q.no) ? 'flag' : ''].join(' '),
      onclick: () => data.file ? body.querySelector(`#line${q.no}`)?.scrollIntoView({block: 'center', behavior: 'smooth'}) : go(i)}, String(q.no))));
  };
  const go = i => { state.now = Math.max(0, Math.min(data.questions.length - 1, i)); state.view = 'one'; save(); draw(); scrollTo({top: 0, behavior: 'instant'}); };
  const draw = () => {
    drawPad();
    if (state.view === 'sheet') {
      const lines = h('div', {class: 'sheet-lines'}, data.questions.map(q => h('div', {class: 'slot', id: `line${q.no}`}, h('b', {}, String(q.no)), box(q, (value, quiet) => put(q.no, value, quiet)))));
      if (data.file) return sheet.replaceChildren(lines);
      fill(body, h('h2', {}, '답안만 적기'), h('p', {class: 'sub'}, '종이 시험지로 풀었을 때 답만 적습니다.'), lines);
      return;
    }
    const q = data.questions[state.now], flagged = state.flags.includes(q.no);
    fill(body, 
      h('div', {class: 'qhead'}, h('span', {class: 'no'}, String(q.no)), h('button', {type: 'button', class: 'btn small quiet', 'aria-pressed': String(flagged),
        onclick: () => { state.flags = flagged ? state.flags.filter(n => n !== q.no) : [...state.flags, q.no]; save(); draw(); }}, flagged ? '표시 지우기' : '나중에 볼 문항')),
      paper(q, state.answers[q.no], value => put(q.no, value)), box(q, (value, quiet) => put(q.no, value, quiet)),
      h('div', {class: 'steps'}, h('button', {type: 'button', class: 'btn quiet', disabled: state.now === 0, onclick: () => go(state.now - 1)}, '이전'),
        state.now < data.questions.length - 1 ? h('button', {type: 'button', class: 'btn main', onclick: () => go(state.now + 1)}, '다음')
          : h('button', {type: 'button', class: 'btn main', onclick: () => send(false)}, '답안 내기')));
  };
  frame(true, {}, true);
  const sheet = h('div');
  // 드라이브 시험지는 한 번만 띄운다. 답을 누를 때마다 다시 불러오지 않는다.
  if (data.file) fill(body, h('div', {class: 'filed'}, h('div', {class: 'viewer'}, h('iframe', {src: `https://drive.google.com/file/d/${encodeURIComponent(data.file)}/preview`, title: '시험지', allow: 'fullscreen'}),
    h('a', {class: 'link', href: `https://drive.google.com/file/d/${encodeURIComponent(data.file)}/view`, target: '_blank', rel: 'noopener'}, '시험지를 새 창으로 열기')), sheet));
  const swap = h('button', {type: 'button', class: 'link', onclick: () => { state.view = state.view === 'one' ? 'sheet' : 'one'; swap.textContent = state.view === 'one' ? '답안만 적기' : '문제 보며 풀기'; save(); draw(); }},
    state.view === 'one' ? '답안만 적기' : '문제 보며 풀기');
  show(h('div', {class: data.file ? 'taking with-file' : 'taking'}, body, h('aside', {class: 'pad', 'aria-label': '문항 번호'}, h('div', {}, '답한 문항 ', count), cells,
    data.file ? null : swap, h('button', {type: 'button', class: 'btn main', onclick: () => send(false)}, '답안 내기'), h('p', {class: 'muted'}, '적은 답은 이 기기에 저장됩니다. 창이 닫혀도 이어서 풀 수 있습니다.'))));
  app.before(h('div', {class: 'bar', id: 'bar'}, h('b', {}, data.title), clock));
  draw();
  const tick = () => {
    if (!data.minutes) { clock.textContent = ''; return; }
    const left = Math.max(0, Math.ceil(data.minutes * 60 - (Date.now() - state.started) / 1000));
    clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    clock.classList.toggle('hurry', left <= 60);
    if (left === 0 && !sending) { clearInterval(timer); toast('시간이 다 되어 답안을 냈습니다.'); send(true); }
  };
  tick(); timer = setInterval(tick, 1000);
  keys = event => {
    if (event.target.matches('input, textarea') || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    const q = data.questions[state.now];
    if (state.view !== 'one') return;
    if (event.key === 'ArrowRight') go(state.now + 1);
    else if (event.key === 'ArrowLeft') go(state.now - 1);
    else if (q.type === 'mc' && Number(event.key) >= 1 && Number(event.key) <= (q.options || 5)) put(q.no, Number(event.key));
    else if (q.type === 'ox' && 'ox'.includes(event.key.toLowerCase()) && event.key.length === 1) put(q.no, event.key.toUpperCase());
  };
}

// ───────── 성적분석표 ─────────
async function result(id, spot) {
  const student = me.role === 'student', [data, noted] = await Promise.all([load(() => api(`/api/home/student/results/${id}`)), student ? work.notes() : {items: []}]);
  if (!data || !noted) { location.hash = '#scores'; return; }
  const notes = Object.fromEntries(noted.items.map(one => [one.item_id, one]));
  frame(true);
  const page = analysis(data, {student, spot, review, verdict, why: q => work.why(q.item_id, notes[q.item_id] ||= {}), askNow: work.askNow});
  show(page.node); page.go();
}
const kind = q => q.type || (q.options ? 'mc' : 'text');
const review = (q, given) => paper({...q, type: kind(q)}, given, () => {}, {right: q.options ? rightNumbers(q.answer) : []});
const said = given => given === null || given === undefined ? '답 없음' : Array.isArray(given) ? given.map(v => v === true ? 'O' : v === false ? 'X' : v ?? '–').join(', ') : given === true ? 'O' : given === false ? 'X' : String(given);
const verdict = (q, locked = false) => q.essay ? h('p', {class: 'verdict'}, h('span', {}, q.essay.points === null ? '서술형 채점 중' : `서술형 ${trim(q.essay.points)}점 / ${trim(q.points)}점`)) : h('p', {class: 'verdict'}, h('span', {class: q.correct === false ? 'bad' : ''}, q.correct === false ? '틀림' : q.correct ? '맞음' : '채점 안 함'),
  locked ? null : h('span', {}, `정답 ${q.answer || '-'}`), q.given !== undefined ? h('span', {class: 'muted'}, `내 답 ${said(q.given)}`) : null);

// ───────── 틀린 문항 다시 풀기 ─────────
let bag = [], filter = {state: 'left', unit: ''};
async function wrongs() {
  const got = await work.notes();
  if (!got) return;
  frame(true); bag = got.items;
  const units = [...new Set(bag.map(one => one.unit))].sort();
  if (!units.includes(filter.unit)) filter.unit = '';
  const shut = bag.filter(one => one.locked).length;
  bag = bag.filter(one => !one.locked);
  const pick = () => bag.filter(one => (filter.state === 'all' || (filter.state === 'done') === Boolean(one.done)) && (!filter.unit || one.unit === filter.unit));
  const chip = (label, on, click) => h('button', {type: 'button', 'aria-pressed': String(on), onclick: () => { click(); draw(); }}, label);
  const unit = units.length > 1 ? h('select', {'aria-label': '단원', onchange: event => { filter.unit = event.target.value; draw(); }}, h('option', {value: ''}, '모든 단원'), units.map(one => h('option', {value: one, selected: one === filter.unit}, one))) : null;
  const chips = h('div', {class: 'chips'}), list = h('div');
  const draw = () => {
    const rows = pick(), left = bag.filter(one => !one.done).length;
    fill(chips, chip(`남은 문항 ${left}`, filter.state === 'left', () => { filter.state = 'left'; }), chip(`정복 ${bag.length - left}`, filter.state === 'done', () => { filter.state = 'done'; }), chip('전체', filter.state === 'all', () => { filter.state = 'all'; }));
    fill(list, rows.length ? h('p', {class: 'ways'}, h('button', {type: 'button', class: 'btn main', onclick: () => practice(rows.map(one => one.item_id))}, `${rows.length}문항 이어서 풀기`),
        rows.length > 5 ? h('button', {type: 'button', class: 'btn', onclick: () => practice(rows.map(one => one.item_id).sort(() => Math.random() - .5).slice(0, 5))}, '5문항만 섞어서') : null) : h('p', {class: 'sub'}, filter.state === 'left' ? '남은 문항이 없습니다.' : '여기에 담긴 문항이 없습니다.'),
      h('div', {class: 'past wrong'}, rows.map(one => h('button', {type: 'button', onclick: () => practice([one.item_id])},
        h('span', {}, one.topic || one.unit, h('small', {}, [one.exam ? `${one.exam} ${one.no}번` : '스스로 풀다가 담음', one.reason, one.memo].filter(Boolean).join(' · '))), h('span', {class: 'muted'}, one.tries ? `${one.tries}번 풂` : ''), streak(one.streak, one.done)))));
  };
  show(h('div', {class: 'title top-line'}, h('h1', {}, '틀린 문항'), bag.length ? h('a', {class: 'link', href: '#notebook'}, '오답노트 인쇄') : null), h('p', {class: 'sub'}, '두 번 이어서 맞히면 정복입니다.', shut ? ` 해설이 아직 열리지 않은 ${shut}문항은 열린 뒤에 나옵니다.` : ''),
    h('div', {class: 'sift'}, chips, unit), list);
  draw();
}
const streak = (count, done, need = 2) => h('span', {class: done ? 'streak done' : 'streak', role: 'img', 'aria-label': done ? '정복' : `이어서 ${count}번 맞힘`}, Array.from({length: need}, (_, i) => h('i', {class: done || i < count ? 'on' : ''})));

async function practice(queue, place = 0) {
  if (place >= queue.length) { toast('담은 문항을 다 풀었습니다.'); return route(); }
  const q = await load(() => api(`/api/home/student/practice/${queue[place]}`));
  if (!q) return practice(queue, place + 1);
  let value = null;
  const body = h('div', {class: 'practice'});
  const draw = () => {
    fill(body, h('div', {class: 'qhead'}, h('span', {class: 'no'}, `${place + 1}`, h('small', {class: 'muted', style: 'font-size:18px;letter-spacing:0;font-weight:500'}, ` / ${queue.length}`)), h('span', {class: 'muted'}, q.topic || q.unit)),
      paper(q, value, next => { value = next; draw(); }), answerBox(q, value, (next, quiet) => { value = next; if (quiet) check.disabled = value === null; else draw(); }),
      h('div', {class: 'steps'}, h('button', {type: 'button', class: 'btn quiet', onclick: route}, '그만하기'), check));
    check.disabled = value === null;
  };
  const check = h('button', {type: 'button', class: 'btn main', onclick: async () => {
    check.disabled = true;
    const got = await run(() => api(`/api/home/student/practice/${q.item_id}`, {body: {answer: value}}));
    if (!got) { check.disabled = false; return; }
    keys = null;
    const more = h('button', {type: 'button', class: 'btn', onclick: async () => {
      more.disabled = true;
      const found = await run(() => api(`/api/home/student/practice/${q.item_id}/similar`, {body: {}}));
      if (found?.items.length) { queue.splice(place + 1, 0, ...found.items.map(one => one.item_id)); practice(queue, place + 1); }
      else if (found) toast('더 낼 비슷한 문항이 없습니다.');
    }}, '비슷한 문항 풀기');
    fill(body, h('div', {class: 'qhead'}, h('span', {class: got.correct ? 'no' : 'no bad'}, got.correct ? '맞음' : '틀림'), streak(got.streak, got.done, got.need)),
      got.done ? h('p', {style: 'font-weight:700'}, '이 문항을 정복했습니다.') : got.correct ? h('p', {}, '한 번 더 이어서 맞히면 정복입니다.') : null,
      review({...q, ...got, type: q.type}, value), verdict({...got, given: value}), got.explanation ? h('div', {class: 'explain scroll', html: got.explanation}) : null,
      got.correct ? null : work.why(q.item_id, bag.find(one => one.item_id === q.item_id)), h('p', {class: 'askline'}, h('button', {type: 'button', class: 'link', onclick: () => work.askNow({item_id: q.item_id, about: q.topic || q.unit})}, '이 문항 질문하기')),
      h('div', {class: 'steps'}, h('button', {type: 'button', class: 'btn quiet', onclick: route}, '그만하기'), more,
        h('button', {type: 'button', class: 'btn main', onclick: () => practice(queue, place + 1)}, place + 1 < queue.length ? '다음 문항' : '끝내기')));
    scrollTo({top: 0, behavior: 'instant'});
  }}, '채점하기');
  show(body); draw();
  keys = event => {
    if (event.target.matches('input, textarea') || event.ctrlKey || event.metaKey) return;
    if (q.type === 'mc' && Number(event.key) >= 1 && Number(event.key) <= (q.options || 5)) { value = Number(event.key); draw(); }
  };
}

// ───────── 주소 ─────────
const work = workPages({show, frame, fill, practice, parent: () => me?.role === 'parent'});
const study = studyPages({show, frame, fill, practice, parent: () => me?.role === 'parent'});
const mine = minePages({show, frame, shape: name => art?.to(name), again: () => { me = null; location.hash.length > 1 && location.hash !== '#mine' ? location.hash = '' : route(); }, study, work, who: () => me});
const SHARED = {scores: study.scores, growth: study.scores, notices: study.notices, files: study.files, homework: id => id ? work.homework(id) : work.homeworks(), result, mine: mine.mine};
const PAGES = {student: {...SHARED, home, class: study.classroom, weak: study.weak, drill: study.weak, videos: study.videos, questions: work.questions, notebook: work.notebook, exam, wrong: wrongs},
  parent: {...SHARED, home: mine.glance, report: mine.report}};

/** 내 자료를 다시 읽는다: 이름과 반, 볼 시험, 그림을 읽는 열쇠. */
async function fresh() { const got = await load(() => api('/api/home/student/me')); return got && take(store(got)); }
function take(got) {
  me = got; read = Date.now(); net.key = got.key || ''; net.child = got.child || null;
  document.body.dataset.role = got.role;
  return got;
}
async function route() {
  document.querySelector('#bar')?.remove();
  const [name, id, spot] = location.hash.slice(1).split('/'), late = !me || Date.now() - read > 4 * 3600000;
  if (late) { const kept = me ? null : first(); if (kept) take(kept); else if (!await fresh()) return me || !who() ? null : closed(); }
  if (me.role === 'parent' ? !me.child : !me.student.track) return me.role === 'parent' ? (name === 'mine' ? mine.mine() : mine.alone(me)) : mine.choose();          // 이을 자녀가 없거나 분류가 없으면 그것부터
  const page = PAGES[me.role][name] || PAGES[me.role].home;
  if (late && name && name !== 'home') work.extra().then(got => got && tell(got.news));          // 주소로 바로 들어와도 새 소식 숫자를 붙인다
  return page(Number(id), Number(spot));
}
/** 새 로그인과 이어지지 않으면 말없이 성적분석으로 보낸다. 거기는 언제나 열려 있다. */
function closed() { location.replace('/test/'); }
/** 로그인하지 않았으면 첫 화면의 로그인 창으로 보내고, 로그인하면 보려던 화면으로 돌아온다. */
function toLogin() { remember(location.hash); location.replace('../#login'); }
async function start(event) {
  if (!who()) return toLogin();
  const at = await connect(Boolean(event));
  at.open ? route() : closed();
}
onSignedOut(() => { forget(); toLogin(); });
addEventListener('hashchange', route);
addEventListener('keydown', event => keys?.(event));
$('#leave').addEventListener('click', async () => { await leave(); location.href = '../'; });
start();
