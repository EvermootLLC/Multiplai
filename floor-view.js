import * as T from './three.module.min.js'
import {figures} from './figures.js?v=levels1'
import {level,number} from './floors.js?v=levels1'
import {facade} from './facade.js?v=levels1'
import {parcel} from './land.js?v=levels1'
import {medicalFinch} from './modular.js?v=levels1'
import {plazaPad,aircraft,hospital} from './air-shuttle.js?v=levels1'

// Only build the active cutaway. A full town can have over 100 storeys.
export function floorView(room,scene,box,batch,send){
 const plaza=new T.Group(),cabin=new T.Group(),ship=new T.Group()
 scene.add(plaza);room.add(cabin)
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
 box(cabin,0x143f51,0,.06,0,1.84,.14,2.03)
 box(cabin,0x49cfbc,0,.139,0,1.65,.04,1.89)
 box(cabin,0x325f72,0,1.18,-.98,1.84,2.3,.12)
 for(const s of [-1,1]){
  box(cabin,0xffcd6b,s*.84,1.02,0,.07,.07,1.86)
  for(const v of [-1,1])box(cabin,0xc0f1f3,s*.85,1.15,v*.9,.075,2.24,.075)
 }
 batch(cabin)
 const shaft=new T.Scene(),frame=new T.Group(),liftPeople=figures(shaft)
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
 let rig,last,model,active,previous=0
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
  const parked=!here&&sites.some(t=>t.docked)
  ship.visible=!!here?.pad||parked
  if(parked){
   rig??=medicalFinch(ship)
   if(ship.parent!==scene)scene.add(ship)
   ship.position.set(plazaPad.x,plazaPad.y,plazaPad.z);ship.rotation.y=0
   rig.rider.visible=false
   rig.animate({doors:true},performance.now()*.001,1/60)
  }else if(!ship.visible)ship.removeFromParent()
  return here
 }
 function draw(q,crew,cam,time){
  const f=q.flight
  const riders=[q,...crew].filter(a=>a.trip?.tick&&a.trip.via==='elevator')
  const rider=riders[0]
  cabin.visible=!!rider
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
  if(cabin.parent!==room)room.add(cabin)
  const flying=f?.tick>0
  if(active.pad){
   rig??=medicalFinch(ship)
   const target=flying?scene:room
   if(ship.parent!==target)target.add(ship)
   const pose=flying?aircraft(f):active.pad
   ship.position.set(pose.x,flying?pose.y:.12,pose.z)
   ship.rotation.y=pose.yaw||0
   rig.rider.visible=flying
   rig.animate({doors:!flying,run:flying,lights:flying},time*.001,Math.min(.06,(time-previous)*.001))
   previous=time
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
  if(!active||q.trip||q.flight)return
  document.exitPointerLock?.()
  menu.innerHTML='<header><b></b><button aria-label="Close directory">×</button></header><p></p><section></section>'
  menu.querySelector('header button').onclick=()=>menu.close()
  menu.querySelector('b').textContent=flights?'Hospital helipad':active.b.name
  menu.querySelector('p').textContent=flights?'A pilot will fly you from the west terrace. Select a landing site.':'Choose a route. You’ll walk to the landing automatically.'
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
