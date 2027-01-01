// 작업실이 함께 쓰는 작은 도구: 화면 요소 만들기, 서버 부르기, 알림, 창.
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;                          // 서버가 검사해 만든 문항 HTML만 넣는다
    else if (key === 'src' && tag === 'img' && net.blob && String(value).startsWith('/api/')) paint(node, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && !['list', 'form', 'type'].includes(key) && !key.includes('-')) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(9).filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

export function toast(message, error = false) {
  const node = h('div', {class: error ? 'toast error' : 'toast', role: error ? 'alert' : 'status'}, message), box = document.querySelector('#toasts');
  box.append(node);
  if (box.showPopover && document.querySelector('dialog[open]')) { box.popover = 'manual'; if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); }          // 열려 있는 창 위로 띄운다
  setTimeout(() => node.remove(), error ? 7000 : 3200);
  return node;
}

/** 학생 화면이 서버를 부르는 길. 선생님 컴퓨터가 보여 주는 화면은 비워 두고, 올린 홈페이지에서는 cloud.js 가 via 와 blob 을 채운다.
 *  via(주소, 옵션) 구글의 홈페이지 서버에 묻기 · blob(주소) 사진과 파일 받기 · token 로그인 표 · child 학부모가 보는 자녀 · offline 이어지지 않을 때 할 말 */
export const net = {via: null, blob: null, token: '', child: null, offline: '문제은행에 연결할 수 없습니다. 문제은행이 켜져 있는지 확인해 주세요.'};
/** 서버의 사진을 그림 칸에 넣는다. 구글에서 받을 때는 화면에 보일 때 받는다. */
export function paint(node, path) {
  if (!net.blob || !path.startsWith('/api/')) { node.src = path; return; }
  const get = () => net.blob(path).then(got => { node.src = got.url; }, () => { node.alt = '사진을 불러오지 못했습니다'; });
  const eye = new IntersectionObserver(rows => { if (rows.some(one => one.isIntersecting)) { eye.disconnect(); get(); } }, {rootMargin: '300px'});
  eye.observe(node);
}
export async function call(path, options = {}) {
  if (net.via && path.startsWith('/api/home/')) return net.via(path, options);
  const url = net.child && path.startsWith('/api/home/student') ? `${path}${path.includes('?') ? '&' : '?'}child=${net.child}` : path;
  try { return await fetch(url, {credentials: 'same-origin', ...options}); } catch (error) { if (error.name === 'AbortError') throw error; throw new Error(net.offline); }
}

const listeners = {signedOut: () => {}};
export const onSignedOut = fn => { listeners.signedOut = fn; };

function explain(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map(explain).filter(Boolean).join('\n');
  if (detail && typeof detail === 'object') {
    const more = (detail.issues || detail.blocked || detail.errors || []).slice(0, 5).map(explain).filter(Boolean);
    return [detail.message || detail.msg || '', ...more].filter(Boolean).join('\n');
  }
  return '';
}

export async function api(path, {method, body, text = false, signal} = {}) {
  const response = await call(path, {method: method || (body === undefined ? 'GET' : 'POST'), signal,
    headers: body === undefined ? {} : {'Content-Type': 'application/json'}, body: body === undefined ? undefined : JSON.stringify(body)});
  if (response.ok) return text ? response.text() : response.json();
  const data = await response.json().catch(() => ({}));
  const error = new Error(explain(data.detail) || '요청을 처리하지 못했습니다. 다시 시도해 주세요.');
  if (response.status === 401 && !path.startsWith('/api/teacher/')) { error.signedOut = true; listeners.signedOut(); }
  throw error;
}

/** 실패하면 알리고 null 을 돌려준다. 로그인이 끊긴 때에는 로그인 화면이 알림을 대신한다. */
export async function run(work) {
  try { return await work(); } catch (error) { if (error.name !== 'AbortError' && !error.signedOut) toast(error.message, true); return null; }
}

/** 화면에 그릴 자료를 읽는다. 기다리는 사이 다른 메뉴로 옮겨 갔으면 답을 버려, 늦게 온 앞 화면이 새 화면을 덮지 않게 한다. */
export async function load(work) {
  const at = location.hash, got = await run(work);
  return location.hash === at ? got : new Promise(() => {});
}

export function dialog(title, body, buttons, {narrow = false} = {}) {
  const box = h('dialog', {class: narrow ? 'narrow' : ''},
    h('header', {}, h('h2', {}, title), h('button', {class: 'btn small', type: 'button', onclick: () => box.close()}, '닫기')),
    h('div', {class: 'in'}, body), buttons?.length ? h('footer', {}, buttons) : null);
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
  return box;
}

/** 확인 창. 누른 단추가 확인이면 true. */
export function ask(title, text, yes) {
  return new Promise(resolve => {
    let answer = false;
    const box = dialog(title, h('p', {}, text),
      [h('span', {style: 'flex:1'}), h('button', {class: 'btn main', type: 'button', onclick: () => { answer = true; box.close(); }}, yes)], {narrow: true});
    box.addEventListener('close', () => resolve(answer));
  });
}

export const field = (label, control) => h('label', {class: 'f'}, h('span', {}, label), control);
export const check = (label, checked, onchange) =>
  h('label', {class: 'c'}, h('input', {type: 'checkbox', checked, onchange: event => onchange(event.target.checked)}), label);
export const select = (options, value, onchange, props = {}) => {
  const node = h('select', {...props, onchange: event => onchange(event.target.value)},
    options.map(([key, name]) => h('option', {value: key}, name)));
  node.value = value ?? '';
  return node;
};
export const number = (value, onchange, {min, max, step = 'any', ...props} = {}) =>
  h('input', {type: 'number', value: value ?? '', min, max, step, ...props, onchange: event => {
    const text = event.target.value;
    const next = text === '' ? null : Number(text);
    if (next !== null && (!Number.isFinite(next) || (min !== undefined && next < min) || (max !== undefined && next > max))) {
      toast(`${min ?? ''}~${max ?? ''} 사이로 적어 주세요.`, true); event.target.value = value ?? ''; return;
    }
    onchange(next);
  }});
