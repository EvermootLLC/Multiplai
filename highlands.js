// A 2 m survey shared by simulation, rendering and the overhead map.
// Each town owns its grading. The original unbuilt landscape is immutable.
export const spacing=2,cols=133,rows=121
const mix=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const bell=v=>Math.exp(-v*v)
function relief(x,z){
 // A sheltered building meadow, long north ridge, wooded western spurs,
 // sunny eastern downs and a lower pass opening onto the south coast.
 const u=x+6*Math.sin(z*.067),v=z+4*Math.sin(x*.081)
 const main=10.2*bell((v+63-11*Math.sin(u*.042))/27)*(.72+.28*Math.cos(u*.065))
 const west=10.5*bell((u+86)/27)*bell((z+13)/68)+5*bell((u+53)/20)*bell((z-49)/30)
 const east=8.8*bell((u-77)/31)*bell((v-14)/48)+6.8*bell((x-86)/31)*bell((z+70)/27)
 const south=8.2*bell((v-76+.19*x)/27)*(.72+.28*Math.sin(x*.069))
 const folds=.57*Math.sin(.107*u+.057*z)+.51*Math.cos(.112*v-.036*x)+.23*Math.sin(.18*v+.08*u)
 const pass=1-.75*bell((u-22+.12*z)/18)*bell((v-66)/46)
 const shore=mix(Math.min(130-Math.abs(x),118-Math.abs(z))/23)
 const apron=Math.min(Math.hypot(Math.max(0,Math.abs(x)-32),Math.max(0,-z-12,z-20)),Math.max(0,Math.hypot(x,z+23)-8))
 return Math.max(0,(1.37+folds+main+west+east+south)*pass)*shore*mix(apron/27)
}
const stride=cols,grade=.255
let survey
function natural(){
 if(survey)return survey
 const a=survey=new Float32Array(rows*cols)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
  a[i+j*cols]=relief(i*spacing-132,j*spacing-120)
 // Limit the steepest slopes, then round over the transitions without
 // moving the coast, training lane, helipad or village work sites.
 for(let k=0;k<a.length;k++)a[k]=Math.min(a[k],(a[k-1]??0)+grade*spacing,(a[k-stride]??0)+grade*spacing)
 for(let k=a.length-1;k>=0;k--)a[k]=Math.min(a[k],(a[k+1]??0)+grade*spacing,(a[k+stride]??0)+grade*spacing)
 const copy=a.slice()
 for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
  const k=i+j*cols
  if(a[k]>0)a[k]=(4*copy[k]+copy[k-1]+copy[k+1]+copy[k-cols]+copy[k+cols])/8
 }
 return survey
}
function sample(a,x,z){
 const u=Math.min(cols-1,Math.max(0,(x+132)/spacing)),v=Math.min(rows-1,Math.max(0,(z+120)/spacing))
 const i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v))
 const s=u-i,t=v-j,k=i+j*cols,h=a[k]
 // Same NW to SE diagonal as the visible triangles.
 return h+Math.min(s,t)*(a[k+cols+1]-h)+(s>t?(s-t)*(a[k+1]-h):(t-s)*(a[k+cols]-h))
}
export const naturalHeight=(x,z)=>sample(natural(),x,z)
function gradeSites(boxes){
 const base=natural()
 if(!boxes.length)return base
 // Include eaves and door landings. Cut into the slope instead of adding
 // arbitrary walls or rejecting player-designed lots. Only lower terrain.
 const pads=boxes.map(({x,z,w,d})=>{
  const left=Math.floor((x-w/2-2)/spacing),right=Math.ceil((x+w/2+2)/spacing)
  const top=Math.floor((z-d/2-2)/spacing),bottom=Math.ceil((z+d/2+2)/spacing)
  let h=Infinity
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++)h=Math.min(h,naturalHeight(i*spacing,j*spacing))
  return {left,right,top,bottom,h}
 })
 // Relax adjoining pads together so a neighbour cannot carve a trench
 // through an existing floor. The result is independent of build order.
 const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))
 for(let k=0;k<pads.length;k++){
  let changed=false
  for(const a of pads)for(const b of pads)if(b.h<a.h){
   const level=b.h+gap(a,b)*spacing*grade
   if(level<a.h){a.h=level;changed=true}
  }
  if(!changed)break
 }
 const data=base.slice()
 const peak=Math.max(...base)
 for(const p of pads){
  const radius=Math.ceil((peak-p.h)/(spacing*grade))
  for(let j=Math.max(-60,p.top-radius);j<=Math.min(60,p.bottom+radius);j++){
   const dz=Math.max(0,p.top-j,j-p.bottom)
   for(let i=Math.max(-66,p.left-radius);i<=Math.min(66,p.right+radius);i++){
    const k=(j+60)*cols+i+66
    if(data[k]<=p.h)continue
    const dx=Math.max(0,p.left-i,i-p.right)
    data[k]=Math.min(data[k],p.h+Math.sqrt(dx*dx+dz*dz)*spacing*grade)
   }
  }
 }
 return data
}

export function landscape(){
 let boxes=[],a=natural()
 return {revision:0,get heights(){return a},at:(x,z)=>sample(a,x,z),
  update(sites=[]){
   let n=0,dirty=false
   for(const t of sites){
    const b=t.placement?.exterior
    if(!b)continue
    const old=boxes[n++]
    if(!old||old.x!==b.x||old.z!==b.z||old.w!==b.w||old.d!==b.d)dirty=true
   }
   if(!dirty&&n===boxes.length)return false
   boxes=sites.filter(t=>t.placement?.exterior).map(t=>({...t.placement.exterior}))
   a=gradeSites(boxes);this.revision++
   return true
  }
 }
}

// Existing saves predate the new survey. Also follow changed grades when a
// building is added or removed. Preserve the height of jumps above ground.
export function settleLand(field,s,legacy=false){
 const before=field.heights
 if(!field.update(s.sites)&&!legacy)return
 const delta=(x,z)=>field.at(x,z)-(legacy?0:sample(before,x,z))
 for(const o of [...s.players,...s.bots,...s.people||[],...s.cars,...s.props||[]]){
  if(!o||o.onFinch||o.onTransit||o.transit?.aboard)continue
  const rise=delta(o.x,o.z)
  if(rise&&Number.isFinite(o.y))o.y+=rise
  if(rise&&o.wheels)o.previous=null
  if(o.fall)for(const pt of [...o.fall.points,...o.fall.prev])pt[1]+=delta(pt[0],pt[2])
 }
 for(const t of s.sites||[])if(t.finch)t.finch.y+=delta(t.finch.x,t.finch.z)
 for(const h of [s.airTaxi,s.airTaxi?.wing,s.players[0]?.room?.flight]){
  if(h&&Number.isFinite(h.y))h.y=h.landed?h.y+delta(h.x,h.z):Math.max(h.y,field.at(h.x,h.z))
 }
}
