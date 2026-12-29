// One active player contract per account. Props and construction crews use
// player slots instead. Never retain references to live simulation objects.
export const workRecipes={
 application:['Application sent',620,18],
 wageOffer:['Rate offered',690,28],
 wageRequest:['Pay review requested',560,19],
 contract:['Contract signed',730,40],
 jobEnd:['Contract closed',490,16],
 staff:['Staffing confirmed',600,22],
 shiftStop:['Work interrupted',540,14],
 workPost:['Work post reached',260,17],
 ovenReady:['Batch ready',650,36],
 supply:['Supply collected',320,25],
 supplyDock:['Supply on station',360,33],
 supplyDrop:['Supply released',250,16],
 crewStart:['Crew assigned',590,29],
 crewPause:['Project paused',490,14],
 crewResume:['Project resumed',540,24],
 crewCancel:['Project stopped',460,14],
 crewStep:['Craft completed',330,19],
 crewDone:['Project complete',810,48],
 accessAsk:['Worksite blocked',590,21],
 accessMove:['Clearance approved',480,21],
 accessManual:['Manual clearance',530,14]
}

function project(w,i){
 if(w?.owner!==i||!w.goal)return null
 let count=0
 for(const n in w.done)count+=w.done[n]
 const issue=w.issue
 return {batch:w.batchId,goal:w.goal,state:w.state,count,last:w.last,
  token:issue?.token,phase:issue?.phase,model:issue?.model}
}

function jobSample(s,i,p){
 const firms=s.work?.economy?.firms
 if(p.account==null||!firms)return null
 for(const plot in firms){
  const f=firms[plot],j=f?.relief
  if(j?.id!==p.account)continue
  const t=j.task,stage=t?.stage??0
  const item=t?.body!=null?s.props?.find(o=>o.id===t.body&&o.worker==='p'+i):null
  return {plot,offer:j.offer,ask:j.ask,salary:j.salary,active:!!t&&j.shiftPay!=null,
   type:t?.type,batch:!!t?.batch,stage,stars:t?.stars||0,paid:j.completed||0,pay:j.lastPay,
   golden:!!j.lastBatch?.golden,waiting:t?.wait>0,
   working:!!t?.remaining||(t?.pending!=null&&p.room?.route?.length===0),
   action:(t?.batch?f.recipe:f.posts)?.[stage]?.action,
   supply:item?.name,body:item?.id,held:item?.owner==='p'+i,docked:!!item?.docked,
   spin:item?.spin>0}
 }
 return null
}

export function workSample(s,i){
 const p=s.players[i],w=s.work
 const receipt=p?.account!=null?s.property?.history?.find(r=>r.who===p.account):null
 return {i,account:p?.account,job:p?jobSample(s,i,p):null,
  main:project(w,i),parallel:project(w?.parallel,i),
  action:receipt?.action,plot:receipt?.plot}
}

function crewCues(a,b,cue){
 if(!b)return
 const same=a?.batch===b.batch&&a!=null
 if(b.state==='working'){
  if(!same||a.state!=='working'){
   if(same&&a.state==='paused')cue('crewResume','Resumed')
   else cue('crewStart','Crew assigned')
  }else if(b.count>a.count||b.last!==a.last&&b.last?.startsWith('Cleared ')){
   // One pulse per delivered change, even when multiple workers finish at once.
   const result=b.last?.split(' · ').at(-1)||'Task done'
   cue('crewStep',result.length<=23?result:'Task done',.58)
  }
  if(b.phase&&(!same||b.token!==a.token||b.phase!==a.phase)){
   if(b.phase==='ask')cue('accessAsk','Access blocked')
   else if(b.phase==='manual')cue('accessManual','Clear the site')
   else if(b.phase==='approach'||b.phase==='moving'&&a?.phase!=='approach')
    cue('accessMove',b.model?b.model+' approved':'Access approved')
  }
 }else if(same&&a.state!==b.state){
  if(b.state==='paused')cue('crewPause','Paused')
  if(b.state==='cancelled')cue('crewCancel','Cancelled')
  if(b.state==='complete')cue('crewDone',b.goal.charAt(0).toUpperCase()+b.goal.slice(1)+' complete')
 }
}

const steps=[
 ['Flour ready','Dough ready','Baking'],
 ['First crate','Shelf stocked','Second crate'],
 ['Meal ready','Drink ready','Tray ready']
]
const baking=['Flour ready','Mixed','Kneaded','Dough ready','Baking','Fresh loaves','Cooling','Bread ready']

export function workCues(a,b,cue,now,gap){
 if(!a||!b||a.i!==b.i||a.account!==b.account||gap>1100||gap<0)return
 crewCues(a.main,b.main,cue)
 crewCues(a.parallel,b.parallel,cue)
 // Management changes are receipts of this operator's accepted commands.
 // An NPC wage review or somebody else's shop must not trigger a cue.
 const action=a.action!==b.action||a.plot!==b.plot?b.action:''
 if(action&&/^(?:Manual hiring|Auto hiring|New hires earn |(?:Walker \d+|[A-Z][a-z]+) (?:accepts|counters) |Hired |Released |Offer sent\.|Request declined\.)/.test(action))
  cue('staff',action.length<=25?action:'Pay updated')
 const j=b.job,k=a.job
 if(!j){
  if(k)cue('jobEnd',k.salary?'Job ended':'Application closed')
  return
 }
 const same=k?.plot===j.plot
 if(same&&j.paid>k.paid&&Number.isFinite(j.pay)){
  cue('pay',(j.golden?'★ ':'')+'+'+j.pay+' cr')
  return
 }
 if(!j.active){
  if(same&&k.active&&action==='Shift interrupted')cue('shiftStop','Shift interrupted')
  else if(j.salary&&(!same||j.salary!==k.salary))cue('contract',j.salary+' cr / shift')
  else if(j.offer&&(!same||j.offer!==k.offer))cue('wageOffer','Offer · '+j.offer+' cr')
  else if(j.ask&&(!same||j.ask!==k.ask))cue('wageRequest','Review requested')
  else if(!same)cue('application','Application sent')
  return
 }
 if(!same||!k.active){cue('shift','Shift started');return}
 if(j.stars>k.stars)cue('star','★')
 else if(j.stage>k.stage){
  const step=j.batch?baking[j.stage-1]:steps[j.type]?.[j.stage-1]
  cue('step',step||'✓')
 }else if(k.waiting&&!j.waiting)cue('ovenReady',j.batch&&j.stage===7?'Bread cooled':'Oven ready')
 else if(!k.working&&j.working)cue('workPost',j.action?.length<=24?j.action:'',.5)
 else if(j.body!=null){
  if(j.held&&(!k.held||k.body!==j.body))cue('supply',j.supply||'Collected')
  else if(j.docked&&!k.docked)cue('supplyDock','Placed')
  else if(!j.held&&k.held&&!j.docked)cue('supplyDrop',j.spin?'Thrown':'Released',.6)
 }
}
