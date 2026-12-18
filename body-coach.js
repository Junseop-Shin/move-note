'use strict'
const bodyKinds={mobility:'가동성',stretch:'스트레칭',strength:'강화 동작의 방향',control:'움직임 조절',observe:'관찰'}
const bodyZones=bodyGuide.zones
const bodySegments=Object.fromEntries(Object.entries(bodyGuide.parts).filter(([,p])=>p.route.order).map(([key,p])=>[key,p.route.order]))
let bodyChoice
function clearBodyChoice(){
  bodyChoice={active:-1,key:'',pinned:false,index:-1,labels:[],task:-1,preview:'',checks:{},goal:'',rejected:new Set(),seen:new Set()}
}
function bodyText(parent,tag,text,css){
  const node=document.createElement(tag)
  if(css)node.className=css
  node.textContent=text
  parent.append(node)
  return node
}
function bodyButtons(parent,items,selected,onClick,css=''){
  const box=bodyText(parent,'div','','body-options '+css)
  items.forEach(([id,label])=>{
    const b=bodyText(box,'button',label)
    b.setAttribute('aria-pressed',id===selected)
    b.onclick=()=>onClick(id)
  })
  return box
}
function bodyDetails(key,index,parent,onSection){
  const part=bodyGuide.parts[key],item=muscles[key]
  const card=bodyText(parent,'div','','body-part')
  bodyText(card,'strong',item.label+' · '+part.action)
  const r=part.route
  bodyText(card,'p',r.start+' → '+r.end)
  bodyText(card,'small',r.joints+'  /  함께 비교 · '+muscles[r.peer].label)

  const group=bodyText(card,'div','','body-segments')
  if(flat||!item.modeled){
    bodyText(group,'small',flat?'그림 모드에서는 구간을 나누지 않아요.':'이 근육은 개별 3D 모델이 없어 위치 설명만 제공해요.')
    return
  }
  group.textContent='근육 모델을 여는 중…'
  prepareDetails().then(ok=>{
    if(!group.isConnected)return
    if(!ok){group.textContent='근육 모형을 열지 못했어요. 아래 설명으로 계속할 수 있어요.';return}
    viewer.inspect(key)
    const labels=viewer.guide(key,index)
    $('view-title').textContent='해부 보기 · '+item.label
    group.replaceChildren()
    if(labels.length)bodyButtons(group,['전체',...labels].map((v,i)=>[i-1,v]),index,i=>onSection(i,labels))
    bodyText(group,'small',r.reason+(labels.length?' 색은 대략적인 위치예요. 누를 지점을 뜻하지 않아요.':''))
  })
}
function bodyOrder(active,task){
  const region=regions[pick.key],focus=motionFocus(answers[active])?.keys||[]
  const zone=bodyZones[pick.key+'.'+pick.zone]||[]
  const preferred=bodyGuide.activities[pick.key][task]?.[2].split(' ')||[]
  const order=[...(!preferred.length&&locationRoute(pick)?zone:[]),...preferred.filter(k=>focus.includes(k)||zone.includes(k)),...preferred,...focus.filter(k=>zone.includes(k)),...zone,...focus,...route().muscles,...region.nearby]
  return [...new Set(order)].filter(k=>region.nearby.includes(k))
}
const bodyFamilies=[
  ['wristFlex','wristCurl'],['wristExtend','reverseCurl'],['kneeExtend','hamStretch'],
  ['squeeze','adduct'],['external','passiveOut'],['internal','passiveIn'],
  ['armRaise','wallSlide'],['elbowROM','curl','triceps'],['thumbOppose','grasp'],
  ['toeStretch','toeMove'],['hipMarch','legRaise'],['squat','sitStand']
]
const loadLimit='힘을 주거나 버틸 때 불편했어요'
function bodyHeld(choice,id){
  if(bodyGuide.library[id].kind==='strength'&&Object.values(choice.checks||{}).includes(loadLimit))return true
  return Object.keys(choice.checks||{}).some(k=>choice.checks[k]!=='편했어요'&&
    (k===id||bodyFamilies.some(list=>list.includes(k)&&list.includes(id))))
}
function bodyPlan(choice=bodyChoice){
  const {key,index,task,rejected}=choice
  const part=bodyGuide.parts[key],context=bodyGuide.activities[pick.key][task]
  const associated=context?.[2].split(' ')||[]
  const options=context?.[3].split(' ')||[]
  const preferred=bodySegments[key]?.[index]
  const direct=[...part.mobility,...part.strength]
  const related=options.filter(id=>associated.includes(key)&&!direct.includes(id)&&!part.observe.includes(id))
  const ids=[...new Set([...direct,...related,...part.observe])]
  if(!answers.some(a=>a.value==='편했어요'))return {candidates:[],blocked:[],reading:ids.filter(id=>!bodyPoses[id])}
  const candidates=[],blocked=[],reading=[]
  for(const id of ids){
    const def=bodyPoses[id]
    if(!def){reading.push(id);continue}
    const overlap=answers.filter(a=>bodyGuide.overlap[id].includes(a.id))
    if(overlap.some(a=>a.value!=='편했어요')||rejected.has(id)||bodyHeld(choice,id)){blocked.push(id);continue}
    const role=direct.includes(id)?'direct':related.includes(id)?'related':'observe'
    const score=(role==='direct'?20:role==='related'?10:0)+(id===preferred?15:0)+
      (associated.includes(key)&&options.includes(id)?5-options.indexOf(id):0)+(part.mobility.includes(id)?2:0)-(overlap.length?4:0)
    const confirmed=role!=='observe'&&choice.checks?.[id]==='편했어요'
    const matchesGoal=role!=='observe'&&choice.goal&&(choice.goal==='strength'?bodyGuide.library[id].kind==='strength':part.mobility.includes(id))
    const extra=(confirmed?80:0)+(matchesGoal?24:0)
    candidates.push({id,role,score:score+extra,confirmed,matchesGoal})
  }
  return {candidates:candidates.sort((a,b)=>b.score-a.score),blocked,reading}
}
function bodyReason(id){
  if(!locationRoute(pick))return ''
  const held=answers.filter(a=>a.value!=='편했어요').map(a=>a.id)
  if(id==='groinStretch'&&held.includes('body_squeeze'))return '무릎을 모으는 동작은 제외했어요. 편했던 쪽으로 체중을 옮길 때 선택한 다리 안쪽이 길어지는 모습을 보세요.'
  if(['squeeze','adduct'].includes(id)&&held.includes('body_groinStretch'))return '다리를 벌려 체중을 옮기는 동작은 제외했어요. 허벅지가 안쪽으로 모이는 모습을 보세요.'
  if(['hipMarch','legRaise'].includes(id)&&pick.zone==='crease')return '다리를 들어 올릴 때 허벅지가 골반 앞쪽으로 가까워지는 모습을 보세요.'
  return ''
}
function bodyRecordReset(){
  for(const field of ['targetArea','activity','conditions','care','exercise','did','reference','after','lessons'])delete record[field]
}
function bodyComparison(active){
  const state=bodyChoice
  if(state.active!==active){
    state.active=active
    state.preview=''
    if(!state.pinned)state.key=''
  }
  const activities=bodyGuide.activities[pick.key],order=bodyOrder(active,state.task)
  state.key||=order[0]
  const {key,task,index}=state
  const refresh=()=>{bodyRecordReset();comparisonResult(active)}
  const change=(key,index=-1,labels=[])=>{
    Object.assign(state,{key,index,labels,pinned:true,preview:''})
    refresh()
  }
  const initial=[...new Set([key,...order.slice(0,3)])]
  bodyText(panel,'h2','함께 살펴볼 근육')
  const labels=keys=>keys.map(k=>[k,muscles[k].label])
  bodyButtons(panel,labels(initial),key,k=>change(k))
  const more=order.filter(k=>!initial.includes(k))
  if(more.length){
    const detail=bodyText(panel,'details','','body-more')
    bodyText(detail,'summary','주변의 다른 근육 '+more.length+'개')
    bodyButtons(detail,labels(more),key,k=>change(k))
  }
  if(!state.preview)bodyDetails(key,index,panel,(i,labels)=>change(key,i,labels))
  record.targetArea=muscles[key].label+' · '+(state.labels[index]||'전체')
  bodyText(panel,'h2','평소 언제 불편했나요?')
  bodyButtons(panel,activities.map(([v],i)=>[i,v]),task,i=>{
    state.task=task===i?-1:i
    state.preview=''
    if(!state.pinned)state.key=''
    refresh()
  },'body-tasks')
  if(task>=0){
    record.activity=activities[task][0]
    const linked=activities[task][2].split(' ').includes(key)
    bodyText(panel,'p',activities[task][1]+(linked?'':' 선택한 근육을 우선했어요. 이 상황과 연결된 근육은 '+activities[task][2].split(' ').map(k=>muscles[k].label).join(', ')+'예요.'),'note')
  }
  if(state.pinned&&task>=0&&!activities[task][2].split(' ').includes(key)){
    button('상황에 맞춰 근육 다시 보기',()=>{
      Object.assign(state,{key:'',index:-1,labels:[],pinned:false,preview:''})
      refresh()
    },'lite')
  }
  const ids=activities[task]?.[3].split(' ')||[]
  const part=bodyGuide.parts[key]
  const compareIds=ids.length&&activities[task][2].split(' ').includes(key)?ids:[...new Set([...part.mobility,...part.strength,...part.observe])].filter(id=>bodyPoses[id]).slice(0,3)
  if(compareIds.length)bodyChecks(state,compareIds,refresh)
  bodySaveChecks(state)
  if(!part.mobility.some(id=>bodyPoses[id])||!part.strength.some(id=>bodyPoses[id]))state.goal=''
  else if(!Object.values(state.checks).includes(loadLimit)){
    bodyButtons(panel,[['','함께 보기'],['mobility','부드럽게 움직이기'],['strength','힘쓰는 방향']],state.goal,goal=>{
      state.goal=goal
      refresh()
    },'body-goals')
  }
  if(Object.values(state.checks).includes(loadLimit)){
    state.goal=''
    note('힘을 줄 때 불편했다는 답변을 반영해 이 부위의 강화 동작은 뺐어요.')
  }
  const {candidates,reading,blocked}=bodyPlan()
  const first=candidates[0]
  if(first){
    const can=answers.some(a=>a.value==='편했어요')&&first.role!=='observe'
    const context=activities[task]
    const reason=first.confirmed?'추가 비교에서 편했다고 답한 동작이에요. '+bodyGuide.library[first.id].contrast:
      first.matchesGoal?'고른 운동 목적에 맞춰요. '+bodyGuide.library[first.id].contrast:bodyReason(first.id)|| (first.role==='observe'?'이 근육에 연결된 관찰용 장면이에요.':
      bodySegments[key]?.[index]===first.id?state.labels[index]+'에서 '+bodyGuide.parts[key].route.joints+' 움직임을 비교해요.':
      first.role==='related'?'선택한 상황에서 함께 보는 동작이에요.':
      context?.[2].split(' ').includes(key)&&context[3].split(' ').includes(first.id)?'‘'+context[0]+'’와 '+muscles[key].label+'에 함께 연결돼요.':
      muscles[key].label+'의 역할을 볼 수 있어요. '+bodyGuide.library[first.id].watch+'에 주목하세요.')
    bodyText(panel,'p',reason,'body-why')
    const title=can?'먼저 볼 운동':'시연만 보기'
    button(title+' · '+bodyPoses[first.id][3]+' →',()=>bodyLesson(first.id),'primary body-next')
    if(candidates.length>1)bodyButtons(panel,candidates.slice(1,3).map(c=>[c.id,(c.role==='observe'?'관찰 · ':'')+bodyPoses[c.id][3]]),null,bodyLesson,'body-alternatives')
  }else note('관련 동작이 불편했거나 확실하지 않아 시연을 건너뛰어요. 메모를 남겨 상담할 때 활용해 보세요.')
  if(!first&&state.rejected.size)button('제외한 운동 답변 다시 고르기',()=>{state.rejected.clear();refresh()},'choice')
  if(blocked.length)note('불편하거나 확실하지 않아 제외했어요 · '+blocked.map(k=>bodyPoses[k][3]).join(', '))
  bodyEvidence(panel,key)
  bodySources(key,reading)
}
function bodyExample(parent,id){
  const move=bodyGuide.library[id]
  if(move.example)bodyLink(parent,'참고 영상 · '+move.exampleKind,move.example)
  bodyText(parent,'small','자료에서 확인한 점 · '+move.note,'body-source-note')
}
function bodySaveChecks(state){
  const stored=Object.entries(state.checks)
  if(stored.length)record.conditions=stored.map(([id,value])=>bodyScenes[id][3]+' · '+value).join(' / ')
  else delete record.conditions
}
function bodyChecks(state,ids,refresh){
  const box=bodyText(panel,'section','','body-checks')
  bodyText(box,'strong','평소 편했던 자세를 더 골라 볼까요?')
  bodyText(box,'p','시연을 눌러 차이를 보고 기억나는 대로 답하세요. 지금 따라 할 필요는 없어요.')
  const selected=state.preview
  bodyButtons(box,ids.map(id=>[id,bodyScenes[id][3]+(state.checks[id]?' · '+state.checks[id]:'')]),selected,id=>{
    state.preview=id
    refresh()
  },'body-pair')
  if(selected){
    const move=bodyGuide.library[selected]
    if(!flat){
      viewer.show('body_'+selected,false)
      $('view-title').textContent='비교 · '+bodyScenes[selected][3]
      $('quick-stop').hidden=false
      const part=bodyGuide.parts[state.key]
      const linked=[...part.mobility,...part.strength,...part.observe].includes(selected)
      bodyPreview(selected,linked?state.key:move.focus,linked?state.index:-1,box)
      if(!linked)bodyText(box,'small','이 장면에서 함께 볼 근육 · '+muscles[move.focus].label)
    }
    bodyText(box,'p',move.contrast,'body-why')
    const overlap=answers.find(a=>a.value!=='편했어요'&&bodyGuide.overlap[selected]?.includes(a.id))
    if(!bodyPoses[selected]){
      bodyText(box,'small','이 시연은 관찰 전용이에요. 운동 후보나 편안함 답변에는 포함하지 않아요.')
    }else if(overlap||state.rejected.has(selected)){
      bodyText(box,'small','이미 제외한 방향이에요. 시연만 보고 지나가세요.')
    }else{
      const respond=value=>{
        if(state.checks[selected]===value)delete state.checks[selected]
        else state.checks[selected]=value
        state.seen.clear()
        const next=ids.find(k=>bodyPoses[k]&&!state.checks[k]&&k!==selected&&!state.rejected.has(k)&&
          !answers.some(a=>a.value!=='편했어요'&&bodyGuide.overlap[k]?.includes(a.id)))
        state.preview=next||''
        refresh()
      }
      const values=['편했어요','불편했어요','잘 모르겠어요']
      bodyButtons(box,values.map(v=>[v,v]),state.checks[selected],respond,'body-answer')
      const more=bodyText(box,'details','','body-more')
      bodyText(more,'summary','불편했던 범위나 힘을 더 구체적으로 기록하기')
      bodyText(more,'p','선택한 움직임을 제외해요. 힘을 줄 때 불편했다면 이 부위의 강화 동작도 보류해요.')
      const limits=['작게 움직여도 불편했어요','끝 자세에서 불편했어요',loadLimit]
      bodyButtons(more,limits.map(v=>[v,v]),state.checks[selected],respond,'body-limits')
    }
    bodyButtons(box,[['','근육 위치 다시 보기']],null,()=>{state.preview='';refresh()})
  }
  const entries=Object.entries(state.checks)
  if(entries.length){
    bodyText(box,'small','기록한 답변을 누르면 해당 답변을 지워요.')
    bodyButtons(box,entries.map(([id,v])=>[id,bodyScenes[id][3]+' · '+v+' ×']),null,id=>{
      delete state.checks[id]
      state.seen.clear()
      refresh()
    },'body-chips')
  }
}
function bodyEvidence(parent,key,id,region=pick?.key){
  const part=bodyGuide.parts[key],move=bodyGuide.library[id]
  const box=bodyText(parent,'details','','body-more body-evidence')
  bodyText(box,'summary','근육의 연결과 연구에서 확인한 점')
  bodyText(box,'strong',muscles[key].label+' · '+part.route.joints)
  bodyText(box,'p',part.length)
  const peer=part.route.peer
  bodyText(box,'p','함께 볼 '+muscles[peer].label+' · '+bodyGuide.parts[peer].action)
  const reference=move?.studies.find(k=>part.studies.includes(k))||part.primary
  const primary=new Set([reference,move?.studies[0]].filter(Boolean))
  const showStudy=(target,pmid)=>{
    const [design,result,limit]=bodyGuide.studies[pmid]
    bodyText(target,'strong',design)
    bodyText(target,'p',result)
    bodyText(target,'small',limit)
    studyLink(target,pmid)
  }
  primary.forEach(pmid=>showStudy(box,pmid))
  const others=[...new Set([...part.studies,...(move?.studies||[])])].filter(pmid=>!primary.has(pmid))
  if(others.length){
    const extra=bodyText(box,'details','','body-more')
    bodyText(extra,'summary','다른 자세와 조건을 비교한 연구 '+others.length+'편')
    others.forEach(pmid=>showStudy(extra,pmid))
  }
  const outcome=bodyGuide.context[region]
  if(outcome){
    bodyText(box,'strong','통증·기능에 관한 별도 연구')
    bodyText(box,'p',outcome[1])
    studyLink(box,outcome[0])
  }
}
function bodySources(key,ids){
  const more=bodyText(panel,'details','','body-more')
  bodyText(more,'summary','근육 연구와 참고 자료')
  const {papers,review,route}=bodyGuide.parts[key]
  bodyLink(more,'해부 구조 참고 · OpenStax',bodyGuide.chapters[route.chapter])
  if(review){
    bodyText(more,'p',review.limit)
    bodyLink(more,'검토 동작 · '+bodyGuide.library[review.id].label,bodyGuide.refs[bodyGuide.library[review.id].ref])
  }
  bodyText(more,'p','동작 중 근육의 역할과 위치를 참고한 자료예요. 개인의 통증 원인이나 특정 구간의 운동 효과는 알 수 없어요.')
  for(const pmid of papers)studyLink(more,pmid)
  for(const id of ids){
    const move=bodyGuide.library[id]
    bodyLink(more,'자료만 보기 · '+move.label,bodyGuide.refs[move.ref])
  }
}
function bodyLink(parent,label,url){
  const a=bodyText(parent,'a',label+' ↗')
  a.href=url
  a.target='_blank'
  a.rel='noopener noreferrer'
}
function bodyPreview(id,key,index,parent=panel){
  if(flat)return
  viewer.guide()
  const segment=bodyText(parent,'div','','body-scrub')
  if(key&&muscles[key].modeled)prepareDetails().then(ok=>{
    if(ok&&segment.isConnected)viewer.guide(key,index)
  })
  const alternating=['neckTurn','neckTilt','rotateLoad','sideBend','trunkTurn','wristSide'].includes(id)
  const steps=alternating?[[0,'시작'],[.25,'한쪽'],[.75,'반대쪽']]:[[0,'시작'],[.25,'중간'],[.5,'끝 자세']]
  const controls=bodyButtons(segment,steps,null,t=>{
    viewer.seek(t)
    steps.forEach(([i],n)=>controls.children[n].setAttribute('aria-pressed',i===t))
  })
  bodyText(segment,'small',['neckIso','wristHold','brace'].includes(id)?'주황 화살표는 힘의 방향을 뜻해요. 힘의 크기는 표시하지 않아요.':'청록선은 현재 자세, 흰 점선은 시작 자세와 몸의 기준선이에요. 주황 화살표는 이동 방향이에요.')
}
function bodyLesson(id){
  const state=bodyChoice,{key,index,task,active}=state
  const {candidates,blocked,reading}=bodyPlan(),first=candidates[0]
  const choice=candidates.find(c=>c.id===id)
  if(!choice)return comparisonResult(active)
  state.preview=''
  const move=bodyGuide.library[id],part=bodyGuide.parts[key]
  const area=muscles[key].label+' · '+(state.labels[index]||'전체')
  const watch=choice.role==='observe'||!answers.some(a=>a.value==='편했어요')
  const checked=state.seen.has(id)&&!watch
  const sample=choice.role==='related'
  const title=bodyScenes[id][3]
  for(const field of ['exercise','care','did','reference','after','lessons'])delete record[field]
  render('guided',2,record.area+'  /  '+(watch?'관찰용':bodyKinds[move.kind]),title,'','body_'+id)
  $('view-title').textContent=title
  const context=bodyGuide.activities[pick.key][task]
  const assist=sample?context[2].split(' ').find(k=>[...bodyGuide.parts[k].mobility,...bodyGuide.parts[k].strength].includes(id)):null
  const focus=sample?(assist||move.focus):key
  const card=bodyText(panel,'div','','body-part')
  bodyText(card,'strong',area+(sample?'  /  함께 보는 움직임':''))
  if(sample)bodyText(card,'p',context[1]+(assist?' 확대 위치는 '+muscles[assist].label+'이에요.':''))
  else bodyText(card,'p',part.landmark+' · '+part.action)
  if(choice===first&&!sample&&!watch&&!choice.confirmed){
    const matched=context?.[2].split(' ').includes(key)&&context[3].split(' ').includes(id)
    const contrast={
      elbowROM:'위팔 중간을 따라 팔꿈치가 굽혀지고 펴지는 모습을 봐요.',
      curl:'팔꿈치 쪽을 골라 아래팔이 가까워지는 모습을 먼저 봐요.',
      triceps:'팔꿈치가 펴질 때 위팔 뒤쪽의 역할을 봐요.',
      tricepsStretch:'위팔을 들고 팔꿈치를 굽혀 어깨를 지나는 긴갈래도 함께 봐요.',
      hamStretch:'허벅지 뒤쪽 중간을 골라 고관절을 굽힌 채 무릎을 펴는 모습을 봐요.',
      quadStretch:'허벅지 앞쪽 중간을 골라 무릎을 굽힐 때의 변화를 봐요.',
      kneeExtend:'무릎 쪽을 골라 앉아서 무릎을 펴는 모습을 먼저 봐요.',
      calfStraight:'장딴지근은 무릎과 발목을 모두 지나서 뒷무릎을 편 모습을 먼저 봐요.',
      calfBent:'가자미근은 무릎 아래에서 시작해요. 뒷무릎을 굽힌 채 뒤꿈치가 남는 모습을 먼저 봐요.',
      bridge:'골반 쪽을 골라 엉덩관절을 펴는 움직임을 먼저 봐요.',
      hamCurl:'무릎 쪽을 골라 무릎을 굽히는 움직임을 먼저 봐요.',
      heelRaise:'아래쪽을 골라 발목에서 뒤꿈치가 들리는 모습을 먼저 봐요.',
      legRaise:'골반 쪽을 골라 엉덩관절이 굽혀지는 모습을 먼저 봐요.'
    }
    const why=bodyReason(id)||((id==='calfStraight'&&key==='calf'||id==='calfBent'&&key==='soleus'||bodySegments[key]?.[index]===id)&&contrast[id])||(
      matched?'‘'+context[0]+'’와 이 근육에 함께 연결된 동작이에요.':
      part.mobility.includes(id)?'이 근육의 길이나 관절 각도가 달라지는 방향부터 봐요.':'이 근육이 힘을 쓰는 방향부터 봐요.')
    bodyText(card,'p',why,'body-why')
  }
  if(choice.confirmed)bodyText(card,'p','추가 비교에서 편했다고 답했어요.','body-why')
  bodyText(card,'p',move.contrast)
  if(!sample)bodyText(card,'small',part.length)
  if(!sample&&index>=0)bodyText(card,'small','확대 그림은 선택한 구간의 위치예요. 그 부분에만 힘이 든다는 뜻은 아니에요.')
  if(part.review?.id===id)bodyText(card,'small',part.review.limit)
  bodyPreview(id,focus,sample?-1:index)
  bodyPeers(focus,sample?-1:index)
  if(watch){
    note('움직이는 방향만 살펴보세요. 지금 따라 하거나 통증이 생기는지 시험하지 마세요.')
    record.lessons=title+' · 관찰만'
  }else if(!checked){
    bodyText(panel,'h2','평소 이 동작은 편했나요?')
    note('지금 따라 하지 말고 기억을 바탕으로 답해 주세요.')
    button('편했어요 · 운동 설명 보기',()=>{state.seen.add(id);bodyLesson(id)},'primary body-confirm')
    bodyButtons(panel,[[0,'불편했어요'],[1,'잘 모르겠어요']],null,()=>{
      delete state.checks[id]
      state.rejected.add(id)
      for(const [other,a] of Object.entries(bodyGuide.overlap)){
        const tags=bodyGuide.overlap[id]
        if(state.checks[other]==='편했어요'&&!bodyFamilies.some(list=>list.includes(other)&&list.includes(id)))continue
        const paired=locationRoute(pick)&&tags.some(k=>k.startsWith('body_'))
        if(tags.some(k=>(!paired||k.startsWith('body_'))&&a.includes(k)))state.rejected.add(other)
      }
      for(const k of state.rejected){state.seen.delete(k);delete state.checks[k]}
      bodySaveChecks(state)
      const next=bodyPlan().candidates[0]
      if(next)bodyLesson(next.id)
      else comparisonResult(active)
    },'body-reject')
  }else{
    record.exercise=title
    record.care=bodyKinds[move.kind]+' · '+move.watch
    const how=bodyText(panel,'div','','body-how')
    bodyText(how,'strong',bodyKinds[move.kind]+'  /  '+title)
    bodyText(how,'p',bodySteps[id])
    if(!sample)bodyText(how,'p','비교할 점  ·  '+part.compare)
    note('추가 무게나 강한 압박 없이 평소 편한 범위에서만 움직이세요. 불편하거나 저리면 즉시 멈추세요.')
    button('해 봤어요 · 전후 비교',()=>{
      record.did='해 봤어요'
      recheck(answers[active]||answers[0],()=>bodyLesson(id))
    },'primary body-recheck')
    button('시연만 봤어요 · 메모하기',()=>{record.did='시연만 봤어요';summary()},'choice')
    button('편안함 답변 수정',()=>{state.seen.delete(id);bodyLesson(id)},'lite')
  }
  if(candidates.length>1){
    bodyText(panel,'h2','연결된 다른 움직임')
    const list=items=>items.map(c=>[c.id,(c.role==='observe'?'관찰 · ':c.id===first.id?'먼저 · ':'')+bodyPoses[c.id][3]])
    bodyButtons(panel,list(candidates.slice(0,3)),id,bodyLesson)
    if(candidates.length>3){
      const more=bodyText(panel,'details','','body-more')
      bodyText(more,'summary','다른 시연 '+(candidates.length-3)+'개')
      bodyButtons(more,list(candidates.slice(3)),id,bodyLesson)
    }
  }
  if(blocked.length)note('불편하거나 확실하지 않아 뺀 동작  ·  '+blocked.map(k=>bodyPoses[k][3]).join(', '))
  if(state.rejected.size)button('제외한 운동 답변 다시 고르기',()=>{state.rejected.clear();comparisonResult(active)},'lite')
  note('시연은 관절의 방향을 단순화했어요. 지지대나 기구, 자세는 원자료와 다를 수 있어요.')
  bodyLink(panel,'교육 자료 · '+move.label,bodyGuide.refs[move.ref])
  bodyEvidence(panel,focus||key,id)
  bodyExample(panel,id)
  bodySources(key,reading)
  if(!checked||watch)button('여기까지 메모하기',summary,'lite')
  button('← 근육과 상황 다시 고르기',()=>{bodyRecordReset();comparisonResult(active)},'lite')
}

function bodyPeers(key,index){
  const peer=bodyGuide.parts[key].route.peer
  if(flat||!muscles[key].modeled||!muscles[peer].modeled)return
  const root=bodyText(panel,'div','','body-peers')
  bodyText(root,'small','아래 확대 그림에서 위치 비교')
  const controls=bodyButtons(root,[key,peer].map(id=>[id,muscles[id].label]),key,async id=>{
    if(!await prepareDetails()||!root.isConnected)return
    viewer.guide(id,id===key?index:-1)
    for(const [i,k] of [key,peer].entries())controls.children[i].setAttribute('aria-pressed',k===id)
    detail.textContent=bodyGuide.parts[id].action
  })
  const detail=bodyText(root,'small',bodyGuide.parts[key].action)
}
function showBodyStudy(id,side='오른쪽',equipment=false){
  const move=bodyGuide.library[id],key=move.focus
  const sections=Object.entries(bodyGuide.sections)
  const [section,ids]=sections.find(([,group])=>group.includes(id))
  const region=Object.keys(regions).find(k=>regions[k].nearby.includes(key))
  const title=bodyScenes[id][3]
  if(!flat)viewer.setStudy({...bodyPoint({key:region,side}),study:true,equipment})
  render('study',-1,'관찰 전용  /  '+section,title,'개인별 운동 추천과 별개인 동작 자료예요. 화면을 보며 따라 하거나 불편한 동작을 시험하지 마세요.','body_'+id)
  $('view-title').textContent=title
  const card=bodyText(panel,'section','','body-part')
  bodyText(card,'strong',move.caption+' · '+muscles[key].label)
  bodyText(card,'p',move.contrast)
  if(['jawOpen','arch','breath','brace'].includes(id))bodyText(card,'small','표면 변화를 단순화한 모형이에요. 뼈의 정확한 이동이나 근육이 내는 힘은 알 수 없어요.')
  if(!flat){
    bodyPreview(id,key,-1)
    bodyButtons(panel,['오른쪽','왼쪽'].map(s=>[s,s+' 기준']),side,s=>showBodyStudy(id,s,equipment),'body-side')
    if(['wristCurl','reverseCurl','curl'].includes(id)){
      bodyButtons(panel,[[false,'맨손'],[true,'덤벨을 든 예시']],equipment,e=>showBodyStudy(id,side,e),'body-gear')
      if(equipment)note('기구를 쥔 자세를 비교하는 예시예요. 손목이 불편할 때 무게를 들고 시험하지 마세요.')
    }
  }
  const group=bodyText(panel,'section','','body-study')
  bodyText(group,'strong','부위별 동작 '+Object.keys(bodyScenes).length+'종')
  bodyButtons(group,sections.map(([name,items])=>[name,name+' '+items.length]),section,name=>showBodyStudy(bodyGuide.sections[name][0],side),'body-categories')
  bodyButtons(group,ids.map(k=>[k,bodyScenes[k][3]]),id,k=>showBodyStudy(k,side),'body-list')
  button('← 내 불편한 위치 표시하기',start,'choice')
  bodyPeers(key,-1)
  bodyEvidence(panel,key,id,region)
  bodyLink(panel,'동작 출처 · '+move.label,bodyGuide.refs[move.ref])
  bodyExample(panel,id)
}
