import {distance} from './sim.js?v=orders1'
export const groups=[
 ['Guides',[
  ['follow','Walk with a guide','Stand within 8 m on foot. Switch guides by naming the other one.','Follow me|Walk with me|Stay close to me|Tag along|Keep up with me|Come with me|Trail behind me'],
  ['wait','Leave a guide in place','Stops the named follower without moving the other guide.','Wait here|Hold position|Stay put|Stand still|Stop following me|Stay here|Stop'],
  ['come','Call a guide over','The selected guide approaches you and waits.','Come here|Come to me|Over here|Approach me|Meet me here'],
  ['home','Send a guide back','Returns the selected guide to its starting spot.','Go home|Return to spawn|Go back to your post|Head back to base|Return to base'],
  ['status','Check a guide','Reports distance and current activity.','Status report|What are you doing|Are you following me|Guide status|Report in'],
  ['hello','Meet the guides','Identifies the guide answering.','Hello|Hi|Who are you|Greetings'],
  ['help','Get help','Shows the available types of commands.','Help|List commands|What can you do|Show commands']
 ]],
 ['Find places',[
  ['start','Return to the start','Points to where you entered Little Quay.','Mark the start|Where did I start|Show me spawn|Find the starting point'],
  ['pad','Find the teal square','Use the gold arrow to reach the practice pad.','Where is the teal square|Find the pad|Mark the practice pad|Show me the teal square'],
  ['crate','Locate the crate','Tracks the crate wherever you dropped it.','Find the crate|Where is the box|Mark the crate|Show me the striped crate'],
  ['finish','Line up for the finish','Points to the checkered stripe on North Street.','Mark the finish line|Find the finish|Where is the finish stripe|Show me the checkered line'],
  ['cafe','Visit the café','Points outside Sunrise Café.','Where is the cafe|Find Sunrise Café|Mark the coffee shop|Show me the cafe'],
  ['workshop','Visit the workshop','Marks the eastern workshop entrance.','Mark the workshop|Find the garage|Show me the workshop|Where is the workshop'],
  ['steps','Find the practice steps','Marks the west side of the courtyard.','Find the steps|Where are the steps|Mark the steps|Show me the stairs'],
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
  ['delivery','Ask about rides','Car delivery and NPC drivers need the full game. This shows how to find a parked car.','Get me a car|Bring me a car|Grab a vehicle and come get me|Pick me up|Steal a car|Take me to the hospital']
 ]],
 ['Course & controls',[
  ['next','Continue the lesson','Reports your next step, including after you finish.','What do I do next|Next step|What is my objective|What now|What is my mission'],
  ['pickup','Carry the crate','Stand within 2.2 m of the crate on foot.','Pick up the crate|Grab the box|Lift the crate|Pick it up|Take the crate'],
  ['drop','Release the crate','Put the carried crate at your feet.','Drop the crate|Put the box down|Set it down|Drop it|Release the crate'],
  ['map','Check the map','Opens the map and course checklist.','Open the map|Show map|Show me the map|Map'],
  ['stats','Inspect performance','Displays FPS and triangle count.','Show stats|Show FPS|Show triangle count|Show performance'],
  ['hide','Hide performance','Closes the performance readout.','Hide stats|Hide FPS|Hide performance'],
  ['wire','Inspect mesh edges','Enables wireframe mode and opens Stats.','Show wireframe|Wireframe on|Enable wireframe|Show mesh edges'],
  ['solid','Restore normal shading','Turns wireframe off.','Hide wireframe|Wireframe off|Normal view|Disable wireframe'],
  ['rescue','Ask about emergency calls','No emergency vehicles are dispatched in this solo edition.','Call an ambulance|Send a medic|Call the police|Send a fire truck']
 ]]
]
export const rows=groups.flatMap(([group,list])=>list.map(([id,title,detail,lines])=>({group,id,title,detail,lines:lines.split('|')})))
const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const index=new Map(rows.flatMap(r=>r.lines.map(line=>[normalize(line),r.id])))
export function parse(text){
 if(typeof text!=='string'||text.length>180)return null
 const q=normalize(text)
 const prefix=q.match(/^(?:(?:hey|hello|hi) )?(pip|bolt)\b */)
 const line=q.slice(prefix?.[0].length||0).replace(/^(?:please )?(?:(?:can|would|will|could) you )?(?:please )?/,'').replace(/ please$/,'')
 const id=index.get(line)||(!line&&prefix?'hello':null)
 return id?{id,bot:prefix?Number(prefix[1]==='bolt'):-1}:null
}
export function target(s,plan,p,id){
 const spots={pad:plan.pad,finish:plan.finish,start:plan.spawn,steps:[-8,-2],north:[0,-15],parking:[28,-7]}
 if(id==='cafe'||id==='workshop'){
  const [,x,z,,d]=plan.blocks.find(([kind,x,z])=>z<0&&(id==='cafe'?kind==='cafe':kind==='shop'&&x>0))
  return [x,z+d/2+1]
 }
 const obj=id==='crate'?s.crate:id==='comet'?s.cars[0]:id==='car'?nearestCar(s,p):null
 return obj?[obj.x,obj.z]:spots[id]
}
function nearestCar(s,p){
 return s.cars.filter(c=>c.driver<0).sort((a,b)=>distance(a,p)-distance(b,p))[0]
}
export function order(text,s,plan,input){
 const cmd=parse(text)
 if(!cmd)return 'Try one example at a time. No action taken.'
 const {id,bot}=cmd,p=s.players[0],car=s.cars[p.car],held=s.crate.holder===0
 const n=bot>=0?bot:p.guide>=0?p.guide:Number(distance(p,s.bots[1])<distance(p,s.bots[0]))
 const b=s.bots[n],name=n?'Bolt':'Pip',d=distance(b,p)
 const point=target(s,plan,p,id)
 if(point){
  s.marker=id
  return 'Marked · '+rows.find(r=>r.id===id).title+' · '+Math.round(Math.hypot(point[0]-p.x,point[1]-p.z))+' m'
 }
 switch(id){
  case 'follow':
   if(car||d>=8)return 'Get within 8 m of '+name+' on foot first.'
   input.bot=n;input.action='guide';return name+' will follow you.'
  case 'wait':case 'come':case 'home':
   if(p.guide===n)p.guide=-1
   b.goal=id==='come'?[p.x,p.z+1]:id==='home'?[n?12:8,-2]:null
   b.order=id
   return name+' · '+({come:'Coming over.',home:'Heading home.',wait:'Holding position.'})[id]
  case 'hello':return 'Hello! I’m '+name+'. Try “Follow me”.'
  case 'help':return 'Ask me to follow, mark a place, check a task or control your view.'
  case 'status':return name+' · '+(p.guide===n?'Following':b.goal?b.order==='come'?'Coming over':'Going home':'Waiting')+' · '+Math.round(d)+' m'
  case 'clear':s.marker=null;return 'Course directions restored.'
  case 'next':return ['Ask a guide to follow.','Reach the teal square.','Pick up the crate.','Set the crate down.','Enter a car.','Drive across the finish stripe.','Course complete. Explore freely.'][p.step]
  case 'speed':return car?Math.round(Math.abs(car.v)*3.6)+' km/h':'You’re on foot.'
  case 'pickup':
   if(held)return 'Already carrying the crate.'
   if(car||distance(p,s.crate)>=2.2||p.step===4)return 'On foot, stand beside the crate before the driving step.'
   input.action='use';return 'Picking up the crate.'
  case 'drop':
   if(!held)return 'You aren’t holding the crate.'
   input.action='use';return 'Putting the crate down.'
  case 'drive':
   if(car||held||distance(p,nearestCar(s,p))>=3.4)return 'Stand beside a parked car with empty hands.'
   input.action='enter';return 'Taking the wheel.'
  case 'brake':
   if(!car)return 'You’re on foot.'
   car.stopping=true;return 'Braking.'
  case 'exit':
   if(!car||Math.abs(car.v)>=2)return 'Stop the vehicle before exiting.'
   input.action='use';return 'Trying to exit on a clear side.'
  case 'delivery':return 'Solo play has parked cars only. Try “Find a car” to mark one.'
  case 'rescue':return 'Emergency dispatch is available only in the full game.'
  default:return id
 }
}
