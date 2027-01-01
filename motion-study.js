'use strict'
const wristStructures={
  ecrb:'extensor_carpi_radialis_brevis',ecrl:'extensor',ecu:'extensor_carpi_ulnaris',
  fcr:'flexor',fcu:'flexor_carpi_ulnaris',pronator:'pronator',supinator:'supinator_muscle'
}
function studyOptions(container,items,initial,onSelect){
  const row=bodyText(container,'div','','study-options')
  function select(value){
    for(const [i,node] of [...row.children].entries())node.setAttribute('aria-pressed',items[i][0]===value)
  }
  for(const [value,label] of items)bodyText(row,'button',label).onclick=()=>{select(value);onSelect(value)}
  select(initial)
  return {row,select}
}
function studyAnatomy(container,entries,selection){
  const shell=bodyText(container,'div','','study-structure')
  const status=bodyText(shell,'div','','study-status')
  status.setAttribute('role','status')
  const canvas=bodyText(shell,'canvas','')
  canvas.tabIndex=0
  const zoom=bodyText(shell,'div','','study-zoom')
  const label=bodyText(shell,'strong','')
  const anatomy=bodyText(container,'div','','study-roles')
  let az=0,tilt=0,scale=1,mode='bones',band=-1,key,loaded=false,request=0
  function draw(){
    if(!loaded||!shell.clientWidth)return
    const ratio=Math.min(devicePixelRatio,2)
    const width=Math.round(shell.clientWidth*ratio),height=Math.round(shell.clientHeight*ratio)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    viewer.drawStructure(canvas,key,selection,az,tilt,scale,mode,band)
  }
  function reset(){az=tilt=0;scale=1;draw()}
  const drag={}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    Object.assign(drag,{x:e.clientX,y:e.clientY,id:e.pointerId})
  }
  canvas.onpointermove=e=>{
    if(drag.id!==e.pointerId||!canvas.hasPointerCapture(e.pointerId))return
    az-=(e.clientX-drag.x)*.015
    tilt=Math.max(-1,Math.min(1,tilt+(e.clientY-drag.y)*.012))
    drag.x=e.clientX;drag.y=e.clientY
    draw()
  }
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return
    e.preventDefault()
    if(e.key==='Home')return reset()
    az+=e.key==='ArrowLeft'?.28:e.key==='ArrowRight'?-.28:0
    tilt=Math.max(-1,Math.min(1,tilt+(e.key==='ArrowUp'?.19:e.key==='ArrowDown'?-.19:0)))
    draw()
  }
  for(const [name,value] of [['확대',1.22],['축소',1/1.22],['원래 시점',0]]){
    bodyText(zoom,'button',name).onclick=()=>{
      if(!value)return reset()
      scale=Math.min(2.3,Math.max(.68,scale*value))
      draw()
    }
  }
  async function choose(id){
    const token=++request
    const entry=entries.find(item=>item.key===id)
    key=id;band=-1;loaded=false
    reset()
    label.textContent=entry.name
    canvas.setAttribute('aria-label',entry.name+' 위치. 드래그나 방향키로 회전할 수 있어요.')
    canvas.hidden=true
    status.hidden=false
    status.textContent='근육을 불러오고 있어요…'
    anatomy.replaceChildren()
    studyOptions(anatomy,[['bones','뼈와 함께'],['solo','근육만'],['all','주변까지']],mode,v=>{mode=v;draw()})
    const {action,landmark,route}=bodyGuide.parts[key]
    bodyText(anatomy,'strong',action)
    bodyText(anatomy,'p',landmark)
    bodyText(anatomy,'p',route.start+' → '+route.end,'study-route')
    if(route.labels?.length){
      studyOptions(anatomy,[[-1,'전체'],...route.labels.map((title,i)=>[i,title])],-1,v=>{band=v;draw()})
    }
    bodyText(anatomy,'small','위치를 설명하는 참고 모델이에요. 표시된 근육만으로 불편한 원인을 알 수 없어요.')
    const ok=await prepareDetails(id)
    if(token!==request||!shell.isConnected)return
    if(!ok){
      status.replaceChildren()
      bodyText(status,'button','근육 다시 불러오기').onclick=()=>choose(id)
      return
    }
    loaded=true
    status.hidden=true
    canvas.hidden=false
    draw()
  }
  if(entries.length>1){
    const tabs=studyOptions(container,entries.map(item=>[item.key,item.name]),entries[0].key,choose)
    shell.before(tabs.row)
  }
  const observer=new ResizeObserver(draw)
  observer.observe(shell)
  container.closest('dialog').addEventListener('close',()=>observer.disconnect())
  choose(entries[0].key)
}
const studyContrasts=[
  [['hinge','hingeSoft'],'무릎 각도',['살짝 굽힘','조금 더 굽힘'],'발목에서 올린 점선과 주황색 무릎 사이의 간격을 보세요.'],
  [['hipIn','hipOut'],'회전 방향',['허벅지 안쪽 회전','허벅지 바깥 회전'],'무릎은 그대로예요. 주황색 발목이 바깥으로 가는지 반대쪽 발로 다가가는지 보세요.'],
  [['desk','supported'],'받침 위치',['손목 가까이','아래팔까지'],'주황색 점은 책상 모서리, 청록색 선은 아래팔을 받치는 범위예요.'],
  [['wheel','turnWheel'],'운전대',['오래 쥐기','돌리기'],'운전대 중심을 기준으로 손의 위치가 달라지는지 보세요.'],
  [['ulnar','radial'],'기울기',['새끼손가락 쪽','엄지 쪽'],'아래팔 점선을 기준으로 손끝이 어느 쪽으로 이동하는지 보세요.'],
  [['flex','extend'],'굽힘과 폄',['손바닥 쪽','손등 쪽'],'아래팔이 그대로일 때 손목을 중심으로 손끝이 움직이는 방향을 보세요.'],
  [['up','down'],'회전 방향',['손바닥이 위로','손바닥이 아래로'],'손바닥과 손등 중 어느 면이 보이는지 비교하세요.']
]
function viewMovement(wrist,entries,initial='motion',contrast,direction){
  const model=wrist?wristModel:viewer
  const recall=initial==='recall'
  const name=recall?direction+' · 참여 근육':$(wrist?'wrist-head':'view-title').textContent.replace('시연 모델 · ','')
  const original=Number($(wrist?'wrist-time':'time').value)/(wrist?100:1000)
  const first=model?.poses?.([0],false,document.createElement('div'))?.[0]
  if(!first){$('status').textContent='모델이 보이면 다시 눌러 주세요.';return}
  const box=bodyText(document.body,'dialog','','motion-study')
  box.setAttribute('aria-labelledby','study-heading')
  const header=bodyText(box,'div','','study-heading')
  bodyText(header,'h2',name).id='study-heading'
  bodyText(header,'button','닫기').onclick=()=>box.close()
  const tabs=bodyText(box,'div','','study-tabs')
  const motion=bodyText(box,'div','','study-motion')
  const anatomy=bodyText(box,'div','','study-anatomy')
  const warning=bodyText(box,'div','','study-footer')
  const stop=$(wrist?'wrist-stop':'quick-stop')
  if(!stop.hidden)bodyText(warning,'button','중단','danger').onclick=()=>{box.close();stop.click()}
  bodyText(warning,'button','시연으로 돌아가기','primary').onclick=()=>box.close()
  const figure=bodyText(motion,'div','','study-figure')
  if(recall){
    motion.hidden=true
    bodyText(anatomy,'p','앞에서 답한 방향에 참여하는 근육이에요. 지금 보던 연습의 자극 부위와는 다를 수 있어요.','study-caption')
    box.onclose=()=>box.remove()
    box.showModal()
    studyAnatomy(anatomy,entries,{...pick,side:wristScene.side})
    return
  }
  const start=first.firstChild
  const reference=bodyText(figure,'canvas','','study-reference')
  reference.width=start.width;reference.height=start.height
  const ctx=reference.getContext('2d')
  const silhouette=wrist?start:model.poses([0],true)[0].firstChild
  const edge=Math.max(1.4,start.width/360)
  for(let i=0;i<8;i++){
    const phase=i*Math.PI/4
    ctx.drawImage(silhouette,edge*Math.cos(phase),edge*Math.sin(phase))
  }
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='#43ffd5'
  ctx.fillRect(0,0,start.width,start.height)
  ctx.globalCompositeOperation='destination-out'
  ctx.globalAlpha=.84
  ctx.drawImage(silhouette,0,0)
  const current=bodyText(figure,'div','','study-now')
  const dual=bodyText(motion,'div','','study-dual')
  let drawPair
  const caption=bodyText(motion,'p','','study-caption')
  const actions=bodyText(motion,'div','','study-actions')
  let position=initial==='contrast'?.5:original>.05&&original<.95?original:.45
  const play=bodyText(actions,'button','재생')
  const marker=bodyText(actions,'strong','')
  const scrub=bodyText(actions,'input','')
  scrub.type='range';scrub.min=0;scrub.max=100;scrub.step=1
  scrub.setAttribute('aria-label','확대 시연 구간')
  const timeButtons=studyOptions(motion,[[0,'시작'],[.25,'¼ 지점'],[.5,'중간'],[.75,'¾ 지점']],position,t=>{pause();seek(t)})
  const shot=bodyText(current,'div','','pose-shot')
  function seek(t){
    if(!dual.hidden)drawPair(t)
    else if(!model.poses([t],false,shot))return
    reference.style.opacity=t===0?'0':'1'
    position=t
    marker.textContent=Math.round(t*100)+'%'
    scrub.value=Math.round(t*100)
    timeButtons.select(t)
  }
  let pending=0
  function pause(){
    cancelAnimationFrame(pending)
    play.textContent='재생'
    pending=0
  }
  play.onclick=()=>{
    if(pending)return pause()
    const startAt=position>=.99?0:position
    const started=performance.now()
    let last=0
    function advance(now){
      if(!box.open||document.hidden||motion.hidden)return pause()
      if(now-last>=(dual.hidden?45:66)){
        const t=Math.min(1,startAt+(now-started)/6000)
        seek(t)
        last=now
        if(t===1)return pause()
      }
      pending=requestAnimationFrame(advance)
    }
    play.textContent='정지'
    pending=requestAnimationFrame(advance)
  }
  scrub.oninput=()=>{
    pause()
    pending=requestAnimationFrame(()=>{pending=0;seek(Number(scrub.value)/100)})
  }
  function compare(value){
    figure.dataset.mode=value
    caption.textContent=value==='over'?'청록색은 시작 자세예요. 슬라이더로 차이를 살펴보세요.':value==='pair'?'첫 번째는 시작 자세, 두 번째는 선택한 순간이에요.':'슬라이더로 살펴볼 순간을 고르세요.'
    if(value==='pair')figure.prepend(start)
    else start.remove()
  }
  const modes=studyOptions(motion,[['over','겹쳐 보기'],['pair','나란히'],['single','동작만']],'over',compare)
  compare('over')
  function view(mode){
    pause()
    motion.hidden=mode==='anatomy'
    anatomy.hidden=!motion.hidden
    if(!anatomy.hidden){
      $('study-heading').textContent=name
      if(!anatomy.childElementCount)studyAnatomy(anatomy,entries,{...pick,side:wrist?wristScene.side:pick.side})
      return
    }
    dual.hidden=mode!=='contrast'
    figure.hidden=modes.row.hidden=!dual.hidden
    if(!dual.hidden){
      const [ids,title,labels,hint]=contrast
      if(!drawPair){
        dual.dataset.axis=ids[0]
        const targets=labels.map(label=>{
          const pane=bodyText(dual,'div','','study-pane')
          bodyText(pane,'strong',label)
          return bodyText(pane,'div','','pose-shot')
        })
        drawPair=model.studyPair(ids,targets)
      }
      $('study-heading').textContent=title+' 비교'
      caption.textContent=hint+' 지금은 시연만 보세요.'
    }else{
      $('study-heading').textContent=name
      compare(figure.dataset.mode)
    }
    seek(position)
  }
  const pages=[['motion','자세 비교']]
  if(contrast)pages.push(['contrast',contrast[1]])
  if(entries.length)pages.push(['anatomy','근육 경로'])
  if(pages.length>1)studyOptions(tabs,pages,initial,view)
  box.onclose=()=>{
    pause()
    box.remove()
  }
  box.showModal()
  view(initial)
}
