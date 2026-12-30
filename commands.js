import {suspendSite} from './evermoot.js?v=keys1'
import {citizen} from './character-names.js?v=roster1'
import {parcel} from './land.js?v=plots1'
import {villageOrder,villageRequest} from './village.js?v=ward2'
import {projects,active,construction,front,completed} from './plots.js?v=ward2'
import {address,resolve,words} from './amp-language.js?v=squadflight1'
import {distance} from './sim.js?v=keys1'
import {amp} from './catalog.js'
import {requestCar} from './guides.js?v=keys1'
import {forget} from './navigation.js?v=sides1'
import {members,unassign,enlist,capacity} from './squad.js?v=keys1'
import {goals,projectOrder} from './workshop.js?v=ward2'
export const groups=[
 ['Workshop',[
  ['village','Build a village','Both crews connect houses and workshops to South Street.','Build a village|Build a medieval village|Build a modern village|Build an orbital village|Build a Roman village|Build an elven village|Build a pirate village'],
  ['villagePlan','Plan a village','Preview sites, roads and crew assignments.','Plan a village|Design a fantasy village'],
  ['buildHouse','Build a house','Recruit guides and up to three pedestrians to gather, craft and build at the plot west of spawn.','Build a house|Build house|Build me a home|Build me a house|Construct a home|I need a house|Build a small house|Put up a house|Build a home|Construct a house|Make me a house|Build us a house|Build a cottage|Build the house|Build another house|Build two houses|Build two houses and a workshop|Build a house and a workshop and a shed|Recruit workers and build a house|Get a crew to build a house|Have the squad build a house|Recruit a crew and build a house'],
  ['buildWorkshop','Build a workshop','Choose a clear plot and fit a workshop.','Build a workshop|Construct a workshop|Build another workshop'],
  ['buildShed','Build a shed','Put up a storage shed on clear ground.','Build a shed|Build a storage shed|Build another shed'],
  ['houseNeeds','Plan a house','Check missing ingredients and tools before assigning work.','What do we need to build a house|Plan a house|What do we need for the house|What is missing for the house'],
  ['projectStatus','Check progress','Inspect the current goal.','Project status|How is construction going|What are you building|Goal status'],
  ['houseSite','Locate the plot','Mark the active construction site.','Mark the building site|Find the plot'],
  ['builtHouse','Locate a house','Mark the nearest completed house.','Find the house|Show me the house|Find a house'],
  ['builtShed','Locate a shed','Mark the nearest completed shed.','Find the shed|Show me the shed'],
  ['pauseProject','Pause the project','Release the guides and retain completed work.','Pause construction|Pause project|Pause the build'],
  ['resumeProject','Continue work','Replan from remaining stock.','Resume construction|Resume project|Continue building|Finish the house'],
  ['cancelProject','Cancel the project','Keep supplies and completed structures.','Cancel project|Cancel construction|Stop building'],
  ['craftHammer','Make a hammer','Requires branches and scrap.','Make a hammer|Craft a hammer'],
  ['craftSaw','Make a saw','Requires branches and scrap.','Craft a saw|Make a saw'],
  ['craftAxe','Make an axe','Requires branches and stone.','Craft an axe|Make an axe'],
  ['saw','Produce three boards','Collect timber and craft tools if needed.','Make boards|Make planks|Saw boards'],
  ['makeNails','Produce four nails','Forge scrap with a hammer.','Make nails|Forge nails'],
  ['gatherStone','Gather two stones','Collect from the stone pile.','Gather stone|Collect stone'],
  ['timber','Cut two logs','Make an axe if needed.','Cut timber|Gather logs']
 ]],
 ['Squad',[
  ['squad','Form a squad','Call both available guides and up to three walkers within 32 m. They board automatically when you stop.','Squad, follow me|Everyone follow me|Form a squad|Assemble the squad|All of you follow me|Gather my squad'],
  ['pair','Bring both guides','Call both available guides within 32 m.','Both guides follow me|Both of you follow me|Guides follow me'],
  ['walkers','Recruit pedestrians','Invite up to three nearby pedestrians within 32 m.','Pedestrians follow me|Recruit pedestrians|Walkers follow me'],
  ['escort','Choose a convoy driver','Before entering a car, name a squad guide to drive the overflow vehicle.','Drive the second car|Drive the convoy|Take the other car|Drive the other vehicle|Lead the second car'],
  ['convoy','Check the convoy','A spare guide automatically takes overflow passengers to a free vehicle. Wait for everyone to board before leaving.','Convoy status|Where is my convoy|Check convoy'],
  ['roster','Check the squad','See who is following and how many seats are free.','Squad status|Who is with me|Who is in my squad'],
  ['board','Board together','Enter a nearby car or stop and let your squad board. Overflow members join a guide in a second car when available.','Squad get in|Everyone get in the car|Squad get in the car|Get in with me|Everyone get in|Board the vehicle'],
  ['van','Find the squad van','Mark the six-seat Parcel van on the map.','Find the van|Where is the squad van|Mark the van|Find the squad van'],
  ['dismiss','Dismiss the squad','On foot, release both guides and all your pedestrian companions.','Dismiss squad|Disband squad|Dismiss everyone|Squad stop following me|Everyone stop following me']
 ]],
 ['Guides',[
  ['invite','Invite a pedestrian','Ask the nearest available pedestrian within 12 m to follow you on foot.','Pedestrian, follow me|Ask a pedestrian to follow me|Nearest pedestrian, follow me|Walker, follow me'],
  ['dismissWalker','Let a pedestrian return to their route','Releases your pedestrian companion.','Pedestrian, stop following me|Dismiss pedestrian|Walker, go back|Let the pedestrian go'],
  ['follow','Walk with a guide','Stand within 8 m on foot. Name a second guide to add them too.','Follow me|Walk with me|Stay close to me|Tag along|Keep up with me|Come with me|Trail behind me'],
  ['wait','Leave a guide in place','Stops the named follower without moving the other guide.','Wait here|Hold position|Stay put|Stand still|Stop following me|Stay here|Stop'],
  ['come','Call a guide over','The selected guide approaches you and waits.','Come here|Come to me|Over here|Approach me|Meet me here'],
  ['home','Send a guide back','Returns the selected guide to its starting spot.','Go home|Return to spawn|Go back to your post|Head back to base|Return to base'],
  ['status','Check a guide','Reports distance and current activity.','Status report|What are you doing|Are you following me|Guide status|Report in'],
  ['hello','Meet the guides','Identifies the guide answering.','Hello|Hi|Who are you|Greetings'],
  ['help','Get help','Shows the available types of commands.','Help|List commands|What can you do|Show commands']
 ]],
 ['Find places',[
  ['start','Return to the start','Points to where you entered Tiny Town.','Mark the start|Where did I start|Show me spawn|Find the starting point'],
  ['pad','Find the teal square','Use the gold arrow to reach the practice pad.','Where is the teal square|Find the pad|Mark the practice pad|Show me the teal square'],
  ['crate','Locate the crate','Tracks the crate wherever you dropped it.','Find the crate|Where is the box|Mark the crate|Show me the striped crate'],
  ['finish','Line up for the finish','Points to the checkered stripe on North Street.','Mark the finish line|Find the finish|Where is the finish stripe|Show me the checkered line'],
  ['cafe','Visit the café','Points outside Sunrise Café.','Where is the cafe|Find Sunrise Café|Mark the coffee shop|Show me the cafe'],
  ['workshop','Visit the workshop','Marks the eastern workshop entrance.','Mark the workshop|Find the garage|Show me the workshop|Where is the workshop'],
  ['steps','Find the practice steps','Marks the practice platforms. Face a ledge, then hold Jump or Space to grab.','Find the steps|Where are the steps|Mark the steps|Show me the stairs'],
  ['north','Find North Street','Points to the center of the north road.','Where is North Street|Mark North Street|Show me the north road|Find North Street'],
  ['parking','Find parked cars','Points to the small car park east of the pad.','Find the car park|Mark the parking lot|Where are the cars|Show me the parking bays'],
  ['clear','Resume course directions','Removes the custom destination.','Clear marker|Remove waypoint|Cancel directions|Clear directions|Back to the course']
 ]],
 ['Driving',[
  ['comet','Track the Comet','Shows its current position, even after you move it.','Where is Comet|Find the Comet|Mark Comet|Show me Comet'],
  ['car','Find a vehicle','Marks the nearest available car. Walk there to drive it.','Find a car|Show me the closest car|Mark the nearest vehicle|Where is the nearest car|Find me a vehicle'],
  ['drive','Get behind the wheel','Stand within 3.4 m of a car with empty hands.','Enter the car|Get in the car|Let me drive|Take the wheel|Drive this car'],
  ['brake','Stop the vehicle','Brakes until stopped. Release the stick to stay stopped.','Stop the car|Brake|Pull to a stop|Hit the brakes'],
  ['exit','Get out safely','Stop first. A clear spot beside the car is required.','Exit the car|Get out|Leave the vehicle|Get out of the car'],
  ['speed','Check your speed','Reports speed in km/h.','How fast am I going|Current speed|Speed report|Check speed'],
  ['fetchCar','Bring me a car','A guide collects a free car and drives it to you. Wait in clear space, then enter.','Get me a car|Bring me a car'],
  ['carStatus','Check a delivery','Ask which car is on its way.','Car status'],
  ['cancelCar','Cancel a delivery','The guide releases the car.','Cancel car request'],
  ['patrol','Patrol the square','Send a guide around the practice area.','Patrol the area'],
  ['pickupRide','Ride back to the bay','Wait for the guide. Board with Ride or E within 30 seconds.','Grab a vehicle and come get me|Pick me up'],
  ['delivery','City transport','Build a Hospital in Evermoot. Use Helipad inside for flights.','Steal a car|Take me to the hospital']
 ]],
 ['Course & controls',[
  ['next','Continue the lesson','Reports your next step, including after you finish.','What do I do next|Next step|What is my objective|What now|What is my mission'],
  ['pickup','Carry the crate','Stand within 2.2 m of the crate on foot.','Pick up the crate|Grab the box|Lift the crate|Pick it up|Take the crate'],
  ['drop','Release the crate','Put the carried crate at your feet.','Drop the crate|Put the box down|Set it down|Drop it|Release the crate'],
  ['registry','Property Registry','Review deeds, offers, rental terms and your income.','Apply for a job|Start shift|My job|Job market|Show jobs|Show vacancies|Show applicants|Payroll|Set wages|Negotiate salaries|Manage payroll|Manage businesses|Open a business|Hire employees|Manage inventory|Set prices|Property registry|Show my properties|My properties|Show property listings|Collect landlord income|Show business profits|Real estate|Show my rentals'],
  ['economy','Village economy','Track wages, rent, purchases and store inventories.','Village economy|Show economy|Show village economy|Show wages|Who pays rent|Show local businesses|Show village finances'],
  ['map','Check the map','Opens the map and course checklist.','Open the map|Show map|Show me the map|Map|Village status|Who lives here|Show village jobs|Show residents|Who works here'],
  ['stats','Inspect performance','Displays FPS and triangle count.','Show stats|Show FPS|Show triangle count|Show performance'],
  ['hide','Hide performance','Closes the performance readout.','Hide stats|Hide FPS|Hide performance'],
  ['wire','Inspect mesh edges','Enables wireframe mode and opens Stats.','Show wireframe|Wireframe on|Enable wireframe|Show mesh edges'],
  ['solid','Restore normal shading','Turns wireframe off.','Hide wireframe|Wireframe off|Normal view|Disable wireframe'],
  ['rescue','Ask about emergency calls','No emergency vehicles are dispatched in Tiny Town.','Call an ambulance|Send a medic|Call the police|Send a fire truck']
 ]]
]
export const rows=groups.flatMap(([group,list])=>list.map(([id,title,detail,lines])=>({group,id,title,detail,lines:lines.split('|')})))
const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
// Active course actions win over informational city-only aliases.
for(const row of rows)if(amp[row.id])row.lines=[...new Map([...amp[row.id].aliases,...row.lines].map(line=>[normalize(line),line])).values()]
const index=new Map(rows.flatMap(r=>r.lines.map(line=>[normalize(line),r.id])))
const fallback=new Map()
for(const [key,entry] of Object.entries(amp))for(const alias of entry.aliases)fallback.set(alias,key)
export function parse(text){
 if(typeof text!=='string'||text.length>180)return null
 const q=words(text)
 if(/^(pip and bolt|bolt and pip) (please )?(follow me|come with me)$/.test(q))return {id:'pair',bot:-1}
 if(/^(?:pip and bolt|bolt and pip|both guides|squad) (?:please )?(?:build|construct) (?:me |us )?a (?:house|home)$/.test(q))return {id:'buildHouse',bot:-1}
 if(q==='pip and bolt follow me with the walkers')return {id:'squad',bot:-1}
 const {bot,line}=address(text)
 if(/^(?:come get me|pick me up|come pick me up) in a (?:truck|van)$/.test(line))return {id:'pickupRide',bot}
 const group=q.replace(/^(?:pip and bolt|bolt and pip|both guides|squad) (?:please )?/,'')
 const village=villageRequest(group===q?line:group)
 if(village)return {id:village.preview?'villagePlan':'village',bot:group===q?bot:-1}
 const builds=construction(group===q?line:group)
 if(builds)return {id:{house:'buildHouse',workshop:'buildWorkshop',shed:'buildShed'}[builds[0]],bot:group===q?bot:-1,builds}
 const id=index.get(line==='call in ambulance'?'call an ambulance':line)
  ||resolve(line,fallback,id=>rows.some(r=>r.id===id)||Object.hasOwn(amp,id))
  ||(!line&&bot>=0?'hello':null)
 return id?{id,bot}:null
}
export function target(s,plan,p,id){
 const jobs=projects(s.work).filter(active)
 const site=jobs.find(w=>w.lead===p.siteLead)??jobs[0]??s.work
 const spots={houseSite:front(site?.plot),pad:plan.pad,finish:plan.finish,start:plan.spawn,steps:[-8,-6.35],north:[0,-15],parking:[28,-7]}
 if(s.lab&&(['finish','pad','north','parking'].includes(id)||id==='steps'&&!s.training||id==='crate'&&s.crate.hidden))return null
 if(['builtHouse','builtShed','workshop'].includes(id)){
  const kind={builtHouse:'house',builtShed:'shed',workshop:'workshop'}[id]
  const dist=b=>{const [x,z]=front(b.plot);return Math.hypot(p.x-x,p.z-z)}
  const b=completed(s.work).filter(b=>b.kind===kind).sort((a,b)=>dist(a)-dist(b))[0]
  const pending=jobs.find(j=>j.goal===kind)
  if(!b&&pending)return front(pending.plot)
  if(b)return front(b.plot)
 }
 if(id==='cafe'||id==='workshop'){
  if(s.lab){
   const shop=Object.entries(s.work?.economy?.firms||{}).find(([,f])=>!f.industry&&(id!=='cafe'||f.type===2))
   return shop?front(+shop[0],s.sites):null
  }
  const [,x,z,,d]=plan.blocks.find(([kind,x,z])=>z<0&&(id==='cafe'?kind==='cafe':kind==='shop'&&x>0))
  return [x,z+d/2+1]
 }
 if(id==='van'){const van=s.cars.find(c=>c.model==='Parcel'&&!c.npc);return van?[van.x,van.z]:null}
 const obj=id==='crate'?s.crate:id==='comet'?s.cars.find(c=>c.model==='Comet'):id==='car'?nearestCar(s,p):null
 return obj?[obj.x,obj.z]:spots[id]
}
import {vehicleAccess} from './vehicle-access.js?v=keys1'
function nearestCar(s,p){
 return s.cars.filter(c=>s.freeLand?(c.access||vehicleAccess(s,p,c)).drive:c.driver===-1&&c.reserved==null&&(!c.q||c.settled)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
}
export function order(text,s,plan,input,i=0,outcome={}){
 const refuse=message=>{outcome.blocked=true;return message}
 const cmd=parse(text)
 if(!cmd)return refuse('Try one example at a time. No action taken.')
 const {id,bot}=cmd,p=s.players[i],car=s.cars[p.car],held=s.crate.holder===i
 const n=bot>=0?bot:p.guide>=0?p.guide:Number(distance(p,s.bots[1])<distance(p,s.bots[0]))
 if((p.air||p.traverse)&&['drive','pickup','drop','fetchCar','pickupRide','follow','board'].includes(id))return refuse('Land first.')
 if(p.fall)return refuse('Wait until you’re back on your feet.')
 const b=s.bots[n],name=n?'Bolt':'Pip',d=distance(b,p)
 if(id==='village'||id==='villagePlan'){
  const request=villageRequest(words(text))||villageRequest(address(text).line)
  return villageOrder(s,plan,i,request,outcome)
 }
 const site=b.building&&s.sites?.find(t=>!t.ready&&!t.suspended&&t.bot===n)
 const called=site?.founded&&!car&&p.ride<0&&!p.onFinch&&!b.fall&&['follow','wait','home','come','patrol'].includes(id)
 if(called)suspendSite(s,site)
 else if(site){
  const lot=parcel(site.lot)?.code??site.lot
  if(id==='status'||id==='projectStatus'&&(bot>=0||!projects(s.work).some(active))){
   return name+' · Lot '+lot+' · '+(site.blocked?'Clear people, vehicles and props from the site':site.ticks?'Building '+Math.floor(site.ticks/3.6)+'%':'Walking to site')
  }
  if(['follow','wait','home','come','patrol','fetchCar','pickupRide','escort'].includes(id))
   return refuse(name+' is building on '+lot+'. To cancel the build, open Build → Buildings.')
 }
 if(Object.hasOwn(goals,id)||['pauseProject','resumeProject','cancelProject','projectStatus','houseNeeds'].includes(id))return projectOrder(s,i,id,bot,outcome,plan,cmd.builds)
 if(b.building&&['follow','wait','home','come','patrol','fetchCar','pickupRide','escort'].includes(id))return refuse(name+' is working. Pause the project first.')
 if(b.building&&id==='status')return projectOrder(s,i,'projectStatus',bot,outcome)
 if(b.fall&&['follow','wait','come','home','patrol','fetchCar','pickupRide'].includes(id))return refuse(name+' is getting back up.')
 if(['fetchCar','pickupRide','carStatus','cancelCar'].includes(id)){
  const model=address(text).line.match(/ in a (truck|van)$/)?.[1]
  const active=()=>s.bots.find(o=>o.owner===i&&o.job)
  const before=active()
  const message=requestCar(s,p,i,n,id,plan,model)
  if(id==='cancelCar'||id==='carStatus')outcome.blocked=!before
  else outcome.blocked=!!before||!active()
  return message
 }
 if(p.ride>=0&&['drive','brake','exit','pickup','follow'].includes(id))return refuse('You’re a passenger. Use “Cancel my ride” to get out.')
 if(['follow','wait','come','home','patrol'].includes(id)&&(b.job||b.owner!=null&&b.owner!==i))return refuse(name+' is busy.')
 if(id==='car'&&!nearestCar(s,p))return refuse('No free cars.')
 const point=target(s,plan,p,id)
 if(s.lab&&!point&&['cafe','workshop','comet','steps','finish','pad','north','parking'].includes(id))return refuse('Not on this field yet. Use Build → Stations or open the original course.')
 if(!point&&['builtHouse','builtShed'].includes(id))return refuse('None built yet. Try building one first.')
 if(point){
  if(id==='houseSite'&&bot>=0)p.siteLead=bot
  p.marker=id
  return 'Marked · '+rows.find(r=>r.id===id).title+' · '+Math.round(Math.hypot(point[0]-p.x,point[1]-p.z))+' m'
 }
 switch(id){
  case 'escort':
   if(car||p.ride>=0)return refuse('Choose the convoy driver before boarding.')
   if(b.leader!==i)return refuse('Ask '+name+' to follow you first.')
   p.convoyDriver=n
   return name+' will drive the second car if you need more seats.'
  case 'convoy':{
   const j=p.convoy
   if(!j)return refuse(p.noConvoy?'No suitable second vehicle or guide available.':'Drive a car with fewer seats than your squad to start a convoy.')
   const other=s.cars[j.car]
   return (j.bot?'Bolt':'Pip')+' · '+other.model+' · '+j.phase+' · '+members(s,i).filter(o=>o.ride===j.car).length+' aboard · '+Math.round(distance(p,other))+' m'
  }
  case 'roster':{
   const team=members(s,i),vehicle=car||s.cars[p.ride]
   const names=team.map(o=>o===s.bots[0]?'Pip':o===s.bots[1]?'Bolt':citizen(o.id))
   return (names.join(', ')||'Squad empty')+(vehicle?' · '+team.filter(o=>o.ride>=0).length+' aboard · '+(capacity(vehicle.model,vehicle.shuttle)-(car?1:2))+' lead car seats':'')
  }
  case 'board':
   if(car||p.ride>=0)return refuse('Stop and wait for your squad to board available seats.')
   if(p.air||p.traverse||held||!nearestCar(s,p)||distance(p,nearestCar(s,p))>=3.4)return refuse('Stand next to a free car with empty hands.')
   input.action='enter';return 'Boarding together. Wait for the squad before driving.'
  case 'squad':case 'pair':case 'walkers':case 'dismiss':{
   if(car||p.ride>=0)return refuse('Exit the vehicle first.')
   if(id==='dismiss'){
    for(const o of members(s,i))unassign(s,o)
    delete p.teams
    return 'Squad dismissed.'
   }
   if(id!=='walkers'){
    if(p.onFinch||p.air||p.traverse)return refuse('Land and stand on foot first.')
    // Check range and ownership before releasing any public crew. A manual
    // building order stays with its captain until the player cancels it.
    const guides=[]
    s.bots.forEach((o,j)=>{
     if(o.job||o.fall||o.owner!=null&&o.owner!==i||distance(p,o)>32&&!o.campDuty)return
     const job=o.building&&s.sites?.find(t=>t.founded&&!t.ready&&!t.suspended&&t.bot===j)
     if(!o.building||job)guides.push({o,j,job})
    })
    if(id==='pair'&&!guides.length)return refuse('No available guides within 32 m.')
    for(const {o,j,job} of guides){
     if(job)suspendSite(s,job)
     enlist(o,i);Object.assign(o,{owner:i,goal:null,patrol:false});p.guide=j
    }
    if(id==='pair'&&guides.length===1)return (guides[0].j?'Bolt':'Pip')+' is following. The other guide is busy or beyond 32 m.'
   }
   if(id!=='pair'){
    const free=s.people.filter(o=>!o.resident?.inside&&!o.building&&o.leader==null&&!o.fall&&distance(p,o)<=32).sort((a,b)=>distance(a,p)-distance(b,p))
    for(const o of free.slice(0,Math.max(0,3-s.people.filter(o=>o.leader===i||o.building&&o.owner===i&&o.returnToTeam).length)))enlist(o,i)
   }
   const count=members(s,i).length
   outcome.blocked=!count
   return count?'Squad following · '+count+' members. Stop to let them board.':'No available recruits within 32 m.'
  }
  case 'invite':{
   if(car||p.ride>=0)return refuse('Exit the vehicle first.')
   if(s.people.filter(o=>o.leader===i||o.building&&o.owner===i&&o.returnToTeam).length>=3)return refuse('Three pedestrians are already following you.')
   const walker=s.people.filter(o=>!o.resident?.inside&&!o.building&&o.leader==null&&!o.fall&&distance(o,p)<=12).sort((a,b)=>distance(a,p)-distance(b,p))[0]
   if(!walker)return refuse('Move within 12 m of an available pedestrian.')
   enlist(walker,i)
   return 'A pedestrian is following you.'
  }
  case 'dismissWalker':{
   if(car||p.ride>=0)return refuse('Exit the vehicle first.')
   const walker=s.people.find(o=>o.leader===i)
   if(!walker)return refuse('No pedestrian is following you.')
   walker.leader=null;forget(walker)
   return 'The pedestrian is heading back to their route.'
  }
  case 'follow':
   if(!car&&d>=8&&(b.campDuty||called)){
    enlist(b,i);Object.assign(b,{owner:i,goal:null,patrol:false});p.guide=n
    return name+(called?' is leaving the project to follow you.':' is leaving camp to follow you.')
   }
   if(car||d>=8)return refuse('Get within 8 m of '+name+' on foot first.')
   input.bot=n;input.action='guide';return name+' will follow you.'
  case 'wait':case 'come':case 'home':case 'patrol':
   if(b.ride>=0||b.leader===i&&(car||p.ride>=0))return refuse('Exit the vehicle first.')
   if(b.leader===i)unassign(s,b)
   forget(b);b.owner=id==='wait'?null:i;b.patrol=id==='patrol';b.index=0
   if(p.guide===n)p.guide=-1
   b.goal=id==='come'?[p.x,p.z+1]:id==='home'?[n?12:8,-2]:null
   b.order=id
   return name+' · '+({come:'Coming over.',home:'Heading home.',wait:'Holding position.',patrol:'On patrol.'})[id]
  case 'hello':return s.lab?(n?'Bolt · Need wheels? Try “Bolt, get me a car”.':'Pip · Let’s bake! Try “Pip, build a bakery”.'):'Hello! I’m '+name+'. Try “Follow me”.'
  case 'help':return 'Ask me to follow, mark a place, check a task or control your view.'
  case 'status':return name+' · '+(b.campDuty?s.camp?.crew?.members[name]?.task?.label||'Helping at camp':b.job?'Collecting a car':b.patrol?'Patrolling':p.convoy?.bot===n?'Convoy · '+p.convoy.phase:b.leader===i?'Following':b.goal?b.order==='come'?'Coming over':'Going home':'Waiting')+' · '+Math.round(d)+' m'
  case 'clear':p.marker=null;return s.lab?'Marker cleared.':'Course directions restored.'
  case 'next':return s.lab?'Open Build → NPC lab or ask Bolt to spawn 4 walkers.':['Ask a guide to follow.','Reach the teal square.','Pick up the crate.','Set the crate down.','Enter a car.','Drive across the finish stripe.','Course complete. Explore freely.'][p.step]
  case 'speed':return (car||s.cars[p.ride])?Math.round(Math.abs((car||s.cars[p.ride]).v)*3.6)+' km/h':'You’re on foot.'
  case 'pickup':
   if(held)return refuse('Already carrying the crate.')
   if(s.crate.hidden)return refuse('Use Build → Workshop → Delivery crate first.')
   if(car||s.crate.holder!==-1||distance(p,s.crate)>=2.2||p.step===4)return refuse('On foot, stand beside the crate before the driving step.')
   input.action='use';return 'Picking up the crate.'
  case 'drop':
   if(!held)return refuse('You aren’t holding the crate.')
   input.action='use';return 'Putting the crate down.'
  case 'drive':
   if(!held&&s.cars.some(c=>c.board===i&&distance(p,c)<3.5)){input.action='use';return 'Boarding the ride.'}
   if(car||held||!nearestCar(s,p)||distance(p,nearestCar(s,p))>=3.4)return refuse('Stand beside a parked car with empty hands.')
   input.action='enter';return 'Taking the wheel.'
  case 'brake':
   if(!car)return refuse('You’re on foot.')
   car.stopping=true;return 'Braking.'
  case 'exit':
   if(car?.settled)return refuse('Use Right car or E before exiting.')
   if(!car||car.q||car.spin||Math.abs(car.v)>=2)return refuse('Stop the vehicle before exiting.')
   input.action='use';return 'Trying to exit on a clear side.'
  case 'delivery':return 'That needs the full city. Try “Get me a car” or “Pick me up”.'
  case 'rescue':return 'Emergency dispatch is available only in the full game.'
  default:return amp[id]?amp[id].title+' needs the full city. Try “Help” for Tiny Town.':id
 }
}
