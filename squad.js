import {reserve,convoyStep} from './convoy.js?v=guild2'
export {endConvoy} from './convoy.js?v=guild2'
import {clear,resetMotion} from './traversal.js?v=high1'
import {follow,navigate,rest,forget} from './navigation.js?v=sides1'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Tiny Town fits two extra two-person rows in the Parcel cargo bay.
// The GPS shuttle variant has three rear benches, three seats across.
export const capacity=(model,shuttle=false)=>({Parcel:shuttle?11:6,Comet:4,Outpost:4,Rivet:4,Howler:2,Anvil:2}[model]??1)
export const members=(s,id)=>[...s.bots,...s.people].filter(o=>o.leader===id)
export function enlist(o,id){
 delete o.tactic
 if(o.leader!==id)forget(o)
 o.leader=id
}
export function unassign(s,o){
 const p=s.players[o.leader]
 delete o.tactic;o.leader=null;forget(o)
 if(s.bots.includes(o)){
  o.owner=null
  if(p)p.guide=s.bots.findIndex(b=>b.leader===s.players.indexOf(p))
 }
}
export function disembark(s,plan,o,c=s.cars[o.ride]){
 for(const r of [2.3,3,4,5,6])for(let k=0;k<16;k++){
  const a=c.a+k*Math.PI/8,x=c.x+r*Math.cos(a),z=c.z+r*Math.sin(a)
  if(r<3&&Math.abs(Math.cos(a-c.a))<.72)continue
  if(!clear(s,plan,x,z,0)||[...s.players,...s.bots,...s.people].some(q=>q&&q!==o&&Math.hypot(q.x-x,q.z-z)<.88))continue
  Object.assign(o,{x,z,a:c.a,ride:-1,seat:null,vy:0,vx:0,vz:0,grace:.6})
  resetMotion(o);forget(o);return true
 }
 return false
}
export function unload(s,plan,id){
 for(const o of members(s,id))if(o.ride>=0)disembark(s,plan,o)
}
export function syncRiders(s,plan){
 for(const o of [...s.bots,...s.people])if(o.ride>=0){
  const p=s.players[o.leader],c=s.cars[o.ride]
  if(o.freightRide&&c?.run===o.name){o.x=c.x;o.z=c.z;o.a=c.a;o.y=c.y;continue}
  if(o.building&&[s.work,s.work?.parallel].some(w=>w?.issue?.phase==='moving'&&w.issue.car===o.ride)){o.x=c.x;o.z=c.z;o.a=c.a;o.y=c.y;continue}
  if(p?.car!==o.ride&&p?.ride!==o.ride&&p?.convoy?.car!==o.ride&&disembark(s,plan,o))continue
  o.x=c.x;o.z=c.z;o.a=c.a;o.y=c.y
 }
}
export function squadStep(s,plan,id,dt){
 const p=s.players[id],team=members(s,id).filter(o=>!o.tactic)
 if(p.onFinch||p.transit?.aboard)return
 const lead=p.car>=0?p.car:p.ride,first=p.ride>=0?2:1
 const slots=lead>=0?capacity(s.cars[lead].model,s.cars[lead].shuttle)-first:0
 if(p.car<0)delete p.noConvoy
 if(p.car>=0&&team.length>slots&&!p.convoy&&!p.noConvoy){
  reserve(s,p,team,slots,capacity)
  if(!p.convoy){p.noConvoy=true;p.notice='No free guide or suitable convoy vehicle. Extra members will wait.'}
 }
 const driver=s.bots[p.convoy?.bot]
 const restOfTeam=team.filter(o=>o!==driver)
 const crew=driver?[driver,...restOfTeam.slice(slots)]:[]
 // Player ownership and seat assignment remain flat. Only outdoor walking
 // is hierarchical, with a separate anchor and formation for each squad.
 const units=p.teams?new Map():null
 if(p.teams&&lead<0&&!p.transit&&!p.room){
  for(const [j,side] of p.teams.entries()){
   const captain=s.bots[j]
   if(side.ids.some(n=>s.people[n]?.leader!==id&&!s.people[n]?.returnToTeam))
    side.ids=side.ids.filter(n=>s.people[n]?.leader===id||s.people[n]?.returnToTeam)
   if(captain.leader!==id||captain.ride>=0||captain.onFinch)continue
   if(side.rally&&dist(side.rally,p)>.65)delete side.rally
   units.set(captain,{leader:p,formation:'line',lane:(j?1:-1)*(side.rally?1.95:3.25),rally:side.rally,index:j,count:2})
   for(const [index,n] of side.ids.entries()){
    const o=s.people[n]
    if(o)units.set(o,{leader:captain,formation:side.formation,index,count:side.ids.length})
   }
  }
 }
 for(const [index,o] of team.entries()){
  if(o.onFinch||o.boarding||o.fall||o.ride>=0)continue
  if(lead<0){
   const unit=units?.get(o)
   follow(s,plan,o,id,dt,unit?.index??index,unit?.count??team.length,unit)
   // Movement sets the heading toward a slot. Once there, face up the
   // column with the captain instead of staring back at the last turn.
   if(unit&&!o.air&&!o.traverse&&!o.trail?.length&&(!o.walking||Math.hypot(o.vx||0,o.vz||0)<1.1))
    o.a=unit.rally?.a??unit.leader.a
   continue
  }
  const second=crew.indexOf(o)
  const car=second>=0?p.convoy.car:lead,c=s.cars[car]
  const seat=second>=0?second:first+restOfTeam.indexOf(o)
  if(seat>=capacity(c.model,c.shuttle)||Math.abs(c.v)>.55||c.spin||c.q||c.airborne||c.tipped){
   rest(s,plan,o,dt);continue
  }
  // Use the closest door. Seats are assigned in stable roster order.
  const side=(o.x-c.x)*Math.cos(c.a)+(o.z-c.z)*Math.sin(c.a)>0?1:-1
  const along=c.shuttle&&seat>=2?-.45-.58*Math.floor((seat-2)/3):.5-.72*Math.floor(seat/2)
  const door={x:c.x+side*2.15*Math.cos(c.a)+along*Math.sin(c.a),
              z:c.z+side*2.15*Math.sin(c.a)-along*Math.cos(c.a)}
  if(!o.air&&!o.traverse&&dist(o,c)<2.85&&Math.abs((o.y||0)-c.y)<1){
   forget(o)
   Object.assign(o,{ride:car,seat,walking:false,vx:0,vz:0,vy:0})
  }else navigate(s,plan,o,clear(s,plan,door.x,door.z,0)?door:c,7,dt)
 }
 if(driver)convoyStep(s,plan,id,crew,dt)
}
