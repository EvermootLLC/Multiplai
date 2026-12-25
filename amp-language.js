// Pure language layer shared by the browser worker, room host and desktop radio.
// A match is a proposal. Each host checks availability and authority separately.
export const words=t=>t.normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export const veto=t=>/\b(dont|do not|not|never|avoid|unless|maybe|if|except|without|instead|perhaps|shouldnt|cant|refuse|pretend)\b/.test(words(t))
export function address(text){
 const q=words(text).replace(/^(?:hey |hi |hello )?(?:volt|vold|bold) (?=.)/,'bolt ')
 const prefix=q.match(/^(?:(?:hey|hello|hi) )?(pip|bolt|bot)\b */)
 const who=prefix?.[1]
 const line=q.slice(prefix?.[0].length||0).replace(/^(?:please )?(?:(?:can|would|will|could) you )?(?:please )?/,'').replace(/ please$/,'')
 return {line,bot:who==='pip'?0:who==='bolt'?1:-1}
}
const synonyms={
 squad:'get the whole team together|round up my squad|form up|assemble everyone|gather everyone|bring the whole squad|pip and bolt follow me with the walkers',
 pair:'pip and bolt come with me|both guides come with me|both follow me',
 walkers:'get three walkers to follow me|ask nearby pedestrians to join us|recruit walkers|invite pedestrians',
 follow:'stay close|keep up|stick with me|follow behind me|keep close|stay with me|come along|stay by my side',
 wait:'wait for me|hang on a second|hold your position|stay there|remain stationary|stop falling me',
 home:'get back to spawn|go back to base',
 escort:'drive a second car|grab another vehicle|drive the rest of the squad|follow my car in another vehicle|drive the other car|take the remaining passengers|take another car|drive the second vehicle|follow me in another car',
 convoy:'how far behind is the other car|convoy report|where is the other car',
 board:'load up|all aboard|get the squad in my car|everyone get in the vehicle|squad board|everyone hop in',
 dismiss:'you can all leave now|disband the squad|release the squad',
 fetchCar:'bring me some wheels|get me your car|send me a car|bring me wheels|fetch me a ride',
 pickupRide:'give me a lift|i need a ride|come pick me up|give me a ride|come get me',
 cancelCar:'cancel that pickup|never mind about the car|cancel the pickup',
 drive:'hop in the car|get into the driver seat|get into the car|enter vehicle',
 brake:'slow down to a stop|brake now|stop driving|hit the brake',
 exit:'let me out|exit the vehicle|leave the car|get out of the vehicle',
 van:'where is the van|find a van|show me the squad van|mark the parcel van|locate the van',
 pickup:'pick the crate up|pick up that box|pick up the box|grab the crate|lift the box',
 drop:'put down the crate|drop that box|put the crate down|put it down',
 map:'show me where i am|bring up my map|open map',
 steps:'where can i practice climbing|find the climbing blocks|find the climb steps',
 cafe:'take me to the cafe|locate the cafe|find the cafe',
 stats:'how many triangles|open the performance panel|show frame rate|show the fps',
 wire:'turn on wireframe|enable wireframe mode',solid:'turn off wireframe',
 next:'what should i do next|whats next|what is next',
 jobs:'go to work|start work|find work for me|what jobs are available',
 fruit:'harvest apples',ambulance:'call in ambulance'
}
const aliases=new Map(Object.entries(synonyms).flatMap(([key,list])=>list.split('|').map(line=>[line,key])))
export function resolve(line,index,available){
 const exact=index.get(line)
 if(exact)return exact
 const id=aliases.get(line)
 if(id&&available(id))return id
 const role=line.replace(/^(?:i want to (?:be |become )?|i want a job as |get me a job as |how do i become |can i work as |work as |become |start (?:work as )?)(?:an? )?/,'').replace(/ duty$/,'')
 const job=index.get(role+' job')
 if(job?.startsWith('worker:'))return job
 const duty=index.get(role)
 if(duty?.startsWith('duty:'))return duty
 if(/^(?:i want to |start )/.test(line))return index.get(role)
}
export function clauses(text){
 if(veto(text)||/\b(or|before|after)\b/.test(words(text)))return []
 const list=text.replace(/\b(pip|bolt) and (bolt|pip) (?=(?:please )?(?:follow me|come with me))/ig,'both guides ')
  .split(/\s+(?:and then|then|and)\s+|[;]\s*|[.!]\s+(?=(?:pip|bolt)\b)/i)
  .map(s=>s.trim().replace(/^(?:have|tell|ask|get) (pip|bolt)\b[, ]+(?:to )?/i,'$1 '))
 return list.length<=4&&list.every(Boolean)?list:[]
}
