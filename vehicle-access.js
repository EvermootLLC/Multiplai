// Evaluate permissions in the simulation. The HUD gets a read-only view of
// available actions. Passenger entry preserves the active job reservation.
// Tiny Town fits two extra two-person rows in the Parcel cargo bay.
// The GPS shuttle variant has three rear benches, three seats across.
export const capacity=(model,shuttle=false)=>({Horse:1,Wagon:4,Parcel:shuttle?11:6,Comet:4,Outpost:4,Rivet:4,Howler:2,Anvil:2}[model]??1)
export const stopped=c=>!c.q&&!c.spin&&!c.airborne&&!c.tipped&&Math.abs(c.v)<.55
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function keys(s,p,c){
 const id=s.players.indexOf(p)
 const resident=c.ownerId!=null
 const owner=resident?s.people[c.ownerId]:null
 const mine=!resident&&!!p.account&&c.ownerAccount===p.account
 const squad=!!owner&&id>=0&&(owner.leader===id||owner.returnToTeam&&owner.owner===id||
  !!p.teams?.some(t=>t.ids.includes(c.ownerId)))
 // Unassigned pool cars and sandbox traffic retain their public access.
 const shared=c.shared??(!resident&&c.ownerAccount==null)
 const label=mine?(shared?'Yours · shared':'Yours'):squad?'Squad':shared?'Shared':'Private'
 return {mine,squad,shared,label,allowed:!!(mine||squad||shared)}
}
export function vehicleAccess(s,p,c){
 const k=keys(s,p,c),i=s.cars.indexOf(c)
 const here=p.ride===i&&i>=0
 const driver=p.car===i&&i>=0
 const freight=!!c.freighter
 const standby=(freight&&c.reserved===-1000-c.freighter)||(c.ownerId!=null&&c.reserved===-10-c.ownerId)
 const booked=c.reserved!=null&&!standby&&!(here&&p.freeSeat&&c.reserved===-8)
 const active=!!(freight&&(c.run||c.freightRoute||c.load))
 const ready=stopped(c),upright=!c.q&&!c.spin&&!c.airborne&&!c.tipped
 const busy=active||booked||c.board!=null
 const handoff=!!c.npc?.street&&c.driver< -1&&ready
 const drive=k.allowed&&!busy&&(c.driver===-1||driver||handoff)&&(ready||!!c.settled)
 let seat=0
 if(k.allowed&&upright&&!booked&&c.board==null&&(ready||active||c.npc||c.ownerId!=null&&c.driver< -1)){
  // Drivers, cargo and NPC commuters keep their own state. Never displace
  // another passenger when the front seat is taken.
  const used=o=>o&&o!==p&&o.ride===i&&(o.seat??1)===slot
  let slot
  for(slot=1;slot<capacity(c.model,c.shuttle);slot++){
   if(!s.players.some(used)&&!s.people.some(used)&&!s.bots.some(used)){seat=slot;break}
  }
 }
 return {...k,drive,seat,active,busy,ready}
}
export function closestEntry(s,p,preview=false){
 let best,reach=3.4
 for(const c of s.cars){
  const d=gap(p,c)
  if(d>=reach)continue
  const access=preview&&c.access||vehicleAccess(s,p,c)
  if(!access.drive&&(!access.seat||!access.ready))continue
  best={c,ride:!access.drive};reach=d
 }
 return best
}
export function canBoard(s,p){
 return p.car<0&&p.ride<0&&!p.fall&&!p.air&&!p.traverse&&!p.grip&&!p.transit&&!p.room&&!p.onFinch&&
  !p.gps?.hold&&!p.convoy&&s.crate.holder!==s.players.indexOf(p)&&!s.bots.some(b=>b.job&&b.owner===s.players.indexOf(p))
}
export function boardSeat(s,p,c,seat){
 const idx=s.cars.indexOf(c)
 if(c.reserved==null&&c.ownerId==null&&!c.freighter&&c.driver<0)c.reserved=-8
 Object.assign(p,{car:-1,ride:idx,seat,freeSeat:true,x:c.x,z:c.z,a:c.a,vx:0,vz:0})
 delete p.awaitTruck;delete p.leaveTruck
}
export function takeWheel(s,p,c){
 if(c.npc){delete c.npc;s.roadTraffic=Math.max(0,s.roadTraffic-1)}
 if(c.reserved===-8)c.reserved=null
 c.driver=s.players.indexOf(p)
 c.stopping=false
 p.car=s.cars.indexOf(c);p.ride=-1
 delete p.seat;delete p.freeSeat;delete p.leaveTraffic;delete p.leaveTruck;delete p.awaitTruck
}
export function nextTruck(s,p,input){
 if(!p.awaitTruck)return
 if(!canBoard(s,p)||p.harvest||p.room||p.building||p.transit||s.airTaxi&&!['idle','return'].includes(s.airTaxi.stage)){
  delete p.awaitTruck;p.notice='Delivery ride cancelled.';return
 }
 if(input.action)return
 const {name,after}=p.awaitTruck
 const c=s.cars.find(c=>c.freighter&&c.run&&(!name||name===c.run.toLowerCase())&&
  c.freightRoute?.started>=after&&c.load?.units>0&&vehicleAccess(s,p,c).seat)
 if(!c)return
 delete input.walk
 boardSeat(s,p,c,1)
 p.notice='Truck '+c.freighter+' · Riding with '+c.run
}
