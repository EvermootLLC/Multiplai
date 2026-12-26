import {startShift,cancelShift,openMarket,payday,chooseStore,purchase,payRent} from './village-economy.js?v=pay1'
import {front} from './plots.js?v=pay1'
import {forget,navigate,rest} from './navigation.js?v=pay1'

const busy=p=>p.building||p.leader!=null||p.ride>=0||p.fall
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function entrance(plot){
 const [x,z]=front(plot)
 return {x,z}
}
// Shortest walk over completed pavement only. The road generator shares
// exact endpoints at junctions, including the two branches of the ring.
export function route(roads,from,to){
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

export function settle(s,dt){
 const w=s.work
 if(!w?.roads?.length||!w.buildings?.length)return
 const life=w.life??={next:0,shifts:0,nails:0}
 if((life.next-=dt)>0)return
 life.next=1
 openMarket(w)
 const houses=w.buildings.filter(b=>b.style&&b.kind==='house')
 const shops=w.buildings.filter(b=>b.style&&b.kind==='workshop')
 const count=(field,plot)=>s.people.filter(p=>p.resident?.[field]===plot).length
 // Reserve a bed before walking to it, so two applicants cannot take it.
 for(let round=0;round<2;round++)for(const {plot} of houses){
  if(count('home',plot)>round)continue
  const door=entrance(plot)
  const p=s.people.filter(o=>!o.resident&&!busy(o)&&!o.air&&!o.traverse)
   .sort((a,b)=>distance(a,door)-distance(b,door))[0]
  if(!p)continue
  p.resident={home:plot,phase:'moving in',shifts:0,steps:[door,doorstep({home:plot})]}
  p.wait=0;forget(p)
 }
 for(const p of s.people){
  const r=p.resident
  if(!r?.moved||r.shop!=null||busy(p))continue
  const offers=[]
  for(const {plot} of shops){
   const firm=w.economy.firms[plot]
   if(firm.closed||firm.manualHire)continue
   const slot=Number(s.people.some(q=>q.resident?.shop===plot&&!q.resident.slot))
   if(count("shop",plot)>=2)continue
   const trip=route(w.roads,r.home,plot)
   if(trip)offers.push({plot,slot,...trip})
  }
  const job=offers.sort((a,b)=>a.slot-b.slot||a.length-b.length)[0]
  if(job){
   r.salary=w.economy.firms[job.plot].wage??12;r.shop=job.plot;r.slot=job.slot;r.path=job.path
   r.timer=2+p.id*.8
  }
 }
}

function trip(p,phase,steps){
 forget(p)
 Object.assign(p.resident,{phase,steps,stall:0,best:Infinity})
}
function doorstep(r){
 const {x,z}=entrance(r.home)
 return {x:x-.6,z:z-.68}
}
function bench(r){
 const {x,z}=entrance(r.shop)
 return {x:x+(r.slot?1.45:-1.45),z:z-.61}
}
function returnHome(p){
 const r=p.resident
 const path=r.fromStore||r.path.slice().reverse()
 delete r.fromStore;delete r.store
 trip(p,'heading home',[...path,doorstep(r)])
}
export function residentStep(s,plan,p,h){
 const r=p.resident
 if(!r)return false
 if(busy(p)){
  if(r.shiftPay!=null)cancelShift(s.work.economy.firms[r.shop],r)
  if(r.phase!=='away')Object.assign(r,{phase:'away',steps:[],timer:0})
  return false
 }
 if(r.phase==='away'){
  const back=r.path&&r.path.slice().reverse()
  delete r.store;delete r.fromStore
  // Rejoin the closest part of the homebound route after a squad or job
  // interruption. Keep the same bed and work slot.
  const steps=back?back.slice(back.reduce((best,q,i)=>distance(p,q)<distance(p,back[best])?i:best,0)):[entrance(r.home)]
  trip(p,r.moved?'heading home':'moving in',[...steps,doorstep(r)])
 }
 if(r.phase==='home'){
  if(r.shop==null||s.work.economy?.firms[r.shop]?.closed||(r.timer-=h)>0)return true
  if(!startShift(s.work.economy.firms[r.shop],r))return true
  trip(p,'to work',[...r.path,bench(r)])
 }
 if(r.phase==='shopping'){
  rest(s,plan,p,h);p.a=0
  if((r.timer-=h)<=0){
   purchase(s.work,p)
   returnHome(p)
  }
  return true
 }
 if(r.phase==='working'){
  if(distance(p,bench(r))>.55||p.air||p.traverse){
   trip(p,'to work',[bench(r)])
  }else{
   rest(s,plan,p,h);p.a=0
   if((r.timer-=h)<=0){
    const w=s.work
    r.shifts++;w.life.shifts++
    // Recover a nail from workshop offcuts. Never invalidate a crew's
    // outstanding crafting order or project inventory reservations.
    if((w.stock.nails||0)<16&&![w,w.parallel].some(j=>j?.state==='working'||j?.state==='paused')){
     w.stock.nails=(w.stock.nails||0)+1
     if(w.parallel)w.parallel.stock.nails=w.stock.nails
     w.life.nails++
    }
    const choice=payday(w,p)&&chooseStore(w,p,route)
    if(choice){
     r.store=choice.plot;r.fromStore=choice.back
     trip(p,'to market',choice.path)
    }else returnHome(p)
   }
   return true
  }
 }
 const next=r.steps[0]
 const d=distance(p,next)
 if(d>.22||p.air||p.traverse){
  if(d<(r.best??Infinity)-.12){r.best=d;r.stall=0}
  else r.stall=(r.stall||0)+h
  // Bypass an obstructed intermediate junction, never skip a destination.
  if(r.stall>3&&r.steps.length>1){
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
  r.phase='working';r.timer=10+p.id%3
 }else{
  payRent(s.work,p)
  r.moved=true;r.phase='home';r.timer=(r.food?5:6)+p.id%4
  delete r.food
 }
 return true
}
export function publicResident(p){
 if(!p.resident)return
 const {home,shop,phase,shifts,moved}=p.resident
 return {home,shop,phase,shifts,moved,salary:p.resident.salary??12,counterPay:p.resident.counterPay,shiftPay:p.resident.shiftPay,cash:p.resident.cash||0,due:p.resident.due||0,food:p.resident.food,store:p.resident.store}
}
