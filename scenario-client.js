import {missionUI} from './mission-ui.js?v=ops12'
import * as T from './three.module.min.js'
import {iconButton} from './crew-ui.js?v=ops12'
import {crewView,portraits} from './crew-view.js?v=ops11'
import {scenario} from './scenario-game.js?v=ops12'
import {environment} from './scenario-world.js?v=ops12'
import {figures,robotFall} from './figures.js?v=ops12'
import {guides} from './quay-art.js?v=ops12'
import {battleView} from './field-view.js?v=ops12'
import {shooter} from './shooter.js?v=ops11'
import {controller} from './controller.js?v=ops12'

const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const clamp=(t,a,b)=>Math.min(b,Math.max(a,t))
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s}
const $=id=>document.getElementById(id)
const stances={cover:'Cover me',attack:'Engage',hold:'Hold here',follow:'Regroup'}

export function start(root,id,hard,{models,icon,home,lobby,free,combat,poster,operations}){
 const m=scenario(id,hard,free,operations),{s,p,plan,bots,input,info}=m
 if(m.battle)m.battle.art=models?.art
 const level=m.battle?'Conquest':operations?'Operations':free?'Combat drill':hard?'Veteran':'Standard'
 const menu=lobby+(m.battle?'&level=conquest':operations?'&level=operations':free?'&level=free':hard?'&level=veteran':'')
 const next={vietnam:'western',western:'marine',marine:'vietnam'}[id]
 root.dataset.mission=id
 const briefing=m.battle&&id==='western'?'Capture flags. V mounts or dismounts. WASD rides, Space stops. Z swaps wagon seats. Board the express with V. Hold the gold deck for 4 moving seconds to steal 10 tickets. Z at the front takes or releases the throttle. W/S drive, Space brakes.':m.battle?'Capture flags to drain enemy tickets. B cycles objectives, E navigates on foot, V boards or exits a nearby friendly vehicle. W/S throttle, A/D steer, Space brakes or climbs, X descends. Z swaps driver and gunner. Land or stop before exiting.':operations?'Take five sectors before time runs out. Hold the ring, defeat the defenders and follow the next marker. Each sector resupplies your item.':{vietnam:'Recon marks the patrols and Lan through the trees for six seconds.',western:'Quickdraw refills your revolver and speeds up shots. When carrying payroll, call for cover fire instead.',marine:'Shield absorbs 60 damage. Stay inside the ring to transmit twice as fast while it lasts.'}[id]
 root.innerHTML=`
  <canvas id="world" aria-label="${info.name}"></canvas>
  <div class="top">
   <button id="pause" aria-label="Pause">${icon('pause')}</button>
   <section class="brief"><small>${m.ops?.name||info.name} · ${level}</small>
   <strong id="goal"></strong><span id="detail"></span><div id="charge" hidden><i></i></div></section>
  </div>
  <aside class="tracking"><canvas id="radar" aria-label="Mission radar" width="300" height="300"></canvas><b>${icon(free?'fire':'clock')}<span id="time"></span></b></aside>
  <div id="mark">${icon('flag')}<b></b></div><div id="lock" hidden></div><div class="reticle"><i></i></div><div id="intel"></div>
  <div id="damageArc" hidden></div>
  <div class="loadout"><button id="power"><b></b><kbd>G</kbd></button><button id="reload">Reload <kbd>R</kbd></button></div>
  <div id="notice" role="status"></div>
  <div class="readout"><strong><i id="hp"></i><span id="health"></span> HP</strong>
  <span id="weapon"></span><div id="magazine"></div></div>
  <div class="tools"><button id="orders">${icon('radio')} Squad <kbd>Q</kbd></button>
   <button id="act" class="primary">${icon('go')} <span></span><kbd>E</kbd></button></div>
  <div id="stick"><i></i></div>
  <div class="combat"><button id="swap" aria-label="Swap shoulder">⇄</button><button id="aim">Aim</button><button id="jump">${icon('jump')}<span>Jump</span></button>
   <button id="fire">${icon('fire')}<span>Fire</span></button></div>
  <p class="help">WASD · Shift sprint · Left fire · Right aim · R reload · K shoulder · F assist · Tab mouse</p>
  <dialog></dialog>`
 const canvas=$('world'),dialog=root.querySelector('dialog')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.1,210)
 const drawEnv=environment(m,scene),draw=figures(scene,cam),kits=battleView(scene,cam)
 const drawCrew=m.battle&&crewView(m,scene,cam)
 if(m.battle)portraits(m.battle,renderer)
 const robots=guides(()=>{const g=new T.Group();scene.add(g);return g},()=>new T.Object3D(),()=>{},plan)
 const resize=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(1400000/(w*h))))
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize);resize()
 const keys=new Set(),pos=new T.Vector3(),projected=new T.Vector3()
 const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0)
 const view=controller(canvas,cam,plan,tap,notify)
 view.center(0)
 const gun=shooter(canvas,cam,view,$('fire'),$('aim'),$('reload'),$('swap'),root.querySelector('.reticle'))
 gun.set(true)
 $('reload').onclick=m.reloadNow
 $('power').onclick=m.activate
 $('power').title=briefing
 let angle=0,lower=false,jump=false,hold=false,stickX=0,stickY=0,who='both',hit=0,burst=0
 function notify(line){m.notice=line;m.noticeAt=m.ticks}
 const kit=combat.scenarioKit(m,view,gun,cam,renderer,root,notify)
 if(m.battle){
  root.classList.add('conquest')
  root.querySelector('.loadout').insertAdjacentHTML('beforeend','<button id="board"></button><button id="swapCrew" hidden>Seat</button><button id="lower" hidden>Down</button>')
  root.querySelector('.brief').insertAdjacentHTML('beforeend','<div id="flags">'+m.battle.flags.map(f=>'<button>'+f.letter+'</button>').join('')+'</div>')
  for(const [id,k,label] of [['swapCrew','seat','Seat'],['lower','down','Down'],['track','lock','Lock'],['reload','reload','Reload']])iconButton($(id),k,label)
  $('board').onclick=()=>m.battle.mount()
  $('swapCrew').onclick=()=>m.battle.seat()
  press($('lower'),on=>{lower=on})
  ;[...$('flags').children].forEach((button,i)=>button.onclick=()=>{m.battle.pick=i;delete input.walk;view.center(Math.atan2(m.objective().pt.x-p.x,p.z-m.objective().pt.z),.065)})
  $('power').title={marine:'Absorb damage',western:'Faster fire',vietnam:'Locate enemies'}[id]
 }
 const ui=missionUI(m,root,dialog,poster,level,menu,icon)
 function screen(o,height){
  projected.set(o.x,(o.y||0)+height,o.z).project(cam)
  if(projected.z>1||projected.z< -1)return null
  return {x:(projected.x+1)*innerWidth/2,y:(1-projected.y)*innerHeight/2}
 }
 function tap(x,y,mouse){
  if(dialog.open||gun.active&&mouse)return true
  const pick=m.foes.filter(o=>!o.down).map(o=>{
   const t=screen(o,1.25)
   return {o,d:t?Math.hypot(t.x-x,t.y-y):Infinity}
  }).sort((a,b)=>a.d-b.d)[0]
  if(pick?.d<36){
   m.selected=pick.o
   if(m.focus()===pick.o)burst=12
   else notify('Target behind cover or out of range')
   return true
  }
  ray.setFromCamera({x:x*2/innerWidth-1,y:1-y*2/innerHeight},cam)
  const pt=ray.ray.intersectPlane(floor,new T.Vector3())
  if(pt&&operations)return m.walk({x:clamp(pt.x,-74,74),z:clamp(pt.z,-74,74)})
  if(pt)m.walk({x:clamp(pt.x,-24.5,24.5),z:clamp(pt.z,-25.5,25.5)})
  return true
 }
 function act(){
  if(m.ops){
   if(m.battle&&(p.train||p.armorUnit||m.objective().close)){m.battle.cycle();const pt=m.objective().pt;view.center(Math.atan2(pt.x-p.x,p.z-pt.z),.065);return}
   const q=m.objective()
   const t=q.close?m.focus()||m.foes.find(o=>!o.down):q.pt
   if(t)view.center(Math.atan2(t.x-p.x,p.z-t.z),.065)
   if(!q.close)m.interact()
   return
  }
  const q=m.objective()
  if(id==='marine'&&!free&&m.stage&&q.close){
   const distance=o=>Math.hypot(o.x-p.x,o.z-p.z)
   const target=m.focus()||m.foes.filter(o=>!o.down&&!o.fall).sort((a,b)=>distance(a)-distance(b))[0]
   if(target)view.face(target.x-p.x,target.z-p.z)
   else notify('Perimeter clear · Shield speeds transmission')
   return
  }
  if(id==='marine'&&!free&&!m.stage&&!input.walk&&!q.close&&p.z>3){
   // Approach the near edge of the activation zone. Stopping at the centre
   // leaves both incoming lanes hidden behind the relay housing.
   view.center(Math.atan2(q.pt.x-p.x,p.z-q.pt.z),.035)
   m.walk({x:0,z:2.4})
   return
  }
  if(!input.walk&&!q.close)view.center(Math.atan2(q.pt.x-p.x,p.z-q.pt.z),.065)
  m.interact()
 }
 function release(){
  if(m.battle)m.charging=0
  kit.stop()
  gun.clear();keys.clear();jump=hold=lower=false;burst=stickX=stickY=0
  $('stick').firstChild.style.transform='';view.cancel()
 }
 function modal(kind){
  release()
  const out=m.result
  let html='<small>'+info.title+' &nbsp; · &nbsp; ' +level+'</small>'
  if(kind==='orders'){
   html+='<h2>'+ui.t.team+' orders</h2><p>'+bots.map(b=>b.name+' · '+(b.fall?'Recovering':stances[b.stance])).join(' &nbsp; / &nbsp; ')+'</p>'+
   '<div class="who">'+['both','pip','bolt'].map(k=>'<button value="'+k+'" aria-pressed="'+(k===who)+'">'+(k==='both'?'Both':k==='pip'?'Pip':'Bolt')+'</button>').join('')+'</div>'+
   '<div class="verbs">'+Object.entries(stances).map(([k,v])=>'<button value="'+k+'">'+v+'</button>').join('')+'</div>'+
   (free?'<small>My weapon</small><div class="weapons">'+m.options.map(k=>'<button aria-pressed="'+(k===m.gear)+'">'+k+'</button>').join('')+'</div>':'')+
   '<form><input aria-label="Squad order" autocomplete="off" placeholder="Pip, cover me" maxlength="85" required><button class="primary">Send</button></form><button id="resume">Back to '+(free?'drill':'mission')+'</button>'
  }else{
   html+='<h2>'+(out?(out.ok?'Mission complete':'Mission failed'):'Paused')+'</h2>'+
    (out?'<p>'+out.reason+'</p><div class="score"><b>'+out.score+' pts</b><b>'+m.kos+' KOs</b><b>'+clock(m.ticks/60)+'</b></div>':
     '<p><strong>'+(m.ops?.name||info.name)+' · '+info.region+'</strong><br>'+(m.battle?m.gear+' · '+m.arm.mode:operations?m.ops.choices[m.ops.route]:free?'Walk freely, switch weapons in Squad or start a combat drill. Knockouts are temporary.':info.lead)+'</p><p>'+briefing+'</p><p>Click to fire and capture the mouse. Hold right mouse to aim. Tab releases the cursor. R reloads, K swaps shoulders and G activates your skill. F uses assisted fire.</p><p>On touch, swipe to look, drag Fire to track a target or tap an enemy for assistance. Use E or the highlighted action to travel and interact. Q opens squad orders.</p>')+
    (!out?'<button class="primary" id="resume">Resume</button>':'')+
    '<button id="retry" class="'+(out?'primary':'')+'">'+icon('restart')+(out?'Try again':'Restart')+'</button>'+
    (out?.ok?'<a href="'+menu+'&mode='+next+'">Next scenario '+icon('arrow')+'</a>':'')+
    (free?'<a class="primary" href="'+home+'&sandbox='+id+'">Return to Free Play</a>':'')+
    '<div class="exits"><a href="'+menu+'">All modes</a><a href="'+home+'">'+icon('home')+' Tiny Town</a></div>'
  }
  dialog.innerHTML=html;dialog.dataset.kind=kind
  if(out)dialog.querySelector('.score').insertAdjacentHTML('afterend',ui.debrief())
  if(kind==='pause'){
   $('resume').insertAdjacentHTML('beforebegin','<p>T or Lock tracks a visible opponent while you strafe. Drag to look away or press T to release.</p><p>'+kit.hint+'</p>')
   $('resume').insertAdjacentHTML('beforebegin','<p><b>'+m.item[1]+' · '+(m.spent?'Used':'C')+'</b> '+(m.battle&&m.item[0]==='loader'?'Refill the magazine.':m.item[2])+'</p>')
   kit.options(dialog)
  }
  if(!dialog.open)dialog.showModal()
  if($('resume'))$('resume').onclick=()=>dialog.close()
  if($('retry'))$('retry').onclick=()=>location.reload()
  if(kind==='orders'){
   const run=text=>{m.command(text,who);dialog.close()}
   dialog.querySelectorAll('.who button').forEach(b=>b.onclick=()=>{who=b.value;modal('orders')})
   dialog.querySelectorAll('.verbs button').forEach(b=>b.onclick=()=>run(b.value))
   dialog.querySelectorAll('.weapons button').forEach(b=>b.onclick=()=>{m.equip(b.textContent);dialog.close()})
   dialog.querySelector('form').onsubmit=e=>{e.preventDefault();run(dialog.querySelector('input').value)}
  }
 }
 dialog.oncancel=e=>{if(m.result||dialog.dataset.kind==='briefing')e.preventDefault()}
 $('pause').onclick=()=>modal('pause')
 $('orders').onclick=()=>modal('orders')
 $('act').onclick=act
 function press(el,fn){
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);fn(true)}
  el.onlostpointercapture=()=>fn(false)
  el.oncontextmenu=e=>e.preventDefault()
 }

 press($('jump'),on=>{hold=on;if(on)jump=true})
 const stick=$('stick')
 function drag(e){
  const rect=stick.getBoundingClientRect(),r=rect.width/2
  const x=e.clientX-rect.left-r,y=e.clientY-rect.top-r,n=Math.max(r*.74,Math.hypot(x,y))
  stickX=x/n;stickY=-y/n
  stick.firstChild.style.transform='translate('+stickX*r*.63+'px,'+(-stickY*r*.63)+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);drag(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))drag(e)}
 stick.onlostpointercapture=()=>{stickX=stickY=0;stick.firstChild.style.transform=''}
 window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
  if(['Space','Escape','Tab'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  keys.add(e.code)
  switch(e.code){
   case 'Escape':modal('pause');break
   case 'KeyQ':modal('orders');break
   case 'KeyE':act();break
   case 'KeyF':burst=8;break
   case 'KeyR':m.reloadNow();break
   case 'KeyC':m.useItem();break
   case 'KeyG':m.activate();break
   case 'KeyT':kit.toggle();break
   case 'KeyZ':m.battle?.seat();break
   case 'KeyV':m.battle?.mount();break
   case 'KeyB':if(m.battle)m.battle.cycle();else kit.selectFire();break
   case 'KeyK':view.swap();break
   case 'Tab':view.lock();break
   case 'Space':jump=true;break
  }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!dialog.open&&!m.connected)modal('pause')})
 const ctx=$('radar').getContext('2d')
 function radar(q){
  ctx.clearRect(0,0,300,300)
  ctx.save()
  ctx.strokeStyle=id==='vietnam'?'#b8f38f55':id==='marine'?'#82dbff55':'#ffcc7a55'
  ctx.lineWidth=2
  ctx.beginPath()
  if(id==='vietnam'){
   for(let k=30;k<300;k+=40){ctx.moveTo(k,0);ctx.lineTo(k,300);ctx.moveTo(0,k);ctx.lineTo(300,k)}
  }else{
   for(const r of [49,99,143]){ctx.moveTo(150+r,150);ctx.arc(150,150,r,0,2*Math.PI)}
   for(let i=0;i<24;i++){const a=i*Math.PI/12;ctx.moveTo(150+Math.cos(a)*145,150+Math.sin(a)*145);ctx.lineTo(150+Math.cos(a)*(i%6?136:119),150+Math.sin(a)*(i%6?136:119))}
  }
  ctx.stroke()
  ctx.translate(150,150);ctx.rotate(-angle);ctx.scale(operations?1.85:5,operations?1.85:5);ctx.translate(-p.x,-p.z)
  ctx.lineWidth=.45;ctx.strokeStyle='#b7dece88';operations?ctx.strokeRect(-76,-76,152,152):ctx.strokeRect(-25,-26,50,52)
  ctx.fillStyle='#abced44f'
  for(const {x,z,w,d} of m.props)ctx.fillRect(x-w/2,z-d/2,w,d)
  function dot(o,color,size=1.15){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(o.x,o.z,operations?size*2:size,0,Math.PI*2);ctx.fill()
  }
  if(m.battle){
   if(m.battle.rail){
    const t=m.battle.rail
    ctx.fillStyle='#f5c96777';ctx.fillRect(20.5,-75,1,150)
    ctx.fillStyle='#311b1a';ctx.fillRect(18.8,t.z-6.5,4.4,19)
    dot({x:21,z:t.z+7.25},t.reload?'#aaa':'#ffc83a',1.85)
   }
   for(const f of m.battle.flags)dot(f,f.hot?'#ffce43':f.owner===1?'#58cfff':f.owner===-1?'#ff6046':'white',2.6)
   for(const a of s.people)if(!a.enemy&&!a.onFinch&&!a.down)dot(a,'#55bdff',a.armorUnit?2:1)
  }
  for(const o of m.foes)if(!o.down)dot(o,m.jammed?.has(o)?'#92f6ff':m.marked===o?'#fff':'#ff7767',o===m.marked?2:1.15)
  for(const [i,b] of bots.entries())dot(b,b.fall?'#72808c':i?'#ffa854':'#3df5d2')
  if(s.players[1])dot(s.players[1],'#3bdeff',1.8)
  if(operations)for(const i of [0,m.ops.route?2:1,3,4,5].slice(0,m.ops.index))dot(m.ops.sites[i],'#66ffc4')
  if(m.scout)dot(m.scout,'white')
  if(!free){
  ctx.strokeStyle='#ffe380';ctx.lineWidth=.63;ctx.beginPath()
  ctx.arc(q.pt.x,q.pt.z,q.range,0,Math.PI*2);ctx.stroke()
  const n=operations?70/Math.max(70,q.distance):26/Math.max(26,q.distance)
  dot({x:p.x+(q.pt.x-p.x)*n,z:p.z+(q.pt.z-p.z)*n},'#ffe380',1.35)
  }
  ctx.restore()
  ctx.beginPath();ctx.moveTo(150,131);ctx.lineTo(162,165);ctx.lineTo(150,159);ctx.lineTo(138,165);ctx.closePath()
  ctx.fillStyle='white';ctx.fill()
 }
 const goals={vietnam:['scout','Huey'],western:['bank','depot'],marine:['relay','relay']}
 const mark=$('mark'),lock=$('lock'),bar=$('charge'),text=$('act').querySelector('span')
 let prevHp=100,prevTick=-1,damageTime=0
 const report=$('intel'),tags=new Map()
 function contacts(){
  for(const [o,el] of tags)if(!m.s.people.includes(o)){el.remove();tags.delete(o)}
  const placed=[]
  for(const o of s.people){
   const scout=o===m.scout
   const visible=(!m.battle||o.enemy)&&!o.down&&!o.fall&&(scout||o===m.marked||id==='vietnam'&&m.active)
   const t=visible&&screen(o,2.4)
   let label=tags.get(o)
   if(!t){if(label)label.hidden=true;continue}
   if(!label){label=document.createElement('b');report.append(label);tags.set(o,label)}
   const x=clamp(t.x,43,innerWidth-43)
   let y=t.y
   while(placed.some(a=>Math.abs(x-a.x)<88&&Math.abs(y-a.y)<26))y-=26
   placed.push({x,y})
   label.hidden=false;label.style.left=x+'px';label.style.top=y+'px'
   label.className=scout?'ally':''
   put(label,(scout?'Lan':m.marked===o?'Flare':'▼')+' '+Math.ceil(Math.hypot(p.x-o.x,p.z-o.z))+' m')
  }
 }
 function hud(dt){
  const q=m.objective(),hp=Math.ceil(p.hp??100),carry=s.crate.holder===0
  put($('time'),free?m.kos+' KO':clock(Math.ceil(Math.max(0,m.seconds))))
  put($('goal'),id==='marine'&&!free&&m.stage?'Hold the relay':q.title)
  if(free)put($('detail'),q.detail)
  ui.update(q,angle)
  if(m.battle){
   const b=m.battle
   $('board').hidden=!p.armorUnit&&!b.board()
   const v=b.fleet[p.unit],air=v?.kind===2
   iconButton($('board'),v?.c.settled?'reload':v?'exit':'board',v?.c.settled?'Right':v?'Exit':'Board')
   $('board').disabled=!!v&&!v.c.settled&&(air?!v.c.landed:!!v.c.q||Math.abs(v.speed)>3)
   $('swapCrew').hidden=!v||v.crew.length===1
   $('lower').hidden=!air||!!p.duty
   $('jump').hidden=!!p.duty
   put($('jump').querySelector('span'),v?air?'Up':'Brake':'Jump')
   if(v){
    const status=v.transition?'Boarding…':v.c.settled?'Right vehicle':v.c.warning||(air?v.c.landed?'Landed':Math.ceil(v.c.y)+' m':Math.round(Math.abs(v.speed)*3.6)+' km/h')
    put($('detail'),(v.mount==='Horse'?'Rider':p.duty?'Gunner':air?'Pilot':'Driver')+' · '+status)
   }
   if(b.train){
    const t=b.rail
    if(!p.train&&!p.armorUnit&&b.train.near(p)){
     $('board').hidden=false
     iconButton($('board'),'train','Board train')
    }
    if(p.train){
     $('board').hidden=false
     iconButton($('board'),'exit','Jump off')
     $('swapCrew').hidden=!b.train.cab(p)
     iconButton($('swapCrew'),'driver',p.engineer?'Release':'Drive')
     $('jump').hidden=!p.engineer
     put($('jump').querySelector('span'),'Brake')
     const inside=Math.abs(p.deckZ-7.25)<1.85
     put($('goal'),p.engineer?'Throttle · '+Math.round(Math.abs(t.v)*3.6)+' km/h':'Payroll express')
     put($('detail'),p.engineer?'Forward / reverse · Brake to stop':b.train.cab(p)?'Take throttle · Z':t.reload?'Next payroll · '+Math.ceil(t.reload/60)+'s':inside?t.hot?'Contested · clear the car':Math.abs(t.v)<1.5?'Train must move':(t.progress<0?'Red':'Blue')+' · Robbing '+Math.floor(Math.abs(t.progress)/2.4)+'%':'Stand on gold · 4s')
    }else iconButton($('swapCrew'),'seat','Seat')
   }
   b.flags.forEach((f,i)=>{
    const el=$('flags').children[i]
    el.dataset.team=f.hot?'hot':f.owner===1?'blue':f.owner===-1?'red':'neutral'
    el.setAttribute('aria-pressed',String(i===b.pick))
   })
   m.ops.progress=p.train?Math.abs(b.rail.progress)/2.4:Math.abs(q.pt.meter)
  }
  bar.hidden=!operations&&!(id==='marine'&&m.stage);bar.firstChild.style.width=(m.ops?.progress??m.charge)+'%'
  put(text,m.battle?(p.train||p.armorUnit||q.close?'Next flag':input.walk?'Stop':'Go to '+q.pt.letter):q.close?q.action:input.walk?'Stop walking':operations?'Go to sector':'Go to '+goals[id][m.stage?1:0])
  if(hp<prevHp&&!(m.battle&&prevHp>100&&hp<=100)){hit=.32;damageTime=.65}
  damageTime-=dt
  $('damageArc').hidden=damageTime<=0
  if(damageTime>0&&p.hit)$('damageArc').style.transform='translate(-50%,-50%) rotate('+(Math.atan2(-p.hit.dx,p.hit.dz)-angle)+'rad)'
  prevHp=hp;hit=Math.max(0,hit-dt)
  root.style.setProperty('--hit',String(hit))
  put($('health'),String(hp));$('hp').style.width=hp/(p.armorUnit?m.battle.fleet[p.unit].actor.maxHP/100:1)+'%'
  put($('weapon'),m.battle?(m.reload?'Reloading':m.charging?'Charge '+Math.floor(m.charging/66*100)+'%':m.arm.mode)+' · '+m.ammo+' / '+m.reserve:carry?'Carrying payroll':m.reload?(m.gear==='Revolver'?'Loading · '+m.ammo+'/6':'Reloading…'):m.gear+' · '+m.ammo+'/'+m.mag)
  for(const name of ['fire','aim','reload'])$(name).disabled=carry
  $('reload').disabled=(m.battle&&!m.reserve)||carry||!!m.reload||m.ammo===m.mag
  $('power').hidden=!!p.armorUnit
  $('power').disabled=!!m.recover||!!p.armorUnit
  const power=carry?'Cover fire':m.skill
  put($('power').firstChild,power+(m.active?' · '+(id==='marine'?p.barrier+' HP':Math.ceil(m.active/60)+'s'):m.recover?' · '+Math.ceil(m.recover/60)+'s':''))
  $('power').classList.toggle('charged',!!m.active)
  $('magazine').classList.toggle('cylinder',m.gear==='Revolver')
  $('magazine').style.setProperty('--left',(carry?0:m.ammo/m.mag*100)+'%')
  $('magazine').style.setProperty('--step',100/m.mag+'%')
  if(id==='vietnam')contacts()
  put($('notice'),m.ticks-m.noticeAt<155?m.notice:id==='marine'&&!free&&m.stage&&m.wave===1&&!m.shots&&!kit.tracking?'Lock a raider, then hold Fire':'')
  const t=screen(q.pt,2.6)
  mark.hidden=(!operations&&id==='vietnam'&&!free&&!m.stage)||!t||q.close||t.x<22||t.x>innerWidth-22||t.y<82||t.y>innerHeight-100
  if(!mark.hidden){
   mark.style.left=t.x+'px';mark.style.top=t.y+'px';put(mark.lastChild,Math.ceil(q.distance)+' m')
  }
  const target=!carry&&(key('KeyF')||burst)&&m.focus(),aim=target&&screen(target,1.35)
  lock.hidden=!aim
  if(aim){lock.style.left=aim.x+'px';lock.style.top=aim.y+'px'}
  if(m.ticks-prevTick>=3||prevTick<0){radar(q);prevTick=m.ticks}
 }
 const key=key=>Number(keys.has(key))
 let last=0,acc=0
 function frame(now){
  requestAnimationFrame(frame)
  const dt=last?Math.min(.12,(now-last)/1000):.016;last=now
  if(dialog.open){
   if(m.remote&&m.result&&dialog.dataset.kind!=='outcome')modal('outcome')
   return
  }
  gun.set(s.crate.holder!==0&&!p.fall)
  gun.frame(dt,m.shots,p.hitCount||0,!m.reload,kit.moving,false)
  acc+=dt
  while(acc>=1/60&&!m.result){
   const pressed=gun.pressed,ray=gun.ray(m.remaining>0)
   ;(m.remote||m.step)({f:key('KeyW')-key('KeyS')+stickY,r:key('KeyD')-key('KeyA')+stickX,angle,
    descend:lower||key('KeyX'),hold:hold||key('Space'),jump,boost:key('ShiftLeft')||key('ShiftRight')||Math.hypot(stickX,stickY)>.97,
    precision:gun.precision(),pressed,ray,fire:!!ray||key('KeyF')||burst>0})
   burst=Math.max(0,burst-1);jump=false;acc-=1/60
  }
  m.sync?.()
  kit.follow()
  const aerial=p.armorUnit&&m.battle.fleet[p.unit].kind===2
  const zoom=p.armorUnit?(aerial?11:7):0
  if(plan.vehicleView!==zoom&&zoom)view.center(angle,aerial?.33:.18)
  plan.vehicleView=zoom
  angle=view.update(dt,pos.set(p.x,(p.y||0)+(p.armorUnit?(aerial?1.45:.65):0),p.z),-1,[],p.fall)
  cam.updateMatrixWorld()
  if((gun.precision()||kit.tracking||gun.active&&!p.fight&&!input.walk)&&!p.fall&&!p.traverse)p.a=angle
  kit.prepare(dt)
  drawEnv(cam,dt,now)
  drawCrew?.()
  robots.forEach((g,i)=>{
   const b=bots[i]
   g.visible=!kit.occluded.has(b)
   if(b.fall||b.traverse)robotFall(g,b)
   else{g.position.set(b.x,b.y||0,b.z);g.rotation.set(0,-b.a,0)}
   g.userData.animate(b,now,false)
  })
  draw(s,now,view.close?0:-1)
  kits(s,p,view.close,false,kit.occluded)
  kit.render(dt,()=>renderer.render(scene,cam))
  hud(dt)
  if(m.result)modal('outcome')
 }
 // Show the live scene behind the briefing, with no mission time elapsed.
 view.update(.016,pos.set(p.x,p.y||0,p.z),-1,[],p.fall)
 drawEnv(cam,0,performance.now());renderer.render(scene,cam)
 hud(0)
 ui.deploy()
 requestAnimationFrame(frame)
}
