// The first stop keeps the original GPS save format. Remaining stops are
// plain destinations, never references to drivers, passengers or aircraft.
export const maxStops=8
export function holdStop(p,bot,air){
 p.gps.hold={bot,air}
 p.gps.path=[]
 p.notice=progress(p.gps)+' · Waiting for you'
}
export const stopCount=pin=>pin?1+(pin.done||0)+(pin.next?.length||0):0
export function progress(pin){
 const total=stopCount(pin)
 return total>1?'Stop '+((pin.done||0)+1)+'/'+total:''
}
export function advanceStop(p){
 const pin=p.gps
 if(!pin?.next?.length)return false
 const [next,...rest]=pin.next
 p.gps={...next,done:(pin.done||0)+1,next:rest,refresh:0,away:true}
 return true
}
export function aimCar(job,pin){
 job.gps=true
 job.bay={x:pin.x,z:pin.z,label:pin.label}
 job.path=null
 job.elapsed=job.still=job.blocked=job.turn=job.pause=0
 job.reverse=false
}

// Match a complete request only. Other AMP clauses retain their own
// confirmations, cancellation and ambiguity handling.
export function routeOrder(line){
 const verb=line
  .replace(/^(?:grab|get|take|use) (?:a |the |your )?(?:car|vehicle|helicopter|chopper|heli) (?:and |then )/,'')
  .replace(/^(?:come )?(?:pick (?:me|us|my squad) up|pick up (?:my squad|my team)|come get (?:us|me)) (?:and |then )/,'')
  .match(/^(drive|fly|take|bring|follow|run|start|airlift) (.+)$/)
 if(!verb)return
 const target=verb[2]
  .replace(/^(?:me and (?:my |the )?(?:squad|team|crew|group)|(?:my |the |our )?(?:whole |entire )?(?:squad|team|crew|group)(?: and me)?|me|us|everyone) /,'')
  .replace(/^(?:through|along|on|to|around|via|down) /,'')
  .replace(/^(?:each of |all of |all |every |each )?(?:my |our |the |this |these |your )?(?:gps |map |multi stop |planned |saved |entire )?/,'')
  .replace(/ (?:in order|one by one|in sequence)$/,'')
 if(!/^(?:route|itinerary|stops?|way ?points?|pins?|destinations?)$/.test(target))return
 return ['fly','airlift'].includes(verb[1])?'air':'road'
}
