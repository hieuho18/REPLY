import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
export function parseKey(s){if(typeof s!=='string'||! /^[a-fA-F0-9]{64}$/.test(s))throw Error('SESSION_KEY must be 64 hex characters');return Buffer.from(s,'hex');}
export function seal(value,key){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from('REPLY/session/v1'));const data=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);return {v:1,iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:data.toString('base64')};}
export function unseal(o,key){if(o?.v!==1)throw Error('Unknown session format');const d=createDecipheriv('aes-256-gcm',key,Buffer.from(o.iv,'base64'));d.setAAD(Buffer.from('REPLY/session/v1'));d.setAuthTag(Buffer.from(o.tag,'base64'));return JSON.parse(Buffer.concat([d.update(Buffer.from(o.data,'base64')),d.final()]).toString('utf8'));}
export function authLimiter(clock=Date.now){let failures=[],until=0;return {blocked:()=>clock()<until,fail(){const n=clock();failures=failures.filter(t=>n-t<60000);failures.push(n);if(failures.length>=10){until=n+60000;failures=[];}}};}
export function trimLogs(logs,now=Date.now()){return logs.filter(l=>Number.isFinite(Date.parse(l.time))&&now-Date.parse(l.time)<7*86400000&&Date.parse(l.time)<=now).slice(0,200).map(l=>({time:l.time,status:['Đã gửi','Mô phỏng','Gửi lỗi — không gửi lại','Đã gửi ảnh — lỗi chú thích','Đã dừng an toàn'].includes(l.status)?l.status:'Sự kiện'}));}

// Fixed discovery window; no persistence or sliding retention.
export function senderDiscovery(clock=Date.now){
 const entries=new Map();let until=0;
 function clear(){entries.clear();until=0;}
 function expire(){if(clock()>=until)clear();}
 return {start(){expire();if(!until)until=clock()+7200000;},clear,expire,
  get until(){expire();return until;},
  list(){expire();return [...entries.values()];},
  add(uid,name){expire();if(!until||entries.size>=100&&!entries.has(uid))return;entries.set(uid,{uid,name:name.slice(0,150)});},
  configChanged(previous,next){if(previous.some(x=>!next.includes(x)))clear();}
 };
}
