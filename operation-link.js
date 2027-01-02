// Direct two-player Operations. Only the host advances the battlefield.
// Signalling is exchanged out of band. No discovery, STUN or relay service.
import {player} from './sim.js?v=ops7'
import {fireRay,sight} from './field.js?v=ops7'
import {support,kits} from './mission-gear.js?v=ops6'
import {requestWalk} from './walk-to.js?v=ward2'
const pick=(a,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,a[k]]))
const pose=a=>pick(a,'name id kit x y z vx vz a car ride step hp barrier hit hitCount fall air traverse swing flash fight stance down onFinch enemy')
const replace=(obj,data)=>{
 for(const k of Object.keys(obj))delete obj[k]
 for(const k of Object.keys(data))if(!['__proto__','constructor','prototype'].includes(k))obj[k]=data[k]
 return obj
}
const axis=x=>Number.isFinite(x)?Math.min(1,Math.max(-1,x)):0
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function host(m,send){
 const {s,plan,ops,id}=m
 const p=Object.assign(player(2,68),{name:'Wing',kit:{...m.p.kit,color:'teal'},step:6,y:0})
 s.players.push(p)
 const w=m.partner={p,id,s,gear:m.gear,mag:m.mag,ammo:m.mag,reload:0,active:0,recover:0,shots:0,foes:m.foes,ticks:0}
 const notice=line=>{m.notice=line;m.noticeAt=m.ticks}
 support(w,notice)
 const chest=a=>({x:a.x,z:a.z,y:(a.y||0)+1.1})
 w.focus=()=>m.foes.filter(a=>!a.down&&!a.fall&&sight(s,plan,chest(p),chest(a))).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 const input=w.input={}
 let c={},last=-100,seq=-1
 const reload=()=>{if(!w.reload&&w.ammo<w.mag)w.loadTime=w.reload=id==='western'?18+12*(w.mag-w.ammo):72}
 m.wing=()=>{
  w.ticks=m.ticks
  if(w.active&&!--w.active)delete p.barrier
  if(w.recover)w.recover--
  if(w.reload&&!--w.reload)w.ammo=w.mag
  if(w.remaining>0&&!w.reload&&!(p.cool>0)&&!p.traverse&&!p.air){
   c.ray=w.lastRay;c.fire=true
  }
  if(m.ticks-last>18)c={}
  if(c.fire&&!w.reload&&!(p.cool>0)){
   let ray=c.ray
   if(!ray){
    const a=w.focus()
    if(a){
     const x=a.x-p.x,z=a.z-p.z,d=Math.hypot(x,z)||1
     ray=[p.x,(p.y||0)+1.1,p.z,x/d,0,z/d]
    }
   }
   if(ray&&fireRay(s,plan,p,ray,true,id==='western'&&w.active)){
    w.shots++
    if(id==='vietnam'&&c.ray&&(c.burstMode||w.remaining)){
     if(!w.remaining){w.remaining=Math.min(w.ammo,3);w.lastRay=c.ray}
     p.cool=--w.remaining?.132:1.13
    }
    if(!--w.ammo)reload()
   }
  }
  if(c.jump){input.action='jump';c.jump=false}
  if(c.f||c.r)delete input.walk
  return Object.assign(input,{angle:c.angle||0,f:c.f||0,r:c.r||0,hold:!!c.hold,boost:!!c.boost})
 }
 m.sync=()=>{
  if(!m.result&&m.ticks-seq<3)return
  seq=m.ticks
  send({world:true,players:[pose(p),pose(m.p)],people:s.people.map(pose),bots:s.bots.map(pose),shots:s.field.shots,
   ops:pick(ops,'route index tickets waves progress contested payload leg'),
   state:{...pick(m,'ticks wave kos seconds notice noticeAt result'),...pick(w,'active recover ammo reload shots loadTime spent until')},walking:!!input.walk})
 }
 return a=>{
  if(m.result)return
  if(a.move){
   c={f:axis(a.f),r:axis(a.r),angle:Number.isFinite(a.angle)?a.angle%6.283185307:0,boost:!!a.boost,hold:!!a.hold,fire:!!a.fire,burstMode:!!a.burstMode,jump:!!a.jump||c.jump,ray:Array.isArray(a.ray)?a.ray:null}
   last=m.ticks
  }else if(a.order&&typeof a.order==='string')m.command(a.order.slice(0,85),['pip','bolt'].includes(a.who)?a.who:'both')
  else if(a.walk&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.max(Math.abs(a.x),Math.abs(a.z))<75){
   if(input.walk)delete input.walk
   else requestWalk(s,plan,p,input,{x:a.x,z:a.z})
  }else if(a.action==='item'){
   if(w.useItem()){
    if(w.marked)m.marked=w.marked
    if(w.jammed)m.jammed=w.jammed
    if(w.until)m.until=w.until
   }
  }else if(a.action==='reload'&&!w.remaining)reload()
  else if(a.action==='choose')w.choose(a.value)
  else if(a.action==='power'&&!w.recover){
   w.active=id==='marine'?330:id==='western'?270:360;w.recover=w.active+540
   if(id==='marine')p.barrier=60
   if(id==='western'){w.reload=0;w.ammo=w.mag}
  }
 }
}
function guest(m,send,start){
 const {s,p}=m
 let launched=false
 m.remote=c=>send({...c,burstMode:m.burstMode,move:true})
 m.command=(order,who)=>send({order,who})
 m.walk=({x,z})=>send({walk:true,x,z})
 m.interact=()=>m.walk(m.objective().pt)
 for(const [key,name,action] of [['reload','reloadNow','reload'],['power','activate','power'],['pack','useItem','item']])
  document.getElementById(key).onclick=m[name]=()=>send({action})
 const choose=m.choose
 m.choose=i=>{send({action:'choose',value:i});return choose(i)}
 send({action:'choose',value:kits[m.id].indexOf(m.item)})
 return a=>{
  if(!a.world||m.result)return
  if(!launched){launched=true;start()}
  replace(p,a.players[0]);s.players[1]=a.players[1]
  s.field.shots=a.shots
  a.bots.forEach((b,i)=>replace(s.bots[i],b))
  a.people.forEach((b,i)=>replace(s.people[i]??={},b))
  m.foes.splice(0,m.foes.length,...s.people)
  for(const k of 'route index tickets waves progress contested payload leg'.split(' '))m.ops[k]=a.ops[k]
  for(const k of 'ticks wave kos seconds notice noticeAt result active recover ammo reload shots loadTime spent until'.split(' '))m[k]=a.state[k]
  if(m.result)m.result={ok:!!m.result.ok,score:Number(m.result.score)||0,reason:String(m.result.reason).replace(/[&<>]/g,'')}
  m.kos=Number(m.kos)||0;m.ops.index=Number(m.ops.index)||0;m.wave=Number(m.wave)||0
  m.ticks=Number(m.ticks)||0;m.ops.route=m.ops.route===1?1:0
  for(const [i,b] of s.bots.entries()){
   b.name=i?'Bolt':'Pip'
   if(!['cover','attack','hold','follow'].includes(b.stance))b.stance='cover'
  }
  m.input.walk=a.walking
 }
}
export function lobby(m,dialog){
 const deploy=dialog.querySelector('#deploy'),launch=deploy.onclick
 deploy.insertAdjacentHTML('beforebegin',`<details id="pair"><summary>Local co-op · 2 players</summary>
 <p>Open this operation on both devices on the same network. Exchange codes privately with a trusted player. Codes include connection information. Host chooses the route and starts the match.</p>
 <textarea aria-label="Connection code" placeholder="Paste partner code here"></textarea>
 <button id="host">Host</button> <button id="join">Join</button> <button id="copy">Copy</button> <button id="cancelLink">Reset</button>
 <p role="status" id="linkStatus"></p></details>`)
 const $=id=>dialog.querySelector('#'+id),code=dialog.querySelector('textarea'),status=$('linkStatus')
 let pc,joining=false
 const say=t=>status.textContent=t
 $('cancelLink').onclick=()=>location.reload()
 $('copy').onclick=async()=>{code.select();try{await navigator.clipboard.writeText(code.value)}catch{say('Copy the selected text manually.')}}
 const attach=channel=>{
  channel.onopen=()=>{
   m.connected=true
   const send=data=>{if(channel.readyState==='open'&&channel.bufferedAmount<96000)channel.send(JSON.stringify(data))}
   const receive=joining?guest(m,send,launch):host(m,send)
   channel.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>(joining?130000:2048))return
    try{const a=JSON.parse(e.data);if(a&&typeof a==='object')receive(a)}catch{say('Incompatible message. Reset and reconnect.')}}
   say(joining?'Connected · Waiting for host to start':'Connected · Start when ready')
   if(!joining)deploy.disabled=false
  }
  channel.onclose=()=>{
   m.connected=false
   if(!m.ticks&&dialog.open){say('Disconnected · Reset to reconnect');deploy.disabled=true;return}
   if(joining&&!m.result)m.result={ok:false,reason:'Host disconnected.',score:0}
   else {m.s.players.length=1;delete m.partner;delete m.wing;delete m.sync;m.notice='Partner left · Solo mode';m.noticeAt=m.ticks}
  }
 }
 async function link(join){
  const reply=!!pc
  let remote
  if(reply||join){
   if(code.value.length>32000)throw Error()
   remote=JSON.parse(atob(code.value.trim()))
   if(remote.mode!==m.id||remote.type!==(join?'offer':'answer')||remote.version!==7)return say('Use the matching operation and partner code.')
  }
  if(!pc){
   joining=join
   pc=new RTCPeerConnection({iceServers:[]})
   deploy.disabled=true;$('join').disabled=true
   pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')say('Connection failed. Check local network access and reset.')}
   if(join){
    $('host').disabled=true
    dialog.querySelectorAll('#branches button').forEach(b=>b.disabled=true)
    pc.ondatachannel=e=>attach(e.channel)
   }else attach(pc.createDataChannel('ops7'))
  }
  $('host').disabled=true
  if(remote)await pc.setRemoteDescription({type:remote.type,sdp:remote.sdp})
  if(reply){say('Connecting…');return}
  const ready=new Promise(resolve=>{pc.onicecandidate=e=>{if(!e.candidate)resolve()};setTimeout(resolve,4000)})
  await pc.setLocalDescription(join?await pc.createAnswer():await pc.createOffer())
  await ready
  code.value=btoa(JSON.stringify({mode:m.id,version:7,type:pc.localDescription.type,sdp:pc.localDescription.sdp}))
  if(!join){$('host').textContent='Connect';$('host').disabled=false}
  say(join?'Send this answer back to the host.':'Send this code. Replace it with the answer, then Connect.')
 }
 for(const k of ['host','join'])$(k).onclick=()=>link(k==='join').catch(()=>say('Check the code and browser support, then reset.'))
}
