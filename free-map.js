import {missions} from './scenario-list.js?v=ops1'

// Both the renderer and the simulation rebuild these landmarks from a known
// map ID. Do not accept arbitrary geometry or storage names from a URL.
export const validMap=id=>typeof id==='string'&&Object.hasOwn(missions,id)?id:null
export function outpost(id){
 const props=[]
 function prop(type,x,z,w,d,h,detail){
  props.push({type,x,z,w,d,h,detail})
 }
 // The centre lane, practice course, founding plots and plaza helipad stay open.
 if(id==='vietnam'){
  prop('hut',-4.6,-14.2,5.4,4,3.8)
  prop('palm',-1.4,-13.5,.7,.7,6.5)
  prop('hut',-17,-9,7,5,4)
  prop('hut',25,-8,6,5,4)
  prop('tent',-18,12,7,5,3.4)
  prop('radio',-22,-7,1.5,1.5,4)
  prop('bag',10,-6,4,1,1.05)
  prop('crate',-9,6,2,2,1.4)
  for(const [x,z] of [[-24,-10],[-15,6],[-8,14],[8,12],[14,8],[18,-7],[27,-5],[-27,9],[-28,17],[26,16],[-14,-6]])prop('palm',x,z,.7,.7,7)
 }else if(id==='western'){
  for(const n of [-1,1]){
   const names=n>0?['SALOON','HOTEL','DEPOT']:['BANK','SHERIFF','LIVERY']
   for(const [i,z] of [-8,8,16].entries()){
    prop('front',n*(i?13:n>0?23:15),z,7,7,i===1?6.8:5.2,{index:i,side:n,label:names[i]})
   }
  }
  prop('wagon',-7,10,2.5,4,1.6)
  prop('crate',7,-5,2,2,1.45)
  prop('tower',-5,-14,3.6,3.6,8)
 }else if(id==='marine'){
  for(const side of [-1,1]){
   prop('hangar',side*26,12,9,11,6,{side})
   prop('tower',side*25,-9,3,3,10)
   prop('crate',side*10,14,3,2,1.4)
  }
  prop('relay',-4.7,-14,2.6,2.6,7.5)
 }
 return props
}
export function mapBlocks(id){
 return outpost(id).map(o=>[o.type==='crate'||o.type==='bag'?'bench':'outpost',o.x,o.z,o.w,o.d,o.h])
}
export function startOutpost(s,p){
 const info=missions[s.scenario]
 s.minutes=info.style==='hunter'?965:info.style==='marine'?990:545
 s.field={shots:[]}
 p.kit={style:info.style,weapon:info.gear.toLowerCase()}
 for(const [i,b] of s.bots.entries()){
  b.kit={style:info.style,weapon:p.kit.weapon,color:i?'orange':'teal'}
  Object.assign(b,{x:i?2.8:-2.8,z:7,a:Math.PI,y:0})
 }
 // Let the player choose the first site. The normal growth toggle can
 // activate both the autonomous camp crew and its construction projects.
 s.camp.crew.enabled=s.camp.crew.town.enabled=false
 s.camp.crew.phase='Standing by'
 Object.assign(s.camp.pack,{wood:12,stone:6,cloth:4,scrap:4,iron:2})
}
