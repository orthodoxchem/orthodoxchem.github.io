// 구글에서 24시간 도는 홈페이지 서버와 이야기하는 길. 화면은 /api/home/… 주소를 그대로 부르고, 여기서 같은 순간의 부름을 한 번에 모아 보낸다.
// 구글은 한 번 다녀오는 데 1~2초가 걸린다. 그래서 다음에 열 만한 자료를 미리 받아 두고, 받은 답은 몇 분 동안 기억한다.
import {net} from '/static/studio/lib.js';

const KEEP = 180000, SHELF = 'ox-kept', HOME = '/api/home/student', FIRST = ['/me', '/work', '/files', '/growth', '/tests'];
const ENTER = /\/student\/(login|first|join|join\/number|join\/check|google)$/;
const TWICE = /\/student\/(login|begin|exams\/\d+|tests\/\d+|files\/seen|videos\/\d+|stars\/\d+|bank\/scope)$/;     // 두 번 가도 결과가 같은 부름. 이것만 저절로 다시 보낸다
const LASTING = /\/student\/(practice\/\d+|bank)$/;                                                                  // 내 기록이 바뀌어도 그대로인 답
const READS = /\/student\/(notices|questions)$/;                                                                     // 읽은 것으로 표시되는 화면은 미리 받지 않는다
const kept = new Map(), pictures = new Map();
let address = '', queue = [], timer = 0;

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const base64 = blob => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); });
/** 학부모는 어느 자녀의 자료인지 함께 보낸다. */
const full = path => net.child && path.startsWith(HOME) ? `${path}${path.includes('?') ? '&' : '?'}child=${net.child}` : path;
const fresh = one => one && Date.now() - one.at < KEEP;

/** 부름 여럿을 한 번에 보낸다. 잠깐 끊긴 것이면 두 번까지 다시 보낸다. */
async function post(calls, again) {
  for (let turn = 0; ; turn++) {
    try {
      const answer = await fetch(address, {method: 'POST', credentials: 'omit', redirect: 'follow', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({token: net.token, calls})});
      const {answers} = await answer.json();
      if (answers?.length === calls.length) return answers;
      throw new Error();
    } catch { if (!again || turn === 2) throw new Error(net.offline); await pause(500 + turn * 1200); }
  }
}
async function send() {
  const jobs = queue;
  queue = []; timer = 0;
  for (let from = 0; from < jobs.length; from += 12) {
    const some = jobs.slice(from, from + 12);
    post(some.map(one => one.call), some.every(one => one.call.method === 'GET' || TWICE.test(one.call.path))).then(answers => some.forEach((one, i) => one.resolve(answers[i])), error => some.forEach(one => one.reject(error)));
  }
}
const ask = call => new Promise((resolve, reject) => { queue.push({call, resolve, reject}); timer ||= setTimeout(send, 8); });

/** 읽는 부름. 방금 받은 답이 있으면 그것을 쓴다. */
function read(path) {
  const name = full(path), had = kept.get(name);
  if (fresh(had)) return had.answer;
  const answer = ask({method: 'GET', path: name}), one = {at: Date.now(), answer};
  kept.set(name, one);
  const drop = () => { if (kept.get(name) === one) kept.delete(name); };
  answer.then(got => { if (got.status === 200) one.got = got; else drop(); }, drop);
  return answer;
}
function changed() { for (const name of kept.keys()) if (!LASTING.test(name.split('?')[0])) kept.delete(name); }

async function write(path, method, body) {
  const call = {method, path: full(path), body: body instanceof Blob ? {photo: await base64(body)} : body ? JSON.parse(body) : {}};
  if (!ENTER.test(path)) { const got = await ask(call); if (got.status === 200) { if (path.endsWith('/bank/scope') || /\/stars\/\d+$/.test(path)) kept.clear(); else if (!/\/(seen|videos\/\d+)$/.test(path)) changed(); } return got; }
  // 로그인하면서 첫 화면의 자료까지 한 번에 받는다
  const [got, ...first] = await post([call, ...FIRST.map(one => ({method: 'GET', path: HOME + one}))], TWICE.test(path));
  if (got.status === 200 && got.data.state === 'in') { kept.clear(); first.forEach((one, i) => { if (one.status === 200) kept.set(HOME + FIRST[i], {at: Date.now(), got: one, answer: Promise.resolve(one)}); }); }
  return got;
}

/** fetch 와 같은 모양의 답을 돌려준다. */
async function via(path, {method = 'GET', body} = {}) {
  const got = await (method === 'GET' ? read(path) : write(path, method, body));
  return new Response(JSON.stringify(got.data), {status: got.status, headers: {'Content-Type': 'application/json'}});
}

/** 사진과 자료 파일. 한 번 받은 것은 이 화면에 있는 동안 다시 받지 않는다. {url, name, type} */
function blob(path) {
  if (!pictures.has(path)) pictures.set(path, post([{method: 'GET', path: full(path)}], true).then(([got]) => {
    if (got.status !== 200) throw new Error(got.data?.detail || net.offline);
    const text = atob(got.data.data), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return {url: URL.createObjectURL(new Blob([bytes], {type: got.data.type})), name: got.data.name, type: got.data.type};
  }).catch(error => { pictures.delete(path); throw error; }));
  return pictures.get(path);
}

/** 다음에 열 만한 자료를 미리 받아 둔다. 실패해도 말하지 않는다. */
export function ahead(paths) { if (net.via) paths.filter(path => !READS.test(path)).forEach(path => read(path).catch(() => {})); }
export function forgetAll() { kept.clear(); pictures.clear(); try { sessionStorage.removeItem(SHELF); } catch { /* 저장이 막힌 브라우저 */ } }

/** 첫 화면에서 받아 둔 자료를 내 화면으로 가져간다. 새로 고침하면 새로 받는다. */
function carry() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SHELF) || '[]');
    sessionStorage.removeItem(SHELF);
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') for (const [name, at, got] of saved) if (Date.now() - at < KEEP) kept.set(name, {at, got, answer: Promise.resolve(got)});
  } catch { /* 저장이 막힌 브라우저에서는 새로 받는다 */ }
  addEventListener('pagehide', () => {
    if (!net.token) return;
    const rows = [...kept].filter(([, one]) => one.got && fresh(one)).map(([name, one]) => [name, one.at, one.got]);
    try { sessionStorage.setItem(SHELF, JSON.stringify(rows)); } catch { try { sessionStorage.setItem(SHELF, JSON.stringify(rows.filter(([name]) => FIRST.includes(name.split('?')[0].slice(HOME.length))))); } catch { /* 다음 화면이 새로 받는다 */ } }
  });
}
/** 이 주소의 서버를 쓰기 시작한다. */
export function open(url) {
  if (!net.via) carry();
  address = url;
  Object.assign(net, {via, blob});
}
