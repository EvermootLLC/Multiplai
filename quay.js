import {materials as deposits,nearby,progress as resourceProgress} from './gather.js?v=ops11'
import {nodes} from './forest.js?v=ops11'
import {campRows} from './camp-orders.js?v=ops11'
import {syncCamp} from './camp.js?v=ops11'
import {sceneMenu} from './scene-menu.js?v=keys1'
import './surface-style.js?v=haul2'
import {campView} from './camp-view.js?v=freight1'
import {fieldRows} from './field-language.js?v=ops11'
import {teamSummary} from './team-orders.js?v=ops11'
import {phraseControls} from './phrase-book.js?v=ops11'
import {battleScore,battleFrame} from './battle-score.js?v=ops11'
import {battleView} from './field-view.js?v=ops11'
import {rosterView} from './roster-view.js?v=ops11'
import {fieldPanel} from './field-panel.js?v=ops11'
import {cityView} from './city-view.js?v=ops11'
import {townHud} from './town-hud.js?v=ops11'
import {quayFeel} from './quay-feel.js?v=ops11'
import {transportView} from './transport-view.js?v=orders1'
import {almanac} from './town-clock.js?v=roster1'
import {landscape} from './highlands.js?v=high1'
import {setTown} from './terrain.js?v=high1'
import {film} from './film.js?v=feel4'
import {panorama,lighting,key as sunlight} from './daylight.js?v=ridge1'
import {stopPanel} from './stop-panel.js?v=roster1'
import {progress} from './itinerary.js?v=wait1'
import {taxiView} from './taxi-view.js?v=ops11'
import {flightDeck} from './flight-deck.js?v=ops11'
import {shell,prefs} from './quay-shell.js?v=ops11'
import {guides} from './quay-art.js?v=ops11'
import {counters} from './sandbox.js?v=ops11'
import {rails,width,depth} from './land.js?v=plots1'
import {firstOrder,coastline} from './quay-life.js?v=ops11'
import {gripView} from './grip-view.js?v=ops11'
import {workstations} from './workstations.js?v=ops11'
import {registryPanel} from './registry-panel.js?v=ops11'
import * as T from './three.module.min.js'
import {harborCourse} from './harbor-course.js?v=ops11'
import {initial,distance} from './sim.js?v=ops11'
import {deskPanel} from './desk-panel.js?v=ops11'
import {ground,ramp} from './chassis.js?v=ops10'
import {models} from './fleet.js?v=ops10'
import {session} from './session.js?v=ops11'
import {target,rows} from './commands.js?v=ops11'

import {figures,robotFall} from './figures.js?v=ops11'
import {controller} from './controller.js?v=ops11'
import {ledge,floorAt} from './traversal.js?v=ops10'
import {closestEntry} from './vehicle-access.js?v=ops11'
import {capacity,members} from './squad.js?v=ops11'
import {buildSite} from './build-site.js?v=ops11'
const $=id=>document.getElementById(id)
const plan=await (await fetch('./layout.json')).json()
const lab=!['classic','room'].includes(new URLSearchParams(location.search).get('mode'))
const region=lab&&new URLSearchParams(location.search).get('sandbox')
let sandbox=null
if(region){
 const module=await import('./free-view.js?v=ops11')
 sandbox=module.freeView(region,plan)
}
const fieldLand=lab?landscape():null
setTown(fieldLand)
// The version belongs to the shipped entry module. Bookmarks and query strings
// on play.html must never choose or reset a world.
if(lab)plan.worldRelease=new URL(import.meta.url).searchParams.get('v')||'local'
if(lab){plan.lab=true;plan.freeLand=true;plan.blocks=[...rails,...(sandbox?.blocks||[])];plan.cars=[];ramp.height=0}
let s=initial(),p=s.players[0],local=0
const canvas=$('world'),renderer=new T.WebGLRenderer({canvas,antialias:false})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.15,lab?260:170)
scene.userData.scenario=plan.scenario
scene.background=new T.Color(0x9cd4e9)
scene.fog=new T.Fog(0xa7d6e7,lab?80:48,lab?193:116)
const sun=new T.DirectionalLight(0xffdaa0,5.85)
sun.position.set(-26,42,18)
if(lab){
 scene.add(sun.target)
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:100})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.045;sun.shadow.bias=-.00055
}
scene.add(new T.HemisphereLight(0xfff7e1,0xc0e4f5,1.85),sun)
function resize(){
 const ratio=!lab?1.55:prefs.quality==='high'?1.35:prefs.quality==='low'?.78:prefs.quality==='fast'?.94:matchMedia('(pointer:coarse)').matches?1:1.12
 const budget=prefs.quality==='high'?1850000:prefs.quality==='low'?750000:prefs.quality==='fast'?950000:1150000
 renderer.setPixelRatio(Math.min(ratio,devicePixelRatio,Math.sqrt(budget/Math.max(1,canvas.clientWidth*canvas.clientHeight))))
 const mode=prefs.shadows==='auto'?(prefs.quality==='high'?'soft':'light'):prefs.shadows
 const shadows=lab&&prefs.quality!=='low'&&mode!=='off'
 const type=mode==='soft'?T.PCFSoftShadowMap:T.BasicShadowMap
 const size=mode==='soft'?1024:512
 if(renderer.shadowMap.enabled!==shadows||renderer.shadowMap.type!==type){
  if(sun.shadow.map){
   sun.shadow.map.dispose()
   sun.shadow.map=null
  }
  sun.shadow.mapSize.set(size,size)
  sun.shadow.needsUpdate=true
  renderer.shadowMap.type=type
  renderer.shadowMap.enabled=sun.castShadow=shadows
  scene.traverse(o=>{if(o.material)for(const m of [].concat(o.material))m.needsUpdate=true})
 }
 // Size the drawing buffer from the CSS viewport. Its high-DPI intrinsic
 // width must never enlarge the mobile layout or push the HUD off screen.
 const w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setSize(w,h,false)
 cam.aspect=w/h;cam.updateProjectionMatrix()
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
box(scene,0x3089ab,0,-1.14,0,lab?width+180:200,.4,lab?depth+180:200).userData.sea=true
const input={f:0,r:0,angle:0,bot:-1,action:'',brake:false}
const keys=new Set()
const cockpit=lab?flightDeck(m=>link.send(m),stop):null
let jumpPointer=null,sx=0,sy=0,boost=false,brake=false,stick,sprint=false
const view=controller(canvas,cam,plan,(x,y,mouse)=>{
 const ray=new T.Raycaster()
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
 if(p.room)return desks.tap(ray)
 const hit=ray.intersectObjects(bots.filter(g=>g.visible),true)[0]
 if(!hit){
  if(!lab||desks.pick(ray))return lab
  if(!link.ready||p.car>=0||p.ride>=0||p.fall||p.transit||p.onFinch||p.air||p.traverse||jobs.active()||document.querySelector('dialog[open]'))return false
  const groundHit=ray.intersectObjects(scene.children.filter(m=>m.userData.terrain),false)[0]
  // Use the live instance mapping after culling for roads and lots.
  const resource=s.camp&&ray.intersectObjects(scene.children.filter(m=>m.userData.wild),false).find(h=>{
   const id=h.object.userData.resources[h.instanceId]
   return id!=null&&h.distance<(groundHit?.distance??Infinity)&&h.distance>3.6
  })
  if(!resource&&(!mouse||!groundHit))return false
  const point=(resource||groundHit).point
  // Do not target invisible ground behind an exterior or a parked car.
  const bounds=new T.Box3(),v=new T.Vector3()
  const nearer=(x,z,w,d,y,h)=>{
   bounds.min.set(x-w/2,y,z-d/2);bounds.max.set(x+w/2,y+h,z+d/2)
   return ray.ray.intersectBox(bounds,v)&&v.distanceToSquared(cam.position)<point.distanceToSquared(cam.position)
  }
  for(const site of s.sites||[]){
   const b=site.placement?.exterior
   if(b&&nearer(b.x,b.z,b.w,b.d,ground(b.x,b.z),b.h))return false
  }
  if(s.cars.some(c=>nearer(c.x,c.z,3,3,c.y,2*c.pivot)))return false
  if(resource){
   link.send({type:'lab',op:'camp',action:'harvest',id:resource.object.userData.resources[resource.instanceId]})
   return true
  }
  link.send({type:'lab',op:'walkTo',x:point.x,z:point.z})
  return true
 }
 const index=bots.indexOf(hit.object.parent)
 if(lab){openCommands(index);return true}
 input.bot=index;input.action='guide';return true
},reply,lab?(x,y)=>{if(link.ready&&!builder.panel.open)actions.open(x,y)}:null)
function setSprint(active){
 sprint=active;$('sprint').setAttribute('aria-pressed',String(active))
}
$('sprint').onclick=()=>setSprint(!sprint)
$('shoulder').onclick=view.swap

function stop(){
 if(p?.walkTarget)link.send({type:'controls',brake:true})
 jumpPointer=null;view.cancel();setSprint(false)
 cockpit?.clear();keys.clear();sx=sy=0;stick=null;brake=boost=false
 $('stick').firstElementChild.style.transform=''
 input.action=''
}
const lesson=harborCourse(plan,scene,box,batch,message=>{
 if(lab&&(message?.type==='lab'||message?.type==='order'))return link.send(message)
 link.send({type:'action',action:'reset'});input.angle=0;view.center(0)
},stop)
const stopHUD=lab?stopPanel(m=>link.send(m),stop):null
const airRide=lab?taxiView(plan,scene,m=>link.send(m),lesson,stop,nameplate):null
const registry=registryPanel(m=>link.send(m),stop)
function group(){
 const g=new T.Group();scene.add(g);return g
}
const ink=0x152d41,cream=0xffebc9
import {icon as hudIcon} from './quay-icons.js?v=hud7'
function nameplate(g,name,y){
 const c=document.createElement('canvas');c.width=256;c.height=80
 const ctx=c.getContext('2d')
 ctx.font='800 51px system-ui';ctx.textAlign='center';ctx.lineJoin='round'
 ctx.shadowColor='#111a20';ctx.shadowBlur=9;ctx.shadowOffsetY=4
 ctx.strokeStyle='#162529ed';ctx.lineWidth=10;ctx.strokeText(name,128,57)
 ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=name==='Bolt'?'#ffda8b':'#a1ffdf';ctx.fillText(name,128,57)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 const tag=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true}))
 tag.position.y=y;tag.scale.set(1.26,.395,1);g.userData.label=tag;g.add(tag)
}
function shadow(g,w,d){
 const o=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x102532,opacity:.16,transparent:true,depthWrite:false}))
 o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);o.position.y=.04;g.add(o);return o
}
const hero=group()
const drawPeople=figures(scene,cam)
const hands=gripView(scene,box,batch,m=>link.send(m),canvas,cam)
const jobs=workstations(scene,box,batch,m=>link.send(m))
shadow(hero,.52,.41)
const updateSite=buildSite(plan,group,box,batch)
const bots=guides(group,shadow,lab?()=>{}:nameplate,plan)
const crate=group()
box(crate,0x9b512d,0,.44,0,.85,.84,.85)
for(const x of [-.25,.25])box(crate,0xffb54e,x,.44,0,.11,.87,.9)
import {livery} from './livery.js?v=ops11'
function stable(c){
 const g=group(),wagon=c.model==='Wagon',move=livery(g,wagon,false,false)
 const rider=new T.Group();g.add(rider)
 rider.position.set(0,wagon?1.22:1.62,wagon?-.88:.08)
 function piece(color,x,y,z,w,h,d){
  const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
  part.position.set(x,y,z);rider.add(part)
 }
 piece(0x35546e,0,.28,0,.46,.58,.32)
 piece(0xd39361,0,.7,0,.32,.33,.32)
 piece(0x5e3520,0,.87,0,.59,.045,.59)
 piece(0x5e3520,0,.97,0,.36,.16,.36)
 for(const n of [-1,1]){
  piece(0x282738,n*(wagon?.17:.37),-.21,-.14,.16,.56,.24)
  piece(0x35546e,n*.27,.36,-.21,.13,.15,.52)
 }
 let rot=0
 g.userData.draw=(c,d,now,dt)=>{
  rider.visible=c.driver!==-1
  rot+=c.v*dt/.36;move(rot,c.v,0,false)
  if(c.q)g.quaternion.fromArray(c.q)
  else g.rotation.set(c.pitch||0,-c.a,c.roll||0,'YXZ')
 }
 return g
}
const makeCar=plan.scenario==='western'?stable:await models([],group,shadow,true),cars=[],spares=new Map()
function recycleCar(g){
 g.visible=false
 const key=g.userData.type
 if(!spares.has(key))spares.set(key,[])
 spares.get(key).push(g)
}
const desks=lab?deskPanel(plan,scene,box,batch,m=>link.send(m),stop,registry,lesson):null
if(lab&&!sandbox)coastline(scene)
const obstructionRing=new T.Mesh(new T.RingGeometry(1.08,1.28,40),new T.MeshBasicMaterial({color:0xff962a,depthTest:false,depthWrite:false,transparent:true,opacity:.92,side:T.DoubleSide}))
obstructionRing.rotation.x=-Math.PI/2;obstructionRing.renderOrder=100;obstructionRing.visible=false
if(lab)scene.add(obstructionRing)
const walkRing=new T.Mesh(new T.RingGeometry(.31,.42,40),new T.MeshBasicMaterial({color:0x6affea,side:T.DoubleSide,depthWrite:false}))
function destinationPin(){
 const tile=document.createElement('canvas');tile.width=96;tile.height=72
 const pen=tile.getContext('2d')
 pen.lineJoin=pen.lineCap='round'
 pen.beginPath();pen.moveTo(14,17);pen.lineTo(48,51);pen.lineTo(82,17)
 pen.strokeStyle='#123033';pen.lineWidth=26;pen.stroke()
 pen.strokeStyle='#75ffe0';pen.lineWidth=14;pen.stroke()
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace
 return new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}))
}
const walkPin=lab?destinationPin():null
if(lab){walkRing.visible=walkPin.visible=false;scene.add(walkRing,walkPin)}
const walkNormal=new T.Vector3(),walkAxis=new T.Vector3(0,0,1)
function showWalkTarget(target,time){
 if(!walkPin)return
 walkPin.visible=walkRing.visible=!!target
 if(!target)return
 const {x,z}=target
 walkRing.position.set(x,ground(x,z)+.055,z)
 walkNormal.set(ground(x-.3,z)-ground(x+.3,z),.6,ground(x,z-.3)-ground(x,z+.3)).normalize()
 walkRing.quaternion.setFromUnitVectors(walkAxis,walkNormal)
 const pulse=feel.reduced?0:Math.sin(time*.008),scale=Math.max(1,cam.position.distanceTo(walkRing.position)/13)
 walkRing.scale.setScalar(1+.12*pulse)
 walkPin.position.set(x,walkRing.position.y+scale*(.58+.07*pulse),z)
 walkPin.scale.set(.78*scale,.585*scale,1)
}
const builder=lab?cityView({scene,stop,send:m=>link.send(m),state:()=>({s,p}),desks,reply}):null
const guide=lab?firstOrder(m=>link.send(m),view,canvas,builder,desks):null
const ui=lab?shell({plan,stop,resize,send:m=>link.send(m),registry,view}):null
const feel=quayFeel(T,{scene,cam,renderer,stop},lab)
function textJump(label){
 const elem=$('jump')
 if(elem.ariaLabel!==label){elem.ariaLabel=label;elem.querySelector('span').textContent=label}
}
function canDrop(){return p.traverse?.kind==='climb'&&p.traverse.t<=.32}
let resourceTarget
function gather(){
 if(!resourceTarget)return false
 link.send({type:'lab',op:'camp',action:p.harvest?'stopHarvest':'harvest',id:resourceTarget.id})
 return true
}
function action(){
 if(airRide?.board())return
 if(p.room){desks.use();return}
 if(p.ride<0&&s.cars.some(c=>c.board===local&&distance(p,c)<3.5)){input.action='use';return}
 if(p.ride>=0&&s.cars[p.ride]?.freighter){link.send({type:'order',text:'Exit vehicle'});return}
 if(desks?.near()){desks.show();return}
 if(desks?.use()||jobs.use()||jobs.request())return
 if(gather())return
 if(canDrop()){input.action='letGo';return}
 if(p.ride>=0){link.send({type:'order',text:p.freeSeat?'Exit vehicle':p.gps?.hold?'Get out':'Cancel my ride'});return}
 const recruit=$('use').textContent==='Follow'||recruitGuide>=0
 if(lab&&recruit&&recruitGuide!==followTarget())return
 input.action=recruit?'guide':$('use').dataset.intent==='drive'?'enter':'use'
 input.bot=recruit?recruitGuide:-1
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
const fieldUI=lab?fieldPanel(()=>({s,p}),execute,stop,m=>link.send(m),orders):null
const drawScore=lab?battleScore(execute):null
const drawField=lab?battleView(scene,cam):null
const drawNames=lab?rosterView(cam,plan,name=>{
 const single=p.teams&&['Pip','Bolt'].includes(name)
 fieldUI.open('Roles',single?name+' alone':name)
}):null
const actions=lab?sceneMenu({scene,cam,state:()=>({s,p}),stop,send:m=>link.send(m),orders:openCommands,command:execute,
 build:()=>builder.open(),market:kind=>registry.show(kind),crew:()=>hud.crew(),roles:name=>fieldUI.open('Roles',name),use:action}):null
const drawCamp=lab?campView(scene):null
let campVersion=-1
let toastTimer
function execute(line,interpreted=false){
 line=line.trim()
 if(!line||/^(pip|bolt),?$/i.test(line)){field.focus();return}
 if(!/^(confirm|cancel) plan/.test(line))recent[0]=line
 $('review').hidden=true
 orders.close()
 stop()
 link.send({type:'order',text:line,...interpreted&&{interpreted:true}})
}
function reply(result){
 if(builder?.panel.open&&typeof result==='string')return builder.say(result,/^Draw/.test(result))
 if(result?.cityEdit){builder?.ack(result);return}
 if(result==='openGrowth'&&hud){orders.close();hud.growth();return}
 if(result==='openMaterials'){orders.close();registry.show('industry');return}
 if(result==='openCampCrew'&&hud){orders.close();hud.crew();return}
 if(result==='openCompanions'&&hud){orders.close();hud.companions();return}
 feel.reply(result)
 town?.reply(result)
 if(lab&&result==='Press E or tap Enter at the door.'){
  clearTimeout(toastTimer);$('notice').hidden=true;return
 }
 if(lab&&result?.resetLab){location.reload();return}
 if(desks?.dialog.open&&typeof result==="string")desks.status(result)
 if(result==='registry'){registry.show();return}
 if(result?.property){jobs.feedback(result.property);registry.message(result.property);if((p.room||!jobs.active())&&!registry.dialog.open)reply(result.property);return}
 if(result?.question){
  $('phrases').open=false;orders.scrollTop=0
  quick.hidden=true
  stop()
  const review=$('review')
  review.replaceChildren();review.hidden=false
  const heading=document.createElement('strong')
  heading.textContent=result.question;review.append(heading)
  let remember
  if(result.localMatch){
   field.value=result.original
   phrases?.preview()
   const description=document.createElement('p')
   description.textContent='Closest local match'+(result.options.length>1?'es':'')+' for “'+result.original+'”. Nothing has run yet.'
   review.append(description)
   const toggle=document.createElement('label')
   remember=document.createElement('input')
   remember.type='checkbox';remember.checked=true;remember.id='rememberMatch'
   toggle.append(remember,'Remember and run this wording next time')
   review.append(toggle)
  }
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
   button.onclick=()=>{
    if(remember?.checked)result.remember(label)
    execute(result.token?(i?'cancel plan':'confirm plan '+result.token):label,!!result.localMatch)
   }
   review.append(button)
  }
  if(!orders.open)orders.showModal()
  if(result.localMatch){
   const edit=document.createElement('button')
   edit.textContent='Edit request'
   edit.onclick=()=>{openCommands();field.value=result.original;field.focus()}
   review.append(edit)
   edit.focus()
  }else review.querySelector('button')?.focus()
  return
 }
 if(result==='map'||result==='economy'){lesson.show(result==='economy');return}
 if(['wire','solid','stats','hide'].includes(result)){
  if(result!=='solid')$('stats').hidden=result==='hide'
  if(result==='wire'||result==='solid')$('wire').checked=result==='wire'
  return
 }
 const gpsError=document.querySelector('#quayMap[open] #gpsError')
 if(gpsError&&/^(Choose stops|This route already|Choose a point|Route advanced|Select an upcoming|Choose a valid position)/.test(result)){
  gpsError.textContent=result;gpsError.hidden=false;return
 }
 $('notice').textContent=result
 $('notice').hidden=false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('notice').hidden=true,/Move to stop\.$/.test(result)?1200:3500)
}
function examples(){
 const query=$('search').value.trim().toLowerCase()
 const list=$('examples')
 list.replaceChildren()
 let previous=''
 const tests=lab?[...campRows,...fieldRows,{group:'Sandbox',title:'Companions',detail:'Ask for a live report or review a proposal. Teamwork lets a free guide join a nearby build.',lines:['Pip, what does our town need?','Bolt, what should we build next?','Open companions']},{group:'Sandbox',title:'Multi-stop GPS',detail:'Tap several map destinations in order. Board once. Get out at stops or say “continue route”. Everyone gets out at the last stop.',lines:['Pip, drive my squad along my route','Bolt, fly us to every waypoint','Get out','Drop off Mira','Pick up Mira','Continue route','Next stop','End route']},{group:'Sandbox',title:'GPS navigation',detail:'Tap the town map to pin a destination. Press E or tap Ride when your car arrives. Board a helicopter after it lands.',lines:['Open GPS','Pip, drive me to my waypoint','Bolt, take me there','Bolt, fly me to my map pin','Pip, fly me there','Clear waypoint']},{group:'Sandbox',title:'Helicopter rides',detail:'Call outdoors. Board after landing. Name a lot or use the destination map.',lines:['Pip and Bolt, pick up my squad and fly us to the plaza','Fly my whole squad to my waypoint','Pip, pick me up in a helicopter','Bolt, get a helicopter and fly me to the nearest hospital','Pip, fly me to my waypoint','Bolt, fly me to the plaza','Cancel flight']},{group:'Sandbox',title:'Spawn and arrange',detail:'Open Build or try these commands.',lines:['Pip, spawn a van','Bolt, spawn 4 walkers','Form a wedge','Form a ring','Form a column','Form a line']},{group:'Sandbox',title:'Evermoot buildings',detail:'Draw plots in City builder or let a guide find room.',lines:['Pip, build a bakery','Bolt, build a hospital','Pip, build a library','Bolt, build a blacksmith']}]:[]
 for(const row of [...tests,...rows]){
  if(lab&&['delivery','rescue','pad','finish','north','parking'].includes(row.id))continue
  if(lab&&['cafe','workshop'].includes(row.id)&&!target(s,plan,p,row.id))continue
  if(![row.title,row.group,row.detail,...row.lines].join(' ').toLowerCase().includes(query))continue
  if(previous!==row.group){
   previous=row.group
   const heading=document.createElement('h3');heading.textContent=previous;list.append(heading)
  }
  const item=document.createElement('details')
  const title=document.createElement('summary'),desc=document.createElement('p')
  const details=lab&&{cafe:'Mark a café entrance.',workshop:'Mark a workplace entrance.',map:'Open the map and building directory.'}
  title.textContent=lab&&row.id==='clear'?'Clear directions':row.title;desc.textContent=details?.[row.id]||row.detail
  item.append(title,desc);item.open=!!query
  function populate(){
   if(!item.open||item.childElementCount>2)return
   for(const phrase of row.lines){
    const button=document.createElement('button')
    button.textContent=phrase
    button.onclick=()=>{
     const addressed=field.value.match(/^(Pip|Bolt),\s*/i)
     const direct=['follow','wait','home','come','patrol','fetchCar','pickupRide','escort','status','hello'].includes(row.id)
     execute(direct&&addressed&&!/\b(pip|bolt)\b/i.test(phrase)?addressed[1]+', '+phrase:phrase)
    }
    item.append(button)
   }
  }
  if(query)populate()
  else item.ontoggle=populate
  list.append(item)
 }
 if(!previous)list.textContent='Try “car”, “crate” or “follow”.'
 list.scrollTop=0
}
function nearestGuide(){
 return distance(p,s.bots[0])<=distance(p,s.bots[1])?0:1
}
let recruitGuide=-1
function followTarget(){
 const first=nearestGuide()
 for(const i of [first,1-first]){
  const b=s.bots[i]
  if(b.leader==null&&!b.building&&!b.job&&!b.fall&&!(b.ride>=0)&&(b.owner==null||b.owner===local)&&distance(p,b)<8)return i
 }
 return -1
}
const recent=[]
const quick=document.createElement('div')
quick.id='quickOrders'
$('review').after(quick)
function openCommands(i=-1){
 link.cancelMatch?.()
 stop()
 $('review').hidden=true;quick.hidden=false;quick.replaceChildren()
 const name=['Pip','Bolt'][i],who=name?name+', ':''
 orders.querySelector('strong').textContent=name?'Talk to '+name:'Guide commands'
 field.value=who;$('search').value=''
 if(lab){
  const line=document.createElement('div')
  line.className='chooseBot'
  for(const [k,title] of ['Auto','Pip','Bolt'].entries()){
   const btn=document.createElement('button')
   btn.textContent=title;btn.setAttribute('aria-pressed',String(i===k-1))
   btn.onclick=()=>{const old=field.value.replace(/^(pip|bolt),?\s*/i,'');openCommands(k-1);field.value+=old;phrases?.preview()}
   line.append(btn)
  }
  const b=s.bots[i]
  const state=document.createElement('small')
  state.textContent=b?Math.round(distance(p,b))+' m · '+(b.taxi?'Piloting':b.building?'Building':b.job?'Driving':b.tactic?b.tactic.op+' '+(b.tactic.target||''):b.leader===local?'Following you':b.fall?'Recovering':'Available'):''
  line.append(state);quick.append(line)
  const options=document.createElement('div')
  const directions=p.gps?.hold?[['Continue route','continue route'],['End route','end route']]:p.gps?.next?.length?[['Drive route','drive the route'],['Fly route','fly the route']]:p.gps?[['Drive to pin','drive me to my waypoint'],['Fly to pin','fly me to my waypoint']]:[]
  const symbols={'Follow me':'follow','Wait here':'pause','Get me a car':'car','Call helicopter':'fly','Form squad':'people','Squad flight':'fly',Status:'stats','Build a bakery':'shop','Come here':'pin','Dismiss squad':'leave'}
  for(const [label,order] of [...directions,['Follow me','follow me'],['Wait here','wait here'],['Get me a car','get me a car'],['Call helicopter','pick me up in a helicopter'],['Form squad','form a squad'],['Squad flight','send two helicopters to pick up my squad'],['Status','status report'],['Build a bakery','build a bakery'],['Come here','come here'],['Dismiss squad','dismiss squad']]){
   const btn=document.createElement('button')
   btn.innerHTML=hudIcon(symbols[label]||'map')
   btn.append(label);btn.onclick=()=>execute((['Form squad','Dismiss squad'].includes(label)?'':who)+order);options.append(btn)
  }
  quick.append(options)
  if(recent.length){
   const prev=document.createElement('button')
   prev.textContent='Edit last · '+recent[0];prev.onclick=()=>{field.value=recent[0];phrases?.preview();field.focus()}
   prev.className='recent';quick.append(prev)
  }
 }
 $('phrases').open=false
 phrases?.show()
 $('examples').replaceChildren()
 orders.scrollTop=0
 if(!orders.open)orders.showModal()
 if(!matchMedia('(pointer:coarse)').matches)field.focus()
}
$('commands').onclick=()=>openCommands()
$('dismiss').onclick=()=>orders.close()
field.oninput=()=>{$('review').hidden=true;quick.hidden=$('phrases').open}
$('phrases').ontoggle=()=>{
 if($('phrases').open){
  quick.hidden=true
  examples()
  if(!matchMedia('(pointer:coarse)').matches)$('search').focus()
 }else{
  $('search').value=''
  quick.hidden=!$('review').hidden
  $('examples').replaceChildren()
 }
}
$('search').oninput=examples
$('ask').onsubmit=e=>{e.preventDefault();execute(field.value)}
onkeydown=e=>{
 if(document.querySelector('dialog[open]')||e.repeat||!link.ready)return
 if(e.code==='KeyV'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing&&!e.target?.isContentEditable&&!e.target?.matches?.('input,textarea,select')){
  e.preventDefault();feel.shortcut();return
 }
 if(lab&&!p.room&&e.code==='KeyG'&&e.shiftKey){e.preventDefault();builder.open();return}
 if(cockpit?.key(e,keys))return
 if(lab&&!p.room&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  if(freeTools&&p.car<0&&p.ride<0&&!p.transit){
   if(e.code==='KeyX'){e.preventDefault();freeTools.combat.toggle();return}
   if(freeTools.combat.active&&e.code==='KeyR'){e.preventDefault();freeTools.combat.reload();return}
  }
  if(e.code==='KeyK'&&e.shiftKey&&!p.onFinch){e.preventDefault();link.cancelMatch?.();fieldUI.open('Camp');return}
  if(e.code==='KeyZ'){e.preventDefault();link.cancelMatch?.();fieldUI.open();return}
  if(e.code==='KeyF'){e.preventDefault();if(freeTools?.combat.active)keys.add(e.code);else fieldUI.strike();return}
 }
 if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&hud?.key(e.code)){e.preventDefault();return}
 if(e.code==='KeyE'&&airRide?.board()){e.preventDefault();return}
 if(lab&&!p.room&&e.code==='KeyE'&&s.cars.some(c=>c.board===local&&distance(p,c)<3.5)){e.preventDefault();input.action='use';return}
 if(lab&&e.code==='KeyQ'&&!p.room){e.preventDefault();openCommands(s.airTaxi?.bot??nearestGuide());return}
 if(lab&&e.code==='Escape'&&!view.locked()){$('preferences').click();return}
 if(!p.room&&['KeyE','Space'].includes(e.code)&&(jobs.use()||e.code==='KeyE'&&jobs.request())){e.preventDefault();return}
 if(p.room&&['KeyE','Space'].includes(e.code)){e.preventDefault();desks.use();return}
 if(p.room&&e.code==='KeyF'){document.querySelector('#floors:not([hidden])')?.click();return}
 if(p.room&&e.code==='KeyR'){registry.show();return}
 if(desks&&e.code==='KeyL'){desks.show();return}
 if(desks&&e.code==='KeyE'&&desks.near()){desks.show();return}
 if(e.code==='KeyE'&&resourceTarget){e.preventDefault();if(!e.repeat)gather();return}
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
 if(lab&&e.code==='KeyE'){
  e.preventDefault()
  if(!$('use').disabled)action()
  else if(p.car<0&&p.ride<0&&!p.fall&&!p.transit)reply('Move closer to a guide, station, door or vehicle.')
  return
 }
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
const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
const builderSea=new T.Color(0x075466)
const night=new T.Color(0x081b29),sky=hdr?panorama():scene.background
const prepareLight=hdr?lighting(scene,sky):()=>{}
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.89
const drawTransit=lab?transportView(scene,plan.freeLand?()=>s?.city:null):null
const skyFrame=sandbox?.decorate(scene)
const hud=lab?townHud({builder,stop,desks,registry,roles:()=>fieldUI.open('Roles','Player'),send:m=>link.send(m),state:()=>({s,p,i:local})}):null
const town=lab?almanac(scene,sun,m=>link.send(m),stop):null
const freeTools=sandbox?.controls({stop,execute,fieldUI,builder,view,canvas,cam,send:m=>link.send(m)})
const develop=film(renderer)
let prev=performance.now(),sample=prev,frames=0,angle=0,shadowTime=-Infinity
function place(model,data){
 model.position.set(data.x,data.y??ground(data.x,data.z),data.z);model.rotation.y=-data.a
 if(data.y!=null&&data.car!=null)model.children[0].position.y=.04+floorAt(plan,data.x,data.z,data.y)-data.y
}
const guests=new Map(),rendered=[]
let lastSnapshot=0
const link=session(plan,(world,i)=>{
 if(!lastSnapshot)$('notice').hidden=true
 fieldLand?.update(world.sites)
 if(world.camp&&world.camp.layoutRev!==campVersion){syncCamp(plan,world.camp);campVersion=world.camp.layoutRev}
 const first=!lastSnapshot||world.players[i].visitSeq!==p?.visitSeq
 const target=p?.walkTarget,arrived=world.players[i]
 if(target?.project&&!arrived.walkTarget&&Math.hypot(target.x-arrived.x,target.z-arrived.z)<.45){
  const door=world.sites.find(t=>t.lot===target.project)?.placement?.door
  if(door)view.center(Math.atan2(door.x-arrived.x,arrived.z-door.z))
 }
 feel.observe(world,i,performance.now())
 town?.update(world,i)
 registry.update(world)
 updateSite(world.work,i,(token,allow)=>link.send({type:"workAccess",token,allow}))
 s=world;local=i;p=s.players[i];hud?.refreshCrew(s,p);fieldUI?.update(p);freeTools?.update(p,s.cars[p.car]?.model);builder?.update(s);desks?.update(s,p);cockpit?.update(s,p);airRide?.update(s,p);guide?.update(s,p);lastSnapshot=performance.now()
 if(first){
  freeTools?.ready(p)
  view.center(p.room?p.room.a+.63:p.a)
 }
},reply,stop)
const phrases=phraseControls(link.book,field,quick)
function nearbyDuel(){
 if(!s.field||p.room||p.fall||p.transit||p.car>=0||p.ride>=0||p.onFinch||p.aim||p.hit||p.fight)return
 const battle=p.teams&&battleFrame(s,p,cam.aspect<.8)
 if(battle)return {battle,cancel:input.f||input.r||input.hold||p.walkTarget||p.air||p.grip||p.traverse||p.walking||jobs.active()}
 const fighters=s.bots.filter(o=>o.tactic?.op==='attack')
 for(const o of s.people)if(o.tactic?.op==='attack')fighters.push(o)
 if(fighters.length!==2)return
 const [a,b]=fighters
 const name=o=>o===s.bots[0]?'pip':o===s.bots[1]?'bolt':'walker '+(o.id+1)
 if(a.tactic.target!==name(b)||b.tactic.target!==name(a)||distance(a,b)>3.5||distance(p,a)>7||distance(p,b)>7)return
 return {a,b,cancel:input.f||input.r||input.hold||p.walkTarget||p.air||p.grip||p.traverse||p.walking||jobs.active()}
}
function frame(now){
 if(!link.ready){if(lastSnapshot){feel.reset();lastSnapshot=0}requestAnimationFrame(frame);return}
 const dt=Math.min(.1,(now-prev)/1000);prev=now
 const editing=builder?.panel.open
 const paused=freeTools?.panel.open||actions?.panel.open||fieldUI?.dialog.open||feel.menu.open||editing||hud?.panel.open||town?.panel.open||document.getElementById('storeys')?.open||ui?.menu.open||desks?.dialog.open||registry.dialog.open||$('quayMap').open||orders.open
 freeTools?.combat.update(dt,s,p,paused,keys.has('KeyF'))
 const key=k=>Number(keys.has(k))
 input.f=Math.max(-1,Math.min(1,sy+key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')))
 input.r=Math.max(-1,Math.min(1,sx+key('KeyD')-key('KeyA')+key('ArrowRight')-key('ArrowLeft')))
 input.hold=!paused&&!jobs.active()&&(jumpPointer!==null||keys.has('Space'))
 input.brake=paused||brake||keys.has('Space')
 input.boost=keys.has('ShiftLeft')||keys.has('ShiftRight')||(p.car>=0?boost:sprint)
 input.drift=keys.has('KeyX')
 const pilot=!paused&&p.room?.flight?.manual&&p.room.flight.tick
 input.lift=pilot?key('KeyR')-key('KeyC')+cockpit.held('up')-cockpit.held('down'):0
 input.side=pilot?key('KeyE')-key('KeyQ'):0
 if(pilot&&cockpit.held('hover'))input.brake=true
 if(pilot&&cockpit.held('fire'))input.hold=true
 if(paused)input.f=input.r=0
 jobs.update(s,p,input,paused,angle,view)
 hands.update(s,p,local,paused,jobs.active()||!!p.room)
 showWalkTarget(!paused&&p.walkTarget,now)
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
   if(lab&&!player.air&&!player.room&&player.y!=null)
    pose.y+=ground(pose.x,pose.z)-ground(player.x,player.z)
  }
  if(old&&!old.fall&&old.car<0&&old.ride<0){
   const facing=player.grip?player.a+Math.atan2(player.grip.side,player.grip.depth):player.a
   const gap=facing-old.a
   pose.a=old.a+Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-dt*24))
  }
 })
 rendered.length=s.players.length
 place(hero,rendered[local]);hero.visible=!driving&&!p.transit?.aboard
 for(const [i,g] of guests)if(!s.players[i]){scene.remove(g);guests.delete(i)}
 s.players.forEach((other,i)=>{
  if(!other||i===local)return
  if(!guests.has(i)){
   const g=hero.clone();nameplate(g,other.name||'Guest',2.7);scene.add(g);guests.set(i,g)
  }
  const g=guests.get(i);g.visible=!other.transit?.aboard&&other.car<0&&other.ride<0;place(g,other)
 })
 bots.forEach((g,i)=>{
  const b=s.bots[i];g.visible=!b.onTransit&&!b.onFinch&&!b.job?.driving&&!(b.ride>=0)
  if(g.userData.label)g.userData.label.visible=distance(p,b)<19&&!b.fall
  const working=(b.atWork||b.harvest?.elapsed)&&!b.fall
  if(b.fall||b.traverse)robotFall(g,b)
  else{place(g,b);g.rotation.set(0,b.leader!=null||b.campDuty||b.fight||b.hit||b.tactic||b.kit||b.walking||b.air||working?-b.a:-Math.atan2(p.x-b.x,b.z-p.z),0)}
  g.userData.animate(b,now,working)
 })
 while(cars.length>s.cars.length)recycleCar(cars.pop())
 for(let i=0;i<s.cars.length;i++){
  const c=s.cars[i]
  if(cars[i]?.userData.type===c.model)continue
  if(cars[i])recycleCar(cars[i])
  const g=cars[i]=spares.get(c.model)?.pop()||makeCar(c)
  g.userData.type=c.model
 }
 cars.forEach((g,i)=>{
  const c=s.cars[i]
  const d=Math.min(distance(c,p),Math.hypot(cam.position.x-c.x,cam.position.y-(c.y??0)-(c.pivot??.86),cam.position.z-c.z))
  g.visible=editing||i===seat||d<230
  if(!g.visible)return
  place(g,c);g.userData.draw(c,d,now,dt,s,i)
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
 const duel=freeTools?.combat.active?null:nearbyDuel()
 angle=input.angle=view.update(dt,focus,seat,s.cars,p.fall,feel.reduced?null:duel)
 if(freeTools?.combat.active&&!p.fight)rendered[local].a=angle
 const ringside=view.watching||feel.reduced&&duel&&!duel.cancel
 const watching=!editing&&guide?.preview(cam,input)
 const lightFocus=watching?desks.watch(watching):focus
 const obstacle=s.sites?.find(t=>!t.ready&&t.blocked)?.obstruction
 obstructionRing.visible=!!obstacle&&!p.room
 if(obstacle)obstructionRing.position.set(obstacle.x,ground(obstacle.x,obstacle.z)+.09,obstacle.z)
 if(p.transit?.aboard){
  // Pull the camera outside both carriages and follow the passenger.
  const distance=cam.aspect<1?13:10
  cam.position.set(p.x-Math.sin(angle+.48)*distance,p.y+7,p.z+Math.cos(angle+.48)*distance)
  cam.lookAt(p.x,p.y+.45,p.z)
 }
 if(sun.castShadow){
  const x=Math.round(lightFocus.x),z=Math.round(lightFocus.z)
  // Refresh on movement between cells, even with a cached depth map.
  sun.shadow.autoUpdate=renderer.shadowMap.type===T.PCFSoftShadowMap&&prefs.quality==='high'
  const interval=renderer.shadowMap.type===T.BasicShadowMap?66:32
  if(sun.shadow.autoUpdate||now-shadowTime>=interval||x!==sun.target.position.x||z!==sun.target.position.z){
   sun.target.position.set(x,0,z);sun.position.copy(sunlight);sun.position.x+=x;sun.position.z+=z
   sun.shadow.needsUpdate=true;shadowTime=now
  }
 }
 link.controls(input,now)
 jobs.animate(rendered[local],now)
 if(p.room||p.onFinch||ringside)hero.visible=false
 drawPeople({players:p.room?[]:rendered,people:s.people},now,view.close||ringside?local:-1)
 $('sprint').hidden=$('shoulder').hidden=driving
 const marker=p.marker&&target(s,plan,p,p.marker)
 const chauffeur=s.bots.findIndex(b=>b.job?.gps)
 const driver=chauffeur>=0?(chauffeur?'Bolt':'Pip'):null
 lesson.update({city:s.city,gps:p.gps,riding:driver||(driving?'manual':null),sites:s.sites,course:p.step,work:s.work,people:s.people,marker,place:marker&&rows.find(r=>r.id===p.marker).title,vehicles:s.cars.map((c,i)=>({id:plan.cars[i]??"traffic-"+i,escort:p.convoy?.car===i,traffic:c.traffic,a:c.a,crashed:c.tipped||!!c.spin,pos:[c.x,c.z],driver:c.driver===-1&&c.reserved==null&&(!c.q||c.settled)?null:1})),props:[[0,0,s.crate.x,0,s.crate.z]]},{pos:[p.x,p.z]})
 const touch=matchMedia('(pointer:coarse)').matches
 // Keep concurrent building announcements clear of the axe and pick.
 const toast=$('notice'),liftToast=touch&&innerWidth<=590&&innerHeight>=640&&p.harvest?.elapsed
 const bottom=liftToast?'60%':''
 if(toast.style.bottom!==bottom)toast.style.bottom=bottom
 $('brake').hidden=$('boost').hidden=!driving||passenger
 const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
 const entry=!driving&&s.freeLand?closestEntry(s,p,true):null
 let near=entry?.c||null,reach=3.4
 if(!driving&&!s.freeLand)for(const c of s.cars){
  if(c.driver!==-1||c.reserved!=null||c.q&&!c.settled)continue
  const d=distance(p,c)
  if(d<reach){near=c;reach=d}
 }
 const boarding=s.cars.some(c=>c.board===local&&distance(p,c)<3.5)&&s.crate.holder!==local
 const move=p.traverse
 const edge=!driving&&!p.fall&&!move&&s.crate.holder!==local?ledge(s,plan,p,angle):null
 const jumpLabel=move?.hang?'Release':move?(move.kind==='vault'?'Vaulting':'Climbing'):edge?.kind==='vault'?'Vault':edge?'Climb':'Jump'
 $('jump').hidden=driving
 $('jump').disabled=!!p.fall||s.crate.holder===local
 if(lab)textJump(jumpLabel);else text('jump',jumpLabel)
 const label=canDrop()?'Let go':p.fall?'Down':passenger?(car.freighter&&p.leaveTruck?'Exit queued':car.freighter&&Math.abs(car.v)>=.55?'Exit at stop':p.freeSeat?'Exit':p.gps?.hold?'Get out':'End ride'):boarding?'Ride':driving?(car.settled?'Right car':car.airborne||car.q||car.spin?'Wait to exit':Math.abs(car.v)>=2?'Slow to exit':'Exit'):s.crate.holder===local?'Drop':near?'Drive':(p.step===0||lab&&(s.crate.hidden||distance(p,s.crate)>=2.2))?'Follow':p.step===4?'Drive':'Pick up'
 $('use').disabled=canDrop()?false:p.air||move||p.fall?true:passenger?false:driving?(!car.settled&&(car.airborne||!!car.q||!!car.spin||Math.abs(car.v)>=2)):label==='Drive'?!near:label==='Follow'?(lab?followTarget()<0:!s.bots.some(b=>distance(p,b)<8)):label==='Pick up'&&distance(p,s.crate)>=2.2
 recruitGuide=lab&&label==='Follow'&&!$('use').disabled&&!desks.near()&&!desks.spot()&&!jobs.active()&&!p.room?followTarget():-1
 const use=$('use'),intent=label==='Drive'?'drive':'use'
 if(use.dataset.intent!==intent)use.dataset.intent=intent
 const caption=lab&&near&&intent==='drive'?entry?.ride?(near.freighter?'Ride along':'Ride in '+near.model):'Drive '+near.model:lab&&label==='Pick up'?'Pick up crate':lab&&label==='Drop'?'Drop crate':label
 text('use',recruitGuide>=0?'Recruit '+(recruitGuide?'Bolt':'Pip'):caption)
 if(p.room){$('use').disabled=true;text('use','Use');$('jump').hidden=true}
 if(!boarding&&desks?.spot()){$('use').disabled=false;text('use',desks.spot().verb||'Use')}
 if(!boarding&&desks?.near()){$('use').disabled=false;text('use',desks.stationName())}
 if(jobs.active()){
  $('use').disabled=false;text('use',jobs.verb())
 }
 resourceTarget=s.camp&&!p.room&&!p.air&&!p.traverse&&!p.fall&&!p.grip&&!p.onFinch&&!p.transit&&!driving&&!boarding&&!jobs.active()&&!desks.near()&&!desks.spot()&&s.crate.holder!==local&&
  (p.harvest?nodes[p.harvest.id]:label==='Follow'&&nearby(s,p))
 if(resourceTarget){
  recruitGuide=-1;use.disabled=false
  const q=resourceTarget,info=deposits[q.resource]
  text('use',p.harvest?p.harvest.gained?'Stop · +'+p.harvest.gained:p.harvest.elapsed?'Stop':'Stop walk':info.verb+' '+q.resource)
 }
 const turn=p.gps?.path?.find(([x,z])=>Math.hypot(x-p.x,z-p.z)>3)
 const goal=(p.gps&&(turn||[p.gps.x,p.gps.z]))||marker||[null,plan.pad,[s.crate.x,s.crate.z],null,s.cars.length?[s.cars[0].x,s.cars[0].z]:null,plan.finish][p.step]
 
 $('arrow').hidden=!goal
 if(goal)$('arrow').style.transform='rotate('+(Math.atan2(goal[0]-p.x,p.z-goal[1])-angle)+'rad)'
 const prompt=resourceTarget&&p.harvest?.elapsed?
  deposits[resourceTarget.resource].name+' · '+resourceProgress(s.camp,resourceTarget).left+' left':move?.hang?(touch?'Release to climb · Let go to drop':'Release Space to climb · C to drop'):
  move?(move.kind==='vault'?'Vaulting':'Climbing'):edge?(touch?jumpLabel:'Space · '+jumpLabel)+(edge.kind==='climb'?' · Hold to grab':''):
  p.air?(touch?'Hold Jump toward a ledge':'Hold Space toward a ledge'):''
 const team=members(s,local),aboard=team.filter(o=>o.ride>=0).length
 const seats=driving?capacity(car.model,car.shuttle)-(passenger?2:1):0
 const convoy=p.convoy
 const squadInfo=convoy?' · Squad '+aboard+'/'+team.length+' · '+(convoy.bot?'Bolt':'Pip')+' · '+s.cars[convoy.car].model+' · '+convoy.phase:
  driving&&team.length?' · Squad '+aboard+'/'+team.length+
  (aboard<Math.min(seats,team.length)?Math.abs(car.v)>.55?' · Stop to board':' · Boarding':aboard<team.length?' · Full':' · All aboard'):''
 text('hud',prompt?prompt:p.fall?.remaining?'Knocked out · '+p.fall.remaining+' s':p.fall?'Knocked down · Recovering…':driving?Math.round(Math.abs(car.v)*3.6)+' km/h · '+(car.settled?'Overturned · ':car.airborne?'Airborne · ':car.tipped?'Rolling · ':car.spin?'Spinning · ':passenger?'Passenger · ':'')+car.model+' · '+Math.round(car.damage)+'% damage'+squadInfo+(touch?'':car.settled?' · E right car':passenger?' · E end ride':plan.scenario==='western'?' · Space stop · E dismount':' · Space brake · X drift · Shift boost · E exit'):
  (team.length>1?'Squad '+team.length+' following · ':p.guide>=0?(p.guide?'Bolt':'Pip')+' following · ':team.length?team[0].name+' following · ':'')+(touch?'Stick to move · Drag look · Pinch zoom':view.locked()?'Tab unlock · K shoulder · Shift sprint · E interact':'WASD · Space jump · Shift sprint · Tab lock · Right-click actions · E interact'))
 if(jobs.active())text('hud','E or Space to work · Move to cancel walking · G to release')
 if(p.room)text('hud',touch?'Tap to move · Drag to rotate':'Click to move   /   WASD   /   E or Space to act   /   R registry')
 if(ui){
  stopHUD(s,p)
  ui.update(s,p,car,passenger,angle,marker,now,paused)
  const ready=!p.room&&!jobs.active()&&!canDrop()&&!$('use').disabled&&(boarding||!desks.spot())
  const verb=ready?(!boarding&&desks.near()?'Open '+desks.stationName():$('use').textContent):''
  const pause=s.bots[chauffeur]?.job?.pause
  const stage=progress(p.gps)
  const rideStatus=aboard<team.length?'Boarding '+aboard+'/'+team.length:pause?'Waiting':p.gps?.label
  const trip=driver&&p.gps&&(passenger?driver+' · '+(stage?stage+' · ':'')+rideStatus:s.bots[chauffeur].job.waiting?driver+' · '+(boarding?(touch?'Tap Ride':'Ride [E]'):'Walk to the car'):driver+' · Picking you up')
  const delivery=passenger&&car.freighter?(p.leaveTruck?'Exiting at the next stop':car.run?'Truck '+car.freighter+' · '+car.run+(car.load?' · '+car.load.units+' units':''):'Truck '+car.freighter+' · Parked'):p.awaitTruck?'Joining the next delivery':''
  const teamStatus=delivery||trip||(driving?squadInfo.slice(3):s.field?.battle?'':p.teams?teamSummary(p.teams,true):team.some(o=>o.tactic)?team.filter(o=>o.tactic).length+' on field orders':team.length>1?'Squad of '+team.length+' following':team.length?(team[0]===s.bots[0]?'Pip':team[0]===s.bots[1]?'Bolt':team[0].name)+' following':'')
  const blockedExit=driving&&!passenger&&$('use').disabled&&!touch
  ui.prompt(p,driving,jobs.active(),verb,action,prompt||(p.fall?.remaining?'Knocked out · '+p.fall.remaining+' s':p.fall?'Recovering…':blockedExit?[teamStatus,label].filter(Boolean).join(' · '):teamStatus))
 }
 const lines=$('wire').checked
 scene.background=editing?builderSea.setHex(0x03596e):lines?night:sky
 const original=renderer.renderBufferDirect
 if(lines)renderer.renderBufferDirect=function(camera,target,geo,mat,obj,part){
  original.call(this,camera,target,geo,obj.isMesh?wire:mat,obj,part)
 }
 if(!p.room)drawTransit?.(s.streetTick,p,s.lights,cam,focus,!p.transit?.aboard&&!p.onFinch&&!desks?.dialog.open&&cam.position.distanceToSquared(focus)<324)
 airRide?.draw(cam,now)
 drawCamp?.(s,p)
 scene.userData.animateHarvest?.(s.streetTick,feel.reduced||!feel.enabled)
 drawField?.(s,rendered[local],view.close||ringside,feel.enabled&&!feel.reduced)
 const activeScene=desks?.preview(cam)??(p.room?desks.render(p.room,now,view.close?local:-1,cam):scene)
 drawScore?.(s.field?.battle,s.streetTick,editing||activeScene!==scene||!!watching||p.room||driving)
 drawNames?.(s,p,editing||activeScene!==scene||!!watching,!!duel?.battle&&ringside)
 if(activeScene===scene)scene.userData.landscape?.(cam,now)
 prepareLight(activeScene,lightFocus)
 try{
 if(activeScene===scene)builder?.paint(s.city)
 skyFrame?.(cam,editing)
 if(editing){
  feel.suspend()
  const lens=builder.draw(),fog=scene.fog,intensity=sun.intensity
  scene.fog=null;sun.intensity=Math.max(4.8,intensity)
  const bridges=scene.children.filter(o=>o.userData.elevatedTransit&&o.visible)
  for(const o of bridges)o.visible=false
  try{develop(scene,lens,'balanced',false,dt)}
  finally{scene.fog=fog;sun.intensity=intensity;for(const o of bridges)o.visible=true}
 }else feel.render(dt,()=>develop(activeScene,cam,prefs.quality,lines,dt,feel.film),!lines&&(activeScene===scene||!!p.room),activeScene)
 }finally{renderer.renderBufferDirect=original}
 frames++
 if(now-sample>500){
  const m=renderer.info.render
  $('stats').firstElementChild.textContent=Math.round(frames*1000/(now-sample))+' FPS · '+Math.round(m.triangles+m.lines/3).toLocaleString()+' tris'
  frames=0;sample=now
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
