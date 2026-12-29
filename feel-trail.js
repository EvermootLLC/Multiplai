import {terrain} from './terrain.js?v=high1'
import {surfaces} from './city.js?v=orders1'

// These cues use EverFeel's particle adapter. Every point is a world contact
// from the local player's snapshots, never a click or speculative input.
export const trailRecipes={
 walkPin:['Destination accepted',330,42],
 walkArrive:['Reached destination',395,40],
 stride:['Boot contact',210,26]
}
export function surfaceAt(city,x,z){
 const fields=surfaces(city)
 if(fields){
  const k=fields.index(x,z)
  if(fields.road[k])return 'road'
  if(fields.walk[k])return 'stone'
 }
 if(Math.min(132-Math.abs(x),120-Math.abs(z))<5)return 'sand'
 return terrain(x,z)>6?'ridge':'grass'
}
export function trailCues(s,p,a,b,now,gap,emit){
 if(!s.freeLand||!b.activities.foot||!a.activities.foot||p.onTransit||p.onFinch)return
 const pin=p.walkTarget,old=a.pin
 if(pin){
  if(!old||old.x!==pin.x||old.z!==pin.z)
   emit('walkPin',{...pin,y:terrain(pin.x,pin.z),strength:1})
 }else if(old&&Math.hypot(b.x-old.x,b.z-old.z)<.12){
  emit('walkArrive',{x:old.x,y:terrain(old.x,old.z),z:old.z,strength:1})
  return
 }
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
 if(!p.walking||d<.001||gap>650){
  if(p.walking&&gap<=650)b.stride=a.stride
  return
 }
 // Accumulate distance rather than frames. No catch-up burst on a slow device.
 const stride=b.stride={metres:(a.stride?.metres||0)+d,side:a.stride?.side||1,time:a.stride?.time??-Infinity}
 const length=b.activities.run?2:1.6
 if(stride.metres<length||now-stride.time<230)return
 stride.time=now;stride.metres%=length
 const x=b.x-(dx*.21+dz*stride.side*.16)/d,z=b.z-(dz*.21-dx*stride.side*.16)/d
 stride.side*=-1
 emit('stride',{x,z,y:terrain(x,z),dx:dx/d,dz:dz/d,material:surfaceAt(s.city,x,z),strength:b.activities.run?1:.74})
}
