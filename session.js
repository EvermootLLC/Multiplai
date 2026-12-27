import {version} from './runtime.js?v=skyline1'
export function session(plan,receive,reply,stop){
 const shared=new URLSearchParams(location.search).get('mode')==='room'
 let ready=false,worker,socket,expired=false
 const mode=document.getElementById('mode')
 mode.textContent=shared?'Joining room…':'Solo · On this device'
 function lost(){
  if(expired)return
  expired=true;ready=false;stop()
  mode.textContent='Disconnected'
  const dialog=document.createElement('dialog')
  dialog.innerHTML='<p>'+(shared?'Shared room unavailable. Open the room link from a running host.':'Could not start the local simulation. Reload this page to try again.')+'</p><button>Retry</button> <a href="play.html">Play solo</a>'
  dialog.querySelector('button').onclick=()=>location.reload()
  document.body.append(dialog);dialog.showModal()
 }
 function update(m){
  if(expired)return
  if(!shared&&typeof m.saved==='boolean'){document.dispatchEvent(new CustomEvent('quaysave',{detail:m.saved}));return}
  if(m.reply){reply(m.reply);return}
  if(m.version!==version||!m.world?.players[m.id]){lost();return}
  if(shared)mode.textContent='Room · '+m.world.players.filter(Boolean).length+' / 6'
  ready=true
  receive(m.world,m.id)
 }
 if(shared){
  const url=new URL('room',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  socket=new WebSocket(url)
  socket.onmessage=e=>update(JSON.parse(e.data))
  socket.onclose=lost
 }else{
  worker=new Worker(new URL('solo.js?v=skyline1',import.meta.url),{type:'module'})
  worker.onmessage=e=>update(e.data)
  worker.onerror=lost
  worker.postMessage({plan})
 }
 function send(m){
  if(!ready)return
  if(shared){
   if(socket.readyState===1&&socket.bufferedAmount<8192)socket.send(JSON.stringify(m))
  }else worker.postMessage(m)
 }
 let previous='',last=0
 function controls(input,now){
  if(!ready)return
  const {f,r,angle,hold,brake,boost,drift,action,bot}=input
  const frame={type:'controls',f,r,angle,hold,brake,boost,drift}
  const key=JSON.stringify(frame)
  if(action||now-last>130||key!==previous&&(!shared||now-last>22)){
   send(frame);previous=key;last=now
  }
  if(action){send({type:'action',action,bot});input.action=''}
 }
 function pause(){
  stop()
  send({type:'controls',brake:true})
  if(!shared)send({type:'save'})
  previous=''
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 addEventListener('pagehide',pause)
 return {shared,controls,send,get ready(){return ready}}
}
