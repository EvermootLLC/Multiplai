import * as T from './three.module.min.js'
import {bones} from './people.js?v=ops12'
import {ground} from './chassis.js?v=ops10'
import {weaponFor} from './field-language.js?v=ops11'

const v=(...a)=>new T.Vector3(...a)
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
// Body and gear are separate draw batches. Share their solved transforms for
// this snapshot without writing back into simulation or save data.
export const sockets=new WeakMap()
// Visual inputs live only for the current renderer and never enter a save.
export const riflePoses=new WeakMap()
// Arm-mounted kit shares the same hand solve as strikes. A wall temporarily
// lends every role a shield, released when the formation changes.
export const shielded=o=>!o.harvest?.elapsed&&!!(o.shieldWall||o.kit?.weapon==='gladius'||o.kit?.style==='legionary'&&!weaponFor(o).speed)&&!o.grip&&!o.air&&!o.fall&&!o.traverse&&!o.atWork&&!o.building&&!o.onDuty

// Two fixed-length bones with an elbow / knee pole. Also used by normal
// grip and climbing poses. Clamp at both limits and avoid a parallel pole.
export function twoBone(from,goal,l,m,pole){
 const n=goal.clone().sub(from)
 const d=Math.max(Math.abs(l-m)+.0001,Math.min(l+m-.0001,n.length()))
 if(n.lengthSq()<1e-8)n.set(0,0,-1)
 n.normalize()
 const along=(d*d+l*l-m*m)/(2*d)
 const bend=pole.clone().projectOnPlane(n)
 if(bend.lengthSq()<1e-8)bend.set(1,0,Math.abs(n.x)>.9?1:0).projectOnPlane(n)
 const upper=n.clone().multiplyScalar(along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,l*l-along*along)))
 const lower=n.multiplyScalar(d).sub(upper)
 return [upper.normalize(),lower.normalize()]
}

// Work in the character's frame (+X weapon side, -Z forward). Keep foot
// targets in that frame while hips and shoulders turn through the strike.
const robot=[[-.206,0,.215,.20],[-.464,.55,.31,.29],[.206,0,.215,.20],[.464,.55,.31,.29]]
export function fightRig(o,bot,now){
 const shield=shielded(o),rifle=riflePoses.get(o)
 if(!(o.fight||o.hit||shield||rifle)||o.fall||o.air||o.traverse||o.grip||o.atWork)return null
 const {move,phase:t=0,contact=.5,side=1,reach=1.25}=o.fight||{}
 const w=weaponFor(o),armed=w.name!=='fists',gun=!!w.speed&&w.name!=='javelin'
 const hook=move==='hook',heavy=move==='heavy',swing=move==='swing'
 const punch=hook||heavy||move==='jab'
 const attack=punch||swing||move==='kick'
 // A slow load, fast extension, brief contact and longer recovery. The
 // animation's peak comes from the simulation's actual damage frame.
 const drive=attack?ease((t/contact-.46)/.54)*(1-ease((t-contact-.05)/(.95-contact))):0
 const wind=attack?ease(t/contact*1.9)*(1-ease((t/contact-.53)/.42)):0
 const kick=move==='kick'?drive:0,block=move==='block'||o.hit?.blocked?1:0
 const dodge=move==='dodge'?Math.sin(t*Math.PI):0
 const recoil=rifle?rifle.kick:move==='shoot'?1-ease(t*1.9):0
 const flinch=o.hit?(1-ease(o.hit.phase))*(o.hit.blocked?.25:Math.min(1,.43+o.hit.power*.018)):0
 const twist=flinch*(o.hit?.side||1)
 const beat=Math.sin(now*.012+o.a),step=rifle?rifle.stride:o.walking?Math.sin(now*.017+o.a):0
 const yHip=bot?.44:.68,force=heavy||swing?1.23:1
 // The guides' broad visors need extra headroom when two blows cross.
 const bend=bot?-.014-.074*drive*force+.24*kick:-.105-.23*drive*force+.51*kick
 const lean=bend+.14*wind-(bot?.039:.14)*block+.25*dodge+.47*flinch+.09*recoil
 const turn=-.14+side*(force*(-.48*wind+.74*drive)-kick*.41)+twist*.44
 const roll=rifle?-(rifle.west?.21:rifle.jungle?.08:.14)*rifle.load+.14*twist:.03*beat-.11*side*wind+.14*side*kick+.38*side*dodge+.34*twist
 const advance=(bot?.054:.105)*drive*force+(bot?.21:.16)*kick-.06*wind-.12*dodge-.08*flinch
 const squat=.062+.016*beat+.028*Math.abs(step)+.065*block+.11*dodge+.064*wind+.044*flinch-.046*kick
 const hip=v(-side*(dodge*.105+kick*.08)+.025*step,yHip-squat,-advance)
 const body=new T.Matrix4().makeRotationFromEuler(new T.Euler(lean,turn,roll,'YXZ'))
 body.setPosition(hip.clone().sub(v(0,yHip,0).applyMatrix4(body)))
 const neck=bot?1.447:1.62
 const head=new T.Matrix4().makeRotationFromEuler(new T.Euler(-lean*.55-.085+flinch*.26,-turn*.68,-roll*.44+twist*.22,'YXZ'))
 head.setPosition(v(0,neck,0).sub(v(0,neck,0).applyMatrix4(head)))
 const root=new T.Matrix4().makeRotationY(-o.a).setPosition(o.x,o.y??ground(o.x,o.z),o.z)
 const world=root.clone().multiply(body),joints=[]
 const gear={torso:world,hat:world.clone().multiply(head)}
 if(armed||o.kit?.style||shield)sockets.set(o,gear)
 const floor=ground(o.x,o.z)
 const skeleton=bot?robot:bones
 for(const [i,[x,h,u,d]] of skeleton.entries()){
  const arm=i%2===1,s=Math.sign(x),active=s===side
  // Extend the guides' steel links with the striking hand or boot.
  const extension=bot&&active?(arm?.58*(drive-kick):kick):0
  const l=u+.08*extension,m=d+.102*extension
  const from=v(x,yHip+h,0).applyMatrix4(body)
  let goal,pole
  if(arm){
   const high=bot?1.23:1.42
   goal=v(s*(.31-.133*block)-roll*.34,high+.08*block+.022*beat-s*.055-squat,-(bot?.48:.42)-.057*block+s*.08)
   pole=v(s*.57,-1,.25)
   if(rifle){
    const {load,cell,tilt,aim,hand}=rifle
    const height=1.29+.11*aim+.065*recoil-.055*load+.012*step
    const z=-.43+.11*recoil+.13*load
    if(rifle.west){
     // Fire one-handed from the hip. Brace with the other hand in sights,
     // fan the hammer in Quickdraw, and reach the open cylinder to reload.
     if(s===hand)goal.set(hand*(.48-.124*aim),1.09+.315*aim+.147*recoil+.13*load,-.52-.094*aim+.152*recoil+.17*load)
     else{
      goal.set(-hand*.42,.72+.044*step,-.12)
      goal.lerp(v(hand*.174,1.31,-.49),aim)
      if(rifle.quick)goal.lerp(v(hand*.19,1.26+.16*recoil,-.32),.96)
      goal.lerp(v(hand*.158,1.13-.19*cell,-.419),load)
     }
    }else if(rifle.jungle){
     if(s===hand)goal.set(hand*(.409+.061*load),height-.052+.037*aim,z+.043)
     else{
      goal.set(hand*.159,height-.045+tilt*.2,z-.215)
      goal.lerp(v(-.048*hand,.83,-.244),cell)
     }
    }else if(s===hand)goal.set(hand*(.445+.072*load),height,z)
    else{
     goal.set(hand*.14,height-.035+tilt*.23,z-.176)
     goal.lerp(v(-.12*hand,.82,-.18),cell)
    }
   }else if(armed&&s===1){
    const thrust=w.name==='spear'||w.name==='javelin'
    goal.set(.31,(bot?1.03:1.21)+.105*recoil,-.5+.11*recoil)
    goal.lerp(v(.48,thrust?1.05:1.57,.02),wind)
    goal.lerp(v(.12,thrust?1.1:.91,-1),drive)
   }else if(shield&&s===-1){
    const up=o.shieldWall||block
    goal.set(up?-.19:-.49,(bot?.76:.86)+(up?.19:0)-squat,-(up?.65:.46))
   }else if(gun&&s===-1){
    goal.set(.02,(bot?1.02:1.2)+.09*recoil,-.62+.09*recoil)
   }else if(punch&&active){
    goal.lerp(v(s*(hook?.83:.54),heavy?1.56:1.2,-.14),wind)
    const offset=hook?s*(.11+.68*(1-drive)):s*.071
    goal.lerp(v(offset,hook?1.37:heavy?1.16:1.23,-Math.max(.69,reach-.26)),drive)
    if(hook)pole.set(s*1.65,-.29,.4)
   }
   goal.x-=twist*.23
   goal.z+=flinch*.19
  }else{
   const pace=s*step
   goal=v(x*1.24+s*.024*Math.abs(step),bot?.105:.02,.17*s+.155*pace-advance*.36)
   if(rifle){
    goal.x+=.205*pace*rifle.side
    goal.z=.12*s+.24*pace*rifle.forward
   }
   const foot=goal.clone().applyMatrix4(root)
   goal.y+=Math.max(-.12,Math.min(.12,ground(foot.x,foot.z)-floor))+.115*Math.max(0,pace)
   pole=v(s*.32,0,-1)
   if(move==='kick'&&active){
    goal.lerp(v(s*.29,.38,-.19),wind)
    goal.lerp(v(s*.1,bot?.69:.87,-Math.max(.92,reach-.31)),kick)
    pole.y=1
   }
  }
  const [upper,lower]=twoBone(from,goal,l,m,pole)
  const elbow=from.clone().addScaledVector(upper,l),end=elbow.clone().addScaledVector(lower,m)
  const boot=arm?0:move==='kick'&&active?-.87*kick:.12*Math.max(0,step*s)
  joints.push({from,upper,elbow,lower,end,l,m,boot})
  if(i===1&&shield){
   const angle=o.shieldWall||block?0:.41
   gear.shield=root.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(end))
  }
  if(armed&&i===(rifle?.hand===-1?1:3)){
   const pitch=rifle?rifle.tilt+(rifle.west?.48:rifle.jungle?.069:.105)*recoil+(rifle.west?.32:rifle.jungle?.48:.74)*rifle.load:gun?.19*recoil:w.name==='spear'||w.name==='javelin'?-1.49+.31*wind:-.39+1.14*wind-1.38*drive
   gear.weapon=root.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,.14*drive,rifle?-.51*rifle.load*rifle.hand:gun?0:-.16*wind)).setPosition(end))
  }
 }
 return {body,head,root,world,joints,flinch}
}
