// 홈페이지와 서버를 잇고, 누가 로그인했는지 기억한다. 첫 화면·학생 화면·학부모 리포트가 함께 쓴다.
// 서버는 선생님 구글 계정에서 24시간 돈다. 주소는 connect.json 에 있다. 선생님 컴퓨터가 직접 보여 주는 화면이면 그 컴퓨터에 바로 묻는다.
import {ahead, forgetAll, open} from './cloud.js';
import {api, net} from '/static/studio/lib.js';

const ROOT = new URL('.', import.meta.url), LOGIN = 'ox-login', LINK = 'ox-link', FIRST = 'ox-first', NEXT = 'ox-next', LOCAL = location.hostname === 'localhost';
const read = (store, name) => { try { return JSON.parse(store.getItem(name)); } catch { return null; } };
const write = (store, name, value) => { try { value === null ? store.removeItem(name) : store.setItem(name, JSON.stringify(value)); } catch { /* 저장이 막힌 브라우저에서는 이 화면에서만 기억한다 */ } };

net.offline = '인터넷이 잠깐 끊겼습니다. 다시 눌러 주세요.';
net.token = read(localStorage, LOGIN)?.token || '';

/** 서버를 찾는다. {open 이어졌는가, cloud 구글 서버인가, google 구글 로그인 키, door 구글 로그인 창, sample 예시 자료인가, …} */
export async function connect(fresh = false) {
  const saved = fresh ? null : read(sessionStorage, LINK);
  if (saved && Date.now() - saved.at < 600000) { if (saved.cloud) open(saved.url); return saved; }
  write(sessionStorage, LINK, null);
  try {
    const {url = '', here = false, google = '', door = ''} = await (await fetch(new URL('connect.json', ROOT), {cache: 'no-store', signal: AbortSignal.timeout(8000)})).json();
    const cloud = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) || LOCAL && /^http:\/\/127\.0\.0\.1:\d+\/exec$/.test(url);
    if (!here && !cloud) return {open: false};
    const found = cloud ? {open: true, cloud, url, google, door, at: Date.now()} : {open: true, at: Date.now(), ...await (await fetch('/api/home/info', {cache: 'no-store', signal: AbortSignal.timeout(9000)})).json()};
    if (cloud) open(url);
    write(sessionStorage, LINK, found);
    return found;
  } catch { return {open: false}; }
}

/** 이 기기에 로그인해 둔 사람 {role, name}. 표가 아직 살아 있는지는 서버에 물어야 안다. */
export const who = () => read(localStorage, LOGIN);
/** 로그인에 성공했을 때: 표를 적어 두고 첫 자료까지 받아, 다음 화면이 기다림 없이 열리게 한다. */
export async function enter(got) {
  net.token = got.token || '';
  write(localStorage, LOGIN, {role: got.role, name: '', token: net.token});
  return store(await api('/api/home/student/me'));
}
/** 비밀번호를 바꾸면 새 표를 받는다. */
export function renew(token) { if (!token) return; net.token = token; write(localStorage, LOGIN, {...read(localStorage, LOGIN), token}); }
/** 첫 화면에 머무는 동안 내 화면의 첫 자료를 받아 둔다. */
export const warm = () => ahead(['/me', '/work', '/files', '/growth', '/tests'].map(one => `/api/home/student${one}`));
/** 서버가 준 내 자료에서 이름을 챙긴다. */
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
export function forget() { net.token = ''; net.child = null; forgetAll(); write(localStorage, LOGIN, null); write(sessionStorage, FIRST, null); }
export async function leave() { await api('/api/home/student/logout', {body: {}}).catch(() => {}); forget(); }

/** 로그인한 뒤에 열 화면. 로그인 없이 들어온 주소를 기억해 두었다가 그리로 보낸다. */
export const remember = hash => write(sessionStorage, NEXT, hash);
export function next() { const hash = read(sessionStorage, NEXT); write(sessionStorage, NEXT, null); return typeof hash === 'string' && /^#[a-z]+(\/\d+){0,2}$/.test(hash) ? hash : ''; }
