import * as T from './three.module.min.js'
import {deskX,desks} from './sandbox.js?v=welcome1'

export const stallColors=['#ffbf66','#8eefe0','#c1acff','#ff9288','#bcea86','#86ceff']

// Open counters face the square. Pigments vary per instance in one shared batch.
export function stalls(scene,colors){
 const parts=[],signs=[],hands=[],owners=[]
 const wood=0x85482a,pine=0xc37d47,milk=0xffefcc,ink=0x183344,brass=0xf6bf54
 for(const [i,name] of desks.entries()){
  const x=deskX(i),z=-9,paint=parseInt(colors[i].slice(1),16)
  const add=(color,u,y,v,w,h,d,rot=0,roll=0)=>{
   owners.push(i)
   parts.push([color,x+u,y,z+v,w,h,d,rot,roll])
  }
  add(0x675949,0,.015,0,3.75,.027,2.32)
  for(let n=-4;n<=4;n++)add(n%2?0xad6d44:pine,0,.046,n*.25,3.73,.045,.234)
  for(const k of [-1,1]){
   add(ink,k*1.62,1.55,-.8,.155,3.12,.155)
   add(milk,k*1.62,.33,-.8,.21,.47,.21)
   add(paint,k*1.62,.64,-.8,.21,.14,.21)
   add(brass,k*1.62,3.18,-.8,.21,.19,.21)
   add(wood,k*1.52,3.52,-.8,.09,1,.09)
   add(paint,k*1.29,3.82,-.8,.47,.34,.065)
   add(brass,k*1.52,4.05,-.8,.15,.15,.15)
   add(ink,k*1.49,2.04,-.53,.07,.16,.07)
   add(ink,k*1.49,2.09,-.61,.085,.08,.24)
   add(brass,k*1.49,1.78,-.53,.25,.32,.25)
   for(const y of [1.59,1.96])add(ink,k*1.49,y,-.53,.3,.08,.3)
   add(wood,k*1.32,.56,-.74,.19,.99,.5)
  }
  add(wood,0,.47,-.79,2.92,.78,.46)
  add(ink,0,.48,-.545,2.75,.48,.04)
  for(let j=-4;j<=4;j++)add(pine,j*.30,.48,-.51,.245,.44,.04)
  add(milk,0,.97,-.77,3.13,.17,.73)
  add(ink,0,2.55,-.82,3.58,.88,.2)
  for(let j=-4;j<=4;j++){
   const c=j%2?milk:paint
   add(c,.425*j,3.03,-.71,.424,.095,1.33,.14)
   add(c,.425*j,2.787,-.05,.338,.102,.087)
   add(c,.425*j,2.88,-.05,.423,.18,.085)
  }
  add(wood,0,3.23,-.78,3.7,.11,.13)
  add(paint,0,2.091,-.71,3.48,.066,.16)
  add(paint,0,.47,-.474,2.79,.31,.06)
  for(let j=-3;j<=3;j++)add(ink,j*.37,.47,-.439,.252,.215,.031)
  add(paint,0,.078,1,2.92,.026,.14)
  if(i===0){
   add(paint,0,1.36,-.69,1.69,.38,.66)
   add(ink,.08,1.65,-.72,.91,.28,.57);add(paint,.08,1.82,-.72,1,.07,.61)
   for(const j of [-1,1]){add(ink,j*.54,1.22,-.41,.36,.36,.16);add(milk,j*.54,1.22,-.32,.15,.15,.04)}
  }else if(i===1){
   for(let j=-1;j<=1;j++){add(wood,j*.64,1.52,-.69,.59,.88,.12);add(milk,j*.64,1.51,-.61,.48,.65,.045);add(paint,j*.64,1.87,-.6,.21,.13,.06)
    for(let n=0;n<3;n++)add(ink,j*.64,1.61-n*.12,-.583,.29,.03,.02)}
  }else if(i===2){
   for(let j=-1;j<=1;j++){
    add(wood,j*.79,1.24,-.66,.71,.38,.48)
    for(let k=-1;k<=1;k++)add([0xf75339,0x97c851,brass][j+1],j*.79+k*.2,1.49,-.66,.17,.18,.24)
   }
  }else if(i===3){
   for(let k=-1;k<=1;k++){add([paint,brass,0x58baba][k+1],k*.64,1.32,-.7,.46,.52,.42);add(milk,k*.64,1.75,-.7,.37,.36,.37);add(ink,k*.64,1.94,-.7,.42,.11,.39)}
  }else if(i===4){
   for(let j=-1;j<=1;j++){add(wood,.68*j,1.42,-.7,.11,.75,.13);add(ink,.68*j,1.81,-.7,.56,.23,.21);add(brass,.68*j+.19,1.81,-.7,.06,.24,.22)}
  }else {
   for(let j=-1;j<=1;j++){const h=j?.61:.83
    add(milk,j*.7,1.06+h/2,-.67,.57,h,.43);add(paint,j*.7,1.09+h,-.67,.68,.15,.55);add(ink,j*.7,1.28,-.44,.22,.43,.04)}
  }
  // A copper-roofed exchange anchors the stalls. Keep the signs and
  // walking gaps clear. Everything shares the existing instance batch.
  const copper=0x177479,slate=0x25445b
  const ridge=(u,y,width,rise,tint)=>{
   const run=width/2
   for(const side of [-1,1]){
    const tilt=-side*Math.atan2(rise,run),len=Math.hypot(run,rise)+.1
    add(tint,u+side*run/2,y+rise/2,-.78,len,.19,1.72,0,tilt)
    add(milk,u+side*run/2,y+rise/2,.12,len,.12,.12,0,tilt)
   }
  }
  if(i===2){
   add(ink,0,4.82,-.83,2.94,3.29,1.26)
   add(copper,0,4.87,-.14,2.7,2.99,.16)
   for(const k of [-1,1]){
    add(milk,k*1.32,4.88,-.03,.13,3.04,.21)
    add(brass,k*1.33,6.37,-.02,.21,.26,.24)
   }
   for(const y of [3.44,6.33])add(brass,0,y,-.79,3.13,.14,1.75)
   for(let j=0;j<7;j++)add(j<2?slate:copper,0,6.54+j*.2,-.8,3.47-j*.44,.22,1.93-j*.22)
   add(brass,0,8.06,-.8,.12,.61,.12)
   add(0xf66540,.4,8.19,-.8,.8,.36,.07)
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    if(j<6){
     add(brass,0,4.93,.026,2.32,.63,.09,0,a)
     add(milk,0,4.93,.085,2.08,.56,.09,0,a)
    }
    add(ink,.9*Math.sin(a),4.93+.9*Math.cos(a),.16,.074,j%3?.12:.22,.07,0,-a)
   }
   add(brass,0,4.93,.28,.19,.19,.09,0,.785)
   for(const length of [.51,.81]){
    hands.push([parts.length,length])
    add(ink,0,4.93,.22,.088,length,.07)
   }
  }else if(i===0||i===5){
   ridge(0,3.29,4.15,1.26,i?copper:0xb84a33)
   for(let j=0;j<6;j++)add(j%2?wood:pine,0,3.38+j*.18,-.75,3.67-j*.57,.19,1.19)
   add(ink,0,3.76,-.07,.59,.59,.14,0,.785)
   add(paint,0,3.76,.03,.34,.34,.1,0,.785)
  }else if(i===4){
   for(const k of [-1,1]){
    ridge(k*.91,3.31,1.96,.77,slate)
    add(wood,k*.91,3.44,-.69,1.55,.44,1.1)
    add(brass,k*.91,3.47,-.1,1.2,.19,.13)
   }
   add(ink,.94,4.11,-.94,.38,.98,.47)
   add(brass,.94,4.56,-.94,.56,.15,.61)
  }else{
   add(copper,0,3.49,-.77,3.79,.51,1.29)
   add(slate,0,3.81,-.77,4,.17,1.6)
   for(let j=-3;j<=3;j++)add(milk,j*.46,3.49,-.11,.075,.51,.08)
  }
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#142f40';ctx.fillRect(0,0,768,144)
  ctx.fillStyle=colors[i];ctx.fillRect(16,20,92,104)
  ctx.fillStyle='#102733';ctx.font='900 52px system-ui';ctx.fillText('0'+(i+1),26,91)
  ctx.fillStyle='#fff8e6';ctx.font='850 85px system-ui';ctx.fillText(name,137,102,601)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const sign=new T.Mesh(new T.PlaneGeometry(3.48,.68),new T.MeshBasicMaterial({map}))
  sign.position.set(x,2.47,z-.712);scene.add(sign);signs.push(sign)
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length)
 const node=new T.Object3D(),color=new T.Color()
 parts.forEach(([tint,x,y,z,w,h,d,r,roll],i)=>{
  node.position.set(x,y,z);node.rotation.set(r,0,roll);node.scale.set(w,h,d);node.updateMatrix()
  mesh.setMatrixAt(i,node.matrix);mesh.setColorAt(i,color.setHex(tint))
 })
 mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 const pick=ray=>{
  const hit=ray.intersectObjects([...signs,mesh],false)[0]
  if(!hit||hit.distance>23)return -1
  return hit.object===mesh?owners[hit.instanceId]:signs.indexOf(hit.object)
 }
 let last
 pick.clock=minutes=>{
  if(!Number.isFinite(minutes)||last===Math.floor(minutes))return
  last=Math.floor(minutes)
  for(const [index,length] of hands){
   const a=last*Math.PI*2/(length<.6?720:60)
   node.rotation.set(0,0,-a)
   node.scale.set(length<.6?.13:.076,length,.07)
   node.position.set(deskX(2)+Math.sin(a)*length/2,4.93+Math.cos(a)*length/2,-8.78)
   node.updateMatrix();mesh.setMatrixAt(index,node.matrix)
  }
  mesh.instanceMatrix.clearUpdateRanges()
  mesh.instanceMatrix.addUpdateRange(hands[0][0]*16,32)
  mesh.instanceMatrix.needsUpdate=true
 }
 return pick
}
