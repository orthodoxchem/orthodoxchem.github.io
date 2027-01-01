import {tracks} from './rescueTracks.js';
import {lifts} from './rescueLift.js';
import {waves} from './rescueWaves.js';

// 협동이 필요한 장소에서만 기존 동료 행동 한 번을 공동 작업으로 바꾼다.
const scenes={...tracks,...waves,...lifts};
const titles=['파편 위로, 간판 아래로','잡음 속의 내선','바람에 밀리는 발판','떨리는 사진 수거대',
 '리안이 맡을 한 줄기','물살을 탄 표식','네 번째 발걸음','손전등이 만나는 자리',
 '쏟아지는 물길','세 줄 무늬 밑창','창가의 진동','지도를 실은 수레','사라지는 발자국','놓지 않을게'];
export function encounter(day,site){
  const cfg=scenes[day];
  return cfg?.site===site?{...cfg,title:titles[day-1]}:null;
}
export function beginWork(cfg,facts){
  return {state:cfg.start(facts),past:[]};
}
export function cooperate(cfg,work,i){
  const {state,past}=work,buttons=cfg.view(state).buttons;
  if(!Number.isInteger(i)||!buttons[i])return;
  past.push(structuredClone(state));if(past.length>40)past.shift();
  return cfg.act(state,i);
}
