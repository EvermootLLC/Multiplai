import {registerLivery} from './physics.js?v=ops11'
import {vehicleAccess} from './vehicle-access.js?v=ops11'
import {vehicleOrder,shareVehicle} from './vehicle-orders.js?v=ops11'
import {citizen,builderName,actorAliases,displayActors} from './character-names.js?v=roster1'
import {harvestStep} from './gather.js?v=ops11'
import {campOrder,campRequest} from './camp-orders.js?v=ops11'
import {townOrder,beforeSite,grow} from './founders.js?v=ops11'
import {startCrew,crewStep,crewCommand} from './camp-crew.js?v=ops11'
import {startCamp,campStep} from './camp.js?v=ops11'
import {issue,useWeapon} from './field.js?v=ops11'
import {captainOrder} from './team-orders.js?v=ops11'
import {startDrivers} from './street-network.js?v=ops11'
import {subdivision} from './subdivision.js?v=ops11'
import {cityEdits} from './city.js?v=ops11'
import {command,kitchenStep} from './service.js?v=roster1'
import {manageSignals} from './signals.js?v=blank1'
import {requestWalk} from './walk-to.js?v=ops11'
import {landscape,settleLand} from './highlands.js?v=high1'
import {scoped,elevation} from './terrain.js?v=high1'
import {stopRequest} from './stopover.js?v=ops11'
import {gpsRequest,gpsStep} from './gps.js?v=ops11'
import {taxiRequest,taxiStep,taxiHull} from './air-taxi.js?v=ops11'
import {rails} from './land.js?v=plots1'
import {restoreSites,siteStep,layout,station} from './evermoot.js?v=ops11'
import {blank,labAction,prepare,prepareKnown,obstacles,counters,spawn} from './sandbox.js?v=ops11'
import {seedProps,manipulate,handsStep} from './grip.js?v=ops11'
import {initializeCareers,careerAction,resume} from './careers.js?v=ops11'
import {companionRequest,observe} from './companions.js?v=ops11'
import {startCareer,updateGoals,claimGoals} from './progress.js?v=ops11'
import {register,registryStep,propertyView,transact} from './property-registry.js?v=ops11'
import {initial,player,advance,release} from './sim.js?v=ops11'
import {planner} from './amp-plan.js?v=ops11'
import {target} from './commands.js?v=ops11'
import {populate} from './traffic.js?v=ops11'
import {walkers,pose} from './people.js?v=ops11'
import {syncBuildings,plots,active} from './plots.js?v=ops11'
import {answerAccess} from './work-access.js?v=ops11'
export const version=1
const neutral=()=>({f:0,r:0,lift:0,side:0,angle:0,brake:false,boost:false,drift:false,action:'',bot:-1})
const axis=v=>Number.isFinite(v)?Math.min(1,Math.max(-1,v)):0
import {sandboxGun} from './field.js?v=ops11'
import {validMap,mapBlocks,startOutpost} from './free-map.js?v=ops2'
export function runtime(plan,send,saved=null){
 const field=plan.lab&&plan.freeLand?landscape():null
 const surface=field||!!plan.lab
 return scoped(surface,()=>start(plan,send,saved,field,surface))()
}
function start(plan,send,saved,field,surface){
 const s=saved??initial(),inputs=[],pending=[],age=[]
 const scenario=plan.lab&&plan.freeLand&&validMap(plan.scenario)
 if(scenario){
  if(saved&&saved.scenario!==scenario)throw Error('Wrong scenario save')
  s.scenario=scenario
  if(scenario==='western')registerLivery()
  plan={...plan,spawn:[0,9]}
 }
 if(plan.lab&&!saved)blank(s)
 if(plan.lab&&plan.freeLand){
  s.freeLand=true;s.relief=1
  if(saved&&!s.highlands)settleLand(field,s,true)
  else field.update(s.sites)
  s.highlands=1
  s.city??={rev:0,items:[],plots:[],blank:true}
  s.privateCars??=true
 }
 if(plan.lab&&!s.relief){
  // Lift legacy saves once, retaining offsets for jumping and carried props.
  for(const o of [...s.players,...s.people||[],...s.bots,...s.cars,...s.props||[]]){
   if(!o||o.onFinch)continue
   const rise=elevation(o.x,o.z)
   if(rise&&Number.isFinite(o.y))o.y+=rise
   if(o.fall)for(const pt of [...o.fall.points,...o.fall.prev])pt[1]+=elevation(pt[0],pt[2])
   if(o.wheels&&rise)o.previous=null
  }
  for(const site of s.sites||[])if(site.finch)site.finch.y+=elevation(site.finch.x,site.finch.z)
  for(const h of [s.airTaxi,s.airTaxi?.wing,s.players[0]?.room?.flight]){
   if(h&&Number.isFinite(h.y))h.y=Math.max(h.y,elevation(h.x,h.z))
  }
  s.relief=1
 }
 plan={...plan,blocks:plan.lab?[...rails,...(scenario?mapBlocks(scenario):[]),...(s.freeLand?[]:counters),...(s.training?obstacles:[])]:plan.blocks.filter(b=>b[0]!=='house')}
 syncBuildings(plan,s.work)
 if(plan.lab){
  restoreSites(s,plan);taxiHull(plan,s.airTaxi)
  // Old commuter saves can be mid-drive when first opened.
  for(const c of s.cars){
   const r=s.people?.[c.ownerId]?.resident
   if(r&&r.phase!=='home'&&r.byCar==null)r.byCar=true
   const t=r?.schedule
   if(t)t.model??=c.model
  }
  // Older saves allowed standing inside a kiosk. Resume on its front deck.
  if(saved&&!s.freeLand)for(const p of [...s.players,...s.bots,...s.people||[]]){
   if(!p||p.room||p.onFinch||p.car>=0||p.ride>=0)continue
   if(counters.some(([,x,z,w,d])=>Math.abs(p.x-x)<w/2+.34&&Math.abs(p.z-z)<d/2+.34))p.z=-8.65
  }
 }
 const orders=planner(s,plan,(i,text)=>local&&s.freeLand&&prepareKnown(s,plan,i,text))
 s.props??=seedProps()
 if(!saved)s.players=[]
 else {
  s.people??=walkers();if(!plan.lab)populate(s)
  // Upgrade only towns that already opted into traffic. Keep occupied car
  // indices and active driving state intact when adding the return lane.
  if(plan.lab&&s.cars.some(c=>c.npc&&c.npc.direction==null))scoped(surface,populate)(s)
  s.players.forEach((p,i)=>{if(p?.guide>=0&&s.bots[p.guide].owner===i&&!s.bots[p.guide].building)s.bots[p.guide].leader=i})
 }
 let nextAccount=0
 for(const o of s.people)o.name=citizen(o.id)
 s.bots.forEach((b,i)=>b.name=i===0?'Pip':'Bolt')
 function join(i,identity){
  if(!Number.isInteger(i)||i<0||i>=6||inputs[i])return
  s.players[i]??=player(plan.spawn[0]+(i%3)*1.5,plan.spawn[1]+Math.floor(i/3)*1.5)
  // Only the room host can supply a returning identity. Input packets
  // never select a wallet, seller, tenant or payment recipient.
  const p=s.players[i]
  if(plan.lab)p.step=6
  if(Number.isSafeInteger(identity)&&identity>0)p.account='p'+identity
  else if(!p.account){
   do{p.account='p'+(++nextAccount)}while(s.registry?.accounts[p.account]||s.players.some(o=>o&&o!==p&&o.account===p.account))
  }
  p.name=builderName(Number(p.account.slice(1))-1)
  register(s)
  if(local&&plan.lab){startCareer(s,p);initializeCareers(s,p);observe(s,p)}
  if(local&&s.freeLand){startCamp(s,plan);startCrew(s);if(scenario&&!saved)startOutpost(s,p)}
  inputs[i]=neutral();pending[i]=[];age[i]=0
 }
 function disconnect(i){
  for(const o of s.props)if(o.leader===i){delete o.owner;delete o.leader}
  orders.cancel(i);release(s,i,plan);inputs[i]=null;pending[i]=null
 }
 plan.city=s.city
 const editCity=cityEdits(s,plan,layout,plots,active,(p,m)=>subdivision(s,plan,p,m,layout,station))
 let sentCity,lastCamp
 function receive(i,m){
  const a=inputs[i]
  if(!a||!m||typeof m!=='object')return
  if(m.type==='controls'){
   a.lift=axis(m.lift);a.side=axis(m.side);a.f=axis(m.f);a.r=axis(m.r);a.angle=Number.isFinite(m.angle)?Math.atan2(Math.sin(m.angle),Math.cos(m.angle)):0
   a.hold=m.hold===true;a.brake=m.brake===true;a.boost=m.boost===true;a.drift=m.drift===true
   if(a.walk&&(a.f||a.r||a.brake||a.hold))delete a.walk
   age[i]=0
  }else if(pending[i].length<6){
   if(local&&plan.lab&&m.type==='lab')pending[i].push({lab:m})
   if(m.type==='grip'&&['recall','drag','grab','place','throw','rotate','up','down','near','far','left','right','helper'].includes(m.op))pending[i].push({grip:m.op,id:m.id,side:m.side,height:m.height})
   if(m.type==='property'&&typeof m.op==='string'&&m.op.length<12){
    const {plot,op,rev,value,worker}=m
    pending[i].push({property:{plot,op,rev,value,worker}})
   }
   if(m.type==='workAccess'&&Number.isSafeInteger(m.token)&&typeof m.allow==='boolean')pending[i].push({access:{token:m.token,allow:m.allow}})
   if(m.type==='order'&&typeof m.text==='string'&&m.text.length<=180)pending[i].push({text:m.text,guess:local&&s.freeLand&&Number.isSafeInteger(m.guess)&&m.guess>0?m.guess:0})
   if(m.type==='action'&&['use','enter','guide','reset','jump','letGo'].includes(m.action))pending[i].push({action:m.action,bot:[0,1].includes(m.bot)?m.bot:-1})
  }
 }
 function step(){
  if(s.lab){s.streetTick=(s.streetTick||0)+1;if(!s.freeLand)manageSignals(s)}
  if(s.lab)s.minutes=(s.minutes??400)+(s.clockRate||1)/15
  advance(s,plan,inputs,1/60,i=>{
   const a=inputs[i]
   if(++age[i]>21){a.lift=a.side=a.f=a.r=0;a.brake=true;a.hold=a.drift=a.boost=false}
   const m=pending[i].shift()
   if(m&&a.walk)delete a.walk
   if(m&&s.players[i].harvest)delete s.players[i].harvest
   if(local&&scenario&&i===0&&(m?.lab?.op==='shoot'||m?.lab?.op==='reload')){
    sandboxGun(s,plan,s.players[i],m.lab)
    return
   }
   const original=m?.text
   if(original&&local&&s.freeLand)m.text=actorAliases(original)
   const miss=m?.guess?fallback=>({localMiss:m.guess,text:original,fallback}):null
   if(local&&s.freeLand&&m?.lab?.op==='walkTo'){
    const reason=requestWalk(s,plan,s.players[i],a,m.lab)
    if(reason)send(i,{reply:reason})
    return
   }
   const room=s.players[i].room
   if(local&&s.freeLand&&!room&&m?.lab?.op==='shareVehicle'){
    send(i,{reply:shareVehicle(s,s.players[i],m.lab)});return
   }
   if(local&&s.freeLand&&!room&&m?.lab?.op==='boardCar'){
    const target=m.lab
    const reply=vehicleOrder(s,plan,s.players[i],target.passenger?'ride in car':'drive car',a,target)
    orders.cancel(i);send(i,{reply});return
   }
   if(local&&s.freeLand&&!room&&(m?.text||m?.lab)){
    const crew=townOrder(s,plan,s.players[i],a,m)??crewCommand(s,plan,s.players[i],a,m)
    if(crew){send(i,{reply:crew});return}
   }
   if(local&&plan.lab&&room){
    const job=s.work?.economy?.firms[room.plot]?.relief
    const k=job?.task?.service
    if(k&&job.id===s.players[i].account){
     if(m?.lab?.op==='kitchen'&&Number.isInteger(m.lab.value)&&m.lab.plot===room.plot)command(k,m.lab.value)
     kitchenStep(k,a,1/60)
     return
    }
   }
   if(local&&plan.lab&&m?.lab?.op==='city'){
    const before=s.city?.items,reply=editCity(s.players[i],m.lab)
    if(s.freeLand&&s.roadTraffic&&!reply.error&&s.city.items!==before){
     const ids=items=>items.filter(o=>o.kind==='road').map(o=>o.id).join()
     if(ids(before)!==ids(s.city.items))startDrivers(s,plan,s.roadTraffic)
    }
    send(i,{reply});return
   }
   if(local&&plan.lab&&m?.lab?.op==='claimGoals'){
    send(i,{reply:claimGoals(s,s.players[i])});return
   }
   if(local&&s.freeLand&&!room&&(m?.text||m?.lab?.op==='camp')){
    const request=m.text?campOrder(m.text):m.lab
    if(request){
     orders.cancel(i)
     send(i,{reply:campRequest(s,plan,s.players[i],a,request)})
     return
    }
   }
   if(local&&s.freeLand&&m?.text){
    const msg=vehicleOrder(s,plan,s.players[i],m.text,a)
    if(msg){orders.cancel(i);send(i,{reply:msg});return}
   }
   if(local&&s.freeLand&&!room&&(m?.text||m?.lab?.op==='strike')){
    if(m.lab){const msg=useWeapon(s,plan,i);if(msg)send(i,{reply:msg});return}
    const reply=issue(s,plan,i,m.text,miss,spawn)
    if(reply){orders.cancel(i);send(i,{reply:typeof reply==='string'?displayActors(reply):reply});return}
    m.text=captainOrder(m.text,s.players[i].teams)
   }
   if(s.players[i].transit){
    if(m?.lab?.op==='endTransit')send(i,{reply:labAction(s,plan,i,m.lab)})
    else if(m)send(i,{reply:'Finish the transit trip first.'})
    return
   }
   const held=local&&plan.lab&&s.players[i].gps?.hold
   if(held&&m){
    const result=stopRequest(s,plan,s.players[i],m)
    if(result){orders.cancel(i);send(i,{reply:result});return}
   }
   if(local&&plan.lab&&(!s.players[i].room||s.players[i].room.airCall||m?.lab?.op==='airCall'||held)){
    const h=s.airTaxi,active=h&&!['idle','return'].includes(h.stage)
    const editing=['addStop','moveStop','removeStop','sortStop'].includes(m?.lab?.op)
    const reply=m&&(held?(editing||m.text&&/^open (?:the )?gps$/i.test(m.text))&&gpsRequest(s,plan,s.players[i],m):
     ((!active||editing)&&!s.players[i].room&&gpsRequest(s,plan,s.players[i],m))||taxiRequest(s,plan,s.players[i],m))
    if(reply||active&&!held){
     orders.cancel(i)
     if(m)send(i,{reply:reply||'Finish or cancel your helicopter trip first.'})
     return
    }
   }
   if(s.players[i].room&&!m?.property&&!['exitSite','utility','point','floor','fly','pilot','pickup','unload','land','exitPilot','findUse'].includes(m?.lab?.op)){
    if(m)send(i,{reply:'Exit the building first.'})
    return
   }
   if(local&&plan.lab&&(m?.lab||m?.text)){
    if(m.lab&&['checkIn','specialize'].includes(m.lab.op)){
     send(i,{reply:careerAction(s,s.players[i],m.lab)});return
    }
    const tip=companionRequest(s,plan,s.players[i],m)
    if(tip){send(i,{reply:tip});return}
    const reply=m.lab?labAction(s,plan,i,m.lab):prepare(s,plan,i,m.text)
    if(reply){send(i,{reply});return}
   }
   if(m?.grip){
    const reply=manipulate(s,plan,i,m.grip,m.id,m)
    if(reply)send(i,{reply})
    return
   }
   if(m?.property){
    const message=transact(s,s.players[i].account,m.property)
    if(message)send(i,{reply:{property:message}})
    return
   }
   if(m?.access){answerAccess(s,i,m.access);return}
   if(!m||m.text!=null){
    const reply=m?orders.submit(i,m.text,a,miss):orders.next(i,a)
    if(reply)send(i,{reply})
   }else{
    orders.cancel(i)
    if(m.action==='reset'&&local){
     if(plan.lab)return
     delete s.nextSupply;delete s.registry;s.props=seedProps();Object.assign(s,initial());s.players[i].account='p1';syncBuildings(plan,null);Object.assign(a,neutral());pending[i]=[]
    }else Object.assign(a,m)
   }
  })
  if(local&&plan.lab){taxiStep(s,plan,s.players[0]);gpsStep(s,plan,s.players[0])}
  if(local&&s.freeLand)beforeSite(s,s.players[0])
  if(plan.lab)siteStep(s,plan)
  if(field)settleLand(field,s)
  if(local&&s.freeLand){campStep(s,plan);harvestStep(s,inputs[0]);crewStep(s,plan,s.players[0],spawn)}
  handsStep(s,plan,inputs)
  registryStep(s,1/60)
  if(local&&plan.lab&&s.streetTick%60===0){
   observe(s,s.players[0])
   if(s.freeLand)grow(s,plan,s.players[0],spawn)
  }
  if(local&&plan.lab&&(s.streetTick%30===0||s.players[0]?.career?.dirty))updateGoals(s,s.players[0])
  for(const p of s.players)if(p?.marker){
   const point=target(s,plan,p,p.marker)
   if(!point||Math.hypot(p.x-point[0],p.z-point[1])<2)p.marker=null
  }
  s.players.forEach((p,i)=>{if(p?.notice){send(i,{reply:typeof p.notice==='string'?displayActors(p.notice):p.notice});delete p.notice}})
 }
 let local=false
 function snapshot(){
  const people=s.people.map(p=>({id:p.id,...pose(p),resume:local&&plan.lab?resume(p):undefined}))
  const bots=s.bots.map(({job,motor,trail,detour,retry,blocked,profession,...b})=>({...b,...pose(b),atWork:b.atWork||b.support?.working||b.campWork,job:job?{driving:job.driving,car:job.car,gps:job.gps,waiting:job.waiting,pause:job.pause}:null}))
  // Send only the rendered pose and public interaction state, never solver history.
  const cars=s.cars.map(c=>{
   const {model,x,y,z,a,driver,v,steer,slip,roll,pitch,damage,drift,brake,board,reserved,
    q,pivot,velocity,vy,wheels,settled,tipped,airborne}=c
   return {access:local&&s.freeLand?vehicleAccess(s,s.players[0],c):undefined,freighter:c.freighter,run:c.run,load:c.load,shuttle:c.shuttle,driverName:c.run|| (driver<=-4?(c.ownerId!=null?citizen(c.ownerId):c.npc?.name):undefined),residentCar:c.ownerId!=null,traffic:c.ownerId!=null?6+c.ownerId:c.npc?.id,indicator:c.npc?.signalTime>0?c.npc.indicator:0,spin:c.spin,model,x,y,z,a,driver,v,steer,slip,roll,pitch,damage,drift,brake,board,reserved,
    q,pivot,velocity,vy,wheels,settled,tipped,airborne}
  })
  const campStamp=local&&s.camp?[s.camp.rev,s.camp.survey,Math.floor(s.streetTick/60)].join('/'):null
  inputs.forEach((a,i)=>{
   if(!a)return
   const players=s.players.map((p,j)=>!p?null:j===i?{...p,...pose(p),walkTarget:a.walk?.end}:{...pose(p),account:p.account,car:p.car,ride:p.ride,vx:p.vx,vz:p.vz,y:p.y,vy:p.vy,air:p.air,traverse:p.traverse})
   send(i,{version,id:i,world:{camp:campStamp&&campStamp!==lastCamp?s.camp:undefined,field:s.field,freeLand:s.freeLand,roadTraffic:s.roadTraffic,city:local&&s.city!==sentCity?s.city:undefined,lights:s.lights,streetTick:s.streetTick,privateCars:s.privateCars,boardings:s.boardings,minutes:s.minutes,clockRate:s.clockRate,neighborhood:s.neighborhood,lab:!!s.lab,sites:s.sites,airTaxi:s.airTaxi,training:s.training,props:s.props,players,people,bots,cars,crate:s.crate,work:s.work,property:propertyView(s,i)}})
  })
  sentCity=s.city;lastCamp=campStamp
 }
 return {join:scoped(surface,join),disconnect:scoped(surface,disconnect),
  step:scoped(surface,step),snapshot:scoped(surface,snapshot),receive:scoped(surface,receive),s,
  solo:scoped(surface,()=>{local=true;join(0)})}
}
export function run(game,hz){
 let last=performance.now(),acc=0,count=0
 return setInterval(()=>{
  const now=performance.now()
  acc+=Math.min(.12,(now-last)/1000);last=now
  let publish=false
  while(acc>=1/60){
   game.step();acc-=1/60
   if(++count%(60/hz)===0)publish=true
  }
  if(publish)game.snapshot()
 },8)
}
