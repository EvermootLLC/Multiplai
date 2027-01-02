// Direct two-player Operations. Only the host advances the battlefield.
// Signalling is exchanged out of band. No discovery, STUN or relay service.
import {load,trigger} from './battle-arms.js?v=ops12'
import {player} from './sim.js?v=ops12'
import {fireRay,sight} from './field.js?v=ops12'
import {support,kits} from './mission-gear.js?v=ops8'
import {requestWalk} from './walk-to.js?v=ops11'
const pick=(a,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,a[k]]))
const pose=a=>pick(a,'name id kit train deckZ engineer occupied armorUnit unit duty heading plating x y z vx vz a car ride step hp barrier hit hitCount fall air traverse swing flash fight stance down onFinch enemy')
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
 if(m.battle)m.battle.select(0,w)
 let c={},last=-100,seq=-1
 const edges=[]
 const reload=()=>{if(!w.reload&&w.ammo<w.mag)w.loadTime=w.reload=id==='western'?18+12*(w.mag-w.ammo):72}
 m.wing=()=>{
  w.ticks=m.ticks
  if(w.active&&!--w.active)delete p.barrier
  if(w.recover)w.recover--
  if(m.battle){
   if(m.ticks-last>18){c={};edges.length=0}
   if(c.f||c.r)delete input.walk
   Object.assign(input,{angle:c.angle||0,f:c.f||0,r:c.r||0,hold:!!c.hold,boost:!!c.boost,action:c.jump?'jump':''})
   m.battle.drive(w,{...c,...edges.shift()})
   c.jump=c.pressed=false
   return input
  }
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
  send({world:true,battle:m.battle&&{rail:m.battle.rail,flags:m.battle.flags.map(f=>pick(f,'owner meter hot')),tickets:m.battle.tickets,role:w.role,fleet:m.battle.fleet.map(v=>({...pick(v,'crew rot speed turret flash transition'),staff:v.staff.map(o=>pick(o,'seat from phase t x z a stride')),c:pick(v.c,'x y z a q pivot pitch roll wheels steer damage landed settled warning')}))},players:[pose(p),pose(m.p)],people:s.people.map(pose),bots:s.bots.map(pose),shots:s.field.shots,
   ops:pick(ops,'route index tickets waves progress contested payload leg'),
   state:{...pick(m,'ticks wave kos seconds notice noticeAt result'),...pick(w,'active recover ammo reload shots loadTime spent until charging reserve')},walking:!!input.walk})
 }
 return a=>{
  if(m.result)return
  if(a.move){
   const held=c.fire
   c={precision:!!a.precision,pressed:!!a.pressed,f:axis(a.f),r:axis(a.r),angle:Number.isFinite(a.angle)?a.angle%6.283185307:0,boost:!!a.boost,hold:!!a.hold,descend:!!a.descend,fire:!!a.fire,burstMode:!!a.burstMode,jump:!!a.jump||c.jump,ray:Array.isArray(a.ray)?a.ray:null}
   // A quick press and release can both arrive between host ticks. Keep the ray with its trigger edge.
   if(m.battle&&(c.pressed||!!held!==c.fire)&&edges.length<6)edges.push({...c})
   last=m.ticks
  }else if(m.battle&&a.action==='mount')m.battle.mount(w)
  else if(m.battle&&a.action==='vehicle'&&!m.ticks&&Number.isInteger(a.value)&&a.value>=(m.battle.train?-2:-1)&&a.value<m.battle.fleet.length/2){w.vehicle=a.value;w.gunner=!!a.gunner}
  else if(m.battle&&a.action==='seat')m.battle.seat(w)
  else if(m.battle&&a.action==='role')m.battle.select(a.value,w)
  else if(a.order&&typeof a.order==='string')m.command(a.order.slice(0,85),['pip','bolt'].includes(a.who)?a.who:'both')
  else if(a.walk&&!p.train&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.max(Math.abs(a.x),Math.abs(a.z))<75){
   if(input.walk)delete input.walk
   else requestWalk(s,plan,p,input,{x:a.x,z:a.z})
  }else if(a.action==='item'){
   if(w.useItem()){
    if(w.marked)m.marked=w.marked
    if(w.jammed)m.jammed=w.jammed
    if(w.until)m.until=w.until
   }
  }else if(a.action==='reload'&&!w.remaining)m.battle?load(w):reload()
  else if(a.action==='choose')w.choose(a.value)
  else if(a.action==='power'&&!w.recover&&!w.p.armorUnit){
   w.active=id==='marine'?330:id==='western'?270:360;w.recover=w.active+540
   if(id==='marine')p.barrier=60
   if(id==='western'&&!m.battle){w.reload=0;w.ammo=w.mag}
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
 if(m.battle){
  const select=m.battle.select
  m.battle.select=i=>{send({action:'role',value:i});select(i)}
  send({action:'role',value:m.role})
  m.sendVehicle=()=>send({action:'vehicle',value:m.vehicle??-1,gunner:m.gunner});m.sendVehicle()
  m.battle.seat=()=>send({action:'seat'})
  m.battle.mount=()=>send({action:'mount'})
 }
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
  m.foes.splice(0,m.foes.length,...s.people.filter(o=>o.enemy))
  if(m.battle&&a.battle){
   const b=m.battle
   if(b.train&&a.battle.rail){Object.assign(b.rail,a.battle.rail);b.train.align()}
   b.tickets=a.battle.tickets.map(Number)
   b.flags.forEach((f,i)=>{const v=a.battle.flags[i];f.owner=Number(v.owner);f.meter=Number(v.meter);f.hot=!!v.hot})
   b.fleet.forEach((v,i)=>{const x=a.battle.fleet[i];v.c=x.c;v.rot=x.rot;v.speed=x.speed;v.turret=x.turret;v.flash=x.flash;v.transition=x.transition;v.crew=x.crew;v.staff=x.staff})
   const arm=b.arms[p.armorUnit?5+b.fleet[p.unit].kind:a.battle.role]||b.arms[0]
   m.role=a.battle.role;m.arm=arm;m.mag=arm.mag;m.gear=arm.name
  }
  for(const k of 'route index tickets waves progress contested payload leg'.split(' '))m.ops[k]=a.ops[k]
  for(const k of 'ticks wave kos seconds notice noticeAt result active recover ammo reload shots loadTime spent until charging reserve'.split(' '))m[k]=a.state[k]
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
 <p>Open this operation on both devices on the same network. Exchange codes privately with a trusted player. Codes include connection information. Host starts the match after both players connect.</p>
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
   else {if(m.partner?.p.armorUnit)m.battle.release(m.partner);m.s.players.length=1;delete m.partner;delete m.wing;delete m.sync;m.notice='Partner left · Solo mode';m.noticeAt=m.ticks}
  }
 }
 async function link(join){
  const reply=!!pc
  let remote
  if(reply||join){
   if(code.value.length>32000)throw Error()
   remote=JSON.parse(atob(code.value.trim()))
   if(remote.mode!==m.id||!!remote.battle!==!!m.battle||remote.type!==(join?'offer':'answer')||remote.version!==12)return say('Use the matching operation and partner code.')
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
   }else attach(pc.createDataChannel('ops12'))
  }
  $('host').disabled=true
  if(remote)await pc.setRemoteDescription({type:remote.type,sdp:remote.sdp})
  if(reply){say('Connecting…');return}
  const ready=new Promise(resolve=>{pc.onicecandidate=e=>{if(!e.candidate)resolve()};setTimeout(resolve,4000)})
  await pc.setLocalDescription(join?await pc.createAnswer():await pc.createOffer())
  await ready
  code.value=btoa(JSON.stringify({mode:m.id,battle:!!m.battle,version:12,type:pc.localDescription.type,sdp:pc.localDescription.sdp}))
  if(!join){$('host').textContent='Connect';$('host').disabled=false}
  say(join?'Send this answer back to the host.':'Send this code. Replace it with the answer, then Connect.')
 }
 for(const k of ['host','join'])$(k).onclick=()=>link(k==='join').catch(()=>say('Check the code and browser support, then reset.'))
}
