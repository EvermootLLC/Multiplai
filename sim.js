import {closestEntry,vehicleAccess,boardSeat,takeWheel,nextTruck,canBoard} from './vehicle-access.js?v=ops11'
import {limitX,limitZ} from './land.js?v=plots1'
import {moveInside} from './evermoot.js?v=ops12'
import {walkStep} from './bakehouse.js?v=squadflight1'
import {car,drive,integrate,recover} from './physics.js?v=ops11'
import {helpBuild} from './companions.js?v=ops12'
import {guideStep} from './guides.js?v=ops12'
import {transitStep} from './transit.js?v=ops11'
import {populate,trafficStep} from './traffic.js?v=ops11'
import {walkers,walk,beforeCars,impacts} from './people.js?v=ops12'
import {onFoot,resetMotion} from './traversal.js?v=ops10'
import {walkInput} from './walk-to.js?v=ops11'
import {remember,forget} from './navigation.js?v=ops10'
import {endConvoy,enlist,squadStep,syncRiders,unload} from './squad.js?v=ops12'
import {workStep,leaveProject} from './workshop.js?v=ops11'
import {fieldStep} from './field.js?v=ops12'
export const player=(x=10,z=1)=>({x,z,a:0,car:-1,ride:-1,vx:0,vz:0,step:0,guide:-1,marker:null})
export function initial(){
 const world={work:null,people:walkers(),players:[player()],bots:[{x:8,z:-2,a:0},{x:12,z:-2,a:0}],
  cars:[car('Comet',26,-15,-Math.PI/2),car('Outpost',26,-9,0),car('Rivet',31,-9,0),
   car('Parcel',-23,20.5,0),car('Anvil',-29,9,0),car('Howler',-24,9,0)],
  crate:{x:9,z:-10,holder:-1}}
 populate(world)
 return world
}
export function release(s,i,plan){
 const p=s.players[i]
 if(!p)return
 leaveProject(s,i)
 endConvoy(s,i)
 if(plan)unload(s,plan,i)
 if(p.freeSeat&&s.cars[p.ride]?.reserved===-8)s.cars[p.ride].reserved=null
 delete p.seat;delete p.freeSeat;delete p.leaveTruck;delete p.leaveTraffic;delete p.awaitTruck
 if(p.car>=0)Object.assign(s.cars[p.car],{driver:-1,v:0,stopping:false})
 if(s.crate.holder===i)s.crate.holder=-1
 for(const o of s.people)if(o.leader===i){o.leader=null;forget(o)}
 for(const b of s.bots)if(b.owner===i){
  forget(b)
  if(b.job){const c=s.cars[b.job.car];Object.assign(c,{driver:-1,reserved:null,board:null,v:0})}
  Object.assign(b,{leader:null,owner:null,goal:null,job:null,patrol:false})
 }
 s.players[i]=null
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function advance(s,plan,inputs,dt,beforeMove){
 s.players.forEach((p,i)=>{if(p&&!(s.conquest&&(p.armorUnit||p.train))){beforeMove?.(i);move(s,plan,i,inputs[i],dt)}})
 s.players.forEach((p,i)=>{if(p)squadStep(s,plan,i,dt)})
 if(s.freeLand)fieldStep(s,plan,dt)
 workStep(s,plan,dt)
 walk(s,plan,dt)
 s.bots.forEach((b,n)=>{if(!helpBuild(s,plan,b,n,dt)&&!b.taxi&&!b.building&&!b.fall&&b.leader==null&&!(b.ride>=0))guideStep(s,plan,b,n,dt)})
 for(const c of s.cars)if(c.npc){if(c.reserved===-8&&s.players[0]?.leaveTraffic)drive(c,{f:0,r:0,brake:true},dt);else trafficStep(s,plan,c,dt)}
 const before=beforeCars(s)
 integrate(s.cars,plan.blocks,dt)
 syncRiders(s,plan)
 if(s.conquest&&s.battleCars)impacts({...s,cars:s.battleCars,players:s.players.map(a=>a.armorUnit||a.train?null:a),people:s.people.filter(a=>!a.armorUnit&&!a.train)},plan,s.battleBefore,dt)
 else impacts(s,plan,before,dt)
 for(const p of s.players)if(p&&p.ride>=0){
  const c=s.cars[p.ride]
  p.x=c.x;p.z=c.z;p.a=c.a;resetMotion(p)
 }
 for(const p of s.players)if(p&&p.car>=0){
  const c=s.cars[p.car]
  p.x=c.x;p.z=c.z;p.a=c.a;resetMotion(p)
  if(p.step===5&&Math.abs(c.x-plan.finish[0])<1&&Math.abs(c.z-plan.finish[1])<3.5)p.step=6
 }
}
export function tick(s,plan,i,input,dt){advance(s,plan,{[i]:input},dt)}
// Test the doors first, then the ends and corners. Sweep the short path
// from the seat so a clear endpoint behind a wall is never an exit.
function exitPoint(s,p,c,valid){
 const cos=Math.cos(c.a),sin=Math.sin(c.a)
 const others=[...s.players,...s.people,...s.bots].filter(o=>o&&o!==p&&!o.room&&!o.onFinch&&!o.onTransit&&!(o.ride>=0)&&!(o.car>=0)&&!o.resident?.inside)
 for(const [side,end] of [[2.2,0],[-2.2,0],[0,3],[0,-3],[1.7,2.5],[-1.7,2.5],[1.7,-2.5],[-1.7,-2.5]]){
  const dx=side*cos-end*sin,dz=side*sin+end*cos
  const x=c.x+dx,z=c.z+dz
  if(others.some(o=>Math.hypot(x-o.x,z-o.z)<.85))continue
  let clear=true
  for(let k=1;k<=12;k++)if(!valid(c.x+dx*k/12,c.z+dz*k/12,.32,p.freeSeat?p.ride:p.car)){clear=false;break}
  if(clear)return {x,z}
 }
}
function move(s,plan,i,input,dt){
 const p=s.players[i],{cars,bots,crate}=s
 if(p.transit){
  if(p.fall){delete p.transit;return}
  if(p.transit.manual&&p.transit.aboard&&!p.transit.exit){
   const j=p.transit,id=j.legs[0].line+'-'+j.unit,clock=p.serviceOffsets??={}
   const target=input.brake?0:Math.max(0,input.f)
   j.speed=(j.speed||0)+Math.max(-.06,Math.min(.035,target-(j.speed||0)))
   clock[id]=(clock[id]||0)+j.speed-1
  }
  transitStep(s,plan,p,dt);input.action='';return
 }
 if(p.onFinch){input.action='';return}
 if(p.room){
  if(moveInside(s,plan,p,input)){input.action='';return}
  if(Math.hypot(input.f,input.r)>.12)delete p.room.route
  if(!walkStep(plan.interior,p.room,dt))onFoot({cars:[]},plan.interior,p.room,input,'',false,dt)
  input.action=''
  return
 }
 const motion=input.action
 const valid=(x,z,rad,ignore=-1)=>Math.abs(x)<limitX(plan)-rad&&Math.abs(z)<limitZ(plan)-rad&&
  !plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+rad&&Math.abs(z-bz)<d/2+rad)&&
  !cars.some((c,j)=>j!==ignore&&Math.hypot(x-c.x,z-c.z)<rad+1.47)
 const nearest=list=>list.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b)
 if(input.action==='reset'){
  release(s,i,plan);Object.assign(p,player());s.players[i]=p
  input.action='';return
 }
 if(p.car>=0||p.ride>=0||p.fall)p.vx=p.vz=0
 if(s.freeLand&&p.awaitTruck)nextTruck(s,p,input)
 if(p.freeSeat&&p.ride>=0&&(p.leaveTraffic||p.leaveTruck&&!cars[p.ride].run||input.action==='use'||input.action==='enter')){
  const c=cars[p.ride]
  if(c.q||c.spin||c.airborne||c.tipped||Math.abs(c.v)>=(c.npc?.street ? .1 : .55)){
   if(c.npc)p.leaveTraffic=true
   if(c.freighter)p.leaveTruck=true
   p.notice='Wait for a safe exit.'
  }else{
   const spot=exitPoint(s,p,c,valid)
   delete p.leaveTraffic;delete p.leaveTruck
   if(!spot)p.notice='Exit blocked. Change seats and move to open ground.'
   else{
    if(c.reserved===-8)c.reserved=null
    delete p.freeSeat;delete p.seat
    Object.assign(p,spot,{ride:-1});resetMotion(p);input.action='';return
   }
  }
 }
 if(p.ride>=0||p.fall){input.action='';return}
 if(p.car>=0)resetMotion(p)
 if((p.air||p.traverse)&&!['jump','letGo'].includes(input.action))input.action=''
 const boarding=cars.findIndex(c=>c.board===i&&distance(c,p)<3.5)
 if(input.action==='use'&&boarding>=0&&crate.holder!==i&&p.car<0){
  const c=cars[boarding],j=bots[c.reserved].job
  Object.assign(j,{waiting:false,onboard:true,elapsed:0,path:null})
  if(j.gps)p.notice='Driving to '+j.bay.label
  p.ride=boarding;c.board=null;input.action='';return
 }
 if(input.action==='guide'&&p.car<0){
  const n=input.bot===0||input.bot===1?input.bot:bots.indexOf(nearest(bots))
  const b=bots[n]
  if(distance(p,b)<8&&!b.building&&!b.fall&&!b.job&&(b.owner==null||b.owner===i)){
   enlist(b,i)
   p.guide=n;Object.assign(b,{owner:i,goal:null,patrol:false})
  }
 }
 if(p.guide>=0&&p.step===0)p.step=1
 if(input.action==='use'||input.action==='enter'){
  if(p.car>=0){
   const c=cars[p.car]
   if(c.settled){recover(c);input.action='';return}
   if(c.q||c.spin||c.airborne||Math.abs(c.v)>=2)p.notice='Stop on level ground before getting out.'
   else{
    const spot=exitPoint(s,p,c,valid)
    if(!spot)p.notice='Exit blocked. Move the vehicle to open space.'
    else{
     endConvoy(s,i);Object.assign(p,spot,{car:-1});resetMotion(p);c.driver=-1;c.v=0
    }
   }
  }else if(crate.holder===i){
   crate.holder=-1
   if(p.step===3)p.step=4
  }else if(input.action!=='enter'&&!crate.hidden&&crate.holder<0&&distance(p,crate)<2.2&&p.step!==4){
   crate.holder=i
  }else{
   if(s.freeLand){
    const entry=closestEntry(s,p)
    if(entry&&canBoard(s,p)){
     if(entry.ride)boardSeat(s,p,entry.c,vehicleAccess(s,p,entry.c).seat)
     else takeWheel(s,p,entry.c)
    }else if(input.action==='enter')p.notice='Move closer to an available vehicle with empty hands.'
   }else{
    const available=cars.filter(c=>c.driver===-1&&c.reserved==null&&(!c.q||c.settled))
    const c=available.length&&nearest(available)
    if(c&&distance(p,c)<3.4){c.driver=i;p.car=cars.indexOf(c)}
    else if(input.action==='enter')p.notice='Move closer to an available vehicle.'
   }
  }
 }
 input.action=''
 if(p.car>=0){
  const c=cars[p.car]
  drive(c,input,dt)
  if(p.step===4)p.step=5

 }else{
  if(p.step===5)p.step=4
  const wasClimbing=p.traverse,wasAir=p.air
  onFoot(s,plan,p,input.walk?walkInput(s,plan,p,input,dt):input,motion,crate.holder===i,dt)
  if((p.traverse&&!wasClimbing)||(!wasAir&&p.air&&p.vy>0))remember(s,p,i)
  if(!p.air&&!p.traverse&&p.step===1&&Math.hypot(p.x-plan.pad[0],p.z-plan.pad[1])<2)p.step=2
  if(crate.holder===i){
   if(p.step===2)p.step=3
   crate.x=p.x;crate.z=p.z
  }
 }

}
