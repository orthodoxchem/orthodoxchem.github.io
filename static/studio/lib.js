// 작업실이 함께 쓰는 작은 도구: 화면 요소 만들기, 서버 부르기, 알림, 창.
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = net.key ? String(value).replace(/("|')(\/api\/home\/figure\/[0-9a-f]{64})\1/g, (_, mark, path) => mark + link(path) + mark) : value;   // 서버가 검사해 만든 문항 HTML만 넣는다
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
}

/** 홈페이지(oxchem.co.kr)에 올린 화면이 선생님 컴퓨터를 부를 때 쓰는 값. 이 컴퓨터가 보여 주는 화면에서는 base 와 token 이 비어 있다.
 *  base 접속 주소 · token 로그인 표 · key 그림과 파일을 읽는 열쇠 · child 학부모가 보는 자녀 · lost() 접속 주소가 바뀌었으면 새 주소로 맞추고 true · offline 이어지지 않을 때 할 말 */
export const net = {base: '', token: '', key: '', child: null, lost: null, offline: '문제은행에 연결할 수 없습니다. 문제은행이 켜져 있는지 확인해 주세요.'};
const more = (path, name, value) => `${path}${path.includes('?') ? '&' : '?'}${name}=${encodeURIComponent(value)}`;
/** 그림·사진·파일의 주소. 태그나 새 창에는 로그인 표를 실을 수 없어서 읽기 열쇠를 붙인다. */
export const link = path => net.base + (net.key ? more(path, 'k', net.key) : path);
/** 서버를 부른다. 이어지지 않으면 접속 주소가 바뀌었는지 보고 한 번만 다시 부른다. */
export async function call(path, options = {}) {
  const go = () => fetch(net.base + (net.child && path.startsWith('/api/home/student') ? more(path, 'child', net.child) : path),
    {credentials: 'same-origin', ...options, headers: {...options.headers, ...(net.token ? {Authorization: `Bearer ${net.token}`} : {})}});
  try { return await go(); } catch (error) {
    if (error.name === 'AbortError') throw error;
    if (net.lost && await net.lost()) try { return await go(); } catch { /* 새 주소도 닫혀 있다 */ }
    throw new Error(net.offline);
  }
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
