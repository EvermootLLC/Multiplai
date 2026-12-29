// The shift is part of the existing paid contract. Inputs select stations,
// never food, revenue, scores, timers or customer outcomes.
import {guestName} from './character-names.js?v=roster1'
export const recipes=[
 {name:'Seared fish',short:'Fish',raw:'Fish',prep:'Fillet',cook:4,color:0xf99566},
 {name:'Garden salad',short:'Salad',raw:'Greens',prep:'Chop',cook:0,color:0x7ed05d},
 {name:'Herb soup',short:'Soup',raw:'Greens',prep:'Chop',cook:3,color:0xffbf45}
]
export const stations=[
 ['Fish',-3.6,-1.7,-2.53,-1.7],['Greens',3.6,-1.7,2.53,-1.7],
 ['Prep',0,-3.68,0,-2.55],['Pan 1',-2.35,-3.68,-2.35,-2.55],['Pan 2',2.35,-3.68,2.35,-2.55],
 ['Plates',3.6,.85,2.53,.85],['Bin',-3.6,.85,-2.53,.85],
 ['Table A',-2.35,3.45,-2.35,2.32],['Table B',2.35,3.45,2.35,2.32],['Sink',0,3.55,0,2.32]
]
export const choices=['Fresh start','Extra crockery','Gentle heat','Warm welcome']
export const perks=['Learn the kitchen','One more clean plate','Twice as long before food burns','20 extra seconds of patience']
export function kitchen(f,helper){
 const day=(f.dining?.days||0)+1
 return {day,helper,mode:'brief',x:0,z:0,a:0,plates:2,target:Math.min(6,2+day),served:0,lost:0,burns:0,tips:0,
  tables:[{},{}],pans:[null,null],left:0,time:0,seq:0,combo:0,best:0}
}
function seat(k,i){
 const recipe=(k.seq++ + (k.day-1)*2)%3
 const patience=k.rush?Math.max(26,38-k.day*2):Math.max(40,92-k.day*7)+(k.perk===3?20:0)
 k.tables[i]={name:guestName(k.seq-1),recipe,patience,left:patience}
}
function load(k){
 for(let i=0;i<2;i++)if(!k.tables[i].dirty&&k.tables[i].recipe==null&&k.tables[i].delay<=0&&k.served+k.tables.filter(o=>o.recipe!=null).length<k.target)seat(k,i)
}
export const meal=h=>h?.state==='plated'?recipes[h.id].short:h?.state==='dirty'?'Dirty plate':h?.state==='burnt'?'Burnt':h?.state==='raw'?recipes[h.id].raw:h?.state==='cut'?h.id===0?'Fillet':'Chopped greens':h?'Hot '+recipes[h.id].short:'Empty hands'
export function nearestStation(k){
 let d=Infinity,index=0
 stations.forEach(([, , ,x,z],i)=>{const r=Math.hypot(k.x-x,k.z-z);if(r<d){d=r;index=i}})
 return index
}
export function hint(k){
 const h=k.hand
 if(k.left>0)return [k.work,k.work===9?'Washing…':'Preparing…']
 if(h?.state==='dirty')return [9,'Wash the plate']
 if(h?.state==='burnt')return [6,'Throw the burnt food away']
 if(h?.state==='raw')return [2,h.id?'Chop greens':'Fillet fish']
 const need=id=>k.tables.findIndex(t=>t.recipe===id)
 if(h?.state==='plated')return need(h.id)>=0?[7+need(h.id),'Serve '+recipes[h.id].short+' at table '+(need(h.id)?'B':'A')]:[6,'No matching guest · recycle plate']
 if(h?.state==='hot'||h?.state==='cut'&&h.id===1&&need(1)>=0)return k.plates?[5,'Plate the '+recipes[h.id].short]:[6,'No plates · discard, then clear a table']
 const free=k.pans.findIndex(o=>!o)
 if(h)return free<0?[6,'Pans full · discard or wait']:[3+free,h.id?'Simmer herb soup':'Sear the fillet']
 // Finish the hot dish before starting another order on the guided shift.
 const ready=k.pans.findIndex(o=>o&&!o.burnt&&o.left<=0)
 if(ready>=0&&k.plates)return [3+ready,'Collect '+recipes[k.pans[ready].id].short+' from Pan '+(ready+1)]
 const burnt=k.pans.findIndex(o=>o?.burnt)
 if(burnt>=0)return [3+burnt,'Remove burnt food']
 const soon=k.pans.findIndex(o=>o&&o.left>0&&(k.day===1||o.left<=1.5))
 if(soon>=0&&k.plates)return [-1,'Collect from Pan '+(soon+1)+' when it says Ready']
 const dirty=k.tables.findIndex(t=>t.dirty)
 if(dirty>=0&&!k.tables[dirty].bussing&&(!k.plates||!k.helper))return [7+dirty,'Clear the dirty plate']
 const order=k.tables.find(t=>t.recipe!=null&&!k.pans.some(o=>o?.id===t.recipe))
 if(order&&k.plates)return [order.recipe?1:0,order.recipe?'Take greens for '+recipes[order.recipe].short:'Take a fish to fillet']
 const cooking=k.pans.findIndex(Boolean)
 if(cooking>=0)return [-1,'Watch the pan · collect when ready']
 return [-1,'Waiting for the next guest']
}
export function command(k,value){
 if(value===14){k.mode='abort';return}
 if(value===15&&k.mode==='open'){k.mode='paused';return}
 if(value===16&&k.mode==='paused'){k.mode='open';return}
 if(k.mode==='brief'||k.mode==='lost'){
  if(k.day===1?value!==10:![11,12,13,17].includes(value))return
  const next=kitchen({dining:{days:k.day-1}},k.helper)
  for(const key of Object.keys(k))delete k[key]
  Object.assign(k,next,{rush:value===17,perk:value===17?0:value-10,mode:'open',plates:value===11?3:2})
  seat(k,0)
  if(k.rush)seat(k,1)
  else k.tables[1]={delay:k.day===1?13:4}
  return
 }
 if(k.mode!=='open'||k.left>0||!stations[value])return
 k.targetStation=value;k.message='';k.messageTime=0
}
function tell(k,text){k.message=text;k.messageTime=2.4}
function interact(k,i){
 const h=k.hand
 if(i<2){
  if(h)return tell(k,'Hands full · finish the dish or use Bin')
  k.hand={id:i,state:'raw'}
 }else if(i===2||i===9){
  if(i===2?h?.state!=='raw':h?.state!=='dirty')return tell(k,i===2?'Bring raw fish or greens':'Bring a dirty plate')
  k.work=i;k.left=i===9?1.25:.85
 }else if(i===3||i===4){
  const pan=k.pans[i-3]
  if(pan){
   if(h)return tell(k,'Empty your hands to collect')
   if(pan.left>0)return tell(k,'Still cooking')
   k.hand={id:pan.id,state:pan.burnt?'burnt':'hot'};k.pans[i-3]=null
  }else{
   if(h?.state!=='cut')return tell(k,'Prepare ingredients at Prep first')
   const id=h.id?2:0
   k.pans[i-3]={id,left:recipes[id].cook};k.hand=null
  }
 }else if(i===5){
  if(!k.plates)return tell(k,'Clear a table and wash up first')
  if(h?.state!=='hot'&&!(h?.state==='cut'&&h.id===1))return tell(k,'Bring cooked food or chopped greens')
  k.plates--;h.state='plated'
 }else if(i===6){
  if(!h)return tell(k,'Hands empty')
  if(h.state==='dirty')return tell(k,'Take dirty dishes to the sink')
  if(h.state==='plated')k.plates++
  k.hand=null
 }else{
  const t=k.tables[i-7]
  if(t.dirty){
   if(h)return tell(k,'Clear with empty hands')
   k.hand={state:'dirty'};k.tables[i-7]={delay:2};return
  }
  if(t.recipe==null)return tell(k,'Waiting for guests')
  if(h?.state!=='plated'||h.id!==t.recipe)return tell(k,'Table wants '+recipes[t.recipe].name)
  k.combo++;k.best=Math.max(k.combo,k.best)
  const tip=(t.left>t.patience*.5?2:1)+(k.combo>1?1:0)+(k.rush?2:0)
  k.tips+=tip;k.served++;k.hand=null
  k.tables[i-7]={dirty:true,bussing:k.helper?6:0,id:t.recipe}
  tell(k,'Served · +'+tip+' cr tip')
  if(k.served===k.target)k.mode='won'
 }
}
export function kitchenStep(k,input,dt){
 if(k.mode!=='open')return
 k.time+=dt
 if(k.messageTime>0)k.messageTime-=dt
 for(const p of k.pans)if(p&&!p.burnt){
  p.left-=dt
  if(p.left<-(k.perk===2?18:9)){p.burnt=true;k.burns++;k.combo=0;tell(k,'Burnt · empty the pan into the bin')}
 }
 for(let i=0;i<2;i++){
  const t=k.tables[i]
  if(t.recipe!=null&&(t.left-=dt)<=0){
   k.lost++;k.combo=0;k.tables[i]={delay:2};tell(k,'A guest left · '+k.lost+'/3')
   if(k.lost===3){k.mode='lost';return}
  }else if(t.bussing>0&&(t.bussing-=dt)<=0){k.plates++;k.tables[i]={delay:1}}
  else if(t.delay>0)t.delay-=dt
 }
 load(k)
 if(k.left>0){
  if((k.left-=dt)<=0){
   if(k.work===9){k.hand=null;k.plates++}else k.hand.state='cut'
  }
  return
 }
 let dx=input.r,dz=-input.f,limit=5.3*dt
 if(Math.hypot(dx,dz)>.13)delete k.targetStation
 else if(k.targetStation!=null){
  const i=k.targetStation,[,x,z,u,v]=stations[i]
  dx=u-k.x;dz=v-k.z
  if(Math.hypot(dx,dz)<.09){k.a=Math.atan2(x-u,z-v);delete k.targetStation;interact(k,i);return}
 }else return
 const d=Math.hypot(dx,dz)
 k.a=Math.atan2(dx,dz)
 k.x=Math.max(-2.62,Math.min(2.62,k.x+dx*Math.min(1,limit/d)))
 k.z=Math.max(-2.6,Math.min(2.42,k.z+dz*Math.min(1,limit/d)))
}
