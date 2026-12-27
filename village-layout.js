import {front,plots} from './plots.js?v=squadflight1'

// Evermoot Settlement, Village / Balanced / seed 614. Adapt the six
// generated patterns to Tiny Town's surveyed entrances and road reserve.
// Junction depths are in plot index order, followed by the south gateway.
const patterns={
 tudor:        {name:'Croft fork',       order:[0,1,3,2,5,4], depths:[6.5,7.6,8,6.6,6.5,4.7,8.1]},
 contemporary: {name:'Garden boulevards',order:[2,0,4,1,3,5], depths:[8,8,8,8,8,4.7,8]},
 orbital:      {name:'Orbital belts',    order:[0,2,1,4,3,5], depths:[7,8,7.6,6.9,6.4,4.7,7.3]},
 roman:        {name:'Roadside vicus',   order:[1,0,3,2,4,5], depths:[7.5,7.5,7.5,7.5,7.5,4.7,7.5]},
 elven:        {name:'Sapling fork',     order:[3,1,0,5,2,4], depths:[7.9,6.4,7.3,7.2,6,4.7,6.5]},
 pirate:       {name:'Smuggler bend',    order:[2,4,0,3,1,5], depths:[6.4,7.4,8.1,6.2,6.1,4.7,8.3]}
}

// Test the entire work lane against expanded rectangular footprints. The
// world handles temporary vehicles and pedestrians at construction time.
function clear([x,z,u,v],blocks){
 return !blocks.some(([,cx,cz,w,d])=>{
  let lo=0,hi=1
  for(const [a,b,r] of [[x-cx,u-x,w/2+.91],[z-cz,v-z,d/2+.91]]){
   if(!b){if(Math.abs(a)>r)return false;continue}
   const p=(-r-a)/b,q=(r-a)/b
   lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
  }
  return lo<=hi
 })
}

export function villageLayout(s,plan,style,free){
 const pattern=patterns[style]??patterns.tudor
 const {name,order,depths}=pattern
 const blocked=[...plan.blocks,...plots.map(([x,z])=>['plot',x,z,5,4])]
 const street=[7.5,10.1],gate=[7.5,depths[6]]
 const node=plots.map(([x],i)=>[i===0?-1.6:i===1?-7.6:x,depths[i]])
 // Split the orbital ring into two routes from the same street entrance.
 const ring=style==='orbital',west=[4.5,7.3],east=[10.5,7.3],north=[7.5,5.7]
 const trunk=ring?[street,west,north,east,street]:[street,gate]
 const segments=points=>points.slice(1).map((p,i)=>[...points[i],...p])
 const roads=segments(trunk)
 const selected=[]
 if(!roads.every(r=>clear(r,blocked)))return {name,lots:[],roads:[]}
 for(const [start,indices] of [[ring?west:gate,[0,1,3,5]],[ring?east:gate,[2,4]]]){
  const path=[start]
  for(const index of indices){
   path.push(node[index])
   if(!free.includes(index))continue
   // Bend both central lanes around the stockpiles and workbench at z=4.
   const lane=index<2?[[node[index][0],2.55]]:[]
   const route=segments([...path,...lane,front(index)])
   if(route.every(r=>clear(r,blocked)))selected.push({index,route})
  }
 }
 selected.sort((a,b)=>order.indexOf(a.index)-order.indexOf(b.index))
 if(selected.length<2)return {name,lots:[],roads:[]}
 const lots=selected.slice(0,4).map(({index,route},i)=>{
  for(const r of route)if(!roads.some(t=>t.every((v,k)=>v===r[k])))roads.push(r)
  // Give each pair a workplace, with a home first at the civic junction.
  return {plot:index,kind:i%2?'workshop':'house'}
 })
 return {name,lots,roads}
}
