import {sandboxShooter} from './shooter.js?v=ops11'
import * as T from './three.module.min.js'
import {missions} from './scenario-list.js?v=ops1'
import {mapBlocks,validMap,outpost} from './free-map.js?v=ops2'
import {environment} from './scenario-world.js?v=ops11'
import {icon} from './quay-icons.js?v=hud7'

const $=id=>document.getElementById(id)
const teams={vietnam:'Vietnam soldiers',western:'hunters',marine:'space marines'}
const themes={vietnam:['#bcea88','#253c36',0xd6e1b6],western:['#ffbf75','#462f23',0xffc286],marine:['#9ce5ff','#1a2240',0xa799d9]}

export function freeView(id,plan){
 if(!validMap(id))return null
 plan.scenario=id;plan.region=missions[id].name;plan.spawn=[0,9]
 const info=missions[id],[accent,background,haze]=themes[id]
 document.body.dataset.sandbox=id
 document.title=info.name+' · Free Play · Tiny Town'
 const troops=teams[id]
 function decorate(scene){
  // Land, picking, grading and resources belong to Tiny Town. Reuse only
  // the mission art and sky, without the arena edges or dummy helicopter.
  const paint=environment({id,props:outpost(id),sandbox:true},scene)
  const space=id==='marine',west=id==='western'
  scene.fog=new T.FogExp2(haze,space?.0047:west?.0065:.0085)
  const distant=new T.Group()
  scene.add(distant)
  // Celestial geometry follows the camera and cannot intersect the aircraft.
  if(space){
   scene.add(new T.AmbientLight(0x9dbffc,1.05))
   const planet=new T.Mesh(new T.SphereGeometry(29,36,24),new T.MeshBasicMaterial({color:0x9081db,fog:false}))
   planet.position.set(-42,31,-172);distant.add(planet)
   for(const [r,w] of [[47,6],[51,1],[40,1]]){
    const band=new T.Mesh(new T.RingGeometry(r-w,r,72),new T.MeshBasicMaterial({color:0xead3ff,transparent:true,opacity:.78,side:T.DoubleSide,fog:false}))
    band.position.copy(planet.position);band.rotation.set(1.35,-.33,.19);distant.add(band)
   }
   const stars=[]
   for(let i=0;i<670;i++){
    const a=i*2.39996,h=i/670,r=Math.sqrt(1-h*h)
    stars.push(225*r*Math.sin(a),225*h,225*r*Math.cos(a))
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(stars,3))
   distant.add(new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.61,fog:false})))
  }
  // Outer ridges are fully beyond the boundary rails. They never reserve
  // player land, disappear from the editor and draw in one instanced batch.
  const rock=space?new T.DodecahedronGeometry(1):new T.CylinderGeometry(west?.55:.02,1,1,8)
  const peaks=new T.InstancedMesh(rock,new T.MeshLambertMaterial(),104)
  const shape=new T.Object3D()
  for(let i=0;i<104;i++){
   const a=i*2.39996,r=1.25+(i%4)*.046,h=11+19*(.5+.5*Math.cos(i*4.851))
   shape.position.set(132*r*Math.sin(a)/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),space?0:h*.42,120*r*Math.cos(a)/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))))
   shape.scale.set(17,h,15);shape.rotation.y=a;shape.updateMatrix()
   peaks.setMatrixAt(i,shape.matrix)
   peaks.setColorAt(i,new T.Color((space?[0x4f4e8d,0x635f93]:west?[0xaa462b,0xcf703f]:[0x225c4a,0x497941])[i%2]))
  }
  peaks.userData.horizon=true;scene.add(peaks)
  const sea=scene.children.find(o=>o.userData.sea)
  if(sea)sea.material.color.setHex(space?0x211d4c:west?0xc17a48:0x346e63)
  return (cam,editing)=>{
   paint(cam,editing)
   distant.visible=peaks.visible=!editing
   distant.position.copy(cam.position)
  }
 }
 function controls({stop,execute,fieldUI,builder,send,view,canvas,cam}){
  const combat=sandboxShooter(canvas,cam,view,send,stop)
  const launch=$('modesMenu'),leave=launch.onclick
  launch.querySelector('span').textContent='Sandbox'
  launch.title=launch.ariaLabel='Sandbox'
  const panel=document.createElement('dialog')
  panel.id='freeTools';panel.setAttribute('aria-labelledby','freeTitle')
  panel.style.setProperty('--tint',accent);panel.style.setProperty('--tone',background)
  const space=id==='marine',west=id==='western'
  const css=document.createElement('style')
  css.textContent=`
  body.quay #modesMenu,body.quay #townDock #modesMenu svg{color:${accent}}
  #freeTools{width:min(478px,94vw);max-height:92dvh;padding:0;overflow:auto;background:#0d202d;border:1px solid #ffffff30;color:#f4fbff;box-sizing:border-box;border-radius:22px;overscroll-behavior:contain;text-align:left}
  #freeTools::backdrop{background:#04121a99}
  #freeTools header{display:flex;align-items:center;justify-content:space-between;padding:18px 20px;background:linear-gradient(110deg,var(--tone),#0d202d)}
  #freeTools h2{font-size:26px;line-height:1.14;letter-spacing:-.03em;margin:4px 0 0;color:white}
  #freeTools small{color:var(--tint);font-weight:750;letter-spacing:.09em;font-size:11px;text-transform:uppercase}
  #freeTools section{display:grid;padding:0 16px 12px;gap:8px;grid-template-columns:1fr 1fr}
  #freeTools button{border:1px solid #ffffff18;background:#1b3544;color:white;display:flex;align-items:center;justify-content:flex-start;border-radius:13px;gap:8px;min-height:50px;padding:8px 12px;margin:0;font:650 15px/1.2 system-ui;cursor:pointer}
  #freeTools button:hover{background:#305467}
  #freeTools button svg{height:21px;width:21px;color:var(--tint);flex:none}
  #freeTools{background:var(--tone);border-color:var(--tint);border-radius:${west?'8px':space?'3px':'14px'}}
  #freeTools h2{font-family:${west?'Georgia,serif':space?'monospace':'system-ui'}}
  #freeTools section button{background:#0002;border-radius:${west?'6px':space?'2px':'10px'}}
  #freeTools header button{padding:12px;min-height:44px}
  #freeTools section button:first-child,#freeTools section button:first-child svg{background:var(--tint);color:#0d2530}
  #freeTools p{color:#c1d5df;padding:0 18px;font:14px/1.42 system-ui;margin:0 0 15px}
  #freeTools footer{display:flex;gap:8px;padding:0 16px 14px;justify-content:space-between}
  #freeTools footer button{background:transparent;color:var(--tint);min-height:44px;padding:8px 11px;font-size:14px}
  @media(max-width:445px){#freeTools section{padding:0 11px 12px;gap:6px}#freeTools section button{font-size:13px;padding:7px;gap:6px}#freeTools h2{font-size:23px}}
  `
  document.head.append(css)
  panel.innerHTML='<header><div><small>'+info.title+' · Free Play</small><h2 id="freeTitle">'+info.name+'</h2></div><button aria-label="Close sandbox">'+icon('close')+'</button></header><p id="freeHelp"></p><section></section><p>Use Commands to give orders. Town growth starts off so you can pick your own building sites.</p><footer></footer>'
  document.body.append(panel)
  panel.querySelector('header button').onclick=()=>panel.close()
  let current,mount
  const open=()=>{
   if(current?.room)return
   stop();document.exitPointerLock?.()
   const riding=current?.car>=0||current?.ride>=0||current?.transit
   $('freeHelp').textContent=riding?'Stop and exit to build, recruit or change vehicles.':({vietnam:'Establish a jungle camp, recruit four soldiers with Spawn squad, then pilot the Huey.',western:'Build a frontier settlement, call four hunters with Spawn squad and ride a horse or drive a wagon.',marine:'Set up an outpost, deploy four marines with Spawn squad and fortify the perimeter.'})[id]+' This map saves separately.'
   const list=panel.querySelector('section')
   list.replaceChildren()
   const tile=(name,glyph,act,parent=list)=>{
    const b=document.createElement('button')
    if(glyph)b.innerHTML=icon(glyph)
    b.append(name);b.onclick=()=>{panel.close();act()};parent.append(b)
   }
   const order=line=>()=>execute(line)
   const field=(tab,who)=>()=>fieldUI.open(tab,who)
   if(riding){
    tile('Exit vehicle','car',order('Exit vehicle'))
    if(mount!=='Horse')tile('Change seats','people',order('Change seats'))
   }else{
    tile('Set up camp','house',order('Set up camp'))
    tile('Camp & walls','tools',field('Camp'))
    tile('City builder','road',builder.open)
    tile('Buildings','house',()=>$('buildMenu').click())
    tile('Spawn squad','people',order('Pip lead 4 teal '+troops+' and hold'))
    tile('Teams & tactics','follow',()=>{
     fieldUI.open('Tactics','Pip')
     const setup=fieldUI.dialog.querySelector('.battleSetup')
     if(!setup)return
     setup.open=true
     for(const guide of ['Pip','Bolt']){
      setup.querySelector('[aria-label="'+guide+' recruits"]').value='4'
      setup.querySelector('[aria-label="'+guide+' squad role"]').value=troops
     }
    })
    if(west){
     tile('Ride horse','compass',order('Ride horse'))
     tile('Drive wagon','road',order('Drive wagon'))
     tile('Livery & rail','house',field('Vehicles'))
    }else{
    tile('Drive truck','car',order('Drive Rivet'))
    tile('All vehicles','car',field('Vehicles'))
    tile('Pilot Huey','fly',order('Pilot Huey'))
    tile('Pilot Finch','fly',order('Pilot helicopter'))
    }
    tile('Combat mode · X','compass',combat.toggle)
    tile('Weapons','gear',field('Arsenal','Player'))
    tile('Outfits','people',field('Roles','Player'))
   }
   const footer=panel.querySelector('footer')
   footer.replaceChildren()
   tile('Combat drill',null,()=>{
    const go=e=>{
     clearTimeout(wait);document.removeEventListener('quaysave',go)
     if(e?.detail||confirm('Could not save the sandbox. Leave anyway?'))location.assign('./scenarios.html?v=ops11&mode='+id+'&level=drill')
    }
    const wait=setTimeout(go,3000)
    document.addEventListener('quaysave',go,{once:true});send({type:'save'})
   },footer)
   tile('Other maps','map',leave,footer)
   panel.showModal();panel.scrollTop=0
  }
  launch.onclick=open
  let greeted=false
  return {panel,combat,ready(p){
   current=p
   if(greeted)return
   greeted=true
   if(!p.room&&p.car<0&&p.ride<0&&!p.transit)open()
  },update(p,model){current=p;mount=model}}
 }
 return {blocks:mapBlocks(id),decorate,controls}
}
