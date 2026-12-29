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
  const {x,z}=t.placement
  const {row}=byMap.reduce((a,b)=>Math.abs(z-b.z-13)<Math.abs(z-a.z-13)?b:a)
  return {...parcel(t.lot,sites),row,box:t.placement.exterior}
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
  const area=district([1,2,4,5,6].indexOf(q.row))
  const terms=fold([q.code,area.name,name,kind,b?.family,b?.family==='Tavern'?'inn restaurant dinner cook chef':'',lead,status,jobs].join(' '))
  entries.set(q.lot,{q,name,ready,status,lead,terms,label,color,area})
 }
 return entries
}

export function groundsChart(map,send){
 const style=document.createElement('style')
 style.textContent=`
 #quayMap.grounds[open]:not(:has(#market[open])){
  display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:
  "meta close" "title close" "map map" "gps gps" "guide guide" "directory directory"
  "economy economy" "registry registry" "legend legend" "roster roster";
  gap:8px;width:min(460px,96vw);padding:14px;max-height:93dvh
 }
 #quayMap.grounds>small{grid-area:meta;letter-spacing:.7px}
 #quayMap.grounds h2{grid-area:title;margin:0;font-size:18px}
 #quayMap.grounds footer{grid-area:close;justify-self:end}
 #quayMap.grounds canvas{grid-area:map;cursor:crosshair;align-self:start}
 #quayMap.grounds #registryOpen{grid-area:registry;margin:0}
 #quayMap.grounds #market{grid-area:economy;margin:0}
 #quayMap.grounds #residents{grid-area:roster}
 #quayMap.grounds #residents+div{grid-area:legend;line-height:1.6}
 #quayMap.grounds button{padding:10px 12px;min-height:42px}
 #quayMap .mapGuide{grid-area:guide;display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:13px;color:#d6e5e9}
 #quayMap .mapGuide button{flex:none}
 #quayMap .mapDirectory{grid-area:directory;min-width:0;align-self:start;background:#091f2d;padding:12px;border-radius:12px}
 #quayMap .mapDirectory header{display:flex;align-items:center;justify-content:space-between;gap:4px}
 #quayMap .mapDirectory header span{color:#ace8d9;font-size:13px}
 #quayMap .mapDirectory p{margin:8px 0 0;line-height:1.45;color:#c3d9e0}
 #quayMap .mapDirectory input{width:100%;box-sizing:border-box;margin-top:10px;padding:10px;border-radius:8px;background:#173746;border:1px solid #517482;color:white;font:16px system-ui}
 #quayMap .mapDirectory input::placeholder{color:#bfd3da}
 #quayMap .mapDirectory article{max-height:min(29dvh,220px);overflow:auto}
 #quayMap.grounds .mapDirectory button[hidden]{display:none}
 #quayMap.grounds #residents{padding:0;background:transparent}
 #quayMap.grounds #residents summary{color:#bce7e0;cursor:pointer;padding:10px 0}
 #quayMap.grounds #residents article{max-height:200px;overflow:auto}
 #quayMap.grounds .mapGuide{flex-wrap:wrap}
 #quayMap.grounds .mapGuide span{flex:1;min-width:102px}
 #quayMap.grounds .mapGuide button{font-size:13px}
 #quayMap.grounds .mapGuide #mapActivity{background:#21485a;color:white}
 #quayMap.grounds .mapGuide #mapActivity[aria-pressed=true]{background:#90e8d4;color:#123747}
 #quayMap .mapDirectory button{margin-top:6px;width:100%;text-align:left;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:9px;align-items:center;color:white;background:#1b414e;overflow-wrap:anywhere}
 #quayMap .mapDirectory button:is(:hover,:focus-visible){background:#295568}
 #quayMap .mapDirectory b{color:#90f4d7;font-size:16px}
 #quayMap .mapDirectory em{display:block;font:13px system-ui;color:#ffd68c}
 #quayMap .mapDirectory i{font-style:normal;color:#a0f4de}
 #gpsControls{grid-area:gps;align-self:start;display:grid;gap:8px;padding:10px;background:#0a2231;border-radius:12px}
 #gpsControls :is(header,div,section){display:flex;align-items:center;justify-content:space-between;gap:6px}
 #gpsControls strong{color:#ffda83;font-size:15px}
 #gpsControls span{font-size:13px;color:#c3d9e0}
 #quayMap #gpsControls button,#gpsControls select{font:700 14px system-ui;padding:6px 10px;min-height:41px;border-radius:9px}
 #gpsControls select,#quayMap #gpsControls :is(#unpin,#travelPin){background:#204557;color:#fff;border:1px solid #ffffff26}
 #gpsControls select{min-width:0}
 #gpsError{color:#ffcf91;font-size:13px}
 #gpsControls{min-width:0}
 #gpsControls #gpsStops{list-style:none;margin:0;padding:0;max-height:min(25dvh,184px);overflow:auto;overscroll-behavior:contain}
 #gpsControls #gpsStops li{display:flex;gap:4px;padding:2px 0}
 #quayMap #gpsStops li button{min-width:36px;padding:4px;background:#204557;color:white;font-size:19px}
 #quayMap #gpsStops li button:first-child{flex:1;text-align:left;font-size:13px;font-weight:600;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 #gpsStops li button:first-child:before{content:attr(data-number);display:inline-block;width:24px;line-height:24px;background:#abffda;color:#123154;text-align:center;border-radius:50%;margin:0 7px 0 2px}
 #gpsStops li:first-child button:first-child:before{background:#ffcf52}
 #quayMap #gpsStops li button[aria-pressed=true]{background:#326a81;box-shadow:inset 0 0 0 2px #ffcf52}
 #quayMap #gpsStops li button:disabled:not(:first-child){opacity:.3;cursor:default}
 #quayMap #gpsStops li button:last-child{color:#ffbba4}
 @media(max-width:799px){#gpsControls #gpsStops{max-height:137px}}
 #gpsControls div button{flex:1}
 #quayMap #gpsControls #skyRide{background:#9ad7ff}
 #quayMap #gpsControls #travelPin{white-space:nowrap}
 #quayMap #gpsControls #unpin{min-height:34px}
 #quayMap #gpsControls button:hover{filter:brightness(1.13)}
 @media(max-width:390px){
  #quayMap #gpsControls button,#gpsControls select{padding:6px;font-size:13px}
  #gpsControls strong{font-size:14px}
 }
 @media(min-width:800px){
  #quayMap.grounds[open]:not(:has(#market[open])){
   width:min(870px,94vw);grid-template-columns:1.22fr 1fr;gap:8px 16px;
   grid-template-areas:"meta close" "title close" "map gps" "map directory" "guide economy" "legend registry" "roster roster"
  }
  #quayMap .mapDirectory article{max-height:min(32vw,303px)}
  #quayMap:has(#gpsControls:not([hidden])) .mapDirectory article{max-height:155px}
  #quayMap.grounds[open]:has(#gpsControls:not([hidden])):not(:has(#market[open])){grid-template-rows:auto auto auto 1fr}
 }
 `
 document.head.append(style)
 map.classList.add('grounds')
 map.setAttribute('aria-label','Tiny Town map')
 map.querySelector('small').textContent='TINY TOWN   ↑ N'
 map.querySelector('h2').textContent='GPS navigation'
 const canvas=map.querySelector('canvas')
 canvas.setAttribute('aria-label','Blue marks your position. Tap to set a waypoint or use the directory to visit.')
 const guide=document.createElement('div'),panel=document.createElement('section')
 guide.className='mapGuide'
 guide.innerHTML='<span><b style="color:#86caff">● You</b> · Tap the map to set a waypoint.</span><button>Return to plaza</button>'
 panel.className='mapDirectory'
 panel.innerHTML='<header><strong>Site directory</strong><span></span></header><input type="search" aria-label="Find a building, lot or job" placeholder="District, building, lot or job"><article></article><p role="status"></p>'
 canvas.after(guide,panel)
 const gpsPanel=navigationPanel(map,send)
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
  const q=byMap.find(p=>Math.abs(p.x-x)<=20&&Math.abs(p.z+13-z)<=15)
  const item=[...entries.values()].find(({q:{box:b}})=>b&&Math.abs(b.x-x)<=b.w/2&&Math.abs(b.z-z)<=b.d/2)||entries.get(q?.lot)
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
  note.textContent=!entries.size?'Choose Build → Buildings to place your first building.':!matches.size?'No matches. Try a lot like D4 or a job.':''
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
  list.replaceChildren()
  for(const entry of entries.values()){
   const {q,name,ready,status,lead}=entry
   const row=document.createElement('button')
   row.dataset.lot=q.lot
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
   guide.querySelector('span').innerHTML=touring?'<b style="color:#ffcf52">● Next stop</b> · Guides wait at stops.':flight?'Select open ground or a building for your flight.':pin?'<b style="color:#46eaff">━ Route</b> &nbsp; <b style="color:#ffcf52">◆ Destination</b>':'<b style="color:#86caff">● You</b> · Tap the map to set a waypoint.'
   guide.querySelector('button').textContent=flight?'Fly to plaza':'Return to plaza'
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
  for(const {x,z,lot,code} of byMap){
   const item=entries.get(lot)
   const filtered=matches.size<entries.size
   const selected=filtered&&matches.has(lot)
   ctx.beginPath()
   ctx.roundRect(x-19.6,z-1.5,39.2,28,3.2)
   ctx.fillStyle=item?(item.ready?item.color:'#955425'):'#c9dfb5'
   ctx.globalAlpha=filtered&&!selected ? .46 : 1
   ctx.fill()
   ctx.strokeStyle=selected?'#ffe45a':item?'#143d48':'#8cb18d'
   ctx.lineWidth=selected?2.4:.65;ctx.stroke()
  }
  ctx.globalAlpha=1
  overlay?.(ctx)
  for(const {x,z,lot,code} of byMap){
   const item=entries.get(lot)
   ctx.globalAlpha=matches.size<entries.size&&!matches.has(lot)?.46:1
   ctx.fillStyle=item?'#fffdf2':'#385f50'
   if(!item){ctx.lineWidth=1.6;ctx.strokeStyle='#cee3bb';ctx.font='bold 10px system-ui';ctx.strokeText(code,x,z+16.5)}
   ctx.font='bold 10px system-ui';ctx.fillText(code,x,z+(item?10:16.5))
   if(item){
    ctx.font='600 8.5px system-ui'
    ctx.fillText(item.label,x,z+21,36)
   }
  }
  ctx.globalAlpha=1
  for(const {q:{box:b,code,lot},color,ready} of entries.values())if(b){
   ctx.globalAlpha=matches.has(lot)?1:.46
   ctx.fillStyle=ready?color:'#955425'
   ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
   ctx.font='bold 7px system-ui';ctx.fillStyle='#fffdf2'
   ctx.fillText(code,b.x,b.z+2,b.w-1)
  }
  ctx.globalAlpha=1
  ctx.fillStyle='#1a4052';ctx.font='bold 8px system-ui'
  ctx.fillText('Plaza',-16,-4)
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
