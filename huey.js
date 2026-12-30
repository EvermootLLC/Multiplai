import {citizen} from './character-names.js?v=roster1'
// Tiny Town arcade range. World positions, target eligibility, heat and hits
// stay in the simulation. Only seat changes, aim axes and trigger are inputs.
import {sight,present} from './field.js?v=freight1'
import {terrain} from './terrain.js?v=high1'
const cap=(n,min,max)=>Math.max(min,Math.min(max,n))
const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n))
const limit=78,arc=1.12,low=-1.4,high=.36
export function mount(h){
 const a=h.yaw,s=Math.sin(a),c=Math.cos(a)
 return {x:h.x+c*1.1-s*.48,y:h.y+1.26,z:h.z-s*1.1-c*.48}
}
export function aimVector(h){
 const g=h.huey,a=h.yaw+Math.PI/2+g.yaw,c=Math.cos(g.pitch)
 return {x:Math.sin(a)*c,y:Math.sin(g.pitch),z:Math.cos(a)*c}
}
function target(a,h,point,key,label){
 const x=point.x-a.x,y=point.y-a.y,z=point.z-a.z
 const yaw=wrap(Math.atan2(x,z)-h.yaw-Math.PI/2),pitch=Math.atan2(y,Math.hypot(x,z))
 const distance=Math.hypot(x,z,y)
 if(distance<2.5||distance>limit||Math.abs(yaw)>arc||pitch<low||pitch>high)return
 return {key,label,yaw,pitch,distance,point}
}
function range(s,plan,h){
 const a=mount(h),rings=[]
 for(const [deg,d] of [[0,16],[-.29,20],[.33,24]]){
  const angle=h.yaw+Math.PI/2+deg
  for(const factor of [1,.72,.48]){
   const x=a.x+Math.sin(angle)*d*factor,z=a.z+Math.cos(angle)*d*factor
   const point={x,y:Math.max(terrain(x,z)+1.6,a.y-2.4),z}
   if(Math.abs(x)>130||Math.abs(z)>117||!sight(s,plan,a,point))continue
   rings.push({...point,flash:0});break
  }
 }
 return rings
}
const eligible=o=>o&&(o.leader===0||o.tester===true)&&!o.resident
function targets(s,h,a){
 const g=h.huey,options=[]
 const add=(point,key,label)=>{
  const t=target(a,h,point,key,label)
  if(t)options.push(t)
 }
 if(g.practice)g.rings.forEach((pt,j)=>add(pt,'ring '+j,'Ring '+(j+1)))
 else{
  const side=g.crew==null?null:s.players[0].teams?.findIndex(t=>t.ids.includes(g.crew))
  const addActor=(o,key,label)=>{
   if(present(o))add({x:o.x,y:(o.y??terrain(o.x,o.z))+1.1,z:o.z},key,label)
  }
  for(const [j,b] of s.bots.entries())if(j!==side)addActor(b,j?'bolt':'pip',j?'Bolt':'Pip')
  for(const o of s.people)if(eligible(o)&&!s.players[0].teams?.[side]?.ids.includes(o.id))addActor(o,'walker '+(o.id+1),citizen(o.id))
 }
 return options.sort((x,y)=>x.distance-y.distance)
}
function next(s,plan,h,cycle=false){
 const g=h.huey,a=mount(h)
 const list=targets(s,h,a).filter(t=>sight(s,plan,a,t.point))
 const current=list.findIndex(t=>t.key===g.lock)
 const pick=list[cycle?(current+1)%list.length:0]
 g.lock=pick?.key
 if(pick){g.pitch=pick.pitch;g.yaw=pick.yaw}
 return pick?'Tracking '+pick.label+'.':g.practice?'Rotate the aircraft to face open space.':'No fighters on this side. Turn or fly closer.'
}
function resetRange(s,plan,h){
 const g=h.huey
 g.rings=g.practice?range(s,plan,h):[]
 g.pending=[]
 return next(s,plan,h)
}
export function kitHuey(s,plan,h,gunner){
 h.huey={gunner,practice:true,heat:0,hot:false,delay:0,flash:0,yaw:0,pitch:0,score:0,shots:0,rings:[],pending:[]}
 resetRange(s,plan,h)
 return gunner?'Huey · Hold Fire to hit the rings.':'Huey · Climb to fly or choose Side gun.'
}
export function seatOrder(s,plan,h,line){
 const g=h?.huey
 if(!g)return
 const man=/^(?:man|use|take|switch to|move to) (?:the )?(?:huey )?(?:side |door )?(?:gun|gunner|gunner seat|turret|minigun|50 cal(?: minigun)?)$/.test(line)
 const pilot=/^(?:pilot (?:the )?huey|take the controls|switch to (?:the )?pilot(?: seat)?)$/.test(line)
 if(man||pilot||/^(?:switch|swap|change)(?: huey)? seats?$/.test(line)){
  if(h.waiting.length)return 'Wait for boarding to finish.'
  g.gunner=man||!pilot&&!g.gunner
  delete g.crew;delete h.assist
  g.yaw=g.pitch=0;g.release=true
  resetRange(s,plan,h)
  return g.gunner?'Gunner · Hold Fire to hit the rings.':'You have the controls.'
 }
 if(/^(?:next|cycle|select) (?:gun )?target$/.test(line))return next(s,plan,h,true)
 if(/^(?:range targets|practice targets|field targets|switch targets)$/.test(line)){
  g.practice=line==='switch targets'?!g.practice:line!=='field targets'
  g.release=true
  return (g.practice?'Practice rings · ':'Field · ')+resetRange(s,plan,h)
 }
}
function shoot(s,plan,h,a,options){
 const g=h.huey,dir=aimVector(h)
 let hit
 for(const t of options){
  const dx=t.point.x-a.x,dy=t.point.y-a.y,dz=t.point.z-a.z
  const along=dx*dir.x+dy*dir.y+dz*dir.z
  const error=dx*dx+dy*dy+dz*dz-along*along
  if(along>0&&error<(g.practice?.92:.62)**2&&sight(s,plan,a,t.point)){hit=t;break}
 }
 const point=d=>({x:a.x+dir.x*d,y:a.y+dir.y*d,z:a.z+dir.z*d})
 let d=hit?.distance??limit
 if(!hit&&!sight(s,plan,a,point(d))){
  let low=0
  for(let j=0;j<7;j++){
   const mid=(low+d)*.5
   if(sight(s,plan,a,point(mid)))low=mid
   else d=mid
  }
 }
 const time=Math.max(.065,d/108)
 // Unaddressed tracers and projected rings never confer actor damage.
 const from=g.gunner?'player':'walker '+(g.crew+1)
 s.field??={shots:[]}
 s.field.shots.push({from,to:hit?.key||'range',origin:a,end:hit?.point||point(d),time,age:0,power:16,gun:true})
 if(g.practice&&hit)g.pending.push({id:Number(hit.key.slice(5)),time})
 g.shots++;g.flash=.065;g.delay=.093;g.heat=Math.min(1,g.heat+.095)
 if(g.heat>=1)g.hot=true
}
export function gunStep(s,plan,h,input,dt){
 const g=h.huey
 if(!g)return
 g.delay=Math.max(0,g.delay-dt);g.flash=Math.max(0,g.flash-dt)
 g.heat=Math.max(0,g.heat-dt*(g.hot?.47:.21))
 if(g.heat<.18)g.hot=false
 for(const pt of g.rings)pt.flash=Math.max(0,pt.flash-dt)
 for(let i=g.pending.length-1;i>=0;i--){
  const shot=g.pending[i]
  if((shot.time-=dt)>0)continue
  g.rings[shot.id].flash=.16;g.score++;g.pending.splice(i,1)
 }
 const crew=g.gunner?undefined:h.passengers.find(id=>eligible(s.people[id]))
 if(crew!==g.crew){
  g.crew=crew;g.release=true
  if(crew!=null)resetRange(s,plan,h)
 }
 if(!g.gunner&&crew==null)return
 if(g.gunner&&(Math.abs(input.r)>.06||Math.abs(input.f)>.06)){
  delete g.lock
  g.yaw=cap(g.yaw-input.r*dt*1.04,-arc,arc)
  g.pitch=cap(g.pitch+input.f*dt*.9,low,high)
 }
 const a=mount(h),options=targets(s,h,a)
 const t=options.find(o=>o.key===g.lock)
 if(t){g.yaw=t.yaw;g.pitch=t.pitch}
 else delete g.lock
 g.label=t?t.label+' · '+Math.round(t.distance)+' m':g.gunner?'Free aim':'Select target'
 // Expired inputs default to brake. Brake alone never fires the gun.
 const trigger=g.gunner?input.hold:input.drift||input.hold&&!input.brake
 if(!trigger)g.release=false
 if(trigger&&!g.release&&!g.hot&&!g.delay&&!h.waiting.length&&(g.gunner||t))shoot(s,plan,h,a,options)
}
