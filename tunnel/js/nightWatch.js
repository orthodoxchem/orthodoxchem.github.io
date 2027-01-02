// 하루의 여섯 현장을 통과한 뒤 스스로 선택하는 밤 장면. 낮의 방문 순서와 물자는 바꾸지 않는다.
import {lodgeNight} from './lodgeNight.js';
import {cabinNight} from './cabinNight.js';
import {thirdNight} from './thirdNight.js';
import {secondNight} from './secondNight.js';
import {fourthNight} from './fourthNight.js';
import {fifthNight} from './fifthNight.js';
import {sixthNight} from './sixthNight.js';
import {eighthNight} from './eighthNight.js';
import {ninthNight} from './ninthNight.js';
import {tenthNight} from './tenthNight.js';
import {eleventhNight} from './eleventhNight.js';
import {twelfthNight} from './twelfthNight.js';
import {thirteenthNight} from './thirteenthNight.js';
const episodes=[lodgeNight,secondNight,thirdNight,cabinNight,fourthNight,fifthNight,sixthNight,eighthNight,ninthNight,tenthNight,eleventhNight,twelfthNight,thirteenthNight];
const episode=d=>episodes.find(e=>e.day===d);
export function nightWatches(record,save){
  const run=d=>record.latest?.[d]||record.days[d-1];
  const pending=d=>record.watches?.[d];
  let endFrame;
  const result=d=>run(d)?.night;
  const at=d=>!record.active&&run(d)?episode(d):null;
  function start(day){
    const scene=at(day);if(!scene)return false;
    endFrame=null;
    record.watches??={};
    const last=pending(day);
    if(last?.q?.v!==1||!Array.isArray(last.past)){
      record.watches[day]={q:scene.start(structuredClone({...run(day),escape:run(day).escape??run(1)?.escape})),past:[],elapsed:0,actions:0};
    }
    record.watchDay=day;
    save();return true;
  }
  function act(day,i){
    const scene=at(day),state=pending(day);
    if(!state||!scene||day!==record.watchDay||!Number.isInteger(i)||i<0||i>5)return;
    const {buttons}=scene.view(state.q);
    if(!buttons?.[i])return;
    const next=structuredClone(state.q);
    const out=scene.act(next,i);
    if(!out)return;
    if(!next.warn)state.actions++;
    if(out.done){
      const {fact,memory,morning}=out.result;
      endFrame=scene.closing?.(next);
      const night={fact,memory,morning,seconds:Math.round(state.elapsed),actions:state.actions};
      const table=record.latest?.[day]?record.latest:record.days;
      table[table===record.days?day-1:day]={...run(day),night};
      delete record.watches[day];
      const previous=Object.keys(record.watches).at(-1);
      if(previous)record.watchDay=Number(previous);else delete record.watchDay;
      save();return night;
    }
    // 원래 자리에서 벽을 계속 눌러도 되돌리기 기록이 밀려나지 않는다.
    if(JSON.stringify({...state.q,warn:null})!==JSON.stringify({...next,warn:null})){
      state.past.push(state.q);if(state.past.length>32)state.past.shift();
    }
    state.q=next;
    save();
  }
  function undo(day){
    const state=pending(day);
    if(!at(day)||day!==record.watchDay||!state?.past.length)return;
    state.q=state.past.pop();save();
  }
  function view(day){
    const scene=at(day),state=pending(day);
    if(!scene||!state||day!==record.watchDay)return;
    return {...scene.view(state.q),title:scene.title,undo:!!state.past.length};
  }
  function time(day,dt){
    const state=pending(day);if(!state||day!==record.watchDay||record.active)return;
    state.elapsed+=dt;record.elapsed=(record.elapsed||0)+dt;
  }
  function canHold(day,i){
    const q=pending(day)?.q,scene=at(day);
    return !!(scene&&q&&day===record.watchDay&&i>=0&&i<4&&scene.repeat!==false&&q.phase!=='guide'&&
      scene.view(q).buttons[i]===['↑','→','↓','←'][i]);
  }
  return {at,start,act,undo,view,time,pending,result,canHold,get ending(){return endFrame;}};
}
