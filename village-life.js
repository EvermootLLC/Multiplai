import {citizen} from './character-names.js?v=roster1'
import {approach} from './subdivision.js?v=ward2'
import {clear} from './traversal.js?v=high1'
import {ground} from './chassis.js?v=high1'
import {population} from './capacity.js?v=density1'
import {supplyFor,dock} from './grip.js?v=ward2'
import {ticket,perform,instruction,station} from './shift-tasks.js?v=ward2'
import {completeWork,preference} from './careers.js?v=trade1'
import {startShift,cancelShift,openMarket,payday,chooseStore,purchase,payRent} from './village-economy.js?v=trade1'
import {parcel} from './land.js?v=plots1'
import {front} from './plots.js?v=ward2'
import {forget,navigate,rest} from './navigation.js?v=sides1'

import {groundRoute,bends} from './gps-route.js?v=ward2'
import {planDay,buyCar,due,commute} from './commute.js?v=trade1'
const busy=p=>p.onFinch||p.boarding||p.building||p.leader!=null||p.ride>=0||p.fall
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function entrance(plot,sites){
 const [x,z]=front(plot,sites)
 return {x,z}
}
// Shortest walk over completed pavement only. The road generator shares
// exact endpoints at junctions, including the two branches of the ring.
export function route(roads,from,to,sites){
 if(from>=6||to>=6){
  const a=entrance(from,sites),b=entrance(to,sites)
  const za=from<6?8:a.z,zb=to<6?8:b.z
  const nodes=[a,{x:a.x,z:za},...(za===zb?[]:[{x:0,z:za},{x:0,z:zb}]),{x:b.x,z:zb},b]
  const path=nodes.filter((o,i)=>!i||distance(o,nodes[i-1])>.01)
  return {path,length:path.reduce((n,o,i)=>i?n+distance(path[i-1],o):0,0)}
 }
 const nodes=new Map()
 function node(x,z){
  const key=x+','+z
  if(!nodes.has(key))nodes.set(key,{x,z,edges:[],cost:Infinity})
  return nodes.get(key)
 }
 for(const {line:[x,z,u,v]} of roads){
  const a=node(x,z),b=node(u,v)
  a.edges.push(b);b.edges.push(a)
 }
 const start=node(...front(from)),end=node(...front(to))
 const left=new Set(nodes.values())
 if(!start||!end)return
 start.cost=0
 while(left.size){
  let now
  for(const n of left)if(!now||n.cost<now.cost)now=n
  if(!isFinite(now.cost))break
  if(now===end){
   const path=[]
   for(let n=end;n;n=n.prev)path.unshift({x:n.x,z:n.z})
   return {path,length:end.cost}
  }
  left.delete(now)
  for(const n of now.edges){
   const cost=now.cost+distance(now,n)
   if(cost<n.cost){n.cost=cost;n.prev=now}
  }
 }
}

// The outdoor arrival at (0,8) can be inside a manually placed building.
// Keep the ordinary start when clear. Otherwise try the rotated landing,
// then neighboring open ground. Never spawn inside a wall or parked car.
export function placeArrival(s,plan,p,door){
 if(!s.freeLand||!plan)return true
 const free=({x,z})=>clear(s,plan,x,z,ground(x,z))&&
  !s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<3)
 if(free(p))return true
 const tryPlace=q=>{
  if(!free(q)||s.people.some(o=>o!==p&&distance(o,q)<.7))return false
  p.x=q.x;p.z=q.z
  return true
 }
 if(door)for(const side of [p.id%2?1:-1,0,p.id%2?-1:1]){
  if(tryPlace(approach(door,1.5,side)))return true
 }
 for(let d=2;d<=32;d+=2)for(let k=-d;k<=d;k+=2){
  if(tryPlace({x:k,z:8-d})||tryPlace({x:k,z:8+d})||
   tryPlace({x:d,z:8+k})||tryPlace({x:-d,z:8+k}))return true
 }
 return false
}
export function settle(s,dt,roster,plan){
 const w=s.work
 if(!w?.estates?.length&&(!w?.roads?.length||!w.buildings?.length))return
 const life=w.life??={next:0,shifts:0,nails:0}
 if((life.next-=dt)>0)return
 life.next=1
 openMarket(w)
 const houses=[...w.buildings,...(w.estates||[])].filter(b=>b.style&&b.kind==='house')
 const shops=[...w.buildings,...(w.estates||[])].filter(b=>b.style&&b.kind==='workshop')
 const count=(field,plot)=>s.people.filter(p=>p.resident?.[field]===plot).length
 // Reserve a bed before walking to it, so two applicants cannot take it.
 for(let round=0;round<2;round++)for(const {plot} of houses){
  if(count('home',plot)>round)continue
  if(round&&s.neighborhood===true&&['B6','C6','D6','E6'].includes(parcel(plot-6)?.code))continue
  const title=s.registry?.titles[plot]
  if(s.lab&&plot>=6&&(title?.lease||title&&title.owner!=='town'&&!title.rate))continue
  const door=entrance(plot,s.sites)
  let p=s.people.filter(o=>!o.tester&&(!o.resident||o.resident.home===8&&o.resident.phase==='home')&&!busy(o)&&!o.air&&!o.traverse)
   .sort((a,b)=>distance(a,door)-distance(b,door))[0]
  // A batch of finished homes may outnumber the applicants created by
  // the building station. Give returning off-site workers first refusal.
  if(!p&&s.lab&&roster&&parcel(plot-6)&&s.people.length<population&&
     !s.people.some(o=>o.resident?.home===8&&!o.tester)){
   p=roster()[s.people.length]
   if(p){
    p.x=0;p.z=8
    if(!placeArrival(s,plan,p,parcel(plot-6,s.sites)?.door))continue
    s.people.push(p)
   }
  }
  if(!p)continue
  p.resident={shifts:0,...p.resident,home:plot,moved:false}
  if(p.resident.shop!=null)p.resident.path=route(w.roads,plot,p.resident.shop,s.sites)?.path||p.resident.path
  // A new home changes the destination even if no roads have changed
  // since this commuter's last trip. Plan from their current position.
  const steps=plot>8&&distance(p,door)>20?route(w.roads,8,plot,s.sites).path:[door]
  p.wait=0
  trip(p,'moving in',[...steps,doorstep(p.resident,s)])
 }
 reviewJobs(s,shops)
 if(!s.lab)return
 const used=new Set(s.people.map(o=>o.resident?.schedule?.index))
 for(const p of s.people){
  const r=p.resident
  if(!r?.moved||!parcel(r.home-6)||!parcel(r.shop-6)||busy(p)||r.phase!=='home')continue
  let index=0
  while(used.has(index))index++
  planDay(s,p,index)
  used.add(r.schedule.index)
  buyCar(s,p)
 }
}

function record(w,p,message){
 const log=w.economy.jobs??=[]
 log.unshift(citizen(p.id)+' '+message)
 log.length=Math.min(log.length,6)
}
export function hireWorker(s,p,plot,manual=true){
 const w=s.work,r=p?.resident,f=w.economy.firms[plot]
 const staff=s.people.filter(o=>o.resident?.shop===plot)
 if(!f||f.closed||staff.length>=2||!r?.moved||busy(p)||r.phase!=='home'||r.shiftPay!=null)return false
 const rate=f.wage??12,old=r.shop
 if(old!=null&&(r.application?.plot!==plot||r.application.rate!==rate||
    (!w.economy.firms[old].closed&&rate<=(r.salary??12))))return false
 if(old!=null&&!w.economy.firms[old].closed&&!funded(f,staff,rate))return false
 if(manual&&r.application?.plot===plot&&r.application.rate!==rate)return false
 const path=route(w.roads,r.home,plot,s.sites)?.path
 if(!path)return false
 Object.assign(r,{salary:rate,shop:plot,path,slot:staff.some(o=>!o.resident.slot)?1:0,timer:2+p.id*.8,nextReview:r.shifts+3})
 delete r.counterPay;delete r.application;delete r.raise
 record(w,p,(old==null?'joined':'left W'+(old+1)+' for')+' W'+(plot+1)+' · '+rate+' cr')
 return true
}

function funded(f,staff,rate){
 const need=staff.reduce((sum,q)=>sum+Math.max(0,(q.resident.salary??12)-12,(q.resident.shiftPay??12)-12),Math.max(0,rate-12))
 return (f.balance||0)>=need
}
export function reviewJobs(s,shops){
 const w=s.work,firms=w.economy.firms
 for(const p of s.people){
  const r=p.resident
  if(!r?.moved)continue
  if(busy(p)||r.phase!=='home'||r.shiftPay!=null){delete r.application;continue}
  // Keep vacancies for local applicants still walking to their new homes.
  if(s.lab&&r.home===8&&r.shop==null&&s.people.some(o=>o.resident?.phase==='moving in'&&o.resident.shop==null))continue
  const current=firms[r.shop],pay=r.salary??12
  if(r.cooldown>0)r.cooldown--
  const offers=[]
  for(const {plot} of shops){
   const f=firms[plot],rate=f.wage??12
   if(f.closed||plot===r.shop||current&&!current.closed&&rate<=pay)continue
   const staff=s.people.filter(q=>q.resident?.shop===plot)
   if(staff.length>=2||r.cooldown&&r.skip===plot)continue
   if(current&&!current.closed&&!funded(f,staff,rate))continue
   const trip=route(w.roads,r.home,plot,s.sites)
   if(trip)offers.push({plot,rate,count:staff.length,length:trip.length,fit:preference(s,p,f,staff)})
  }
  const best=offers.sort((a,b)=>b.rate-a.rate||b.fit-a.fit||a.count-b.count||a.length-b.length)[0]
  if(!best)delete r.application
  else{
   if(r.application?.plot!==best.plot||r.application.rate!==best.rate){
    r.application={plot:best.plot,rate:best.rate,age:0}
    record(w,p,'applied to W'+(best.plot+1)+' · '+best.rate+' cr')
    if(current&&!current.closed)r.raise=best.rate
   }
   const app=r.application
   if(!firms[best.plot].manualHire&&(!current||app.age>=8)){
    if(hireWorker(s,p,best.plot,false))continue
   }
   if(++app.age>=15){
    r.skip=app.plot;r.cooldown=30;delete r.application
   }
  }
  if(current&&!current.closed&&!r.raise&&!r.counterPay&&r.shifts>=(r.nextReview??3)&&pay<20){
   r.raise=pay+1;r.nextReview=r.shifts+3
   record(w,p,'requested '+r.raise+' cr at W'+(r.shop+1))
  }
 }
}

function trip(p,phase,steps){
 delete p.resident.walkTrip;delete p.resident.paving;delete p.resident.connectedAt
 forget(p)
 Object.assign(p.resident,{phase,steps,stall:0,best:Infinity})
}
function doorstep(r,s){
 const {x,z}=entrance(r.home,s.sites)
 return r.home>36?{x,z}:{x:x-.6,z:z-.68}
}
function bench(r,s){
 const {x,z}=entrance(r.shop,s.sites)
 return r.shop>36?{x,z}:{x:x+(r.slot?1.45:-1.45),z:z-.61}
}
function returnHome(p,s){
 const r=p.resident
 const path=r.fromStore||r.path.slice().reverse()
 delete r.fromStore;delete r.store
 trip(p,'heading home',[...path,doorstep(r,s)])
}
export function residentStep(s,plan,p,h){
 const r=p.resident
 if(!r)return false
 if(r.inside==='transit')return commute(s,plan,p,h)
 if(r.inside==='car')return commute(s,plan,p,h)
 if(r.inside==='break'&&s.minutes>=r.schedule.until)delete r.inside
 if(r.inside)return true
 if(busy(p)){
  delete p.transit;delete r.task
  if(r.shiftPay!=null)cancelShift(s.work.economy.firms[r.shop],r)
  if(r.phase!=='away')Object.assign(r,{phase:'away',steps:[],timer:0})
  return false
 }
 if(commute(s,plan,p,h))return true
 if(r.phase==='away'){
  const back=r.path&&r.path.slice().reverse()
  delete r.store;delete r.fromStore
  // Rejoin the closest part of the homebound route after a squad or job
  // interruption. Keep the same bed and work slot.
  const steps=back?back.slice(back.reduce((best,q,i)=>distance(p,q)<distance(p,back[best])?i:best,0)):[entrance(r.home,s.sites)]
  trip(p,r.moved?'heading home':'moving in',[...steps,doorstep(r,s)])
 }
 if(r.phase==='home'){
  if(s.lab&&parcel(r.home-6)&&parcel(r.shop-6)&&!r.schedule)return true
  if(!due(s,r)||r.application||r.shop==null||s.work.economy?.firms[r.shop]?.closed||(r.timer-=h)>0)return true
  if(!startShift(s.work.economy.firms[r.shop],r))return true
  if(r.schedule){
   r.schedule.day=Math.floor(s.minutes/1440)
   r.byCar=!!s.privateCars
  }
  const door=s.work.economy.firms[r.shop].door
  const target=door?approach(door,.75):bench(r,s)
  trip(p,'to work',[...r.path,target])
 }
 if(r.phase==='shopping'){
  rest(s,plan,p,h);p.a=0
  if((r.timer-=h)<=0){
   purchase(s.work,p)
   returnHome(p,s)
  }
  return true
 }
 if(r.phase==='working'){
  if(p.air||p.traverse){
   trip(p,'to work',[bench(r,s)])
  }else{
   const firm=s.work.economy.firms[r.shop]
   const task=r.task??=ticket(firm)
   task.wait=Math.max(0,task.wait-h)
   const goal=station(r.shop,task)
   r.timer-=h
   if(distance(p,goal)>.42){
    navigate(s,plan,p,goal,2.7,h)
    return true
   }
   rest(s,plan,p,h);p.a=0
   const body=supplyFor(s,task)
   if(body?.kind==="pin"&&r.timer>.2)return true
   if(body&&!body.docked){
    dock(body,goal);r.timer=Math.max(.18,r.timer);return true
   }
   if(task.type===0&&task.stage===1&&!task.rolling){
    task.rolling=true;r.timer=Math.max(.75,r.timer);return true
   }
   if(r.timer<=0&&task.wait===0){
    if(task.type===0&&task.stage===3&&!task.removed){task.removed=true;r.timer=.5;return true}
    perform(firm,task,instruction(task).answer)
    if(task.stage<4){r.timer=Math.max(task.wait,2);return true}
    delete r.task
    const w=s.work
    r.shifts++;w.life.shifts++
    // Recover a nail from workshop offcuts. Never invalidate a crew's
    // outstanding crafting order or project inventory reservations.
    if((w.stock.nails||0)<16&&![w,w.parallel].some(j=>j?.state==='working'||j?.state==='paused')){
     w.stock.nails=(w.stock.nails||0)+1
     if(w.parallel)w.parallel.stock.nails=w.stock.nails
     w.life.nails++
    }
    const paid=payday(w,p)
    if(paid)completeWork(s,p,r.shop)
    const choice=paid&&chooseStore(w,p,(...a)=>route(...a,s.sites))
    if(choice){
     r.store=choice.plot;r.fromStore=choice.back
     trip(p,'to market',choice.path)
    }else returnHome(p,s)
   }
   return true
  }
 }
 // Plan once per outdoor walking leg or edit, never once per frame.
 if(s.city&&r.paving!==s.city.rev&&r.steps?.length){
  r.paving=s.city.rev
  const end=r.steps.at(-1)
  if(distance(p,end)>3){
   const path=groundRoute(s,plan,p,end,{walk:true})
   if(path.length)r.steps=[...bends(path).map(([x,z])=>({x,z})),end]
  }
 }
 const next=r.steps[0]
 const d=distance(p,next)
 if(d>.22||p.air||p.traverse){
  if(d<(r.best??Infinity)-.12){r.best=d;r.stall=0}
  else r.stall=(r.stall||0)+h
  // Bypass an obstructed intermediate junction, never skip a destination.
  if(s.lab&&r.stall>1.5&&r.steps.length===1&&d>2){
   const path=groundRoute(s,plan,p,next,{walk:true})
   if(path.length)r.steps=[...bends(path).map(([x,z])=>({x,z})),next]
   r.stall=0;r.best=Infinity;forget(p)
  }else if(r.stall>3&&r.steps.length>1){
   r.steps.shift();r.best=Infinity;r.stall=0;forget(p)
  }else navigate(s,plan,p,next,p.pace*1.4,h)
  return true
 }
 r.steps.shift();r.best=Infinity;r.stall=0;forget(p)
 if(r.steps.length)return true
 rest(s,plan,p,h);p.walking=false;p.a=0
 if(r.phase==='to market'){
  r.phase='shopping';r.timer=1.6
 }else if(r.phase==='to work'){
  r.phase='working';r.timer=(10+p.id%3)/4
  if(r.shop>=6)r.inside=true
 }else{
  payRent(s.work,p)
  r.moved=true;r.phase='home';r.timer=(r.food?5:6)+p.id%4
  if(r.schedule)buyCar(s,p)
  delete r.food
 }
 return true
}
export function endIndoorShift(s,p,completed){
 const r=p.resident,w=s.work
 delete r.inside
 if(completed){
  r.shifts++;w.life.shifts++
  if(r.schedule){
   r.schedule.until=r.schedule.day*1440+r.schedule.end
   if(r.schedule.until>s.minutes)r.inside='break'
  }
  const paid=payday(w,p)
  if(paid)completeWork(s,p,r.shop)
  const choice=paid&&chooseStore(w,p,(...a)=>route(...a,s.sites))
  if(choice){
   r.store=choice.plot;r.fromStore=choice.back
   trip(p,'to market',choice.path)
   return
  }
 }else cancelShift(w.economy.firms[r.shop],r)
 returnHome(p,s)
}
export function publicResident(p){
 if(!p.resident)return
 const {home,shop,phase,shifts,moved}=p.resident
 return {home,shop,phase,shifts,moved,transport:p.transit?.phase,schedule:p.resident.schedule&&{model:p.resident.schedule.model,target:p.resident.schedule.target,price:p.resident.schedule.price,wait:p.resident.schedule.wait,paid:p.resident.schedule.paid,start:p.resident.schedule.start,end:p.resident.schedule.end,driving:p.resident.inside==='car',until:p.resident.schedule.until},inside:!!p.resident.inside,task:p.resident.task,activity:p.resident.task?(p.resident.task.wait>0?"Baking":instruction(p.resident.task).prompt):null,application:p.resident.application,raise:p.resident.raise,salary:p.resident.salary??12,counterPay:p.resident.counterPay,shiftPay:p.resident.shiftPay,cash:p.resident.cash||0,due:p.resident.due||0,food:p.resident.food,store:p.resident.store}
}
