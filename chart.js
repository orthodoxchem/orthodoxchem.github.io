// 학생 화면과 학생관리가 함께 쓰는 점수 흐름 그림.
import {h} from '/static/studio/lib.js';

const day = text => { const [, m, d] = text.split('-').map(Number); return `${m}/${d}`; };
const trim = value => value === null || value === undefined ? '' : String(Math.round(value * 10) / 10);
/** 점수 흐름: 학생은 빨강, 반 평균은 회색 배경 선. */
export function trendChart(rows, me = '학생') {
  const W = 720, H = 270, L = 48, R = 66, T = 16, B = 34, x = i => rows.length === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (rows.length - 1), y = v => T + (H - T - B) * (1 - v / 100);
  const ns = (tag, props, text) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(props).forEach(([k, v]) => node.setAttribute(k, v)); if (text !== undefined) node.textContent = text; return node; };
  const svg = ns('svg', {viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `점수 흐름. ${rows.map(r => `${day(r.date)} ${r.rate}점`).join(', ')}`}), tip = h('div', {class: 'tip', hidden: true});
  [0, 50, 100].forEach(v => svg.append(ns('line', {x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#e6e6e6'}), ns('text', {x: L - 8, y: y(v) + 4, 'text-anchor': 'end'}, v)));
  const line = (key, color, width) => svg.append(ns('polyline', {points: rows.flatMap((r, i) => r[key] === null || r[key] === undefined ? [] : [`${x(i)},${y(r[key])}`]).join(' '), pathLength: 1, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
  line('average', '#9a9a9a', 2); line('rate', '#b3122e', 2.5);
  rows.forEach((r, i) => {
    svg.append(ns('circle', {cx: x(i), cy: y(r.rate), r: 5, fill: '#b3122e', stroke: '#fff', 'stroke-width': 2, style: `--at:${rows.length > 1 ? (i / (rows.length - 1)).toFixed(2) : 0}`}), ns('text', {x: x(i), y: H - 10, 'text-anchor': 'middle'}, day(r.date)));
    const hit = ns('rect', {x: x(i) - 40, y: 0, width: 80, height: H, fill: 'transparent', tabindex: 0});
    const on = () => { tip.hidden = false; tip.style.left = `${x(i) / W * 100}%`; tip.style.top = `${y(Math.max(r.rate, r.average ?? 0)) / H * 100}%`; tip.replaceChildren(h('div', {}, r.title), h('div', {}, `${trim(r.rate)}점${r.average === null || r.average === undefined ? '' : ` · 반 평균 ${trim(r.average)}점`}`)); };
    ['mouseenter', 'focus'].forEach(name => hit.addEventListener(name, on)); ['mouseleave', 'blur'].forEach(name => hit.addEventListener(name, () => { tip.hidden = true; }));
    svg.append(hit);
  });
  const last = rows.at(-1); svg.append(ns('text', {class: 'val', x: x(rows.length - 1) + 10, y: y(last.rate) + 5}, trim(last.rate)));
  return h('div', {}, h('div', {class: 'legend'}, h('span', {style: '--c:#b3122e'}, me), rows.some(r => r.average !== null && r.average !== undefined) ? h('span', {style: '--c:#9a9a9a'}, '반 평균') : null), h('div', {class: 'chart'}, svg, tip));
}
