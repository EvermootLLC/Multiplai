import {contactPainter,contactData} from './feel-contacts.js?v=ward2'
import {feelPlayer} from './feel-player.js?v=freight1'
import {feelDesk} from './feel-desk.js?v=grove1'
import {timelines} from './feel-catalog.js?v=grove1'
import {localFeedback} from './quay-feel-events.js?v=freight1'
import {activityReply} from './feel-activities.js?v=roster1'
import {workRecipes} from './feel-work.js?v=roster1'
import {vehicleRecipes} from './feel-vehicles.js?v=camp1'
import {buildingRecipes} from './feel-buildings.js?v=freight1'

const panels='dialog:is(#lab,#townHub,#quayMap,#registry,#timetable,#storeys,#elevation,#routeCrew)'
const tire=new Set(['driveStart','vehicleLand','brake','drift'])
const ground=new Set(['jump','land','vault','place','sprint','stand','touchdown','takeoff','supplyDock'])
const notice=new Set(['rollover','impact','shiftStop','siteBlocked','crewCancel','accessAsk','accessManual'])

// The existing film pass owns all scene drawing. Project the contact point
// through the active camera, then paint on a transparent layer below the HUD.
export function quayFeel(T,{scene,cam,renderer,stop},lab){
 const id=name=>document.getElementById(name)
 const pref='multiplai:everfeel:1',motion=matchMedia('(prefers-reduced-motion: reduce)')
 const option=document.createElement('label')
 option.innerHTML='<span>EverFeel <small>· V</small></span> <input id="feelEnabled" aria-label="EverFeel" type="checkbox">'
 if(lab)id('settings').querySelector('.actions').before(option)
 else id('stats').append(option)
 const toggle=id('feelEnabled')
 const badge=document.createElement('div')
 badge.id='feelStatus';badge.setAttribute('role','status');badge.hidden=true
 badge.style.cssText='position:fixed;left:50%;top:27%;transform:translateX(-50%);padding:8px 15px;background:#102d3df5;color:#a3f4dc;border-radius:16px;font:700 14px system-ui;pointer-events:none;z-index:13'
 document.body.append(badge)
 const layer=document.createElement('canvas')
 layer.id='feelLayer';layer.hidden=true;layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;pointer-events:none'
 renderer.domElement.after(layer)
 const ctx=layer.getContext('2d'),pos=new T.Vector3(),edge=new T.Vector3()
 const live={s:null,i:0}
 const paintContact=contactPainter(T,cam,ctx,()=>live)
 const mint='#80f6d0',gold='#ffce68',pearl='#fff8e2',deep='#102e40'
 const palette={impact:'#ff8767',throw:'#ffb768',step:mint,star:gold,pay:gold,build:gold,finish:gold,grab:gold,drift:pearl}
 let active=true,seq=0,card=0,milestone=0,dirty=false,ready=false,timer,modal=null,hadSquad=false
 function hide(){
  if(layer.popover)layer.removeAttribute('popover')
  layer.hidden=true;dirty=false
 }
 function present(){
  if(!dirty){hide();return}
  layer.hidden=false
  // A modal occupies the browser's top layer. Use a non-interactive manual
  // popover for its acknowledgements and return below the HUD on close.
  if(modal?.open&&layer.showPopover){
   if(!layer.popover)layer.popover='manual'
   if(!layer.matches(':popover-open'))layer.showPopover()
  }else if(layer.popover)layer.removeAttribute('popover')
 }
 function hud({context:c}){
  const name=c.name,vehicle=name in vehicleRecipes,work=name in workRecipes,building=name in buildingRecipes
  // Material fragments are already instanced at the node in field-view.
  if(!c.preview&&name.startsWith('harvest'))return {draw(){}}
  const tint=notice.has(name)?'#ff906a':palette[name]||(vehicle?'#88deff':work||c.goal||name==='reward'?gold:building?'#b7faa2':mint)
  const tracks=tire.has(name),floor=tracks||ground.has(name)
  const size=tracks?1.55:name==='jump'?.66:name==='land'?1.02:floor&&vehicle?1.9:.55
  const count=Math.max(5,Math.floor(c.strength*(['pay','build','crewDone','district'].includes(name)?18:10)))
  const anchor=new T.Vector3(c.x,c.y+(c.preview?0:floor?.055:1.12),c.z)
  const opened=name==='panel'?modal:null
  if(!c.preview&&(c.hit||c.material||c.joined||name==='walkPin'||name==='walkArrive'))return {draw(frame){
   if(ctx&&active&&ready&&!modal?.open&&paintContact(c,frame))dirty=true
  }}
  return {draw({t,u,power,reduce}){
   if(!ctx||!active||!ready||c.label&&(c.goal?milestone:card)!==c.serial)return
   const w=innerWidth,h=innerHeight
   const alpha=Math.min(1,(1-t)*2.5)
   if(name==='panel'&&!c.preview){
    if(!opened?.open||opened!==modal)return
    const rect=opened.getBoundingClientRect(),r=Math.min(96,rect.width*.25)*(reduce?1:.45+.55*u)
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=mint
    ctx.fillRect(rect.left+rect.width/2-r,rect.top+2,r*2,3)
    ctx.restore();dirty=true;return
   }
   if(modal?.open&&!c.label)return
   pos.copy(anchor).project(cam)
   const valid=pos.z>=-1&&pos.z<=1&&Math.abs(pos.x)<1.07&&Math.abs(pos.y)<1.07
   if(!valid&&!c.label&&name!=='impact')return
   const x=valid?(1+pos.x)*w/2:w/2,y=valid?(1-pos.y)*h/2:h*.53
   dirty=true
   ctx.save()
   ctx.globalAlpha=alpha
   if(name==='impact'){
    ctx.globalAlpha=alpha*.54*c.strength
    ctx.fillStyle=tint
    const width=reduce?3:4+9*(1-u)
    ctx.fillRect(0,0,width,h);ctx.fillRect(w-width,0,width,h)
   }
   if(floor&&valid&&!reduce&&!modal?.open){
    // World-space ripple follows the surface even as the camera orbits.
    ctx.lineWidth=2.1;ctx.strokeStyle=tint;ctx.globalAlpha=alpha*.86
    ctx.beginPath()
    const r=size*(.18+u*.92)
    for(let i=0;i<=36;i++){
     if(tracks&&i%18===9)continue
     const a=i*Math.PI/18
     edge.set(anchor.x+Math.cos(a)*r,anchor.y,anchor.z+Math.sin(a)*r).project(cam)
     if(edge.z< -1||edge.z>1)continue
     if(tracks&&i%18===10)ctx.moveTo((1+edge.x)*w/2,(1-edge.y)*h/2)
     else ctx.lineTo((1+edge.x)*w/2,(1-edge.y)*h/2)
    }
    ctx.stroke()
   }
   const margin=modal?.open?modal.getBoundingClientRect().top:0
   const cy=c.goal?(modal?.open?h-24:110):modal?.open?Math.max(18,margin-20):c.label?Math.max(86,Math.min(y-54,h*.55)):y
   if(!reduce&&!modal?.open){
    const scale=Math.min(1,h/610)*(.68+.5*power)
    for(let i=0;i<count;i++){
     const a=(i+.38)*Math.PI*2/count+.52*c.serial
     const r=(10+u*(27+4*(i%5)))*scale
     const dx=Math.cos(a),dy=Math.sin(a)
     const px=(c.goal?w/2:x)+r*dx,py=cy+r*dy*(floor?.28:.84)-u*(1-u)*(floor?86:40)
     ctx.beginPath();ctx.lineCap='round';ctx.lineWidth=(i%3===0?3.6:2.4)*scale
     ctx.strokeStyle=i%3===2?pearl:tint
     if(work||building){
      const d=(2+2*(1-u))*scale
      ctx.fillStyle=ctx.strokeStyle
      ctx.save();ctx.translate(px,py);ctx.rotate(work?Math.PI/4:0);ctx.fillRect(-d,-d,d*2,d*2);ctx.restore()
     }else{
      ctx.moveTo(px,py);ctx.lineTo(px+dx*(1-u)*8,py+dy*(1-u)*8);ctx.stroke()
     }
    }
   }else if(!c.label){
    ctx.fillStyle=tint
    for(const d of [-1,1])ctx.fillRect(x+d*14-3,y,6,3)
   }
   if(c.label){
    ctx.globalAlpha=alpha
    ctx.font='700 15px "Segoe UI",system-ui,sans-serif'
    const width=Math.min(w-16,Math.ceil(ctx.measureText(c.label).width)+25)
    const cx=modal?.open||c.goal?w/2:Math.max(width/2+6,Math.min(w-width/2-6,x))
    const top=cy-15-(reduce||modal?.open?0:u*13)
    ctx.fillStyle=deep;ctx.beginPath();ctx.roundRect(cx-width/2,top,width,30,15);ctx.fill()
    ctx.lineWidth=1.4;ctx.strokeStyle=tint;ctx.stroke()
    ctx.fillStyle=tint;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.label,cx,top+15,width-20)
   }
   ctx.restore()
  }}
 }
 const root=document.createElement('div')
 root.id='efHud'
 document.body.append(root)
 const player=feelPlayer(T,{scene,cam,renderer},hud,root,motion,document.querySelector('#settings input[name=quiet]'))
 const clear=()=>{
  player.stop();hide();root.removeAttribute('popover')
  if(root.parentElement!==document.body)document.body.append(root)
 }
 let desk,points=[]
 function play(name,data,single){
  if(!active||document.hidden||desk?.menu.open&&!data.preview)return false
  if(data.hit){
   if(modal?.open||player.active>=5)return false
   pos.set(data.x,data.y,data.z).project(cam)
   if(pos.z< -1||pos.z>1||Math.abs(pos.x)>1||Math.abs(pos.y)>1)return false
  }
  if(name==='stride'&&!data.preview&&(motion.matches||modal?.open||player.active>=3))return false
  contactData(name,data,live.s)
  if(data.joined)data.label=''
  const serial=++seq
  if(name==='levelUp'||name==='goal'){milestone=serial;data.goal=true}
  else if(data.label)card=serial
  data.uiX??=innerWidth*.5
  data.uiY??=innerHeight*.32
  if(name==='marker'||single?.id===37)data.mapPoints=points
  return player.play(name,data,serial,single)
 }
 function preview(effect,whole){
  clear()
  const name=whole||Object.keys(timelines).find(k=>timelines[k].ids.includes(effect.id))
  const r=desk.menu.getBoundingClientRect()
  const portrait=r.width>innerWidth*.7
  const uiX=portrait?innerWidth/2:r.left*.5,uiY=portrait?r.top*.55:innerHeight*.45
  cam.updateMatrixWorld()
  const aim=new T.Vector3(uiX/innerWidth*2-1,1-uiY/innerHeight*2,.1)
  aim.unproject(cam).sub(cam.position).normalize().multiplyScalar(2.9).add(cam.position)
  const label=name==='pay'?'+12 cr':name==='reward'?'+8 cr':name==='wageOffer'?'Offer · 14 cr':whole?timelines[name].name:''
  return play(name,{label,x:aim.x,y:aim.y,z:aim.z,uiX,uiY,preview:true,strength:1},whole?null:effect)
 }
 const tracker=localFeedback(play,clear)
 const local={x:0,y:0,z:0}
 function reply(result){
  const resultCue=activityReply(result,hadSquad)
  if(resultCue)play(resultCue[0],{...local,label:resultCue[1],strength:.75})
 }
 let panelKey=''
 const opened=[]
 const menus=new MutationObserver(records=>{
  for(const {target,attributeName} of records){
   if(attributeName!=='open'||!target.matches(panels))continue
   const index=opened.indexOf(target)
   if(index>=0)opened.splice(index,1)
   if(target.open)opened.push(target)
  }
  // A newly opened dialog stacks above an older popover. Reattach the
  // canvas on the next paint so the new panel's backdrop cannot tint it.
  if(modal!==opened.at(-1)&&layer.popover)layer.removeAttribute('popover')
  modal=opened.at(-1)
  const key=modal?modal.id+'-'+(modal.id==='townHub'?id('hubTitle').textContent:modal.dataset.page||''):''
  if(key&&key!==panelKey)play('panel',{...local,label:'',strength:.55})
  panelKey=key
 })
 menus.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','data-page']})
 function enable(value,persist=true){
  active=toggle.checked=value
  tracker.reset();player.enable(value);desk?.sync()
  if(persist)try{localStorage.setItem(pref,value?'on':'off')}catch{}
 }
 let initial=true
 try{initial=localStorage.getItem(pref)!=='off'}catch{}
 enable(initial,false)
 toggle.oninput=()=>enable(toggle.checked)
 desk=feelDesk(option,toggle,{enable,clear,preview,reset:()=>{stop();tracker.reset()},sound:player.sound,rumble:player.rumble})
 const restore=()=>{player.sound.set(true);player.rumble.set(false);enable(true)}
 id('restorePrefs')?.addEventListener('click',restore)
 function shortcut(){
  enable(!active)
  badge.textContent='EverFeel '+(active?'ON':'OFF')
  badge.hidden=false
  clearTimeout(timer);timer=setTimeout(()=>badge.hidden=true,950)
 }
 function observe(s,i,now){
  if(!active||document.hidden||desk.menu.open)return
  if(document.body.classList.contains('cityMode'))return
  live.s=s;live.i=i
  const p=s.players?.[i]
  points=[...s.bots,...s.cars.slice(0,8)]
  hadSquad=s.bots?.some(o=>o.leader===i)||s.people?.some(o=>o.leader===i)
  if(p){local.x=p.x;local.y=p.y||0;local.z=p.z}
  tracker.observe(s,i,now)
 }
 function render(dt,draw,visible,activeScene=scene){
  if(!active||!visible&&!modal?.open&&!desk.menu.open||document.hidden){
   if(dirty||player.active)clear()
   return draw()
  }
  if(!player.active){
   if(dirty)hide()
   if(root.popover)root.removeAttribute('popover')
   return globalThis.__everfeelTest?.record?player.render(dt,draw,activeScene):draw()
  }
  const w=innerWidth,h=innerHeight,ratio=Math.min(1.5,devicePixelRatio)
  if(layer.width!==Math.round(w*ratio)||layer.height!==Math.round(h*ratio)){
   layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
   ctx?.setTransform(ratio,0,0,ratio,0,0)
  }
  ctx?.clearRect(0,0,w,h)
  cam.updateMatrixWorld()
  dirty=false;ready=true
  try{return player.render(dt,draw,activeScene)}
  finally{
   ready=false;present();cam.updateMatrixWorld()
   if(desk.menu.open&&root.parentElement!==desk.menu)desk.menu.append(root)
   if(!desk.menu.open&&root.parentElement!==document.body)document.body.append(root)
   if(root.childElementCount&&modal?.open&&root.showPopover){
    root.popover='manual'
    if(!root.matches(':popover-open'))root.showPopover()
   }else if(root.popover)root.removeAttribute('popover')
  }
 }
 function suspend(){
  if(live.s||player.active||dirty){live.s=null;tracker.reset()}
 }
 function reset(){live.s=null;tracker.reset();hadSquad=false;clearTimeout(timer);badge.hidden=true}
 function preference(){reset();player.reduce()}
 function teardown(e){
  reset()
  if(e.persisted)return
  player.dispose()
  menus.disconnect()
  document.removeEventListener('visibilitychange',reset)
  motion.removeEventListener('change',preference)
  id('restorePrefs')?.removeEventListener('click',restore)
  window.removeEventListener('pagehide',teardown)
 }
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('pagehide',teardown)
 motion.addEventListener('change',preference)
 return {observe,render,shortcut,reset,reply,suspend,get reduced(){return motion.matches},get enabled(){return active},film:player.film,menu:desk.menu}
}
