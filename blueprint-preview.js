import * as T from './three.module.min.js'
import {facade} from './facade.js?v=cozy1'
import {layout} from './evermoot.js?v=freight1'
import {figures} from './figures.js?v=freight1'

// A separate display scene shares the game's renderer. No new WebGL context,
// world object, resident, item or property is created by looking at a plan.
export function blueprintPreview(){
 const dialog=document.createElement('dialog')
 dialog.id='elevation'
 dialog.setAttribute('aria-label','Building preview')
 dialog.innerHTML='<header><div><strong></strong><p></p></div><button aria-label="Close preview">×</button></header>'+
  '<footer><small>Drag to rotate · Player shown for scale</small><div><button>Front</button><button>Side</button><button>Back</button><button>Roof</button></div></footer>'
 document.body.append(dialog)
 const [close,...views]=dialog.querySelectorAll('button')
 let yaw,pitch,drag,model
 const bounds=new T.Box3(),center=new T.Vector3(),size=new T.Vector3()
 const head=dialog.querySelector('header'),foot=dialog.querySelector('footer')
 let pad
 function measure(){
  const mid=innerHeight/2
  pad=Math.max(.2,Math.min(mid-head.getBoundingClientRect().bottom,foot.getBoundingClientRect().top-mid)/mid-.035)
 }
 const observer=new ResizeObserver(()=>{if(dialog.open)measure()})
 const scene=new T.Scene()
 scene.background=new T.Color(0x284654)
 const sun=new T.DirectionalLight(0xfff2de,2.07)
 sun.position.set(2,30,-5);sun.target.position.set(22,0,20)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:.1,far:95})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.043;sun.shadow.bias=-.0005
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff9ee,0xd4dce8,1.88))
 const draw=figures(scene)
 const base=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0xabc584}))
 base.receiveShadow=true
 const edge=new T.Mesh(base.geometry,new T.MeshLambertMaterial({color:0x638689}))
 const path=new T.Mesh(base.geometry,new T.MeshLambertMaterial({color:0xead6aa}))
 path.receiveShadow=true
 scene.add(base,edge,path)
 function orient(y,p){
  yaw=y;pitch=p
  views.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===3?p>1.4:y===i*Math.PI/2&&p<1.4)))
 }
 views.forEach((b,i)=>b.onclick=()=>orient(i===3?0:i*Math.PI/2,i===3?1.54:.14))
 close.onclick=()=>dialog.close()
 dialog.onpointerdown=e=>{
  if(e.target!==dialog)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
  dialog.setPointerCapture(e.pointerId)
 }
 dialog.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  orient(drag.yaw+(e.clientX-drag.x)*.012,Math.max(.02,Math.min(1.54,drag.pitch+(e.clientY-drag.y)*.009)))
 }
 dialog.onlostpointercapture=()=>drag=null
 dialog.onkeydown=e=>{
  const k=e.key
  if(!k.startsWith('Arrow'))return
  e.preventDefault()
  orient(yaw+((k==='ArrowLeft')-(k==='ArrowRight'))*.24,Math.min(1.54,Math.max(.02,pitch+((k==='ArrowUp')-(k==='ArrowDown'))*.14)))
 }
 dialog.onclose=()=>{
  if(dialog.open)return
  for(const g of [model.base,model.walls,model.roof]){
   g.removeFromParent()
   for(const m of g.children)m.dispose()
  }
  observer.disconnect()
  model=null;drag=null
 }
 return {
  show(b){
   const t={id:b.id,lot:31,ready:true}
   const l=layout(t)
   const site=l.exterior
   model=facade(l,t,3,scene)
   const {x,z,w,d,h}=site
   base.scale.set(w+4,.58,d+6);base.position.set(x,-.3,z-1)
   edge.scale.set(w+4.28,.41,d+6.28);edge.position.set(x,-.75,z-1)
   path.scale.set(3,.021,3.98);path.position.set(l.door.x,.011,l.door.z-2)
   draw({players:[{car:-1,ride:-1,x:l.door.x,z:l.door.z-2.77,a:0,y:.04}],people:[]},300,-1)
   dialog.querySelector('strong').textContent=b.name
   dialog.querySelector('p').textContent=b.family+' · '+w+' × '+d+' m · '+h+' m tall'
   // Include the full plinth, canopies, signs, roof ornaments and towers.
   bounds.setFromObject(model.roof).expandByObject(edge).expandByObject(base)
   bounds.getCenter(center);bounds.getSize(size)
   sun.target.position.copy(center)
   sun.position.copy(center).add(new T.Vector3(-20,30,-25))
   orient(.44,.34)
   dialog.showModal()
   measure()
   for(const el of [dialog,head,foot])observer.observe(el)
  },
  render(camera){
   if(!dialog.open)return null
   // Fit the eight corners with margins for the controls, including in portrait.
   const sin=Math.sin(yaw),cos=Math.cos(yaw),up=Math.sin(pitch),flat=Math.cos(pitch)
   const f=Math.tan(camera.fov*Math.PI/360)
   let distance=0
   for(const u of [-1,1])for(const v of [-1,1])for(const k of [-1,1]){
    const a=u*size.x/2,b=v*size.z/2,y=k*size.y/2
    const side=a*cos-b*sin,front=-a*sin-b*cos
    distance=Math.max(distance,front*flat+y*up+Math.max(Math.abs(side)/(camera.aspect*.91),Math.abs(y*flat-front*up)/pad)/f)
   }
   camera.position.set(-distance*sin*flat,distance*up,-distance*cos*flat).add(center)
   camera.lookAt(center)
   return scene
  }
 }
}
