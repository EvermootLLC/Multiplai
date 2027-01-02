import {minimap} from './minimap.js?v=ops12'
import {icon,loaf} from './quay-icons.js?v=hud7'
import {parcel,parcels} from './land.js?v=plots1'

const $=id=>document.getElementById(id)
const key='quay:player-settings:1'
const touch=globalThis.matchMedia?.('(pointer:coarse)').matches
const defaults={zoom:100,look:100,quality:'balanced',shadows:'auto',quiet:false,minimap:true,hints:true,invert:false}
export const prefs={...defaults}
try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}')
 for(const k in defaults)if(typeof saved[k]===typeof defaults[k])prefs[k]=saved[k]
}catch{}
function button(node,k,label,shortcut){
 node.setAttribute('aria-label',label)
 node.innerHTML=icon(k)+'<span>'+label+'</span>'+(shortcut?'<kbd>'+shortcut+'</kbd>':'')
}
const put=(node,text)=>{if(node.textContent!==text)node.textContent=text}
export function shell({plan,stop,resize,send,registry,view}){
 const nav=document.querySelector('nav')
 button($('stations'),'stations','Stations','L')
 button($('commands'),'talk','Commands','C')
 button($('inspect'),'stats','Stats','F2')
 button($('shoulder'),'camera','Switch camera shoulder')
 button($('jump'),'jump','Jump')
 button($('sprint'),'run','Sprint')
 const site=$('chooseSite')
 button(site,'house','Place a building')
 site.title='Place a building'
 const more=document.createElement('button')
 more.id='preferences';button(more,'gear','Settings');nav.append(more)
 const map=$('quayTip')
 map.insertAdjacentHTML('beforeend',icon('map')+'<em>Map <kbd>O</kbd></em>')
 map.ariaLabel='Open map'
 const radar=minimap(plan,()=>map.click())
 const funds=document.createElement('button')
 funds.id='funds';funds.ariaLabel='Wallet and property registry'
 funds.title='Wallet and property registry'
 funds.innerHTML=icon('coin')+'<b>60</b><small>cr</small>'
 funds.onclick=()=>registry.show()
 nav.prepend(funds)
 const card=$('firstOrder')
 card.querySelector('.primary').insertAdjacentHTML('afterbegin',icon('road'))
 card.querySelector('header').insertAdjacentHTML('beforeend',loaf)
 const bar=document.createElement('div')
 bar.id='hotkeys'
 const action=document.createElement('button')
 action.id='focusAction';action.hidden=true
 const status=document.createElement('div')
 status.id='crewStatus';status.setAttribute('role','status')
 document.body.append(bar,action,status)
 const menu=document.createElement('dialog')
 menu.id='settings'
 menu.ariaLabel='Player settings'
 menu.innerHTML='<header><strong>Player settings</strong><button aria-label="Close settings">×</button></header>'+
 '<section class="saveRow"><span role="status">On this device</span><button id="saveNow">Save now</button></section>'+
 '<small>Progress resets with each game update.</small>'+
 '<label>Graphics<select name="quality"><option value="high">High · full motion</option><option value="balanced">Balanced · HDR</option><option value="fast">Performance</option><option value="low">Battery saver</option></select></label>'+
 '<label>Shadows<select name="shadows"><option value="auto">Auto</option><option value="light">Light</option><option value="soft">Soft</option><option value="off">Off</option></select></label>'+
 '<p id="renderHint"></p>'+
 '<label>Look speed <output></output><input name="look" type="range" min="40" max="180" step="10"></label>'+
 '<label>View distance <output></output><input name="zoom" type="range" min="65" max="150" step="5"></label>'+
 '<label>Invert Y axis<input name="invert" type="checkbox"></label>'+
 '<label>Minimap<input name="minimap" type="checkbox"></label>'+
 '<label>Control hints<input name="hints" type="checkbox"></label>'+
 '<label>Mute work sounds<input name="quiet" type="checkbox"></label>'+
 '<section class="actions"><button id="centerCam">Recenter view</button><button id="restorePrefs">Restore defaults</button></section>'+
 '<details><summary>Controls and shortcuts</summary><p>Use shared vehicles and cars you or your squad own. Right-click your car to change sharing. Open Camp crew and choose Ride along to join a delivery. Exit at a stop with E.</p><p>Right-click a character, vehicle, building or ground for actions. On touch, hold still for half a second and release. Drag to look. Scroll or pinch to zoom. Use the joystick or WASD to walk. Hold Shift to sprint. Tab locks the mouse. K swaps shoulders. Home resets the view.</p>'+
 '<p>Tap a guide or press Q to give orders. E interacts. Space jumps outdoors and works during shifts. G grabs or places, R rotates and T throws.</p>'+
 '<p>Drive with WASD. Shift boosts, Space brakes and X drifts. On touch, use the stick and pedal buttons. Drag while riding to look around. Release to follow the road. Stop before exiting.</p>'+
 '<p>North stays up on the minimap. Your blue arrow shows your heading. The cone shows where you look. A gold diamond points to your destination. Teal marks Pip and orange marks Bolt.</p>'+
 '<p>Tap the minimap or press O for the town map. Tap the map to add up to eight stops in order, then choose a guide and a ride or flight. Fast travel is available on foot. B opens Build, N opens Town and I opens Inventory. L opens Stations. C opens Commands. F2 shows performance and wireframe. Escape closes a panel.</p></details>'+
 '<footer></footer><details class="danger"><summary>Reset world</summary><small>Erase this town, jobs and progress.</small><button id="freshWorld">Fresh World</button></details>'
 document.body.append(menu)
 const home=nav.querySelector('a')
 home.textContent='Game home'
 menu.querySelector('footer').append($('inspect'),home)
 const saved=menu.querySelector('[role=status]')
 let last=0
 document.addEventListener('quaysave',e=>{
  if(!e.detail){put(saved,'Storage unavailable · unsaved');$('saveNow').textContent='Unavailable';$('saveNow').disabled=true;return}
  last=Date.now()
  put(saved,'Saved locally · '+new Date(last).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}))
  $('saveNow').textContent='Save now'
 })
 $('saveNow').onclick=()=>{send({type:'save'});$('saveNow').textContent='Saving…'}
 $('freshWorld').onclick=()=>{
  if(confirm('Delete this Tiny Town save, including buildings, jobs, money and progress? This cannot be undone.'))send({type:'lab',op:'resetLab'})
 }
 more.onclick=()=>{stop();menu.showModal();menu.scrollTop=0}
 menu.querySelector('header button').onclick=()=>menu.close()
 let facing=0
 $('centerCam').onclick=()=>{view.center(facing);menu.close()}
 $('inspect').addEventListener('click',()=>menu.close())
 const controls=menu.querySelectorAll('input,select')
 function sync(changed){
  for(const node of controls){
   const value=prefs[node.name]
   if(node.type==='checkbox')node.checked=value
   else node.value=value
   if(node.type==='range')node.parentElement.querySelector('output').textContent=value+'%'
  }
  document.body.classList.toggle('quietHUD',!prefs.hints)
  if(!changed||changed==='quality'||changed==='shadows'){
   const shadows=menu.querySelector('[name=shadows]')
   shadows.disabled=prefs.quality==='low'
   if(shadows.disabled)shadows.value="off"
   put($('renderHint'),{
    high:'Motion blur · Auto uses soft shadows.',
    balanced:'HDR · Auto uses light shadows.',
    fast:'Fewer effects · Auto uses light shadows.',
    low:'Lower resolution · Shadows off.'
   }[prefs.quality])
   resize()
  }
  if(!changed)view.reset()
  else if(changed==='zoom')view.setZoom()
  if(changed)try{localStorage.setItem(key,JSON.stringify(prefs))}catch{put(saved,'Preferences only last this session.')}
 }
 controls.forEach(node=>node.oninput=()=>{
  prefs[node.name]=node.type==='checkbox'?node.checked:node.type==='range'?Number(node.value):node.value
  sync(node.name)
 })
 $('restorePrefs').onclick=()=>{Object.assign(prefs,defaults);sync();sync('quality')}
 sync()
 const info=document.createElement('div')
 info.id='driveDial';info.hidden=true
 info.innerHTML='<strong></strong><small>km/h</small><b></b><span></span><meter min="0" max="100"></meter>'
 document.body.append(info)
 let lastMode='',lastAction='',sector=''
 const title=map.querySelector('strong')
 return {menu,action,update(s,p,car,passenger,angle,marker,now,paused){
  radar(s,p,car,angle,marker,now,prefs.minimap,paused)
  facing=p.a
  put(funds.querySelector('b'),String(s.property?.wallet.cash??60))
  const custom=s.sites?.find(t=>{
   const b=t.placement?.exterior
   return b&&(p.room?.plot===t.lot+6||Math.abs(b.x-p.x)<=b.w/2+2&&Math.abs(b.z-p.z)<=b.d/2+2)
  })
  const plot=custom?parcel(custom.lot):!s.freeLand&&parcels.find(q=>Math.abs(q.x-p.x)<=22&&p.z>=q.z-7&&p.z<q.z+33)
  const district=plot?'Lot '+plot.code:plan.region&&innerWidth<500?({vietnam:'Monsoon',marine:'Aster',western:'Dry Creek'})[plan.scenario]:plan.region||'Tiny Town'
  if(district!==sector){sector=district;map.title=district+' · Open map'}
  if(!p.marker)put(title,district==='Central plaza'&&innerWidth<1111?'Plaza':district)
  info.hidden=!car
  if(car){
   put(info.firstChild,String(Math.round(Math.abs(car.v)*3.6)))
   put(info.children[2],(car.shuttle?'Shuttle':car.model)+(passenger?' · Passenger':car.v<-.4?' · R':''))
   put(info.children[3],car.settled?'Overturned':car.airborne?'Airborne':car.spin?'Spin':Math.round(car.damage)+'% damage')
   info.lastChild.value=100-car.damage
  }
 },prompt(p,driving,working,verb,doAction,detail){
  status.hidden=!detail||!!p.room||working
  put(status,detail)
  const mode=p.room?'inside':p.ride>=0?'passenger':driving?'drive':working?'job':'walk'
  if(mode!==lastMode){
   lastMode=mode;document.body.dataset.activity=mode==='passenger'?'drive':mode
   const hints={walk:[['WASD','Move'],['Click','Walk'],['Right-click','Actions'],['Drag','Look'],['Space','Jump'],['Q','Guide'],['B','Build']],
    passenger:[['O','Route'],['Drag','Look'],['E','Exit']],
    drive:[['WASD','Drive'],['Space','Brake'],['Shift','Boost'],['X','Drift']],
    job:[['E','Work'],['G','Release'],['WASD','Take over']],
    inside:[['Click','Move'],['Drag','Rotate'],['E','Interact'],['R','Registry']]}
   bar.innerHTML=hints[mode].map(([a,b])=>'<span><kbd>'+a+'</kbd>'+b+'</span>').join('')
  }
  action.hidden=!verb
  if(verb!==lastAction){
   lastAction=verb
   action.innerHTML='<kbd>E</kbd><span></span>'
   action.lastChild.textContent=verb
  }
  action.onclick=doAction
 }}
}
