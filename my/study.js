// 성적, 반 분석, 취약단원, 공지, 강의 영상, 자료실. 모두 점과 선으로만 그린다: 빨강은 나, 회색은 반.
import {api, h, load, net, run, select, toast} from '/static/studio/lib.js';
import {trendChart} from '../chart.js';
import {fileCover, KINDS} from '../covers.js';
import {countUp, onView} from '../motion.js';
import {canShowPdf, drive, view} from '../viewer.js';

const get = path => load(() => api('/api/home/student' + path));
const btn = (label, onclick, kind = '') => h('button', {type: 'button', class: `btn ${kind}`, onclick}, label);
const day = text => { const [, m, d] = text.slice(0, 10).split('-').map(Number); return `${m}월 ${d}일`; };
const short = text => { const [, m, d] = text.slice(0, 10).split('-').map(Number); return `${m}/${d}`; };
const trim = value => String(Math.round(value * 10) / 10);
const local = shift => { const now = new Date(Date.now() + shift * 86400000); return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const megabytes = size => size === null ? '' : size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))}KB` : `${trim(size / 1024 / 1024)}MB`;

/** 0에서 100까지의 줄 위에 나(빨강)와 반(회색). */
const track = (mine, average) => onView(h('span', {class: 'line', style: `--me:${mine}%;--avg:${average ?? mine}%`, role: 'img', 'aria-label': `나 ${trim(mine)}${average === null || average === undefined ? '' : `, 반 평균 ${trim(average)}`}`},
  average === null || average === undefined ? null : h('i', {class: 'avg'}), h('i', {class: 'mine'})));
const who = () => h('p', {class: 'legend dots'}, h('span', {style: '--c:#c8102e'}, '나'), h('span', {style: '--c:#8d8e95'}, '반 평균'));
/** 단원 하나의 정답률 막대. */
const unit = one => onView(h('div', {class: one.right / one.count < .6 ? 'unit weak' : 'unit'}, h('span', {}, one.unit), h('b', {}, `${Math.round(one.right / one.count * 100)}%`), h('i', {style: `--rate:${one.right / one.count * 100}%`})));

export default function pages({show, frame, fill, practice, parent}) {
  // ───────── 성적 ─────────
  async function scores() {
    const got = await get('/growth');
    if (!got) return;
    frame(true);
    const mine = !parent(), total = got.wrong.left + got.wrong.done, shift = (new Date().getDay() + 6) % 7, days = Array.from({length: 28 + shift + 1}, (_, i) => local(i - 28 - shift));
    const row = one => h('a', {class: 'score-row', href: `#result/${one.id}`}, h('time', {}, short(one.date)), h('b', {}, one.title), one.rate === null ? h('span', {class: 'line none'}) : track(one.rate, one.average),
      h('strong', {}, one.rate === null ? '채점 중' : trim(one.rate)), h('small', {}, one.place ? `${one.people}명 중 ${one.place}번째` : ''));
    show(h('h1', {}, '성적'),
      got.trend.length > 1 ? h('section', {class: 'first'}, trendChart(got.trend, mine ? '나' : '점수')) : null,
      h('section', {class: got.trend.length > 1 ? '' : 'first'}, h('div', {class: 'title'}, h('h2', {}, '본 테스트'), got.exams.length ? mine ? who() : h('p', {class: 'sub'}, '누르면 성적분석표가 열립니다') : null), got.exams.length ? h('div', {class: 'score-list'}, got.exams.map(row)) : h('p', {class: 'sub'}, '아직 본 테스트가 없습니다. 첫 테스트를 보면 여기에 쌓입니다.')),
      got.units.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '단원별 정답률'), mine ? h('a', {class: 'link', href: '#weak'}, '약한 단원 풀기') : null), h('div', {class: 'units two-up'}, got.units.map(unit))) : null,
      h('section', {class: 'pair'}, h('div', {}, h('h2', {}, '틀린 문항 정복'), h('p', {class: 'big'}, countUp(h('b', {}, ''), got.wrong.done), h('small', {}, `/ ${total}문항`)), got.reasons.length ? h('div', {class: 'whys'}, got.reasons.map(one => h('p', {}, h('span', {}, one.reason), h('b', {}, `${one.count}번`)))) : h('p', {class: 'sub'}, mine ? '틀린 까닭을 골라 두면 무엇을 고쳐야 할지 여기에서 보입니다.' : '틀린 문항을 다시 풀어 두 번 이어서 맞히면 정복입니다.')),
        h('div', {}, h('h2', {}, '다시 푼 날'), h('div', {class: 'calendar', role: 'img', 'aria-label': `최근 5주 동안 ${Object.keys(got.days).length}일 풀었습니다`}, ['월', '화', '수', '목', '금', '토', '일'].map(name => h('span', {}, name)), days.map(one => h('i', {class: !got.days[one] ? '' : got.days[one] >= 5 ? 'full' : 'some', title: `${day(one)} ${got.days[one] || 0}문항`}, String(Number(one.slice(8)))))),
          h('p', {class: 'sub'}, got.streak > 1 ? `${got.streak}일째 이어서 풀고 있습니다.` : '하루 5문항이면 칸이 까맣게 찹니다.'))));
  }

  // ───────── 반 분석 ─────────
  /** 점 하나가 한 사람. 10점 칸마다 쌓이고 내 점만 빨갛다. */
  function crowd(exam) {
    const most = Math.max(...exam.bins), size = Math.max(9, Math.min(26, Math.floor(190 / most))), node = h('div', {class: 'crowd', style: `--size:${size}px;--avg:${exam.average}%`, role: 'img', 'aria-label': `점수 분포. ${exam.bins.map((count, i) => count ? `${i * 10}점대 ${count}명` : '').filter(Boolean).join(', ')}. 나는 ${trim(exam.rate)}점`});
    let turn = 0;
    fill(node, h('div', {class: 'bins'}, exam.bins.map((count, i) => h('div', {}, h('span', {class: 'people'}, Array.from({length: count}, (_, k) => h('i', {class: i === exam.bin && k === count - 1 ? 'mine' : '', style: `--d:${(turn += 1) * 45}ms`}, i === exam.bin && k === count - 1 ? h('b', {}, '나') : null))), h('small', {}, i === 9 ? '90–100' : `${i * 10}`)))), h('span', {class: 'mean'}, h('b', {}, `평균 ${trim(exam.average)}`)));
    return onView(node);
  }
  async function classroom(id) {
    const got = await get(`/class${id ? `?exam=${id}` : ''}`);
    if (!got) { if (id) location.hash = '#class'; return; }
    frame(true);
    const exam = got.exam;
    if (!exam) return show(h('h1', {}, '반 분석'), h('p', {class: 'sub'}, '테스트를 한 번 보면 반에서의 내 자리와 반 평균이 나옵니다.'));
    const choose = got.exams.length > 1 ? h('div', {class: 'which'}, select(got.exams.map(one => [one.id, `${short(one.date)} ${one.title}`]), exam.id, value => { location.hash = `#class/${value}`; })) : h('p', {class: 'sub'}, `${day(exam.date)} ${exam.title}`);
    if (!exam.place) return show(h('h1', {}, '반 분석'), choose, h('section', {class: 'first'}, h('p', {class: 'lead'}, `이 테스트는 지금까지 ${exam.people}명이 봤습니다. ${got.need}명부터 반 평균과 분포가 나옵니다.`), h('p', {}, h('a', {class: 'btn main', href: `#result/${exam.id}`}, '내 결과 보기'))));
    const gap = Math.round((exam.rate - exam.average) * 10) / 10, units = [...exam.units].sort((a, b) => (a.rate - a.average) - (b.rate - b.average));
    const miss = exam.questions.filter(one => one.correct === false && one.rate >= 50).sort((a, b) => b.rate - a.rate).slice(0, 5);
    show(h('h1', {}, '반 분석'), choose,
      h('section', {class: 'facts first'}, h('div', {}, h('span', {}, '내 점수'), h('strong', {class: 'mine'}, countUp(h('b', {}, ''), exam.rate))), h('div', {}, h('span', {}, '반 평균'), h('strong', {}, countUp(h('b', {}, ''), exam.average)), h('small', {}, gap === 0 ? '평균과 같음' : `나와 ${trim(Math.abs(gap))}점 차이`)),
        h('div', {}, h('span', {}, '반에서'), h('strong', {}, countUp(h('b', {}, ''), exam.place, {unit: '번째'})), h('small', {}, `${exam.people}명이 봄`))),
      h('section', {}, h('h2', {}, '점수 분포'), crowd(exam)),
      units.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '단원별로 견주기'), who()), h('div', {class: 'score-list plain'}, units.map(one => h('div', {class: 'score-row'}, h('b', {}, one.unit), track(one.rate, one.average), h('strong', {}, `${trim(Math.round(one.rate))}%`), h('small', {}, `반 ${Math.round(one.average)}%`))))) : null,
      h('section', {}, h('div', {class: 'title'}, h('h2', {}, '문항별 반 정답률'), h('p', {class: 'legend dots'}, h('span', {style: '--c:#0a0a0a'}, '내가 맞힌 문항'), h('span', {style: '--c:#c8102e'}, '내가 틀린 문항'))),
        onView(h('div', {class: 'columns', style: `--n:${exam.questions.length}`}, exam.questions.map((one, i) => h('a', {href: `#result/${exam.id}/${one.no}`, class: one.correct === false ? 'x' : '', style: `--rate:${one.rate / 100};--d:${i * 25}ms`, 'aria-label': `${one.no}번, 반 정답률 ${Math.round(one.rate)}%, 나는 ${one.correct ? '맞음' : '틀림'}`}, h('em', {}, String(Math.round(one.rate))), h('i', {}), h('span', {}, String(one.no)))))),
        miss.length ? h('div', {class: 'missed-list'}, h('h3', {}, '반은 맞혔는데 나는 틀린 문항'), h('div', {class: 'score-list plain'}, miss.map(one => h('a', {class: 'score-row wide', href: `#result/${exam.id}/${one.no}`}, h('b', {}, `${one.no}번 ${one.topic || one.unit}`), h('strong', {}, `반 ${Math.round(one.rate)}%`), h('span', {class: 'link'}, '해설 보기'))))) : null));
  }

  // ───────── 취약단원 ─────────
  async function weak() {
    const got = await get('/units');
    if (!got) return;
    frame(true);
    let count = 5;
    const start = async unit => { const page = document.querySelector('main'); page.classList.add('busy'); const made = await run(() => api('/api/home/student/drill', {body: {unit, count}})); page.classList.remove('busy'); if (made) made.items.length ? practice(made.items) : toast('이 단원에는 더 낼 문항이 없습니다.'); };
    const tested = got.items.filter(one => one.count), fresh = got.items.filter(one => !one.count), rate = one => one.right / one.count * 100, first = tested.find(one => rate(one) < 100);
    const amount = h('div', {class: 'amount', role: 'group', 'aria-label': '한 번에 풀 문항 수'}, [5, 10, 20].map(n => h('button', {type: 'button', 'aria-pressed': String(n === count), onclick: event => { count = n; amount.querySelectorAll('button').forEach(one => one.setAttribute('aria-pressed', String(one === event.target))); if (go) go.textContent = `${n}문항 풀기`; }}, `${n}문항`)));
    const go = first ? btn('5문항 풀기', () => start(first.code), 'main') : null, subjects = [...new Set(fresh.map(one => one.subject))];
    const chips = list => h('div', {class: 'more-units'}, list.map(one => h('button', {type: 'button', onclick: () => start(one.code)}, one.name)));
    show(h('div', {class: 'title top-line'}, h('h1', {}, '취약단원'), got.items.length ? amount : null),
      first ? h('section', {class: 'worst first'}, h('div', {}, h('p', {}, '지금 먼저 풀 단원'), h('h2', {}, first.name), h('p', {class: 'sub'}, `테스트에 나온 ${first.count}문항 가운데 ${first.right}문항을 맞혔습니다.`), go), h('strong', {}, countUp(h('b', {}, ''), Math.round(rate(first)), {unit: '%'})))
        : tested.length ? h('p', {class: 'lead first'}, '지금까지 나온 단원을 모두 맞혔습니다. 아직 안 나온 단원을 풀어 보세요.') : h('p', {class: 'sub'}, got.items.length ? '테스트를 보면 약한 단원이 맨 위에 옵니다. 지금은 아래에서 골라 풀 수 있습니다.' : '선생님이 문항을 준비하면 단원이 나타납니다.'),
      tested.length ? h('section', {}, h('h2', {}, '약한 순서'), h('div', {class: 'score-list plain'}, tested.map(one => h('button', {type: 'button', class: 'score-row', onclick: () => start(one.code)}, h('b', {}, one.name, h('small', {}, one.subject)), track(rate(one)), h('strong', {}, `${Math.round(rate(one))}%`), h('span', {class: 'link'}, '풀기'))))) : null,
      fresh.length ? h('section', {}, h('h2', {}, '아직 테스트에 안 나온 단원'), subjects.map(name => h('div', {class: 'by-subject'}, subjects.length > 1 ? h('h3', {}, name) : null, chips(fresh.filter(one => one.subject === name))))) : null);
  }

  // ───────── 공지 ─────────
  const notice = one => h('article', {class: one.new ? 'notice new' : 'notice'}, h('time', {}, day(one.created)), h('div', {}, h('h3', {}, one.title, one.new ? h('em', {}, '새 공지') : null), one.text ? h('p', {}, one.text) : null, one.link ? h('p', {}, h('a', {class: 'link', href: one.link, target: '_blank', rel: 'noopener noreferrer'}, '열어 보기')) : null));
  async function notices() {
    const got = await get('/notices');
    if (!got) return;
    frame(true, {notices: 0});
    show(h('h1', {}, '공지'), got.items.length ? h('section', {class: 'first'}, got.items.map(notice)) : h('p', {class: 'sub'}, '아직 올라온 공지가 없습니다. 새 공지가 오르면 왼쪽 메뉴에 빨간 숫자가 붙습니다.'));
  }

  // ───────── 강의 영상 ─────────
  /** 새 소식 숫자를 하나 줄인다. */
  const read1 = name => document.querySelectorAll(`[data-news=${name}]`).forEach(mark => { const left = Number(mark.textContent) - 1; mark.textContent = left; mark.hidden = left < 1; });
  /** 유튜브 미리보기 그림. 그림이 없는 영상은 제목으로 그린다. */
  function still(one) {
    const node = h('span', {class: 'still'}, h('em', {}, one.title), h('i', {class: 'play', 'aria-hidden': 'true'}), one.length ? h('small', {}, one.length) : null);
    if (!one.code.startsWith('sample')) { const image = new Image(); image.alt = ''; image.onload = () => { if (image.naturalWidth > 120) { node.prepend(image); node.classList.add('real'); } }; image.src = `https://i.ytimg.com/vi/${one.code}/mqdefault.jpg`; }
    return node;
  }
  const clip = one => h('a', {class: one.new ? 'clip new' : one.watched ? 'clip watched' : 'clip', href: `#videos/${one.id}`}, still(one), h('b', {}, one.title), h('small', {}, [one.date ? short(one.date) : '', one.watched ? '봤음' : ''].filter(Boolean).join(' · ')));
  async function videos(id) {
    const got = await get('/videos');
    if (!got) return;
    frame(true);
    const now = got.items.find(one => one.id === id), lists = [...new Set(got.items.map(one => one.list))];
    if (!now) return show(h('h1', {}, '강의 영상'), got.items.length ? lists.map((name, i) => h('section', {class: i ? 'shelf' : 'shelf first'}, lists.length > 1 ? h('h2', {}, name || '따로 올린 영상') : null, h('div', {class: 'clips'}, got.items.filter(one => one.list === name).map(clip)))) : h('p', {class: 'sub'}, '아직 올라온 영상이 없습니다. 선생님이 유튜브에 올리면 저절로 나타납니다.'));
    const same = got.items.filter(one => one.list === now.list).sort((a, b) => a.place - b.place || a.id - b.id), at = same.indexOf(now), next = same[at + 1];
    show(h('p', {}, h('a', {class: 'link', href: '#videos'}, '강의 영상')), h('div', {class: 'screen'}, now.code.startsWith('sample') ? h('p', {}, '샘플에는 실제 영상이 없습니다. 유튜브 재생목록을 이으면 이 자리에서 재생됩니다.')
      : h('iframe', {src: `https://www.youtube-nocookie.com/embed/${now.code}?rel=0&playsinline=1`, title: now.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin'})),
      h('div', {class: 'title'}, h('h1', {class: 'small'}, now.title), next ? h('a', {class: 'btn', href: `#videos/${next.id}`}, '다음 영상') : null),
      h('p', {class: 'sub'}, [now.date ? day(now.date) : '', now.length].filter(Boolean).join(' · ')),
      same.length > 1 ? h('section', {}, h('h2', {}, now.list || '다른 영상'), h('div', {class: 'clips', style: 'margin-top:18px'}, same.filter(one => one !== now).map(clip))) : null);
    if (now.new) read1('videos');
    if (!now.watched) api(`/api/home/student/videos/${now.id}`, {body: {}}).catch(() => {});
  }

  // ───────── 자료실 ─────────
  const picture = one => ['png', 'jpg'].includes(one.type), shows = one => one.url || one.type === 'pdf' || picture(one);
  /** 구글 서버가 직접 내주는 파일의 주소. 구글폼은 파일이 아니다. */
  const source = one => one.type === 'form' ? null : `/api/home/student/files/${one.url ? `drive/${one.ref}` : one.id}`;
  const address = (one, view) => one.url || `/api/home/student/files/${one.id}${view ? '?view=1' : ''}`;
  /** 표지를 누르면 이 화면 위에서 바로 본다. 창 안에서 못 여는 파일과 휴대폰의 PDF는 새 창으로 연다. */
  function look(one, event) {
    const known = one.url ? drive(one.url) : null, path = net.blob && source(one);
    if (path && !(known && one.type === 'pdf' && !canShowPdf())) { event.preventDefault(); return view({title: one.title, file: net.blob(path), other: known?.src}); }          // 휴대폰에서 드라이브 PDF는 드라이브 화면이 가장 잘 보인다
    const shown = known || (picture(one) || one.type === 'pdf' && canShowPdf() ? {src: address(one, true), download: address(one), image: picture(one)} : null);
    if (!shown) return;
    event.preventDefault(); view({title: one.title, open: address(one, true), ...shown});
  }
  async function take(one, event) {
    if (!net.blob || !source(one)) return;
    event.preventDefault(); toast('내려받는 중입니다.');
    const got = await run(() => net.blob(source(one)));
    if (got) h('a', {href: got.url, download: got.name}).click();
  }
  /** 표지 한 장과 이름. 표지를 누르면 열고, 아래 글자로 내려받는다. */
  function book(one, small = false) {
    const read = () => {
      if (one.url) api('/api/home/student/files/seen', {body: {ref: one.ref}}).catch(() => {});
      if (node.classList.contains('new')) read1('files');
      node.classList.remove('new');
    }, node = h('article', {class: one.new ? 'file new' : 'file'},
      h('a', {class: 'open', href: address(one, true), target: shows(one) ? '_blank' : null, rel: 'noopener', onclick: event => { read(); look(one, event); }, 'aria-label': `${one.title} 열기`}, fileCover(one)),
      h('b', {}, one.title), h('small', {}, [short(one.date), megabytes(one.size)].filter(Boolean).join(' · ')), small || one.url && !drive(one.url)?.download ? null : h('a', {class: 'link', href: one.url ? drive(one.url).download : address(one), download: '', onclick: event => { read(); take(one, event); }}, '내려받기'));
    return node;
  }
  async function files() {
    const got = await get('/files');
    if (!got) return;
    frame(true);
    const kinds = Object.keys(KINDS).filter(kind => got.items.some(one => one.kind === kind)), shelf = h('div');
    let only = '';
    const draw = () => fill(shelf, kinds.filter(kind => !only || kind === only).map(kind => h('section', {class: 'shelf'}, h('h2', {}, KINDS[kind]), h('div', {class: 'files'}, got.items.filter(one => one.kind === kind).map(one => book(one))))));
    const pick = h('div', {class: 'chips'}, [['', '모두'], ...kinds.map(kind => [kind, KINDS[kind]])].map(([kind, name]) => h('button', {type: 'button', 'aria-pressed': String(kind === only), onclick: event => { only = kind; pick.querySelectorAll('button').forEach(one => one.setAttribute('aria-pressed', String(one === event.target))); draw(); }}, name)));
    draw();
    show(h('h1', {}, '자료실'), got.items.length ? [kinds.length > 1 ? pick : null, shelf] : h('p', {class: 'sub'}, '아직 올라온 자료가 없습니다. 선생님이 올리면 바로 나타납니다.'));
  }
  return {scores, unit, classroom, weak, notices, notice, videos, files, book, newest: () => Promise.all([get('/files'), get('/growth')])};
}
