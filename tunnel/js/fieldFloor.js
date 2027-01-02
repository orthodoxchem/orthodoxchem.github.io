// 걸어 다니며 진행하는 현장. 원래 칸과 충돌 정보는 그대로 두고 현재 조작 위치만 이동한다.
import {floorPost} from './floorPost.js';
import {floorSpeaker} from './floorSpeaker.js';
import {floorYoke} from './floorYoke.js';
import {floorCart} from './floorCart.js';
import {floorPier} from './floorPier.js';
import {floorPulse} from './floorPulse.js';
import {floorTeam} from './floorTeam.js';
import {floorLight} from './floorLight.js';
import {floorGlass} from './floorGlass.js';
import {floorHeadset} from './floorHeadset.js';
import {floorCorner} from './floorCorner.js';
import {floorAtlas} from './floorAtlas.js';
import {floorNorth} from './northRelay.js';
import {floorCrossing} from './floorCrossing.js';
import {floorBeacon} from './floorBeacon.js';
import {floorReceiver} from './floorReceiver.js';
import {floorPond} from './floorPond.js';

import {floorChock} from './floorChock.js';
import {floorPhone} from './floorPhone.js';
import {floorAwning} from './floorAwning.js';
import {floorBuoy} from './floorBuoy.js';
import {floorPhoto} from './floorPhoto.js';
import {floorReel} from './floorReel.js';
import {floorRoll} from './floorRoll.js';
import {floorRunoff} from './floorRunoff.js';
import {floorLanding} from './floorLanding.js';
import {floorSiphon} from './floorSiphon.js';
import {floorWindow} from './floorWindow.js';
import {floorEarbuds} from './floorEarbuds.js';
import {floorVent} from './floorVent.js';
import {floorMarket} from './floorMarket.js';
import {floorClaim} from './floorClaim.js';
import {floorEaves} from './floorEaves.js';
import {floorMooring} from './floorMooring.js';
import {floorRoof} from './floorRoof.js';
import {floorTag} from './floorTag.js';
import {floorTracks} from './floorTracks.js';
import {floorRailSong} from './floorRailSong.js';
import {floorParallax} from './floorParallax.js';
import {floorPlayback} from './floorPlayback.js';
const actions=[floorPlayback,floorTag,floorRoof,floorMooring,floorEaves,floorClaim,floorMarket,floorVent,floorEarbuds,floorWindow,floorSiphon,floorLanding,floorRunoff,floorRoll,floorPhoto,floorReel,floorBuoy,floorPhone,floorAwning,floorChock,floorBeacon,floorYoke,floorCart,floorPond,floorPier,floorPulse,floorLight,floorGlass,floorHeadset,floorCorner,floorAtlas,floorTeam,floorCrossing];

actions.push(floorPost);
actions.push(floorTracks);
actions.push(floorNorth);
actions.push(floorRailSong);
actions.push(floorParallax);
actions.push(floorSpeaker);
actions.push(floorReceiver);
export const floorFor=map=>map.oldPost||map.oldSpeaker||map.oldNorth||map.oldReceiver?null:actions.find(a=>a.key===map.day+'-'+(map.site+1));

export function refreshFloor(map,s,active,prior){
  const cfg=floorFor(map);
  if(!cfg||(cfg===floorChock&&active.team)||s.solvedFloor||Array.isArray(active.work[cfg.focus])||s.visited.includes(cfg.focus))return;
  // 이전 판의 조작을 중간에 저장한 경우 그 조작을 유지한다.
  map.labels[cfg.focus]=cfg.label;
  // 추가 이동은 입구부터 반영한다. 해결 중간에 남은 걸음이 갑자기 늘지 않는다.
  if(!s.floorBudget){
    if(!s.floor)s.limit+=cfg.extra;
    s.floorBudget=true;
  }
  if(s.focus!==cfg.focus)return;
  let q=s.floor?.q;
  if(!q){
    const history=prior?.()||active.facts||{};
    if(cfg.enabled&&!cfg.enabled(s,history))return;
    q=cfg.start(map,s,history,active.escape,active.pick);
  }
  s.floor={focus:cfg.focus,q,...cfg.view(q,map,s)};
  const names={
    '10-5':['목록 전원','전환 단자','빈 의자','204번'],
    '12-1':['도윤','가려진 표지','회전축','고정 줄','도윤'],
    '14-5':['짐수레','손잡이','정지선']
  };
  s.floor.marker??=names[cfg.key]?.[q.stage??q.step]||
    (q.fixed<4?(q.fixed+1)+'번 걸쇠':cfg.label);
  // 무게중심을 직접 찾아볼 때는 지도와 도움말에서만 정답 칸을 보여 준다.
  if(cfg===floorPier&&(q.stage===1||q.stage===2)){
    const [x,z]=map.marks.F;
    s.floor.balance=Math.abs(x-s.x)<=1&&Math.abs(z-s.z)<=1;
  }
}
export const onPoint=(s,k=s.focus)=>s.floor?.focus===k
  ? s.floor.point[0]===s.x&&s.floor.point[1]===s.z
  : s.tiles[s.z]?.[s.x]===k;
export function playFloor(map,s,seconds){
  const f=s.floor;
  if(!f||f.focus!==s.focus||s.lost||s.done||(s.detour&&!s.visited.includes('P'))||!onPoint(s))return null;
  const cfg=floorFor(map),out=cfg.act(f.q,map,s,seconds);
  if(out.done){
    s.solvedFloor={focus:f.focus,q:f.q,point:f.point,title:f.title,msg:out.msg};
    delete s.floor;
  }
  s.shortcut=null;
  return out;
}
