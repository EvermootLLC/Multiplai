// Metres in world x,z. The north road bends around the plaza landing apron.
// Cosine transitions keep the tangent continuous where the grade changes.
const knots=[[0,-33],[31,-17],[58,-26],[84,-12],[110,-20]]
export function ridgeZ(x){
 x=Math.abs(x)
 for(let i=1;i<knots.length;i++){
  const [a,b]=knots[i-1],[u,v]=knots[i]
  if(x<=u)return b+(v-b)*(.5-.5*Math.cos(Math.PI*(x-a)/(u-a)))
 }
 return -20
}
const ridge=[]
for(let i=0;i<=440;i++){
 const x=110-i*.5
 ridge.push([x,ridgeZ(x)])
}
function turn(sign){
 return Array.from({length:81},(_,i)=>{
  const a=i*Math.PI/80
  return [sign*(110+13*Math.sin(a)),-7+sign*13*Math.cos(a)]
 })
}
const west=turn(-1),east=turn(1)
export const links=[-88,-44,0,44,88].map(x=>[[x,-37],[x,x===0?ridgeZ(0):6]])
export const ridgeRoad=[...east.slice(0,-1),...ridge,...west.slice(1)]
export const hillLines=[ridgeRoad,...links]
export function traceHills(ctx){
 for(const line of hillLines){
  ctx.moveTo(...line[0])
  for(let i=1;i<line.length;i++)ctx.lineTo(...line[i])
 }
}

// Uniform arclength keeps the driver's look-ahead and braking distances in metres.
function circuit(reverse=false){
 const points=[],line=[...ridgeRoad,ridgeRoad[0]]
 let next=0
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,len=Math.hypot(dx,dz)
  while(next<len){
   points.push({x:x+dx*next/len,z:z+dz*next/len})
   next++
  }
  next-=len
 }
 points.forEach((p,i)=>{p.station=i})
 if(reverse)points.reverse()
 const at=i=>points[(i+points.length)%points.length]
 points.forEach((p,i)=>{
  const u=at(i-1),v=at(i+1)
  p.a=Math.atan2(v.x-u.x,u.z-v.z)
  p.nx=-Math.cos(p.a);p.nz=-Math.sin(p.a)
 })
 points.forEach((p,i)=>p.curve=Math.cos(at(i-3).a-at(i+3).a)<.979)
 // Right-hand lanes share a centreline station for visibility and passing checks.
 for(const p of points){
  const shift=2.08
  p.x-=p.nx*shift;p.z-=p.nz*shift
 }
 return points
}
export const hillCircuit=circuit(),returnCircuit=circuit(true)

// Rasterize once for route costs and foliage clearance, never per frame.
const field=new Float32Array(265*60).fill(99)
for(const line of hillLines)for(let i=1;i<line.length;i++){
 const [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dz=v-b
 for(let z=Math.floor(Math.min(b,v))-6;z<=Math.ceil(Math.max(b,v))+6;z++)
 for(let x=Math.floor(Math.min(a,u))-6;x<=Math.ceil(Math.max(a,u))+6;x++){
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  const j=(z+45)*265+x+132
  field[j]=Math.min(field[j],Math.hypot(x-a-t*dx,z-b-t*dz))
 }
}
export function roadDistance(x,z){
 if(Math.abs(x)>132||z< -44||z>13)return 99
 return field[(Math.round(z)+45)*265+Math.round(x)+132]
}

// Offset a guide target only on uninterrupted sections of the ridge.
export function laneAim(c,aim,ahead){
 const [x,z]=aim,sign=Math.sign(ahead[0]-c.x)
 if(Math.abs(z-6)<2&&Math.abs(ahead[1]-6)<2&&Math.abs(ahead[0]-c.x)>5)
  return [x,6+2.08*sign]
 if(Math.abs(x)>110||Math.abs(ahead[0])>110||Math.abs(ahead[0]-c.x)<5||
    Math.abs(z-ridgeZ(x))>1.65||Math.abs(ahead[1]-ridgeZ(ahead[0]))>2)return aim
 const slope=(ridgeZ(x+1)-ridgeZ(x-1))*.5
 const shift=sign*2.08/Math.hypot(1,slope)
 return [x-slope*shift,ridgeZ(x)+shift]
}

// Bake one metre-aligned decal atlas at startup. The ground material
// samples it before lighting, so the paint bends with every terrain triangle.
export function paintHills(material,T){
 const canvas=document.createElement('canvas')
 canvas.width=3168;canvas.height=576
 const ctx=canvas.getContext('2d')
 ctx.setTransform(12,0,0,12,132*12,40*12)
 ctx.lineJoin='round'
 function stroke(width,color){
  ctx.beginPath()
  for(const line of links){ctx.moveTo(...line[0]);ctx.lineTo(...line[1])}
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  ctx.beginPath();ctx.moveTo(...ridgeRoad[0])
  for(let i=1;i<ridgeRoad.length;i++)ctx.lineTo(...ridgeRoad[i])
  if(width>1)width+=1.8
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 stroke(6.65,'#b6a67e')
 stroke(6.16,'#485e72')
 stroke(5.67,'#fff4cb')
 stroke(5.39,'#516576')
 ctx.setLineDash([1.65,2.05])
 stroke(.16,'#ffd363')
 ctx.setLineDash([])
 // Open the side lines through each junction.
 for(const [[x]] of links){
  ctx.fillStyle='#516576';ctx.beginPath();ctx.arc(x,ridgeZ(x),4.2,0,Math.PI*2);ctx.fill()
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.flipY=false;atlas.anisotropy=2
 material.onBeforeCompile=shader=>{
  shader.uniforms.hillPaint={value:atlas}
  shader.fragmentShader='uniform sampler2D hillPaint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec3 albedo=diffuseColor.rgb;
   #include <color_fragment>
   vec2 streetUV=(vMapUv*10.0+vec2(132.,40.))/vec2(264.,48.);
   if(streetUV.y>0.0 && streetUV.y<1.0){
    vec4 paint=texture2D(hillPaint,streetUV);
    diffuseColor.rgb=mix(diffuseColor.rgb,albedo*paint.rgb,paint.a);
   }`)
 }
 material.userData.roadPaint=true
}
