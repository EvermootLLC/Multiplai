import {projects,active,reserved,plots,structures,front,level,completed,available,obstruction,selectPlot,syncBuildings} from './plots.js?v=orders1'
import {worker,workerName,reportBlock,accessStep,endMove} from './work-access.js?v=roster1'
import {navigate,rest,forget} from './navigation.js?v=sides1'

// Local work sites, in metres. Raw sources replenish between collection jobs.
export const sites={wood:[5,5],stone:[-5,5],scrap:[10,5],bench:[1,5],lot:[0,.8]}
const recipe=(label,site,seconds,needs={},tool=null,yieldCount=1)=>({label,site,seconds,needs,tool,yieldCount})
export const recipes={
 branch:recipe('Collect branches','wood',1.2,{},null,2),
 stone:recipe('Gather stone','stone',1.5,{},null,2),
 scrap:recipe('Salvage metal','scrap',1.4,{},null,2),
 axe:recipe('Craft axe','bench',2,{branch:1,stone:1}),
 hammer:recipe('Craft hammer','bench',2,{branch:1,scrap:1}),
 saw:recipe('Craft saw','bench',2,{branch:1,scrap:2}),
 log:recipe('Cut timber','wood',2,{ },'axe',2),
 plank:recipe('Saw boards','bench',1.8,{log:1},'saw',3),
 nails:recipe('Forge nails','bench',1.6,{scrap:1},'hammer',4),
 road:recipe('Pave road','road',1.35,{stone:1}),
 foundation:recipe('Lay foundation','lot',3,{stone:4}),
 frame:recipe('Raise frame','lot',3,{foundation:1,plank:6,nails:4},'hammer'),
 workshop:recipe('Install workbenches and shutters','lot',4,{frame:1,plank:3,nails:4,scrap:3},'hammer'),
 shed:recipe('Enclose storage shed','lot',2.5,{foundation:1,plank:6,nails:4},'hammer'),
 house:recipe('Fit walls and roof','lot',3,{frame:1,plank:6,nails:4},'hammer')
}
export const goals={buildHouse:'house',buildWorkshop:'workshop',buildShed:'shed',craftAxe:'axe',craftHammer:'hammer',craftSaw:'saw',saw:'plank',makeNails:'nails',gatherStone:'stone',timber:'log'}
const change=(stock,item,n)=>stock[item]=(stock[item]||0)+n
function spend(stock,r){
 for(const [k,n] of Object.entries(r.needs))change(stock,k,-n)
}
function ready(stock,r){
 return (!r.tool||stock[r.tool]>0)&&Object.entries(r.needs).every(([k,n])=>stock[k]>=n)
}
// Expand shortages against a projected inventory. A reusable tool is required
// but never consumed. Two branches cannot count the same consumable twice.
export function requirements(stock,item,quantity,paving=0){
 const projected={...stock},tasks=[],stack=new Set()
 function need(k,n){
  const r=recipes[k]
  if(!r||stack.has(k))throw Error('Invalid dependency: '+k)
  stack.add(k)
  while((projected[k]||0)<n){
   if(r.tool)need(r.tool,1)
   for(const [input,count] of Object.entries(r.needs))need(input,count)
   spend(projected,r);change(projected,k,r.yieldCount);tasks.push(k)
  }
  stack.delete(k)
 }
 if(paving>0)need("road",(stock.road||0)+paving)
 need(item,quantity)
 return tasks
}
function station(w,site){
 if(site==='road'){
  const [a,b,c,d]=w.paving[0]
  return [(a+c)/2,(b+d)/2]
 }
 if(site==='lot')return front(w.plot)
 if(site==='bench'&&w.backup!=null)return front(w.backup)
 return sites[site]
}
// Finished workshops have a usable outdoor work apron. Reroute bench
// claims together so that each reserved tool and ingredient stays unique.
function chooseBench(s,w){
 if(w.issue?.site==='bench')return
 const blocked=([x,z])=>s.cars.some(c=>Math.abs(c.x-x)<2.75&&Math.abs(c.z-z)<2.1)
 if(!blocked(station(w,'bench')))return
 const backup=w.buildings.find(b=>b.kind==='workshop'&&!blocked(front(b.plot)))?.plot
 if(backup==null&&blocked(sites.bench))return
 w.backup=backup
 w.claims=w.claims.filter(j=>recipes[j.key].site!=='bench')
 w.update=backup==null?'Returned to central bench':'Using workshop at '+plots[backup][2]
}
function startSite(s,plan,w,goal){
 w.plot=w.parcels?.shift()??selectPlot(s,plan)
 w.goal=goal
 w.quantity=(w.stock[goal]||0)+1
 w.total=w.remaining=requirements(w.stock,goal,w.quantity).length
 w.claims=[]
 s.players[w.owner].siteLead=w.lead;s.players[w.owner].marker='houseSite'
}
function releaseCrew(s){
 endMove(s)
 for(const n of s.work.crew||[]){
  const b=worker(s,n)
  if(!b.building)continue
  const p=s.players[b.owner]
  if(b.returnToTeam&&p&&p.car<0&&p.ride<0){
   b.leader=b.owner
   if(b.id==null)p.guide=s.bots.indexOf(b)
  }
  else b.owner=null
  if(b.id!=null)delete b.owner
  delete b.atWork;delete b.building;delete b.returnToTeam;forget(b)
 }
 s.work.crew=[];s.work.claims=[];s.work.reason=''
}
function context(s,w){
 return {...s,root:s.work,work:w,peer:w===s.work?s.work.parallel:s.work}
}
// Only foundations and frames are tied to a particular plot. All other
// inventory changes become visible to the other planner before it runs.
function share(from,to){
 if(!to)return
 to.buildings=from.buildings
 for(const k in from.stock)if(k!=='foundation'&&k!=='frame')to.stock[k]=from.stock[k]
}
export function leaveProject(s,i){
 for(const w of projects(s.work))if(w.owner===i&&active(w)){
  releaseCrew(context(s,w));w.owner=null
  if(w.state==='working')w.state='paused'
 }
}
export function projectOrder(s,i,id,bot,outcome,plan,builds){
 const root=s.work??={stock:{},claims:[],state:'idle',owner:null}
 root.buildings??=completed(root)
 const jobs=projects(root),live=jobs.filter(active)
 const named=jobs.find(j=>j.lead===bot)
 const isBuild=structures.includes(goals[id])
 const block=message=>{outcome.blocked=true;return message}
 if(id==='projectStatus'&&bot<0&&jobs.length>1)return jobs.map(j=>workerName(j.lead)+' · '+summary(j)).join(' / ')
 let w=named??root
 if(bot<0&&!live.length&&root.parallel?.goal){
  // Preserve the identity of each lead across subsequent unnamed batches.
  if(root.parallel.partial&&!root.partial||!root.partial&&s.bots[root.lead]?.job)w=root.parallel
  bot=w.lead
 }
 if(bot<0&&live.length){
  const owned=live.filter(j=>j.owner===i||j.owner==null)
  if(owned.length>1&&['pauseProject','resumeProject','cancelProject'].includes(id))
   return block('Which crew? Say Pip or Bolt before the command.')
  w=owned[0]??live[0]
 }
 if(bot>=0&&!named&&active(root)&&root.lead!==bot){
  if(!isBuild||!structures.includes(root.goal)||root.crew?.includes(bot))return block('Guide unavailable. Pause the current project first.')
  w=root.parallel??={stock:{},claims:[],state:'idle',owner:null}
 }
 if(bot>=0&&!named&&['pauseProject','resumeProject','cancelProject','projectStatus'].includes(id))
  return block(workerName(bot)+' has no project.')
 if(!active(w)&&live.some(j=>!structures.includes(j.goal))&&isBuild)return block('Finish the crafting project first.')
 if(!active(w)&&live.length&&!isBuild&&id!=='projectStatus'&&id!=='houseNeeds')return block('Finish construction before starting separate crafting jobs.')
 if(w!==root)share(root,w)
 const ctx=context(s,w)
 const result=orderCrew(ctx,i,id,bot,outcome,plan,builds)
 if(!outcome.blocked&&w.state==='working')outcome.project=w
 return result
}
function orderCrew(s,i,id,bot,outcome,plan,builds){
 const w=s.work
 const refuse=text=>{outcome.blocked=true;return text}
 if(id==='projectStatus')return summary(w)
 if(id==='houseNeeds'){
  const pending=requirements(w.stock,'house',(w.stock.house||0)+1)
  const counts=new Map()
  for(const k of pending)counts.set(k,(counts.get(k)||0)+1)
  return pending.length?'House · '+pending.length+' jobs · '+[...counts].map(([k,n])=>recipes[k].label+(n>1?' ×'+n:'')).join(' · '):'House complete.'
 }
 if(w.owner!=null&&w.owner!==i&&['working','paused'].includes(w.state))return refuse('Another player is coordinating this project.')
 if(id==='pauseProject'||id==='cancelProject'){
  if(!['working','paused'].includes(w.state))return refuse('No active project.')
  releaseCrew(s);w.state=id==='pauseProject'?'paused':'cancelled'
  if(w.state==='cancelled'){delete w.paving;delete w.parcels;w.queue=[];w.count=1}
  return 'Project '+w.state+'. Completed work and supplies retained.'
 }
 if(id==='resumeProject'&&w.state!=='paused')return refuse('No paused project.')
 const goal=builds?.[0]||goals[id]||w.goal
 if(w.state==='working')return refuse('Already working · '+summary(w))
 if(w.state==='paused'&&(goal!==w.goal||builds?.length>1))return refuse('Resume or cancel the paused project first.')
 const resuming=w.state==='paused'
 const building=structures.includes(goal)
 const batch=builds||[goal]
 if(building&&!resuming){
  if(level(w)&&w.partial&&goal!==w.partial)return refuse('Finish the '+w.partial+' already under construction first.')
  const capacity=available(w,plan).length-reserved(s.peer)
  if(batch.length>capacity)return refuse('Only '+capacity+' building plots available. No new work started.')
 }
 const quantity=resuming?w.quantity:['axe','hammer','saw'].includes(goal)?1:(w.stock[goal]||0)+recipes[goal].yieldCount
 const steps=requirements(w.stock,goal,quantity,resuming?w.paving?.length:0)
 if(!steps.length)return 'Already complete · '+goal
 const lead=resuming&&w.soloLead?w.lead:bot
 const squad=s.players[i].teams?.[lead]
 const crew=s.bots.filter((b,k)=>!b.building&&(!active(s.peer)||s.peer.lead!==k)&&(!building&&!squad||lead<0||k===lead)&&!b.job&&!b.fall&&!(b.ride>=0)&&(b.owner==null||b.owner===i))
 if(!crew.length||bot>=0&&!crew.includes(s.bots[bot]))return refuse('Guide unavailable. Finish the current ride or assignment first.')
 if(bot>=0)crew.sort((a,b)=>Number(b===s.bots[bot])-Number(a===s.bots[bot]))
 // Existing followers get first refusal. Do not recruit another player's
 // workers, passengers or pedestrians recovering from a collision.
 const distance=b=>Math.hypot(b.x-sites.bench[0],b.z-sites.bench[1])
 const people=s.people.filter(b=>(!squad||squad.ids.includes(b.id)&&b.leader===i)&&!b.resident?.inside&&!b.building&&!b.fall&&!(b.ride>=0)&&
  (b.leader===i||b.leader==null&&(distance(b)<32||active(s.peer))))
 people.sort((a,b)=>Number(b.leader===i)-Number(a.leader===i)||distance(a)-distance(b))
 crew.push(...(squad?people:people.slice(0,Math.min(3,steps.length))))
 for(const b of crew){
  if(squad){delete b.tactic;delete b.fight}
  b.returnToTeam=b.leader===i
  if(b.id==null&&s.players[i].guide===s.bots.indexOf(b))s.players[i].guide=-1
  Object.assign(b,{building:true,owner:i,leader:null,patrol:false,goal:null});forget(b)
 }
 Object.assign(w,{owner:i,goal,quantity,state:'working',reason:'',claims:[],crew:crew.map(b=>b.id==null?s.bots.indexOf(b):b.id+2),done:{},lead:s.bots.indexOf(crew[0]),remaining:steps.length,total:resuming?w.total:steps.length,last:resuming?w.last:null})
 w.buildings=completed(w)
 delete w.update
 if(!resuming){
  if(!level(w)){delete w.style;delete w.layoutName;w.commissioner=s.players[i].account}
  delete w.paving;delete w.parcels;delete w.roadCount
  w.soloLead=building&&bot>=0
  w.batchId=(w.batchId||0)+1;w.queue=batch.slice(1);w.count=batch.length
  if(building&&!level(w))w.plot=selectPlot(s,plan)
 }
 if(building){
  w.plot??=0
  s.players[i].siteLead=w.lead;s.players[i].marker='houseSite'
 }
 return 'Goal · '+goal+' · '+steps.length+' jobs · '+w.crew.map(workerName).join(' + ')
}
export function summary(w){
 if(!w?.goal)return 'No project. Try “Build a house”.'
 const place=structures.includes(w.goal)?' · '+plots[w.plot??0][2]+(w.queue?.length?' · Next '+w.queue.join(', '):''):''
 return (w.style?w.layoutName+' · '+((w.roadCount||0)-(w.paving?.length||0))+'/'+(w.roadCount||0)+' roads · ':'')+w.goal+place+' · '+w.state+' · '+(w.total-w.remaining)+'/'+w.total+' jobs'+(w.reason?' · '+w.reason:'')
}
function assign(s,w,n){
 const free={...w.stock},future={...w.stock}
 const adjacent=s.peer?.claims||[]
 for(const j of adjacent){
  const r=recipes[j.key]
  for(const [k,n] of Object.entries(r.needs))if(k!=='foundation'&&k!=='frame'){
   change(free,k,-n);change(future,k,-n)
  }
  if(r.tool)change(free,r.tool,-1)
  if(['hammer','axe','saw'].includes(j.key))change(future,j.key,1)
 }
 for(const j of w.claims){
  const r=recipes[j.key]
  spend(free,r);spend(future,r);change(future,j.key,r.yieldCount)
  if(r.tool)change(free,r.tool,-1)
 }
 const paving=w.paving?.length||0
 const laying=w.claims.some(j=>j.key==='road')
 const tasks=requirements(future,w.goal,w.quantity,paving-Number(laying))
 const b=worker(s,n)
 const slots=site=>{
  const [x,z]=station(w,site)
  return [...w.claims,...adjacent].filter(t=>recipes[t.key].site===site&&Math.abs(t.x-x)<2&&Math.abs(t.z-z)<.1)
 }
 const available=[...new Set(tasks)].filter(k=>!(k==="road"&&laying)&&!(paving&&k==="foundation")&&ready(free,recipes[k])&&slots(recipes[k].site).length<2)
 const cost=k=>{
  const [x,z]=station(w,recipes[k].site)
  return Math.hypot(b.x-x,b.z-z)+tasks.indexOf(k)*.42-(k==='road'?30:0)
 }
 const key=available.sort((a,b)=>cost(a)-cost(b))[0]
 if(!key)return
 const [x,z]=station(w,recipes[key].site)
 const offset=key==='road'?0:recipes[key].site==='lot'?1.46:.69
 const other=slots(recipes[key].site)[0]
 const side=other?(other.x>x?-1:1):b.x>x?1:-1
 const job={key,n,x:x+side*offset,z,progress:0,travel:0}
 w.claims.push(job);forget(b);return job
}
export function workStep(s,plan,dt){
 const root=s.work
 if(!root)return
 if(root.parallel)root.parallel.buildings=root.buildings
 const jobs=projects(root).filter(w=>w.state==='working')
 if(jobs.length===2&&(root.turn=!root.turn))jobs.reverse()
 for(const w of jobs){
  const ctx=context(s,w)
  runCrew(ctx,plan,dt)
  share(w,ctx.peer)
 }
}
function runCrew(s,plan,dt){
 const w=s.work
 if(w?.state!=='working')return
 w.reason=''
 w.buildings??=completed(w)
 chooseBench(s,w)
 if(structures.includes(w.goal)){
  w.plot??=0
  if(!w.style&&!level(w)&&!w.issue&&obstruction(s,w.plot)){
   const next=selectPlot(s,plan,w.plot)
   if(next!=null){
    w.plot=next
    w.claims=w.claims.filter(j=>j.key!=='foundation')
    w.update='Relocated to '+plots[next][2]
    s.players[w.owner].siteLead=w.lead;s.players[w.owner].marker='houseSite'
   }
  }
 }
 const moving=accessStep(s,plan,dt,{...sites,bench:station(w,'bench'),lot:front(w.plot)})
 w.done??={}
 // First offer ready work to the least-loaded crew member.
 const queue=[...w.crew].sort((a,b)=>(w.done[a]||0)-(w.done[b]||0))
 for(const n of queue){
  const b=worker(s,n)
  b.atWork=false
  if(moving===n||b.ride>=0)continue
  let j=w.claims.find(t=>t.n===n)
  if(b.fall){
   if(j)w.claims.splice(w.claims.indexOf(j),1)
   w.reason='Waiting for recovery';continue
  }
  j??=assign(s,w,n)
  if(!j){
   const blocked=[w,s.peer].find(o=>active(o)&&structures.includes(o.goal)&&obstruction(s,o.plot)===b)
   if(blocked){
    const [x,z]=front(blocked.plot)
    navigate(s,plan,b,{x,z:z+1.3},4,dt)
   }else rest(s,plan,b,dt)
   continue
  }
  const r=recipes[j.key]
  if(reportBlock(s,j,r.site)){
   j.travel=0;j.stall=0
   // Stand back from the obstruction while waiting for an answer.
   if(w.issue&&w.issue.n!==n&&Math.hypot(b.x-w.issue.cx,b.z-w.issue.cz)<3){
    navigate(s,plan,b,{x:w.issue.cx+(b.x>w.issue.cx?3.6:-3.6),z:w.issue.cz},4,dt)
   }else rest(s,plan,b,dt)
   continue
  }
  if(Math.hypot(j.x-b.x,j.z-b.z)>.45||b.air||b.traverse||Math.abs(b.y||0)>.1){
   navigate(s,plan,b,j,5.6,dt)
   j.travel+=dt
   const distance=Math.hypot(j.x-b.x,j.z-b.z)
   if(j.best==null||distance<j.best-.25){j.best=distance;j.stall=0}
   else j.stall=(j.stall||0)+dt
   if(j.stall>3&&!w.issue){
    // Hand off the claim itself so its inputs stay reserved exactly once.
    const tried=j.tried??=[]
    const free=w.crew.filter(k=>!tried.includes(k)&&!w.claims.some(t=>t.n===k)&&
     !worker(s,k).fall&&!(worker(s,k).ride>=0))
    const gap=k=>Math.hypot(j.x-worker(s,k).x,j.z-worker(s,k).z)
    const next=free.sort((a,b)=>gap(a)-gap(b))[0]
    if(next!=null){
     tried.push(n)
     Object.assign(j,{n:next,best:null,stall:0,travel:0,progress:0})
     forget(b);forget(worker(s,next))
     w.update=workerName(next)+' took over '+r.label.toLowerCase()
     continue
    }
   }
   if(j.travel>18){
    w.state='paused';releaseCrew(s);w.reason='Access blocked at '+r.site+'. Clear it and resume.';return
   }
   continue
  }
  rest(s,plan,b,dt);b.a=0
  if(r.site==='lot'){
   const obstacle=obstruction(s,w.plot)
   if(obstacle){
    w.reason=obstacle===s.crate?'Move the crate off the plot':obstacle.model?'Clear '+obstacle.model+' from plot':'Clear the building plot'
    continue
   }
  }
  b.atWork=true;j.progress+=dt
  if(j.progress<r.seconds)continue
  if(ready(w.stock,r)){
   spend(w.stock,r);change(w.stock,j.key,r.yieldCount)
   w.done[n]=(w.done[n]||0)+1
   w.last=workerName(n)+' · '+r.label
   if(j.key==='road')s.root.roads.push({line:w.paving.shift(),style:w.style})
   const remaining=requirements(w.stock,w.goal,w.quantity,w.paving?.length).length
   if(s.peer?.goal)w.total=Math.max(remaining,w.total-w.remaining+1+remaining)
   w.remaining=remaining
   if(r.site==='lot'){
    if(structures.includes(j.key)){
     if(s.peer?.goal===j.key&&active(s.peer))s.peer.quantity++
     w.buildings.push({plot:w.plot,kind:j.key,...(w.style?{style:w.style,builder:w.commissioner||s.players[w.owner]?.account}:{})})
     delete w.partial
    }else w.partial=w.goal
    syncBuildings(plan,s.root)
   }
  }
  w.claims.splice(w.claims.indexOf(j),1)
  if(!w.remaining){
   if(w.queue?.length){
    startSite(s,plan,w,w.queue.shift())
    return
   }
   releaseCrew(s);w.state='complete';w.reason=''
   const p=s.players[w.owner]
   if(p?.marker==='houseSite'&&(!active(s.peer)||s.peer.owner!==w.owner))p.marker=null
   if(p)p.notice='Complete · '+w.goal+' · '+w.total+' jobs'
   if(w.style&&s.root.village?.lots.every(l=>w.buildings.some(b=>b.plot===l.plot&&b.kind===l.kind&&b.style===w.style))&&p)
    p.notice=w.layoutName+' · Village complete'
   return
  }
 }
}
