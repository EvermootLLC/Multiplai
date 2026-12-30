import {byTruck,stopTruck,returnOption,returnTruck} from './trucking.js?v=haul2'
import {planFreight,freightOptions,collect,deliver} from './freight.js?v=haul2'
import {startLoad,cancelLoad,finishLoad,supplyTown} from './industry-market.js?v=freight1'
import {firmFor,industries,tradeFor,tradeSite,tradeKinds,industryOn,staff,nextWorks,targets,tradeStatus} from './industry.js?v=freight1'
import {population} from './capacity.js?v=density1'
import {nodes,standing} from './forest.js?v=grove1'
import {reservations,reach,progress,strikeNode} from './gather.js?v=freight1'
import {crewCatalog as campCatalog,campGain,campResources,crewSite,gatherForCrew,buildForCrew,crewPile,toolCost,sum} from './camp.js?v=freight1'
import {navigate,rest,forget} from './navigation.js?v=sides1'
import {waypoints,requestWalk} from './walk-to.js?v=ward2'
import {terrain} from './terrain.js?v=high1'
import {clear} from './traversal.js?v=high1'
import {address,veto} from './amp-language.js?v=squadflight1'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const empty=()=>Object.fromEntries(campResources.map(k=>[k,0]))
const at=(p,dx,dz)=>({x:p.x+dx,z:p.z+dz})
const clamp=n=>Math.max(0,Math.min(100,n))
const routeCache=new WeakMap()
const startingDelay=480
export function startCrew(s){
 s.camp.crew??={enabled:true,stock:empty(),members:{},history:[],next:(s.streetTick||0)+startingDelay,phase:'Finding a campsite'}
 // The founding crews bring one workplace kit and one housing kit.
 // They leave the player's supplies untouched.
 s.camp.crew.town??={enabled:true,history:[],status:'Checking town needs',next:0,
  kit:s.sites?.length?null:{wood:5,stone:3,scrap:1},
  housingKit:s.sites?.length?null:{wood:5,stone:2}}
 const c=s.camp.crew
 c.town.districts??=2
 c.stock.iron??=0
 c.stock.planks??=0
 c.crafted??=0
 // A JSON round trip does not preserve aliases. There is one balance.
 const pile=s.camp.items.find(crewPile)
 if(pile)pile.store=c.stock
}
export function crewCommand(s,plan,p,input,m){
 const c=s.camp.crew
 const line=m.text&&!veto(m.text)?address(m.text).line:''
 if(/^(?:show |open |view )?(?:truck deliveries|haul trucks|freight trucks|camp crew|crew goals|camp goals|autonomous goals|npc goals|what are (?:they|the bots) doing)$/.test(line)||address(m.text||'').bot<0&&line==='what are you doing')return 'openCampCrew'
 if(/^(?:show |open |view )?(?:production market|material market|materials market|industrial businesses)$/.test(line))return 'openMaterials'
 if(/^(?:show |open |view )?(?:town production|production|industry|industries|production jobs|production report|deliveries|freight|supply routes)$/.test(line))return 'openCampCrew'
 const order=line.match(/^(build|establish|start|set up|prioritize|visit|walk to|go to) (?:a |the )?(lumber camp|logging camp|mine|saw ?mill|blacksmith|forge|smithy)$/)
 const trade=order?tradeFor(order[2]):m.lab?.op==='visitTrade'&&tradeKinds.includes(m.lab.kind)?m.lab.kind:null
 if(trade){
  const def=industries[trade],site=s.camp.items.find(o=>o.kind===trade&&tradeSite(o))
  if(order&&!/^(visit|walk to|go to)$/.test(order[1])){
   if(site)return def.name+' already built. '+(site.worker||def.lead)+' · '+(site.status||'Starting work')
   if(!industryOn(s,p))return 'Resume Town growth and release your squads to build production sites.'
   c.priority=trade;c.next=s.streetTick;s.camp.rev++
   return def.lead+' will prioritize the '+def.name.toLowerCase()+(c.ironTools?'.':' after the crew makes iron tools.')
  }
  if(!site)return def.name+' is not built yet. Open production for progress.'
  if(p.room||p.car>=0||p.ride>=0||p.onFinch||p.transit||p.fall)return 'Visit production sites on foot outdoors.'
  if(gap(p,site)<3.2)return 'At the '+def.name.toLowerCase()+'. '+(site.status||'Starting work')
  for(const [x,z] of [[0,2.85],[0,-2.85],[3,0],[-3,0],[2.35,2.2],[-2.35,2.2]]){
   if(!requestWalk(s,plan,p,input,at(site,x,z))&&input.walk)return 'Walking to the '+def.name.toLowerCase()+'.'
  }
  return 'The approach is blocked. Clear a path to the '+def.name.toLowerCase()+'.'
 }
 if(m.lab?.op==='visitPile'||/^(?:walk to|visit|go to) (?:the )?(?:crew |town )?stockpile$/.test(line)){
  const pile=s.camp.items.find(crewPile)
  if(!pile)return 'The crew is gathering 4 wood and 1 stone for its stockpile.'
  if(p.room||p.car>=0||p.ride>=0||p.onFinch||p.transit||p.fall)return 'Visit the stockpile on foot outdoors.'
  if(gap(p,pile)<2.8)return 'At the crew stockpile. Open Camp crew for supplies.'
  const approaches=[[0,-2.45],[2.45,0],[-2.45,0],[0,2.45],[1.9,1.9],[-1.9,1.9]]
  approaches.sort((a,b)=>gap(p,at(pile,...a))-gap(p,at(pile,...b)))
  for(const [x,z] of approaches){
   if(!requestWalk(s,plan,p,input,at(pile,x,z))&&input.walk)return 'Walking to the crew stockpile.'
  }
  return 'The stockpile approach is blocked.'
 }
 if(m.lab?.op==='visitCrew'||/^(?:(?:walk|go|take me) to|visit) (?:the )?(?:crew|crew camp|community camp)$/.test(line)){
  if(!c.site)return 'The crew is still looking for a clearing.'
  if(p.room||p.car>=0||p.ride>=0||p.onFinch||p.transit||p.fall)return 'Visit the crew on foot outdoors.'
  for(const [x,z] of [[0,4.65],[2,4],[-2,4],[4,0],[-4,0],[0,-4]]){
   const q=at(c.site,x,z)
   if(gap(p,q)<.45)return 'You are at the crew camp.'
   if(!requestWalk(s,plan,p,input,q)&&input.walk)return 'Walking to the crew camp.'
  }
  return 'The way to camp is blocked.'
 }
 const toggle=line.match(/^(pause|stop|disable|resume|start|enable) (?:the )?(?:camp crew|autonomy|autonomous goals|camp autonomy)$/)
 if(!toggle&&m.lab?.op!=='crewMode')return
 const value=toggle?/^(resume|start|enable)$/.test(toggle[1]):m.lab.value
 if(typeof value!=='boolean')return 'Choose pause or resume.'
 c.enabled=value;s.camp.rev++
 c.next=s.streetTick
 return value?'Camp crew active. Your orders come first.':'Camp crew paused. Supplies and buildings stay in place.'
}
function reason(o,p,guide){
 if(o.fall)return 'Recovering'
 if(o.fight||o.tactic||o.leader!=null||o.owner!=null||o.patrol||o.goal||o.campHold||guide&&['wait','home','come'].includes(o.order))return 'Following orders'
 if(o.ride>=0&&!o.freightRide||o.onFinch||o.onTransit||o.boarding||o.transit||o.job||o.taxi)return 'Travelling'
 if(o.grip||o.building||o.atWork||o.resident||o.support)return 'On duty'
 if(guide&&p.companions?.mode!=='team')return 'Guides on standby'
}
function remember(c,o,verb){
 c.history.unshift(o.name+' '+verb)
 c.history.length=Math.min(5,c.history.length)
}
function newMind(index){
 return {index,hunger:42+index%4*6,energy:84-index%5*6,skill:['Builder','Scout','Cook','Gatherer'][index%4],done:0}
}
// All actors share a small clearing and a materials ledger. A fire at the
// center leaves room for bedrolls, storage and approaches on several sides.
function chooseSite(s,plan,p){
 const sites=[{x:10,z:-17},{x:24,z:-12},{x:-7,z:-12},{x:23,z:11},{x:-9,z:12}]
 if(s.city?.items.length||s.city?.plots.length)sites.push(sites.shift())
 for(let j=0;j<12;j++)sites.push(at(p,Math.cos(j*.524)*23,Math.sin(j*.524)*23))
 for(const center of sites){
  if(!crewSite(s,plan,{...center,kind:'fire'})||!plot(s,plan,{site:center},'stockpile'))continue
  if(s.camp.caches.some(q=>gap(q,center)<4))continue
  if([[3,2],[-3,2],[3,-2],[-3,-2]].some(([x,z])=>!crewSite(s,plan,{kind:'bag',...at(center,x,z)})))continue
  if(waypoints(s,plan,p,at(center,0,3.7)))return center
 }
}
function plot(s,plan,c,kind){
 if(industries[kind]){
  // Keep a walkable aisle around each work bay and the existing camp.
  const side=industries[kind].lead==='Pip'?-1:1
  const rear=industries[kind].raw?-1:1
  for(const r of [8,12,17,22])for(const [u,v] of [[r,4],[r,0],[5,r],[r,-4],[0,r],[-r,4],[-5,r],[-r,-4],[r,r]]){
   const q={kind,...at(c.site,side*u,rear*v)}
   if(s.camp.items.some(o=>gap(o,q)<(tradeSite(o)?5.6:4.3)))continue
   if(s.camp.caches.some(o=>gap(o,q)<3)||!crewSite(s,plan,q))continue
   if([2.7,-2.7].some(z=>waypoints(s,plan,at(c.site,0,3.7),at(q,0,z))))return q
  }
  return
 }
 if(kind==='fire'){
  for(const [x,z] of [[0,0],[0,-1.35],[0,1.35],[-1.24,0],[1.24,0],[-3.8,0],[3.8,0],[0,-4.4]]){
   const q={...at(c.site,x,z),kind}
   if(crewSite(s,plan,q))return q
  }
  return null
 }
 const spots=kind==='stockpile'?[[0,-2.85],[4.7,-2.6],[-4.7,-2.6],[0,-4.75],[5,2.5],[-5,2.5],[0,4.7]]:kind==='bag'?[[2.45,1.6],[-2.45,1.6],[2.45,-1.6],[-2.45,-1.6],[4,0],[-4,0]]:
  [[0,-2.85],[4.35,-2.85],[-4.35,-2.85],[0,-4.75],[4.6,2.65],[-4.6,2.65]]
 for(const [x,z] of spots){
  const q={...at(c.site,x,z),kind}
  if(crewSite(s,plan,q))return q
 }
}
const possible=(stock,cost)=>Object.entries(cost).every(([k,n])=>stock[k]>=n)
function needs(s,c,items,crew,posts,active){
 const fire=items.find(o=>o.kind==='fire'),beds=items.filter(o=>o.kind==='bag'),chest=items.find(o=>o.kind==='chest')
 const hungry=crew.some(m=>m.hunger>=65)
 const quota=Math.min(4,crew.length)
 const pile=items.find(crewPile),projects=[]
 if(!pile)projects.push('stockpile')
 if(!fire)projects.push('fire')
 if(beds.length<quota)projects.push('bag')
 if(!chest)projects.push('chest')
 const expansion=nextWorks(c,posts,active)
 projects.push(...expansion)
 // Leave a buffer for the fire and surplus timber for the shared chest.
 const demand={...empty(),wood:chest&&chest.store.wood<12?12:5,stone:3,food:Math.min(8,Math.max(2,crew.length))-c.stock.meal}
 for(const [k,n] of Object.entries(targets(c,posts,active)))demand[k]=Math.max(demand[k],n)
 if(!c.ironTools)for(const [k,n] of Object.entries(toolCost))demand[k]+=n
 for(const k of projects)for(const [r,n] of Object.entries(campCatalog[k].cost))demand[r]+=n
 const stockBefore={...c.stock},supply={...stockBefore}
 for(const r of campResources)demand[r]+=c.town?.reserve?.[r]||c.town?.cost?.[r]||0
 for(const m of crew){
  const goods=m.blocked?null:m.task?.goods||m.cargo
  if(goods)for(const k in goods)supply[k]+=goods[k]
 }
 if(active)supplyTown(s,demand,pile)
 for(const r of campResources)demand[r]=Math.max(0,demand[r]-supply[r]+stockBefore[r]-c.stock[r])
 planFreight(s,posts,demand,active)
 tradeStatus(s,c,posts,demand,fire)
 c.phase=!pile?'Build the stockpile':!fire?'Build a campfire':!fire.lit?'Rekindle the fire':!c.ironTools?'Craft iron tools':!beds.length?'Make a bed':hungry?'Feed the crew':!chest?'Build shared storage':beds.length<quota?'Prepare sleeping bags':'Maintain camp'
 return {fire,beds,chest,pile,hungry,projects,demand,posts,expansion}
}
function options(s,plan,o,m,situation,claimed){
 const c=s.camp.crew,stock=c.stock,{fire,beds,chest,pile,hungry,projects,demand,posts}=situation
 const list=[]
 function offer(key,score,label,why,target,work,data={}){
  if(claimed.has(key)||(m.retry?.[key]||0)>s.streetTick)return
  list.push({key,score:Math.round(score),label,why,x:target.x,z:target.z,work,...data})
 }
 if(freightOptions(s,m,posts,pile,offer)&&list.length)return list
 if(m.cargo){
  if(m.ship)return list
  if(m.contract?.kind==='mill'&&posts.mill){
   offer('yard'+o.name,150,'Stack planks at sawmill','Stage boards for builders',posts.mill,28,{item:posts.mill.id,yard:true,bay:true})
   return list
  }
  const load=Object.entries(m.cargo).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(', ')
  offer('drop'+o.name,150,pile?'Haul to stockpile':'Deliver to camp','Carrying '+load,pile||c.site,28,{item:pile?.id})
  return list
 }
 if(!s.bots.includes(o)&&c.town.enabled&&!m.trade)returnOption(s,o,offer)
 const hungryNow=m.hunger>=64,tired=m.energy<=38
 if(hungryNow&&(stock.meal||stock.food&&(!fire?.lit||m.hunger>=90)))
  offer('eat'+o.name,65+m.hunger*.62,stock.meal?'Eat a meal':'Eat trail food','Hunger is high',c.site,92)
 if(tired){
  for(const bed of beds)offer('bed'+bed.id,128-m.energy,'Rest in bed','Low energy',bed,235,{item:bed.id})
  if(!beds.length||m.energy<=12)offer('nap'+o.name,94-m.energy,'Take a break','Recover enough energy to work',o,180)
 }
 if(fire){
  if(stock.wood&&(!fire.lit||fire.fuel<46))
   offer('fuel',fire.lit?96:114,'Tend the fire',fire.lit?'Fuel is running low':'Cooking needs heat',fire,74,{item:fire.id})
  if(fire.lit&&fire.fuel>=8&&stock.food&&stock.meal<3)
   offer('cook',(hungry?100:63)+(m.skill==='Cook'?10:0),'Cook a meal',hungry?'Someone is hungry':'Prepare food for later',fire,114,{item:fire.id})
 }
 if(pile&&fire?.lit){
  if(!c.ironTools&&possible(stock,toolCost))
   offer('tools',110,'Craft iron tools','Double the yield per swing',pile,108,{item:pile.id})
  if((!posts.smith?.worker||posts.smith.stopped)&&demand.scrap&&stock.iron>(c.ironTools?0:2)&&sum(stock)<pile.capacity)
   offer('forge',98,'Forge fittings','Turn 1 iron into 2 scrap',pile,72,{item:pile.id})
 }
 const station=posts[m.trade],specialty=industries[m.trade]
 if(station&&!station.stopped&&specialty.product&&demand[specialty.product]&&pile&&
    (m.trade!=='smith'||fire?.lit)&&firmFor(s,m.trade)?.inputs>=specialty.units&&
    sum(stock)+specialty.batch<=pile.capacity){
  offer('process'+station.id,104,m.trade==='smith'?'Forge fittings':'Saw planks',specialty.detail,station,102,
   {item:station.id,trade:m.trade,process:true,goods:{[specialty.product]:specialty.batch}})
 }
 for(const kind of projects){
  if(!pile&&kind!=='stockpile')continue
  const spec=industries[kind]
  if(spec){
   if(!possible(stock,spec.cost)||claimed.has('establish'+kind))continue
   const lead=s.bots.find(o=>o.name===spec.lead)
   if(!lead||lead.leader!=null||lead.fight||lead.fall||lead.tactic||lead.order==='wait')continue
   const q=situation.sites[kind]??=plot(s,plan,c,kind)||false
   if(q)offer('establish'+kind,101+(spec.lead===o.name?14:0)+(c.priority===kind?10:0),'Build '+spec.name.toLowerCase(),spec.lead+' · '+spec.detail,q,150,{kind,establish:true})
   continue
  }
  if(!possible(stock,campCatalog[kind].cost)||claimed.has('build'))continue
  const q=plot(s,plan,c,kind)
  if(q)offer('build',(kind==='stockpile'?115:kind==='fire'?101:kind==='bag'&&!beds.length?90:70)+(m.skill==='Builder'?8:0),'Build '+campCatalog[kind].name.toLowerCase(),kind==='stockpile'?'Store materials for construction':kind==='fire'?'Heat and cooking':kind==='bag'?'The crew needs rest':'Store spare supplies',q,132,{kind})
 }
 if(chest&&chest.store.wood<12&&stock.wood>9+(c.town?.reserve?.wood||c.town?.cost?.wood||0)&&Object.values(chest.store).reduce((a,b)=>a+b,0)<chest.capacity)
  offer('share',51,'Store spare timber','Leave wood for the player',chest,54,{item:chest.id})
 // Keep the starter stand available for manual orders when other sources
 // are reachable. Tie a job to a node ID, never a disposable render index.
 if(!pile||sum(stock)<=pile.capacity-6)for(const q of situation.nodes){
  const k=q.resource
  if(!demand[k]||situation.taken.has(q.id))continue
  const post=posts[k==='wood'?'lumber':'mine']
  const specialist=post?.worker===o.name&&!post.stopped
  if(post?.worker&&!post.stopped&&!specialist&&!c.members[post.worker]?.blocked)continue
  const units=progress(s.camp,q).left
  const starter=Math.hypot(q.x-10,q.z-1)<15
  const score=(specialist?105:!pile&&k!=='iron'?99:75)+(m.skill==='Gatherer'?7:0)+Math.min(5,demand[k])*2
   -gap(specialist?post:o,q)*.47-gap(c.site,q)*.26-(starter?40:0)
  const why=k==='iron'?!c.ironTools?'Iron axe and pick':'Fittings for construction':!pile?'Start the stockpile':'Supply camp and town'
  offer('node'+q.id,score,k==='wood'?'Chop wood':'Mine '+k,why,q,0,
   {cut:{id:q.id,kind:k,elapsed:0,gained:0},goods:{[k]:units},
    ...(specialist?{trade:post.kind,item:post.id,report:true}:null)})
 }
 // Reserve specific pickups, account for goods in transit and leave the
 // three starter caches alone. Unreachable sites are retried on a cooldown.
 for(const q of s.camp.caches){
  if(!q.ready||q.id<=3||gap(q,c.site)>78||q.kind!=='forage'||!demand.food&&!demand.cloth)continue
  const left=q.remaining||campGain(q.kind)
  const goods={food:Math.min(left.food||0,demand.food),cloth:Math.min(left.cloth||0,demand.cloth)}
  const value=goods.food+goods.cloth
  if(!value)continue
  const urgent=hungry&&!stock.meal&&!stock.food&&goods.food
  const skill=m.skill==='Scout'||m.skill==='Gatherer'?7:0
  offer('cache'+q.id,Math.min(88,56+value*4)+skill-gap(q,o)*.55+(urgent?32:0),goods.food?'Gather food':'Gather cloth',urgent?'No food left':'Missing '+Object.keys(goods).filter(k=>goods[k]).join(' and '),q,68,{cache:q.id,goods})
 }
 return list.sort((a,b)=>b.score-a.score)
}
function route(s,plan,o,t){
 if(t.report){
  const post=s.camp.items.find(q=>q.id===t.item)
  if(!post)return
  return route(s,plan,o,{...post,key:'report',bay:true})
 }
 if(t.key.startsWith('nap'))return []
 if(t.post)return waypoints(s,plan,o,{x:t.x,z:t.z})
 const a=Math.atan2(o.z-t.z,o.x-t.x)+(t.yard?Math.PI:0)
 for(const offset of [0,1.3,-1.3,Math.PI,2.25,-2.25]){
  const r=t.cut?reach(nodes[t.cut.id])-.48:t.cache?1.18:t.bay||t.establish||t.process?2.66:1.94
  const q=at(t,r*Math.cos(a+offset),r*Math.sin(a+offset))
  if(!clear(s,plan,q.x,q.z,terrain(q.x,q.z)))continue
  if(offset!==-2.25&&[...s.bots,...s.people,...s.players].some(other=>other&&other!==o&&gap(q,other)<.78))continue
  const path=waypoints(s,plan,o,q)
  if(path)return path
 }
 // Four bedrolls can close the inner ring around the fire. Deliver from
 // the outer edge of reach rather than waiting forever with a full pack.
 if(!t.cache&&!t.cut)for(let j=0;j<12;j++){
  const q=at(t,2.6*Math.cos(j*Math.PI/6),2.6*Math.sin(j*Math.PI/6))
  if(!clear(s,plan,q.x,q.z,terrain(q.x,q.z)))continue
  const path=waypoints(s,plan,o,q)
  if(path)return path
 }
 // Tight camps can seal the first grid cell while leaving a local
 // walking route between the storage bins. Let navigation steer out.
 if(!t.cut&&!t.cache&&gap(o,t)<16){
  const r=t.bay||t.process||t.establish?2.66:1.94
  for(let i=0;i<12;i++){
   const q=at(t,r*Math.cos(a+i*Math.PI/6),r*Math.sin(a+i*Math.PI/6))
   if(clear(s,plan,q.x,q.z,terrain(q.x,q.z)))return [q]
  }
 }
}
function release(s,o,m,failed=false,now=0){
 stopTruck(s,null,o,m.task?.truck)
 cancelLoad(s,m)
 if(failed&&m.task){
  m.retry??={};m.retry[m.task.key]=now+600
  m.blocked=true
 }
 delete m.task
 routeCache.delete(o)
 if(o.campDuty&&!o.tactic&&!o.goal&&o.leader==null)forget(o)
 delete o.campDuty;delete o.campWork;delete o.haul;delete o.campCut
}
function complete(s,plan,c,o,m,t){
 const bag=c.stock,item=s.camp.items.find(a=>a.id===t.item&&a.communal)
 if(t.item&&!item||gap(o,t)>3)return
 if(t.collect)return collect(s,o,m,t,item)
 if(t.deliver){
  const msg=deliver(s,o,m,item)
  if(msg&&!Object.keys(m.cargo).length){
   if(m.contract)finishLoad(s,o,m)
   else{delete m.cargo;delete m.dispatched}
  }
  return msg
 }
 if(t.yard&&item?.kind==='mill'&&m.contract?.kind==='mill'&&m.cargo?.planks)return finishLoad(s,o,m)
 if(t.cache){
  m.cargo=gatherForCrew(s,o,s.camp.caches.find(q=>q.id===t.cache),t.goods)
  if(!m.cargo)return
  m.energy=clamp(m.energy-4)
  return 'collected '+(m.cargo.food?'food':'cloth')
 }
 if(t.key.startsWith('drop')){
  if(!m.cargo)return
  const pile=s.camp.items.find(crewPile)
  if(pile&&item!==pile||!pile&&gap(o,c.site)>3)return
  if(m.contract)return finishLoad(s,o,m)
  const moved=[]
  let room=(pile?.capacity||96)-sum(bag)
  for(const [k,n] of Object.entries(m.cargo)){
   const amount=Math.min(n,room)
   if(amount<=0)continue
   bag[k]+=amount;m.cargo[k]-=amount;room-=amount;moved.push(amount+' '+k)
  }
  if(!sum(m.cargo)){delete m.cargo;delete m.dispatched}
  if(!moved.length)return
  s.camp.rev++
  return 'delivered '+moved.join(', ')+(pile?' to stockpile':' to camp')
 }
 if(t.process){
  const def=industries[t.trade]
  if(!item||item.worker!==o.name||m.cargo||!(firmFor(s,t.trade)?.inputs>=def.units))return
  if(t.trade==='smith'&&!s.camp.items.some(q=>q.communal&&q.kind==='fire'&&q.lit))return
  firmFor(s,t.trade).inputs-=def.units
  m.cargo={[def.product]:def.batch}
  item.output[def.product]=(item.output[def.product]||0)+def.batch
  if(t.trade==='smith')c.crafted++
  m.energy=clamp(m.energy-3)
  s.camp.rev++
  return (t.trade==='mill'?'sawed ':'forged ')+def.batch+' '+def.product
 }
 if(t.key==='tools'||t.key==='forge'){
  if(!item||!crewPile(item)||!s.camp.items.some(q=>q.communal&&q.kind==='fire'&&q.lit))return
  if(t.key==='tools'){
   if(c.ironTools||!possible(bag,toolCost))return
   for(const [k,n] of Object.entries(toolCost))bag[k]-=n
   c.ironTools=true;s.camp.rev++
   return 'crafted iron axes and picks'
  }
  if(bag.iron<=(c.ironTools?0:2)||sum(bag)>=item.capacity)return
  bag.iron--;bag.scrap+=2;c.crafted++;s.camp.rev++
  return 'forged 2 scrap from iron'
 }
 if(t.key==='build'||t.establish){
  if(!buildForCrew(s,plan,o,t))return
  m.energy=clamp(m.energy-6)
  return 'built a '+campCatalog[t.kind].name.toLowerCase()
 }
 if(t.key==='fuel'){
  if(!bag.wood||item.fuel>=300)return
  bag.wood--;item.lit=true;item.fuel=Math.min(300,item.fuel+90);s.camp.rev++
  return 'stoked the fire'
 }
 if(t.key==='cook'){
  if(!bag.food||!item.lit||item.fuel<8)return
  bag.food--;bag.meal++;item.fuel-=8;item.lit=item.fuel>0;s.camp.rev++
  return 'cooked a meal'
 }
 if(t.key.startsWith('eat')){
  const food=bag.meal?'meal':'food'
  if(!bag[food])return
  bag[food]--;m.hunger=clamp(m.hunger-(food==='meal'?65:35));m.energy=clamp(m.energy+9)
  return food==='meal'?'ate a hot meal':'had a snack'
 }
 if(t.key.startsWith('bed')||t.key.startsWith('nap')){
  const warm=item&&s.camp.items.some(q=>q.lit&&gap(q,item)<=5)
  m.energy=clamp(m.energy+(warm?86:item?58:39))
  return warm?'rested by the fire':'rested'
 }
 if(t.key==='share'){
  const room=item.capacity-Object.values(item.store).reduce((a,b)=>a+b,0)
  const n=Math.min(12-item.store.wood,room,bag.wood-8-(c.town?.reserve?.wood||c.town?.cost?.wood||0),8)
  if(n<=0)return
  item.store.wood+=n;bag.wood-=n;s.camp.rev++
  return 'stored '+n+' wood for you'
 }
}
function work(s,plan,c,o,m){
 const t=m.task
 if(!t)return
 const now=s.streetTick
 if(t.back){
  o.campDuty=true
  const result=returnTruck(s,plan,o,t)
  if(result)release(s,o,m,result==='skip',now)
  return
 }
 if(t.deliver&&!m.ship||t.collect&&firmFor(s,t.collect)?.request?.from!==t.from){release(s,o,m);return}
 if(t.key.startsWith('drop')&&t.item!==s.camp.items.find(crewPile)?.id){release(s,o,m);return}
 const post=t.trade&&s.camp.items.find(a=>a.id===t.item)
 if((t.trade||t.establish)&&(!industryOn(s,s.players[0])||t.trade&&(post?.worker!==o.name||firmFor(s,t.trade)?.closed))){
  release(s,o,m);return
 }
 const q=t.cache&&s.camp.caches.find(a=>a.id===t.cache)
 if(t.cut&&!standing(s).includes(nodes[t.cut.id])||t.cache&&!q?.ready||t.item&&!s.camp.items.some(a=>a.id===t.item)){
  release(s,o,m);return
 }
 if(m.cargo&&(m.cargo.wood||m.cargo.iron||m.cargo.stone||m.cargo.scrap)&&(t.deliver||t.key.startsWith('drop'))){
  if(byTruck(s,plan,o,t,t,m.cargo,t.deliver?industries[t.deliver].name:'Stockpile')){
   o.campDuty=true
   if(t.truck.phase==='Loading')o.haul=m.cargo.wood?'timber':m.cargo.iron?'iron':m.cargo.stone?'stone':'scrap'
   routeCache.delete(o);delete t.check;return
  }
 }
 let path=routeCache.get(o)
 if(!path){
  path=route(s,plan,o,t)
  if(!path){release(s,o,m,true,now);return}
  routeCache.set(o,path)
 }
 o.campDuty=true
 if(m.cargo&&!t.cut)o.haul=m.cargo.food?'food':m.cargo.iron?'iron':m.cargo.wood?'timber':m.cargo.planks?'planks':m.cargo.stone?'stone':m.cargo.cloth?'cloth':'scrap'
 while(path.length&&gap(o,path[0])<.28)path.shift()
 if(path.length||o.air||o.traverse){
  delete o.campWork
  const to=path[0]||t,d=gap(o,to)
  if(!t.check||t.check.x!==to.x||t.check.z!==to.z||d<t.check.d-.15)t.check={...to,d,since:now}
  if(now-t.check.since>150){release(s,o,m,true,now);return}
  navigate(s,plan,o,to,m.energy<18||m.hunger>=90?3.4:5.45,1/60)
  return
 }
 rest(s,plan,o,1/60)
 if(t.report){
  if(gap(o,post)>3){release(s,o,m,true,now);return}
  o.a=Math.atan2(post.x-o.x,post.z-o.z)
  o.campWork=true
  t.checkIn=(t.checkIn||0)+1
  if(t.checkIn>=22){delete t.report;delete t.check;routeCache.delete(o);delete o.campWork}
  return
 }
 if(t.post){
  o.a=Math.atan2(c.site.x-o.x,o.z-c.site.z)
  release(s,o,m)
  return
 }
 if(gap(o,t)>.1)o.a=Math.atan2(t.x-o.x,o.z-t.z)
 o.campWork=!t.key.startsWith('bed')&&!t.key.startsWith('nap')
 if(t.cut){
  o.campCut=t.cut
  const before=t.cut.gained
  const result=strikeNode(s,o,t.cut,m)
  if(post&&t.cut.gained>before){
   const k=t.cut.kind
   post.output[k]=(post.output[k]||0)+t.cut.gained-before
  }
  if(!result)return
  if(t.cut.gained){m.done++;m.energy=clamp(m.energy-4);remember(c,o,'gathered '+t.cut.gained+' '+t.cut.kind)}
  release(s,o,m,!t.cut.gained,now)
  return
 }
 if(--t.work>0)return
 const message=complete(s,plan,c,o,m,t)
 if(message){m.done++;remember(c,o,message)}
 release(s,o,m,!message,now)
}

export function crewStep(s,plan,p,spawn){
 const c=s.camp.crew,now=s.streetTick
 const tick=now>=c.next||(!c.started&&now===60&&c.town.enabled&&p.companions?.mode==='team')
 if(tick)c.next=now+60
 if(!c.started&&(!tick||!c.enabled))return
 if(tick&&c.enabled&&!c.site){
  c.site=chooseSite(s,plan,p)
  if(!c.site){c.next=now+300;c.phase='Looking for clear land';return}
  c.started=true
 }
 if(!c.started)return
 // If the player developed the clearing before construction started, find
 // a new site. Never relocate a finished camp or take a plot by force.
 if(tick&&c.enabled&&!s.camp.items.some(o=>o.communal)&&(!plot(s,plan,c,'fire')||!plot(s,plan,c,'stockpile'))){
  const replacement=chooseSite(s,plan,p)
  if(replacement){
   for(const o of [...s.bots,...s.people]){
    const m=c.members[o.name]
    if(m?.task&&!m.task.cache)release(s,o,m)
   }
   c.site=replacement
  }
 }
 // New arrivals are ordinary named walkers. Do not fill the sandbox or
 // silently draft a resident from a job, party or team.
 if(!c.arrivals&&tick&&c.enabled){
  c.arrivals=true
  if(!s.people.length&&!p.teams&&!s.sites.length&&!s.cars.length&&p.companions?.mode==='team'&&s.bots.some(o=>!reason(o,p,true))){
   spawn(s,plan,{...c.site,a:Math.PI},2,true)
  }
 }
 const active=industryOn(s,p)
 // Keep room for all 24 residents and the four construction helpers.
 if(tick&&active&&c.ironTools&&!c.apprentices&&c.town.history.length){
  const hands=s.people.filter(o=>!o.resident).length
  const count=Math.min(2,population-s.people.length,population-24-hands)
  if(count>0)spawn(s,plan,{...c.site,a:0},count,true)
  c.apprentices=true
 }
 const free=[],claimed=new Set()
 for(const o of [...s.bots,...s.people]){
  const guide=s.bots.includes(o),why=!c.enabled?'Paused':reason(o,p,guide)
  let m=c.members[o.name]
  if(why){
   if(m){
    if(m.task||o.campDuty)release(s,o,m)
    m.away=why
   }
   continue
  }
  if(!m){
   if(!tick||o.air||o.traverse||gap(o,c.site)>65)continue
   c.members[o.name]=m=newMind(guide?s.bots.indexOf(o):o.id+2)
  }
  delete m.away
  if(tick){
   m.hunger=clamp(m.hunger+.46+(m.task?.cache ? .14 : 0))
   m.energy=clamp(m.energy-(m.task ? .55 : .24)-(m.hunger>=88 ? .32 : 0))
   if(m.task&&!m.cargo&&m.task.score<98&&(m.energy<=14||m.hunger>=90&&(c.stock.meal||c.stock.food))&&
    !/^(bed|nap|eat)/.test(m.task.key))release(s,o,m)
  }
  if(m.task)claimed.add(m.task.key)
  free.push({o,m})
 }
 if(!c.enabled)return
 if(tick){
  const minds=free.map(a=>a.m)
  const items=s.camp.items.filter(o=>o.communal)
  const posts=staff(s,free,active)
  const situation=needs(s,c,items,minds,posts,active)
  situation.sites={}
  situation.taken=reservations(s)
  situation.nodes=standing(s)
  if(!free.length)c.phase='Waiting for free hands'
  // Rotate the first pick. Rank by urgency, role and distance, then reserve
  // exactly one destination. Finishing work rechecks the live inventory.
  const shift=Math.floor(now/60)%Math.max(1,free.length)
  let budget=5
  for(let j=0;j<free.length&&budget>0;j++){
   const {o,m}=free[(j+shift)%free.length]
   if(m.task||o.air||o.traverse)continue
   if(m.retry)for(const key of Object.keys(m.retry))if(m.retry[key]<=now)delete m.retry[key]
   // Keep the captains close to the first building sites. During a
   // funded expansion let the other townsfolk handle long supply trips.
   const lead=m.index<2&&c.town.enabled&&!p.teams&&p.companions?.mode==='team'&&
    (c.town.kit&&p.companions.ideas.some(q=>q.kind==='build')||c.town.current&&(c.town.housingKit||s.sites.some(t=>t.founded&&t.suspended))||c.town.reserve&&c.stock.wood>=8&&c.stock.stone>=3)
   const choices=options(s,plan,o,m,situation,claimed).filter(t=>!lead||m.cargo||!t.cut&&(t.score>=95||!t.cache&&(!t.kind||t.kind==='fire')&&!t.post&&t.key!=='cook'))
   // Keep the center and the approach to the fire clear between jobs.
   if(!choices.length&&!m.cargo&&situation.fire&&(o.tester||m.index<2)&&m.index<6&&gap(o,c.site)<7){
    const [x,z]=[[-3.9,-.2],[3.9,-.2],[-1.6,-3.8],[1.6,-3.8],[-4.7,2.8],[4.7,2.8]][m.index]
    const q=at(c.site,x,z)
    if(gap(o,q)>.56&&!m.retry?.standby&&clear(s,plan,q.x,q.z,terrain(q.x,q.z)))
     choices.push({...q,key:'standby',post:true,label:'Return to camp',why:'Keep the paths clear',score:1})
   }
   for(const task of choices.slice(0,3)){
    if(--budget<0)break
    const path=route(s,plan,o,task)
    if(!path){m.task=task;release(s,o,m,true,now);continue}
    if(task.trade&&!startLoad(s,m,task.trade))continue
    m.task=task;claimed.add(task.key);delete m.blocked
    if(task.cut)situation.taken.add(task.cut.id)
    forget(o);routeCache.set(o,path)
    if(task.goods)for(const k in task.goods)situation.demand[k]=Math.max(0,situation.demand[k]-task.goods[k])
    break
   }
  }
 }
 for(const {o,m} of free)work(s,plan,c,o,m)
}
