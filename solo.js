import {runtime,run,version} from './runtime.js?v=squadflight1'
import {ramp} from './chassis.js?v=squadflight1'
let db,game,lab
async function restore(){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(lab?'multiplai-little-quay-lab':'multiplai-little-quay',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('saves')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   db=open.result
   const read=db.transaction('saves').objectStore('saves').get(version)
   read.onsuccess=()=>resolve(read.result)
   read.onerror=()=>reject(read.error)
  }
 })
}
function save(){
 if(!db)return
 try{
  const t=db.transaction('saves','readwrite')
  t.onabort=failed
  t.oncomplete=()=>postMessage({saved:true})
  t.objectStore('saves').put(game.s,version)
 }catch{failed()}
}
function failed(){db=null;postMessage({saved:false});postMessage({reply:'Device storage unavailable. Playing without saves.'})}
let pendingSave
onmessage=async e=>{
 if(!game){
  lab=e.data.plan.lab
  if(lab)ramp.height=0
  const saved=await restore().catch(failed)
  if(lab&&saved?.training)ramp.height=.9
  game=runtime(e.data.plan,(_,data)=>postMessage(data),saved)
  game.solo()
  if(saved){
   for(const c of game.s.cars){
    if(!c.q)c.v=c.dx=c.dz=0
   }
  }
  run(game,60)
  setInterval(save,3000)
 }else if(lab&&e.data.type==='lab'&&e.data.op==='resetLab'){
  if(!db)return failed()
  const tx=db.transaction('saves','readwrite')
  tx.objectStore('saves').delete(version)
  db=null
  tx.oncomplete=()=>postMessage({reply:{resetLab:true}})
  tx.onabort=failed
 }else if(e.data.type==='save')save()
 else{
  game.receive(0,e.data)
  if(e.data.type==='lab'||e.data.action==='reset'||e.data.type==='property'||e.data.type==='grip'){
   clearTimeout(pendingSave);pendingSave=setTimeout(save,150)
  }
 }
}
