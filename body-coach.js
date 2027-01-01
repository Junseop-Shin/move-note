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
  const connection=bodyText(card,'details','','body-more')
  bodyText(connection,'summary',muscles[r.peer].label+'와 어떤 점이 다른가요?')
  for(const k of [key,r.peer]){
    const other=bodyGuide.parts[k]
    bodyText(connection,'p',muscles[k].label+' · '+other.action)
    bodyText(connection,'small',other.route.start+' → '+other.route.end)
  }
  if(!flat&&item.modeled&&muscles[r.peer].modeled)bodyText(connection,'p','모델 아래 ‘두 근육’을 누르고 돌려 보세요. 주황은 선택한 근육, 청록은 '+muscles[r.peer].label+'이에요.')

  const group=bodyText(card,'div','','body-segments')
  if(flat||!item.modeled){
    bodyText(group,'small',flat?'그림 모드에서는 구간을 나누지 않아요.':'이 근육은 개별 3D 모델이 없어 위치 설명만 제공해요.')
    return
  }
  group.textContent='근육 모델을 여는 중…'
  prepareDetails(key).then(ok=>{
    if(!group.isConnected)return
    if(!ok){group.textContent='근육 모형을 열지 못했어요. 아래 설명으로 계속할 수 있어요.';return}
    viewer.inspect(key,[],i=>onSection(i,part.route.labels))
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
function excludedFromComparison(state,id){
  return state.rejected.has(id)||bodyHeld(state,id)||
    answers.some(a=>a.value!=='편했어요'&&bodyGuide.overlap[id]?.includes(a.id))
}
function taskMuscle(state,id){
  const context=bodyGuide.activities[pick.key][state.task]
  if(!context||!context[3].split(' ').includes(id))return
  const keys=context[2].split(' ')
  if(!keys.includes(state.key))return
  const direct=k=>{
    const part=bodyGuide.parts[k]
    return part.mobility.includes(id)||part.strength.includes(id)
  }
  return direct(state.key)?state.key:keys.find(direct)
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
    const compared=confirmed&&part.route.checks?.[index]?.[0]===id
    const extra=(confirmed?80:0)+(matchesGoal?32:0)+(compared?12:0)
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
function showHeld(blocked,state){
  if(!blocked.length)return
  const extra=blocked.filter(id=>state.checks[id]==='편했어요')
  const direct=blocked.filter(id=>!extra.includes(id))
  const names=ids=>ids.map(id=>bodyPoses[id][3]).join(', ')
  if(direct.length)note('불편하거나 확실하지 않아 제외했어요 · '+names(direct))
  if(extra.length){
    const others=Object.keys(state.checks).filter(id=>state.checks[id]!=='편했어요')
    const reason=others.length?'‘'+names(others)+'’에 대한 답변을 고려해':'앞선 동작과 겹쳐'
    bodyText(panel,'p','‘'+names(extra)+'’은 편하다고 답했어요. '+reason+' 관련된 자세도 함께 보류했어요.','body-hold-reason')
  }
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
  const refresh=()=>{
    bodyRecordReset()
    comparisonResult(active)
  }
  const change=(key,index=-1,labels=[])=>{
    Object.assign(state,{key,index,labels,pinned:true,preview:''})
    refresh()
  }
  const replay=panel.querySelector('.body-replays')
  const chooseTask=i=>{
    state.task=i
    state.preview=''
    if(!state.pinned)state.key=''
    refresh()
    panel.querySelector('h1').focus({preventScroll:true})
    alignPanel()
  }
  const tasks=bodyButtons(panel,activities.map(([v],i)=>[i,v]),task,i=>chooseTask(task===i?-1:i),'body-tasks')
  if(task>=0){
    tasks.classList.add('picked')
    const edit=bodyText(tasks,'button','상황 변경','lite task-edit')
    tasks.querySelector('[aria-pressed=true]').onclick=()=>edit.click()
    edit.onclick=()=>{
      tasks.classList.remove('picked')
      edit.remove()
      const selected=tasks.querySelector('[aria-pressed=true]')
      selected.onclick=()=>chooseTask(-1)
      selected.focus({preventScroll:true})
    }
  }else{
    const skip=bodyText(panel,'button','상황을 건너뛰고 근육으로 찾기 ↓','lite skip-task')
    skip.onclick=()=>panel.querySelector('.muscle-heading').scrollIntoView({block:'start'})
  }
  const initial=[...new Set([key,...order.slice(0,3)])]
  bodyText(panel,'h2','함께 살펴볼 근육','muscle-heading')
  const labels=keys=>keys.map(k=>[k,muscles[k].label])
  bodyButtons(panel,labels(initial),key,k=>change(k),'body-muscles')
  const more=order.filter(k=>!initial.includes(k))
  if(more.length){
    const detail=bodyText(panel,'details','','body-more')
    bodyText(detail,'summary','주변의 다른 근육 '+more.length+'개')
    bodyButtons(detail,labels(more),key,k=>change(k))
  }
  if(!state.preview)bodyDetails(key,index,panel,(i,labels)=>change(key,i,labels))
  record.targetArea=muscles[key].label+' · '+(state.labels[index]||'전체')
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
  const probe=part.route.checks?.[index]
  if(probe&&!compareIds.includes(probe[0]))compareIds.unshift(probe[0])
  if(compareIds.length)bodyChecks(state,compareIds,refresh,probe)
  if((task>=0||probe)&&compareIds.length){
    const checks=panel.querySelector('.body-checks')
    tasks.after(checks)
    if(state.preview){
      const answer=checks.querySelector('.body-answer')
      if(answer)(checks.querySelector('.body-probe')||checks.querySelector('.body-pair')).after(answer)
    }
  }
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
    const why=bodyText(panel,'p',reason,'body-why')
    const title=can?'먼저 볼 운동':'시연만 보기'
    const next=button(title+' · '+bodyPoses[first.id][3]+' →',()=>bodyLesson(first.id),'primary body-next')
    const checks=panel.querySelector('.body-checks')
    if(!state.preview&&checks){
      if(first.confirmed||probe&&state.checks[probe[0]]){
        tasks.after(next,why)
        if(first.confirmed)why.textContent=muscles[key].label+' · '+(first.role==='related'?'함께 보는 동작':'편했던 자세')+'  /  '+bodyGuide.library[first.id].contrast
      }else if(task>=0||probe)checks.after(next,why)
    }
    if(!state.preview){
      const other=candidates.find(c=>c.role==='observe'&&state.checks[c.id]==='편했어요'&&taskMuscle(state,c.id))
      if(other){
        const focus=taskMuscle(state,other.id)
        const switcher=button('편했던 '+bodyScenes[other.id][3]+' · '+muscles[focus].label+' 보기',()=>{
          change(focus)
          alignPanel()
        },'choice body-focus-switch')
        if(first.confirmed)why.after(switcher)
        else next.before(switcher)
      }
    }
    if(candidates.length>1)bodyButtons(panel,candidates.slice(1,3).map(c=>[c.id,(c.role==='observe'?'관찰 · ':'')+bodyPoses[c.id][3]]),null,bodyLesson,'body-alternatives')
  }else note('관련 동작이 불편했거나 확실하지 않아 시연을 건너뛰어요. 메모를 남겨 상담할 때 활용해 보세요.')
  if(!first&&state.rejected.size)button('제외한 운동 답변 다시 고르기',()=>{state.rejected.clear();refresh()},'choice')
  showHeld(blocked,state)
  const held=panel.querySelector('.body-hold-reason')
  if(held&&!state.preview&&first)panel.querySelector('.body-next').after(held)
  bodyText(panel,'h2','앞서 확인한 동작')
  panel.append(replay)
  bodyEvidence(panel,key)
  bodySources(key,reading)
}
function bodyExample(parent,id){
  const move=bodyGuide.library[id]
  if(move.example)bodyLink(parent,'참고 영상 · '+move.exampleKind,move.example)
  bodyText(parent,'small',(move.example?'참고 영상의 자세 · ':'기존 자료에서 비교한 점 · ')+move.note,'body-source-note')
}
function bodySaveChecks(state){
  const stored=Object.entries(state.checks)
  for(const [i,a] of answers.entries()){
    const field=i?'second':'first',label=clips[a.id].label
    const checked=stored.find(([id])=>bodyScenes[id][3]===label)
    const mismatch=checked&&!a.value.startsWith(checked[1])
    record[field]=label+' · '+a.value+(mismatch?' (처음 답변, 추가 응답과 다름)':'')
  }
  if(stored.length)record.conditions=stored.map(([id,value])=>bodyScenes[id][3]+' · '+value).join(' / ')
  else delete record.conditions
}
function bodyChecks(state,ids,refresh,probe){
  const box=bodyText(panel,'section','','body-checks')
  bodyText(box,'strong','평소 편했던 자세를 더 골라 볼까요?')
  bodyText(box,'p','시연을 눌러 차이를 보고 기억나는 대로 답하세요. 지금 따라 할 필요는 없어요.')
  const selected=state.preview
  const preview=id=>{
    state.preview=id
    refresh()
    alignPanel()
  }
  if(!flat&&!selected){
    const available=ids.filter(id=>!excludedFromComparison(state,id))
    if(available.length>=2)compareExercises(box,available,{preview,state})
  }
  const pair=bodyButtons(box,ids.map(id=>[id,bodyScenes[id][3]+(state.checks[id]?' · '+state.checks[id]:'')]),selected,preview,'body-pair')
  if(probe&&(!selected||selected===probe[0])){
    const [id,question]=probe
    const held=excludedFromComparison(state,id)
    const prompt=bodyText(box,'div','','body-probe')
    pair.before(prompt)
    bodyText(prompt,'strong',state.labels[state.index]+' · '+bodyScenes[id][3])
    if(held)bodyText(prompt,'p','이 방향은 앞선 답변에 따라 제외했어요. 다시 시험하지 마세요.')
    else{
      bodyText(prompt,'p',question)
      if(!selected){
        const b=bodyText(prompt,'button',state.checks[id]?'내 답 변경 · '+state.checks[id]:'3D로 보고 답하기','choice')
        b.onclick=()=>preview(id)
      }else bodyText(prompt,'small','지금 따라 하지 말고 기억나는 대로 답하세요.')
    }
    const duplicate=pair.children[ids.indexOf(id)]
    duplicate.hidden=true
    if(ids.length===1)pair.hidden=true
  }
  if(selected){
    const move=bodyGuide.library[selected]
    if(!flat){
      viewer.show('body_'+selected,false)
      $('view-title').textContent='비교 · '+bodyScenes[selected][3]
      $('quick-stop').hidden=false
      const part=bodyGuide.parts[state.key]
      const linked=[...part.mobility,...part.strength,...part.observe].includes(selected)
      const focus=taskMuscle(state,selected)||(linked?state.key:move.focus)
      bodyPreview(selected,focus,focus===state.key?state.index:-1,box)
      if(focus!==state.key)bodyText(box,'small','시연 근육 · '+muscles[focus].label+'　선택 유지 · '+muscles[state.key].label,'body-preview-focus')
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
        state.preview=selected===probe?.[0]?'':next||''
        refresh()
        alignPanel()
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
    if(!selected&&!probe&&entries.every(([k])=>ids.includes(k)))box.classList.add('has-answers')
    bodyText(box,'small','답변 수정 · ×로 지울 수 있어요.','chip-help')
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
  const shared=move?.studies.find(k=>part.studies.includes(k))
  if(move){
    bodyText(box,'p',shared?'아래 첫 연구는 근육과 동작 양쪽에 참고했어요. 선택한 구간의 운동 효과까지 판단할 수는 없어요.':'근육의 역할과 시연 동작은 서로 다른 연구를 참고했어요. 두 자료를 합쳐 개인에게 맞는 운동인지 판단할 수는 없어요.')
    if(part.scope?.[id])bodyText(box,'small',part.scope[id])
    bodyLink(box,'자세를 확인한 교육 자료',bodyGuide.refs[move.ref])
  }
  const reference=shared||part.primary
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
const alternatingMoves=new Set(['neckTurn','neckTilt','rotateLoad','sideBend','trunkTurn','wristSide'])
function bodyStepsAt(id){
  return alternatingMoves.has(id)?[[0,'시작'],[.25,'한쪽'],[.75,'반대쪽']]:[[0,'시작'],[.25,'중간'],[.5,'끝 자세']]
}
function compareExercises(parent,ids,{reason,preview,state}={}){
  const button=bodyText(parent,'button','두 동작 차이 보기','compare-moves')
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>{
    const frames=viewer.compareScenes(ids.map(id=>{
      const end=alternatingMoves.has(id) ? .25 : .5
      return [id,[0,end/2,end]]
    }))
    if(!frames){
      $('status').textContent='시연을 준비하고 있어요. 잠시 후 다시 눌러 주세요.'
      return
    }
    const box=document.createElement('dialog')
    box.className='pose-dialog compare-dialog'
    box.setAttribute('aria-labelledby','compare-title')
    const heading=bodyText(box,'div','','pose-top')
    bodyText(heading,'strong','두 동작 비교').id='compare-title'
    const close=bodyText(heading,'button','닫기')
    close.onclick=()=>box.close()
    bodyText(box,'p',(reason?reason+' ':'자세 차이를 보여 주는 시연이에요. ')+'지금 따라 하지 마세요.')
    const options=bodyText(box,'div','','compare-options')
    const grid=bodyText(box,'div','','pose-grid')
    const selected=[0,1]
    let phase=2
    const stage=bodyButtons(options,[[0,'시작'],[1,'중간'],[2,'비교 자세']],phase,i=>{
      phase=i
      for(const [n,b] of [...stage.children].entries())b.setAttribute('aria-pressed',n===phase)
      draw()
    },'compare-phase')
    function draw(){
      grid.replaceChildren()
      for(const [side,index] of selected.entries()){
        const pane=bodyText(grid,'div','','pose-pane')
        const id=ids[index]
        const title=bodyScenes[id][3]
        if(ids.length>2){
          const tabs=bodyButtons(pane,ids.map((k,i)=>[i,bodyScenes[k][3]]),index,i=>{
            if(selected[1-side]===i)selected[1-side]=index
            selected[side]=i
            draw()
            grid.children[side].querySelector('[aria-pressed=true]').focus({preventScroll:true})
          },'pose-tabs')
          tabs.setAttribute('role','group')
          tabs.setAttribute('aria-label',(side?'두':'첫')+' 번째 동작')
        }
        const header=bodyText(pane,'div','','compare-heading')
        const caption=bodyText(header,'div','')
        bodyText(caption,'strong',title)
        const focus=state&&taskMuscle(state,id)
        if(focus)bodyText(caption,'small',muscles[focus].label)
        if(preview&&bodyPoses[id]){
          const next=bodyText(header,'button','이 자세로 답하기 ›','compare-answer')
          next.setAttribute('aria-label',title+' · 이 자세로 답하기')
          next.onclick=()=>{
            box.close()
            preview(id)
            panel.querySelector('.body-answer button')?.focus({preventScroll:true})
          }
        }
        pane.append(frames[index][phase])
        bodyText(pane,'p',bodyGuide.library[id].contrast)
      }
    }
    draw()
    const tools=bodyText(box,'div','','pose-bottom')
    const toggle=bodyText(tools,'button','안내선')
    const guides=on=>{
      grid.classList.toggle('plain',!on)
      toggle.setAttribute('aria-pressed',on)
    }
    guides($('guides').getAttribute('aria-pressed')==='true')
    toggle.onclick=()=>guides(grid.classList.contains('plain'))
    const stop=$('quick-stop').hidden?$('halt'):$('quick-stop')
    bodyText(tools,'button','중단','danger').onclick=()=>{box.close();stop.click()}
    bodyText(tools,'button','돌아가기','primary').onclick=()=>box.close()
    box.onclose=()=>box.remove()
    document.body.append(box)
    box.showModal()
  }
}
function bodyPreview(id,key,index,parent=panel){
  if(flat)return
  viewer.guide()
  const segment=bodyText(parent,'div','','body-scrub')
  if(key&&muscles[key].modeled)prepareDetails(key).then(ok=>{
    if(ok&&segment.isConnected)viewer.guide(key,index)
  })
  const steps=bodyStepsAt(id)
  const controls=bodyButtons(segment,steps,null,t=>{
    viewer.seek(t)
    steps.forEach(([i],n)=>controls.children[n].setAttribute('aria-pressed',i===t))
  })
  poseComparison(controls,steps.map(s=>s[1]),steps.map(s=>s[0]),2)
  bodyText(segment,'small',['neckIso','wristHold','brace'].includes(id)?'주황 화살표는 힘의 방향을 뜻해요. 힘의 크기는 표시하지 않아요.':'청록선은 현재 자세, 흰 점선은 시작 자세와 기준선이에요. 주황 점선은 모델의 이동 경로, 화살표는 움직인 방향이에요.')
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
  const checked=(state.seen.has(id)||choice.confirmed)&&!watch
  const sample=choice.role==='related'
  const title=bodyScenes[id][3]
  for(const field of ['exercise','care','did','reference','after','lessons'])delete record[field]
  render('guided',2,record.area+'  /  '+(watch?'관찰용':bodyKinds[move.kind]),title,'','body_'+id)
  $('view-title').textContent=title
  const context=bodyGuide.activities[pick.key][task]
  const focus=sample?(taskMuscle(state,id)||move.focus):key
  const card=bodyText(panel,'div','','body-part')
  bodyText(card,'strong',area+(sample?'  /  함께 보는 움직임':''))
  if(sample)bodyText(card,'p',context[1]+' 확대 위치는 '+muscles[focus].label+'이에요.')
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
  if(choice.confirmed){
    const matched=part.route.checks?.[index]?.[0]===id
    bodyText(card,'p',(matched?state.labels[index]+'에서 비교한 자세예요. ':'')+'추가 비교에서 편했다고 답했어요.','body-why')
  }
  bodyText(card,'p',move.contrast)
  if(!sample)bodyText(card,'small',part.length)
  if(!sample&&index>=0)bodyText(card,'small','확대 그림은 선택한 구간의 위치예요. 그 부분에만 힘이 든다는 뜻은 아니에요.')
  if(part.scope?.[id])bodyText(card,'small',part.scope[id])
  else if(part.review?.id===id)bodyText(card,'small',part.review.limit)
  bodyPreview(id,focus,sample?-1:index)
  bodyPeers(focus,sample?-1:index)
  if(!sample&&!watch)peerLesson(state,id)
  const scrub=panel.querySelector('.body-scrub')
  if(scrub)card.before(scrub)
  if(watch){
    note('움직이는 방향만 살펴보세요. 지금 따라 하거나 통증이 생기는지 시험하지 마세요.')
    record.lessons=title+' · 관찰만'
  }else if(!checked){
    const question=bodyText(panel,'div','','comfort-question')
    card.before(question)
    bodyText(question,'h2','평소 이 동작은 편했나요?')
    bodyText(question,'p','지금 따라 하지 말고 기억을 바탕으로 답해 주세요.')
    question.append(button('편했어요 · 운동 설명 보기',()=>{state.seen.add(id);bodyLesson(id)},'primary body-confirm'))
    bodyButtons(question,[[0,'불편했어요'],[1,'잘 모르겠어요']],null,()=>{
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
    bodyText(how,'p','추가 무게나 강한 압박 없이 평소 편한 범위에서만 움직이세요. 불편하거나 저리면 즉시 멈추세요.','body-stop-note')
    card.before(how)
    const extra=Object.keys(state.checks).find(k=>state.checks[k].includes('불편'))
    const uncomfortable=answers.find(a=>a.phase!==undefined)
    const target=uncomfortable||answers[active]||answers[0]
    const activity=record.activity||(!uncomfortable&&extra?bodyScenes[extra][3]:'')
    const before=beforeExercise(activity||clips[target.id].label)
    button('해 봤어요 · 전후 비교',()=>{
      record.did='해 봤어요'
      const back=()=>bodyLesson(id)
      if(activity)compareDaily(activity,back,before.score)
      else recheck(target,back,before.score)
    },'primary body-recheck')
    const memo=button('시연만 봤어요 · 메모하기',()=>{record.did='시연만 봤어요';summary()},'choice')
    how.after(before.box,panel.querySelector('.body-recheck'),memo)
    button('편안함 답변 수정',()=>{
      state.seen.delete(id)
      delete state.checks[id]
      bodySaveChecks(state)
      bodyLesson(id)
    },'lite')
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
  showHeld(blocked,state)
  if(state.rejected.size)button('제외한 운동 답변 다시 고르기',()=>{state.rejected.clear();comparisonResult(active)},'lite')
  note('시연은 관절의 방향을 단순화했어요. 지지대나 기구, 자세는 원자료와 다를 수 있어요.')
  bodyLink(panel,'교육 자료 · '+move.label,bodyGuide.refs[move.ref])
  bodyEvidence(panel,focus||key,id)
  bodyExample(panel,id)
  bodySources(key,reading)
  if(!checked||watch)button('여기까지 메모하기',summary,'lite')
  button('← 근육과 상황 다시 고르기',()=>{bodyRecordReset();comparisonResult(active)},'lite')
}

function peerLesson(state,id){
  const {key}=state
  const part=bodyGuide.parts[key],peer=part.route.peer
  if(!regions[pick.key].nearby.includes(peer))return
  const other=bodyGuide.parts[peer]
  const next={...state,key:peer,index:-1,labels:[],pinned:true,preview:'',goal:''}
  const options=bodyPlan(next).candidates.filter(c=>c.id!==id&&c.role==='direct')
  const candidate=options.find(c=>!part.mobility.includes(c.id)&&!part.strength.includes(c.id))||options[0]
  const [source,alternate,reason]=part.comparison||[]
  const contrast=source===id&&!excludedFromComparison(state,alternate)?alternate:candidate?.id
  if(contrast){
    const compare=bodyText(panel,'div','','compare-peer')
    const detail=contrast===alternate?reason:bodyGuide.library[contrast].contrast
    bodyText(compare,'strong',bodyScenes[id][3]+' / '+bodyScenes[contrast][3])
    bodyText(compare,'p',detail)
    if(!flat)compareExercises(compare,[id,contrast],{reason:detail})
  }
  if(!candidate)return
  const card=bodyText(panel,'div','','body-link')
  bodyText(card,'strong',muscles[peer].label+'도 궁금한가요?')
  bodyText(card,'p',other.action+' · 편안함은 이 동작에 대한 답변으로 확인해요.')
  const b=bodyText(card,'button','다른 근육으로 보기 · '+bodyPoses[candidate.id][3],'choice')
  b.onclick=()=>{
    Object.assign(state,next)
    record.targetArea=muscles[peer].label+' · 전체'
    bodyLesson(candidate.id)
    alignPanel()
  }
}
function bodyPeers(key,index){
  const peer=bodyGuide.parts[key].route.peer
  if(flat||!muscles[key].modeled||!muscles[peer].modeled)return
  const root=bodyText(panel,'div','','body-peers')
  bodyText(root,'small','아래 확대 그림에서 위치 비교')
  const controls=bodyButtons(root,[key,peer].map(id=>[id,muscles[id].label]),key,async id=>{
    if(!await prepareDetails(id)||!root.isConnected)return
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
