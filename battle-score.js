import {palette} from './field-language.js?v=freight1'
const tint=color=>'#'+palette[color].toString(16).padStart(6,'0')
const element=(parent,tag)=>{
 const e=document.createElement(tag)
 parent.append(e)
 return e
}
const write=(el,t)=>{if(el.textContent!==t)el.textContent=t}
export function battleScore(execute){
 const bar=element(document.body,'div')
 bar.id='battleScore';bar.hidden=true
 const pip=element(bar,'span'),status=element(bar,'strong'),bolt=element(bar,'span')
 const action=element(bar,'button')
 action.type='button'
 let ready
 action.onclick=()=>execute(ready?'Both teams fight each other':'Both teams cease fire')
 return (battle,tick,hide)=>{
  bar.hidden=hide||!battle
  if(bar.hidden)return
  ready=battle.ready
  const {colors,alive,start,finish}=battle
  const seconds=Math.ceil((start-tick)/60)
  const name=colors[alive[0]?0:1]
  const text=finish?alive[0]===alive[1]?'Draw':name+' wins':ready?'Ready':seconds>0?'In '+seconds:'vs'
  write(status,text)
  write(pip,'Pip  '+alive[0])
  write(bolt,alive[1]+'  Bolt')
  pip.style.setProperty('--side',tint(colors[0]))
  bolt.style.setProperty('--side',tint(colors[1]))
  action.hidden=!!finish
  write(action,ready?'Fight':'Cease fire')
 }
}

// Keep the battle axis stable during casualties. A portrait screen looks
// along the field. Wide screens show the opposing lines from the side.
export function battleFrame(s,p,portrait){
 const b=s.field?.battle
 if(!b||Math.hypot(p.x-b.center.x,p.z-b.center.z)>22)return
 const a=b.yaw+(portrait?Math.PI/2:0)
 const cos=Math.cos(a),sin=Math.sin(a)
 let left=0,right=0,near=0,far=0
 function include(o){
  if(!o)return
  const dx=o.x-b.center.x,dz=o.z-b.center.z
  const u=dx*cos+dz*sin,v=dx*sin-dz*cos
  left=Math.min(left,u);right=Math.max(right,u);far=Math.max(far,v);near=Math.min(near,v)
 }
 for(let j=0;j<2;j++){
  include(s.bots[j])
  for(const id of p.teams[j].ids)include(s.people[id])
 }
 const u=(left+right)/2,v=(near+far)/2
 return {x:b.center.x+u*cos+v*sin,z:b.center.z+u*sin-v*cos,a,
  width:Math.max(6,right-left),depth:Math.max(5,far-near)}
}
