// 학생 화면의 과제 사진, 질문, 오늘의 문항, 오답노트, 결석 알리기. 성적·반 분석·취약단원·공지·자료실은 study.js 에 있다.
import {api, ask, dialog, field, h, load, run, select, toast} from '/static/studio/lib.js';
import {tiles, uploader} from '../photos.js';

const get = path => load(() => api('/api/home/student' + path));
const post = (path, body = {}) => run(() => api('/api/home/student' + path, {body}));
const btn = (label, onclick, kind = '') => h('button', {type: 'button', class: `btn ${kind}`, onclick}, label);
const day = text => { const [, m, d] = text.slice(0, 10).split('-').map(Number); return `${m}월 ${d}일`; };
const local = shift => { const now = new Date(Date.now() + shift * 86400000); return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/** 마감까지 남은 때를 사람 말로. */
export function due(text) {
  const [date, time] = text.split(' '), left = Math.round((new Date(date) - new Date(local(0))) / 86400000), over = new Date(text.replace(' ', 'T')) < new Date();
  if (over) return {text: `${day(date)} 마감 지남`, hot: true};
  if (left === 0) return {text: `오늘 ${time}까지`, hot: true};
  if (left === 1) return {text: `내일 ${time}까지`, hot: true};
  return {text: `${day(date)} ${time}까지 · ${left}일 남음`, hot: false};
}
const STATE = {'안 냄': '아직 안 냄', '담는 중': '사진을 담았지만 아직 안 냄', '냄': '냄', '확인': '선생님이 확인함', '다시': '다시 해오기'};

export default function pages({show, frame, fill, practice, parent}) {
  // ───────── 오늘 화면에 얹는 줄 ─────────
  /** 이름, 내용, 단추 한 줄. 첫 화면의 수업 줄과 같은 모양이다. */
  const line = (name, title, note, act, kind = '') => h('div', {class: `row ${kind}`}, h('h3', {}, name), h('div', {}, h('b', {}, title), note ? h('p', {}, note) : null), act);
  const todo = work => work.homework.map(one => { const left = due(one.due), done = one.state === '냄';
    return line('과제', one.title, done ? '냈습니다. 선생님 확인을 기다립니다.' : one.state === '다시' ? h('span', {class: 'bad'}, `다시 해오기: ${one.comment}`) : h('span', {class: left.hot ? 'bad' : ''}, left.text), h('a', {class: done ? 'btn' : 'btn main', href: `#homework/${one.id}`}, done ? '보기' : '사진 올리기')); });
  /** 과제 한 줄 설명: 마감이나 지금 상태. 학부모 화면에서도 쓴다. */
  const say = one => one.state === '냄' ? '냈습니다. 선생님 확인을 기다립니다.' : one.state === '다시' ? '다시 해오기' : due(one.due).text;
  const today = work => line('5문항', work.today >= work.goal ? '오늘 몫을 다 풀었습니다' : '오늘의 문항', h('span', {class: 'daily'}, h('span', {class: 'dots', role: 'img', 'aria-label': `${work.goal}문항 가운데 ${Math.min(work.today, work.goal)}문항 풂`}, Array.from({length: work.goal}, (_, i) => h('i', {class: i < work.today ? 'on' : '', style: `--d:${i * 70}ms`}))), work.streak > 1 ? `${work.streak}일째 이어서 푸는 중` : null),
    work.today >= work.goal ? null : btn('풀기', daily, 'main'));
  const makeups = work => (work.makeups || []).map(one => line('보강', `${day(one.at)} ${one.at.slice(11, 16)}`, one.memo || '못 들은 수업을 채우는 날입니다.', null));
  const absence = work => h('p', {class: 'tail'}, work.absences.map(one => h('span', {}, `${day(one.date)} ${one.kind}${one.seen ? ' 확인됨' : ' 알림 보냄'}`)), h('button', {type: 'button', class: 'link', onclick: tellAbsence}, '결석·지각 알리기'));
  function tellAbsence() {
    let kind = '결석';
    const date = h('input', {type: 'date', value: local(0), min: local(0)}), reason = h('input', {type: 'text', maxLength: 300, placeholder: '예: 감기로 병원에 갑니다'});
    const box = dialog('결석·지각 알리기', [h('div', {class: 'two'}, field('날짜', date), field('종류', select(['결석', '지각', '조퇴'].map(one => [one, one]), kind, value => { kind = value; }))), field('까닭', reason)],
      [btn('선생님께 알리기', async () => { if (await post('/absence', {date: date.value, kind, reason: reason.value})) { box.close(); toast('선생님께 알렸습니다.'); if (['', '#home'].includes(location.hash)) dispatchEvent(new Event('hashchange')); } }, 'main')], {narrow: true});
  }

  // ───────── 과제 ─────────
  async function homeworks() {
    const got = await get('/homework');
    if (!got) return;
    frame(true);
    const open = got.items.filter(one => one.state !== '확인' && !one.closed).reverse(), done = got.items.filter(one => one.state === '확인' || one.closed);
    const row = one => h('a', {href: `#homework/${one.id}`}, h('time', {}, day(one.due)), h('span', {}, one.title, h('small', {}, one.comment && one.state !== '냄' ? `선생님: ${one.comment}` : one.closed && one.state === '안 냄' ? '내지 않고 끝난 과제' : due(one.due).text)), h('strong', {class: ['안 냄', '담는 중', '다시'].includes(one.state) ? 'bad' : ''}, one.late && one.state === '냄' ? '늦게 냄' : one.state === '담는 중' ? '안 냄' : one.state));
    show(h('h1', {}, '과제'), parent() ? null : h('p', {class: 'sub'}, '푼 종이를 휴대폰으로 찍어 올리면 됩니다.'), h('section', {}, h('h2', {}, '할 과제'), open.length ? h('div', {class: 'past jobs'}, open.map(row)) : h('p', {class: 'sub'}, '지금 할 과제가 없습니다.')),
      done.length ? h('section', {}, h('h2', {}, '끝난 과제'), h('div', {class: 'past jobs'}, done.map(row))) : null);
  }
  async function homework(id) {
    let data = await get(`/homework/${id}`);
    if (!data) { location.hash = '#homework'; return; }
    frame(true);
    const body = h('div', {class: 'handin'}), memo = h('textarea', {rows: 2, maxLength: 500, value: data.memo, placeholder: '어려웠던 문항이나 남길 말 (없으면 비워 둡니다)'});
    const drop = async one => { if (!await ask('사진을 뺄까요?', '뺀 사진은 되돌릴 수 없습니다.', '빼기')) return; const next = await run(() => api(`/api/home/student/homework/${id}/photos/${one.id}`, {method: 'DELETE'})); if (next) { data = next; draw(); } };
    const camera = uploader({path: () => `/api/home/student/homework/${id}/photos`, done: photo => { data.photos.push(photo); draw(); }, busy: left => { hand.disabled = left > 0; }});
    const hand = btn('과제 내기', async () => { hand.disabled = true; const next = await post(`/homework/${id}`, {memo: memo.value}); hand.disabled = false; if (next) { data = next; toast('과제를 냈습니다.'); draw(); scrollTo({top: 0, behavior: 'instant'}); } }, 'main');
    const draw = () => {
      const fixed = parent() || data.state === '확인' || data.closed, when = data.submitted ? `${day(data.submitted)} ${data.submitted.slice(11, 16)}에 냈습니다${data.late ? ' (마감 뒤)' : ''}` : '';
      hand.textContent = data.state === '냄' ? '고친 내용으로 다시 내기' : data.state === '다시' ? '다시 내기' : '과제 내기';
      fill(body, h('p', {class: 'state'}, h('b', {class: ['안 냄', '담는 중', '다시'].includes(data.state) ? 'bad' : ''}, STATE[data.state]), when ? h('span', {}, when) : h('span', {class: due(data.due).hot ? 'bad' : ''}, due(data.due).text)),
        data.note ? h('p', {class: 'guide'}, data.note) : null, data.comment ? h('p', {class: 'guide teacher'}, h('b', {}, '선생님 말씀'), data.comment) : null,
        data.photos.length ? tiles(data.photos, fixed ? null : drop) : null, fixed ? null : camera,
        fixed ? data.memo ? h('p', {class: 'sub'}, `남긴 말: ${data.memo}`) : null : [data.photos.length < 1 ? h('p', {class: 'muted'}, `종이 한 장이 화면에 꽉 차게 찍어 주세요. ${data.limit}장까지 올릴 수 있습니다.`) : null, field('남길 말', memo), h('div', {class: 'steps'}, h('a', {class: 'btn quiet', href: '#homework'}, '목록'), hand)]);
      hand.disabled = !data.photos.length;
    };
    show(h('h1', {}, data.title), body); draw();
  }

  // ───────── 질문 ─────────
  /** 질문 쓰기 창. 문항에서 열면 어느 문항인지 함께 보낸다. */
  function askNow({item_id = null, about = ''} = {}) {
    const odd = about.startsWith('문항 오류'), text = h('textarea', {rows: 4, maxLength: 1500, 'aria-label': odd ? '이상한 곳' : '질문', placeholder: odd ? '어디가 이상한지 적어 주세요. 예) 정답이 두 개예요, 그림이 안 보여요' : '어디까지 풀었고 어디서 막혔는지 적으면 답을 빨리 받을 수 있습니다.'});
    let id = null;
    const photos = uploader({camera: '풀이 찍어 붙이기', gallery: '앨범에서 붙이기', hold: true, path: () => `/api/home/student/questions/${id}/photos`});
    const send = btn(odd ? '선생님께 알리기' : '질문 보내기', async () => {
      if (!text.value.trim() && !photos.count()) return toast(odd ? '어디가 이상한지 적어 주세요.' : '질문을 적거나 사진을 붙여 주세요.', true);
      send.disabled = true;
      id ||= (await post('/questions', {text: text.value.trim() || '사진을 봐 주세요.', item_id, about}))?.id;
      const all = id && await photos.flush();
      send.disabled = false;
      if (id && !all) { text.disabled = true; send.textContent = '남은 사진 올리기'; return toast('질문은 보냈지만 사진을 다 올리지 못했습니다.', true); }
      if (all) { box.close(); toast(odd ? '선생님께 알렸습니다.' : '질문을 보냈습니다.'); if (location.hash === '#questions') questions(); }
    }, 'main');
    const box = dialog(odd ? '문항이 이상해요' : '질문하기', [about ? h('p', {class: 'muted'}, about) : null, text, photos], [send]);
    text.focus();
  }
  async function questions() {
    const got = await get('/questions');
    if (!got) return;
    frame(true);
    const card = one => h('article', {class: one.fresh ? 'talk fresh' : 'talk'}, h('p', {class: 'muted'}, [one.about, day(one.asked)].filter(Boolean).join(' · ')), h('p', {class: 'said'}, one.text), one.photos.length ? tiles(one.photos) : null,
      one.answered ? h('div', {class: 'reply'}, h('b', {}, '선생님 답'), one.answer ? h('p', {}, one.answer) : null, one.answer_photos.length ? tiles(one.answer_photos) : null) : h('p', {class: 'muted'}, '답을 기다리는 중입니다.'));
    show(h('h1', {}, '질문'), h('p', {class: 'sub'}, '모르는 문항을 찍거나 글로 물어보세요. 시험 결과와 다시 풀기 화면에서도 바로 물어볼 수 있습니다.'), h('p', {style: 'margin-top:22px'}, btn('질문하기', () => askNow(), 'main')),
      h('section', {}, h('h2', {}, '내 질문'), got.mine.length ? got.mine.map(card) : h('p', {class: 'sub'}, '아직 올린 질문이 없습니다.')),
      got.shared.length ? h('section', {}, h('h2', {}, '우리 반이 함께 볼 답'), got.shared.map(card)) : null);
  }

  // ───────── 스스로 공부 ─────────
  async function daily() {
    const got = await post('/daily');
    if (!got) return;
    if (got.items.length) return practice(got.items);
    toast(got.solved >= got.goal ? '오늘 몫을 다 풀었습니다.' : '낼 문항이 아직 없습니다. 시험을 보면 여기에 문항이 생깁니다.');
  }
  /** 시험까지 남은 날. 학생이 스스로 정한다. */
  function aim(student) {
    const left = student.aim_day ? Math.round((new Date(`${student.aim_day}T00:00`) - new Date(new Date().toDateString())) / 86400000) : null;
    return h('button', {type: 'button', class: 'link', onclick: () => {
      const name = h('input', {type: 'text', maxLength: 30, value: student.aim || '', placeholder: {transfer: '예) 한양대 편입 시험', csat: '예) 수능', school: '예) 1학기 기말고사'}[student.track] || ''}), date = h('input', {type: 'date', value: student.aim_day || ''});
      const box = dialog('시험까지 며칠 남았는지 보기', [field('시험', name), field('날짜', date)], [btn('저장', async () => { if (await post('/aim', {name: name.value, day: date.value})) { box.close(); location.hash = '#home'; dispatchEvent(new HashChangeEvent('hashchange')); } }, 'main')], {narrow: true});
    }}, left === null || left < 0 ? '시험 날짜 정하기' : `${student.aim} ${left ? `D-${left}` : 'D-DAY'}`);
  }
  /** 틀린 까닭 고르기. 다음에 볼 때와 오답노트에 함께 나온다. */
  function why(item_id, now = {}) {
    let reason = now.reason || '';
    const memo = h('input', {type: 'text', maxLength: 500, value: now.memo || '', placeholder: '다음에 볼 때 도움이 될 한 줄', 'aria-label': '한 줄 메모', onchange: () => save()}), chips = h('div', {class: 'chips'});
    const save = async () => { if (await post(`/notes/${item_id}`, {reason, memo: memo.value})) { now.reason = reason; now.memo = memo.value; } };
    const draw = () => fill(chips, ['개념을 몰랐어요', '계산을 틀렸어요', '문제를 잘못 읽었어요', '시간이 모자랐어요', '찍었어요'].map(name => h('button', {type: 'button', 'aria-pressed': String(reason === name), onclick: () => { reason = reason === name ? '' : name; draw(); save(); }}, name)));
    draw();
    return h('div', {class: 'why'}, h('b', {}, '왜 틀렸나요?'), chips, memo);
  }
  async function notebook() {
    const got = await get('/notes');
    if (!got) return;
    frame(true);
    const picked = new Set(got.items.filter(one => !one.done).slice(0, 20).map(one => one.item_id)), sheet = h('div', {class: 'notebook'});
    let solved = false;
    const make = async () => {
      if (!picked.size) return toast('인쇄할 문항을 골라 주세요.', true);
      const made = await post('/notebook', {items: [...picked], solved});
      if (!made) return;
      fill(sheet, h('h2', {}, solved ? '오답노트 해설' : '오답노트'), made.items.map((one, i) => h('article', {}, h('p', {class: 'from'}, h('b', {}, String(i + 1)), one.topic || one.unit, one.exam ? h('span', {}, `${one.exam} ${one.no}번`) : null), h('div', {class: 'paper locked', html: one.html}),
        one.reason || one.memo ? h('p', {class: 'mine'}, [one.reason, one.memo].filter(Boolean).join(' · ')) : null, solved ? h('div', {class: 'explain'}, h('b', {}, `정답 ${one.answer || '-'}`), h('div', {html: one.explanation || ''})) : h('div', {class: 'room'}))));
      await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
      sheet.scrollIntoView({block: 'start'}); print();
    };
    show(h('div', {class: 'noprint'}, h('h1', {}, '오답노트 인쇄'), h('p', {class: 'sub'}, '고른 문항을 풀이 칸이 있는 종이로 뽑습니다. 40문항까지 한 번에 됩니다.'),
      got.items.length ? [h('div', {class: 'picks'}, got.items.slice(0, 200).map(one => h('label', {class: 'c'}, h('input', {type: 'checkbox', checked: picked.has(one.item_id), onchange: event => { event.target.checked ? picked.add(one.item_id) : picked.delete(one.item_id); }}), h('span', {}, one.topic || one.unit, h('small', {}, [one.exam ? `${one.exam} ${one.no}번` : '', one.reason, one.done ? '정복' : ''].filter(Boolean).join(' · ')))))),
        h('div', {class: 'steps'}, btn('문제만 인쇄', () => { solved = false; make(); }, 'main'), btn('해설까지 인쇄', () => { solved = true; make(); }))] : h('p', {class: 'sub'}, '틀린 문항이 없습니다.')), sheet);
  }

  return {aim, line, say, tellAbsence, todo, today, makeups, absence, homeworks, homework, questions, askNow, daily, why, notebook, extra: () => get('/work'), notes: () => get('/notes')};
}
