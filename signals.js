// A shared simulation tick drives the lights, vehicle controllers and renderers.
// Stagger neighboring signals by the travel time between intersections.
export const roads=[-115,-75,6,45,85]
export const crossings=roads.flatMap(z=>[-88,-44,0,44,88].map(x=>({x,z})))
// Side streets request green on approach. With traffic both ways the
// maximum green bounds the wait. Keep the plaza on the coordinated cycle.
export function manageSignals(s){
 const lights=s.lights??=crossings.map(()=>({axis:true,since:0}))
 if(s.streetTick%6)return
 for(const [i,{x,z}] of crossings.entries()){
  if(z===6)continue
  const light=lights[i],elapsed=s.streetTick-light.since
  if(light.change){
   if(s.streetTick-light.change>=96){
    light.axis=!light.axis;light.since=s.streetTick;delete light.change
   }
   continue
  }
  if(elapsed<150)continue
  let moving=false,waiting=false
  for(const c of s.cars){
   if(c.driver===-1||Math.abs(c.x-x)>28||Math.abs(c.z-z)>28)continue
   const a=Math.sin(c.a),b=-Math.cos(c.a),h=Math.abs(a)>Math.abs(b)
   const gap=(h?x-c.x:z-c.z)*Math.sign(h?a:b)*(c.v<0||c.v===0&&c.signalReverse?-1:1)
   if(gap<4||Math.abs(h?c.z-z:c.x-x)>3.6)continue
   if(h===light.axis)moving=true
   else waiting=true
  }
  if(waiting&&(!moving||elapsed>=330))light.change=s.streetTick
 }
}
export function aspect(tick,x,z,horizontal,lights){
 if(lights&&z!==6){
  const l=lights[roads.indexOf(z)*5+x/44+2]
  if(l)return l.axis!==horizontal?0:!l.change?2:tick-l.change<54?1:0
 }
 const t=(tick+3880-6*x+z*2)%900
 if(horizontal)return t<558?2:t<630?1:0
 return t>=672&&t<798?2:t>=798&&t<858?1:0
}
export function signalBrake(s,c,reverse=false){
 if(s.freeLand)return false
 if(!s.lab||s.streetTick==null)return false
 c.signalReverse=!!reverse
 const dx=Math.sin(c.a),dz=-Math.cos(c.a),horizontal=Math.abs(dx)>Math.abs(dz)
 const sign=Math.sign(horizontal?dx:dz)*(reverse?-1:1)
 const x=44*Math.round(c.x/44)
 if(Math.abs(x)>88||Math.abs(c.x-x)>(horizontal?21:3.6))return false
 for(const z of roads){
  if(Math.abs(c.z-z)>(horizontal?3.6:21))continue
  const gap=sign*(horizontal?x-c.x:z-c.z)
  // Once past the stop line clear the junction, even on a phase change.
  if(gap<5.2||gap>7+c.v*c.v/18)continue
  const lamp=aspect(s.streetTick,x,z,horizontal,s.lights)
  if(lamp===0||lamp===1&&gap>5.3+c.v*c.v/30)return true
  // Don't enter on green if the outgoing lane has no space for another car.
  for(const o of s.cars){
   if(o===c||o.driver===-1||o.airborne||Math.abs(o.v)>1.2)continue
   const along=sign*(horizontal?o.x-x:o.z-z)
   if(along<=0||along>=8.5||Math.abs(horizontal?o.z-c.z:o.x-c.x)>=2.9)continue
   // Two opposing queues can both be outside the box. A vehicle waiting
   // at the far stop line is not a downstream queue in our lane.
   const forward=(horizontal?Math.sin(o.a):-Math.cos(o.a))*(o.signalReverse?-1:1)
   if(along<5.2||sign*forward>.5)return true
  }
 }
 return false
}
