import {naturalHeight} from './highlands.js?v=high1'
import {surfaces,hits} from './city.js?v=ward2'

// A single deterministic survey supplies both the authoritative worker and
// the instanced renderer. Node IDs are never indices in a culled draw list.
function survey(){
 let state=1729+173
 const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const plants=[],nodes=[],trunk='trunk',crown='crown',cone='cone'
 const flowers=[0xffca39,0xfff7c4,0xf79165,0xc3a4ff]
 const palettes=[[0x206749,0x3a9950,0x94c63f],[0x347442,0x8ab54a,0xcad957],
  [0xaf522d,0xee8831,0xffc34b],[0x9c3f32,0xd65a3b,0xff9652]]
 function plant(x,z,h,kind,starter=false){
  if(Math.abs(x)>128||Math.abs(z)>116||Math.hypot(x,z+23)<10)return
  if(!starter&&Math.abs(x)<33&&z>=-13&&z<=21)return
  if(kind!=='shrub'&&nodes.some(p=>(x-p.x)**2+(z-p.z)**2<14))return
  const parts=[]
  const add=(g,color,u,y,v,w,b,d)=>parts.push({g,color,u,y,v,w,b,d,angle:rng()*Math.PI})
  const pine=kind==='pine'
  if(pine||kind==='tree'){
   add(trunk,0x855038,0,h*.29,0,h*.039,h*.71,h*.039)
   if(pine){
    for(let i=0;i<3;i++){
     const w=h*(.29-.052*i)
     add(cone,[0x1b5a49,0x26785a,0x50a76a][i],0,h*(.4+i*.19),0,w,h*.54,w)
    }
   }else{
    const colors=palettes[Math.floor((x>32||z>38?4:2)*rng())]
    const r=h*(.29+rng()*.09)
    add(crown,colors[0],0,h*.54,0,r,.28*h,r)
    for(let i=0;i<3;i++){
     const t=x+2.094*i
     add(crown,colors[1],Math.sin(t)*.45*r,h*(.63+.09*rng()),Math.cos(t)*.45*r,.77*r,.22*h,.78*r)
    }
    add(crown,colors[2],.06*h,.83*h,0,.77*r,.21*h,.72*r)
   }
  }else if(kind==='stone'||kind==='iron'){
   const ore=kind==='iron'
   add(crown,ore?0x454552:0x728290,0,h*.22,0,h,h*.72,h*.79)
   add(crown,ore?0x65505a:0xabb8bc,h*.7,h*.15,-.36*h,h*.53,h*.45,h*.47)
   add(crown,ore?0x98523a:0xc5ceca,-h*.31,h*.54,h*.14,h*.55,h*.48,h*.5)
   if(ore)for(let i=0;i<6;i++){
    const a=i*2.4,r=i<3?.74:.39
    add(crown,i%2?0xffb066:0xde6934,Math.cos(a)*r*h,h*(i<3?.5:.87),Math.sin(a)*r*h,.24*h,.22*h,.22*h)
   }
  }else{
   add(crown,rng()<.55?0x79ae3c:0x4b944b,0,h*.33,0,h,h*.69,h*.89)
   if(rng()<.68){
    const col=flowers[Math.floor(rng()*flowers.length)]
    for(let i=0;i<3;i++)add(crown,col,(rng()-.5)*h,h*(.85+.16*rng()),(rng()-.5)*h,.105,.106,.106)
   }
  }
  const resource=kind==='tree'||pine?'wood':kind==='shrub'?null:kind
  const plant={x,z,h,r:Math.max(.85,h*(resource==='wood'?.51:1.45)),parts,resource,kind}
  plants.push(plant)
  if(resource){plant.id=nodes.length;nodes.push(plant)}
 }
 // Clear sight lines between groups. The centre stays open for construction.
 for(const [x,z,h] of [[-9,-19,5.4],[-12,-23,7],[24,-20,6],[31,-26,5.4],[28,-31,7]]){
  plant(x,z,h,x<0?'tree':'pine')
 }
 for(let i=0;i<62;i++){
  const x=rng()*238-119,z=rng()*216-108
  const summit=naturalHeight(x,z)>5.3
  const n=2+Math.floor(rng()*4)
  for(let j=0;j<n;j++){
   const u=x+rng()*14-7,v=z+rng()*12-6
   if(Math.abs(u-10)<10&&v<0&&v>-62)continue
   plant(u,v,3.6+rng()*4.8,rng()<(summit?.87:.24)?'pine':'tree')
  }
  if(summit)plant(x,z,1+rng()*.9,'stone')
  for(let j=0;j<4;j++)plant(x+16*rng()-8,z+16*rng()-8,.45+rng()*.61,'shrub')
 }
 for(let i=0;i<100;i++){
  const x=rng()*244-122,z=rng()*218-109
  for(let j=0;j<3;j++)plant(x+rng()*4-2,z+rng()*3-1.5,.25+rng()*.39,'shrub')
 }
 for(let i=0;i<48;i++){
  const x=rng()*42-11,z=-14-rng()*12
  if(x<6||x>15||z< -22)plant(x,z,.32+rng()*.46,'shrub')
 }
 // Frame the low saddle with two outcrops visible from the starting meadow.
 for(const [x,z,h,kind] of [
  [-3,-50,6.6,'pine'],[1,-54,8.4,'pine'],[4,-50,4.9,'pine'],[1,-47,2.5,'stone'],
  [17,-39,5.9,'tree'],[22,-43,8.3,'pine'],[19,-47,5.6,'pine'],[16,-37,1.7,'stone'],
  [21,-38,1.2,'stone'],[18,-35,.6,'shrub'],[14,-38,.55,'shrub'],[6,-51,.75,'shrub']
 ])plant(x,z,h,kind)
 // Keep a starter stand within sight, with the camp and flight lanes free.
 for(const row of [[4,-10,4.9,'tree'],[9,-12,1.32,'stone'],[15,-10,1.37,'iron'],[19,-12,5.6,'pine'],[-3,12,1.22,'iron'],[2,14,1.26,'stone'],[19,10,4.7,'tree']])plant(...row,true)
 for(let i=0;i<110;i++){
  const x=rng()*236-118,z=rng()*214-107
  if(nodes.some(o=>o.resource!=='wood'&&(x-o.x)**2+(z-o.z)**2<116))continue
  plant(x,z,1.05+rng()*.68,i%2?'iron':'stone')
 }
 return {plants,nodes}
}
export const {plants,nodes}=survey()

export function clearance(city){
 const roads=surfaces(city)
 return (x,z,r)=>{
  if(roads){
   const a=Math.ceil(x-r-.6),b=Math.floor(x+r+.6),c=Math.ceil(z-r-.6),d=Math.floor(z+r+.6)
   for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
    const k=roads.index(i,j)
    if(roads.road[k]||roads.walk[k])return true
   }
  }
  return city?.lines?.some(o=>hits(o,[x,z],r+3.6))
 }
}
export function displaced({x,z,r},boxes,clear){
 return boxes.some(b=>Math.abs(x-b.x)<b.w/2+r+2.3&&Math.abs(z-b.z)<b.d/2+r+2.3)||clear?.(x,z,r)
}
const surveys=new WeakMap()
export function standing(s){
 const c=s.camp
 if(!c)return []
 let last=surveys.get(s.city)
 const sites=s.sites||[]
 if(last&&last.layout===c.layoutRev&&last.rev===c.forestRev&&last.lots.length===sites.length&&sites.every((t,i)=>t.lot===last.lots[i]))return last.visible
 const boxes=sites.filter(t=>t.placement).map(t=>t.placement.exterior).concat(c.items)
 const clear=clearance(s.city)
 const visible=nodes.filter(q=>!c.cuts?.[q.id]?.until&&!displaced(q,boxes,clear))
 if(s.city)surveys.set(s.city,{layout:c.layoutRev,rev:c.forestRev,lots:sites.map(t=>t.lot),visible})
 return visible
}
