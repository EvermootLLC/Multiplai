import {icon} from './quay-icons.js?v=hud7'
import {district} from './districts.js?v=quay4'
import {drawRoute,navigationPanel} from './gps-view.js?v=wait1'
import {byMap,parcel,width,depth} from './land.js?v=plots1'
import {library} from './homes.js?v=town1'

const plans=new Map(library.map(b=>[b.id,b]))
// Keep labels short at phone scale. Use the full blueprint name for search
// and the directory, even when different buildings share a map symbol.
const types={
 House:['Home','#285779'],Medical:['Health','#97404b'],Market:['Shop','#126559'],
 Workshop:['Work','#705039'],School:['School','#5f528a'],Farm:['Farm','#396432'],
 'Food Production':['Food','#8a5030'],Office:['Office','#475980'],Tavern:['Diner','#8a5030'],
 Church:['Faith','#685489'],Civic:['Civic','#555086'],Military:['Guard','#545947'],
 'Resource Gathering':['Supply','#69502d'],'Resource Processing':['Mill','#69502d'],
 'Construction & Building':['Works','#69502d'],Infrastructure:['Works','#445a65'],
 Entertainment:['Arts','#754785'],'Research & Discovery':['Lab','#485c80'],
 Stockpile:['Depot','#665132'],Artisan:['Craft','#755237'],Castle:['Fort','#555086'],
 'Burial & Memorial':['Park','#396432'],'Detention & Confinement':['Jail','#505660'],
 'Sanitation & Waste':['Works','#445a65']
}
const fold=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

// A site exists while a guide is still travelling. Only a finished site has a usable door.
export function directory(sites=[],estates=[]){
 const entries=new Map()
 for(const q of [...byMap,...sites.filter(t=>t.placement).map(t=>{
  return {...parcel(t.lot,sites),plot:t.placement.plot,box:t.placement.exterior}
 })]){
  const site=sites.find(t=>t.lot===q.lot)
  const estate=estates.find(b=>b.plot===6+q.lot)
  if(!site&&!estate)continue
  const b=plans.get(site?.id)
  const name=b?.name||estate?.estate||'Building'
  const ready=site?!!site.ready:true
  const status=ready?'Ready':site.blocked?'Blocked':site.ticks?'Building':'On the way'
  const lead=ready?'':['Pip','Bolt'][site.bot]||'Guide'
  const jobs=b?.team.map(t=>t[0]).join(' ')||''
  const [kind,color]=types[b?.family]||['Site','#113b4a']
  const label=!ready?(site.blocked?'Hold':'Build'):name.length<=6?name:kind
  const area=q.box?{name:q.plot?'Plot '+q.plot:'Open land',accent:0x83efd4}:district([1,2,4,5,6].indexOf(q.row))
  const terms=fold([q.code,area.name,name,kind,b?.family,b?.family==='Tavern'?'inn restaurant dinner cook chef':'',lead,status,jobs].join(' '))
  entries.set(q.lot,{q,name,ready,status,lead,terms,label,color,area})
 }
 return entries
}

export function groundsChart(map,send){
 map.classList.add('grounds')
 map.setAttribute('aria-label','Tiny Town map')
 map.querySelector('small').innerHTML=icon('compass')+'Tiny Town · N ↑ · 20 m grid'
 map.querySelector('footer button:last-child').title='Back to game (Esc)'
 map.querySelector('h2').textContent='GPS navigation'
 const canvas=map.querySelector('canvas')
 canvas.setAttribute('aria-label','Blue marks your position. Tap to set a waypoint or use the directory to visit.')
 const guide=document.createElement('div'),panel=document.createElement('section')
 guide.className='mapGuide'
 guide.innerHTML='<span></span><button title="Travel to your starting location">Return to spawn</button>'
 panel.className='mapDirectory'
 panel.innerHTML='<header><strong>'+icon('house')+'Sites</strong><span></span></header><input type="search" aria-label="Find a building, lot or job" placeholder="Find a building, lot or job"><article></article><p role="status"></p>'
 canvas.after(guide,panel)
 const gpsPanel=navigationPanel(map,send)
 for(const [id,title] of Object.entries({roadRide:'Ask your guide to drive',skyRide:'Ask your guide to pilot a helicopter',travelPin:'Travel directly to this waypoint',unpin:'Cancel the current route'}))map.querySelector('#'+id).title=title
 const search=panel.querySelector('input'),list=panel.querySelector('article'),note=panel.querySelector('p')
 const travel=action=>{
  if(map.airTrip){
   if(action.lot!=null)send({type:'lab',op:'airLot',lot:action.lot})
   else if(action.plaza)send({type:'lab',op:'airPlaza'})
   else send({type:'lab',op:'airPoint',x:action.x,z:action.z})
  }else send({type:'lab',...action})
  map.close()
 }
 const visit=({q,ready})=>travel(ready?{op:'visitSite',lot:q.lot}:{op:'travel',x:q.x,z:q.z-6})
 guide.querySelector('button').onclick=()=>travel({op:'travel',x:10,z:1,plaza:true})
 let key,entries=new Map(),matches=new Set()
 canvas.onclick=e=>{
  const rect=canvas.getBoundingClientRect()
  const x=((e.clientX-rect.left)/rect.width-.5)*width,z=((e.clientY-rect.top)/rect.height-.5)*depth
  if(gpsPanel.pick(x,z))return

  const item=[...entries.values()].find(({q:{box:b}})=>b&&Math.abs(b.x-x)<=b.w/2&&Math.abs(b.z-z)<=b.d/2)
  if(item)visit(item)
  else travel({op:'travel',x,z})
 }
 function filter(){
  matches.clear()
  const words=fold(search.value).split(/\s+/)
  for(const row of list.children){
   const lot=Number(row.dataset.lot)
   row.hidden=!words.every(w=>entries.get(lot).terms.includes(w))
   if(!row.hidden)matches.add(lot)
  }
  note.textContent=!entries.size?'Choose Build → Buildings to place your first building.':!matches.size?'No matches. Try a building name or job.':''
  note.hidden=!note.textContent
 }
 search.oninput=filter
 map.addEventListener('close',()=>{search.value='';filter();list.scrollTop=0})
 function refresh(sites,estates){
  const next=JSON.stringify([sites.map(t=>[t.lot,t.id,t.bot,!!t.ready,!!t.ticks,!!t.blocked]),estates.map(b=>[b.plot,b.estate])])
  if(key===next)return
  key=next
  entries=directory(sites,estates)
  const ready=[...entries.values()].filter(o=>o.ready).length
  panel.querySelector('header span').textContent=ready+' built · '+(entries.size>ready?(entries.size-ready)+' active · ':'')+(byMap.length-entries.size)+' slots left'
  search.hidden=!entries.size
  panel.classList.toggle('empty',!entries.size)
  list.replaceChildren()
  for(const entry of entries.values()){
   const {q,name,ready,status,lead}=entry
   const row=document.createElement('button')
   row.dataset.lot=q.lot
   row.title=name+' · '+entry.area.name
   row.innerHTML='<b></b><span></span><i>Visit ›</i>'
   row.querySelector('b').textContent=q.code
   const label=row.querySelector('span')
   label.textContent=name
   row.style.borderLeft='5px solid #'+entry.area.accent.toString(16).padStart(6,'0')
   if(ready){
    const caption=document.createElement('em')
    caption.textContent=(entry.label==='Diner'?'Restaurant · ':'')+entry.area.name;label.append(caption)
   }else{
    const tag=document.createElement('em')
    tag.textContent=lead+' · '+status
    label.append(tag)
   }
   row.onclick=()=>visit(entry)
   list.append(row)
  }
  filter()
 }
 return {draw(ctx,sites=[],estates=[],player,pin,riding,overlay){
  refresh(sites,estates)
  const flight=!!map.airTrip
  const touring=(!flight||map.airTrip.dest?.gps)&&(pin?.done||pin?.next?.length)
  const mode=touring?(flight?'airTour':'tour'):flight?'flight':pin?'route':'town'
  if(map.dataset.mode!==mode){
   map.dataset.mode=mode
   map.querySelector('h2').textContent=touring?(flight?'Flight route':'Plan your route'):flight?'Flight destination':'GPS navigation'
   guide.querySelector('span').innerHTML=touring?'<b style="color:#ffcf52">● Next stop</b> · Guides wait at stops.':flight?'Select open ground or a building for your flight.':pin?'<b style="color:#46eaff">━ Route</b> &nbsp; <b style="color:#ffcf52">◆ Destination</b>':'<b style="color:#8fcdff">● You</b> · Tap to add a stop'
   guide.querySelector('button').textContent=flight?'Fly to plaza':'Return to spawn'
  }
  for(const i of list.querySelectorAll('i'))if(i.textContent!==(flight?'Fly ›':'Visit ›'))i.textContent=flight?'Fly ›':'Visit ›'
  if(flight){
   for(const c of [map.airTrip,map.airTrip.wing])if(c){
    ctx.save();ctx.fillStyle=c.bot?'#ff9e38':'#14c5a8'
    ctx.beginPath();ctx.arc(c.x,c.z,3.4,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='#18374b';ctx.lineWidth=.7;ctx.stroke();ctx.restore()
   }
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='alphabetic'
  // The sandbox has no landmarks until the first street or building.
  // Keep the 20 m reference grid behind the street and route overlays.
  ctx.strokeStyle='#2b4a333d';ctx.lineWidth=.45;ctx.beginPath()
  for(let x=-120;x<=120;x+=20){ctx.moveTo(x,-depth/2);ctx.lineTo(x,depth/2)}
  for(let z=-100;z<=100;z+=20){ctx.moveTo(-width/2,z);ctx.lineTo(width/2,z)}
  ctx.stroke()
  overlay?.(ctx)
  for(const {q:{box:b,code,lot},color,ready} of entries.values())if(b){
   ctx.globalAlpha=matches.has(lot)?1:.46
   ctx.fillStyle=ready?color:'#955425'
   ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
   if(search.value&&matches.has(lot)){
    ctx.strokeStyle='#ffe18e';ctx.lineWidth=1.2
    ctx.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
   }
   ctx.font='bold 7px system-ui';ctx.fillStyle='#fffdf2'
   ctx.fillText(code,b.x,b.z+2,b.w-1)
  }
  ctx.globalAlpha=1
  ctx.fillStyle='#1a4052';ctx.font='bold 8px system-ui'

  ctx.restore()
  const route=drawRoute(ctx,...player,pin,map.airTrip,2,true)
  gpsPanel.draw(pin,route,riding)
  if(route&&!route.multi){
   ctx.save();ctx.translate(route.x,route.z);ctx.rotate(Math.PI/4)
   ctx.fillStyle='#ffcf52';ctx.fillRect(-2.9,-2.9,5.8,5.8)
   ctx.lineWidth=.95;ctx.strokeStyle='#162f43';ctx.strokeRect(-2.9,-2.9,5.8,5.8);ctx.restore()
  }
 }}
}
