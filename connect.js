// 홈페이지(oxchem.co.kr)에서 선생님 컴퓨터의 시험·학생관리 화면으로 이어 준다.
// 접속 주소는 켤 때마다 바뀌므로 connect.json 에서 지금 주소를 읽는다. 선생님 컴퓨터에서 바로 연 화면이면 그대로 간다.
(() => {
  const outside = /(^|\.)oxchem\.co\.kr$|\.github\.io$/.test(location.hostname);
  const PLACES = {test: '/test/', admin: '/admin/', studio: '/studio/', bank: '/bank/', parent: '/parent/'};
  async function reach(url) {
    try { await fetch(`${url}/api/home/info`, {mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(9000)}); return true; } catch { return false; }
  }
  /** 갈 수 있으면 옮겨 가고 true, 아니면 false. */
  async function enter(place) {
    const track = new URLSearchParams(location.search).get('track');                    // 첫 화면에서 고른 편입·내신·수능을 가져간다
    const path = (PLACES[place] || PLACES.test) + (place === 'test' && /^(transfer|school|csat)$/.test(track) ? `?track=${track}` : '');
    if (!outside) { location.replace(path + location.hash); return true; }
    try {
      const {url} = await (await fetch('/connect.json', {cache: 'no-store'})).json();
      if (/^https:\/\/[a-z0-9.-]+$/.test(url) && await reach(url)) { location.replace(url + path + location.hash); return true; }
    } catch { /* 주소를 읽지 못하면 아래에서 다른 길로 간다 */ }
    return false;
  }
  window.OXCONNECT = {outside, enter};
})();
