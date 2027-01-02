import * as T from './three.module.min.js'
import {frontline} from './battle-view.js?v=ops12'
import {hueyView} from './huey-view.js?v=ops12'

// Static scenery is grouped by geometry. The same site descriptors supply the
// simulation's cover, climbable surfaces, camera obstacles and render poses.
export function environment(m,scene){
 const sandbox=!!m.sandbox,wide=!!m.ops,edge=wide?76:26,tile=wide?6:3
 const jungle=m.id==='vietnam',west=m.id==='western',space=m.id==='marine'
 let seed=13420
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const pi=Math.PI
 const sky=space?0x100f32:west?0xf18a59:0x609caa,haze=space?0x896fbd:west?0xffd790:0xf1eac3
 if(!sandbox){
 scene.fog=new T.FogExp2(haze,wide?(space?.006:west?.009:.016):space?.011:west?.016:.029)
 scene.background=new T.Color(sky)
 }
 const sphere=new T.Mesh(new T.SphereGeometry(sandbox?249:160,36,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{brightness:{value:1},top:{value:new T.Color(sky)},bottom:{value:new T.Color(haze)},night:{value:space}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float brightness;uniform vec3 top,bottom;uniform bool night;varying vec3 v;
   void main(){vec3 d=normalize(v);vec3 c=mix(bottom,top,smoothstep(-.03,night?.32:.54,d.y));float f=distance(d,normalize(vec3(-.35,.23,-1.)));
   if(!night)c+=vec3(1.,.83,.51)*(1.-smoothstep(.065,.07,f)+.32*exp(-f*4.));
   gl_FragColor=vec4(c*brightness,1.);
   #include <colorspace_fragment>
   }`
 }))
 sphere.renderOrder=-10;scene.add(sphere)
 if(!sandbox){
 const sun=new T.DirectionalLight(space?0xa7e6ff:west?0xffbe85:0xffe3ae,space?2.05:2.4)
 sun.position.set(-24,35,-18);scene.add(sun)
 scene.add(new T.HemisphereLight(space?0xded8ff:0xfff4dc,space?0xa789ee:west?0xffcf96:0x9bb6ae,space?1.45:1.68))
 }
 const batches=new Map(),base=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,10),
  leaf=new T.OctahedronGeometry(.5),rock=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,9)
 const shape=new T.Object3D(),flat=new T.MeshLambertMaterial({flatShading:true}),glow=new T.MeshBasicMaterial()
 function stamp(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false){
  const k=g.id*2+Number(lit)
  if(!batches.has(k))batches.set(k,{g,lit,rows:[]})
  shape.position.set(x,y,z);shape.scale.set(w,h,d);shape.rotation.set(rx,ry,rz,'YXZ');shape.updateMatrix()
  batches.get(k).rows.push([shape.matrix.clone(),new T.Color(c)])
 }
 const box=(...args)=>stamp(base,...args)
 const beam=(...args)=>stamp(base,...args,0,0,0,true)
 const cyl=(c,x,y,z,w,h,d=w,...a)=>stamp(cylinder,c,x,y,z,w,h,d,...a)
 const ink=0x172539,trim=0xffe9ad,wood=0x77452d,brass=0xf2a343,teal=0x59f4ff
 function sign(text,x,y,z,side){
  const c=document.createElement('canvas');c.width=512;c.height=112
  const g=c.getContext('2d')
  g.fillStyle='#40261f';g.fillRect(0,0,512,112)
  g.strokeStyle='#ffc789';g.lineWidth=4;g.strokeRect(6,6,500,100)
  g.textAlign='center';g.font='900 70px Georgia';g.fillStyle='#ffe3a7';g.fillText(text,256,79,476)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const s=new T.Mesh(new T.PlaneGeometry(5.8,1.27),new T.MeshBasicMaterial({map:tex}))
  s.rotation.y=-side*pi/2;s.position.set(x,y,z);scene.add(s)
 }
 function palm(x,z,h){
  cyl(0x694b32,x,h*.49,z,.58,h)
  for(let i=1;i<5;i++)cyl(0x88613b,x,h*i/5,z,.61,.125)
  for(let j=0;j<11;j++){
   const a=j*2.39,r=1.35+rnd()*.5
   stamp(leaf,pick([0x225244,0x327257,0x348154,0x639444,0x468840]),x+Math.sin(a)*r,h-rnd()*.9,z+Math.cos(a)*r,1.6,.75,4.45,.02+rnd()*.54,a)
  }
 }
 function brush(x,z,h){
  for(let j=0;j<7;j++){
   const a=j*2.38
   stamp(leaf,pick([0x2a6645,0x5e953d,0x83aa45,0x2f7955]),x+.32*h*Math.sin(a),h*.39,z+.32*h*Math.cos(a),h*.49,h*1.38,h*.28,.4+rnd()*.9,a)
  }
 }
 function cactus(x,z,h){
  const c=pick([0x547556,0x527d65,0x658a4b])
  cyl(c,x,h*.5,z,.36,h);stamp(rock,c,x,h,z,.38,.36,.38)
  for(const n of [-1,1]){
   const y=h*(n>0?.5:.35)
   box(c,x+n*.31,y,z,.62,.26,.24)
   cyl(c,x+n*.55,y+h*.14,z,.27,h*.34)
  }
 }
 function ring(x,z,r,color,width=.13,height=.032){
  const g=new T.Mesh(new T.RingGeometry(r-width,r,64),new T.MeshBasicMaterial({color,transparent:true,opacity:.82,side:T.DoubleSide}))
  g.rotation.x=-pi/2;g.position.set(x,height,z);scene.add(g);return g
 }
 if(!sandbox){
 const ground=space?0x354058:west?0xd59051:0x73914d
 box(ground,0,-.26,0,200,.5,200)
 if(space){
  for(let i=wide?-13:-8;i<=(wide?13:8);i++)for(let j=wide?-13:-9;j<=(wide?13:9);j++){
   box(pick([0x4f5d74,0x566279,0x4e5c74,0x546782]),i*tile,-.05,j*tile,tile-.06,.1,tile-.06)
   if(i%2===0&&j%2===0)beam(0x75b7ca,i*tile-1.24,.01,j*tile-1.25,.24,.018,.09)
  }
  for(const n of [-1,1])for(let z=2-edge;z<=edge-2;z+=3){
   beam(0x87cdde,n*3,.014,z,.07,.014,2.45)
   box(ink,n*11,.018,z,.75,.06,2.8)
   beam(teal,n*11,.052,z,.15,.015,1.3)
  }
  for(let j=0;j<270;j++){
   const a=rnd()*pi*2,y=rnd()*77+8,r=.04+rnd()*.21
   stamp(rock,0xcdfaff,Math.cos(a)*85,y,Math.sin(a)*85,r,r,r,0,0,0,true)
  }
  const planet=new T.Mesh(new T.SphereGeometry(13,32,22),new T.MeshLambertMaterial({color:0xa994fd,fog:false}))
  planet.position.set(-19,14,wide?-122:-68);scene.add(planet)
  for(const [r,w] of [[22,2.7],[23.2,.38],[18.6,.52]]){
   const band=ring(-19,wide?-122:-68,r,0xf4dfff,w,14)
   band.rotation.set(1.3,-.38,.25);band.material.fog=false
  }
  ring(0,0,7,teal,.16);ring(0,0,6.67,0x96c6d9,.04)
 }else{
  const trail=west?0xe6a461:0xb09958
  for(let i=-edge-3;i<=edge+5;i+=2){
   const bend=west?0:Math.sin(i*.19)
   stamp(cylinder,trail,bend,-.027,i,west?14+rnd()*2:5+rnd()*1.7,.06,5)
   if(west){
    for(const a of [-3,-1.6,1.5,2.8])box(0xc48849,a,.008,i,.13,.009,1.94)
   }
   if(jungle&&i<9&&i> -16)stamp(cylinder,trail,(i+15)*.61,-.022,i,4.4,.05,5)
  }
  for(let i=0;i<1450;i++){
   const x=rnd()*edge*2-edge,z=rnd()*edge*2-edge,d=.05+rnd()*.4
   const path=Math.abs(x)<(west?7:3)
   const shade=west?pick([0xb97642,0xf5be72,0xd89354]):path?pick([0x997946,0xc7b370]):pick([0x4c793d,0x94a445,0x768e37])
   stamp(rock,shade,x,.009,z,d*1.4,.018+rnd()*.037,d,0,rnd()*pi)
   if(!path&&i%3===0)stamp(leaf,shade,x,.09,z,d*.64,.18+d,d*.69,.3,rnd()*pi)
  }
 }
 if(wide){
  // Connect both assault lanes with painted deck strips or worn tracks.
  const nodes=[{x:0,z:68},...m.ops.sites,...m.ops.tasks]
  const legs=[0,1,2,4,5,...m.ops.tasks.map((_,i)=>7+i),6]
  for(const [i,j] of [...legs.slice(1).map((n,k)=>[legs[k],n]),[1,3],[3,4]]){
   const a=nodes[i],b=nodes[j],r=Math.hypot(a.x-b.x,a.z-b.z)
   for(let k=0;k<r;k+=space?3:1.6){
    const x=a.x+(b.x-a.x)*k/r,z=a.z+(b.z-a.z)*k/r
    if(space)beam(0x64bbd6,x,.025,z,.43,.018,.43)
    else stamp(cylinder,west?0xe6a461:0xb09958,x,-.022,z,4.3,.06,4.3)
   }
  }
  if(jungle){
   box(0x538997,0,.014,44,149,.014,5)
   box(wood,0,.034,44,6,.016,5.6)
  }
 }
 // Playable edges carry matching perimeter rails or banks, with layered
 // scenery beyond them. Keep obstacles away from spawn and task markers.
 for(const side of [-1,1]){
  for(let j=1-edge;j<=edge-1;j+=wide?5:2.5){
   for(const [x,z] of [[(edge-.2)*side,j],[j,(wide?75.8:26.8)*side]]){
    if(jungle){brush(x,z,2.3);if(rnd()>.55)palm(x,z,6+rnd()*6)}
    else if(west){
     box(wood,x,.8,z,.21,1.6,.21)
     if(rnd()<.18)cactus(x+1,z+1,2+rnd()*2)
    }else{box(ink,x,1,z,.32,2,.32);beam(teal,x,1.88,z,.37,.16,.37)}
   }
  }
  if(!jungle)for(const y of [.53,1.18]){
   box(west?wood:0xa5c7db,(edge-.2)*side,y,0,.17,.17,wide?152:54)
   box(west?wood:0xa5c7db,0,y,(wide?75.8:26.8)*side,edge*2,.17,.17)
  }
 }
 for(let i=0;i<88;i++){
  const a=i*2.4,r=(wide?123:39)+rnd()*42,x=r*Math.sin(a),z=r*Math.cos(a),h=5+rnd()*21
  if(jungle){
   stamp(cone,pick([0x385f50,0x718647,0x436f58]),x,h*.4,z,23,h*1.3,27)
   for(let j=0;j<3;j++)stamp(rock,0x2b654c,x+rnd()*8,h*.28,z,12,9,11)
  }else if(west){
   const c=pick([0xb55938,0xad4c35,0xc77643])
   cyl(c,x,h*.29,z,18,h*.62,16)
   cyl(0xe69155,x,h*.61,z,13,h*.07,11)
   cyl(c,x,h*.78,z,12,h*.31,10)
   cyl(0xf49b5a,x,h*.95,z,12.4,.6,10.5)
  }else{
   stamp(rock,pick([0x36334d,0x494666,0x66547e]),x,0,z,20,h*.68,17,0,a)
  }
 }
 if(jungle)for(let j=0;j<115;j++){
  const x=(j%2?1:-1)*(edge-10+rnd()*9),z=rnd()*edge*2-edge
  if(Math.hypot(x-16,z-8)>7){
   if(j%4===0)palm(x,z,6+rnd()*4)
   brush(x,z,.65+rnd()*1.4)
  }
 }
 if(west)for(let i=0;i<22;i++)cactus((i%2?1:-1)*(edge-7+rnd()*5),rnd()*edge*2-edge,1.6+rnd()*1.6)
 }
 const shadowGeo=new T.CircleGeometry(1,20)
 const shadowMat=new T.MeshBasicMaterial({color:0x081025,transparent:true,opacity:.23,depthWrite:false})
 function shade(x,z,w,d){
  const g=new T.Mesh(shadowGeo,shadowMat)
  g.rotation.x=-pi/2;g.position.set(x,.066,z);g.scale.set(w,d,1);scene.add(g);return g
 }
 const chopper=jungle&&!sandbox?hueyView(scene):null
 const heli={x:wide?50:17,z:wide?-45:8,y:0,yaw:0,turn:0,landed:true,passengers:[],huey:{yaw:0,pitch:0,rings:[],heat:0}}
 for(const {type,x,z,w,d,h,detail} of m.props){
  if(!wide||type!=="palm")shade(x+.18,z+.15,w*.77,d*.77)
  if(type==='huey'){
   ring(x,z,4.65,trim,.2)
   for(const i of [-1,1])box(trim,x+i*1.4,.02,z,.38,.02,4)
   box(trim,x,.02,z,3,.02,.4)
  }else if(type==='palm'){
   palm(x,z,h);brush(x,z,.86)
  }else if(type==='hut'||type==='tent'){
   const tent=type==='tent',e=h-1.14,c=tent?0x485d34:0x965d32
   box(c,x,e/2,z,w,e,d)
   for(const n of [-1,1]){
    box(tent?0x667540:0xc28f44,x,e+.57,z+n*d*.277,w+.8,.25,d*.62,n*.36)
    for(const j of [-1,1])box(wood,x+n*(w/2-.15),e*.5,z+j*d*.5,.26,e,.26)
    box(ink,x+n*w*.32,e*.58,z+d*.5,.95,.87,.06)
    box(wood,x+n*w*.32,e*.58,z+d*.5+.04,.07,.87,.08)
   }
   box(0x312c22,x,1,z+d*.5,1.55,2,.12)
   for(let y=.3;y<e;y+=.41)box(wood,x,y,z,w+.04,.054,d+.055)
  }else if(type==='radio'){
   box(0x424d36,x,.86,z,w,1.72,d);cyl(ink,x,2,z,.08,4)
   beam(0xff6033,x,4,z,.13,.13,.13)
   for(let i=0;i<4;i++)box(trim,x,3.3+i*.12,z,1,.036,.036)
  }else if(type==='bag'){
   for(let j=0;j<3;j++)for(let i=0;i<4;i++)stamp(rock,pick([0x817144,0xb3995b,0x938053]),x+i-1.5+(j%2)*.2,.18+j*.33,z,1.35,.56,1.16)
  }else if(type==='crate'){
   box(space?0x8194b4:jungle?0x637045:0xca8144,x,h/2,z,w,h,d)
   for(const n of [-1,1]){
    box(space?ink:wood,x+n*w*.38,h*.5,z,.13,h+.06,d+.08)
    box(space?ink:wood,x,h*(.5+n*.42),z,w+.06,.1,d+.06)
   }
   if(space)beam(brass,x,h*.5,z,w*.34,.19,d+.04)
  }else if(type==='front'){
   const {side:n,label,index}=detail,a=x-n*w*.5,c=[0xbe6142,0x659392,0xd59447,0x974534][(index+(n>0?2:0))%4]
   box(c,x,h*.46,z,w,h*.92,d)
   box(c,a,h*.56,z,.26,h*1.12,d)
   for(let i=0;i<3;i++)box(trim,a,h*1.12+i*.21,z,.46,.19,d-i*2)
   for(let i=0;i<h;i+=.41)box(wood,a,i,z,.28,.034,d)
   sign(label,a-n*.22,h-.15,z,n)
   box(wood,a-n*.64,2.87,z,2.1,.17,d)
   box(trim,a-n*1.66,2.89,z,.14,.22,d)
   box(ink,a,1.2,z,.37,2.4,1.8)
   for(const j of [-1,1]){
    box(wood,a-n*.27,1.26,z+j*.4,.16,1.14,.77)
    for(const off of [1.25,d/2-.36])box(trim,a-n*1.29,1.41,z+j*off,.15,2.85,.15)
    for(const y of h>6?[1.49,4.2]:[1.49]){
     box(trim,a,y,z+j*(d<8?2.36:2.7),.44,1.52,1.95)
     box(0x314957,a,y,z+j*(d<8?2.36:2.7),.49,1.32,1.75)
     box(trim,a,y,z+j*(d<8?2.36:2.7),.52,1.4,.09)
     box(trim,a,y,z+j*(d<8?2.36:2.7),.52,.09,1.86)
    }
   }
  }else if(type==='wagon'){
   box(0xad6838,x,1,z,w,.25,d)
   for(const n of [-1,1]){
    box(wood,x+n*(w/2-.14),1.35,z,.18,.5,d)
    for(const j of [-1,1]){
     cyl(0x412825,x+n*w*.5,.61,z+j*1.21,1.25,.19,1.25,0,0,pi/2)
     cyl(brass,x+n*w*.5,.61,z+j*1.21,.33,.26,.33,0,0,pi/2)
    }
   }
  }else if(type==='tower'&&west){
   for(const n of [-1,1])for(const j of [-1,1])box(wood,x+n*1.28,2.7,z+j*1.28,.28,5.4,.28)
   cyl(0x98522d,x,6,z,3.6,3.4)
   for(const y of [4.6,6,7.4])cyl(ink,x,y,z,3.68,.17)
   stamp(cone,0x455353,x,8.1,z,4.4,1.1,4.4)
   if(sandbox)sign('DRY CREEK',x,6,z+1.87,0)
  }else if(type==='relay'||type==='tower'){
   const relay=type==='relay',c=relay?teal:0xf67883
   cyl(ink,x,h*.5,z,w*.65,h)
   for(let i=0;i<4;i++)cyl(0x91a5c2,x,h*(i*.28+.06),z,w,.65)
   for(const n of [-1,1])beam(c,x+n*w*.29,h*.52,z,.14,h*.96,w*.48)
   cyl(ink,x,h,z,w*1.25,.56)
   beam(c,x,h+.4,z,.41,.7,.41)
   if(relay){
    beam(teal,x,17,z,.085,22,.085)
    ring(x,z,1.85,teal)
    for(let i=1;i<=3;i++)ring(x,z,1+i*.4,teal,.12,h+i*.7)
   }
  }else if(type==='hangar'){
   const n=detail.side,a=x-n*w/2
   box(0x536184,x,h/2,z,w,h,d)
   box(ink,a,2.53,z,.12,5,6.5)
   for(const j of [-1,1]){
    box(0x9ab7c9,a,3,z+j*3.8,.9,6.3,1)
    beam(teal,a-n*.48,3,z+j*3.8,.1,4.95,.21)
   }
   box(ink,x,h,z,w+.5,.75,d+.25)
   beam(0xb1dbff,x,h,z,w+.6,.17,d+.35)
   for(let i=0;i<5;i++)box(0x394669,a,1+i*.7,z,.24,.41,6)
  }
 }
 if(west&&!sandbox){
  for(const n of [-1,1])box(ink,21+n,.1,0,.14,.17,wide?152:60)
  for(let i=-edge-1;i<edge+2;i++)box(wood,21,.05,i,3,.13,.3)
  if(!m.battle){
  box(0x933727,21,.92,13,3.2,.55,10)
  cyl(ink,21,2.25,11.6,2.5,7,2.5,pi/2)
  box(0x3b6056,21,2.96,16,3.35,3.56,3.52)
  box(ink,21,4.91,16,4,.37,4.33)
  cyl(ink,21,4,9,.86,2.25)
  cyl(brass,21,5,9,1.3,.31)
  for(let i=0;i<6;i++)stamp(rock,0xd2bb9f,21,6+i,9+i*.66,1+i*.52,1.8,1+i*.55)
  }
 }
 for(const {g,lit,rows} of batches.values()){
  const mesh=new T.InstancedMesh(g,lit?glow:flat,rows.length)
  rows.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,c)})
  scene.add(mesh)
 }
 if(sandbox)return (cam,editing)=>{
  sphere.visible=!editing
  sphere.position.copy(cam.position)
  sphere.material.uniforms.brightness.value=space?1:.14+.86*scene.backgroundIntensity
 }
 const gold=new T.Group()
 if(west){
  scene.add(gold)
  for(const [x,w,h,d,c] of [[0,1.19,.76,.8,wood],[-.41,.13,.82,.85,brass],[.41,.13,.82,.85,brass],[0,.23,.18,.91,brass]]){
   const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}))
   obj.position.set(x,.4,0);gold.add(obj)
  }
 }
 const updateBattle=m.battle&&frontline(m,scene,ring)
 const marker=ring(0,0,1.65,0xffe780,.16,.081),shadows=[]
 return (cam,dt,now)=>{
  sphere.position.copy(cam.position)
  chopper?.draw(heli,cam,dt)
  updateBattle?.()
  const q=m.objective()
  if(wide)marker.scale.setScalar(q.range/1.65)
  marker.position.set(q.pt.x,.081,q.pt.z);marker.material.opacity=.74+.22*Math.sin(now*.004)
  marker.visible=!m.battle&&!m.free&&(!space||!m.stage)
  const cargo=wide?m.ops.payload:m.s.crate
  gold.position.set(cargo.x,0,cargo.z);gold.visible=wide?west&&m.ops.index>=3&&m.ops.leg<3:!m.free&&m.s.crate.holder===-1
  // Reuse slots when Free Play clears or replaces the drill roster.
  const actors=[...m.s.players,...m.bots,...m.s.people]
  while(shadows.length<actors.length)shadows.push(shade(0,0,.49,.36))
  for(const [i,g] of shadows.entries()){
   const o=actors[i]
   g.visible=!!o&&!o.onFinch
   if(g.visible)g.position.set(o.x,.07,o.z)
  }
 }
}
