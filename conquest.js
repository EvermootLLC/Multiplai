import {advance,player} from './sim.js?v=ops8'
import {present,sight} from './field.js?v=ops8'
import {armory,equipSeat,load,trigger} from './battle-arms.js?v=ops8'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const live=a=>a&&!a.down&&present(a)
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const titles={vietnam:['Clinic','Village','Radio'],western:['Jail','Bank','Wire'],marine:['Medbay','Array','Gate']}
const base=(red,i=0)=>({x:((i%5)-2)*3,z:(red?-1:1)*((red?47:68)-Math.floor(i/5)*3)})
const chest=o=>({x:o.x,y:(o.y||0)+1.1,z:o.z})
export function conquest(m,{spawn,order,finish,notice}){
 const {p,s,plan,ops,id,bots,input,foes}=m
 const flags=[1,3,2].map((i,j)=>({...ops.sites[i],name:titles[id][j],letter:'ABC'[j],owner:0,meter:0,hot:false}))
 const b=m.battle={arms:armory(id),flags,tickets:[150,150],pick:1,step,objective,release:abandon,mount,select,board,cycle,drive}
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
 for(const red of [false,true])for(let i=0;i<(red?11:8);i++){
  const v=i===0,pt=base(red,i)
  const a=spawn(v?3:pt.x,v?(red?-47:65):pt.z,v?(red?'Viper':'Rook'):(red?'Ember':'Azure')+i,red)
  a.a=red?Math.PI:0;a.clipSize=v?35:b.arms[i%4].mag;a.rounds=a.clipSize
  a.slot=i;a.enemy=red;a.leader=0;a.armorUnit=v
  a.kit={style:m.info.style,color:red?'red':'blue',weapon:v?'smg':b.arms[i%4].kit}
  if(v){a.hp=280;a.kit.weapon='smg'}
  soldiers.push(a)
 }
 const carrier=soldiers[0]
 function board(w=m){
  return !w.p.armorUnit&&live(carrier)&&!carrier.occupied&&gap(w.p,carrier)<5.6
 }
 function abandon(w,broken=false){
  const a=w.p
  Object.assign(carrier,{x:a.x,z:a.z,a:a.a,hp:a.hp,occupied:false,onFinch:false,down:broken})
  carrier.stored=broken?null:{ammo:w.ammo,reserve:w.reserve}
  if(broken){carrier.returns=m.ticks+1200;carrier.onFinch=true}
  a.armorUnit=false;a.hp=w.saved.hp;a.plating=w.saved.plating
  equipSeat(m,w,w.role)
  Object.assign(w,w.saved.gun)
  delete w.saved
  delete w.input.walk
 }
 function mount(w=m){
  const a=w.p
  if(!live(a)||a.air||a.traverse||m.result||w.switchAt>m.ticks)return
  if(a.armorUnit){
   const point=[0,Math.PI/2,Math.PI,Math.PI*1.5].map(r=>({x:a.x+Math.cos(r)*2.2,z:a.z+Math.sin(r)*2.2})).find(q=>open(q.x,q.z,.45))
   if(!point)return notice('Move to open ground before exiting')
   abandon(w);w.switchAt=m.ticks+25;Object.assign(a,point);return
  }
  if(!board(w))return
  w.saved={hp:a.hp??100,plating:a.plating||0,gun:{ammo:w.ammo,reserve:w.reserve}}
  w.switchAt=m.ticks+12
  Object.assign(a,{x:carrier.x,z:carrier.z,hp:carrier.hp??280,armorUnit:true,plating:0,driveSpeed:0,heading:carrier.a})
  carrier.onFinch=carrier.occupied=true;delete carrier.tactic;delete w.input.walk
  equipSeat(m,w,4)
  if(carrier.stored){Object.assign(w,carrier.stored);if(!w.ammo)load(w)}
  notice(b.arms[4].name+' · Steer with movement · Aim independently')
 }
 function open(x,z,r){
  return !plan.blocks.some(([,u,v,w,d])=>Math.abs(u-x)<r+w/2&&Math.abs(v-z)<r+d/2)
 }
 function drive(w,c){
  const a=w.p
  if(!a.armorUnit)return
  const x=(c.f||0)*Math.sin(c.angle||0)+(c.r||0)*Math.cos(c.angle||0),z=-(c.f||0)*Math.cos(c.angle||0)+(c.r||0)*Math.sin(c.angle||0)
  const mag=Math.min(1,Math.hypot(x,z))
  if(mag){
   const delta=Math.atan2(x,-z)-a.heading
   a.heading+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),.061)
  }
  a.driveSpeed+=clamp(mag*(id==='western'?9:13)-a.driveSpeed,.24)
  const u=a.x+Math.sin(a.heading)*a.driveSpeed/60,v=a.z-Math.cos(a.heading)*a.driveSpeed/60
  if(open(u,v,1.1)){a.x=u;a.z=v}else a.driveSpeed=0
  a.vx=a.vz=0;a.a=c.angle||0
  delete w.input.walk
  Object.assign(w.input,{f:0,r:0,action:'',hold:false})
 }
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
  const all=[...s.players,...bots,...soldiers].filter(live)
  for(const a of [...soldiers,...bots]){
   if(!live(a))continue
   if(a===carrier&&m.ticks<540){order(a,'hold',null,{x:3,z:65});continue}
   const side=a.enemy?-1:1
   const target=all.filter(t=>!!t.enemy!==!!a.enemy&&gap(a,t)<(a.armorUnit?38:24)).sort((x,y)=>gap(a,x)-gap(a,y)).find(t=>sight(s,plan,chest(a),chest(t)))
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
   if(a.occupied)continue
   const team=a.enemy?1:0
   if(!a.fall)delete a.counted
   if(a.fall&&!a.down&&!a.counted){
    b.tickets[team]=Math.max(0,b.tickets[team]-(a.armorUnit?4:1))
    if(team)m.kos++
    a.down=true
    const w=a===p?m:a===s.players[1]?m.partner:null
    if(w){
     if(a.armorUnit)abandon(w,true)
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
  const all=[...soldiers,...bots,...s.players].filter(live)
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
  const friends=[...s.players,...bots,...soldiers.filter(a=>!a.enemy)].filter(live)
  for(const w of [m,m.partner].filter(Boolean)){
   if(w.p.armorUnit){if(!w.reserve&&!w.ammo&&m.ticks%360===0){w.reserve=w.mag;load(w)}continue}
   for(const a of friends)if(gap(w.p,a)<9){
    if(w.role===1&&!a.armorUnit)a.hp=Math.min(100,(a.hp??100)+5)
    if(w.role===3&&a.armorUnit)a.hp=Math.min(280,(a.hp??280)+12)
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
  drive(m,c);trigger(m,m,c)
  advance(s,plan,m.wing?[input,m.wing()]:[input],1/60)
  if(c.precision&&!p.fight)p.a=c.angle||0
  respawns();capture()
  if(m.ticks%60===0)perks()
 }
}
