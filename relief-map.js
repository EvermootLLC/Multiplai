import {landscapeField} from './terrain.js?v=high1'
import {cols,rows,spacing} from './highlands.js?v=high1'

// Survey each visible triangle at two-metre elevation intervals. The builder
// and both maps share the same contour paths, independent of zoom.
let survey,revision,contours,sheet
function surveyLines(field){
 if(field===survey&&revision===field.revision)return
 survey=field;revision=field.revision
 sheet=null
 contours=new Path2D()
 function triangle(ax,az,a,bx,bz,b,cx,cz,c){
  const bottom=Math.min(a,b,c),top=Math.max(a,b,c)
  for(let h=2*Math.floor(bottom/2)+2;h<=top;h+=2){
   let start=true
   function edge(x,z,v,u,w,q){
    if((v<h)===(q<h))return
    const t=(h-v)/(q-v),px=x+t*(u-x),pz=z+t*(w-z)
    if(start)contours.moveTo(px,pz)
    else contours.lineTo(px,pz)
    start=false
   }
   edge(ax,az,a,bx,bz,b);edge(bx,bz,b,cx,cz,c);edge(cx,cz,c,ax,az,a)
  }
 }
 const a=field.heights
 for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
  const k=j*cols+i,x=i*spacing-132,z=j*spacing-120,u=x+spacing,v=z+spacing
  triangle(x,z,a[k],u,z,a[k+1],u,v,a[k+cols+1])
  triangle(x,z,a[k],x,v,a[k+cols],u,v,a[k+cols+1])
 }
}
export function drawContours(ctx,scale){
 const field=landscapeField()
 if(!field||typeof Path2D==='undefined')return
 surveyLines(field)
 ctx.save()
 ctx.lineCap='round';ctx.lineWidth=1/scale;ctx.strokeStyle='#263d34'+(scale<2?'36':'52')
 ctx.stroke(contours)
 ctx.restore()
}

// A shared, north-up hillshade for GPS and radar. Rebuild only after grading.
export function paintRelief(ctx){
 const field=landscapeField()
 if(!field||typeof document==='undefined'||typeof Path2D==='undefined')return
 surveyLines(field)
 if(!sheet){
  sheet=document.createElement('canvas')
  sheet.width=264;sheet.height=240
  const paint=sheet.getContext('2d'),pixels=paint.createImageData(264,240)
  for(let j=0,k=0;j<240;j++)for(let i=0;i<264;i++,k+=4){
   const x=i-131.5,z=j-119.5,h=field.at(x,z)
   const rise=field.at(x+1,z)-field.at(x-1,z)+field.at(x,z-1)-field.at(x,z+1)
   const light=1+rise*.17,t=Math.min(1,h/12)
   pixels.data[k]=(104+77*t)*light
   pixels.data[k+1]=(155+16*t)*light
   pixels.data[k+2]=(117-10*t)*light
   pixels.data[k+3]=255
  }
  paint.putImageData(pixels,0,0)
  paint.translate(132,120)
  drawContours(paint,1)
 }
 ctx.drawImage(sheet,-132,-120,264,240)
}
