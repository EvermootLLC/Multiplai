import {progress,pauseSeconds} from './itinerary.js?v=stops1'
import * as T from './three.module.min.js'
import {medicalFinch} from './modular.js?v=squadflight1'
import {taxiHull} from './air-taxi.js?v=stops1'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function taxiView(plan,scene,send,lesson,stop,nameplate){
 const panel=document.createElement('section')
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
 const mounts=[]
 let taxi,last=0,aboard=false
 const colors=['#88efd3','#ffb36d'],names=['Pip','Bolt']
 const counts=document.createElement('div')
 counts.id='flightSeats'
 counts.innerHTML='<span></span><span></span>'
 title.after(counts)
 function showCraft(c,s,stage,lead){
  const n=c.bot??c.lastPilot??0
  if(!mounts[n]){
   const group=new T.Group();scene.add(group)
   const rig=medicalFinch(group,n)
   nameplate(group,names[n],3.9)
   mounts[n]={group,rig}
  }
  const entry=mounts[n],{group,rig}=entry
  entry.c=c;entry.stage=stage
  group.visible=true
  group.position.set(c.x,c.y,c.z);group.rotation.y=c.yaw
  rig.crew.visible=!['idle','dispatch'].includes(stage)
  group.userData.label.visible=rig.crew.visible&&!aboard
  const loaded=(lead&&aboard?1:0)+(c.riders||[]).filter(id=>s.people[id].onFinch).length
  rig.seats.forEach((seat,i)=>seat.visible=i<loaded)
  const count=counts.children[n]
  count.style.color=colors[n]
  put(count,names[n]+' '+loaded+'/'+((lead?1:0)+(c.riders?.length||0)))
 }
 function update(s,p){
  const h=taxi=s.airTaxi
  taxiHull(plan,h)
  const busy=h&&!['return','idle'].includes(h.stage)
  panel.hidden=!busy
  map.airTrip=busy?h:null
  if(aboard!==!!p.onFinch){aboard=!!p.onFinch;stop()}
  document.body.classList.toggle('airCall',!!busy)
  document.body.classList.toggle('airPassenger',aboard)
  for(const m of mounts)if(m)m.group.visible=false
  if(!h)return
  showCraft(h,s,h.stage,true)
  if(h.wing)showCraft(h.wing,s,h.stage,false)
  if(h.standby)showCraft(h.standby,s,'idle',false)
  if(!busy)return
  const n=h.bot,d=Math.round(dist(h,p.room||p)),leg=h.leg
  counts.hidden=!h.wing
  title.style.color=h.wing?'#fff':colors[n]
  const label={dispatch:'Boarding helicopter',pickup:'On the way · '+d+' m',waiting:'Landed · '+d+' m',loading:'Boarding squad',seated:'Ready to fly',stop:'Landed · '+Math.ceil(pauseSeconds-h.t/60)+' s',ride:'Flying · '+Math.ceil((leg?.duration-h.t)/60)+' s'}
  const pairLabel={dispatch:'Preparing both helicopters',pickup:'Two helicopters · '+d+' m',waiting:'Board with '+names[n]+' · '+d+' m'}
  put(title,h.wing?pairLabel[h.stage]||label[h.stage]:names[n]+' · '+label[h.stage])
  put(detail,h.stage==='waiting'&&d>7?'Walk closer to board':h.stage==='loading'?'Waiting for every passenger':h.dest?(h.dest.gps&&progress(p.gps)?progress(p.gps)+' · ':'To ')+h.dest.label:'Pick a destination on the map')
  board.hidden=h.stage!=='waiting'
  board.disabled=dist(h,p.room||p)>7
  put(board,matchMedia('(pointer:coarse)').matches?'Board':'Board [E]')
  put(choose,h.dest?.gps&&progress(p.gps)?'Route':h.dest?'Change':'Destination')
  put(cancel,h.stage==='ride'?'Land here':aboard?'Exit':'Cancel')
 }
 function draw(cam,time){
  const h=taxi
  if(!h)return
  const dt=Math.min(.06,(time-last)*.001);last=time
  for(const m of mounts)if(m?.group.visible){
   const flying=['pickup','ride','return'].includes(m.stage)
   m.rig.animate({doors:!flying,run:flying||m.stage==='seated',lights:flying,height:m.c.y,speed:flying&&m.c.y>34?20:0},time*.001,dt)
  }
  if(!aboard)return
  if(h.wing){
   // Frame both rotor discs even on a narrow screen. The camera turns
   // with the line between the ships, keeping the lead on the same side.
   const w=h.wing,gap=Math.max(1,dist(h,w)),dx=(w.x-h.x)/gap,dz=(w.z-h.z)/gap
   const x=(h.x+w.x)/2,z=(h.z+w.z)/2,y=(h.y+w.y)/2+1
   const range=Math.max(17,(gap*.5+5.2)/Math.tan(cam.fov*Math.PI/360)/Math.min(1,cam.aspect))
   const tilt=1.12-.73*Math.min(1,Math.max(0,(h.y-12)/23))
   const back=range*Math.cos(tilt)
   cam.position.set(x-(dz*.94+dx*.34)*back,y+range*Math.sin(tilt),z+(dx*.94-dz*.34)*back)
   cam.lookAt(x,y,z)
   return
  }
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
