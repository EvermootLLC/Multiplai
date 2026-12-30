import {blocked,layout,station,suspendSite} from './evermoot.js?v=keys1'
import {checkLand,locate,touches,approach} from './subdivision.js?v=ward2'
import {frontage} from './frontage.js?v=ward2'
import {streetLinks} from './street-links.js?v=ward2'
import {districtNumber} from './growth-plan.js?v=ward2'
import {width} from './land.js?v=plots1'
import {bill,canMill,firmFor,tradeKinds} from './industry.js?v=freight1'
import {population} from './capacity.js?v=density1'
import {publicWay,hits,metrics,surfaces} from './city.js?v=ward2'
import {plots,active} from './plots.js?v=ward2'
import {address,veto} from './amp-language.js?v=squadflight1'
import {waypoints,requestWalk} from './walk-to.js?v=ward2'
import {observe} from './companions.js?v=keys1'
import {forget} from './navigation.js?v=sides1'

const names=['Pip','Bolt']
const enabled=(c,p)=>c.enabled&&c.town.enabled&&p.companions.mode==='team'
const waitFor=(s,sec)=>s.streetTick+60*sec
const log=(p,line)=>{p.companions.log=[line,...p.companions.log].slice(0,4)}
const available=(s,n,opening=false)=>{
 const o=s.bots[n],m=s.camp.crew.members[o.name]
 return !o.building&&!o.taxi&&!o.fall&&!o.job&&!o.patrol&&!o.goal&&o.owner==null&&o.leader==null&&
  !(o.ride>=0)&&!o.onFinch&&!o.onTransit&&!o.grip&&!o.tactic&&!o.fight&&!o.traverse&&!o.air&&
  !o.support&&!o.campHold&&!['home','wait','come'].includes(o.order)&&
  !m?.cargo&&(!m||m.hunger<75&&m.energy>26&&(!m.task||m.task.post||opening&&m.task.cache))
}
export function townOrder(s,plan,p,a,m){
 const c=s.camp.crew,d=c.town,op=m.lab?.op
 const line=m.text&&!veto(m.text)?address(m.text).line:''
 // Strip both captains before handling a polite request addressed to the pair.
 const order=/^and (?:pip|bolt) /.test(line)?address(line.slice(4)).line:line
 const q=order.replace(/(along (?:the |my |our )?)(?:curved|winding|diagonal|straight)(?: and (?:curved|winding|diagonal|straight))? (?=(?:road|street)s?$)/,'$1')
 if(/^(?:open |show |view )?(?:(?:town )?growth|town plans|town projects|town development)$/.test(q))return 'openGrowth'
 if(op==='visitGrowth'||/^(?:visit|walk to|go to) (?:the )?(?:town project|building site|new town)$/.test(q)){
  const jobs=[d.current,d.parallel,...d.history]
  const target=jobs.find(job=>job&&(m.lab?.lot==null||job.lot===m.lab.lot)&&s.sites.some(t=>t.lot===job.lot))
  const t=target&&s.sites.find(o=>o.lot===target.lot)
  if(!t)return 'No town project yet.'
  const door=t.placement.door
  if(!p.room&&p.car<0&&p.ride<0&&!p.onFinch&&Math.hypot(p.x-door.x,p.z-door.z)<=1.8)
   return t.ready?'At the door. Press E or tap Enter.':'At the site. Wait for construction to finish.'
  // All three stopping points are within the door's 1.8 m interaction
  // radius and clear of the wall, including rotated entrances.
  for(const side of [0,.78,-.78]){
   const end=approach(door,1.18,side)
   if(!requestWalk(s,plan,p,a,end)&&a.walk){
    a.walk.end.project=t.lot
    return 'Walking to '+layout(t).b.name+'.'
   }
  }
  return 'Walk outdoors on foot with a clear route to the site.'
 }
 const neighborhood=/^(?:build|plan|start|develop|grow|add|create|expand) (?:(?:an?|the|our|my|another|one) )?(?:new |entire |more )?(?:neighbou?rhoods?|districts?|suburbs?)(?: along (?:the |my |our )?(?:roads?|streets?))?$/.test(q)
 const along=/^(?:build|develop|grow|expand)(?: (?:the |our |my )?(?:city|town))? along (?:the |my |our )?(?:roads?|streets?)$/.test(q)
 if(/^(?:extend|expand|grow|lengthen|continue|branch|build) (?:(?:the|our|my|a|another|more) )?(?:new |side )?(?:roads?|streets?)(?: network)?$/.test(q)){
  const roads=roadsIn(s)
  if(!roads.length)return 'Draw a starter road or let Town growth start the first street.'
  if(s.city.items.length+1+Number(!!d.current)+Number(!!d.parallel)>160)return 'Erase a drawing to make room for another street.'
  const links=newStreets(s,plan,roads.slice().reverse(),districtNumber(s),/branch|side /.test(q))
  for(const link of links)if(canLay(s,plan,link,true)){
   d.next=0
   return 'Road extended by '+Math.round(metrics(link))+' m. '+(enabled(c,p)?'Crews will survey the new frontage.':'Town growth is paused.')
  }
  return 'No clear route. Leave space beyond a road end or beside an intersection.'
 }
 if(neighborhood&&(/^add |another|more/.test(q)||s.sites.length>=8*d.districts)){
  if(d.districts>=3)return 'All three neighborhoods are planned. Town growth supports up to 24 projects.'
  d.districts++
 }
 const auto=along||neighborhood||/^(?:(?:recruit|lead|form|start) (?:two |2 |separate )?(?:construction |building )?crews|recruit (?:npc |construction )?builders|build in parallel|automate|automate everything|(?:start |resume )?(?:automating|growing|building|developing) (?:a |the |our |my )?town|(?:grow|start|develop|build|automate|establish) (?:a |the |our |my )?(?:town|city)(?: for me| on your own)?|(?:act on|use|follow|do) your (?:own )?(?:ideas|suggestions))$/.test(q)
 const toggle=q.replace(/^(?:turn )?(?:the )?(?:town )?growth (on|off)$/,'$1 town growth')
  .replace(/^turn (on|off) (?:the )?(?:town )?growth$/,'$1 town growth')
  .match(/^(on|off|pause|stop|disable|resume|start|enable) (?:the )?(?:(?:town )?growth|town development|town building|town projects|town automation)$/)
 if(!auto&&!toggle&&op!=='growth')return
 const value=auto|| (toggle?!/^(off|pause|stop|disable)$/.test(toggle[1]):m.lab.value)
 if(typeof value!=='boolean')return 'Choose pause or resume.'
 d.enabled=value
 if(value){
  c.enabled=true;p.companions.mode='team'
  c.next=s.streetTick;d.next=0
  d.status=d.current?'Resuming project':'Checking town needs'
 }else {delete d.cost;delete d.reserve}
 s.camp.rev++
 if(!value)return 'Town growth paused. Camp duties continue when the crew is active.'
 if(s.bots.every(o=>o.leader===0))return 'Town growth on. Say “Dismiss squad” to free Pip and Bolt.'
 if(neighborhood||along)return 'Town growth on. Planning '+d.districts+' neighborhoods along connected streets.'
 return 'Town growth on. Available guides will recruit builders for new projects.'
}

// Public roads are appended to the existing network. The only free-standing
// street is the first one on a blank map. Never reuse a cached, erased link.
const canLay=(s,plan,shape,commit=false)=>publicWay(s,plan,shape,layout,plots,active,commit)
const roadsIn=s=>s.city.items.filter(o=>o.kind==='road')
function* newStreets(s,plan,roads,district,branch){
 if(!roads.length){
  for(const z of [8,43,-48])for(const span of [39,13])for(const x of [33,-20,60,-47]){
   const street={kind:'road',size:5,points:[[x-span,z],[x+span,z]],district}
   if(canLay(s,plan,street))yield street
  }
  return
 }
 const links=streetLinks(roads,branch)
 if(!branch&&district===1){
  for(const street of links)if(canLay(s,plan,street))yield {...street,district}
  return
 }
 // Prefer roomy branches near the first project in this district. Avoid
 // scattering a pair of houses at opposite ends of a long player road.
 const origin=s.sites.find(t=>t.district===district)?.placement||{x:0,z:0}
 const score=street=>{
  const [[x,z],[u,v]]=street.points
  return Math.hypot((x+u)/2-origin.x,(z+v)/2-origin.z)+Math.max(0,68-metrics(street))*1.5
 }
 const options=Array.from(links).filter(q=>canLay(s,plan,q))
 for(const street of options.sort((a,b)=>score(a)-score(b)))yield {...street,district}
}
function* blocks(s,plan,l,house,district){
 const roads=roadsIn(s)
 // Keep later districts together on a new branch. Use available frontage
 // on a player street first in the town centre, including both sides.
 const local=roads.filter(o=>o.district===district)
 const other=roads.filter(o=>o.district!==district)
 const primary=district===1?[...other,...local]:local
 const sources=district===1?roads:[...local.slice().reverse(),...other]
 function* along(list,build=false){
  let budget=80
  for(const road of list){
   for(const lot of frontage(road,l,house)){
    if(!budget--)return
    yield {...lot,street:build?road:null}
   }
  }
 }
 yield* along(primary)
 yield* along(newStreets(s,plan,sources,district,district>1&&!local.length),true)
 if(district>1)yield* along(other)
}
function location(s,plan,idea,n,d){
 const lot=s.city.nextLot||31,id=idea.id,l=layout({lot,id})
 const camp=s.camp.crew.site,district=districtNumber(s)
 let attempts=0,exits
 const guide=s.bots[n]
 for(const {x,z,turn,end,street} of blocks(s,plan,l,id.startsWith('House/'),district)){
  if(s.city.items.length+(street?2:1)+(d.current?1:0)>160)continue
  if(d.bad?.some(o=>o.x===x&&o.z===z&&o.until>s.streetTick))continue
  const a=locate(l,x,z,turn),box=a.exterior
  // Keep the arrival point for new households and the helipad accessible.
  if(touches(box,{x:0,z:8,w:6,d:6})||touches(box,{...camp,w:14,d:14})||touches(box,{x:0,z:-23,w:13,d:13})||
     s.city.plots.some(q=>touches(box,q,2))||s.camp.caches.slice(0,3).some(q=>touches(box,{...q,w:5,d:5})))continue
  if(checkLand(s,box,layout,a.door)||blocked(s,{id,lot,placement:a}))continue
  const start=approach(a.door,.9)
  const path={kind:'path',entranceLot:lot,size:2,points:[[start.x,start.z],end]}
  if(!canLay(s,plan,path))continue
  if(++attempts>10)break
  const goal=approach(a.door,1.9)
  let via
  if(!waypoints(s,plan,guide,goal)){
   if(Math.hypot(guide.x-camp.x,guide.z-camp.z)>6)continue
   // The one-metre route grid can miss the footways between the fire,
   // storage and bedrolls. Validate both legs with full collision checks.
   exits??=[-1,1].flatMap(side=>[-1,1].map(end=>({x:camp.x+side*1.35,z:camp.z+end*4.5})))
    .map(p=>waypoints(s,plan,guide,p)).filter(path=>path?.length)
   for(const out of exits){
    const next=waypoints(s,plan,out.at(-1),goal)
    if(next){via=[...out,...next];break}
   }
   if(!via)continue
  }
  return {placement:{lot,x,z,turn},path,street,via,district}
 }
}
function chooseGuide(s,who,opening=false){
 return [who,1-who].find(n=>available(s,n,opening))
}
// Builders stay ordinary named walkers. Prefer returning partners, then
// nearby volunteers. Use a bounded roster even after a pause or a reload.
function recruit(s,plan,t,spawn){
 const c=s.camp.crew,lead=s.bots[t.bot],crew=t.crew??=[]
 if(crew.length>=2)return
 const willing=o=>{
  const m=c.members[o.name]
  return !o.resident&&!o.building&&!tradeKinds.some(k=>{const f=firmFor(s,k);return f?.manualHire&&f.employee===o.id})&&!o.atWork&&!o.fall&&!o.fight&&!o.tactic&&!o.campHold&&
   !o.patrol&&!o.goal&&o.leader==null&&o.owner==null&&!o.job&&!o.grip&&!o.air&&!o.traverse&&
   !(o.ride>=0)&&!o.onFinch&&!o.onTransit&&!o.boarding&&!o.transit&&!o.support&&
   (!m||!m.cargo&&m.hunger<80&&m.energy>22&&(!m.task||m.task.post||o.builder!=null&&m.task.cache))
 }
 const score=o=>(c.members[o.name]?.trade?50:0)+(o.builder===t.bot?0:o.builder!=null?12:25)+Math.hypot(o.x-lead.x,o.z-lead.z)
 const free=s.people.filter(willing).filter(o=>Math.hypot(o.x-lead.x,o.z-lead.z)<85)
  .sort((a,b)=>score(a)-score(b)||a.id-b.id)
 const room=4-s.people.filter(o=>o.hiredBuilder).length
 // Leave room for a workplace's two employees.
 const need=Math.min(room,2-crew.length-free.length,population-s.people.length-2)
 if(need>0){
  const first=s.people.length
  spawn(s,plan,lead,need,true)
  for(const o of s.people.slice(first)){o.hiredBuilder=true;free.push(o)}
 }
 for(const o of free.slice(0,2-crew.length)){
  forget(o);o.building=true;o.builder=t.bot;crew.push(o.id)
 }
}
export function beforeSite(s,p){
 const c=s.camp.crew,d=c.town
 if(!d.current)return
 for(const t of s.sites){
  if(t.founded&&!t.ready&&!t.suspended&&(!enabled(c,p)||s.bots[t.bot].fall||p.teams||s.field?.battle?.start)){
   suspendSite(s,t)
   d.status='Construction on hold'
  }
 }
}
const onStreet=(s,point)=>s.city.items.some(o=>o.kind==='road'&&hits(o,point))
// Match the one-metre navigation grid. A path can reach a street through
// another path, a walking area, or a crossing between two stroke samples.
// Inspect each occupied walkway component only once per drawing revision.
function checkEntrances(s,d){
 if(d.checkedRev===s.city.rev)return
 d.checkedRev=s.city.rev
 if(!d.history.length)return
 const map=surfaces(s.city)
 const span=width+1,offsets=[-1,1,-span,span]
 let labels
 function connected(point){
  if(!map)return false
  const start=map.index(...point)
  if(map.road[start])return true
  if(!map.walk[start])return false
  labels??=new Uint8Array(map.walk.length)
  if(labels[start])return labels[start]===2
  const cells=[start]
  labels[start]=1
  let reaches=false
  for(const i of cells){
   if(map.road[i])reaches=true
   for(const offset of offsets){
    const j=i+offset
    if(map.walk[j]&&!labels[j]){
     labels[j]=1
     cells.push(j)
    }
   }
  }
  if(reaches)for(const i of cells)labels[i]=2
  return reaches
 }
 for(const record of d.history)if(record.entrance)record.paved=connected(record.entrance)
}
function finish(s,plan,p,c,d,job,t){
 if(job===d.current){d.current=d.parallel;delete d.parallel}
 else delete d.parallel
 d.next=waitFor(s,1)
 if(!t){
  if(job.kit&&job.relocate)d[job.housing?'housingKit':'kit']=job.cost
  else for(const [k,v] of Object.entries(job.cost))c.stock[k]+=v
  s.camp.rev++
  if(!job.relocate){
   p.companions.snoozed??={}
   p.companions.snoozed[job.key]=waitFor(s,300)
  }
  d.status=job.relocate?'Trying another site':'Cancelled · materials returned'
  return
 }
 // Do not resurrect a road the player removed while the crew was working.
 const paved=onStreet(s,job.path.points.at(-1))&&canLay(s,plan,job.path,true)
 if(!paved)delete d.checkedRev
 d.history.unshift({materials:job.cost,courier:t.freight?.by,truck:t.freight?.truck?.unloaded?t.freight.truck.id:undefined,starter:job.kit,district:t.district,name:job.name,lot:t.lot,by:names[t.bot],paved,entrance:job.path.points[0]})
 d.history.length=Math.min(30,d.history.length)
 d.status=job.name+' ready'
 log(p,names[t.bot]+' finished '+job.name+(paved?' and connected the entrance.':'.'))
}
function manage(s,plan,p,c,d,job,spawn){
 const t=s.sites.find(t=>t.lot===job.lot)
 if(!t||t.ready){finish(s,plan,p,c,d,job,t);return}
 if(t.suspended){
  delete job.stuck
  if(!enabled(c,p)||p.teams||s.field?.battle?.start)return
  const n=chooseGuide(s,t.bot,true)
  if(n==null){d.status='Waiting for a free guide';return}
  t.bot=n;delete t.suspended
  const o=s.bots[n]
  forget(o);o.building=true;t.travel=0
 }
 recruit(s,plan,t,spawn)
 const lead=names[t.bot]
 d.status=t.blocked?'Blocked by '+t.obstruction.label:t.ticks?lead+' building · '+Math.floor(t.ticks/3.6)+'%':lead+' walking to site'
 if(t.blocked||(!t.ticks&&(t.travel>1800||t.freight&&!t.freight.arrived&&t.freight.elapsed>3600))){
  job.stuck??=s.streetTick
  if(s.streetTick-job.stuck>=600){
   const {x,z}=t.placement
   d.bad=[{x,z,until:waitFor(s,180)},...(d.bad||[]).slice(0,4)]
   job.relocate=true
   station(s,plan,p,{op:'cancelBuild',value:t.id,lot:t.lot,bot:t.bot})
   if(!s.sites.includes(t))finish(s,plan,p,c,d,job,null)
  }
 }else delete job.stuck
}

// Survey once a second. Each lot owns its crew and its own paid materials.
// Re-survey after the first reservation so the second sees the updated map.
export function grow(s,plan,p,spawn){
 const c=s.camp.crew,d=c.town,now=s.streetTick
 for(const job of [d.current,d.parallel])if(job)manage(s,plan,p,c,d,job,spawn)
 checkEntrances(s,d)
 const paired=!!d.current
 propose(s,plan,p,c,d,now,spawn)
 if(!paired&&d.current){
  observe(s,p)
  propose(s,plan,p,c,d,now,spawn)
 }
}
function propose(s,plan,p,c,d,now,spawn){
 const clear=()=>{delete d.cost;delete d.idea;delete d.due}
 const pause=message=>{
  clear();delete d.reserve
  d.status=message
 }
 if(!enabled(c,p))return pause('Town growth paused')
 if(p.teams||s.field?.battle?.start)return pause('Squads on duty')
 if(s.sites.some(t=>!t.ready&&!t.founded))return pause('Waiting for construction')
 // While a crew builds, gather for the next workplace and home together.
 // Demand is a target only. Subtract actual costs once, on reservation.
 const milled=canMill(s),reserve=milled?{wood:2,planks:8,stone:5,scrap:1}:{wood:10,stone:5,scrap:1}
 if(d.current)d.reserve=reserve
 else delete d.reserve
 if(d.parallel){clear();return}
 if(now<d.next)return
 const idea=p.companions.ideas.find(o=>o.kind==='build')
 if(!idea){
  if(d.current){clear();return}
  const staffing=p.companions.ideas.find(o=>o.key==='staffing')
  if(staffing)return pause(staffing.headline)
  return pause(s.sites.length>=30?'All 30 sites occupied':s.sites.length>=d.districts*8?'Neighborhoods complete':s.sites.length?'Watching for new needs':'Waiting for a suggestion')
 }
 const housing=idea.id==='House/cottage'&&!!d.housingKit
 const kit=housing?d.housingKit:!idea.id.startsWith('House/')&&d.kit
 if(d.idea?.key!==idea.key){
  d.idea={key:idea.key,headline:idea.headline,why:idea.why,who:idea.who,id:idea.id}
  d.due=waitFor(s,d.current?0:2)
 }
 if(!c.site){d.status='Looking for a camp clearing';return}
 if(!kit){
  d.cost=bill(idea.id,milled)
  if(!idea.id.startsWith('House/'))d.reserve=reserve
  if(!s.camp.items.some(q=>q.communal&&q.kind==='stockpile')){
   d.status='Building the crew stockpile';return
  }
  if(!s.camp.items.some(q=>q.communal&&q.kind==='fire'&&q.lit)){
   d.status=c.phase==='Rekindle the fire'?'Rekindling the fire':'Waiting for campfire';return
  }
  if(!c.ironTools){d.status=c.stock.iron<2?'Mining iron for tools':'Preparing iron tools';return}
  const missing=Object.entries(d.cost).filter(([k,n])=>c.stock[k]<n+(k==='wood'?3:0))
  if(missing.length){d.status='Collecting '+missing.map(([k])=>k).join(' and ');return}
 }else delete d.cost
 if(now<d.due){d.status='Starting in '+Math.ceil((d.due-now)/60)+' s';return}
 const n=chooseGuide(s,idea.who,true)
 if(n==null){d.status='Waiting for a free guide';return}
 if(s.city.items.length+(d.current?2:1)>160){d.status='Drawing limit · erase a stroke';d.next=waitFor(s,5);return}
 const q=location(s,plan,idea,n,d)
 if(!q){d.next=waitFor(s,5);d.status='No clear site · retrying';return}
 const msg=station(s,plan,p,{op:'blueprint',value:idea.id,bot:n},q.placement)
 const t=s.sites.find(t=>t.lot===q.placement.lot)
 if(!t){d.status=msg;d.next=waitFor(s,5);return}
 // Reserve the street once, after the site is accepted. The second crew
 // surveys the committed stroke and its own footprint in this same tick.
 if(q.street)canLay(s,plan,q.street,true)
 t.founded=true;t.district=q.district
 if(q.via){t.via=q.via;t.routeRev=s.city.rev}
 const name=layout(t).b.name,supplies=kit||d.cost
 if(kit)delete d[housing?'housingKit':'kit']
 else{
  for(const [k,v] of Object.entries(supplies))c.stock[k]-=v
  t.freight={boards:supplies.planks||0,stage:'stockpile'}
  s.camp.rev++
 }
 d[d.current?'parallel':'current']={...d.idea,lot:t.lot,name,cost:supplies,kit:!!kit,housing,district:q.district,path:q.path}
 recruit(s,plan,t,spawn)
 clear()
 d.status=names[n]+' walking to site'
 log(p,names[n]+' started '+name+(t.crew.length?' with '+t.crew.map(id=>s.people[id].name).join(' and '):'')+'.')
}
