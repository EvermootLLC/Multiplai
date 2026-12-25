import {runtime,run,version} from './runtime.js?v=body1'
let db,game
async function restore(){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('multiplai-little-quay',1)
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
  t.objectStore('saves').put(game.s,version)
 }catch{failed()}
}
function failed(){db=null;postMessage({reply:'Device storage unavailable. Playing without saves.'})}
onmessage=async e=>{
 if(!game){
  const saved=await restore().catch(failed)
  game=runtime(e.data.plan,(_,data)=>postMessage(data),saved)
  game.solo()
  if(saved){
   for(const c of game.s.cars){
    // Clear the new landing lane only for a legacy van still parked at spawn.
    if(!c.wheels&&c.model==='Parcel'&&c.x===-23&&c.z===15&&c.driver===-1&&c.reserved==null)c.z=20.5
    if(!c.q)c.v=c.dx=c.dz=0
   }
  }
  run(game,60)
  setInterval(save,3000)
 }else if(e.data.type==='save')save()
 else{
  game.receive(0,e.data)
  if(e.data.action==='reset')setTimeout(save,80)
 }
}
