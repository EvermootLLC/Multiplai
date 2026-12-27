import {pads,riderAvailable} from './piloting.js?v=squadflight1'
import {plazaPad} from './air-shuttle.js?v=squadflight1'
import {layout} from './evermoot.js?v=squadflight1'
import {width,depth} from './land.js?v=squadflight1'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const actions={KeyH:'land',KeyP:'pickup',KeyG:'unload',KeyF:'exitPilot'}
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function flightDeck(send,stop){
 const deck=document.createElement('div')
 deck.id='flightDeck';deck.hidden=true
 deck.innerHTML=`
  <div id="instruments">
   <canvas width="296" height="268" aria-label="North up. Landing pads and waiting passengers"></canvas>
   <div><strong>FINCH <span>· AIR RESCUE</span></strong>
   <b id="airStatus"></b>
   <div><span id="altitude"></span> &nbsp; <span id="airSpeed"></span></div>
   <div id="airSeats"></div><div id="airRoute"></div></div>
  </div>
  <div id="airPanel">
   <p><kbd>W S</kbd> Forward / back　<kbd>A D</kbd> Turn　<kbd>Q E</kbd> Slide　<kbd>Shift</kbd> Boost</p>
   <section id="airAxes">
    <button data-hold="up"><kbd>R</kbd> ↑ Climb</button>
    <button data-hold="down"><kbd>C</kbd> ↓ Descend</button>
    <button data-hold="hover"><kbd>Space</kbd> Hover</button>
   </section>
   <section id="airActions">
    <button data-op="land"><kbd>H</kbd> <span>Land</span></button>
    <button data-op="pickup"><kbd>P</kbd> <span>Pick up</span></button>
    <button data-op="unload"><kbd>G</kbd> Drop off</button>
    <button data-op="exitPilot"><kbd>F</kbd> Exit</button>
   </section>
  </div>`
 const plaza=document.createElement('button')
 plaza.id='pilotPlaza';plaza.hidden=true;plaza.textContent='Pilot Finch'
 const request=op=>send({type:'lab',op})
 plaza.onclick=()=>request('pilot')
 document.body.append(deck,plaza)
 const find=id=>deck.querySelector('#'+id)
 const status=find('airStatus'),altitude=find('altitude'),speed=find('airSpeed'),route=find('airRoute'),seats=find('airSeats')
 const ctx=deck.querySelector('canvas').getContext('2d')
 const held=new Map(),cmd={}
 for(const b of deck.querySelectorAll('button')){
  const {hold,op}=b.dataset
  if(op){cmd[op]=b;b.onclick=()=>request(op);continue}
  b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,hold)
  }
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId)
 }
 const chart=(s,h,ports)=>{
  ctx.setTransform(1,0,0,1,148,134)
  ctx.clearRect(-148,-134,296,268)
  ctx.fillStyle='#25505c';ctx.fillRect(-width/2,-depth/2,width,depth)
  ctx.strokeStyle='#37616b';ctx.lineWidth=1
  for(let i=-3;i<=3;i++){
   ctx.beginPath();ctx.moveTo(i*44,-120);ctx.lineTo(i*44,120);ctx.stroke()
   ctx.beginPath();ctx.moveTo(-132,i*40-9);ctx.lineTo(132,i*40-9);ctx.stroke()
  }
  ctx.fillStyle='#83aabb'
  for(const t of s.sites){
   const {x,z,w,d}=layout(t).exterior
   ctx.fillRect(x-w/2,z-d/2,w,d)
  }
  const dot=(o,r,color)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(o.x,o.z,r,0,Math.PI*2);ctx.fill()
  }
  ctx.textAlign='center';ctx.font='bold 20px system-ui'
  for(const o of ports){
   dot(o,14,'#133744');ctx.fillStyle='#99ffe4';ctx.fillText(o.lot<0?'P':'H',o.x,o.z+7)
  }
  for(const o of s.people)if(riderAvailable(o))dot(o,4.5,'#ffd27d')
  ctx.fillStyle='#d9faf9';ctx.fillText('N',0,-99)
  ctx.translate(h.x,h.z);ctx.rotate(Math.PI-h.yaw)
  ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath()
  ctx.lineWidth=3;ctx.strokeStyle='#102b39';ctx.stroke();ctx.fillStyle='white';ctx.fill()
 }
 function update(s,p){
  const h=p.room?.flight,active=!!(h?.manual&&h.tick)
  plaza.hidden=!!p.room||p.car>=0||p.ride>=0||!!p.fall||!!p.air||distance(p,plazaPad)>=4.3||!s.sites?.some(t=>t.docked)
  if(deck.hidden===active){
   stop()
   deck.hidden=!active;document.body.classList.toggle('piloting',active)
  }
  if(!active)return
  const ports=pads(s,layout).sort((a,b)=>distance(a,h)-distance(b,h))
  const port=ports[0],d=distance(port,h),ground=h.landed,busy=h.waiting.length>0
  chart(s,h,ports)
  const label=busy?'Boarding…':ground?'Landed · '+(h.pad==null?'Field':port.name):
   h.warning|| (h.assist?'Landing · '+(h.assist.name||'Field'):h.safe?'Clear below':Math.hypot(h.vx,h.vz)>2.4?'In flight':'Move clear')
  put(status,label);status.classList.toggle('caution',!!h.warning)
  put(altitude,Math.round(h.y)+' m ALT');put(speed,Math.round(Math.hypot(h.vx,h.vz)*3.6)+' km/h')
  put(seats,h.passengers.length+'/2 aboard · '+h.nearby+' nearby')
  const target=ground&&h.pad!=null&&h.pad>=0?ports.find(o=>o.lot===-1):port
  const diff=Math.atan2(target.x-h.x,target.z-h.z)-h.yaw
  const delta=Math.atan2(Math.sin(diff),Math.cos(diff))
  const arrow=Math.abs(delta)<.15?'↑':delta>0?'←':'→'
  const range=Math.round(distance(target,h))
  put(route,range<2?'Gold dots · Walkers':arrow+' '+target.name+' · '+range+' m')
  cmd.land.hidden=ground
  put(cmd.land.querySelector('span'),h.assist?'Cancel landing':d<10&&h.y>=port.y-.1?'Land · '+port.name:'Land here')
  cmd.pickup.hidden=!ground||h.pad!=null&&h.pad>=0
  cmd.pickup.disabled=!busy&&(h.passengers.length>=2||!h.nearby)
  put(cmd.pickup.querySelector('span'),busy?'Cancel':'Pick up')
  cmd.unload.hidden=!ground||!h.passengers.length
  cmd.exitPilot.hidden=!ground
  cmd.exitPilot.disabled=cmd.unload.disabled=busy
 }
 return {update,clear:()=>held.clear(),held:k=>Number([...held.values()].includes(k)),
  key(e,keys){
   if(deck.hidden||e.code==='Escape'||e.ctrlKey||e.metaKey||e.altKey)return false
   e.preventDefault()
   if(actions[e.code])request(actions[e.code])
   else keys.add(e.code)
   return true
  }}
}
