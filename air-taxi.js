// Guide flights belong to the local sandbox worker. The client can request
// a pilot and destination, never an aircraft pose, passenger or landing height.
import {address,veto,words} from './amp-language.js?v=airtaxi1'
import {byMap,limitX,limitZ} from './land.js?v=airtaxi1'
import {layout} from './evermoot.js?v=airtaxi1'
import {hospital,plazaPad} from './air-shuttle.js?v=airtaxi1'
import {hospitalPad,level} from './floors.js?v=airtaxi1'
import {danger,safeSpot,parkedHull} from './piloting.js?v=airtaxi1'
import {walkPath} from './bakehouse.js?v=airtaxi1'
import {navigate,forget} from './navigation.js?v=airtaxi1'
import {resetMotion} from './traversal.js?v=airtaxi1'
import {plots,front} from './plots.js?v=airtaxi1'

const names=['Pip','Bolt']
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pose=o=>({x:o.x,y:o.y||0,z:o.z})
const active=h=>h&&h.stage!=='idle'&&h.stage!=='return'
const lotName=n=>byMap.find(o=>o.lot===n)?.code
const codeOf=text=>text.replace(/\b([a-f]) (?:([1-6])|(one|two|three|four|five|six))\b/g,
 (_,c,n,w)=>c+(n||['','one','two','three','four','five','six'].indexOf(w)))
function siteTarget(t){
 const l=layout(t),label=l.b.name+' '+lotName(t.lot)
 return hospital(t)?{...hospitalPad(l.exterior),label,roof:t.lot}:{...l.door,z:l.door.z-4,label}
}
function destination(s,plan,p,raw,m){
 const sites=s.sites||[]
 if(m?.op==='airPoint'){
  if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||Math.abs(m.x)>limitX(plan)+1||Math.abs(m.z)>limitZ(plan)+1)return 'Pick a point inside Tiny Town.'
  return {x:m.x,z:m.z,label:'Map pin'}
 }
 let line=codeOf(raw).replace(/^(?:the |a |an )/,'').replace(/^(?:closest|nearest) /,'')
 if(/^(?:central |town |main )?(?:plaza|square|spawn|start|starting point|town center|town centre|base|downtown)$/.test(line))return {...plazaPad,label:'Central plaza'}
 const lot=byMap.find(q=>q.code.toLowerCase()===line.split(' ').at(-1))
 if(lot){
  const t=sites.find(o=>o.lot===lot.lot)
  const label=line.slice(0,-2).replace(/\b(?:on|at|in|to|lot|plot)\b/g,'').trim()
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
 if(spot.roof!=null)return s.sites.some(t=>hospital(t)&&t.lot===spot.roof)
 if(Math.abs(spot.x)>limitX(plan)-4.6||Math.abs(spot.z)>limitZ(plan)-4.6)return false
 if(p&&!p.onFinch&&dist(spot,p)<3.5)return false
 if(danger(s,plan,spot,layout,true).top>0)return false
 return !!safeSpot(s,plan,{...spot,yaw:0})
}
function landing(s,plan,h,target,p){
 if(target.roof!=null&&clearAt(s,plan,h,target,p))return target
 for(const r of [0,4.5,6,8,10,13,16,20,24,29,34,41,50]){
  for(let j=0;j<(r?24:1);j++){
   const a=j*Math.PI/12+(target===p?p.a-Math.PI/2:0)
   const spot={x:target.x+Math.cos(a)*r,z:target.z+Math.sin(a)*r,y:0}
   if(dist(spot,plazaPad)<1.8)spot.y=plazaPad.y
   if(clearAt(s,plan,h,spot,p))return spot
  }
 }
}
// Parked collision is derived from the current leg, including after a reload.
export function taxiHull(plan,h){
 const parked=h&&['idle','dispatch','waiting','seated'].includes(h.stage)&&h.leg?.end?.roof==null
 const key=parked?h.x+','+h.z:''
 if((plan.airKey||'')===key)return
 plan.airKey=key
 for(let n=plan.blocks.length-1;n>=0;n--)if(plan.blocks[n][0]==='airTaxi')plan.blocks.splice(n,1)
 if(parked)for(const piece of parkedHull(h)){piece[0]='airTaxi';plan.blocks.push(piece)}
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
function fly(h,stage,end){
 const start=pose(h),n=Math.ceil(dist(start,end)*2.45)
 h.stage=stage;h.t=0
 h.leg={start,end,heading:h.yaw,turn:angle(Math.atan2(end.x-h.x,end.z-h.z)-h.yaw),duration:300+n}
}
function release(s,plan,h){
 const b=s.bots[h.bot]
 const q=s.players[0]?.room
 if(q?.airCall)delete q.airCall
 delete b.taxi;delete b.onFinch;b.owner=null
 forget(b);resetMotion(b)
 s.airTaxi={...pose(h),yaw:0,stage:'idle',lastPilot:h.bot}
 taxiHull(plan,s.airTaxi)
}
function home(s,plan,h,p){
 if(p.room?.airCall)delete p.room.airCall
 const end=landing(s,plan,h,h.base,p)
 if(end)fly(h,'return',end)
 else {h.stage='return';delete h.leg;h.t=0}
}
function depart(s,plan,h,p){
 const end=landing(s,plan,h,h.dest)
 if(!end)return 'No safe landing nearby. Pick another destination.'
 fly(h,'ride',end)
 return names[h.bot]+' · Flying to '+h.dest.label
}
function board(s,plan,h,p){
 if(h.stage!=='waiting')return 'Wait until the helicopter lands.'
 if(!canRide(s,p)||dist(h,p.room||p)>7)return 'Approach the helicopter on foot within 7 m.'
 if(p.room){
  delete p.room;delete plan.interior;p.visitSeq=(p.visitSeq||0)+1
 }
 p.onFinch=true;p.vx=p.vz=0;h.stage='seated';h.t=0
 return h.dest?depart(s,plan,h,p):'Aboard · Choose a destination on the map or tell your pilot.'
}
function drop(s,plan,h,p){
 const end=h.leg?.end
 if(end?.roof!=null){
  const l=layout(s.sites.find(t=>t.lot===end.roof)),deck=level(l,3)
  p.room={plot:end.roof+6,floor:3,...deck.board,a:Math.PI,vx:0,vz:0,car:-1,ride:-1,y:0}
  p.x=l.door.x;p.z=l.door.z-1.45;plan.interior=deck.interior
 }else{
  const spot=safeSpot(s,plan,h)
  if(!spot)return false
  Object.assign(p,spot)
 }
 delete p.onFinch;resetMotion(p);p.vx=p.vz=0;p.grace=1
 p.visitSeq=(p.visitSeq||0)+1
 home(s,plan,h,p)
 return true
}
function cancel(s,plan,h,p){
 if(h.stage==='dispatch')release(s,plan,h)
 else if(h.stage==='seated'){
  if(!drop(s,plan,h,p))return 'Exit obstructed. Choose a flight destination.'
 }else if(p.onFinch){
  const dest={x:h.x,z:h.z,label:'Safe landing'}
  h.dest=dest;return depart(s,plan,h,p)
 }else home(s,plan,h,p)
 return 'Helicopter pickup cancelled.'
}
export function taxiRequest(s,plan,p,m){
 const h=s.airTaxi,busy=active(h),op=m.lab?.op
 if(op==='airCall'&&(![0,1].includes(m.lab.bot)||!roofSite(s,p)))return 'Use the hospital helipad on L4.'
 const text=op==='airCall'?names[m.lab.bot]+', call a helicopter':m.text||'',{bot,line}=address(text)
 if(veto(text))return busy?'No change to your flight.':undefined
 if(busy){
  if(bot>=0&&bot!==h.bot)return names[h.bot]+' is your pilot. Finish or cancel this trip first.'
  if(op==='airCancel'||/^(?:cancel|stop|never mind|cancel (?:my |the )?(?:(?:helicopter|heli|air) )?(?:ride|flight|pickup|taxi)|land here|let me out|land now)$/.test(line))return cancel(s,plan,h,p)
  if(op==='airBoard'||m.action==='use'||/^(?:board|board the helicopter|get in|hop in)$/.test(line))return board(s,plan,h,p)
  if(/^(?:status|status report|flight status|where are you)$/.test(line))return names[h.bot]+' · '+h.stage+' · '+(h.dest?.label||'Choose destination')
  if(/^(?:open |show )?(?:the )?map$/.test(line))return 'map'
 }
 const call=/\b(?:helicopter|heli|chopper|copter|air taxi|airlift|finch|flight)\b/.test(line)||/\bfly (?:me|us|to|over|here)\b/.test(line)
 const target=line.match(/(?:^|\s)(?:fly|bring|take|drop)(?: me| us)?(?: off)? (?:to|at|in|towards) (.+)$/)?.[1]
  ??line.match(/(?:^|\s)(?:to|towards) (.+)$/)?.[1]??line.match(/(?:^|\s)(?:at|in) (.+)$/)?.[1]
 const airTarget=op==='airPoint'||op==='airLot'||op==='airPlaza'
 if(!call&&!airTarget&&!(busy&&/^(?:take|bring|drop|go|head|to|land)\b/.test(line)))return
 if(/\b(?:and|then) (?:build|follow|patrol|hire|wait|drive|get out|cancel|spawn|stop)\b/.test(line))return 'Send your flight and other tasks separately.'
 if(!airTarget&&!/^(?:i (?:want|need|would like)|send|call|hail|summon|come|pick|bring|take|go|grab|use|pilot|fetch|get|fly|give|airlift|air taxi|helicopter|heli|chopper|flight|drop|head|to|land|request)\b/.test(line))return
 if(/\b(?:or|except|before|after|pip|bolt)\b/.test(line))return 'Choose one pilot and one destination.'
 let dest
 const lot=op==='airLot'&&byMap.find(q=>q.lot===m.lab.lot)
 if(op==='airLot'&&!lot)return 'Choose a valid lot.'
 const raw=op==='airPlaza'?'plaza':lot?lot.code.toLowerCase():target?.replace(/ (?:by|in|with|using|via|on) (?:the |a |your )?(?:helicopter|chopper|heli|finch|air taxi)$/,'')
 if(airTarget||raw&&!/^(?:(?:a|the|your) )?(?:helicopter|heli|chopper|finch|air taxi|my location|me|pick me up|come get me|come pick me up)$/.test(raw)){
  dest=destination(s,plan,p,raw,m.lab)
  if(!dest?.label){
   if(dest?.options)dest.options=dest.options.map(line=>(bot>=0?names[bot]+', ':'')+line)
   return dest
  }
 }
 if(busy){
  if(!dest)return names[h.bot]+' is already your pilot.'
  h.dest=dest
  return p.onFinch?depart(s,plan,h,p):'Destination · '+dest.label
 }
 if(airTarget)return 'Call an air taxi first.'
 if(h?.stage==='return'&&bot>=0&&h.bot!==bot)return names[h.bot]+' is returning. Call that pilot now or wait for landing.'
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
 if(h?.stage==='return'){
  approach(h.bot);h.dest=dest;collect(s,plan,h,p)
  return names[h.bot]+' · Turning back to pick you up.'
 }
 const free=b=>!b.taxi&&!b.job&&!b.fall&&!b.building&&!(b.ride>=0)&&(b.owner==null||b.owner===0)&&!b.grip
 const n=bot<0?s.bots.findIndex(free):bot,b=s.bots[n]
 if(!b||!free(b))return (b?names[n]+' is':'Both pilots are')+' busy. Try another pilot later.'
 const base=h?pose(h):landing(s,plan,null,{x:-10,z:-21},p)
 if(!base)return 'No clear launch area near the plaza.'
 approach(n)
 s.airTaxi={...base,base,bot:n,stage:'dispatch',t:0,yaw:0,dest}
 if(p.guide===n)p.guide=-1
 Object.assign(b,{taxi:true,leader:null,owner:-2,goal:null,patrol:false})
 forget(b);taxiHull(plan,s.airTaxi)
 return names[n]+' · Helicopter dispatched'+(dest?' to take you to '+dest.label:'. Choose a destination.')
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function animate(h){
 const {start,end,duration,turn,heading}=h.leg
 const rise=ease(h.t/150),fly=ease((h.t-150)/(duration-300)),lower=ease((h.t-duration+150)/150)
 h.x=start.x+(end.x-start.x)*fly;h.z=start.z+(end.z-start.z)*fly
 h.y=start.y+(36-start.y)*rise+(end.y-36)*lower
 h.yaw=(heading+turn*rise)*(1-lower)
}
function collect(s,plan,h,p){
 const pad=roofSite(s,p)
 const end=pad?siteTarget(pad):landing(s,plan,h,p,p)
 if(!end){home(s,plan,h,p);p.notice='No safe pickup. Move to open ground.';return}
 h.anchor=pose(p);fly(h,'pickup',end)
}
export function taxiStep(s,plan,p){
 const h=s.airTaxi
 if(!h||h.stage==='idle')return
 const b=s.bots[h.bot]
 h.t++
 if(h.stage==='dispatch'){
  if(b.fall||h.t>2400){
   release(s,plan,h);p.notice='Pilot could not reach the helicopter. Try the other guide.';return
  }
  if(dist(h,b)>2.8||b.air||b.traverse){
   navigate(s,plan,b,{x:h.x+2.05,z:h.z},8,1/60);return
  }
  b.onFinch=true;b.walking=false;b.vx=b.vz=0;forget(b)
  collect(s,plan,h,p)
 }else if(h.stage==='waiting'){
  if(h.t>3600){home(s,plan,h,p);p.notice='Pickup expired. Call again when ready.'}
  else if(dist(h,p)>13&&dist(p,h.anchor)>6)collect(s,plan,h,p)
 }else if(h.stage==='return'&&!h.leg){
  if(!(h.t%60))home(s,plan,h,p)
 }else if(h.stage!=='seated'){
  const {end,duration}=h.leg
  if(h.t>=duration-150){
   const moving=h.stage==='pickup'&&dist(end,p)>9&&dist(p,h.anchor)>4
   if(moving||!clearAt(s,plan,h,end,p)){
    if(h.stage==='pickup')collect(s,plan,h,p)
    else if(h.stage==='return')home(s,plan,h,p)
    else{
     const next=landing(s,plan,h,h.dest)
     if(next){fly(h,'ride',next);p.notice='Landing blocked · Diverting nearby.'}
     else {h.t=duration-150;p.notice='No safe landing. Choose another destination.'}
    }
   }
  }
  if(h.leg)animate(h)
  if(h.t>=duration&&h.leg){
   if(h.stage==='return'){
    const exit=safeSpot(s,plan,h)
    if(exit){Object.assign(b,exit);release(s,plan,h)}
    else home(s,plan,h,p)
    return
   }
   if(h.stage==='pickup'){
    h.stage='waiting';h.t=0
    if(p.room?.airCall)p.room.airCall.arrived=true
    p.notice=names[h.bot]+' has landed · Walk over and board.'
   }else if(drop(s,plan,h,p))p.notice=names[h.bot]+' · Arrived at '+h.dest.label
  }
 }
 taxiHull(plan,h)
 if(b.onFinch)Object.assign(b,pose(h))
 if(p.onFinch)Object.assign(p,pose(h))
}
