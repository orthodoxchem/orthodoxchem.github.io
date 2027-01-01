// 로그인 창: 첫 화면 위에 뜬다. 로그인, 가입(학생·학부모), 확인을 기다리는 안내가 모두 이 창 안에서 바뀐다.
import {api, h} from '/static/studio/lib.js';
import {ahead} from './cloud.js';
import {connect, enter, next} from './session.js';

const TRACKS = {transfer: ['편입', '목표 대학', '예) 한의대, 약대'], school: ['내신', '학교', '예) 화성고 1학년'], csat: ['수능', '학교', '재수생은 비워 두세요']};
const field = (name, node, hint) => h('label', {class: 'f'}, h('span', {}, name, hint ? h('i', {}, hint) : null), node);
const text = props => h('input', {type: 'text', maxLength: 40, ...props}), secret = kind => h('input', {type: 'password', autocomplete: kind, maxLength: 20, required: true});
const link = (label, onclick) => h('button', {type: 'button', class: 'link', onclick}, label);
const hex = bytes => [...new Uint8Array(bytes)].map(one => one.toString(16).padStart(2, '0')).join('');
/** 카카오톡 같은 앱 안의 창에서는 구글이 로그인을 막는다. */
const inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
const G = '<svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>';
let gis = null;
/** 구글 로그인 단추를 그리는 구글의 스크립트. 창을 처음 열 때 한 번만 받는다. */
const google = () => gis ||= new Promise((resolve, reject) => { const node = h('script', {src: 'https://accounts.google.com/gsi/client', onload: () => resolve(window.google), onerror: () => { gis = null; node.remove(); reject(new Error()); }}); document.head.append(node); });

/** track: 첫 화면에서 고른 편입·내신·수능. signup 이면 가입부터 보인다. */
export function openLogin({track = 'transfer', signup = false} = {}) {
  let place = {open: true}, turn = 0, outside = false;                  // outside: 창 바깥을 눌렀는가(글자를 끌다가 밖에서 놓아도 닫히지 않게)
  const page = h('div', {class: 'page'}), back = h('button', {type: 'button', class: 'back', hidden: true, 'aria-label': '이전'}, '←');
  const box = h('dialog', {class: 'login', 'aria-label': '로그인', onpointerdown: event => { outside = event.target === box; }, onclick: event => { if (outside && event.target === box) box.close(); }}, h('header', {}, back, h('span', {class: 'mark'}, 'ORTHODOX ', h('span', {}, 'SCIENCE')), h('button', {type: 'button', class: 'shut', 'aria-label': '닫기', onclick: () => box.close()}, '×')), page);
  box.addEventListener('close', () => box.remove());

  const busy = on => { box.classList.toggle('busy', on); page.inert = on; };
  /** 창 안의 화면을 바꾼다. before 를 주면 왼쪽 위에 이전 단추가 생긴다. */
  function show(title, nodes, before = null) {
    turn += 1;
    page.replaceChildren(h('h2', {}, title), ...nodes.flat(5).filter(Boolean));
    page.classList.remove('in'); void page.offsetWidth; page.classList.add('in');
    back.hidden = !before; back.onclick = before;
    box.scrollTop = 0;
    if (matchMedia('(pointer: fine)').matches) page.querySelector('input:not([type=checkbox])')?.focus();
  }
  /** 입력 한 벌. send 가 던진 까닭은 단추 바로 위에 적는다. */
  function form(nodes, label, send, foot = []) {
    const problem = h('p', {class: 'bad', role: 'alert', hidden: true});
    return h('form', {class: 'fields', onsubmit: async event => {
      event.preventDefault(); problem.hidden = true;
      await attempt(send, problem);
    }}, nodes, problem, h('button', {class: 'btn main', type: 'submit'}, label), foot);
  }
  async function attempt(work, problem) {
    busy(true);
    try { await arrive(await work()); } catch (error) { problem.textContent = error.message; problem.hidden = false; }
    busy(false);
  }
  const post = (path, body) => api(`/api/home/student${path}`, {body});

  /** 서버의 답에 따라 다음 화면으로. */
  async function arrive(got) {
    if (!got) return;
    if (got.state === 'waiting') return waiting(got);
    if (got.state === 'join') return whoIs(got);
    if (got.state === 'first') return firstPin(got);
    await enter(got);
    box.classList.add('done');
    location.href = `my/${next()}`;
    return new Promise(() => {});                                  // 화면이 넘어갈 때까지 창을 그대로 둔다
  }

  /** 구글 단추. 열쇠가 없으면 자리를 만들지 않는다. */
  function byGoogle(after = got => got) {
    if (!place.google && !place.sample && !place.door) return null;
    const problem = h('p', {class: 'bad', role: 'alert', hidden: true}), now = turn + 1;
    const own = click => h('button', {type: 'button', class: 'btn google', onclick: click}, h('span', {html: G}), 'Google로 계속하기');
    const fail = message => { problem.textContent = message; problem.hidden = false; };
    if (place.sample && !place.google) return [own(() => attempt(async () => after(await post('/google', {demo: true})), problem)), problem, or()];
    if (inApp) return [own(() => { if (/KAKAOTALK/i.test(navigator.userAgent)) location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(`${location.origin}/#login`)}`; else fail('이 앱 안에서는 구글이 로그인을 막습니다. 크롬이나 사파리에서 oxchem.co.kr 을 열어 주세요.'); }), problem, or()];
    const nonce = hex(crypto.getRandomValues(new Uint8Array(24)));
    if (!place.google) return [own(() => attempt(async () => after(await post('/google', {door: await byDoor(nonce, late => attempt(async () => after(await post('/google', {door: late, nonce})), problem)), nonce})), problem)), problem, or()];
    const host = h('div', {class: 'g-host'});
    Promise.all([google(), crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))]).then(([lib, sum]) => {
      if (turn !== now) return;
      lib.accounts.id.initialize({client_id: place.google, nonce: hex(sum), callback: got => attempt(async () => after(await post('/google', {credential: got.credential, nonce})), problem)});
      lib.accounts.id.renderButton(host, {type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: Math.min(400, host.clientWidth), locale: 'ko'});
    }).catch(() => { host.remove(); fail('구글에 연결하지 못했습니다. 아래에서 번호로 로그인할 수 있습니다.'); });
    return [host, problem, or()];
  }
  /** 구글이 여는 작은 창에서 계정을 고르면, 그 창이 서명한 이메일을 돌려준다. 창이 닫히면 단추를 되돌리되, 구글이 창 사이를 끊어 닫힌 것처럼 보일 때도 있어 5분 동안은 표를 기다렸다가 late 로 잇는다. */
  function byDoor(nonce, late) {
    const small = open(`${place.door}?n=${nonce}`, 'ox-google', `popup,width=480,height=640,left=${Math.max(0, screenX + (outerWidth - 480) / 2)},top=${Math.max(0, screenY + (outerHeight - 640) / 2)}`);
    if (!small) return Promise.reject(new Error('브라우저가 구글 창을 막았습니다. 팝업을 허용하고 다시 눌러 주세요.'));
    return new Promise((resolve, reject) => {
      let gone = false;
      const talk = new BroadcastChannel('ox-google'), end = work => { clearInterval(look); clearTimeout(limit); removeEventListener('message', hear); talk.close(); try { small.close(); } catch { /* 이미 닫혔다 */ } work(); };
      const take = value => { if (typeof value === 'string' && /^[\w=-]{20,2000}\.[0-9a-f]{64}$/.test(value)) end(() => gone ? box.isConnected && late(value) : resolve(value)); };
      const hear = event => { if (/^https:\/\/([\w-]+\.)*(googleusercontent|google)\.com$/.test(event.origin)) take(event.data?.ox); };
      addEventListener('message', hear); talk.onmessage = event => take(event.data);
      const look = setInterval(() => { if (small.closed) { gone = true; clearInterval(look); reject(new Error('구글 창에서 계정을 고르면 이어집니다. 창이 안 보이면 다시 눌러 주세요.')); } }, 700), limit = setTimeout(() => end(() => gone || reject(new Error('시간이 지났습니다. 다시 눌러 주세요.'))), 300000);
    });
  }
  const or = () => h('p', {class: 'or'}, h('span', {}, '또는'));

  // ───────── 로그인 ─────────
  function signIn() {
    if (!place.open) return closed();
    const id = text({maxLength: 100, required: true, autocomplete: 'username', autocapitalize: 'none', placeholder: place.cloud ? '010-0000-0000 또는 이메일' : '010-0000-0000'}), pin = secret('current-password');
    show('로그인', [byGoogle(), form([field(place.cloud ? '휴대폰 번호, 학생번호, 이메일' : '휴대폰 번호나 학생번호', id), field('비밀번호', pin)], '로그인', () => post('/login', {id: id.value, pin: pin.value}), [
      h('p', {class: 'hint'}, '처음이세요? ', link('가입하기', () => whoIs())),
      place.sample ? h('p', {class: 'hint'}, link('예시 학생으로 보기', () => { id.value = place.student.code; pin.value = place.student.pin; id.form.requestSubmit(); }), link('예시 학부모로 보기', () => { id.value = place.parent.id; pin.value = place.parent.pin; id.form.requestSubmit(); })) : h('p', {class: 'hint'}, place.cloud ? '성적분석에서 쓰던 이메일과 비밀번호 네 자리로도 그대로 들어옵니다. 비밀번호를 잊었으면 선생님께 말씀해 주세요.' : '비밀번호를 잊었으면 선생님께 말씀해 주세요. 바로 새로 드립니다.')])]);
  }
  /** 성적분석에 이름만 있고 비밀번호를 아직 정하지 않은 학생. */
  function firstPin(got) {
    const pin = secret('new-password'), again = secret('new-password'); pin.minLength = 6;
    show('비밀번호 정하기', [h('p', {}, '처음 들어오셨네요. 앞으로 쓸 비밀번호를 정하면 지난 성적까지 바로 보입니다.'), form([h('div', {class: 'two'}, field('비밀번호', pin, '6자 이상'), field('한 번 더', again))], '정하고 들어가기', () => { if (pin.value !== again.value) throw new Error('두 번 적은 비밀번호가 다릅니다.'); return post('/first', {ticket: got.ticket, pin: pin.value}); })], signIn);
  }
  /** 새 로그인과 이어지지 않으면 말없이 성적분석으로 보낸다. 거기는 언제나 열려 있다. */
  function closed() { location.href = '/test/'; }

  // ───────── 가입 ─────────
  /** got 은 구글로 이미 확인된 사람. 없으면 계정부터 만든다. */
  function whoIs(got = null) {
    const row = (name, about, go) => h('button', {type: 'button', onclick: go}, h('b', {}, name), h('span', {}, about), h('i', {'aria-hidden': 'true'}, '→'));
    show('누구신가요?', [h('div', {class: 'rows'}, row('학생', '시험을 보고 성적분석표와 자료를 받습니다', () => got ? student(got) : account('student')), row('학부모', '자녀의 성적과 공지를 봅니다', () => got ? parent(got) : account('parent')))], signIn);
  }
  function account(role) {
    const go = async got => { if (got.state !== 'join') return got; (role === 'student' ? student : parent)(got); return null; };
    const phone = text({type: 'tel', maxLength: 20, required: true, autocomplete: 'tel', placeholder: '010-0000-0000'}), pin = secret('new-password'), again = secret('new-password');
    pin.minLength = 6;
    show(role === 'student' ? '학생 가입' : '학부모 가입', [byGoogle(go), form([field('휴대폰 번호', phone), h('div', {class: 'two'}, field('비밀번호', pin, '6자 이상'), field('한 번 더', again))], '다음', async () => {
      if (pin.value !== again.value) throw new Error('두 번 적은 비밀번호가 다릅니다.');
      return go(await post('/begin', {phone: phone.value, pin: pin.value}));
    })], () => whoIs());
  }
  /** [체크 칸, 동의 글 한 줄] */
  const agree = (what, more = '') => { const input = h('input', {type: 'checkbox', required: true}); return [input, h('label', {class: 'agree'}, input, h('span', {}, `${what} 수업 관리와 성적 안내에 쓰는 데 동의합니다. 그만둘 때 말씀하시면 모두 지웁니다.${more}`))]; };

  function student(got) {
    let pick = TRACKS[track] ? track : 'transfer';
    const name = text({value: got.name, required: true, maxLength: 30, autocomplete: 'name'}), code = text({maxLength: 8, autocapitalize: 'characters', autocomplete: 'off', placeholder: '여섯 글자', value: place.class_code || ''}), goal = text(), label = h('span'), phone = text({type: 'tel', autocomplete: 'tel', placeholder: '010-0000-0000'}), home = text({type: 'tel', placeholder: '010-0000-0000'});
    const [yes, line] = agree('이름, 학교, 전화번호, 이메일과 성적을', ' 만 14세 미만은 보호자와 함께 가입해 주세요.');
    const tabs = h('div', {class: 'tabs', role: 'group', 'aria-label': '무엇을 준비하나요'}, Object.entries(TRACKS).map(([key, [title]]) => h('button', {type: 'button', value: key, onclick: () => { pick = key; draw(); }}, title)));
    const draw = () => { tabs.style.setProperty('--now', Object.keys(TRACKS).indexOf(pick)); tabs.querySelectorAll('button').forEach(one => one.setAttribute('aria-pressed', String(one.value === pick))); label.textContent = TRACKS[pick][1]; goal.placeholder = TRACKS[pick][2]; };
    draw();
    show('이름과 반', [tabs, form([h('div', {class: 'two'}, field('이름', name), field('반 코드', code, '없으면 비워 두기')), h('label', {class: 'f'}, label, goal), h('div', {class: 'two'}, got.email ? field('내 전화', phone) : null, field('부모님 전화', home)), line], '가입하기',
      () => post('/join', {ticket: got.ticket, track: pick, code: code.value, name: name.value, [pick === 'transfer' ? 'goal' : 'school']: goal.value, phone: phone.value, parent_phone: home.value, agreed: yes.checked}).then(made => made.state === 'waiting' ? {...got, ...made} : made),
      h('p', {class: 'hint'}, link('이미 학생번호가 있어요', () => number(got))))], () => whoIs(got));
  }
  /** 전에 쓰던 학생번호를 한 번만 적으면 그동안의 성적이 새 계정으로 이어진다. */
  function number(got) {
    const code = text({inputMode: 'numeric', maxLength: 4, required: true}), pin = secret('current-password');
    show('학생번호로 이어받기', [h('p', {}, '한 번만 적으면 그동안의 성적이 이 계정으로 이어집니다.'), form([h('div', {class: 'two'}, field('학생번호', code), field('비밀번호', pin))], '이어받기', () => post('/join/number', {ticket: got.ticket, code: code.value, pin: pin.value}))], () => student(got));
  }
  function parent(got, byName = false) {
    const name = text({value: got.name, required: true, maxLength: 30, autocomplete: 'name'}), phone = text({type: 'tel', autocomplete: 'tel', required: byName, placeholder: '010-0000-0000'});
    const code = text({maxLength: 8, autocapitalize: 'characters', autocomplete: 'off', required: !byName, placeholder: '여섯 글자'}), child = text({required: byName, maxLength: 30}), school = text({placeholder: '예) 화성고 1학년'}), [yes, line] = agree('이름, 전화번호, 이메일을');
    show('자녀 연결', [form([field('학부모 이름', name), byName ? h('div', {class: 'two'}, field('자녀 이름', child), field('학교나 반', school)) : field('자녀 연결 번호', code, '자녀 화면의 ‘내 정보’에 있습니다'), got.email ? field('휴대폰 번호', phone, '수업에 등록한 번호') : null, line], '가입하기',
      () => post('/join', {role: 'parent', ticket: got.ticket, name: name.value, phone: phone.value, code: code.value, child: child.value, school: school.value, agreed: yes.checked}),
      h('p', {class: 'hint'}, byName ? link('연결 번호가 있어요', () => parent(got)) : link('번호가 없어요. 자녀 이름으로 신청하기', () => parent(got, true))))], () => whoIs(got));
  }
  function waiting(got) {
    const problem = h('p', {class: 'bad', role: 'alert', hidden: true});
    show('가입을 신청했습니다', [h('p', {}, '선생님이 확인하면 바로 들어올 수 있습니다. 반 코드를 받았다면 코드를 적고 지금 들어가세요.'), h('div', {class: 'fields'}, problem,
      h('button', {type: 'button', class: 'btn main', onclick: () => attempt(async () => { const now = await post('/join/check', {ticket: got.ticket}); if (now.state !== 'in') throw new Error('아직 확인 전입니다.'); return now; }, problem)}, '다시 확인'), h('button', {type: 'button', class: 'btn', onclick: () => student(got)}, '반 코드 적기'))]);
  }

  document.body.append(box);
  box.showModal();
  busy(true);
  connect().then(found => { place = found; busy(false); ahead(['/api/home/info']);          // 구글 서버를 미리 깨워 로그인 단추를 누를 때 기다리지 않게 한다
    signup && place.open ? whoIs() : signIn(); });
}
