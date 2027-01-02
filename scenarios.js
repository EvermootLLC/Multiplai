import {missions} from './scenario-list.js?v=ops1'

const shapes={
 home:'M3 10 12 3l9 7v10H3z M9 20v-6h6v6',arrow:'M3 12h17m-7-7 7 7-7 7',
 flag:'M5 21V4c6-5 8 4 15 0v10c-7 4-9-5-15 0',pause:'M8 5v14M16 5v14',
 fire:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0',
 radio:'M6 7h12v14H6zM8 7V2m2 9h4m-4 4h4',jump:'M4 20h16m-8-4V3m-6 6 6-6 6 6',
 clock:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0m9-5v6l4 2',restart:'M4 5v6h6m-6 0a8 8 0 1 1 2 7',
 cross:'M6 6l12 12m0-12L6 18',go:'m4 11 16-7-7 16-2-7z',check:'m4 12 5 5 11-11',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+shapes[k]+'"/></svg>'

function poster(id){
 const v=id==='vietnam',w=id==='western'
 const [sky,low,sun,far,mid,ink]=v?['#49999b','#ffdc8f','#fff0ac','#72a28b','#30716a','#0c383e']:w?['#c45642','#ffd580','#ffeda6','#df7646','#a44931','#49262b']:['#1b2250','#ae85d7','#a2f5ff','#62589d','#39386b','#151934']
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const palm=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-7 100Q-3 42 22 2L26 3Q5 48 6 100Z"/>'+repeat(9,i=>'<path transform="translate(24 3) rotate('+(i*31-126)+')" d="M0 0Q19 -21 57 7L34 0l2 6-10-8-1 4-8-5Z"/>')+'</g>'
 const cactus=(x,y,s)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M-5 0V-33Q-27-32-25-64Q-20-72-16-64V-51Q-16-42-5-44V-80Q0-92 6-80V-31Q16-30 16-40V-52Q22-62 26-52V-37Q26-19 6-21V0Z"/>'
 const ridge=(y,a,c,n)=>'<path fill="'+c+'" d="M0 270V'+y+repeat(18,i=>'L'+(i*24)+' '+(y+Math.sin(i*1.4+n)*a+Math.sin(i*.68+n)*a*.8))+'V270Z"/>'
 const stars=repeat(52,i=>'<circle fill="#e3e8ff" cx="'+(i*61%400)+'" cy="'+(i*i*17%155)+'" r="'+(i%4*.34+.3)+'"/>')
 const west='<path fill="'+far+'" d="M0 170 79 127 94 80 153 78 160 132 207 159 302 147 321 110 342 108 348 78 390 72 400 184V235H0Z"/><path fill="'+mid+'" d="M0 190 120 158 178 158 220 181 276 169 320 163 400 175V270H0Z"/>'+
 '<g fill="'+ink+'"><path d="M0 256V195L127 202 172 230 282 220 400 173V270H0Z"/>'+cactus(36,201,1.3)+cactus(364,212,.77)+
 '<path d="M230 216 244 117 259 215H254L244 152 235 216ZM224 128H263V132H224Z"/><g transform="translate(244 104)">'+repeat(12,i=>'<path transform="rotate('+i*30+')" d="M0 0 6-39 17-35 1 0Z"/>')+'<circle r="8"/></g>'+
 '<path d="M76 190h15v-40H77v-6H94v-14h51v14h17v7h-9v46h-12v-38h-15v38H76Zm198-5h35v-33h-6v-12h47v14h-8v40h-67Z"/><path d="M75 203h79v-9H75zM275 192h79v5h-79z"/>'+
 '<path fill="'+sun+'" d="M103 137h34v4h-34zM98 161h12v14H98zM315 157h8v11h-8zM328 157h8v11h-8z"/></g>'
 const jungle=ridge(141,22,far,0)+ridge(170,26,mid,4)+
 '<path fill="#d2c781" d="M116 260Q245 211 186 197T224 165Q183 187 208 195T251 260Z"/>'+
 '<g fill="'+ink+'"><g transform="translate(184 100) rotate(-6)"><path d="M-48-8-28-18H32L49-6 51 9 41 18H-28L-55 1-110-3-119-26H-112L-99-11Z"/><path d="M-3-14V-28H-86v-3H88V-28H3V-15Z"/><path fill="'+sun+'" d="M16-13H30L42-5 45 3H16ZM-14-12H10V4H-14Z"/><path stroke="'+ink+'" stroke-width="4" fill="none" d="M-14 15v11m39-11v11m-60 0h73l9-6M-119-16l29 7m-18-18-5 31"/></g>'+
 palm(28,230,1.32)+palm(326,220,.79)+palm(376,176,1.4)+palm(64,202,.65)+palm(292,224,.58)+
 '<path d="M0 196 68 190 120 212 188 251 292 224 400 181V270H0Z"/></g>'
 const space=stars+'<g transform="translate(271 95) rotate(-21)"><circle r="68" fill="'+sun+'"/><circle cx="-13" r="64" fill="#8173bf"/><ellipse fill="none" stroke="#cfb5f8" stroke-width="8" rx="114" ry="15"/><path fill="#8173bf" d="M-63-3 A63 63 0 0 1 63 -3Z"/></g>'+
 ridge(175,25,far,4)+ridge(204,16,mid,3)+'<g fill="'+ink+'"><path d="M0 187 130 182 278 231 400 193V270H0Z"/>'+
 '<path d="M83 217 112 146 122 146 122 98 126 98 126 48 130 48 130 98 134 98 134 145 144 145 172 217ZM57 210V172H65V109H69V172H80V213Zm104-2V160H170V121H174V160H186V210Z"/>'+
 '<path fill="'+sun+'" d="M85 172H155V176H85ZM125 95H131V145H125ZM63 105H71V110H63Z"/>'+
 '<path d="M237 229 244 177 265 165V141L276 130H299L310 140V170L335 181 343 245H242Z"/><path fill="'+sun+'" d="M271 146H306V153H271ZM259 186H271V214H259ZM306 186H318V214H306Z"/></g>'
 return '<svg class="poster" aria-hidden="true" viewBox="0 0 400 255" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs><path fill="url(#'+id+')" d="M0 0H400V260H0Z"/>'+(v||w?'<circle cx="'+(v?243:154)+'" cy="106" r="58" fill="'+sun+'"/>':'')+(v?jungle:w?west:space)+'</svg>'
}
const root=document.querySelector('main')
const params=new URLSearchParams(location.search),id=params.get('mode')
const tag=new URL(import.meta.url).searchParams.get('v')||'local'
export const home='./play.html?v='+tag,lobby='./scenarios.html?v='+tag
if(!Object.hasOwn(missions,id)){
 document.body.className='lobby'
 root.innerHTML='<header><a href="'+home+'">'+icon('home')+' Tiny Town</a><span>SOLO / CO-OP</span></header><div class="intro"><div><small>GAME MODES</small><h1>Choose a scenario</h1></div><div class="levels" aria-label="Difficulty"><button aria-pressed="true">Standard</button><button aria-pressed="false">Veteran</button><button aria-pressed="false">Free Play</button><button aria-pressed="false">Operations</button><button aria-pressed="false">Conquest</button></div></div>'+
 '<section class="cards">'+Object.entries(missions).map(([k,v])=>'<a class="card" style="--accent:'+v.color+'" data-mode="'+k+'" href="'+lobby+'&mode='+k+'">'+poster(k)+'<article><small>'+v.kind+' &nbsp; / &nbsp; '+v.name+'</small><h2>'+v.title+'</h2><p>'+v.lead+'</p><b>Play '+icon('arrow')+'</b></article></a>').join('')+
 '</section><footer><span id="difficulty">Standard · Learn each mission with Pip and Bolt.</span><span>Runs are separate from your town save.</span></footer>'
 const levels=document.querySelectorAll('.levels button')
 levels.forEach((b,i)=>b.onclick=()=>{
  for(const el of levels)el.setAttribute('aria-pressed',String(el===b))
  document.querySelectorAll('.card').forEach(a=>{
   const v=missions[a.dataset.mode]
   a.href=i===2?home+'&sandbox='+a.dataset.mode:lobby+'&mode='+a.dataset.mode+(i===4?'&level=conquest':i===3?'&level=operations':i?'&level=veteran':'')
   a.querySelector('small').textContent=(i===4?'Conquest':i===3?'Operations':i===2?'Free play':v.kind)+'  /  '+v.name
   a.querySelector('p').textContent=i===4?({vietnam:'Push through the river valley with scout carriers and take the radio station.',western:'Lead the posse from the bank to the telegraph wire with a Gatling wagon.',marine:'Pilot a siege skimmer and seize the array before your reserves run dry.'})[a.dataset.mode]:i===3?({vietnam:'Cross the ford, recover the flight log and defend the last Huey.',western:'Break into the vault and get the stolen bonds to the train.',marine:'Breach the array, purge the reactor and uplink to the fleet.'})[a.dataset.mode]:i===2&&a.dataset.mode==='western'?'Build a settlement, saddle up or drive a wagon.':i===2?'Build a base in '+v.region+', recruit a squad and explore by road or helicopter.':v.lead
  })
  document.querySelector('#difficulty').textContent=i===4?'Conquest · 3 flags · 4 classes · Solo or local co-op':i===3?'Operations · 5 sectors · Solo or two players on a local network':i===2?'Free Play · Each map saves its own sandbox.':i?'Veteran · More enemies, faster fire and 25% less time.':'Standard · Learn each mission with Pip and Bolt.'
 })
 document.querySelector('.levels').style.flexWrap='wrap'
 if(!params.has('level')||params.get('level')==='conquest')levels[4].click()
 if(params.get('level')==='operations')levels[3].click()
 if(params.get('level')==='veteran')levels[1].click()
 if(params.get('level')==='free')levels[2].click()
}else if(params.get('level')==='free'){
 location.replace(home+'&sandbox='+id)
}else{
 document.title=missions[id].name+' · Tiny Town'
 root.style.setProperty('--accent',missions[id].color)
 root.innerHTML='<div class="loading"><small>'+missions[id].title+'</small><h2>'+missions[id].name+'</h2>Loading mission…</div>'
 Promise.all([import('./scenario-client.js?v=ops12'),import('./marine.js?v=ops12'),id!=='western'&&params.get('level')==='conquest'?import('./fleet-art.js?v=ops9'):null]).then(([{start},combat,models])=>start(root,id,params.get('level')==='veteran',{models,icon,home,lobby,combat,poster,operations:params.get("level")==="conquest"?"conquest":params.get("level")==="operations",free:params.get('level')==='drill'})).catch(e=>{
  console.error(e)
  root.innerHTML='<div class="loading">Could not start this mission. Check WebGL 2 and reload.<p><a href="'+lobby+'">Return to modes</a></p></div>'
 })
}