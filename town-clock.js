import {stops,nearestStop,journey,lines} from './network.js?v=atlas1'
import {population,vehicles} from './capacity.js?v=density1'
import {parcel} from './land.js?v=squadflight1'

const stamp=m=>[Math.floor(m/60)%24,Math.floor(m)%60].map(v=>String(v).padStart(2,'0')).join(':')
export function almanac(scene,sun,send,stop){
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const base=hemi.intensity,fog=scene.fog.color.clone(),blue=fog.clone().setHex(0x142746)
 const light=sun.color.clone(),moon=light.clone().setHex(0x85acff),amber=light.clone().setHex(0xff8945)
 const clock=document.createElement('button'),panel=document.createElement('dialog')
 clock.id='townTime';clock.ariaLabel='Town clock and schedules'
 panel.id='timetable'
 panel.innerHTML='<header><strong></strong><button>Close</button></header>'+
 '<p>Town speed · A full day takes six minutes at 1×.</p><section><button>1×</button><button>2×</button><button title="Available from 20:00 until 06:00">Skip night</button></section>'+
 '<details id="transitMenu"><summary>Bus &amp; train</summary><p>Free travel · Followers ride with you. Everyone waits for seats and transfers together.</p><label>Destination <select aria-label="Transit destination"></select></label><p class="party" hidden></p><p class="itinerary"></p><button class="board">Start trip</button><button class="exit">End trip</button><p class="totals"></p><button class="mode"></button></details>'+
 '<h3>Neighborhood</h3><small></small><article></article><footer><p>Build homes and businesses in Build → Buildings. Residents move in, find jobs and take transit. Switch to cars to let them save for a vehicle.</p><p>Or add a starter district with four homes, four residents and two shops on B5, E5 and B6–E6.</p><button>Start neighborhood</button></footer>'+
 '<output></output>'
 document.body.append(clock,panel)
 let latest
 clock.onclick=()=>{stop();document.exitPointerLock?.();panel.showModal();if(latest)update(...latest)}
 panel.querySelector('header button').onclick=()=>panel.close()
 const speeds=panel.querySelectorAll('section button')
 speeds.forEach((b,i)=>b.onclick=()=>send({type:'lab',op:i===2?'dawn':'clock',value:i+1}))
 panel.querySelector('footer button').onclick=()=>send({type:'lab',op:'neighborhood'})
 const menu=panel.querySelector('#transitMenu'),select=menu.querySelector('select')
 const button=menu.querySelector('.board'),exit=menu.querySelector('.exit'),mode=menu.querySelector('.mode')
 const banner=document.createElement('button')
 banner.id='tripBanner';banner.hidden=true;banner.onclick=()=>{menu.open=true;clock.click()}
 document.body.append(banner)
 for(const q of stops)select.add(new Option(q.code,q.id))
 select.value=stops.find(q=>q.code==='C6').id
 let privateCars=false
 mode.onclick=()=>send({type:'lab',op:'travelMode',value:privateCars?'public':'car'})
 button.onclick=()=>{send({type:'lab',op:'transit',value:+select.value});panel.close()}
 exit.onclick=()=>{send({type:'lab',op:'endTransit'});panel.close()}
 const list=panel.querySelector('article')
 list.onclick=e=>{
  if(!e.target.dataset.lot)return
  panel.close();send({type:'lab',op:'visitSite',lot:+e.target.dataset.lot})
 }
 let last=''
 function update(s,i){
  latest=[s,i]
  const m=s.minutes??720,now=m%1440
  // Smooth twilight without rebaking the reflection probe.
  const k=Math.max(0,Math.min(1,(Math.min(now,1440-now)-316)/126))
  const day=k*k*(3-2*k),warm=4*day*(1-day)
  scene.userData.foliage?.setRGB(.085+.915*day,.14+.86*day,.25+.75*day)
  scene.backgroundIntensity=.055+.945*day
  scene.environmentIntensity=.17+.55*day
  scene.fog.color.copy(blue).lerp(fog,day)
  if(scene.background?.isColor)scene.background.copy(scene.fog.color)
  sun.intensity=1.12+4.73*day
  sun.color.copy(moon).lerp(light,day).lerp(amber,warm*.83)
  hemi.intensity=base*(.52+.48*day)
  const time=stamp(m)
  if(clock.textContent!==time)clock.textContent=time
  const player=s.players[i],ride=player.transit
  banner.hidden=!ride
  if(ride){
   const message=(ride.exit?'Leaving at next stop':ride.phase)+(ride.size>1?' · Party of '+ride.size:' · Trip options')
   if(banner.textContent!==message)banner.textContent=message
  }
  if(!panel.open)return
  privateCars=!!s.privateCars
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  set(mode,privateCars?'Residents drive · Switch to transit':'Residents use transit · Switch to cars')
  set(menu.querySelector('.totals'),'Boardings · Bus '+(s.boardings?.bus||0)+' · Train '+(s.boardings?.train||0))
  if(menu.open&&menu.dataset.sites!==String(s.property?.version)){
   menu.dataset.sites=String(s.property?.version)
   for(const q of stops){
    const name=s.work?.estates?.find(o=>o.plot===q.lot+6)?.estate
    set(select.options[q.id],name?q.code+' · '+name:q.code)
   }
  }
  const from=nearestStop(player)
  button.hidden=select.disabled=!!ride;exit.hidden=!ride
  button.disabled=from.id===+select.value
  const path=ride||journey(from.id,+select.value)
  const crew=s.people.filter(o=>o.leader===i).length
  const guides=['Pip','Bolt'].filter((_,n)=>s.bots[n]?.leader===i)
  const size=ride?.size??1+crew+guides.length
  const party=menu.querySelector('.party')
  party.hidden=size<2
  set(party,['You',...guides,crew?crew+' walker'+(crew===1?'':'s'):''].filter(Boolean).join(' · '))
  set(menu.querySelector('.itinerary'),(size>1?'Party of '+size+' · ':'')+(ride?ride.phase:button.disabled?'Already near '+from.code:
   from.code+' → '+path.legs.map(l=>lines[l.line].name+' to '+stops[l.end].code).join(' → ')))
  panel.querySelector('strong').textContent='Day '+(1+Math.floor(m/1440))+' · '+time
  speeds.forEach((b,i)=>b.setAttribute('aria-pressed',(s.clockRate||1)===i+1))
  speeds[2].disabled=now>=360&&now<1200
  const locals=s.people.filter(o=>parcel(o.resident?.home-6))
  const employed=locals.filter(o=>o.resident.shop!=null).length
  const owners=locals.filter(o=>o.resident.schedule?.model).length
  const commuters=s.people.filter(o=>o.resident?.home===8&&o.resident.shop!=null).length
  const summary=locals.length+' residents · '+employed+' employed locally · '+commuters+' commuting in · '+owners+' car owners · '+s.people.length+'/'+population+' people · '+s.cars.length+'/'+vehicles+' vehicles'
  const stats=panel.querySelector('small')
  if(stats.textContent!==summary)stats.textContent=summary
  panel.querySelector('footer').hidden=s.neighborhood===true||s.people.length>population-4||privateCars&&s.cars.length>vehicles-4||
   s.sites?.some(q=>['B5','E5','B6','C6','D6','E6'].includes(parcel(q.lot)?.code))
  const place=id=>s.work?.estates?.find(q=>q.plot===id)?.estate||'Town'
  const address=id=>place(id)+' '+(parcel(id-6)?.code??'')
  const rows=locals.map(({id,resident:r})=>{
   const t=r.schedule,work=t?.until>m||r.phase==='working'
   const status=!r.moved?'Moving in':r.shop==null?(r.application?'Applied':'Looking for work'):
    s.work?.economy?.firms[r.shop]?.closed?'Workplace closed':t?stamp(t.start)+'–'+stamp(t.end):'Hired'
   const state=work?'At work':r.phase==='home'?'Home':(t?.driving?'Driving ':'')+r.phase
   const plot=work||r.phase==='to work'?r.shop:r.store??r.home
   const mobility=r.transport||(!privateCars&&t?'Bus + train':t?.model?t.model+(t.paid?' · Paid '+t.paid+' cr':''):
    t?.target?(t.wait||'Saving for '+t.target+' · '+Math.max(0,r.cash-r.due)+'/'+t.price+' cr'):'On foot')
   return '<div><b>Walker '+(id+1)+' · '+status+'</b><br>'+address(r.home)+(r.shop!=null?' → '+address(r.shop):'')+
    '<br>'+mobility+'<br><button data-lot="'+(plot-6)+'">'+state+(r.store!=null&&!work?' '+place(r.store):'')+' · Visit '+(parcel(plot-6)?.code??'')+'</button></div>'
  }).join('')
  if(rows!==last){list.innerHTML=rows;last=rows}
 }
 return {panel,update,reply:text=>{if(panel.open&&typeof text==="string")panel.querySelector('output').textContent=text}}
}
