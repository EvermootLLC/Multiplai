import * as T from './three.module.min.js'
import {weaponFor} from './field-language.js?v=ops11'

// Aim and fire use the same crosshair on desktop, phone and the solo worker.
// Only the simulation can decide what the ray intersects.
export function shooter(canvas,cam,view,fire,aim,reload,swap,reticle){
 const style=document.createElement('link')
 style.rel='stylesheet';style.href=new URL('./combat.css?v=ops10',import.meta.url)
 document.head.append(style)
 let aimFov=43,active=false,aiming=false,secondary=false,trigger=false,queued=false,drag=null
 let last=0,hits=0,flash=0,confirm=0,lens=cam.fov
 const normal=cam.fov,dir=new T.Vector3()
 function clear(){
  trigger=secondary=aiming=queued=false;drag=null
  aim.setAttribute('aria-pressed','false')
 }
 function set(on){
  if(active===on)return
  active=on
  clear();view.cancel();view.shooting(on)
  reticle.hidden=!on
  if(!on){cam.fov=lens=normal;cam.updateProjectionMatrix()}
 }
 const precision=()=>secondary||aiming
 aim.onclick=()=>{aiming=!aiming;aim.setAttribute('aria-pressed',String(aiming))}
 swap.onclick=()=>view.swap()
 function down(){trigger=queued=true}
 function up(){trigger=false;drag=null}
 fire.onpointerdown=e=>{
  if(!active)return
  fire.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  down()
 }
 fire.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  view.turn(e.clientX-drag.x,e.clientY-drag.y,true)
  drag.x=e.clientX;drag.y=e.clientY
 }
 fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=up
 fire.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('pointerdown',e=>{
  if(!active||e.pointerType!=='mouse'||e.altKey)return
  if(e.button!==0&&e.button!==2)return
  e.stopImmediatePropagation()
  if(!view.locked()){
   if(e.button===0)view.lock()
   drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  }
  if(e.button===0)down()
  else secondary=true
 },true)
 // Mouse events also cover a second button pressed during a chord.
 canvas.addEventListener('mousedown',e=>{
  if(!active||e.altKey)return
  if(e.button===2)secondary=true
  if(e.button===0)down()
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active||view.locked()||!drag||drag.id!==e.pointerId||e.pointerType!=='mouse'||!e.buttons)return
  view.turn(e.clientX-drag.x,e.clientY-drag.y,false)
  drag.x=e.clientX;drag.y=e.clientY
  e.stopImmediatePropagation()
 },true)
 window.addEventListener('mouseup',e=>{
  if(e.button===0)trigger=false
  if(e.button===2)secondary=false
  if(!e.buttons)drag=null
 })
 document.addEventListener('pointerlockchange',()=>{if(!view.locked())clear();else drag=null})
 window.addEventListener('blur',clear)
 function frame(dt,serial,count,loaded=true,motion=true,cameraKick=true){
  if(!active)return
  const zoom=precision()
  view.shooting(true,zoom)
  const target=zoom?aimFov:normal
  lens+=(target-lens)*(1-Math.exp(-16*dt))
  if(Math.abs(cam.fov-lens)>.015){cam.fov=lens;cam.updateProjectionMatrix()}
  flash-=dt;confirm-=dt
  if(serial>last&&motion){flash=.115;if(cameraKick)view.kick(zoom?.018:.035)}
  if(count>hits)confirm=.17
  hits=count;last=serial
  reticle.classList.toggle('shot',flash>0)
  reticle.classList.toggle('hit',confirm>0)
  reticle.classList.toggle('tight',zoom)
  reticle.classList.toggle('empty',!loaded)
  aim.setAttribute('aria-pressed',String(zoom))
 }
 function ray(forced=false){
  if(!active||!trigger&&!queued&&!forced)return
  queued=false
  cam.getWorldDirection(dir)
  return [...cam.position.toArray(),...dir.toArray()]
 }
 return {set,clear,frame,ray,precision,setAimFov(v){aimFov=v},get pressed(){return queued},get active(){return active}}
}

export function sandboxShooter(canvas,cam,view,send,stop){
 const root=document.createElement('div')
 root.id='combatKit';root.hidden=true
 root.innerHTML='<div class="reticle"><i></i></div><button class="shoot">Fire</button><button class="sight">Aim</button><button class="shoulder" aria-label="Swap shoulder">⇄</button><button class="load">Reload</button><button class="leaveCombat">Explore · X</button><span class="guideLine">Left fire · Right aim · R reload · K shoulder</span>'
 document.body.append(root)
 const el=key=>root.querySelector('.'+key)
 const gun=shooter(canvas,cam,view,el('shoot'),el('sight'),el('load'),el('shoulder'),el('reticle'))
 let delay=0
 function toggle(){
  stop();gun.set(!gun.active);root.hidden=!gun.active
  document.body.classList.toggle('inCombat',gun.active)
 }
 el('leaveCombat').onclick=toggle
 el('load').onclick=()=>send({type:'lab',op:'reload'})
 function update(dt,s,p,paused,forced){
  if(!gun.active)return
  const weapon=weaponFor(p)
  if(paused||p.car>=0||p.ride>=0||p.onFinch||p.transit||p.room||p.grip||p.fall||!weapon.speed){toggle();return}
  const a=p.firearm?.name===weapon.name?p.firearm:null
  const loading=a?.until>s.streetTick
  const ammo=loading?'Reloading…':a?(a.until?a.mag:a.ammo)+' / '+a.mag:'Ready'
  el('load').textContent=Math.ceil(p.hp??100)+' HP · '+weapon.name+' · '+ammo
  gun.frame(dt,a?.serial||0,p.hitCount||0,!loading)
  delay-=dt
  if(delay<=0){
   const ray=gun.ray(forced)
   if(ray){send({type:'lab',op:'shoot',ray});delay=.07}
  }
 }
 return {toggle,update,clear:gun.clear,get active(){return gun.active},reload:()=>el('load').click()}
}
