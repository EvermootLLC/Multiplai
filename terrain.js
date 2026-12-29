// Heights in metres. The greenbelt fits between the northern lots (ending
// at -41) and the plaza. Leave the road ends and every foundation at datum.
const smooth=t=>t*t*(3-2*t)
function ridge(x,z){
 const spread=smooth(Math.min(1,Math.max(0,(Math.abs(x)-29)/29)))
 const t=(z+37)/(25+14*spread)
 if(t<=0||t>=1)return 0
 const bend=x+.22*z+2*Math.sin(z*.21)
 const peak=1.35+.61*Math.cos(bend*.131)+.44*Math.sin(bend*.21)+.55*spread
 // Grade a clear apron around the existing plaza helicopter pad.
 const apron=smooth(Math.min(1,Math.max(0,(Math.hypot(x,z+23)-7)/10)))
 return Math.sin(Math.PI*t)**2*peak*(1+.86*spread)*apron
}
// Cache the surveyed lattice once. Both the wheel queries and the renderer
// use the same diagonal, including at the edges of the terraced district.
const rows=new Float32Array(265*40)
for(let j=0;j<40;j++)for(let i=0;i<265;i++)rows[j*265+i]=ridge(i-132,j-37)
export function elevation(x,z){
 if(z<=-37||z>=2)return 0
 const a=Math.min(264,Math.max(0,x+132)),b=z+37
 const i=Math.min(263,Math.floor(a)),j=Math.floor(b),k=i+265*j
 const u=a-i,v=b-j,h=rows[k]
 return h+Math.min(u,v)*(rows[k+266]-h)+(u>v?(u-v)*(rows[k+1]-h):(v-u)*(rows[k+265]-h))
}
// Client scenes have one world. A host can step several independent worlds
// in the same process, so scope the synchronous solver to each invocation.
let town=false
export function setTown(value){town=value}
export function landscapeField(){return town?.at?town:null}
export function terrain(x,z){return !town?0:town===true?elevation(x,z):town.at(x,z)}
export function scoped(lab,fn){
 return (...args)=>{
  const previous=town
  try{town=lab;return fn(...args)}finally{town=previous}
 }
}
