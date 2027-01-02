import {player} from './sim.js?v=ops12'
const plans={
 vietnam:{
  name:'Monsoon Run',sites:[[0,44],[-43,21],[41,28],[2,-9],[-34,-51],[42,-45]],
  orders:['Secure the ford','Evacuate the medics','Cut the radio mast','Search the village','Recover the flight log','Hold the Huey clearing'],
  choices:['Field hospital · +3 lives','Radio silence · fewer patrols'],win:'Flight log aboard. The last Huey is away.'},
 western:{
  name:'Copper Line',sites:[[-12,43],[-46,12],[36,45],[-11,-27],[41,-46],[13,13]],
  orders:['Clear the livery','Free the deputies','Silence the telegraph','Crack the bank vault','Recover the bonds','Defend the train'],
  choices:['Jailbreak · +3 lives','Wire cut · fewer outlaws'],win:'The bonds are on the train. The line is open.'},
 marine:{
  name:'Eclipse Array',sites:[[0,40],[-44,23],[44,23],[0,-4],[0,-54],[-46,-31]],
  orders:['Breach the airlock','Restore the medbay','Disable the portals','Charge the array','Purge the reactor','Uplink at the dock'],
  choices:['Medbay · +3 lives','Portal hack · fewer raiders'],win:'Reactor stable. Fleet uplink confirmed.'}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function operation(m,{spawn,prop,finish,notice}){
 const {p,s,bots,id}=m,plan=plans[id],west=id==='western',space=id==='marine'
 const sites=plan.sites.map(([x,z],i)=>({x,z,label:plan.orders[i]}))
 const o={...plan,sites,route:0,index:0,tickets:5,waves:0,progress:0,checkpoint:{x:0,z:68},tick,objective}
 m.ops=o;s.operation=true;m.seconds=600;s.crate.hidden=true
 p.z=68;bots.forEach(b=>b.z=66)
 for(const [i,{x,z}] of sites.entries()){
  const side=i===5&&!space?-1:i%2?1:-1
  if(west){
   prop('front',x+side*12,z,8,9,i===3?8:5,{side,index:i,label:['LIVERY','SHERIFF','TELEGRAPH','BANK','ASSAY','DEPOT'][i]})
   if(i!==5)prop('wagon',x-side*10,z+4,2.5,4,1.6)
   prop('tower',x+side*14,z-12,3,3,7)
  }else if(space){
   for(const sign of [-1,1])prop('hangar',x+sign*15,z,9,11,6,{side:sign})
   prop(i%2?'tower':'relay',x,z-8,3,3,i===4?14:8)
  }else{
   prop(i%2?'tent':'hut',x+side*11,z,7,6,4)
   prop(i===2?'radio':'hut',x-side*11,z-7,5,5,i===2?7:4)
   for(let j=0;j<9;j++)prop('palm',x+(j%2?1:-1)*(15+j%4),z+j*3-12,.7,.7,6+j%4)
  }
  prop(space||west?'crate':'bag',x+side*6,z+6,3,1.5,1.1)
  prop('crate',x-side*6,z-3,2,2,1.5)
 }
 if(id==='vietnam')prop('huey',50,-45,3,7,2.8)
 if(west)m.plan.blocks.push(['solid',21,13,3.5,10,4])
 // The final approach is different in each theatre. The convoy travels
 // under escort, the Huey needs a smoke signal and the uplink needs two keys.
 const tasks=west?[[34,-30,'Escort the bonds'],[32,-6,'Escort the bonds'],[30,22,'Escort the bonds']]:
  space?[[-28,-61,'Unlock the port circuit'],[31,-53,'Unlock the starboard circuit']]:
  [[-4,-39,'Locate the downed beacon'],[25,-23,'Signal the Huey']]
 o.tasks=tasks.map(([x,z,label])=>({x,z,label}))
 o.leg=0
 o.payload={x:sites[4].x,z:sites[4].z}
 const transfer=()=>o.index===4&&o.leg<tasks.length
 const site=()=>transfer()?o.tasks[o.leg]:sites[[0,o.route?2:1,3,4,5][Math.min(4,o.index)]]
 const waves=()=>[1,2,2,2,3][o.index]-(o.index>=2&&o.route?1:0)
 const live=()=>m.foes.filter(a=>!a.down&&!a.fall)
 function objective(){
  const pt=site(),d=distance(p,west&&transfer()&&distance(p,o.payload)>6?o.payload:pt),close=d<6,remaining=live().length
  const detail=transfer()?(west?'Guard the strongbox · stay within 6 m':space?'Stand on the switch for 5 s':o.leg?'Hold 5 s to call for pickup':'Track the distress signal'):o.contested?'Contested · Clear the ring':!close?'Enter the ring · '+Math.ceil(d)+' m':o.progress>=100?'Eliminate remaining defenders':space?'Hold position · Shield speeds upload':west&&o.index===2?'Stay close while the vault opens':'Stay inside to secure this sector'
  return {pt:west&&transfer()&&distance(p,o.payload)>6?{...o.payload}:pt,title:pt.label,range:6,distance:d,close,action:'Face enemy',detail:detail+' · '+remaining+' foes'}
 }
 function reinforce(pt){
  const wave=o.waves++,count=(o.index===0?2:3)+(s.players.length-1)
  const flank=(wave+o.index)%2?1:-1
  for(let i=0;i<count;i++){
   const [dx,dz]=[[4,-9],[-4,-10],[8,10],[-8,10]][i]
   const a=spawn(pt.x+dx*flank,pt.z+dz*(wave%2?-1:1),['Flint','Ash','Rust','Jet'][i])
   a.alert=true
   if(i===2)a.kit.weapon=space?'pulse rifle':west?'shotgun':'smg'
   if(i===1&&o.index>0)a.kit.weapon=west?'hunting bow':'sniper'
  }
  m.wave++
  notice(pt.label+' · Wave '+o.waves+'/'+waves())
 }
 function tick(){
  for(const [i,a] of s.players.entries()){
   if(!a.fall)continue
   if(!o.tickets)return finish(false,'No reinforcements left.')
   o.tickets--
   const {kit,name,hitCount}=a
   for(const k of Object.keys(a))delete a[k]
   Object.assign(a,player(o.checkpoint.x+i*2,o.checkpoint.z),{kit,name,hitCount,y:0,hp:100,step:6})
   const seat=i?m.partner:m
   if(seat){delete seat.input.walk;seat.reload=seat.active=seat.remaining=0;seat.ammo=seat.mag}
   notice('Reinforced · '+o.tickets+' lives left')
  }
  const pt=site(),d=Math.min(...s.players.map(a=>distance(a,pt)))
  if(transfer()){
   const box=o.payload
   if(!o.ambush){
    o.ambush=true
    const n=o.route?1:2
    for(let i=0;i<n;i++){
     const a=spawn(pt.x+(i?-5:5),pt.z+3,i?'Reed':'Fox')
     a.alert=true
     a.kit.weapon=west?'shotgun':space?'smg':'rifle'
    }
    notice(pt.label+' · Ambush')
   }
   if(west){
    const r=distance(box,pt)
    if(r>.1&&s.players.some(a=>distance(a,box)<6)){
     box.x+=(pt.x-box.x)*.071/r
     box.z+=(pt.z-box.z)*.071/r
    }
    o.progress=Math.max(0,100-r*3)
    if(r>.1)return
   }else{
    if(d<6)o.progress+=100/300
    if(o.progress<100)return
   }
   if(live().length)return
   o.leg++;o.progress=0;o.ambush=false
   o.checkpoint=pt
   delete m.input.walk
   if(m.partner)delete m.partner.input.walk
   notice(site().label)
   return
  }
  if(p.notice){notice(p.notice);delete p.notice}
  if(!o.waves&&d<25)reinforce(pt)
  const enemies=live()
  o.contested=enemies.some(a=>distance(a,pt)<6)
  if(d<6&&!o.contested){
   o.progress=Math.min(100,o.progress+(space&&s.players.some((a,i)=>(i?m.partner?.active:m.active)&&distance(a,pt)<6)?2:1)*100/(60*[10,17,23,18,32][o.index]))
  }
  if(o.waves&&o.waves<waves()&&o.progress>=100*o.waves/waves())reinforce(pt)
  if(o.progress<100||live().length)return
  o.checkpoint=pt
  if(++o.index===2&&!o.route)o.tickets+=3
  for(const a of [...s.players,...bots])if(!a.fall)a.hp=100
  m.spent=false;if(!m.active)m.recover=0
  if(m.partner){m.partner.spent=false;delete m.partner.input.walk;if(!m.partner.active)m.partner.recover=0}
  o.waves=o.progress=0
  delete m.input.walk
  if(o.index===5)return finish(true,plan.win)
  notice((o.index===2?plan.choices[o.route]:'Sector secured · Resupplied')+' · '+site().label)
 }
}
