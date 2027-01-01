// 홈페이지와 선생님 컴퓨터를 잇고, 누가 로그인했는지 기억한다. 첫 화면·학생 화면·학부모 리포트가 함께 쓴다.
// 접속 주소는 켤 때마다 바뀔 수 있어 connect.json 에서 지금 주소를 읽는다. 선생님 컴퓨터가 직접 보여 주는 화면이면 같은 주소를 그대로 쓴다.
import {api, net} from '/static/studio/lib.js';

const ROOT = new URL('.', import.meta.url), LOGIN = 'ox-login', LINK = 'ox-link', FIRST = 'ox-first', NEXT = 'ox-next', LOCAL = location.hostname === 'localhost';
const read = (store, name) => { try { return JSON.parse(store.getItem(name)); } catch { return null; } };
const write = (store, name, value) => { try { value === null ? store.removeItem(name) : store.setItem(name, JSON.stringify(value)); } catch { /* 저장이 막힌 브라우저에서는 이 화면에서만 기억한다 */ } };

net.offline = '인터넷이 잠깐 끊겼습니다. 다시 눌러 주세요.';
net.token = read(localStorage, LOGIN)?.token || '';

/** 선생님 컴퓨터를 찾는다. {open 이어졌는가, here 이 컴퓨터의 화면인가, google 구글 로그인 키, sample 예시 자료인가, …} */
export async function connect(fresh = false) {
  const saved = fresh ? null : read(sessionStorage, LINK);
  if (saved && Date.now() - saved.at < 600000) { net.base = saved.base; return saved; }
  write(sessionStorage, LINK, null);
  try {
    const {url = '', here = false} = await (await fetch(new URL('connect.json', ROOT), {cache: 'no-store', signal: AbortSignal.timeout(8000)})).json();
    if (!here && !/^https:\/\/[a-z0-9.-]+$/.test(url) && !(LOCAL && /^http:\/\/localhost:\d+$/.test(url))) return {open: false};
    const base = here ? '' : url, info = await (await fetch(`${base}/api/home/info`, {cache: 'no-store', signal: AbortSignal.timeout(9000)})).json(), found = {open: true, here, base, at: Date.now(), ...info};
    net.base = base;
    write(sessionStorage, LINK, found);
    return found;
  } catch { return {open: false}; }
}
net.lost = async () => { const before = net.base; return (await connect(true)).open && net.base !== before; };

/** 이 기기에 로그인해 둔 사람 {role, name}. 표가 아직 살아 있는지는 서버에 물어야 안다. */
export const who = () => read(localStorage, LOGIN);
/** 로그인에 성공했을 때: 표를 적어 두고 첫 자료까지 받아, 다음 화면이 기다림 없이 열리게 한다. */
export async function enter(got) {
  net.token = got.token || '';
  write(localStorage, LOGIN, {role: got.role, name: '', token: net.token});
  return store(await api('/api/home/student/me'));
}
/** 서버가 준 내 자료에서 이름과 읽기 열쇠를 챙긴다. */
export function store(me) {
  write(localStorage, LOGIN, {role: me.role, name: me.role === 'parent' ? me.parent.name : me.student.name, token: net.token});
  write(sessionStorage, FIRST, {at: Date.now(), me});
  return me;
}
/** 방금 받아 둔 내 자료. 30초가 지났으면 없다. */
export function first() {
  const got = read(sessionStorage, FIRST);
  write(sessionStorage, FIRST, null);
  return got && Date.now() - got.at < 30000 ? got.me : null;
}
export function forget() { net.token = net.key = ''; net.child = null; write(localStorage, LOGIN, null); write(sessionStorage, FIRST, null); }
export async function leave() { await api('/api/home/student/logout', {body: {}}).catch(() => {}); forget(); }

/** 로그인한 뒤에 열 화면. 로그인 없이 들어온 주소를 기억해 두었다가 그리로 보낸다. */
export const remember = hash => write(sessionStorage, NEXT, hash);
export function next() { const hash = read(sessionStorage, NEXT); write(sessionStorage, NEXT, null); return typeof hash === 'string' && /^#[a-z]+(\/\d+){0,2}$/.test(hash) ? hash : ''; }
