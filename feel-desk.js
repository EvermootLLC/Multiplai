import {effects,timelines} from './feel-catalog.js?v=brawl1'

const categories=[...new Set(effects.map(e=>e.category))]
const routes=new Map(effects.map(e=>[e.id,Object.entries(timelines).filter(([,t])=>t.ids.includes(e.id))]))
export function feelDesk(option,toggle,{enable,clear,preview,reset,sound,rumble}){
 const menu=document.createElement('dialog')
 menu.id='feelDesk'
 menu.setAttribute('aria-label','EverFeel effects')
 menu.innerHTML=`
  <header><div><strong>EverFeel</strong><small>205 effects · 22 categories</small></div>
   <button class="switch" aria-label="Enable EverFeel" type="button"></button>
   <button class="close" aria-label="Close effects" type="button">×</button>
  </header>
  <section class="filters">
   <input type="search" placeholder="Search effects" aria-label="Search effects">
   <select aria-label="Effect category"></select>
  </section>
  <section class="results" aria-label="Effects"></section>
  <section class="detail">
   <div class="caption"><small></small><button class="prev" aria-label="Previous effect">‹</button><button class="next" aria-label="Next effect">›</button></div>
   <strong class="title"></strong><p class="description"></p>
   <div class="buttons"><button class="try">Play effect</button><button class="whole">Play cue</button></div>
   <select class="routes" aria-label="Game cue"></select>
   <footer><label><input type="checkbox" class="sound"> Sound</label>
    <label><input type="checkbox" class="rumble"> Vibration</label>
    <small class="status" role="status"></small></footer>
  </section>`
 const launch=document.createElement('button')
 launch.id='feelLibrary';launch.type='button'
 launch.textContent='Browse effects · 205'
 option.after(launch)
 document.body.append(menu)
 const get=q=>menu.querySelector(q)
 const list=get('.results'),cat=get('.filters select'),term=get('input[type=search]'),cues=get('.routes')
 const status=get('.status'),power=get('.switch'),audio=get('.sound'),pulse=get('.rumble')
 let matches=effects,selected=effects[0],previousMenu=null
 function sync(){
  power.textContent=toggle.checked?'ON':'OFF'
  power.setAttribute('aria-pressed',String(toggle.checked))
  audio.checked=sound.get()
  pulse.checked=rumble.get()
  pulse.disabled=!navigator.vibrate
  if(pulse.disabled)pulse.parentElement.title='Vibration unavailable on this device'
  status.textContent=toggle.checked?'':'Effects off'
 }
 power.onclick=()=>enable(!toggle.checked)
 audio.onchange=()=>{sound.set(audio.checked);sync()}
 pulse.onchange=()=>{rumble.set(pulse.checked);sync()}
 cat.add(new Option('All categories',''))
 for(const name of categories)cat.add(new Option(name,name))
 function select(effect,scroll=false){
  if(!effect)return
  selected=effect
  for(const b of list.children)b.setAttribute('aria-pressed',String(+b.value===effect.id))
  get('.caption small').textContent=effect.category+'  ·  '+(matches.indexOf(effect)+1)+' / '+matches.length
  get('.title').textContent=effect.name
  get('.description').textContent=effect.description
  cues.replaceChildren()
  for(const [key,t] of routes.get(effect.id))cues.add(new Option(t.name,key))
  if(scroll){
   const row=list.querySelector('[aria-pressed=true]')
   if(row)list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2
  }
  sync()
 }
 function filter(){
  const q=term.value.trim().toLowerCase()
  matches=effects.filter(e=>(!cat.value||cat.value===e.category)&&
   (!q||[e.key,e.name,e.category,String(e.id).padStart(3,'0'),...routes.get(e.id).map(([,t])=>t.name)].join(' ').toLowerCase().includes(q)))
  list.replaceChildren()
  for(const effect of matches){
   const btn=document.createElement('button')
   btn.type='button';btn.value=effect.id;btn.dataset.effect=effect.key
   const index=document.createElement('span')
   index.textContent=String(effect.id).padStart(3,'0')
   btn.append(index,document.createTextNode(effect.name))
   btn.onclick=()=>{select(effect);play(false)}
   list.append(btn)
  }
  get('.detail').hidden=!matches.length
  if(matches.length)select(matches.includes(selected)?selected:matches[0],true)
  else list.textContent='No matching effects'
 }
 function play(whole){
  if(!toggle.checked){status.textContent='Effects off';return}
  if(!whole&&selected.mode==='sound'&&!sound.get()){status.textContent='Sound off';return}
  if(!whole&&selected.mode==='sound'&&sound.mutedByGame()){status.textContent='Muted in Settings';return}
  const ok=preview(selected,whole?cues.value:null)
  status.textContent=ok?(whole?'Game cue':'Preview'):'Unavailable'
 }
 function step(d){
  select(matches[(matches.indexOf(selected)+d+matches.length)%matches.length],true)
  play(false)
 }
 get('.prev').onclick=()=>step(-1)
 get('.next').onclick=()=>step(1)
 get('.try').onclick=()=>play(false)
 get('.whole').onclick=()=>play(true)
 term.oninput=cat.onchange=filter
 launch.onclick=()=>{
  previousMenu=launch.closest('dialog[open]')
  previousMenu?.close()
  document.exitPointerLock?.()
  reset();menu.showModal();filter()
  get('.try').focus({preventScroll:true})
 }
 get('.close').onclick=()=>menu.close()
 menu.addEventListener('keydown',e=>{
  if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing&&e.target!==term&&e.target.tagName!=='SELECT'){
   e.preventDefault();e.stopPropagation();enable(!toggle.checked)
  }
 })
 menu.addEventListener('close',()=>{
  clear();reset()
  if(previousMenu&&!previousMenu.open)previousMenu.showModal()
  launch.focus({preventScroll:true})
 })
 sync()
 return {menu,sync,launch}
}
