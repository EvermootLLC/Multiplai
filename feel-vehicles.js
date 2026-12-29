import {specs} from './catalog.js'
import {lines,stops} from './network.js?v=atlas1'

// The plan generator consumes these timings. Movement cues stay shorter than messages.
export const vehicleRecipes={
 vehicleReady:['Motorworks delivery',640,23],
 rideCall:['Driver dispatched',620,16],
 rideReady:['Driver waiting',700,24],
 convoy:['Convoy joined',630,20],
 driveStart:['Drive away',220,18],
 topSpeed:['Beyond cruise speed',360,30],
 brake:['Hard braking',230,20],
 vehicleLand:['Suspension contact',290,28,18],
 rollover:['Vehicle overturned',430,28,18],
 recovery:['Back on wheels',530,25],
 waypoint:['GPS destination',500,15],
 waypointEdit:['Route updated',450,14],
 routeStop:['Stop reached',680,19],
 routeResume:['Next leg',510,15],
 routeArrive:['Destination reached',760,30],
 transitPlan:['Transit itinerary',550,15],
 transfer:['Change services',650,19],
 stopRequest:['Next stop requested',450,15],
 airCall:['Helicopter dispatched',680,19],
 airReady:['Helicopter waiting',710,25],
 takeoff:['Lift off',390,25],
 approachPad:['Landing assist',530,16],
 touchdown:['Touchdown',480,27,12],
 passengers:['Passenger aboard',490,17],
 disembark:['Passengers dropped off',530,18]
}
const pilots=['Pip','Bolt']
const models={Comet:.71,Outpost:.8,Rivet:.86,Parcel:.81,Anvil:1,Howler:.94}
const modelName=c=>c?.shuttle?'Parcel shuttle':c?.model
function routeKey(pin){
 if(!pin)return ''
 // Up to eight points. Exclude the worker’s constantly replanned path.
 let key=pin.x+','+pin.z
 if(pin.next)for(const point of pin.next)key+='|'+point.x+','+point.z
 return key
}

export function vehicleSample(s,i){
 const p=s.players[i],cars=s.cars,seat=p.car>=0?p.car:p.ride>=0?p.ride:-1
 const c=cars?.[seat],j=p.transit,leg=j?.legs?.[0],pin=p.gps
 // Airport dispatch and Motorworks belong to the single-player sandbox.
 const solo=s.lab&&i===0&&s.players.length===1
 const taxi=solo?s.airTaxi:null,last=solo?cars?.at(-1):null
 const guide=s.bots?.findIndex(b=>b?.owner===i&&b.job)??-1
 const job=s.bots?.[guide]?.job
 // Scheduled and manual flights can be cancelled while walking to the pad.
 const f=p.room?.flight?.tick>0?p.room.flight:null
 const flight=f?(f.huey?'Huey':f.manual?'Finch':'Air rescue'):p.onFinch?(taxi?.wing?'Twin Finch':'Air taxi'):''
 const line=j?.aboard?lines[leg?.line]?.name:null
 const ride=flight||line||modelName(c)||''
 return {
  seat,ride,flight,seq:p.visitSeq||0,x:p.x,z:p.z,
  guide,waiting:!!job?.waiting,gpsDriver:!!job?.gps,convoy:p.convoy?.car,
  count:cars?.length||0,spawn:last&&last.driver===-1&&last.traffic==null&&last.reserved==null?last.model:null,
  speed:Math.abs(c?.v||0),mass:models[c?.model]??.8,
  fast:c?.v>(specs[c?.model]?.limit??Infinity)+.5,brake:!!c?.brake,drift:!!(c?.drift&&Math.abs(c.v)>3),
  damage:c?.damage||0,tipped:!!c?.tipped,air:!!c?.airborne,vy:c?.velocity?.[1]??c?.vy??0,
  route:routeKey(pin),done:pin?.done||0,total:pin?1+(pin.next?.length||0):0,
  hold:!!pin?.hold,px:pin?.x,pz:pin?.z,away:!!pin?.away,marker:!!p.marker,
  transit:!!j,line,first:leg?.line,stop:leg?.end,requested:!!j?.exit,
  dispatch:taxi?.stage,pilot:taxi?.bot,wing:!!taxi?.wing,airGPS:!!taxi?.dest?.gps,
  inFlightLeg:!!(f&&!f.manual||p.onFinch&&taxi?.stage==='ride'),
  flying:f?(f.manual?!f.landed:f.tick>26):!!(p.onFinch&&taxi?.stage==='ride'&&taxi.t>12),
  assist:!!f?.assist,riders:f?.passengers?.length||0
 }
}

export function vehicleCues(a,b,cue,now,gap){
 if(!a||gap<0||gap>1100)return
 const same=a.seat===b.seat&&a.ride===b.ride
 if(!same){
  if(b.ride)cue('board',b.ride,b.seat>=0?b.mass:1)
  else if(a.line&&b.transit)cue('transfer',lines[b.first]?.name||'Transfer')
  else if(a.line)cue('exit',a.requested?'Platform':stops[a.stop]?.code||'Platform')
  else if(a.flying)cue('touchdown','Touchdown')
  else if(a.ride)cue('exit','On foot')
 }
 if(!a.transit&&b.transit&&!b.line)cue('transitPlan',lines[b.first]?.name||'Station')
 if(!a.requested&&b.requested)cue('stopRequest','Next stop')
 if(b.guide>=0&&b.waiting&&!a.waiting)cue('rideReady',pilots[b.guide]+' is here')
 else if(b.guide>=0&&a.guide!==b.guide)cue('rideCall',pilots[b.guide]+' on the way')
 else if(b.spawn&&b.count===a.count+1&&!b.ride)cue('vehicleReady',b.spawn+' ready',models[b.spawn]??.8)
 if(b.convoy!=null&&a.convoy!==b.convoy)cue('convoy','Convoy')
 if((b.dispatch==='dispatch'||b.dispatch==='pickup')&&(!a.dispatch||a.dispatch==='idle'||a.dispatch==='return'))
  cue('airCall',b.wing?'Two helicopters':pilots[b.pilot]+' dispatched')
 if(b.dispatch==='waiting'&&a.dispatch!=='waiting')cue('airReady',b.wing?'Both pilots landed':'Ready to board')
 if(b.flight&&same){
  // A diverted leg starts its timer again while still airborne.
  if(a.flying&&b.inFlightLeg)b.flying=true
  if(b.flying&&!a.flying)cue('takeoff','Lift off')
  if(!b.flying&&a.flying)cue('touchdown','Touchdown')
  if(b.assist&&!a.assist)cue('approachPad','Landing assist')
  if(b.riders>a.riders)cue('passengers',b.riders+' aboard')
  if(b.riders<a.riders)cue('disembark','Dropped off')
 }
 if(b.route){
  if(!a.route)cue('waypoint',b.total>1?b.total+' stops':'GPS set')
  else if(b.hold&&!a.hold)cue('routeStop','Stop '+(b.done+1))
  else if(b.done>a.done)cue(a.hold?'routeResume':'routeStop',a.hold?'Next stop':'Stop '+b.done)
  else if(a.route!==b.route)cue('waypointEdit','GPS updated')
 }else if(a.route&&!a.hold&&!b.marker){
  // Clearing a pin, cancelling a pickup and fast travel also remove GPS.
  const nearby=Math.hypot(a.px-b.x,a.pz-b.z)
  const reached=a.seq===b.seq&&((a.away&&!a.gpsDriver&&nearby<2)||(a.gpsDriver&&a.seat>=0&&nearby<7))
  if(reached||a.airGPS&&a.flying&&b.dispatch==='return')cue('routeArrive','Arrived')
 }
 if(!same||b.seat<0||a.seq!==b.seq||Math.hypot(b.x-a.x,b.z-a.z)>3+gap*.05)return
 // These cooldowns live on our scalar copies only. New players, resets and
 // seat changes automatically get fresh gates, even in a shared room.
 b.impactAt=a.impactAt??-Infinity
 b.motionAt=a.motionAt??-Infinity
 b.lastMotion=a.lastMotion
 b.fall=b.air?Math.max(a.fall||0,-b.vy):0
 if(a.tipped!==b.tipped){
  cue(b.tipped?'rollover':'recovery',b.tipped?'Overturned':'Upright',b.mass)
  b.impactAt=now
 }else if(b.damage>a.damage&&now-b.impactAt>330){
  cue('impact','',Math.min(1,.35+(b.damage-a.damage)/18));b.impactAt=now
 }else if(a.air&&!b.air&&!b.tipped&&a.fall>2&&now-b.impactAt>330){
  cue('vehicleLand','',Math.min(1,b.mass*a.fall/5));b.impactAt=now
 }
 if(b.tipped||b.air)return
 function motion(name,strength){
  if(name===b.lastMotion&&now-b.motionAt<650)return
  cue(name,'',strength)
  b.lastMotion=name;b.motionAt=now
 }
 if(b.drift&&!a.drift)motion('drift',Math.min(1,b.speed/10))
 else if(b.brake&&!a.brake&&a.speed>6)motion('brake',Math.min(1,a.speed/16))
 else if(b.fast&&!a.fast)motion('topSpeed',b.mass)
 else if(!b.drift&&!b.brake&&a.speed<2.5&&b.speed>=2.5)motion('driveStart',b.mass)
}
