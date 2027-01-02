import {terrain} from './terrain.js?v=high1'
// Guide flights belong to the local sandbox worker. The client can request
// a pilot and destination, never an aircraft pose, passenger or landing height.
import {advanceStop,holdStop,routeOrder} from './itinerary.js?v=wait1'
import {fleet,headcount,followers,assignSeats,reservePilot,releasePilot,positionCrew,startLoading,loadStep,disembark} from './air-squad.js?v=ops11'
import {address,veto,words} from './amp-language.js?v=squadflight1'
import {approach,transform} from './subdivision.js?v=ops11'
import {parcel,byMap,limitX,limitZ} from './land.js?v=plots1'
import {layout} from './evermoot.js?v=ops11'
import {hospital,plazaPad} from './air-shuttle.js?v=ops11'
import {roofPad,level} from './floors.js?v=ops11'
import {danger,safeSpot,parkedHull} from './piloting.js?v=ops11'
import {walkPath} from './bakehouse.js?v=squadflight1'
import {navigate,forget} from './navigation.js?v=ops10'
import {resetMotion} from './traversal.js?v=ops10'
import {plots,front} from './plots.js?v=ops11'

const names=['Pip','Bolt']
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pose=o=>({x:o.x,y:o.y||0,z:o.z})
const active=h=>h&&h.stage!=='idle'&&h.stage!=='return'
const lotName=n=>parcel(n)?.code
const codeOf=text=>text.replace(/\b([a-f]) (?:([1-6])|(one|two|three|four|five|six))\b/g,
 (_,c,n,w)=>c+(n||['','one','two','three','four','five','six'].indexOf(w)))
function siteTarget(t){
 const l=layout(t),label=l.b.name+' '+lotName(t.lot)
 return hospital(t)?{...roofPad(t,layout),label,roof:t.lot}:{...approach((t.placement||l).door,4),label}
}
function destination(s,plan,p,raw,m){
 const sites=s.sites||[]
 if(/^(?:(?:my|our|the|that|this) )?(?:(?:gps|map) )?(?:there|way ?point|marker|pin|destination|marked (?:spot|location))$/.test(raw)){
  const pin=p.gps
  if(!pin)return 'Open the map and tap a destination to set a waypoint first.'
  const site=pin.lot!=null&&s.sites?.find(t=>t.ready&&t.lot===pin.lot&&t.id===pin.id)
  return {...(site?siteTarget(site):{x:pin.x,z:pin.z,label:pin.label}),gps:true}
 }
 if(m?.op==='airPoint'){
  if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||Math.abs(m.x)>limitX(plan)+1||Math.abs(m.z)>limitZ(plan)+1)return 'Pick a point inside Tiny Town.'
  return {x:m.x,z:m.z,label:'Map pin'}
 }
 let line=codeOf(raw).replace(/^(?:the |a |an )/,'').replace(/^(?:closest|nearest) /,'')
 if(/^(?:central |town |main )?(?:plaza|square|spawn|start|starting point|town center|town centre|base|downtown)$/.test(line))return {...plazaPad,label:'Central plaza'}
 const code=line.split(' ').at(-1)
 const lot=/^u[1-9]\d*$/.test(code)?parcel(30+Number(code.slice(1)),sites):!s.freeLand&&byMap.find(q=>q.code.toLowerCase()===code)
 if(lot){
  const t=sites.find(o=>o.lot===lot.lot)
  const label=line.slice(0,-lot.code.length).replace(/\b(?:on|at|in|to|lot|plot)\b/g,'').trim()
  if(label&&(!t||!words(layout(t).b.name).includes(label)))return 'No '+label+' on '+lot.code+'. Choose another destination.'
  return t?.ready?siteTarget(t):{x:lot.x,z:lot.z+11,label:'Lot '+lot.code}
 }
 if(/^(?:hospital |medical )?(?:helipad|roof)$/.test(line)||line==='medical center')line='hospital'
 const near=list=>list.sort((a,b)=>dist(a,p)-dist(b,p))
 const matches=sites.filter(t=>t.ready&&words(layout(t).b.name)===line)
 const options=near((matches.length?matches:sites.filter(t=>t.ready&&words(layout(t).b.name).includes(line))).map(siteTarget))
 if(options.length>1&&!/\b(closest|nearest)\b/.test(raw))return {question:'Which destination?',options:options.slice(0,8).map(o=>'Fly me to '+o.label)}
 if(options.length)return options[0]
 const entry=['motorworks','job board','businesses','npc lab','workshop','evermoot'].indexOf(line)
 if(entry>=0)return {x:10+(entry-2)*4.6,z:-4,label:line}
 const buildings=s.work?.buildings||[]
 const village=near(buildings.filter(t=>plots[t.plot]&&[t.kind,words(plots[t.plot][2])].includes(line)).map(t=>{
  const [x,z]=front(t.plot);return {x,z,label:plots[t.plot][2]}
 }))
 if(village.length)return village[0]
 return 'No destination named “'+line+'”. Try the plaza, a lot like F6 or a completed building.'
}
function roofSite(s,p){
 const q=p.room
 return q?.floor===3&&!q.trip&&!q.flight&&!p.visit&&s.sites.find(t=>t.lot+6===q.plot&&hospital(t))
}
function canRide(s,p){
 return (!p.room||roofSite(s,p))&&!p.fall&&!p.air&&!p.traverse&&!p.grip&&p.car<0&&p.ride<0&&s.crate.holder<0&&!s.bots.some(b=>b.job)&&
  !Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief.task)
}
function clearAt(s,plan,h,spot,p){
 if(h?.standby&&dist(spot,h.standby)<9.5)return false
 if(spot.roof!=null)return s.sites.some(t=>hospital(t)&&t.lot===spot.roof)
 if(Math.abs(spot.x)>limitX(plan)-4.6||Math.abs(spot.z)>limitZ(plan)-4.6)return false
 if(p&&!p.onFinch&&dist(spot,p)<3.5)return false
 if(danger(s,plan,spot,layout,true).top>terrain(spot.x,spot.z))return false
 return !!safeSpot(s,plan,{...spot,yaw:0})
}
function landing(s,plan,h,target,p){
 if(target.roof!=null&&clearAt(s,plan,h,target,p))return target
 for(const r of [0,4.5,6,8,10,13,16,20,24,29,34,41,50]){
  for(let j=0;j<(r?24:1);j++){
   const a=j*Math.PI/12+(target===p?p.a-Math.PI/2:0)
   const spot={x:target.x+Math.cos(a)*r,z:target.z+Math.sin(a)*r,y:0}
   if(dist(spot,plazaPad)<1.8)spot.y=plazaPad.y
   spot.y=Math.max(spot.y,terrain(spot.x,spot.z))
   if(clearAt(s,plan,h,spot,p))return spot
  }
 }
}
// Each landing reservation is made as a pair. The west terrace has only
// one pad, so the other pilot uses an open spot beside Admissions.
function admissions(s,end){
 if(end?.roof==null)return
 const t=s.sites.find(t=>t.lot===end.roof)
 return approach((t.placement||layout(t)).door)
}
function partnerSpot(s,plan,h,lead,p,returning){
 const door=admissions(s,lead)
 const start=returning?h.wing.base:door||lead
 const heading=Math.atan2(h.wing.z-h.z,h.wing.x-h.x)
 for(const r of returning||door?[0,5,8,11,14,18,22,27,33,40]:[10,12,15,18,22,28,34,40]){
  for(let j=0;j<(r?24:1);j++){
   const a=heading+Math.ceil(j/2)*(j%2?1:-1)*Math.PI/12
   const spot={x:start.x+Math.cos(a)*r,z:start.z+Math.sin(a)*r,y:0}
   if(dist(lead,spot)<9.5||door&&dist(door,spot)<4.5)continue
   spot.y=Math.max(spot.y,terrain(spot.x,spot.z))
   if(clearAt(s,plan,h,spot,p))return spot
  }
 }
}
export function taxiHull(plan,h){
 const parked=[]
 if(h){
  if(['idle','dispatch','waiting','loading','seated','stop'].includes(h.stage)){
   if(h.leg?.end?.roof==null)parked.push(h)
   if(h.wing)parked.push(h.wing)
  }
  if(h.standby)parked.push(h.standby)
 }
 const key=parked.map(c=>c.x+','+c.z).join('|')
 if((plan.airKey||'')===key)return
 plan.airKey=key
 for(let n=plan.blocks.length-1;n>=0;n--)if(plan.blocks[n][0]==='airTaxi')plan.blocks.splice(n,1)
 for(const c of parked)for(const piece of parkedHull(c)){piece[0]='airTaxi';plan.blocks.push(piece)}
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
function fly(h,stage,end,wingEnd){
 const length=Math.max(dist(h,end),wingEnd?dist(h.wing,wingEnd):0)
 for(const c of fleet(h)){
  const dest=c===h?end:wingEnd,start=pose(c)
  c.leg={start,end:dest,heading:c.yaw,turn:angle(Math.atan2(dest.x-c.x,dest.z-c.z)-c.yaw),duration:300+Math.max(1,Math.ceil(length*2.45))}
 }
 h.stage=stage;h.t=0
}
function release(s,plan,h){
 const p=s.players[0]
 if(p.room?.airCall)delete p.room.airCall
 for(const c of fleet(h))releasePilot(s,p,c)
 const idle=c=>({...pose(c),yaw:0,lastPilot:c.bot})
 s.airTaxi={...idle(h),stage:'idle'}
 if(h.wing)s.airTaxi.wing=idle(h.wing)
 else if(h.standby)s.airTaxi.wing=h.standby
 taxiHull(plan,s.airTaxi)
}
function home(s,plan,h,p){
 if(p.room?.airCall)delete p.room.airCall
 const end=landing(s,plan,h,h.base,p)
 const other=end&&h.wing&&partnerSpot(s,plan,h,end,p,true)
 if(end&&(!h.wing||other))fly(h,'return',end,other)
 else {h.stage='return';delete h.leg;h.t=0}
}
function depart(s,plan,h,p){
 const end=landing(s,plan,h,h.dest)
 const other=end&&h.wing&&partnerSpot(s,plan,h,end)
 if(!end||h.wing&&!other)return 'No safe landing nearby. Pick another destination.'
 fly(h,'ride',end,other)
 return (h.wing?'Pip & Bolt':names[h.bot])+' · Flying to '+h.dest.label
}
function board(s,plan,h,p){
 if(h.stage!=='waiting')return 'Wait for landing.'
 if(fleet(h).some(c=>c.riders?.some(id=>s.people[id].fall||s.people[id].grip||s.people[id].leader!==0)))return 'Wait for your squad to be ready on foot.'
 if(!canRide(s,p)||dist(h,p.room||p)>7)return 'Approach the lead helicopter on foot within 7 m.'
 if(p.room){
  delete p.room;delete plan.interior;p.visitSeq=(p.visitSeq||0)+1
 }
 p.onFinch=true;p.vx=p.vz=0
 if(headcount(h)){
  startLoading(s,h)
  return 'Boarding squad · Both pilots will wait.'
 }
 h.stage='seated';h.t=0
 return h.dest?depart(s,plan,h,p):'Aboard · Choose a destination on the map or tell your pilot.'
}
function drop(s,plan,h,p,park=false){
 const end=h.leg?.end,door=admissions(s,end)
 const spot=door||safeSpot(s,plan,h)
 if(!spot||!disembark(s,plan,h,spot,door))return false
 if(door){
  const l=layout(s.sites.find(t=>t.lot===end.roof)),deck=level(l,3)
  p.room={plot:end.roof+6,floor:3,...deck.board,a:Math.PI,vx:0,vz:0,car:-1,ride:-1,y:0}
  plan.interior=deck.interior
 }
 Object.assign(p,spot)
 delete p.onFinch;resetMotion(p);p.vx=p.vz=0;p.grace=1
 p.visitSeq=(p.visitSeq||0)+1
 if(!park)home(s,plan,h,p)
 return true
}
export function leaveFlight(s,plan,h,p){
 return drop(s,plan,h,p,true)
}
export function resumeFlight(s,plan,h,p){
 if(!p.onFinch){
  const team=followers(s)
  if(team.length>8||team.length&&!h.wing)return 'Not enough helicopter seats.'
  const roof=h.leg.end.roof
  if(p.room?roof==null||roofSite(s,p)?.lot!==roof||dist(roofSite(s,p).placement?transform(roofSite(s,p).placement,p.room):p.room,h)>7:roof!=null||dist(h,p)>7)
   return roof!=null?'Return to the hospital helipad.':'Return within 7 m of the lead helicopter.'
  if(h.wing)assignSeats(h,team)
  if(p.room){delete p.room;delete plan.interior;p.visitSeq=(p.visitSeq||0)+1}
  p.onFinch=true;p.vx=p.vz=0
 }
 advanceStop(p)
 h.dest=destination(s,plan,p,'my waypoint')
 if(headcount(h)&&!h.loaded){startLoading(s,h);return 'Boarding squad · Both pilots will wait.'}
 h.stage='seated';h.t=0
 return depart(s,plan,h,p)
}
export function endFlight(s,plan,h,p){
 if(p.onFinch&&!drop(s,plan,h,p))return 'Exit obstructed.'
 if(h.stage==='stop')home(s,plan,h,p)
 delete p.gps
 return 'Flight ended.'
}
function cancel(s,plan,h,p){
 if(h.stage==='dispatch')release(s,plan,h)
 else if(h.stage==='seated'||h.stage==='loading'||h.stage==='stop'){
  const paused=h.stage==='stop'
  if(!drop(s,plan,h,p))return 'Exit obstructed. Choose a flight destination.'
  if(paused){
   if(!advanceStop(p))delete p.gps
   return 'Flight ended at '+h.dest.label
  }
 }else if(p.onFinch){
  h.dest={x:h.x,z:h.z,label:'Safe landing'}
  return depart(s,plan,h,p)
 }else home(s,plan,h,p)
 return 'Helicopter pickup cancelled.'
}
export function taxiRequest(s,plan,p,m){
 if(s.scenario==='western')return
 const h=s.airTaxi,busy=active(h),op=m.lab?.op
 if(op==='airCall'&&(![0,1].includes(m.lab.bot)||!roofSite(s,p)))return 'Use the hospital helipad.'
 const text=op==='airCall'?names[m.lab.bot]+', call a helicopter':m.text||''
 const rawOrder=words(text)
 const pair=rawOrder.match(/^(?:hey |hi |hello )?(?:(?:pip|bolt) )?(pip (?:and )?bolt|bolt (?:and )?pip|both guides|both pilots) (.+)$/)
 const joint=!!pair
 const {bot,line}=address(joint?(pair[1].startsWith('bolt')?'bolt ':'pip ')+pair[2]:text)
 const squad=/\b(squad|team|everyone|whole group|entire group|both helicopters|two helicopters|2 helicopters)\b/.test(line)
 if(veto(text))return busy?'No change to your flight.':undefined
 if(busy){
  if(bot>=0&&bot!==h.bot&&bot!==h.wing?.bot)return names[h.bot]+' is your pilot. Finish or cancel this trip first.'
  if(h.dest?.gps&&/^(?:clear|remove|delete|cancel|stop) (?:my |the )?(?:gps )?(?:route|navigation|waypoints?)$/.test(line)){
   const result=cancel(s,plan,h,p)
   if(!active(s.airTaxi)||!h.dest?.gps)delete p.gps
   return result
  }
  if(op==='airCancel'||/^(?:cancel|stop|never mind|cancel (?:my |the )?(?:(?:helicopter|heli|air) )?(?:ride|flight|pickup|taxi)|land here|let me out|land now)$/.test(line))return cancel(s,plan,h,p)
  if(op==='airBoard'||m.action==='use'||/^(?:board|board the helicopter|get in|hop in)$/.test(line))return board(s,plan,h,p)
  if(/^(?:status|status report|flight status|where are you)$/.test(line))return (h.wing?'Pip & Bolt · '+(headcount(h)+1)+' passengers':names[h.bot])+' · '+h.stage+' · '+(h.dest?.label||'Choose destination')
  if(/^(?:open |show )?(?:the )?map$/.test(line))return 'map'
 }
 const itinerary=routeOrder(line)==='air'
 const call=itinerary||joint&&/^(?:pick|take|bring|come get)/.test(line)||/\b(?:helicopters?|helis?|choppers?|copters?|air tax(?:i|is)|airlift|finch|flights?)\b/.test(line)||/\bfly (?:me|us|my|our|the|everyone|to|over|here)\b/.test(line)
 const target=line.match(/(?:^| )(?:fly|bring|take|drop)(?: me| us)?(?: off)? (there)$/)?.[1]??line.match(/(?:^|\s)(?:fly|bring|take|drop)(?: me| us)?(?: off)? (?:to|at|in|towards) (.+)$/)?.[1]
  ??line.match(/(?:^|\s)(?:to|towards) (.+)$/)?.[1]??line.match(/(?:^|\s)(?:at|in) (.+)$/)?.[1]
 const airTarget=op==='airPoint'||op==='airLot'||op==='airPlaza'
 if(!call&&!airTarget&&!(busy&&/^(?:take|bring|drop|go|head|to|land)\b/.test(line)))return
 if(/\b(?:and|then) (?:build|follow|patrol|hire|wait|drive|get out|cancel|spawn|stop)\b/.test(line))return 'Send your flight and other tasks separately.'
 if(!airTarget&&!/^(?:squad flight|i (?:want|need|would like)|send|call|hail|summon|come|pick|bring|take|go|grab|use|pilot|fetch|get|fly|give|airlift|air taxi|helicopters?|heli|chopper|flight|drop|head|to|land|request)\b/.test(line))return
 if(/\b(?:or|except|before|after|pip|bolt)\b/.test(line))return 'Choose one pilot and one destination.'
 let dest
 const lot=op==='airLot'&&parcel(m.lab.lot,s.sites)
 if(op==='airLot'&&!lot)return 'Choose a valid lot.'
 const raw=itinerary?'my waypoint':op==='airPlaza'?'plaza':lot?lot.code.toLowerCase():target?.replace(/ (?:by|in|with|using|via|on) (?:the |a |your |two |2 |both |separate )?(?:helicopters?|choppers?|helis?|finch|air taxi)$/,'')
 if(airTarget||raw&&!/^(?:(?:a|the|your) )?(?:pick up (?:my |our |the )?(?:(?:whole|entire) )?(?:squad|team|group)|pick us up|come get us|helicopter|heli|chopper|finch|air taxi|(?:two |separate |2 |both )?(?:helicopters|choppers|helis)|my location|me|pick me up|come get me|come pick me up)$/.test(raw)){
  dest=destination(s,plan,p,raw,m.lab)
  if(!dest?.label){
   if(dest?.options)dest.options=dest.options.map(line=>(joint||squad?'Pip and Bolt, ':bot>=0?names[bot]+', ':'')+line)
   return dest
  }
 }
 if(busy){
  if(!dest)return names[h.bot]+' is already your pilot.'
  if(h.dest?.gps&&!dest.gps)delete p.gps
  h.dest=dest
  return p.onFinch&&h.stage!=='loading'?depart(s,plan,h,p):'Destination · '+dest.label
 }
 if(airTarget)return 'Call an air taxi first.'
 if(h?.stage==='return'&&bot>=0&&h.bot!==bot&&h.wing?.bot!==bot)return names[h.bot]+' is returning. Call that pilot now or wait for landing.'
 if(!canRide(s,p))return 'Call outside on foot with empty hands after finishing your ride or shift.'
 const pad=roofSite(s,p)
 const deck=pad&&level(layout(pad),3)
 const route=pad&&walkPath(deck.interior,p.room,deck.board)
 if(pad&&!route)return 'Walk closer to the west terrace.'
 function approach(n){
  if(!pad)return
  p.room.airCall={bot:n}
  p.room.route=[...route,deck.board]
 }
 const team=followers(s)
 // A second guide following the player can pilot the other helicopter
 // even if there are no pedestrian passengers in the group.
 const escort=dest?.gps&&s.bots.some((b,i)=>b.leader===0&&i!==bot)
 const paired=dest?.gps&&p.gps.next?.length||team.length>0||joint||squad||escort
 if(!team.length&&!escort&&squad&&!joint&&/\b(squad|team|group)\b/.test(line))
  return {question:'No walkers following. Form a squad first, then call for a flight.',options:['Form a squad','Call a helicopter']}
 if(team.length>8||team.some(o=>o.fall||o.building||o.grip||o.ride>=0||o.resident?.inside||o.onFinch||o.boarding))return 'Wait for all squad members to be free on foot. No one left behind.'
 if(h?.stage==='return'){
  if(paired&&!h.wing)return 'Wait for the first helicopter to park before calling both pilots.'
  if(h.wing&&h.wing.bot===bot){
   for(const key of ['x','y','z','yaw','bot','base','following','leg']){
    const value=h[key];h[key]=h.wing[key];h.wing[key]=value
   }
  }
  approach(h.bot);h.dest=dest
  if(h.wing)assignSeats(h,team)
  collect(s,plan,h,p)
  return names[h.bot]+' · Turning back to pick you up.'
 }
 const free=b=>!b.taxi&&!b.job&&!b.fall&&!b.building&&!(b.ride>=0)&&(b.owner==null||b.owner===0)&&!b.grip
 const n=bot<0?s.bots.findIndex(free):bot,b=s.bots[n]
 if(!b||!free(b))return (b?names[n]+' is':'Both pilots are')+' busy. Try another pilot later.'
 if(paired&&!free(s.bots[1-n]))return names[1-n]+' is busy. Both pilots must be available for the squad.'
 const parked=h?fleet(h):[]
 const main=parked.find(c=>c.lastPilot===n)||parked[0],other=parked.find(c=>c!==main)
 const base=main?pose(main):landing(s,plan,null,{x:-10,z:-21},p)
 if(!base)return 'No clear launch area near the plaza.'
 const trip={...base,base,bot:n,stage:'dispatch',t:0,yaw:0,dest}
 if(paired){
  const wingBase=other?pose(other):partnerSpot(s,plan,{...base,wing:{x:base.x+10,z:base.z}},base,p)
  if(!wingBase)return 'Clear space for a second helicopter near the plaza.'
  trip.wing={...wingBase,base:wingBase,bot:1-n,yaw:0}
  assignSeats(trip,team)
 }else if(other)trip.standby=other
 approach(n)
 s.airTaxi=trip
 for(const c of fleet(trip))reservePilot(s,p,c)
 taxiHull(plan,trip)
 if(paired)return 'Pip & Bolt · Two helicopters dispatched · '+(team.length+1)+' passengers'
 return names[n]+' · Helicopter dispatched'+(dest?' to take you to '+dest.label:'. Choose a destination.')
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function animate(h){
 for(const c of fleet(h)){
  const {start,end,duration,turn,heading}=c.leg
  const rise=ease(h.t/150),cruise=ease((h.t-150)/Math.max(1,duration-300)),lower=ease((h.t-duration+150)/150)
  const altitude=c===h?36:40
  if(c===h){
   c.x=start.x+(end.x-start.x)*cruise;c.z=start.z+(end.z-start.z)*cruise
  }else{
   // Rotate the formation around its lead. Interpolating each position
   // independently could cross the two rotor discs when changing sides.
   const a=Math.atan2(start.z-h.leg.start.z,start.x-h.leg.start.x)
   const b=Math.atan2(end.z-h.leg.end.z,end.x-h.leg.end.x)
   const offset=a+angle(b-a)*cruise
   const r=dist(start,h.leg.start)*(1-cruise)+dist(end,h.leg.end)*cruise
   c.x=h.x+Math.cos(offset)*r;c.z=h.z+Math.sin(offset)*r
  }
  c.y=start.y+(altitude-start.y)*rise+(end.y-altitude)*lower
  c.yaw=(heading+turn*rise)*(1-lower)
 }
}
function collect(s,plan,h,p){
 const pad=roofSite(s,p)
 const end=pad?siteTarget(pad):landing(s,plan,h,p,p)
 const other=end&&h.wing&&partnerSpot(s,plan,h,end,p)
 if(!end||h.wing&&!other){home(s,plan,h,p);p.notice='No safe pickup. Move to open ground.';return}
 h.anchor=pose(p);fly(h,'pickup',end,other)
}
function dispatch(s,plan,h,p){
 let ready=true
 for(const c of fleet(h)){
  const b=s.bots[c.bot]
  if(b.fall||h.t>3000){
   release(s,plan,h);p.notice=names[c.bot]+' could not reach the helicopter. Pickup cancelled.';return
  }
  if(dist(c,b)>2.8||b.air||b.traverse){
   const side=b.x<c.x?-1:1
   navigate(s,plan,b,{x:c.x+side*2.05,z:c.z},8,1/60);ready=false
  }
 }
 if(!ready)return
 for(const c of fleet(h)){
  const b=s.bots[c.bot]
  b.onFinch=true;b.walking=false;b.vx=b.vz=0;forget(b)
 }
 collect(s,plan,h,p)
}
function arrive(s,plan,h,p){
 if(h.stage==='return'){
  const positions=fleet(h).map(c=>safeSpot(s,plan,c))
  if(positions.every(Boolean)){
   fleet(h).forEach((c,i)=>Object.assign(s.bots[c.bot],positions[i]))
   release(s,plan,h)
  }else home(s,plan,h,p)
  return
 }
 if(h.stage==='pickup'){
  h.stage='waiting';h.t=0
  if(p.room?.airCall)p.room.airCall.arrived=true
  p.notice=h.wing?'Both pilots landed · Board with '+names[h.bot]+'.':names[h.bot]+' has landed · Walk over and board.'
 }else if(h.dest.gps&&p.gps?.next?.length){
  h.stage='stop';h.t=0
  holdStop(p,h.bot,true)
 }else if(drop(s,plan,h,p)){
  if(h.dest.gps)delete p.gps
  p.notice=(h.wing?'Pip & Bolt':names[h.bot])+' · Arrived at '+h.dest.label+(h.wing&&p.room?' · Squad at Admissions':'')
 }
}
export function taxiStep(s,plan,p){
 const h=s.airTaxi
 if(!h||h.stage==='idle')return
 h.t++
 if(h.stage==='dispatch')dispatch(s,plan,h,p)
 else if(h.stage==='waiting'){
  if(h.t>3600){home(s,plan,h,p);p.notice='Pickup expired. Call again when ready.'}
  else if(dist(h,p)>13&&dist(p,h.anchor)>6)collect(s,plan,h,p)
 }else if(h.stage==='loading'){
  if(loadStep(s,plan,h,admissions(s,h.leg.end))){
   h.stage='seated';h.t=0
   p.notice=h.dest?depart(s,plan,h,p):'All aboard · Pick a destination.'
  }else if(h.t>3600&&drop(s,plan,h,p))p.notice='Boarding timed out. Squad regrouping at pickup.'
 }else if(h.stage==='stop'){
  h.t=0
  if(!p.gps?.hold)holdStop(p,h.bot,true)
 }else if(h.stage==='return'&&!h.leg){
  if(!(h.t%60))home(s,plan,h,p)
 }else if(h.stage!=='seated'){
  const {end,duration}=h.leg
  if(h.t>=duration-150){
   const moving=h.stage==='pickup'&&dist(end,p)>9&&dist(p,h.anchor)>4
   if(moving||fleet(h).some(c=>!clearAt(s,plan,h,c.leg.end,p))){
    if(h.stage==='pickup')collect(s,plan,h,p)
    else if(h.stage==='return')home(s,plan,h,p)
    else{
     const result=depart(s,plan,h,p)
     if(h.t===0)p.notice='Landing blocked · Diverting nearby.'
     else {h.t=duration-150;p.notice=result}
    }
   }
  }
  if(h.leg)animate(h)
  if(h.t>=duration&&h.leg)arrive(s,plan,h,p)
 }
 taxiHull(plan,s.airTaxi)
 if(s.airTaxi===h)positionCrew(s,h)
 if(p.onFinch)Object.assign(p,pose(h))
}
