// 사진 올리기·보기. 학생 화면(과제·질문)과 학생관리(답·첨삭)가 함께 쓴다.
import {call, h, link, toast} from '/static/studio/lib.js';

const LONG = 2200;
export const photoUrl = name => link(`/api/home/photo/${name}`);

/** 휴대폰 사진을 올리기 좋은 크기의 JPEG로 줄인다. 줄이지 못하면 원래 파일을 보낸다. */
async function shrink(file) {
  try {
    const picture = await createImageBitmap(file, {imageOrientation: 'from-image'});
    const rate = Math.min(1, LONG / Math.max(picture.width, picture.height));
    const canvas = h('canvas', {width: Math.round(picture.width * rate), height: Math.round(picture.height * rate)});
    canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close?.();
    return await new Promise(resolve => canvas.toBlob(blob => resolve(blob || file), 'image/jpeg', .85));
  } catch { return file; }
}

export async function send(path, blob) {
  const response = await call(path, {method: 'POST', headers: {'Content-Type': 'image/jpeg'}, body: blob}).catch(() => { throw new Error('인터넷이 끊겼습니다. 다시 올려 주세요.'); });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : '사진을 올리지 못했습니다. 다시 올려 주세요.');
  return data;
}

/** 고른 사진을 차례로 올리는 칸. path() 는 올릴 주소, done(사진) 은 한 장이 끝날 때마다 부른다.
 *  hold 이면 모아 두었다가 flush() 를 부를 때 올린다. flush() 는 모두 올렸으면 true. */
export function uploader({path, done = () => {}, camera = '사진 찍기', gallery = '앨범에서 고르기', busy = () => {}, hold = false}) {
  const waiting = h('div', {class: 'tiles uploading'});
  const held = new Map();
  let left = 0;
  const one = async (file, tile) => {
    tile.replaceChildren(h('span', {}, '올리는 중')); tile.classList.remove('failed'); left += 1; busy(left);
    try {
      const saved = await send(await path(), await shrink(file));
      URL.revokeObjectURL(tile.dataset.url); tile.remove(); held.delete(tile); done(saved);
    } catch (error) {
      tile.classList.add('failed');
      tile.replaceChildren(h('span', {}, error.message), h('button', {type: 'button', class: 'btn small', onclick: () => one(file, tile)}, '다시 올리기'), h('button', {type: 'button', class: 'link', onclick: () => { held.delete(tile); tile.remove(); }}, '빼기'));
    }
    left -= 1; busy(left);
  };
  const add = async files => {
    const jobs = files.filter(file => file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(file.name)).map(file => {
      const url = URL.createObjectURL(file), tile = h('div', {class: 'tile', style: `background-image:url("${url}")`}); tile.dataset.url = url; if (!hold) tile.append(h('span', {}, '기다리는 중')); waiting.append(tile); return [file, tile]; });
    if (files.length && !jobs.length) toast('사진 파일만 올릴 수 있습니다.', true);
    if (hold) return jobs.forEach(([file, tile]) => { held.set(tile, file); tile.append(h('button', {type: 'button', class: 'out', 'aria-label': '이 사진 빼기', onclick: () => { held.delete(tile); tile.remove(); }}, '×')); });
    for (const [file, tile] of jobs) await one(file, tile);
  };
  const input = props => h('input', {type: 'file', accept: 'image/*', hidden: true, ...props, onchange: event => { add([...event.target.files]); event.target.value = ''; }});
  const shot = input({capture: 'environment'}), pick = input({multiple: true});
  const touch = matchMedia('(pointer: coarse)').matches;         // 컴퓨터에서는 파일 고르기 하나만 보인다
  const node = h('div', {class: 'uploader'}, waiting, h('div', {class: 'shots'},
    touch ? h('button', {type: 'button', class: 'btn main', onclick: () => shot.click()}, camera) : null,
    h('button', {type: 'button', class: touch ? 'btn' : 'btn main', onclick: () => pick.click()}, touch ? gallery : '사진 고르기')), shot, pick);
  node.count = () => held.size;
  node.flush = async () => { for (const [tile, file] of [...held]) await one(file, tile); return held.size === 0; };
  return node;
}

/** 사진 묶음을 크게 본다. 첨삭한 사진이 있으면 그것을 먼저 보여 준다. */
export function lookAt(photos, at = 0) {
  let raw = false;
  const picture = h('img', {alt: ''}), note = h('span'), swap = h('button', {type: 'button', class: 'btn small', onclick: () => { raw = !raw; draw(); }});
  const move = step => { at = (at + step + photos.length) % photos.length; raw = false; draw(); };
  const draw = () => { const one = photos[at]; picture.src = photoUrl(one.marked && !raw ? one.marked : one.name); picture.alt = `사진 ${at + 1}`; note.textContent = `${at + 1} / ${photos.length}`;
    swap.hidden = !one.marked; swap.textContent = raw ? '첨삭한 사진' : '내가 올린 사진'; };
  const box = h('dialog', {class: 'look', onclick: event => { if (event.target === box) box.close(); }, onkeydown: event => { if (event.key === 'ArrowRight') move(1); if (event.key === 'ArrowLeft') move(-1); }},
    h('header', {}, note, swap, photos.length > 1 ? [h('button', {type: 'button', class: 'btn small', onclick: () => move(-1)}, '이전'), h('button', {type: 'button', class: 'btn small', onclick: () => move(1)}, '다음')] : null,
      h('button', {type: 'button', class: 'btn small main', onclick: () => box.close()}, '닫기')), h('div', {class: 'stage'}, picture));
  box.addEventListener('close', () => box.remove());
  document.body.append(box); draw(); box.showModal();
}

/** 작은 사진 줄. drop 을 주면 빼기 단추가 붙는다. */
export const tiles = (photos, drop) => h('div', {class: 'tiles'}, photos.map((one, i) => h('div', {class: 'tile'},
  h('button', {type: 'button', class: 'open', 'aria-label': `사진 ${i + 1} 크게 보기`, onclick: () => lookAt(photos, i)}, h('img', {src: photoUrl(one.marked || one.name), alt: '', loading: 'lazy'})),
  one.marked ? h('span', {class: 'tag'}, '첨삭') : null,
  drop ? h('button', {type: 'button', class: 'out', 'aria-label': `사진 ${i + 1} 빼기`, onclick: () => drop(one)}, '×') : null)));
