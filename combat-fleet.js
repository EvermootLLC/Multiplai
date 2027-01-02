import {resetCrew,crewStep,staffed} from './crew.js?v=ops11'
import {hull,shapes,contact,block,airFloor} from './hulls.js?v=ops11'
import {beforeCars} from './people.js?v=ops11'
import {car,drive,integrate,recover} from './physics.js?v=ops11'
import {pilotStep} from './piloting.js?v=ops11'
import {sight,present} from './field.js?v=ops11'
import {equipSeat,trigger} from './battle-arms.js?v=ops11'
import {specs} from './catalog.js'

const dt=1/60,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const cap=(x,n=1)=>Math.max(-n,Math.min(n,x||0))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const names={
 vietnam:['Scout jeep','Jungle tank','Cobra helicopter','Armored carrier'],
 western:['Saddle horse','Gatling wagon'],
 marine:['Recon buggy','Hover tank','Valkyrie gunship','Siege APC']
}
const hp=[180,420,220,280]
const guns=[['Belt gun',55,5,17,54,142,155],['Cannon',1,20,112,86,110,125],['Air cannon',24,7,26,78,172,126],['Heavy gun',45,6,24,64,150,158]]
const models=['Outpost','BattleTank',null,'BattleAPC']
// Additional stock chassis profiles use the same tyre, suspension and rigid-body solver.
specs.BattleTank={...specs.Anvil,mass:8200,limit:11,boost:14,accel:5.8,lock:.71,base:2.8}
specs.BattleAPC={...specs.Parcel,mass:3900,limit:15,boost:19,accel:7}
function body(v){
 const {x,z,a}=v.start
 if(v.kind===2)return {x,z,a,y:0,yaw:Math.PI-a,turn:0,vx:0,vz:0,vy:0,tick:1,landed:true,waiting:[],passengers:[],loan:true}
 return car(v.mount||models[v.kind],x,z,a)
}
function circle(a,n){return {x:a.x+Math.sin(n)*3,z:a.z-Math.cos(n)*3}}
function fresh(v){
 v.c=body(v);v.c.shape=v.shape;v.damage=0;v.cool=0;v.rot=0;v.speed=0;v.turret=v.c.a;v.stall=0;v.reverse=0;v.shots=0;delete v.control
 Object.assign(v.actor,{x:v.c.x,z:v.c.z,y:0,a:v.c.a,hp:v.actor.maxHP,fall:null,down:false,onFinch:false,leader:0,vx:0,vz:0})
 v.watch=v.nextWatch=0;resetCrew(v)
 delete v.actor.tactic;delete v.actor.hit;delete v.actor.air
}
export function fleet(m,spawn,notice){
 const {battle:b,s,plan,id}=m
 const list=b.fleet=[]
 for(const [name,mag,cycle,power,range,speed,load] of (id==='western'?[['Saddle carbine',8,23,33,54,124,110],['Gatling gun',50,6,19,58,140,155]]:guns))b.arms.push({name,kit:name==='Saddle carbine'?'revolver':'smg',mode:name==='Saddle carbine'?'Semi':'Auto',mag,cycle,power,range,speed,load,spread:.007})
 for(const red of [false,true])for(let kind=0;kind<names[id].length;kind++){
  const x=[3,-9,17,-22][kind],z=red?-65:65,a=red?Math.PI:0
  const actor=spawn(x,z,names[id][kind],red)
  const v={id:list.length,kind,red,shape:hull(id,kind),name:actor.name,start:{x,z,a},actor,mount:id==='western'?(kind?'Wagon':'Horse'):null,crew:id==='western'&&!kind?[null]:[null,null],drivers:[red?'Cinder':'Rook',red?'Viper':'Echo']}
  Object.assign(actor,{armorUnit:true,maxHP:v.mount?(kind?240:115):hp[kind],unit:v.id,leader:0,enemy:red,kit:{style:m.info.style,weapon:'smg'}})
  fresh(v);list.push(v)
 }
 function free(x,z,r){
  return !plan.blocks.some(([,u,v,w,d])=>Math.abs(x-u)<w/2+r&&Math.abs(z-v)<d/2+r)
 }
 function deploy(w=m){
  const v=list[w.vehicle]
  if(!v||v.red||m.ticks||w.p.armorUnit||!v.crew.includes(null))return
  Object.assign(w.p,{x:v.c.x,z:v.c.z})
  mount(w)
  if(w.gunner&&v.crew.length>1&&!w.p.duty&&v.crew[1]==null)seat(w)
 }
 function near(w=m){
  return list.filter(v=>!v.red&&!v.actor.down&&v.crew.includes(null)&&!v.c.q&&Math.abs(v.speed)<4&&v.c.y<.45&&dist(v.c,w.p)<5.6).sort((u,v)=>dist(w.p,u.c)-dist(w.p,v.c))[0]
 }
 function board(w=m){return !w.p.armorUnit&&!!near(w)}
 function seat(w=m){
  const p=w.p,v=list[p.unit]
  if(!v||!p.armorUnit||v.crew.length===1)return
  const other=1-p.duty
  if(v.crew[other]!=null)return notice('Other seat occupied')
  v.crew[other]=v.crew[p.duty];v.crew[p.duty]=null;p.duty=other
  delete v.control
  notice(other?'Gunner':v.kind===2?'Pilot':'Driver')
 }
 function release(w,broken=false,spot){
  const p=w.p,v=list[p.unit]
  if(!v||!w.saved)return
  v.crew[p.duty]=null
  if(!p.duty)delete v.control
  const saved=w.saved
  delete w.saved;delete p.unit;delete p.duty
  Object.assign(p,{armorUnit:false,hp:saved.hp,plating:saved.plating,y:0,vx:0,vz:0},broken?{x:0,z:68}:spot||{x:0,z:68})
  equipSeat(m,w,w.role);Object.assign(w,saved.ammo)
  delete w.input.walk
 }
 function mount(w=m){
  const p=w.p
  if(m.result||p.fall||p.air||p.traverse)return
  if(p.armorUnit){
   const v=list[p.unit],c=v.c
   if(c.settled){recover(c);return notice('Recovered · Ready')}
   if(v.kind===2&&!c.landed)return notice('Land before exiting · Hold X or Down')
   if(c.q||Math.abs(v.speed)>3)return notice('Stop before exiting')
   const pt=Array.from({length:12},(_,i)=>circle(c,c.a+Math.PI/2+i*Math.PI/6)).find(q=>free(q.x,q.z,.5)&&list.every(u=>u.actor.down||!contact(shapes(u.c),[block(q.x,q.z,.78,.78,1.9)])))
   if(!pt)return notice('Move to open ground')
   release(w,false,pt);return
  }
  const v=near(w)
  if(!v)return
  const duty=v.crew.indexOf(null)
  v.crew[duty]=s.players.indexOf(p)
  w.saved={hp:p.hp??100,plating:p.plating||0,ammo:{ammo:w.ammo,reserve:w.reserve}}
  Object.assign(p,{armorUnit:true,unit:v.id,duty,plating:0})
  delete w.input.walk;delete p.barrier;w.active=0
  equipSeat(m,w,5+v.kind)
  sync(v)
  notice(v.name)
 }
 function sync(v){
  const c=v.c
  c.turret=v.turret;v.actor.bounds=shapes(c)
  Object.assign(v.actor,{x:c.x,y:c.y,z:c.z,a:v.turret})
  for(const i of v.crew)if(i!=null){
   const p=s.players[i]
   Object.assign(p,{x:c.x,y:c.y,z:c.z,hp:v.actor.hp,heading:c.a,vx:0,vz:0})
  }
 }
 function controls(w,c){
  const p=w.p,v=list[p.unit]
  if(!v){trigger(m,w,c);return}
  if(!p.duty)v.control={f:cap(c.f),r:cap(c.r),boost:!!c.boost,brake:!!c.hold,lift:c.descend?-1:c.hold?1:0}
  delete w.input.walk
  Object.assign(w.input,{f:0,r:0,action:'',hold:false})
  if(!v.c.q&&(p.duty||v.crew[1]==null)){
   const n=w.shots
   trigger(m,w,c)
   if(w.shots!==n){v.turret=p.a;v.flash=7;v.cool=18}
   if(p.duty||c.precision)v.turret=c.angle||0
  }
 }
 function auto(v){
  const c=v.c
  if(m.ticks<780&&v.crew[1]==null)return {f:0,r:0,brake:true}
  const side=v.red?-1:1
  let f=b.flags[[2,1,1,0][v.kind]]
  if(f.owner===side&&!f.hot)f=b.flags.filter(a=>a.hot||a.owner!==side).sort((a,b)=>dist(c,a)-dist(c,b))[0]||f
  const d=dist(f,c)
  let a=wrap(Math.atan2(f.x-c.x,c.z-f.z)-c.a)
  if(v.kind===2)return {lift:c.y<13?1:c.y>18?-1:0,f:c.y<6?0:Math.abs(a)<1&&d>12?.68:.12,r:cap(a*1.6)}
  if(c.settled){if(++v.stall>180){recover(c);v.stall=0}}
  if(d<5)return {f:0,r:0,brake:true}
  if(Math.abs(c.v)<.55&&!v.reverse)v.stall++;else if(!c.q)v.stall=0
  if(v.stall>60&&!c.q){v.reverse=85;v.stall=0;v.bias=a<0?1:-1}
  if(v.reverse>0){v.reverse--;return {f:-.78,r:v.bias}}
  // Sample steering arcs at bumper and look-ahead distance around cover.
  const open=t=>[3,5,7].every(r=>free(c.x+r*Math.sin(c.a+t),c.z-r*Math.cos(c.a+t),c.shape.half+.25))
  if(!open(cap(a,.55))){
   const alt=[.7,-.7,1.2,-1.2].sort((x,y)=>Math.abs(x-a)-Math.abs(y-a)).find(open)
   a=alt??(a<0?-1:1)
  }
  return {f:Math.abs(a)>.6?.32:.7,r:cap(a*1.7)}
 }
 function gun(v){
  if(v.flash>0)v.flash--
  if(v.cool>0)v.cool--
  if(!staffed(v,v.crew.length-1)||v.cool||v.crew[1]!=null||v.c.q||v.kind===2&&v.c.landed||m.ticks%6!==v.id%6)return
  const a=v.actor,origin={x:a.x,z:a.z,y:a.y+1.4}
  const targets=[...s.players,...s.bots,...s.people].filter(o=>present(o)&&!o.down&&!(o.armorUnit&&s.players.includes(o))&&!!o.enemy!==v.red&&dist(a,o)<(v.kind===1?45:34)).sort((x,y)=>dist(a,x)-dist(a,y))
  for(const t of targets){
   const end={x:t.x,z:t.z,y:(t.y||0)+1.1}
   if(!sight(s,plan,origin,end))continue
   const key=t===m.p?'player':t===s.players[1]?'wing':s.bots.includes(t)?t.name.toLowerCase():'walker '+(t.id+1)
   v.turret=Math.atan2(t.x-a.x,a.z-t.z);v.flash=6;v.shots++
   v.cool=v.mount?(v.kind?v.shots%20?10:120:43):v.kind===1?118:v.shots%12?17:132
   s.field.shots.push({from:'walker '+(a.id+1),to:key,origin,end,age:0,time:Math.max(.07,dist(a,t)/115),power:v.mount?(v.kind?11:19):v.kind===1?56:11,gun:true})
   break
  }
 }
 function tick(){
  const ground=[]
  for(const v of list){
   if(v.actor.down){if(m.ticks>=v.returns)fresh(v);else continue}
   crewStep(m,v)
   const c=v.c,leaving=v.staff.some(a=>a.phase==='exit'||a.phase==='board'||(m.ticks<115&&a.phase==='approach'))
   v.transition=leaving
   const u=leaving?{f:0,r:0,brake:true}:v.crew[0]==null?(staffed(v,0)?auto(v):{f:0,r:0,brake:true}):v.control||{f:0,r:0}
   if(v.kind===2){
    const pilot={room:{flight:c}}
    pilotStep({airFloor,sites:[],cars:list.filter(x=>x.kind!==2&&!x.actor.down).map(x=>x.c),people:[],bots:[],props:[]},plan,pilot,{...u,brake:false})
    c.a=wrap(Math.PI-c.yaw);v.speed=Math.hypot(c.vx,c.vz)
    c.pitch=-Math.min(.24,v.speed*.011);c.roll=-c.turn*.12
    v.rot+=c.landed?.06:.5
   }else{
    c.driver=v.crew[0]??(staffed(v,0)?-2:-1)
    drive(c,u,dt);ground.push(c)
   }
  }
  s.battleCars=ground;s.battleBefore=beforeCars({cars:ground})
  integrate(ground,plan.blocks,dt,list.filter(v=>v.kind===2&&!v.actor.down).map(v=>v.c))
  for(const v of list)if(!v.actor.down){
   const c=v.c
   if(v.kind!==2){
    v.speed=c.v;v.rot+=c.v*dt/.36
    if(c.damage>v.damage)v.actor.hp-=2*(c.damage-v.damage)
    v.damage=c.damage
   }
   sync(v);gun(v)
  }
 }
 function after(){
  for(const v of list){
   const a=v.actor
   if(a.down)continue
   if(a.fall||a.hp<=0){
    a.down=a.onFinch=true;a.fall=null;v.returns=m.ticks+1200
    b.tickets[+v.red]=Math.max(0,b.tickets[+v.red]-4)
    if(v.red)m.kos++
    for(const i of [...v.crew])if(i!=null)release(i?m.partner:m,true)
    notice(v.name+' destroyed · 4 tickets')
   }else sync(v)
  }
 }
 Object.assign(b,{deploy,board,mount,seat,release,drive:controls,near,vehicles:tick,after})
}
