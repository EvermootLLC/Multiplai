import * as T from './three.module.min.js'

// The blueprint owns the actions and job posts. Pick a prop by trade.
export function kitFor(family){
 if(family==='Medical')return ['care kit','aid']
 if(['Tavern','Food Production'].includes(family))return ['serving tray','tray']
 if(['Workshop','Construction & Building','Resource Processing','Resource Gathering','Artisan'].includes(family))return ['mallet','tool']
 if(['Market','Stockpile','Farm','Sanitation & Waste'].includes(family))return ['supply crate','crate']
 if(['School','Office','Civic','Research & Discovery','Entertainment','Church','Burial & Memorial'].includes(family))return ['ledger','book']
 return ['lantern','lamp']
}
export function jobKit(room,box,batch){
 const root=new T.Group()
 room.add(root)
 function model(kind){
  const g=new T.Group(),add=(...a)=>box(g,...a)
  if(kind==='aid'){
   add(0xfff8de,0,0,0,.47,.33,.24)
   for(const z of [-.125,.125]){
    add(0xe94f38,0,0,z,.2,.06,.02);add(0xe94f38,0,0,z,.06,.2,.02)
   }
   add(0x35505b,0,.19,0,.18,.08,.08)
  }else if(kind==='tool'){
   add(0x924b28,0,0,0,.45,.07,.08)
   add(0x414e5d,.21,0,0,.16,.32,.17)
   add(0xe3b45d,.21,.16,0,.17,.05,.18)
  }else if(kind==='book'){
   add(0x3a5b86,0,0,0,.54,.07,.32)
   for(const x of [-.13,.13]){
    add(0xffedc9,x,.05,0,.24,.05,.29)
    for(let i=-1;i<=1;i++)add(0x88664c,x,.078,i*.055,.16,.008,.012)
   }
  }else if(kind==='tray'){
   add(0x377279,0,0,0,.61,.05,.36)
   add(0xfff1d5,-.1,.05,0,.32,.05,.29)
   add(0xcf7134,-.1,.11,0,.22,.09,.18)
   add(0xffce71,.19,.13,0,.12,.21,.12)
  }else if(kind==='crate'){
   add(0x955529,0,0,0,.53,.29,.37)
   for(const y of [-.13,.13])add(0xf4bd72,0,y,0,.56,.055,.39)
   for(let i=0;i<6;i++)add(i%2?0xddeb67:0xff7250,(i%3-1)*.16,.17,i<3?-.08:.08,.14,.1,.13)
  }else{
   add(0xffc043,0,0,0,.21,.3,.21)
   for(const y of [-.16,.16])add(0x35445a,0,y,0,.3,.06,.3)
  }
  batch(g);root.add(g);return g
 }
 const pool=new Map()
 function pose(p,i,kind,time,working,progress){
  const key=kind+i
  if(!pool.has(key))pool.set(key,model(kind))
  const item=pool.get(key)
  item.visible=true
  const t=working?Math.sin(progress*Math.PI):0
  const wave=t*Math.sin(progress*Math.PI*(kind==='tool'?8:4))
  const reach=.47+t*.2,side=kind==='book'||kind==='tray'?wave*.12:0
  const x=p.x+Math.sin(p.a)*reach+Math.cos(p.a)*side,z=p.z-Math.cos(p.a)*reach+Math.sin(p.a)*side
  const y=1.2+(kind==='tool'?wave*.28:-.15*t+wave*.07)+.018*Math.sin(time*.009)
  item.position.set(x,y,z)
  item.rotation.set(kind==='book'?-.35:0,-p.a,kind==='tool'?wave*.95:0,'YXZ')
  return {...p,onDuty:true,jobLean:.23*t,grip:{x,y,z,a:-p.a,width:kind==='lamp'?.12:.2}}
 }
 return function draw(state,firm,family,time){
  for(const item of pool.values())item.visible=false
  if(!firm||firm.recipe)return state
  const kind=kitFor(family)[1],task=firm.relief?.task
  if(task?.indoor){
   const p=state.players[0],active=task.pending!=null&&!p.route?.length
   state.players[0]=pose(p,0,kind,time,active||!!task.remaining,active?1-task.motion/1.45:1-(task.remaining||0)/4)
  }
  state.people=state.people.map((q,i)=>pose(q,i+1,kind,time,q.posted,(q.delay%90)/90))
  return state
 }
}
