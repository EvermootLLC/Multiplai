import {localIntent} from './local-intent.js?v=freight1'
import {version} from './runtime.js?v=freight1'
export function session(plan,receive,reply,stop){
 const shared=new URLSearchParams(location.search).get('mode')==='room'
 let ready=false,worker,socket,expired=false,latest,city,camp
 const matcher=!shared&&plan.lab&&plan.freeLand?localIntent(reply,text=>{
  if(ready&&!expired)worker.postMessage({type:'order',text})
 },entries=>{
  if(ready&&!expired)worker.postMessage({type:'phrases',entries})
 }):null
 const mode=document.getElementById('mode')
 mode.textContent=shared?'Joining room…':'Solo · On this device'
 function lost(stale=false){
  if(expired)return
  matcher?.close();expired=true;ready=false;stop()
  mode.textContent='Disconnected'
  const dialog=document.createElement('dialog')
  dialog.innerHTML='<p>'+(shared?'Shared room unavailable. Open the room link from a running host.':'Could not start the local simulation. Reload this page to try again.')+'</p><button>Retry</button> <a href="play.html">Play solo</a>'
  if(stale===true){
   worker.terminate()
   dialog.querySelector('p').textContent='A fresh world started in another tab. Reload to join the current town.'
   dialog.querySelector('button').textContent='Reload'
  }
  dialog.querySelector('button').onclick=()=>location.reload()
  document.body.append(dialog);dialog.showModal()
 }
 function update(m){
  if(expired)return
  if(!shared&&m.stale)return lost(true)
  if(matcher&&m.phrases){matcher.book.restore(m.phrases);return}
  if(!shared&&typeof m.saved==='boolean'){document.dispatchEvent(new CustomEvent('quaysave',{detail:m.saved}));return}
  if(matcher&&m.reply?.localMiss){matcher.resolve(m.reply);return}
  if(m.reply){reply(m.reply);return}
  if(m.version!==version||!m.world?.players[m.id]){lost();return}
  if(shared)mode.textContent='Room · '+m.world.players.filter(Boolean).length+' / 6'
  // Retain a changed drawing even if the frame that carried it gets coalesced.
  if(!shared&&plan.lab){
   if(m.world.city)city=m.world.city
   m.world.city=city
   if(m.world.camp)camp=m.world.camp
   m.world.camp=camp
  }
  const initial=!ready
  ready=true
  // Indoor scenes can be slower to draw than the worker's 60 Hz stream.
  // Coalesce render snapshots only. Replies and save acknowledgements above
  // always arrive immediately and the simulation keeps its fixed time step.
  if(!shared&&plan.lab&&!initial){
   if(!latest)requestAnimationFrame(()=>{
    const frame=latest;latest=null
    if(!expired)receive(frame.world,frame.id)
   })
   latest=m
  }else receive(m.world,m.id)
 }
 if(shared){
  const url=new URL('room',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  socket=new WebSocket(url)
  socket.onmessage=e=>update(JSON.parse(e.data))
  socket.onclose=lost
 }else{
  worker=new Worker(new URL('solo.js?v=freight1',import.meta.url),{type:'module'})
  worker.onmessage=e=>update(e.data)
  worker.onerror=lost
  worker.postMessage({plan})
 }
 function send(m){
  if(!ready)return
  if(shared){
   if(socket.readyState===1&&socket.bufferedAmount<8192)socket.send(JSON.stringify(m))
  }else worker.postMessage(matcher?matcher.tag(m):m)
 }
 let previous='',last=0
 function controls(input,now){
  if(!ready)return
  const {f,r,lift,side,angle,hold,brake,boost,drift,action,bot}=input
  const frame={type:'controls',f,r,lift,side,angle,hold,brake,boost,drift}
  const key=JSON.stringify(frame)
  if(action||now-last>130||key!==previous&&(!shared||now-last>22)){
   send(frame);previous=key;last=now
  }
  if(action){send({type:'action',action,bot});input.action=''}
 }
 function pause(){
  matcher?.cancel()
  stop()
  send({type:'controls',brake:true})
  if(!shared)send({type:'save'})
  previous=''
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 addEventListener('pagehide',pause)
 return {shared,controls,send,book:matcher?.book,cancelMatch:matcher?.cancel,get ready(){return ready}}
}
