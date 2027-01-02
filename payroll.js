// Host-owned Copper Line. Positive local z runs from the throttle to the rear platform.
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const live=o=>o&&!o.fall&&!o.down&&!o.onFinch
const step=(x,target,d)=>x+limit(target-x,-d,d)
export function copperLine(m,soldiers,notice){
 const {battle:b,s,plan}=m
 const t=b.rail={z:55,v:0,dir:-1,wait:120,driver:'',progress:0,reload:0,hauls:[0,0]}
 const deck=['solid',21,0,3.35,19,1.13],engine=['solid',21,0,3.2,5.7,3.37]
 plan.blocks.push(deck,engine)
 function align(){deck[2]=t.z+3;engine[2]=t.z-3.65}
 align()
 const crew=soldiers.filter(o=>o.slot>=(o.enemy?9:6))
 for(const o of crew){
  o.railDuty=true
  o.x=o.enemy?24:18;o.z=(o.enemy?-61:55)+(o.slot%2?8:1)
  o.kit.weapon='revolver'
 }
 const riders=()=>[...s.players,...crew].filter(o=>o.train&&live(o))
 const code=o=>s.players.includes(o)?'p'+s.players.indexOf(o):'n'+o.id
 const cab=o=>o.train&&o.deckZ<2.25
 const near=o=>live(o)&&!o.armorUnit&&!o.air&&!o.traverse&&Math.abs(o.x-21)<4.25&&o.z>=t.z-1&&o.z<=t.z+13.5
 function place(o){
  o.y=1.13;o.z=t.z+o.deckZ
 }
 function board(o,z){
  o.train=true;o.deckZ=limit(z,.08,12);o.x=o.x<21?20.18:21.82
  o.vx=o.vz=o.vy=0;delete o.tactic;delete o.goal
  if(o.railDuty)o.tactic={op:'rail'}
  place(o)
 }
 function release(o){
  if(code(o)===t.driver)t.driver=''
  delete o.train;delete o.deckZ;delete o.engineer
 }
 function leave(w){
  const o=w.p
  for(const side of [o.x<21?-1:1,o.x<21?1:-1]){
   const x=21+side*2.65
   if(plan.blocks.some(([,u,v,a,b])=>Math.abs(x-u)<a/2+.48&&Math.abs(o.z-v)<b/2+.48)||
    b.fleet.some(v=>!v.actor.down&&Math.hypot(v.c.x-x,v.c.z-o.z)<v.shape.radius+.5))continue
   release(o);o.x=x;o.y=0;o.vz=t.v*.5;o.vx=side;delete w.input.walk
   return
  }
  notice('Exit blocked · try again farther along')
 }
 function use(w){
  const o=w.p
  if(!live(o)||!o.train)return
  if(o.engineer){releaseCab(o);return}
  if(!cab(o))return notice('Walk to the brass throttle at the front')
  const driver=riders().find(a=>a.engineer)
  if(driver&&(driver.enemy||s.players.includes(driver)))return notice(driver.enemy?'Defeat the engineer':'Cab occupied')
  if(driver)releaseCab(driver)
  takeCab(o)
 }
 function releaseCab(o){delete o.engineer;t.driver='';o.x=20.05;o.deckZ=1.82;place(o)}
 function takeCab(o){t.driver=code(o);o.engineer=true;o.x=21;o.deckZ=.28;place(o)}
 const {mount,deploy,seat}=b
 b.deploy=(w=m)=>{
  if(w.vehicle!==-2)return deploy(w)
  if(m.ticks||w.p.armorUnit||w.p.train)return
  board(w.p,w===m?10.7:11.6);w.p.a=0
 }
 b.mount=(w=m)=>{
  if(m.result)return
  if(w.p.train)return leave(w)
  if(!near(w.p))return mount(w)
  delete w.input.walk;board(w.p,w.p.z-t.z)
 }
 b.seat=(w=m)=>w.p.train?use(w):seat(w)
 function move(inputs){
  const aboard=riders()
  const operator=aboard.find(o=>o.engineer)
  if(!operator)t.driver=''
  const lever=operator&&inputs[s.players.indexOf(operator)]
  let speed=0
  if(lever){
   speed=lever.hold?0:limit(-lever.f,-1,1)*10
   t.wait=0
  }else if(operator){
   if(t.wait)t.wait--
   else speed=t.dir*Math.min(6.4,Math.sqrt(6*(t.dir<0?t.z+62:55-t.z)))
  }
  t.v=step(t.v,speed,(lever?.hold?8:3.8)/60)
  t.z=limit(t.z+t.v/60,-62,55)
  if(t.z<=-61.99&&t.v<0||t.z>=54.99&&t.v>0){
   t.dir=t.z===55?-1:1;t.wait=150;t.v=0
  }else if(lever&&t.v)t.dir=Math.sign(t.v)
  align()
  for(const [i,o] of s.players.entries()){
   if(!o.train)continue
   const u=inputs[i]
   delete u.walk
   o.a=u.angle
   if(!o.engineer){
    const sn=Math.sin(u.angle),cs=Math.cos(u.angle),pace=(u.boost?5.6:3.9)/Math.max(1,Math.hypot(u.f,u.r))
    o.vx=(u.f*sn+u.r*cs)*pace;o.vz=(u.r*sn-u.f*cs)*pace
    o.x=limit(o.x+o.vx/60,19.73,22.27);o.deckZ=limit(o.deckZ+o.vz/60,.08,12)
   }else{o.vx=o.vz=0}
   place(o)
  }
  for(const o of crew){
   if(!live(o))continue
   if(!o.train){
    if(near(o))board(o,o.z-t.z)
    else continue
   }
   const drive=!t.driver&&(o.slot%2===0||!crew.some(a=>live(a)&&a.train&&a.slot%2===0))
   // Escort the first train long enough for a human to reach the strongbox.
   const raid=m.ticks>=780&&!t.reload&&!s.players.some(a=>a.train&&!o.enemy&&Math.abs(a.deckZ-7.25)<2)
   const goal=o.engineer?.28:drive?.45:raid?7.3:o.slot%2?4.3:2.9
   if(!o.engineer){
    o.deckZ=step(o.deckZ,goal,.05);o.x=step(o.x,o.enemy?21.94:20.06,.05)
    if(drive&&cab(o))takeCab(o)
   }
   place(o)
  }
  // Push track trespassers clear of the moving boiler and platforms.
  for(const a of [...s.players,...s.people,...s.bots]){
   if(!live(a)||a.train||a.armorUnit||a.y>3.4||Math.abs(a.x-21)>1.99||Math.abs(a.z-deck[2])>9.75)continue
   a.x=a.x<21?18.94:23.06
  }
 }
 function settle(){
  for(const o of [...s.players,...crew])if(o.train&&!live(o))release(o)
  if(t.reload){t.reload--;t.hot=false;return}
  const zone=riders().filter(o=>Math.abs(o.deckZ-7.25)<1.85)
  const blue=zone.some(o=>!o.enemy),red=zone.some(o=>o.enemy)
  t.hot=blue&&red
  if(!blue&&!red)t.progress=step(t.progress,0,2)
  if(t.hot||Math.abs(t.v)<1.5||blue===red)return
  t.progress+=blue?1:-1
  if(Math.abs(t.progress)<240)return
  const team=Number(red)
  t.hauls[team]++;t.reload=2700;t.progress=0
  b.tickets[1-team]=Math.max(0,b.tickets[1-team]-10)
  notice((team?'Red':'Blue')+' stole payroll · '+(team?'Blue':'Red')+' −10 tickets')
 }
 return {near,cab,move,settle,align}
}
