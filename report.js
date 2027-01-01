// 한 달 리포트 한 장. 선생님 화면과 학부모 화면이 함께 쓴다.
import {h} from '/static/studio/lib.js';
import {trendChart} from './chart.js';

const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}/${d}`; };
const trim = value => String(Math.round(value * 10) / 10);
const SHOWN = 6;
const row = (name, value) => h('div', {class: 'rp-row'}, h('span', {}, name), h('b', {}, value));

export function reportSheet(data, comment) {
  const exams = data.exams, compared = exams.some(one => one.average !== null), mean = exams.length ? exams.reduce((sum, one) => sum + one.rate, 0) / exams.length : null;
  const rest = data.units.slice(SHOWN);                  // 낮은 순서라 뒤는 모두 이보다 높다
  const came = Object.entries(data.attendance).map(([name, count]) => `${name} ${count}`).join(' · ');
  return h('article', {class: 'rp'},
    h('header', {}, h('p', {}, data.group ? `${data.group.academy || data.group.name} · ${data.group.name}` : 'ORTHODOX SCIENCE'), h('h1', {}, `${data.name} 학생 `, h('span', {}, `${data.month_name} 리포트`))),
    h('div', {class: 'rp-top'}, h('div', {}, h('b', {}, mean === null ? '–' : trim(mean)), h('span', {}, `시험 ${exams.length}번 평균 (100점 기준)`)),
      h('div', {}, h('b', {}, `${data.homework.done}/${data.homework.all}`), h('span', {}, '과제 낸 횟수')), h('div', {}, h('b', {}, String(data.practice.done)), h('span', {}, '이번 달에 정복한 틀린 문항'))),
    comment ?? (data.comment ? h('section', {class: 'rp-say'}, h('h2', {}, '선생님 말씀'), h('p', {}, data.comment)) : null),
    exams.length ? h('section', {}, h('h2', {}, '시험'), exams.length > 1 ? trendChart(exams) : null, h('table', {}, h('thead', {}, h('tr', {}, ['시험', '날짜', '점수', compared ? '반 평균' : ''].filter(Boolean).map(one => h('th', {}, one)))),
      h('tbody', {}, exams.map(one => h('tr', {}, h('td', {}, one.title), h('td', {}, day(one.date)), h('td', {class: 'one'}, h('b', {}, trim(one.score)), ` / ${trim(one.total)}`), compared ? h('td', {}, one.average === null ? '–' : trim(one.average)) : null))))) : h('p', {}, '이 달에는 본 시험이 없습니다.'),
    data.units.length ? h('section', {}, h('h2', {}, '단원별 정답률'), h('div', {class: 'rp-bars'}, data.units.slice(0, SHOWN).map(one => h('div', {class: one.rate < 60 ? 'weak' : ''}, h('span', {}, one.unit), h('b', {}, `${Math.round(one.rate)}%`), h('i', {style: `--rate:${one.rate}%`}), h('small', {}, `${one.count}문항 가운데 ${one.right}문항`)))), rest.length ? h('p', {class: 'rp-rest'}, `나머지 ${rest.length}개 단원은 ${Math.round(Math.min(...rest.map(one => one.rate)))}% 이상입니다: ${rest.map(one => one.unit).join(', ')}`) : null) : null,
    h('section', {}, h('h2', {}, '생활'), row('출결', came || '기록 없음'), row('다시 푼 문항', `${data.practice.solved}번`), row('아직 다시 풀 문항', `${data.practice.left}개`),
      data.homework.items.map(one => row(`과제 · ${one.title}`, {냄: '냄', 확인: '냄', 다시: '다시 하는 중', '담는 중': '안 냄'}[one.state] || one.state))));
}
