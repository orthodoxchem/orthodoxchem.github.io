// 자료와 시험지를 지금 화면 위에 펼쳐 본다. 첫 화면과 학생 화면이 함께 쓴다.
import {h} from '/static/studio/lib.js';

/** src 펼칠 주소 · open 새 창으로 열 주소 · download 내려받을 주소 · image 그림이면 true */
export function view({title, src, open = '', download = '', image = false, done = () => {}}) {
  const box = h('dialog', {class: 'look', 'aria-label': title}, h('header', {}, h('b', {}, title),
    h('span', {class: 'tools'}, download ? h('a', {class: 'btn small', href: download, download: ''}, '내려받기') : null, open ? h('a', {class: 'btn small quiet', href: open, target: '_blank', rel: 'noopener'}, '새 창') : null,
      h('button', {type: 'button', class: 'btn small main', onclick: () => box.close()}, '닫기'))),
    h('div', {class: 'stage'}, image ? h('img', {src, alt: title}) : h('iframe', {src, title, allow: 'fullscreen'})));
  box.addEventListener('close', () => { box.remove(); done(); });
  document.body.append(box); box.showModal();
}
/** 드라이브 파일과 구글폼을 창 안에서 여는 주소 {src, download}. 창 안에서 열 수 없는 주소면 null. */
export function drive(url) {
  const file = /\/file\/d\/([\w-]+)/.exec(url)?.[1], form = /^https:\/\/docs\.google\.com\/forms\/d\/(?:e\/)?[\w-]+/.exec(url)?.[0];
  return file ? {src: `https://drive.google.com/file/d/${file}/preview`, download: `https://drive.google.com/uc?export=download&id=${file}`} : form ? {src: `${form}/viewform?embedded=true`, download: ''} : null;
}
/** PDF를 창 안에서 넘겨 볼 수 있는 기기인가. 휴대폰 브라우저는 첫 쪽만 보이거나 아예 열지 못한다. */
export const canShowPdf = () => navigator.pdfViewerEnabled !== false && !matchMedia('(pointer: coarse)').matches;
