// 내 정보(비밀번호, 분류, 학부모 연결)와 학부모 화면(한눈에, 한 달 리포트, 자녀 잇기).
import {api, ask, dialog, field, h, load, run, toast} from '/static/studio/lib.js';
import {trendChart} from '../chart.js';
import {countUp} from '../motion.js';
import {reportSheet} from '../report.js';
import {renew} from '../session.js';

export const TRACKS = {transfer: ['편입', '일반화학 · 유기화학 · 일반생물'], school: ['내신', '학교 시험 대비 통합과학 · 화학'], csat: ['수능', '통합과학 · 화학 · 생명과학']};
const get = path => load(() => api('/api/home/student' + path));
const post = (path, body = {}) => run(() => api('/api/home/student' + path, {body}));
const btn = (label, onclick, kind = '') => h('button', {type: 'button', class: `btn ${kind}`, onclick}, label);
const day = text => { const [, m, d] = text.slice(0, 10).split('-').map(Number); return `${m}월 ${d}일`; };
const line = (name, body, act = null) => h('div', {class: 'row'}, h('h3', {}, name), h('div', {}, body), act);

export default function pages({show, frame, shape, again, study, work, who}) {
  // ───────── 분류 ─────────
  /** 편입·수능·내신. 분류가 없는 학생이 들어왔을 때와 내 정보에서 바꿀 때. */
  function choose(now = '') {
    frame(false);
    if (now) shape(now);
    show(h('section', {class: 'tracks'}, h('h1', {}, '무엇을 준비하나요?'), h('div', {class: 'three'}, Object.entries(TRACKS).map(([key, [name, about]]) =>
      h('button', {type: 'button', 'aria-pressed': String(key === now), onmouseenter: () => shape(key), onfocus: () => shape(key), onclick: async () => { if (await post('/track', {track: key})) again(); }}, h('b', {}, name), h('span', {}, about), h('i', {'aria-hidden': 'true'}, '→'))))));
  }

  // ───────── 내 정보 ─────────
  function newPin() {
    const boxes = ['current-password', 'new-password', 'new-password'].map(kind => h('input', {type: 'password', autocomplete: kind, maxLength: 20}));
    const box = dialog('비밀번호 바꾸기', [field('지금 비밀번호', boxes[0]), field('새 비밀번호 (6자 이상)', boxes[1]), field('새 비밀번호 한 번 더', boxes[2])], [btn('바꾸기', async () => {
      if (boxes[1].value !== boxes[2].value) return toast('두 번 적은 비밀번호가 다릅니다.', true);
      const got = await post('/pin', {old: boxes[0].value, new: boxes[1].value});
      if (got) { renew(got.token); box.close(); toast('비밀번호를 바꿨습니다.'); }
    }, 'main')], {narrow: true});
  }
  async function mine() {
    const me = who();
    if (me.role === 'parent') return family(me);
    const got = await get('/family');
    if (!got) return;
    frame(true);
    const {student} = me, box = h('div', {class: 'family'});
    const draw = data => box.replaceChildren(h('p', {class: 'code', 'aria-label': `연결 번호 ${[...data.code].join(' ')}`}, data.code), h('p', {class: 'sub'}, `학부모님이 oxchem.co.kr에서 ‘가입하기 → 학부모’를 누르고 이 번호를 적으면 성적이 이어집니다. ${day(data.until)}까지 쓸 수 있습니다.`),
      h('p', {class: 'ways'}, btn('번호 복사', () => navigator.clipboard.writeText(data.code).then(() => toast('복사했습니다.'), () => toast('복사하지 못했습니다. 번호를 직접 적어 주세요.', true)), 'small'), btn('새 번호 받기', async () => { const next = await post('/family'); if (next) draw(next); }, 'small quiet')),
      ...data.parents.map(one => h('p', {class: 'linked'}, h('span', {}, `${one.name} 님이 성적을 보고 있습니다`), h('button', {type: 'button', class: 'link', onclick: async () => { if (!await ask('연결을 끊을까요?', `${one.name} 님은 더 이상 성적을 볼 수 없습니다.`, '끊기')) return; const next = await run(() => api(`/api/home/student/family/${one.id}`, {method: 'DELETE'})); if (next) draw(next); }}, '끊기'))));
    draw(got);
    show(h('h1', {}, '내 정보'), h('section', {class: 'lines first'},
      line('이름', [h('b', {}, student.name), h('p', {}, [student.group, student.school].filter(Boolean).join(' · '))]),
      line('분류', [h('b', {}, TRACKS[student.track][0]), h('p', {}, TRACKS[student.track][1])], btn('바꾸기', () => choose(student.track), 'quiet')),
      line('로그인', [h('b', {}, student.google ? 'Google 계정' : student.login || `학생번호 ${student.code}`), student.google || student.login ? h('p', {}, `학생번호 ${student.code}`) : null], student.google && !student.login ? null : btn('비밀번호 바꾸기', newPin, 'quiet'))),
      h('section', {}, h('h2', {}, '학부모 연결'), box));
  }

  // ───────── 학부모 ─────────
  /** 자녀를 더 잇는다. 번호가 있으면 바로, 없으면 선생님이 확인한 뒤에. */
  function addChild() {
    const code = h('input', {type: 'text', maxLength: 8, autocapitalize: 'characters', autocomplete: 'off', placeholder: '여섯 글자'}), child = h('input', {type: 'text', maxLength: 30}), school = h('input', {type: 'text', maxLength: 40, placeholder: '예) 화성고 1학년'});
    const box = dialog('자녀 연결', [field('자녀 연결 번호', code), h('p', {class: 'muted'}, '자녀 화면의 ‘내 정보’에 있습니다. 번호가 없으면 아래에 적어 신청해 주세요.'), h('div', {class: 'two'}, field('자녀 이름', child), field('학교나 반', school))], [btn('잇기', async () => {
      const got = await post('/children', {code: code.value, child: child.value, school: school.value});
      if (!got) return;
      box.close(); toast(got.linked ? '이었습니다.' : '신청했습니다. 선생님이 확인하면 성적이 보입니다.'); again();
    }, 'main')], {narrow: true});
  }
  function family(me) {
    frame(true);
    show(h('h1', {}, '내 정보'), h('section', {class: 'lines first'}, line('이름', h('b', {}, me.parent.name), me.parent.pin ? btn('비밀번호 바꾸기', newPin, 'quiet') : null),
      ...me.children.map(one => line('자녀', [h('b', {}, one.name), h('p', {}, one.group || '')])),
      ...me.asks.map(one => line('확인 중', [h('b', {}, one.child), h('p', {}, `${day(one.created)}에 신청했습니다. 선생님이 확인하면 이어집니다.`)]))), h('p', {class: 'ways'}, btn('자녀 더 잇기', addChild)));
  }
  /** 아직 이어진 자녀가 없을 때. */
  function alone(me) {
    frame(true);
    show(h('h1', {}, `${me.parent.name} 님, 반갑습니다`), h('p', {class: 'lead', style: 'margin-top:16px'}, me.asks.length ? `${me.asks.map(one => one.child).join(', ')} 학생이 맞는지 선생님이 확인하고 있습니다. 확인이 끝나면 이 화면에 성적이 나옵니다.` : '자녀를 이으면 성적과 공지를 볼 수 있습니다.'),
      h('p', {class: 'ways'}, btn('연결 번호 적기', addChild, 'main'), btn('다시 확인', again)));
  }
  async function glance() {
    const [growth, extra, shelf, jobs] = await Promise.all([get('/growth'), work.extra(), get('/files'), get('/homework')]);
    if (!growth || !extra || !shelf || !jobs) return;
    frame(true, extra.news);
    const last = growth.exams.find(one => one.rate !== null), open = jobs.items.filter(one => !one.closed && one.state !== '확인').reverse(), weak = growth.units.filter(one => one.right < one.count).slice(0, 3), name = who().student.name;
    show(h('div', {class: 'title top-line'}, h('h1', {}, name), h('p', {class: 'muted'}, who().student.group || '')),
      last ? h('section', {class: 'first'}, h('a', {class: 'recent', href: `#result/${last.id}`}, h('strong', {}, countUp(h('b', {}, ''), last.rate), h('small', {}, '점')), h('span', {}, h('b', {}, last.title), day(last.date)), h('span', {class: 'btn'}, '성적분석표 보기')), growth.trend.length > 1 ? h('div', {style: 'margin-top:30px'}, trendChart(growth.trend, name)) : null)
        : h('section', {class: 'first'}, h('p', {class: 'lead'}, '아직 본 테스트가 없습니다. 첫 테스트를 보면 여기에 점수와 성적분석표가 나옵니다.')),
      weak.length ? h('section', {}, h('h2', {}, '지금 약한 단원'), h('div', {class: 'units two-up'}, weak.map(study.unit))) : null,
      h('section', {class: 'lines'}, open.map(one => line('과제', [h('b', {}, one.title), h('p', {}, work.say(one))], h('a', {class: 'btn', href: `#homework/${one.id}`}, '보기'))), work.makeups(extra),
        line('결석', [h('b', {}, '못 오는 날이 있으면 미리 알려 주세요'), ...extra.absences.map(one => h('p', {}, `${day(one.date)} ${one.kind}${one.seen ? ' 확인됨' : ' 알림 보냄'}`))], btn('알리기', work.tellAbsence))),
      extra.notices.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '공지'), h('a', {class: 'link', href: '#notices'}, '모두 보기')), extra.notices.slice(0, 3).map(study.notice)) : null,
      shelf.items.length ? h('section', {}, h('div', {class: 'title'}, h('h2', {}, '자료'), h('a', {class: 'link', href: '#files'}, '자료실')), h('div', {class: 'files small'}, shelf.items.slice(0, 5).map(one => study.book(one, true)))) : null);
  }
  /** 한 달 리포트. 숫자는 202701 꼴의 달이다. */
  async function report(number) {
    const now = new Date(), month = /^20\d{4}$/.test(number) ? `${String(number).slice(0, 4)}-${String(number).slice(4)}` : '', back = new Date(now.getFullYear(), now.getMonth() - 1);
    let got = await get(`/report${month ? `?month=${month}` : ''}`);
    if (got && !month && !got.exams.length) got = await get(`/report?month=${back.getFullYear()}-${String(back.getMonth() + 1).padStart(2, '0')}`);          // 달이 막 바뀌어 아직 시험이 없으면 지난달을 먼저 보여 준다
    if (!got) return;
    frame(true);
    const [y, m] = got.month.split('-').map(Number), go = step => { const to = new Date(y, m - 1 + step); return to > now ? null : h('a', {class: 'btn small quiet', href: `#report/${to.getFullYear()}${String(to.getMonth() + 1).padStart(2, '0')}`}, step < 0 ? `← ${to.getMonth() + 1}월` : `${to.getMonth() + 1}월 →`); };
    show(h('div', {class: 'months noprint'}, h('span', {class: 'ways'}, go(-1), go(1)), btn('PDF로 저장', () => print(), 'small')), reportSheet(got));
  }
  return {choose, mine, alone, glance, report};
}
