'use strict'
// Coordinates are in the neutral BodyParts3D frame, shared with the 3D viewer.
const bodyCenters={
  head:[.05,1.51],neck:[.035,1.38],shoulder:[.17,1.26],upperarm:[.193,1.14],
  elbow:[.211,1.04],forearm:[.234,.932],wrist:[.249,.825],hand:[.27,.75],
  chest:[.077,1.2],upperback:[.077,1.2],abdomen:[.066,.975],lumbar:[.066,.975],
  groin:[.043,.79],hip:[.087,.81],thigh:[.086,.55],knee:[.079,.38],
  shin:[.08,.18],ankle:[.076,.025],foot:[.081,-.051]
}
function hasMidline(key){
  return ['head','neck','upperback','chest','abdomen','groin','lumbar','hip'].includes(key)
}
function bodyPoint({key,side,zone='',rear=false}){
  const [x,y]=bodyCenters[key]
  const back=zone?zone==='back':rear||['lumbar','upperback','hip'].includes(key)
  const sign=side==='가운데'?0:side==='왼쪽'?1:-1
  const inner=zone==='inner'||zone==='proximal'
  const angle=zone==='outer'?sign*1.5:back?Math.PI:0
  const position=[sign*(inner?.035:x),zone==='proximal'?.687:y,zone==='outer'?.065:back?.013:.148]
  return {key,side,zone,angle,position}
}
function createBodyMap(initial){
  const map=$('map')
  map.hidden=false
  $('scene').hidden=true
  $('stage').classList.add('flat')
  let rear=initial?Math.cos(initial.angle)<0:false,interactive=true,selected=initial,clip=''
  const pieces={
    head:'M0 8 C32 8 28 49 20 59 L12 69 H0Z',
    neck:'M0 69 H12 L14 84 H0Z',
    shoulder:'M14 84 L49 93 Q65 94 67 127 L48 129 L35 108Z',
    upperarm:'M48 129 L67 127 L74 169 L53 169Z',
    elbow:'M53 169 H74 L78 193 H57Z',
    forearm:'M57 193 H78 Q86 211 84 238 H70Z',
    wrist:'M70 238 H84 L86 256 H74Z',
    hand:'M74 256 H86 L94 290 Q95 307 82 302 L72 278 L65 282 L64 271Z',
    chest:'M0 84 H14 L35 108 L48 129 L40 171 H0Z',
    abdomen:'M0 171 H40 L38 194 L45 227 L0 244Z',
    groin:'M0 244 L45 227 L49 256 L5 277 L0 267Z',
    thigh:'M5 277 L49 256 Q57 295 41 354 L12 354Z',
    knee:'M12 354 H41 L39 388 H13Z',
    shin:'M13 388 H39 Q49 423 32 465 H19Z',
    ankle:'M19 465 H32 L34 488 H18Z',
    foot:'M18 488 H34 L48 507 Q49 514 38 514 H19Z'
  }
  function draw(){
    const swap=rear?{chest:'upperback',abdomen:'lumbar',groin:'hip'}:{}
    const halves=[-1,1].map(s=>{
      const side=(rear?-s:s)>0?'왼쪽':'오른쪽'
      return '<g transform="scale('+s+' 1)">'+Object.entries(pieces).map(([id,d])=>{
        const key=swap[id]||id
        const match=(selected?.zone==='crease'?'groin':selected?.key)===key&&(selected.side===side||selected.side==='가운데')
        const label=side+' '+regions[key].label
        const style=match?'hot':interactive&&!selected&&!regions[key].observe.length?'memo-only':''
        return '<path d="'+d+'" class="'+style+'" data-key="'+key+'" data-side="'+side+'" aria-label="'+label+'" '+(interactive?'role="button" tabindex="0"':'')+'/>'
      }).join('')+'</g>'
    })
    map.innerHTML='<svg viewBox="-104 0 208 525" aria-label="몸 '+(rear?'뒷면':'앞면')+'">'+halves.join('')+'</svg>'
    $('front').setAttribute('aria-pressed',!rear)
    $('back').setAttribute('aria-pressed',rear)
    $('hint').textContent=clip?'그림 보기 · 아래의 동작 설명을 참고하세요':interactive?'그림에서 부위를 누르세요':'표시한 부위'
    $('hint').hidden=false
    $('compass').hidden=true
    if(!interactive)return
    for(const part of map.querySelectorAll('path')){
      const {key,side}=part.dataset
      part.onclick=()=>{
        const zone=regions[key].zones?rear?'back':'front':''
        select(bodyPoint({key,side,zone,rear}))
      }
      part.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();part.onclick()}
      }
    }
  }
  function select(hit){selected=hit;rear=Math.cos(hit.angle)<0;choose(hit)}
  function show(id,allow,clear){
    clip=id;interactive=allow
    if(clear){selected=null;rear=false}
    if(selected&&selected.zone)rear=selected.zone==='back'
    draw()
  }
  $('front').onclick=()=>{rear=false;draw()}
  $('back').onclick=()=>{rear=true;draw()}
  return {show,select,refine:()=>show('',true,false),pause(){}}
}
