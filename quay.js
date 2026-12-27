import {rails,width,depth} from './land.js?v=land1'
import {firstOrder,coastline} from './quay-life.js?v=land1'
import {gripView} from './grip-view.js?v=land1'
import {workstations} from './workstations.js?v=land1'
import {registryPanel} from './registry-panel.js?v=land1'
import * as T from './three.module.min.js'
import {harborCourse} from './harbor-course.js?v=land1'
import {initial,distance} from './sim.js?v=land1'
import {deskPanel} from './desk-panel.js?v=land1'
import {ground,ramp} from './chassis.js?v=land1'
import {models} from './fleet.js?v=land1'
import {session} from './session.js?v=land1'
import {target,rows} from './commands.js?v=land1'

import {figures,robotFall} from './figures.js?v=land1'
import {controller} from './controller.js?v=land1'
import {ledge,floorAt} from './traversal.js?v=land1'
import {capacity,members} from './squad.js?v=land1'
import {buildSite} from './build-site.js?v=land1'
const $=id=>document.getElementById(id)
const plan=await (await fetch('./layout.json')).json()
const lab=!['classic','room'].includes(new URLSearchParams(location.search).get('mode'))
if(lab){plan.lab=true;plan.blocks=[...rails];plan.cars=[];ramp.height=0}
let s=initial(),p=s.players[0],local=0
const canvas=$('world'),renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.15,lab?260:170)
scene.background=new T.Color(0x9cd4e9)
scene.fog=new T.Fog(0xa7d6e7,lab?65:48,lab?187:116)
const sun=new T.DirectionalLight(0xffe3be,2.05)
sun.position.set(-26,42,18)
scene.add(new T.HemisphereLight(0xfff7e1,0xc0e4f5,1.85),sun)
function resize(){
 renderer.setPixelRatio(Math.min(1.55,devicePixelRatio))
 renderer.setSize(innerWidth,innerHeight,false)
 canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px'
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
const cube=new T.BoxGeometry(),materials=new Map()
function box(parent,color,x,y,z,w,h,d){
 if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}))
 const o=new T.Mesh(cube,materials.get(color))
 o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o)
 return o
}
function batch(g){
 const groups=new Map()
 for(const o of g.children){
  if(!groups.has(o.material))groups.set(o.material,[])
  o.updateMatrix();groups.get(o.material).push(o.matrix)
 }
 g.clear()
 for(const [m,matrices] of groups){
  const mesh=new T.InstancedMesh(cube,m,matrices.length)
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
  g.add(mesh)
 }
}
box(scene,0x3089ab,0,-1.14,0,lab?width+180:200,.4,lab?depth+180:200)
const input={f:0,r:0,angle:0,bot:-1,action:'',brake:false}
const keys=new Set()
let jumpPointer=null,sx=0,sy=0,boost=false,brake=false,stick,sprint=false
const view=controller(canvas,cam,plan,(x,y)=>{
 const ray=new T.Raycaster()
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
 if(p.room)return desks.tap(ray)
 const hit=ray.intersectObjects(bots.filter(g=>g.visible),true)[0]
 if(!hit)return false
 input.bot=bots.indexOf(hit.object.parent);input.action='guide';return true
},reply)
function setSprint(active){
 sprint=active;$('sprint').setAttribute('aria-pressed',String(active))
}
$('sprint').onclick=()=>setSprint(!sprint)
$('shoulder').onclick=view.swap

function stop(){
 jumpPointer=null;view.cancel();setSprint(false)
 keys.clear();sx=sy=0;stick=null;brake=boost=false
 $('stick').firstElementChild.style.transform=''
 input.action=''
}
const lesson=harborCourse(plan,scene,box,batch,message=>{
 if(lab&&message?.type==='lab')return link.send(message)
 link.send({type:'action',action:'reset'});input.angle=0;view.center(0)
},stop)
const registry=registryPanel(m=>link.send(m),stop)
function group(){
 const g=new T.Group();scene.add(g);return g
}
const ink=0x152d41,cream=0xffebc9
function nameplate(g,name,y){
 const c=document.createElement('canvas');c.width=256;c.height=80
 const ctx=c.getContext('2d')
 ctx.fillStyle='#102b39';ctx.beginPath();ctx.roundRect(0,0,256,80,40);ctx.fill()
 ctx.fillStyle='#8cecd1';ctx.font='bold 48px system-ui';ctx.textAlign='center';ctx.fillText(name,128,57)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 const tag=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true}))
 tag.position.y=y;tag.scale.set(1.8,.56,1);g.add(tag)
}
function shadow(g,w,d){
 const o=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x102532,opacity:.22,transparent:true,depthWrite:false}))
 o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);o.position.y=.04;g.add(o);return o
}
const hero=group()
const drawPeople=figures(scene)
const hands=gripView(scene,box,batch,m=>link.send(m),canvas,cam)
const jobs=workstations(scene,box,batch,m=>link.send(m))
shadow(hero,.52,.41)
const updateSite=buildSite(plan,group,box,batch)
const bots=[0x19bcb3,0xff9e2d].map((color,i)=>{
 const g=group()
 const limbs=[]
 box(g,color,0,.7,0,.68,.72,.5)
 box(g,cream,0,1.4,0,1,.64,.71)
 box(g,ink,0,1.4,-.36,.89,.47,.05)
 for(const k of [-1,1]){
  box(g,0x70ffff,k*.2,1.4,-.4,.13,.2,.05)
  const foot=box(g,ink,k*.24,.25,0,.22,.46,.46)
  const arm=box(g,color,k*.47,.82,0,.21,.49,.34)
  limbs.push({foot,arm,k})
 }
 nameplate(g,i?'Bolt':'Pip',2.18)
 const shade=shadow(g,.61,.4)
 g.userData.animate=(b,now,working)=>{
  const lift=b.traverse?Math.sin(Math.PI*b.traverse.t):b.air?.72:0
  const stride=b.walking&&!b.fall?Math.sin(now*.014)*.55:0
  shade.visible=!b.fall
  shade.position.y=.04+floorAt(plan,b.x,b.z,b.y||0)-(b.y||0)
  for(const {foot,arm,k} of limbs){
   arm.rotation.x=working?1.05+k*.64*Math.sin(now*.011):lift*(b.traverse?.kind==='climb'?2.55:1.28)+k*stride
   arm.position.y=1.06-.24*Math.cos(arm.rotation.x)
   arm.position.z=-.24*Math.sin(arm.rotation.x)
   foot.rotation.x=-k*stride-.82*lift
   foot.position.z=-.2*Math.sin(foot.rotation.x)
   foot.position.y=.45-.2*Math.cos(foot.rotation.x)
  }
 }
 return g
})
const crate=group()
box(crate,0x9b512d,0,.44,0,.85,.84,.85)
for(const x of [-.25,.25])box(crate,0xffb54e,x,.44,0,.11,.87,.9)
const makeCar=await models([],group,shadow,true),cars=[]
const desks=lab?deskPanel(plan,scene,box,batch,m=>link.send(m),stop,registry,lesson):null
if(lab)coastline(scene,box,batch)
const guide=lab?firstOrder(m=>link.send(m),view,canvas):null
function canDrop(){return p.traverse?.kind==='climb'&&p.traverse.t<=.32}
function action(){
 if(p.room){desks.use();return}
 if(desks?.near()){desks.show();return}
 if(desks?.use()||jobs.use())return
 if(canDrop()){input.action='letGo';return}
 if(p.ride>=0){link.send({type:'order',text:'Cancel my ride'});return}
 input.action=$('use').textContent==='Follow'?'guide':$('use').textContent==='Drive'?'enter':'use'
 input.bot=-1
}
$('use').onpointerdown=e=>{
 // Secondary touches may never synthesize a click while Jump is held.
 if(canDrop()){e.preventDefault();input.action='letGo'}
}
$('use').onclick=action
$('jump').onpointerdown=e=>{
 if(jumpPointer!==null)return
 jumpPointer=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)
 input.action='jump'
}
$('jump').onlostpointercapture=e=>{if(e.pointerId===jumpPointer)jumpPointer=null}
$('inspect').onclick=()=>{$('stats').hidden=!$('stats').hidden}
const orders=$('orders'),field=$('ask').querySelector('input')
let toastTimer
function execute(line){
 $('review').hidden=true
 orders.close()
 stop()
 link.send({type:'order',text:line})
}
function reply(result){
 if(lab&&result?.resetLab){location.reload();return}
 if(desks?.dialog.open&&typeof result==="string")desks.status(result)
 if(result==='registry'){registry.show();return}
 if(result?.property){jobs.feedback(result.property);registry.message(result.property);if((p.room||!jobs.active())&&!registry.dialog.open)reply(result.property);return}
 if(result?.question){
  stop()
  const review=$('review')
  review.replaceChildren();review.hidden=false
  const heading=document.createElement('strong')
  heading.textContent=result.question;review.append(heading)
  if(result.steps){
   const ol=document.createElement('ol')
   for(const step of result.steps){
    const li=document.createElement('li');li.textContent=step;ol.append(li)
   }
   review.append(ol)
  }
  for(const [i,label] of result.options.entries()){
   const button=document.createElement('button')
   button.textContent=label
   button.onclick=()=>execute(result.token?(i?'cancel plan':'confirm plan '+result.token):label)
   review.append(button)
  }
  if(!orders.open)orders.showModal()
  review.querySelector('button')?.focus()
  return
 }
 if(result==='map'||result==='economy'){lesson.show(result==='economy');return}
 if(['wire','solid','stats','hide'].includes(result)){
  if(result!=='solid')$('stats').hidden=result==='hide'
  if(result==='wire'||result==='solid')$('wire').checked=result==='wire'
  return
 }
 $('notice').textContent=result
 $('notice').hidden=false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('notice').hidden=true,3500)
}
function examples(){
 const query=$('search').value.trim().toLowerCase()
 const list=$('examples')
 list.replaceChildren()
 let previous=''
 const tests=lab?[{group:'Sandbox',title:'Spawn and arrange',detail:'Use Stations or try these commands.',lines:['Pip, spawn a van','Bolt, spawn 4 walkers','Form a wedge','Form a ring','Form a column','Form a line']},{group:'Sandbox',title:'Evermoot buildings',detail:'30 furnished building plots. Visit from Stations → Evermoot.',lines:['Pip, build a bakery','Bolt, build a hospital','Pip, build a library','Bolt, build a blacksmith']}]:[]
 for(const row of [...tests,...rows]){
  if(![row.title,row.group,row.detail,...row.lines].join(' ').toLowerCase().includes(query))continue
  if(previous!==row.group){
   previous=row.group
   const heading=document.createElement('h3');heading.textContent=previous;list.append(heading)
  }
  const item=document.createElement('details')
  const title=document.createElement('summary'),desc=document.createElement('p')
  title.textContent=row.title;desc.textContent=row.detail
  item.append(title,desc);item.open=!!query
  for(const phrase of row.lines){
   const button=document.createElement('button')
   button.textContent=phrase;button.onclick=()=>execute(phrase)
   item.append(button)
  }
  list.append(item)
 }
 if(!previous)list.textContent='Try “car”, “crate” or “follow”.'
 list.scrollTop=0
}
$('commands').onclick=()=>{stop();$('review').hidden=true;field.value='';$('search').value='';examples();orders.showModal()}
$('dismiss').onclick=()=>orders.close()
field.oninput=()=>{$('review').hidden=true}
$('search').oninput=examples
$('ask').onsubmit=e=>{e.preventDefault();execute(field.value)}
onkeydown=e=>{
 if(desks?.dialog.open||registry.dialog.open||orders.open||$('quayMap').open||e.repeat)return
 if(!p.room&&['KeyE','Space'].includes(e.code)&&(jobs.use()||e.code==='KeyE'&&jobs.request())){e.preventDefault();return}
 if(p.room&&['KeyE','Space'].includes(e.code)){e.preventDefault();desks.use();return}
 if(p.room&&e.code==='KeyR'){registry.show();return}
 if(desks&&e.code==='KeyL'){desks.show();return}
 if(desks&&e.code==='KeyE'&&desks.near()){desks.show();return}
 if(hands.key(e.code)){e.preventDefault();return}
 if(e.code==='Tab'&&!e.shiftKey){e.preventDefault();view.lock();return}
 if(e.code==='KeyK'){view.swap();return}
 if(e.code==='Home'){e.preventDefault();view.center(p.a);return}
 if(e.code==='Escape'&&view.locked()){view.cancel();return}
 if(e.code==='KeyC'&&canDrop()){input.action='letGo';return}
 if(e.code==='KeyC'){$('commands').click();return}
 if(e.code==='F2'){$('inspect').click();return}
 if(e.code==='Space'){
  e.preventDefault()
  if(p.car<0&&p.ride<0&&!p.fall&&!p.traverse)input.action='jump'
 }
 keys.add(e.code)
 if(e.code==='KeyE'){if(!desks?.use()&&!jobs.use()){if(p.ride>=0)action();else input.action='use'}}
 if(e.code==='KeyQ'){input.action='guide';input.bot=-1}
}
onkeyup=e=>keys.delete(e.code)
onblur=stop
const pad=$('stick')
function move(e){
 if(e.pointerId!==stick)return
 const rect=pad.getBoundingClientRect()
 const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
 const d=Math.hypot(x,y),gain=Math.max(0,Math.min(1,(d-7)/34))/Math.max(1,d)
 sx=x*gain;sy=-y*gain
 pad.firstElementChild.style.transform='translate('+sx*36+'px,'+(-sy*36)+'px)'
}
pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);move(e)}
pad.onpointermove=move
pad.onlostpointercapture=e=>{if(stick===e.pointerId){stick=null;sx=sy=0;pad.firstElementChild.style.transform=''}}
$('boost').onpointerdown=e=>{boost=true;e.target.setPointerCapture(e.pointerId)}
$('boost').onlostpointercapture=()=>boost=false
$('brake').onpointerdown=e=>{brake=true;e.target.setPointerCapture(e.pointerId)}
$('brake').onlostpointercapture=()=>brake=false
const wire=new T.MeshBasicMaterial({wireframe:true,color:0x63e4d5})
const night=new T.Color(0x081b29),sky=scene.background
let prev=performance.now(),sample=prev,frames=0,angle=0
function place(model,data){
 model.position.set(data.x,data.y??ground(data.x,data.z),data.z);model.rotation.y=-data.a
 if(data.y!=null&&data.car!=null)model.children[0].position.y=.04+floorAt(plan,data.x,data.z,data.y)-data.y
}
const guests=new Map(),rendered=[]
let lastSnapshot=0
const link=session(plan,(world,i)=>{
 if(!lastSnapshot)$('notice').hidden=true
 const first=!lastSnapshot||world.players[i].visitSeq!==p?.visitSeq
 registry.update(world)
 updateSite(world.work,i,(token,allow)=>link.send({type:"workAccess",token,allow}))
 s=world;local=i;p=s.players[i];desks?.update(s,p);guide?.update(s,p);lastSnapshot=performance.now()
 if(first){
  view.center(p.room?p.room.a+.63:p.a)
 }
},reply,stop)
function frame(now){
 if(!link.ready){requestAnimationFrame(frame);return}
 const dt=Math.min(.1,(now-prev)/1000);prev=now
 const paused=desks?.dialog.open||registry.dialog.open||$('quayMap').open||orders.open
 const key=k=>Number(keys.has(k))
 input.f=Math.max(-1,Math.min(1,sy+key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')))
 input.r=Math.max(-1,Math.min(1,sx+key('KeyD')-key('KeyA')+key('ArrowRight')-key('ArrowLeft')))
 input.hold=!paused&&!jobs.active()&&(jumpPointer!==null||keys.has('Space'))
 input.brake=paused||brake||keys.has('Space')
 input.boost=keys.has('ShiftLeft')||keys.has('ShiftRight')||(p.car>=0?boost:sprint)
 input.drift=keys.has('KeyX')
 if(paused)input.f=input.r=0
 jobs.update(s,p,input,paused,angle,view)
 hands.update(s,p,local,paused,jobs.active()||!!p.room)
 const passenger=p.ride>=0,seat=passenger?p.ride:p.car,car=s.cars[seat],driving=!!car
 if(car&&sprint)setSprint(false)
 // Smooth large changes in body facing and bridge the gap between snapshots.
 // The displayed positions are never sent back to the simulation.
 const lead=Math.min(link.shared?.034:.017,Math.max(0,now-lastSnapshot)/1000)
 s.players.forEach((player,i)=>{
  if(!player){rendered[i]=null;return}
  const old=rendered[i]
  const pose=rendered[i]={...player}
  if(player.car>=0||player.ride>=0||player.fall)return
  if(player.traverse)return
  if(player.walking){
   pose.x+=(player.vx||0)*lead;pose.z+=(player.vz||0)*lead
  }
  if(old&&!old.fall&&old.car<0&&old.ride<0){
   const facing=player.grip?player.a+Math.atan2(player.grip.side,player.grip.depth):player.a
   const gap=facing-old.a
   pose.a=old.a+Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-dt*24))
  }
 })
 rendered.length=s.players.length
 place(hero,rendered[local]);hero.visible=!driving
 for(const [i,g] of guests)if(!s.players[i]){scene.remove(g);guests.delete(i)}
 s.players.forEach((other,i)=>{
  if(!other||i===local)return
  if(!guests.has(i)){
   const g=hero.clone();nameplate(g,'P'+(i+1),2.7);scene.add(g);guests.set(i,g)
  }
  const g=guests.get(i);g.visible=other.car<0&&other.ride<0;place(g,other)
 })
 bots.forEach((g,i)=>{
  const b=s.bots[i];g.visible=!b.job?.driving&&!(b.ride>=0)
  const working=b.atWork&&!b.fall
  g.userData.animate(b,now,working)
  if(b.fall||b.traverse)robotFall(g,b)
  else{place(g,b);g.rotation.set(0,b.walking||b.air||working?-b.a:-Math.atan2(p.x-b.x,b.z-p.z),0)}
 })
 while(cars.length<s.cars.length)cars.push(makeCar(s.cars[cars.length]))
 cars.forEach((g,i)=>{
  const c=s.cars[i]
  place(g,c);g.userData.draw(c,distance(c,p),now,dt,s,i)
  if(c.driver!==-1){
   const t=Math.min(.045,Math.max(0,now-lastSnapshot)/1000)
   g.position.x+=(c.velocity?.[0]??Math.sin(c.a+c.slip)*c.v)*t
   g.position.z+=(c.velocity?.[2]??-Math.cos(c.a+c.slip)*c.v)*t
   if(c.airborne)g.position.y+=c.vy*t
  }
 })
 crate.visible=!s.crate.hidden
 crate.position.set(s.crate.x,ground(s.crate.x,s.crate.z)+(s.crate.holder>=0?2.15:0),s.crate.z)
 const focus=p.room|| (driving?cars[seat].position:hero.position)
 angle=input.angle=view.update(dt,focus,seat,s.cars,p.fall)
 guide?.preview(cam,input)
 link.controls(input,now)
 jobs.animate(rendered[local],now)
 drawPeople({players:rendered,people:s.people},now,view.close?local:-1)
 $('sprint').hidden=$('shoulder').hidden=driving
 const marker=p.marker&&target(s,plan,p,p.marker)
 lesson.update({course:p.step,work:s.work,people:s.people,marker,place:marker&&rows.find(r=>r.id===p.marker).title,vehicles:s.cars.map((c,i)=>({id:plan.cars[i]??"traffic-"+i,escort:p.convoy?.car===i,traffic:c.traffic,a:c.a,crashed:c.tipped||!!c.spin,pos:[c.x,c.z],driver:c.driver===-1&&c.reserved==null&&(!c.q||c.settled)?null:1})),props:[[0,0,s.crate.x,0,s.crate.z]]},{pos:[p.x,p.z]})
 const touch=matchMedia('(pointer:coarse)').matches
 $('brake').hidden=$('boost').hidden=!driving||passenger
 const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
 const near=s.cars.some(c=>c.driver===-1&&c.reserved==null&&(!c.q||c.settled)&&distance(p,c)<3.4)
 const boarding=s.cars.some(c=>c.board===local&&distance(p,c)<3.5)&&s.crate.holder!==local
 const move=p.traverse
 const edge=!driving&&!p.fall&&!move&&s.crate.holder!==local?ledge(s,plan,p,angle):null
 const jumpLabel=move?.hang?'Release':move?(move.kind==='vault'?'Vaulting':'Climbing'):edge?.kind==='vault'?'Vault':edge?'Climb':'Jump'
 $('jump').hidden=driving
 $('jump').disabled=!!p.fall||s.crate.holder===local
 text('jump',jumpLabel)
 const label=canDrop()?'Let go':p.fall?'Down':passenger?'End ride':boarding?'Ride':driving?(car.settled?'Right car':'Exit'):s.crate.holder===local?'Drop':near?'Drive':(p.step===0||lab&&s.crate.hidden)?'Follow':p.step===4?'Drive':'Pick up'
 $('use').disabled=canDrop()?false:p.air||move||p.fall?true:passenger?false:driving?(!car.settled&&(!!car.q||!!car.spin||Math.abs(car.v)>=2)):label==='Drive'?!near:label==='Follow'?!s.bots.some(b=>distance(p,b)<8):label==='Pick up'&&distance(p,s.crate)>=2.2
 text('use',label)
 if(p.room){$('use').disabled=true;text('use','Use');$('jump').hidden=true}
 if(desks?.spot()){$('use').disabled=false;text('use',desks.spot().verb||'Use')}
 if(desks?.near()){$('use').disabled=false;text('use','Station')}
 if(jobs.active()){
  $('use').disabled=false;text('use',jobs.verb())
 }
 const goal=marker||[null,plan.pad,[s.crate.x,s.crate.z],null,s.cars.length?[s.cars[0].x,s.cars[0].z]:null,plan.finish][p.step]
 
 $('arrow').hidden=!goal
 if(goal)$('arrow').style.transform='rotate('+(Math.atan2(goal[0]-p.x,p.z-goal[1])-angle)+'rad)'
 const prompt=move?.hang?(touch?'Release to climb · Let go to drop':'Release Space to climb · C to drop'):
  move?(move.kind==='vault'?'Vaulting':'Climbing'):edge?(touch?jumpLabel:'Space · '+jumpLabel)+(edge.kind==='climb'?' · Hold to grab':''):
  p.air?(touch?'Hold Jump toward a ledge':'Hold Space toward a ledge'):''
 const team=members(s,local),aboard=team.filter(o=>o.ride>=0).length
 const seats=driving?capacity(car.model)-(passenger?2:1):0
 const convoy=p.convoy
 const squadInfo=convoy?' · Squad '+aboard+'/'+team.length+' · '+(convoy.bot?'Bolt':'Pip')+' · '+s.cars[convoy.car].model+' · '+convoy.phase:
  driving&&team.length?' · Squad '+aboard+'/'+team.length+
  (aboard<Math.min(seats,team.length)?Math.abs(car.v)>.55?' · Stop to board':' · Boarding':aboard<team.length?' · Full':' · All aboard'):''
 text('hud',prompt?prompt:p.fall?'Knocked down · Recovering…':driving?Math.round(Math.abs(car.v)*3.6)+' km/h · '+(car.settled?'Overturned · ':car.airborne?'Airborne · ':car.tipped?'Rolling · ':car.spin?'Spinning · ':passenger?'Passenger · ':'')+car.model+' · '+Math.round(car.damage)+'% damage'+squadInfo+(touch?'':car.settled?' · E right car':passenger?' · E end ride':' · Space brake · X drift · Shift boost · E exit'):
  (team.length>1?'Squad '+team.length+' following · ':p.guide>=0?(p.guide?'Bolt':'Pip')+' following · ':team.length?'Walker following · ':'')+(touch?'Stick to move · Drag look · Pinch zoom':view.locked()?'Tab unlock · K shoulder · Shift sprint · E interact':'WASD · Space jump · Shift sprint · Tab lock · K shoulder · E interact'))
 if(jobs.active())text('hud','E or Space to work · Move to cancel walking · G to release')
 if(p.room)text('hud',touch?'Tap to move · Drag to rotate':'Click to move   /   WASD   /   E or Space to act   /   R registry')
 const lines=$('wire').checked
 scene.background=lines?night:sky
 const original=renderer.renderBufferDirect
 if(lines)renderer.renderBufferDirect=function(camera,target,geo,mat,obj,part){
  original.call(this,camera,target,geo,obj.isMesh?wire:mat,obj,part)
 }
 renderer.render(p.room?desks.render(p.room,now,view.close?local:-1,cam):scene,cam)
 renderer.renderBufferDirect=original
 frames++
 if(now-sample>500){
  const m=renderer.info.render
  $('stats').firstElementChild.textContent=Math.round(frames*1000/(now-sample))+' FPS · '+Math.round(m.triangles+m.lines/3).toLocaleString()+' tris'
  frames=0;sample=now
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
