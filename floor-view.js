import * as T from './three.module.min.js'
import {figures} from './figures.js?v=ops12'
import {level,number} from './floors.js?v=ops11'
import {facade} from './facade.js?v=cozy1'
import {layout} from './evermoot.js?v=ops12'
import {parcel} from './land.js?v=plots1'
import {medicalFinch} from './modular.js?v=harbor2'
import {hueyView} from './huey-view.js?v=ops12'
import {plazaPad,aircraft,hospital} from './air-shuttle.js?v=ops11'

// Build only the active cutaway and defer legacy lift assets until needed.
export function floorView(room,scene,box,batch,send){
 const plaza=new T.Group(),ship=new T.Group()
 scene.add(plaza)
 const paint=(c,x,y,z,w,h,d)=>box(plaza,c,x,y,z,w,h,d)
 paint(0x244655,0,.045,0,8.5,.09,8.5)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  paint(0xffffff,3.5*Math.sin(a),.1,3.5*Math.cos(a),.85,.025,.23).rotation.y=a
 }
 for(const s of [-1,1]){
  paint(0xffffff,1.06*s,.11,0,.54,.03,3.65)
  for(const v of [-1,1])paint(0xffb636,s*4,.11,v*4,.36,.04,.36)
 }
 paint(0xffffff,0,.11,0,2,.03,.53)
 plaza.position.set(plazaPad.x,0,plazaPad.z);batch(plaza)
 let cabin,shaft,frame,liftPeople
 function buildLift(){
  cabin=new T.Group();room.add(cabin)
  box(cabin,0x143f51,0,.06,0,1.84,.14,2.03)
  box(cabin,0x49cfbc,0,.139,0,1.65,.04,1.89)
  box(cabin,0x325f72,0,1.18,-.98,1.84,2.3,.12)
  for(const s of [-1,1]){
   box(cabin,0xffcd6b,s*.84,1.02,0,.07,.07,1.86)
   for(const v of [-1,1])box(cabin,0xc0f1f3,s*.85,1.15,v*.9,.075,2.24,.075)
  }
  batch(cabin)
  shaft=new T.Scene();frame=new T.Group();liftPeople=figures(shaft)
  shaft.background=new T.Color(0x102532)
  shaft.add(new T.HemisphereLight(0xffffff,0x93b2d4,2.65),frame)
  const lamp=new T.DirectionalLight(0xffecc2,1.65)
  lamp.position.set(2,6,3);shaft.add(lamp)
  for(const s of [-1,1]){
   box(frame,0x234457,s*1.67,7,0,.48,33,3)
   box(frame,0x6da6a8,s*1.35,7,-.04,.13,33,2.65)
   box(frame,0x85ffe1,s*1.31,7,1.31,.11,33,.1)
  }
  for(let i=-2;i<=6;i++){
   const y=i*3.4
   box(frame,0x40667d,0,y+1.7,-1.61,7,3.35,.27)
   box(frame,0x142f40,0,y+1.36,-1.42,2.38,2.71,.21)
   for(const s of [-1,1]){
    box(frame,0x54798c,s*.54,y+1.33,-1.29,1.04,2.59,.12)
    box(frame,0x23394e,s*3.2,y-.19,.1,3.97,.38,3.4)
    box(frame,0xffcc6c,s*3.2,y,.1,4,.07,3.4)
   }
   box(frame,0xb2fff0,0,y+2.94,-1.36,1.2,.1,.14)
  }
  batch(frame)
 }
 const aim=new T.Mesh(new T.RingGeometry(3.38,3.53,48),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false}))
 aim.rotation.x=-Math.PI/2;aim.visible=false;scene.add(aim)
 const arrivals=[]
 let rig,last,model,active,previous=0,received=0,huey
 const obstacles=[]
 let tilt=1
 function chase(p,cam,dt){
  const speed=Math.hypot(p.vx,p.vz)
  // A three-quarter view reveals the Huey's side station during takeoff.
  // Ease behind the tail as the pilot accelerates.
  const offset=p.huey ? .72*Math.max(0,1-speed/12) : 0
  const sin=Math.sin(p.yaw-offset),cos=Math.cos(p.yaw-offset)
  // Raise the boom near buildings so the camera can see over the ward.
  let rise=p.huey?.34:.53
  for(const o of obstacles){
   const gap=Math.hypot(Math.max(0,Math.abs(p.x-o.x)-o.w/2),Math.max(0,Math.abs(p.z-o.z)-o.d/2))
   if(o.h>p.y-3&&(!p.huey||(p.x-o.x)*sin+(p.z-o.z)*cos>0)){
    const steep=Math.atan2(o.h+1-p.y,Math.max(2.6,gap-.6))
    rise=Math.max(rise,Math.min(1.43,steep),1.18-Math.max(0,gap-5)*.044)
   }
  }
  if(!p.landed){
   const landing=Math.max(0,1-speed/11)
   rise=Math.max(rise,p.huey?.34+.41*landing:.53+.58*landing)
  }
  tilt+=(rise-tilt)*(1-Math.exp(-dt*(rise>tilt?10:4)))
  const range=(cam.aspect<.82?p.huey?16:18:p.huey?10.5:12.8)+Math.min(5,p.y*.1),back=range*Math.cos(tilt)
  cam.position.set(p.x-sin*back,p.y+1+range*Math.sin(tilt),p.z-cos*back)
  const ahead=p.huey?-.55:Math.max(-.4,3.2-tilt*3)
  cam.lookAt(p.x+sin*ahead,p.y+.55,p.z+cos*ahead)
  aim.visible=!p.landed
  aim.position.set(p.x,p.y-(p.clearance||0)+.13,p.z)
  aim.material.color.set(p.safe?0x58ffc6:0xffa34d)
 }
 function update(l,sites,q){
  plaza.visible=sites.some(hospital)
  const here=l&&level(l,q.floor)
  if(last!==here){
   last=here
   if(model)for(const g of [model.base,model.walls,model.roof]){
    g.removeFromParent();g.children.forEach(m=>m.dispose())
   }
   model=null
   if(here?.n){
    model=facade(here,{ready:true},3,room)
    model.base.visible=model.walls.visible=true;model.walls.scale.y=.28
   }
  }
  active=here
  aim.visible=false
  if(q?.flight?.manual){
   received=performance.now()
   obstacles.length=0
   for(const t of sites)obstacles.push((t.placement||layout(t)).exterior)
  }
  const parked=!here&&!q?.flight?.loan&&sites.find(t=>t.docked||t.finch)
  ship.visible=document.body.dataset.sandbox!=='western'&&(!!q?.flight?.loan||!!here?.pad&&!q.airCall||!!parked)
  if(huey)huey.root.visible=!!q?.flight?.huey
  if(q?.flight?.huey)ship.visible=false
  for(const entry of arrivals)if(entry)entry.group.visible=false
  if(here?.pad&&q.airCall?.arrived){
   const n=q.airCall.bot
   if(!arrivals[n]){
    const group=new T.Group()
    room.add(group);arrivals[n]={group,finch:medicalFinch(group,n)}
   }
   const {group,finch}=arrivals[n]
   group.visible=true;group.position.set(here.pad.x,.12,here.pad.z)
   finch.rider.visible=false
   finch.animate({doors:true},performance.now()*.001,1/60)
  }
  if(parked){
   rig??=medicalFinch(ship)
   if(ship.parent!==scene)scene.add(ship)
   const pose=parked.finch||{...plazaPad,yaw:parked.parkYaw}
   ship.position.set(pose.x,pose.y,pose.z);ship.rotation.y=pose.yaw||0
   rig.rider.visible=rig.rear.visible=false
   rig.animate({doors:true},performance.now()*.001,1/60)
  }else if(!ship.visible)ship.removeFromParent()
  return here
 }
 function draw(q,crew,cam,time){
  const f=q.flight
  const riders=[q,...crew].filter(a=>a.trip?.tick&&a.trip.via==='elevator')
  const rider=riders[0]
  if(rider&&!cabin)buildLift()
  if(cabin)cabin.visible=!!rider
  if(rider)cabin.position.set(rider.x,rider.y,rider.z)
  const progress=q.trip?.tick/q.trip?.duration
  if(rider===q&&progress>=1/6&&progress<5/6){
   if(cabin.parent!==shaft)shaft.add(cabin)
   frame.position.set(q.x,-active.n*3.4,q.z)
   liftPeople({players:[q],people:[]},time,-1)
   const range=cam.aspect<.75?6.7:4.4
   cam.position.set(q.x+.38,q.y+2.4,q.z+range)
   cam.lookAt(q.x,q.y+.98,q.z)
   return shaft
  }
  if(cabin&&cabin.parent!==room)room.add(cabin)
  const flying=f?.tick>0
  if(flying&&f.huey){
   huey??=hueyView(scene)
   const dt=Math.min(.06,(time-previous)*.001)
   previous=time
   const lead=f.huey.gunner?0:Math.max(0,Math.min(.04,(time-received)*.001))
   const pose={...f,x:f.x+f.vx*lead,y:f.y+f.vy*lead,z:f.z+f.vz*lead,yaw:f.yaw+f.turn*lead}
   if(!f.huey.gunner)chase(pose,cam,dt)
   huey.draw(pose,cam,dt)
   return scene
  }
  if(f?.loan||active.pad){
   rig??=medicalFinch(ship)
   const target=flying?scene:room
   if(ship.parent!==target)target.add(ship)
   const manual=flying&&f.manual
   const lead=Math.max(0,Math.min(.04,(time-received)*.001))
   const pose=manual?{...f,x:f.x+f.vx*lead,y:f.y+f.vy*lead,z:f.z+f.vz*lead,yaw:f.yaw+f.turn*lead}:flying?aircraft(f):active.pad
   ship.position.set(pose.x,flying?pose.y:.12,pose.z)
   ship.rotation.y=pose.yaw||0
   rig.rider.visible=manual?f.passengers.length>0:flying
   rig.rear.visible=manual&&f.passengers.length>1
   const dt=Math.min(.06,(time-previous)*.001)
   const motion=manual&&!f.landed?{height:f.y,speed:f.vx*Math.sin(f.yaw)+f.vz*Math.cos(f.yaw),steer:f.turn*.72}:{}
   rig.animate({doors:!flying||manual&&f.landed,run:flying,lights:flying,...motion},time*.001,dt)
   previous=time
   if(manual){chase(pose,cam,dt);return scene}
   if(flying){
    const distance=cam.aspect<.82?17:12
    const k=Math.min(1,f.tick/170,(f.duration-f.tick)/170)
    const heading=pose.yaw
    const mix=k*k*(3-2*k)
    // Look from the open street during takeoff, never through the upper ward.
    const angle=(Math.PI+.48)*(1-mix)+(heading+.59+Math.PI)*mix
    cam.position.set(pose.x+Math.sin(angle)*distance,pose.y+7+3*k,pose.z+Math.cos(angle)*distance)
    cam.lookAt(pose.x,pose.y+.85,pose.z)
    return scene
   }
  }
  return room
 }
 const menu=document.createElement('dialog')
 menu.id='storeys';menu.setAttribute('aria-label','Floor directory')
 document.body.append(menu)
 function directory(q,sites,flights=false){
  if(!active||q.trip||q.flight||!flights&&active.names.length===1)return
  document.exitPointerLock?.()
  menu.innerHTML='<header><b></b><button aria-label="Close directory">×</button></header><p></p><section></section>'
  menu.ariaLabel=flights?'Hospital helipad':'Floor directory'
  menu.querySelector('header button').onclick=()=>menu.close()
  menu.querySelector('b').textContent=flights?'Hospital helipad':active.b.name
  menu.querySelector('p').textContent=flights?'Fly the Finch or take a shuttle. For your first flight, climb to 25 m and fly straight toward the plaza to pick up walkers.':'Choose a route. You’ll walk to the landing automatically.'
  const rows=menu.querySelector('section')
  function row(title){
   const r=document.createElement('div'),name=document.createElement('strong')
   name.textContent=title;r.append(name);rows.prepend(r);return r
  }
  function button(r,label,m){
   const b=document.createElement('button')
   b.textContent=label;b.onclick=()=>{menu.close();send({type:'lab',...m})}
   r.append(b)
  }
  if(flights){
   for(const site of sites.filter(hospital))if(site.lot+6!==q.plot)button(row('Hospital · '+parcel(site.lot).code),'Fly to '+parcel(site.lot).code,{op:'fly',to:site.lot})
   button(row('Central plaza'),'Fly to plaza',{op:'fly',to:-1})
   const taxi=row('Air taxi')
   button(taxi,'Call Pip',{op:'airCall',bot:0})
   button(taxi,'Call Bolt',{op:'airCall',bot:1})
   button(row('Manual flight'),'Take controls',{op:'pilot'})
  }else active.names.forEach((name,i)=>{
   const r=row(number(i)+' · '+name+(name==='Air rescue'?' / Helipad':''))
   if(i===(q.floor||0)){
    r.className='here'
    r.append('You are here')
   }else{
    r.dataset.floor=i
    for(const via of ['stairs','elevator'])button(r,via==='stairs'?'Stairs':'Elevator',{op:'floor',to:i,via})
   }
  })
  if(!menu.open)menu.showModal()
 }
 return {draw,update,directory}
}
