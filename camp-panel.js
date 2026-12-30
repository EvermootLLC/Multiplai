import {tradeSite} from './industry.js?v=freight1'
import {materials,candidates,progress,reservations} from './gather.js?v=freight1'
import {campStatus,campSetup,campCatalog,campGain,campResources} from './camp.js?v=freight1'
const cost=bag=>campResources.filter(k=>bag[k]).map(k=>bag[k]+' '+k).join(' · ')||'Empty'
const total=bag=>Object.values(bag).reduce((n,t)=>n+t,0)
const colors={fire:'#ff9252',stockpile:'#e0b472',fence:'#e9bc82',palisade:'#a97347',barricade:'#a0bdb9',bag:'#6fc498',chest:'#ffcd6d'}

// A north-up plan, centered on the player. Send coordinates only on confirmation.
// A separate auto placement option is available for dictation and quick builds.
function placement(p,s,kind,turn,point,choose){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=600;canvas.height=420;canvas.className='campPlan'
 canvas.ariaLabel='Camp placement map. North is up. Tap to position.'
 g.scale(2,2);g.translate(150,105);g.fillStyle='#173c36';g.fillRect(-150,-105,300,210)
 const x=o=>(o.x-p.x)*10,z=o=>(o.z-p.z)*10
 g.strokeStyle='#85c3aa2e'
 for(let n=-15;n<=15;n++){
  g.beginPath();g.moveTo(n*10,-105);g.lineTo(n*10,105);g.moveTo(-150,n*10);g.lineTo(150,n*10);g.stroke()
 }
 g.strokeStyle='#9ae4c18a';g.beginPath();g.arc(0,0,100,0,Math.PI*2);g.stroke()
 function rect(o,style){
  g.fillStyle=style;g.fillRect(x(o)-o.w*5,z(o)-o.d*5,o.w*10,o.d*10)
 }
 for(const o of s.sites)if(o.placement)rect(o.placement.exterior,'#778880')
 for(const o of s.camp.items)rect(o,colors[o.kind])
 for(const o of s.cars)rect({...o,w:3.2,d:3.2},'#8295aa')
 for(const o of [...s.bots,...s.people,p]){
  if(o.onFinch||o.ride>=0||o.building||o.resident?.inside)continue
  g.fillStyle=o===p?'#fff':'#ffaf90';g.beginPath();g.arc(x(o),z(o),4.5,0,Math.PI*2);g.fill()
 }
 g.fillStyle='white';g.font='bold 12px system-ui';g.fillText('N ↑',-138,-85);g.fillText('1 m grid',89,95)
 if(point){
  const o=campCatalog[kind],w=(turn%2?o.d:o.w)*10,d=(turn%2?o.w:o.d)*10
  g.fillStyle='#68f1c7aa';g.fillRect(x(point)-w/2,z(point)-d/2,w,d)
  g.strokeStyle='#a0ffe3';g.lineWidth=2;g.strokeRect(x(point)-w/2,z(point)-d/2,w,d)
 }
 canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect()
  const dx=Math.round(((e.clientX-b.left)/b.width-.5)*60)/2,dz=Math.round(((e.clientY-b.top)/b.height-.5)*42)/2
  if(Math.hypot(dx,dz)<=10)choose({x:p.x+dx,z:p.z+dz})
 }
 return canvas
}
export function campPanel({node,button,send,close}){
 let section='Supplies',kind='fire',turn=0,point,confirm
 const run=(action,params={})=>{close();send({type:'lab',op:'camp',action,...params})}
 const cmd=(label,a,data,css)=>button(label,()=>run(a,data),css)
 function reset(){point=confirm=undefined;section='Supplies'}
 function paint({s,p,content,grid,help,label,draw}){
  const c=s.camp
  if(!c)return help('Waiting for camp supplies…')
  const {weight,capacity,available,cache,fire,bag,chest,stockpile}=campStatus(c,p)
  const top=node('div',null,'campPack')
  top.append(node('b','Pack '+weight+' / '+capacity),node('b','Energy '+c.energy+'%'),node('span',cost(c.pack)))
  content.append(top)
  const tabs=grid()
  for(const name of ['Supplies','Build','Camp gear']){
   tabs.append(button(name,()=>{section=name;point=confirm=undefined;draw()},section===name?'selected':''))
  }
  if(section==='Supplies'){
   if(!c.items.some(o=>o.kind==='fire')){
    label('First night')
    const b=cmd('Set up camp','setup',{},'splitTeams')
    b.append(node('small',cost(campSetup.cost)))
    grid(1).append(b);help('Start with a lit fire, a sleeping bag and a chest. Use Camp gear to cook or rest.')
   }else{
    label('Base camp')
    if(fire)grid(2).append(button('Use camp gear',()=>{section='Camp gear';draw()},'splitTeams'),cmd('Rest','rest'))
    else grid(1).append(cmd('Walk to camp','home'))
    if(fire)help((fire.lit?'Fire lit':'Fire out')+' · '+fire.fuel+' s fuel left')
   }
   if(c.crew)grid(1).append(button('Camp crew · '+(c.crew.enabled?c.crew.phase:'Paused'),()=>{close();send({type:'order',text:'Open camp crew'})},'splitTeams'))
   label('Gather resources')
   const gather=grid(3),busy=reservations(s)
   for(const [kind,info] of Object.entries(materials)){
    const q=candidates(s,p,kind).find(o=>!busy.has(o.id))
    const b=cmd(info.verb+' '+kind,'harvest',{kind})
    b.disabled=!q
    const icon=node('i')
    icon.style.cssText='display:inline-block;width:9px;height:9px;margin-right:5px;border-radius:50%;background:'+info.color
    b.prepend(icon)
    b.append(node('small',q?Math.ceil(Math.hypot(q.x-p.x,q.z-p.z))+' m · +'+progress(c,q).left:'Unavailable'))
    gather.append(b)
   }
   help('Tap a tree, grey rock or orange-veined deposit to walk over and gather. Move to stop. Try “Pip chop wood and Bolt mine iron”.')
   if(!c.ironTools){
    const upgrade=cmd('Craft iron tools','upgrade')
    upgrade.append(node('small','2 iron · 2 wood · 1 stone · Double yield per swing'))
    grid(1).append(upgrade)
   }else help('Iron tools equipped · Double yield per swing')
   if(c.pack.iron)grid(1).append(cmd('Make 2 scrap from 1 iron','forge'))
   label('Supply runs')
   const items=['timber','salvage','forage'].map(k=>c.caches.filter(o=>o.ready&&o.kind===k).map(o=>({...o,distance:Math.hypot(p.x-o.x,p.z-o.z)})).sort((a,b)=>a.distance-b.distance)[0]).filter(Boolean).sort((a,b)=>a.distance-b.distance)
   for(const q of items){
    const near=q.distance<=4,b=cmd((near?'Scavenge ':'Walk to ')+q.kind+' · '+Math.ceil(q.distance)+' m',near?'scavenge':'search',{kind:q.kind,id:q.id},near?'splitTeams':'')
    b.append(node('small',cost(q.remaining||campGain(q.kind))))
    grid(1).append(b)
   }
   if(!cache)help('Local supplies are depleted. Check back in 90 seconds.')
   if(weight>=capacity-4)help('Pack almost full. Deposit supplies in Camp gear. Nearby stockpiles supply your next build.')
   help('Search within 4 m. Look for cream squares on the minimap. Say “Pip scavenge” to send a helper.')
   return
  }
  if(section==='Build'){
   const choices=grid(2)
   for(const [k,o] of Object.entries(campCatalog)){
    const b=button(o.name,()=>{kind=k;draw()},kind===k?'equipped':'')
    b.append(node('small',cost(o.cost)));choices.append(b)
   }
   const o=campCatalog[kind]
   const missing=Object.fromEntries(Object.entries(o.cost).map(([k,n])=>[k,Math.max(0,n-(available[k]||0))]))
   help(o.detail)
   if(total(missing))help('Need '+cost(missing)+'. Check Supplies or withdraw from storage.')
   else{
    grid(2).append(cmd('Auto place','build',{kind,turn},'splitTeams'),button('Rotate · '+turn*90+'°',()=>{turn=(turn+1)%4;draw()}))
    help('Tap inside the circle to pick a spot. The white dot is you. Leave an opening in your walls.')
    content.append(placement(p,s,kind,turn,point,q=>{point=q;draw();content.lastChild.scrollIntoView({block:'nearest'})}))
    const b=cmd(point?'Place '+o.name:'Choose a spot','build',{kind,turn,...point},point?'selected':'')
    b.disabled=!point;grid(1).append(b)
   }
   return
  }
  if(fire){
   label('Campfire · '+(fire.lit?'lit':'out')+' · '+fire.fuel+' s fuel')
   grid().append(cmd('Cook','cook'),cmd('Add wood','fuel'),cmd(fire.lit?'Put out':'Light',fire.lit?'extinguish':'light'))
  }
  label('Recovery')
  const recovery=grid(2);recovery.append(cmd('Eat','eat'))
  if(bag)recovery.append(cmd('Rest','rest'))
  help('Eat food for 15 energy or a meal for 48. Rest beside a lit fire for a full recovery.')
  for(const o of [chest,stockpile])if(o){
   label(campCatalog[o.kind].name+' · '+total(o.store)+' / '+o.capacity)
   help(cost(o.store))
   grid(2).append(cmd('Deposit all','deposit',{id:o.id}),cmd('Withdraw all','withdraw',{id:o.id}))
   if(o===stockpile)help('Nearby builds and cooking use these supplies automatically.')
  }
  const depot=c.items.find(o=>o.communal&&o.kind==='stockpile')
  if(depot&&Math.hypot(p.x-depot.x,p.z-depot.z)<5){
   label('Crew stockpile · '+total(depot.store)+' / '+depot.capacity)
   help(cost(depot.store))
   help('Reserved for crew tools and construction. Your pack and personal stockpiles stay separate.')
  }
  const nearby=c.items.filter(o=>o!==depot&&!tradeSite(o)&&Math.hypot(Math.max(0,Math.abs(p.x-o.x)-o.w/2),Math.max(0,Math.abs(p.z-o.z)-o.d/2))<=4)
  if(nearby.length){
   label('Salvage camp pieces')
   for(const o of nearby){
    const title=campCatalog[o.kind].name+' #'+o.id
    grid(1).append(confirm===o.id?cmd('Confirm dismantle · '+title,'dismantle',{id:o.id},'warn'):button('Dismantle '+title,()=>{confirm=o.id;draw()}))
   }
  }else help('Walk within 4 m of your camp pieces to use them.')
 }
 return {reset,paint}
}
