import * as T from './three.module.min.js'

// Reuse the same meshes across snapshots, shifts and properties.
export function bakehouseView(room,box,batch){
 const root=new T.Group();room.add(root)
 function make(kind){
  const g=new T.Group()
  const part=(...args)=>box(g,...args)
  const crust=kind==='dough'?0xffebbb:0xc66929
  if(kind==='sack'){
   part(0xeee1b6,0,0,0,.42,.48,.3)
   part(0xf7ce7e,0,.26,0,.26,.1,.24)
   part(0x33767b,0,0,0,.43,.14,.31)
  }else if(kind==='bowl'){
   part(0x2d7780,0,-.06,0,.43,.2,.34)
   part(0x8ad6d1,0,.06,0,.52,.08,.42)
   part(0xffe7ac,0,.11,0,.42,.08,.33)
   part(0x744833,.13,.24,0,.05,.39,.05).rotation.z=-.35
  }else{
   part(crust,0,0,0,.5,.19,.29)
   part(kind==='dough'?0xfff3d0:0xec9844,0,.105,0,.42,.07,.25)
   for(const x of [-.13,0,.13])part(0xffda8e,x,.15,0,.042,.024,.22).rotation.y=.32
  }
  batch(g);root.add(g);return g
 }
 const actors=Array.from({length:4},()=>Object.fromEntries(['sack','bowl','dough','bread','hot'].map(k=>[k,make(k)])))
 const loaves=Array.from({length:8},()=>make('bread')),sack=make('sack')
 const fire=box(root,0xff982c,0,0,0,1.6,.44,.12)
 const steam=Array.from({length:6},()=>box(root,0xffe7c3,0,0,0,.07,.1,.07))
 let firm
 function update(f){
  firm=f;root.visible=!!f?.recipe
  if(!root.visible)return
  const bin=f.recipe[0].surface,counter=f.recipe.at(-1).surface
  sack.position.set(bin.x,1.47,bin.z)
  loaves.forEach((g,i)=>{
   g.visible=i<firm.stock
   g.position.set(counter.x+(i%4-1.5)*.65,1.22,counter.z+(i<4?-.23:.23))
  })
 }
 function pose(p,task,i,time){
  if(!root.visible||!task?.batch||task.finished)return p
  const k=task.stage,g=firm.recipe[k],carry=g.carry
  const obj=actors[i][carry||({3:'dough',5:'hot',7:'bread'})[k]]
  if(!obj)return p
  obj.visible=true
  if(carry){
   const x=p.x+Math.sin(p.a)*.51,z=p.z-Math.cos(p.a)*.51,y=1.26+.025*Math.sin(time*.01)
   obj.position.set(x,y,z);obj.rotation.y=-p.a
   return {...p,grip:{x,y,z,a:-p.a,width:.23}}
  }
  const {x,z}=g.surface
  obj.rotation.y=0
  obj.position.set(x,k===7?2.14:k===5?.99:1.17,k===5?z-1.06:z)
  if(k===5&&task.wait>0){
   fire.visible=true;fire.position.set(x,.74,z-1.05)
   fire.scale.y=.35+.08*Math.sin(time*.017)
  }
  if(k===7&&task.wait>0)steam.forEach((m,n)=>{
   m.visible=true;m.position.set(x+.12*Math.sin(n),2.35+((time/950+n/6)%1)*.52,z+.18*Math.cos(n))
  })
  return p
 }
 return {update,draw(p,npcs,time){
  if(!root.visible)return {players:[p],people:npcs}
  for(const set of actors)for(const item of Object.values(set))item.visible=false
  fire.visible=false;for(const m of steam)m.visible=false
  return {players:[pose(p,firm.relief?.task,0,time)],people:npcs.map((q,i)=>pose({...q,resident:{phase:'working'}},q.batch,i+1,time))}
 }}
}
