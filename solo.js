import {runtime,run,version} from './runtime.js?v=ops12'
import {ramp} from './chassis.js?v=ops10'
let db,game,lab,epoch,resetting=false
const generation=()=>crypto.getRandomValues(new Uint32Array(4)).join('-')
import {validMap} from './free-map.js?v=ops2'
function restore(release,map){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(map?'multiplai-free-'+map:lab?'multiplai-little-quay-lab':'multiplai-little-quay',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('saves')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   db=open.result
   db.onversionchange=failed
   let state,stale=false
   const tx=db.transaction('saves',lab?'readwrite':'readonly')
   const store=tx.objectStore('saves')
   tx.onabort=()=>reject(tx.error)
   tx.oncomplete=()=>{
    if(stale)retired()
    resolve(state)
   }
   function read(key){
    const request=store.get(key)
    request.onsuccess=()=>{state=request.result}
   }
   if(!lab)return read(version)
   // Serialize startup, version changes and resets with saves from other tabs.
   const request=store.get('release')
   request.onsuccess=()=>{
    const prev=request.result
    if(prev?.id===release){
     epoch=prev
     store.delete(version) // Last pre-release worker may still be open.
     read('world')
    }else if(prev?.past?.includes(release)){
     stale=true
    }else{
     epoch={id:release,token:generation(),past:prev?[...prev.past,prev.id]:[]}
     store.clear()
     store.put(epoch,'release')
    }
   }
  }
 })
}
function retired(){
 resetting=true
 db?.close();db=null
 postMessage({stale:true})
}
function save(reset=false){
 if(resetting||!db)return
 try{
  const tx=db.transaction('saves','readwrite')
  const store=tx.objectStore('saves')
  let stale=false
  tx.onabort=failed
  tx.oncomplete=()=>{
   if(stale)return retired()
   if(reset){
    db.close();db=null
    postMessage({reply:{resetLab:true}})
   }else postMessage({saved:true})
  }
  if(!lab){store.put(game.s,version);return}
  const check=store.get('release')
  check.onsuccess=()=>{
   if(check.result?.token!==epoch.token){stale=true;return}
   if(reset){
    store.clear()
    store.put({...epoch,token:generation()},'release')
   }else{
    store.delete(version)
    store.put(game.s,'world')
   }
  }
  if(reset)resetting=true
 }catch{failed()}
}
function failed(){
 db?.close();db=null
 postMessage({saved:false})
 postMessage({reply:'Device storage unavailable. Playing without saves.'})
}
let pendingSave
onmessage=async e=>{
 if(!game){
  lab=e.data.plan.lab
  if(lab)ramp.height=0
  const saved=await restore(e.data.plan.worldRelease||'local',lab&&e.data.plan.freeLand&&validMap(e.data.plan.scenario)).catch(failed)
  if(resetting)return
  if(lab&&saved?.training)ramp.height=.9
  game=runtime(e.data.plan,(_,data)=>postMessage(data),saved)
  game.solo()
  if(lab&&game.s.freeLand&&saved?.phrases)postMessage({phrases:saved.phrases})
  if(saved){
   for(const c of game.s.cars){
    if(!c.q)c.v=c.dx=c.dz=0
   }
  }
  run(game,60)
  setInterval(()=>save(),3000)
 }else if(lab&&e.data.type==='lab'&&e.data.op==='resetLab'){
  if(!db)return postMessage({reply:{resetLab:true}})
  clearTimeout(pendingSave)
  save(true)
 }else if(lab&&game.s.freeLand&&e.data.type==='phrases'){
  // Private to this world. Use the same generation check and reset as gameplay.
  if(resetting||!Array.isArray(e.data.entries)||e.data.entries.length>100)return
  game.s.phrases=e.data.entries
  save()
 }else if(e.data.type==='save')save()
 else{
  game.receive(0,e.data)
  if(e.data.type==='lab'||e.data.action==='reset'||e.data.type==='property'||e.data.type==='grip'){
   clearTimeout(pendingSave);pendingSave=setTimeout(save,150)
  }
 }
}
