import {citizen} from './character-names.js?v=roster1'
import {plots} from './plots.js?v=settle1'
import {drive} from './physics.js?v=guild2'
import {navigate,forget,rest} from './navigation.js?v=sides1'

export const worker=(s,n)=>n<2?s.bots[n]:s.people[n-2]
export const workerName=n=>n<2?['Pip','Bolt'][n]:citizen(n-2)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const driverId=n=>-100-n
const upright=c=>!c.npc&&!c.q&&!c.airborne&&!c.tipped&&!c.spin&&!c.settled
const empty=(s,c)=>upright(c)&&c.driver===-1&&c.reserved==null&&c.board==null&&Math.abs(c.v)<.1&&
 ![...s.players,...s.people,...s.bots].some(o=>o&&(s.cars[o.car]===c||s.cars[o.ride]===c))
function blocks(c,t){
 return dist(c,t)<2.05||t.plot&&Math.abs(c.x-t.px)<5.1&&Math.abs(c.z-t.pz)<4.6
}
export function endMove(s,manual=false){
 const t=s.work.issue
 if(!t)return
 const c=s.cars[t.car],id=driverId(t.n)
 if(c?.driver===id){c.v=0;c.driver=-1}
 if(c?.reserved===id)c.reserved=null
 forget(worker(s,t.n))
 if(manual)t.phase='manual'
 else delete s.work.issue
}
export function reportBlock(s,j,site){
 const w=s.work
 const [px,pz]=plots[w.plot??0]
 const target={x:j.x,z:j.z,plot:site==='lot',px,pz}
 const car=s.cars.findIndex(c=>blocks(c,target))
 if(car<0)return false
 const c=s.cars[car]
 if(!w.issue&&s.peer?.issue?.car!==car&&empty(s,c)){
  const root=s.root??w
  root.serial=(root.serial||0)+1
  w.issue={...target,car,site,n:j.n,model:c.model,cx:c.x,cz:c.z,a:c.a,
   token:root.serial,phase:'ask',elapsed:0}
 }
 if(!w.issue)w.reason='Waiting for '+c.model+' to clear '+site
 return true
}
function unchanged(s,t){
 const c=s.cars[t.car]
 return c&&c.model===t.model&&Math.hypot(c.x-t.cx,c.z-t.cz)<.15&&Math.abs(t.a-c.a)<.03&&empty(s,c)
}
// Only the owner can answer the pending question. Neither the car nor the
// worker is nominated by the client. Revalidate before reserving a seat.
export function answerAccess(s,i,m){
 const w=s.work?.parallel?.issue?.token===m.token?s.work.parallel:s.work,t=w?.issue
 if(w!==s.work)s={...s,work:w}
 if(w?.owner!==i||w.state!=='working'||t?.phase!=='ask'||t.token!==m.token)return
 if(!unchanged(s,t)){endMove(s);return}
 if(m.allow!==true){endMove(s,true);return}
 s.cars[t.car].reserved=driverId(t.n)
 t.phase='approach';t.elapsed=0
}
const point=(c,d)=>({x:c.x+Math.sin(c.a)*d,z:c.z-Math.cos(c.a)*d})
function clearLane(s,plan,c,b,sign,length){
 const others=[...s.players,...s.people,...s.bots].filter(o=>o&&o!==b&&!(o.ride>=0||o.car>=0||o.job?.driving))
 for(let d=0;d<=length+.19;d+=.35){
  const q=point(c,sign*d)
  if(Math.abs(q.x)>30||Math.abs(q.z)>9.4)return false
  if(plan.blocks.some(([,x,z,w,h])=>Math.abs(q.x-x)<w/2+1.85&&Math.abs(q.z-z)<h/2+1.85))return false
  if(s.cars.some(o=>o!==c&&dist(o,q)<4.2)||others.some(o=>dist(o,q)<1.95)||dist(s.crate,q)<1.8)return false
 }
 return true
}
function parking(s,plan,c,b,t,sites){
 for(let d=3.5;d<=8;d+=.5)for(const sign of [-1,1]){
  const q=point(c,d*sign)
  if(s.peer?.plot!=null&&s.peer.state==='working'){
   const [x,z]=plots[s.peer.plot]
   if(Math.abs(q.x-x)<5.25&&Math.abs(q.z-z)<6)continue
  }
  if(blocks(q,t)||Math.abs(q.x-(t.px??0))<5.25&&Math.abs(q.z-(t.pz??-2.5))<4.8)continue
  if(Object.values(sites).some(([x,z])=>Math.hypot(x-q.x,z-q.z)<3.3))continue
  if(clearLane(s,plan,c,b,sign,d))return {...q,sign}
 }
}
// While a move is active its worker cannot produce anything. Keep the car
// in the normal physics simulation and stop if a pedestrian enters its path.
export function accessStep(s,plan,dt,sites){
 const w=s.work,t=w.issue
 if(!t)return
 const c=s.cars[t.car],b=worker(s,t.n),id=driverId(t.n)
 t.elapsed+=dt
 if(!c||b.fall||!b.building||!upright(c)){endMove(s);return}
 if(t.phase==='ask'||t.phase==='manual'){
  if(!blocks(c,t)||!unchanged(s,t)){endMove(s);return}
  if(t.elapsed>30)t.phase='manual'
  return
 }
 if(c.reserved!==id||t.elapsed>18){endMove(s,true);return}
 if(t.phase==='approach'){
  if(c.driver!==-1||Math.hypot(c.x-t.cx,c.z-t.cz)>.2||Math.abs(c.a-t.a)>.03||Math.abs(c.v)>.12){endMove(s);return}
  if(dist(b,c)>2.7||b.air||b.traverse){
   navigate(s,plan,b,c,5,dt);return t.n
  }
  rest(s,plan,b,dt)
  t.dest=parking(s,plan,c,b,t,sites)
  if(!t.dest){w.reason='Waiting for a clear parking path';return t.n}
  Object.assign(b,{ride:t.car,seat:0,walking:false,vx:0,vz:0})
  c.driver=id;t.phase='moving'
 }
 if(c.driver!==id||b.ride!==t.car){endMove(s);return}
 const d=dist(c,t.dest)
 const safe=clearLane(s,plan,c,b,t.dest.sign,Math.min(d,1.4))
 if(!safe)w.reason='Yielding to traffic'
 drive(c,{f:t.dest.sign>0?.095:-.3,r:0,brake:!safe||d<.23},dt)
 if(d<.27&&Math.abs(c.v)<.05){
  endMove(s);w.last='Cleared '+t.site
 }
 return t.n
}
