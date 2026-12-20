'use strict'

const el=id=>document.getElementById(id)
const label=(id,text)=>{el(id).textContent=text}
const {items,hz}=wristDemos
const section=m=>m.axis==='pair'?'양손':m.weight?'덤벨':'맨손'
const rates=[1,.5,.25]
let motion,draw,frame=0,view=0,rate=0,layer='',request=0,last=0
const links=items.map((m,i)=>{
  if(!i || section(m)!==section(items[i-1])){
    const h=document.createElement('h2')
    h.textContent=section(m)
    el('menu').append(h)
  }
  const a=document.createElement('a')
  a.href='#'+m.id
  a.textContent=m.name
  el('menu').append(a)
  return a
})

function render(){
  if(!draw)return
  const j=Math.floor(frame)
  const a=motion.phase[j],b=motion.phase[j+1]??a
  const direction=layer==='contact'?'':layer==='stretch'?motion.stretchGroup:layer
  draw(motion,a+(b-a)*(frame-j),direction,view,frame,layer==='contact')
  el('timeline').value=frame
  el('timeline').setAttribute('aria-valuetext',(frame/hz).toFixed(1)+'초')
}
function pause(){
  cancelAnimationFrame(request)
  request=0
  label('play',frame>=motion.phase.length-1?'다시 재생':'재생')
}
function tick(now){
  frame=Math.min(motion.phase.length-1,frame+Math.max(0,now-last)*rates[rate]*hz/1000)
  last=now
  render()
  if(frame>=motion.phase.length-1)pause()
  else request=requestAnimationFrame(tick)
}
function play(){
  if(layer)setLayer('')
  if(frame>=motion.phase.length-1)frame=0
  last=performance.now()
  label('play','멈춤')
  request=requestAnimationFrame(tick)
}
function setLayer(next){
  layer=next
  view=0
  if(layer==='contact')frame=motion.inspectFrame
  pause()
  for(const b of el('layers').children)b.setAttribute('aria-pressed',b.dataset.layer===layer)
  if(!layer){
    label('legend',motion.axis==='pair'?'파랑 · 반대 손':motion.weight?'덤벨과 손목':'손과 아래팔')
    label('detail','눈여겨볼 움직임')
    label('note',motion.note)
  }else if(layer==='contact'){
    label('legend','주황 · 맞닿는 범위 예시')
    label('detail','두 손을 펼쳐서 본 모습')
    label('note',motion.site+' 부근을 표시했어요. 실제 접촉이나 압력을 측정한 값은 아니에요.')
  }else{
    const stretch=layer==='stretch'
    const d=wristGuide.directions[stretch?motion.stretchGroup:layer]
    label('legend','주황 · 관련 근육 예시')
    label('detail',stretch?(motion.stretchGroup==='flex'?'아래팔 앞쪽 굽힘근':'아래팔 뒤쪽 폄근'):d.name)
    label('note',d.groups.map(k=>wristGuide.muscles[k].name).join(' · ')+' 등 해당 '+(stretch?'스트레칭과 관련된':'방향으로 움직일 때 쓰이는')+' 근육의 예시예요.')
  }
  render()
}
function select(){
  motion=items.find(m=>'#'+m.id===location.hash)||items[0]
  const index=items.indexOf(motion)
  frame=0
  links.forEach((a,i)=>i===index?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))
  const list=el('menu')
  const active=links[index]
  if(list.scrollWidth>list.clientWidth)list.scrollLeft=active.offsetLeft-list.offsetLeft-(list.clientWidth-active.offsetWidth)/2
  el('prev').href=links[(index+items.length-1)%items.length].hash
  el('next').href=links[(index+1)%items.length].hash
  label('group',section(motion)+'　·　'+(index+1)+' / '+items.length)
  label('name',motion.name)
  label('source',motion.provider+' 시범 원문 ↗')
  el('source').href=motion.url
  el('timeline').max=motion.phase.length-1
  const paired=motion.axis==='pair'
  label('keypose',paired?'맞닿은 자세':'전환점')
  el('layers').replaceChildren()
  const modes=paired?['','contact']:['',...motion.directions]
  if(motion.stretchGroup)modes.push('stretch')
  for(const key of modes){
    const b=document.createElement('button')
    b.dataset.layer=key
    b.textContent=key==='contact'?'접촉면 보기':key==='stretch'?'스트레칭 부위':key?wristGuide.directions[key].name+' · 근육':'동작'
    b.onclick=()=>setLayer(key)
    el('layers').append(b)
  }
  setLayer('')
  if(draw&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
}
function seek(n){
  frame=n
  if(layer)setLayer('')
  else{pause();render()}
}
el('play').onclick=()=>request?pause():play()
el('rate').onclick=()=>{rate=(rate+1)%rates.length;label('rate',rates[rate]+'×')}
el('timeline').oninput=e=>seek(+e.target.value)
el('keypose').onclick=()=>seek(motion.inspectFrame??motion.phase.indexOf(1))
el('angle').onclick=()=>{
  if(motion.axis==='pair'&&layer!=='stretch'){
    const offset=layer==='contact'?.34:.64
    view=view===0?offset:view>0?-offset:0
  }else view=(view+Math.PI/2)%(2*Math.PI)
  render()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('hashchange',select)
window.addEventListener('resize',render)
select()
makeWrist(el('scene'),el('packet').payload).then(fn=>{
  draw=fn
  select()
  el('notice').hidden=true
  for(const id of ['layers','angle','player'])el(id).hidden=false
}).catch(()=>{
  draw=null
  label('notice','3D를 열 수 없어요. 아래 동작 설명과 시범 원문을 확인해 주세요.')
})
