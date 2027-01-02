import {industries,tradeSite} from './industry.js?v=freight1'
import {terrain} from './terrain.js?v=high1'
import {underBuilding,entranceBox} from './city.js?v=ops11'
import {plots,active} from './plots.js?v=ops11'
import {limitX,limitZ} from './land.js?v=plots1'

// Camp work uses a separate pack. Existing job supplies, property balances
// and workshop reservations stay with their respective owners.
export const campResources=['wood','stone','cloth','scrap','food','meal','iron','planks']
export const capacity=32
const reach=4,pieceLimit=100
const recipe=(name,cost,w,d,h,detail)=>({name,cost,w,d,h,detail})
export const campCatalog={
 fire:recipe('Campfire',{wood:3,stone:3},1.35,1.35,.46,'Cook food and keep your sleeping bag warm.'),
 bag:recipe('Sleeping bag',{cloth:3},1.05,2.02,.18,'Rest to recover energy. A nearby fire restores it fully.'),
 chest:recipe('Storage chest',{wood:3,scrap:1},1.54,.88,.98,'Keep 64 supplies in reserve. Withdraw to use them.'),
 stockpile:recipe('Stockpile',{wood:4,stone:1},2.42,1.48,1.02,'Nearby crafting draws from these 96 slots automatically.'),
 fence:recipe('Fence',{wood:2},3,.34,.98,'Block ground movement while leaving a clear view.'),
 palisade:recipe('Palisade',{wood:5,scrap:1},3,.6,2.45,'A solid timber wall for full-height cover.'),
 barricade:recipe('Barricade',{wood:2,stone:2,scrap:2},3,.86,1.45,'Reinforced cover against incoming shots.')
}
export const crewCatalog={...campCatalog,...industries}
export const toolCost={iron:2,wood:2,stone:1}
export const crewPile=o=>o.communal&&o.kind==='stockpile'
const startKinds=['fire','bag','chest']
const walls=['fence','palisade','barricade']
const loot={
 timber:{wood:9,stone:3},salvage:{scrap:3,cloth:2,wood:3},forage:{food:3,cloth:2,stone:1}
}
export const campGain=kind=>Object.hasOwn(loot,kind)?{...loot[kind]}:{}
export const sum=a=>campResources.reduce((n,k)=>n+(a[k]||0),0)
const empty=()=>Object.fromEntries(campResources.map(k=>[k,0]))
function combine(bags){
 const out={}
 for(const bag of bags)for(const k of campResources)if(bag[k])out[k]=(out[k]||0)+bag[k]
 return out
}
export const campSetup={name:'Set up camp',cost:combine(startKinds.map(k=>campCatalog[k].cost)),detail:'Light a fire and place a chest and sleeping bag together.'}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const gap=(p,o)=>Math.hypot(Math.max(0,Math.abs(p.x-o.x)-(o.w||0)/2),Math.max(0,Math.abs(p.z-o.z)-(o.d||0)/2))
const overlap=(a,b,r=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+r-1e-6&&Math.abs(a.z-b.z)<(a.d+b.d)/2+r-1e-6
const list=a=>campResources.filter(k=>a[k]>0).map(k=>a[k]+' '+k).join(', ')
// The town owns its construction stock. A nearby player build must not
// silently withdraw the builders' delivered supplies.
const near=(camp,p)=>camp.items.filter(o=>!crewPile(o)&&!tradeSite(o)&&gap(p,o)<=reach).sort((a,b)=>gap(p,a)-gap(p,b))
const bags=(camp,p)=>[camp.pack,...near(camp,p).filter(o=>o.kind==='stockpile').map(o=>o.store)]

export function campStatus(camp,p){
 const state={capacity,weight:camp?sum(camp.pack):0,available:empty(),cache:null,piece:null}
 for(const k of Object.keys(campCatalog))state[k]=null
 if(!camp||!p)return state
 for(const o of near(camp,p)){
  const record={...o,distance:gap(p,o)}
  state.piece??=record
  state[o.kind]??=record
 }
 for(const o of camp.caches){
  if(!o.ready)continue
  const distance=dist(p,o)
  if(!state.cache||distance<state.cache.distance)state.cache={...o,distance}
 }
 Object.assign(state.available,combine(bags(camp,p)))
 return state
}

// Only the worker creates objects, assigns IDs and removes materials. The
// client can use this same projection for click movement and camera queries.
export function syncCamp(plan,camp){
 for(let i=plan.blocks.length-1;i>=0;i--)if(plan.blocks[i][0]==='camp')plan.blocks.splice(i,1)
 for(const o of camp?.items||[])plan.blocks.push(['camp',o.x,o.z,o.w,o.d,o.h,o.id])
}
function reserved(s,plan,box){
 if(Math.abs(box.x)+box.w/2>limitX(plan)-.5||Math.abs(box.z)+box.d/2>limitZ(plan)-.5)return true
 if(gap({x:0,z:-23},box)<6)return true
 if(underBuilding(s.city,box)||s.city?.plots?.some(o=>overlap(o,box)))return true
 for(const [kind,x,z,w,d,,doorX,doorZ,nx,nz] of plan.blocks){
  if(overlap({x,z,w,d},box,kind==='camp'?0:.35))return true
  if(kind==='estate'&&overlap(box,entranceBox({x:doorX??x,z:doorZ??z-d/2,nx,nz}),.25))return true
 }
 for(const work of [s.work,s.work?.parallel])if(active(work)){
  for(const n of [work.plot,...work.parcels||[]]){
   if(!plots[n])continue
   const [x,z]=plots[n]
   if(overlap(box,{x,z:z+.5,w:6,d:6}))return true
  }
 }
 return false
}
// Caches are lightweight pickups. Roads and buildings can displace them.
// They never reserve land, so a town can still occupy the whole map.
function survey(s,plan){
 for(const o of s.camp.caches){
  o.hidden=reserved(s,plan,{x:o.x,z:o.z,w:1.14,d:1.14})
  o.ready=!o.hidden&&!o.wait
 }
}
function cacheSites(){
 const sites=[],kinds=Object.keys(loot)
 const add=(x,z,kind)=>sites.push({id:sites.length+1,x,z,kind,ready:true,wait:0})
 add(6.45,-.4,'timber');add(13.55,-.4,'salvage');add(9.8,-2.93,'forage')
 // Reproducible small clusters in all four quadrants. Offset neighboring
 // clusters to leave open ground for player-built roads.
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
  const x=-110+i*44+Math.round(6*Math.sin(j*7+i)),z=-100+j*40+Math.round(7*Math.cos(i*3+j))
  for(let n=0;n<2;n++)add(x+n*4,z-n*2,kinds[(i+2*j+n)%3])
 }
 return sites
}
export function startCamp(s,plan){
 s.camp??={rev:0,layoutRev:0,serial:0,items:[],caches:cacheSites(),energy:100,tick:0,
  pack:{wood:7,stone:4,cloth:3,scrap:2,food:1,meal:0}}
 const c=s.camp
 c.cuts??={}
 c.forestRev??=0
 c.pack.iron??=0
 for(const o of c.items)if(o.store)o.store.iron??=0
 // A saved walk has no input session after reload. Keep the node's damage.
 delete s.players[0].harvest
 syncCamp(plan,s.camp)
 survey(s,plan)
}
export function campStep(s,plan){
 const c=s.camp
 if(!c||++c.tick<60)return
 c.tick=0
 for(const [id,cut] of Object.entries(c.cuts))if(cut.until<=s.streetTick){
  delete c.cuts[id];c.forestRev++;c.rev++
 }
 // Even an empty pack far from home can recover enough energy to forage.
 if(c.energy<25)c.energy++
 for(const o of c.items)if(o.lit&&--o.fuel<=0){o.lit=false;c.rev++}
 for(const o of c.caches){
  if(o.wait&&!--o.wait){o.ready=!o.hidden;c.rev++}
  // A crew may take only provisions. Leave the other materials for the
  // player, then renew the depleted slots on the normal cache timer.
  if(o.restock&&!--o.restock){delete o.remaining;delete o.restock;c.rev++}
 }
 const revision=[s.city?.rev,plan.blocks.length,s.sites?.length,s.work?.plot,s.work?.parallel?.plot].join(':')
 if(c.survey!==revision){survey(s,plan);c.survey=revision;c.rev++}
}

function transfer(from,to,room,resource){
 const moved={}
 for(const k of campResources){
  if(resource&&k!==resource)continue
  const n=Math.min(from[k]||0,room)
  if(n){to[k]=(to[k]||0)+n;from[k]-=n;moved[k]=n;room-=n}
 }
 return moved
}
function pay(c,p,cost){
 const sources=bags(c,p),missing={}
 for(const [k,n] of Object.entries(cost)){
  const short=n-sources.reduce((v,a)=>v+a[k],0)
  if(short>0)missing[k]=short
 }
 if(sum(missing))return 'Need '+list(missing)+'. Scavenge or withdraw from a chest.'
 for(const [k,n] of Object.entries(cost)){
  let left=n
  for(const a of sources){const used=Math.min(left,a[k]);a[k]-=used;left-=used}
 }
}
export function blocked(o){
 return !o||o.air||o.fall||o.traverse||o.room||o.onTransit||o.transit||o.onFinch||o.boarding||o.ride>=0||o.car>=0||o.building||o.grip||o.job||o.taxi||o.fight
}
export function harvestCache(s,actor,id){
 const c=s.camp,cache=c?.caches.find(o=>o.id===id)
 if(!cache?.ready)return 'That cache is unavailable.'
 if(blocked(actor))return 'Scavenge outdoors on foot with empty hands.'
 if(dist(actor,cache)>reach)return 'Get within 4 m of the cache.'
 const room=capacity-sum(c.pack)
 if(!room)return 'Pack full. Deposit supplies in a chest or stockpile.'
 const moved=collect(c,cache,c.pack,room)
 return 'Scavenged '+list(moved)+'.'+(cache.remaining?' Pack full. Supplies remain here.':'')
}
function collect(c,cache,bag,room){
 const remaining=cache.remaining??campGain(cache.kind)
 const moved=transfer(remaining,bag,room)
 if(sum(remaining))cache.remaining=remaining
 else{delete cache.remaining;delete cache.restock;cache.ready=false;cache.wait=90}
 c.rev++
 return moved
}
// The crew has to carry its own loot home. The player's pack is never a
// source or destination for an autonomous action.
export function gatherForCrew(s,actor,cache,order){
 if(blocked(actor)||!cache?.ready||cache.kind!=='forage'||dist(actor,cache)>reach)return
 const rest=cache.remaining??campGain(cache.kind),goods={}
 for(const k of ['food','cloth']){
  const n=Math.min(rest[k]||0,order[k]||0)
  if(n){goods[k]=n;rest[k]-=n}
 }
 if(!sum(goods))return
 cache.remaining=rest;cache.restock=90
 s.camp.rev++
 return goods
}

function piece(kind,x,z,turn){
 const {w,d,h}=crewCatalog[kind]
 const o={kind,x,z,w:turn%2?d:w,d:turn%2?w:d,h,turn}
 if(kind==='fire')Object.assign(o,{lit:true,fuel:150})
 if(kind==='chest'||kind==='stockpile')Object.assign(o,{store:empty(),capacity:kind==='chest'?64:96})
 return o
}
function suitable(s,plan,o){
 if(reserved(s,plan,o))return false
 // Keep tall walls clear of interaction approaches and work actors.
 for(const a of [...s.players,...s.people,...s.bots,...(s.props||[]),...s.cars,s.crate]){
  if(!a||a.hidden||a.room||a.onFinch||a.onTransit||a.resident?.inside)continue
  if(gap(a,o)<(a.model?2.4:.5))return false
 }
 if(s.camp.items.some(t=>!(walls.includes(t.kind)&&walls.includes(o.kind))&&overlap(t,o,.32)))return false
 // Reject a sharp crest, but allow a uniformly sloped meadow. The model
 // follows this exact local ground plane while posts stay vertical.
 const {x,z,w,d}=o,y=terrain(x,z)
 const u=terrain(x+.5,z)-terrain(x-.5,z),v=terrain(x,z+.5)-terrain(x,z-.5)
 for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])
  if(Math.abs(terrain(x+dx,z+dz)-y-u*dx-v*dz)>(walls.includes(o.kind)?.185:.097))return false
 return true
}
function build(s,plan,p,m){
 const c=s.camp,setup=m.action==='setup',turn=m.turn??((Math.round(p.a/(Math.PI/2))+4)%4)
 if(!setup&&(typeof m.kind!=='string'||!Object.hasOwn(campCatalog,m.kind)))return 'Choose a camp piece.'
 if(!Number.isInteger(turn)||turn<0||turn>3)return 'Choose a quarter turn.'
 if(c.items.length+(setup?3:1)>pieceLimit)return 'Camp piece limit reached. Dismantle a piece first.'
 const energy=setup?8:4
 if(c.energy<energy)return 'Rest or eat to recover energy first.'
 const fixed=m.x!=null||m.z!=null
 if(fixed&&(!Number.isFinite(m.x)||!Number.isFinite(m.z)||dist(p,m)>10))return 'Place your camp within 10 m.'
 const cost=setup?campSetup.cost:campCatalog[m.kind].cost
 const trial=(x,z,arrangement)=>{
  const a=turn*Math.PI/2
  const at=(kind,u,v)=>piece(kind,x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a),turn)
  const pieces=arrangement?arrangement.map(q=>at(...q)):setup?[at('fire',0,0),at('bag',-2.06,2.04),at('chest',2.06,2.04)]:[at(m.kind,0,0)]
  if(pieces.every(o=>suitable(s,plan,o)&&dist(p,o)<=10))return pieces
 }
 let pieces
 if(fixed)pieces=trial(m.x,m.z)
 else{
  // Frame the flame beside the player's shoulder, with the bedroll and
  // chest on either side of a clear walking lane. The second arrangement
  // fits between ranks when both captain-led squads are already assembled.
  if(setup){
   pieces=trial(p.x,p.z,[['fire',1.22,-4.23],['bag',-1.32,-1.39],['chest',1.39,-1.63]])||
    trial(p.x,p.z,[['fire',1.22,-4.6],['bag',-1.21,-.49],['chest',1.4,-.98]])
  }
  // Extend straight walls when another segment will fit. Keep the break
  // in a perimeter under player control with explicit point placement.
  if(!setup&&walls.includes(m.kind)){
   for(const o of [...c.items].reverse()){
    if(o.kind!==m.kind||o.turn%2!==turn%2||gap(p,o)>reach)continue
    for(const sign of [1,-1]){
     pieces=trial(o.x+(turn%2?0:3*sign),o.z+(turn%2?3*sign:0))
     if(pieces)break
    }
    if(pieces)break
   }
  }
  for(const r of [2.36,3.5,4.7,6.5,8]){
   if(pieces)break
   for(const n of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,8]){
    const angle=p.a+n*Math.PI/8
    pieces=trial(p.x+r*Math.sin(angle),p.z-r*Math.cos(angle))
    if(pieces)break
   }
  }
 }
 if(!pieces)return 'Choose level, open ground clear of people, vehicles, roads and plots.'
 const error=pay(c,p,cost)
 if(error)return error
 c.energy-=energy
 install(s,plan,pieces)
 return setup?'Camp ready. Fire lit, sleeping bag and chest placed.':campCatalog[m.kind].name+' built.'
}
function install(s,plan,pieces){
 const c=s.camp
 for(const o of pieces){o.id=++c.serial;c.items.push(o)}
 c.rev++;c.layoutRev++
 syncCamp(plan,c);survey(s,plan)
}
export function crewSite(s,plan,{kind,x,z,turn=0}){
 return s.camp.items.length<pieceLimit&&suitable(s,plan,piece(kind,x,z,turn))
}
export function buildForCrew(s,plan,actor,plot){
 const {kind,x,z,turn=0}=plot
 const cost=crewCatalog[kind].cost,stock=s.camp.crew.stock
 if(industries[kind]&&s.camp.items.some(o=>o.kind===kind))return
 if(blocked(actor)||dist(actor,plot)>reach||!crewSite(s,plan,plot))return
 if(!Object.entries(cost).every(([k,n])=>stock[k]>=n))return
 for(const [k,n] of Object.entries(cost))stock[k]-=n
 const item={...piece(kind,x,z,turn),communal:true}
 if(kind==='stockpile')item.store=stock
 if(tradeSite(item)){
  item.output={}
  item.founder=industries[kind].lead
  item.builtBy=actor.name
  if(s.camp.crew.priority===kind)delete s.camp.crew.priority
 }
 install(s,plan,[item])
 return item
}
export function campAction(s,plan,p,m){
 const c=s.camp
 if(!c||!m||blocked(p)||s.crate?.holder===s.players.indexOf(p))return 'Use camp gear outdoors on foot with free hands.'
 if(m.action==='build'||m.action==='setup')return build(s,plan,p,m)
 if(m.action==='scavenge'){
  const cache=campStatus(c,p).cache
  if(!cache)return 'No supplies ready. Caches refill after 90 seconds.'
  if(c.energy<6)return 'Rest or eat before scavenging.'
  const rev=c.rev,reply=harvestCache(s,p,m.id??cache.id)
  if(c.rev!==rev)c.energy-=6
  return reply
 }
 if(m.action==='upgrade'){
  if(c.ironTools)return 'Iron tools already equipped.'
  const error=pay(c,p,toolCost)
  if(error)return 'Iron tools need 2 iron, 2 wood and 1 stone.'
  c.ironTools=true;c.rev++
  return 'Iron axe and pick equipped. Your crew gathers twice as much per swing.'
 }
 if(m.action==='forge'){
  if(!c.pack.iron)return 'Mine iron or withdraw it from storage.'
  if(sum(c.pack)>=capacity)return 'Free one pack slot to make fittings.'
  c.pack.iron--;c.pack.scrap+=2;c.rev++
  return 'Made 2 scrap from 1 iron. Use it for chests and defenses.'
 }
 if(m.action==='eat'){
  const available=campStatus(c,p).available
  const kind=available.meal?'meal':'food'
  if(!available[kind])return 'Forage or withdraw food first.'
  if(c.energy===100)return 'Already at full energy.'
  pay(c,p,{[kind]:1})
  c.energy=Math.min(100,c.energy+(kind==='meal'?48:15));c.rev++
  return (kind==='meal'?'Hot meal':'Trail snack')+' · '+c.energy+' energy'
 }
 const nearby=near(c,p).filter(o=>m.id==null||o.id===m.id)
 if(m.action==='dismantle'){
  const o=nearby.find(o=>!m.kind||o.kind===m.kind)
  if(!o)return 'Get within 4 m of a camp piece.'
  if(o.store&&sum(o.store))return 'Empty the container before dismantling.'
  const refund={}
  for(const [k,n] of Object.entries(campCatalog[o.kind].cost))refund[k]=Math.floor(n/2)
  if(sum(c.pack)+sum(refund)>capacity)return 'Make room in your pack for salvaged supplies.'
  const returned=transfer(refund,c.pack,capacity)
  c.items.splice(c.items.indexOf(o),1);c.rev++;c.layoutRev++
  syncCamp(plan,c);survey(s,plan)
  return 'Dismantled '+campCatalog[o.kind].name+' · recovered '+list(returned)+'.'
 }
 if(m.action==='deposit'||m.action==='withdraw'){
  const o=nearby.find(o=>o.store&&(!m.kind||o.kind===m.kind))
  if(!o)return 'Move within 4 m of storage.'
  const deposit=m.action==='deposit',from=deposit?c.pack:o.store,to=deposit?o.store:c.pack,room=(deposit?o.capacity:capacity)-sum(to)
  if(!room)return deposit?'Storage full.':'Pack full.'
  const moved=transfer(from,to,room,m.resource)
  if(!sum(moved))return 'Nothing to transfer.'
  c.rev++
  return (deposit?'Stored ':'Withdrew ')+list(moved)+'.'
 }
 if(m.action==='rest'){
  const bag=nearby.find(o=>o.kind==='bag')
  if(!bag)return 'Move within 4 m of a sleeping bag.'
  const warm=c.items.some(o=>o.lit&&dist(o,bag)<=5)
  c.energy=warm?100:Math.min(100,c.energy+35);c.rev++
  return (warm?'Warm rest':'Short rest')+' · '+c.energy+' energy'
 }
 if(!['light','extinguish','fuel','cook'].includes(m.action))return 'Choose a camp action.'
 const fire=nearby.find(o=>o.kind==='fire')
 if(!fire)return 'Move within 4 m of a campfire.'
 if(m.action==='fuel'){
  if(fire.fuel>=300)return 'The fire has enough fuel.'
  const error=pay(c,p,{wood:1})
  if(error)return error
  fire.fuel=Math.min(300,fire.fuel+90);fire.lit=true;c.rev++
  return 'Added wood · '+fire.fuel+' seconds left.'
 }
 if(m.action==='cook'){
  if(!fire.lit||fire.fuel<8)return 'Light and fuel the fire first.'
  if(!c.pack.food&&sum(c.pack)>=capacity)return 'Make room for a meal in your pack.'
  const error=pay(c,p,{food:1})
  if(error)return error
  fire.fuel-=8;fire.lit=!!fire.fuel;c.pack.meal++;c.rev++
  return 'Meal packed. Eat to recover up to 48 energy.'
 }
 if(m.action==='light'&&!fire.fuel)return 'Add wood to rekindle the fire.'
 fire.lit=m.action==='light';c.rev++
 return fire.lit?'Fire lit.':'Fire out. Fuel saved.'
}
