import {limitX,limitZ,parcel,parcels} from './land.js?v=skyline1'
import {bakery,bakerStep,walkPath} from './bakehouse.js?v=skyline1'
import {library} from './evermoot-data.js?v=skyline1'
import {navigate,forget} from './navigation.js?v=skyline1'
import {clear,resetMotion} from './traversal.js?v=skyline1'
import {walkers} from './people.js?v=skyline1'
import {openMarket} from './village-economy.js?v=skyline1'
import {endIndoorShift} from './village-life.js?v=skyline1'
import {architecture} from './architecture.js?v=skyline1'
export {library}
const cache=new Map()
export function layout(site){
 const key=site.lot+site.id+(site.compact?'@legacy':'')
 if(cache.has(key))return cache.get(key)
 const b=library.find(o=>o.id===site.id),[width,depth]=b.size
 const scale=Math.min(1,26/depth),{x:cx,z:cz}=parcel(site.lot)
 const point=([x,z])=>({x:cx+width/2-x,z:cz+(depth-z)*scale})
 const rect=([x,z,w,d])=>({...point([x+w/2,z+d/2]),w,d:d*scale})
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
 const blocks=[...segments,...props].map(o=>['ebs',o.x,o.z,o.w,o.d,o.type?1.3:3.2,scale])
 const door=point([b.entry,depth])
 const gates=b.exits.map(([a,x,z,w])=>rect(a==='x'?[x-w/2,z-.06,w,.12]:[x,z-w/2,.12,w]))
 const interior={lab:true,blocks:[...blocks,...gates.map(o=>['ebs',o.x,o.z,o.w,o.d,3,scale])]}
 const shell=architecture(b,site.compact)
 const exterior={...shell,x:cx,z:cz+shell.d/2}
 const data={b,exterior,door,gates,interior,blocks,segments,props,rooms:b.rooms.map(rect),bounds:rect([0,0,width,depth]),
  uses:b.uses.map(([action,at,worker,result,effect])=>({action,...point(at),worker,result,effect})),
  team:b.team.map(([action,path,yaw])=>({action,path:[door,...path.map(point)],a:-yaw}))}
 cache.set(key,data)
 return data
}
export function syncSites(plan,sites=[]){
 const key=sites.filter(t=>t.ready).map(t=>t.lot+t.id+!!t.compact).join('|')
 if((plan.siteKey||'')===key)return
 plan.siteKey=key
 for(let i=plan.blocks.length-1;i>=0;i--)if(plan.blocks[i][0]==='estate')plan.blocks.splice(i,1)
 for(const t of sites)if(t.ready){
  const {x,z,w,d,h}=layout(t).exterior
  plan.blocks.push(['estate',x,z,w,d,h])
 }
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function blocked(s,t){
 const o=layout(t).exterior
 return [...s.cars,s.crate,...s.props,...s.players,...s.people,...s.bots].some(q=>{
  const r=q?.model?2.9:.45
  return q&&!q.hidden&&Math.abs(q.x-o.x)<o.w/2+r&&Math.abs(q.z-o.z)<o.d/2+r
 })
}
function release(s,t){
 const b=s.bots[t.bot]
 delete b.building;delete b.atWork;b.owner=null;forget(b)
}
export function nearest(s,p){
 if(!p.room||p.car>=0||p.ride>=0||p.fall||p.air||p.traverse)return
 p=p.room
 let best=.98,hit
 for(const t of s.sites||[])if(t.ready&&t.lot+6===p.plot){
  const {uses,blocks}=layout(t)
  for(const [index,u] of uses.entries()){
   const d=dist(p,u)
   if(d>=best)continue
   if(blocks.some(([,x,z,w,h])=>[.2,.4,.6,.8].some(f=>Math.abs(p.x+(u.x-p.x)*f-x)<w/2&&Math.abs(p.z+(u.z-p.z)*f-z)<h/2)))continue
   hit={t,index,u};best=d
  }
 }
 return hit
}
export function station(s,plan,p,m){
 const sites=s.sites??=[],t=sites.find(o=>o.lot===m.lot)
 if(m.op==='exitSite'&&p.room){
  for(const offset of [0,2,-2,4,-4,6,-6,8,-8])for(const dz of [0,-1,-2,-3,-5]){
   const x=p.x+offset,z=p.z+dz
   if(!clear(s,plan,x,z,0))continue
   delete p.room;delete p.visit;delete plan.interior
   Object.assign(p,{x,z,a:0,vx:0,vz:0,visitSeq:(p.visitSeq||0)+1});resetMotion(p)
   return 'Back in Little Quay.'
  }
  return 'The entrance is blocked.'
 }
 if(m.op==='point'&&p.room){
  const {x,z}=m
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>limitX(plan)||Math.abs(z)>limitZ(plan))return 'Choose a floor tile.'
  const l=layout(sites.find(o=>o.lot+6===p.room.plot))
  if(!l.rooms.some(o=>Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2))return 'Choose a floor tile.'
  const path=walkPath(l.interior,p.room,{x,z})
  if(!path)return 'Choose open floor.'
  const job=s.work.economy?.firms[p.room.plot]?.relief
  if(job?.id===p.account&&job?.task?.indoor)delete job.task.pending
  p.room.route=path
  return ''
 }
 if(m.op==='blueprint'){
  const b=library.find(o=>o.id===m.value)
  const instant=m.instant===true&&s.lab
  if(!b||!instant&&![0,1].includes(m.bot))return 'Choose a plan and guide.'
  if(sites.length>=parcels.length)return 'All 30 sites are occupied. Demolish a building first.'
  const bot=s.bots[m.bot]
  if(!instant&&(bot.building||bot.job||bot.fall||bot.leader!=null||bot.ride>=0||bot.owner!=null))return 'Guide busy. Ask them to wait or choose the other guide.'
  const options=parcels.filter(o=>(m.lot==null||m.lot===o.lot)&&!sites.some(t=>t.lot===o.lot))
  if(!options.length)return 'Select an available plot.'
  const site={id:b.id,compact:false,bot:instant?null:m.bot,ticks:0,counts:{},staff:[]}
  const chosen=options.find(o=>{site.lot=o.lot;return !blocked(s,site)})
  if(!chosen)return 'Clear people, vehicles and props from the building area.'
  if(instant){
   sites.push(site);site.ticks=360;completeSite(s,plan,site);enroll(s,site)
   return b.name+' placed on '+chosen.code+'. Visit entrance to go there.'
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
  if(f?.closed)return 'Business closed.'
  if(f?.relief?.task?.indoor)return 'Complete your shift first.'
  if(f?.relief?.task?.remaining)return 'Finish your work first.'
  if(f&&u.worker!=null&&!t.staff.some(q=>q.posted))return 'Waiting for an employee to arrive.'
  p.visit={lot:t.lot,index,ticks:0}
  return u.action+' · stay here for 4 seconds'
 }
 if(!t)return 'Site unavailable.'
 if(m.op==='removeSite'){
  if(t.ready&&blocked(s,t))return 'Move people, vehicles and loose objects outside first.'
  if(t.ready){
   const plot=6+t.lot,title=s.registry.titles[plot],e=s.work.economy,f=e.firms[plot]
   if(title.owner!=='town'&&title.owner!==p.account||title.lease)return 'Only an unleased town site or your own property can be cleared.'
   if(f?.relief||s.people.some(o=>o.resident?.home===plot||o.resident?.shop===plot||o.resident?.store===plot)||s.players.some(o=>o?.room?.plot===plot))return 'Occupied. End contracts and release staff before clearing.'
   s.work.estates=s.work.estates.filter(o=>o.plot!==plot)
   delete s.registry.titles[plot];delete e.houses[plot];delete e.firms[plot];s.registry.version++
   for(const o of s.people)if(o.resident?.application?.plot===plot)delete o.resident.application
  }else release(s,t)
  sites.splice(sites.indexOf(t),1);syncSites(plan,sites)
  return 'Site cleared.'
 }
 if(m.op==='enterSite'&&t.ready&&!p.room){
  const {interior,door,b}=layout(t)
  if(dist(p,door)>1.8||p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0||s.bots.some(o=>o.job))return 'Approach the door on foot with empty hands after rides finish.'
  p.room={plot:6+t.lot,x:door.x,z:door.z+.32,a:Math.PI,y:0,vx:0,vz:0,car:-1,ride:-1}
  plan.interior=interior;p.visitSeq=(p.visitSeq||0)+1;p.vx=p.vz=0
  return 'Entered '+b.name
 }
 if(m.op==='visitSite'&&t.ready){
  if(p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0)return 'Visit on foot with empty hands.'
  const {x,z}=layout(t).door
  if(!clear(s,plan,x,z-1.45,0))return 'Entrance blocked.'
  Object.assign(p,{visitSeq:(p.visitSeq||0)+1,x,z:z-1.45,a:Math.PI,vx:0,vz:0});resetMotion(p)
  return 'Press E or tap Enter at the door.'
 }
}
export function buildOrder(s,plan,p,line,cmd){
 const match=cmd.match(/^(?:please )?(?:build|construct|make) (?:me )?(?:(?:a|an|the) )?(?:evermoot )?(.+)$/)
 if(!match)return
 const name=match[1],alias={bakery:'compact bakery',school:'village school',tavern:'the crooked fox',clinic:'infirmary'}[name]
 const b=library.find(o=>o.name.toLowerCase()===(alias||name))
 if(b)return station(s,plan,p,{op:'blueprint',value:b.id,bot:line.startsWith('bolt')?1:0})
}
function enroll(s,t){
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
  e.firms[plot].door=layout(t).door
  e.firms[plot].recipe=bakery(layout(t))
 }
 // Workers who live outside the map can later move into a local home.
 const roster=walkers()
 let need=2-s.people.filter(o=>!o.tester&&!o.building&&o.leader==null&&(house?!o.resident||o.resident.home===8:!o.resident||o.resident.shop==null)).length
 while(need-->0&&s.people.length<roster.length){
  const o=roster[s.people.length]
  o.x=0;o.z=8;s.people.push(o)
 }
 if(!house)for(const o of s.people){
  if(o.resident||o.tester||o.building||o.leader!=null||o.ride>=0||o.fall)continue
  o.resident={home:8,phase:'home',moved:true,timer:1,shifts:0,cash:0}
 }
 for(const q of t.staff){q.posted=false;q.atWork=false}
}
export function restoreSites(s,plan){
 // A legacy save may have a parked car, loose object or resident in the new
 // wings. Keep that site's original ground area rather than moving anything.
 for(const t of s.sites||[])if(t.compact==null){
  const {bounds:a,exterior:b}=layout(t)
  const overlaps=(q,r,o)=>Math.abs(q.x-o.x)<o.w/2+r&&Math.abs(q.z-o.z)<o.d/2+r
  t.compact=[...s.cars,s.crate,...s.props||[],...s.players,...s.people||[],...s.bots].some(q=>{
   if(!q||q.hidden||q.room)return false
   const r=q.model?2.9:.45
   return overlaps(q,r,b)&&!overlaps(q,r,a)
  })
 }
 syncSites(plan,s.sites)
 for(const t of s.sites||[])if(t.ready){
  enroll(s,t)
  const p=s.players[0],l=layout(t)
  const firm=s.work.economy.firms[t.lot+6]
  if(firm&&!firm.recipe)firm.recipe=bakery(l)
  if(!p)continue
  // Upgrade older walk-through saves without trapping players in the shell.
  const o=l.bounds
  if(!p.room&&p.car<0&&p.ride<0&&Math.abs(p.x-o.x)<o.w/2+.32&&Math.abs(p.z-o.z)<o.d/2+.32){
   const valid=l.rooms.some(r=>Math.abs(p.x-r.x)<r.w/2&&Math.abs(p.z-r.z)<r.d/2)&&clear({cars:[]},l.interior,p.x,p.z,0)
   p.room={plot:t.lot+6,x:valid?p.x:l.door.x,z:valid?p.z:l.door.z+.32,a:p.a,vx:0,vz:0,car:-1,ride:-1,y:0}
   p.x=l.door.x;p.z=l.door.z-1.45
  }
  if(p.room?.plot===t.lot+6)plan.interior=l.interior
 }
}
function runPosts(s,t,team,door){
 const plot=t.lot+6,f=s.work.economy.firms[plot]
 if(!f)return
 for(const o of s.people){
  const r=o.resident
  if(r?.shop!==plot||!r.inside)continue
  if(t.staff.some(q=>q.employee===o.id))continue
  if(f.closed){endIndoorShift(s,o,false);continue}
  const lane=[0,1,2].map(i=>(i+r.shifts+r.slot)%3).find(i=>t.staff[i].employee==null)
  if(lane==null)continue
  Object.assign(t.staff[lane],{employee:o.id,id:o.id,x:door.x,z:door.z,a:Math.PI,next:0,delay:0,posted:false})
 }
 t.staff.forEach((q,i)=>{
  if(q.employee==null)return
  const o=s.people[q.employee],job=team[i],dest=job.path[q.next]
  if(f.recipe){
   if(!q.batch)Object.assign(q,{x:door.x,z:door.z+.32,delay:0})
   if(!f.closed&&!bakerStep(layout(t).interior,q,t,f))return
   endIndoorShift(s,o,!f.closed)
   delete q.employee;delete q.batch;delete q.route;q.posted=q.atWork=false
   return
  }
  if(dest&&!f.closed){
   const d=dist(q,dest),k=Math.min(1,.042/(d||1))
   q.a=Math.atan2(dest.x-q.x,q.z-dest.z)
   q.walking=d>.01;q.x+=(dest.x-q.x)*k;q.z+=(dest.z-q.z)*k
   if(d<=.042)q.next++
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
  release(s,t)
  s.bots[t.bot].goal=[door.x+(door.x<0?3:-3),door.z-3]
 }
 t.staff=team.map((_,i)=>({id:8+t.lot*3+i,x:door.x,z:door.z-.7,a:Math.PI,next:0,delay:i*45,done:0}))
 if(t.bot!=null)s.players[0].notice=b.name+' ready on '+parcel(t.lot).code+'. Visit via Stations → Evermoot.'
}
export function siteStep(s,plan){
 for(const t of s.sites||[]){
  const {b,team,door}=layout(t)
  if(!t.ready){
   const bot=s.bots[t.bot],goal={x:door.x,z:door.z-1.9}
   if(bot.fall)continue
   if(dist(bot,goal)>.35){
    // Cross between rows along the open centre avenue, then approach the door.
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
   bot.vx=bot.vz=0;bot.a=Math.PI;bot.walking=false;bot.atWork=true
   if(++t.ticks<360)continue
   t.blocked=blocked(s,t)
   if(t.blocked){t.ticks=359;continue}
   completeSite(s,plan,t)
  }
  enroll(s,t)
  runPosts(s,t,team,door)
 }
 for(const p of s.players)if(p?.visit){
  const v=p.visit,h=nearest(s,p)
  if(!h||v.lot!==h.t.lot||v.index!==h.index){delete p.visit;p.notice='Left the interaction spot.'}
  else if(++v.ticks>=240){
   const {t,u}=h
   t.counts[u.effect]=(t.counts[u.effect]||0)+1
   p.notice=u.result+' · '+u.effect+' × '+t.counts[u.effect]
   delete p.visit
  }
 }
}
