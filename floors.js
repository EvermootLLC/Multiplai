// Floor numbers on the wire are zero based. Coordinates stay local in Y in
// each cutaway scene. The same landings drive jobs, collision and rendering.
import {hospitalWing} from './architecture.js?v=town1'
import {walkPath,walkStep} from './bakehouse.js?v=squadflight1'
export const lobbyDepth=4.25
export const number=n=>'L'+(n+1)
export function floorNames(b,e){
 const {kind:k,h}=e
 if(b.id==='House/flats')return ['Lobby','Garden suites','Penthouse']
 if(k==='hospital')return ['Admissions','Diagnostics','Patient wards','Air rescue','Recovery']
 if(b.name==='Market stall')return ['Shop']
 const count=k==='office'||k==='lab'?Math.round((h-1.8)/3.1):k==='clinic'?Math.round((h-4.9)/3.4):
  k==='castle'?4:['college','civic','observatory','theater'].includes(k)||k==='house'&&h>=14?3:2
 const name={house:'Bedrooms',clinic:'Patient rooms',healer:'Herb loft',inn:'Guest rooms',church:'Choir gallery',college:'Reading room',school:'Classroom',civic:'Council chamber',office:'Offices',castle:'Guard hall',observatory:'Star charts',lab:'Research lab',mill:'Milling loft',theater:'Balcony',bakery:'Flour store',forge:'Tool store',market:'Stockroom',barn:'Hayloft',prison:'Guard office',fort:'Barracks',arena:'Grandstand'}[k]||'Workshop loft'
 return [k==='house'?'Living area':'Ground floor',name,k==='castle'?'Great hall':k==='observatory'?'Telescope deck':'Archives',k==='castle'?'Keep':'Meeting rooms','Executive suite'].slice(0,count)
}
import {terrain} from './terrain.js?v=high1'
export function roofPad(t,layout){
 const pad=hospitalPad(layout(t).exterior)
 if(t.placement)pad.y+=terrain(t.placement.x,t.placement.z)
 return t.placement?transform(t.placement,pad):pad
}
import {transform} from './subdivision.js?v=orders1'
export function hospitalPad(e){
 return {x:e.x-e.w/2+4.8,z:e.z-e.d/2+5.22,y:11.3}
}
const rect=(x,z,w,d)=>({x,z,w,d})
const horizontal=(x,z,w)=>rect(x,z,w,.12)
const vertical=(x,z,d)=>rect(x,z,.12,d)
function perimeter({x,z,w,d}){
 return [horizontal(x,z-d/2,w),horizontal(x,z+d/2,w),vertical(x-w/2,z,d),vertical(x+w/2,z,d)]
}
function seal(l){
 const blocks=[...l.segments,...l.props].map(o=>['ebs',o.x,o.z,o.w,o.d,o.type?1.3:3.2,l.scale])
 l.blocks=blocks
 l.interior={indoors:true,lab:true,blocks:[...blocks,...l.gates.map(o=>['ebs',o.x,o.z,o.w,o.d,3,l.scale])]}
 return l
}
function core(l){
 const {x,z}=l.door
 l.stairs={x:x-1.57,z:z+3.52}
 l.elevator={x:x+1.99,z:z+3.52}
 l.props.push({type:'stairs',...rect(x-2.09,z+1.56,2.04,2.78)},{type:'elevator',...rect(x+1.99,z+1.76,1.91,2.38)})
}
export function groundFloor(l){
 const {door:{x,z},bounds:o}=l
 if(l.inset){
  const lobby=rect(o.x,z+lobbyDepth/2,o.w,lobbyDepth)
  l.rooms.push(lobby)
  const [,back,left,right]=perimeter(lobby),a=x-o.x+o.w/2-1,b=o.w-a-2
  l.segments.push(left,right,horizontal(x-1-a/2,z,a),horizontal(x+1+b/2,z,b))
  // Some original plans are L-shaped. Close the entire lobby except the
  // opening into the original entrance, including any missing corners.
  const u=l.entry.x-o.x+o.w/2-.68,v=o.w-u-1.36
  l.segments.push(horizontal(l.entry.x-.68-u/2,back.z,u),horizontal(l.entry.x+.68+v/2,back.z,v))
  l.gates.push(horizontal(x,z,2))
  if(l.names.length>1)core(l)
  else for(const side of [-1,1]){
   l.props.push({type:'bench',...rect(o.x+side*(o.w/2-1.84),z+.89,2.2,.86)})
   l.props.push({type:'plot',...rect(o.x+side*(o.w/2-1.02),z+3.12,.91,.91)})
  }
 }
 return seal(l)
}
const upperCache=new WeakMap()
export function level(l,n=0){
 if(!n)return l
 if(!Number.isInteger(n)||!l.names[n]&&!(l.roof&&n===3))throw new RangeError('Invalid floor')
 if(!upperCache.has(l))upperCache.set(l,[])
 const floors=upperCache.get(l)
 return floors[n]??=l.roof?terrace(l):upper(l,n)
}
// Outdoor aircraft state keeps its saved index. No upper interior, staff
// rounds, stairs or lift are built on the roof of a custom hospital.
function terrace(l){
 const {b,door,exterior:e,names}=l,pad=hospitalPad(e)
 const w=e.w/2-4.3,d=9.65,board={x:pad.x+2,z:pad.z}
 const bounds=rect(e.x-e.w/2+w/2,door.z+d/2,w,d)
 const props=[{type:'aircraft',...rect(pad.x,pad.z,1.94,4.4)}]
 return seal({b,door,exterior:e,names,n:3,terrace:true,scale:1,rooms:[bounds],bounds,
  segments:perimeter(bounds),gates:[],props,uses:[],pad,board})
}
function upper(l,n){
 const {b,door,exterior:e,names}=l
 const hospital=e.kind==='hospital',ward=hospital&&n>=3,deck=hospital&&n===3,keep=e.kind==='castle'&&n>=2
 const wing=hospitalWing(e.w,e.d)
 const bounds=ward?rect(e.x,door.z+wing.center,wing.w,wing.d):
  keep?rect(e.x,door.z+e.d*.53,e.w*.43,e.d*.46):rect(e.x,e.z,e.w,e.d)
 const {x,z,w,d}=bounds,front=z-d/2,back=z+d/2
 const u={b,door,exterior:e,names,n,scale:1,rooms:[bounds],bounds,segments:perimeter(bounds),gates:[],props:[],uses:[]}
 const {rooms,segments,props,uses}=u
 if(ward||keep){
  // The upper ward / keep is set back. Connect its central tower through a
  // real opening. The west wing has an accessible terrace only on L4.
  const half=Math.min(3.75,w/2-.35),span=w/2-half
  segments.splice(0,1,horizontal(x-half-span/2,front,span),horizontal(x+half+span/2,front,span))
  const tower=rect(x,door.z+(front-door.z)/2,8.6,front-door.z)
  rooms.push(tower)
  const [face,,left,right]=perimeter(tower)
  segments.push(face,right)
  if(deck){
   // L4 includes the complete lower west roof, bounded by a guard rail.
   const apron=rect(x-e.w/4-2.15,tower.z,e.w/2-4.3,tower.d)
   const [a,c,f]=perimeter(apron)
   rooms.push(apron);segments.push(a,c,f)
   u.pad=hospitalPad(e)
   u.board={x:u.pad.x+2,z:u.pad.z}
   props.push({type:'aircraft',...rect(u.pad.x,u.pad.z,1.94,4.4)})
  }else segments.push(left)
  u.bounds=rect(x,door.z+(back-door.z)/2,deck?e.w:Math.max(w,8.6),back-door.z)
 }
 core(u)
 const base=ward||keep?front:door.z+lobbyDepth
 const depth=back-base
 const beds=hospital&&n!==1&&n!==3||['house','inn','clinic','fort'].includes(e.kind)
 const reading=['school','college','office','lab','observatory','civic','castle'].includes(e.kind)||n>=2&&!hospital
 const style=beds?'bed':hospital?(n===1?'imaging':'rescue'):reading?'desk':'crate'
 const [action,result,effect]=beds?['Rest in bed','Rested in '+names[n],'rests']:hospital?
   n===3?['Check rescue kit','Rescue kit checked','kit checks']:['Review scans','Reviewed the scans','scans']:
   reading?['Study records','Reviewed the records','studies']:['Check supplies','Supplies checked','inspections']
 const count=w>=16?4:2
 for(let i=0;i<count;i++){
  const pos=x+w*((i+.5)/count-.5),sep=w/count
  const type=i%2&&style==='crate'?'shelf':style
  props.push({type,...rect(pos,back-1.16,Math.min(2.24,sep*.59),1.2)})
  uses.push({x:pos,z:back-2.25,action,worker:null,result,effect})
  if(i&&depth>=6)segments.push(vertical(pos-sep/2,back-depth*.26,depth*.52))
  if(depth>9&&sep>4){
   // Leave the middle of each bay open between the door and work surface.
   const side=sep*.5-.8
   props.push({type:hospital?'monitor':'shelf',...rect(pos+side,back-2.36,1,1.55)})
   props.push({type:beds?'wardrobe':'bench',...rect(pos-side,back-depth*.37,1.05,1.69)})
   if(depth>14){
    props.push({type:hospital?'bench':'shelf',...rect(pos+side,base+depth*.34,1.05,2.21)})
    props.push({type:'plot',...rect(pos-side,base+depth*.34,.9,.91)})
   }
  }
  if(depth>7){
   props.push({type:hospital?'basin':reading?'shelf':'bench',...rect(pos,base+.93,Math.min(2,sep*.6),.84)})
   uses.push({x:pos,z:base+1.97,worker:null,action:hospital?'Wash hands':'Inspect equipment',result:hospital?'Washed hands':'Checked the equipment',effect:hospital?'refreshments':'inspections'})
   // Leave the main passage and the route from the tower clear.
   if(Math.abs(pos-door.x)<1.9){props.pop();uses.pop()}
  }
 }
 return seal(u)
}
export function routeFloor(l,q,to,via){
 const from=q.floor||0,here=level(l,from)
 if(!Number.isInteger(to)||!l.names[to]||from===to||!['stairs','elevator'].includes(via))return false
 const at=here[via],path=walkPath(here.interior,q,at)
 if(!path)return false
 q.route=[...path,at];q.trip={to,via}
 q.vx=q.vz=0
 return true
}
const ease=t=>t*t*(3-2*t)
export function transit(l,q){
 const m=q.trip
 if(!m)return false
 const here=level(l,q.floor||0)
 if(q.route?.length){
  if(!walkStep(here.interior,q,1/60)){delete q.trip;q.walking=false}
  return true
 }
 const stairs=m.via==='stairs',delta=m.to-(q.floor||0),up=delta>0
 m.duration=stairs?174:96+42*Math.abs(delta)
 m.tick=(m.tick||0)+1
 const t=m.tick/m.duration
 const a=here[m.via]
 q.walking=stairs
 if(stairs){
  const k=(up?t:1-t)*4
  const cross=Math.max(0,Math.min(1,(k-1.7)/.6))
  q.x=a.x-cross*1.04*(1-Math.max(0,(k-3.7)/.3))
  q.z=a.z-Math.min(1,k/1.7,(4-k)/1.7)*3
  q.a=k<1.7?0:k>2.3?Math.PI:-Math.PI/2
  if(!up)q.a+=Math.PI
  q.y=3.4*(Math.min(1,k/1.7)+Math.max(0,(k-2.3)/1.7))*.5
 }else{
  const front=Math.min(1,t*6,(1-t)*6)
  q.z=a.z-1.7*front;q.walking=front<1
  q.a=t<.5?0:Math.PI
  q.y=t>=5/6?0:3.4*delta*ease(Math.max(0,Math.min(1,(t-.2)/.6)))
 }
 if(m.tick>=m.duration){
  q.floor=stairs?(q.floor||0)+Math.sign(delta):m.to
  Object.assign(q,level(l,q.floor)[m.via],{y:0,walking:false,a:Math.PI})
  delete q.route
  if(q.floor===m.to)delete q.trip
  else m.tick=0
 }
 return true
}
