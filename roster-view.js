import {Vector3} from './three.module.min.js'
import {terrain} from './terrain.js?v=high1'
import {palette} from './field-language.js?v=freight1'

// Skip labels behind a building or a palisade. Clip the camera-to-head ray
// against each footprint before comparing elevations at the nearer face.
function occluded(a,b,blocks){
 const dx=b.x-a.x,dz=b.z-a.z
 for(const [kind,x,z,w,d,h] of blocks){
  if(kind==='rail'||h<1.25)continue
  const x1=(x-w*.5-a.x)/(dx||1e-8),x2=(x+w*.5-a.x)/(dx||1e-8)
  const z1=(z-d*.5-a.z)/(dz||1e-8),z2=(z+d*.5-a.z)/(dz||1e-8)
  const near=Math.max(0,Math.min(x1,x2),Math.min(z1,z2))
  const far=Math.min(.98,Math.max(x1,x2),Math.max(z1,z2))
  if(near<=far&&a.y+(b.y-a.y)*(b.y<a.y?far:near)<terrain(x,z)+h)return true
 }
 return false
}
export function rosterView(cam,plan,open){
 const root=document.createElement('div'),tags=new Map(),point=new Vector3()
 root.id='rosterLabels';document.body.append(root)
 const counter=document.createElement('div')
 counter.id='koTimer';counter.hidden=true;document.body.append(counter)
 function make(name){
  const b=document.createElement('button')
  b.type='button'
  b.title='Choose a role for '+name
  b.onclick=()=>open(name)
  b.hidden=true;root.append(b);tags.set(name,b)
  return b
 }
 return (s,p,hide,watching=false)=>{
  const remaining=p.fall?.remaining
  root.hidden=hide||!!p.room||!!p.onFinch||!!p.transit?.aboard
  if(remaining||root.hidden){
   counter.hidden=!remaining
   counter.classList.remove('nearby')
   const label='Knocked out · '+remaining+' s'
   if(remaining&&counter.textContent!==label)counter.textContent=label
   if(root.hidden)return
  }
  cam.updateMatrixWorld()
  const used=new Set(),slots=[]
  const width=innerWidth,height=innerHeight
  const candidates=[]
  function offer(o,j){
   if(!o.name||o.onTransit||o.onFinch||o.job?.driving||o.ride>=0||o.resident?.inside||o.resident?.phase==='home'||o.fall&&!o.fall.remaining)return
   const d=Math.hypot(p.x-o.x,p.z-o.z)
   if(d>19)return
   const side=j==null?p.teams?.find(t=>t.ids.includes(o.id)):p.teams?.[j]
   candidates.push({o,side,priority:d-(o.fall?40:side?15:j!=null?10:0)})
  }
  s.bots.forEach(offer)
  if(!watching)for(const o of s.people)offer(o)
  candidates.sort((a,b)=>a.priority-b.priority)
  for(const {o,side} of candidates){
   const down=o.fall?.remaining
   const base=o.fall?.points[0][1]??o.y??terrain(o.x,o.z)
   point.set(o.x,base+(down?.45:1.6),o.z)
   if(occluded(cam.position,point,plan.blocks))continue
   point.y=base+(down?.85:side||o.hp!=null||o.tactic?.op==='attack'?2.96:2.33)
   point.project(cam)
   const x=Math.round(width*(1+point.x)/2),y=Math.round(height*(1-point.y)/2)
   const pad=down?51:30
   if(point.z>1||point.z< -1||x<pad||x>width-pad||y<28||y>height-28)continue
   const row=[y,y-26,y-52].find(r=>r>26&&!slots.some(v=>Math.abs(r-v.r)<25&&Math.abs(x-v.x)<pad+v.pad))
   if(!row)continue
   slots.push({x,r:row,pad})
   const b=tags.get(o.name)||make(o.name)
   const text=o.name+(down?' · '+down+'s':'')
   if(b.textContent!==text)b.textContent=text
   b.disabled=!!down
   b.style.setProperty('--nameTint',down?'#ffd280':side?'#'+palette[side.color].toString(16).padStart(6,'0'):o.name==='Bolt'?'#ffcd79':'#8aebce')
   b.style.transform='translate3d('+x+'px,'+row+'px,0) translate(-50%,-50%)'
   b.hidden=false;used.add(b)
   if(slots.length>=12)break
  }
  for(const b of tags.values())if(!used.has(b))b.hidden=true
  if(!remaining){
   const missing=candidates.filter(({o})=>o.fall?.remaining&&!used.has(tags.get(o.name)))
   counter.hidden=!missing.length
   if(missing.length){
    counter.classList.add('nearby')
    const {o}=missing[0]
    const label=o.name+' · KO '+o.fall.remaining+' s'+(missing.length>1?'  +'+(missing.length-1):'')
    if(counter.textContent!==label)counter.textContent=label
   }
  }
 }
}
