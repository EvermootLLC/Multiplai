const player=(x,z)=>({x,z,a:0,car:-1,step:0,guide:-1})
export function initial(){
 return {players:[player(10,1)],bots:[{x:8,z:-2,a:0},{x:12,z:-2,a:0}],
  cars:[[26,-15],[26,-9],[31,-9],[-23,15]].map(([x,z],i)=>({x,z,a:i===0?-Math.PI/2:0,v:0,driver:-1})),
  crate:{x:9,z:-10,holder:-1}}
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function tick(s,plan,i,input,dt){
 const p=s.players[i],{cars,bots,crate}=s
 const forward=input.f,side=input.r
 const valid=(x,z,rad,ignore=-1)=>Math.abs(x)<43-rad&&Math.abs(z)<39-rad&&
  !plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+rad&&Math.abs(z-bz)<d/2+rad)&&
  !cars.some((c,j)=>j!==ignore&&Math.hypot(x-c.x,z-c.z)<rad+1.47)
 const nearest=list=>list.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b)
 if(input.action==='reset'){p.step=0;p.guide=-1}
 if(input.action==='guide'&&p.car<0){
  const n=input.bot===0||input.bot===1?input.bot:bots.indexOf(nearest(bots))
  if(distance(p,bots[n])<8){p.guide=n;bots[n].goal=null}
 }
 if(p.guide>=0&&p.step===0)p.step=1
 if(input.action==='use'||input.action==='enter'){
  if(p.car>=0){
   const c=cars[p.car]
   if(Math.abs(c.v)<2)for(const d of [1,-1]){
    const x=c.x+2.2*d*Math.cos(c.a),z=c.z+2.2*d*Math.sin(c.a)
    if(valid(x,z,.32)){Object.assign(p,{x,z,car:-1});c.driver=-1;c.v=0;break}
   }
  }else if(crate.holder===i){
   crate.holder=-1
   if(p.step===3)p.step=4
  }else if(input.action!=='enter'&&crate.holder<0&&distance(p,crate)<2.2&&p.step!==4){
   crate.holder=i
  }else{
   const c=nearest(cars)
   if(distance(p,c)<3.4&&c.driver<0){c.driver=i;p.car=cars.indexOf(c)}
  }
 }
 input.action=''
 if(p.car>=0){
  const c=cars[p.car]
  const braking=input.brake||c.stopping
  const target=braking?0:forward*(forward>0?20:8)
  const change=dt*(braking?22:forward?10:4)
  c.v+=Math.max(-change,Math.min(change,target-c.v))
  if(!c.v)c.stopping=false
  c.a+=side*Math.min(1.95,Math.abs(c.v)*.32)*Math.sign(c.v)*dt
  const x=c.x+Math.sin(c.a)*c.v*dt,z=c.z-Math.cos(c.a)*c.v*dt
  if(valid(x,z,1.55,p.car)){c.x=x;c.z=z}else c.v=0
  p.x=c.x;p.z=c.z;p.a=c.a
  if(p.step===4)p.step=5
  if(p.step===5&&Math.abs(x-plan.finish[0])<1&&Math.abs(z-plan.finish[1])<3.5)p.step=6
 }else{
  if(p.step===5)p.step=4
  const a=input.angle,l=dt*5.6/Math.max(1,Math.hypot(forward,side))
  const dx=l*(forward*Math.sin(a)+side*Math.cos(a)),dz=l*(side*Math.sin(a)-forward*Math.cos(a))
  if(dx||dz)p.a=Math.atan2(dx,-dz)
  if(valid(p.x+dx,p.z,.32))p.x+=dx
  if(valid(p.x,p.z+dz,.32))p.z+=dz
  if(p.step===1&&Math.hypot(p.x-plan.pad[0],p.z-plan.pad[1])<2)p.step=2
  if(crate.holder===i){
   if(p.step===2)p.step=3
   crate.x=p.x;crate.z=p.z
  }
 }
 for(const b of bots)if(b.goal){
  const dx=b.goal[0]-b.x,dz=b.goal[1]-b.z,d=Math.hypot(dx,dz)
  if(d<.08)b.goal=null
  else{const t=Math.min(1,dt*5/d);b.x+=dx*t;b.z+=dz*t}
 }
 if(p.guide>=0){
  const b=bots[p.guide],side=p.guide?1:-1
  const x=p.x+side*1.95*Math.cos(input.angle),z=p.z+side*1.95*Math.sin(input.angle)
  const d=Math.hypot(x-b.x,z-b.z)
  if(d>.08){
   b.a=Math.atan2(x-b.x,b.z-z)
   b.x+=Math.sin(b.a)*Math.min(d,dt*6);b.z-=Math.cos(b.a)*Math.min(d,dt*6)
  }
 }
}
