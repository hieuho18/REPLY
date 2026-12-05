export const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function match(text,rules){return rules.find(r=>r.enabled && r.keywords.some(k=>normalize(k)&&` ${normalize(text)} `.includes(` ${normalize(k)} `)));}
export const wordCount = text => (String(text).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu)||[]).length;
export function eligibility(text,c,uid){
 if(c.restrictSenders && !(c.allowedSenders||[]).includes(uid))return 'Người gửi không được phép';
 if(wordCount(text)<(c.minWords??10))return 'Tin nhắn chưa đủ số từ';
 return null;
}
export function replyPayload(m,rule,c){
 const payload={msg:rule.reply,quote:m.data};
 if(c.mentionSender!==false && m.type===1){
  const uid=String(m.data.uidFrom??'');
  if(!/^\d+$/.test(uid)||uid==='0')throw Error('Thiếu UID người gửi');
  const name=String(m.data.dName||uid).replace(/[\r\n]+/g,' ').trim()||uid;
  const tag='@'+name;payload.msg=tag+' '+rule.reply;payload.mentions=[{uid,pos:0,len:tag.length}];
 }
 return payload;
}
export async function sendReply(send,m,rule,c,loadImage){
 const payload=replyPayload(m,rule,c);
 if(rule.imageId){
  const attachment=await loadImage(rule.imageId);
  await send({msg:'',attachments:[attachment]},m.threadId,m.type);
  try{await send(payload,m.threadId,m.type);}catch{throw Error('Đã gửi ảnh — lỗi chú thích');}
 }else await send(payload,m.threadId,m.type);
}
export function validate(c){
 if(!c || typeof c.enabled!=='boolean'||typeof c.dryRun!=='boolean')throw Error('Thiếu trạng thái bật bot hoặc chạy thử.');
 if(!Array.isArray(c.allowed)||c.allowed.length>200||c.allowed.some(x=>typeof x!=='string'||!/^(?:[01]:\d+|[01]:h:[a-f0-9]{64})$/.test(x)))throw Error('ID hội thoại không hợp lệ. Dùng 0:123 (cá nhân) hoặc 1:123 (nhóm).');
 if(!Number.isInteger(c.cooldown)||c.cooldown<1||c.cooldown>3600)throw Error('Khoảng cách reply phải là số nguyên từ 1 đến 3600 giây.');
 if(!Array.isArray(c.rules)||c.rules.length>100)throw Error('Tối đa 100 quy tắc.');
 c.rules.forEach((r,i)=>{if(!r||typeof r.enabled!=='boolean'||!Array.isArray(r.keywords)||!r.keywords.length||r.keywords.length>30||r.keywords.some(k=>typeof k!=='string'||k.length>150||!normalize(k)))throw Error(`Quy tắc ${i+1}: nhập 1–30 keyword hợp lệ (tối đa 150 ký tự mỗi keyword).`);if(r.imageId!==undefined&&r.imageId!==''&&(typeof r.imageId!=='string'||! /^[a-f0-9]{64}\.(png|jpg)$/.test(r.imageId)))throw Error(`Quy tắc ${i+1}: ảnh không hợp lệ.`);if(typeof r.reply!=='string'||!r.reply.trim()||r.reply.length>1500)throw Error(`Quy tắc ${i+1}: câu trả lời không được trống, tối đa 1500 ký tự.`);});
 if(c.minWords!==undefined&&(!Number.isInteger(c.minWords)||c.minWords<1||c.minWords>1000))throw Error('Số từ tối thiểu: 1–1000.');
 for(const k of ['mentionSender','restrictSenders','manualApproval'])if(c[k]!==undefined&&typeof c[k]!=='boolean')throw Error('Cấu hình người gửi không hợp lệ.');
 if(c.allowedSenders!==undefined&&(!Array.isArray(c.allowedSenders)||c.allowedSenders.length>500||c.allowedSenders.some(x=>typeof x!=='string'||!/^(?:\d+|u:[a-f0-9]{64})$/.test(x)||x==='0')))throw Error('UID người gửi không hợp lệ.');
 return c;
}
export function handler({config,send,record,discover,discoverSender=()=>{},approve=()=>{},onFailure=()=>{},loadImage=()=>{throw Error("Thiếu ảnh");},clock=Date.now,threadKey=x=>x,senderKey=x=>x}){const seen=new Map(),last=new Map();let sent=[];const pending=new Set();return async (m,approved=false)=>{if(m.isSelf||typeof m.data?.content!=='string'||![0,1].includes(m.type))return;const thread=threadKey(`${m.type}:${m.threadId}`);const rawUid=String(m.data.uidFrom??'');const uid=/^[1-9][0-9]{0,29}$/.test(rawUid)?senderKey(rawUid):'';const c=config();if(!c.allowed.includes(thread))return;discover(thread);if(uid)discoverSender(uid,String(m.data.dName||'Người gửi'));if(!c.enabled)return;if(eligibility(m.data.content,c,uid))return;const rule=match(m.data.content,c.rules);if(!rule)return;const id=m.data.msgId??m.data.cliMsgId;if(id==null)return;if(c.manualApproval&&!c.dryRun&&!approved){approve(m);return;}const key=`${thread}:${id}`,now=clock();for(const [k,t] of seen)if(now-t>3600000)seen.delete(k);if(seen.has(key)||seen.size>=10000)return;seen.set(key,now);if(now-(last.get(thread)??-Infinity)<c.cooldown*1000)return;sent=sent.filter(t=>now-t<60000);const cost=rule.imageId?2:1;if(sent.length+cost>10||pending.has(thread))return;last.set(thread,now);for(let i=0;i<cost;i++)sent.push(now);if(c.dryRun){record(thread,'Mô phỏng');return;}pending.add(thread);try{await sendReply(send,m,rule,c,loadImage);record(thread,'Đã gửi');}catch(e){record(thread,e.message==='Đã gửi ảnh — lỗi chú thích'?e.message:'Gửi lỗi — không gửi lại');onFailure();}finally{pending.delete(thread);}};}
