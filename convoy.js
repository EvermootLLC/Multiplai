import {keys} from './vehicle-access.js?v=keys1'
import {signalBrake} from './signals.js?v=blank1'
import {drive} from './physics.js?v=guild2'
import {route} from './road.js?v=squadflight1'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const stop={brake:true,f:0,r:0}
export function endConvoy(s,id){
 const p=s.players[id],j=p?.convoy
 if(!j)return
 const c=s.cars[j.car],b=s.bots[j.bot]
 if(c.driver===-2-j.bot){c.driver=-1;c.v=0}
 if(c.reserved===j.bot)c.reserved=null
 delete b.motor;delete p.convoy
}
export function reserve(s,p,team,slots,capacity){
 const lead=s.cars[p.car],extra=team.length-slots
 const eligible=team.filter(o=>s.bots.includes(o)&&!o.job&&!o.fall&&!(o.ride>=0))
 const b=eligible.find(o=>o===s.bots[p.convoyDriver])??eligible.at(-1)
 if(!b)return
 const c=s.cars.filter(o=>o!==lead&&!o.npc&&(!s.freeLand||keys(s,p,o).allowed)&&o.driver===-1&&o.reserved==null&&
  !o.q&&!o.spin&&!o.tipped&&!o.airborne&&Math.abs(o.v)<.55&&capacity(o.model,o.shuttle)>=extra)
  .sort((a,b)=>distance(a,lead)-distance(b,lead))[0]
 if(!c)return
 const bot=s.bots.indexOf(b)
 c.reserved=bot
 p.convoy={car:s.cars.indexOf(c),bot,phase:'Boarding'}
 b.motor={track:[],refresh:0,elapsed:0}
}
export function convoyStep(s,plan,id,crew,dt){
 const p=s.players[id],j=p.convoy,b=s.bots[j.bot],m=b.motor
 const c=s.cars[j.car],lead=s.cars[p.car]
 if(!lead||c.reserved!==j.bot||b.leader!==id||c.settled){
  endConvoy(s,id);return
 }
 // Keep a bounded trail of the leader's turns. Rejoin by road when a
 // parked car or building obstructs the approach to the trail.
 const track=m.track
 if(!track.length||distance(track.at(-1),lead)>1){
  track.push({x:lead.x,z:lead.z})
  if(track.length>80)track.shift()
 }
 if(b.ride===j.car&&b.seat===0)c.driver=-2-j.bot
 if(crew.some(o=>o.ride!==j.car)){
  m.elapsed+=dt
  if(m.elapsed>25){p.notice='Convoy boarding timed out.';endConvoy(s,id);p.noConvoy=true}
  return
 }
 if(c.driver!==-2-j.bot||c.spin||c.q)return
 const gap=distance(c,lead)
 if(gap<6.1&&Math.abs(lead.v)<.7||gap<4.9){
  j.phase='In formation';drive(c,stop,dt);m.path=null;return
 }
 let best=0
 for(let i=1;i<track.length;i++)if(distance(c,track[i])<distance(c,track[best]))best=i
 if(best)track.splice(0,best)
 const look=Math.min(7,3.4+Math.abs(c.v)*.27)
 let target=track.find(t=>distance(c,t)>look)??lead
 const off=distance(c,track[0])>5
 if(off||m.detour>0){
  m.detour=Math.max(0,(m.detour||0)-dt)
  m.refresh-=dt
  if(!m.path||m.refresh<=0){
   m.path=route(s,plan,c,lead,5.7);m.refresh=.75
  }
  while(m.path.length&&Math.hypot(c.x-m.path[0][0],c.z-m.path[0][1])<3)m.path.shift()
  if(m.path.length)target={x:m.path[0][0],z:m.path[0][1]}
 }else m.path=null
 const diff=Math.atan2(target.x-c.x,c.z-target.z)-c.a
 const error=Math.atan2(Math.sin(diff),Math.cos(diff))
 const reverse=Math.abs(error)>1.94
 const steer=reverse?Math.sign(error)*(Math.PI-Math.abs(error)):error
 const hazard=[...s.cars,...s.people,...s.bots,...s.players].some(o=>{
  if(!o||o===c||o===lead||o.ride>=0||o.car>=0||o.job?.driving)return false
  const dx=o.x-c.x,dz=o.z-c.z
  const ahead=(dx*Math.sin(c.a)-dz*Math.cos(c.a))*(reverse?-1:1)
  return ahead>0&&ahead<(o.model?4:2.65)+c.v*c.v/26&&Math.abs(dx*Math.cos(c.a)+dz*Math.sin(c.a))<(o.model?2.45:1.45)
 })
 if(hazard)m.detour=2
 const speed=Math.min(off?7:16,Math.abs(steer)>.65?3.5:Math.abs(steer)>.28?6:16,
  Math.max(1,Math.abs(lead.v)+(gap-7)*1.15),Math.sqrt(Math.max(0,22*(gap-4.8))))
 const brake=signalBrake(s,c,reverse)||hazard||Math.abs(c.v)>speed+1
 drive(c,{f:reverse?-Math.min(.7,speed/6):speed/20,r:Math.max(-1,Math.min(1,steer*1.55)),brake},dt)
 j.phase=hazard?'Yielding':gap>12?'Catching up':'Following'
}
