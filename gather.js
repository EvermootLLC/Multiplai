import {nodes,standing} from './forest.js?v=grove1'
import {capacity,sum,blocked} from './camp.js?v=freight1'
import {requestWalk,waypoints} from './walk-to.js?v=ops10'

export const materials={
 wood:{name:'Tree',verb:'Chop',units:6,perHit:2,color:'#8bdd6e',seconds:180},
 stone:{name:'Stone',verb:'Mine',units:4,perHit:1,color:'#d0e3ec',seconds:240},
 iron:{name:'Iron',verb:'Mine',units:5,perHit:1,color:'#ff9954',seconds:300}
}
export function materialOrder(t){
 const m=t.match(/^(?:go )?(chop|cut|fell|mine|break|quarry|gather|harvest|collect|fetch|get|dig|find|locate|walk to|go to)(?: down| up| for)? (?:me )?(?:a |an |the |some |more )?(?:nearest |nearby |closest )?(trees?|pines?|wood|timber|logs?|stone|rocks?|boulders?|iron)(?: ore)?(?: nodes?| deposits?)?(?: down)?$/)
 if(!m)return
 const kind=/^(tree|pine|wood|timber|log)/.test(m[2])?'wood':m[2]==='iron'?'iron':'stone'
 if(/^(cut|chop|fell)$/.test(m[1])&&kind!=='wood'||/^(mine|quarry|dig)$/.test(m[1])&&kind==='wood')return
 return {kind,action:/^(find|locate|walk to|go to)$/.test(m[1])?'locate':'harvest'}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const reach=q=>q.resource==='wood'?1.95:1.55+q.h*.8
const ready=(s,o)=>!blocked(o)&&!o.hit&&!o.aim&&!(o===s.players[0]&&s.crate?.holder===0)
const full='Pack full. Store supplies in a chest or stockpile.'
export function nearby(s,p){
 let best,gap=Infinity
 for(const q of standing(s)){
  const d=distance(q,p)
  if(d<=reach(q)&&d<gap){best=q;gap=d}
 }
 return best
}
export function candidates(s,o,kind,id){
 return standing(s).filter(q=>(id==null||q.id===id)&&(!kind||kind===q.resource)).sort((a,b)=>distance(o,a)-distance(o,b))
}
export function reservations(s){
 const ids=new Set()
 if(s.players[0].harvest)ids.add(s.players[0].harvest.id)
 for(const m of Object.values(s.camp?.crew?.members||{}))if(m.task?.cut)ids.add(m.task.cut.id)
 for(const o of [...s.bots,...s.people])if(o.tactic?.op==='harvest')ids.add(o.tactic.id)
 return ids
}
// Stop outside the trunk or boulder. Try other sides when a car or fence
// blocks the near side. Use the same path checks as click-to-walk.
export function approachNode(s,plan,o,q,input){
 if(distance(o,q)<=reach(q))return {x:o.x,z:o.z}
 const angle=Math.atan2(o.z-q.z,o.x-q.x)
 const r=q.resource==='wood'?1.36:.85+q.h*.72
 for(const turn of [0,1,-1,2,-2,3]){
  const end={x:q.x+Math.cos(angle+turn)*r,z:q.z+Math.sin(angle+turn)*r}
  if(input?!requestWalk(s,plan,o,input,end)&&input.walk:waypoints(s,plan,o,end))return end
 }
}
export function requestHarvest(s,plan,p,input,m){
 const locate=m.action==='locate'
 if(!ready(s,p))return 'Gather outdoors on foot with free hands.'
 if(m.id!=null&&!Number.isSafeInteger(m.id)||m.id==null&&!Object.hasOwn(materials,m.kind))return 'Choose a tree, stone or iron deposit.'
 if(!locate&&sum(s.camp.pack)>=capacity)return full
 if(!locate&&s.camp.energy<1)return 'Rest or eat to recover energy.'
 const reserved=reservations(s)
 for(const q of candidates(s,p,m.kind,m.id).slice(0,5)){
  if(reserved.has(q.id)||!approachNode(s,plan,p,q,input))continue
  if(!locate)p.harvest={id:q.id,kind:q.resource,elapsed:0,gained:0}
  const name=q.resource==='wood'?'the tree':q.resource
  if(locate)return (input.walk?'Walking to ':'Within reach of ')+name+'. Use '+materials[q.resource].verb+' when close.'
  return (input.walk?'Walking to '+name:'Gathering '+q.resource)+'. Move to stop.'
 }
 return 'No free route to that resource. Try another in Camp.'
}
export function progress(c,q,upgraded=c.ironTools){
 const {units,perHit}=materials[q.resource]
 const left=c.cuts[q.id]?.left??units
 return {units,left,amount:perHit*(upgraded?2:1)}
}
export const swingTicks=39
// The downstroke ends on the tick that credits the next unit.
export function swing(o,bot=false){
 const job=o.harvest
 if(!job?.elapsed||o.fall||o.grip||o.traverse||o.air)return
 const t=job.elapsed%swingTicks/swingTicks
 const lift=t<.64?Math.sin(t*2.45):.5+.5*Math.cos((t-.64)*Math.PI/.36)
 const arm=1.46+lift*1.17
 return {arm,rx:-1.98+lift*2.37,x:bot?.464:.24,y:bot?.99-.505*Math.cos(arm):1.06+.49*lift,z:bot?-.505*Math.sin(arm):-.48+.13*lift}
}
// All changes to node durability, pack, energy and recovery happen in the
// worker, one strike at a time. Client messages never supply loot or damage.
// Autonomous workers carry each strike's real yield. Direct player orders
// continue to fill the personal pack and use the player's upgrades.
export function strikeNode(s,o,job,worker){
 const c=s.camp,q=nodes[job.id],player=o===s.players[0]
 if(!q||!standing(s).includes(q))return 'Resource no longer available.'
 if(!ready(s,o)||distance(o,q)>reach(q))return 'Gathering interrupted.'
 const room=worker?12-sum(worker.cargo||{}):capacity-sum(c.pack)
 if(room<=0)return full
 if(player&&c.energy<1)return 'Rest or eat to recover energy.'
 o.a=Math.atan2(q.x-o.x,o.z-q.z)
 if(++job.elapsed%swingTicks)return
 const {amount,left}=progress(c,q,worker?!!c.crew.ironTools:c.ironTools)
 const gain=Math.min(room,left,amount)
 const dest=worker?(worker.cargo??={}):c.pack
 dest[q.resource]=(dest[q.resource]||0)+gain
 if(player)c.energy--
 job.gained+=gain
 const cut=c.cuts[q.id]={left:left-gain,at:s.streetTick,a:o.a}
 c.rev++
 if(!cut.left){
  cut.until=s.streetTick+materials[q.resource].seconds*60
  c.forestRev++
 }
 if(!cut.left||room===gain){
  if(worker)return 'gathered '+job.gained+' '+q.resource
  return '+'+job.gained+' '+q.resource+' · '+c.pack[q.resource]+' in pack'+(room===gain?' · Pack full':'')
 }
}
export function harvestStep(s,input){
 const p=s.players[0],job=p.harvest
 if(!job)return
 if(input.f||input.r||input.hold||!ready(s,p)){
  delete p.harvest
  return
 }
 if(input.walk){
  if(standing(s).includes(nodes[job.id]))return
  delete input.walk
 }
 const message=strikeNode(s,p,job)
 if(message){p.notice=message;delete p.harvest}
}
