import {blocked,layout,station,suspendSite} from './evermoot.js?v=guild3'
import {checkLand,locate,touches,approach} from './subdivision.js?v=settle1'
import {publicWay,hits} from './city.js?v=settle1'
import {plots,active} from './plots.js?v=settle1'
import {address,veto} from './amp-language.js?v=squadflight1'
import {waypoints,requestWalk} from './walk-to.js?v=settle1'
import {observe} from './companions.js?v=guild3'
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
 const q=m.text&&!veto(m.text)?address(m.text).line.replace(/^(?:pip and |and )?bolt /,''):''
 if(/^(?:open |show |view )?(?:town growth|town plans|town projects|town development)$/.test(q))return 'openGrowth'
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
 const auto=/^(?:(?:recruit|lead|form|start) (?:two |2 |separate )?(?:construction |building )?crews|recruit (?:npc |construction )?builders|build in parallel|automate|automate everything|(?:start |resume )?(?:automating|growing|building|developing) (?:a |the |our |my )?town|(?:grow|start|develop|build|automate|establish) (?:a |the |our |my )?(?:town|city)(?: for me| on your own)?|(?:act on|use|follow|do) your (?:own )?(?:ideas|suggestions))$/.test(q)
 const toggle=q.replace(/^turn (?:the )?(?:town )?growth (on|off)$/,'$1 town growth')
  .replace(/^turn (on|off) (?:the )?(?:town )?growth$/,'$1 town growth')
  .match(/^(on|off|pause|stop|disable|resume|start|enable) (?:the )?(?:town growth|town development|town building|town projects|town automation)$/)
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
 return 'Town growth on. Available guides will recruit builders for new projects.'
}

// Work along one street, facing entrances inwards. Prefer existing road
// segments, then try clear frontages on both sides of a new avenue.
function* blocks(s,d,house){
 const directions=house?[0,2]:[2,0]
 // Coalesce straight strokes so sampling is independent of pointer speed.
 // Keep room in the search budget for fallback lanes on crowded maps.
 let budget=60
 frontage:for(const road of s.city.items){
  if(road.kind!=='road'||road.public)continue
  const pts=road.points
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i]
   const axis=Math.abs(a[1]-b[1])<.5?0:Math.abs(a[0]-b[0])<.5?1:-1
   if(axis<0)continue
   const sign=Math.sign(b[axis]-a[axis])
   while(i+1<pts.length&&Math.abs(a[1-axis]-pts[i+1][1-axis])<.5&&
     (pts[i+1][axis]-pts[i][axis])*sign>0)i++
   const half=Math.abs(pts[i][axis]-a[axis])/2
   for(let delta=0;delta<=half-8;delta+=26){
    for(const gap of delta?[delta,-delta]:[0]){
     const center=(a[axis]+pts[i][axis])/2+gap
     const [x,z]=axis?[a[0],center]:[center,a[1]]
     for(const turn of axis?[1,3]:directions){
      if(!budget--)break frontage
      yield {x,z,turn,offset:road.size/2+4.5,existing:true}
     }
    }
   }
  }
 }
 const lane=d.lane??8
 for(const z of [lane,lane+35,lane-35,lane+70,lane-70]){
  for(const x of [33,7,-20,60,-47,87,-74,-101]){
   for(const turn of directions)yield {x,z,turn,offset:7}
  }
 }
}
const road=(x,u,z)=>({kind:'road',size:5,points:[[x,z],[u,z]]})
const canLay=(s,plan,shape,commit=false)=>publicWay(s,plan,shape,layout,plots,active,commit)
function extension(s,x,z){
 const edges=s.city.items.filter(o=>o.public&&o.kind==='road'&&o.points[0][1]===z).flatMap(o=>o.points.map(q=>q[0]))
 if(!edges.length)return road(x-13,x+13,z)
 const lo=Math.min(...edges),hi=Math.max(...edges)
 if(x<lo)return road(x-13,lo,z)
 if(x>hi)return road(hi,x+13,z)
}
function location(s,plan,idea,n,d){
 const lot=s.city.nextLot||31,id=idea.id,l=layout({lot,id})
 const camp=s.camp.crew.site
 let attempts=0,exits
 const guide=s.bots[n]
 for(const b of blocks(s,d,id.startsWith('House/'))){
  if(++attempts>140)break
  const {turn,offset}=b,k=offset+l.exterior.d/2
  const x=b.x+[0,-k,0,k][turn],z=b.z+[k,0,-k,0][turn]
  if(d.bad?.some(o=>o.x===x&&o.z===z&&o.until>s.streetTick))continue
  const a=locate(l,x,z,turn),box=a.exterior
  if(touches(box,{...camp,w:14,d:14})||touches(box,{x:0,z:-23,w:13,d:13})||
     s.city.plots.some(q=>touches(box,q,2))||s.camp.caches.slice(0,3).some(q=>touches(box,{...q,w:5,d:5})))continue
  if(checkLand(s,box,layout,a.door)||blocked(s,{id,lot,placement:a}))continue
  const start=approach(a.door,.9),end=approach(a.door,offset)
  const path={kind:'path',size:2,points:[[start.x,start.z],[end.x,end.z]]}
  if(!canLay(s,plan,path))continue
  let street
  if(!b.existing){
   street=extension(s,b.x,b.z)
   if(street&&(!canLay(s,plan,street)||s.city.items.some(o=>!o.public&&o.kind==='road'&&o.points.some(([x,z])=>Math.abs(z-b.z)<4&&x>=street.points[0][0]&&x<=street.points[1][0]))))continue
  }
  const goal=approach(a.door,1.9)
  let via
  if(!waypoints(s,plan,guide,goal)){
   if(!b.existing||Math.hypot(guide.x-camp.x,guide.z-camp.z)>6)continue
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
  return {placement:{lot,x,z,turn},path,street,via}
 }
}
function cost(id){
 return id.startsWith('House/')?{wood:5,stone:2}:{wood:5,stone:3,scrap:1}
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
  return !o.resident&&!o.building&&!o.atWork&&!o.fall&&!o.fight&&!o.tactic&&!o.campHold&&
   !o.patrol&&!o.goal&&o.leader==null&&o.owner==null&&!o.job&&!o.grip&&!o.air&&!o.traverse&&
   !(o.ride>=0)&&!o.onFinch&&!o.onTransit&&!o.boarding&&!o.transit&&!o.support&&
   (!m||!m.cargo&&m.hunger<80&&m.energy>22&&(!m.task||m.task.post||o.builder!=null&&m.task.cache))
 }
 const score=o=>(o.builder===t.bot?0:o.builder!=null?12:25)+Math.hypot(o.x-lead.x,o.z-lead.z)
 const free=s.people.filter(willing).filter(o=>Math.hypot(o.x-lead.x,o.z-lead.z)<85)
  .sort((a,b)=>score(a)-score(b)||a.id-b.id)
 const room=4-s.people.filter(o=>o.hiredBuilder).length
 const need=Math.min(room,2-crew.length-free.length)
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
// Recheck completed entrances after erase, undo or redraw. A single path
// from the doorstep must still reach pavement to count as connected.
function checkEntrances(s,d){
 if(d.checkedRev===s.city.rev)return
 d.checkedRev=s.city.rev
 for(const record of d.history){
  if(!record.entrance)continue
  const point=record.entrance
  record.paved=onStreet(s,point)||s.city.items.some(o=>o.kind==='path'&&hits(o,point)&&
   o.points.some(end=>onStreet(s,end)))
 }
}
function finish(s,plan,p,c,d,job,t){
 if(job===d.current){d.current=d.parallel;delete d.parallel}
 else delete d.parallel
 d.next=waitFor(s,1)
 if(!t){
  if(job.kit&&job.relocate)d[job.housing?'housingKit':'kit']=job.cost
  else for(const [k,v] of Object.entries(job.cost))c.stock[k]+=v
  if(!job.relocate){
   p.companions.snoozed??={}
   p.companions.snoozed[job.key]=waitFor(s,300)
  }
  d.status=job.relocate?'Trying another site':'Cancelled · materials returned'
  return
 }
 // The other crew may already have connected the same frontage.
 const end=job.path.points.at(-1)
 const street=job.street&&!onStreet(s,end)&&extension(s,t.placement.x,job.street.points[0][1])
 // Revalidate before committing either stroke. Never draw a path to a
 // deleted street or replace a shared street the player has just erased.
 const room=s.city.items.length+(street?2:1)<=160
 const paved=room&&canLay(s,plan,job.path)&&(!street||canLay(s,plan,street,true))&&
  onStreet(s,end)&&canLay(s,plan,job.path,true)
 if(street&&paved)d.lane=street.points[0][1]
 if(d.current?.street&&onStreet(s,d.current.path.points.at(-1)))delete d.current.street
 d.history.unshift({name:job.name,lot:t.lot,by:names[t.bot],paved,entrance:job.path.points[0]})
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
 if(t.blocked||(!t.ticks&&t.travel>1800)){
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
 if(d.current)d.reserve={wood:10,stone:5,scrap:1}
 else delete d.reserve
 if(d.parallel){clear();return}
 if(now<d.next)return
 const idea=p.companions.ideas.find(o=>o.kind==='build')
 if(!idea){
  if(d.current){clear();return}
  return pause(s.sites.length>=30?'All 30 sites occupied':s.sites.length?'Watching for new needs':'Waiting for a suggestion')
 }
 const housing=idea.id==='House/cottage'&&!!d.housingKit
 const kit=housing?d.housingKit:!idea.id.startsWith('House/')&&d.kit
 if(d.idea?.key!==idea.key){
  d.idea={key:idea.key,headline:idea.headline,why:idea.why,who:idea.who,id:idea.id}
  d.due=waitFor(s,d.current?0:2)
 }
 if(!c.site){d.status='Looking for a camp clearing';return}
 if(!kit){
  d.cost=cost(idea.id)
  if(!idea.id.startsWith('House/'))d.reserve={wood:10,stone:5,scrap:1}
  if(!s.camp.items.some(q=>q.communal&&q.kind==='fire'&&q.lit)){
   d.status=c.phase==='Rekindle the fire'?'Rekindling the fire':'Waiting for campfire';return
  }
  const missing=Object.entries(d.cost).filter(([k,n])=>c.stock[k]<n+(k==='wood'?3:0))
  if(missing.length){d.status='Collecting '+missing.map(([k])=>k).join(' and ');return}
 }else delete d.cost
 if(now<d.due){d.status='Starting in '+Math.ceil((d.due-now)/60)+' s';return}
 const n=chooseGuide(s,idea.who,true)
 if(n==null){d.status='Waiting for a free guide';return}
 const q=location(s,plan,idea,n,d)
 if(!q){d.next=waitFor(s,5);d.status='No clear site · retrying';return}
 const msg=station(s,plan,p,{op:'blueprint',value:idea.id,bot:n},q.placement)
 const t=s.sites.find(t=>t.lot===q.placement.lot)
 if(!t){d.status=msg;d.next=waitFor(s,5);return}
 t.founded=true
 if(q.via){t.via=q.via;t.routeRev=s.city.rev}
 const name=layout(t).b.name,supplies=kit||d.cost
 if(kit)delete d[housing?'housingKit':'kit']
 else for(const [k,v] of Object.entries(supplies))c.stock[k]-=v
 d[d.current?'parallel':'current']={...d.idea,lot:t.lot,name,cost:supplies,kit:!!kit,housing,street:q.street,path:q.path}
 recruit(s,plan,t,spawn)
 clear()
 d.status=names[n]+' walking to site'
 log(p,names[n]+' started '+name+(t.crew.length?' with '+t.crew.map(id=>s.people[id].name).join(' and '):'')+'.')
}
