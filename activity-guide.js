'use strict'

function patternOptions(options,selected,update){
  const list=bodyText(panel,'div','','case-options')
  list.setAttribute('role','group')
  list.setAttribute('aria-label','기억나는 상황 모두 선택')
  const sync=()=>{
    for(const b of list.children)b.setAttribute('aria-pressed',selected.has(b.dataset.id))
    update()
  }
  for(const [id,[name]] of Object.entries(options)){
    const b=bodyText(list,'button',name)
    b.dataset.id=id
    b.setAttribute('aria-pressed',selected.has(id))
    b.onclick=()=>{
      if(selected.has(id))selected.delete(id)
      else{
        if(id==='other')selected.clear()
        selected.delete('other')
        selected.add(id)
      }
      sync()
    }
  }
}

function pickHipSide(side){
  render('location',0,'고관절 앞 · 사타구니','어느 쪽이 찝히나요?','배와 허벅지가 접히는 선 안쪽 깊은 곳을 말해요. 양쪽이면 한쪽씩 표시해 주세요.')
  const row=bodyButtons(panel,[['오른쪽','오른쪽 고관절'],['왼쪽','왼쪽 고관절']],side,side=>{
    viewer.select(bodyPoint({key:'hip',zone:'crease',side}))
    patternSafety('hip')
  },'case-side')
  row.setAttribute('aria-label','고관절 방향 확인')
  button('치골 중앙 · 위치가 모호해요',()=>viewer.select(bodyPoint({key:'groin',side:'가운데'})))
  button('허벅지 안쪽에 더 가까워요',()=>viewer.select(bodyPoint({key:'groin',side:side||'가운데'})))
  button('← 전신에서 다시 표시',start,'lite')
}

function patternSafety(region){
  screenSafety(()=>movementHistory(region,false),false,()=>movementHistory(region,true),region)
}

function movementHistory(region,consult){
  const back=region==='back'
  const area=back?areaLabel():pick.side+' 고관절 앞 · 사타구니 안쪽'
  const options=back?{
    thigh:['숙일 때 뒷벅지 당김','hinge'],
    load:['덤벨·바벨을 들 때','hinge'],
    knee:['무릎을 펴면 더 당김','hingeSoft'],
    arch:['허리를 세울 때 불편','hinge'],
    pinch:['사타구니도 찝힘','hipIn'],
    other:['구분하기 어려움','hinge']
  }:{
    seated:['앉거나 깊이 접을 때','hipMarch'],
    inward:['허벅지를 안으로 돌릴 때','hipIn'],
    outward:['허벅지를 밖으로 돌릴 때','hipOut'],
    lifting:['무릎을 들어 올릴 때','hipMarch'],
    catching:['아프게 걸리거나 잠김','hipMarch'],
    other:['구분하기 어려움','hipIn']
  }
  const selected=new Set()
  const held=new Set()
  const titles=()=>[...selected].map(k=>options[k][0]).join(' · ')
  const label=()=>back?'힙힌지 · '+titles():'고관절 앞 찝힘 · '+titles()
  const explainOnly=()=>consult||selected.has('other')||selected.has('catching')||selected.has('pinch')
  const observations=back?['hinge','hingeSoft']:['hipMarch','hipIn','hipOut']
  const info={
    hinge:['힙힌지','골반과 몸통이 함께 기울어요','엉덩이가 뒤로 가면서 허벅지와 몸통 사이가 좁아져요. 허리 아치를 억지로 키우는 것이 목표는 아니에요.','semitendinosus'],
    hingeSoft:['무릎 더 굽힘','무릎 각도만 바꿔 비교해요','햄스트링 대부분은 골반에서 시작해 무릎을 건너요. 같은 만큼 숙여도 무릎을 조금 더 굽히면 뒷벅지가 덜 팽팽할 수 있어요.','semitendinosus'],
    hipMarch:['무릎 들기','고관절이 접히는 방향','무릎이 올라오며 몸통과 허벅지 사이가 좁아져요. 앞쪽을 지나는 장요근도 움직여요. 깊게 접어 찝힘을 확인하지 마세요.','psoas_major'],
    hipIn:['안쪽 돌림','무릎이 제자리에 있고 발은 바깥으로','앉아서 허벅지뼈가 안으로 돌면 굽힌 무릎 아래의 발은 바깥으로 움직여요. 발끝만 돌리는 것과 구별해요.'],
    hipOut:['바깥 돌림','무릎이 제자리에 있고 발은 안쪽으로','앉아서 허벅지뼈가 바깥으로 돌면 발은 반대쪽 발에 가까워져요. 골반과 무릎이 같이 돌아가지 않는 모습을 보세요.']
  }
  let last
  function select(){
    render('compare',1,area,back?'숙일 때 어디가 먼저 불편했나요?':'어떤 상황에서 안쪽이 찝혔나요?','기억나는 상황을 모두 고르세요. 새로 움직여 보지 않아도 돼요.')
    patternOptions(options,selected,()=>{next.disabled=!selected.size;held.clear()})
    const next=button('움직임과 연결된 부위 보기',()=>observe(options[selected.values().next().value][1]),'primary')
    next.disabled=!selected.size
    if(consult)note('반복되는 불편은 진료를 먼저 받으세요. 여기서는 자세를 관찰하고 상담할 내용을 정리해요.')
    if(!back)note('앞쪽 깊은 찝힘과 허벅지 안쪽 근육이 당기는 느낌을 구분해요. 치골 중앙이나 위치가 모호하면 운동을 건너뛰세요.')
    button('← 위치 다시 확인',()=>choose(pick),'lite')
  }
  function save(){
    answers=[]
    record={area,activity:label(),conditions:consult?'반복되는 불편 · 진료 먼저':undefined,note:record.note}
    if(held.size)record.conditions=[record.conditions,...[...held].map(id=>bodyScenes[id][3]+' · 불편하거나 확실하지 않음')].filter(Boolean).join('\n')
    summary({coach:explainOnly()})
    button('← 상황 수정',select,'lite')
  }
  function observe(id){
    last=id
    const [name,title,description,focus]=info[id]
    const ids=back&&selected.has('pinch')?[...observations,'hipIn','hipOut']:observations
    const sample=pick.side==='가운데'&&!id.startsWith('hinge')?'왼쪽을 예로 보여 드려요. ':''
    render('guided',1,area,title,sample+'관찰용 시연이에요. 찝히거나 당기는 끝까지 따라 하지 마세요.','body_'+id)
    bodyButtons(panel,ids.map(k=>[k,info[k][0]]),id,observe,'case-tabs')
    const body=bodyText(panel,'div','','case-focus')
    bodyText(body,'strong',name+' · '+(back&&id.startsWith('hinge')?'허리와 뒷벅지':'골반과 허벅지뼈'))
    bodyText(body,'p',description)
    if(back&&selected.has('load'))bodyText(body,'p','중량을 들고 숙인 자세를 유지하면 뒷벅지와 엉덩이도 힘을 내요. 이때의 뻐근함만으로 근육이 짧다고 판단할 수 없어요. 무게를 들고 시험하지 마세요.')
    if(explainOnly()){
      note(selected.has('pinch')?'접을 때 앞쪽도 찝히면 뒷벅지를 늘리려고 더 깊이 숙이지 마세요. 허리와 고관절을 함께 평가받으세요.':'반복·걸림이 있거나 위치와 상황이 모호하면 진료를 먼저 받으세요. 방향을 강제로 늘리거나 눌러 풀지 마세요.')
      button('상담할 상황 메모하기',save,'primary')
      if(consult&&!selected.has('other')&&!selected.has('catching')&&!selected.has('pinch')){
        const example=back?'bridge':'abduct'
        button('진료 때 물어볼 보강 동작 · '+bodyScenes[example][3],()=>{
          const reference=bodyGuide.library[example]
          render('guided',1,area,bodyScenes[example][3],'반복되는 증상은 진료가 먼저예요. 시연만 보고 따라 하지 마세요.','body_'+example)
          const box=bodyText(panel,'div','','case-focus')
          bodyText(box,'strong',muscles[reference.focus].label+' · '+reference.contrast)
          bodyText(box,'p',back?'허리를 과하게 젖히지 않고 엉덩이를 들 때 어떤 범위까지 가능한지 물어보세요.':'깊이 접거나 비트는 대신 옆으로 벌리는 예예요. 내 경우에도 가능한지, 옆으로 눕는 자세와 범위에 제한이 있는지 물어보세요.')
          button('← 방향 비교로 돌아가기',()=>observe(id),'choice')
          button('상담할 상황 메모하기',save,'primary')
          bodyPreview(example,reference.focus,-1)
        },'choice case-reference')
      }
    }else{
      const choices=back?['hamStretch','bridge']:['abduct']
      const allowed=choices.filter(k=>!held.has(k))
      if(allowed.length){
        const order=back&&!selected.has('thigh')&&!selected.has('knee')?allowed.reverse():allowed
        for(const k of order)button(exerciseDetails[k][0],()=>exercise(k,false),'choice case-exercise')
      }else note('편했던 자세를 확인할 수 없어 운동을 보류했어요. 불편이 이어지면 진료를 받으세요.')
      button('상황만 메모하기',save,'lite')
    }
    bodyPreview(id,focus,-1)
    if(back){
      bodyText(panel,'h2','허리 곡선만으로 원인을 정할 수 있나요?')
      note('허리와 고관절은 함께 움직여요. 허리 곡선, 뒷벅지 당김, 고관절 가동 범위 사이에서 무엇이 먼저였는지는 이 답변으로 알 수 없어요. 과거 평가와 지금 증상을 함께 확인하세요.')
      bodyLink(panel,'요통과 고관절 움직임 · 관찰 연구 검토','https://pubmed.ncbi.nlm.nih.gov/38807086/')
      bodyLink(panel,'고관절 운동과 요통 · 근거의 한계','https://pubmed.ncbi.nlm.nih.gov/37037144/')
    }
    if(!back||selected.has('pinch')){
      bodyText(panel,'h2','깊은 곳이 찝히는 이유가 뭘까요?')
      note('넓적다리뼈의 둥근 머리와 골반의 오목한 부분이 만나는 곳이에요. 관절 주변의 연골과 힘줄, 안쪽 근육에서 불편을 느낄 수 있어요. 찝힘만으로 고관절 충돌 증후군을 판단할 수 없어요.')
      note('낮은 의자나 깊은 스쿼트에서 찝히면 그 깊이를 피하세요. 안팎 회전으로 반복해서 풀거나 무릎을 가슴으로 당기지 마세요.')
      bodyLink(panel,'고관절 구조와 증상 · AAOS','https://orthoinfo.aaos.org/en/diseases--conditions/femoroacetabular-impingement/')
      bodyLink(panel,'고관절 충돌 증후군 진단 기준 · 워릭 합의문','https://bjsm.bmj.com/content/50/19/1169/')
      bodyLink(panel,'깊게 접는 자세를 조절하는 방법 · NHS','https://www.mskdorset.nhs.uk/hip-pain/hip-pain-hip-impingement/')
    }
    button('← 상황 수정',select,'lite')
  }
  const exerciseDetails={
    hamStretch:['스트레칭 · 누워서 뒷벅지 늘리기','몸통을 더 숙이지 않고 무릎 각도로 뒷벅지 길이를 바꾸는 예예요.','누워서 허벅지 뒤를 받치고 무릎을 천천히 폈다가 돌아와요. 뒷벅지가 가볍게 당기는 범위만 봐요. 허리를 누르거나 무릎을 억지로 펴지 마세요.'],
    bridge:['보강 · 두 발로 골반 들기','큰볼기근과 뒷벅지가 고관절을 펴는 역할을 봐요. 허리를 많이 젖히는 동작과 구별해요.','누워 무릎을 굽히고 발을 바닥에 둬요. 엉덩이에 힘을 주고 골반을 조금 들었다가 천천히 내려요. 허리가 꺾이기 전까지만 움직여요.'],
    abduct:['보강 · 옆으로 누워 다리 벌리기','고관절을 깊게 접거나 돌리지 않고 골반 옆 중간볼기근이 다리를 벌리는 방향을 봐요. 관절의 찝힘을 직접 해소하는 효과는 확인할 수 없어요.','옆으로 누워 위쪽 다리를 곧게 뻗고 조금 들었다가 천천히 내려요. 골반이 뒤로 넘어가거나 발끝이 위로 돌아가지 않는 범위만 봐요.']
  }
  function exercise(id,confirmed){
    if(explainOnly()||held.has(id))return observe(last)
    const [title,why,steps]=exerciseDetails[id]
    const focus=bodyGuide.library[id].focus
    render('guided',2,area,title,why,'body_'+id)
    const card=bodyText(panel,'div','','case-focus')
    if(!confirmed){
      bodyText(card,'strong','이 자세는 평소에 편했나요?')
      bodyText(card,'p','기억으로만 답하세요. 사타구니가 찝히거나 허리·다리에 통증이나 찌릿함이 있었다면 건너뛰세요.')
      button('편했어요 · 운동 설명 보기',()=>exercise(id,true),'primary case-confirm')
      button('불편했어요 / 잘 모르겠어요',()=>{held.add(id);observe(last)},'choice')
    }else{
      bodyText(card,'strong',muscles[focus].label+' · '+bodyGuide.library[id].contrast)
      bodyText(card,'p',steps)
      note('추가 무게 없이 편한 범위만 살펴보세요. 찝힘·통증·저림이 생기면 즉시 멈추세요. 무게를 들어 변화를 확인하지 마세요.')
      const before=beforeExercise(label())
      const log=done=>{
        record={area,activity:label(),exercise:title,targetArea:muscles[focus].label,did:done?'해 봤어요':'시연만 봤어요',note:record.note}
        if(done)compareDaily(label(),()=>exercise(id,true),before.score)
        else summary()
      }
      button('해 봤어요 · 전후 비교',()=>log(true),'primary body-recheck')
      button('시연만 봤어요 · 메모하기',()=>log(false),'choice')
    }
    button('← 움직임 비교로 돌아가기',()=>observe(last),'lite')
    bodyPreview(id,focus,-1)
  }
  select()
}
