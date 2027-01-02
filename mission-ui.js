import {kits} from './mission-gear.js?v=ops8'

const $=id=>document.getElementById(id)
const put=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const glyphs={
 medical:'M3 7h18v13H3zM9 7V4h6v3m-3 4v5m-2.5-2.5h5',
 signal:'M4 20l9-9 3 3-9 9zM12 7l-2-4m7 5 4-4m-3 7 4 1',
 tonic:'M9 3h6M10 3v6l-4 4v7q6 3 12 0v-7l-4-4V3M7 15h10',
 loader:'M12 2l9 5v10l-9 5-9-5V7zM9 9h.1m5.9 0h.1m-6.1 6h.1m5.9 0h.1M12 6h.1m-.1 12h.1',
 cap:'M5 5h14v16H5zM9 2h6m-2 6-4 6h6l-3 4',
 emp:'M9 8a5 5 0 0 0 0 8m6-8a5 5 0 0 1 0 8M6 4a10 10 0 0 0 0 16M18 4a10 10 0 0 1 0 16M12 11v2',
 scout:'M3 17 6 6h4l1 11a4 4 0 1 1-8 0Zm10 0 1-11h4l3 11a4 4 0 1 1-8 0ZM4 15h6m4 0h6M11 11h2',
 badge:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 relay:'M12 4v17m-5 0 5-13 5 13M7 5a6 6 0 0 0 0 7m10-7a6 6 0 0 1 0 7M4 2a10 10 0 0 0 0 13M20 2a10 10 0 0 1 0 13'
}
function art(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyphs[k]+'"/></svg>'}
const themes={
 vietnam:{symbol:'scout',log:'Field orders',start:'Deploy',team:'Radio',equipment:'Field pouch',steps:['Use Recon to find Lan by the radio hut.','Clear the trail, rescue Lan and escort her to the Huey.'],tip:'Burst fires three rounds per tap. Keep Lan close at extraction.'},
 western:{symbol:'badge',log:'Sheriff’s dispatch',start:'Ride out',team:'Posse',equipment:'Saddlebag',steps:['Clear the bank before picking up the strongbox.','Call Cover fire with your hands full. Return the payroll to the train.'],tip:'Quickdraw refills your six-shooter. Cover fire is ready at pickup.'},
 marine:{symbol:'relay',log:'Orbital command',start:'Launch',team:'Comms',equipment:'Suit module',steps:['Activate the relay and stay inside its ring.','Repel three waves. Shield doubles upload speed in the ring.'],tip:'Lock a raider and strafe. Face raider turns toward the nearest threat.'}
}

export function missionUI(m,root,dialog,poster,level,menu,icon){
 const {id,info,free,p}=m,t=themes[id],west=id==='western',space=id==='marine'
 const touch=matchMedia('(pointer:coarse)').matches
 const choices=kits[id]
 const pack=document.createElement('button')
 pack.id='pack';pack.onclick=m.useItem
 $('act').after(pack)
 $('orders').innerHTML=art(t.symbol)+'<span>'+t.team+'</span><kbd>Q</kbd>'
 $('orders').setAttribute('aria-label',t.team+' · Squad orders')
 root.querySelector('.brief').insertAdjacentHTML('beforeend','<div id="route">'+art(t.symbol)+'<b></b><span></span></div>')
 const route=$('route'),state=route.querySelector('b'),value=route.querySelector('span')
 const pace=root.querySelector('.tracking')
 pace.insertAdjacentHTML('beforeend','<small id="bearing"></small>')
 const bearing=$('bearing')
 const compass=['N','NE','E','SE','S','SW','W','NW']
 const helpBar=root.querySelector('.help')
 const baseHelp=helpBar.textContent
 const drill=['Start a drill to spawn three opponents.','Open '+t.team+' to switch weapons. End the drill to reset the range.']
 function deploy(){
  const steps=m.battle?['You are Blue. Capture A, B and C by standing in their rings. A majority drains enemy tickets.','Infantry cost 1 ticket, vehicles cost 4. Refill at friendly flags. Board your vehicle at spawn or let its driver take it.']:m.ops?['Capture five sectors in ten minutes. Stay in the ring and clear every wave.','Choose a second sector. Your route changes the rest of the fight.']:free?drill:t.steps
  dialog.dataset.kind='briefing'
  dialog.setAttribute('aria-labelledby','operation')
  dialog.innerHTML='<div class="illustration">'+poster(id)+'<a href="'+menu+'" aria-label="All modes">‹ &nbsp;All modes</a><div><small>'+info.region+' · '+level+'</small><h2 id="operation">'+(m.ops?.name||info.name)+'</h2></div></div>'+
   '<div class="manifest"><small>'+art(t.symbol)+t.log+'</small><ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
   '<small>'+t.equipment+' · Choose one</small><div class="picks">'+choices.map(([key,label,desc],i)=>'<button type="button" aria-pressed="'+(!i)+'">'+art(key)+'<strong>'+label+'</strong><span>'+(m.battle&&key==='loader'?'Refill your current magazine.':m.ops&&key==='tonic'?'Restore 40 HP.':desc)+'</span></button>').join('')+'</div>'+
   '<p class="instructions"><b>'+(m.battle?'Select a class':info.gear)+' · '+m.skill+'</b><br>'+(touch?'Drag to look. Tap Lock and hold Fire, or tap an enemy to shoot. Tap gear to use it.':'WASD move · T lock · Left click fire · F assist · G ability · C item · E interact')+'</p>'+
   '<button class="primary" id="deploy">'+(free?'Enter range':t.start)+' '+icon('arrow')+'</button></div>'
  const buttons=[...dialog.querySelectorAll('.picks button')]
  function choose(i){
   if(!m.choose(i))return
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   const [key,title,desc]=m.item
   pack.innerHTML=art(key)+'<span>'+title+'</span><kbd>C</kbd>'
   pack.title=title+' · '+desc
   pack.setAttribute('aria-label',pack.title)
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i))
  choose(0)
  if(m.battle){
   dialog.querySelector('ol').insertAdjacentHTML('afterend','<small>Choose your class</small><div class="picks" id="roles">'+m.battle.arms.slice(0,4).map((a,i)=>'<button aria-pressed="'+(!i)+'"><strong>'+a.role+'</strong><span>'+a.name+' · '+a.mode+'</span><span>'+a.perk+'</span></button>').join('')+'</div>')
   const roles=[...dialog.querySelectorAll('#roles button')]
   const hints={Auto:'Hold fire',Semi:'Tap each shot',Charge:'Hold to draw, release to fire',Burst:'Tap for three rounds'}
   const select=i=>{
    m.battle.select(i)
    roles.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
    dialog.querySelector('.instructions b').textContent=m.arm.name+' · '+hints[m.arm.mode]
   }
   roles.forEach((el,i)=>el.onclick=()=>select(i));select(0)
   dialog.querySelector('#roles').insertAdjacentHTML('afterend','<div class="fleetPick"><label>Deploy<select id="ride"><option value="-1">On foot</option>'+m.battle.fleet.slice(0,4).map(v=>'<option value="'+v.kind+'">'+v.name+'</option>').join('')+'</select></label><label>Seat<select id="station" disabled><option>Driver</option><option>Gunner</option></select></label></div><p id="driveHint"></p>')
   $('ride').onchange=$('station').onchange=()=>{
    m.vehicle=Number($('ride').value);m.gunner=!!$('station').selectedIndex
    $('station').disabled=m.vehicle<0
    $('station').options[0].text=m.vehicle===2?'Pilot':'Driver'
    $('driveHint').textContent=m.vehicle<0?'':m.gunner?'Your NPC drives. Aim and fire, or swap seats.':m.vehicle===2?'Space / Up to climb · X / Down to land · A/D turn':'W/S throttle · A/D steer · Space brake · Z change seat'
    m.sendVehicle?.()
   }
   import('./operation-link.js?v=ops9').then(({lobby})=>{if(dialog.dataset.kind==='briefing'&&!m.ticks)lobby(m,dialog)})
  }else if(m.ops){
   const o=m.ops
   dialog.querySelector('ol').insertAdjacentHTML('afterend','<div id="branches" class="picks">'+o.choices.map((label,i)=>'<button aria-pressed="'+(!i)+'"><strong>'+label.split(' · ')[0]+'</strong><span>'+label.split(' · ')[1]+'</span></button>').join('')+'</div>')
   const options=[...dialog.querySelectorAll('#branches button')]
   options.forEach((b,i)=>b.onclick=()=>{o.route=i;options.forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)))})
   import('./operation-link.js?v=ops9').then(({lobby})=>{if(dialog.dataset.kind==='briefing'&&!m.ticks)lobby(m,dialog)})
  }
  $('deploy').onclick=()=>{
   if(m.battle&&!m.remote){m.battle.deploy();if(m.partner)m.battle.deploy(m.partner)}
   dialog.removeAttribute('aria-labelledby')
   dialog.close()
   document.activeElement?.blur()
  }
  dialog.showModal()
  $('deploy').focus({preventScroll:true})
  dialog.scrollTop=0
 }
 function update(q,angle){
  const carried=m.s.crate.holder===0
  const metres=Math.ceil(q.distance)+' m'
  const timer=Math.ceil((m.until-m.ticks)/60)
  const remaining=m.foes.reduce((n,o)=>n+(!o.down&&!o.fall?1:0),0)
  const shield=p.barrier||0
  const dir=(Math.round(angle*180/Math.PI)%360+360)%360
  put(bearing,space?m.jammed?'JAM '+timer+'s':m.active?'SHIELD '+Math.ceil(m.active/60)+'s':'RADAR':west?compass[Math.round(dir/45)%8]+' · '+(free?'Range':metres):compass[Math.round(dir/45)%8]+' '+String(dir).padStart(3,'0')+'°')
  if(m.battle){
   const [blue,red]=m.battle.tickets
   put(state,'BLUE '+blue)
   put(value,'RED '+red)
   if(!m.spent)pack.disabled=!!p.armorUnit
  }else if(m.ops){
   const o=m.ops
   put(state,Math.min(5,o.index+1)+'/5 · '+Math.floor(o.progress)+'%')
   put(value,o.tickets+' lives · '+Math.ceil(q.distance)+' m')
   if(!m.spent&&pack.disabled){pack.disabled=false;put(pack.querySelector('span'),m.item[1])}
  }else if(free){
   put(state,'Range · '+m.wave);put(value,remaining+' active')
  }else if(space){
   put(state,m.stage?'Wave '+m.wave+' / 3':'Relay · '+metres)
   put(value,shield?'Shield '+shield:m.stage?remaining+' hostile'+(remaining===1?'':'s'):'Offline')
  }else if(west){
   put(state,carried?'Bank ✓ → Depot':'Bank  →  Depot')
   put(value,carried?'In hand':'At bank')
  }else{
   put(state,m.stage?'Lan · '+Math.ceil(Math.hypot(p.x-m.scout.x,p.z-m.scout.z))+' m':'Scout · '+metres)
   put(value,m.stage?'Huey · '+metres:m.active?'Recon '+Math.ceil(m.active/60)+'s':remaining+' hostile'+(remaining===1?'':'s'))
  }
  if(m.spent){
   pack.disabled=true;put(pack.querySelector('span'),timer>0?timer+'s':'Used')
  }else if(!m.battle&&west&&m.item[0]==='loader')pack.disabled=carried||m.gear!=='Revolver'
  if(carried!==root.classList.contains('hauling')){
   root.classList.toggle('hauling',carried)
   if(carried){
    $('power').title='Call Pip and Bolt to engage the outlaws'
    $('fire').before($('power'))
   }else{
    $('reload').before($('power'))
   }
  }
  const help=carried?'G cover fire · Q posse orders · E follow the route · Shift sprint':baseHelp
  put(helpBar,help)
  if(!free){
   const detail=m.ops?q.detail:space?(!m.stage?'Move to the ring and activate the relay.':q.close?'Upload '+Math.floor(m.charge)+'% · Link '+Math.ceil(m.link)+'%':'Return to the ring · Link '+Math.ceil(m.link)+'%'):
    west?carried?(m.active?'Posse firing · Head for the train.':m.recover?'Keep moving toward the depot.':'Call Cover fire and move to the train.'):q.close?'Pick up the box when the street is clear.':m.shots?'Clear the street before pickup.':'Lock an outlaw before approaching.':
    m.stage?q.close?q.detail:'Stay with Lan on the way to the Huey.':q.close?'Rescue Lan at the hut.':m.marked?'Pip and Bolt are engaging the marked target.':m.active?'Lock a marked patrol member.':m.recover?'Follow the trail to the radio hut.':'Use Recon to locate the patrol.'
   put($('detail'),detail)
  }
 }
 function debrief(){
  const status=m.battle?m.arm.role||'Vehicle':m.ops?m.ops.index+'/5 sectors · '+m.wave+' waves':space?Math.floor(m.charge)+'% sent':west?m.result.ok?'Payroll delivered':m.stage?'Payroll recovered':'Payroll at bank':m.result.ok?'Lan evacuated':m.stage?'Lan rescued':'Lan missing'
  return '<div class="debrief">'+art(t.symbol)+status+'<span>'+m.item[1]+(m.spent?' used':' unused')+'</span></div>'
 }
 return {deploy,update,t,debrief}
}
