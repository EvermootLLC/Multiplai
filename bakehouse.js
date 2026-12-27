// The order supplies the ingredients. One loaf goes to the export customer,
// the second to the shop (or the same order if all 16 slots are full).
export const recipe=[
 ['flour','Take flour','Scoop',null],
 ['table','Mix flour and water','Mix','sack'],
 ['table','Knead dough','Knead','bowl'],
 ['table','Lift shaped dough','Lift',null],
 ['oven','Load oven','Bake','dough',4],
 ['oven','Remove hot loaves','Lift',null],
 ['rack','Place on cooling rack','Cool','hot',2],
 ['rack','Collect cooled bread','Collect',null],
 ['counter','Stock shelf and serve','Serve','bread']
]
export function bakery(l){
 if(!/bakery/i.test(l.b.name))return
 const use=a=>l.uses.find(u=>u.action===a)
 const places={flour:use('Inspect flour'),table:l.team[1].path.at(-1),oven:l.team[0].path.at(-1),
  rack:use('Inspect loaves')||l.team[2].path.at(-1),counter:use('Read prices')}
 return recipe.map(([key,action,verb,carry,wait=0])=>{
  const {x,z}=places[key]
  const surface=l.props.filter(v=>v.type===(key==='flour'?'bin':key))
   .sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0]
  return {key,x,z,action,verb,carry,wait,surface}
 })
}
export const batchTask=()=>({indoor:true,batch:true,stage:0,wait:0})
export function completeStep(f,task,site){
 const k=task.stage,step=f.recipe[k]
 task.wait=step.wait
 task.stage++
 if(k===2||k===5||k===7)site.staff[k===2?1:k===5?0:2].done++
 if(task.stage===f.recipe.length){
  f.batches=(f.batches||0)+1
  if(f.stock<16)f.stock++
  task.finished=true
 }
}
export const inReach=(q,g)=>Math.hypot(q.x-g.x,q.z-g.z)<.83

// Quarter-metre cells use the interior collision hull. No diagonal corner cuts.
export function walkPath(plan,start,goal){
 const open=(x,z)=>!plan.blocks.some(([,a,b,w,d,,scale])=>Math.abs(x-a)<w/2+.19*scale&&Math.abs(z-b)<d/2+.19*scale)
 const queue=[{x:start.x,z:start.z}],seen=new Set()
 for(let i=0;i<queue.length&&i<24000;i++){
  const q=queue[i]
  if(Math.hypot(q.x-goal.x,q.z-goal.z)<.32){
   const path=[]
   for(let n=q;n.prev;n=n.prev){
    const last=path[0]
    if(last&&(last.x===n.x&&n.x===n.prev.x||last.z===n.z&&n.z===n.prev.z))continue
    path.unshift({x:n.x,z:n.z})
   }
   return path
  }
  for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
   const x=q.x+dx,z=q.z+dz,id=Math.round(x*4)*512+Math.round(z*4)
   if(seen.has(id))continue
   seen.add(id)
   if(open(x,z))queue.push({x,z,prev:q})
  }
 }
}
// No direct teleport on assisted walks. Validate each short movement again.
export function walkStep(plan,q,dt,speed=3.5){
 const next=q.route?.[0]
 if(!next)return false
 const dx=next.x-q.x,dz=next.z-q.z,d=Math.hypot(dx,dz),f=Math.min(1,dt*speed/Math.max(d,.000001))
 const x=q.x+dx*f,z=q.z+dz*f
 if(plan.blocks.some(([,a,b,w,h,,r])=>Math.abs(x-a)<w/2+.18*r&&Math.abs(z-b)<h/2+.18*r)){
  delete q.route;return false
 }
 q.x=x;q.z=z;q.a=Math.atan2(dx,-dz);q.walking=true;q.vx=q.vz=0
 if(f===1)q.route.shift()
 return true
}
export function bakerStep(plan,q,site,f){
 const task=q.batch??=batchTask(),g=f.recipe[task.stage]
 if(!q.route)q.route=walkPath(plan,q,g)||[]
 if(walkStep(plan,q,1/60,4.2))return false
 q.walking=false
 if(!inReach(q,g)){delete q.route;return false}
 q.a=Math.atan2(g.surface.x-q.x,q.z-g.surface.z)
 q.posted=true;q.atWork=true
 if(task.wait>0){task.wait=Math.max(0,task.wait-1/60);return false}
 if(++q.delay<45)return false
 completeStep(f,task,site)
 q.delay=0;delete q.route
 return task.finished
}
