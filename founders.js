import {blocked,layout,station,suspendSite} from './evermoot.js?v=sprout1'
import {checkLand,locate,touches,approach} from './subdivision.js?v=settle1'
import {publicWay} from './city.js?v=settle1'
import {plots,active} from './plots.js?v=settle1'
import {address,veto} from './amp-language.js?v=squadflight1'
import {waypoints,requestWalk} from './walk-to.js?v=settle1'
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
  const t=s.sites.find(o=>o.lot===(d.current?.lot??d.history[0]?.lot))
  if(!t)return 'No town project yet.'
  for(const side of [2,-2,0]){
   const end=approach(t.placement.door,3.5,side)
   if(Math.hypot(p.x-end.x,p.z-end.z)<.7)return 'You are at the project.'
   if(!requestWalk(s,plan,p,a,end)&&a.walk){
    a.walk.end.project=t.lot
    return 'Walking to '+layout(t).b.name+'.'
   }
  }
  return 'Walk outdoors on foot with a clear route to the site.'
 }
 const auto=/^(?:automate|automate everything|(?:start |resume )?(?:automating|growing|building|developing) (?:a |the |our |my )?town|(?:grow|start|develop|build|automate|establish) (?:a |the |our |my )?(?:town|city)(?: for me| on your own)?|(?:act on|use|follow|do) your (?:own )?(?:ideas|suggestions))$/.test(q)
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
 }else delete d.cost
 s.camp.rev++
 return value?'Town growth on. Pip and Bolt will act on their suggestions.':'Town growth paused. Camp duties continue when the crew is active.'
}

// Work along one street, facing entrances inwards. Prefer existing road
// segments, then try clear frontages on both sides of a new avenue.
function* blocks(s,d,house){
 const directions=house?[0,2]:[2,0]
 for(const road of s.city.items){
  if(road.kind!=='road'||road.public)continue
  for(let i=1;i<road.points.length;i++){
   const [x,z]=road.points[i-1],[u,v]=road.points[i]
   if(Math.abs(z-v)<.5&&Math.abs(x-u)>=16)for(const turn of directions)yield {x:(x+u)/2,z,turn,offset:road.size/2+4.5,existing:true}
   if(Math.abs(x-u)<.5&&Math.abs(z-v)>=16)for(const turn of [1,3])yield {x,z:(z+v)/2,turn,offset:road.size/2+4.5,existing:true}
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
function location(s,plan,idea,n,d){
 const lot=s.city.nextLot||31,id=idea.id,l=layout({lot,id})
 const camp=s.camp.crew.site
 let attempts=0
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
   const edges=s.city.items.filter(o=>o.public&&o.kind==='road'&&o.points[0][1]===b.z).flatMap(o=>o.points.map(q=>q[0]))
   const lo=edges.length?Math.min(...edges):b.x-13,hi=edges.length?Math.max(...edges):b.x+13
   if(!edges.length)street=road(lo,hi,b.z)
   else if(b.x<lo)street=road(b.x-13,lo,b.z)
   else if(b.x>hi)street=road(hi,b.x+13,b.z)
   if(street&&(!canLay(s,plan,street)||s.city.items.some(o=>!o.public&&o.kind==='road'&&o.points.some(([x,z])=>Math.abs(z-b.z)<4&&x>=street.points[0][0]&&x<=street.points[1][0]))))continue
  }
  if(!waypoints(s,plan,s.bots[n],approach(a.door,1.9)))continue
  return {placement:{lot,x,z,turn},path,street}
 }
}
function cost(id){
 return id.startsWith('House/')?{wood:5,stone:2}:{wood:5,stone:3,scrap:1}
}
function chooseGuide(s,who,opening=false){
 return [who,1-who].find(n=>available(s,n,opening))
}
export function beforeSite(s,p){
 const c=s.camp.crew,d=c.town
 if(!d.current)return
 const t=s.sites.find(t=>t.lot===d.current.lot)
 if(t&&!t.ready&&!t.suspended&&(!enabled(c,p)||s.bots[t.bot].fall||p.teams||s.field?.battle?.start)){
  suspendSite(s,t)
  d.status='Construction on hold'
 }
}
function finish(s,plan,p,c,d,t){
 const job=d.current
 delete d.current
 d.next=waitFor(s,2)
 if(!t){
  if(job.kit&&job.relocate)d.kit=job.cost
  else for(const [k,v] of Object.entries(job.cost))c.stock[k]+=v
  if(!job.relocate){
   p.companions.snoozed??={}
   p.companions.snoozed[job.key]=waitFor(s,300)
  }
  d.status=job.relocate?'Trying another site':'Cancelled · materials returned'
  return
 }
 const paved=(!job.street||canLay(s,plan,job.street,true))&&canLay(s,plan,job.path,true)
 if(job.street&&paved)d.lane=job.street.points[0][1]
 d.history.unshift({name:job.name,lot:t.lot,by:names[t.bot],paved})
 d.history.length=Math.min(30,d.history.length)
 d.status=job.name+' ready'
 log(p,names[t.bot]+' finished '+job.name+(paved?' and connected the entrance.':'.'))
}
function manage(s,plan,p,c,d){
 const job=d.current,t=s.sites.find(t=>t.lot===job.lot)
 if(!t||t.ready){finish(s,plan,p,c,d,t);return}
 if(t.suspended){
  if(!enabled(c,p)||p.teams||s.field?.battle?.start)return
  const n=chooseGuide(s,t.bot)
  if(n==null){d.status='Waiting for a free guide';return}
  t.bot=n;delete t.suspended
  const o=s.bots[n]
  forget(o);o.building=true;t.travel=0
 }
 const lead=names[t.bot]
 d.status=t.blocked?'Blocked by '+t.obstruction.label:t.ticks?lead+' building · '+Math.floor(t.ticks/3.6)+'%':lead+' walking to site'
 if(t.blocked||(!t.ticks&&t.travel>1800)){
  job.stuck??=s.streetTick
  if(s.streetTick-job.stuck>=600){
   const {x,z}=t.placement
   d.bad=[{x,z,until:waitFor(s,180)},...(d.bad||[]).slice(0,4)]
   job.relocate=true
   station(s,plan,p,{op:'cancelBuild',value:t.id,lot:t.lot,bot:t.bot})
   if(!s.sites.includes(t))finish(s,plan,p,c,d,null)
  }
 }else delete job.stuck
}

// Called after the same town survey that populates Companions. Ignore
// personal decisions (leases, purchases, wages, rewards and travel).
export function grow(s,plan,p){
 const c=s.camp.crew,d=c.town,now=s.streetTick
 if(d.current){manage(s,plan,p,c,d);return}
 const pause=message=>{
  delete d.cost;delete d.idea;delete d.due
  d.status=message
 }
 if(!enabled(c,p))return pause('Town growth paused')
 if(p.teams||s.field?.battle?.start)return pause('Squads on duty')
 if(s.sites.some(t=>!t.ready))return pause('Waiting for construction')
 if(now<d.next)return
 const idea=p.companions.ideas.find(o=>o.kind==='build')
 if(!idea)return pause(s.sites.length>=30?'All 30 sites occupied':s.sites.length?'Watching for new needs':'Waiting for a suggestion')
 if(d.idea?.key!==idea.key){
  d.idea={key:idea.key,headline:idea.headline,why:idea.why,who:idea.who,id:idea.id}
  d.due=waitFor(s,d.kit?2:3)
 }
 if(!c.site){d.status='Looking for a camp clearing';return}
 // Send one guide on ahead. They may hand off an uncollected cache,
 // never abandon cargo or take a worker away from food, rest or orders.
 const opening=!!d.kit
 if(!opening){
  d.cost=cost(idea.id)
  if(!s.camp.items.some(q=>q.communal&&q.kind==='fire'&&q.lit)){
   d.status=c.phase==='Rekindle the fire'?'Rekindling the fire':'Waiting for campfire';return
  }
  const missing=Object.entries(d.cost).filter(([k,n])=>c.stock[k]<n+(k==='wood'?3:0))
  if(missing.length){d.status='Collecting '+missing.map(([k])=>k).join(' and ');return}
 }
 if(now<d.due){d.status='Starting in '+Math.ceil((d.due-now)/60)+' s';return}
 const n=chooseGuide(s,idea.who,opening)
 if(n==null){d.status='Waiting for a free guide';return}
 const q=location(s,plan,idea,n,d)
 if(!q){d.next=waitFor(s,5);d.status='No clear site · retrying';return}
 const msg=station(s,plan,p,{op:'blueprint',value:idea.id,bot:n},q.placement)
 const t=s.sites.find(t=>t.lot===q.placement.lot)
 if(!t){d.status=msg;d.next=waitFor(s,5);return}
 t.founded=true
 const name=layout(t).b.name
 const supplies=d.kit||d.cost
 if(opening)delete d.kit
 else for(const [k,v] of Object.entries(supplies))c.stock[k]-=v
 d.current={...d.idea,lot:t.lot,name,cost:supplies,kit:opening,street:q.street,path:q.path}
 delete d.cost;delete d.idea;delete d.due
 d.status=names[n]+' walking to site'
 log(p,names[n]+' started '+name+'.')
}
