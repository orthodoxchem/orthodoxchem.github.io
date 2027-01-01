// 성적분석표: 점수와 한마디, 흐름, 단원, 먼저 볼 곳, 확인할 것, 문항별 해설. 인쇄하면 그대로 A4 성적분석표가 된다.
import {h} from '/static/studio/lib.js';
import {trendChart} from '../chart.js';
import {tiles} from '../photos.js';
import {countUp, onView} from '../motion.js';

const trim = value => String(Math.round(value * 10) / 10);
const day = text => { const [y, m, d] = text.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const list = numbers => `${numbers.join(', ')}번`;

/** data 는 서버의 결과. tools 는 문항을 그리는 함수들(my.js), student 면 까닭 고르기와 질문, 다시 풀기가 함께 나온다. */
export function analysis(data, {student, spot, review, verdict, why, askNow, gaps = null, study = null}) {
  const my = data.sheet, wrong = data.questions.filter(q => q.correct === false), reviews = h('div', {class: 'reviews'}), keep = `ox-check-${data.id}`;
  const fact = (name, value, note = '') => h('div', {}, h('span', {}, name), h('b', {}, value), note ? h('small', {}, note) : null);
  const cell = q => h('button', {type: 'button', class: q.correct === false ? 'x' : q.correct ? 'done' : '', title: `${q.no}번 ${q.correct === false ? '틀림' : q.correct ? '맞음' : '채점 안 함'}${my.rates[q.no] === undefined ? '' : ` · 반 정답률 ${Math.round(my.rates[q.no])}%`}`, onclick: () => jump(q)}, String(q.no));
  const ticked = (() => { try { return new Set(JSON.parse(localStorage.getItem(keep)) || []); } catch { return new Set(); } })();
  const tick = (topic, on) => { on ? ticked.add(topic) : ticked.delete(topic); try { localStorage.setItem(keep, JSON.stringify([...ticked])); } catch { /* 저장이 막혀 있으면 이번에만 표시한다 */ } };

  // ───────── 문항별 해설 ─────────
  let only = wrong.length > 0 && !(spot && !wrong.some(q => q.no === spot));
  const one = q => h('article', {class: 'review', id: `q${q.no}`},
    h('div', {class: 'qhead'}, h('span', {class: 'no'}, String(q.no)), h('span', {class: 'muted'}, [q.topic || q.unit, my.rates[q.no] === undefined ? '' : `반 정답률 ${Math.round(my.rates[q.no])}%`].filter(Boolean).join(' · '))),
    q.html ? review(q, q.given) : null, verdict(q, data.locked),
    q.essay ? h('div', {}, q.photos?.length ? tiles(q.photos) : h('p', {class: 'muted'}, '올린 풀이 사진이 없습니다.'), q.essay.comment ? h('p', {class: 'guide teacher'}, h('b', {}, '선생님 말씀'), q.essay.comment) : null) : null,
    q.explanation ? h('div', {class: 'explain scroll', html: q.explanation}) : null, q.concept ? h('div', {class: 'explain concept'}, h('b', {}, '개념'), h('p', {}, q.concept)) : null,
    student && !data.locked && q.item_id && q.correct === false ? why(q) : null,
    student ? h('p', {class: 'askline noprint'}, study && q.correct === false ? h('button', {type: 'button', class: 'link', onclick: () => study(q)}, '개념 보기') : null, h('button', {type: 'button', class: 'link', onclick: () => askNow({item_id: q.item_id, about: `${data.title} ${q.no}번`})}, '이 문항 질문하기')) : null);
  const pick = h('div', {class: 'amount noprint', role: 'group', 'aria-label': '볼 문항'});
  const draw = () => {
    reviews.replaceChildren(...data.questions.filter(q => !only || q.correct === false).map(one));
    pick.replaceChildren(...[[true, `틀린 ${wrong.length}문항`], [false, '전체']].map(([value, name]) => h('button', {type: 'button', 'aria-pressed': String(only === value), onclick: () => { only = value; draw(); }}, name)));
  };
  const jump = q => { if (only && q.correct !== false) { only = false; draw(); } reviews.querySelector(`#q${q.no}`)?.scrollIntoView({block: 'start'}); };
  draw();

  const save = () => { const before = document.title; document.title = `${my.name} ${data.title} 성적분석표`; addEventListener('afterprint', () => { document.title = before; }, {once: true}); print(); };
  const node = h('div', {class: 'sheet'},
    h('header', {class: 'sheet-head'}, h('div', {}, h('p', {}, [my.academy, my.group, day(data.date)].filter(Boolean).join(' · ')), h('h1', {}, data.title), h('p', {class: 'whose'}, data.mine ? '내가 만든 테스트' : `${my.name} 학생 성적분석표`)), h('button', {type: 'button', class: 'btn small noprint', onclick: save}, 'PDF로 저장')),
    h('section', {class: 'top-score'}, h('p', {class: 'score'}, countUp(h('b', {}, ''), Math.round(data.score * 10) / 10), h('small', {}, `/ ${trim(data.total)}`)),
      h('div', {}, my.remark ? h('p', {class: 'remark'}, my.remark) : null, h('div', {class: 'mini'}, fact('맞힌 문항', `${my.right} / ${my.count}`), my.average === null ? null : fact('반 평균', trim(my.average)), my.place === null ? null : fact('반에서', `${my.place}번째`, `${my.people}명이 봄`)))),
    data.waiting ? h('p', {class: 'notice-line'}, `서술형 ${data.waiting}문항은 선생님이 채점하고 있습니다. 채점이 끝나면 점수에 더해집니다.`) : null,
    data.locked ? h('p', {class: 'notice-line'}, '정답과 해설은 선생님이 열면 볼 수 있습니다. 지금은 맞고 틀린 것만 보입니다.') : null,
    gaps,
    my.trend.length > 1 ? h('section', {}, h('h2', {}, '점수 흐름'), trendChart(my.trend, my.name)) : null,
    h('section', {class: 'pair parts'}, h('div', {}, h('h2', {}, '단원별 정답률'), h('div', {class: 'units', style: 'margin-top:18px'}, data.units.map(each => onView(h('div', {class: each.right / each.count < .6 ? 'unit weak' : 'unit'}, h('span', {}, each.unit), h('b', {}, `${each.right} / ${each.count}`), h('i', {style: `--rate:${each.right / each.count * 100}%`})))))),
      h('div', {}, h('h2', {}, '문항'), h('div', {class: 'marks cells', style: 'margin-top:18px'}, data.questions.map(cell)), h('p', {class: 'legend dots', style: 'margin-top:14px'}, h('span', {style: '--c:#0a0a0a'}, '맞음'), h('span', {style: '--c:#c8102e'}, '틀림')))),
    my.first.length && !data.ranges?.length ? h('section', {class: 'pair'}, h('div', {}, h('h2', {}, '먼저 볼 단원'), h('ol', {class: 'first-units'}, my.first.map(each => h('li', {}, h('b', {}, each.unit), h('span', {}, `${each.count}문항 가운데 ${each.missed}문항 틀림 (${list(each.numbers)})`, each.easy ? `. 반에서 대부분 맞힌 문항 ${each.easy}개` : ''))))),
      my.checks.length ? h('div', {}, h('h2', {}, '다시 확인할 것'), h('div', {class: 'checks'}, my.checks.map(each => h('label', {class: 'c'}, h('input', {type: 'checkbox', checked: ticked.has(each.topic), onchange: event => tick(each.topic, event.target.checked)}), h('span', {}, each.topic), h('small', {}, list(each.numbers)))))) : null) : null,
    student && !data.locked && wrong.some(q => q.item_id) ? h('p', {class: 'noprint', style: 'margin:30px 0 0'}, h('a', {class: 'btn main', href: '#wrong'}, '틀린 문항 다시 풀기')) : null,
    h('section', {class: 'explains'}, h('div', {class: 'title'}, h('h2', {}, data.locked ? '내 답' : '해설'), wrong.length && wrong.length < data.questions.length ? pick : null), reviews));
  return {node, go: () => { if (spot) reviews.querySelector(`#q${spot}`)?.scrollIntoView({block: 'start'}); }};
}
