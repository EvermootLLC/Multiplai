import {address,clauses,veto,words} from './amp-language.js?v=squadflight1'
import {parse,order,rows} from './commands.js?v=hearth1'
import {goals} from './workshop.js?v=roster1'
const names=['Pip','Bolt']
const title=id=>rows.find(r=>r.id===id)?.title
const guideActions=new Set(['follow','wait','home','come','patrol','fetchCar','pickupRide','escort','status'])
const choose=(question,options)=>({question,options})
const rejected='No action taken. Try naming an action and a target.'
// Resolve shorthand against the authoritative player, never against client state.
function contextual(text,s,i){
 const {line,bot}=address(text),p=s.players[i]
 const who=bot<0?'':names[bot]+', '
 if(line==='stop'&&bot<0&&p.car>=0)return 'Brake'
 if(line==='cancel'&&s.bots.some(b=>b.owner===i&&b.job))return 'Cancel my ride'
 if(line==='where is it'||line==='find it'){
  if(p.convoy)return 'Convoy status'
  if(p.marker&&title(p.marker))return rows.find(r=>r.id===p.marker).lines[0]
  if(s.crate.holder===i)return 'Find the crate'
 }
 if(line==='drop it'&&s.crate.holder===i)return 'Drop the crate'
 if(line==='get in'||line==='lets go')return p.car>=0||p.guide>=0||s.people.some(o=>o.leader===i)?'Squad get in':'Enter the car'
 if(line==='status'&&bot<0&&[s.work,s.work?.parallel].some(w=>w?.state==='working'))return 'Project status'
 if(line==='status')return bot>=0?who+'status report':p.convoy?'Convoy status':p.guide>=0?'Squad status':'Status report'
 return text
}
function clarify(text,s,i){
 const {line,bot}=address(text),who=bot<0?'':names[bot]+', '
 const either=words(text).match(/^(?:pip or bolt|bolt or pip) (.+)$/)
 if(either&&parse(either[1]))return choose('Which guide should do this?',names.map(n=>n+', '+either[1]))
 const alternatives=line.split(' or ')
 if(alternatives.length===2&&alternatives.every(t=>parse(t)))return choose('Which action did you mean?',alternatives.map(t=>who+t))
 if(/\b(?:build|construct|craft|make)\b/.test(line))return choose('What should the workshop produce?', ['Build a village','Build a house','Build a workshop','Build a shed','Craft a hammer'])
 if(/\b(?:job|work|shift|career|hire)\b/.test(line))
  return s.lab?choose(Object.keys(s.work?.economy?.firms||{}).length?'How would you like to find work?':'Build a workplace first, or check listings.', ['Show jobs','Pip, build a bakery','Bolt, build a workshop']):choose('City shifts are unavailable here. Which local activity?', ['What do I do next','Find the crate','Find the van'])
 if(/\b(?:car|ride|vehicle|truck|wheels|lift|drive|pickup)\b/.test(line))
  return choose('What should happen with the vehicle?', [who+'get me a car',who+'pick me up','Find a car','Enter the car'])
 if(/^(?:come|follow|help me|join me|stay|wait)$/.test(line))
  return choose('Which instruction?', [who+'follow me',who+'come here',who+'wait here'])
 if(/\b(?:it|that|there|one)\b/.test(line))
  return choose('Which target?', ['Find the crate','Find the van','Mark the workshop'])
 return rejected
}
// Per-connection proposals and queues are disposable. No client action IDs or
// serialized plans are trusted, and no plan survives a reconnect or reset.
export function planner(s,plan,prepareKnown){
 const sessions=new Map()
 let serial=0
 function cancel(i){sessions.delete(i)}
 function submit(i,text,input,miss){
  const old=sessions.get(i)
  cancel(i)
  if(/^confirm plan \d+$/.test(text)){
   if(!old?.pending||text!=='confirm plan '+old.token)return 'Plan expired. Send the request again.'
   old.pending=false;old.ttl=2400;sessions.set(i,old)
   return next(i,input)
  }
  if(words(text)==='cancel plan')return 'Plan cancelled.'
  if(veto(text)&&words(text)!=='never mind about the car')return rejected
  const single=contextual(text,s,i)
  const request=address(single)
  if(request.bot<0&&parse(single)?.id==='escort'&&s.bots.every(b=>b.leader===i))
   return choose('Who should drive the second car?',names.map(name=>name+', drive the second car'))
  if(request.line==='pick it up'&&Math.hypot(s.players[i].x-s.crate.x,s.players[i].z-s.crate.z)>2.2)
   return choose('Do you mean the crate or a ride?', ['Find the crate','Pick me up'])
  if(parse(single)?.id==='houseNeeds'){
   const [question,...steps]=order(single,s,plan,input,i).split(' · ')
   return steps.length?{question:question+' · '+steps.shift(),steps,options:['Build a house']}:question
  }
  const direct=parse(single)
  const joint=direct?.builds?.length>1&&/^(pip and bolt|bolt and pip|both guides) /.test(words(single))
  if(direct&&!joint){
   prepareKnown?.(i,single)
   return order(single,s,plan,input,i)
  }
  // Explicitly named concurrent orders are preflighted together, including
  // plot capacity, before either crew takes ownership of a job.
  const pair=joint?names.map((name,n)=>name+', build '+direct.builds.filter((_,j)=>j%2===n).join(' and ')):
   text.split(/\s+(?:and|while|at the same time as)\s+(?=(?:(?:have|ask|tell) )?(?:pip|bolt)\b)/i)
    .map(line=>line.replace(/^(?:have|ask|tell) (pip|bolt) (?:to )?/i,'$1 '))
  if(joint&&direct.builds.length>6)return 'There are only six plots. No new work started.'
  if(pair.length===2){
   const [a,b]=pair.map(parse)
   if(a?.bot>=0&&b?.bot>=0&&a.bot!==b.bot&&[a,b].every(c=>['buildHouse','buildWorkshop','buildShed'].includes(c.id))){
    const trial=structuredClone(s)
    for(const line of pair){
     const outcome={}
     const message=order(line,trial,plan,{...input},i,outcome)
     if(outcome.blocked)return 'No new crews started. '+message
    }
    prepareKnown?.(i,text)
    for(const line of pair)order(line,s,plan,input,i)
    return 'Two crews started · '+names[a.bot]+' · '+goals[a.id]+' / '+names[b.bot]+' · '+goals[b.id]
   }
  }
  if(miss&&/^(pip and bolt|bolt and pip) /.test(words(text)))return miss(rejected)
  const parts=clauses(text)
  if(!parts.length&&/\b(?:and|then)\b/.test(words(text)))return 'Use up to four direct steps. No action taken.'
  if(parts.length<2){
   const fallback=clarify(text,s,i)
   if(!miss||/\b(?:or|if|unless|then|before|after|while)\b/.test(words(text)))return fallback
   return miss(fallback)
  }
  if(/\b(?:hospital|downtown|down town|ambulance)\b/.test(words(text)))
   return 'That destination or emergency service needs the full city. No action taken.'
  const steps=[]
  let last=-1
  for(const part of parts){
   let line=part,cmd=parse(line)||parse(contextual(line,s,i))
   if(!cmd)return 'Could not match “'+part+'”. No steps started. Edit the request.'
   if(['village','villagePlan'].includes(cmd.id))return 'Send village orders separately so both crews can coordinate.'
   if(!title(cmd.id)||['rescue','delivery'].includes(cmd.id))return 'That plan needs the full city. No steps started.'
   if(cmd.bot<0&&last>=0&&guideActions.has(cmd.id)&&words(line)!=='stop'){line=names[last]+', '+line;cmd=parse(line)}
   if(cmd.bot>=0)last=cmd.bot
   steps.push({line,...cmd})
  }
  if(steps.some((step,index)=>index<steps.length-1&&['map','registry','economy','pickupRide'].includes(step.id)))
   return 'Put the map or passenger ride last. No steps started.'
  const token=++serial
  sessions.set(i,{steps,pending:true,token,ttl:1800})
  return {question:'Review plan · 30 seconds',steps:steps.map(o=>o.line),options:['Run plan','Cancel'],token}
 }
 function next(i,input){
  const state=sessions.get(i)
  if(!state)return
  if(--state.ttl<=0){cancel(i);return 'Plan expired.'}
  if(state.pending)return
  if(state.project){
   const current=state.second?s.work?.parallel:s.work
   if(current?.owner!==i||(current.batchId??current.goal)!==state.project||!['working','complete'].includes(current.state)){cancel(i);return 'Project interrupted. Plan stopped.'}
   if(current.state==='working')return
   state.project=null;state.ttl=2400
  }
  const p=s.players[i]
  if(state.exiting&&p.car>=0){cancel(i);return 'No clear exit. Plan stopped.'}
  state.exiting=false
  if(state.braking&&p.car>=0&&Math.abs(s.cars[p.car].v)>.2)return
  if(state.delivery){
   const c=s.cars[state.delivery.car]
   if(c.reserved!=null)return
   if(c.driver!==-1||Math.hypot(c.x-p.x,c.z-p.z)>=3.4){cancel(i);return 'Delivery did not reach you. Plan stopped.'}
  }
  state.delivery=null;state.braking=false
  const step=state.steps.shift()
  const line=contextual(step.line,s,i),id=parse(line)?.id
  if(!id){cancel(i);return 'The target changed. Plan stopped.'}
  const outcome={}
  prepareKnown?.(i,line)
  const result=order(line,s,plan,input,i,outcome)
  if(!outcome.blocked&&(goals[id]||id==='resumeProject')&&outcome.project){
   state.second=outcome.project!==s.work
   state.project=outcome.project.batchId??outcome.project.goal;state.ttl=18000
  }
  const job=s.bots.find(b=>b.owner===i&&b.job)?.job
  if(id==='fetchCar'&&job&&!outcome.blocked)state.delivery={car:job.car}
  state.exiting=id==='exit'
  if(id==='brake'&&p.car>=0)state.braking=true
  const blocked=outcome.blocked
  if(blocked||!state.steps.length)cancel(i)
  return blocked?'Plan stopped · '+result:result
 }
 return {cancel,submit,next}
}
