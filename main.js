// 첫 화면: 분류 고르기, 로그인 창, 표지, 한 주, 드라이브에서 온 시험지.
import {cover, KINDS, SHELF} from './covers.js';
import {openLogin} from './login.js';
import {lineArt, slide, weekDots} from './motion.js';
import {connect, forget, leave, store, warm, who} from './session.js';
import {drive, view} from './viewer.js';
import {api, toast} from '/static/studio/lib.js';

const $ = (query, root = document) => root.querySelector(query), $$ = (query, root = document) => [...root.querySelectorAll(query)];
const add = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(one => one !== null && one !== undefined)); return node; };

// ───────── 편입 · 내신 · 수능 ─────────
const TRACKS = ['transfer', 'school', 'csat'], keep = 'ox-track', tabs = $('#tabs'), classes = $('#classes');
const saved = (() => { try { return localStorage.getItem(keep); } catch { return null; } })();
let track = TRACKS.includes(saved) ? saved : 'transfer';
const art = lineArt($('#art'), track);
/** 고른 분류에 맞춰 왼쪽 그림과 수업의 표시가 함께 바뀐다. */
function choose(next, by = false) {
  track = next;
  tabs.style.setProperty('--now', TRACKS.indexOf(next));
  $$('button', tabs).forEach(one => one.setAttribute('aria-pressed', String(one.dataset.track === next)));
  art.to(next);
  const row = $(`[data-track=${next}]`, classes);
  classes.style.setProperty('--on', 1); classes.style.setProperty('--at', `${row.offsetTop + $('h3', row).offsetTop + 13}px`);
  if (!by) return;
  try { localStorage.setItem(keep, next); } catch { /* 저장이 막힌 브라우저에서는 이번에만 기억한다 */ }
  if (matchMedia('(min-width: 821px)').matches) $('#class').scrollIntoView({block: 'start'});
}
$$('button', tabs).forEach(one => { one.onclick = () => choose(one.dataset.track, true); });

// ───────── 로그인 ─────────
const goIn = $('#go-in'), under = $('#under');
let mine = who();
/** 로그인해 있으면 단추가 내 화면으로 가는 길이 된다. */
function door() {
  goIn.textContent = !mine ? '로그인' : mine.role === 'parent' ? '자녀 성적 보기' : `${mine.name || '내'} 화면으로`;
  goIn.href = mine ? 'my/' : '#login';
  under.textContent = mine ? '로그아웃' : '처음이면 가입하기';
  if (mine) under.classList.remove('wait');
}
const login = signup => openLogin({track, signup});
goIn.onclick = $('#take').onclick = event => { if (mine) return; event.preventDefault(); login(false); };
under.onclick = async () => { if (!mine) return login(true); await leave(); mine = null; door(); toast('로그아웃했습니다.'); };
$('#take').href = 'my/';
/** 선생님 화면은 문제은행이 있는 선생님 컴퓨터가 보여 준다. */
$('#teacher').onclick = event => { event.preventDefault(); if (matchMedia('(pointer: coarse)').matches) toast('선생님 화면은 문제은행을 켠 컴퓨터에서 열립니다.'); else location.href = location.port ? '/admin/' : 'http://localhost:8780/admin/'; };
function asked() { if (location.hash !== '#login' && location.hash !== '#join') return; const signup = location.hash === '#join'; history.replaceState(null, '', location.pathname); mine ? location.href = 'my/' : login(signup); }
door();
addEventListener('hashchange', asked); asked();
// 로그인해 있으면 표가 아직 살아 있는지 보고, 내 화면의 첫 자료를 미리 받아 둔다.
connect().then(async at => {
  under.classList.remove('wait');                                // 가입할 수 있는지 알고 나서 보인다. 먼저 보였다가 사라지지 않게
  if (!at.open) { goIn.href = $('#take').href = '/test/'; goIn.onclick = $('#take').onclick = null; under.hidden = !mine; if (!mine) return; goIn.textContent = '로그인'; return; }          // 새 로그인을 열기 전에는 지금 쓰는 성적분석으로 바로 간다
  ['my/', 'my/my.js', 'my/my.css', 'my/study.js', 'my/work.js', 'my/sheet.js', 'my/mine.js', 'my/bank.js', 'photos.js', 'chart.js'].forEach(href => document.head.append(add('link', {rel: 'prefetch', href})));
  if (!mine) return;
  warm();
  try { store(await api('/api/home/student/me')); mine = who(); } catch (error) { if (!error.signedOut) return; forget(); mine = null; }
  door();
});

// ───────── 표지 ─────────
const byId = Object.fromEntries(SHELF.map(one => [one.id, one]));
const shelf = $('#shelf');
const ROWS = {transfer: '편입', is: '통합과학', ch: '화학', weekly: KINDS.weekly, test: KINDS.test}, rowOf = one => one.kind !== 'book' ? one.kind : one.subject in ROWS ? one.subject : 'transfer';
/** 누르면 그 줄 아래에 담긴 단원이 펼쳐진다. */
function group(kind) {
  const inner = add('div'), peek = add('div', {className: 'peek', id: `peek-${kind}`}, inner);
  const books = SHELF.filter(one => rowOf(one) === kind).map(one => {
    const button = add('button', {type: 'button', className: 'book', id: `book-${one.id}`}, cover(one));
    button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', peek.id);
    button.onclick = () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      books.forEach(other => { const on = other === button && open; other.setAttribute('aria-expanded', String(on)); $('.cover', other).classList.toggle('play', on); });
      peek.classList.toggle('open', open);
      if (!open) return;
      const list = one.units ? add('ol', {}, ...one.units.map((name, i) => { const number = add('i', {}, String(one.first + i)); return add('li', {}, number, name); })) : null;
      inner.replaceChildren(add('div', {className: 'open-in'}, add('div', {}, add('h4', {}, one.title, one.sub ? add('small', {}, one.sub) : null), one.units ? add('p', {}, one.about) : null), one.units ? list : add('p', {style: 'margin:3px 0 0'}, one.about)));
      peek.scrollIntoView({block: 'nearest'});
    };
    return button;
  });
  return add('div', {className: 'row'}, add('h3', {}, ROWS[kind]), add('div', {className: 'stack'}, ...books), peek);
}
shelf.append(...Object.keys(ROWS).map(group));
$$('[data-covers]').forEach(box => box.append(...box.dataset.covers.split(' ').map(id => {
  const one = byId[id], button = add('button', {type: 'button', className: 'book', onclick: () => { const target = $(`#book-${id}`); if (target.getAttribute('aria-expanded') !== 'true') target.click(); target.scrollIntoView({block: 'center'}); }}, cover(one));
  button.setAttribute('aria-label', `${one.title} ${one.sub} 자세히 보기`);
  return button;
})));

weekDots($('#flow'));
choose(track);
new ResizeObserver(() => choose(track)).observe(classes);

// ───────── 메뉴 표시 ─────────
const menu = $('#menu'), links = () => $$('a:not([hidden])', menu);
function here() {
  const line = innerHeight * .4, parts = links().map(link => [link, $(link.getAttribute('href'))]), end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let now = end ? parts.at(-1)[0] : null;
  if (!now) for (const [link, part] of parts) if (part.getBoundingClientRect().top <= line) now = link;
  links().forEach(link => link.toggleAttribute('aria-current', link === now));
  slide(menu, now);
}
let waiting = false;
const later = () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; here(); }); };
addEventListener('scroll', later, {passive: true}); addEventListener('resize', later); document.fonts?.ready.then(later); here();

// ───────── 드라이브에서 온 시험지 ─────────
/** 시험지와 구글폼을 이 화면 위에 바로 연다. 창 안에서 열 수 없는 주소면 새 창으로 보낸다. */
function open(one, event) { const known = drive(one.url); if (known) { event.preventDefault(); view({title: one.title, open: one.url, ...known}); } }
async function papers() {
  let items = (await (await fetch('tests.json', {cache: 'no-cache'})).json()).items || [];
  const list = $('#tests-list'), pick = $('#tests-pick');
  const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}/${d}`; }, fresh = text => Date.now() - new Date(text) < 4 * 86400000;
  let now = '', all = false;
  const draw = () => {
    if (!items.length) return;
    $('#tests').hidden = $('#to-tests').hidden = false;
    const groups = [...new Set(items.map(one => one.group))], rows = items.filter(one => !now || one.group === now), some = all ? rows : rows.slice(0, 6);
    list.replaceChildren(...some.map(one => add('li', {}, add('a', {href: one.url, target: '_blank', rel: 'noopener', className: fresh(one.date) ? 'new' : '', onclick: event => open(one, event)}, add('time', {dateTime: one.date}, day(one.date)), add('b', {}, one.title), add('span', {}, one.kind === 'form' ? '응시하기' : '열기')))));
    if (rows.length > some.length) list.append(add('li', {}, add('button', {type: 'button', className: 'link', onclick: () => { all = true; draw(); }}, `지난 시험지 ${rows.length - some.length}개 더 보기`)));
    if (groups.length > 1) pick.replaceChildren(...['', ...groups].map(name => { const node = add('button', {type: 'button', onclick: () => { now = name; all = false; draw(); }}, name || '모두'); node.setAttribute('aria-pressed', String(now === name)); return node; }));
  };
  draw(); later();
  // 선생님 컴퓨터가 꺼져 있어도 드라이브에 방금 올린 시험지까지 보인다
  const at = await connect(), got = at.cloud ? await api('/api/home/tests') : null;
  if (got?.items.length) { items = got.items; draw(); later(); }
}
papers().catch(() => {});                 // 목록이 없으면 자리를 숨긴 채로 둔다
