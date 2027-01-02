import {citizen} from './character-names.js?v=roster1'
import {terrain} from './terrain.js?v=high1'
// Finch is simulated by the solo worker. Controls are axes and requests only.
// The exterior model faces +Z. Altitudes are measured at the skids.
import {limitX,limitZ,parcel} from './land.js?v=plots1'
import {clear,resetMotion} from './traversal.js?v=ops10'
import {walkPath,walkStep} from './bakehouse.js?v=squadflight1'
import {roofPad,level} from './floors.js?v=ops11'
import {hospitalWing} from './architecture.js?v=town1'
import {townWalkers as walkers} from './people.js?v=ops11'
import {navigate,forget} from './navigation.js?v=ops10'
import {plazaPad,hospital} from './air-shuttle.js?v=ops11'
import {gunStep} from './huey.js?v=ops11'

const step=1/60,cap=(v,max)=>Math.min(max,Math.max(-max,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const advance=(v,goal,rate)=>v+cap(goal-v,rate*step)
const speed=h=>Math.hypot(h.vx,h.vz)
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const openPerson=o=>o&&!o.hidden&&!o.resident?.inside&&o.resident?.phase!=='home'&&!(o.ride>=0)&&!o.onFinch&&!o.room
export const riderAvailable=o=>openPerson(o)&&!o.fall&&!o.building&&!o.air&&!o.traverse&&!o.grip&&!o.resident?.shiftPay&&(!o.resident||['heading home','to market','shopping','moving in'].includes(o.resident.phase))
const near=(s,h)=>s.people.filter(o=>riderAvailable(o)&&dist(o,h)<15).sort((a,b)=>dist(a,h)-dist(b,h))
import {approach,transform} from './subdivision.js?v=ops11'
export function pads(s,layout){
 return [{...plazaPad,lot:-1,name:'Plaza'},...s.sites.filter(hospital).map(t=>({
  ...roofPad(t,layout),lot:t.lot,name:'Hospital '+parcel(t.lot).code
 }))]
}
// A parked airframe is solid for pedestrians, cars and placement tests.
export function parkedHull(h){
 const sin=Math.sin(h.yaw),cos=Math.cos(h.yaw)
 const pieces=[]
 for(const [d,r,top] of [[-3.65,.5,2.38],[-2.63,.52,2.1],[-1.04,.98,2.65],[.06,1,2.96],[1.09,.95,2.65]]){
  pieces.push(['shuttle',h.x+sin*d,h.z+cos*d,r*2,r*2,top+(h.y||0)])
 }
 return pieces
}
export function danger(s,plan,h,layout,taxi=false){
 if(h.shape&&s.airFloor)return s.airFloor(h,plan.blocks,s.cars)
 const base=terrain(h.x,h.z)
 let top=base,reason=base?'Hillside':''
 const roof=(x,z,w,d,y,why,r=3.61)=>{
  if(y>top&&Math.hypot(Math.max(0,Math.abs(h.x-x)-w/2),Math.max(0,Math.abs(h.z-z)-d/2))<r){
   top=y;reason=why
  }
 }
 for(const [kind,x,z,w,d,y] of plan.blocks){
  if(kind==='estate'||kind==='rail'||taxi&&kind==='airTaxi')continue
  roof(x,z,w,d,kind==='counter'?(x===10?8.5:4.8):y||3,'Obstacle')
 }
 for(const site of s.sites||[]){
  const {x,z,w,d,h:height,kind}=(site.placement||layout(site)).exterior
  const levelY=site.placement?terrain(x,z):0
  if(!site.ready||kind!=='hospital'){
   roof(x,z,w,d,levelY+height+.5,'Building',4.72)
   continue
  }
  // The west terrace lies below the wards and alongside the lift tower.
  const e=layout(site).exterior,street=e.z-e.d/2,wing=hospitalWing(e.w,e.d)
  function section(z,w,d,h,label){
   const p=site.placement,at=p?transform(p,{x:e.x,z}):{x,z}
   roof(at.x,at.z,p?.turn%2?d:w,p?.turn%2?w:d,levelY+h,label)
  }
  roof(x,z,w,d,levelY+11.3,'Hospital roof')
  section(street+wing.center,wing.w,wing.d,17.95,'Ward')
  section(street+4.8,9.36,10.2,24.1,'Tower')
 }
 if(s.training)roof(0,15,12,4.8,1.1,'Ramp')
 for(const o of s.cars)roof(o.x,o.z,2.5,4.9,(o.y||0)+2.9,'Vehicle')
 for(const o of [...s.bots,...s.people,...s.props,s.crate])if(openPerson(o)){
  roof(o.x,o.z,.6,.6,(o.y||0)+2.05,o.id!=null&&!o.kind?'Occupied':'Obstacle',2.15)
 }
 return {top,reason,base}
}
export function safeSpot(s,plan,h,n=0,reserved=[]){
 for(const r of [2.6,3.6,5,6.4])for(let i=0;i<16;i++){
  const a=h.yaw+(i+n*8)*Math.PI/8
  const x=h.x+Math.cos(a)*r,z=h.z-Math.sin(a)*r
  if(reserved.some(o=>Math.hypot(o.x-x,o.z-z)<1.05))continue
  if(!clear(s,plan,x,z,0)||parkedHull(h).some(([,u,v,w,d])=>Math.abs(u-x)<w/2+.4&&Math.abs(v-z)<d/2+.4))continue
  if([...s.people,...s.bots,...s.props,s.crate].some(o=>openPerson(o)&&Math.hypot(o.x-x,o.z-z)<1))continue
  return {x,z}
 }
}
// The sandbox starts empty. Provide real waiting walkers on the first flight
// without replacing an existing actor or exceeding the town roster.
function stand(s,plan){
 if(s.airStop)return
 s.airStop=true
 const pool=walkers()
 let left=2
 for(const [x,z] of [[-6,-23],[6,-23],[-6,-19],[6,-19],[-5,-28],[5,-28]]){
  if(!left||s.people.length>=pool.length)break
  if(!clear(s,plan,x,z,0)||[...s.bots,...s.people,...s.props].some(o=>dist(o,{x,z})<1.25))continue
  const o=pool[s.people.length]
  Object.assign(o,{x,z,a:x<0?Math.PI/2:-Math.PI/2,tester:true,labHold:true})
  s.people.push(o);left--
 }
}
// A loaner for an empty sandbox uses the same flight model and landing checks
// as a hospital aircraft. It returns to the pool when the pilot gets out.
export function startFieldFlight(s,plan,p,layout,wide=false){
 if(s.scenario==='western')return 'Use the livery or railroad.'
 if(p.visit||p.room||p.car>=0||p.ride>=0||p.air||p.traverse||p.grip||p.fall||s.crate.holder>=0||s.bots.some(b=>b.job))return 'Finish your current trip on foot first.'
 s.sites??=[]
 for(const r of [0,6,10,15])for(let j=0;j<8;j++){
  const a=p.a+j*Math.PI/4,x=p.x+r*Math.sin(a),z=p.z-r*Math.cos(a)
  if(Math.abs(x)>125||Math.abs(z)>113)continue
  const pose={x,y:terrain(x,z),z,yaw:Math.PI-p.a}
  if(wide&&[...s.bots,...s.people].some(o=>openPerson(o)&&dist(o,pose)<4.8))continue
  const check=danger(s,plan,pose,layout)
  if(check.top>check.base+.01||!safeSpot(s,plan,pose))continue
  p.room={plot:-1,floor:0,x,z,y:pose.y,vx:0,vz:0,car:-1,ride:-1,a:p.a,
   flight:{manual:true,loan:true,tick:0,...pose,vx:0,vy:0,vz:0,turn:0,landed:true,pad:null,passengers:[],waiting:[]}}
  return 'Finch ready · R to climb, C to descend. Land before exiting.'
 }
 return 'Move to open ground for a helicopter.'
}
function start(s,plan,p,layout){
 const q=p.room,site=s.sites?.find(t=>hospital(t)&&(q?t.lot+6===q.plot:t.finch&&dist(t.finch,p)<4.8||t.docked&&dist(p,plazaPad)<4.3))
 if(!site||p.visit||q?.flight||q?.trip||q&&q.floor!==3)return 'Board on the hospital helipad or beside a parked helicopter.'
 if(p.car>=0||p.ride>=0||p.grip||p.fall||p.air||p.traverse||s.crate.holder>=0||s.bots.some(o=>o.job)
   ||Object.values(s.work.economy.firms).some(o=>o.relief?.id===p.account&&o.relief.task))return 'Finish work and approach on foot with empty hands.'
 const deck=level(layout(site),3)
 const pose=q?roofPad(site,layout):site.finch||{...plazaPad,yaw:site.parkYaw}
 const route=q?walkPath(deck.interior,q,deck.board):[]
 if(!route)return 'Move closer to the west terrace.'
 const room=p.room??={plot:site.lot+6,floor:3,...deck.board,y:0,vx:0,vz:0,car:-1,ride:-1,a:0}
 room.route=q?[...route,deck.board]:[]
 room.flight={manual:true,tick:0,x:pose.x,y:pose.y,z:pose.z,yaw:pose.yaw??(q?Math.atan2(plazaPad.x-pose.x,plazaPad.z-pose.z):0),
  vx:0,vy:0,vz:0,turn:0,landed:true,pad:q?site.lot:site.docked?-1:null,passengers:[],waiting:[]}
 plan.interior=deck.interior
 if(!q){delete site.docked;delete site.finch}
 return 'Finch · R to climb, C to descend or use the flight controls.'
}
function unload(s,plan,h,layout){
 if(!h.passengers.length)return 'No passengers aboard.'
 const atHospital=h.pad!=null&&h.pad>=0
 const dest=atHospital?{...(s.sites.find(t=>t.lot===h.pad).placement||layout(s.sites.find(t=>t.lot===h.pad))).door,yaw:0}:h
 let count=0
 for(const id of [...h.passengers]){
  const o=s.people[id],spot=safeSpot(s,plan,dest,count)
  if(!spot)continue
  Object.assign(o,spot,{a:h.yaw,walking:false,grace:1.3,vx:0,vz:0})
  delete o.onFinch;resetMotion(o);forget(o)
  h.passengers.splice(h.passengers.indexOf(id),1);count++
 }
 return count?count+' dropped off'+(atHospital?' at Admissions.':'.'):'No safe space to unload.'
}
function leave(s,plan,p,h,layout){
 const occupied=h.passengers.length
 if(occupied){
  unload(s,plan,h,layout)
  if(h.passengers.length)return 'No safe space. Move to open ground.'
 }
 const q=p.room
 if(h.pad!=null&&h.pad>=0){
  const l=layout(s.sites.find(t=>t.lot===h.pad)),deck=level(l,3)
  Object.assign(q,deck.board,{plot:h.pad+6,floor:3,y:0,vx:0,vz:0,walking:false,a:Math.PI})
  delete q.flight;delete q.route;plan.interior=deck.interior
  Object.assign(p,approach(s.sites.find(t=>t.lot===h.pad).placement?.door||l.door))
 }else{
  const spot=safeSpot(s,plan,h)
  if(!spot)return 'No space to exit. Move the helicopter.'
  const site=s.sites.find(t=>t.lot+6===q.plot)
  if(site&&h.pad===-1){site.docked=true;site.parkYaw=h.yaw}
  else if(site)site.finch={x:h.x,y:h.y,z:h.z,yaw:h.yaw}
  delete p.room;delete plan.interior
  Object.assign(p,spot,{a:Math.PI-h.yaw,vx:0,vz:0});resetMotion(p)
 }
 p.visitSeq=(p.visitSeq||0)+1
 return occupied?'Pilot off duty · Passengers disembarked.':'Pilot off duty.'
}
export function pilotRequest(s,plan,p,m,layout){
 if(s.scenario==='western')return 'Use the livery or railroad.'
 if(m.op==='pilot')return start(s,plan,p,layout)
 const h=p.room?.flight
 if(!h?.manual||!h.tick)return 'Take the controls first.'
 if(m.op==='land'&&!h.landed){
  if(h.huey)h.huey.gunner=false
  if(h.assist){delete h.assist;return 'Holding altitude.'}
  const pad=pads(s,layout).find(o=>dist(o,h)<10&&h.y>=o.y-.1)
  h.assist=pad||{x:h.x,z:h.z}
  return pad?'Lining up · '+pad.name:'Landing here · steer to cancel'
 }
 if(!h.landed)return 'Land before opening the doors.'
 if(h.waiting.length){
  if(m.op!=='pickup')return 'Wait for boarding or cancel pickup.'
  for(const id of h.waiting)delete s.people[id].boarding
  h.waiting=[]
  return 'Pickup cancelled.'
 }
 if(m.op==='exitPilot')return leave(s,plan,p,h,layout)
 if(h.huey?.gunner)return 'Switch to the pilot seat to manage passengers.'
 if(m.op==='unload')return unload(s,plan,h,layout)
 if(m.op!=='pickup')return 'Ready for takeoff.'
 if(h.pad!=null&&h.pad>=0)return 'Land near walkers on the ground.'
 if(h.passengers.length>=2)return 'Both passenger seats are full.'
 h.waiting=near(s,h).slice(0,2-h.passengers.length).map(o=>o.id)
 if(!h.waiting.length)return 'Land within 15 m of an available walker.'
 h.timer=720;h.holdLift=true
 for(const id of h.waiting){s.people[id].boarding=true;forget(s.people[id])}
 return 'Boarding · '+h.waiting.map(i=>citizen(i)).join(', ')
}
function boardWalkers(s,plan,h,p){
 h.timer--
 for(const id of [...h.waiting]){
  const o=s.people[id]
  const side=(o.x-h.x)*Math.cos(h.yaw)-(o.z-h.z)*Math.sin(h.yaw)>0?1:-1
  const door={x:h.x+1.58*side*Math.cos(h.yaw),z:h.z-1.58*side*Math.sin(h.yaw)}
  const valid=h.timer>0&&riderAvailable(o)
  if(valid&&dist(o,door)>.66){navigate(s,plan,o,door,3.9,step);continue}
  delete o.boarding;h.waiting.splice(h.waiting.indexOf(id),1)
  if(!valid){p.notice=citizen(id)+' could not reach the door.';continue}
  h.passengers.push(id)
  Object.assign(o,{onFinch:true,walking:false,vx:0,vz:0})
  forget(o)
  p.notice=citizen(id)+' aboard · '+h.passengers.length+'/2 seats'
 }
}
export function pilotStep(s,plan,p,input,layout){
 const q=p.room,h=q.flight
 if(q.route?.length){
  if(Math.hypot(input.f,input.r)>.12||!walkStep(plan.interior,q,step)){
   delete q.flight;delete q.route;p.notice='Boarding cancelled.'
  }
  return
 }
 if(!h.tick&&!h.loan){
  for(const t of s.sites){delete t.finch;delete t.docked;delete t.parkYaw}
  stand(s,plan)
 }
 h.tick++
 const sites=pads(s,layout)
 let lift=input.lift||0,side=input.side||0,forward=input.f||0,turn=input.r||0
 const hover=h.huey?.gunner
 if(hover)lift=forward=turn=side=0
 if(h.holdLift&&lift<=0)delete h.holdLift
 if(h.waiting.length){boardWalkers(s,plan,h,p);h.holdLift=lift>0}
 if(h.holdLift)lift=0
 if(h.landed&&lift>0&&!input.brake)h.landed=false
 if(input.brake){lift=forward=turn=side=0}
 if(lift||turn||forward||side||input.brake)delete h.assist
 const assist=h.assist
 const a=h.yaw
 const targetSpeed=input.boost?31:19
 const load=1-h.passengers.length*.055
 if(!h.landed){
  h.turn=advance(h.turn,-turn*1.86,6.7)
  h.yaw=angle(a+h.turn*step)
  const sin=Math.sin(h.yaw),cos=Math.cos(h.yaw)
  let dx=targetSpeed*forward*sin-side*10*cos,dz=targetSpeed*forward*cos+side*10*sin
  if(assist){dx=cap((assist.x-h.x)*2,5);dz=cap((assist.z-h.z)*2,5)}
  const dv=Math.hypot(dx-h.vx,dz-h.vz)
  const mix=Math.min(1,step*(input.brake||hover?39:forward||side?16:23)*load/Math.max(.001,dv))
  h.vx+=(dx-h.vx)*mix;h.vz+=(dz-h.vz)*mix
  // Resolve each horizontal axis separately to slide along a wall. Nothing
  // below a roof can tunnel through its edge, including on a slow frame.
  h.warning=''
  for(const [k,limit] of [['x',limitX(plan)-4.4],['z',limitZ(plan)-4.4]]){
   const next=h[k]+h['v'+k]*step
   if(next===h[k])continue
   const obstacle=danger(s,plan,{...h,[k]:next},layout)
   if(Math.abs(next)>limit||h.y<obstacle.top-.001){
    h.warning=Math.abs(next)>limit?'Town boundary':obstacle.reason+' · climb'
    h['v'+k]=0
   }else h[k]=next
  }
  const under=danger(s,plan,h,layout),pad=sites.find(o=>dist(o,h)<1.78)
  const floor=pad?.y??under.top
  const blocked=under.top>floor+.01||(!pad&&under.top>under.base)
  if(assist){
   if(blocked&&dist(h,assist)<.25||h.warning){delete h.assist;p.notice='Landing obstructed. Choose a clear spot.'}
   else lift=dist(h,assist)<.35&&speed(h)<1?-1:0
  }
  const canLand=!blocked&&speed(h)<2.4
  const gap=h.y-Math.max(floor,under.top)
  const wanted=lift<0?-Math.min(9,Math.max(1.05,gap*1.65)):lift*9.6*load
  h.vy=advance(h.vy,wanted,22)
  h.y=Math.min(65,h.y+h.vy*step)
  if(h.y===65){h.vy=Math.min(h.vy,0);h.warning='Altitude limit'}
  const bottom=Math.max(floor,under.top)+(canLand?0:.78)
  if(h.y<=bottom){
   const touchdown=canLand&&lift<=0&&(lift<0||h.vy<=0)
   h.y=bottom;h.vy=Math.max(0,h.vy)
   if(touchdown){
    if(pad){h.x=pad.x;h.z=pad.z}
    Object.assign(h,{pad:pad?.lot??null,landed:true,turn:0,vx:0,vy:0,vz:0,warning:''})
    delete h.assist
    p.notice='Landed · '+(pad?.name||'Open ground')
   }else if(!canLand)h.warning=blocked?under.reason+' · move clear':'Slow down'
  }
  h.clearance=Math.max(0,h.y-Math.max(under.top,floor))
  h.safe=canLand
  if(!h.landed)h.pad=null
 }
 for(const id of h.passengers)Object.assign(s.people[id],{x:h.x,z:h.z,y:h.y+.7})
 h.nearby=near(s,h).length
 gunStep(s,plan,h,input,step)
}
