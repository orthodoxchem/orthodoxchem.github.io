// 문제은행: 수능·내신·편입에서 학년, 학기, 과목, 단원을 골라 테스트를 만들고, 틀린 범위의 새 문항과 개념을 바로 본다. 나의 약점도 여기에서 그린다.
import {api, dialog, h, load, run, toast} from '/static/studio/lib.js';
import {countUp, onView, slide} from '../motion.js';

const ROOT = '/api/home/student', KEEP = 'ox-bank';
const get = path => load(() => api(ROOT + path)), post = (path, body = {}) => run(() => api(ROOT + path, {body}));
const btn = (label, onclick, kind = '') => h('button', {type: 'button', class: `btn ${kind}`, onclick}, label);
const day = text => { const [, m, d] = text.slice(0, 10).split('-').map(Number); return `${m}/${d}`; };
const commas = value => value.toLocaleString('ko-KR'), percent = one => Math.round(one.right / one.count * 100);
const uniq = list => [...new Set(list)];
const time = count => Math.max(5, Math.round(count * 1.6 / 5) * 5);           // 한 문항에 1분 36초쯤. 수능 통합과학이 25문항 40분이다
const busy = async work => { const page = document.querySelector('main'); page.classList.add('busy'); try { return await work(); } finally { page.classList.remove('busy'); } };
/** 맞은 비율 막대. */
const bar = one => onView(h('div', {class: percent(one) < 60 ? 'unit weak' : 'unit'}, h('span', {}, one.name), h('b', {}, `${one.right} / ${one.count}`), h('i', {style: `--rate:${percent(one)}%`})));
const line = one => onView(h('span', {class: 'line', style: `--me:${percent(one)}%`, role: 'img', 'aria-label': `정답률 ${percent(one)}%`}, h('i', {class: 'mine'})));

export default function pages({show, frame, fill, practice}) {
  // ───────── 범위 고르기 ─────────
  async function bank() {
    const [data, tests, weak, stars] = await Promise.all([get('/bank'), get('/tests'), get('/weak'), get('/stars')]);
    if (!data || !tests || !weak || !stars) return;
    frame(true);
    if (!data.rows.length) return show(h('h1', {}, '문제은행'), h('p', {class: 'sub'}, '선생님이 문항을 승인하면 여기에 단원이 나타납니다.'));
    const S = {track: data.track, grade: '', term: '', subject: '', units: [], kinds: null, levels: [], count: 10, timed: true, ...(() => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } })()};
    const picked = new Set(S.units), rate = new Map(weak.units.map(one => [one.code, one])), open = new Set();
    const save = () => { S.units = [...picked]; try { localStorage.setItem(KEEP, JSON.stringify(S)); } catch { /* 저장이 막혀 있으면 이번에만 기억한다 */ } };
    const plan = h('div', {class: 'plan'}), tree = h('div', {class: 'tree'}), make = h('aside', {class: 'make', 'aria-label': '테스트 만들기'}), tabs = h('div', {class: 'courses', role: 'group', 'aria-label': '무엇을 준비하나요'});
    const rows = () => data.rows.filter(one => one.track === S.track), units = () => data.subjects[S.subject].units;

    /** 위에서 고른 것에 맞지 않는 아래 선택은 첫 번째 것으로 바꾼다. */
    const settle = () => {
      if (!rows().length) S.track = data.rows[0].track;
      const grades = uniq(rows().map(one => one.grade)); if (!grades.includes(S.grade)) S.grade = grades[0];
      const terms = uniq(rows().filter(one => one.grade === S.grade).map(one => one.term)); if (!terms.includes(S.term)) S.term = terms[0];
      const subjects = rows().find(one => one.grade === S.grade && one.term === S.term).subjects;
      if (!subjects.includes(S.subject)) S.subject = subjects.find(code => data.scope.some(unit => unit.startsWith(`${code}-`))) || subjects[0];
      const have = new Set(units().flatMap(one => one.parts.map(part => part.code)));
      for (const code of [...picked]) if (!have.has(code)) picked.delete(code);
      if (!S.kinds) S.kinds = [...data.usual[S.track] || []].map(name => typeof name === 'number' ? name : data.kinds.indexOf(name));
      return {grades, terms, subjects};
    };
    const line3 = (name, values, now, set, label = value => value) => values.length === 1 && !values[0] ? null : h('div', {class: 'pick'}, h('span', {}, name), h('div', {class: 'chips'}, values.map(value => h('button', {type: 'button', 'aria-pressed': String(value === now), onclick: () => { set(value); draw(); }}, label(value)))));
    const count = (cells, levels = S.levels, kinds = S.kinds) => cells.reduce((sum, n, i) => sum + ((!levels.length || levels.includes(i >> 2)) && (!kinds.length || kinds.includes(i & 3)) ? n : 0), 0);
    const cells = () => { const out = Array(16).fill(0); for (const unit of units()) for (const part of unit.parts) if (picked.has(part.code)) part.n.forEach((n, i) => { out[i] += n; }); return out; };
    /** 서버에 보낼 범위. 단원 하나를 다 골랐으면 단원 번호 하나로 줄인다. */
    const scope = () => units().flatMap(unit => unit.parts.every(part => picked.has(part.code)) ? [unit.code] : unit.parts.filter(part => picked.has(part.code)).map(part => part.code));

    const draw = () => {
      const {grades, terms, subjects} = settle();
      tabs.querySelectorAll('button').forEach(one => one.toggleAttribute('aria-current', one.value === S.track)); slide(tabs, tabs.querySelector('[aria-current]'), false);
      fill(plan, line3(S.track === 'transfer' ? '과정' : '학년', grades, S.grade, value => { S.grade = value; }), line3('학기', terms, S.term, value => { S.term = value; }), line3('과목', subjects, S.subject, value => { S.subject = value; }, code => data.subjects[code].name));
      drawTree(); drawMake(); save();
    };
    const toggle = (parts, on) => { parts.forEach(part => on ? picked.add(part.code) : picked.delete(part.code)); drawTree(); drawMake(); save(); };
    const mark = code => { const one = rate.get(code); return one && one.count > 1 && percent(one) < 60 ? h('em', {}, `내 정답률 ${percent(one)}%`) : null; };
    const box = (label, parts, name) => { const on = parts.filter(part => picked.has(part.code)).length, input = h('input', {type: 'checkbox', checked: on === parts.length, 'aria-label': name, onchange: () => toggle(parts, on < parts.length)}); input.indeterminate = on > 0 && on < parts.length; return h('label', {class: 'c'}, input, label); };
    const drawTree = () => {
      const all = units().flatMap(unit => unit.parts), full = all.every(part => picked.has(part.code));
      fill(tree, h('div', {class: 'title'}, h('h2', {}, '단원'), h('button', {type: 'button', class: 'link', onclick: () => toggle(all, !full)}, full ? '모두 빼기' : '모두 고르기')),
        units().map(unit => { const shown = open.has(unit.code), n = unit.parts.reduce((sum, part) => sum + count(part.n), 0), weakest = unit.parts.some(part => mark(part.code));
          return h('div', {class: 'branch'}, h('div', {class: 'big'}, box(h('b', {}, unit.name), unit.parts, unit.name), weakest && !shown ? h('em', {}, '약한 곳 있음') : null, h('span', {}, `${commas(n)}문항`),
            unit.parts.length > 1 ? h('button', {type: 'button', class: 'more', 'aria-expanded': String(shown), 'aria-label': `${unit.name} 소단원 ${shown ? '접기' : '펼치기'}`, onclick: () => { shown ? open.delete(unit.code) : open.add(unit.code); drawTree(); }}) : h('i')),
            shown ? h('div', {class: 'twigs'}, unit.parts.map(part => h('div', {}, box(h('span', {}, part.name), [part], part.name), mark(part.code), h('span', {}, commas(count(part.n)))))) : null); }));
    };
    const some = (name, list, now, total, set, order = list.map((_, i) => i)) => { const shown = order.map(i => [list[i], i, total(i)]).filter(([, i, n]) => n || now.includes(i)); return shown.length ? h('div', {class: 'cond'}, h('h3', {}, name), h('div', {class: 'chips'}, shown.map(([label, i, n]) => h('button', {type: 'button', 'aria-pressed': String(now.includes(i)), onclick: () => { set(now.includes(i) ? now.filter(one => one !== i) : [...now, i].sort()); drawTree(); drawMake(); save(); }}, label, h('small', {}, commas(n)))))) : null; };
    const pick = (name, values, now, set) => h('div', {class: 'cond'}, h('h3', {}, name), h('div', {class: 'amount', role: 'group', 'aria-label': name}, values.map(([value, label]) => h('button', {type: 'button', 'aria-pressed': String(value === now), onclick: () => { set(value); drawMake(); save(); }}, label))));
    const go = btn('', async () => {
      go.disabled = true;
      const got = await busy(() => post('/tests', {units: scope(), count: Math.min(S.count, count(cells())), minutes: S.timed ? time(S.count) : 0, levels: S.levels, kinds: S.kinds}));
      go.disabled = false;
      if (got) location.hash = `#test/${got.id}`;
    }, 'main');
    const keep = h('button', {type: 'button', class: 'link', onclick: async () => { const got = await post('/bank/scope', {units: scope()}); if (got) { data.scope = got.scope; toast('시험 범위로 정했습니다. 오늘의 문항이 이 범위에서 나옵니다.'); drawMake(); } }});
    const drawMake = () => {
      const now = cells(), n = count(now), sum = picked.size ? now : units().flatMap(unit => unit.parts).reduce((out, part) => out.map((value, i) => value + part.n[i]), Array(16).fill(0)), chosen = scope(), same = chosen.length && chosen.length === data.scope.length && chosen.every(one => data.scope.includes(one));
      go.textContent = !picked.size ? '단원을 골라 주세요' : !n ? '이 조건의 문항이 없습니다' : `${Math.min(S.count, n)}문항 테스트 만들기`; go.disabled = !n;
      keep.textContent = same ? '지금 시험 범위입니다' : '이 범위를 내 시험 범위로'; keep.disabled = !picked.size || same;
      fill(make, h('p', {class: 'have'}, countNow(picked.size ? n : count(sum)), h('small', {}, picked.size ? '고른 문항' : `${data.subjects[S.subject].name} 문항`)),
        some('유형', data.kinds, S.kinds, i => count(sum, S.levels, [i]), list => { S.kinds = list; }), some('난이도', data.levels, S.levels, i => count(sum, [i], S.kinds), list => { S.levels = list; }, [1, 2, 3, 0]),
        pick('문항 수', [5, 10, 20, 30].map(one => [one, String(one)]), S.count, value => { S.count = value; }), pick('시간', [[true, `${time(S.count)}분`], [false, '재지 않기']], S.timed, value => { S.timed = value; }),
        h('div', {class: 'do'}, go), h('p', {class: 'keep'}, keep));
    };
    const countNow = value => h('b', {}, commas(value));
    tabs.append(...['csat', 'school', 'transfer'].map(key => data.tracks.find(one => one.key === key)).map(one => h('button', {type: 'button', value: one.key, hidden: !data.rows.some(row => row.track === one.key), onclick: () => { if (S.track === one.key) return; S.track = one.key; S.kinds = null; draw(); }}, one.name)));
    const left = tests.items.filter(one => !one.done), done = tests.items.filter(one => one.done);
    show(h('div', {class: 'title top-line'}, h('h1', {}, '문제은행'), h('p', {class: 'muted'}, `풀 수 있는 문항 ${commas(data.total)}개`)), left.length ? h('section', {class: 'lines first'}, left.slice(0, 3).map(unfinished)) : null, tabs,
      h('div', {class: 'builder'}, h('div', {}, plan, tree), make),
      done.length ? h('section', {}, h('h2', {}, '내가 만든 테스트'), h('div', {class: 'past made'}, done.slice(0, 20).map(one => h('a', {href: `#done/${one.id}`}, h('time', {}, day(one.done)), h('span', {}, one.title), h('strong', {}, `${one.right} / ${one.count}`))))) : null,
      stars.items.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, `모아 둔 문항 ${stars.items.length}개`), btn('이어서 풀기', () => practice(stars.items.map(one => one.item_id)), 'small')), h('div', {class: 'past wrong'}, stars.items.slice(0, 30).map(one => h('button', {type: 'button', onclick: () => practice([one.item_id])}, h('span', {}, one.topic, h('small', {}, one.unit)), h('span', {class: 'muted'}, day(one.at)))))) : null);
    draw();
  }
  /** 만들어 놓고 아직 안 낸 테스트. 오늘 화면과 문제은행 화면 위에 나온다. */
  const unfinished = one => {
    const node = h('div', {class: 'row'}, h('h3', {}, '내 테스트'), h('div', {}, h('b', {}, one.title), h('p', {}, `${one.count}문항${one.minutes ? ` · ${one.minutes}분` : ''}`, ' · ', h('button', {type: 'button', class: 'link', onclick: async () => { const got = await run(() => api(`${ROOT}/tests/${one.id}`, {method: 'DELETE'})); if (got) { node.remove(); toast('지웠습니다.'); } }}, '지우기'))), h('a', {class: 'btn', href: `#test/${one.id}`}, '풀기'));
    return node;
  };

  // ───────── 틀린 범위 ─────────
  /** 시험 결과에 붙는 칸. from 은 results 나 tests, student 가 아니면 단추 없이 보기만 한다. */
  function missing(data, from, student) {
    if (!data.ranges) return null;
    const solve = async (no, name) => { const more = () => post(`/${from}/${data.id}/again`, no ? {no} : {}), got = await busy(more); if (got) practice(got.items, 0, {title: name, more}); };
    const table = (name, list) => list.filter(one => one.name !== '난이도 없음').length > 1 ? h('div', {}, h('h3', {}, name), h('div', {class: 'units'}, list.filter(one => one.name !== '난이도 없음').map(bar))) : null;
    const kinds = table('문항 유형', data.kinds), levels = table('난이도', data.levels);
    if (!data.ranges.length) return kinds || levels ? h('section', {class: 'gaps'}, h('h2', {}, '어떤 문제에 강한가'), h('div', {class: 'pair'}, kinds, levels)) : null;
    return h('section', {class: 'gaps'}, h('div', {class: 'title'}, h('h2', {}, '부족한 범위'), student ? btn('틀린 범위 새 문항 풀기', () => solve(null, '틀린 범위'), 'main noprint') : null),
      h('div', {class: 'gap-list'}, data.ranges.map(one => h('article', {}, h('div', {}, h('b', {}, one.name), h('p', {}, [one.big, one.count > 1 ? `${one.count}문항 가운데 ${one.count - one.right}문항 틀림` : '', `${one.numbers.join(', ')}번${one.count > 1 ? '' : ' 틀림'}`].filter(Boolean).join(' · ')), one.topics.length ? h('p', {class: 'topics'}, one.topics.slice(0, 4).join(', ')) : null),
        student ? h('div', {class: 'acts noprint'}, btn('개념 보기', () => study(`/${from}/${data.id}/study/${one.numbers[0]}`, () => solve(one.numbers[0], one.name))), btn('문제 풀기', () => solve(one.numbers[0], one.name))) : null))),
      kinds || levels ? h('div', {class: 'pair kinds'}, kinds, levels) : null, data.advice ? h('p', {class: 'advice'}, data.advice) : null);
  }

  // ───────── 개념 ─────────
  /** 확인 퀴즈 하나. 누르면 바로 맞았는지와 까닭이 나온다. */
  function quiz(one) {
    const why = h('p', {class: 'muted', hidden: true}), box = h('div', {class: 'options'}, one.options.map((label, i) => h('button', {type: 'button', onclick: event => {
      box.querySelectorAll('button').forEach((each, k) => { each.disabled = true; if (k + 1 === one.answer) each.classList.add('right'); else if (each === event.target) each.classList.add('missed'); });
      why.textContent = `${i + 1 === one.answer ? '맞습니다.' : '다시 보세요.'} ${one.e}`; why.hidden = false;
    }}, label)));
    return h('div', {class: 'quiz'}, h('b', {}, one.q), box, why);
  }
  /** 개념 창. path 는 어느 범위인지, solve 를 주면 읽은 뒤 바로 풀 수 있다. */
  async function study(path, solve = null) {
    const got = await busy(() => run(() => api(ROOT + path)));
    if (!got) return;
    const body = [got.cards.map(one => h('article', {class: 'card'}, one.title ? h('h3', {}, one.title) : null, h('div', {class: 'paper item', html: one.html}))),
      got.own.length ? h('div', {class: 'own'}, h('h3', {}, got.own[0].solution ? '해설로 다시 보기' : '이 문항에서 쓰는 개념'), got.own.map(one => h('div', {class: 'paper item', html: one.html}))) : null,
      got.quiz.length ? h('div', {class: 'own'}, h('h3', {}, '이해했는지 확인하기'), got.quiz.map(quiz)) : null].flat(3).filter(Boolean);
    const box = dialog(got.name, [got.big ? h('p', {class: 'muted'}, got.big) : null, body.length ? body : h('p', {}, got.locked ? '문항을 먼저 풀면 이 문항의 개념 설명이 열립니다.' : '이 범위는 문항의 해설로 공부하면 됩니다.'), body.length && got.locked ? h('p', {class: 'muted'}, '문항을 푼 뒤에는 그 문항의 개념 설명과 확인 퀴즈도 함께 나옵니다.') : null].filter(Boolean),
      solve ? [btn('이 범위 문제 풀기', () => { box.close(); solve(); }, 'main')] : []);
    box.classList.add('study'); box.scrollTop = 0;
  }

  // ───────── 나의 약점 ─────────
  async function weak() {
    const got = await get('/weak');
    if (!got) return;
    frame(true);
    const start = async one => { const more = () => post('/weak', one ? {unit: one.code} : {}), made = await busy(more); if (made) practice(made.items, 0, {title: one ? one.name : '약한 단원', more}); };
    const shaky = got.units.filter(one => one.right < one.count), first = shaky.find(one => one.have), firm = got.units.filter(one => one.right === one.count), rest = shaky.filter(one => one.have), few = rest.slice(0, 10);
    const row = one => h('button', {type: 'button', class: 'score-row', onclick: () => start(one)}, h('b', {}, one.name, h('small', {}, one.big || one.subject)), line(one), h('strong', {}, `${percent(one)}%`), h('span', {class: 'link'}, '풀기'));
    const empty = h('p', {class: 'ways'}, h('a', {class: 'btn main', href: '#bank'}, '문제은행에서 테스트 만들기'));
    show(h('div', {class: 'title top-line'}, h('h1', {}, '취약단원'), got.solved ? h('p', {class: 'muted'}, `지금까지 푼 문항 ${commas(got.solved)}개`) : null),
      first ? h('section', {class: 'worst first'}, h('div', {}, h('p', {}, '지금 먼저 풀 단원'), h('h2', {}, first.name), h('p', {class: 'sub'}, [first.big, `${first.count}문항 가운데 ${first.right}문항 맞힘`].filter(Boolean).join(' · ')), h('p', {class: 'ways'}, btn('이 단원 5문항', () => start(first), 'main'), shaky.filter(one => one.have).length > 1 ? btn('약한 세 단원 10문항', () => start(null)) : null)), h('strong', {}, countUp(h('b', {}, ''), percent(first), {unit: '%'})))
        : got.units.length ? [h('p', {class: 'lead first'}, '지금까지 푼 단원에는 약한 곳이 없습니다. 새 단원으로 넘어가도 좋습니다.'), empty] : [h('p', {class: 'sub'}, '테스트를 보거나 문제은행에서 몇 문항을 풀면 약한 단원이 여기에 모입니다.'), empty],
      rest.length ? h('section', {}, h('h2', {}, '약한 순서'), h('div', {class: 'score-list plain'}, few.map(row), rest.length > few.length ? h('button', {type: 'button', class: 'link more', onclick: event => event.currentTarget.replaceWith(...rest.slice(few.length).map(row))}, `${rest.length - few.length}단원 더 보기`) : null)) : null,
      got.kinds.length || got.levels.length ? h('section', {class: 'gaps'}, h('h2', {}, '어떤 문제에 약한가'), h('div', {class: 'pair kinds'}, got.kinds.length ? h('div', {}, h('h3', {}, '문항 유형'), h('div', {class: 'units'}, got.kinds.map(bar))) : null, got.levels.length ? h('div', {}, h('h3', {}, '난이도'), h('div', {class: 'units'}, got.levels.map(bar))) : null), got.advice ? h('p', {class: 'advice'}, got.advice) : null) : null,
      firm.length ? h('section', {}, h('h2', {}, '잘하고 있는 단원'), h('p', {class: 'firm'}, [...new Set(firm.map(one => one.name))].slice(0, 24).join(' · '))) : null);
  }

  /** 별: 나중에 다시 볼 문항으로 모아 둔다. */
  function star(q) {
    let on = Boolean(q.star);
    const node = h('button', {type: 'button', class: 'star', 'aria-pressed': String(on), onclick: async () => { on = !on; draw(); if (!await post(`/stars/${q.item_id}`, {on})) { on = !on; draw(); } }}, '');
    const draw = () => { node.setAttribute('aria-pressed', String(on)); node.textContent = on ? '모아 둠' : '모아 두기'; };
    draw();
    return node;
  }
  return {bank, weak, study, missing, unfinished, star};
}
