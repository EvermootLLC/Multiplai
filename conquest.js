import {copperLine} from './payroll.js?v=ops12'
import {fleet} from './combat-fleet.js?v=ops12'
import {advance,player} from './sim.js?v=ops12'
import {present,sight} from './field.js?v=ops12'
import {armory,equipSeat,load,trigger} from './battle-arms.js?v=ops12'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const live=a=>a&&!a.down&&present(a)
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const titles={vietnam:['Clinic','Village','Radio'],western:['Jail','Bank','Wire'],marine:['Medbay','Array','Gate']}
const base=(red,i=0)=>({x:((i%5)-2)*3,z:(red?-1:1)*((red?47:68)-Math.floor(i/5)*3)})
const chest=o=>({x:o.x,y:(o.y||0)+1.1,z:o.z})
export function conquest(m,{spawn,order,finish,notice}){
 const {p,s,plan,ops,id,bots,input,foes}=m
 const flags=[1,3,2].map((i,j)=>({...ops.sites[i],name:titles[id][j],letter:'ABC'[j],owner:0,meter:0,hot:false}))
 const b=m.battle={arms:armory(id),flags,tickets:[150,150],pick:1,step,objective,select,cycle}
 ops.name={vietnam:'River Front',western:'County War',marine:'Orbital Siege'}[id]
 m.seconds=720;s.conquest=true
 function select(i,w=m){
  if(m.ticks||!Number.isInteger(i)||i<0||i>3)return
  equipSeat(m,w,i)
  w.p.plating=i===0?30:0
 }
 select(0)
 m.reloadNow=()=>load(m)
 const soldiers=[]
 for(const red of [false,true])for(let i=1;i<(red?11:8);i++){
  const pt=base(red,i)
  const a=spawn(pt.x,pt.z,(red?'Ember':'Azure')+i,red)
  a.a=red?Math.PI:0;a.clipSize=b.arms[i%4].mag;a.rounds=a.clipSize
  a.slot=i;a.enemy=red;a.leader=0
  a.kit={style:m.info.style,color:red?'red':'blue',weapon:b.arms[i%4].kit}
  soldiers.push(a)
 }
 fleet(m,spawn,notice)
 if(id==='western'){
  const i=plan.blocks.findIndex(([,x,z,w])=>x===21&&z===13&&w===3.5)
  if(i>=0)plan.blocks.splice(i,1)
  b.train=copperLine(m,soldiers,notice)
 }
 const units=()=>[...soldiers,...bots,...s.players.filter(p=>!p.armorUnit),...b.fleet.map(v=>v.actor)].filter(live)
 function cycle(){
  b.pick=(b.pick+1)%3;delete input.walk
 }
 function objective(){
  const f=flags[b.pick],d=gap(f,p)
  return {pt:f,title:f.letter+' · '+f.name,distance:d,close:d<8,range:8,action:'Next flag',
   detail:(f.hot?'Contested':f.owner===1?'Allied':f.owner===-1?'Enemy':'Neutral')+' · '+Math.round(Math.abs(f.meter))+'% · '+Math.ceil(d)+' m'}
 }
 const key=a=>a===p?'player':a===s.players[1]?'wing':bots.includes(a)?a.name.toLowerCase():'walker '+(a.id+1)
 function think(){
  const all=units()
  for(const a of [...soldiers,...bots]){
   if(!live(a))continue
   const side=a.enemy?-1:1
   const target=all.filter(t=>!!t.enemy!==!!a.enemy&&gap(a,t)<(a.armorUnit?38:24)).sort((x,y)=>gap(a,x)-gap(a,y)).find(t=>sight(s,plan,chest(a),chest(t)))
   if(a.railDuty){
    if(a.train||target&&gap(a,target)<10)order(a,target?'attack':'rail',target?key(target):null)
    else{
     const z=(!b.rail.driver?b.rail.z:a.enemy?-62:55)+(a.slot%2?8:1)
     if(a.tactic?.op!=='hold'||Math.abs(a.tactic.center.z-z)>1)order(a,'hold',null,{x:a.enemy?24:18,z})
    }
    continue
   }
   if(bots.includes(a)){
    if(a.stance==='hold')order(a,'hold',null,a.post)
    else if(a.stance!=='follow'&&(m.marked||target))order(a,'attack',key(m.marked||target))
    else order(a,null)
    continue
   }
   if(target){order(a,'attack',key(target));continue}
   const lane=a.slot%3
   const f=flags[lane]
   const dest=f.owner===side&&!f.hot&&a.slot>=3?
    flags.filter(t=>t.owner!==side||t.hot).sort((x,y)=>gap(a,x)-gap(a,y))[0]||f:f
   if(a.goal!==dest||a.tactic?.op!=='hold'){
    a.goal=dest
    const ang=a.slot*2.38+(a.enemy?Math.PI:0)
    order(a,'hold',null,{x:dest.x+Math.cos(ang)*3,z:dest.z+Math.sin(ang)*3})
   }
  }
 }
 function respawns(){
  for(const a of [...soldiers,...s.players,...bots]){
   if(a.armorUnit)continue
   const team=a.enemy?1:0
   if(!a.fall)delete a.counted
   if(a.fall&&!a.down&&!a.counted){
    b.tickets[team]=Math.max(0,b.tickets[team]-(a.armorUnit?4:1))
    if(team)m.kos++
    a.down=true
    const w=a===p?m:a===s.players[1]?m.partner:null
    if(w){
     const {kit,name,hitCount}=a
     for(const k of Object.keys(a))delete a[k]
     Object.assign(a,player(w===m?0:2,68),{y:0,kit,name,hitCount,hp:100,plating:w.role===0?30:0,step:6})
     equipSeat(m,w,w.role);w.active=0;w.spent=false;delete w.input.walk
     notice('Reinforced at base · '+b.tickets[0]+' blue tickets')
    }else if(bots.includes(a)){a.down=false;a.counted=true}
    else a.returns=m.ticks+(a.armorUnit?1200:420)
   }
   if(a.down&&a.returns){
    if(m.ticks<a.returns){if(!a.fall)a.onFinch=true;continue}
    a.rounds=a.clipSize
    const pt=base(a.enemy,a.slot)
    if(a.enemy&&id==='vietnam')pt.x+=(a.slot%3-1)*24
    Object.assign(a,pt,{x:a.armorUnit?3:pt.x,y:0,hp:a.armorUnit?280:100,leader:0,vx:0,vz:0,fall:null,down:false,onFinch:false,returns:0,cool:.7})
    for(const k of ['air','traverse','hit','fight','tactic','goal'])delete a[k]
   }
  }
 }
 function capture(){
  const all=units().filter(a=>!a.armorUnit||a.y<1)
  for(const f of flags){
   let blue=0,red=0
   for(const a of all)if(gap(f,a)<8)a.enemy?red++:blue++
   f.hot=!!(red&&blue)
   if(f.hot||blue===red)continue
   const dir=blue?1:-1
   f.meter=clamp(f.meter+dir*Math.min(3,red+blue)*.25,100)
   if(f.owner&&f.meter*f.owner<=0)f.owner=0
   if(f.meter===dir*100&&f.owner!==dir){
    f.owner=dir;m.wave++
    notice(f.name+' · '+(blue?'Blue':'Red')+' captured '+f.letter)
    if(f===flags[b.pick]&&blue){
     const next=flags.findIndex(g=>g.owner!==1)
     if(next>=0)b.pick=next
     delete input.walk
    }
   }
  }
  if(m.ticks%240===0){
   const balance=flags.reduce((sum,f)=>sum+f.owner,0)
   if(balance)b.tickets[balance>0?1:0]=Math.max(0,b.tickets[balance>0?1:0]-Math.abs(balance))
  }
  if(!Math.min(...b.tickets)||m.seconds<=0){
   const [blue,red]=b.tickets
   finish(blue>red,(blue===red?'Draw':blue>red?'Blue wins':'Red wins')+' · '+blue+' to '+red+' tickets')
  }
 }
 function perks(){
  const friends=units().filter(a=>!a.enemy)
  for(const w of [m,m.partner].filter(Boolean)){
   if(w.p.armorUnit){if(!w.reserve&&!w.ammo&&m.ticks%360===0){w.reserve=w.mag;load(w)}continue}
   for(const a of friends)if(gap(w.p,a)<9){
    if(w.role===1&&!a.armorUnit)a.hp=Math.min(100,(a.hp??100)+5)
    if(w.role===3&&a.armorUnit)a.hp=Math.min(a.maxHP,(a.hp??100)+12)
    if(w.role===2&&a.clipSize&&a.rounds<a.clipSize)a.rounds++
    if(w.role===2&&s.players.includes(a)){
     const u=a===p?m:m.partner
     u.reserve=Math.min(u.mag===1?22:u.mag*5,u.reserve+2)
    }
   }
   if(flags.some(f=>f.owner===1&&!f.hot&&gap(w.p,f)<8))w.reserve=Math.min(w.mag===1?22:w.mag*5,w.reserve+w.mag)
   if(!w.ammo&&!w.reserve&&m.ticks%360===0)w.reserve=w.mag
   if(!w.ammo)load(w)
  }
 }
 function step(c){
  if(m.ticks%12===1)think()
  Object.assign(input,{f:c.f||0,r:c.r||0,angle:c.angle||0,hold:!!c.hold,boost:!!c.boost,action:c.jump?'jump':''})
  b.drive(m,c)
  const inputs=m.wing?[input,m.wing()]:[input]
  b.train?.move(inputs)
  b.vehicles()
  advance(s,plan,inputs,1/60)
  b.after()
  b.train?.settle()
  if(c.precision&&!p.fight)p.a=c.angle||0
  respawns();capture()
  if(m.ticks%60===0)perks()
 }
}
