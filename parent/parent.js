// 학부모가 문자로 받은 주소로 여는 리포트. 주소의 열쇠는 # 뒤에 있어 서버 기록에 남지 않는다.
import {api, h} from '/static/studio/lib.js';
import {reportSheet} from '../report.js';
import {connect} from '../session.js';

const app = document.querySelector('#app');
async function open() {
  try {
    if (!(await connect()).open) throw new Error('잠시 뒤에 다시 열어 주세요. 받은 주소는 그대로 쓸 수 있습니다.');
    const data = await api('/api/home/parent', {body: {key: location.hash.slice(1)}});
    document.title = `${data.month_name} 리포트 | ORTHODOX SCIENCE`;
    app.replaceChildren(reportSheet(data), h('div', {class: 'acts'}, h('button', {type: 'button', class: 'btn', onclick: () => print()}, 'PDF로 저장 · 인쇄'), h('a', {class: 'btn', href: 'tel:010-2842-1881'}, '선생님께 전화')));
  } catch (error) { app.replaceChildren(h('h1', {}, '지금은 열 수 없습니다'), h('p', {style: 'margin-top:14px'}, error.message)); }
}
addEventListener('hashchange', open);
open();
