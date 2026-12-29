import {terrain} from './terrain.js?v=high1'
import {clear} from './traversal.js?v=high1'
import {waypoints} from './walk-to.js?v=orders1'

const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const free=(s,plan,q)=>clear(s,plan,q.x,q.z,terrain(q.x,q.z))
const head=q=>({x:q.x,z:q.z,y:terrain(q.x,q.z)+1.1})
// Only reserve reachable spots with a real occluder between chest and threat.
// A player can also drill facing the direction of the camera, without an enemy.
export function shelter(s,plan,o,threat,reserved,visible){
 const candidates=[]
 function consider(x,z){
  const q={x,z},d=gap(o,q)
  if(d>18||reserved.some(a=>gap(q,a)<.91)||!free(s,plan,q))return
  if(visible(s,plan,head(threat),head(q)))return
  candidates.push({q,d})
 }
 for(const [kind,x,z,w,d,h] of plan.blocks){
  if(kind==='rail'||h<1.16||Math.abs(x-o.x)>19+w/2||Math.abs(z-o.z)>19+d/2)continue
  for(const sign of [1,-1]){
   const n=Math.min(15,Math.max(1,Math.floor(w)))
   for(let j=0;j<n;j++)consider(x+(j-(n-1)/2)*Math.min(1.08,w/n),z+sign*(d/2+.68))
   const m=Math.min(15,Math.max(1,Math.floor(d)))
   for(let j=0;j<m;j++)consider(x+sign*(w/2+.68),z+(j-(m-1)/2)*Math.min(1.08,d/m))
  }
 }
 for(const c of s.cars)if(Math.abs(c.v||0)<.25&&gap(c,o)<18){
  const a=Math.atan2(c.z-threat.z,c.x-threat.x)
  for(const delta of [-.49,0,.49])consider(c.x+Math.cos(a+delta)*2.05,c.z+Math.sin(a+delta)*2.05)
 }
 for(const {q} of candidates.sort((a,b)=>a.d-b.d).slice(0,6)){
  if(gap(o,q)<.4||waypoints(s,plan,o,q))return q
 }
}
// A selector returns its first successful child. Expensive spatial queries run
// at transitions, separate from per-step movement and contact checks.
const first=(...children)=>ctx=>{for(const child of children){const r=child(ctx);if(r)return r}}
const when=(test,task)=>ctx=>test(ctx)&&task(ctx)
const act=(name,dest)=>({name,dest})
const profiles={
 hunter:{distance:14,retreat:8,hide:1.35},
 ranger:{distance:10,retreat:5,flank:4.8,hide:.8},
 marine:{distance:5,retreat:2,hide:.45},
 vietnam:{distance:11,retreat:6,flank:3.2,hide:1.1},
 legionary:{distance:1.65,retreat:0}
}
export function preferredRange(o,w){
 return w.speed?Math.min(w.range*.8,profiles[o.kit?.style]?.distance??Math.min(w.range*.55,9)):w.name==='fists'?1.19:w.range*.76
}
function offset(c,forward,side){
 const {o,b}=c,a=Math.atan2(b.x-o.x,o.z-b.z)
 const q={x:o.x+forward*Math.sin(a)+side*Math.cos(a),z:o.z-forward*Math.cos(a)+side*Math.sin(a)}
 if(free(c.s,c.plan,q)&&waypoints(c.s,c.plan,o,q))return q
}
function seek(c){
 const spot=shelter(c.s,c.plan,c.o,c.b,c.taken,c.visible)
 if(spot){
  c.memory.hideUntil=c.now+c.role.hide*60+Math.min(150,12*gap(c.o,spot))
  c.memory.spot=spot
  return act('Taking cover',spot)
 }
}
const flank=c=>{
 for(const sign of [c.sign,-c.sign]){
  const q=offset(c,Math.min(2,c.d*.15),sign*(c.role.flank||3.5))
  if(q&&c.visible(c.s,c.plan,head(q),head(c.b)))return act('Moving for a clear view',q)
 }
}
const ranged=first(
 when(c=>c.memory.hideUntil>c.now&&free(c.s,c.plan,c.memory.spot)&&!c.visible(c.s,c.plan,head(c.b),head(c.memory.spot)),
   c=>act('Taking cover',c.memory.spot)),
 when(c=>c.role.hide&&c.now>=c.memory.nextHide&&((c.o.hp??100)<55||c.o.hit||c.underFire&&c.style==='vietnam'),c=>{
  c.memory.nextHide=c.now+290
  return seek(c)
 }),
 when(c=>c.d<c.role.retreat&&c.now>=c.memory.nextRetreat,c=>{
  // Recover and shoot between evasions so a fast pursuer cannot chase forever.
  c.memory.nextRetreat=c.now+164
  const q=offset(c,-2.6,c.sign*1.5)
  if(q)return act('Opening distance',q)
 }),
 when(c=>!c.line&&c.d<24||c.role.flank&&c.line&&c.d>6&&c.now>=c.memory.nextFlank,c=>{
  c.memory.nextFlank=c.now+260
  return flank(c)
 }),
 when(c=>c.d>Math.min(c.w.range*.94,c.role.distance+2)||!c.line,()=>act('Closing distance')),
 ()=>act('Holding range')
)
const tree=first(
 when(c=>c.o.traverse||c.o.air,()=>act('Crossing obstacle')),
 when(c=>c.w.speed,ranged),
 when(c=>c.style==='legionary'&&c.d>c.w.range,()=>act('Shield advance')),
 ()=>act('Close combat')
)
const blackboards=new WeakMap()
export function decide(s,plan,o,b,w,d,line,underFire,taken,visible){
 const style=o.kit?.style,role=profiles[style]
 if(!role)return
 let memory=blackboards.get(o)
 const now=s.streetTick
 if(!memory||memory.target!==b||memory.tactic!==o.tactic||memory.kit!==o.kit){
  memory={target:b,tactic:o.tactic,kit:o.kit,next:0,nextHide:0,nextFlank:0,nextRetreat:0}
  blackboards.set(o,memory)
 }
 const hurt=o.hit&&o.hit.id!==memory.lastHit
 if(now>=memory.next||hurt){
  const seed=o.id??s.bots.indexOf(o)
  const ctx={s,plan,o,b,w,d,line,underFire,taken,visible,style,role,memory,now,sign:seed%2?1:-1}
  const choice=tree(ctx)
  memory.lastHit=o.hit?.id
  memory.next=now+(choice.dest&&choice.name!=='Taking cover'?41:16)+(seed%6)
  memory.choice=choice
 }
 return memory.choice
}

function slot(p,t,reach){
 const along=reach-Math.floor(t.index/8)*1.12
 const width=Math.min(8,t.count-8*Math.floor(t.index/8))
 const side=(t.index%8-(width-1)*.5)*1.03+t.lane
 return {x:p.x+along*Math.sin(p.a)+side*Math.cos(p.a),z:p.z-along*Math.cos(p.a)+side*Math.sin(p.a)}
}
// Pick one offset for a whole rank so it stays together if its default line
// would run through a tent, wall or vehicle. Share the check within this tick.
export function wallSlot(s,plan,p,t,ranks){
 const key=t.count+'/'+t.lane
 if(!ranks.has(key)){
  const positions=[3.2,4.4,5.6,6.8,2.1,8]
  const reach=positions.find(r=>{
   for(let index=0;index<t.count;index++)if(!free(s,plan,slot(p,{...t,index},r)))return false
   return true
  })
  ranks.set(key,reach??3.2)
 }
 return slot(p,t,ranks.get(key))
}
export function shieldDamage(o,roster,dx,dz,power){
 if(!o.shieldWall||!o.tactic?.rank&&o.tactic?.op!=='wall'||Math.cos(o.a)*dz-Math.sin(o.a)*dx<.5)return power
 const linked=[...roster.values()].some(n=>n!==o&&n.shieldWall&&(o.tactic.rank?n.tactic?.rank?.j===o.tactic.rank.j:n.tactic?.op==='wall')&&n.leader===o.leader&&
   n.tactic.lane===o.tactic.lane&&gap(o,n)<1.4&&Math.cos(o.a-n.a)>.9)
 return Math.max(1,Math.ceil(power*(linked?.19:.48)))
}
