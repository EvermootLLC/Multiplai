import {projects,plots,available,active,obstruction,level} from './plots.js?v=squadflight1'
import {projectOrder,requirements} from './workshop.js?v=squadflight1'
import {villageLayout} from './village-layout.js?v=squadflight1'

export const styles={
 tudor:['medieval','tudor','medieval tudor'],
 contemporary:['modern','contemporary'],
 orbital:['sci fi','sci fi orbital','orbital','futuristic','science fiction'],
 roman:['ancient','roman','ancient roman'],
 elven:['fantasy','elven','elvish','fantasy elven'],
 pirate:['pirate','pirate themed']
}
export function villageRequest(line){
 const m=line.replace(/ (?:with|including) (?:roads|houses|homes|workshops)(?: (?:and )?(?:roads|houses|homes|workshops))*$/,'').replace(/^(?:pip and bolt|bolt and pip|both guides|squad) (?:please )?/,'')
  .match(/^(build|construct|create|plan|design|lay out|plan and build) (?:me |us )?(?:a |the |an )?(?:(.+?) )?village(?: (?:in |with )(?:a |the )?(.+?)(?: style| theme)?)?$/)
 if(!m)return
 const word=(m[2]||m[3]||'tudor').replace(/ (themed|style)$/,'')
 const style=Object.keys(styles).find(k=>styles[k].includes(word))
 return {style,preview:['plan','design','lay out'].includes(m[1])}
}
const title=s=>s[0].toUpperCase()+s.slice(1)
const same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.01)||a.every((v,i)=>Math.abs(v-b[(i+2)%4])<.01)
export function villageOrder(s,plan,i,request,outcome){
 const refuse=msg=>{outcome.blocked=true;return msg}
 const {style,preview}=request
 if(!style)return {question:'Which village style?',options:Object.keys(styles).map(k=>(preview?'Plan':'Build')+' a '+title(k)+' village')}
 if(projects(s.work).some(w=>active(w)||level(w)))return refuse('Finish current projects or cancel unstarted plots before founding a village.')
 const free=available(s.work,plan).filter(n=>!obstruction(s,n))
 if(free.length<2)return refuse('A village needs at least two clear plots. Check the map for occupied sites.')
 const layout=villageLayout(s,plan,style,free)
 if(!layout||layout.lots.length<2)return refuse('No connected layout fits the clear plots.')
 const {lots,name}=layout
 const roads=layout.roads.filter(r=>!s.work?.roads?.some(o=>same(o.line,r)))
 const jobs=[0,1].map(lead=>({lead,lots:lots.filter((_,n)=>n%2===lead),roads:roads.filter((_,n)=>n%2===lead)}))
 const label=title(style)+' · '+name
 if(preview)return {question:label+' · '+roads.length+' road sections',steps:jobs.flatMap(j=>j.lots.map(l=>(j.lead?'Bolt':'Pip')+' · '+l.kind+' at '+plots[l.plot][2])),options:['Build a '+style+' village']}
 // Validate both queues against a private world before assigning any workers.
 for(const world of [structuredClone(s),s]){
  for(const job of jobs){
   const trial={}
   const result=projectOrder(world,i,'buildHouse',job.lead,trial,plan,job.lots.map(b=>b.kind))
   if(trial.blocked)return refuse(result)
   const w=trial.project
   w.style=style;w.layoutName=name;w.plot=job.lots[0].plot
   w.parcels=job.lots.slice(1).map(l=>l.plot)
   w.paving=job.roads;w.roadCount=w.paving.length
   w.remaining=w.total=requirements(w.stock,w.goal,w.quantity,w.roadCount).length
  }
 }
 const root=s.work
 root.roads??=[]
 root.village={name,style,lots,roads}
 return label+' · '+lots.length+' buildings · '+roads.length+' road sections'
}
