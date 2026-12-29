import {layout,library} from './evermoot.js?v=orders1'
import {level} from './floors.js?v=orders1'

export const buildingRecipes={
 buildOrder:['Construction accepted',520,22],
 foundation:['First work on site',350,30],
 siteBlocked:['Obstructed plot',430,17],
 siteCleared:['Plot released',400,25],
 district:['Neighborhood ready',760,50],
 doorVisit:['Arrive on foot',400,22],
 stairs:['Take the stairs',320,18],
 elevator:['Lift in motion',360,17],
 indoorRoute:['Indoor destination',260,12],
 useStart:['Interaction started',400,16],
 useComplete:['Interaction completed',680,36],
 propertyDeal:['Title or lease',650,38],
 propertyList:['Listing changed',440,20],
 propertyGift:['Title transferred',600,34],
 shopPurchase:['Purchase receipt',540,30],
 shopHours:['Business hours',460,20],
 shopStock:['Stock control',400,22],
 shopRate:['Sale price',380,18]
}

const names=new Map(library.map(b=>[b.id,b.name]))
const actions={
 Bought:'propertyDeal',Leased:'propertyDeal',Notice:'propertyDeal',
 Renewed:'propertyDeal','Lease ended':'propertyDeal',
 'For sale':'propertyList','For lease':'propertyList',Withdrawn:'propertyList',
 'Manual stock':'shopStock','Auto stock':'shopStock',Closed:'shopHours'
}
function eventFor(action){
 if(action.startsWith('Purchased '))return 'shopPurchase'
 if(action.startsWith('Gift to '))return 'propertyGift'
 if(action.startsWith('Price '))return 'shopRate'
 if(action.startsWith('Ordered '))return 'shopStock'
 if(action.startsWith('Opened '))return 'shopHours'
 return actions[action]
}

// The registry's version also advances on payroll and deliveries. Use the
// actor and the accepted receipt instead of treating a revision as success.
function receipt(property,account){
 if(account==null||property?.me!==account)return
 let latest
 for(const {who,action,plot,amount} of property.history||[]){
  if(who!==account)continue
  const kind=eventFor(action)
  if(!kind)continue
  if(!latest){
   const held=kind==='shopPurchase'?property.wallet?.items?.[action.slice(10)]:0
   latest={kind,action,plot,amount,held,copies:1}
  }else if(action===latest.action&&plot===latest.plot&&amount===latest.amount)latest.copies++
  else break
 }
 return latest
}

export function buildingSample(s,i){
 const p=s.players[i],q=p.room,room=q?.plot??null,floor=q?.floor||0
 // Only the sandbox supports placing sites. Its authority is the solo worker.
 const solo=!!s.lab&&i===0
 const ride=!!(p.onFinch||q?.flight||p.transit?.aboard||p.car>=0||p.ride>=0)
 let ready=0,planned=0,working=0,blocked=0,shops=0,here
 if(solo){
  // The 30 sandbox lots have wire IDs 0 to 30, skipping 2.
  for(const t of s.sites||[]){
   const bit=1<<t.lot
   if(t.ready)ready|=bit
   else if(t.bot!=null){
    planned|=bit
    if(t.ticks>0)working|=bit
    if(t.blocked)blocked|=bit
   }
   if(t.lot+6===room&&names.has(t.id))here=t
  }
  // Buildings raised by crew orders have their own work feedback.
  for(const b of s.work?.buildings||[])if(!b.builder&&b.style)shops|=1<<b.plot
 }
 const inside=here&&layout(here)
 const use=p.visit&&p.visit.lot===here?.lot&&inside?.names[floor]?
  level(inside,floor).uses[p.visit.index]:null
 const j=q&&s.work?.economy?.firms?.[room]?.relief
 const route=!!(q?.route?.length&&!q.trip&&!ride&&!(j?.id===p.account&&j?.task))
 return {
  room,floor,via:q?.trip?.tick?q.trip.via:'',ride,route,
  name:inside?.b.name,floorName:inside?.names[floor],
  visit:use?.action,effect:use?.effect,result:use?.result,
  counts:here?JSON.stringify(here.counts||{}):'',
  solo,ready,planned,working,blocked,shops,district:solo&&!!s.neighborhood,
  seq:p.visitSeq||0,x:p.x,z:p.z,receipt:receipt(s.property,p.account)
 }
}

export function buildingCues(a,b,cue){
 if(!a.district&&b.district)cue('district','Neighborhood ready')
 else if((b.ready&~a.ready)||(b.shops&~a.shops))cue('build','Building ready')
 else if((a.ready&~b.ready)||(a.shops&~b.shops))cue('siteCleared','Plot cleared')
 else if(a.planned&~b.planned)cue('siteCleared','Build stopped',.7)
 else if(b.planned&~a.planned)cue('buildOrder','Build queued',.75)
 else if(b.blocked&~a.blocked)cue('siteBlocked','Clear the plot',.7)
 else if(b.working&~a.working)cue('foundation','Work started',.8)

 // Air transfers own both ends of the cut, including hospital roofs.
 if(!a.ride&&!b.ride){
  if(a.room!==b.room){
   if(b.room==null)cue('exit','Outside')
   else cue('enter',b.name||'Inside')
  }else if(b.room==null){
   if(b.solo&&a.seq!==b.seq&&Math.hypot(a.x-b.x,a.z-b.z)>.05)cue('doorVisit','Arrived',.72)
  }else if(a.floor!==b.floor)cue('floor','L'+(b.floor+1)+(b.floorName?' · '+b.floorName:''))
  else if(!a.via&&b.via)cue(b.via,b.via==='stairs'?'Stairs':'Lift',.68)
  else if(!a.visit&&b.visit)cue('useStart',b.visit,.7)
  else if(a.visit&&!b.visit&&b.counts){
   // Leaving the spot clears the visit too. Require its exact completion counter.
   if((JSON.parse(b.counts)[a.effect]||0)>(JSON.parse(a.counts)[a.effect]||0))
    cue('useComplete',a.result)
  }else if(!a.route&&b.route)cue('indoorRoute','',.52)
 }

 const r=b.receipt,k=a.receipt
 if(!r||k&&r.action===k.action&&r.plot===k.plot&&r.amount===k.amount&&r.copies<=k.copies&&r.held===k.held)return
 const amount=r.amount?' · '+r.amount+' cr':''
 const message=r.action.startsWith('Ordered ')?'Stock +4':r.action+amount
 cue(r.kind,message)
}
