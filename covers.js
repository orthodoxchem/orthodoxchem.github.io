// 표지: 종류(교재·주간지·테스트·프린트)와 과목, 번호만 주면 그려지는 A4 비율 그림. 첫 화면, 학생 자료실, 학생관리가 함께 쓴다.
// 그림은 전부 선과 도형이라 크게 뽑아도 깨지지 않는다. 움직임은 site.css 의 .cover 가 맡고, 화면에 들어올 때 한 번, 올려놓으면 다시 움직인다.

export const SUBJECTS = {
  gc: {name: '일반화학', deep: '#0c4327', line: '#8fd0a6', pale: '#e8f1eb'},
  oc: {name: '유기화학', deep: '#0d2f5c', line: '#93b7e6', pale: '#e8eef7'},
  gb: {name: '일반생물', deep: '#5a1230', line: '#e79db5', pale: '#f6e9ee'},
  is: {name: '통합과학', deep: '#2f3760', line: '#a9b2e2', pale: '#ebecf5'},
  ch: {name: '화학', deep: '#b34a12', line: '#ffc9a0', pale: '#faece2'},
  bi: {name: '생명과학', deep: '#17554f', line: '#8ed3c9', pale: '#e6f1ef'},
  '': {name: '과학', deep: '#17181c', line: '#9a9da8', pale: '#eeeef0'},
};
export const KINDS = {book: '교재', weekly: '주간지', test: '테스트', sheet: '프린트'};
const W = 210, H = 297;
const esc = text => String(text ?? '').replace(/[&<>"]/g, one => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[one]));
const n1 = value => Math.round(value * 10) / 10;
const range = count => Array.from({length: count}, (_, i) => i);
const line = (points, more = '') => `<path d="${points.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('')}" pathLength="1" ${more}/>`;
const dot = (x, y, r, more = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" ${more}/>`;
const text = (value, x, y, size, more = '') => `<text x="${x}" y="${y}" font-size="${size}" ${more}>${esc(value)}</text>`;

// ───────── 그림 ─────────
/** 전자 껍질: 껍질마다 다른 빠르기로 돈다. */
function shells(c) {
  const x = 122, y = 196;
  return [[20, 2], [42, 8], [66, 8], [92, 18], [120, 8]].map(([r, count], k) => `<g class="turn" style="--o:${x}px ${y}px;--s:${16 + k * 9}s${k % 2 ? ';--w:reverse' : ''}">
    <circle class="draw" cx="${x}" cy="${y}" r="${r}" pathLength="1" fill="none" stroke="${c.line}" stroke-width=".8" style="--d:${k * .12}s"/>
    ${range(count).map(i => { const a = i / count * Math.PI * 2 + k * .7; return dot(x + r * Math.cos(a), y + r * Math.sin(a), k ? 1.9 : 2.4, `fill="${i ? c.line : '#fff'}"`); }).join('')}</g>`).join('') + dot(x, y, 6, 'fill="#fff"');
}
/** 결정 격자. */
function lattice(c) {
  const at = (i, j, k) => [105 + (i - j) * 31, 172 + (i + j) * 16 - k * 34], N = 4, out = [], nodes = [];
  for (const i of range(N)) for (const j of range(N)) for (const k of range(3)) {
    const here = at(i, j, k);
    if (i < N - 1) out.push(line([here, at(i + 1, j, k)], `class="draw" style="--d:${n1((i + j + k) * .06)}s"`));
    if (j < N - 1) out.push(line([here, at(i, j + 1, k)], `class="draw" style="--d:${n1((i + j + k) * .06)}s"`));
    if (k < 2) out.push(line([here, at(i, j, k + 1)], `class="draw" style="--d:${n1((i + j + k) * .06)}s"`));
    nodes.push(`<g class="shake" style="--d:${n1((i * 5 + j * 3 + k * 7) % 9 * .13)}s">${dot(...here, (i + j + k) % 2 ? 2.6 : 5, `fill="${(i + j + k) % 2 ? c.line : '#fff'}"`)}</g>`);
  }
  return `<g fill="none" stroke="${c.line}" stroke-width=".6" opacity=".75">${out.join('')}</g>${nodes.join('')}`;
}
/** 벤젠이 이어진 그물. */
function hexnet(c) {
  const R = 21, out = [], hex = (x, y, r) => [...range(6), 0].map(i => [x + r * Math.sin(i * Math.PI / 3), y - r * Math.cos(i * Math.PI / 3)]);
  let star = '';
  for (const row of range(7)) for (const col of range(7)) {
    const x = col * R * Math.sqrt(3) + (row % 2 ? R * Math.sqrt(3) / 2 : 0) - 8, y = 118 + row * R * 1.5, away = Math.hypot(x - 128, y - 214);
    if (away > 118 || (row * 3 + col * 5) % 11 === 0) continue;
    out.push(line(hex(x, y, R), `class="draw" style="--d:${n1(away * .008)}s" opacity="${n1(Math.max(.25, 1 - away / 130))}"`));
    if ((row + col * 2) % 3 === 0) out.push(range(3).map(i => { const p = hex(x, y, R * .78); return line([p[i * 2], p[i * 2 + 1]], `class="draw" style="--d:${n1(.3 + away * .008)}s" opacity="${n1(Math.max(.2, 1 - away / 120))}"`); }).join(''));
    if (row === 3 && col === 3) star = `<path d="${hex(x, y, R).map(([a, b], i) => `${i ? 'L' : 'M'}${n1(a)} ${n1(b)}`).join('')}Z" fill="#fff" stroke="none"/><g class="turn" style="--o:${n1(x)}px ${n1(y)}px;--s:9s"><circle cx="${n1(x)}" cy="${n1(y)}" r="11.500" fill="none" stroke="${c.deep}" stroke-width="1.600" stroke-dasharray="9 3.040"/></g>`;
  }
  return `<g fill="none" stroke="${c.line}" stroke-width=".9">${out.join('')}</g>${star}`;
}
/** 핵자기 공명 스펙트럼. */
function spectrum(c) {
  const peaks = [[26, 46, 1], [58, 78, 3], [92, 30, 5], [124, 96, 2], [152, 60, 4], [184, 112, 3]];
  return range(5).map(k => {
    const base = 182 + k * 26, points = range(421).map(i => {
      const x = i / 2, up = peaks.reduce((sum, [at, tall, many]) => sum + range(many).reduce((s, m) => { const mid = at + (m - (many - 1) / 2) * 2.6 + k * 1.5, share = [1, 1, .5, .5, .4][many - 1] + (m === Math.floor((many - 1) / 2) ? .35 : 0); return s + tall * .62 * share * (1 - k * .15) / (1 + ((x - mid) / .55) ** 2); }, 0), 0);
      return [x, base - up];
    });
    return line(points, `class="draw slow" style="--d:${k * .18}s" fill="none" stroke="${k === 0 ? '#fff' : c.line}" stroke-width="${k === 0 ? 1.3 : .7}" opacity="${1 - k * .16}"`);
  }).join('');
}
/** 이중 나선: 한 바퀴 길이만큼 흘러가면 도는 것처럼 보인다. */
function helix(c) {
  const P = 92, x0 = 118, A = 44, wave = s => range(121).map(i => { const y = 60 + i * 3.2; return [x0 + s * A * Math.sin(y / P * Math.PI * 2), y]; });
  const rungs = range(48).map(i => { const y = 62 + i * P / 12, a = A * Math.sin(y / P * Math.PI * 2); return Math.abs(a) < 6 ? '' : `<line x1="${n1(x0 - a)}" x2="${n1(x0 + a)}" y1="${n1(y)}" y2="${n1(y)}" opacity="${n1(.25 + Math.abs(a) / A * .5)}"/>${dot(x0 - a, y, 1.7, `fill="${c.line}" stroke="none"`)}${dot(x0 + a, y, 1.7, 'fill="#fff" stroke="none"')}`; });
  return `<linearGradient id="ID-g" x2="0" y2="1"><stop offset=".3" stop-color="#000"/><stop offset=".56" stop-color="#fff"/></linearGradient><mask id="ID-h"><rect width="${W}" height="${H}" fill="url(#ID-g)"/></mask><g mask="url(#ID-h)"><g transform="rotate(14 ${x0} 200)"><g class="flow" style="--y:-${P}px;--s:7s" fill="none" stroke="${c.line}" stroke-width=".8">${rungs.join('')}
    ${line(wave(1), 'stroke="#fff" stroke-width="2.400"')}${line(wave(-1), `stroke-width="2.400"`)}</g></g></g>`;
}
/** 하나가 둘, 넷, 여덟로. */
function cells(c) {
  let turn = 0;
  return [1, 2, 4, 8].map((count, row) => { const r = [30, 21, 14.5, 10][row], y = [128, 188, 231, 265][row]; return range(count).map(i => { const x = 105 + (i - (count - 1) / 2) * (r * 2 + [0, 14, 9, 4][row]); turn += 1;
    return `<g class="pop" style="--o:${n1(x)}px ${y}px;--d:${n1(turn * .07)}s"><circle cx="${n1(x)}" cy="${y}" r="${r}" fill="${row === 3 && i % 3 === 0 ? '#fff' : 'none'}" stroke="${c.line}" stroke-width="1"/>${dot(x + r * .16, y - r * .1, n1(r * .34), `fill="${row === 0 ? '#fff' : c.line}"`)}</g>`; }).join(''); }).join('');
}
/** 태양과 궤도. */
function orbits(c) {
  const x = 168, y = 76;
  return `${dot(x, y, 34, 'fill="#f2a83b"')}${[[56, 3.4, '#fff'], [82, 5.6, c.line], [112, 4, '#f2a83b'], [146, 9, '#fff'], [184, 6, c.line]].map(([r, size, color], k) => { const a = 2 + k * .34; return `<circle class="draw" cx="${x}" cy="${y}" r="${r}" pathLength="1" fill="none" stroke="${c.line}" stroke-width=".6" opacity=".7" style="--d:${k * .12}s"/><g class="turn" style="--o:${x}px ${y}px;--s:${14 + k * 12}s">${dot(x + r * Math.cos(a), y + r * Math.sin(a), size, `fill="${color}"`)}</g>`; }).join('')}`;
}
/** 네모 칸 도형: 칸마다 90도씩 돈다. */
function tiles(c, seed = 0) {
  const S = 42, tones = ['#fff', '#2f3760', '#ffd9a8'];
  return range(4).map(row => range(5).map(col => {
    const x = col * S, y = row * S, kind = (row * 7 + col * 3 + seed) % 5, tone = tones[(row + col * 2 + seed) % 3], o = `--o:${x + S / 2}px ${y + S / 2}px;--d:${n1((row + col) * .07)}s`;
    const shape = [`<path d="M${x} ${y}h${S}a${S} ${S} 0 0 1-${S} ${S}z" fill="${tone}"/>`, dot(x + S / 2, y + S / 2, S / 2, `fill="${tone}"`), `<path d="M${x} ${y + S / 2}a${S / 2} ${S / 2} 0 0 1 ${S} 0z" fill="${tone}"/><path d="M${x} ${y + S}a${S / 2} ${S / 2} 0 0 1 ${S} 0z" fill="${tone}"/>`,
      `<path d="M${x} ${y + S}L${x + S} ${y}V${y + S}z" fill="${tone}"/>`, `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="${S / 2 - 5}" fill="none" stroke="${tone}" stroke-width="9"/>`][kind];
    return `<g class="quarter" style="${o}">${shape}</g>`;
  }).join('')).join('');
}
/** 플라스크와 올라오는 기포. */
function flask(c) {
  return `<g fill="none" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"><path class="draw" pathLength="1" d="M84 38h42M91 38v58L46 176a10 10 0 0 0 9 15h100a10 10 0 0 0 9-15L119 96V38"/></g><path d="M66 141h78l20 35a10 10 0 0 1-9 15H55a10 10 0 0 1-9-15z" fill="${c.line}" opacity=".9"/>
    ${range(11).map(i => `<g class="rise" style="--d:${n1(i * .37 % 3)}s;--u:${-60 - i * 13 % 60}px">${dot(76 + i * 23 % 60, 150 + i * 17 % 32, 2 + i % 4, `fill="${i % 3 ? '#fff' : c.deep}"`)}</g>`).join('')}`;
}
/** 왼손 자세: 왼쪽으로 기운 획. */
function slashes(c) {
  return range(17).map(i => { const x = -30 + i * 17, tall = 60 + (i * 53 % 120), y = 286 - (i * 29 % 46); return line([[x + tall * .42, y], [x, y - tall]], `class="draw" style="--d:${n1(i * .05)}s" stroke="${i === 9 ? '#e23a55' : i % 3 ? '#fff' : c.line}" stroke-width="${i === 9 ? 7 : 3.4}" fill="none" opacity="${i === 9 ? 1 : n1(.35 + i % 4 * .18)}"`); }).join('');
}
/** 한 방: 가운데에서 뻗는 선. */
function burst() {
  return range(60).map(i => { const a = i / 60 * Math.PI * 2, from = 30 + i * 7 % 9, to = 66 + (i * 37 % 74); return line([[105 + from * Math.cos(a), 118 + from * Math.sin(a)], [105 + to * Math.cos(a), 118 + to * Math.sin(a)]], `class="draw" style="--d:${n1(i * 7 % 60 * .008)}s" stroke="${i % 12 === 5 ? '#e23a55' : '#fff'}" stroke-width="${i % 4 ? .8 : 2}" fill="none"`); }).join('');
}
// 책마다 다른 그림. 모의고사 표지의 칸 수는 그 책의 실제 회차와 문항 수다(화학 문제풀이교재는 무늬만).
/** 지층: 아래로 갈수록 오래된 층. */
const strata = c => range(9).map(k => { const y = 26 + k * 17, wave = range(22).map(i => [i * 10, y + Math.sin(i * .55 + k * .9) * (3 + k * .9) + (i > 12 ? 9 - k : 0)]); return `<path d="${wave.map(([x, at], i) => `${i ? 'L' : 'M'}${x} ${n1(at)}`).join('')}V182H0z" fill="${k % 3 === 1 ? c.line : '#fff'}" opacity="${n1(.07 + k * .02)}"/>${line(wave, `class="draw" style="--d:${n1(k * .07)}s" fill="none" stroke="${k === 5 ? '#fff' : c.line}" stroke-width="${k === 5 ? 1.8 : .8}"`)}`; }).join('');
/** 문항 수만큼 찍은 점. */
function dots(c, count) {
  const cols = Math.ceil(Math.sqrt(count * 182 / 176)), step = 182 / cols, full = Math.floor(count / cols), rest = count % cols, hot = [Math.floor(cols * .62), Math.floor(full * .38)];
  return `<pattern id="ID-d" x="14" y="20" width="${step}" height="${step}" patternUnits="userSpaceOnUse">${dot(step / 2, step / 2, n1(step * .3), `fill="${c.line}"`)}</pattern><rect x="14" y="20" width="182" height="${full * step}" fill="url(#ID-d)"/><rect x="14" y="${20 + full * step}" width="${rest * step}" height="${step}" fill="url(#ID-d)"/>
    <g class="pop" style="--o:${n1(14 + (hot[0] + .5) * step)}px ${n1(20 + (hot[1] + .5) * step)}px;--d:.4s">${dot(14 + (hot[0] + .5) * step, 20 + (hot[1] + .5) * step, n1(step * 1.1), 'fill="#ff4a64"')}</g>`;
}
/** 쪽수만큼 쌓은 종이. */
const pages = (c, count) => range(count).map(i => { const y = 200 - i * 176 / count, lean = Math.sin(i * .9) * 3; return line([[30 + lean, y], [180 + lean * .6, y]], `class="draw" style="--d:${n1(i * .012)}s" stroke="${i === count - 9 ? '#fff' : c.line}" stroke-width="${i === count - 9 ? 2.400 : .9}"`); }).join('');
/** 해마다 조금씩 붉어지는 줄: 지구 평균 기온. */
const stripes = () => range(35).map(i => { const warm = Math.max(-1, Math.min(1, (i - 16) / 15 + Math.sin(i * 2.3) * .28)), tone = warm < 0 ? [`#2b6ca3`, '#5b9bc9', '#a9cde2'][Math.min(2, Math.floor((1 + warm) * 3))] : ['#f3c6b0', '#e07a5b', '#c22a33'][Math.min(2, Math.floor(warm * 3))]; return `<rect class="lift" x="${i * 6}" y="0" width="6.200" height="206" fill="${tone}"/>`; }).join('');
/** 대기 대순환: 위도마다 도는 바람. */
function globe(c) {
  const x = 105, y = 108, R = 80;
  return `<circle class="draw" cx="${x}" cy="${y}" r="${R}" pathLength="1" fill="none" stroke="#fff" stroke-width="1.400"/>${[-60, -30, 0, 30, 60].map((lat, k) => { const a = lat * Math.PI / 180, w = R * Math.cos(a), at = y - R * Math.sin(a); return `<ellipse class="draw" cx="${x}" cy="${n1(at)}" rx="${n1(w)}" ry="${n1(w * .16)}" pathLength="1" fill="none" stroke="${c.line}" stroke-width="${lat ? .7 : 1.5}" style="--d:${k * .1}s"/>`; }).join('')}
    ${[[48, 1], [15, -1], [-15, 1], [-48, -1]].map(([lat, way], k) => range(5).map(i => { const a = lat * Math.PI / 180, w = R * Math.cos(a) * .82, px = x - w + i * w / 2, py = y - R * Math.sin(a) + 5; return `<g class="pop" style="--o:${n1(px)}px ${n1(py)}px;--d:${n1(.3 + k * .1 + i * .05)}s"><path d="M${n1(px - 6 * way)} ${n1(py + 4)}q${6 * way} 0 ${9 * way} -8m-4.500 1.500l4.500-1.500l1.500 4.800" fill="none" stroke="${k % 2 ? '#fff' : c.line}" stroke-width="1.200" stroke-linecap="round"/></g>`; }).join('')).join('')}`;
}
/** 먹이 그물: 아래 넓고 위로 갈수록 좁다. */
function foodweb(c) {
  const rows = [[178, 7], [126, 5], [76, 3], [34, 1]], spot = ([y, count], i) => [105 + (i - (count - 1) / 2) * 27, y + (i % 2 ? 5 : 0)];
  const links = rows.slice(0, 3).flatMap((low, r) => range(low[1]).flatMap(i => range(rows[r + 1][1]).filter(j => Math.abs((i - (low[1] - 1) / 2) - (j - (rows[r + 1][1] - 1) / 2)) < 1.6).map(j => line([spot(low, i), spot(rows[r + 1], j)], `class="draw" style="--d:${n1(r * .25 + i * .04)}s" stroke="${c.line}" stroke-width=".8"`))));
  return links.join('') + rows.map((row, r) => range(row[1]).map(i => { const [x, y] = spot(row, i); return `<g class="pop" style="--o:${n1(x)}px ${y}px;--d:${n1(r * .25 + i * .04)}s">${dot(x, y, 5 + r * 2.4, `fill="${r === 3 ? '#fff' : c.deep}" stroke="${r === 3 ? '#fff' : c.line}" stroke-width="1.400"`)}</g>`; }).join('')).join('');
}
/** 코일을 지나는 자기장. */
const field = c => range(8).map(k => { const rx = 26 + k * 13, ry = 10 + k * 11; return `<ellipse class="draw" cx="105" cy="${106 - ry}" rx="${rx}" ry="${ry}" pathLength="1" fill="none" stroke="${k === 2 ? '#fff' : c.line}" stroke-width="${k === 2 ? 1.600 : .8}" style="--d:${n1(k * .07)}s"/><ellipse class="draw" cx="105" cy="${106 + ry}" rx="${rx}" ry="${ry}" pathLength="1" fill="none" stroke="${c.line}" stroke-width=".8" style="--d:${n1(k * .07)}s"/>`; }).join('') + `<rect x="52" y="96" width="53" height="20" fill="#fff"/><rect x="105" y="96" width="53" height="20" fill="#d61f3f"/>`;
/** 회차 수만큼의 원, 원마다 문항 수만큼의 눈금. */
const rounds = (c, count, each) => range(count).map(n => { const cols = count > 9 ? 4 : 3, size = count > 9 ? 46 : 58, x = 105 + (n % cols - (cols - 1) / 2) * size, y = 42 + Math.floor(n / cols) * size, r = size * .4; return `<g class="turn" style="--o:${n1(x)}px ${n1(y)}px;--s:${18 + n * 3}s">${range(each).map(i => { const a = i / each * Math.PI * 2; return line([[x + r * .72 * Math.cos(a), y + r * .72 * Math.sin(a)], [x + r * Math.cos(a), y + r * Math.sin(a)]], `class="draw" style="--d:${n1(n * .06 + i * .01)}s" stroke="${n === count - 1 ? '#ff4a64' : i % 5 ? c.line : '#fff'}" stroke-width="1.300"`); }).join('')}</g>`; }).join('');
/** 중화 적정 곡선. */
function titration(c) {
  const curve = k => range(106).map(i => [i * 2, 176 - k * 9 - (22 + 116 / (1 + Math.exp(-(i * 2 - 118 + k * 7) / (5 + k * 2.5))))]);
  return range(5).reverse().map(k => line(curve(k), `class="draw slow" style="--d:${n1(k * .12)}s" fill="none" stroke="${k ? c.line : '#fff'}" stroke-width="${k ? .8 : 2}" opacity="${n1(1 - k * .15)}"`)).join('') + `<g class="pop" style="--o:118px 96px;--d:.9s">${dot(118, 96, 6, 'fill="#ff4a64"')}</g>`;
}
const DRAW = {strata, dots, pages, stripes, globe, foodweb, field, rounds, titration};
const ART = {gc: [shells, lattice], oc: [hexnet, spectrum], gb: [helix, cells], is: [orbits, tiles], ch: [flask, lattice], bi: [cells, helix], '': [slashes, burst]};

// ───────── 짜임 ─────────
const mark = (color, y = 24) => text('ORTHODOX', 15, y, 7.6, `font-weight="900" letter-spacing=".4" fill="${color}"`);
function book({subject, no, title, sub, look, art: own, tone}) {
  const c = tone ? {...SUBJECTS[subject], deep: tone[0], line: tone[1]} : SUBJECTS[subject], low = subject === 'is' || subject === 'ch', art = own ? () => DRAW[own[0]](c, ...own.slice(1)) : ART[subject][(Math.max(1, no || 1) - 1) % 2];
  if (look === 'southpaw') return `<rect width="${W}" height="${H}" fill="#121317"/>${slashes(SUBJECTS[''])}${mark('#fff')}${text(title, 14, 66, 34, 'class="heavy" fill="#fff"')}${text(sub, 15, 84, 9.5, 'fill="#c9cbd3"')}`;
  const ground = subject === 'is' && no === 2 && !tone ? '#d9702a' : c.deep;
  return `<rect width="${W}" height="${H}" fill="${ground}"/>${art(c)}${mark('#fff', low ? 284 : 24)}${text(title, 14, low ? 236 : 62, 33, 'class="heavy" fill="#fff"')}${text(sub, 15, low ? 254 : 79, 9.5, `fill="${low ? '#fff' : c.line}"`)}`;
}
/** 주간지: 쉰두 주 가운데 몇 번째 주인지가 그대로 그림이 된다. */
function weekly({subject, no, title, sub}) {
  const c = SUBJECTS[subject], week = Math.max(1, Math.min(52, no || 1)), number = String(week).padStart(2, '0');
  const grid = range(52).map(i => { const x = 19 + i % 13 * 14.3, y = 86 + Math.floor(i / 13) * 14.3, on = i < week; return `<g class="${on ? 'pop' : ''}" style="--o:${n1(x)}px ${n1(y)}px;--d:${n1(i * .03)}s">${dot(x, y, on ? 4.6 : 1.6, `fill="${i === week - 1 ? '#d61f3f' : c.deep}" opacity="${on ? 1 : .35}"`)}</g>`; }).join('');
  return `<rect width="${W}" height="${H}" fill="${c.pale}"/>${mark(c.deep)}${text('주간지', 195, 24, 7.6, `font-weight="700" text-anchor="end" fill="${c.deep}"`)}${text(title, 14, 56, 23, `class="heavy" fill="${c.deep}"`)}${sub ? text(sub, 15, 70, 8.5, `fill="${c.deep}"`) : ''}${grid}
    <g class="lift">${text(number, 98, 282, 160, `class="heavy num" text-anchor="middle" fill="${c.deep}"`)}</g>`;
}
/** 테스트: 답안지에 칠한 답과 채점한 표시. */
function test({subject, no, title, sub, look}) {
  if (look === 'knockout') return `<rect width="${W}" height="${H}" fill="#0c0c0d"/>${burst()}${mark('#fff')}${text('KNOCK', 13, 236, 45, 'class="heavy" fill="#fff"')}${text('OUT', 13, 273, 45, 'class="heavy" fill="#e23a55"')}${text(sub || '실전 모의고사', 195, 273, 9.5, 'text-anchor="end" fill="#fff"')}`;
  if (look === 'unit') {
    const count = 10, on = Math.max(1, Math.min(count, no || 1)), arc = i => { const a = (i + .06) / count * Math.PI * 2 - Math.PI / 2, b = (i + .94) / count * Math.PI * 2 - Math.PI / 2, r = 62; return `<path class="draw" pathLength="1" style="--d:${n1(i * .06)}s" d="M${n1(105 + r * Math.cos(a))} ${n1(192 + r * Math.sin(a))}A${r} ${r} 0 0 1 ${n1(105 + r * Math.cos(b))} ${n1(192 + r * Math.sin(b))}" fill="none" stroke="#fff" stroke-width="17" opacity="${i < on ? 1 : .28}"/>`; };
    return `<rect width="${W}" height="${H}" fill="#b3122e"/>${mark('#fff')}${text(title, 14, 62, 27, 'class="heavy" fill="#fff"')}${text(sub, 15, 79, 9.5, 'fill="#ffd4db"')}${range(count).map(arc).join('')}${text(on, 105, 209, 48, 'class="heavy num" text-anchor="middle" fill="#fff"')}`;
  }
  const c = SUBJECTS[subject], keys = [2, 0, 4, 1, 3, 2, 0, 1, 4, 2], miss = [3, 7];
  const rows = keys.map((key, q) => { const y = 112 + q * 16.4; return `${text(q + 1, 30, y + 3, 8.5, 'text-anchor="end" font-weight="700" fill="#111"')}${range(5).map(k => { const x = 48 + k * 21; return `<ellipse cx="${x}" cy="${y}" rx="4.600" ry="6" fill="none" stroke="#9b9ba1" stroke-width=".7"/>${k === key ? `<g class="pop" style="--o:${x}px ${y}px;--d:${n1(q * .08)}s"><ellipse cx="${x}" cy="${y}" rx="4.600" ry="6" fill="#111"/></g>` : ''}`; }).join('')}
    ${miss.includes(q) ? line([[26 + 126, y + 5], [26 + 140, y - 6]], `class="draw" style="--d:${n1(.9 + q * .04)}s" stroke="#d61f3f" stroke-width="2" stroke-linecap="round" fill="none"`) : `<circle class="draw" cx="159" cy="${y}" r="5.600" pathLength="1" fill="none" stroke="#d61f3f" stroke-width="1.600" style="--d:${n1(.9 + q * .04)}s"/>`}`; }).join('');
  return `<rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="9" fill="${c.deep}"/>${mark('#111', 28)}${text(title, 14, 60, 25, 'class="heavy" fill="#111"')}${text(sub, 15, 76, 9.5, 'fill="#555"')}${no ? text(`${no}회`, 195, 60, 25, 'class="heavy num" text-anchor="end" fill="#d61f3f"') : ''}<path d="M15 90h180" stroke="#111" stroke-width="1"/>${rows}`;
}
function sheet({subject, title, sub}) {
  const c = SUBJECTS[subject];
  return `<rect width="${W}" height="${H}" fill="#f3f3f4"/><path d="M168 0h42v42z" fill="${c.deep}"/><path d="M168 0v42h42z" fill="#dcdce0"/>${mark('#111')}${text(title, 14, 66, 24, 'class="heavy" fill="#111"')}${text(sub, 15, 83, 9.5, 'fill="#555"')}
    <g fill="none" stroke="${c.deep}" stroke-width="2.200">${range(12).map(i => line([[15, 112 + i * 14.5], [i % 4 === 3 ? 104 : 195 - i * 13 % 22, 112 + i * 14.5]], `class="draw" style="--d:${n1(i * .06)}s" opacity="${i % 4 === 0 ? 1 : .32}"`)).join('')}</g>`;
}

let made = 0;
/** 표지 하나. 제목이 길면 글자를 줄여 한 줄에 맞춘다. */
export function cover({kind = 'sheet', subject = '', no = 0, title = '', sub = '', look = '', art = null, tone = null} = {}) {
  const one = {kind, subject: SUBJECTS[subject] ? subject : '', no: Number(no) || 0, title: title || SUBJECTS[subject]?.name || '과학', sub, look, art, tone};
  const id = `cv${made += 1}`, inside = ({book, weekly, test, sheet}[kind] || sheet)(one).replaceAll('ID-', `${id}-`);
  const node = document.createElement('span');
  node.className = 'cover';
  node.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc([KINDS[kind], one.title, sub, no ? `${no}` : ''].filter(Boolean).join(' '))} 표지">${inside}</svg>`;
  node.querySelectorAll('text.heavy:not(.num)').forEach(label => { const wide = [...label.textContent].reduce((sum, letter) => sum + (letter === ' ' ? .28 : /[ -~]/.test(letter) ? .66 : .93), 0), size = Number(label.getAttribute('font-size')), room = one.kind === 'test' && one.no && !look ? 128 : 182; if (wide * size > room) label.setAttribute('font-size', n1(room / wide)); });
  watch(node);
  return node;
}
/** 자료실에 꽂을 표지. 학생 화면과 선생님 화면이 같은 표지를 쓴다. */
export const fileCover = one => cover({kind: one.kind, subject: one.subject, no: one.no, title: one.kind === 'sheet' ? one.title : one.kind === 'test' ? '테스트' : ''});
/** 화면에 들어올 때 한 번 그려진다. */
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(rows => rows.forEach(row => { if (row.isIntersecting) { row.target.classList.add('in'); seen.unobserve(row.target); } }), {threshold: .25}) : null;
function watch(node) { seen ? seen.observe(node) : node.classList.add('in'); }

const UNITS = {
  gc1: ['물질과 측정', '원자, 분자, 이온', '화학식, 화학 반응식, 몰', '수용액에서의 반응들', '양자론과 원자 구조', '주기적 성질, 이온 결합과 주족 원소', '공유결합과 분자구조', '열역학: 화학에너지', '화학평형', '반응의 자발성, 엔트로피, 자유에너지'],
  gc2: ['기체의 성질과 행동', '액체, 고체, 상태변화', '물리 평형', '화학반응 속도론', '전이원소와 배위화학', '전기화학', '수용액에서의 평형: 산과 염기'],
  oc1: ['유기화학에 대한 기본 개요', '유기화합물의 특성', 'Alkane의 구조', 'Alkane과 Cycloalkane의 입체배열', 'Alkane의 제조 및 반응', '입체화학', 'Alkene 및 Alkyne의 구조와 제조', 'Alkene 및 Alkyne의 반응', 'Alkyl Halide', '벤젠과 방향족 화합물'],
  oc2: ['Alcohol, Phenol, Ether, Thiol과 황화물', 'Aldehyde와 Ketone', '카복실산과 그 유도체', '카보닐 알파 치환반응, 축합반응', '아민', 'Pericyclic Reaction', '분광학'],
  gb1: ['생명의 특성', '고분자', '세포', '효소', '광합성', '세포호흡', '세포분열', '유전학', 'DNA 성질과 복제', 'RNA 전사 및 단백질 번역', '유전자 발현 조절', '유전공학', '돌연변이', '바이러스와 세균'],
  gb2: ['동물의 4조직', '신경계', '근육계', '내분비계', '순환계', '호흡계', '배설계', '소화계', '면역', '생식계', '발생', '식물', '생태', '진화', '분류'],
  is1: ['과학의 기초', '물질과 규칙성', '시스템과 상호작용', '변화와 다양성', '환경과 에너지', '과학과 미래 사회'],
  is2: ['진화와 생물다양성', '화학 변화', '생태계와 환경', '지구 환경의 변화', '에너지와 지속가능한 발전', '과학과 미래 사회'],
  ch1: ['화학의 언어', '물질의 구조와 성질', '화학 평형', '역동적인 화학 반응'],
};
/** 첫 화면에 거는 표지. about 은 눌렀을 때 나오는 한 줄, units 는 담긴 단원, first 는 단원 시작 번호. */
export const SHELF = [
  {id: 'gc1', kind: 'book', subject: 'gc', no: 1, title: '일반화학', sub: '통합이론 1권', about: '편입 · 1–3월', units: UNITS.gc1, first: 1},
  {id: 'gc2', kind: 'book', subject: 'gc', no: 2, title: '일반화학', sub: '통합이론 2권', about: '편입 · 1–3월', units: UNITS.gc2, first: 11},
  {id: 'oc1', kind: 'book', subject: 'oc', no: 1, title: '유기화학', sub: '통합이론 1권', about: '편입 · 4–6월', units: UNITS.oc1, first: 1},
  {id: 'oc2', kind: 'book', subject: 'oc', no: 2, title: '유기화학', sub: '통합이론 2권', about: '편입 · 4–6월', units: UNITS.oc2, first: 11},
  {id: 'sp', kind: 'book', look: 'southpaw', title: 'SOUTHPAW', sub: '단원별 문제풀이', about: '편입 · 7–9월. 이론이 끝난 단원을 시험 문항으로 풉니다.'},
  {id: 'gb1', kind: 'book', subject: 'gb', no: 1, title: '일반생물', sub: '세포와 유전', about: '편입', units: UNITS.gb1, first: 1},
  {id: 'gb2', kind: 'book', subject: 'gb', no: 2, title: '일반생물', sub: '생리, 생태, 진화', about: '편입', units: UNITS.gb2, first: 15},
  {id: 'is1', kind: 'book', subject: 'is', no: 1, title: '통합과학 1·2', sub: '개념 완성', about: '내신 · 수능. 고1 과정 전체를 한 권에 담았습니다. 179쪽.', units: UNITS.is1, first: 1},
  {id: 'is2', kind: 'book', subject: 'is', no: 2, title: '통합과학 1·2', sub: '문제풀이교재', about: '내신 · 수능. 개념 완성과 같은 순서로 유형을 익힙니다. 240쪽, 정답편 별책.', units: UNITS.is1, first: 1},
  {id: 'is3', kind: 'book', subject: 'is', no: 3, art: ['strata'], tone: ['#0f4f4b', '#8fd1c6'], title: '통합과학 2', sub: '개념서', about: '내신. 2학기 전 범위. 개념 바로 옆에서 확인 문제까지 풉니다. 148쪽.', units: UNITS.is2, first: 1},
  {id: 'is4', kind: 'book', subject: 'is', no: 4, art: ['dots', 1641], tone: ['#1d1f26', '#a9b2e2'], title: '통합과학 2', sub: '문제편 1,641문항', about: '내신. 2학기 전 범위를 단원별로 풉니다. 456쪽, 해설 240쪽 별책.', units: UNITS.is2, first: 1},
  {id: 'is5', kind: 'book', subject: 'is', no: 5, art: ['pages', 80], tone: ['#8c1029', '#f3a9b6'], title: '최종 정리', sub: '통합과학 2 · 80쪽', about: '내신. 시험 직전에 이것만 다시 봅니다. 요약과 개념 확인 문제로 되어 있습니다.'},
  {id: 'is6', kind: 'book', subject: 'is', no: 6, art: ['foodweb'], tone: ['#24522c', '#a5d3a0'], title: '생태계', sub: '상호 작용 200문항', about: '내신. 생태계와 상호 작용 단원만 200문항으로 끝냅니다. 80쪽.'},
  {id: 'is7', kind: 'book', subject: 'is', no: 7, art: ['stripes'], tone: ['#13202e', '#a9cde2'], title: '지구 환경의 변화', sub: '개념 정리', about: '내신. 온실 효과와 지구 온난화, 환경 변화와 인간 생활. 22쪽.'},
  {id: 'is8', kind: 'book', subject: 'is', no: 8, art: ['globe'], tone: ['#0b4468', '#8cc7e8'], title: '대기와 해양', sub: '개념과 문제 92문항', about: '내신. 기압과 바람, 대기 대순환과 표층 순환, 용승과 엘니뇨, 사막화. 40쪽.'},
  {id: 'is9', kind: 'book', subject: 'is', no: 9, art: ['field'], tone: ['#5b3410', '#eebf87'], title: '에너지', sub: '지속가능한 발전 개념 정리', about: '내신. 태양 에너지의 전환, 발전과 전자기 유도, 에너지 효율과 신재생 에너지. 36쪽.'},
  {id: 'is10', kind: 'book', subject: 'is', no: 10, art: ['rounds', 9, 24], tone: ['#0c0c0d', '#9fa1ab'], title: '실전 모의고사', sub: '통합과학 2 · 9회', about: '내신. 학교 시험과 같은 24문항 100점으로 아홉 번 봅니다. 모두 216문항.'},
  {id: 'ch1', kind: 'book', subject: 'ch', no: 1, title: '화학', sub: '개념 완성', about: '내신 · 수능', units: UNITS.ch1, first: 1},
  {id: 'ch2', kind: 'book', subject: 'ch', no: 2, art: ['rounds', 9, 12], tone: ['#7d3410', '#ffc9a0'], title: '화학', sub: '문제풀이교재', about: '내신 · 수능. 개념 완성과 같은 순서로 풉니다.', units: UNITS.ch1, first: 1},
  {id: 'ch3', kind: 'book', subject: 'ch', no: 3, art: ['titration'], tone: ['#3a2358', '#cbb2ec'], title: '화학 반응의 세계', sub: '개념서', about: '고2 내신. 산과 염기, 산화와 환원, 탄소 화합물. 126쪽.'},
  {id: 'ch4', kind: 'book', subject: 'ch', no: 4, art: ['dots', 876], tone: ['#241a33', '#cbb2ec'], title: '화학 반응의 세계', sub: '문제풀이 876문항', about: '고2 내신. 전 범위를 단원별로 풉니다. 254쪽, 해설 별책.'},
  {id: 'ch5', kind: 'book', subject: 'ch', no: 5, art: ['rounds', 10, 27], tone: ['#0c0c0d', '#9fa1ab'], title: '기말 모의고사', sub: '화학 반응의 세계 · 10회', about: '고2 내신. 선택형 23문항과 논술형 4문항씩 열 번 봅니다. 모두 270문항.'},
  {id: 'w1', kind: 'weekly', subject: 'gc', no: 9, title: '일반화학', about: '그 주에 배운 단원을 집에서 다시 풉니다. 표지의 점은 1년 52주 가운데 몇 번째 주인지 보여 줍니다.'},
  {id: 'w2', kind: 'weekly', subject: 'oc', no: 21, title: '유기화학', about: '그 주에 배운 단원을 집에서 다시 풉니다.'},
  {id: 'w3', kind: 'weekly', subject: 'gb', no: 14, title: '일반생물', about: '그 주에 배운 단원을 집에서 다시 풉니다.'},
  {id: 'w4', kind: 'weekly', subject: 'is', no: 3, title: '통합과학', about: '그 주에 배운 단원을 집에서 다시 풉니다.'},
  {id: 't1', kind: 'test', subject: 'gc', no: 6, title: '주간 테스트', sub: '일반화학', about: '수업을 시작할 때 20분 동안 봅니다. 지난 수업에서 배운 곳이 나옵니다.'},
  {id: 't2', kind: 'test', subject: 'is', no: 4, title: '주간 테스트', sub: '통합과학', about: '매주 보고, 성적분석서를 받습니다.'},
  {id: 't3', kind: 'test', look: 'unit', no: 7, title: '단원 테스트', sub: '한 단원을 마칠 때', about: '한 단원을 마칠 때 봅니다. 표지의 고리는 몇 번째 단원인지 보여 줍니다.'},
  {id: 't4', kind: 'test', look: 'knockout', title: 'KNOCK OUT', sub: '실전 모의고사', about: '편입은 10–12월, 내신은 시험 직전. 실제 시험과 같은 시간으로 풉니다.'},
];
