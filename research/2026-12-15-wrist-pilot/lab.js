'use strict'

const el = id => document.getElementById(id)
const label = (id, value) => { el(id).textContent = value }
const options = [1,.5,.25]
const names = {gap:'영상 속 두 손 간격',outline:'손끝 윤곽',helper:'보조 손의 이동',hand_angle:'손의 방향',bend_y:'손목과 손등 높이 차이',knuckle_x:'양쪽 손가락 뿌리의 가로 간격',weight_y:'덤벨 높이'}
let item, motion, draw, failed=false, position=0, rate=0, view=0, study='', playing=false, last=0, request=0
let images = [], activeFrame = -1
const paired = () => motion?.axis==='pair'
const cases = [...pilot.cases].sort((a,b)=>Number(!!b.contact)-Number(!!a.contact))
const groupTitle = rec => rec.contact ? '양손 · 보조' : pilot.motions[rec.id].weight ? '덤벨' : '맨손'
const menu = cases.map((rec,i) => {
  const b = document.createElement('button')
  const group = groupTitle(rec)
  if (!i || group !== groupTitle(cases[i-1])) {
    const h = document.createElement('h2')
    h.textContent = group
    el('items').append(h)
  }
  b.textContent = rec.name
  b.dataset.id = rec.id
  b.onclick = () => select(rec)
  el('items').append(b)
  return b
})
label('total',menu.length)

function pause() {
  playing = false
  cancelAnimationFrame(request)
  label('play','재생')
}
function tick(now) {
  if (!playing) return
  position = (position+Math.max(0,now-last)*pilot.hz*options[rate]/1000) % item.stats.selected
  last = now
  render()
  request = requestAnimationFrame(tick)
}
function play() {
  if (study) setLayer('')
  if (position>=item.stats.selected-1) position=0
  last = performance.now()
  playing = true
  label('play','정지')
  request = requestAnimationFrame(tick)
}
function seek(n) {
  pause()
  position = Math.min(item.stats.selected-1, Math.max(0,n))
  if (study) setLayer('')
  render()
}
function render() {
  const n = Math.max(0,Math.min(position,item.stats.selected-1))
  const frame = Math.round(n)
  if (activeFrame!==frame) {
    activeFrame = frame
    el('seek').value = frame
    el('seek').setAttribute('aria-valuetext', (item.window[0]+frame/pilot.hz).toFixed(1)+'초')
    const photo = images[frame]
    el('frame').src = photo.src
    label('counter',(frame+1)+' / '+item.stats.selected)
    label('stamp',(item.window[0]+frame/pilot.hz).toFixed(1)+' s')
    const dots = item.points[frame] || []
    const svg = el('overlay')
    svg.setAttribute('viewBox',item.stats.fps===10?'0 0 600 600':'0 0 1280 720')
    svg.replaceChildren()
    for (const [i,[x,y]] of dots.entries()) {
      const circle = document.createElementNS(svg.namespaceURI,'circle')
      circle.setAttribute('cx',x)
      circle.setAttribute('cy',y)
      circle.setAttribute('r',item.signal==='gap'?6:item.stats.fps===10?9:13)
      circle.setAttribute('fill',i?'#ffd65c':'#30ecd0')
      svg.append(circle)
    }
    label('pose',dots.length?item.pose:'미검출 · 이웃 프레임으로 보간')
    if (paired() && !study) {
      label('mode',frame<motion.contactFrames[0]?'접근 · 예시':'맞닿은 자세 · 예시')
    }
  }
  if (motion && draw) {
    const j = Math.floor(n)
    const a = motion.phase[j], b = motion.phase[j+1] ?? a
    const layer=study==='contact' ? '' : study==='stretch' ? motion.stretchGroup : study
    draw(motion,a+(b-a)*(n-j),layer,view,n,study==='contact')
  }
}
function setLayer(layer) {
  study = layer
  view = 0
  if (study) pause()
  if (study==='contact') position=motion.inspectFrame
  activeFrame=-1
  for (const btn of el('layers').children) btn.setAttribute('aria-pressed', btn.dataset.layer===study)
  const spread=study==='contact'
  const stretch=study==='stretch'
  label('mode',spread?'접촉면 예시':study?'정지 해부도':'각도는 예시')
  label('motion',spread?'주황 · 맞닿는 범위':study?'주황 · 관련 근육':paired()?
    (motion.family==='back_to_back'?'파랑 · 반대 손':'파랑 · 보조 손'):'손목과 아래팔')
  const direction=stretch ? motion.stretchGroup : study
  const region=direction==='extend'?'아래팔 뒤쪽 폄근':'아래팔 앞쪽 굽힘근'
  label('detail',spread?'맞닿는 위치':stretch?region:study?wristGuide.directions[study].name:'관찰한 차이')
  if (spread) label('note',item.site+' 부근을 주황색으로 표시했습니다. 두 면을 분리해서 보여 주는 예시이며 누를 곳을 안내하는 표시가 아닙니다.')
  else if (study) {
    const muscles=wristGuide.directions[direction].groups.map(k=>wristGuide.muscles[k].name)
    label('note',muscles.join(' · ')+'  /  '+(stretch?'원문에서 설명한 스트레칭 부위의 근육 예시입니다. 실제 늘어나는 정도는 측정하지 않았습니다.':'해당 방향에 참여하는 근육 예시입니다. 영상에서 활성도를 측정하지 않았습니다.'))
  } else label('note',item.note)
  render()
}
function select(rec) {
  pause()
  item=rec
  motion=pilot.motions[rec.id]
  position=0
  activeFrame=-1
  const {stats,window:[lo,hi]}=rec
  images=Array.from({length:stats.selected},(_,i)=>{
    const photo=new Image()
    photo.src='catalog/'+rec.id+'-'+i+'.jpg'
    return photo
  })
  menu.forEach(btn=>btn.setAttribute('aria-current',btn.dataset.id===rec.id?'true':'false'))
  label('method',(paired()?'양손 자세 재구성':motion.weight?'기구 추적':'손 기준점 추적')+'   /   '+names[rec.signal])
  label('name',rec.name)
  el('source').href=rec.source
  label('source',rec.provider+' ↗')
  label('pose',rec.pose)
  label('points',paired()?'기준점':'추적점')
  el('zoom').hidden=rec.signal!=='gap'
  zoomOriginal(!el('zoom').hidden)
  label('peak',paired()?'맞닿은 자세':'전환점')
  el('turn').hidden=failed
  el('scene').hidden=failed
  el('notice').hidden=!!draw && !failed
  label('notice',failed?'3D를 열 수 없습니다. WebGL 설정을 확인하세요.':'모델 준비 중')
  el('seek').max=stats.selected-1
  label('start',lo.toFixed(1)+' s')
  label('end',hi.toFixed(1)+' s')
  label('explain',paired()?'음영은 맞닿은 자세로 본 구간':'상대 움직임  ·  음영은 눈으로 확인한 전환 구간')
  el('wave').setAttribute('d',motion.phase.map((v,i)=>(i?'L':'M')+(1000*i/(stats.selected-1))+' '+(48-v*43)).join(' '))
  const [from,to]=rec.contact || rec.turn
  el('band').setAttribute('x',1000*(from-lo)/(hi-lo))
  el('band').setAttribute('width',1000*(to-from)/(hi-lo))
  const ref = el('reference')
  ref.replaceChildren()
  if (rec.reference) {
    label('explain','선은 덤벨 추적값 · 점은 원본 대조값')
    rec.reference.values.forEach((v,i)=>{
      const point=document.createElementNS(ref.namespaceURI,'circle')
      point.setAttribute('cx',1000*i*rec.reference.step/(stats.selected-1))
      point.setAttribute('cy',48-v*43)
      point.setAttribute('r',3.5)
      point.setAttribute('fill','#132e3d')
      ref.append(point)
    })
  }
  el('layers').replaceChildren()
  const layers=paired() ? (motion.stretchGroup ? ['','contact','stretch'] : ['','contact']) : ['',...motion.directions]
  for (const d of layers) {
    const btn=document.createElement('button')
    btn.dataset.layer=d
    btn.textContent=d==='contact'?'접촉면 보기':d==='stretch'?'스트레칭 부위':d?wristGuide.directions[d].name+' · 근육':'동작'
    btn.onclick=()=>setLayer(d)
    el('layers').append(btn)
  }
  if (paired()) {
    label('result','두 손을 동시에 검출한 장면은 '+stats.selected+'장 중 '+stats.bothDetected+'장입니다. '+names[rec.signal]+'을 기준으로 타이밍을 맞췄습니다. 접촉과 힘은 측정하지 않았습니다.')
  } else {
    const info='손목 검출 '+stats.oneInBox+' / '+stats.selected+'장. '
    const check=stats.check
    label('result',info+(check ? '덤벨 높이의 평균 오차는 '+check.count+'개 시점에서 '+check.maePx+' px로, 이동 폭의 '+check.relativePct+'%입니다.'
      : '추적값이 가장 큰 '+stats.peak.toFixed(1)+'초는 관찰한 전환 구간 '+rec.turn.join('~')+'초 '+(stats.peakInWindow?'안에':'밖에')+' 있습니다.'))
  }
  setLayer('')
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play()
}
el('frame').onerror=()=>{el('absent').hidden=false;el('overlay').style.visibility='hidden'}
el('frame').onload=()=>{el('absent').hidden=true;el('overlay').style.visibility='visible'}
el('play').onclick=()=>playing?pause():play()
el('seek').oninput=e=>seek(+e.target.value)
el('peak').onclick=()=>seek(motion.inspectFrame ?? motion.phase.indexOf(1))
el('back').onclick=()=>seek(activeFrame-1)
el('next').onclick=()=>seek(activeFrame+1)
el('speed').onclick=()=>{rate=(rate+1)%options.length;label('speed',options[rate]+'×')}
el('turn').onclick=()=>{
  if (paired() && study!=='stretch') {
    const side=study==='contact' ? .34 : .64
    view=view===0 ? side : view>0 ? -side : 0
  } else view=(view+Math.PI/2)%(2*Math.PI)
  render()
}
function zoomOriginal(on) {
  el('raw').classList.toggle('closeup',on)
  label('zoom',on?'전체 보기':'손 확대')
}
el('zoom').onclick=()=>zoomOriginal(!el('raw').classList.contains('closeup'))
el('points').onclick=e=>{
  const on=e.target.getAttribute('aria-pressed')!=='true'
  e.target.setAttribute('aria-pressed',on)
  el('overlay').style.display=on?'':'none'
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>render())
function openFromLink() {
  select(cases.find(rec=>rec.id===location.hash.slice(1)) || cases[0])
}
window.addEventListener('hashchange',openFromLink)
openFromLink()
makeWrist(el('scene'),el('packet').payload).then(fn=>{
  draw=fn
  el('notice').hidden=!!motion
  render()
}).catch(err=>{
  console.error(err)
  failed=true
  el('scene').hidden=true
  el('turn').hidden=true
  el('notice').hidden=false
  label('notice','3D를 열 수 없습니다. WebGL 설정을 확인하세요.')
})
