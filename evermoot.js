import {groundRoute,bends} from './gps-route.js?v=ward2'
import {checkLand,locate,touches,contains,approach} from './subdivision.js?v=ward2'
import {underBuilding,retireEntrance} from './city.js?v=ward2'
import {connect} from './careers.js?v=trade1'
import {limitX,limitZ,parcel,parcels} from './land.js?v=plots1'
import {bakery,bakerStep,walkPath,walkStep} from './bakehouse.js?v=squadflight1'
import {library} from './homes.js?v=town1'
import {haulToSite,unload} from './site-delivery.js?v=haul2'
import {navigate,forget} from './navigation.js?v=sides1'
import {clear,resetMotion} from './traversal.js?v=high1'
import {pilotRequest,pilotStep,parkedHull,safeSpot} from './piloting.js?v=haul2'
import {townWalkers as walkers} from './people.js?v=haul2'
import {openMarket} from './village-economy.js?v=trade1'
import {endIndoorShift,placeArrival} from './village-life.js?v=haul2'
import {board,fly,plazaPad} from './air-shuttle.js?v=ward2'
import {floorNames,lobbyDepth,groundFloor,level,routeFloor,transit,number} from './floors.js?v=ward2'
import {architecture} from './architecture.js?v=town1'
export {library}
const cache=new Map()
export function layout(site){
 const key=(site.lot>30?"custom":site.lot)+site.id+(site.compact?'@legacy':'')
 if(cache.has(key))return cache.get(key)
 const b=library.find(o=>o.id===site.id),[width,depth]=b.size
 const shell=architecture(b,site.compact),single=site.lot>30
 const names=single?[shell.kind==='hospital'?'Admissions':'Ground floor']:floorNames(b,shell)
 const {x:cx,z:cz}=site.lot>30?{x:0,z:-shell.d/2}:parcel(site.lot),exterior={...shell,x:cx,z:cz+shell.d/2}
 // Most custom plans can use the whole shell. Where the blueprint entry is
 // offset from the centered street door, keep a connecting entrance hall.
 const center=['hospital','castle'].includes(shell.kind)
 const inset=names.length>1||single&&center&&b.entry!==width/2?lobbyDepth:0
 const sx=shell.w/width,sz=(shell.d-inset)/depth,scale=Math.min(1,sx,sz)
 const point=([x,z])=>({x:cx+(width/2-x)*sx,z:cz+inset+(depth-z)*sz})
 const rect=([x,z,w,d])=>({...point([x+w/2,z+d/2]),w:w*sx,d:d*sz})
 const walls=[],seen=new Set()
 function edge(axis,fixed,start,len){
  const cuts=b.doors.filter(([a,x,z])=>a===(axis==='z'?'y':'x')&&(a==='x'?z:x)===fixed)
  for(let i=start;i<start+len;i+=.25){
   const id=[axis,fixed,i].join()
   if(seen.has(id)||cuts.some(([,x,z,w])=>Math.abs(i+.125-(axis==='x'?x:z))<w/2))continue
   seen.add(id)
   const last=walls.at(-1)
   if(last&&last.axis===axis&&last.fixed===fixed&&last.end===i)last.end+=.25
   else walls.push({axis,fixed,start:i,end:i+.25})
  }
 }
 for(const [x,z,w,d] of b.rooms){
  for(const v of [z,z+d])edge('x',v,x,w)
  for(const u of [x,x+w])edge('z',u,z,d)
 }
 const segments=walls.map(({axis,fixed,start,end})=>rect(axis==='x'?[start,fixed-.06,end-start,.12]:[fixed-.06,start,.12,end-start]))
 const props=b.props.map(([type,...a])=>({type,...rect(a)}))
 // The citadel lobby compresses its two beds into 1.45 m. Keep the heads
 // against the rear wall and use the empty space at the foot of each bed.
 if(single&&b.id==='Castle/citadel')for(const p of props)if(p.type==='bed'&&p.d<2){
  p.z-=(2.05-p.d)/2+.09
  p.d=2.05;p.w=1.12
 }
 const entry=point([b.entry,depth])
 const door={x:center?cx:Math.max(cx-shell.w/2+3.3,Math.min(cx+shell.w/2-3.3,entry.x)),z:cz}
 if(!inset)door.x=entry.x
 const gates=b.exits.filter(([,x,z])=>!inset||x!==b.entry||z!==depth).map(([a,x,z,w])=>rect(a==='x'?[x-w/2,z-.06,w,.12]:[x,z-w/2,.12,w]))
 const approach=inset?[door,{x:door.x,z:cz+3.56},{x:entry.x,z:cz+3.56},entry]:[door]
 const data=groundFloor({b,exterior,door,entry,scale,names,inset,roof:single&&shell.kind==='hospital',n:0,gates,segments,props,rooms:b.rooms.map(rect),bounds:{x:cx,z:exterior.z,w:shell.w,d:shell.d},
  legacy:{x:cx,z:cz+Math.min(depth,26)/2,w:width,d:Math.min(depth,26)},
  uses:b.uses.map(([action,at,worker,result,effect])=>({action,...point(at),worker,result,effect})),
  team:b.team.map(([action,path,yaw])=>({action,path:[...approach,...path.map(point)],a:-yaw}))})
 cache.set(key,data)
 return data
}
export const outside=t=>t.placement||layout(t)
export function syncSites(plan,sites=[]){
 const key=sites.filter(t=>t.ready).map(t=>t.lot+t.id+!!t.compact+!!t.docked+!!t.finch).join('|')
 if((plan.siteKey||'')===key)return
 plan.siteKey=key
 for(let i=plan.blocks.length-1;i>=0;i--)if(['estate','shuttle'].includes(plan.blocks[i][0]))plan.blocks.splice(i,1)
 for(const t of sites)if(t.ready){
  const {exterior:{x,z,w,d,h},door}=outside(t)
  plan.blocks.push(['estate',x,z,w,d,h,door.x,...(t.placement?[door.z,door.nx,door.nz]:[])])
  if(t.finch)plan.blocks.push(...parkedHull(t.finch))
  if(t.docked)plan.blocks.push(...parkedHull({...plazaPad,yaw:t.parkYaw||0}))
 }
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function blocked(s,t){return !!siteBlocker(s,t)}
function siteBlocker(s,t){
 const hit=(q,label)=>({x:q.x,z:q.z,label})
 const o=outside(t).exterior
 if(!t.ready&&!t.placement){
  for(const a of s.sites)if(a.placement&&touches(o,a.placement.exterior,2.8))return hit(o,'a custom building')
  for(const a of s.city?.plots||[])if(touches(o,a))return hit(o,'plot '+a.id)
 }
 const drawn=!t.ready&&underBuilding(s.city,o)
 if(drawn)return hit(o,'a drawn '+(drawn.kind==='area'?'movement area':drawn.kind))
 const parked=['idle','stop'].includes(s.airTaxi?.stage)&&s.airTaxi
 for(const c of [parked,parked?.wing,s.airTaxi?.standby])if(c&&Math.abs(c.x-o.x)<o.w/2+4.5&&Math.abs(c.z-o.z)<o.d/2+4.5)return hit(c,'helicopter')
 for(const a of s.sites)if(a.finch&&Math.abs(a.finch.x-o.x)<o.w/2+4.4&&Math.abs(a.finch.z-o.z)<o.d/2+4.4)return hit(a.finch,'helicopter')
 for(const q of [...s.cars,s.crate,...s.props,...s.players,...s.people,...s.bots]){
  const r=q?.model?2.9:.45
  if(!q||q.hidden||Math.abs(q.x-o.x)>=o.w/2+r||Math.abs(q.z-o.z)>=o.d/2+r)continue
  if(!Number.isFinite(q.x)||!Number.isFinite(q.z))continue
  return hit(q,q.model|| (s.players.includes(q)?'player':q===s.bots[0]?'Pip':q===s.bots[1]?'Bolt':s.people.includes(q)?'pedestrian':q===s.crate?'crate':q.name||'loose object'))
 }
}
export function suspendSite(s,t){
 if(!t.founded||t.ready||t.suspended)return
 release(s,t)
 t.suspended=true
 delete t.via
}
function release(s,t){
 if(t.suspended)return
 unload(s,t)
 const b=s.bots[t.bot]
 delete b.building;delete b.atWork;b.owner=null;forget(b)
 if(t.crew){
  const p=s.players[0],side=p?.teams?.[t.bot]
  for(const q of [b,...t.crew.map(n=>s.people[n])]){
   if(!q)continue
   delete q.building;delete q.atWork;delete q.returnToTeam;forget(q)
   if(!t.founded&&side&&(q===b||side.ids.includes(q.id))){
    q.leader=0
    if(q===b)q.owner=0
   }
  }
  delete t.crew;delete t.routes
 }
}
export function nearest(s,p){
 if(!p.room||p.room.trip||p.room.flight||p.car>=0||p.ride>=0||p.fall||p.air||p.traverse)return
 p=p.room
 let best=.98,hit
 for(const t of s.sites||[])if(t.ready&&t.lot+6===p.plot){
  const {uses,blocks}=level(layout(t),p.floor)
  for(const [index,u] of uses.entries()){
   const d=dist(p,u)
   if(d>=best)continue
   if(blocks.some(([,x,z,w,h])=>[.2,.4,.6,.8].some(f=>Math.abs(p.x+(u.x-p.x)*f-x)<w/2&&Math.abs(p.z+(u.z-p.z)*f-z)<h/2)))continue
   hit={t,index,u};best=d
  }
 }
 return hit
}
export function station(s,plan,p,m,placement){
 const sites=s.sites??=[],t=sites.find(o=>o.lot===m.lot)
 const q=p.room
 if(['pilot','pickup','unload','land','exitPilot'].includes(m.op)){
  const reply=pilotRequest(s,plan,p,m,layout)
  syncSites(plan,sites)
  return reply
 }
 if(q?.flight)return 'Wait for landing.'
 if(q?.trip&&m.op!=='point')return 'Finish travelling first.'
 if(m.op==='fly'){
  const msg=board(s,plan,p,m.to,layout)
  if(p.room?.flight){
   for(const site of sites){delete site.docked;delete site.finch;delete site.parkYaw}
   syncSites(plan,sites)
  }
  return msg
 }
 if(m.op==='findUse'&&q?.floor&&!p.visit){
  const here=level(layout(sites.find(t=>t.lot+6===q.plot)),q.floor)
  const spot=here.uses[0]
  if(!spot)return 'Use the helipad to fly or return to Admissions.'
  const route=walkPath(here.interior,q,spot)
  if(!route)return 'Move closer to the mint tile.'
  q.route=route
  return 'Walking to '+spot.action.toLowerCase()+'.'
 }
 if(m.op==='floor'&&q){
  const current=sites.find(o=>o.ready&&o.lot+6===q.plot),l=layout(current)
  if(p.visit||s.work.economy.firms[q.plot]?.relief?.task?.indoor&&s.work.economy.firms[q.plot].relief.id===p.account)return 'Finish your work first.'
  if(l.names.length===1){
   if(!l.roof)return 'Everything is on the ground floor.'
   if(q.airCall||m.via!=='helipad'||m.to!==(q.floor===3?0:3))return 'Use the hospital helipad access.'
   const dest=level(l,m.to)
   delete q.route
   Object.assign(q,dest.board||{x:l.door.x,z:l.door.z+.32},{floor:m.to,y:0,vx:0,vz:0,walking:false,a:Math.PI})
   plan.interior=dest.interior
   return m.to?'Hospital helipad':'Back in Admissions.'
  }
  if(!routeFloor(l,q,m.to,m.via))return 'Choose another floor or move closer to the lobby.'
  return 'Taking the '+m.via+' to '+number(m.to)+' · '+l.names[m.to]
 }
 if(m.op==='exitSite'&&p.room){
  if(q.floor)return 'Return to the ground floor to exit.'
  for(const offset of [0,2,-2,4,-4,6,-6,8,-8])for(const dz of [0,-1,-2,-3,-5]){
   const custom=sites.find(o=>o.lot+6===q.plot)?.placement
   const {x,z}=custom?approach(custom.door,1.45-dz,offset):{x:p.x+offset,z:p.z+dz}
   if(!clear(s,plan,x,z,0))continue
   delete p.room;delete p.visit;delete plan.interior
   Object.assign(p,{x,z,a:custom?custom.turn*Math.PI/2:x>10?-Math.PI/2:Math.PI/2,vx:0,vz:0,visitSeq:(p.visitSeq||0)+1});resetMotion(p)
   return 'Back in Tiny Town.'
  }
  return 'The entrance is blocked.'
 }
 if(m.op==='point'&&p.room){
  const {x,z}=m
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>limitX(plan)||Math.abs(z)>limitZ(plan))return 'Choose a floor tile.'
  if(q.trip?.tick)return 'Finish travelling first.'
  const l=level(layout(sites.find(o=>o.lot+6===p.room.plot)),q.floor)
  if(!l.rooms.some(o=>Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2))return 'Choose a floor tile.'
  const path=walkPath(l.interior,p.room,{x,z})
  if(!path)return 'Choose open floor.'
  const job=s.work.economy?.firms[p.room.plot]?.relief
  if(job?.id===p.account&&job?.task?.indoor)delete job.task.pending
  delete q.trip;p.room.route=path
  return ''
 }
 if(m.op==='blueprint'){
  const b=library.find(o=>o.id===m.value)
  const instant=m.instant===true&&s.lab
  if(!b||!instant&&![0,1].includes(m.bot))return 'Choose a plan and guide.'
  if(sites.length>=parcels.length)return 'All 30 sites are occupied. Demolish a building first.'
  const bot=s.bots[m.bot]
  const side=!instant&&p.teams?.[m.bot]
  const led=side&&bot.leader===0&&bot.owner===0&&!p.convoy&&!bot.onFinch&&!bot.onTransit&&!bot.grip
  if(!instant&&(bot.building||bot.job||bot.fall||bot.ride>=0||!led&&(bot.leader!=null||bot.owner!=null)))return 'Guide busy. Ask them to wait or choose the other guide.'
  if(s.freeLand&&!placement){
   if(m.lot!=null)return 'Choose a plot in City builder.'
   const lot=s.city.nextLot||31,l=layout({lot,id:b.id})
   // Check reserved plots, then sample open ground around the caller.
   function* positions(){
    for(const q of s.city.plots||[])for(let turn=0;turn<4;turn++)yield locate(l,q.x,q.z,turn)
    for(let i=0;i<900;i++){
     const a=i*2.399963,r=16+5.9*Math.sqrt(i)
     const x=Math.round(p.x+Math.sin(a)*r),z=Math.round(p.z-Math.cos(a)*r)
     yield locate(l,x,z,(Math.round(a*2/Math.PI)+2)%4)
    }
   }
   for(const a of positions()){
    if(checkLand(s,a.exterior,layout,a.door)||blocked(s,{lot,id:b.id,placement:a}))continue
    placement={lot,x:a.x,z:a.z,turn:a.turn}
    break
   }
   if(!placement)return 'No room for that building. Clear land in City builder.'
  }
  const options=placement?[parcel(placement.lot)]:parcels.filter(o=>(m.lot==null||m.lot===o.lot)&&!sites.some(t=>t.lot===o.lot))
  if(!options.length)return 'Select an available plot.'
  const site={id:b.id,floors:1,compact:false,bot:instant?null:m.bot,ticks:0,counts:{},staff:[]}
  if(placement){
   const {lot,x,z,turn}=placement
   site.lot=lot;site.single=true
   const a=site.placement=locate(layout(site),x,z,turn)
   const error=checkLand(s,a.exterior,layout,a.door)
   if(error)return error
   a.plot=s.city?.plots?.find(o=>contains(o,[x,z]))?.id
  }
  const chosen=options.find(o=>{site.lot=o.lot;return !blocked(s,site)})
  if(!chosen)return options.length===1?'Lot '+options[0].code+' blocked by '+siteBlocker(s,site).label+'. Clear it or choose another lot.':'Clear drawings, people, vehicles or props from the building area.'
  if(s.freeLand){
   plan.city=s.city={...s.city,rev:s.city.rev+1,nextLot:site.lot+1}
   if(p.gps)p.gps.refresh=0
  }
  if(instant){
   sites.push(site);site.ticks=360;completeSite(s,plan,site);enroll(s,site,plan)
   return b.name+' placed on '+chosen.code+'. Visit entrance to go there.'
  }
  if(led){
   site.crew=side.ids.filter(n=>{
    const q=s.people[n]
    return q?.leader===0&&!q.fall&&!q.building&&!(q.ride>=0)&&!q.onFinch&&!q.onTransit&&!q.grip
   })
   for(const q of [bot,...site.crew.map(n=>s.people[n])]){
    delete q.tactic;delete q.fight;forget(q)
    Object.assign(q,{leader:null,building:true,returnToTeam:true})
   }
  }
  forget(bot);Object.assign(bot,{building:true,goal:null,patrol:false})
  sites.push(site)
  return ['Pip','Bolt'][m.bot]+' will build '+b.name+' on '+chosen.code+'.'
 }
 if(m.op==='utility'){
  const hit=nearest(s,p)
  if(!hit||p.visit)return 'Stand on a mint spot to interact.'
  const {t,index,u}=hit
  const f=s.work.economy.firms[p.room.plot]
  if(!p.room.floor&&f?.closed)return 'Business closed.'
  if(!p.room.floor&&f?.relief?.task?.indoor)return 'Complete your shift first.'
  if(!p.room.floor&&f?.relief?.task?.remaining)return 'Finish your work first.'
  if(f&&u.worker!=null&&!t.staff.some(q=>q.posted))return 'Waiting for an employee to arrive.'
  delete p.room.route;p.visit={lot:t.lot,index,ticks:0}
  return u.action+' Â· stay here for 4 seconds'
 }
 if(!t)return 'Site unavailable.'
 if(m.op==='cancelBuild'){
  if(t.ready||t.id!==m.value||t.bot!==m.bot)return 'Construction has changed. Check the lot again.'
  release(s,t);sites.splice(sites.indexOf(t),1);syncSites(plan,sites)
  return 'Build cancelled. The guide is available.'
 }
 if(m.op==='removeSite'){
  if(t.ready&&blocked(s,t))return 'Move people, vehicles and loose objects outside first.'
  if(t.ready){
   const plot=6+t.lot,title=s.registry.titles[plot],e=s.work.economy,f=e.firms[plot]
   if(title.owner!=='town'&&title.owner!==p.account||title.lease)return 'Only an unleased town site or your own property can be cleared.'
   if(f?.relief||s.people.some(o=>o.resident?.home===plot||o.resident?.shop===plot||o.resident?.store===plot)||s.players.some(o=>o?.room?.plot===plot))return 'Occupied. End contracts and release staff before clearing.'
   s.work.estates=s.work.estates.filter(o=>o.plot!==plot)
   delete s.registry.titles[plot];delete e.houses[plot];delete e.firms[plot];s.registry.version++
   for(const o of s.people)if(o.resident?.application?.plot===plot)delete o.resident.application
   retireEntrance(s,plan,t)
  }else release(s,t)
  sites.splice(sites.indexOf(t),1);syncSites(plan,sites)
  return 'Site cleared.'
 }
 if(m.op==='enterSite'&&t.ready&&!p.room){
  const {interior,door,b}=layout(t)
  if(dist(p,outside(t).door)>1.8||p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0||s.bots.some(o=>o.job&&!o.job.pause))return 'Approach the door on foot with empty hands after rides finish.'
  p.room={floor:0,plot:6+t.lot,x:door.x,z:door.z+.32,a:Math.PI,y:0,vx:0,vz:0,car:-1,ride:-1}
  plan.interior=interior;p.visitSeq=(p.visitSeq||0)+1;p.vx=p.vz=0
  return 'Entered '+b.name
 }
 if(m.op==='visitSite'&&t.ready){
  if(p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0)return 'Visit on foot with empty hands.'
  const {x,z}=approach(outside(t).door)
  if(!clear(s,plan,x,z,0))return 'Entrance blocked.'
  Object.assign(p,{visitSeq:(p.visitSeq||0)+1,x,z,a:Math.PI+(t.placement?.turn||0)*Math.PI/2,vx:0,vz:0});resetMotion(p)
  return 'Press E or tap Enter at the door.'
 }
}
export function buildOrder(s,plan,p,line,cmd){
 const match=cmd.match(/^(?:please )?(?:build|construct|make) (?:me )?(?:(?:a|an|the) )?(?:evermoot )?(.+)$/)
 if(!match)return
 const name=match[1],alias={bakery:'compact bakery',school:'village school',tavern:'the crooked fox',restaurant:'the crooked fox',diner:'the crooked fox',clinic:'infirmary'}[name]
 const b=library.find(o=>o.name.toLowerCase()===(alias||name))
 if(b)return station(s,plan,p,{op:'blueprint',value:b.id,bot:line.startsWith('bolt')?1:0})
}
function enroll(s,t,plan){
 const {b,team}=layout(t),plot=t.lot+6
 const w=s.work??={stock:{},claims:[],buildings:[],roads:[],state:'idle',owner:null}
 w.roads??=[];w.buildings??=[];w.estates??=[]
 if(w.estates.some(a=>a.plot===plot))return
 const house=b.family==='House'
 const type=/bakery/i.test(b.name)?0:/Tavern|Tea House|Banquet/.test(b.family+' '+b.name)?2:1
 const item=type===0?'bread':type===2?'meal':({
  Medical:'care kit',School:'study kit',Workshop:'crafted goods',Market:'provisions',Farm:'produce',
  Artisan:'crafts',Entertainment:'ticket',Church:'candles',Military:'gear',Office:'documents'
 })[b.family]||b.family.toLowerCase()+' supplies'
 const product={item,name:b.name,price:5+type}
 w.estates.push({plot,estate:b.name,style:'evermoot',kind:house?'house':'workshop',type,product,rev:(s.registry?.version||0)+1})
 const e=openMarket(w)
 if(!house){
  e.firms[plot].posts=team.map(j=>({...j.path.at(-1),action:j.action}))
  e.firms[plot].door=outside(t).door
  e.firms[plot].recipe=bakery(layout(t))
 }
 // Workers who live outside the map can later move into a local home.
 const roster=walkers()
 let need=2-s.people.filter(o=>!o.tester&&!o.building&&o.leader==null&&(house?!o.resident||o.resident.home===8:!o.resident||o.resident.shop==null)).length
 while(need-->0&&s.people.length<roster.length){
  const o=roster[s.people.length]
  o.x=0;o.z=8
  if(house){
   const {x,z}=approach(t.placement?.door||parcel(t.lot),1.25,(o.id%2?1:-1)*(t.placement?1:16))
   if(!s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<3)){
    o.x=x;o.z=z
   }
  }
  if(!placeArrival(s,plan,o,t.placement?.door))break
  s.people.push(o)
 }
 if(!house)for(const o of s.people){
  if(o.onFinch||o.boarding||o.resident||o.tester||o.building||o.leader!=null||o.ride>=0||o.fall)continue
  o.resident={home:8,phase:'home',moved:true,timer:1,shifts:0,cash:0}
 }
 for(const q of t.staff){q.posted=false;q.atWork=false}
}
export function restoreSites(s,plan){
 // A legacy save may have a parked car, loose object or resident in the new
 // wings. Keep that site's original ground area rather than moving anything.
 for(const t of s.sites||[])if(t.compact==null){
  const {legacy:a,exterior:b}=layout(t)
  const overlaps=(q,r,o)=>Math.abs(q.x-o.x)<o.w/2+r&&Math.abs(q.z-o.z)<o.d/2+r
  t.compact=[...s.cars,s.crate,...s.props||[],...s.players,...s.people||[],...s.bots].some(q=>{
   if(!q||q.hidden||q.room)return false
   const r=q.model?2.9:.45
   return overlaps(q,r,b)&&!overlaps(q,r,a)
  })
 }
 syncSites(plan,s.sites)
 for(const t of s.sites||[])if(t.ready){
  enroll(s,t,plan)
  const p=s.players[0],l=layout(t)
  const firm=s.work.economy.firms[t.lot+6]
  if(t.lot>30&&!t.single){
   // A local pre-update save can contain an upstairs worker or a pending
   // route through a former lobby. Keep contracts and completed steps.
   if(firm){
    firm.posts=l.team.map(j=>({...j.path.at(-1),action:j.action}))
    firm.recipe=bakery(l)
    if(firm.relief?.task)delete firm.relief.task.pending
   }
   const start={x:l.door.x,z:l.door.z+.32,y:0,floor:0}
   for(const a of t.staff){
    delete a.round;delete a.trip;delete a.route
    Object.assign(a,start,{next:0,posted:false,delay:0})
   }
   if(p?.room?.plot===t.lot+6){
    const q=p.room,deck=l.roof&&q.floor===3
    if(!q.flight&&!q.airCall){
     if(deck)Object.assign(q,level(l,3).board,{y:0})
     else Object.assign(q,start)
     delete q.route
    }
    delete q.trip;delete p.visit
   }
   t.single=true;t.floors=1
  }
  if(!t.floors){
   // Rebase old metre coordinates once. Keep contracts, step numbers, stock,
   // payroll and completed work. Replan walks against the new walls.
   if(firm){
    firm.door=l.door;firm.posts=l.team.map(j=>({...j.path.at(-1),action:j.action}))
    firm.recipe=bakery(l)
   }
   for(const a of t.staff)if(a.employee!=null){
    Object.assign(a,l.door,{next:0,posted:false,delay:0});delete a.route
    if(a.batch)a.z+=.32
   }
   if(p?.room?.plot===t.lot+6){
    const q=p.room,o=l.legacy
    const x=l.exterior.x+(q.x-o.x)*l.exterior.w/o.w
    const z=l.entry.z+(q.z-l.door.z)*(l.exterior.d-(l.entry.z-l.door.z))/o.d
    Object.assign(q,clear({cars:[]},l.interior,x,z,0)?{x,z}:{x:l.door.x,z:l.door.z+.32},{floor:0})
    delete q.route
    if(firm?.relief?.task)delete firm.relief.task.pending
   }
   t.floors=1
  }
  if(firm&&!firm.recipe)firm.recipe=bakery(l)
  if(!p)continue
  // Upgrade older walk-through saves without trapping players in the shell.
  const o=l.bounds
  if(!t.placement&&!p.room&&!p.onFinch&&p.car<0&&p.ride<0&&Math.abs(p.x-o.x)<o.w/2+.32&&Math.abs(p.z-o.z)<o.d/2+.32){
   const valid=l.rooms.some(r=>Math.abs(p.x-r.x)<r.w/2&&Math.abs(p.z-r.z)<r.d/2)&&clear({cars:[]},l.interior,p.x,p.z,0)
   p.room={plot:t.lot+6,x:valid?p.x:l.door.x,z:valid?p.z:l.door.z+.32,a:p.a,vx:0,vz:0,car:-1,ride:-1,y:0}
   p.x=l.door.x;p.z=l.door.z-1.45
  }
  if(p.room?.plot===t.lot+6)plan.interior=level(l,p.room.floor).interior
 }
}
// A second worker makes a round before returning to their assigned post.
// Only the existing work / payroll code completes a shift and releases pay.
function round(t,q,l){
 const r=q.round
 if(q.trip){transit(l,q);return true}
 const here=level(l,q.floor)
 if(!q.floor){
  if(!r.returning&&routeFloor(l,q,r.floor,r.up))return true
  if(!r.returning||!r.walkBack){
   r.walkBack=true
   q.route=walkPath(l.interior,q,{x:l.door.x,z:l.door.z+.32})
  }
  if(walkStep(l.interior,q,1/60))return true
  delete q.round;delete q.route
  return false
 }
 if(!r.returning){
  const spot=here.uses[0]
  q.route??=walkPath(here.interior,q,spot)||[]
  if(walkStep(here.interior,q,1/60))return true
  q.walking=false;q.a=Math.PI
  if(dist(q,spot)<.83){
   if(++r.time<210)return true
   const key=here.names[q.floor]+' rounds'
   t.counts[key]=(t.counts[key]||0)+1
  }
  r.returning=true
 }
 if(!routeFloor(l,q,0,r.up==='stairs'?'elevator':'stairs')){
  // A failed approach can be retried via the other landing.
  routeFloor(l,q,0,r.up)
 }
 return true
}
function runPosts(s,t,team,door){
 const plot=t.lot+6,f=s.work.economy.firms[plot]
 if(!f)return
 for(const o of s.people){
  const r=o.resident
  if(r?.shop!==plot||r.inside!==true)continue
  if(t.staff.some(q=>q.employee===o.id))continue
  if(f.closed){endIndoorShift(s,o,false);continue}
  const lane=[0,1,2].map(i=>(i+r.shifts+r.slot)%3).find(i=>t.staff[i].employee==null)
  if(lane==null)continue
  const q=t.staff[lane],l=layout(t)
  Object.assign(q,{employee:o.id,id:o.id,x:door.x,z:door.z+.32,y:0,floor:0,a:Math.PI,next:0,delay:0,posted:false})
  if(l.names.length>1&&(r.slot%2||r.shifts%2)&&t.staff.every(a=>!a.round)){
   const floor=1+(r.shifts%(l.names.length-1))
   q.round={floor,time:0,up:floor===1?'stairs':'elevator'}
  }
 }
 t.staff.forEach((q,i)=>{
  if(q.employee==null)return
  const o=s.people[q.employee],job=team[i],dest=job.path[q.next]
  if(q.round){
   if(f.closed){delete q.trip;delete q.round;delete q.route}
   else if(round(t,q,layout(t)))return
  }
  if(f.recipe){
   if(!q.batch)Object.assign(q,{x:door.x,z:door.z+.32,delay:0})
   if(!f.closed&&!bakerStep(layout(t).interior,q,t,f))return
   endIndoorShift(s,o,!f.closed)
   delete q.employee;delete q.batch;delete q.route;q.posted=q.atWork=false
   return
  }
  if(dest&&!f.closed){
   const d=dist(q,dest),k=Math.min(1,.061/(d||1))
   q.a=Math.atan2(dest.x-q.x,q.z-dest.z)
   q.walking=d>.01;q.x+=(dest.x-q.x)*k;q.z+=(dest.z-q.z)*k
   if(d<=.061)q.next++
   return
  }
  q.walking=false;q.a=job.a;q.posted=true;q.atWork=true
  if(!f.closed&&++q.delay<360)return
  if(!f.closed)q.done++
  endIndoorShift(s,o,!f.closed)
  delete q.employee;q.posted=q.atWork=false
 })
}
function completeSite(s,plan,t){
 const {door,b,team}=layout(t)
 t.ready=true;syncSites(plan,s.sites)
 if(t.bot!=null){
  connect(s,s.players[0],s.bots[t.bot],'Built '+b.name)
  if(t.assisted){
   connect(s,s.players[0],s.bots[1-t.bot],'Helped build '+b.name)
   connect(s,s.bots[0],s.bots[1],'Built together')
  }
  release(s,t)
  const end=t.placement&&approach(t.placement.door,2,1)
  if(s.bots[t.bot].leader==null)s.bots[t.bot].goal=end?[end.x,end.z]:[door.x+(door.x<0?3:-3),door.z-3]
 }
 t.staff=team.map((_,i)=>({id:8+t.lot*3+i,x:door.x,z:door.z-.7,a:Math.PI,next:0,delay:i*45,done:0}))
 if(t.bot!=null)s.players[0].notice=b.name+' ready on '+parcel(t.lot).code+(b.family==='Tavern'?'. Visit via Build → Restaurant.':'. Visit via Build → Buildings.')
}
export function moveInside(s,plan,p,input){
 const q=p.room
 const worker=s.work?.economy?.firms[q.plot]?.relief
 if(worker?.task?.service&&worker.id===p.account)return true
 if(q.flight?.manual){
  pilotStep(s,plan,p,input,layout)
  if(q.flight?.tick===1)syncSites(plan,s.sites)
  return true
 }
 if(q.flight){
  fly(s,plan,p,input,layout,safeSpot)
  if(!p.room){
   s.sites.find(t=>t.lot+6===q.plot).docked=true
   syncSites(plan,s.sites)
  }
  return true
 }
 if(!q.trip)return false
 if(!q.trip.tick&&Math.hypot(input.f,input.r)>.12){delete q.trip;return false}
 const l=layout(s.sites.find(t=>t.lot+6===q.plot))
 transit(l,q)
 plan.interior=level(l,q.floor).interior
 return true
}
export function siteStep(s,plan){
 for(const t of s.sites||[]){
  const {b,team,door}=layout(t)
  if(!t.ready){
   if(t.suspended)continue
   const bot=s.bots[t.bot],goal=approach(outside(t).door,1.9)
   const courier=haulToSite(s,plan,t,goal)
   let helping=0
   if(t.crew)for(const [j,id] of t.crew.entries()){
    const q=s.people[id]
    if(!q||q.fall||q===courier)continue
    const slot=approach(outside(t).door,1.9+1.3*Math.floor(j/4),(j%2?1:-1)*(1+Math.floor(j%4/2))*1.2)
    q.atWork=dist(q,slot)<.45
    if(q.atWork){
     q.vx=q.vz=0;q.walking=false;q.a=Math.PI+(t.placement?.turn||0)*Math.PI/2
     helping++
    }else if(t.founded){
     const paths=t.routes??={}
     let path=paths[id]
     if(!path||path.rev!==s.city.rev||++path.age>600){
      const via=bends(groundRoute(s,plan,q,slot,{walk:true})).map(([x,z])=>({x,z}))
      path=paths[id]={rev:s.city.rev,via,age:0}
     }
     while(path.via.length&&dist(q,path.via[0])<.65)path.via.shift()
     navigate(s,plan,q,path.via[0]||slot,6,1/60)
    }else navigate(s,plan,q,slot,6,1/60)
   }
   if(bot.fall||bot===courier)continue
   if(dist(bot,goal)>.35){
    // Cross between rows along the open centre avenue, then approach the door.
    if(t.placement&&(!t.via||t.routeRev!==s.city?.rev)){
     t.routeRev=s.city?.rev
     t.via=bends(groundRoute(s,plan,bot,goal,{walk:true})).map(([x,z])=>({x,z}))
    }
    if(!t.via){
     const lane=bot.z>7||bot.z< -37?Math.min(88,8+40*Math.round((bot.z-8)/40)):8
     const end=door.z-3
     t.via=lane===end?[]:[{x:bot.x,z:lane},{x:0,z:lane},{x:0,z:end}]
    }
    while(t.via.length&&dist(bot,t.via[0])<.65)t.via.shift()
    navigate(s,plan,bot,t.via[0]||goal,6,1/60)
    if((t.travel=(t.travel||0)+1)>6600){release(s,t);s.sites.splice(s.sites.indexOf(t),1);s.players[0].notice='Route blocked. Clear the approach and retry.'}
    continue
   }
   bot.vx=bot.vz=0;bot.a=Math.PI+(t.placement?.turn||0)*Math.PI/2;bot.walking=false;bot.atWork=true
   if(t.freight&&!t.freight.arrived)continue
   if(t.founded&&helping&&!t.blocked)t.assists=(t.assists||0)+helping
   // A captain coming from a nearby lot can beat both helpers across
   // town. Give the team time to join the final assembly, with a bounded
   // fallback if an approach is obstructed. Solo sites stay independent.
   if(t.founded&&t.crew?.length&&!t.assists&&!t.blocked&&t.ticks>=300&&(t.assemblyWait||0)<420){
    t.assemblyWait=(t.assemblyWait||0)+1
    continue
   }
   t.ticks=Math.min(360,t.ticks+1+Math.min(helping,4)*(t.founded ? .5 : .25))
   if(t.ticks<360)continue
   t.obstruction=siteBlocker(s,t)
   t.blocked=!!t.obstruction
   if(t.blocked){t.ticks=359;continue}
   completeSite(s,plan,t)
  }
  enroll(s,t,plan)
  runPosts(s,t,team,door)
 }
 for(const p of s.players)if(p?.visit){
  const v=p.visit,h=nearest(s,p)
  if(!h||v.lot!==h.t.lot||v.index!==h.index){delete p.visit;p.notice='Left the interaction spot.'}
  else if(++v.ticks>=240){
   const {t,u}=h
   t.counts[u.effect]=(t.counts[u.effect]||0)+1
   p.notice=u.result+' Â· '+u.effect+' Ã— '+t.counts[u.effect]
   delete p.visit
  }
 }
}
