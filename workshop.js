import {navigate,rest,forget} from './navigation.js?v=goals1'

// Local work sites, in metres. Raw sources replenish between collection jobs.
export const sites={wood:[5,5],stone:[-5,5],scrap:[10,5],bench:[1,5],lot:[0,.8]}
export const house=['house',0,-2.5,5,4,4.6]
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
 foundation:recipe('Lay foundation','lot',3,{stone:4}),
 frame:recipe('Raise frame','lot',3,{foundation:1,plank:6,nails:4},'hammer'),
 house:recipe('Fit walls and roof','lot',3,{frame:1,plank:6,nails:4},'hammer')
}
export const goals={buildHouse:'house',craftAxe:'axe',craftHammer:'hammer',craftSaw:'saw',saw:'plank',makeNails:'nails',gatherStone:'stone',timber:'log'}
export const stage=stock=>stock?.house?3:stock?.frame?2:stock?.foundation?1:0
const change=(stock,item,n)=>stock[item]=(stock[item]||0)+n
function spend(stock,r){
 for(const [k,n] of Object.entries(r.needs))change(stock,k,-n)
}
function ready(stock,r){
 return (!r.tool||stock[r.tool]>0)&&Object.entries(r.needs).every(([k,n])=>stock[k]>=n)
}
// Expand shortages against a projected inventory. A reusable tool is required
// but never consumed. Two branches cannot count the same consumable twice.
export function requirements(stock,item,quantity){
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
 need(item,quantity)
 return tasks
}
export function syncLot(plan,stock){
 const level=stage(stock)
 const index=plan.blocks.findIndex(b=>b[0]==='house')
 if(!level){if(index>=0)plan.blocks.splice(index,1);return}
 if(index<0)plan.blocks.push([...house])
 plan.blocks[index<0?plan.blocks.length-1:index][5]=[0,.32,3,4.6][level]
}
function occupied(s){
 const [,x,z,w,d]=house
 return [...s.players,...s.people,...s.bots,...s.cars,s.crate].some(o=>{
  if(!o)return false
  const margin=o.model?2.6:o===s.crate?.55:.46
  return Math.abs(o.x-x)<w/2+margin&&Math.abs(o.z-z)<d/2+margin
 })
}
function releaseCrew(s){
 for(const b of s.bots)if(b.building){
  const p=s.players[b.owner]
  if(b.returnToTeam&&p&&p.car<0&&p.ride<0){b.leader=b.owner;p.guide=s.bots.indexOf(b)}
  else b.owner=null
  delete b.building;delete b.returnToTeam;forget(b)
 }
 s.work.claims=[]
}
export function leaveProject(s,i){
 if(s.work?.owner!==i)return
 releaseCrew(s);s.work.owner=null
 if(s.work.state==='working')s.work.state='paused'
}
export function projectOrder(s,i,id,bot,outcome){
 const w=s.work??={stock:{},claims:[],state:'idle',owner:null}
 const refuse=text=>{outcome.blocked=true;return text}
 if(id==='projectStatus')return summary(w)
 if(id==='houseNeeds'){
  const pending=requirements(w.stock,'house',1)
  const counts=new Map()
  for(const k of pending)counts.set(k,(counts.get(k)||0)+1)
  return pending.length?'House · '+pending.length+' jobs · '+[...counts].map(([k,n])=>recipes[k].label+(n>1?' ×'+n:'')).join(' · '):'House complete.'
 }
 if(w.owner!=null&&w.owner!==i&&['working','paused'].includes(w.state))return refuse('Another player is coordinating this project.')
 if(id==='pauseProject'||id==='cancelProject'){
  if(!['working','paused'].includes(w.state))return refuse('No active project.')
  releaseCrew(s);w.state=id==='pauseProject'?'paused':'cancelled'
  return 'Project '+w.state+'. Completed work and supplies retained.'
 }
 if(id==='resumeProject'&&w.state!=='paused')return refuse('No paused project.')
 const goal=goals[id]||w.goal
 if(w.state==='working')return refuse('Already working · '+summary(w))
 if(w.state==='paused'&&goal!==w.goal)return refuse('Resume or cancel the paused project first.')
 const quantity=w.state==='paused'?w.quantity:['axe','hammer','saw','house'].includes(goal)?1:(w.stock[goal]||0)+recipes[goal].yieldCount
 const resuming=w.state==='paused'
 const steps=requirements(w.stock,goal,quantity)
 if(!steps.length)return 'Already complete · '+goal
 const crew=s.bots.filter(b=>!b.job&&!b.fall&&!(b.ride>=0)&&(b.owner==null||b.owner===i))
 if(!crew.length||bot>=0&&!crew.includes(s.bots[bot]))return refuse('Guide unavailable. Finish the current ride or assignment first.')
 if(bot>=0)crew.sort((a,b)=>Number(b===s.bots[bot])-Number(a===s.bots[bot]))
 for(const b of crew){
  b.returnToTeam=b.leader===i
  if(s.players[i].guide===s.bots.indexOf(b))s.players[i].guide=-1
  Object.assign(b,{building:true,owner:i,leader:null,patrol:false,goal:null});forget(b)
 }
 Object.assign(w,{owner:i,goal,quantity,state:'working',reason:'',claims:[],crew:crew.map(b=>s.bots.indexOf(b)),remaining:steps.length,total:resuming?w.total:steps.length,last:resuming?w.last:null})
 if(goal==='house')s.players[i].marker='houseSite'
 return 'Goal · '+goal+' · '+steps.length+' jobs · '+w.crew.map(n=>n?'Bolt':'Pip').join(' + ')
}
export function summary(w){
 if(!w?.goal)return 'No project. Try “Build a house”.'
 return w.goal+' · '+w.state+' · '+(w.total-w.remaining)+'/'+w.total+' jobs'+(w.reason?' · '+w.reason:'')
}
function assign(s,w,n){
 const free={...w.stock},future={...w.stock}
 for(const j of w.claims){
  const r=recipes[j.key]
  spend(free,r);spend(future,r);change(future,j.key,r.yieldCount)
  if(r.tool)change(free,r.tool,-1)
 }
 const tasks=requirements(future,w.goal,w.quantity)
 const b=s.bots[n]
 const available=[...new Set(tasks)].filter(k=>ready(free,recipes[k]))
 const cost=k=>{
  const [x,z]=sites[recipes[k].site]
  return Math.hypot(b.x-x,b.z-z)+tasks.indexOf(k)*.42
 }
 const key=available.sort((a,b)=>cost(a)-cost(b))[0]
 if(!key)return
 const [x,z]=sites[recipes[key].site]
 const offset=recipes[key].site==='lot'?1.46:.69
 const job={key,n,x:x+(n?offset:-offset),z,progress:0,travel:0}
 w.claims.push(job);forget(b);return job
}
export function workStep(s,plan,dt){
 const w=s.work
 if(w?.state!=='working')return
 w.reason=''
 for(const n of w.crew){
  const b=s.bots[n]
  let j=w.claims.find(t=>t.n===n)
  if(b.fall){
   if(j)w.claims.splice(w.claims.indexOf(j),1)
   w.reason='Waiting for recovery';continue
  }
  j??=assign(s,w,n)
  if(!j){rest(s,plan,b,dt);continue}
  const r=recipes[j.key]
  if(Math.hypot(j.x-b.x,j.z-b.z)>.45||b.air||b.traverse||Math.abs(b.y||0)>.1){
   navigate(s,plan,b,j,5.6,dt)
   if((j.travel+=dt)>18){
    w.state='paused';w.reason='Access blocked at '+r.site+'. Clear it and resume.';releaseCrew(s);return
   }
   continue
  }
  rest(s,plan,b,dt);b.a=0
  if(j.key==='foundation'&&occupied(s)){w.reason='Clear the building plot';continue}
  j.progress+=dt
  if(j.progress<r.seconds)continue
  if(ready(w.stock,r)){
   spend(w.stock,r);change(w.stock,j.key,r.yieldCount)
   w.last=r.label
   w.remaining=requirements(w.stock,w.goal,w.quantity).length
   if(r.site==='lot')syncLot(plan,w.stock)
  }
  w.claims.splice(w.claims.indexOf(j),1)
  if(!w.remaining){
   releaseCrew(s);w.state='complete';w.reason=''
   const p=s.players[w.owner]
   if(p?.marker==='houseSite')p.marker=null
   if(p)p.notice='Complete · '+w.goal+' · '+w.total+' jobs'
   return
  }
 }
}
