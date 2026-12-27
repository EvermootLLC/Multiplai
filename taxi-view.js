import * as T from './three.module.min.js'
import {medicalFinch} from './modular.js?v=airtaxi1'
import {taxiHull} from './air-taxi.js?v=airtaxi1'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function taxiView(plan,scene,send,lesson,stop,nameplate){
 const panel=document.createElement('section'),ship=new T.Group()
 panel.hidden=true;panel.id='airTrip'
 panel.innerHTML=`<div><strong></strong><small></small></div><div>
 <button id="boardAir">Board</button><button id="airMap">Destination</button><button id="cancelAir">Cancel</button></div>`
 document.body.append(panel)
 const title=panel.querySelector('strong'),detail=panel.querySelector('small')
 const [board,choose,cancel]=panel.querySelectorAll('button')
 const map=document.getElementById('quayMap')
 const request=op=>send({type:'lab',op})
 board.onclick=()=>request('airBoard')
 choose.onclick=()=>lesson.show()
 cancel.onclick=()=>request('airCancel')
 scene.add(ship)
 const mounts=[]
 let rig,taxi,pilot,last=0,aboard=false
 const colors=['#88efd3','#ffb36d']
 function update(s,p){
  const h=taxi=s.airTaxi
  taxiHull(plan,h)
  const busy=h&&!['return','idle'].includes(h.stage)
  panel.hidden=!busy
  map.airTrip=busy?h:null
  if(aboard!==!!p.onFinch){aboard=!!p.onFinch;stop()}
  document.body.classList.toggle('airCall',!!busy)
  document.body.classList.toggle('airPassenger',aboard)
  ship.visible=!!h
  if(!h)return
  const n=h.bot??h.lastPilot??0
  if(n!==pilot){
   if(rig)mounts[pilot].group.visible=false
   pilot=n
   if(!mounts[n]){
    const group=new T.Group();ship.add(group)
    const finch=medicalFinch(group,n)
    nameplate(group,n?'Bolt':'Pip',3.9)
    mounts[n]={group,finch}
   }
   mounts[n].group.visible=true
   rig=mounts[n].finch
   title.style.color=colors[n]
  }
  const onDuty=!['idle','dispatch'].includes(h.stage)
  rig.crew.visible=onDuty
  rig.rider.visible=aboard
  mounts[n].group.userData.label.visible=onDuty&&!aboard
  if(!busy)return
  const d=Math.round(dist(h,p.room||p)),leg=h.leg
  const label={dispatch:'Boarding helicopter',pickup:'On the way · '+d+' m',waiting:'Landed · '+d+' m',seated:'Ready to fly',ride:'Flying · '+Math.ceil((leg?.duration-h.t)/60)+' s'}
  put(title,(n?'Bolt':'Pip')+' · '+label[h.stage])
  put(detail,h.stage==='waiting'&&d>7?'Walk closer to board':h.dest?'To '+h.dest.label:'Pick a destination on the map')
  board.hidden=h.stage!=='waiting'
  board.disabled=dist(h,p.room||p)>7
  put(board,matchMedia('(pointer:coarse)').matches?'Board':'Board [E]')
  put(choose,h.dest?'Change':'Destination')
  put(cancel,h.stage==='ride'?'Land here':aboard?'Exit':'Cancel')
 }
 function draw(cam,time){
  const h=taxi
  if(!h)return
  const dt=Math.min(.06,(time-last)*.001);last=time
  ship.position.set(h.x,h.y,h.z);ship.rotation.y=h.yaw
  const flying=['pickup','ride','return'].includes(h.stage)
  rig.animate({doors:!flying,run:flying||h.stage==='seated',lights:flying,height:h.y,speed:flying&&h.y>34?20:0},time*.001,dt)
  if(!aboard)return
  // Keep the ride in view near tall buildings, then open out at cruise.
  const angle=h.yaw+.38,zoom=cam.aspect<.8?1.34:1
  const blend=Math.min(1,Math.max(0,(h.y-17)/17))
  const length=(3.6+10*blend)*zoom
  cam.position.set(h.x-length*Math.sin(angle),h.y+(13-6*blend)*zoom,h.z-length*Math.cos(angle))
  cam.lookAt(h.x,h.y+1,h.z)
 }
 return {update,draw,board(){
  if(board.hidden||panel.hidden)return false
  request('airBoard');return true
 }}
}
