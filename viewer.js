'use strict'
// Sample the same bands used to colour the mesh. These are regions, not attachment points.
function segmentCenters(parts,project){
  const sums=[0,1,2].map(()=>new THREE.Vector3())
  const counts=[0,0,0],point=new THREE.Vector3()
  for(const part of parts){
    const p=part.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i)
      const t=project(point),band=Math.floor(t*3)
      if(band<0||band>2||Math.abs(t-(band+.5)/3)>.08)continue
      sums[band].add(point)
      counts[band]++
    }
  }
  return counts.every(Boolean)?sums.map((v,i)=>v.divideScalar(counts[i])):[]
}
function segmentLabels(parent){
  const container=document.createElement('div')
  container.className='segment-tags'
  parent.append(container)
  return (points=[],labels,selected,choose)=>{
    if(points.length!==3){container.replaceChildren();return}
    const w=parent.clientWidth,h=parent.clientHeight
    const rank=points.map((p,i)=>i).sort((a,b)=>points[a].y-points[b].y||points[b].x-points[a].x)
    points.forEach(({x,y,z},i)=>{
      let tag=container.children[i]
      if(!tag){
        tag=document.createElement('button')
        container.append(tag)
        tag.append(document.createElement('span'),document.createElement('i'))
      }
      const left=x>0
      tag.hidden=Math.abs(x)>.98||Math.abs(y)>.97||Math.abs(z)>1
      tag.className=left?'left':'right'
      tag.firstChild.textContent=labels[i]
      tag.setAttribute('aria-pressed',i===selected)
      tag.onclick=()=>choose(i)
      const first=Math.max(126,h*.29),last=Math.min(h-80,h*.74)
      const top=last-(last-first)*rank.indexOf(i)/2
      tag.style.top=top+'px'
      const dx=w*(x+1)/2-(left?18:w-18),dy=h*(1-y)/2-top
      tag.lastChild.style.width=Math.hypot(dx,dy)+'px'
      tag.lastChild.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
    })
  }
}
function copyPose(scene,cues,top,height){
  const shot=document.createElement('div')
  shot.className='pose-shot'
  const full=scene.clientHeight
  for(const source of [scene,cues]){
    const frame=document.createElement('canvas')
    frame.width=source.width
    frame.height=Math.round(height/full*source.height)
    frame.getContext('2d').drawImage(source,0,Math.round(top/full*source.height),frame.width,frame.height,0,0,frame.width,frame.height)
    shot.append(frame)
  }
  return shot
}
function poseComparison(controls,labels,times,second,wrist=false){
  const line=document.createElement('div')
  line.className='pose-tools'
  controls.before(line)
  const open=bodyText(line,'button','나란히 보기','pose-open')
  line.append(controls)
  open.setAttribute('aria-haspopup','dialog')
  open.onclick=()=>{
    const model=wrist?wristModel:viewer
    const poses=model?.poses?.(times)
    if(!poses){
      $('status').textContent='시연을 준비하고 있어요. 모델이 보이면 다시 눌러 주세요.'
      return
    }
    const box=document.createElement('dialog')
    box.className='pose-dialog'
    box.setAttribute('aria-labelledby','pose-title')
    const heading=bodyText(box,'div','','pose-top')
    bodyText(heading,'strong','자세 비교')
    const close=bodyText(heading,'button','닫기')
    close.onclick=()=>box.close()
    bodyText(box,'h2',$(wrist?'wrist-head':'view-title').textContent).id='pose-title'
    bodyText(box,'p','같은 각도에서 본 시연이에요. 따라 하지 않고 두 자세의 차이를 살펴보세요.')
    const grid=bodyText(box,'div','','pose-grid')
    const slots=[0,second]
    function draw(){
      grid.replaceChildren()
      slots.forEach((i,k)=>{
        const figure=bodyText(grid,'div','','pose-pane')
        const tabs=bodyText(figure,'div','','pose-tabs')
        tabs.setAttribute('role','group')
        tabs.setAttribute('aria-label',(k?'두':'첫')+' 번째 자세')
        labels.forEach((label,j)=>{
          const b=bodyText(tabs,'button',label)
          b.setAttribute('aria-pressed',i===j)
          b.onclick=()=>{
            if(slots[1-k]===j)slots[1-k]=i
            slots[k]=j
            draw()
            grid.children[k].querySelector('[aria-pressed=true]').focus({preventScroll:true})
          }
        })
        figure.append(poses[i])
      })
    }
    draw()
    const tools=bodyText(box,'div','','pose-bottom')
    const toggle=bodyText(tools,'button','안내선')
    function guides(on){
      toggle.setAttribute('aria-pressed',on)
      grid.classList.toggle('plain',!on)
    }
    guides($(wrist?'wrist-guides':'guides').getAttribute('aria-pressed')==='true')
    toggle.onclick=()=>guides(grid.classList.contains('plain'))
    const stop=$(wrist?'wrist-stop':'quick-stop')
    if(!stop.hidden)bodyText(tools,'button','중단','danger').onclick=()=>{box.close();stop.click()}
    bodyText(tools,'button','시연으로 돌아가기','primary').onclick=()=>box.close()
    box.onclose=()=>box.remove()
    document.body.append(box)
    box.showModal()
  }
}
function createViewer(onPick,skin) {
  const T=THREE, V=T.Vector3, el=id=>document.getElementById(id)
  const canvas=el('scene'), stage=el('stage')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,30)
  scene.add(new T.HemisphereLight(0xf6fdff,0xb5c9bd,1.75))
  for(const [x,y,z,intensity] of [[-3,6,-4,2.45],[4,4,3,1.85],[2,1,-4,.55]]){
    const light=new T.DirectionalLight(0xffffff,intensity)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const surface=createSurface(scene,skin)
  let motion=null
  const visual=createBodyVisual(renderer,scene,surface,stage,canvas)
  const shadowCanvas=document.createElement('canvas')
  shadowCanvas.width=shadowCanvas.height=128
  const ctx=shadowCanvas.getContext('2d'), shade=ctx.createRadialGradient(64,64,0,64,64,64)
  shade.addColorStop(0,'#020b16ba');shade.addColorStop(1,'#020b1600')
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.2,.73),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  scene.add(shadow)
  let mark=null, clip='', allowPick=true, running=false, progress=0, rate=1
  let yaw=0, pitch=.035, center=new V(), zoom=1, span=2, dirty=true
  let goal, pointer=null, last=0, group=''
  let layer='all',relatedGroups=[],band=-1
  const landmarks=el('landmarks'),pin=el('location-pin')
  const tagSegments=segmentLabels(stage)
  let centers=[],chooseSegment
  const spotList=[
    [['shoulder','어깨'],['elbow','팔꿈치'],['wrist','손목'],['thigh','허벅지'],['knee','무릎'],['ankle','발목']],
    [['neck','목'],['upperback','등'],['lumbar','허리'],['hip','엉덩이'],['thigh','허벅지'],['shin','종아리']]
  ]
  function placeLabels(width,height,facing){
    const rear=facing<0
    landmarks.hidden=!!mark||!allowPick||!!clip||zoom!==1||Math.abs(facing)<.997||Math.abs(pitch)>.09||!!goal
    el('compass').classList.toggle('with-labels',!landmarks.hidden)
    if(!landmarks.hidden){
      const signature=[width,height,rear].join('/')
      if(landmarks.dataset.view!==signature){
        landmarks.dataset.view=signature
        landmarks.replaceChildren()
        spotList[Number(rear)].forEach(([key,label],i)=>{
          const left=i%2===0
          const [x,y]=bodyCenters[key]
          const top=height*(.5+(.775-y)/span)
          const reach=width/2-x*height/span
          const b=document.createElement('button')
          b.textContent=label
          b.className=left?'west':'east'
          const side=(left!==rear)?'오른쪽':'왼쪽'
          b.setAttribute('aria-label',side+' '+label+' 표시')
          b.style.top=top+'px'
          const inset=width*(matchMedia('(max-width:850px)').matches?.04:.09)
          b.style.setProperty('--line-size','max(0px, calc('+(reach-inset)+'px - var(--tag)))')
          b.onclick=()=>{
            const hit=hitAt((left?-1:1)*2*x*height/span/width,1-2*top/height)
            if(hit?.key===key){mark=hit;onPick(mark)}
            else select(bodyPoint({key,side,zone:regions[key].zones?(rear?'back':'front'):'',rear}))
          }
          landmarks.append(b)
        })
      }
    }
    pin.hidden=true
    if(!mark?.pos||clip||group||!['location','result'].includes(stage.dataset.page))return
    const projected=mark.pos.clone().project(camera)
    if(Math.cos(yaw-mark.angle)<.25)return
    pin.hidden=false
    pin.style.left=(1+projected.x)*50+'%'
    pin.style.top=(1-projected.y)*50+'%'
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  function pose(t){
    surface.show(!clip)
    shadow.position.set(0,clip?0:-.08,clip?0:.08)
    motion?.pose(clip,mark,t)
    dirty=true
  }
  function tint(){
    surface.paint(group?null:mark)
    if(clip)motion.tint(mark?.study?null:mark)
    dirty=true
  }
  function sync(){
    const width=stage.clientWidth,full=stage.clientHeight
    const height=visual.height(full),aspect=width/height
    const h=span/zoom
    camera.near=clip==='body_arch'?4.845:.1
    camera.far=visual.depth()
    camera.left=-aspect*h*.5;camera.right=aspect*h*.5
    camera.top=h*.5;camera.bottom=-h*.5
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5).add(center)
    camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    el('front').setAttribute('aria-pressed',Math.cos(yaw)>.85)
    el('back').setAttribute('aria-pressed',Math.cos(yaw)<-.85)
    const facing=Math.cos(yaw)
    el('compass').hidden=!!mark||!!clip||Math.abs(facing)<.9||zoom>1.2
    el('compass').classList.toggle('rear',facing<0)
    placeLabels(width,full,facing)
    if(centers.length)tagSegments(centers.map(v=>v.clone().project(camera)),bodyGuide.parts[group].route.labels,band,chooseSegment)
    visual.draw(motion,camera,width,full,height)
    dirty=false
  }
  function frame(now){
    const elapsed=Math.max(0,now-last)
    if(running){
      progress=(progress+Math.min(250,elapsed)*rate/6500)%1
      el('time').value=Math.round(progress*1000)
      pose(progress)
    }
    last=now
    if(goal){
      const f=reduce?1:1-Math.exp(-elapsed/75)
      center.lerp(goal.center,f)
      span+=(goal.span-span)*f
      const a=goal.yaw-yaw
      yaw+=Math.atan2(Math.sin(a),Math.cos(a))*f
      pitch+=(goal.pitch-pitch)*f
      if(center.distanceTo(goal.center)<.001&&Math.abs(goal.span-span)<.001&&Math.abs(Math.sin(a/2))<.001&&Math.abs(pitch-goal.pitch)<.001)goal=null
      dirty=true
    }
    if(dirty)sync()
    requestAnimationFrame(frame)
  }
  function home(){
    zoom=1
    const ratio=visual.height(stage.clientHeight)/stage.clientWidth
    goal={center:new V(0,.775,.085),span:Math.max(2.01,ratio*.98),yaw:0,pitch:.035}
    const sign=mark?.side==='오른쪽'?-1:1
    if(clip&&visual.camera(goal,clip,sign,ratio)){
      dirty=true
      return
    }
    if(group){
      const focus=surface.frame(group,mark,layer==='pair'?relatedGroups[0]:null)
      goal.center.set(...focus.center)
      const padding=layer==='solo'||layer==='pair'?Math.max(1,stage.clientHeight/Math.max(160,stage.clientHeight-125)/1.53):1
      goal.span=Math.max(focus.span*padding,ratio*focus.span*.86)
      goal.yaw=group==='pelvis'?0:sign*muscles[group].yaw
      if(mark.side==='가운데'&&group!=='pelvis')goal.yaw=Math.abs(muscles[group].yaw)>1.6?Math.PI:0
      if(focus.pairYaw!==undefined)goal.yaw+=Math.atan(Math.tan(focus.pairYaw-goal.yaw))*.84
      goal.pitch=mark.key==='foot'&&['hallux','littletoe','flexor_hallucis_brevis','flexor_digitorum_brevis'].includes(group)?-1.1:group==='supraspinatus'?.56:.12
    }else if(clip&&clips[clip].guide.position==='누워서'){
      goal.center.set(0,.27,-.1)
      goal.yaw=sign*(clip==='sway'||clip==='fallout'?.48:1.31)
      goal.pitch=clip==='sway'||clip==='fallout'?.78:.32
      goal.span=Math.max(clip==='sway'||clip==='fallout'?1.94:1.3,ratio*2.09)
    }else if(clip==='outward'||clip==='lean'){
      goal.center.set(0,clip==='lean'?.79:.92,.19)
      goal.span=Math.max(1.4,ratio*1.42)
      goal.yaw=sign*.12
      goal.pitch=clip==='outward'?.55:.07
    }else if(clip==='spread'){
      goal.center.set(sign*.27,1.09,.315)
      goal.span=Math.max(.44,ratio*.46)
      goal.yaw=sign*.12
      goal.pitch=1.19
    }else if(clip==='circle'){
      goal.center.set(sign*.14,.23,.53)
      goal.yaw=sign*.55
      goal.pitch=.48
      goal.span=Math.max(.79,ratio*.8)
    }else if(clip&&mark.key==='shoulder'){
      const sideLift=clip==='lateral'||clip==='abduct'
      goal.center.set(sign*(sideLift?.23:.05),1.20,clip==='raise'?.23:.10)
      goal.span=Math.max(1.49,ratio*(sideLift?1.45:1.32))
      goal.yaw=sign*(clip==='raise'?1.13:clip==='across'?.32:clip==='lateral'?.38:.10)
      if(sideLift&&mark.zone==='back')goal.yaw=sign*(Math.PI-Math.abs(goal.yaw))
      goal.pitch=.085
    }else if(clip){
      const upper=['turn','stretch','raise','open','curl','wrist','grip','reach'].includes(clip)
      const seated=clip!=='rise'
      const height=upper?1.23:seated?.645:.84
      const front=['turn','stretch','open','twist','grip'].includes(clip)
      goal.center.set(0,height,upper?.1:.2)
      if(['wrist','grip'].includes(clip))goal.center.set(mark.side==='오른쪽'?-.26:.26,.98,.2)
      goal.yaw=front?0:(mark.side==='오른쪽'?-1:1)*1.15
      if(mark.zone==='back')goal.yaw=sign*1.95
      goal.span=['wrist','grip'].includes(clip)?1.02:upper?Math.max(1.26,ratio*(clip==='open'?1.9:1.24)):Math.max(seated?1.85:2.25,ratio*1.52)
      goal.pitch=.12
      if(['toe','heel','slide'].includes(clip)){
        goal.center.set(sign*.07,.28,.36)
        goal.yaw=sign*1.11
        goal.span=Math.max(.94,ratio*.99)
        goal.pitch=.18
      }
      if(clip==='march'){
        goal.center.set(sign*.05,.60,.20)
        goal.span=Math.max(1.61,ratio*1.22)
        goal.yaw=sign*1.36
      }
      if(clip==='wrist'||clip==='roll'){
        goal.center.set(sign*.28,1.08,.22)
        goal.span=Math.max(.74,ratio*.77)
        goal.yaw=sign*(clip==='roll'?.74:.4)
        goal.pitch=clip==='roll'?.44:1.02
      }
    }else if(mark){
      goal.center.copy(mark.pos)
      goal.span=Math.max(.85,ratio*.78)
      goal.yaw=mark.angle
      if(mark.key==='shoulder'){
        goal.center.set(sign*.165,1.275,.075)
        goal.span=Math.max(.64,ratio*.58)
        if(mark.zone)goal.yaw=sign*({front:.36,back:2.78,outer:1.5})[mark.zone]
      }else if(mark.key==='thigh'||mark.key==='shin'){
        const thigh=mark.key==='thigh'
        goal.center.set(sign*.088,thigh?.60:.18,thigh?.089:.055)
        goal.span=Math.max(.64,ratio*.52)
        goal.yaw=mark.zone==='back'?Math.PI:0
      }else if(mark.key==='abdomen'||mark.key==='groin'||mark.zone==='crease'){
        goal.center.set(0,mark.key==='abdomen'?.958:.815,.105)
        goal.span=Math.max(.69,ratio*.56)
        goal.yaw=0
      }
    }
    dirty=true
  }
  function hitAt(nx,ny) {
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(nx,ny),camera)
    return surface.locate(ray,yaw)
  }
  function selectAt(nx,ny){
    if(!allowPick)return
    const hit=hitAt(nx,ny)
    if(!hit)return
    mark=hit
    onPick(mark)
  }
  function adjust(dx,dy){
    goal=null
    yaw-=dx*.011
    pitch=T.MathUtils.clamp(pitch+dy*.008,-1.22,1.22)
    dirty=true
  }
  const touches=new Map()
  function distance(){
    const [a,b]=touches.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    if(e.pointerType==='touch'){
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(touches.size>1){pointer=null;return}
    }
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
    el('aim').hidden=true
    el('hover').hidden=true
  }
  canvas.onpointerleave=()=>{el('hover').hidden=true}
  let hoverFrame=0
  function previewAt(x,y){
    hoverFrame=0
    if(!allowPick||pointer||!canvas.matches(':hover'))return
    const rect=canvas.getBoundingClientRect()
    const hit=hitAt(2*x/rect.width-1,1-2*y/rect.height)
    const tag=el('hover')
    tag.hidden=!hit
    if(!hit)return
    tag.textContent=areaLabel(hit)
    tag.style.top=Math.max(10,y-52)+'px'
    tag.style.left=Math.max(8,Math.min(rect.width-tag.offsetWidth-8,x-tag.offsetWidth/2))+'px'
  }
  canvas.onpointermove=e=>{
    if(!pointer&&allowPick&&e.pointerType==='mouse'&&!hoverFrame){
      hoverFrame=requestAnimationFrame(()=>previewAt(e.offsetX,e.offsetY))
    }
    if(touches.size===2&&touches.has(e.pointerId)){
      const before=distance()
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(before>4)magnify(distance()/before)
      return
    }
    if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(!pointer||pointer.id!==e.pointerId)return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if(!pointer.moved&&Math.hypot(dx,dy)<5)return
    pointer.moved=true
    if(e.shiftKey||zoom>1.05&&!clip) {
      const k=span/zoom/stage.clientHeight
      center.addScaledVector(new V().setFromMatrixColumn(camera.matrixWorld,0),-dx*k)
      center.addScaledVector(new V().setFromMatrixColumn(camera.matrixWorld,1),dy*k)
      goal=null;dirty=true
    }else adjust(dx,dy)
    pointer.x=e.clientX;pointer.y=e.clientY
  }
  canvas.onpointerup=e=>{
    touches.delete(e.pointerId)
    if(!pointer||pointer.id!==e.pointerId)return
    const rect=canvas.getBoundingClientRect()
    if(!pointer.moved)selectAt(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    pointer=null
  }
  canvas.onpointercancel=e=>{touches.delete(e.pointerId);pointer=null}
  let aimX=0,aimY=0
  canvas.onkeydown=e=>{
    if(!allowPick||!['Enter','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    if(e.key==='Enter'){el('aim').hidden=true;selectAt(aimX,aimY);aimX=aimY=0;return}
    const step=e.shiftKey?2:9
    aimX=T.MathUtils.clamp(aimX+(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*2*step/stage.clientWidth,-1,1)
    aimY=T.MathUtils.clamp(aimY+(Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown'))*2*step/stage.clientHeight,-1,1)
    el('aim').hidden=false
    el('aim').style.left=(1+aimX)*50+'%'
    el('aim').style.top=(1-aimY)*50+'%'
  }
  function magnify(k){
    zoom=T.MathUtils.clamp(zoom*k,.65,3.2)
    if(!clip)el('hint').textContent=zoom>1.05?'드래그로 이동 · ⛶ 시점 복원':allowPick?'드래그로 회전 · 눌러서 표시':'드래그로 회전'
    dirty=true
  }
  el('in').onclick=()=>magnify(1.23)
  el('out').onclick=()=>magnify(1/1.23)
  el('fit').onclick=()=>{
    home()
    el('hint').textContent=allowPick?'드래그로 회전 · 눌러서 표시':'드래그로 회전'
  }
  for(const [id,a] of [['front',0],['back',Math.PI]])el(id).onclick=()=>{
    goal={center:center.clone(),span,yaw:a,pitch:.06}
  }
  function play(val){
    running=Boolean(clip&&val)
    el('pause').textContent=running?'멈춤':'재생'
    if(running)clearStep()
  }
  function clearStep(){
    for(const step of document.querySelectorAll('.steps [aria-pressed=true],.body-scrub [aria-pressed=true]'))step.setAttribute('aria-pressed',false)
  }
  el('pause').onclick=()=>play(!running)
  el('time').oninput=e=>{play(false);clearStep();progress=e.target.value/1000;pose(progress)}
  el('guides').onclick=()=>{
    const active=el('guides').getAttribute('aria-pressed')!=='true'
    el('guides').setAttribute('aria-pressed',active)
    stage.classList.toggle('hide-guides',!active)
  }
  el('speed').onclick=()=>{rate=rate===1?.5:1;el('speed').textContent=rate+'×'}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
  new ResizeObserver(()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);home()}).observe(stage)
  function show(id,interactive,clear=false){
    visual.reset()
    clip=id
    el('hover').hidden=true
    el('aim').hidden=true
    allowPick=interactive
    motion?.props(clip,mark)
    if(clear){mark=null;yaw=0}
    group=''
    layer='all'
    centers=[]
    tagSegments()
    band=-1
    el('layers').hidden=true
    el('guides').hidden=true
    surface.reveal('',mark)
    tint()
    canvas.style.cursor=interactive?'crosshair':'grab'
    progress=0;el('time').value=0
    el('controls').hidden=!clip;el('hint').hidden=Boolean(clip)
    el('hint').textContent=interactive?'드래그로 회전 · 눌러서 표시':'드래그로 회전'
    play(!reduce)
    pose(0)
    home()
    if(clear){center.copy(goal.center);span=goal.span;pitch=goal.pitch}
  }
  show('',true,true)
  requestAnimationFrame(frame)
  function refine(){
    tint()
    home()
  }
  function applyLayer(){
    surface.reveal(group,mark,relatedGroups,layer)
    if(band>=0)surface.section(group,mark,band,layer==='pair')
    centers=layer==='solo'&&chooseSegment?surface.centers(group,mark):[]
    if(!centers.length)tagSegments()
    for(const b of el('layers').children)b.setAttribute('aria-pressed',b.dataset.layer===layer)
    dirty=true
  }
  const pairLayer=el('layers').querySelector('[data-layer=pair]')
  let layerRequest=0
  for(const b of el('layers').children)b.onclick=async()=>{
    const request=++layerRequest
    if(b===pairLayer){
      const peer=bodyGuide.parts[group].route.peer
      const ok=await prepareDetails(peer)
      if(request!==layerRequest||!group||!chooseSegment)return
      if(!ok){el('view-title').textContent='함께 볼 근육을 열지 못했어요. 다시 선택해 주세요.';return}
      relatedGroups=[peer]
    }else if(chooseSegment)relatedGroups=[]
    layer=b.dataset.layer
    if(chooseSegment){
      bodyChoice.isolate=layer==='solo'?group:null
      el('view-title').textContent=layer==='pair'?'주황 '+muscles[group].label+' · 청록 '+muscles[relatedGroups[0]].label:'해부 보기 · '+muscles[group].label
    }
    applyLayer()
    home()
  }
  function inspect(value,related=[],selectSegment){
    group=value
    layerRequest++
    chooseSegment=selectSegment
    const peer=chooseSegment&&bodyGuide.parts[value].route.peer
    pairLayer.hidden=!peer||!muscles[peer].modeled
    if(!pairLayer.hidden)pairLayer.title=muscles[peer].label+'와 비교'
    if(selectSegment&&bodyChoice.isolate===value)layer='solo'
    relatedGroups=related
    el('layers').hidden=group==='pelvis'
    applyLayer()
    el('hint').textContent=related.length?'주황은 선택한 근육 · 청록은 같은 동작의 다른 근육':'드래그로 회전'
    tint()
    home()
  }
  function addRig(data){
    motion=createMotionRig(scene,data)
  }
  function select(hit){
    mark={...hit,pos:new V(...hit.position)}
    onPick(mark)
  }
  function seek(t){
    play(false)
    progress=t
    el('time').value=1000*t
    pose(t)
  }
  function guide(key,index=-1){
    band=index
    const labels=visual.start(motion,clip,mark,key,index,progress)
    el('guides').hidden=el('motion-lines').hidden
    home()
    return labels
  }
  function poses(times){
    if(!clip||!motion)return
    const before=progress
    play(false)
    if(goal){
      center.copy(goal.center)
      span=goal.span
      yaw=goal.yaw
      pitch=goal.pitch
      goal=null
    }
    try{
      return times.map(t=>{
        seek(t)
        sync()
        return copyPose(canvas,el('motion-lines'),0,visual.height(stage.clientHeight))
      })
    }finally{
      seek(before)
      sync()
    }
  }
  function capture(){
    if(clip||!mark||group||stage.classList.contains('no-area'))return
    const image=document.createElement('canvas')
    image.width=860
    image.height=540
    const pen=image.getContext('2d')
    const gradient=pen.createRadialGradient(430,245,0,430,245,470)
    gradient.addColorStop(0,'#214353')
    gradient.addColorStop(1,'#091825')
    pen.fillStyle=gradient
    pen.fillRect(0,0,860,540)
    const width=stage.clientWidth,height=stage.clientHeight
    const scale=Math.min(860/width,540/height)
    const w=Math.round(width*scale),h=Math.round(height*scale)
    try{
      renderer.setSize(w,h,false)
      sync()
      pen.drawImage(canvas,(860-w)/2,(540-h)/2,w,h)
      if(!pin.hidden){
        const x=(860-w)/2+w*parseFloat(pin.style.left)/100
        const y=(540-h)/2+h*parseFloat(pin.style.top)/100
        pen.beginPath()
        pen.arc(x,y,10,0,2*Math.PI)
        pen.fillStyle='#d5332b'
        pen.fill()
        pen.lineWidth=4
        pen.strokeStyle='#fff'
        pen.stroke()
      }
    }finally{
      renderer.setSize(width,height,false)
      dirty=true
    }
    return image
  }
  return {show,guide,capture,poses,refine,inspect,addRig,select,seek,setStudy:hit=>{mark=hit},addDetails(parts){surface.addDetails(parts);if(group)applyLayer()},pause:()=>play(false)}
}

function createMotionRig(scene,BODY){
  const T=THREE,V=T.Vector3,Q=T.Quaternion
  const read=(str,Type)=>new Type(binaryBytes(str).buffer)
  const points=Float32Array.from(read(BODY.p,Int16Array),n=>n/16600)
  const idx=read(BODY.j,Uint8Array),weights=Float32Array.from(read(BODY.w,Uint8Array),n=>n/255)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.BufferAttribute(points,3))
  geom.setAttribute('skinIndex',new T.BufferAttribute(idx,4))
  geom.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  geom.setIndex(new T.BufferAttribute(read(BODY.f,Uint16Array),1))
  geom.computeVertexNormals()
  const parts=[],smoothed=new Float32Array(points.length/3)
  const heatAttr=new T.BufferAttribute(smoothed,1)
  geom.setAttribute('heat',heatAttr)
  const mesh=new T.SkinnedMesh(geom,studioMaterial('rig'))
  const bones=BODY.rig.map(([name])=>Object.assign(new T.Bone(),{name}))
  const rig=Object.fromEntries(bones.map(b=>[b.name,b]))
  BODY.rig.forEach(([,p,x,y,z],i)=>{
    const parent=p<0?mesh:bones[p]
    parent.add(bones[i])
    bones[i].position.set(x,y,z)
    if(p>=0) bones[i].position.sub(new V(...BODY.rig[p].slice(2)))
  })
  studioEyes(rig.head,[.031,.038,.085],[.015,.010,.010])
  mesh.bind(new T.Skeleton(bones))
  mesh.normalizeSkinWeights()
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  const dumbbell=new T.Group()
  const steel=new T.MeshStandardMaterial({color:0x344444})
  const disc=new T.MeshStandardMaterial({color:0x0d7e6a})
  for(const y of [-.081,0,.081]){
    const radius=y===0?.013:.042
    const part=new T.Mesh(new T.CylinderGeometry(radius,radius,y===0?.16:.043,24),y===0?steel:disc)
    part.position.y=y
    dumbbell.add(part)
  }
  const pelvisRest=rig.pelvis.position.clone()
  const chair=new T.Group()
  function chairPart(x,y,z,w,h,d,color){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
    part.position.set(x,y,z)
    chair.add(part)
  }
  chairPart(0,.398,-.04,.49,.05,.46,0x86a6a1)
  for(const x of [-.203,.203])for(const z of [-.24,.08])chairPart(x,.191,z,.031,.382,.031,0x3b5e60)
  chair.visible=false
  scene.add(chair)
  const getPoint=i=>new V().fromArray(points,3*i)
  function classify(i) {
    const {x,y,z}=getPoint(i), ax=Math.abs(x)
    let b=4*i
    for(let k=b+1;k<4*i+4;k++) if(weights[k]>weights[b])b=k
    const bone=bones[idx[b]].name
    if(y>1.482)return 'head'
    if(y>1.39&&ax<.093)return 'neck'
    if(/arm|hand|thumb|pinky|ring|middle|index/.test(bone)||y>1.23&&ax>.157) {
      if(y>1.285)return 'shoulder'
      if(y>1.20)return 'upperarm'
      if(y>1.14&&ax<.403)return 'elbow'
      if(ax<.437)return 'forearm'
      if(ax<.49&&z<.236)return 'wrist'
      return 'hand'
    }
    if(y>1.385)return 'shoulder'
    if(y>1.12)return z>.026?'chest':'upperback'
    if(y>.918)return z>.041?'abdomen':'lumbar'
    if(y>.774)return z>.065&&ax<.119?'abdomen':'hip'
    if(y>.553)return 'thigh'
    if(y>.438)return 'knee'
    if(y>.125)return 'shin'
    if(y>.043&&z<.082)return 'ankle'
    return 'foot'
  }
  for(let i=0;i<smoothed.length;i++)parts.push(classify(i))
  const heat=new Float32Array(parts.length)
  const weight=new Uint16Array(parts.length)
  const triangles=geom.index.array
  for(const i of triangles)weight[i]++
  const setRotation=(bone,x=0,y=0,z=0)=>bone.quaternion.setFromEuler(new T.Euler(x,y,z,'ZXY'))
  const worldRotation=(bone,q)=>{
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new Q()).invert().multiply(q))
  }
  const rotation=(x=0,y=0,z=0)=>new Q().setFromEuler(new T.Euler(x,y,z,'ZXY'))
  const mat=new T.Mesh(new T.BoxGeometry(.83,.023,1.86),new T.MeshStandardMaterial({color:0x81aba1,roughness:1}))
  mat.position.set(0,-.015,-.10)
  mat.visible=false
  scene.add(mat)
  function solveJoint(start,end,a,b,axis){
    const line=end.clone().sub(start),d=line.length()
    const offset=(a*a-b*b+d*d)/(2*d)
    line.normalize()
    axis.addScaledVector(line,-line.dot(axis)).normalize()
    return start.clone().addScaledVector(line,offset).addScaledVector(axis,Math.sqrt(Math.max(0,a*a-offset*offset)))
  }
  function floorPose(clip,w,wave,side){
    // Place the chain relative to the shoulders, then solve each knee between hip and ankle.
    const bridge=clip==='bridge'?w:0,tilt=clip==='pelvic'?w:0
    const roll=clip==='sway'?wave:0,hug=clip==='hug'?w:0
    setRotation(rig.pelvis,-.35*bridge-.16*tilt,-.22*roll)
    setRotation(rig.spine_01,.05*bridge+.21*tilt,.10*roll)
    setRotation(rig.spine_02,.08*bridge-.05*tilt,.12*roll)
    setRotation(rig.spine_03,.22*bridge)
    setRotation(rig.neck_01,-.09)
    const neck=rig.neck_01.getWorldPosition(new V())
    rig.pelvis.position.add(new V(0,1.441,.015).sub(neck))
    for(const s of [-1,1]){
      const limb=name=>rig[name+(s<0?'_r':'_l')]
      const thigh=limb('thigh'),calf=limb('calf'),foot=limb('foot')
      const hip=thigh.getWorldPosition(new V())
      const end=new V(.117*s,.325+.268*hug,-.031+.241*hug)
      const opening=clip==='fallout'&&s===side?s*.52*w:0
      const knee=solveJoint(hip,end,calf.position.length(),foot.position.length(),new V(.54*roll+opening,0,1))
      function aim(bone,child,point){
        const direction=point.clone().sub(bone.getWorldPosition(new V())).normalize()
        worldRotation(bone,new Q().setFromUnitVectors(child.position.clone().normalize(),direction))
      }
      aim(thigh,calf,knee)
      aim(calf,foot,end)
      worldRotation(foot,rotation(1.57-.87*hug,0,s*.06+.17*opening))
      setRotation(limb('ball'))
      const arm=limb('upperarm'),forearm=limb('lowerarm'),hand=limb('hand')
      const shoulder=arm.getWorldPosition(new V())
      const wrist=new V(.284*s,.875,-.044)
      if(hug){
        wrist.lerp(new V(.181*s,knee.y-.04,knee.z+.018),hug)
        wrist.z+=.145*Math.sin(Math.PI*hug)
      }
      const elbow=solveJoint(shoulder,wrist,forearm.position.length(),hand.position.length(),new V(s,.1,-.44))
      aim(arm,forearm,elbow)
      const forearmDir=wrist.clone().sub(elbow).normalize()
      const base=rotation(0,0,-s*.48).multiply(rotation(.76))
      const from=hand.position.clone().applyQuaternion(base).normalize()
      worldRotation(forearm,new Q().setFromUnitVectors(from,forearmDir).multiply(base))
      setRotation(hand,.18*hug,-s*.35*hug,0)
      for(const finger of ['index','middle','ring','pinky']){
        for(const digit of ['01','02','03'])setRotation(limb(finger+'_'+digit),0,0,-s*.18*hug)
      }
    }
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(0,.111,.83)
    mesh.updateMatrixWorld(true)
    mesh.skeleton.update()
  }
  let extra
  function pose(clip,mark,t) {
    if(clip.startsWith('body_')){
      const id=clip.slice(5)
      extra??=createBodyPoses({rig,mesh,mat,worldRotation,rotation,setRotation,solveJoint})
      const w=(1-Math.cos(t*2*Math.PI))/2
      const time={rotateLoad:Math.asin(.63*Math.sin(t*2*Math.PI))/(2*Math.PI),palmUp:w*.25,palmDown:1-.25*w,wristFlex:.25*w,wristCurl:.25,wristExtend:1-.25*w,reverseCurl:.75,triceps:(t+.5)%1}
      const [base]=bodyScenes[id]
      const baseMark=mark.key==='shoulder'&&base==='curl'?{...mark,key:'upperarm'}:mark
      pose(base,baseMark,time[id]??(id===base||['neckTurn','neckTilt','armRaise','cross','elbowROM','external','fingerSpread','trunkTurn','sideBend','kneeHug','hipMarch','kneeExtend','sitStand','ankleRange','toeUp','pecStretch'].includes(id)?t:0))
      extra.apply(id,mark,t)
      return
    }
    extra?.reset()
    const cycle=Math.PI*2*t, w=(1-Math.cos(cycle))*.5, wave=Math.sin(cycle)
    mesh.visible=!!clip
    mat.visible=!!clip&&clips[clip].guide.position==='누워서'
    mesh.rotation.x=0
    mesh.position.set(0,0,0)
    rig.pelvis.position.copy(pelvisRest)
    setRotation(rig.pelvis)
    if(mat.visible){
      chair.visible=false
      return floorPose(clip,w,wave,mark?.side==='오른쪽'?-1:1)
    }
    if(!clip){
      chair.visible=false
      return
    }
    const seated=['sit','rise','march','leg','toe','heel','slide','twist','circle','outward','lean'].includes(clip)
    const stand=clip==='rise'?w:0
    const flex=seated?1.5*(1-stand):0
    const tilt=clip==='sit'?.27*w:clip==='rise'?.46*Math.sin(Math.PI*w):0
    const side=mark?.side==='오른쪽'?-1:1
    chair.visible=seated
    const lean=clip==='lean'?-.29*wave:0
    setRotation(rig.spine_01,tilt*.28,0,lean*.28)
    setRotation(rig.spine_02,tilt*.38,clip==='twist'?.17*wave:0,lean*.38)
    setRotation(rig.spine_03,tilt*.34,clip==='twist'?.17*wave:0,lean*.34)
    setRotation(rig.neck_01,-tilt*.24,clip==='turn'?.60*wave:0,clip==='stretch'?.27*wave:0)
    for(const s of [-1,1]) {
      const suffix=s<0?'_r':'_l'
      const limb=name=>rig[name+suffix]
      const active=s===side
      const heel=clip==='heel'?.40*w:0
      const slide=clip==='slide'&&active?.48*w:0
      const toe=clip==='toe'&&active?.36*w:0
      // Keep the distal contact point on the floor while the knee follows the ankle.
      const up=clip==='march'&&active?.225*w:heel*.26-.5*slide*slide-.01*slide
      setRotation(limb('thigh'),-flex-up)
      const circle=clip==='circle'&&active
      const shin=circle?-.64:clip==='leg'&&active?-1.16*w:-slide-.18*heel
      worldRotation(limb('calf'),rotation(shin))
      worldRotation(limb('foot'),circle?rotation(-.45-.22*Math.cos(cycle),s*.18*wave,s*.13*wave):rotation(heel-toe))
      setRotation(limb('ball'),-heel)
      const outward=clip==='outward'
      const shoulder=mark.key==='shoulder'||outward
      const base=rotation(0,0,-s*(shoulder?.61:.435))
      const lift=clip==='across'&&active?1.26+.23*w:clip==='raise'&&active?1.46*w:clip==='reach'&&active?.89*w:clip==='rise'?.85:outward||clip==='lean'?0:seated?.25:0
      const spread=clip==='lean'?.18:clip==='open'?1.03*w:active&&['abduct','lateral'].includes(clip)?1.22*w:0
      const armTurn=active&&['wrist','roll','spread'].includes(clip)
      const elbow=clip==='curl'&&active?1.15*w:armTurn?1.38:0
      const upper=rotation(-lift,0,s*spread).multiply(base)
      if(clip==='across'&&active)upper.premultiply(rotation(0,-s*(.42+.92*w),0))
      const external=outward?rotation(0,s*.82*w,0):null
      if(external)upper.premultiply(external)
      worldRotation(limb('upperarm'),upper)
      const lower=outward?external.multiply(rotation(-1.38)).multiply(base).multiply(rotation(.76)):shoulder?upper.clone().multiply(rotation(.76-(clip==='across'&&active?.28:0))):
        rotation(-elbow).multiply(upper).multiply(rotation(.76))
      if(armTurn){
        const twist=clip==='spread'?-1.34:.42+(clip==='roll'?1.24*wave:0)
        lower.premultiply(rotation(0,0,-s*twist))
      }
      worldRotation(limb('lowerarm'),lower)
      if(clip==='wrist'&&active)worldRotation(limb('hand'),rotation(0,-s*.54*wave).multiply(lower))
      else setRotation(limb('hand'))
      for(const finger of ['index','middle','ring','pinky']){
        for(const digit of ['01','02','03']){
          const bone=limb(finger+'_'+digit)
          const curl=clip==='grip'?w*.64:clip==='lateral'?1.08:0
          const fan=clip==='spread'&&active&&digit==='01'?w*({index:-.23,middle:0,ring:.17,pinky:.36})[finger]:0
          setRotation(bone,fan,s*.45*fan,s*(.32*fan-(active?curl:0)))
        }
      }
    }
    if(seated){
      const heel=clip==='heel'
      const anchor=rig[(heel?'ball':'foot')+(side>0?'_r':'_l')].getWorldPosition(new V())
      const contact=heel?new V(0,.0077,.5616):new V(0,.069,.44)
      rig.pelvis.position.add(contact.sub(anchor).setX(0))
    }
    mesh.updateMatrixWorld(true)
    mesh.skeleton.update()
  }
  function tint(mark){
    smoothed.fill(0)
    if(mark){
      heat.fill(0)
      for(let i=0;i<parts.length;i++){
        if(parts[i]!==mark.key&&!(mark.zone==='crease'&&parts[i]==='abdomen'))continue
        const x=points[i*3],z=points[i*3+2]
        if(mark.zone){
          // The demonstration rig has a different origin and rest pose from the skin.
          if(mark.key==='thigh'){
            const zone=Math.abs(x)<.072?(points[i*3+1]>.744?'proximal':'inner'):z>=.032?'front':'back'
            if(mark.zone!==zone)continue
          }
          if(mark.zone==='crease'&&(z<.045||Math.abs(x)>.155||points[i*3+1]<.79||points[i*3+1]>.886))continue
          if(mark.key==='shin'&&(z>=.002)!==(mark.zone==='front'))continue
          if(mark.key==='shoulder'&&(z>.04?'front':z<-.01?'back':'outer')!==mark.zone)continue
        }
        if(mark.side==='가운데'||(x>0)===(mark.side==='왼쪽'))heat[i]=.85
      }
      for(let i=0;i<triangles.length;i+=3){
        const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
        const mean=(heat[a]+heat[b]+heat[c])/3
        smoothed[a]+=mean/weight[a]
        smoothed[b]+=mean/weight[b]
        smoothed[c]+=mean/weight[c]
      }
    }
    heatAttr.needsUpdate=true
  }
  function props(clip,mark){
    dumbbell.visible=clip==='lateral'||Boolean(mark?.equipment&&['body_curl','body_reverseCurl','body_wristCurl'].includes(clip))
    if(dumbbell.visible){
      const s=mark.side==='오른쪽'?-1:1
      rig[s===1?'hand_l':'hand_r'].add(dumbbell)
      dumbbell.scale.set(1,1,1)
      if(clip.startsWith('body_')){
        dumbbell.scale.set(.7,1,.7)
        dumbbell.position.set(s*.021,-.069,.074)
        dumbbell.quaternion.setFromUnitVectors(new V(0,1,0),new V(-s*.027,.031,.056).normalize())
        return
      }
      dumbbell.position.set(s*.014,-.068,.077)
      dumbbell.quaternion.setFromUnitVectors(new V(0,1,0),new V(-s*.033,.063,.053).normalize())
    }
  }
  return {pose,tint,props,rig,mesh,worldRotation,solveJoint,setRotation}
}
