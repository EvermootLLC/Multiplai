import {station,buildOrder} from './evermoot.js?v=estate1'
import {veto} from './amp-language.js?v=estate1'
import {ramp} from './chassis.js?v=estate1'
import {car} from './physics.js?v=estate1'
import {walkers} from './people.js?v=estate1'
import {populate} from './traffic.js?v=estate1'
import {enlist,unassign} from './squad.js?v=estate1'
import {available,obstruction,syncBuildings} from './plots.js?v=estate1'
import {openMarket} from './village-economy.js?v=estate1'
import {villageLayout} from './village-layout.js?v=estate1'
import {seedProps} from './grip.js?v=estate1'
import {clear,resetMotion} from './traversal.js?v=estate1'

export const obstacles=[['step',-8,-8,2.4,2,1],['step',-5,-8,2.4,2,1.5],['step',-2,-8,2.4,2,2],['bench',-11,-8,2,.8,.7]]
export const fleet=['Comet','Outpost','Rivet','Parcel','Anvil','Howler']
export const desks=['Motorworks','Job board','Businesses','NPC lab','Workshop','Evermoot']
export const deskX=n=>10+(n-2)*4.6
export function blank(s){
 s.lab=true;s.cars=[];s.people=[];s.props=[]
 s.crate={x:100,z:100,holder:-1,hidden:true}
}
function safe(s,plan,x,z,r=.55){
 return clear(s,plan,x,z,0)&&![...s.players,...s.bots,...s.people,...s.cars].some(o=>o&&Math.hypot(x-o.x,z-o.z)<(o.model?2.3:r))
}
function spawn(s,plan,p,count,hold){
 const roster=walkers()
 let added=0
 for(let n=0;n<40&&added<count&&s.people.length<roster.length;n++){
  const a=p.a+(n%8-3.5)*.38,d=2.8+Math.floor(n/8)*1.25,x=p.x+Math.sin(a)*d,z=p.z-Math.cos(a)*d
  if(!safe(s,plan,x,z,.9))continue
  const o=roster[s.people.length]
  Object.assign(o,{x,z,a:p.a,labHold:hold,tester:hold})
  s.people.push(o);added++
 }
 return added
}
function vehicle(s,plan,p,model){
 if(!fleet.includes(model)||s.cars.length>=15)return 'Choose another test or reset the sandbox.'
 for(const d of [5,9,14,20])for(const turn of [0,1.57,-1.57,3.14]){
  const a=p.a+turn,x=p.x+Math.sin(a)*d,z=p.z-Math.cos(a)*d
  if(Math.abs(x)>39||Math.abs(z)>35||!safe(s,plan,x,z,3.4)||s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<5.5)||plan.blocks.some(([,u,v,w,h])=>Math.abs(x-u)<w/2+2.7&&Math.abs(z-v)<h/2+2.7))continue
  s.cars.push(car(model,x,z,a))
  return model+' ready · '+d+' m'
 }
 return 'Move to open ground.'
}
function market(s,plan,p,n){
 if([s.work,s.work?.parallel].some(w=>w&&['working','paused'].includes(w.state)))return 'Finish construction first.'
 const free=available(s.work,plan).filter(k=>!obstruction(s,k))
 const w=s.work??={stock:{},claims:[],buildings:[],roads:[],state:'idle',owner:null}
 w.buildings??=[];w.roads??=[]
 const home=!w.buildings.some(b=>b.style&&b.kind==='house')
 const layout=villageLayout(s,plan,'tudor',free)
 if(layout.lots.length<(home?2:1))return 'Need clear building plots. Move vehicles or use an existing business.'
 const shop=layout.lots[1]?.plot??layout.lots[0].plot
 if(home)w.buildings.push({plot:layout.lots[0].plot,kind:'house',style:'tudor'})
 w.buildings.push({plot:shop,kind:'workshop',style:'tudor'})
 for(const line of layout.roads)if(!w.roads.some(o=>o.line.join()===line.join()))w.roads.push({line,style:'tudor'})
 syncBuildings(plan,w)
 openMarket(w).firms[shop].type=n
 p.marker='workshop'
 return 'Town shop W'+(shop+1)+' listed. Open the registry to buy, lease or apply.'
}
export function labAction(s,plan,i,m){
 const p=s.players[i],v=m.value
 if(!p||!s.lab)return
 const group=s.people.filter(q=>!q.resident&&!q.building&&!(q.ride>=0)&&!q.fall)
 if(['blueprint','utility','removeSite','visitSite','enterSite','exitSite'].includes(m.op))return station(s,plan,p,m)
 switch(m.op){
 case 'training':
  if(!s.training){
   if(obstacles.some(([,x,z])=>!safe(s,plan,x,z,2.2)))return 'Clear the area west of the stations.'
   s.training=true;plan.blocks.push(...obstacles);ramp.height=.9
  }
  p.marker='steps'
  return 'Vault and climb west of Motorworks. Jump ramp at the south end.'
 case 'car':return vehicle(s,plan,p,v)
 case 'traffic':populate(s);return 'Traffic circuit active.'
 case 'spawn':return spawn(s,plan,p,[1,2,4,8].includes(v)?v:1,true)+' added · '+s.people.length+'/8 walkers'
 case 'workers':return spawn(s,plan,p,2,false)+' residents available.'
 case 'shop':if([0,1,2].includes(v))return market(s,plan,p,v);break
 case 'move':{
  if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||!clear(s,plan,m.x,m.z,0))return 'Select clear ground.'
  const q=group.find(q=>q.id===v)
  if(!q||!safe(s,plan,m.x,m.z))return 'Select a free walker and an unoccupied point.'
  unassign(s,q);Object.assign(q,{x:m.x,z:m.z,vx:0,vz:0,labHold:true,tester:true});resetMotion(q)
  return 'Walker '+(v+1)+' placed.'
 }
 case 'formation':
  if(!['line','column','wedge','ring','hold','roam'].includes(v))break
  if(!group.length){
   if(['hold','roam'].includes(v)||!spawn(s,plan,p,4,true))return 'No available walkers.'
   return labAction(s,plan,i,m)
  }
  p.formation=v
  for(const q of group){
   unassign(s,q);q.tester=true;q.labHold=v==='hold'
   if(!['hold','roam'].includes(v))enlist(q,i)
  }
  return group.length+' walkers · '+v
 case 'props':
  if(Math.abs(p.x)>41||Math.abs(p.z)>37)return 'Move away from the field edge.'
  if(s.props.some(o=>!o.kind))return 'Loose props already available.'
  s.props.push(...seedProps().slice(0,3).map((o,k)=>({...o,x:p.x+(k-1)*1.1,z:p.z-1.15,y:o.r})))
  return 'Three props ready · G to grab.'
 case 'crate':
  if(p.z< -37)return 'Move away from the field edge.'
  if(s.crate.hidden)Object.assign(s.crate,{x:p.x,z:p.z-1.5,hidden:false})
  return 'Delivery crate ready.'
 }
 return 'Station unavailable.'
}
export function prepare(s,plan,i,text){
 if(veto(text))return
 const p=s.players[i],line=text.toLowerCase().trim().replace(/[.!?]$/,'')
 const cmd=line.replace(/^(pip|bolt)[, ]+/, '')
 const building=buildOrder(s,plan,p,line,cmd)
 if(building)return building
 const create=cmd.match(/^(?:spawn|create|make) (?:a |an )?(comet|outpost|rivet|parcel|anvil|howler|car|van|vehicle)$/)
 if(create)return vehicle(s,plan,p,fleet.find(m=>m.toLowerCase()===create[1])||(create[1]==='van'?'Parcel':'Comet'))
 const n=cmd.match(/^(?:spawn|add) (?:([1-8]) |a )?(?:walkers?|npcs?|pedestrians?)$/)
 if(n)return spawn(s,plan,p,Number(n[1]||1),true)+' walkers added.'
 const form=cmd.match(/^(?:form|make|follow in) (?:a )?(wedge|line|column|ring)(?: formation)?$/)
 if(form)return labAction(s,plan,i,{op:'formation',value:form[1]})
 if(/^(?:build|construct|recruit|craft|gather|create a .*village)/.test(cmd)||/build a .*village/.test(line)){
  const need=/village/.test(line)?6:3
  spawn(s,plan,p,Math.max(0,need-s.people.filter(q=>!q.tester).length),false)
 }
 if(/^(find|mark|show).*steps$/.test(cmd)&&!s.training)return labAction(s,plan,i,{op:'training'})
 if(!s.people.length&&/pedestrian|walker|squad|recruit/.test(cmd))spawn(s,plan,p,3,true)
 if(!s.cars.some(c=>!c.npc&&c.driver===-1)&&(/^(get|bring|grab|fetch|drive|give|steal|take|find).*\b(car|vehicle|van|ride|truck)\b/.test(cmd)||/^(come )?(pick me up|get me in)/.test(cmd)))vehicle(s,plan,p,/van/.test(cmd)?'Parcel':/truck/.test(cmd)?'Rivet':'Comet')
 if(s.crate.hidden&&/crate/.test(cmd))labAction(s,plan,i,{op:'crate'})
}
