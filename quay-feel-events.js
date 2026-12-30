import {trailCues} from './feel-trail.js?v=ward2'
import {vehicleSample,vehicleCues} from './feel-vehicles.js?v=camp1'
import {workSample,workCues} from './feel-work.js?v=roster1'
import {buildingSample,buildingCues} from './feel-buildings.js?v=freight1'
import {activitySample,activityCues} from './feel-activities.js?v=roster1'

// Observe authoritative local snapshots only. No writes, RPCs or simulation time changes.
function sample(s,i){
 const p=s.players[i],seat=p.car>=0?p.car:p.ride>=0?p.ride:-1
 const car=s.cars?.[seat],flight=p.room?.flight
 const point=flight?.manual&&flight.tick?flight:p.room||car||p
 const held=s.props?.find(o=>o.owner==='p'+i&&!o.kind)
 const room=p.room?.plot??null
 const vehicle=vehicleSample(s,i)
 return {
  i,tick:s.streetTick,harvest:p.harvest,pin:p.walkTarget,account:p.account,seq:p.visitSeq||0,hit:s.field?.hitId||0,x:point.x??p.x,y:point.y||0,z:point.z??p.z,
  air:!!p.air,vy:p.vy||0,fall:!!p.fall,traverse:p.traverse?.kind||'',
  room,floor:p.room?.floor||0,ride:vehicle.ride,seat,vehicle,
  activities:activitySample(s,i),work:workSample(s,i),buildings:buildingSample(s,i),
  crate:s.crate?.holder===i,prop:held?.id??null,
  guides:(s.bots?.[0]?.leader===i?1:0)|(s.bots?.[1]?.leader===i?2:0),
  finish:!s.lab&&p.step===6
 }
}
export function localFeedback(emit,clear){
 let previous,last=0,fallSpeed=0,airPeak=-Infinity,lastHit=-Infinity
 function reset(){
  previous=null;last=0;fallSpeed=0;airPeak=-Infinity;lastHit=-Infinity;clear()
 }
 function observe(s,i,now){
  if(!s.players?.[i]){reset();return}
  const a=previous,b=sample(s,i),gap=now-last
  if(a&&gap<0)return
  previous=b;last=now
  if(!a||a.i!==i||a.account!==b.account||gap>1100){
   fallSpeed=0;airPeak=-Infinity;clear();return
  }
  const cue=(name,label='',strength=1,at=b)=>{
   const data={label,strength,x:at.x,y:at.y,z:at.z}
   if(s.freeLand&&name==='follow')data.joined=[0,1].filter(j=>b.guides&~a.guides&1<<j)
   if(s.freeLand&&name==='recruit')data.joined=b.activities.members.filter(id=>!a.activities.members.includes(id)).slice(0,5)
   emit(name,data)
  }
  const cut=a.seq!==b.seq||a.room!==b.room||a.floor!==b.floor||a.ride!==b.ride||a.seat!==b.seat
  const displaced=Math.hypot(b.x-a.x,b.z-a.z)>3+gap*.05
  if(cut||displaced){clear();fallSpeed=0;airPeak=-Infinity}
  activityCues(a,b,cue,now,cut||displaced)
  vehicleCues(a.vehicle,b.vehicle,cue,now,gap)
  buildingCues(a.buildings,b.buildings,cue,now,gap)
  workCues(a.work,b.work,cue,now,gap)
  if(!cut&&!displaced){
   trailCues(s,s.players[i],a,b,now,gap,emit)
   // A completed swing can remove the job in the very same snapshot.
   // The worker's receipt survives termination, cancellation and coalescing.
   if(a.harvest&&gap<350){
    const strike=s.camp?.cuts?.[a.harvest.id]
    if(strike?.at>a.tick&&strike.at<=b.tick&&b.tick-strike.at<12){
     const event={wood:'harvestWood',stone:'harvestStone',iron:'harvestIron'}[a.harvest.kind]
     if(event)cue(event,'',strike.until?.74:.48)
    }
   }
   // Group simultaneous contacts into one beat. Ignore old hit reactions,
   // distant crowds and a player fall already covered by the impact cue.
   if(b.hit>a.hit&&b.room==null&&!b.ride&&!b.fall&&gap<350){
    let best,weight=0
    for(const o of [s.players[i],...s.bots,...(s.people||[])]){
     const hit=o?.hit
     if(!hit||hit.id<=a.hit||hit.phase>.84)continue
     const d=Math.hypot(o.x-b.x,o.z-b.z)
     if(d>16||now-lastHit<120&&!hit.ko)continue
     const score=(hit.ko?200:hit.power+3)/(1+d*.16)
     if(score<=weight)continue
     best=o;weight=score
    }
    if(best){
     const h=best.hit
     lastHit=now
     emit(h.ko?'brawlDown':h.blocked?'brawlBlock':'brawlHit',{
      hit:h,strength:h.ko?1:Math.min(.92,.48+h.power*.016),
      x:best.x-h.dx*.32,z:best.z-h.dz*.32,y:(best.y??(best.fall?.points[0][1]??.68)-.68)+(h.move==='kick'?.97:1.35)
     })
    }
   }
   if(!a.fall&&b.fall)cue('impact','',.85)
   if(!a.fall&&!b.fall&&!b.ride&&b.room==null){
    if(!a.traverse&&b.traverse)cue(b.traverse==='vault'?'vault':'climb')
    if(!a.traverse&&!b.traverse){
     if(!a.air&&b.air&&b.vy>0)cue('jump','',1,a)
     // Slow draws can skip the last descending frame before contact.
     if(a.air&&!b.air){
      const drop=Math.max(0,airPeak-b.y)
      if(fallSpeed>=2.6||drop>=.4)cue('land','',Math.min(1,Math.max(fallSpeed,Math.sqrt(38*drop))/6.1))
     }
    }
    if(b.crate!==a.crate)cue(b.crate?'grab':'place')
    if(a.prop!==b.prop){
     if(b.prop!=null)cue('grab')
     else if(a.prop!=null){
      const o=s.props?.find(o=>o.id===a.prop)
      if(o?.owner?.startsWith('n')&&o.leader===i)cue('handoff','Passed')
      else if(o&&!o.owner)cue(o.spin>0?'throw':'place')
     }
    }
   }
   const joined=b.guides&~a.guides
   if(joined)cue('follow',joined===3?'Pip + Bolt':joined===1?'Pip':'Bolt')
   if(!a.finish&&b.finish)cue('finish','Course complete')
  }
  const airborne=b.air&&!b.traverse&&!b.fall&&!b.ride&&b.room==null
  fallSpeed=airborne?Math.max(fallSpeed,-b.vy):0
  airPeak=airborne?Math.max(airPeak,b.y):-Infinity
 }
 return {observe,reset}
}
