import {hull} from './hulls.js?v=ops11'
import {citizen,rollCall} from './character-names.js?v=roster1'
import {retireEntrance} from './city.js?v=ops11'
import {startDrivers} from './street-network.js?v=ops11'
import {requestTransit} from './transit.js?v=ops11'
import {population,vehicles,through,rush} from './capacity.js?v=density1'
import {limitX,limitZ,parcel} from './land.js?v=plots1'
import {blocked,station,buildOrder,syncSites} from './evermoot.js?v=ops11'
import {veto} from './amp-language.js?v=squadflight1'
import {ground,ramp} from './chassis.js?v=ops10'
import {car} from './physics.js?v=ops11'
import {townWalkers as walkers} from './people.js?v=ops11'
import {populate} from './traffic.js?v=ops11'
import {enlist,unassign} from './squad.js?v=ops11'
import {available,obstruction,syncBuildings,front,active} from './plots.js?v=ops11'
import {forget} from './navigation.js?v=ops10'
import {planDay,buyCar,parkingClear} from './commute.js?v=ops11'
import {byMap} from './land.js?v=plots1'
import {hireWorker,route} from './village-life.js?v=ops11'
import {openMarket,cancelShift} from './village-economy.js?v=ops11'
import {villageLayout} from './village-layout.js?v=ops11'
import {seedProps,syncSupplies} from './grip.js?v=ops11'
import {clear,resetMotion} from './traversal.js?v=ops10'

export const obstacles=[['step',-8,-8,2.4,2,1],['step',-5,-8,2.4,2,1.5],['step',-2,-8,2.4,2,2],['bench',-11,-8,2,.8,.7]]
export const fleet=['Comet','Outpost','Rivet','Parcel','Anvil','Howler']
export const desks=['Motorworks','Job board','Businesses','NPC lab','Workshop','Evermoot']
export const deskX=n=>10+(n-2)*4.6
// Counter and canopy posts leave the front deck open for interaction.
export const counters=desks.map((_,i)=>['counter',deskX(i),-9.79,3.4,.68,3.12])
export function blank(s){
 s.lab=true;s.cars=[];s.people=[];s.props=[]
 s.crate={x:100,z:100,holder:-1,hidden:true}
}
function safe(s,plan,x,z,r=.55){
 return clear(s,plan,x,z,0)&&![...s.players,...s.bots,...s.people,...s.cars].some(o=>o&&Math.hypot(x-o.x,z-o.z)<(o.model?2.3:r))
}
export function spawn(s,plan,p,count,hold,showcase=false){
 const roster=walkers()
 let added=0
 for(let n=0;n<96&&added<count&&s.people.length<roster.length;n++){
  const a=p.a+(showcase?[.22,-.22,.48,-.48,.82,-.82,1.15,-1.15][n%8]:(n%8-3.5)*.38)
  const d=(showcase?4.5:2.8)+Math.floor(n/8)*1.25,x=p.x+Math.sin(a)*d,z=p.z-Math.cos(a)*d
  if(!safe(s,plan,x,z,.9))continue
  const o=roster[s.people.length]
  Object.assign(o,{x,z,a:showcase?a+Math.PI:p.a,labHold:hold,tester:hold})
  resetMotion(o);s.people.push(o);added++
 }
 return added
}
export function vehicle(s,plan,p,model,pickup){
 const west=s.scenario==='western'
 if(west&&!['Horse','Wagon'].includes(model))return 'At the livery, try Ride horse or Drive wagon.'
 if(!west&&!fleet.includes(model)||s.cars.length>=vehicles)return 'Choose another test or reset the sandbox.'
 // Give a newly boarded vehicle room to accelerate past the camp and
 // assembled ranks. Fall back to a safe parked spot in crowded settlements.
 for(const runway of s.scenario&&!pickup?[true,false]:[false])
 for(const d of [5,9,14,20])for(const turn of [0,1.57,-1.57,3.14]){
  const a=p.a+turn,x=p.x+Math.sin(a)*d,z=p.z-Math.cos(a)*d
  if(Math.abs(x)>limitX(plan)-4||Math.abs(z)>limitZ(plan)-4||!safe(s,plan,x,z,3.4)||s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<5.5)||plan.blocks.some(([,u,v,w,h])=>Math.abs(x-u)<w/2+2.7&&Math.abs(z-v)<h/2+2.7))continue
  if(runway&&[2,4,6,8,10].some(n=>{
   const u=x+Math.sin(a)*n,v=z-Math.cos(a)*n
   return !safe(s,plan,u,v,2)||plan.blocks.some(([,cx,cz,w,h])=>Math.abs(u-cx)<w/2+1.85&&Math.abs(v-cz)<h/2+1.85)
  }))continue
  if(!pickup&&!p.gps&&!p.marker&&!s.cars.some(c=>c.driver===-1&&c.reserved==null)&&p.car<0&&p.ride<0)p.marker='car'
  const c=car(model,x,z,pickup?Math.atan2(pickup.x-x,z-pickup.z):a)
  if(west)c.shape=hull("western",Number(model==="Wagon"))
  if(s.freeLand&&p.account)c.ownerAccount=p.account
  s.cars.push(c)
  return model+' ready · '+d+' m'
 }
 return 'Move to open ground.'
}
function market(s,plan,p,n){
 if([s.work,s.work?.parallel].some(w=>w&&['working','paused'].includes(w.state)))return 'Finish construction first.'
 const free=available(s.work,plan).filter(k=>!obstruction(s,k))
 const w=s.work??={stock:{},claims:[],buildings:[],roads:[],state:'idle',owner:null}
 w.buildings??=[];w.roads??=[]
 const home=!w.buildings.some(b=>b.style&&b.kind==='house')
 const layout=villageLayout(s,plan,'tudor',free)
 if(layout.lots.length<(home?2:1))return 'Need clear building plots. Move vehicles or use an existing business.'
 const shop=layout.lots[1]?.plot??layout.lots[0].plot
 if(home)w.buildings.push({plot:layout.lots[0].plot,kind:'house',style:'tudor'})
 w.buildings.push({plot:shop,kind:'workshop',style:'tudor'})
 for(const line of layout.roads)if(!w.roads.some(o=>o.line.join()===line.join()))w.roads.push({line,style:'tudor'})
 syncBuildings(plan,w)
 openMarket(w).firms[shop].type=n
 p.marker='workshop'
 return 'Town shop W'+(shop+1)+' listed. Open the registry to buy, lease or apply.'
}
// Deliberately limited to local test worlds. Normal registry removal retains
// its ownership, occupancy and lease checks.
function demolish(s,plan,m){
 const w=s.work,plot=m.plot
 if(!Number.isInteger(plot)||plot<0||plot>=6&&!parcel(plot-6,s.sites)||!w)return 'Select a building.'
 const site=s.sites?.find(t=>t.lot+6===plot&&t.ready)
 const list=site?w.estates:w.buildings,b=list?.find(o=>o.plot===plot)
 const title=s.registry?.titles[plot]
 if(!b||m.value!==(site?.id||b.kind)||m.rev!==(title?.rev??0))return 'Selection changed. Select the building again.'
 if(s.players.some(p=>p?.room?.plot===plot))return 'Exit the building first.'
 if(!site&&(active(w)||active(w.parallel)))return 'Finish construction before clearing village plots.'
 const e=w.economy,f=e?.firms[plot]
 if(f?.relief)cancelShift(f,f.relief)
 for(const o of s.people){
  const r=o.resident
  if(!r)continue
  if(r.application?.plot===plot)delete r.application
  if(r.home===plot){
   r.home=8;r.moved=true;r.due=0
   if(r.shop!=null)r.path=route(w.roads,8,r.shop,s.sites).path
   if(r.phase==='to market')r.fromStore=route(w.roads,r.store,8,s.sites).path
   if(['moving in','heading home','home'].includes(r.phase)){r.phase='away';forget(o)}
  }
  if(r.shop===plot||r.store===plot){
   if(r.shop===plot){
    if(f)cancelShift(f,r)
    if(!['car','transit'].includes(r.inside))delete r.inside
    for(const key of ['shop','slot','path','salary','task','raise','counterPay','application'])delete r[key]
   }
   delete r.store;delete r.fromStore
   r.phase='away';r.steps=[];forget(o)
  }
  if(r.phase==='away'&&o.transit&&!o.transit.aboard)delete o.transit
 }
 if(site){retireEntrance(s,plan,site);s.sites.splice(s.sites.indexOf(site),1);syncSites(plan,s.sites)}
 list.splice(list.indexOf(b),1)
 if(title){delete s.registry.titles[plot];s.registry.version++}
 if(e){delete e.houses[plot];delete e.firms[plot]}
 syncSupplies(s);syncBuildings(plan,w)
 return 'Demolished. Plot available for rebuilding.'
}
export function labAction(s,plan,i,m){
 const p=s.players[i],v=m.value
 if(!p||!s.lab)return
 if(s.freeLand&&m.op==='travelMode'){
  s.privateCars=m.value==='car'
  return s.privateCars?'Residents can buy cars and drive on your roads.':s.city.lines?.length?'Residents will take public transit when connected.':'Residents will walk on their next trip.'
 }
 if(s.freeLand&&['hillTour','neighborhood'].includes(m.op))return 'Use City builder to draw streets and place homes and workplaces.'
 const group=s.people.filter(q=>!q.resident&&!q.building&&!(q.ride>=0)&&!q.fall)
 if(['blueprint','utility','point','floor','fly','pilot','pickup','unload','land','exitPilot','findUse','cancelBuild','removeSite','visitSite','enterSite','exitSite'].includes(m.op))return station(s,plan,p,m)
 switch(m.op){
 case 'travelMode':case 'transit':case 'endTransit':return requestTransit(s,plan,p,m)
 case 'clock':
  if([1,2].includes(v))s.clockRate=v
  return 'Town clock ×'+(s.clockRate||1)
 case 'dawn':{
  const now=s.minutes%1440
  if(now>=360&&now<1200)return 'Skip the night after 20:00.'
  s.minutes+=400-now+(now>=1200?1440:0)
  return 'Morning · 06:40'
 }
 case 'commuters':return 'Residents now plan their own commutes automatically.'
 case 'neighborhood':{
  if(s.neighborhood)return 'Neighborhood already active.'
  if(s.people.length>population-4||s.privateCars&&s.cars.length>vehicles-4)return 'Leave space for four residents and four cars.'
  const lots=['B6','C6','D6','E6','E5','B5'].map(code=>byMap.find(q=>q.code===code))
  const ids=['House/cottage','House/terrace','House/flats','House/villa','Workshop/bakery','Market/generalStore']
  if(lots.some(q=>s.sites?.some(t=>t.lot===q.lot)))return 'Keep B6–E6, B5 and E5 free for this district.'
  s.sites??=[]
  const first=s.people.length
  const taken=new Set(s.people.map(o=>o.resident?.schedule?.index))
  const slots=Array.from({length:population},(_,i)=>i).filter(i=>!taken.has(i))
  if(lots.some((q,i)=>blocked(s,{lot:q.lot,id:ids[i]}))||
   s.privateCars&&lots.slice(0,4).some((q,i)=>!parkingClear(s,q.lot+6,slots[i])))return 'Clear buildings and parking areas on B5, E5 and B6–E6 first.'
  for(const [j,q] of lots.entries()){
   const result=station(s,plan,p,{op:'blueprint',instant:true,lot:q.lot,value:ids[j]})
   if(!s.sites.some(t=>t.lot===q.lot))return result
  }
  const roster=walkers()
  for(let j=0;j<4;j++){
   const q=lots[j],o=s.people[first+j]??=roster[first+j]
   Object.assign(o,{x:q.x-.6,z:q.z-3.68,resident:{home:q.lot+6,phase:'home',moved:true,timer:0,shifts:0,cash:0}})
   hireWorker(s,o,lots[j<2?4:5].lot+6,false)
   planDay(s,o,slots[j])
   // The optional starter district includes four pre-funded households.
   if(s.privateCars)o.resident.cash=o.resident.schedule.price
   buyCar(s,o)
  }
  s.neighborhood=true
  return 'Four homes, a bakery and a general store · Check the clock for shifts.'
 }
 case 'travel':{
  if(p.room||p.car>=0||p.ride>=0||p.fall||p.air||p.traverse||p.grip||s.crate.holder>=0||s.bots.some(b=>b.job))return 'Travel on foot with empty hands after rides finish.'
  if(Object.values(s.work?.economy?.firms||{}).some(o=>o.relief?.id===p.account&&o.relief.task))return 'Finish your shift first.'
  if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||!clear(s,plan,m.x,m.z,0))return 'Select open ground.'
  Object.assign(p,{x:m.x,z:m.z,vx:0,vz:0,a:0,marker:null,visitSeq:(p.visitSeq||0)+1})
  resetMotion(p);return 'Arrived · Open Build to choose a blueprint.'
 }
 case 'demolish':return demolish(s,plan,m)
 case 'scrap':{
  const o=s.props.find(a=>a.id===v&&!a.kind)
  if(!o||o.owner)return 'Set the loose object down before destroying it.'
  s.props.splice(s.props.indexOf(o),1)
  return o.name+' destroyed.'
 }
 case 'visitShop':{
  if(!Number.isInteger(v)||v<0||v>=6||!s.work?.economy?.firms[v])return 'Shop unavailable.'
  if(p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0)return 'Visit on foot with empty hands.'
  const [x,z]=front(v)
  for(const dx of [0,.8,-.8,1.5,-1.5]){
   if(!clear(s,plan,x+dx,z+.65,0))continue
   Object.assign(p,{x:x+dx,z:z+.65,visitSeq:(p.visitSeq||0)+1,vx:0,vz:0,a:0});resetMotion(p)
   const firm=s.work.economy.firms[v]
   if(firm.closed)return 'Closed. Check the Job board for another shop.'
   if(Object.values(s.work.economy.firms).some(o=>o!==firm&&o.relief?.id===p.account))return 'Quit your current job in Town → Job board → Apply for jobs first.'
   if(firm.relief&&!firm.relief.salary||firm.manualHire&&!firm.relief)return 'Check the offer in Town → Job board → Apply for jobs.'
   return 'At the workshop. Take a shift at the posted rate.'
  }
  return 'Clear the workshop entrance.'
 }
 case 'training':
  if(!s.training){
   if(obstacles.some(([,x,z])=>!safe(s,plan,x,z,2.2)))return 'Clear the area west of the stations.'
   s.training=true;plan.blocks.push(...obstacles);ramp.height=.9
  }
  p.marker='steps'
  return 'Vault and climb west of Motorworks. Jump ramp at the south end.'
 case 'car':return vehicle(s,plan,p,v)
 case 'traffic':{
  const target=v===rush?rush:through
  if(s.freeLand)return startDrivers(s,plan,v===0?0:target)
  populate(s,target)
  const count=s.cars.filter(c=>c.npc).length
  return count>=target?'Two-way traffic active · '+count+' drivers · Keep right.':
   'Limited traffic · '+count+' drivers · Clear vehicle space and start again.'
 }
 case 'spawn':{
  const count=spawn(s,plan,p,[1,2,4,8,16,32].includes(v)?v:1,true)
  return (count?rollCall(s.people.slice(-count)):'No free space')+' · '+s.people.length+'/'+population+' walkers'
 }
 case 'workers':return spawn(s,plan,p,2,false)+' residents available.'
 case 'shop':if([0,1,2].includes(v))return market(s,plan,p,v);break
 case 'move':{
  if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||!clear(s,plan,m.x,m.z,0))return 'Select clear ground.'
  const q=group.find(q=>q.id===v)
  if(!q||!safe(s,plan,m.x,m.z))return 'Select a free walker and an unoccupied point.'
  unassign(s,q);Object.assign(q,{x:m.x,z:m.z,vx:0,vz:0,labHold:true,tester:true,campHold:true});resetMotion(q)
  return citizen(v)+' placed.'
 }
 case 'formation':
  if(!['line','column','wedge','ring','hold','roam'].includes(v))break
  if(!group.length){
   if(['hold','roam'].includes(v)||!spawn(s,plan,p,4,true))return 'No available walkers.'
   return labAction(s,plan,i,m)
  }
  p.formation=v
  for(const q of group){
   unassign(s,q);q.tester=true;q.campHold=q.labHold=v==='hold'
   if(!['hold','roam'].includes(v))enlist(q,i)
  }
  return group.length+' walkers · '+v
 case 'props':
  if(Math.abs(p.x)>limitX(plan)-2||Math.abs(p.z)>limitZ(plan)-2)return 'Move away from the field edge.'
  if(s.props.some(o=>!o.kind))return 'Loose props already available.'
  s.props.push(...seedProps().slice(0,3).map((o,k)=>({...o,x:p.x+(k-1)*1.1,z:p.z-1.15,y:o.r+ground(p.x+(k-1)*1.1,p.z-1.15)})))
  return 'Three props ready · G to grab.'
 case 'crate':
  if(p.z<2-limitZ(plan))return 'Move away from the field edge.'
  if(s.crate.hidden)Object.assign(s.crate,{x:p.x,z:p.z-1.5,hidden:false})
  return 'Delivery crate ready.'
 }
 return 'Station unavailable.'
}
export function prepare(s,plan,i,text){
 if(veto(text))return
 const p=s.players[i],line=text.toLowerCase().trim().replace(/[.!?]$/,'')
 const cmd=line.replace(/^(pip|bolt)[, ]+/, '')
 const building=buildOrder(s,plan,p,line,cmd)
 if(building)return building
 const create=cmd.match(/^(?:spawn|create|make) (?:a |an )?(comet|outpost|rivet|parcel|anvil|howler|car|van|vehicle)$/)
 if(create)return vehicle(s,plan,p,fleet.find(m=>m.toLowerCase()===create[1])||(create[1]==='van'?'Parcel':'Comet'))
 const n=cmd.match(/^(?:spawn|add) (?:([1-9]|[12][0-9]|3[0-2]) |a )?(?:walkers?|npcs?|pedestrians?)$/)
 if(n){
  const count=spawn(s,plan,p,Number(n[1]||1),true)
  return count?'Joined town · '+rollCall(s.people.slice(-count)):'No free space for another recruit.'
 }
 const form=cmd.match(/^(?:form|make|follow in) (?:a )?(wedge|line|column|ring)(?: formation)?$/)
 if(form)return labAction(s,plan,i,{op:'formation',value:form[1]})
 if(!s.freeLand)return prepareKnown(s,plan,i,text)
}
// Auto-provision only after AMP accepts the order. An unresolved utterance
// must not create a car, a crew or a crate while waiting for a prediction.
export function prepareKnown(s,plan,i,text){
 const p=s.players[i],line=text.toLowerCase().trim(),cmd=line.replace(/^(pip|bolt)[, ]+/, '')
 const assignedCrew=p.teams&&/^(pip|bolt)[, ]/.test(line)&&!/village/.test(line)
 if(!assignedCrew&&(/^(?:build|construct|recruit|craft|gather|create a .*village)/.test(cmd)||/build a .*village/.test(line))){
  const need=/village/.test(line)?6:3
  spawn(s,plan,p,Math.max(0,need-s.people.filter(q=>!q.tester).length),false)
 }
 if(/^(find|mark|show).*steps$/.test(cmd)&&!s.training)return labAction(s,plan,i,{op:'training'})
 if(!s.people.length&&/pedestrian|walker|squad|recruit/.test(cmd))spawn(s,plan,p,3,true)
 if(!s.cars.some(c=>!c.npc&&c.driver===-1&&c.reserved==null)&&(/^(get|bring|grab|fetch|drive|give|steal|take|find).*\b(car|vehicle|van|ride|truck)\b/.test(cmd)||/^(come )?(pick me up|get me in)/.test(cmd)))vehicle(s,plan,p,/van/.test(cmd)?'Parcel':/truck/.test(cmd)?'Rivet':'Comet')
 if(s.crate.hidden&&/crate/.test(cmd))labAction(s,plan,i,{op:'crate'})
}
