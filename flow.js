'use strict'
const $=id=>document.getElementById(id)
const trunkOptions={abdomen:'배',groin:'사타구니'}
function areaLabel(value=pick){
  const {key,side,zone}=value
  if(key==='shin')return side+(zone==='front'?' 정강이':' 종아리 뒤쪽')
  const name=regions[key].label
  if(key in trunkOptions&&side==='가운데')return name+' 가운데'
  return side+' '+name+(zone?' '+regions[key].zones[zone]:'')
}
function zoneOptions(options){
  const trunk=options===trunkOptions
  const group=document.createElement('div')
  group.className='options'
  group.setAttribute('role','group')
  group.setAttribute('aria-label','불편했던 범위 수정')
  panel.append(group)
  for(const [key,title] of Object.entries(options)){
    const option=document.createElement('button')
    option.textContent=title
    option.setAttribute('aria-pressed',key===(trunk?pick.key:pick.zone))
    option.onclick=()=>{
      if(trunk)pick.key=key
      else pick.zone=key
      record.area=areaLabel()
      panel.querySelector('.spot').textContent=record.area
      for(const item of group.children)item.setAttribute('aria-pressed',item===option)
      viewer.refine()
    }
    group.append(option)
  }
}
let answers=[]
function route(){
  const path=regions[pick.key].path
  const alternate=path.alternate&&path.alternate.phase===answers[0]?.phase?path.alternate:null
  return {...path,...(pick.zone==='back'?path.back:null),...alternate}
}
function compare(i=0){
  answers.length=i
  record={area:record.area,note:record.note}
  const path=route(),id=i?path.second:regions[pick.key].observe[0]
  const clip=clips[id]
  const back=()=>i?compare():screenSafety()
  function next(value,phase){
    answers[i]={id,value,phase}
    if(!i)return compare(1)
    comparisonResult()
  }
  render('compare',1,record.area+' · '+(i+1)+' / 2',clip.label,i?path.why:clip.description,id)
  if(i)note('앞선 동작  ·  '+clips[answers[0].id].label+' — '+answers[0].value)
  note('평소 이 동작은 어땠나요? 화면만 보고 기억나는 대로 답해 주세요.')
  button('편했어요',()=>next('편했어요'))
  button('불편했어요',discomfort)
  function discomfort(){
    motion('phase',1,id,'어느 순간이 불편했나요?',[...clip.phases,'여러 순간에 불편했어요','순간은 잘 모르겠어요'],phase=>{
      motion('feeling',1,id,'어떤 느낌이었나요?',['뻐근했어요','당겼어요','움직이기 불편했어요','느낌은 잘 모르겠어요'],feeling=>{
        next('불편했어요 · '+phase+' · '+feeling,phase)
      })
      button('← 순간 다시 고르기',discomfort,'lite')
    })
    button('← 느낌 다시 고르기',()=>compare(i),'lite')
  }
  button('잘 모르겠어요',()=>next('잘 모르겠어요'))
  if(i)button('첫 동작만 기록하기',()=>comparisonResult(),'lite')
  button(i?'← 첫 동작 다시 보기':'← 주의사항 다시 보기',back,'lite')
}
function comparisonResult(active=answers.findIndex(a=>a.phase!==undefined)){
  if(active<0)active=0
  const selected=answers[active]
  render('comparison',1,record.area,answers.length===2?'두 동작을 비교했어요':'동작을 기록했어요','기록을 누르면 해당 시연을 다시 볼 수 있어요.',selected.id)
  const list=document.createElement('div')
  list.className='replays'
  for(const [i,{id,value}] of answers.entries()){
    record[i?'second':'first']=clips[id].label+' · '+value
    const item=document.createElement('button')
    item.setAttribute('aria-pressed',i===active)
    item.onclick=()=>comparisonResult(i)
    const name=document.createElement('strong'),detail=document.createElement('span')
    name.textContent=clips[id].label
    detail.textContent=value
    item.append(name,detail)
    list.append(item)
  }
  panel.append(list)
  const open=()=>inspectArea(route().muscles[0],active)
  button(flat?'주변 근육 설명 보기':'주변 근육을 3D로 보기',flat?open:whenReady(prepareDetails,open),'choice')
  nextSteps()
  button('← 답변 다시 고르기',()=>compare(),'lite')
}
function examples(){
  return regions[pick.key].practice
}
function nextSteps(){
  button('운동 살펴보기',()=>exerciseChoices(),'primary')
  button('여기까지 메모하기',summary,'lite')
}
function inspectArea(id,active){
  const {label,description}=muscles[id]
  render('anatomy',1,record.area,'주변 근육 살펴보기',flat?'근육 이름을 눌러 위치를 확인해 보세요.':'청록색으로 표시한 근육의 위치를 살펴보세요. 몸을 돌려 다른 방향에서도 볼 수 있어요.')
  if(!flat){viewer.inspect(id);$('view-title').textContent='해부 보기 · '+label}
  const group=document.createElement('div')
  group.className='options'
  group.setAttribute('role','group')
  group.setAttribute('aria-label','표시한 부위 주변의 근육')
  panel.append(group)
  for(const key of route().muscles){
    const item=document.createElement('button')
    item.textContent=muscles[key].label
    item.setAttribute('aria-pressed',id===key)
    item.onclick=()=>inspectArea(key,active)
    group.append(item)
  }
  const intro=document.createElement('div')
  intro.className='help'
  intro.textContent=description
  panel.append(intro)
  note('주변 근육의 위치를 보여 주는 그림입니다. 불편한 원인은 알 수 없으며, 근육 이름은 메모에 넣지 않아요.')
  nextSteps()
  button('← 동작 기록으로',()=>comparisonResult(active),'lite')
}
function exerciseChoices(filter='전체'){
  for(const key of ['exercise','did','after','reference'])delete record[key]
  const ids=examples()
  render('examples',2,record.area,'어떤 움직임을 볼까요?','관심 있는 동작을 고르세요. 직접 따라 하지 않고 보기만 해도 괜찮아요.')
  const goals=new Set(ids.map(id=>clips[id].guide.goal))
  const positions=new Set(ids.map(id=>clips[id].guide.position))
  if(goals.size>1||positions.size>1){
    const group=document.createElement('div')
    group.className='filters'
    group.setAttribute('role','group')
    group.setAttribute('aria-label','운동 목적 또는 자세')
    for(const kind of ['전체',...(goals.size>1?goals:[]),...(positions.size>1?positions:[])]){
      const b=document.createElement('button')
      b.textContent=kind
      b.setAttribute('aria-pressed',filter===kind)
      b.onclick=()=>exerciseChoices(kind)
      group.append(b)
    }
    panel.append(group)
  }
  for(const id of ids){
    const {guide,label}=clips[id]
    if(filter!=='전체'&&filter!==guide.goal&&filter!==guide.position)continue
    const card=button(label,()=>exercise(id,filter),'choice exercise-choice')
    const title=document.createElement('strong')
    title.textContent=label.split(' · ').pop()
    const caption=document.createElement('span')
    const was=answers.find(a=>a.id===id)
    caption.textContent=guide.goal+'  ·  '+guide.position+(was?.phase?'  ·  불편했던 동작':was?'  ·  앞서 본 동작':'')
    card.replaceChildren(caption,title)
    card.setAttribute('aria-label',title.textContent+' · '+caption.textContent)
  }
  note('부위별로 모은 일반적인 운동 자료입니다. 불편했던 움직임을 일부러 따라 하지 마세요.')
  button('운동 기록 건너뛰기',summary,'lite')
  button('← 동작 기록으로',()=>comparisonResult(),'lite')
}
function exercise(id,filter){
  const {guide,label,description}=clips[id]
  const same=answers.find(a=>a.id===id)
  render('example',2,guide.goal+' · '+guide.position,label.split(' · ').pop(),description,id)
  const steps=document.createElement('div')
  steps.className='steps'
  if(!flat)note('단계를 누르면 그 자세에서 멈춰요. 재생을 누르면 이어집니다.')
  for(const [i,text] of guide.steps.entries()){
    const step=document.createElement(flat?'p':'button')
    step.textContent=text
    if(!flat){
      step.setAttribute('aria-pressed',false)
      step.onclick=()=>{
        viewer.seek((guide.alternating?[0,.25,.75]:[0,.50,.93])[i])
        for(const control of steps.children)control.setAttribute('aria-pressed',control===step)
      }
    }
    steps.append(step)
  }
  panel.append(steps)
  if(same?.phase)note('앞서 불편했다고 기록했어요. 이 동작은 눈으로만 보고 지나가세요.')
  else if(guide.position==='누워서')note('바닥에 눕고 일어나기 어렵거나 불편하면 이 동작은 건너뛰세요.')
  else if(id==='lateral')note('아령의 무게와 횟수는 개인마다 다릅니다. 화면만 보고 무게를 정하지 마세요.')
  else if(id==='rise')note('흔들리는 의자이거나 균형이 불안할 때는 건너뛰세요.')
  else note('통증이 생기거나 더 불편해지면 멈추세요. 시연의 범위와 속도는 목표가 아니에요.')
  const log=did=>{
    record.exercise=label
    record.did=did
  }
  function performed(when){
    log(when)
    const previous=answers.filter(a=>a.phase!==undefined)
    if(previous.length===1||answers.length===1)return recheck(previous[0]||answers[0])
    render('reference',2,record.area,'어느 동작을 비교할까요?','처음과 같은 조건에서 운동 전후의 느낌을 비교했던 동작을 골라 주세요.')
    for(const item of answers)button(clips[item.id].label,()=>recheck(item))
    button('비교하지 않았어요',()=>{record.after='비교하지 않았어요';summary()})
    button('← 운동 경험 수정',()=>exerciseChoices(),'lite')
  }
  if(!same?.phase)button('방금 해 봤어요 · 전후 비교',()=>performed('방금 해 봤어요'),'primary')
  button('전에 해 봤어요 · 경험 기록',()=>performed('전에 해 봤어요'))
  button(flat?'설명만 봤어요':'시연만 봤어요',()=>{log(flat?'설명만 봤어요':'시연만 봤어요');summary()})
  button('← 다른 운동 보기',()=>exerciseChoices(filter),'lite')
}
function recheck({id,value}){
  record.reference=clips[id].label
  motion('recheck',2,id,'같은 동작은 어땠나요?',['더 편했어요','비슷했어요','더 불편했어요','비교하지 않았어요'],answer=>{
    record.after=answer
    if(answer==='비교하지 않았어요')delete record.reference
    summary()
    if(answer==='더 불편했어요')openAdvice()
  })
  panel.querySelector('h1 + p').textContent=record.reference+' · 처음에는 ‘'+value+'’라고 답했어요. 운동 전후의 차이를 기록해 주세요.'
  button('← 운동 경험 수정',()=>exerciseChoices(),'lite')
}
function followUp(saved,item){
  if(pick&&!confirm('현재 작성 중인 기록을 닫고 저장한 동작을 다시 기록할까요?'))return
  $('notes').close()
  viewer.select(bodyPoint(saved.resume))
  screenSafety(()=>{
    const {id,value}=item
    const date=new Date(saved.time).toLocaleString('ko-KR')
    record.previous=date+' · '+clips[id].label+' · '+value
    motion('follow',1,id,'지난번과 비교하면 어땠나요?',['더 편했어요','비슷했어요','더 불편했어요','비교하기 어려워요'],answer=>{
      record.after=answer
      summary()
      if(answer==='더 불편했어요')openAdvice()
    })
    panel.querySelector('h1 + p').textContent=record.previous
    button('다시 기록 취소',start,'lite')
  })
}
const warning=`<div class="safety">
  <p><strong>지금 119 또는 응급실</strong><br>갑작스러운 가슴 통증·호흡 곤란, 얼굴 한쪽 처짐이나 말하기 어려움, 갑자기 힘이 빠짐, 큰 사고나 관절 변형이 있으면 즉시 도움을 받으세요. 허리 통증과 함께 대소변 조절 변화, 회음부 감각 저하 또는 양쪽 다리의 새 증상이 있어도 마찬가지입니다.</p>
  <p><strong>오늘 진료</strong><br>갑자기 심하거나 빠르게 악화되는 통증, 발열·오한, 뜨겁게 붓는 관절, 한쪽 종아리의 새 통증과 부종이 있으면 진료를 받으세요.</p>
  <p><strong>동작 전에 상담</strong><br>암 병력과 새로운 통증, 야간 통증, 이유 없는 체중 감소, 최근 수술·골절, 새 저림, 일상생활 제한, 임신·산후 또는 운동 제한이 있으면 의료진에게 문의하세요.</p>
</div>`
let viewer, pick, flat=false, record={}, hidden=new Set(), current='start'
const panel=$('panel')
const button=(label,fn,kind='choice')=>{
  const b=document.createElement('button')
  b.className=kind;b.textContent=label;b.setAttribute('aria-label',label);b.onclick=fn
  panel.append(b)
  return b
}
function referenceFor(clip,role){
  return references[[pick.key,role,clip].join('/')]
}
function showSources(id,clip){
  const section=$('sources'),list=$('source-list')
  section.open=false
  list.replaceChildren()
  function cite(label,url,scope){
    const link=document.createElement('a'),note=document.createElement('p')
    link.textContent=label+' ↗'
    link.href=url
    link.target='_blank'
    link.rel='noopener noreferrer'
    list.append(link)
    if(scope){note.textContent=scope;list.append(note)}
  }
  if(clip){
    const {url,scope}=clips[clip]
    cite(clips[clip].label+' · 동작 출처',url,scope)
    const ref=referenceFor(clip,id==='example'?'example':'observe')
    if(ref){
      const limits={
        related:'측정 방법을 참고했어요. 이 화면의 질문으로 원인을 판단할 수 없어요.',
        program:'다른 운동이나 지도가 포함된 연구라 이 동작 하나의 효과를 알 수 없어요.',
        mismatch:'연구의 대상이나 동작, 측정 목적이 달라 현재 시연에 그대로 적용할 수 없어요.'
      }
      const caution=document.createElement('p')
      caution.textContent=limits[ref.fit]
      list.append(caution)
      for(const pmid of ref.pmids){
        const url='https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/'
        cite('연구 비교 · PubMed '+pmid,url)
      }
    }else{
      const p=document.createElement('p')
      p.textContent='병원 교육 자료에서 움직임의 방향을 참고했어요. 이 동작으로 개인의 통증 원인이나 운동 효과를 예측할 수는 없어요.'
      list.append(p)
    }
  }
  if(id==='safety'||id==='stop'){
    cite('허리 통증 · NHS','https://www.nhs.uk/conditions/back-pain/','신경 증상, 대소변 변화와 운동 중단에 관한 안내입니다.')
    cite('관절 통증 · NHS','https://www.nhs.uk/symptoms/joint-pain/')
    cite('가슴 통증 · NHS','https://www.nhs.uk/symptoms/chest-pain/')
    cite('뇌졸중 증상 · NHS','https://www.nhs.uk/conditions/stroke/symptoms/')
    cite('다리 부종과 심부정맥혈전증 · NHS','https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/','해외 공공 자료를 참고한 일반 안내입니다. 모든 위험 신호를 확인할 수는 없어요.')
  }
  if(id==='anatomy'){
    cite('전신 해부 모델 · BodyParts3D','https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html','피부와 근육의 위치를 참고한 정적 모델입니다. 개인별 차이가 있을 수 있어요.')
    if(pick.key==='shoulder')cite('어깨 주변 근육 · StatPearls','https://www.ncbi.nlm.nih.gov/books/NBK537148/','팔을 옆으로 들 때 여러 근육이 함께 하는 일을 참고했습니다.')
  }
  if(pick?.key==='shoulder'&&(id==='comparison'||id==='anatomy')){
    cite('어깨 신체검사에 관한 문헌고찰','https://pubmed.ncbi.nlm.nih.gov/28122541/','개별 검사의 한계를 살펴본 연구입니다. 이 화면의 응답으로 원인을 판별할 수는 없어요.')
  }
  section.hidden=!list.childElementCount
}
function render(id,step,label,title,description,clip='',reset=false){
  current=id
  $('stage').dataset.page=id
  const inSession=['compare','phase','feeling','comparison','anatomy','examples','example','recheck','reference','follow'].includes(id)
  $('halt').hidden=!inSession
  $('quick-stop').hidden=!inSession||!clip
  showSources(id,clip)
  $('status').textContent=''
  document.querySelector('nav').innerHTML=['위치 표시','동작 확인','운동 탐색','기록 공유'].map((n,i)=>
    `<span class="${i===step?'active':i<step?'done':''}" ${i===step?'aria-current="step"':''}>${n}</span>`).join('')
  panel.replaceChildren()
  const text=(tag,content,css)=>{
    const node=document.createElement(tag)
    node.textContent=content
    if(css)node.className=css
    panel.append(node)
  }
  text('div',label,'eyebrow')
  text('h1',title)
  if(description)text('p',description,'no-print')
  $('view-title').textContent=clip?'시연 모델 · '+clips[clip].label.split(' · ').pop():reset?'전신 보기':'선택한 부위'
  const select=id==='start'||id==='location'
  viewer.show(clip,select,reset)
  if(flat){
    $('view-title').textContent=clip?clips[clip].label:'그림 보기'
    if(clip&&id!=='example'&&description!==clips[clip].description)note(clips[clip].description)
  }
  if(scrollY>40)window.scrollTo(0,matchMedia('(max-width:850px)').matches?document.querySelector('main').offsetTop:0)
  if(!select) {
    panel.querySelector('h1').tabIndex=-1
    panel.querySelector('h1').focus({preventScroll:true})
  }
}
function note(text){const p=document.createElement('p');p.textContent=text;p.className='note';panel.append(p)}
function start(){
  pick=null;record={};answers=[];hidden.clear()
  render('start',0,'01 / 위치 표시','어디가 불편하세요?',flat?'그림에서 원하는 부위를 눌러 주세요. 뒤쪽은 ‘뒤’를 눌러 확인할 수 있어요.':'인체 모델에서 불편한 곳을 눌러 주세요. 뒤쪽은 모델을 돌리거나 ‘뒤’를 눌러 보세요.','',true)
  panel.insertAdjacentHTML('beforeend',`<ol class="intro">
    <li><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></svg><div><strong>불편한 위치 표시</strong><p>붉게 표시된 범위와 좌우를 확인해요.</p></div></li>
    <li><svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="M5 11l5-3 5 2 4-3m-8 2-1 6-5 6m5-6 5 1 2 5"/></svg><div><strong>움직임 비교와 운동 탐색</strong><p>평소 느낌을 기록하고 운동을 살펴봐요.</p></div></li>
    <li><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h3m-3 4 2 2 5-5"/></svg><div><strong>나만의 메모 완성</strong><p>변화를 기록하고 필요한 내용만 공유해요.</p></div></li>
  </ol>`)
  if(flat)note('3D를 열 수 없어 그림과 설명을 표시합니다. 기록과 공유 기능은 그대로 사용할 수 있어요.')
  note('한 번에 한 곳씩 기록해요. 좌우는 모델의 몸을 기준으로 표시됩니다.')
  button('움직이기 전 안전 안내',openAdvice,'lite')
}
function choose(m){
  pick=m
  answers=[]
  const action=regions[m.key].observe[0]
  const options=regions[m.key].zones||(m.key in trunkOptions?trunkOptions:null)
  record={area:areaLabel()}
  hidden.clear()
  render('location',0,'01 / 위치 확인','이 부위가 맞나요?',options?'누른 곳을 붉게 표시했어요. 범위가 다르면 아래에서 바꾸거나 모델을 다시 눌러 주세요.':'붉은 범위가 다르면 몸을 돌려 다시 눌러 주세요.')
  const spot=document.createElement('div')
  spot.textContent=record.area;spot.className='spot';spot.setAttribute('role','status');panel.append(spot)
  if(options)zoneOptions(options)
  if(['head','neck','upperback','chest','abdomen','groin','lumbar','hip'].includes(m.key)){
    const sides=document.createElement('div')
    sides.className='options sides'
    sides.setAttribute('role','group')
    sides.setAttribute('aria-label','표시할 방향')
    for(const side of ['오른쪽','가운데','왼쪽']){
      const option=document.createElement('button')
      option.textContent=side
      option.setAttribute('aria-pressed',side===m.side)
      option.onclick=()=>viewer.select(bodyPoint({...pick,side,rear:Math.cos(pick.angle)<0}))
      sides.append(option)
    }
    panel.append(sides)
  }
  if(action)button('이 위치로 동작 확인하기',()=>screenSafety(),'primary')
  else{
    note('이 부위는 위치만 기록할 수 있어요. 새로 생긴 통증은 의료진과 상담하세요. 갑작스러운 가슴 통증, 호흡 곤란, 마비가 있으면 즉시 119에 도움을 요청하세요.')
    button('안전 안내 보기',openAdvice,'lite stop')
  }
  button('위치만 메모하기',summary,action?'choice':'primary')
  button('← 전신에서 다시 표시',start,'lite')
}
// Request the same assets for every region. Only the browser knows which one is marked.
let rigReady,detailsReady
function prepareRig(){
  return rigReady??=loadAsset('model.js').then(data=>{
    viewer.addRig(data)
    return true
  }).catch(()=>{rigReady=null;return false})
}
function prepareDetails(){
  return detailsReady??=Promise.all(surfacePacks.detail.map(file=>readMeshes(file)))
    .then(groups=>{viewer.addDetails(groups.flat());return true})
    .catch(()=>{detailsReady=null;return false})
}
function whenReady(prepare,next){
  return async event=>{
    const control=event.currentTarget
    control.disabled=true
    $('status').textContent='3D 모델을 준비하고 있어요…'
    const ready=await prepare()
    if(!control.isConnected)return
    control.disabled=false
    if(ready)next()
    else{
      $('status').textContent='3D 파일을 열지 못했어요. 다시 시도하거나 그림과 설명으로 계속할 수 있어요.'
      if(!panel.querySelector('.fallback'))button('그림과 설명으로 계속',()=>{
        switchToMap()
        next()
      },'lite fallback')
    }
  }
}
function screenSafety(next=compare){
  if(!flat)prepareRig()
  render('safety',1,record.area,'먼저 확인해 주세요','성인을 위한 안내예요. 해당하는 증상이 있거나 판단하기 어렵다면 진행하지 마세요.')
  panel.insertAdjacentHTML('beforeend',warning)
  button('해당돼요 / 잘 모르겠어요',stop,'choice danger')
  button('해당하지 않아요 · 계속',flat?()=>next():whenReady(prepareRig,next),'primary')
  button('← 위치 다시 확인',()=>choose(pick),'lite')
}
function stop(){
  render('stop',1,'동작 중단','더 진행하지 마세요.','상황에 맞는 도움을 먼저 받으세요. 이 목록으로 모든 위험을 확인할 수는 없습니다.')
  panel.insertAdjacentHTML('beforeend',warning)
  panel.insertAdjacentHTML('beforeend','<a class="emergency" href="tel:119">응급상황이면 119 전화</a>')
  button('위치만 메모하기',()=>{answers=[];record={area:record.area};summary()})
  button('처음으로',start,'lite')
}
function motion(id,step,action,question,answers,fn){
  render(id,step,record.area,question,clips[action].description,action)
  note(id==='recheck'||id==='follow'?'같은 조건에서 비교한 경우에만 답해 주세요. 확인하려고 통증을 재현할 필요는 없어요.':'평소 경험을 떠올려 답해 주세요. 통증을 일부러 재현하지 마세요.')
  for(const answer of answers)button(answer,()=>fn(answer))
}
const fields={area:'표시한 위치',first:'첫 동작',second:'두 번째 동작',previous:'지난 기록',exercise:'살펴본 운동',did:'운동 경험',reference:'다시 비교한 동작',after:'비교한 느낌',note:'전할 말'}
function visible(){
  return Object.keys(fields).filter(k=>record[k]&&!hidden.has(k))
}
function summary(){
  render('result',3,'04 / 결과 공유','내 움직임 메모','필요한 내용만 남기고 트레이너나 가족에게 전달해 보세요.')
  const list=document.createElement('dl')
  list.className='result-list'
  panel.append(list)
  const footer=document.createElement('p')
  footer.className='print-only'
  footer.textContent=closing
  panel.append(footer)
  const edit=document.createElement('details')
  edit.innerHTML='<summary>전할 말 추가하기</summary><textarea maxlength="150" autocomplete="off" aria-label="전할 말" placeholder="다음 수업에서 이 동작을 같이 봐 주세요."></textarea>'
  panel.append(edit)
  const input=edit.querySelector('textarea')
  input.value=record.note||''
  input.oninput=()=>{record.note=input.value.trim();hidden.delete('note');update()}
  const restore=button('뺀 항목 다시 넣기',()=>{hidden.clear();update()},'lite')
  const rows=()=>visible().map(k=>[fields[k],record[k]])
  const message=document.createElement('p')
  message.setAttribute('role','status')
  message.className='confirmation'
  const setEnabled=shareActions(panel,rows,message)
  const save=button('이 기기에 저장',()=>{
    try{
      const keys=visible()
      const items=answers.filter((a,i)=>keys.includes(i?'second':'first')).map(({id,value})=>({id,value}))
      const {key,side,zone}=pick
      const resume=items.length&&keys.includes('area')?{key,side,zone,items}:undefined
      storeNote(rows(),resume)
      save.disabled=true
      message.textContent='저장했어요. 상단의 ‘저장한 기록’에서 다시 볼 수 있어요.'
    }catch{message.textContent='저장할 수 없어요. 메모 복사 또는 이미지 저장을 이용해 주세요.'}
  },'choice')
  panel.append(message)
  note('보이는 항목만 저장하고 공유해요. 공용 기기에서는 저장을 피하세요. 이 기록으로 진단이나 운동 처방을 할 수 없어요.')
  if(answers.length&&record.after!=='더 불편했어요'){
    button('← 동작과 운동 기록 수정',()=>{
      for(const k of ['exercise','did','after','reference'])delete record[k]
      comparisonResult()
    },'lite')
  }
  button('새 기록 시작',reset,'lite')
  if(answers.length&&record.after!=='더 불편했어요'){
    panel.insertAdjacentHTML('beforeend',`<aside class="xyle-link">
      <span>트레이너와 센터 운영자를 위한 서비스</span>
      <a href="https://xyle.co.kr/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">예약과 수업 기록을 관리하는 자일 알아보기 ↗</a>
    </aside>`)
  }
  function update(){
    list.replaceChildren()
    const keys=visible()
    for(const key of keys){
      const row=document.createElement('div')
      row.className='item'
      const dt=document.createElement('dt'),dd=document.createElement('dd'),exclude=document.createElement('button')
      dt.textContent=fields[key];dd.textContent=record[key]
      exclude.textContent='빼기';exclude.setAttribute('aria-label',fields[key]+' 빼기')
      exclude.onclick=()=>{hidden.add(key);update()}
      const content=document.createElement('div');content.append(dt,dd);row.append(content,exclude);list.append(row)
    }
    message.textContent=keys.length?'':'남은 항목이 없어요. ‘뺀 항목 다시 넣기’를 눌러 주세요.'
    save.disabled=!keys.length
    restore.hidden=!hidden.size
    setEnabled(!!keys.length)
  }
  update()
}
function reset(){if(!pick||confirm('현재 메모를 지우고 처음부터 시작할까요?'))start()}
function openAdvice(){
  viewer?.pause()
  $('advice').innerHTML='<h2 id="info-title">움직임을 멈추고 확인하세요</h2>'+warning+'<a class="emergency" href="tel:119">응급상황이면 119 전화</a>'
  $('info').showModal()
}
$('halt').onclick=stop
$('quick-stop').onclick=stop
$('privacy').onclick=()=>{
  viewer?.pause()
  $('advice').innerHTML='<h2 id="info-title">내 기록은 어디에 남나요?</h2><p>로그인 없이 사용합니다. 누른 위치와 답변은 무브노트 서버로 보내지 않아요. 저장하지 않은 내용은 새로고침하거나 탭을 닫으면 사라집니다.</p><p>‘이 기기에 저장’을 누르면 화면에 남긴 내용과 저장 시각을 이 브라우저에 보관해요. ‘저장한 기록’에서 삭제할 수 있습니다. 브라우저 설정이나 파일 위치가 바뀌면 기록이 사라질 수 있어요.</p><p>파일과 공유한 사본은 직접 관리해 주세요. 출처를 열면 외부 사이트로 이동합니다. 답변은 링크에 포함하지 않습니다.</p>'
  $('info').showModal()
}
$('history').onclick=()=>{viewer?.pause();showNotes()}
$('close-notes').onclick=()=>$('notes').close()
$('notes').onclose=()=>$('entries').replaceChildren()
$('reset').onclick=reset
$('safety').onclick=openAdvice
$('close').onclick=()=>$('info').close()
$('retry').onclick=()=>location.reload()
function switchToMap(){
  viewer?.pause()
  flat=true
  viewer=createBodyMap(pick)
}
async function initialize(){
  $('reset').disabled=true
  $('history').disabled=true
  try{
    if(typeof regions==='undefined')throw Error('Missing content')
    try{
      const [skin]=await readMeshes(surfacePacks.skin[0],'high')
      viewer=createViewer(choose,skin.geometry)
    }catch{
      switchToMap()
    }
    start()
    $('reset').disabled=false
    $('history').disabled=false
  }catch(error){
    $('problem').hidden=false
    console.error(error)
  }finally{
    $('loading').hidden=true
  }
}
initialize()
