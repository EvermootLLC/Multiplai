import * as T from './three.module.min.js'

// RGB ink + a packed alpha mask. Even a fully detailed design fits one kit message.
export const width=128,height=64
export const validLogo=value=>typeof value==='string'&&/^#[0-9a-fA-F]{6}[a-zA-Z0-9+/]{1365}[AQgw]==$/.test(value)
export function encodeLogo(rgba,ink){
 const bits=new Uint8Array(width*height/8)
 for(let i=0;i<width*height;i++)if(rgba[4*i+3]>=128)bits[i>>3]|=128>>(i%8)
 if(!bits.some(Boolean))throw Error('No visible pixels in this logo.')
 return ink+btoa(String.fromCharCode(...bits))
}
function inkMaterial(logo){
 const mask=atob(logo.slice(7)),rgb=parseInt(logo.slice(1,7),16)
 const pixels=new Uint8Array(width*height*4)
 for(let i=0;i<width*height;i++){
  pixels[4*i]=rgb>>16;pixels[4*i+1]=rgb>>8;pixels[4*i+2]=rgb
  const x=i%width,y=Math.floor(i/width)
  pixels[4*i+3]=x>1&&x<width-2&&y>1&&y<height-2&&(mask.charCodeAt(i>>3)&(128>>(i%8)))?255:0
 }
 const map=new T.DataTexture(pixels,width,height)
 map.channel=1;map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.61})
}

// Project the exterior triangles in panel space. With +Y up, camera right
// is -Z on the driver's side and +Z on the passenger side. V=0 is image top.
export function mapLogos(root,rig,body,logo){
 const material=validLogo(logo)?inkMaterial(logo):null
 const surfaces=[]
 function project(panel,s,x,y,z,w){
  const {position:p,normal:n,uv,uv1}=panel.geometry.attributes
  const xyz=[],base=[],decal=[],source=[]
  for(let i=0;i<p.count;i+=3){
   if(n.getX(i)*s<.999||Math.abs(p.getX(i)+panel.position.x-s*x)>.0001)continue
   for(let j=i;j<i+3;j++){
    const u=.5-s*(p.getZ(j)+panel.position.z-z)/w
    const v=.5-(p.getY(j)+panel.position.y-y)*2/w
    uv1.setXY(j,u,v)
    if(!material)continue
    source.push(j)
    xyz.push(p.getX(j)+s*.0015,p.getY(j),p.getZ(j))
    base.push(uv.getX(j),uv.getY(j));decal.push(u,v)
   }
  }
  surfaces.push(panel)
  if(!material)return
  if(!xyz.length)throw Error('Missing logo surface on '+panel.name)
  // Render only the printed triangles. Their parent supplies the door hinge,
  // exploded-view offset and suspension transforms. Blank texels show the paint.
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(xyz.length).fill(1),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(base,2))
  g.setAttribute('uv1',new T.Float32BufferAttribute(decal,2))
  g.computeVertexNormals()
  const print=new T.Mesh(g,material)
  print.name=(s>0?'Left':'Right')+' logo'
  print.userData.followPanel=()=>{
   const pos=panel.geometry.attributes.position
   source.forEach((i,j)=>g.attributes.position.setXYZ(j,pos.getX(i)+s*.0015,pos.getY(i),pos.getZ(i)))
   g.attributes.position.needsUpdate=true
   g.computeVertexNormals();g.computeBoundingSphere()
  }
  print.receiveShadow=true
  panel.add(print)
 }
 for(const s of [1,-1]){
  if(rig.hullLogo){
   const {panel,x,y,z,w}=rig.hullLogo
   project(panel,s,x,y,z,w)
  }else if(body==='Rescue boat')project(root.getObjectByName('Rescue hull'),s,1.07,.33,0,.84)
  else if(rig.airLogo||rig.doorLogo){
   const {x,y,z,w}=rig.airLogo||rig.doorLogo
   project(rig.hinges.find(h=>h.side===s).hinge,s,x,y,z,w)
  }else if(body==='Cargo van')project(root.getObjectByName('Rear deck'),s,.867,1.67,-1.01,1.05)
  else if(body==='Moped')project(root.getObjectByName('Step-through fairing'),s,.2045,.524,-.339,.418)
  else if(body==='Motorcycle')project(root.getObjectByName('Fuel tank'),s,.195,.81,.189,.336)
  else{
   const panel=rig.hinges.find(h=>h.side===s&&h.front).hinge
   project(panel,s,.9,.659,body==='Fastback'||body==='Wagon'||body==='Pickup'?.33:.18,.754)
  }
 }
 const dispose=rig.dispose
 rig.logoPanels=surfaces
 rig.dispose=()=>{material?.map.dispose();material?.dispose();dispose()}
 return rig
}
