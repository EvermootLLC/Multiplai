// Multiplai M1. Metres, +Z forward, +X driver side. Each manufactured part
// has its own vertex colours and local pivot, shared by the game and workshop.
import * as T from './three.module.min.js'
import {mapLogos} from './vehicle-logo.js'
import {rotorcraft} from './rotorcraft.js'
const catalogue={"platform":{"track":1.58,"wheelbase":2.5,"radius":0.355},"rowSpacing":{"A":4,"B":4.6,"W":4.6},"marineOptions":{"nose":["Beam","Twin","Flood"],"rims":["Graphite","Alloy","Body"],"roof":["Bare","Rails","Locker"]},"options":{"nose":["Blade","Twin","Guard"],"rims":["Sprint","Steel","Trail"],"roof":["Clean","Rails","Basket"]},"bikeOptions":{"nose":["Blade","Twin","Guard"],"rims":["Sprint","Steel","Trail"],"roof":["Clean","Rack","Case"]},"airOptions":{"nose":["Twin","Beam","Search"],"rims":["Skids","Wide","Wheels"],"roof":["Plain","Tips","Bands"]},"heapOptions":{"nose":["Blade","Twin","Guard"],"rims":["Sprint","Steel","Trail"],"roof":["Clean","Rails","Basket"],"body":["Bed","Van","Coupe"],"engine":["Diesel","Turbo","Scrap"],"module":["Crates","Battery","Bare"],"finish":["Patchwork","Factory","Rust"]},"cars":{"Comet":{"body":"Fastback","bay":"A09","mass":1280,"spec":[22,28,10.6,22,0.54,0.71],"kit":{"paint":"#ed592c","trim":"#fff1cd","nose":"Blade","rims":"Sprint","roof":"Clean"}},"Outpost":{"body":"Wagon","bay":"B08","mass":1740,"spec":[18,24,8.1,19,0.52,0.91],"kit":{"paint":"#228785","trim":"#f4e6c6","nose":"Twin","rims":"Trail","roof":"Basket"}},"Rivet":{"body":"Pickup","bay":"B09","mass":2040,"spec":[16,21,7.2,18,0.5,0.98],"kit":{"paint":"#e9a42f","trim":"#252e39","nose":"Guard","rims":"Steel","roof":"Rails"}},"Parcel":{"body":"Cargo van","bay":"W01","mass":2170,"seats":2,"spec":[16,20,6.5,17,0.51,0.78],"kit":{"paint":"#f6ead7","trim":"#228785","nose":"Blade","rims":"Steel","roof":"Rails"}},"Anvil":{"body":"2-door truck","bay":"W02","mass":1900,"seats":2,"spec":[17,23,7.9,18.5,0.54,0.99],"kit":{"paint":"#4078af","trim":"#fff1cd","nose":"Guard","rims":"Trail","roof":"Clean"}},"Howler":{"body":"Muscle car","bay":"W05","mass":1630,"seats":2,"spec":[24,31,12.3,20.5,0.49,0.67],"kit":{"paint":"#735199","trim":"#fff1cd","nose":"Twin","rims":"Sprint","roof":"Clean"}}}}
export const {cars,options,platform,rowSpacing}=catalogue

export const choices=name=>name==='Heap'?catalogue.heapOptions:cars[name].marine?catalogue.marineOptions:cars[name].pad?catalogue.airOptions:cars[name].seats===1?catalogue.bikeOptions:options
export function heapStats(kit){
 const [body,capacity,speed,accel]=cars.Heap.bodies[kit.body], [dv,da]=cars.Heap.engines[kit.engine]
 const [limit,boost,power]=cars.Heap.spec
 return {body,cargo:capacity+(kit.module==='Crates'?8:0),limit:limit+speed+dv,
  boost:boost+speed+dv+(kit.module==='Battery'?4:0),power:power+accel+da+(kit.module==='Bare'?1:0)}
}
const glazing=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.32,roughness:.18,depthWrite:false})
const dark=0x202934,rubber=0x161c23,steel=0x93a2aa,glass=0x6096ad,bright=0xe8ece4,
      black=0x0e151e,red=0xce3030,amber=0xff9c27,seat=0x475360
const sides=[1,-1],half=Math.PI/2
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.14,side:T.DoubleSide})
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const cube=new T.BoxGeometry().toNonIndexed()
const cylinders=new Map()
function cylinder(n){
 if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n).toNonIndexed())
 return cylinders.get(n)
}

// Batch rigid details inside each part. Keep detachable hardware as separate meshes.
function part(parent,name,offset=[0,0,0],pivot=[0,0,0]){
 const xyz=[],rgb=[],uv=[],matrix=new T.Matrix4(),p=new T.Vector3(),tint=new T.Color()
 function add(g,c,x,y,z,w,h,d,rx,ry,rz){
  matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(p.set(w,h,d))
  matrix.setPosition(x-pivot[0],y-pivot[1],z-pivot[2])
  tint.set(c)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(matrix)
   xyz.push(p.x,p.y,p.z);rgb.push(tint.r,tint.g,tint.b)
   uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))
  }
 }
 return {
  quad(c,a,b,d,e){
   tint.set(c)
   for(const v of [a,b,d,a,d,e]){
    xyz.push(v[0]-pivot[0],v[1]-pivot[1],v[2]-pivot[2])
    rgb.push(tint.r,tint.g,tint.b)
   }
   uv.push(0,0,1,0,1,1,0,0,1,1,0,1)
  },
  box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){add(cube,c,x,y,z,w,h,d,rx,ry,rz)},
  disc(c,x,y,z,r,d,axis='x',n=20){add(cylinder(n),c,x,y,z,r,d,r,axis==='z'?half:0,0,axis==='x'?half:0)},
  // Revolve a closed radial section around the axle, including the inner bead.
  tire(c,r,bore,width=.129){
   const section=[[bore,-width],[r-.048,-width],[r-.018,-width*.95],[r,-width*.74],
    [r,width*.74],[r-.018,width*.95],[r-.048,width],[bore,width],[bore,-width]]
   const g=new T.LatheGeometry(section.map(v=>new T.Vector2(...v)),20).toNonIndexed()
   add(g,c,0,0,0,1,1,1,0,0,half)
  },
  tube(c,x,y,z,endY,endZ,r){
   const length=Math.hypot(endY-y,endZ-z)
   add(cylinder(10),c,x,(y+endY)/2,(z+endZ)/2,r,length,r,Math.atan2(endZ-z,endY-y),0,0)
  },
  // Side profile points are [longitudinal position, height].
  side(c,x,w,points){
   const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(z,y)))
   const g=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,steps:1})
   add(g,c,x+w/2,0,0,1,1,1,0,-half,0)
  },
  // Chamfered horizontal panels with tapered ends.
  panel(c,x,y,z,w,h,d,b=.06,slope=0){
   const a=w/2,l=d/2
   const shape=new T.Shape([[-a+b,-l],[a-b,-l],[a,-l+b],[a,l-b],[a-b,l],[-a+b,l],[-a,l-b],[-a,-l+b]].map(v=>new T.Vector2(...v)))
   const g=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
   add(g,c,x,y-h/2,z,1,1,1,-half+slope,0,0)
  },
  build(material=finish){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('uv1',new T.BufferAttribute(new Float32Array(uv.length),2))
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,material)
   mesh.name=name;mesh.position.fromArray(pivot)
   mesh.userData.separation=offset
   mesh.castShadow=mesh.receiveShadow=material===finish
   parent.add(mesh)
   return mesh
  }
 }
}
function joint(parent,name,x,y,z){
 const o=new T.Group()
 o.name=name;o.position.set(x,y,z);parent.add(o);return o
}
function wheels(root,style,paint,trim,layout=platform){
 const result=[]
 for(const front of [true,false])for(const s of sides){
  const id=(front?'Front':'Rear')+(s>0?'Left':'Right'),r=platform.radius
  const swivel=joint(root,id+' suspension',s*layout.track/2,layout.radius,(front?1:-1)*layout.wheelbase/2)
  const wheel=joint(swivel,id+' hub',0,0,0)
  wheel.scale.setScalar(layout.radius/r)
  const tire=part(wheel,id+' tire',[s*.57,0,0]),rim=part(wheel,id+' rim',[s*.9,0,0])
  const trail=style==='Trail',sport=style==='Sprint',radius=sport?.251:.215
  tire.tire(rubber,r,radius-.003)
  if(trail)for(let i=0;i<20;i++){
   const a=i*Math.PI/10
   tire.box(dark,0,.343*Math.cos(a),.343*Math.sin(a),.275,.025,.065,a)
  }
  tire.build()
  rim.disc(dark,0,0,0,radius,.256)
  rim.disc(sport?steel:trim,s*.134,0,0,radius,.016)
  rim.disc(black,s*.145,0,0,radius-.024,.012)
  const count=sport?5:8
  for(let i=0;i<count;i++){
   const a=i*2*Math.PI/count,c=Math.cos(a),d=Math.sin(a)
   if(style==='Steel')rim.disc(steel,s*.155,.145*c,.145*d,.036,.018,'x',8)
   else rim.box(sport?bright:steel,s*.158,.136*c,.136*d,.022,sport?.19:.145,sport?.061:.037,a)
  }
  rim.disc(dark,s*.17,0,0,.087,.028,'x',10)
  rim.disc(paint,s*.188,0,0,.048,.016,'x',8)
  rim.build()
  result.push({front,swivel,wheel,radius:layout.radius})
 }
 return result
}
function arch(z,r){
 return Array.from({length:11},(_,i)=>[z-r*Math.cos(i*Math.PI/10),.35+r*Math.sin(i*Math.PI/10)])
}
function frameParts(shell,paint,trim,muscle){
 const chassis=part(shell,'Frame',[0,-.42,0])
 chassis.panel(dark,0,.323,0,1.26,.175,3.91,.15)
 chassis.box(black,0,.45,0,1.31,.17,3.78)
 for(const s of sides){
  chassis.box(steel,0,.35,1.25*s,1.57,.095,.11)
  chassis.box(dark,s*.83,.293,0,.155,.11,1.58)
 }
 chassis.build()
 for(const s of sides){
  const side=s>0?'Left':'Right'
  for(const f of sides){
   const z=f*1.25,flank=part(shell,side+(f>0?' front wing':' quarter'),[s*.33,.06,f*.18])
   const points=f>0?[[.786,.34],...arch(z,.427),[1.95,.35],[1.96,.86],[1.83,.963],[.786,1.02]]:
     [[-1.97,.35],...arch(z,.427),[-.78,.35],[-.78,.865],[-1.19,1.02],[-1.94,.989]]
   flank.side(paint,s*.776,.242,points)
   flank.build()
   const trimPart=part(shell,side+(f>0?' front flare':' rear flare'),[s*.58,0,f*.18])
   trimPart.side(dark,s*.915,.103,[...arch(z,.469),...arch(z,.395).reverse()])
   trimPart.build()
  }
  const skirt=part(shell,side+' sill',[s*.35,-.2,0])
  skirt.box(paint,s*.838,.393,0,.13,.112,1.6)
  skirt.box(trim,s*.908,.417,0,.016,.037,1.5)
  skirt.build()
 }
 const bay=part(shell,'Engine',[0,.16,.33])
 bay.box(dark,0,.684,1.34,1.29,.26,1.1)
 bay.box(steel,0,.817,1.35,.83,.085,.65)
 bay.box(black,0,.862,1.34,.46,.054,.67)
 for(let i=-2;i<=2;i++)bay.box(trim,0,.893,1.34+i*.102,.39,.014,.038)
 bay.box(red,.495,.835,1.43,.14,.07,.24)
 bay.build()
 const hood=part(shell,'Bonnet',[0,.51,.32],[0,.995,.8])
 hood.panel(paint,0,.963,1.346,1.315,.089,1.13,.073,.062)
 for(const s of sides){
  if(!muscle)hood.box(0xffedc9,s*.116,1.015,1.335,.174,.011,1.07,.062)
  hood.box(trim,s*(muscle?.35:.47),1.013,1.335,muscle?.2:.048,.009,1.025,.062)
  for(let i=0;i<4;i++)hood.box(dark,s*.262,1.036-i*.003,.978+i*.049,.229,.015,.025,.062)
 }
 if(muscle){
  hood.side(paint,0,.456,[[.99,1.027],[1.23,1.133],[1.683,1.113],[1.714,.982]])
  hood.box(black,0,1.061,1.702,.39,.069,.022,-.23)
 }
 return hood.build()
}
function cabin(shell,body,paint,trim,rally){
 const van=body==='Cargo van',single=body==='2-door truck',muscle=body==='Muscle car'
 const sport=body==='Fastback'||muscle,truck=body==='Pickup'||single,two=single||van||muscle
 const top=van?2.04:muscle?1.415:sport?1.48:truck?1.64:1.7
 const back=single?-.492:van?-1.828:muscle?-.74:sport?-.94:truck?-1.04:-1.72
 const front=van?.61:muscle?.125:sport?.262:.43
 const jamb=two?-.427:-.132
 const floor=part(shell,'Cabin floor',[0,-.16,0])
 floor.box(dark,0,.458,-.15,1.59,.12,1.95)
 floor.box(dark,0,.883,.655,1.59,.237,.231)
 floor.box(black,0,.938,.53,.695,.101,.06)
 floor.build()
 const wheel=part(shell,'Steering wheel',[0,.165,-.105],[.42,.952,.406])
 wheel.disc(dark,.42,.952,.406,.159,.037,'z')
 wheel.box(steel,.42,.952,.381,.275,.033,.02)
 wheel.disc(steel,.42,.952,.378,.058,.021,'z')
 const helm=wheel.build()
 for(const f of two?[1]:sides)for(const s of sides){
  const chair=part(shell,(f>0?'Front ':'Rear ')+(s>0?'left':'right')+' seat',[s*.11,.33,-.05])
  const z=f>0?.065:-.69,x=s*.422
  chair.box(seat,x,.605,z,.564,.155,.497)
  chair.box(seat,x,.831,z-.21,.547,.565,.144,-.12)
  chair.box(dark,x,1.16,z-.25,.342,.19,.136)
  chair.box(trim,x,.851,z-.134,.077,.443,.012,-.12)
  chair.build()
 }
 const screen=part(shell,'Windscreen',[0,.225,.43])
 const windshield=part(shell,'Front glass',[0,.225,.43])
 windshield.side(glass,0,1.56,[[.76,1],[.831,1.007],[front,top],[front-.04,top]])
 windshield.build(glazing)
 for(const s of sides)screen.side(paint,s*.784,.08,[[.72,1],[.833,1],[front+.027,top],[front-.053,top]])
 screen.box(dark,0,1.036,.8,1.51,.045,.06)
 screen.build()
 const cap=part(shell,'Roof skin',[0,.615,0])
 cap.panel(trim,0,top+.016,(front+back)/2,1.642,.094,front-back+.103,.094)
 if(muscle)for(const s of sides)cap.box(paint,s*.35,top+.066,(front+back)/2,.2,.009,front-back+.095)
 cap.build()
 const hinges=[]
 for(const s of sides){
  const label=s>0?'Left':'Right'
  const pillar=part(shell,label+' pillar',[s*.143,.19,-.12])
  pillar.box(dark,s*.792,(1+top)/2,jamb,.094,top-1,.086)
  pillar.box(dark,s*.8,.717,jamb,.068,.55,.049)
  pillar.build()
  for(const f of two?[1]:sides){
   const frontDoor=f>0
   const a=frontDoor?.774:-.15,b=frontDoor?jamb+.017:-1.033
   const id=label+(frontDoor?' door':' rear door'),pivot=[s*.86,.45,a]
   const door=part(shell,id,[s*.88,.108,f*.084],pivot)
   const panel=frontDoor?[[a,.453],[a,1.012],[b,1.012],[b,.453]]:
      [[a,.453],[a,1.012],[b,1.012],[b,.82],[-.914,.755],[-.794,.602],[-.778,.453]]
   door.side(paint,s*.836,.128,panel)
   door.box(dark,s*.812,1.022,(a+b)/2,.131,.047,a-b)
   door.box(trim,s*.902,.893,(a+b)/2,.014,.051,a-b)
   // Coachwork stays on its hinge during boarding and damage animations.
   door.box(0xffedc9,s*.906,.62,(a+b)/2,.016,.116,a-b)
   door.box(0xffb131,s*.906,.529,(a+b)/2,.016,.032,a-b)
   if(frontDoor){
    const z=(a+b)/2
    if(rally){
     door.disc(dark,s*.919,.698,z,.215,.016)
     door.disc(0xffedc9,s*.93,.698,z,.189,.014)
     door.box(dark,s*.94,.77,z,.013,.037,.155)
     door.box(dark,s*.94,.69,z,.013,.185,.041,-s*.49)
    }else{
     door.box(trim,s*.92,.62,z,.019,.195,.195,Math.PI/4)
     door.box(dark,s*.933,.62,z,.012,.114,.114,Math.PI/4)
    }
    door.box(dark,s*.961,1.017,a-.12,.222,.038,.067)
    door.box(paint,s*1.063,1.065,a-.12,.181,.114,.108)
    door.box(steel,s*1.063,1.065,a-.179,.147,.091,.013)
   }
   door.box(dark,s*.923,.946,b+.137,.046,.054,.166)
   door.box(steel,s*.95,.952,b+.137,.012,.02,.124)
   const topA=frontDoor?front-.05:a,topB=frontDoor?b:Math.max(b,back+.04)
   const hinge=door.build()
   const pane=part(hinge,id+' glass',[s*.06,.26,0],pivot)
   pane.side(glass,s*.804,.044,[[frontDoor?.725:a,1.04],[topA,top-.028],[topB,top-.028],[b,1.04]])
   pane.build(glazing).position.set(0,0,0)
   if(frontDoor){
    const mirror=part(hinge,label+' mirror',[s*.28,.15,.12],pivot)
    mirror.box(dark,s*.95,1.083,.562,.248,.042,.074)
    mirror.panel(paint,s*1.029,1.14,.57,.196,.124,.144,.044)
    mirror.box(steel,s*1.027,1.141,.497,.142,.079,.012)
    mirror.build().position.set(0,0,0)
   }
   hinges.push({hinge,side:s,front:frontDoor})
  }
 }
 const boot=part(shell,truck?'Load bed':'Rear deck',[0,.05,-.32])
 const end=two?jamb:-1.04,length=end+1.95,mid=end-length/2
 boot.box(dark,0,.666,mid,1.351,.271,length)
 if(truck||van){
  for(let i=-5;i<=5;i++)boot.box(steel,i*.111,.809,mid,.046,.02,length-.06)
 }else{
  boot.panel(seat,0,.946,mid,1.49,.102,length-.04)
  for(const s of sides){
   boot.disc(dark,s*.438,1.002,mid,.132,.024,'y')
   boot.disc(black,s*.438,1.016,mid,.103,.011,'y')
  }
 }
 boot.box(paint,0,.906,end-.021,1.61,.205,.083)
 const deck=muscle?-1.365:-1.86
 for(const s of sides){
  boot.box(trim,s*.777,1.005,mid,.244,.051,length)
  if(two){
   boot.side(paint,s*.824,.147,[[end,.36],[-.785,.36],[-.81,.779],[-1.21,.951],[-1.21,1.005],[end,1.005]])
   boot.box(trim,s*.903,.893,(end-1.155)/2,.017,.051,end+1.155)
  }
  if(van){
   boot.side(paint,s*.8,.134,[[end,1.018],[-1.901,1.018],[back,top],[end,top]])
   boot.box(trim,s*.87,1.286,mid,.013,.105,length-.112)
   for(let i=0;i<3;i++)boot.box(dark,s*.87,1.67+i*.06,-1.704,.018,.025,.235)
  }else if(!truck){
   const quarter=part(shell,(s>0?'Left':'Right')+' quarter glass',[s*.41,.18,-.35])
   quarter.side(glass,s*.8,.047,[[end,1.027],[deck,1.027],[back,top-.018],...(back<end?[[end,top-.018]]:[])])
   quarter.build(glazing)
  }
  const post=Math.max(back,end)
  boot.side(paint,s*.8,.102,[[end-.068,1.015],[end+.03,1.015],[post+.04,top],[post-.045,top]])
 }
 if(truck){
  const rear=part(shell,'Cab glass',[0,.26,-.27])
  rear.box(glass,0,(1.014+top)/2,back,1.57,top-1,.04)
  rear.build(glazing)
 }
 boot.build()
 let rearGlass
 const pin=truck?[0,.536,-1.942]:[0,top,back]
 const tail=part(shell,truck?'Tailgate':'Liftgate',[0,.25,-.77],pin)
 tail.panel(paint,0,.763,-1.94,1.725,.449,.127,.052)
 tail.box(dark,0,.873,-2.006,1.597,.144,.031)
 tail.box(trim,0,.874,-2.031,.221,.039,.025)
 tail.box(bright,0,.686,-2.009,.445,.127,.018)
 if(!truck){
  const shape=[[deck-.103,.974],[deck+.03,.974],[back+.06,top],[back-.022,top]]
  if(muscle){
   tail.panel(paint,0,1.013,-1.681,1.714,.078,.625,.06)
   for(const s of sides){
    tail.box(trim,s*.35,1.056,-1.68,.201,.014,.591)
    tail.box(dark,s*.55,1.112,-1.867,.055,.129,.093)
   }
   tail.panel(dark,0,1.19,-1.875,1.777,.062,.209,.05)
  }
  const pane=part(shell,'Rear glass',[0,.13,-.1],pin)
  pane.side(glass,0,1.548,shape)
  rearGlass=pane.build(glazing)
  for(const s of sides)tail.side(paint,s*.791,.083,shape)
  tail.panel(sport?dark:trim,0,top+.031,back-.052,1.601,.067,.19,.04)
 }
 const hatch=tail.build()
 if(rearGlass){hatch.add(rearGlass);rearGlass.position.set(0,0,0)}
 return {hinges,tail:hatch,truck,top,front,back,helm}
}

function rack(shell,style,top,front,back,trim){
 if(style==='Clean')return
 const span=Math.min(1,(front-back)/1.12)
 const carrier=part(shell,'Roof '+style,[0,1.04,0]),z=(front+back)/2,y=top+.125
 for(const s of sides){
  carrier.box(dark,s*.626,y,z,.068,.067,1.06)
  for(const f of sides)carrier.box(dark,s*.626,y-.043,z+f*.413,.084,.076,.119)
  carrier.box(steel,0,y+.049,z+s*.379,1.403,.042,.075)
 }
 if(style==='Basket'){
  for(let i=-3;i<=3;i++)carrier.box(dark,0,y+.091,z+i*.152,1.318,.042,.08)
  for(const s of sides){
   carrier.box(dark,s*.658,y+.18,z,.046,.061,1.046)
   carrier.box(dark,0,y+.18,z+s*.502,1.325,.061,.046)
   for(const f of sides)carrier.box(dark,s*.658,y+.131,z+f*.502,.046,.124,.046)
  }
  carrier.box(trim,0,y+.182,z+.535,.382,.054,.022)
 }
 const mount=carrier.build()
 mount.scale.z=span;mount.position.z=z*(1-span)
}
function ends(shell,nose,paint,trim){
 const twin=nose==='Twin',guard=nose==='Guard'
 const fascia=part(shell,nose+' grille',[0,.085,.659])
 fascia.panel(paint,0,.777,1.904,1.782,.31,.195,.074)
 fascia.panel(black,0,.765,1.969,1.762,.208,.128,.057)
 for(let i=-1;i<=1;i++)fascia.box(dark,0,.762+i*.05,2.037,.742,.021,.021)
 fascia.box(trim,0,.77,2.053,.105,.105,.023,0,0,Math.PI/4)
 const lights=[]
 for(const s of sides){
  const lamp=part(shell,s>0?'Left lamp':'Right lamp',[0,.085,.659])
  if(twin)for(const x of [.503,.714]){
   fascia.disc(steel,s*x,.77,2.033,.095,.044,'z',12)
   fascia.disc(bright,s*x,.77,2.056,.073,.022,'z',12)
   lamp.disc(0xfffadc,s*x,.77,2.072,.073,.011,'z',12)
  }else{
   fascia.box(bright,s*.608,.785,2.04,.387,.087,.033)
   lamp.box(0xfffadc,s*.608,.785,2.061,.388,.087,.012)
  }
  lights.push([lamp.build(lit),'lights'])
  const blinker=part(shell,'Signal '+s,[0,.085,.659])
  fascia.box(amber,s*.739,.629,2.004,.165,.043,.026)
  blinker.box(0xffc22e,s*.739,.629,2.025,.166,.045,.019)
  lights.push([blinker.build(lit),'indicator',s])
 }
 fascia.build()
 for(const f of sides){
  const bar=part(shell,f>0?'Front bumper':'Rear bumper',[0,-.14,.443*f])
  bar.panel(dark,0,.456,f*1.876,1.838,.245,.384,.112)
  bar.panel(black,0,.322,f*1.917,1.842,.068,.367,.097)
  bar.box(steel,0,.384,2.089*f,.874,.087,.028)
  for(const s of sides)bar.box(trim,s*.708,.472,2.065*f,.203,.052,.021)
  if(guard&&f>0){
   for(const s of sides)bar.box(dark,s*.311,.634,2.115,.081,.531,.086)
   bar.box(dark,0,.893,2.115,.705,.071,.086)
   bar.box(steel,0,.446,2.116,.461,.123,.074)
  }
  if(f<0)for(const s of sides){
   bar.disc(steel,s*.62,.264,-2.014,.063,.194,'z',12)
   bar.disc(black,s*.62,.264,-2.116,.046,.012,'z',12)
  }
  bar.build()
 }
 return lights
}
// Single-track chassis. The fork, fender, controls and lamp turn together.
// The front and rear rims are independent of the steering pivots.
function bike(root,design,{paint,trim,nose,rims,roof,logo}){
 const {radius:r,wheelbase,spec}=design,moped=design.body==='Moped',base=wheelbase/2
 const bank=joint(root,'Lean',0,0,0),shell=joint(bank,'Body',0,0,0)
 const steering=[],lights=[]
 const frame=part(shell,'Frame',[0,-.17,0])
 for(const s of sides){
  frame.tube(dark,s*.102,r,-base,.383,-.01,.041)
  frame.tube(steel,s*.118,r,-base,.652,-.417,.024)
  frame.tube(dark,s*.092,.653,-.45,.278,-.01,.034)
  frame.tube(dark,s*.093,.278,-.01,.308,.248,.04)
  frame.tube(dark,s*.093,.308,.248,.911,base-.221,.036)
  if(!moped)frame.tube(paint,s*.11,.7,-.35,.815,.444,.043)
 }
 frame.build()
 const height=moped?1.08:1.025
 for(const front of [true,false]){
  const id=front?'Front':'Rear',f=front?1:-1,z=f*base
  const swivel=joint(bank,id+' suspension',0,r,z),wheel=joint(swivel,id+' hub',0,0,0)
  const tire=part(wheel,id+' tire',[-.29,0,f*.24]),rim=part(wheel,id+' rim',[.26,0,f*.24])
  const w=moped?.061:front?.073:.092,bore=r-.075
  tire.tire(rubber,r,bore,w)
  if(rims==='Trail')for(let i=0;i<20;i++){
   const a=i*Math.PI/10
   tire.box(dark,0,(r-.009)*Math.cos(a),(r-.009)*Math.sin(a),w*1.96,.019,.049,a)
  }
  tire.build()
  rim.tire(trim,bore+.004,bore-.018,w*.86)
  const count=rims==='Sprint'?5:9
  if(rims==='Steel')rim.disc(steel,0,0,0,bore,.059)
  for(let i=0;i<count;i++){
   const a=i*2*Math.PI/count,c=Math.cos(a),d=Math.sin(a)
   if(rims==='Steel')rim.disc(dark,0,bore*.67*c,bore*.67*d,.017,.067,'x',8)
   else rim.box(rims==='Trail'?steel:dark,0,bore*.5*c,bore*.5*d,.057,bore-.01,rims==='Trail'?.019:.046,a)
  }
  rim.disc(steel,0,0,0,bore*.48,w*1.53)
  rim.disc(dark,0,0,0,.054,.219)
  rim.disc(trim,0,0,0,.032,.238)
  rim.build()
  steering.push({front,swivel,wheel,radius:r})
  const fender=part(swivel,id+' mudguard',[0,.173,f*.17])
  const arc=radius=>Array.from({length:11},(_,i)=>{
   const a=.19+i*.26
   return [f*radius*Math.cos(a),radius*Math.sin(a)]
  })
  fender.side(front?paint:dark,0,w*2.4,[...arc(r+.054),...arc(r+.025).reverse()])
  fender.build()
  if(!front)continue
  const fork=part(swivel,'Fork',[0,0,.18])
  for(const s of sides){
   fork.tube(steel,s*.114,0,0,height-r,-.23,.025)
   fork.tube(moped?paint:trim,s*.114,.009,0,.265,-.074,.041)
  }
  fork.box(dark,0,.831-r,-.165,.31,.062,.115)
  if(moped)fork.side(paint,0,.35,[[-.29,.785],[-.14,.78],[-.092,.645],[-.168,.335],[-.257,.24],[-.32,.253],[-.214,.59]])
  fork.build()
  const bar=part(swivel,'Handlebars',[0,.22,0],[0,0,0])
  bar.disc(steel,0,height-r,-.231,.024,.75)
  for(const s of sides){
   bar.disc(rubber,s*.32,height-r,-.231,.037,.158)
   bar.tube(steel,s*.249,height-r,-.232,height+.124-r,-.153,.012)
   bar.box(dark,s*.249,height+.151-r,-.15,.135,.082,.038)
   bar.box(steel,s*.249,height+.151-r,-.172,.108,.055,.012)
  }
  bar.disc(dark,0,height-r+.028,-.213,.073,.092,'z')
  bar.disc(steel,0,height-r+.028,-.262,.058,.014,'z')
  bar.build()
  const face=part(swivel,nose+' lamp housing',[0,.083,.35]),lamp=part(swivel,'Headlamp',[0,.083,.35])
  const h=height-r-.061
  face.panel(moped?paint:dark,0,h,-.142,.368,.175,.155,.05)
  if(nose==='Blade'){
   face.box(bright,0,h,-.06,.298,.065,.02)
   lamp.box(0xfffadc,0,h,-.043,.294,.062,.018)
  }else for(const s of nose==='Twin'?sides:[0]){
   const size=s?.086:.12
   face.disc(trim,s*.097,h,-.078,size,.124,'z')
   face.disc(bright,s*.097,h,-.01,size*.8,.03,'z')
   lamp.disc(0xfffadc,s*.097,h,.01,size*.8,.02,'z')
   if(!s)for(const y of [-.049,0,.049])face.box(dark,0,h+y,.027,.203,.012,.014)
  }
  face.build();lights.push([lamp.build(lit),'lights'])
  for(const s of sides){
   const signal=part(swivel,'Front signal '+s,[s*.1,.085,.24])
   signal.disc(amber,s*.196,h-.037,-.11,.035,.084,'z',10)
   signal.build()
   const blink=part(swivel,'Blink '+s,[s*.1,.085,.24])
   blink.disc(0xffc230,s*.196,h-.037,-.06,.035,.01,'z',10)
   lights.push([blink.build(lit),'indicator',s])
  }
 }
 const motor=part(shell,'Power unit',[.29,-.065,0])
 if(moped){
  motor.side(dark,0,.316,[[-.674,.255],[-.541,.46],[-.037,.454],[.047,.23],[-.494,.17]])
  motor.disc(steel,0,.296,-.296,.102,.341)
 }else{
  motor.disc(dark,0,.429,.025,.151,.387)
  for(const s of sides){
   for(let i=0;i<6;i++)motor.box(i%2?steel:dark,0,.516+i*.032,.064+s*(.11+i*.018),.353,.031,.169,s*.4)
   motor.disc(steel,s*.189,.427,.023,.107,.026)
   motor.disc(dark,s*.21,.427,.023,.077,.02)
   motor.disc(trim,s*.227,.427,.023,.038,.021)
  }
 }
 motor.build()
 const panels=part(shell,moped?'Step-through fairing':'Fuel tank',[0,.255,.045])
 if(moped){
  panels.side(paint,0,.409,[[-.741,.466],[-.642,.62],[-.528,.68],[-.084,.67],[.017,.565],[.047,.323],[-.31,.335],[-.566,.401]])
  panels.side(paint,0,.407,[[-.09,.315],[.23,.315],[.394,.685],[.452,.704],[.35,.278],[.223,.2],[-.115,.206]])
  panels.box(dark,0,.322,.139,.407,.024,.291)
  if(!logo)for(const s of sides)panels.box(trim,s*.206,.513,-.342,.019,.035,.52,.087)
 }else{
  panels.side(paint,0,.39,[[-.114,.77],[.041,.927],[.32,.961],[.464,.874],[.394,.71],[.066,.657]])
  panels.disc(steel,0,.951,.196,.071,.028,'y')
  for(const s of sides){
   if(!logo){
    panels.side(trim,s*.197,.015,[[.011,.827],[.345,.874],[.411,.828],[.082,.76]])
    panels.disc(dark,s*.208,.813,.221,.048,.017,'x',8)
   }
   panels.disc(steel,s*.282,.333,-.026,.026,.164)
  }
  panels.side(paint,0,.291,[[-.745,.779],[-.261,.702],[-.207,.584],[-.463,.619],[-.791,.715]])
 }
 panels.build()
 const saddle=part(shell,'Saddle',[0,.34,-.19])
 saddle.panel(trim,0,moped?.691:.756,-.315,.346,.064,.554,.079)
 saddle.panel(moped?0x704333:dark,0,moped?.737:.804,-.315,.36,.082,.563,.086)
 saddle.build()
 const pipe=part(shell,'Exhaust',[-.41,0,-.11])
 if(moped)pipe.tube(steel,-.197,.328,-.151,.293,-.35,.032)
 else{
  pipe.tube(steel,-.197,.393,.168,.21,.087,.032)
  pipe.tube(steel,-.197,.21,.087,.293,-.35,.032)
 }
 pipe.tube(dark,-.197,.269,-.215,.374,-base-.047,.064)
 pipe.disc(steel,-.197,.374,-base-.047,.064,.045,'z')
 pipe.disc(black,-.197,.374,-base-.075,.045,.02,'z')
 pipe.build()
 const rear=part(shell,'Rear light',[0,.08,-.27]),brake=part(shell,'Brake',[0,.08,-.27])
 const y=moped?.577:.722
 rear.box(dark,0,y,-base-.056,.275,.116,.112)
 rear.box(red,0,y,-base-.117,.184,.075,.023)
 rear.box(bright,0,y-.116,-base-.087,.151,.086,.027)
 brake.box(0xff3226,0,y,-base-.133,.183,.074,.012)
 for(const s of sides){
  rear.box(amber,s*.121,y,-base-.117,.042,.067,.024)
  const flash=part(shell,'Rear signal '+s,[0,.08,-.27])
  flash.box(0xffc230,s*.121,y,-base-.133,.042,.067,.012)
  lights.push([flash.build(lit),'indicator',s])
 }
 rear.build();lights.push([brake.build(lit),'stop'])
 if(roof!=='Clean'){
  const rack=part(shell,'Carrier',[0,.28,-.35])
  for(const s of sides)rack.tube(steel,s*.123,y,-base+.137,y+.133,-base-.16,.017)
  for(let i=-2;i<=2;i++)rack.box(steel,0,y+.132,-base-.118+i*.061,.366,.024,.035)
  rack.build()
  if(roof==='Case'){
   const box=part(shell,'Top case',[0,.55,-.41])
   box.panel(dark,0,y+.248,-base-.123,.401,.207,.302,.048)
   box.panel(paint,0,y+.38,-base-.123,.411,.064,.312,.044)
   box.box(trim,0,y+.313,-base-.279,.19,.041,.017)
   box.build()
  }
 }
 function animate(frame,time,dt){
  const speed=frame.speed||0,ease=1-Math.exp(-12*dt)
  const steer=-(frame.steer||0)*spec[4]/(1+.004*speed**2)
  bank.rotation.z+=(T.MathUtils.clamp(-steer*Math.abs(speed)*.088,-.42,.42)-bank.rotation.z)*ease
  for(const a of steering){
   if(a.front)a.swivel.rotation.y+=(steer-a.swivel.rotation.y)*ease
   a.wheel.rotation.x+=speed*dt/r
  }
  setLights(lights,frame,time)
 }
 animate({},0,0)
 return {bank,shell,steering,hinges:[],panels:shell.children.filter(o=>o.material===finish),height:height+.2,animate,
  dispose(){root.traverse(o=>o.geometry?.dispose());root.clear()}}
}
// Open two-seat chassis. The wheel hubs, half doors and deck lids use the
// same animation controls as the enclosed cars.
function recreation(shell,design,{paint,trim,nose,roof}){
 const cart=design.body==='Golf cart',base=design.wheelbase/2,r=design.radius
 const top=cart?1.92:1.76,end=cart?1.29:1.53,edge=cart?.708:.787
 const deck=cart?.265:.415,belt=cart?.715:.875,front=cart?.64:.83
 const hinges=[],lights=[]
 const frame=part(shell,'Floor pan',[0,-.34,0])
 frame.panel(dark,0,deck,0,1.28,.123,end*2-.16,.16)
 frame.box(black,0,deck+.135,-.28,1.24,.255,.59)
 frame.box(paint,0,(deck+belt)/2,-base,cart?.95:1.18,belt-deck,.73)
 frame.box(paint,0,(deck+belt)/2,base,cart?.93:1.07,belt-deck,.72)
 frame.panel(dark,0,.894,.56,1.36,.14,.255)
 for(const s of sides){
  frame.box(dark,s*(edge-.05),deck+.03,0,.105,.1,1.18)
  frame.box(steel,s*(edge+.012),deck-.016,0,.055,.04,1.05)
  frame.box(dark,0,r,s*base,design.track,.085,.102)
  frame.box(dark,0,deck+.16,s*end,1.41,.115,.12)
 }
 frame.build()
 const cage=part(shell,cart?'Canopy uprights':'Safety cage',[0,.42,0])
 const upholstery=part(shell,cart?'Bench cushions':'Bucket seats',[0,.35,-.18])
 for(const s of sides){
  const x=s*.648
  cage.tube(dark,x,.89,front,top,.41,.035)
  cage.tube(dark,x,deck,-.61,top,-.61,.045)
  cage.tube(dark,x,top,-.61,top,.41,.044)
  if(!cart){
   cage.tube(paint,x,top,-.61,.84,-1.34,.049)
   cage.tube(paint,x,.44,-.58,.89,front,.036)
   cage.tube(paint,x,.44,.59,.86,-.57,.036)
  }
  cage.disc(dark,0,top,s>0?.41:-.61,.045,1.37)
  cage.box(black,s*.743,1.09,front-.09,.19,.107,.058)
  cage.box(steel,s*.743,1.09,front-.125,.156,.08,.015)
  const cushion=cart?trim:seat,y=cart?.61:.69
  upholstery.panel(cushion,s*.343,y,-.218,.668,.148,.53)
  upholstery.box(cushion,s*.343,y+.29,-.468,.655,.537,.14,-.13)
  if(!cart){
   upholstery.box(dark,s*.343,1.35,-.524,.36,.226,.173)
   for(const k of sides)upholstery.box(trim,s*.343+k*.13,1.033,-.373,.049,.461,.035,-.13)
  }
  const gate=part(shell,(s>0?'Left':'Right')+' half door',[s*.49,0,0],[s*edge,belt,.47])
  gate.box(paint,s*(edge-.035),belt-.155,0,.07,.414,.97)
  gate.box(trim,s*edge,belt+.051,0,.079,.036,.985)
  gate.box(dark,s*edge,belt+.005,-.334,.088,.032,.158)
  hinges.push({side:s,front:true,hinge:gate.build()})
  const axle=part(shell,(s>0?'Left':'Right')+' running gear',[s*.25,-.12,0])
  for(const f of sides){
   const z=f*base
   axle.panel(paint,s*design.track/2,2*r+.076,z,cart?.31:.413,.078,2*r+.108)
   axle.box(dark,s*.52,2*r+.039,z,.32,.07,.12)
   if(!cart){
    axle.tube(steel,s*.733,r,z,.91,z-f*.225,.038)
    for(let j=0;j<6;j++)axle.disc(trim,s*.733,r+.12+j*.052,z-f*(.055+j*.024),.071,.024,'y',10)
   }
  }
  axle.build()
 }
 cage.build();upholstery.build()
 const glasswork=part(shell,'Windshield',[0,.24,.32])
 const y=cart?top-.04:1.28,z=front+(.41-front)*(y-.89)/(top-.89)
 glasswork.quad(glass,[-.642,.89,front],[.642,.89,front],[.642,y,z],[-.642,y,z])
 glasswork.build(glazing)
 if(cart||roof!=='Clean'){
  const cap=part(shell,cart?'Sun canopy':'Roof plate',[0,.74,0])
  cap.panel(trim,0,top+.04,-.09,1.534,.09,cart?1.92:1.22,.16)
  cap.build()
 }
 rack(shell,roof,top+.04,.49,-.69,trim)
 const dash=part(shell,'Steering column',[0,.16,.12])
 dash.tube(black,.366,.79,.55,1.042,.26,.035)
 dash.box(black,.366,.991,.552,.277,.12,.065)
 dash.box(steel,.366,.995,.516,.19,.064,.012)
 dash.build()
 const helm=joint(shell,'Steering wheel',.366,1.042,.26)
 const spokes=part(helm,'Wheel rim')
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  spokes.box(dark,.153*Math.cos(a),.153*Math.sin(a),0,.026,.089,.03,0,0,a)
 }
 spokes.box(black,0,0,0,.31,.038,.034);spokes.disc(trim,0,0,0,.05,.04,'z');spokes.build()
 const hoodPart=part(shell,'Bonnet',[0,.37,.28],[0,.959,.61])
 hoodPart.panel(paint,0,(belt+.956)/2,(end+.61)/2,cart?1.03:1.09,.095,end-.55,.091,Math.atan2(.956-belt,end-.61))
 const hood=hoodPart.build()
 const rear=part(shell,cart?'Basket gate':'Engine cover',[0,.24,-.49],[0,belt,cart?-end:-.67])
 if(cart){
  const carrier=part(shell,'Golf bag rack',[0,.13,-.24])
  carrier.panel(dark,0,belt,-.968,1.24,.094,.63)
  for(const s of sides){
   carrier.disc(s>0?trim:dark,s*.326,1.054,-.959,.153,.656,'y',10)
   carrier.disc(black,s*.326,1.375,-.959,.16,.072,'y',10)
   for(let i=-1;i<=1;i++){
    const x=s*.326+i*.078,h=1.64+i*.086
    carrier.disc(steel,x,(h+1.4)/2,-.962,.012,h-1.4,'y',8)
    carrier.box(dark,x+.025,h,-.962,.094,.056,.05,0,0,.24)
   }
  }
  carrier.build()
  rear.box(paint,0,belt+.156,-end,1.25,.297,.058)
  rear.box(dark,0,belt+.31,-end,1.29,.05,.077)
 }else{
  rear.panel(paint,0,belt+.05,-1.098,1.148,.086,.855)
  for(let i=0;i<6;i++)rear.box(black,0,belt+.106,-.86-i*.1,.78,.029,.044)
  const motor=part(shell,'Exhaust and engine',[0,-.13,-.5])
  for(const s of sides){
   motor.disc(steel,s*.339,.536,-1.457,.084,.451,'z')
   motor.disc(black,s*.339,.536,-1.688,.061,.022,'z')
   for(let i=0;i<4;i++)motor.box(steel,s*.294,.651+i*.048,-1.464,.413,.023,.191)
  }
  motor.build()
 }
 const tail=rear.build()
 const fascia=part(shell,'Front '+nose,[0,0,.44])
 fascia.box(dark,0,belt-.136,end,1.19,.214,.11)
 if(nose==='Blade')fascia.box(trim,0,belt-.131,end+.069,.647,.053,.033)
 if(nose==='Guard')fascia.disc(steel,0,belt-.021,end+.161,.034,1.267)
 for(const s of sides){
  if(nose==='Guard')fascia.tube(steel,s*.302,deck+.146,end+.06,belt-.021,end+.161,.036)
  const head=part(shell,'Headlamp '+s),brake=part(shell,'Brake '+s),signal=part(shell,'Indicator '+s),reverse=part(shell,'Reverse '+s)
  for(const x of nose==='Twin'?[.274,.461]:[.425]){
   fascia.disc(bright,s*x,belt-.136,end+.063,.083,.027,'z')
   head.disc(0xfff9ce,s*x,belt-.136,end+.08,.081,.016,'z')
  }
  fascia.box(red,s*.486,belt-.096,-end,.204,.098,.064)
  brake.box(red,s*.486,belt-.096,-end-.041,.201,.094,.02)
  reverse.box(bright,s*.318,belt-.096,-end-.041,.097,.064,.02)
  for(const f of sides)signal.box(amber,s*.583,belt-.136,f*(end+.059),.055,.072,.028)
  lights.push([head.build(lit),'head'],[brake.build(lit),'stop'],[signal.build(lit),'indicator',s],[reverse.build(lit),'reverse'])
 }
 fascia.build()
 return {hinges,hood,tail,helm,lights,top,truck:cart,doorLogo:{x:edge,y:belt-.16,z:0,w:.739}}
}
function setLights(lights,frame,time){
 for(const [mesh,key,s] of lights){
  mesh.visible=key==='indicator'?frame.indicator===-s&&time%1<.48:
   key==='stop'?!!(frame.brake||frame.handbrake):key==='reverse'?frame.speed<-.2:!!frame.lights
 }
}
function watercraft(root,design,{paint,trim,nose,rims,roof}){
 const jet=design.marine==='jet',cargo=design.marine==='cargo'
 const shell=joint(root,design.body,0,0,0)
 const [L,W,H]=jet?[1.49,.57,.36]:cargo?[3.02,1.21,.65]:[1.89,.76,.39]
 const metal=rims==='Alloy'?steel:rims==='Body'?paint:dark
 const hull=part(shell,'Planing hull',[0,-.28,0])
 // Each section runs from the keel through the chine to the rub rail.
 const sections=[[-L,W*.88,H],[-L*.76,W,H],[L*.44,W,H],[L*.78,W*.69,H*1.23],[L,W*.09,H*1.56]]
 for(let i=1;i<sections.length;i++){
  const [z,w,h]=sections[i-1],[v,b,k]=sections[i]
  for(const s of sides){
   const face=(c,...points)=>hull.quad(c,...(s>0?points:points.reverse()))
   const rise=t=>Math.max(0,t/L-.44)**2*H*2.5
   face(dark,[0,-.23+rise(z),z],[0,-.23+rise(v),v],[s*b,.03+rise(v),v],[s*w,.03+rise(z),z])
   face(paint,[s*w,.03+rise(z),z],[s*w,h,z],[s*b,k,v],[s*b,.03+rise(v),v])
   face(trim,[s*w*1.004,h-.046,z],[s*w*1.004,h,z],[s*b*1.004,k,v],[s*b*1.004,k-.046,v])
   face(cargo?0x536671:jet?dark:0xc3bca9,[s*w,h,z],[0,h,z],[0,k,v],[s*b,k,v])
  }
 }
 for(const [z,w,h] of [sections[0],sections.at(-1)]){
  const base=z<0?0:.784*H
  hull.box(paint,0,(base+h)/2,z,w*2,h-base,.025)
  hull.quad(dark,[-w,.03+base,z],[w,.03+base,z],[0,base-.23,z],[0,base-.23,z])
 }
 const panel=hull.build()
 const hullLogo={panel,x:W,y:H*.48,z:-L*.18,w:H*1.57}
 const deck=part(shell,'Deck fittings',[0,.35,0])
 const trimParts=part(shell,'Gunwales',[0,.18,0])
 const glasswork=part(shell,'Windscreen',[0,.52,.23])
 const lights=part(shell,'Navigation lights')
 const crates=[]
 let bars
 if(jet){
  deck.panel(paint,0,.48,.48,.85,.31,1.12,.22,.12)
  deck.panel(trim,0,.66,.49,.67,.12,.76,.16,.16)
  deck.panel(dark,0,.64,-.43,.49,.24,1.11,.14,-.1)
  deck.panel(seat,0,.785,-.43,.46,.102,1.07,.13,-.1)
  glasswork.box(glass,0,.848,.58,.55,.32,.025,-.55)
  bars=joint(shell,'Handlebars',0,.75,.24)
  const helm=part(bars,'Steering column',[0,.32,0])
  helm.tube(dark,0,0,0,.23,-.14,.056)
  helm.disc(steel,0,.23,-.14,.024,.69)
  for(const s of sides){
   helm.disc(black,s*.31,.23,-.14,.043,.2)
   trimParts.panel(trim,s*.47,.45,-.34,.1,.12,1.55,.047)
   deck.panel(black,s*.334,.39,-.45,.136,.032,1.22,.03)
  }
  helm.build()
 }else if(!cargo){
  // Segmented inflatable tubes curl inward around the bow.
  for(const s of sides){
   const tube=part(shell,'Inflatable collar '+s,[s*.34,.12,0])
   tube.disc(paint,s*.752,.51,-.41,.19,2.84,'z',14)
   tube.disc(dark,s*.752,.51,-1.845,.16,.055,'z')
   for(const z of [-1.49,-.66,.36,.96])tube.disc(trim,s*.752,.51,z,.198,.065,'z',14)
   const arc=t=>[s*.752*Math.cos(t),.51+.105*Math.sin(t),1.01+.84*Math.sin(t)]
   function ring(t,a){
    const [x,y,z]=arc(t),r=.19*Math.cos(a)
    return [x+s*r*Math.cos(t),y+.19*Math.sin(a),z+r*Math.sin(t)]
   }
   for(let i=0;i<12;i++)for(let j=0;j<14;j++){
    const u=i*Math.PI/24,v=(i+1)*Math.PI/24,a=j*Math.PI/7,b=(j+1)*Math.PI/7
    tube.quad(i===5?trim:paint,ring(u,a),ring(u,b),ring(v,b),ring(v,a))
   }
   tube.tube(black,s*.76,.73,-1.19,.73,.58,.021)
   for(const z of [-1.2,-.3,.59])tube.box(black,s*.76,.7,z,.086,.083,.11)
   tube.build()
  }
  for(const z of [-.44,.44]){
   deck.panel(0xb17e50,0,.545,z,1.25,.073,.31,.04)
   for(const s of sides)deck.box(steel,s*.47,.46,z,.08,.14,.19)
  }
  deck.tube(dark,.3,.57,-1.81,.63,-.79,.034)
  deck.panel(trim,0,.59,1.25,.92,.125,.46,.16)
 }else{
  const cabin=part(shell,'Wheelhouse',[0,.78,.38])
  cabin.panel(bright,0,.95,1.12,1.97,.62,1.69,.13)
  cabin.panel(trim,0,2.26,1.08,2.1,.135,1.95,.1)
  cabin.panel(dark,0,2.35,1.08,1.96,.06,1.78,.08)
  cabin.disc(steel,0,2.61,1.28,.034,.54,'y')
  cabin.disc(trim,0,2.89,1.28,.093,.1,'y')
  cabin.disc(black,.46,1.32,1.57,.167,.045,'z')
  for(const s of sides){
   cabin.panel(seat,s*.46,1.22,1.05,.55,.16,.42)
   for(const z of [.36,1.1,1.87])cabin.box(paint,s*.921,1.71,z,.09,.97,.095)
   glasswork.box(glass,s*.923,1.71,1.1,.03,.92,1.51)
   trimParts.box(paint,s*1.143,.83,-1.31,.128,.39,3.27)
   for(const z of [-2.63,-1.48,-.33]){
    trimParts.box(trim,s*1.145,.86,z,.15,.46,.105)
    trimParts.disc(black,s*1.232,.57,z,.205,.09,'x',14)
    trimParts.disc(steel,s*1.237,.57,z,.092,.1)
   }
  }
  for(const z of [.35,1.87]){
   glasswork.box(glass,0,1.71,z,1.85,.92,.032)
   cabin.box(paint,0,1.71,z,.08,.94,.07)
  }
  cabin.build()
  for(let i=0;i<6;i++){
   const crate=part(shell,'Freight '+(i+1),[0,.58,0])
   const x=i%2?.49:-.49,z=-.33-Math.floor(i/2)*.96
   crate.panel([0xcb753b,0x4a877e,0xe9b14c][i%3],x,1.09,z,.85,.86,.84,.04)
   for(const u of [-.26,.26])crate.box(0x413c35,x+u,1.09,z,.054,.88,.856)
   crates.push(crate.build())
  }
 }
 const back=jet?-1.18:cargo?-2.73:-1.35
 if(roof==='Locker')deck.panel(metal,0,H+.16,back,W*.93,.31,.44,.065)
 if(roof==='Rails')for(const s of sides){
  const x=s*W*.78
  for(const z of [back-.12,back+.37])deck.disc(steel,x,H+.17,z,.025,.34,'y')
  deck.tube(steel,x,H+.34,back-.12,H+.34,back+.37,.031)
 }
 for(const s of sides){
  trimParts.disc(steel,s*W*.65,H+.036,-L*.91,.043,.164,'z')
  lights.box(s>0?red:0x23ff8d,s*W*.87,H+.057,L*.39,.084,.07,.115)
 }
 for(const s of nose==='Beam'?[0]:sides){
  const x=s*W*.25,z=L*.834,y=H*1.37,r=nose==='Flood'?.104:.066
  deck.disc(black,x,y,z,r+.027,.135,'z')
  lights.disc(bright,x,y,z+.074,r,.025,'z')
 }
 deck.build();trimParts.build()
 if(jet||cargo)glasswork.build(glazing)
 const lamps=lights.build(lit)
 const drive=joint(shell,jet?'Jet nozzle':'Outboard',0,.08,-L-.05)
 const engine=part(drive,'Drive housing',[0,0,-.48])
 if(!jet){
  engine.panel(metal,0,H+.13,-.16,W*.56,H+.19,.47,.09)
  engine.box(trim,0,H+.17,-.16,W*.58,.065,.485)
  engine.box(dark,0,.05,-.14,.14,.65,.19)
 }else engine.disc(metal,0,0,-.07,.135,.2,'z')
 engine.build()
 const rotor=joint(drive,jet?'Impeller':'Propeller',0,jet?0:-.22,-.205)
 const blades=part(rotor,'Blades',[0,0,-.25])
 blades.disc(steel,0,0,0,.045,.15,'z')
 for(let j=0;j<3;j++){
  const a=j*Math.PI*2/3,r=jet?.072:.105
  blades.box(steel,r*Math.cos(a),r*Math.sin(a),0,r*1.5,.062,.034,0,.35,a)
 }
 blades.build()
 return {shell,hullLogo,rotor,crates,steering:[],hinges:[],panels:[],height:cargo?2.95:1,
  animate(frame,time,dt){
   const steer=frame.steer||0,speed=frame.speed||0
   lamps.visible=!!frame.lights
   drive.rotation.y=-steer*.5
   if(bars)bars.rotation.y=steer*.56
   rotor.rotation.z+=speed*dt*(jet?7:4)
   shell.rotation.z=steer*Math.min(1,Math.abs(speed)*.09)*(jet?.26:.065)
   shell.rotation.x=-Math.min(.09,Math.abs(speed)*.006)
   const load=frame.load??(Object.values(frame.hold?.goods||{}).reduce((a,b)=>a+b,0)+(frame.hold?.orders||[]).reduce((a,b)=>a+(b.qty||0),0))
   crates.forEach((crate,i)=>crate.visible=load>i*8)
  },
  dispose(){root.traverse(o=>o.geometry?.dispose());root.clear()}}
}

function rescueBoat(root,{paint,trim,nose,rims,roof}){
 const shell=joint(root,'Rescue launch',0,0,0)
 const hull=part(shell,'Rescue hull',[0,-.28,0])
 // Matched keel, chine and gunwale sections taper up to a raised bow.
 const stations=[[-2.22,.94,.52],[-1.67,1.07,.56],[1.03,1.07,.56],[1.88,.71,.69],[2.52,.09,.89]]
 for(let i=1;i<stations.length;i++){
  const [a,w,y]=stations[i-1],[b,u,h]=stations[i]
  for(const s of sides){
   hull.quad(dark,[0,-.28,a],[s*w,.09,a],[s*u,.09,b],[0,-.28,b])
   const flank=[[s*w,.09,a],[s*w,y,a],[s*u,h,b],[s*u,.09,b]]
   hull.quad(paint,...(s>0?flank:flank.reverse()))
   hull.quad(trim,[s*w,y,a],[0,y,a],[0,h,b],[s*u,h,b])
  }
 }
 for(const [z,w,y] of [stations[0],stations.at(-1)]){
  hull.box(paint,0,y/2,z,w*2,y,.04)
  hull.quad(dark,[-w,.09,z],[w,.09,z],[.04,-.28,z],[-.04,-.28,z])
 }
 hull.build()
 const pontoons=part(shell,'Rub rails',[0,.12,0])
 const bridge=part(shell,'Wheelhouse',[0,.38,0])
 const screen=part(shell,'Bridge glass',[0,.27,.3])
 const navigation=part(shell,'Navigation lamps')
 const props=[]
 for(const s of sides){
  pontoons.disc(dark,s*1.015,.633,-.311,.15,3.46,'z',12)
  for(let j=-1;j<=1;j++)pontoons.disc(paint,s*1.015,.633,j*1.04-.31,.158,.066,'z',12)
  for(const z of [-.22,-1.12]){
   bridge.box(dark,s*.47,.76,z,.6,.37,.51)
   bridge.box(seat,s*.47,1.14,z-.26,.59,.52,.1)
  }
  bridge.tube(steel,s*.74,1.22,.67,2.04,.44,.04)
  bridge.tube(steel,s*.74,.59,-.73,2.04,-.73,.04)
  screen.side(glass,s*.74,.017,[[.64,1.31],[.44,1.99],[-.72,1.99],[-.72,1.31]])
  navigation.box(s>0?red:0x23ff8d,s*.801,2.105,-.14,.106,.069,.17)
  const drive=joint(shell,'Outboard '+s,s*.58,.36,-2.27)
  const motor=part(drive,'Engine '+s,[0,.1,-.4])
  motor.panel(rims==='Steel'?steel:rims==='Trail'?paint:dark,0,.18,0,.48,.61,.46)
  motor.box(black,0,-.34,0,.129,.59,.17)
  motor.build()
  const prop=part(drive,'Propeller '+s,[0,0,-.28],[0,-.57,-.132])
  for(let j=0;j<3;j++){
   const a=j*2*Math.PI/3
   prop.box(steel,.11*Math.cos(a),-.57+.11*Math.sin(a),-.132,.183,.072,.052,0,.2,a)
  }
  props.push([drive,prop.build()])
 }
 pontoons.build()
 bridge.panel(paint,0,1.037,.535,1.56,.55,.445)
 bridge.panel(trim,0,2.04,-.15,1.72,.094,1.54)
 bridge.disc(dark,.47,1.241,.258,.159,.04,'z')
 bridge.build()
 screen.box(glass,0,1.647,.554,1.476,.716,.021,-.305)
 screen.build(glazing)
 const lamps=navigation.build(lit)
 const bow=part(shell,'Bow lights')
 for(const s of sides)bow.disc(bright,s*(nose==='Twin'?.38:.22),.84,1.89,nose==='Guard'?.133:.091,.108,'z')
 bow.build()
 rack(shell,roof,2.04,.48,-.78,trim)
 return {shell,steering:[],hinges:[],panels:[],height:2.36,
  animate(frame,time,dt){
   lamps.visible=!!frame.lights
   for(const [motor,rotor] of props){
    motor.rotation.y=-(frame.steer||0)*.47
    rotor.rotation.z+=(frame.speed||0)*dt*4
   }
  },
  dispose(){root.traverse(o=>o.geometry?.dispose());root.clear()}}
}

function emergencyRig(rig,design,kit){
 const {shell}=rig,kind=design.response,police=kind==='police',fire=kind==='fire',boat=kind==='rescue'
 const y=boat?2.22:rig.height+.114,z=boat?.37:fire?.304:kind==='ambulance'?.398:.057
 const fittings=part(shell,'Response equipment',[0,.32,0])
 const strobes=[],redFlash=0xff302c,blueFlash=0x287eff
 if(police)for(const {hinge,side,front} of rig.hinges){
  const stripe=part(hinge,'Reflective stripe')
  stripe.box(kit.trim,side*.045,.423,-.424,.013,.052,.821)
  if(!front)for(let j=0;j<3;j++)stripe.box(kit.trim,side*.046,.307,-.22-j*.15,.014,.154,.086,-.4)
  stripe.build()
 }
 fittings.panel(black,0,y,z,1.475,.092,.274)
 for(const s of sides){
  const flash=part(shell,'Emergency flash '+s,[s*.15,.4,0])
  const color=police&&s<0?blueFlash:boat&&s>0?blueFlash:redFlash
  for(let j=0;j<4;j++){
   const x=s*(.13+j*.167)
   fittings.box(j===0?steel:color,x,y+.079,z,.149,.096,.211)
   flash.box(j===0?0xffffff:color,x,y+.079,z,.155,.107,.225)
  }
  if(!boat){
   flash.box(color,s*.247,.743,2.12,.235,.068,.035)
   flash.box(color,s*.583,.988,-2.06,.251,.054,.034)
  }else flash.box(color,s*.77,1.103,.55,.078,.165,.16)
  strobes.push(flash.build(lit))
  if(police){
   fittings.box(dark,s*.651,.637,2.135,.076,.55,.091)
   fittings.box(steel,0,.637+s*.143,2.139,1.31,.062,.061)
  }
 }
 let operate
 if(kind==='ambulance'){
  for(const s of sides){
   fittings.box(kit.trim,s*.88,1.558,-1.502,.032,.423,.145)
   fittings.box(kit.trim,s*.88,1.558,-1.502,.032,.145,.423)
   fittings.box(amber,s*.877,1.923,-1.728,.058,.104,.177)
  }
  const bed=part(shell,'Roll-out stretcher',[0,.2,-.8],[0,0,-1.141])
  bed.panel(steel,0,.871,-1.141,.679,.082,1.444)
  bed.panel(0x2bacba,0,.974,-1.141,.619,.128,1.398)
  bed.panel(bright,0,1.08,-.644,.51,.105,.298)
  for(const s of sides){
   bed.box(amber,s*.31,1.041,-1.141,.041,.087,1.348)
   bed.box(dark,0,1.045,-1.235+s*.22,.61,.024,.06)
  }
  const cot=bed.build()
  operate=v=>{cot.position.z=-1.141-1.54*Math.max(0,(v-.45)/.55)}
 }else if(fire){
  const pump=part(shell,'Pump compartments',[0,.18,-.51])
  pump.panel(kit.paint,0,1.272,-1.236,1.794,.873,1.438)
  for(const s of sides){
   pump.box(steel,s*.902,1.31,-1.237,.036,.539,1.251)
   for(let i=0;i<6;i++)pump.box(dark,s*.924,1.114+i*.078,-1.237,.014,.014,1.235)
   pump.box(kit.trim,s*.91,1.64,-1.236,.032,.092,1.396)
   pump.box(steel,s*.552,1.78,-1.241,.057,.07,1.48)
   pump.disc(dark,s*.934,1.126,-.86,.108,.075)
   pump.disc(amber,s*.98,1.126,-.86,.073,.042)
  }
  for(let j=0;j<7;j++)pump.box(steel,0,1.78,-.612-j*.21,1.087,.039,.046)
  pump.disc(dark,0,1.89,-1.032,.231,.177,'y')
  pump.build()
  const turret=joint(shell,'Monitor',0,2.012,-1.032)
  const barrel=part(turret,'Water cannon',[0,.48,0])
  barrel.tube(kit.paint,0,0,0,.36,.964,.099)
  barrel.disc(steel,0,.36,.964,.138,.21,'z')
  barrel.build()
  const spray=part(turret,'Water stream')
  for(let i=0;i<38;i++){
   const a=i/38,b=(i+1)/38
   spray.tube(i%3?0x88dfff:0xecffff,0,.36+5*a-7.45*a*a,1.062+13*a,.36+5*b-7.45*b*b,1.062+13*b,.052+.04*a)
  }
  const jet=spray.build(lit)
  operate=(v,t,frame)=>{
   jet.visible=v>.5
   const [angle,range]=frame.stream||[v*.54*Math.sin(t*.93),14.062]
   turret.rotation.y=angle
   jet.scale.z=(range-1.062)/13
   jet.position.z=1.062*(1-jet.scale.z)
  }
 }else if(boat){
  const ladder=part(shell,'Stern rescue ladder',[0,0,-.68],[0,.61,-2.264])
  for(const s of sides)ladder.box(steel,s*.233,1.161,-2.264,.053,1.186,.053)
  for(let i=0;i<5;i++)ladder.box(amber,0,.783+i*.225,-2.264,.49,.048,.07)
  const steps=ladder.build()
  operate=v=>{steps.rotation.x=-v*2.94}
 }else if(design.base==='Wagon'){
  const board=part(shell,'Traffic advisory board',[0,.47,-.41],[0,1.855,-1.55])
  board.box(black,0,2.058,-1.55,1.42,.419,.077)
  const sign=board.build()
  const leds=part(sign,'Amber arrow')
  for(let i=-5;i<=5;i++)leds.box(amber,i*.109,.207,-.049,.081,.058,.019)
  for(const s of sides)for(let j=1;j<=2;j++)leds.box(amber,.545-.105*j,.207+s*.069*j,-.049,.093,.049,.02)
  const arrow=leds.build(lit)
  operate=(v,t)=>{sign.rotation.x=(1-v)*half;arrow.visible=v>.8&&t%1<.75}
 }else{
  const spot=joint(shell,'Searchlight',.89,1.34,.743)
  const housing=part(spot,'Lamp housing')
  housing.disc(dark,0,0,0,.137,.192,'z')
  housing.box(steel,0,-.143,0,.039,.217,.05)
  housing.build()
  const lens=part(spot,'Spot beam')
  lens.disc(bright,0,0,.1,.113,.021,'z')
  const bulb=lens.build(lit)
  operate=(v,t)=>{spot.rotation.y=v*Math.atan2(Math.sin(t*1.6)*12,22);bulb.visible=v>.2}
 }
 fittings.build()
 const animate=rig.animate
 let extension=0
 rig.animate=(frame,t,dt)=>{
  extension=Math.max(0,Math.min(1,extension+(frame.equipment?1:-1)*dt*1.18))
  animate(kind==='ambulance'&&extension>0?{...frame,tail:true}:frame,t,dt)
  const phase=Math.floor(t*10)%8
  strobes.forEach((mesh,i)=>mesh.visible=!!frame.emergency&&Math.floor(phase/4)===i&&phase%2===0)
  operate(extension,t,frame)
 }
 rig.animate({},0,0)
 return rig
}
// Ambient road traffic only. Bake the neutral pose once per paint variant.
// Glass, logos and animated signal lamps stay on their original pivots.
const trafficBodies=new Map()
// Ambient cars have no separate pedestrian rig. Share geometry across the fleet.
const driverShapes=new Map()
export function trafficDriver(shell,variant){
 if(driverShapes.has(variant)){
  const driver=driverShapes.get(variant).clone()
  driver.visible=true
  shell.add(driver)
  return driver
 }
 const taxi=variant==='taxi'
 const skin=taxi?0xb47852:[0xc28a64,0x89563e,0xe4b189][variant]
 const jacket=taxi?0x274866:[0x256970,0x985133,0x345482][variant]
 const p=part(shell,'Seated driver')
 p.box(jacket,.422,.886,.046,.36,.406,.22,-.1)
 p.box(skin,.422,1.155,.07,.218,.24,.207)
 p.box(dark,.422,1.274,.055,.23,.074,.224)
 p.box(dark,.422,1.184,-.032,.226,.148,.06)
 if(taxi)p.box(0xe6a622,.422,1.271,.15,.24,.032,.17)
 for(const side of sides){
  p.box(black,.422+side*.052,1.164,.176,.027,.022,.012)
  p.box(jacket,.422+side*.185,.955,.181,.095,.1,.32,-.13,side*-.22)
  p.box(skin,.422+side*.147,.989,.36,.085,.085,.105)
 }
 const driver=p.build()
 driverShapes.set(variant,driver)
 return driver
}
export function trafficBody(root,key){
 const parts=[]
 root.traverseVisible(o=>{if(o.isMesh&&o.material===finish)parts.push(o)})
 if(!parts.length)return
 if(!trafficBodies.has(key)){
  root.updateMatrixWorld(true)
  const geometry=new T.BufferGeometry(),inverse=root.matrixWorld.clone().invert()
  const count=parts.reduce((n,p)=>n+p.geometry.attributes.position.count,0)
  for(const name of ['position','normal','color']){
   const joined=new T.BufferAttribute(new Float32Array(count*3),3)
   let offset=0
   for(const part of parts){
    const attr=part.geometry.attributes[name].clone()
    const local=new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld)
    if(name==='position')attr.applyMatrix4(local)
    if(name==='normal')attr.applyNormalMatrix(new T.Matrix3().getNormalMatrix(local))
    joined.array.set(attr.array,offset)
    offset+=attr.array.length
   }
   geometry.setAttribute(name,joined)
  }
  trafficBodies.set(key,geometry)
 }
 const body=new T.Mesh(trafficBodies.get(key),finish)
 body.castShadow=body.receiveShadow=true
 body.visible=false
 root.add(body)
 return camera=>{
  const far=root.position.distanceToSquared(camera.position)>(body.visible?42:50)**2
  if(body.visible===far)return
  body.visible=far
  for(const part of parts)part.visible=!far
 }
}
function salvage(rig,kit){
 const {shell,hood}=rig,van=kit.body==='Van',bed=kit.body==='Bed'
 const rust=kit.finish==='Rust',patch=kit.finish!=='Factory'
 const iron=rust?0x8b4932:kit.trim,accent=rust?0xc47b44:0xe8b84b
 const plates=part(shell,'Salvage frame',[0,-.25,0])
 for(const s of sides){
  plates.box(iron,s*.89,.344,0,.123,.12,1.56)
  for(let j=-2;j<=2;j++)plates.disc(steel,s*.957,.344,j*.29,.022,.022,'x',6)
  if(patch){
   plates.box(s>0?iron:accent,s*.89,.837,-1.276,.038,.179,.89)
   for(let j=0;j<4;j++)plates.box(dark,s*.913,.84,-1.58+j*.19,.016,.141,.05,.36)
  }
 }
 plates.build()
 const motor=part(hood,'Engine '+kit.engine,[0,.44,0])
 if(patch)motor.box(iron,-.405,1.047,1.42,.28,.055,.74)
 if(kit.engine==='Turbo'){
  motor.panel(dark,0,1.123,1.45,.58,.235,.52,.065)
  for(let i=-1;i<=1;i++){
   motor.disc(steel,.16*i,1.15,1.721,.077,.061,'z')
   motor.disc(black,.16*i,1.15,1.756,.058,.018,'z')
  }
 }else if(kit.engine==='Diesel'){
  for(const s of sides){
   motor.disc(iron,s*.738,1.28,1.02,.058,.74,'y')
   motor.disc(steel,s*.738,1.65,1.02,.07,.12,'y')
   motor.disc(black,s*.738,1.712,1.02,.047,.009,'y')
  }
 }else for(let i=0;i<4;i++)motor.box(steel,.19,1.045,1.21+i*.1,.29,.042,.055)
 motor.build().position.copy(hood.position).multiplyScalar(-1)
 if(kit.module!=='Bare'){
  const boxes=part(shell,'Salvage '+kit.module,[0,.43,-.45])
  const y=van?2.18:bed?1.01:1.18,z=van?-1.15:-1.39
  for(const s of sides){
   boxes.panel(kit.module==='Battery'?dark:0xaf7544,s*.336,y,z,.622,.401,.633,.045)
   for(const f of sides)boxes.box(iron,s*.336+f*.186,y,z,.053,.424,.651)
   boxes.box(kit.module==='Battery'?0x44edec:accent,s*.336,y,z-.324,.244,.068,.015)
  }
  boxes.build()
 }
}

function military(root,rig,name,kit){
 const {shell}=rig,{trim,paint}=kit
 const armor=part(shell,'Composite armor',[0,.24,0])
 if(name==='Shrike'){
  for(const s of sides){
   armor.box(paint,s*1.56,1.215,.03,1.55,.126,.79,0,-s*.2)
   armor.box(trim,s*2.29,1.283,.15,.08,.32,.72)
   armor.disc(dark,s*1.79,.92,0,.255,1.38,'z',12)
   armor.disc(trim,s*1.79,.92,.603,.269,.08,'z',12)
   for(let i=0;i<6;i++)armor.disc(black,s*1.79+.149*Math.cos(i*1.047),.92+.149*Math.sin(i*1.047),.7,.057,.03,'z',8)
  }
  armor.disc(dark,0,.55,2.24,.224,.29,'y')
  armor.disc(glass,0,.52,2.45,.116,.103,'z')
  armor.build()
  return
 }
 const tank=name==='Tank',rollers=[],treads=[]
 if(tank){
  armor.panel(paint,0,1.12,-1.23,1.91,.56,1.49,.15)
  armor.panel(trim,0,1.44,-1.14,1.86,.19,1.54,.08)
  for(let j=0;j<7;j++)armor.box(black,0,1.54,-1.81+j*.065,1.32,.035,.038)
 }
 for(const s of sides){
  armor.panel(paint,s*.934,.956,-1.33,.24,.49,1.24,.065)
  armor.panel(paint,s*.934,.956,1.37,.24,.49,1.18,.065)
  for(const z of [-1.66,-1.32,-.98,1.1,1.44,1.78])armor.box(trim,s*1.06,1.03,z,.052,.24,.29)
  armor.box(trim,s*.86,1.215,.585,.125,.52,.113,-.43)
  if(tank)armor.box(paint,s*.855,1.45,-.977,.16,.43,1.46)
  armor.box(trim,s*.941,.738,0,.224,.17,3.94)
  for(let i=-3;i<=3;i++){
   armor.box(i%2?paint:trim,s*1.033,.744,i*.531,.071,.202,.49)
   armor.disc(steel,s*1.075,.744,i*.531,.025,.02,'x',6)
  }
  for(const z of tank?[-1.35,-.81,-.27,.27,.81,1.35]:[0]){
   const wheel=joint(root,'Road roller',s*.92,tank?.32:.355,z)
   const hub=part(wheel,'Armored hub',[s*.55,0,0])
   hub.disc(rubber,0,0,0,tank?.258:.355,.28)
   hub.disc(paint,s*.145,0,0,.196,.052)
   hub.disc(dark,s*.174,0,0,.09,.024)
   for(let j=0;j<6;j++)hub.disc(steel,s*.193,.134*Math.sin(j*1.047),.134*Math.cos(j*1.047),.018,.02,'x',6)
   hub.build()
   rollers.push(wheel)
  }
  if(tank){
   const links=joint(root,'Crawler track',s*.92,.3342,0)
   const shoe=part(links,'Tread link')
   shoe.box(dark,0,0,0,.38,.055,.167)
   shoe.box(steel,0,.031,0,.341,.022,.034)
   const original=shoe.build()
   for(let i=0;i<40;i++){
    const link=i?original.clone():original
    if(i)links.add(link)
    treads.push({link,i})
   }
  }
 }
 armor.panel(paint,0,.565,2.092,1.78,.342,.195,.07)
 for(let j=-3;j<=3;j++)armor.box(black,j*.123,.577,2.18,.072,.199,.02)
 armor.panel(trim,0,tank?1.596:1.696,tank?-.585:-.64,1.89,.142,tank?2.06:2.36,.06)
 const turret=joint(shell,tank?'Turret':'Observation cupola',0,tank?1.78:1.84,tank?-.45:-.56)
 const cap=part(turret,'Faceted turret',[0,.62,0])
 cap.disc(trim,0,0,0,tank?.76:.43,.215,'y',10)
 cap.panel(paint,0,.206,0,tank?1.58:.81,.403,tank?1.46:.78,.16)
 cap.disc(trim,.16,.452,-.12,.257,.08,'y',10)
 cap.box(glass,.16,.49,.092,.274,.078,.064)
 if(!tank){
  cap.disc(dark,0,.218,.734,.073,.819,'z')
  cap.disc(steel,0,.218,1.06,.091,.165,'z')
 }
 if(tank){
  cap.panel(trim,0,-.053,0,1.84,.18,1.73,.08)
  for(const s of sides)for(const z of [-.51,-.17,.17,.51])cap.panel(paint,s*.796,.179,z,.154,.282,.295,.04)
  cap.disc(trim,0,.203,1.47,.11,2.09,'z')
  cap.disc(paint,0,.203,1.029,.18,.85,'z')
  cap.disc(dark,0,.203,2.46,.148,.295,'z')
  cap.disc(black,0,.203,2.615,.087,.02,'z')
 }
 cap.build()
 armor.build()
 const animate=rig.animate
 let travel=0
 const straight=2.7,bend=Math.PI*.29,loop=2*(straight+bend)
 rig.animate=(frame,t,dt)=>{
  animate(frame,t,dt)
  const step=(frame.speed||0)*dt
  travel=(travel+step)%loop
  turret.rotation.y+=((frame.steer||0)*-.49-turret.rotation.y)*(1-Math.exp(-4*dt))
  for(const wheel of rollers)wheel.rotation.x+=step/(tank?.258:.355)
  for(const {link,i} of treads){
   const u=(travel+loop+i*loop/40)%loop,side=u<loop/2?1:-1,v=u%(loop/2)
   const a=Math.max(0,v-straight)/.29
   link.position.set(0,side*.29*Math.cos(a),side*(Math.min(v,straight)-1.35+.29*Math.sin(a)))
   link.rotation.x=a+(side<0?Math.PI:0)
  }
 }
 rig.animate({},0,0)
}

export function medicalFinch(root,pilot){
 const design={width:1.62,cabin:1.39,deck:.43,top:2.04,rotor:3.45,cargo:8,
  places:{driver:[-.4,.76,.63],passenger:[.4,.76,.63],rear:[0,.76,-.67]}}
 if(pilot!=null){
  design.cabin=1.55
  design.places={driver:[-.4,.76,.63],passenger:[.4,.76,.63],
   left:[-.4,.76,-.14],right:[.4,.76,-.14],backLeft:[-.4,.76,-.94],backRight:[.4,.76,-.94]}
 }
 const trim=pilot==null?0xd64236:pilot?0xff8625:0x19bcb3
 const rig=rotorcraft(root,design,{paint:pilot==null?0xfff7e9:0x193d53,trim,nose:'Twin',rims:'Skids',roof:'Bands'},{part,joint,glazing,lit})
 const crew=part(rig.shell,'Medical crew')
 for(const s of [-1,1]){
  if(pilot!=null){
   crew.box(trim,s*.845,1.13,-.8,.055,.22,.87)
   continue
  }
  crew.box(0xce302f,s*.84,1.07,-.8,.05,.52,.16)
  crew.box(0xce302f,s*.84,1.07,-.8,.05,.16,.52)
 }
 crew.box(pilot==null?0x156875:trim,-.4,1.12,.63,.46,.65,.35)
 crew.box(pilot==null?0xf3b177:trim,-.4,1.58,.63,.37,.36,.36)
 crew.box(0x253840,-.4,1.64,.76,.425,.16,.17)
 if(pilot!=null)for(const x of [-.49,-.31])crew.box(0x99fff1,x,1.64,.85,.047,.08,.038)
 rig.crew=crew.build()
 const rider=part(rig.shell,'Passenger')
 rider.box(0x149981,.4,1.12,.63,.46,.65,.35)
 rider.box(0xe9b086,.4,1.58,.63,.37,.36,.36)
 rider.box(0x433325,.4,1.77,.63,.39,.12,.39)
 rig.rider=rider.build()
 rig.seats=[rig.rider]
 if(pilot!=null)for(const [x,y,z] of Object.values(design.places).slice(2)){
  const seat=rig.rider.clone()
  seat.position.set(x-.4,y-.76,z-.63)
  seat.visible=false;rig.shell.add(seat);rig.seats.push(seat)
 }
 rig.rear=rig.rider.clone()
 rig.rear.position.set(-.4,0,-1.3)
 rig.rear.visible=false
 rig.shell.add(rig.rear)
 return rig
}
export function assemble(root,name,kit=cars[name].kit){
 const design=cars[name]
 const rig=design.marine?watercraft(root,design,kit):design.berth?rescueBoat(root,kit):build(root,name,kit)
 if(design.response)emergencyRig(rig,design,kit)
 if(name==='Heap')salvage(rig,kit)
 if(['APC','Tank','Shrike'].includes(name))military(root,rig,name,kit)
 return mapLogos(root,rig,name==='Heap'?heapStats(kit).body:design.base||design.body,kit.logo)
}
function build(root,name,kit){
 if(cars[name].pad)return rotorcraft(root,cars[name],kit,{part,joint,glazing,lit})
 if(cars[name].seats===1)return bike(root,cars[name],kit)
 const body=name==='Heap'?heapStats(kit).body:cars[name].base||cars[name].body,{nose,rims,roof,paint,trim}=kit
 const shell=joint(root,'Body',0,0,0)
 const open=cars[name].track?recreation(shell,cars[name],kit):null
 const hood=open?.hood??frameParts(shell,paint,trim,body==='Muscle car')
 const {hinges,top,back,front,tail,truck,helm}=open??cabin(shell,body,paint,trim,name==='Comet')
 if(!open)rack(shell,roof,top,front,back,trim)
 const steering=wheels(root,rims,paint,trim,open?cars[name]:platform)
 if(name==='Tank')for(const axle of steering)axle.swivel.visible=false
 const lights=open?.lights??ends(shell,nose,paint,trim)
 if(!open)for(const s of sides){
  const lens=part(tail,'Tail lamp '+s),stop=part(tail,'Brake '+s),signal=part(tail,'Rear indicator '+s),reverse=part(tail,'Reverse '+s)
  // Positioned in tailgate space so every lamp travels with the hatch.
  const z=-2.034-tail.position.z,y=.873-tail.position.y
  lens.box(red,s*.593,y,z,.345,.086,.018)
  lens.box(amber,s*.782,y,z,.048,.088,.018)
  lens.box(bright,s*.365,y,z,.066,.065,.017)
  lens.build()
  stop.box(0xff3022,s*.593,y,z-.015,.345,.086,.014)
  reverse.box(0xffffff,s*.365,y,z-.015,.066,.065,.014)
  signal.box(0xffbb22,s*.782,y,z-.015,.048,.088,.014)
  lights.push([stop.build(lit),'stop'],[reverse.build(lit),'reverse'],[signal.build(lit),'indicator',s])
 }
 let event,pulse=0,side
 function animate(frame,time,dt){
  const speed=frame.speed||0,ease=1-Math.exp(-12*dt)
  if(event!==frame.entrySerial){
   if(event!=null){pulse=1.12;side=frame.lastSide}
   event=frame.entrySerial
  }
  pulse=Math.max(0,pulse-dt)
  for(const h of hinges){
   const open=frame.doors||(pulse>0&&h.front&&h.side===side&&Math.abs(speed)<.75)
   h.hinge.rotation.y+=((open?-h.side*1.04:0)-h.hinge.rotation.y)*ease
  }
  helm.rotation.z+=((frame.wheelAngle??-(frame.steer||0)*.48)*3-helm.rotation.z)*ease
  hood.rotation.x+=((frame.hood?-1.02:0)-hood.rotation.x)*ease
  tail.rotation.x+=((frame.tail?(truck?-half:1.16):0)-tail.rotation.x)*ease
  for(const {front,swivel,wheel,radius} of steering){
   if(front)swivel.rotation.y+=((frame.wheelAngle??-(frame.steer||0)*.48)-swivel.rotation.y)*ease
   if(front||!frame.handbrake)wheel.rotation.x+=speed*dt*Math.cos(frame.slip||0)/radius
  }
  setLights(lights,frame,time)
 }
 animate({},0,0)
 const panels=shell.children.filter(o=>o.isMesh&&o.material===finish)
 return {shell,panels,steering,hinges,hood,tail,animate,doorLogo:open?.doorLogo,height:top+.065,
  dispose(){root.traverse(o=>o.geometry?.dispose());root.clear()}}
}
