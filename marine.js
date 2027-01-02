import './everfeel.js?v=grove1'
import * as T from './three.module.min.js'
import {riflePoses,sockets} from './brawl-rig.js?v=ops10'
import {presets} from './marine-presets.js?v=ops4'

import {themes} from './theater-presets.js?v=ops5'

const $=id=>document.getElementById(id)
const pref='multiplai:everfeel:'
function get(k){try{return localStorage.getItem(pref+k)}catch{}}
function save(k,v){try{localStorage.setItem(pref+k,v)}catch{}}
const clamp=x=>Math.min(1,Math.max(0,x))

// Short synthetic weapon transients. No audio context until a gesture.
function synth(id,m){
 let audio,bus,noise
 const sounds={shot:[670,84,.113,.13],impact:[1240,440,.065,.058],down:[320,48,.22,.17],
  absorb:[170,620,.132,.095],shield:[154,790,.29,.1],cell:[630,1720,.094,.068],wave:[105,64,.31,.105]}
 const west=id==='western',jungle=id==='vietnam'
 if(west)Object.assign(sounds,{shot:[170,39,.26,.27],impact:[408,100,.087,.108],down:[161,51,.18,.15],
  quickdraw:[1280,430,.119,.096],cover:[485,190,.21,.109],round:[1040,605,.047,.091],cell:[725,203,.076,.103]})
 if(jungle)Object.assign(sounds,{shot:[232,68,.112,.19],impact:[318,120,.08,.075],down:[183,62,.14,.094],
  recon:[690,990,.156,.078],cell:[812,265,.081,.084]})
 function unlock(){
  if(!window.AudioContext)return
  try{
   if(!audio){
    audio=new AudioContext()
    if(west||jungle){
     noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.31),audio.sampleRate)
     const data=noise.getChannelData(0)
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    bus=audio.createGain();bus.gain.value=.55;bus.connect(audio.destination)
   }
   if(audio.state==='suspended')audio.resume().catch(()=>{})
  }catch{}
 }
 function play(name){
  if(!bus||audio.state!=='running')return
  const charged=name==='shot'&&m.arm?.mode==='Charge'
  const [from,to,duration,gain]=charged?(id==='marine'?[1460,42,.32,.22]:[425,98,.15,.12]):name==='shot'&&m.p.armorUnit?[145,34,.114,.23]:sounds[name],t=audio.currentTime
  if(noise){
   // A short rifle crack versus a longer, lower revolver report. Use the
   // same noise buffer for the much quieter steel action and latch.
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain()
   const shot=name==='shot'&&!charged,span=shot?(west?.298:.116):Math.min(duration,.067)
   src.buffer=noise;filter.type=shot?'lowpass':'bandpass'
   filter.frequency.setValueAtTime(shot?(west?2600:5200):3200,t)
   filter.frequency.exponentialRampToValueAtTime(shot?320:890,t+span)
   vol.gain.setValueAtTime(shot?.36:.104,t)
   vol.gain.exponentialRampToValueAtTime(.0001,t+span)
   src.connect(filter);filter.connect(vol);vol.connect(bus);src.start(t);src.stop(t+span)
   src.onended=()=>{src.disconnect();filter.disconnect();vol.disconnect()}
  }
  const wave=audio.createOscillator(),env=audio.createGain()
  bus.gain.value=.55
  wave.type=name==='shot'||name==='down'?'triangle':'sine'
  wave.frequency.setValueAtTime(from,t);wave.frequency.exponentialRampToValueAtTime(to,t+duration)
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+.005)
  env.gain.exponentialRampToValueAtTime(.0001,t+duration)
  wave.connect(env);env.connect(bus);wave.start(t);wave.stop(t+duration+.01)
  wave.onended=()=>{wave.disconnect();env.disconnect()}
 }
 return {unlock,play,stop(){if(bus)bus.gain.value=0},dispose(){audio?.close().catch(()=>{})}}
}

export function scenarioKit(m,view,gun,cam,renderer,root,notify){
 const {p,id}=m,west=id==='western',jungle=id==='vietnam',space=id==='marine'
 const hint=m.battle?'Auto fires while held. Tap once per Semi shot or Burst. Hold Charge, then release. Aim and stop moving to tighten spread.':west?'Tap Fire during a reload to use the rounds already loaded. Quickdraw refills the cylinder. Cover fire is ready at pickup.':jungle?'B or Burst switches between steady fire and a three-round burst. Aim for a closer view and use Recon to locate the patrol.':'Hold Fire to shoot. Shield accelerates transmission.'
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let enabled=get('1')!=='off',sound=get('sound')!=='false',reduced=get('marineMotion')==='reduced'
 const moving=()=>enabled&&!motion.matches&&!reduced
 const audio=synth(id,m),unlock=()=>{if(enabled&&sound)audio.unlock()}
 window.addEventListener('pointerdown',unlock,true)
 window.addEventListener('keydown',unlock,true)
 root.querySelector('.loadout').insertAdjacentHTML('beforeend','<button id="track" aria-pressed="false">Lock <kbd>T</kbd></button>')
 root.insertAdjacentHTML('beforeend','<div id="pulseFX" aria-hidden="true"></div><div id="targetRing" hidden></div><div id="cellMeter" hidden><i></i></div>')
 const layer=$('pulseFX'),marker=$('targetRing'),meter=$('cellMeter'),track=$('track')
 const help=root.querySelector('.help')
 help.textContent='WASD move · Left fire · Right aim · T lock · R reload · K shoulder · F assist · Tab mouse'
 if(jungle&&!m.battle)track.insertAdjacentHTML('afterend','<button id="selectFire" aria-pressed="false">Burst <kbd>B</kbd></button>')
 const selector=$('selectFire')
 function selectFire(){
  if(m.battle||!jungle||m.gear!=='Service rifle')return
  m.burstMode=!m.burstMode
  if(!m.burstMode)m.cancelBurst()
  selector.setAttribute('aria-pressed',String(m.burstMode))
  notify(m.burstMode?'Three-round bursts · Tap Fire':'Steady fire · Hold Fire')
 }
 if(selector)selector.onclick=selectFire
 const point=new T.Vector3(),occluded=new Set()
 // Only suppress allies between the lens and the player. Suppress their
 // equipment in the same render pass, without removing anyone from combat.
 function clearSight(){
  const depth=o=>-point.set(o.x,(o.y||0)+1.1,o.z).applyMatrix4(cam.matrixWorldInverse).z
  const limit=depth(p)
  for(const b of m.bots){
   const z=depth(b),pad=occluded.has(b)?.18:0
   if(z>-.4&&z<limit-.32+pad&&Math.abs(point.x)<1.13+pad&&Math.abs(point.y)<1.4)occluded.add(b)
   else occluded.delete(b)
  }
 }
 function project(el,at){
  point.copy(at).project(cam)
  el.hidden=point.z>1||point.z< -1||Math.abs(point.x)>1.08||Math.abs(point.y)>1.08
  if(!el.hidden)el.style.transform='translate('+Math.round((1+point.x)*innerWidth/2)+'px,'+Math.round((1-point.y)*innerHeight/2)+'px)'
 }
 // EverFeel drives a maximum of six short screen-space motifs. No second
 // WebGL render, global filters or writes to gameplay transforms.
 function burst({context:{name,at}}){
  const el=document.createElement('i')
  el.className=name;layer.append(el)
  return {draw({t,reduce}){
   if(at)project(el,at)
   el.style.opacity=String(clamp((1-t)*1.8))
   el.style.setProperty('--pulse',String(reduce?1:.62+.83*t))
  },dispose(){el.remove()}}
 }
 const api=globalThis.EverFeel(T)
 const fx=api.connectGame({version:1,bindings:{scene:'scene',camera:'cam',renderer:'renderer'},routes:{}},
  {scene:new T.Scene(),cam,renderer},{overlay:layer,maxActive:6,muted:true,reducedMotion:!moving(),adapters:{'particle-burst':burst}})
 for(const [key,timeline] of space?presets:themes)if(key.startsWith(id+'.'))fx.bind(key,timeline)
 let serial=0
 function cue(name,at){
  if(!enabled)return
  if(sound)audio.play(name)
  if(moving()||name==='impact'||name==='down'||name==='absorb')
   fx.play(id+'.'+name,{name,at,eventId:id+'/'+(++serial)})
 }
 function reset(){
  fx.stop();layer.replaceChildren();audio.stop()
  fx.setEnabled(enabled);fx.setReducedMotion(!moving())
  root.classList.toggle('steady',!moving())
 }
 motion.addEventListener('change',reset);reset()
 let locked=null,look=0
 function setLock(o){
  if(!o&&m.selected===locked)m.selected=null
  locked=o;look=view.lookVersion
  view.track(o)
  marker.hidden=!o;track.setAttribute('aria-pressed',String(!!o))
  track.firstChild.nodeValue=o?'Release ':'Lock '
 }
 function toggle(){
  if(!gun.active||m.s.crate.holder===0)return
  if(locked){setLock(null);return}
  const o=m.focus()
  if(!o){notify('No clear target · Move closer or leave cover');return}
  m.selected=o;setLock(o)
 }
 track.onclick=toggle
 function follow(){
  if(!locked)return
  if(!gun.active||look!==view.lookVersion||p.fall||m.focus()!==locked){setLock(null);return}
  view.track(locked)
 }
 const rig={west,jungle,quick:0,hand:1,stride:0,forward:1,side:0,kick:0,load:0,cell:0,aim:0,tilt:0}
 let x=p.x,z=p.z,phase=0,shots=0,reload=0,wave=0,barrier=0,active=0,ammo=m.ammo,gear=m.gear
 const hits=new WeakMap()
 function prepare(dt){
  clearSight()
  const main=m.battle?!p.armorUnit&&m.arm.mode!=='Charge':m.gear===m.info.gear
  if(selector){selector.hidden=!main;selector.setAttribute('aria-pressed',String(m.burstMode))}
  track.hidden=m.s.crate.holder===0
  gun.setAimFov(m.battle&&m.role===3&&!p.armorUnit?29:main&&jungle?35:main&&west?48:43)
  if(!main||!p.kit.weapon||track.hidden||p.fall||p.air||p.traverse)riflePoses.delete(p)
  else riflePoses.set(p,rig)
  const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
  x=p.x;z=p.z
  phase+=Math.min(d,1)*2.7
  if(d>.0001){
   rig.forward=(dx*Math.sin(p.a)-dz*Math.cos(p.a))/d
   rig.side=(dx*Math.cos(p.a)+dz*Math.sin(p.a))/d
  }
  rig.hand=view.shoulder
  rig.stride=Math.sin(phase)*Math.min(1,d/Math.max(.001,dt*3))
  rig.kick=moving()?(shots<m.shots?(m.battle&&m.arm.mode==='Auto'?.6:1):rig.kick*Math.exp(-(west?12:jungle?29:24)*dt)):0
  const f=m.reload?clamp(1-m.reload/(m.loadTime||72)):1
  rig.quick=west&&m.active?1:0
  rig.load=moving()?clamp(Math.min(f*5,(1-f)*4)):0
  rig.cell=moving()?Math.sin(clamp((f-.15)/.62)*Math.PI)**2:0
  if(west&&m.reload&&moving())rig.cell=rig.load*Math.sin(Math.PI*(m.loadTime-m.reload)/12)**2
  rig.aim+=((gun.precision()?1:0)-rig.aim)*(1-Math.exp(-18*dt))
  rig.tilt=gun.precision()||locked||!p.walking?Math.max(-.7,Math.min(.7,cam.rotation.x)):0
  if(locked)project(marker,{x:locked.x,y:(locked.y||0)+1.1,z:locked.z})
  meter.hidden=!m.reload&&!m.charging
  if(m.charging)meter.firstChild.style.width=(100*m.charging/66)+'%'
  if(m.reload)meter.firstChild.style.width=(100*f)+'%'
  const hp=p.barrier||0
  if(m.active>active)cue(space?'shield':jungle?'recon':track.hidden?'cover':'quickdraw')
  else if(m.active&&hp<barrier)cue('absorb')
  active=m.active;barrier=hp
  if(space&&m.wave>wave)cue('wave')
  wave=m.wave
  if(west&&m.reload&&m.ammo>ammo)cue('round')
  if(reload&&!m.reload&&m.ammo===m.mag&&gear===m.gear&&!(west&&m.active))cue('cell')
  ammo=m.ammo;gear=m.gear
  reload=m.reload
  for(const o of m.foes){
   if(!o.hit||hits.get(o)===o.hit.id||o.hit.blocked)continue
   hits.set(o,o.hit.id)
   cue(o.hit.ko?'down':'impact',{x:o.x,y:(o.y||0)+1.28,z:o.z})
  }
 }
 function render(dt,draw){
  if(shots<m.shots){
   const socket=riflePoses.has(p)&&sockets.get(p)?.weapon
   if(socket&&Number.isFinite(p.y)){
    const muzzle=new T.Vector3(0,.09,west?-.56:jungle?-1.16:-.99).applyMatrix4(socket)
    muzzle.x=p.x+(muzzle.x-p.x)*.84;muzzle.y=p.y+(muzzle.y-p.y)*.89;muzzle.z=p.z+(muzzle.z-p.z)*.84
    cue('shot',muzzle)
   }else if(enabled&&sound&&(m.battle||m.gear!=='Hunting bow'))audio.play('shot')
  }
  shots=m.shots
  fx.render(Math.min(dt,.045),draw)
 }
 function options(dialog){
  const row=document.createElement('div')
  row.className='marinePrefs'
  for(const [key,label,initial,apply] of [
   ['effects','EverFeel',enabled,v=>{enabled=v;save('1',v?'on':'off')}],
   ['audio','Sound FX',sound,v=>{sound=v;save('sound',String(v))}],
   ['reduce','Reduce motion',reduced||motion.matches,v=>{reduced=v;save('marineMotion',v?'reduced':'full')}]
  ]){
   const el=document.createElement('button');el.textContent=label;el.id='marine-'+key
   el.disabled=key==='reduce'&&motion.matches
   el.setAttribute('aria-pressed',String(initial))
   el.onclick=()=>{const v=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',String(v));apply(v);reset();unlock()}
   row.append(el)
  }
  $('resume').before(row)
 }
 function stop(){m.cancelBurst();setLock(null);reset();rig.kick=0;riflePoses.delete(p)}
 window.addEventListener('pagehide',e=>{
  stop()
  if(e.persisted)return
  fx.dispose();audio.dispose()
  motion.removeEventListener('change',reset)
  window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true)
 },{once:false})
 return {hint,selectFire,occluded,get moving(){return moving()},get tracking(){return !!locked},toggle,follow,prepare,render,options,stop}
}
