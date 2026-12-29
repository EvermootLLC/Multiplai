import {underBuilding} from './city.js?v=settle1'
import {parcel} from './land.js?v=plots1'
// Surveyed level ground inside the road loop, with south-facing work aprons.
export const plots=[
 [0,-2.5,'Commons'],[-6,-2.6,'Steps'],[15,2.5,'East green'],
 [-16.4,0,'West green'],[23,0,'East yard'],[-25,0,'West yard']
]
export const structures=['house','workshop','shed']
export const estateNames=['East site','West site','Commuter']
export const address=n=>plots[n]?.[2]??(parcel(n-6)?'Lot '+parcel(n-6).code:estateNames[n-6])
export const front=(index,sites)=>{if(index>=6){const q=parcel(index-6,sites);if(q?.door){const {x,z,nx,nz}=q.door;return [x+nx*1.5,z+nz*1.5]}return Number.isFinite(q?.x)?[q.x,q.z-3]:[0,8]}const [x,z]=plots[index??0];return [x,z+3.3]}
export const level=w=>w?.stock?.frame?2:w?.stock?.foundation?1:0
export const completed=w=>w?.buildings??(w?.stock?.house?[{plot:0,kind:'house'}]:[])
export function construction(line){
 const m=line.match(/^(?:recruit (?:workers|a crew) and |get a crew to )?(?:build|construct|put up) (?:me |us )?(.+)$/)
 if(!m)return
 const result=[]
 for(const part of m[1].replace(/(houses?|homes?|cottages?|workshops?|sheds?) (?=(?:a|one|another|two|three|four|five|six|[1-6]) )/g,'$1 and ').split(/ (?:and then|and|then) (?:build )?/)){
  const item=part.match(/^(?:(a|one|another|two|three|four|five|six|[1-6]) )?(house|home|cottage|workshop|work shop|storage shed|shed)s?$/)
  if(!item)return
  const n=Number(item[1])||({two:2,three:3,four:4,five:5,six:6})[item[1]]||1
  const kind=item[2].includes('shop')?'workshop':item[2].includes('shed')?'shed':'house'
  for(let i=0;i<n;i++)result.push(kind)
 }
 return result
}
export function available(w,plan){
 return plots.map((_,i)=>i).filter(i=>{
  if(completed(w).some(b=>b.plot===i))return false
  const [x,z]=plots[i]
  if(underBuilding(plan.city,{x,z,w:5,d:4})||plan.city?.plots?.some(b=>Math.abs(x-b.x)<b.w/2+2.5&&Math.abs(z-b.z)<b.d/2+2))return false
  return !plan.blocks.some(([kind,a,b,width,depth])=>kind!=='house'&&
   Math.abs(a-x)<width/2+2.85&&b+depth/2>z-2.4&&b-depth/2<z+3.85)
 })
}
export function obstruction(s,index){
 const [x,z]=plots[index]
 for(const o of [...s.cars,s.crate,...s.players,...s.bots,...s.people]){
  if(!o)continue
  const margin=o.model?2.6:o===s.crate?.55:.46
  if(Math.abs(o.x-x)<2.5+margin&&Math.abs(o.z-z)<2+margin)return o
  if((o.model||o===s.crate)&&Math.abs(o.x-x)<1.46+margin&&Math.abs(o.z-z-3.3)<margin)return o
 }
}
export const projects=w=>[w,w?.parallel].filter(j=>j?.goal)
export const active=w=>w?.state==='working'||w?.state==='paused'
export const reserved=w=>level(w)||active(w)&&structures.includes(w.goal)?1+(active(w)?w.queue?.length||0:0):0
export function selectPlot(s,plan,skip){
 const free=available(s.work,plan).filter(i=>i!==skip&&!s.peer?.parcels?.includes(i)&&(!reserved(s.peer)||s.peer.plot!==i))
 return free.find(i=>!obstruction(s,i))??(skip==null?free[0]:undefined)
}
// The original course keeps its low rooflines. Sandbox buildings use their
// existing work aprons and grow upwards, away from the close village streets.
export const upperStorey=(plan,kind)=>plan.lab?(kind==='shed'?1.32:2.6):0
export function syncBuildings(plan,w){
 for(let i=plan.blocks.length-1;i>=0;i--)if(plan.blocks[i][0]==='house')plan.blocks.splice(i,1)
 const add=(i,h)=>{const [x,z]=plots[i??0];plan.blocks.push(['house',x,z,5,4,h])}
 for(const b of completed(w))add(b.plot,{house:4.75,workshop:3.9,shed:3.35}[b.kind]+upperStorey(plan,b.kind))
 for(const job of projects(w))if(level(job))add(job.plot,[0,.32,3][level(job)])
}
