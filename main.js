// 첫 화면: 분류 고르기, 표지, 한 주, 드라이브에서 온 시험지.
import {cover, KINDS, SHELF} from './covers.js';
import {lineArt, slide, weekDots} from './motion.js';

const $ = (query, root = document) => root.querySelector(query), $$ = (query, root = document) => [...root.querySelectorAll(query)];
const add = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(one => one !== null && one !== undefined)); return node; };

// ───────── 편입 · 내신 · 수능 ─────────
const TRACKS = ['transfer', 'school', 'csat'], keep = 'ox-track', tabs = $('#tabs'), classes = $('#classes');
const saved = (() => { try { return localStorage.getItem(keep); } catch { return null; } })();
let track = TRACKS.includes(saved) ? saved : 'transfer';
const art = lineArt($('#art'), track);
/** 고른 분류에 맞춰 왼쪽 그림, 수업의 표시, 로그인 주소가 함께 바뀐다. */
function choose(next, by = false) {
  track = next;
  tabs.style.setProperty('--now', TRACKS.indexOf(next));
  $$('button', tabs).forEach(one => one.setAttribute('aria-pressed', String(one.dataset.track === next)));
  art.to(next);
  const row = $(`[data-track=${next}]`, classes);
  classes.style.setProperty('--on', 1); classes.style.setProperty('--at', `${row.offsetTop + $('h3', row).offsetTop + 13}px`);
  $$('#go-in, #by-number').forEach(one => { one.href = `app/?track=${next}`; });
  if (!by) return;
  try { localStorage.setItem(keep, next); } catch { /* 저장이 막힌 브라우저에서는 이번에만 기억한다 */ }
  if (matchMedia('(min-width: 821px)').matches) $('#class').scrollIntoView({block: 'start'});
}
$$('button', tabs).forEach(one => { one.onclick = () => choose(one.dataset.track, true); });

const parent = $('#parent');
parent.onclick = () => { const open = parent.getAttribute('aria-expanded') !== 'true'; parent.setAttribute('aria-expanded', String(open)); $('#parent-say').hidden = !open; };

// ───────── 표지 ─────────
const byId = Object.fromEntries(SHELF.map(one => [one.id, one]));
const shelf = $('#shelf');
/** 누르면 그 줄 아래에 담긴 단원이 펼쳐진다. */
function group(kind) {
  const inner = add('div'), peek = add('div', {className: 'peek', id: `peek-${kind}`}, inner);
  const books = SHELF.filter(one => one.kind === kind).map(one => {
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
  return add('div', {className: 'row'}, add('h3', {}, kind === 'book' ? '책' : KINDS[kind]), add('div', {className: 'stack'}, ...books), peek);
}
shelf.append(...['book', 'weekly', 'test'].map(group));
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
async function papers() {
  const items = (await (await fetch('tests.json', {cache: 'no-cache'})).json()).items || [];
  if (!items.length) return;
  const list = $('#tests-list'), pick = $('#tests-pick'), groups = [...new Set(items.map(one => one.group))];
  const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}/${d}`; }, fresh = text => Date.now() - new Date(text) < 4 * 86400000;
  let now = '', all = false;
  const draw = () => {
    const rows = items.filter(one => !now || one.group === now), some = all ? rows : rows.slice(0, 6);
    list.replaceChildren(...some.map(one => add('li', {}, add('a', {href: one.url, target: '_blank', rel: 'noopener', className: fresh(one.date) ? 'new' : ''}, add('time', {dateTime: one.date}, day(one.date)), add('b', {}, one.title), add('span', {}, one.kind === 'form' ? '응시하기' : '열기')))));
    if (rows.length > some.length) list.append(add('li', {}, add('button', {type: 'button', className: 'link', onclick: () => { all = true; draw(); }}, `지난 시험지 ${rows.length - some.length}개 더 보기`)));
    if (groups.length > 1) pick.replaceChildren(...['', ...groups].map(name => { const node = add('button', {type: 'button', onclick: () => { now = name; all = false; draw(); }}, name || '모두'); node.setAttribute('aria-pressed', String(now === name)); return node; }));
  };
  draw();
  $('#tests').hidden = $('#to-tests').hidden = false;
  later();
}
papers().catch(() => {});                 // 목록이 없으면 자리를 숨긴 채로 둔다

// 구글 로그인은 열쇠가 있고 선생님 컴퓨터가 이어져 있을 때만 이름을 건다. 눌러도 안 되는 단추를 두지 않는다.
(async () => {
  const {url, google} = await (await fetch('connect.json', {cache: 'no-store'})).json(), outside = /(^|\.)oxchem\.co\.kr$|\.github\.io$/.test(location.hostname);
  let sample = false;
  if (!outside) sample = (await (await fetch('api/home/info')).json()).sample;
  if (!(sample || google && (url || !outside))) return;
  $('#go-text').textContent = 'Google로 로그인'; $('#g-mark').removeAttribute('hidden'); $('#by-number').hidden = false;
})().catch(() => {});
