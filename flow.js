'use strict'
const $=id=>document.getElementById(id)
const trunkOptions={abdomen:'배',groin:'사타구니'}
function areaLabel(value=pick){
  const {key,side,zone}=value
  if(zone==='crease')return side+' 골반 앞쪽 접힘'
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
      if(trunk)return viewer.select(bodyPoint({key,side:pick.side}))
      viewer.select(bodyPoint({...pick,zone:key}))
    }
    group.append(option)
  }
}
let answers=[]
function locationRoute({key,zone}){
  if(key==='thigh'&&['inner','proximal'].includes(zone))return {
    first:'body_squeeze',second:'body_groinStretch',muscles:bodyZones['thigh.'+zone],
    why:'다리를 모으는 방향과 비교해요. 양발을 벌리고 반대쪽으로 체중을 옮길 때 선택한 쪽 허벅지 안쪽이 어떻게 달라지는지 보세요.'}
  if(key==='hip'&&zone==='crease')return {
    first:'march',second:'body_squeeze',muscles:bodyZones['hip.crease'],
    why:'무릎을 들어 올리는 동작과 허벅지를 안으로 모으는 동작을 구분해요.'}
}
function route(){
  const local=locationRoute(pick)
  if(local)return local
  const path=regions[pick.key].path
  const alternate=path.alternate&&path.alternate.phase===answers[0]?.phase?path.alternate:null
  return {...path,...(pick.zone==='back'?path.back:null),...alternate}
}
function compare(i=0,optional=false){
  clearBodyChoice()
  answers.length=i
  record={area:record.area,note:record.note}
  const path=route(),id=i?(optional?path.optional:path.second):path.first||regions[pick.key].observe[0]
  const clip=clips[id]
  const back=()=>i?compare():screenSafety()
  function next(value,phase){
    answers[i]={id,value,phase}
    if(!i)return compare(1)
    comparisonResult()
  }
  render('compare',1,record.area+' · '+(i+1)+' / 2',clip.label,i&&!optional?path.why:clip.description,id)
  if(i&&path.optional){
    const other=optional?path.second:path.optional
    button('대신 보기 · '+clips[other].label,()=>compare(1,!optional),'lite swap-motion')
  }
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
    button('← 느낌 다시 고르기',()=>compare(i,optional),'lite')
  }
  button('잘 모르겠어요',()=>next('잘 모르겠어요'))
  if(i)button('첫 동작만 기록하기',()=>comparisonResult(),'lite')
  button(i?'← 첫 동작 다시 보기':'← 주의사항 다시 보기',back,'lite')
}
function comparisonResult(active=answers.findIndex(a=>a.phase!==undefined)){
  if(active<0)active=0
  const selected=answers[active]
  const guided=!!bodyGuide.activities[pick.key]
  const question=bodyChoice.task<0?'평소 언제 불편했나요?':'편한 자세를 더 찾아볼까요?'
  const guide=bodyChoice.task<0?'상황을 고르면 관련 근육과 운동을 좁혀 드려요.':'평소 느낌을 떠올려 답하세요. 움직임만으로 원인을 알 수 없어요.'
  render('comparison',1,record.area,guided?question:'동작을 기록했어요',guided?guide:'기록을 누르면 해당 시연을 다시 볼 수 있어요.',guided?'':selected.id)
  const list=document.createElement('div')
  list.className=guided?'replays body-replays':'replays'
  for(const [i,{id,value}] of answers.entries()){
    record[i?'second':'first']=clips[id].label+' · '+value
    const item=document.createElement('button')
    item.setAttribute('aria-pressed',i===active)
    item.onclick=()=>{if(guided)bodyRecordReset();comparisonResult(i)}
    const name=document.createElement('strong'),detail=document.createElement('span')
    name.textContent=clips[id].label
    detail.textContent=value
    item.append(name,detail)
    list.append(item)
  }
  panel.append(list)
  if(guided){
    bodyComparison(active)
    if(!flat)button('선택한 동작 다시 보기',()=>{
      render('compare',1,record.area,clips[selected.id].label,selected.value,selected.id)
      button('← 근육과 상황으로 돌아가기',()=>comparisonResult(active),'primary')
    },'lite')
  }
  anatomyButton(selected,active)
  nextSteps()
  button('← 답변 다시 고르기',()=>compare(),'lite')
}
function examples(){
  return regions[pick.key].practice
}
function nextSteps(){
  const guided=!!bodyGuide.activities[pick.key]
  const available=!guided||bodyChoice.key&&bodyPlan().candidates.some(c=>c.role!=='observe')
  if(!locationRoute(pick)&&available)button('전체 운동 살펴보기',()=>{
    if(guided){bodyRecordReset();bodySaveChecks(bodyChoice)}
    exerciseChoices()
  },'choice')
  button('여기까지 메모하기',summary,'lite')
}
function motionFocus(item){
  const area=regions[pick.key]
  const link=links[area.links?.[item?.id]]
  if(!link)return
  const phase=link.phases?.[item.phase]
  const keys=(phase||link.focus).filter(key=>area.nearby.includes(key))
  if(!keys.length)return
  return {keys,link,phase:phase?item.phase:''}
}
function anatomyButton(item,active,practice){
  const open=()=>inspectArea('',active,practice)
  const info=motionFocus(item)
  const label=info?'주변 근육 보기 · 연구에서 살펴본 '+info.keys.length+'개':'주변 근육 보기 · 위치 기준'
  button(label,flat?open:whenReady(prepareDetails,open),'choice')
}
function studyLink(parent,pmid){
  const a=document.createElement('a')
  a.textContent='연구 초록 · PubMed '+pmid+' ↗'
  a.href='https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/'
  a.target='_blank'
  a.rel='noopener noreferrer'
  parent.append(a)
}
function inspectArea(id,active,practice){
  const region=regions[pick.key],education=!region.path
  const item=practice||answers[active]
  const info=motionFocus(item)
  const nearby=[...new Set([...(education?[]:route().muscles),...region.nearby])]
  const focus=info?.keys||[]
  const options=focus.length?focus:nearby
  id||=options.find(k=>muscles[k].modeled)||options[0]
  const {label,description,alias,modeled,source}=muscles[id]
  const focused=focus.includes(id)
  const title=education?'주변 구조 알아보기':'주변 근육 살펴보기'
  render('anatomy',practice?2:education?0:1,record.area,title,'')
  const related=focused&&modeled&&!flat?focus.filter(key=>key!==id&&muscles[key].modeled):[]
  if(!flat&&modeled){
    viewer.inspect(id,related)
    $('view-title').textContent='해부 보기 · '+label
  }else $('view-title').textContent='위치 표시 · '+record.area
  if(education){
    const caution=document.createElement('p')
    caution.className='anatomy-caution'
    caution.textContent=region.caution+' 통증을 확인하려고 움직이지 마세요.'
    panel.append(caution)
  }else if(practice){
    note('살펴본 운동 · '+clips[item.id].label)
  }else{
    const tabs=document.createElement('div')
    tabs.className='filters anatomy-tabs'
    tabs.setAttribute('role','group')
    tabs.setAttribute('aria-label','기록한 동작 선택')
    answers.forEach((a,i)=>{
      const b=document.createElement('button')
      b.textContent=clips[a.id].label
      b.setAttribute('aria-pressed',i===active)
      b.onclick=()=>inspectArea('',i)
      tabs.append(b)
    })
    panel.append(tabs)
    note(item.value)
  }
  const heading=document.createElement('h2')
  heading.className='anatomy-heading'
  heading.textContent=info?(info.phase?info.phase+' · ':'')+'연구에서 살펴본 근육':'표시한 부위 주변의 근육'
  panel.append(heading)
  if(!info&&!education)note('이 부위와 동작을 함께 설명할 자료가 부족해 위치를 기준으로 보여 드려요.')
  const group=document.createElement('div')
  group.className='options anatomy-options'
  group.setAttribute('role','group')
  group.setAttribute('aria-label','살펴볼 근육 선택')
  panel.append(group)
  function addMuscle(key){
    const b=document.createElement('button')
    b.textContent=muscles[key].label+(!muscles[key].modeled?' · 설명만':'')
    b.setAttribute('aria-pressed',key===id)
    if(key===id&&modeled&&!flat)b.dataset.tint='focus'
    if(related.includes(key))b.dataset.tint='related'
    b.onclick=()=>inspectArea(key,active,practice)
    group.append(b)
  }
  const initial=focus.length?focus:nearby.slice(0,4)
  initial.forEach(addMuscle)
  const others=nearby.filter(k=>!initial.includes(k))
  if(others.length){
    const moreLabel='다른 주변 근육 '+others.length+'개 보기'
    const reveal=button(moreLabel,()=>{
      const expanded=reveal.getAttribute('aria-expanded')==='true'
      if(expanded&&others.includes(id))return inspectArea('',active,practice)
      if(expanded)while(group.childElementCount>initial.length)group.lastElementChild.remove()
      else others.forEach(addMuscle)
      reveal.setAttribute('aria-expanded',String(!expanded))
      reveal.textContent=expanded?moreLabel:'목록 접기'
      reveal.setAttribute('aria-label',reveal.textContent)
    },'lite see-more')
    reveal.setAttribute('aria-expanded','false')
    if(others.includes(id)){
      others.forEach(addMuscle)
      reveal.setAttribute('aria-expanded','true')
      reveal.textContent='목록 접기'
      reveal.setAttribute('aria-label',reveal.textContent)
    }
  }
  const card=document.createElement('div')
  card.className='muscle-card'
  const name=document.createElement('strong')
  name.textContent=label+(alias?' · '+alias:'')
  const location=document.createElement('p')
  location.textContent=description+(modeled?'':' 개별 3D 조각이 없어 처음 표시한 위치를 보여 드려요.')
  card.append(name,location)
  const background=education&&Object.entries(region.studies).find(([,study])=>study.keys.includes(id))
  const pmid=education?background?.[0]:focused?info.link.pmid:source
  if(pmid){
    const text=document.createElement('p')
    text.textContent=education?background[1].note:focused?info.link.note:'이 근육을 다룬 다른 연구예요. 지금 본 동작과 실험 조건이 다를 수 있어요.'
    card.append(text)
    studyLink(card,pmid)
  }
  panel.append(card)
  if(education){
    function explore(index){
      const block=document.createElement('div')
      card.after(block)
      bodyDetails(id,index,block,i=>{block.remove();explore(i)})
      bodyText(block,'p','구조 비교 · '+bodyGuide.parts[id].compare,'note')
      bodyEvidence(block,id)
    }
    explore(-1)
    button('위치만 메모하기',summary,'primary')
    button('안전 안내 보기',openAdvice,'lite stop')
    button('← 위치 다시 확인',()=>choose(pick),'lite')
    return
  }
  note((!flat&&modeled?'다른 조직에 가려진 근육도 보이도록 강조했어요. ':'')+'위치와 동작만으로 불편한 원인을 판단할 수는 없어요.')
  const pin=button('',()=>{
    if(record.interest===label&&!hidden.has('interest'))delete record.interest
    else record.interest=label
    hidden.delete('interest')
    updatePin()
  },'choice save-muscle')
  function updatePin(){
    const saved=hidden.has('interest')?'':record.interest
    pin.textContent=saved===label?'✓ '+label+' · 메모에서 빼기':saved?'메모의 '+saved+' → '+label+' 변경':'함께 보고 싶은 근육으로 메모에 담기'
    pin.setAttribute('aria-pressed',saved===label)
    pin.setAttribute('aria-label',pin.textContent)
  }
  updatePin()
  if(practice)button('← 운동 시연으로',()=>exercise(practice.id,practice.filter),'primary')
  else{
    nextSteps()
    button('← 동작 기록으로',()=>comparisonResult(active),'lite')
  }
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
    if(record.interest&&!hidden.has('interest')&&motionFocus({id})?.keys.some(key=>muscles[key].label===record.interest)){
      caption.textContent+='  ·  '+record.interest+' 관련 연구'
    }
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
  const held=Object.entries(bodyGuide.overlap).some(([k,overlap])=>overlap.includes(id)&&bodyHeld(bodyChoice,k))
  const excluded=held||(same&&same.value!=='편했어요')||[...bodyChoice.rejected].some(k=>bodyGuide.overlap[k]?.includes(id))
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
  if(excluded)note('앞서 불편하거나 확실하지 않다고 답한 움직임과 겹쳐요. 이 동작은 눈으로만 보고 지나가세요.')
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
  if(!excluded)button('방금 해 봤어요 · 전후 비교',()=>performed('방금 해 봤어요'),'primary')
  button('전에 해 봤어요 · 경험 기록',()=>performed('전에 해 봤어요'))
  button(flat?'설명만 봤어요':'시연만 봤어요',()=>{log(flat?'설명만 봤어요':'시연만 봤어요');summary()})
  anatomyButton({id},-1,{id,filter})
  button('← 다른 운동 보기',()=>exerciseChoices(filter),'lite')
}
function easeRow(parent,label,choose){
  const row=bodyButtons(parent,[1,2,3,4,5].map(n=>[n,String(n)]),null,n=>{
    for(const b of row.children)b.setAttribute('aria-pressed',b.textContent===String(n))
    choose(n)
  },'ease-values')
  row.setAttribute('role','group')
  row.setAttribute('aria-label',label+' 수월함')
  return row
}
function beforeExercise(activity){
  const box=bodyText(panel,'details','','body-more ease-before')
  const title=bodyText(box,'summary','운동 전 수월함 먼저 표시하기 · 선택')
  bodyText(box,'p',activity+' · 지금 해보지 말고 평소를 떠올리세요. 1은 매우 어려움, 5는 매우 쉬움이에요.')
  let score
  easeRow(box,'운동 전',value=>{
    score=value
    title.textContent='운동 전 수월함 '+value+' / 5 · 수정하기'
    box.open=false
  })
  return {box,get score(){return score}}
}
function easeComparison(onSave,prior,locked=false){
  const box=bodyText(panel,'details','','body-more ease-compare')
  bodyText(box,'summary','전후 수월함을 점수로 남기기 · 선택')
  bodyText(box,'p','같은 동작을 같은 조건에서 했을 때 얼마나 수월했나요? 1은 매우 어려움, 5는 매우 쉬움이에요.')
  const values=[]
  for(const [i,label] of ['처음','이후'].entries()){
    bodyText(box,'strong',label)
    const row=easeRow(box,label,n=>{
      values[i]=n
      if(!values[0]||!values[1])return
      const change=values[1]-values[0]
      const description=change>0?'더 편했어요':change<0?'더 불편했어요':'비슷했어요'
      status.textContent=description+' · 수월함 '+values.join(' → ')+' / 5 ('+(change>0?'+':'')+change+'점)'
      save.hidden=false
      save.textContent=change<0?'멈추고 안내 확인하기':'이 점수로 기록하기'
      save.className=change<0?'choice danger':'primary'
      save.onclick=()=>onSave(status.textContent,change<0)
    })
    if(!i&&prior){
      box.open=true
      row.children[prior-1].click()
      if(locked)for(const b of row.children)b.disabled=true
    }
  }
  const status=bodyText(box,'p',prior?'이후 점수를 고르면 차이를 표시해요.':'두 점수를 고르면 차이를 표시해요.')
  status.setAttribute('role','status')
  const save=bodyText(box,'button','')
  save.hidden=true
  return box
}
function compareDaily(activity,back,prior){
  record.reference=activity
  render('recheck',2,record.area,'같은 상황에서 어땠나요?','처음 불편했던 상황을 다시 겪은 경우에만 비교하세요. 통증을 재현할 필요는 없어요.')
  const panelCard=bodyText(panel,'div','','daily-reference')
  bodyText(panelCard,'small','비교 기준')
  bodyText(panelCard,'strong',activity)
  if(record.exercise)bodyText(panelCard,'p','해 본 운동 · '+record.exercise)
  if(record.previous)bodyText(panelCard,'p',record.previous)
  const save=(answer,worse)=>{
    record.after=answer
    if(answer.startsWith('아직')||answer.startsWith('조건'))delete record.reference
    summary()
    if(worse)openAdvice()
  }
  for(const answer of ['더 편했어요','비슷했어요','더 불편했어요','아직 비교하지 못했어요','조건이 달라 비교를 보류했어요']){
    const worse=answer==='더 불편했어요'
    button(answer,()=>save(answer,worse),worse?'choice danger':'choice')
  }
  const score=easeComparison(save,prior)
  if(prior)panelCard.after(score)
  if(answers.length){
    const other=bodyText(panel,'details','','body-more')
    bodyText(other,'summary','처음 확인한 동작으로 비교하기')
    for(const item of answers){
      const b=bodyText(other,'button',clips[item.id].label+' · '+item.value,'choice')
      b.onclick=()=>recheck(item,()=>compareDaily(activity,back))
    }
  }
  button('← 돌아가기',back,'lite')
}
function recheck({id,value},back=()=>exerciseChoices(),prior){
  record.reference=clips[id].label
  motion('recheck',2,id,'같은 동작은 어땠나요?',['더 편했어요','비슷했어요','더 불편했어요','비교하지 않았어요'],answer=>{
    record.after=answer
    if(answer==='비교하지 않았어요')delete record.reference
    summary()
    if(answer==='더 불편했어요')openAdvice()
  })
  panel.querySelector('h1 + p').textContent=record.reference+' · 처음에는 ‘'+value+'’라고 답했어요. 운동 전후의 차이를 기록해 주세요.'
  easeComparison((answer,worse)=>{
    record.after=answer
    summary()
    if(worse)openAdvice()
  },prior)
  button('← 운동 경험 수정',back,'lite')
}
function followUp(saved,item){
  if(pick&&!confirm('현재 작성 중인 기록을 닫고 저장한 동작을 다시 기록할까요?'))return
  $('notes').close()
  progress='idle'
  const {key,side,zone}=saved.resume
  if(!item){
    const area=saved.rows.find(r=>r[0]===fields.area)[1]
    const activity=saved.rows.find(r=>r[0]===fields.activity)[1]
    const next=()=>{
      const change=dailyHistory([saved]).values().next().value?.[0].after
      record={area,activity,previous:new Date(saved.time).toLocaleString('ko-KR')+(change?' · '+change:'')}
      if(saved.resume.coach){
        if(!coachAvailable()){
          record.decision='코칭 자료를 열지 못해 비교를 보류했어요. 새로고침 후 다시 시도해 주세요.'
          return summary({coach:true})
        }
        const value=id=>saved.rows.find(row=>row[0]===fields[id])?.[1]
        const s={area,activity,phase:value('phase'),conditions:value('conditions'),recheck:saved.resume.coach.reference,previous:record.previous}
        return coachRecheck(s,worse=>{
          record=coachResult(s)
          summary({coach:true,allowResume:!worse,reference:s.recheck})
          if(worse)openAdvice()
        })
      }
      compareDaily(activity,start)
    }
    viewer.select(bodyPoint({key,side,zone}))
    if(key==='wrist')openWrist({area,next})
    else screenSafety(next)
    return
  }
  viewer.select(bodyPoint({key,side,zone}))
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
</div>
<details class="safety-basis no-print">
  <summary>이 안내를 정리할 때 참고한 자료</summary>
  <p>아래 공개 안내를 참고해 정리했어요. 의료진이 이 화면을 검수한 것은 아니에요. 판단이 어려우면 진료를 먼저 받으세요.</p>
  <a href="https://www.kdca.go.kr/bbs/kdca/42/310061/artclView.do" target="_blank" rel="noopener noreferrer">질병관리청 · 뇌졸중·심근경색 조기 증상과 119 ↗</a>
  <a href="https://www.nhs.uk/conditions/back-pain/" target="_blank" rel="noopener noreferrer">NHS · 허리 통증에서 바로 응급실에 가야 하는 증상 ↗</a>
  <a href="https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/" target="_blank" rel="noopener noreferrer">NHS · 한쪽 다리의 통증과 부종(심부정맥혈전증) ↗</a>
  <a href="https://www.nice.org.uk/guidance/ng59" target="_blank" rel="noopener noreferrer">NICE NG59 · 허리 통증과 좌골신경통 평가와 관리 ↗</a>
</details>`
let viewer, pick, flat=false, record={}, hidden=new Set(), current='start'
const panel=$('panel')
const button=(label,fn,kind='choice')=>{
  const b=document.createElement('button')
  b.className=kind;b.textContent=label;b.setAttribute('aria-label',label);b.onclick=fn
  panel.append(b)
  return b
}
function referenceFor(clip,role){
  return pick&&references[[pick.key,role,clip].join('/')]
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
    if(url)cite(clips[clip].label+' · 동작 출처',url,scope)
    else bodyText(list,'p',scope)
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
    }else if(!clip.startsWith('body_')||bodyScenes[clip.slice(5)]){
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
  if(id==='anatomy'||id==='comparison'||id==='guided'){
    if(regions[pick.key].safety)cite('이 부위의 안전 안내 · NHS',regions[pick.key].safety)
    cite('전신 해부 모델 · BodyParts3D','https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html','피부와 근육의 위치를 참고한 정적 모델입니다. 개인별 차이가 있을 수 있어요.')
    if(pick.key==='shoulder')cite('어깨 주변 근육 · StatPearls','https://www.ncbi.nlm.nih.gov/books/NBK537148/','팔을 옆으로 들 때 여러 근육이 함께 하는 일을 참고했습니다.')
  }
  if(pick?.key==='shoulder'&&(id==='comparison'||id==='anatomy')){
    cite('어깨 신체검사에 관한 문헌고찰','https://pubmed.ncbi.nlm.nih.gov/28122541/','개별 검사의 한계를 살펴본 연구입니다. 이 화면의 응답으로 원인을 판별할 수는 없어요.')
  }
  section.hidden=!list.childElementCount
}
function alignPanel(){
  if(scrollY>40)window.scrollTo(0,matchMedia('(max-width:850px)').matches?document.querySelector('main').offsetTop:0)
}
function render(id,step,label,title,description,clip='',reset=false){
  if(wristScene)leaveWrist()
  for(const button of $('stage').querySelectorAll('.open-motion,.open-structure')){
    button.hidden=true
    button.onclick=null
  }
  panel.classList.remove('coach')
  delete panel.dataset.task
  delete panel.dataset.highlight
  delete $('stage').dataset.correct
  const previousPage=current
  current=id
  $('stage').classList.remove('no-area')
  $('wrist-view').hidden=id!=='wrist'
  panel.classList.toggle('wrist-panel',id==='wrist')
  $('stage').dataset.page=id
  $('stage').classList.toggle('enter-wrist',!flat&&id==='wrist'&&['location','start'].includes(previousPage))
  const inSession=['compare','phase','feeling','comparison','anatomy','examples','example','recheck','reference','follow','guided'].includes(id)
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
  if(clip&&!['guided','study'].includes(id)&&pick?.key!=='wrist')viewer.guide?.()
  if(flat){
    $('view-title').textContent=clip?clips[clip].label:'그림 보기'
    if(clip&&id!=='example'&&description!==clips[clip].description)note(clips[clip].description)
  }
  if(!(id==='comparison'&&previousPage==='comparison'))alignPanel()
  if(!select) {
    panel.querySelector('h1').tabIndex=-1
    panel.querySelector('h1').focus({preventScroll:true})
  }
}
function note(text){const p=document.createElement('p');p.textContent=text;p.className='note';panel.append(p)}
const publicSite=location.origin==='https://move.xyle.co.kr'
function countEvent(name){
  if(!publicSite||!navigator.onLine||!['begin','complete','home','result'].includes(name))return
  fetch('/metrics/'+name+'.txt',{
    cache:'no-store',credentials:'omit',keepalive:true,mode:'same-origin',referrerPolicy:'no-referrer'
  }).catch(()=>{})
}
function xyleLink(placement){
  const link=document.createElement('a')
  link.href='https://xyle.co.kr/'
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.referrerPolicy='no-referrer'
  link.textContent=placement==='home'?'자일 홈페이지 ↗':'예약과 수업 기록을 관리하는 자일 알아보기 ↗'
  link.addEventListener('click',()=>countEvent(placement))
  link.addEventListener('auxclick',event=>{if(event.button===1)countEvent(placement)})
  return link
}
let progress='idle'
function regionPicker(){
  const groups=[
    ['머리 · 몸통',['head','neck','upperback','chest','lumbar','abdomen']],
    ['어깨 · 팔',['shoulder','upperarm','elbow','forearm','wrist','hand']],
    ['골반 · 다리',['hip','groin','thigh','knee','shin','ankle','foot']]
  ]
  const box=bodyText(panel,'div','','region-picker')
  const title=bodyText(box,'div','','picker-title')
  bodyText(title,'strong','이름으로 찾기')
  bodyText(title,'span','동작 확인')
  bodyText(title,'span','위치 기록','memo-only')
  const tabs=bodyText(box,'div','','region-tabs')
  tabs.setAttribute('role','group')
  tabs.setAttribute('aria-label','신체 범위')
  const items=bodyText(box,'div','','region-items')
  const options=bodyText(box,'div','','region-sides')
  function showGroup(index){
    for(const [i,tab] of [...tabs.children].entries())tab.setAttribute('aria-pressed',i===index)
    items.replaceChildren()
    options.replaceChildren()
    viewer.highlight?.()
    for(const key of groups[index][1]){
      const {label,observe,zones}=regions[key]
      const item=bodyText(items,'button',label,observe.length?'':'memo-only')
      item.setAttribute('aria-expanded',false)
      item.setAttribute('aria-label',label+' · '+(observe.length?'동작 확인':'위치 기록'))
      item.onpointerenter=item.onfocus=()=>viewer.highlight?.({key})
      item.onpointerleave=item.onblur=()=>viewer.highlight?.()
      item.onclick=()=>{
        const close=item.getAttribute('aria-expanded')==='true'
        for(const b of items.children)b.setAttribute('aria-expanded',false)
        options.replaceChildren()
        if(close)return
        item.setAttribute('aria-expanded',true)
        const rear=['lumbar','upperback','hip'].includes(key)||(!['chest','abdomen','groin'].includes(key)&&$('back').getAttribute('aria-pressed')==='true')
        const zone=zones?(rear?'back':'front'):''
        if($(rear?'back':'front').getAttribute('aria-pressed')!=='true')$(rear?'back':'front').click()
        bodyText(options,'strong',label+(key==='hip'?' 뒤쪽':'')+' · 어느 쪽인가요?')
        const sides=hasMidline(key)?['오른쪽','가운데','왼쪽']:['오른쪽','왼쪽']
        for(const side of rear?sides.reverse():sides){
          const b=bodyText(options,'button',side)
          const hit=bodyPoint({key,zone,side,rear})
          b.onpointerenter=b.onfocus=()=>viewer.highlight?.(hit)
          b.onpointerleave=b.onblur=()=>viewer.highlight?.()
          b.onclick=()=>viewer.select(hit)
        }
        if(key==='hip'||key==='groin'){
          bodyText(options,'strong','배와 허벅지가 접히는 선이라면')
          for(const side of ['오른쪽','왼쪽']){
            const b=bodyText(options,'button',side+' 고관절 앞쪽','crease-side')
            b.onclick=()=>viewer.select(bodyPoint({key:'hip',zone:'crease',side}))
          }
        }
        options.querySelector('button').focus({preventScroll:true})
      }
    }
  }
  groups.forEach(([name],i)=>bodyText(tabs,'button',name).onclick=()=>showGroup(i))
  showGroup(0)
}
function start(){
  progress='idle'
  pick=null;record={};answers=[];hidden.clear()
  render('start',0,'01 / 위치 표시','어디가 불편하세요?',flat?'그림에서 원하는 부위를 눌러 주세요. 뒤쪽은 ‘뒤’를 눌러 확인할 수 있어요.':'모델에서 불편한 곳을 눌러 보세요. 이름표가 없는 곳도 선택할 수 있어요.','',true)
  regionPicker()
  bodyText(panel,'strong','상황으로 바로 찾기','shortcut-title')
  const shortcuts=bodyText(panel,'div','','pattern-links')
  shortcuts.append(button('고관절 앞 · 사타구니 찝힘',()=>pickHipSide(),'choice'),button('허리 · 힙힌지',()=>viewer.select(bodyPoint({key:'lumbar',side:'가운데'})),'choice'))
  if(flat)note('3D를 열 수 없어 그림과 설명을 표시합니다. 기록과 공유 기능은 그대로 사용할 수 있어요.')
  note('좌우는 모델 기준이에요. 한 곳씩 움직임을 살피고 변화를 기록해요.')
  const browse=()=>showBodyStudy('armRaise')
  button((flat?'':'3D ')+'동작 '+Object.keys(bodyScenes).length+'종 둘러보기',flat?browse:whenReady(prepareRig,browse),'choice body-library')
  button('움직이기 전 안전 안내',openAdvice,'lite')
  const home=document.createElement('div')
  home.className='xyle-home no-print'
  home.append('센터 예약과 수업 관리',xyleLink('home'))
  panel.append(home)
}
function choose(m){
  if(progress==='idle'){
    progress='started'
    countEvent('begin')
  }
  if(!flat){
    prepareWristPack()
    prepareArmPack()
  }
  pick=m
  clearBodyChoice()
  answers=[]
  hidden.clear()
  if(m.key==='wrist')return openWrist()
  const action=regions[m.key].observe[0]
  const options=regions[m.key].zones||(m.key in trunkOptions?trunkOptions:null)
  record={area:areaLabel()}
  render('location',0,'01 / 위치 확인','이 부위가 맞나요?',flat?'다른 곳은 그림에서 다시 눌러 주세요.':'위치를 바꾸려면 모델을 다시 눌러 주세요.')
  const spot=document.createElement('div')
  spot.textContent=record.area;spot.className='spot';spot.setAttribute('role','status');panel.append(spot)
  const centerAllowed=m.zone!=='crease'&&hasMidline(m.key)
  if(!centerAllowed){
    const swap=bodyText(spot,'button',m.side==='왼쪽'?'오른쪽으로 변경':'왼쪽으로 변경')
    swap.onclick=()=>{
      const side=m.side==='왼쪽'?'오른쪽':'왼쪽'
      const mirrored=bodyPoint({...m,side,rear:Math.cos(m.angle)<0})
      if(m.pos){
        mirrored.position=[-m.pos.x,m.pos.y,m.pos.z]
        mirrored.angle=-m.angle
      }
      viewer.select(mirrored)
      panel.querySelector('.spot button').focus({preventScroll:true})
    }
  }
  if(options)zoneOptions(options)
  if(centerAllowed){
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
  if(m.key==='lumbar')button('힙힌지 · 숙일 때 허리와 뒷벅지',()=>patternSafety('back'),'choice case-start')
  if(m.key==='hip'||m.key==='groin'||m.key==='abdomen'||m.key==='thigh'&&['proximal','inner','front'].includes(m.zone)){
    button('고관절 앞 · 사타구니 안쪽이 찝혀요',()=>pickHipSide(m.side),'choice case-start')
  }
  if(m.key==='groin'||locationRoute(m)){
    const center=()=>viewer.select(bodyPoint({key:'groin',side:'가운데'}))
    if(m.key==='groin'){
      bodyText(panel,'h2','어디에 더 가까운가요?')
      if(m.side==='가운데')note('치골 중앙이거나 위치가 모호하면 운동을 건너뛰고 위치만 기록하세요. 한쪽 허벅지 쪽이라면 먼저 좌우를 골라 주세요.')
      if(!flat)button('골반뼈와 중앙 경계 보기',()=>screenSafety(()=>{
        render('anatomy',1,record.area,'골반뼈 앞쪽','청록색은 좌우 골반뼈, 주황색은 양쪽이 가까워지는 대략적인 범위예요. 눌러 확인하지 마세요.')
        viewer.inspect('pelvis')
        button('위치만 메모하기',summary,'primary')
        button('← 위치 다시 확인',()=>choose(pick),'lite')
      },true),'choice')
    }
    if(m.side!=='가운데'){
      if(m.key!=='thigh')bodyButtons(panel,[['inner','허벅지 안쪽'],['proximal','허벅지 안쪽 맨 위']],null,zone=>viewer.select(bodyPoint({key:'thigh',zone,side:m.side})))
      if(m.zone!=='crease')button('골반 앞쪽이 접히는 곳',()=>viewer.select(bodyPoint({key:'hip',zone:'crease',side:m.side})),'choice')
      button('치골 중앙 · 위치가 모호해요',center,'choice')
      if(m.zone==='proximal')note('붉은 표시가 다리 쪽에 있는지 확인하세요. 골반 한가운데에 가깝거나 헷갈리면 중앙을 선택하세요.')
    }
  }
  if(action)button('이 위치로 동작 확인하기',()=>screenSafety(),'primary')
  else{
    note('이 부위에서는 운동 안내 없이 위치만 기록해요. 새로 생긴 통증은 의료진과 상담하세요. 갑작스러운 가슴 통증, 호흡 곤란, 마비가 있으면 즉시 119에 도움을 요청하세요.')
    button('안전 안내 보기',openAdvice,'lite stop')
  }
  button('위치만 메모하기',summary,action?'choice':'primary')
  if(!action)button('주변 구조 알아보기',()=>screenSafety(()=>inspectArea('',-1),true))
  button('← 전신에서 다시 표시',start,'lite')
}
// Request the same assets for every region. Only the browser knows which one is marked.
let rigReady,rigData
const packsInFlight=new Map(),preparedPacks=new Map()
function prepareRig(){
  return rigReady??=loadAsset('gnm-motion.js').then(data=>{
    viewer.addRig(data)
    rigData=data
    return true
  }).catch(()=>{rigReady=null;return false})
}
function prepareDetails(key){
  const files=[...surfacePacks.detail,'detail-supplement-1.js']
  for(const file of files){
    if(packsInFlight.has(file)||preparedPacks.has(file))continue
    packsInFlight.set(file,loadAsset(file).catch(()=>null))
  }
  const packs=bodyGuide.packs
  const core=key&&packs[key]?new Set([...packs.bone,...packs[key]]):files
  const ready=Array.from(core,file=>{
    if(preparedPacks.has(file))return preparedPacks.get(file)
    const data=packsInFlight.get(file)
    packsInFlight.delete(file)
    const ready=data.then(payload=>decodeMeshes(payload,file)).then(parts=>{
      if(flat)return false
      viewer.addDetails(parts)
      preparedPacks.set(file,true)
      return true
    }).catch(()=>{preparedPacks.delete(file);return false})
    preparedPacks.set(file,ready)
    return ready
  })
  if(ready.every(result=>result===true))return Promise.resolve(true)
  return Promise.all(ready).then(results=>results.every(Boolean))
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
function safetyNotes(){
  if(pick?.key==='hip'||pick?.key==='groin'||pick?.key==='lumbar'||locationRoute(pick||{})){
    note('지금 다리에 체중을 실을 수 없거나 걷지 못하면 즉시 응급실로 가세요. 깊은 찝힘이 반복되거나 관절이 걸리고 잠기면 운동 전에 진료를 받으세요.')
  }
  if(pick&&(pick.key==='groin'||locationRoute(pick))){
    note('갑작스럽고 심한 골반·고환 통증, 실신이나 심한 출혈은 즉시 119 또는 응급실에 도움을 요청하세요. 새로 만져지는 덩이, 발열, 배뇨 이상, 임신 가능성이 있으면 운동을 건너뛰고 진료받으세요.')
    bodyLink(panel,'골반 통증 안전 안내 · NHS','https://www.nhs.uk/symptoms/pelvic-pain/')
  }
  panel.insertAdjacentHTML('beforeend',warning)
  panel.querySelector('.safety p').insertAdjacentHTML('beforeend',' <a class="call" href="tel:119">119 전화</a>')
}
function coachAvailable(){
  return typeof coachOpen==='function'&&typeof coachGuide!=='undefined'&&coachGuide?.version===1&&
    Object.keys(coachGuide.paths||{}).length===42&&Object.keys(coachGuide.feedback||{}).length===27&&
    Object.keys(coachGuide.conditions||{}).length===7&&Array.isArray(coachGuide.extra)
}
function screenSafety(next=compare,education=false,consult,pattern=''){
  const prepare=education?prepareDetails:prepareRig
  if(!flat&&!education)prepareRig()
  render('safety',education?0:1,record.area,'먼저 확인해 주세요',education?'구조의 위치만 보여 드려요. 아래에 해당하거나 판단하기 어렵다면 중단하세요.':'성인을 위한 안내예요. 해당하는 증상이 있거나 판단하기 어렵다면 진행하지 마세요.')
  safetyNotes()
  button('해당돼요 / 잘 모르겠어요',stop,'choice danger')
  if(consult)button('응급·당일 증상 없이 반복돼요 · 상담 준비',flat?consult:whenReady(prepare,consult),'choice case-start')
  const coaching=next===compare||!!pattern
  if(coaching){
    const open=()=>coachOpen(pattern)
    if(coachAvailable())button('위 항목 없음 · 상황별 코칭 시작',flat?open:whenReady(prepare,open),'primary')
    else note('코칭 파일을 열 수 없어요. 새로고침하거나 위치만 기록해 주세요.')
    if(!consult&&coachAvailable()){
      const consultOnly=()=>coachOpen('',null,true)
      button('반복되는 불편 · 상담 준비',flat?consultOnly:whenReady(prepare,consultOnly),'choice')
    }
    if(!coachAvailable()){
      button('다시 불러오기',()=>location.reload(),'choice')
      button('위치만 메모하기',summary,'lite')
      return
    }
    note('상황을 고르지 않고 동작 두 개를 직접 비교하려면 아래를 누르세요.')
  }
  button('해당하지 않아요 · 계속',flat?()=>next():whenReady(prepare,next),coaching?'lite':'primary')
  button('← 위치 다시 확인',()=>choose(pick),'lite')
}
function stop(){
  render('stop',1,'동작 중단','더 진행하지 마세요.','상황에 맞는 도움을 먼저 받으세요. 이 목록으로 모든 위험을 확인할 수는 없습니다.')
  safetyNotes()
  panel.insertAdjacentHTML('beforeend','<a class="emergency" href="tel:119">응급상황이면 119 전화</a>')
  button('위치만 메모하기',()=>{answers=[];record={area:record.area};summary()})
  button('처음으로',start,'lite')
}
function motion(id,step,action,question,answers,fn){
  render(id,step,record.area,question,clips[action].description,action)
  note(id==='recheck'||id==='follow'?'같은 조건에서 비교한 경우에만 답해 주세요. 확인하려고 통증을 재현할 필요는 없어요.':'평소 경험을 떠올려 답해 주세요. 통증을 일부러 재현하지 마세요.')
  for(const answer of answers)button(answer,()=>fn(answer))
}
const fields={area:'표시한 위치',directions:'방향별 느낌',activity:'불편했던 상황',phase:'불편했던 순간',other:'함께 고른 상황',conditions:'자세별 추가 응답',baseline:'처음 수월함',sensation:'연습 중 느낌',adjustment:'다시 살핀 점',response:'수정 후 느낌',decision:'안내와 보류 이유',relief:'이전에 편해졌던 곳',involved:'동작에 쓰이는 근육',targetArea:'선택한 근육과 구간',care:'살펴본 관리 방법',demo:'참고로 본 양손 시연',lessons:'참고로 본 동작과 부위',first:'첫 동작',second:'두 번째 동작',interest:'함께 보고 싶은 근육',previous:'지난 기록',exercise:'살펴본 운동',did:'운동 경험',reference:'다시 비교한 동작',after:'비교한 느낌',next:'다음에 해 볼 것',questions:'물어볼 질문',note:'전할 말'}
function visible(){
  return noteGroups.flatMap(([,keys])=>keys)
    .filter(k=>record[k]&&!hidden.has(k)&&!(k==='reference'&&record.reference===record.activity)
      &&!(k==='after'&&hidden.has('baseline')&&record.after.includes('→')))
}
function summary({onPreview,illustration,coach=false,allowResume=false,reference,wrap}={}){
  if(progress==='started'){
    progress='finished'
    countEvent('complete')
  }
  render('result',3,'04 / 기록 공유','내 움직임 메모','기기에 저장할 항목을 남기세요. 공유 미리보기에서 보낼 내용만 따로 고를 수 있어요.')
  const snapshot=bodyText(panel,'div','','record-snapshot no-print')
  const outcome=bodyText(panel,'div','','result-outcome no-print')
  if(wrap){
    const card=bodyText(panel,'section','','wrap-up no-print')
    card.dataset.kind=wrap.kind
    card.setAttribute('aria-label','이번 기록 정리')
    bodyText(card,'h2','이번 기록 정리')
    bodyText(card,'p',wrap.result,'wrap-result')
    bodyText(card,'h3','다음에 해 볼 것')
    const steps=bodyText(card,'ol','')
    for(const line of wrap.next)bodyText(steps,'li',line)
    if(wrap.link){
      const more=bodyText(card,'details','')
      bodyText(more,'summary','주변 부위와 어떻게 이어지나요?')
      coachChain(more,wrap.chain,record.area)
      bodyText(more,'p',wrap.link)
      coachBasis(more)
      coachVideos(more,wrap.region)
      bodyText(more,'small','몸의 구조를 설명한 내용이에요. 내 불편의 원인을 가려낸 것은 아니에요.')
    }
    bodyText(card,'h3',wrap.kind==='care'||wrap.kind==='stop'?'진료 때 물어볼 질문':'트레이너나 전문가에게 물어볼 질문')
    const chosen=new Set(wrap.ask)
    const asks=bodyText(card,'div','','wrap-asks')
    for(const line of wrap.ask){
      const label=bodyText(asks,'label','')
      const box=document.createElement('input')
      box.type='checkbox'
      box.checked=true
      box.onchange=()=>{
        chosen[box.checked?'add':'delete'](line)
        record.questions=wrap.ask.filter(q=>chosen.has(q)).join('\n')
        hidden.delete('questions')
        update()
      }
      label.append(box,line)
    }
    bodyText(card,'small','고른 질문은 아래 기록과 공유본에 함께 담겨요. 이 정리는 진단이나 운동 처방이 아니에요.')
  }
  const actionBox=bodyText(panel,'div','','record-actions no-print')
  const preview=bodyText(panel,'div','','record-heading no-print')
  const count=bodyText(preview,'strong','')
  const short=bodyText(preview,'button','핵심만 남기기','lite')
  const removed=bodyText(panel,'div','','removed no-print')
  const essential=['area','activity','phase','sensation','adjustment','response','decision','directions','conditions','exercise','care','reference','after','did','questions','note']
  if(easeScores(record.after))essential.push('baseline')
  short.onclick=()=>{
    for(const k of visible())if(!essential.includes(k))hidden.add(k)
    update()
  }
  const list=document.createElement('div')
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
  const pictureOption=bodyText(actionBox,'label','','picture-option')
  const pictureInput=document.createElement('input')
  pictureInput.type='checkbox'
  pictureInput.checked=true
  pictureOption.append(pictureInput,'공유 이미지에 위치 그림 포함')
  const capture=()=>!pictureOption.hidden&&pictureInput.checked&&visible().includes('area')?(illustration?illustration():viewer.capture?.()):undefined
  const setEnabled=shareActions(actionBox,rows,message,capture)
  let savedText
  const save=button('이 기기에 저장',()=>{
    try{
      const keys=visible()
      const items=answers.filter((a,i)=>keys.includes(i?'second':'first')).map(({id,value})=>({id,value}))
      const {key,side,zone}=pick
      const resume=(!coach||allowResume&&keys.includes('phase')&&(!record.conditions||keys.includes('conditions')))&&(items.length||keys.includes('activity'))&&keys.includes('area')?{key,side,zone,items}:undefined
      if(resume&&keys.includes('activity')&&keys.includes('after')&&record.reference&&record.reference!==record.activity)resume.otherReference=true
      if(resume&&coach)resume.coach={version:1,reference}
      storeNote(rows(),resume)
      savedText=noteText(rows())
      save.disabled=true
      save.textContent='기기에 저장됨'
      message.textContent='저장했어요. 상단의 ‘저장한 기록’에서 다시 볼 수 있어요.'
    }catch{message.textContent='저장할 수 없어요. 메모 복사 또는 이미지 저장을 이용해 주세요.'}
  },'primary save-note')
  actionBox.prepend(save)
  actionBox.append(pictureOption,message)
  removed.after(restore)
  actionBox.after(edit)
  const chooser=document.createElement('details')
  chooser.className='record-items'
  chooser.open=!wrap
  const chooserTitle=bodyText(chooser,'summary','')
  preview.before(chooser)
  chooser.append(preview,removed,restore,list)
  onbeforeprint=()=>{chooser.open=true}
  note('공용 기기에서는 저장을 피하세요. 이 기록으로 진단이나 운동 처방을 할 수 없어요.')
  const canEdit=answers.length&&!record.after?.startsWith('더 불편')
  if(canEdit){
    button('← 동작과 운동 기록 수정',()=>{
      if(bodyGuide.activities[pick.key])bodyRecordReset()
      for(const k of ['exercise','did','after','reference'])delete record[k]
      comparisonResult()
    },'lite')
  }
  button('새 기록 시작',reset,'lite')
  if(canEdit){
    const aside=document.createElement('aside')
    aside.className='xyle-link'
    aside.append('트레이너와 센터 운영자를 위한 서비스',xyleLink('result'))
    panel.append(aside)
  }
  function update(){
    list.replaceChildren()
    const keys=visible()
    snapshot.replaceChildren()
    snapshot.hidden=!keys.length
    for(const [key,title] of [['area','위치'],['activity','상황'],['phase','순간'],['conditions','조건'],['exercise','동작'],['did','참여'],['decision','기록']]){
      if(!keys.includes(key))continue
      const line=bodyText(snapshot,'div','')
      bodyText(line,'span',title)
      bodyText(line,'strong',record[key])
      if(key==='did')line.className='snapshot-participation'
    }
    snapshot.hidden=!snapshot.childElementCount
    count.textContent='포함할 항목 '+keys.length+'개'
    chooserTitle.textContent='기록과 공유에 담을 항목 고르기 · '+keys.length+'개'
    pictureOption.hidden=!keys.includes('area')||flat||!(illustration||(!onPreview&&viewer.capture))
    outcome.replaceChildren()
    outcome.hidden=!keys.includes('after')
    if(!outcome.hidden){
      outcome.classList.toggle('worse',record.after.startsWith('더 불편'))
      bodyText(outcome,'small',keys.includes('reference')?record.reference:'다시 확인한 느낌')
      bodyText(outcome,'strong',record.after)
      const scores=easeScores(record.after)
      if(scores){
        const plot=bodyText(outcome,'div','','ease-plot')
        plot.setAttribute('aria-hidden','true')
        for(const [i,n] of scores.entries()){
          const group=bodyText(plot,'div','')
          bodyText(group,'span',(i?'이후  ':'처음  ')+n+' / 5')
          for(let j=0;j<5;j++)bodyText(group,'i','',j<n?'filled':'')
        }
      }
    }
    short.hidden=!keys.some(k=>essential.includes(k))||keys.every(k=>essential.includes(k))
    removed.replaceChildren()
    for(const key of hidden){
      if(!record[key])continue
      const add=bodyText(removed,'button','＋ '+fields[key])
      add.setAttribute('aria-label',fields[key]+' 다시 넣기')
      add.onclick=()=>{hidden.delete(key);update()}
    }
    let section,entries
    for(const key of keys){
      const heading=noteGroups.find(([,ids])=>ids.includes(key))[0]
      if(heading!==section){
        section=heading
        if(keys.length>1&&section!=='전할 말')bodyText(list,'h2',section)
        entries=bodyText(list,'dl','')
      }
      const row=document.createElement('div')
      row.className='item'
      row.dataset.field=key
      const dt=document.createElement('dt'),dd=document.createElement('dd'),exclude=document.createElement('button')
      dt.textContent=fields[key];dd.textContent=record[key]
      exclude.textContent='빼기';exclude.setAttribute('aria-label',fields[key]+' 빼기')
      exclude.onclick=()=>{hidden.add(key);if(key==='area'||['next','questions'].some(k=>k!==key&&record[k]?.includes(record[key])))for(const k of ['next','questions'])hidden.add(k);update()}
      const content=document.createElement('div');content.append(dt,dd);row.append(content,exclude);entries.append(row)
    }
    message.textContent=!keys.length?'남은 항목이 없어요. ‘뺀 항목 다시 넣기’를 눌러 주세요.':hidden.has('questions')&&hidden.has('next')&&record.questions?'뺀 항목이 드러날 수 있는 다음 행동과 질문도 함께 뺐어요. 필요하면 다시 넣어 주세요.':''
    $('stage').classList.toggle('no-area',!keys.includes('area'))
    onPreview?.(keys)
    const saved=savedText===noteText(rows())
    save.disabled=!keys.length||saved
    save.textContent=saved?'기기에 저장됨':'이 기기에 저장'
    restore.hidden=removed.childElementCount<2
    setEnabled(!!keys.length)
  }
  update()
}
function reset(){if(!pick||confirm('현재 메모를 지우고 처음부터 시작할까요?'))start()}
function openAdvice(){
  viewer?.pause()
  wristModel?.pause()
  $('advice').innerHTML='<h2 id="info-title">움직임을 멈추고 확인하세요</h2>'+warning+'<a class="emergency" href="tel:119">응급상황이면 119 전화</a>'
  $('info').showModal()
}
$('halt').onclick=stop
$('quick-stop').onclick=stop
$('privacy').onclick=()=>{
  viewer?.pause()
  wristModel?.pause()
  $('advice').innerHTML='<h2 id="info-title">내 기록은 어디에 남나요?</h2><p>로그인 없이 사용합니다. 누른 위치와 답변은 무브노트 서버로 보내지 않아요. 저장하지 않은 내용은 새로고침하거나 탭을 닫으면 사라집니다.</p><p>‘이 기기에 저장’을 누르면 화면에 남긴 내용과 저장 시각을 이 브라우저에 보관해요. ‘저장한 기록’에서 삭제할 수 있습니다. 브라우저 설정이나 파일 위치가 바뀌면 기록이 사라질 수 있어요.</p><p>파일과 공유한 사본은 직접 관리해 주세요. 출처를 열면 외부 사이트로 이동합니다. 답변은 링크에 포함하지 않습니다.</p>'
  if(publicSite)$('advice').insertAdjacentHTML('beforeend','<h2>이용 통계</h2><p>Cloudflare에서 방문과 유입 경로, 페이지 성능을 집계합니다. 기록 시작과 결과 화면 도달, 첫 화면과 결과에서 자일 링크를 누른 횟수도 셉니다. 통계에 신체 부위, 동작 답변, 메모, 공유 내용은 넣지 않아요. 자일 링크는 새 창에서 열립니다.</p>')
  $('info').showModal()
}
$('history').onclick=()=>{viewer?.pause();wristModel?.pause();showNotes()}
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
  $('wrist-return').onclick=$('full-view').onclick=()=>{
    const rear=$('back').getAttribute('aria-pressed')==='true'
    start()
    if(rear)$('back').click()
  }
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
    if(location.hash==='#guide')panel.querySelector('.body-library').click()
    if(location.hash==='#wrist')viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))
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
