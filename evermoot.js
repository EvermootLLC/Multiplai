import {library} from './evermoot-data.js?v=ebs1'
import {navigate,forget} from './navigation.js?v=ebs1'
import {clear,resetMotion} from './traversal.js?v=ebs1'
export {library}
const cache=new Map()
export function layout(site){
 const key=site.lot+site.id
 if(cache.has(key))return cache.get(key)
 const b=library.find(o=>o.id===site.id),[width,depth]=b.size
 const scale=Math.min(1,26/depth),cx=site.lot?-22:22
 const point=([x,z])=>({x:cx+width/2-x,z:11+(depth-z)*scale})
 const rect=([x,z,w,d])=>({...point([x+w/2,z+d/2]),w,d:d*scale})
 const walls=[],seen=new Set()
 function edge(axis,fixed,start,len){
  const cuts=b.doors.filter(([a,x,z])=>a===(axis==='z'?'y':'x')&&(a==='x'?z:x)===fixed)
  for(let i=start;i<start+len;i+=.25){
   const id=[axis,fixed,i].join()
   if(seen.has(id)||cuts.some(([,x,z,w])=>Math.abs(i+.125-(axis==='x'?x:z))<w/2))continue
   seen.add(id)
   const last=walls.at(-1)
   if(last&&last.axis===axis&&last.fixed===fixed&&last.end===i)last.end+=.25
   else walls.push({axis,fixed,start:i,end:i+.25})
  }
 }
 for(const [x,z,w,d] of b.rooms){
  for(const v of [z,z+d])edge('x',v,x,w)
  for(const u of [x,x+w])edge('z',u,z,d)
 }
 const segments=walls.map(({axis,fixed,start,end})=>rect(axis==='x'?[start,fixed-.06,end-start,.12]:[fixed-.06,start,.12,end-start]))
 const props=b.props.map(([type,...a])=>({type,...rect(a)}))
 const blocks=[...segments,...props].map(o=>['ebs',o.x,o.z,o.w,o.d,o.type?1.3:3.2,scale])
 const door=point([b.entry,depth])
 const data={b,door,blocks,segments,props,rooms:b.rooms.map(rect),bounds:rect([0,0,width,depth]),
  uses:b.uses.map(([action,at,worker,result,effect])=>({action,...point(at),worker,result,effect})),
  team:b.team.map(([action,path,yaw])=>({action,path:[door,...path.map(point)],a:-yaw}))}
 cache.set(key,data)
 return data
}
export function syncSites(plan,sites=[]){
 const key=sites.filter(t=>t.ready).map(t=>t.lot+t.id).join('|')
 if((plan.siteKey||'')===key)return
 plan.siteKey=key
 for(let i=plan.blocks.length-1;i>=0;i--)if(plan.blocks[i][0]==='ebs')plan.blocks.splice(i,1)
 for(const t of sites)if(t.ready)plan.blocks.push(...layout(t).blocks)
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function blocked(s,t){
 const o=layout(t).bounds
 return [...s.cars,s.crate,...s.props,...s.players,...s.people,...s.bots].some(q=>{
  const r=q?.model?2.9:.45
  return q&&Math.abs(q.x-o.x)<o.w/2+r&&Math.abs(q.z-o.z)<o.d/2+r
 })
}
function release(s,t){
 const b=s.bots[t.bot]
 delete b.building;delete b.atWork;b.owner=null;forget(b)
}
export function nearest(s,p){
 if(p.car>=0||p.ride>=0||p.fall||p.air||p.traverse)return
 let best=.98,hit
 for(const t of s.sites||[])if(t.ready){
  const {uses,blocks}=layout(t)
  for(const [index,u] of uses.entries()){
   const d=dist(p,u)
   if(d>=best)continue
   if(blocks.some(([,x,z,w,h])=>[.2,.4,.6,.8].some(f=>Math.abs(p.x+(u.x-p.x)*f-x)<w/2&&Math.abs(p.z+(u.z-p.z)*f-z)<h/2)))continue
   hit={t,index,u};best=d
  }
 }
 return hit
}
export function station(s,plan,p,m){
 const sites=s.sites??=[],t=sites.find(o=>o.lot===m.lot)
 if(m.op==='blueprint'){
  const b=library.find(o=>o.id===m.value)
  if(!b||![0,1].includes(m.bot))return 'Choose a plan and guide.'
  if(sites.length>=2)return 'Both sites are occupied. Clear a site first.'
  const bot=s.bots[m.bot]
  if(bot.building||bot.job||bot.fall||bot.leader!=null||bot.ride>=0||bot.owner!=null)return 'Guide busy. Ask them to wait or choose the other guide.'
  const site={id:b.id,lot:sites.some(o=>!o.lot)?1:0,bot:m.bot,ticks:0,counts:{},staff:[]}
  if(blocked(s,site)){
   site.lot=1-site.lot
   if(sites.some(o=>o.lot===site.lot)||blocked(s,site))return 'Clear the south building area first.'
  }
  forget(bot);Object.assign(bot,{building:true,goal:null,patrol:false})
  sites.push(site)
  return ['Pip','Bolt'][m.bot]+' will build '+b.name+' on the '+(site.lot?'west':'east')+' site.'
 }
 if(m.op==='utility'){
  const hit=nearest(s,p)
  if(!hit||p.visit)return 'Stand on a mint spot to interact.'
  const {t,index,u}=hit
  if(u.worker!=null&&!t.staff[u.worker].posted)return 'The worker is on the way.'
  p.visit={lot:t.lot,index,ticks:0}
  return u.action+' · stay here for 4 seconds'
 }
 if(!t)return 'Site unavailable.'
 if(m.op==='removeSite'){
  if(t.ready&&blocked(s,t))return 'Move people, vehicles and loose objects outside first.'
  if(!t.ready)release(s,t)
  sites.splice(sites.indexOf(t),1);syncSites(plan,sites)
  return 'Site cleared.'
 }
 if(m.op==='visitSite'&&t.ready){
  if(p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0)return 'Visit on foot with empty hands.'
  const {x,z}=layout(t).door
  if(!clear(s,plan,x,z-.85,0))return 'Entrance blocked.'
  Object.assign(p,{visitSeq:(p.visitSeq||0)+1,x,z:z-.85,a:Math.PI,vx:0,vz:0});resetMotion(p)
  return 'Walk through the arch. Use E or tap Use at a mint spot.'
 }
}
export function buildOrder(s,plan,p,line,cmd){
 const match=cmd.match(/^(?:please )?(?:build|construct|make) (?:me )?(?:(?:a|an|the) )?(?:evermoot )?(.+)$/)
 if(!match)return
 const name=match[1],alias={bakery:'compact bakery',school:'village school',tavern:'the crooked fox',clinic:'infirmary'}[name]
 const b=library.find(o=>o.name.toLowerCase()===(alias||name))
 if(b)return station(s,plan,p,{op:'blueprint',value:b.id,bot:line.startsWith('bolt')?1:0})
}
export function siteStep(s,plan){
 for(const t of s.sites||[]){
  const {b,team,door}=layout(t)
  if(!t.ready){
   const bot=s.bots[t.bot],goal={x:door.x,z:door.z-1.9}
   if(bot.fall)continue
   if(dist(bot,goal)>.35){
    navigate(s,plan,bot,goal,6,1/60)
    if((t.travel=(t.travel||0)+1)>1800){release(s,t);s.sites.splice(s.sites.indexOf(t),1);s.players[0].notice='Route blocked. Clear the approach and retry.'}
    continue
   }
   bot.vx=bot.vz=0;bot.a=Math.PI;bot.walking=false;bot.atWork=true
   if(++t.ticks<360)continue
   t.blocked=blocked(s,t)
   if(t.blocked){t.ticks=359;continue}
   t.ready=true;release(s,t);syncSites(plan,s.sites)
   bot.goal=[door.x+(t.lot?3:-3),door.z-3]
   t.staff=team.map((_,i)=>({id:8+t.lot*3+i,x:door.x,z:door.z-.7,a:Math.PI,next:0,delay:i*45,done:0}))
   s.players[0].notice=b.name+' ready. Visit via Stations → Evermoot.'
  }
  t.staff.forEach((q,i)=>{
   if(!q.posted&&q.delay>0){q.delay--;return}
   const job=team[i],dest=job.path[q.next]
   if(dest){
    const d=dist(q,dest),f=Math.min(1,.042/(d||1))
    q.a=Math.atan2(dest.x-q.x,q.z-dest.z)
    q.x+=(dest.x-q.x)*f;q.z+=(dest.z-q.z)*f
    if(d<=.042)q.next++
    return
   }
   q.a=job.a;q.posted=true
   const serving=s.players.some(p=>p?.visit?.lot===t.lot&&layout(t).uses[p.visit.index].worker===i)
   q.atWork=serving||q.delay<240
   if(!serving&&++q.delay===360){q.done++;q.delay=0}
  })
 }
 for(const p of s.players)if(p?.visit){
  const v=p.visit,h=nearest(s,p)
  if(!h||v.lot!==h.t.lot||v.index!==h.index){delete p.visit;p.notice='Left the interaction spot.'}
  else if(++v.ticks>=240){
   const {t,u}=h
   t.counts[u.effect]=(t.counts[u.effect]||0)+1
   p.notice=u.result+' · '+u.effect+' × '+t.counts[u.effect]
   delete p.visit
  }
 }
}
