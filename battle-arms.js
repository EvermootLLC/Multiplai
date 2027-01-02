import {fireRay,sight} from './field.js?v=ops8'

const classes=[
 ['Assault','Extra 30 armor'],
 ['Medic','Heal nearby infantry'],
 ['Support','Resupply nearby allies'],
 ['Engineer','Repair nearby armor']
]
// name, render kit, trigger, capacity, cycle, damage, range, velocity, reload, handling
const arsenals={
 vietnam:[
  ['Jungle carbine','smg','Auto',30,6,17,45,128,114,.012],
  ['Scout rifle','rifle','Semi',15,13,37,65,165,95,.006],
  ['Service rifle','service rifle','Burst',27,5,22,55,145,128,.009],
  ['Field bow','recurve','Charge',1,16,108,62,52,38,.006]],
 western:[
  ['Repeater','rifle','Semi',10,19,49,62,110,117,.009],
  ['Revolver','revolver','Semi',6,14,38,38,90,90,.014],
  ['Volley gun','rifle','Burst',12,7,28,42,98,141,.014],
  ['Hunting bow','hunting bow','Charge',1,18,115,65,49,43,.005]],
 marine:[
  ['Storm carbine','pulse rifle','Auto',40,5,14,52,120,113,.013],
  ['Arc pistol','pistol','Semi',14,12,33,45,125,91,.007],
  ['Triad','pulse rifle','Burst',30,4,21,63,165,130,.008],
  ['Rail lance','sniper','Charge',4,22,135,83,240,145,.004]]
}
const rigs={western:'Gatling wagon',marine:'Siege skimmer',vietnam:'Scout carrier'}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function profile([name,kit,mode,mag,cycle,power,range,speed,load,spread],i){
 return {name,kit,mode,mag,cycle,power,range,speed,load,spread,role:classes[i]?.[0],perk:classes[i]?.[1]}
}
export function armory(id){
 return [...arsenals[id], [rigs[id],id==='marine'?'pulse rifle':'smg','Auto',55,5,19,56,154,180,.018]].map(profile)
}
export function equipSeat(m,w,i){
 const a=m.battle.arms[i]
 if(!a)return
 if(i!==4)w.role=i
 w.p.cool=0
 w.arm=a;w.gear=a.name;w.p.kit.weapon=a.kit
 w.mag=w.ammo=a.mag;w.reserve=a.mag===1?22:a.mag*5
 w.charging=w.reload=w.volley=w.bloom=0
 w.held=false;w.lastRay=null
}
export function load(w){
 if(w.reload||w.volley||!w.reserve||w.ammo===w.mag||w.p.fall)return
 w.charging=0
 w.loadTime=w.reload=w.arm.load+(w.ammo?0:12)
}
function disperse(ray,w,c,t){
 if(!Array.isArray(ray)||ray.length!==6||!ray.every(Number.isFinite)||Math.abs(Math.hypot(...ray.slice(3))-1)>.001)return
 const [x,y,z,u,v,h]=ray
 const spread=w.arm.spread*(c.precision?.24:1)*(1+Math.min(1,Math.hypot(c.f||0,c.r||0))*1.45)+w.bloom*.009
 const a=Math.sin(t*73.3+w.shots*9)*9
 const dir=[u+Math.sin(a)*spread,v+Math.cos(a)*spread+w.bloom*.01,h]
 const n=Math.hypot(...dir)
 return [x,y,z,...dir.map(j=>j/n)]
}
export function trigger(m,w,c){
 const {p,arm:a}=w,held=!!c.fire,edge=held&&(!w.held||c.pressed)
 if(p.cool>0&&p.cool<1e-7)p.cool=0
 w.held=held
 w.bloom=Math.max(0,w.bloom-.065)
 if(w.reload&&!--w.reload){
  const n=Math.min(w.mag-w.ammo,w.reserve)
  w.reserve-=n;w.ammo+=n
 }
 if(p.fall||p.air||p.traverse||w.reload||!w.ammo){w.charging=w.volley=0;return}
 if(c.ray)w.lastRay=c.ray
 else if(held&&!w.volley)w.lastRay=null
 let scale=1
 if(a.mode==='Charge'){
  if(held){if(!(p.cool>0))w.charging=Math.min(66,w.charging+1);return}
  const ticks=w.charging
  w.charging=0
  if(ticks<9)return
  scale=.28+.72*ticks/66
 }else if(a.mode==='Burst'){
  if(edge&&!w.volley&&!(p.cool>0))w.volley=Math.min(3,w.ammo)
  if(!w.volley)return
 }else if(a.mode==='Semi'?!edge:!held)return
 if(p.cool>0)return
 let ray=w.lastRay
 if(!ray){
  const chest=o=>({x:o.x,y:(o.y||0)+1.1,z:o.z})
  const targets=m.foes.filter(o=>!o.down&&!o.fall&&dist(o,p)<a.range&&sight(m.s,m.plan,chest(p),chest(o)))
  const b=targets.find(o=>o===w.selected)||targets.sort((x,y)=>dist(x,p)-dist(y,p))[0]
  if(!b){w.volley=0;return}
  const dx=b.x-p.x,dz=b.z-p.z,dy=(b.y||0)-(p.y||0),d=Math.hypot(dx,dz,dy)||1
  ray=[p.x,(p.y||0)+1.1,p.z,dx/d,dy/d,dz/d]
 }
 const aimed=disperse(ray,w,c,m.ticks)
 if(!aimed||!fireRay(m.s,m.plan,p,aimed,true,false,{range:a.range,speed:a.speed*(.65+.35*scale),power:a.power*scale})){
  w.volley=0;return
 }
 const q=m.s.field.shots.at(-1)
 const d=dist(p,q.end)
 const target=m.foes.find(o=>'walker '+(o.id+1)===q.to)
 const head=target&&!target.armorUnit&&q.end.y>(target.y||0)+1.56
 q.power=Math.round(q.power*(head?1.7:1)*Math.max(.58,1-Math.max(0,d/a.range-.42)*.68))
 if(target?.armorUnit)q.power=Math.round(q.power*(w.role===3?1.35:.65))
 w.bloom=Math.min(2,w.bloom+(c.precision?.38:.7))
 w.shots++;w.ammo--
 const pause=w.volley&&!--w.volley?17:a.cycle
 p.cool=pause/60*(m.id==='western'&&w.active?.64:1)
 if(!w.ammo)load(w)
}
