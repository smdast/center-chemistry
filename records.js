import {questions} from './questions.js'
// All input, including records from Drive, is normalized before rendering.
function combine(...sources){
 const result={},ids=new Map(questions.map(q=>[q.id,q]))
 for(const source of sources){
  if(!source||typeof source!=='object'||Array.isArray(source))throw Error('format')
  for(const [id,r] of Object.entries(source)){
   const q=ids.get(id)
   if(!q||typeof r?.star!=='boolean'||!Array.isArray(r.log))throw Error('format')
   const stamp=r.starAt??(r.star?1:0)
   if(!Number.isSafeInteger(stamp)||stamp<0)throw Error('format')
   if(!stamp&&!r.log.length)continue
   const row=result[id]??={log:[],star:false,starAt:0}
   if(stamp>row.starAt||stamp===row.starAt&&r.star){row.starAt=stamp;row.star=r.star}
   const seen=new Set(row.log.map(e=>e.id))
   for(const e of r.log){
    if(!Number.isSafeInteger(e.time)||e.time<0||e.time>8640000000000000||typeof e.answer!=='string'||!/^[1-9]+$/.test(e.answer)||e.answer.length!==q.a.length||[...e.answer].some(v=>+v>q.n))throw Error('format')
    const uid=e.id??('old-'+e.time+'-'+e.answer)
    if(typeof uid!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(uid))throw Error('format')
    if(seen.has(uid))continue
    seen.add(uid)
    const canonical=a=>q.u?[...a].sort().join(''):a
    row.log.push({id:uid,time:e.time,answer:e.answer,ok:canonical(e.answer)===canonical(q.a)})
   }
  }
 }
 for(const row of Object.values(result))row.log.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id,'en'))
 return Object.fromEntries(Object.entries(result).sort(([a],[b])=>a.localeCompare(b,'en')))
}
function readRecords(k){return combine(JSON.parse(localStorage.getItem(k)||'{}'))}
function unpack(data){if(data?.v!==1)throw Error('format');return combine(data.db)}
function uid(){return crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}

export {readRecords,unpack,uid,combine}
