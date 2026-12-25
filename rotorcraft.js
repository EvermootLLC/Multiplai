// Y up, +Z forward. Keep all moving assemblies in metres around their real pivots.
export function rotorcraft(root,design,kit,{part,joint,glazing,lit}){
 const {width,cabin:c,deck:d,top:t,rotor:r,places}=design
 const {paint,trim,nose,rims,roof}=kit
 const heavy=design.cargo===72,light=design.cargo===8
 const w=width/2,sides=[-1,1],dark=0x202d35,black=0x121b23,alloy=0x96a5ad
 const glass=0x4883a0,orange=0xff9537,white=0xfaf6e5
 const shell=joint(root,'Airframe',0,0,0),rotors=[],hinges=[],lights=[],crates=[],wheels=[]
 const sill=d+(light?.62:heavy?.92:.78),front=c-.18,back=-c+.1
 const airLogo={x:w+.064,y:(sill+d)/2,z:light?.22:heavy?1.96:1.08,w:light?.88:heavy?1.41:1.15}
 // Rings ordered around the fuselage, with bevelled corners and a narrow chin.
 function ring(z,x,lo,hi){
  const b=Math.min(.19,x*.26,(hi-lo)*.28)
  return [[-x+b,lo,z],[x-b,lo,z],[x,lo+b,z],[x,hi-b,z],[x-b,hi,z],[-x+b,hi,z],[-x,hi-b,z],[-x,lo+b,z]]
 }
 function loft(mesh,color,sections){
  let prev
  for(const section of sections){
   const row=ring(...section)
   if(prev)for(let i=0;i<8;i++){
    const j=(i+1)%8
    mesh.quad(color,prev[i],prev[j],row[j],row[i])
   }
   prev=row
  }
  for(const section of [sections[0],sections.at(-1)]){
   const q=ring(...section)
   for(let i=1;i<7;i+=2)mesh.quad(color,q[0],q[i],q[i+1],q[i+2])
  }
 }
 const floor=part(shell,'Keel',[0,-.43,0])
 const tip=c+(light?.48:.71)
 loft(floor,paint,[[back-.16,w*.83,d-.07,d+.17],[back+.2,w,d-.19,d+.15],
  [front-.17,w,d-.19,d+.15],[c+.19,w*.78,d-.075,sill-.07],[tip,w*.48,d+.16,sill-.045]])
 floor.panel(dark,0,d+.14,0,width-.15,.08,2*c-.21,.18)
 for(const s of sides)floor.box(trim,s*(w+.005),d+.04,0,.039,.11,c*1.85)
 floor.build()
 const cap=part(shell,'Cabin roof',[0,.58,0])
 cap.panel(paint,0,t-.076,-.04,width+.04,.182,c*2,.21)
 cap.panel(trim,0,t+.02,-.11,width-.21,.086,c*1.71,.17)
 cap.build()
 const brow=part(shell,'Canopy frame',[0,.12,.4]),canopy=part(shell,'Cockpit glass',[0,.16,.74])
 const chin=part(shell,'Nose cone',[0,-.02,.55])
 loft(chin,paint,[[front,w,d+.045,sill],[c+.26,w*.806,d+.01,sill+.005],[tip+.035,w*.48,d+.155,sill]])
 chin.panel(trim,0,sill-.024,(front+tip)/2,width*.96,.062,tip-front+.04,.27)
 chin.build()
 const crown=c-.095,bottom=tip-.014
 for(const s of sides){
  const a=[0,sill,bottom],b=[s*w*.48,sill,bottom],e=[s*w*.72,t-.147,crown],f=[0,t-.147,crown]
  const glassFace=(...pts)=>canopy.quad(glass,...(s>0?pts:pts.reverse()))
  glassFace(a,b,e,f)
  glassFace(b,[s*w,sill,front],[s*w,t-.154,front],e)
  brow.tube(dark,s*w,sill,front,t-.1,front,.047)
  brow.quad(paint,b,[b[0]-s*.049,b[1],b[2]+.009],[e[0]-s*.049,e[1],e[2]+.009],e)
  brow.box(dark,s*.346,sill-.022,front,.54,.124,.309)
  brow.box(alloy,s*.346,sill+.039,front,.32,.023,.138)
 }
 brow.tube(dark,0,sill-.031,bottom,t-.105,crown,.034)
 brow.build();canopy.build(glazing)
 const a=light?-.42:heavy?1.035:.31
 for(const s of sides){
  const side=s>0?'Left':'Right',pin=[s*(w+.019),d,front]
  const door=part(shell,side+' door',[s*.92,0,.05],pin)
  door.box(paint,pin[0],(d+sill)/2,(a+front)/2,.09,sill-d,front-a)
  door.box(trim,pin[0],d+.054,(a+front)/2,.104,.076,front-a)
  door.box(dark,pin[0],sill,(a+front)/2,.093,.059,front-a)
  door.box(dark,pin[0],(t+sill)/2,a+.038,.093,t-sill,.079)
  door.box(alloy,s*(w+.083),sill-.088,a+.157,.058,.044,.163)
  const hinge=door.build()
  const pane=part(hinge,side+' door glass',[s*.11,.26,0],pin)
  pane.box(glass,pin[0],(sill+t-.145)/2,(a+front)/2,.033,t-sill-.145,front-a)
  pane.build(glazing).position.set(0,0,0)
  hinges.push({hinge,side:s,front:true})
  const wall=part(shell,side+' cabin',[s*.55,.045,-.11])
  const mid=(back+a)/2,length=a-back
  wall.box(paint,s*(w-.044),(d+sill)/2,mid,.093,sill-d,length)
  wall.box(trim,s*w,d+.088,mid,.025,.084,length)
  wall.box(paint,s*(w-.028),(sill+t)/2,back+.077,.137,t-sill,.154)
  if(heavy){
   wall.box(paint,s*(w-.045),(sill+t)/2,mid,.104,t-sill,length)
   for(let i=0;i<4;i++){
    const z=back+.59+i*.904
    wall.disc(dark,s*(w+.012),sill+.556,z,.249,.06,'x',12)
    wall.disc(0x38586a,s*(w+.046),sill+.556,z,.198,.018,'x',12)
    wall.box(trim,s*(w+.013),sill-.09,z,.033,.127,.904)
    wall.box(dark,s*(w+.01),d+.417,z-.365,.047,.407,.089)
   }
  }else{
   const window=part(shell,side+' cabin glass',[s*.67,.28,-.11])
   window.box(glass,s*(w-.03),(sill+t-.145)/2,mid,.046,t-sill-.145,length)
   window.build(glazing)
   if(!light)wall.box(dark,s*w,(sill+t)/2,mid,.094,t-sill,.087)
   wall.box(dark,s*w,sill,mid,.06,.056,length)
  }
  wall.build()
  const step=part(shell,side+' step',[s*.56,-.26,.14])
  step.box(dark,s*(w+.112),d-.112,(a+front)/2,.203,.076,front-a-.16)
  for(const f of sides)step.box(alloy,s*w,d-.046,(a+front)/2+f*.4,.2,.125,.059)
  step.build()
 }
 for(const [key,[x,y,z]] of Object.entries(places)){
  const chair=part(shell,key+' seat',[x*.39,.29,0])
  chair.box(dark,x,(y+d)/2,z,.384,y-d,.37)
  chair.box(0x455663,x,y-.041,z,.587,.129,.53)
  chair.box(dark,x,y+.266,z-.25,.577,.664,.118,-.1)
  chair.box(trim,x,y+.26,z-.18,.09,.59,.017,-.1)
  chair.box(dark,x,y+.682,z-.285,.356,.213,.128)
  if(key==='driver')chair.tube(black,x,y-.091,z+.351,y+.344,z+.284,.029)
  chair.build()
 }
 let ramp
 if(heavy){
  const gate=part(shell,'Loading ramp',[0,.15,-.91],[0,d+.1,back])
  gate.box(paint,0,(d+t)/2,back,width-.14,t-d-.16,.159)
  gate.box(dark,0,(d+t)/2,back+.093,width-.26,t-d-.24,.049)
  for(let j=0;j<10;j++)gate.box(alloy,0,d+.235+j*.181,back+.124,width-.33,.036,.019)
  for(const s of sides){
   gate.box(trim,s*(w-.237),(d+t)/2,back-.086,.123,t-d-.27,.021)
   gate.box(0xd13726,s*.674,d+.38,back-.102,.31,.117,.029)
  }
  ramp=gate.build()
  for(let j=0;j<6;j++){
   const crate=part(shell,'Cargo '+(j+1),[0,0,-.59])
   const x=j%2?.525:-.525,z=.369-Math.floor(j/2)*1.084
   crate.box(0x946342,x,d+.604,z,.895,.841,.913)
   for(const s of sides)crate.box(orange,x+s*.303,d+.604,z,.061,.87,.936)
   crates.push(crate.build())
  }
 }else{
  const stern=part(shell,'Aft fairing',[0,.11,-.407])
  loft(stern,paint,[[back-.71,.27,t-.74,t-.29],[back-.36,w*.664,d+.377,t-.171],[back,w,d,t-.083]])
  stern.build()
 }
 const engines=part(shell,'Turbines',[0,.91,-.223])
 for(const s of light?[0]:sides){
  const x=s*w*.556
  engines.panel(dark,x,t+.172,-.292,light?.791:.62,.29,c*.95,.122)
  engines.panel(paint,x,t+.299,-.29,light?.736:.611,.184,c*.91,.119)
  engines.disc(alloy,x,t+.221,-c*.51-.392,.174,.428,'z',12)
  engines.disc(black,x,t+.221,-c*.51-.615,.131,.027,'z',12)
  for(let i=0;i<5;i++)engines.box(black,x,t+.397,.011-i*.098,.41,.02,.053)
 }
 engines.build()
 const tipY=t+.788
 function rotor(id,pivot,radius,count,tail=false){
  const axle=joint(shell,id,...pivot)
  axle.userData.separation=tail?[.42,0,-.25]:[0,1.13,0]
  const hub=part(axle,id+' hub')
  hub.disc(dark,0,0,0,tail?.101:.229,tail?.18:.192,tail?'x':'y',12)
  hub.disc(alloy,0,0,0,tail?.068:.128,tail?.217:.27,tail?'x':'y',12)
  hub.build()
  for(let i=0;i<count;i++){
   const arm=joint(axle,id+' arm '+i,0,0,0)
   arm.rotation[tail?'x':'y']=2*Math.PI*i/count
   const blade=part(arm,id+' blade '+(i+1),[0,0,.23])
   const width=tail?.104:.184,depth=tail?.031:.041
   function strip(color,z,span,factor=1){
    const thick=depth*(factor>1?1.17:1)
    blade.box(color,0,0,z,tail?thick:width*factor,tail?width*factor:thick,span)
   }
   strip(alloy,radius*.101,radius*.202,.63)
   strip(dark,radius*.59,radius*.82)
   if(roof!=='Plain')strip(trim,radius*.961,radius*.081,1.08)
   if(roof==='Bands')for(const k of [.72,.83])strip(orange,radius*k,radius*.039,1.08)
   blade.build()
  }
  rotors.push(axle)
  return axle
 }
 for(const z of heavy?[1.921,-1.921]:[0]){
  const mast=part(shell,z<0?'Rear mast':'Mast',[0,.68,0]),y=tipY+(z<0?.33:0)
  mast.disc(dark,0,t+.195,z,.288,.431,'y',12)
  mast.disc(alloy,0,(t+y)/2,z,.102,y-t,'y',12)
  mast.disc(dark,0,y-.177,z,.22,.076,'y',12)
  mast.build()
  rotor(z<0?'Rear rotor':'Main rotor',[0,y,z],r,light?2:heavy?3:4)
 }
 if(!heavy){
  const boom=part(shell,'Tail boom',[0,.2,-1.02]),end=light?-4.128:-5.096
  loft(boom,paint,[[end,.102,t-.287,t-.063],[back-.268,.355,t-.874,t-.173]])
  boom.side(paint,0,.152,[[end+.058,t-.624],[end-.176,t+.502],[end+.212,t+.502],[end+.618,t-.26]])
  boom.box(trim,0,t+.377,end+.068,.167,.145,.401)
  boom.panel(trim,0,t-.29,end+.784,1.555,.074,.37,.096)
  for(let i=0;i<3;i++)boom.box(dark,0,t-.203,end+.416+i*.168,.347,.215,.061)
  boom.build()
  rotor('Tail rotor',[-.225,t-.095,end],light?.582:.763,3,true)
 }
 const gear=part(shell,'Landing gear',[0,-.55,0])
 const wide=rims==='Wide',rolling=rims==='Wheels',track=w*(wide?1.24:.936)
 for(const s of sides){
  const x=track*s
  for(const f of sides){
   const z=c*f*.648
   gear.tube(alloy,x,rolling?.206:.072,z,d,z-.157,.057)
   gear.box(dark,x*.735,d-.062,z-.157,track*.727,.117,.151)
   if(rolling){
    const wheel=part(shell,'Wheel '+s+' '+f,[s*.42,-.52,0],[x,.207,z])
    wheel.disc(black,x,.207,z,.207,.169)
    wheel.disc(alloy,x,.207,z,.107,.188)
    wheels.push(wheel.build())
   }
  }
  if(!rolling){
   gear.tube(dark,x,.066,-c*.912,.066,c*.848,.065)
   gear.tube(dark,x,.066,c*.848,.242,c*1.087,.065)
   gear.tube(trim,x,.199,c*1.031,.248,c*1.098,.067)
  }
 }
 gear.build()
 const lamps=part(shell,'Landing lights',[0,0,.395]),on=part(shell,'Light beams',[0,0,.395])
 const y=sill-.199
 if(nose==='Beam'){
  lamps.box(dark,0,y,tip+.034,.745,.151,.118)
  lamps.box(white,0,y,tip+.101,.657,.077,.021)
  on.box(0xffffcd,0,y,tip+.119,.657,.077,.021)
 }else for(const s of nose==='Twin'?sides:[0]){
  const size=s?.092:.175
  lamps.disc(dark,s*.23,y,tip+.028,size,.203,'z')
  lamps.disc(white,s*.23,y,tip+.133,size*.77,.027,'z')
  on.disc(0xfff3c4,s*.23,y,tip+.157,size*.77,.024,'z')
 }
 lamps.build();lights.push(on.build(lit))
 const beacon=part(shell,'Beacon',[0,.38,0])
 for(const s of sides)beacon.box(s>0?0xff2525:0x34ff80,s*w,t-.042,front-.37,.078,.081,.12)
 const flash=beacon.build(lit)
 // The level winch mount stays aligned with the world even when the cabin banks.
 let winch
 if(heavy){
  const drum=part(shell,'Atlas winch drum',[0,-.48,0])
  drum.panel(dark,0,.43,0,.87,.21,.68,.06)
  drum.disc(orange,0,.387,0,.132,.68,'x')
  drum.build()
  const mount=joint(root,'Belly winch',0,.36,0)
  const line=part(mount,'Steel cable')
  line.disc(alloy,0,-.5,0,.033,1,'y',8)
  const rope=line.build()
  const hook=part(mount,'Magnetic hook')
  hook.disc(black,0,.048,0,.34,.096,'y',16)
  hook.disc(orange,0,.137,0,.31,.089,'y',16)
  hook.disc(dark,0,.197,0,.19,.061,'y',12)
  for(let i=0;i<8;i++)hook.box(dark,.3*Math.sin(i*Math.PI/4),.14,.3*Math.cos(i*Math.PI/4),.055,.085,.055)
  const magnet=hook.build()
  const ring=part(magnet,'Magnet lock light')
  ring.disc(0x59ffce,0,.086,0,.345,.034,'y',16)
  const light=ring.build(lit)
  const pilot=part(shell,'Atlas courier')
  pilot.panel(orange,.5,1.46,2.15,.48,.58,.3,.08)
  pilot.disc(dark,.5,1.92,2.15,.212,.4,'y',10)
  pilot.box(glass,.5,1.94,2.35,.32,.133,.05)
  const crew=pilot.build()
  winch=frame=>{
   const m=frame.magnet
   const y=m?.length??(frame.equipment?2.95:.09)
   const s=Math.sin(frame.yaw||0),c=Math.cos(frame.yaw||0)
   const x=c*(m?.dx||0)-s*(m?.dz||0),z=s*(m?.dx||0)+c*(m?.dz||0)
   const drop=Math.max(.09,y)
   rope.scale.y=Math.hypot(x,drop,z)
   rope.rotation.set(-Math.atan2(z,drop),0,Math.atan2(x,Math.hypot(z,drop)),'XYZ')
   magnet.position.set(x,-drop,z)
   light.visible=!!frame.equipment||['Carrying','Lifting','Setting down'].includes(m?.phase)
   crew.visible=typeof frame.driver==='string'
  }
 }
 let rpm=0
 function animate(frame,time,dt){
  winch?.(frame)
  const running=!frame.carriedBy&&(frame.driver!=null||frame.height>0||frame.run)
  rpm+=((running?1:0)-rpm)*(1-Math.exp(-dt*3))
  for(const rotor of rotors){
   if(rotor.name==='Tail rotor')rotor.rotation.x+=dt*rpm*39
   else rotor.rotation.y+=dt*rpm*(rotor.name==='Rear rotor'?-16:16)
  }
  const ease=1-Math.exp(-10*dt)
  for(const {hinge,side} of hinges)hinge.rotation.y+=((frame.doors?-side*1.06:0)-hinge.rotation.y)*ease
  if(ramp)ramp.rotation.x+=(((frame.tail??frame.doors)?-1.966:0)-ramp.rotation.x)*ease
  const units=frame.load??Object.values(frame.hold?.goods||{}).reduce((a,b)=>a+b,0)
  crates.forEach((item,i)=>item.visible=units>i*12)
  for(const wheel of wheels)if(!frame.height)wheel.rotation.x+=(frame.speed||0)*dt/.207
  for(const lamp of lights)lamp.visible=!!frame.lights
  flash.visible=!!running&&time%1<.37
  shell.rotation.x+=((frame.height?(frame.speed||0)*.006:0)-shell.rotation.x)*ease
  shell.rotation.z+=((frame.height?(frame.steer||0)*.135:0)-shell.rotation.z)*ease
 }
 animate({},0,0)
 return {shell,hinges,airLogo,rotors,ramp,crates,steering:[],animate,height:tipY+.2,
  dispose(){root.traverse(o=>o.geometry?.dispose());root.clear()}}
}
