import {effects,timelines} from './feel-catalog.js?v=grove1'
import {createFeelRig,needsFeelRig} from './feel-rig.js?v=freight1'
import {createFeelFilm} from './feel-film.js?v=feel4'
import {feelSurfaces} from './feel-surfaces.js?v=grove1'

// Draw all temporary geometry in a private subtree of the current scene.
// The simulation never receives a reference to a preview or its targets.
export function feelPlayer(T,{scene,cam,renderer},hud,root,motion,quiet){
 const stage=new T.Scene(),film=createFeelFilm(),rig=createFeelRig(T)
 const api=globalThis.EverFeel(T)
 let view=scene,audio=null,bus=null,unlocked=false,enabled=true,pulsing=false
 const surfaces=feelSurfaces(T,root,()=>view)
 const running=[],singles=new Set()
 const pref='multiplai:everfeel:'
 function setting(key,initial){
  let state=initial
  try{state=(localStorage.getItem(pref+key)??String(initial))==='true'}catch{}
  return {get:()=>state,set(value){
   state=!!value
   try{localStorage.setItem(pref+key,String(state))}catch{}
   syncAudio()
   if(!state)stopPulse()
  }}
 }
 const sound=setting('sound',true),rumble=setting('haptics',false)
 sound.mutedByGame=()=>!!quiet?.checked
 // No sound plays until a user gesture. Keep independent SFX quiet and
 // disconnect the entire local bus on shutdown.
 if(typeof AudioContext==='function'){
  try{
   audio=new AudioContext()
   bus=audio.createGain();bus.gain.value=.105;bus.connect(audio.destination)
  }catch{audio=null;bus=null}
 }
 function stopPulse(){
  if(pulsing)navigator.vibrate?.(0)
  pulsing=false
 }
 function haptics(amount,ms){
  if(!enabled||!unlocked||!rumble.get()||!navigator.vibrate||document.hidden)return
  if(!amount||!ms){stopPulse();return}
  pulsing=navigator.vibrate(Math.max(1,Math.min(48,Math.round(ms*amount))))
 }
 // Preserve a short leading tap when the first rendered frame lands after
 // the pulse window. Only sample the onset once, even at low frame rates.
 const motor={},native=api.createGameAdapters()
 for(const {id,key} of effects.filter(e=>e.category==='Haptics')){
  motor[key]=args=>{
   // Keep the diagnostic pulse meter in the browser of effects. During
   // play the device receives the same pattern without a percentage label.
   const overlay=args.context.preview?args.overlay:args.overlay.ownerDocument.createElement('div')
   const life=native[key]({...args,overlay})
   let first=true
   return {draw(frame,undo){
    const onset=first&&[59,62,63].includes(id)
    first=false
    // Accent spans 55 ms but the motor dispatches every 50 ms. Do not
    // retrigger it in the remaining 5 ms of the second bucket.
    const sample=onset?{...frame,age:0,t:0,u:0}:id===62?{...frame,age:Math.max(.055,frame.age)}:frame
    life.draw(sample,undo)
   },dispose:()=>life.dispose?.()}
  }
 }
 const fx=globalThis.EverFeel.startFeedback(T,{scene:stage,cam,renderer},{
  overlay:root,audioBus:bus,muted:true,reducedMotion:motion.matches,maxActive:12,
  adapters:{...surfaces.adapters,...film.adapters,...motor,'particle-burst':hud}
 })
 function syncAudio(){
  fx.setMuted(!unlocked||!enabled||!sound.get()||!!quiet?.checked)
 }
 function gesture(){
  if(document.hidden||!enabled)return
  unlocked=true;syncAudio()
  if(audio&&audio.state!=='running'&&sound.get()&&!quiet?.checked)fx.unlockAudio().catch(()=>fx.setMuted(true))
 }
 window.addEventListener('pointerdown',gesture,true)
 window.addEventListener('keydown',gesture,true)
 quiet?.addEventListener('input',syncAudio)
 function release(entry){
  // A declined play returns false and can still own temporary targets.
  if(entry.run)entry.run.stop()
  entry.token?.dispose()
  entry.handle?.release()
 }
 function stop(){
  fx.stop()
  for(const entry of running)release(entry)
  running.length=0;film.reset();rig.clear();stopPulse()
  stage.removeFromParent()
  root.replaceChildren()
 }
 function enable(value){
  enabled=!!value
  if(!enabled)stop()
  fx.setEnabled(enabled)
  syncAudio()
 }
 function play(name,data,serial,single){
  if(!enabled||document.hidden)return false
  let event='quay.'+name
  const timeline=timelines[name]
  const ids=single?[single.id]:timeline.ids
  let ms=timeline.ms
  if(single){
   event='sample.'+single.key
   ms=single.mode==='sound'?1050:single.id===205?1900:single.id===185||single.id===186||single.id===194?2700:1400
   if(!singles.has(event)){
    const value=single.id===49||single.id===50?2:single.id===36?12:single.id===28?18:single.default
    fx.bind(event,api.compile({name:single.name,clips:[{effect:single.id,duration:ms,value}]}))
    singles.add(event)
   }
  }
  if(running.length===12)release(running.shift())
  const handle=needsFeelRig(ids)?rig.acquire(name,data,ids):null
  if(handle)stage.add(handle.root)
  const token=surfaces.element(data,ids)
  const context={...data,...handle?.context,name,serial,single:!!single,
   haptics,element:token?.el,text:data.label||timeline.name,eventId:'quay/'+serial,
   unit:single?.mode==='camera'?.35:ids.some(i=>[65,70,71,72].includes(i))?.38:.13,
   intensity:data.strength}
  if(ids.includes(32)){
   const alt=cam.clone(false)
   alt.translateX(.2);alt.translateY(.1);alt.translateZ(-.25)
   alt.fov=Math.max(30,cam.fov-5);alt.updateProjectionMatrix();alt.updateMatrixWorld()
   context.secondCamera=alt
  }
  if(ids.includes(39))context.text='Training · Hold jump by a ledge'
  if(ids.includes(138)&&single)context.label='9007199254740993'
  const entry={ms,age:0,token,handle}
  try{
   entry.run=fx.play(event,context)
   if(!entry.run){release(entry);return false}
   running.push(entry)
   return true
  }catch(error){release(entry);throw error}
 }
 function render(dt,draw,activeScene=scene){
  view=activeScene
  film.reset()
  for(let i=running.length-1;i>=0;i--){
   const entry=running[i]
   entry.age+=dt*1000
   if(entry.age>=entry.ms){release(entry);running.splice(i,1)}
   else entry.handle?.update(entry.age/entry.ms,motion.matches,cam)
  }
  // Layer/sprite lifecycle, world particles and callbacks are confined to
  // the local subtree. The game still performs exactly one presentation.
  if(running.length)activeScene.add(stage)
  try{fx.render(dt,draw)}
  finally{stage.removeFromParent()}
 }
 function dispose(){
  stop();fx.dispose();rig.dispose()
  quiet?.removeEventListener('input',syncAudio)
  window.removeEventListener('pointerdown',gesture,true)
  window.removeEventListener('keydown',gesture,true)
  bus?.disconnect();audio?.close().catch(()=>{})
 }
 return {play,render,stop,enable,dispose,film,sound,rumble,
  reduce:()=>fx.setReducedMotion(motion.matches),get active(){return fx.activeCount}}
}
