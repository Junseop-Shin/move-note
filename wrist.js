'use strict'
let wristPack,armPack,wristModel,wristScene
function prepareArmPack(){
  return armPack??=loadAsset('wrist-chain-1.js','low').catch(()=>{armPack=null;return null})
}
function prepareWristPack(){
  return wristPack??=loadAsset('wrist-1.js','low').catch(()=>{wristPack=null;return null})
}
function leaveWrist(){
  wristScene=null
  wristModel?.show(null)
}
function wristRoute(face,edge,results,task,variant,chosen,segment=-1){
  const {directions,muscles,contexts}=wristGuide
  const ids=Object.keys(directions)
  const painful=ids.filter(id=>results[id]===1)
  const focus=painful.length?painful:ids.filter(id=>results[id]===0)
  const refs=id=>focus.filter(k=>directions[k].groups.includes(id))
  const sideGroups=edge===0?directions.ulnar.groups:edge===2?directions.radial.groups:[]
  const score=id=>refs(id).length*4+Number(muscles[id].face===face)*2+Number(sideGroups.includes(id))
  const keys=Object.keys(muscles).sort((a,b)=>score(b)-score(a))
  const primary=focus.length?keys[0]:null
  const context=contexts[task],path=context?.paths[variant]
  const blocked=painful.length===ids.length
  const checks=context?.checks||[]
  const conflict=!!path&&checks.length>0&&(variant===0?
    checks.some(id=>results[id]===1):checks.every(id=>results[id]===0))
  const allowed=blocked||conflict||!path?[]:path.order.slice()
  const flex=allowed.indexOf('flex'),extend=allowed.indexOf('extend')
  if(flex>=0&&extend===flex+1&&muscles[primary]?.face==='palm')allowed.splice(flex,2,'extend','flex')
  const goal=Object.keys(wristGuide.connections).find(id=>directions[id].groups.includes(chosen))
  const preferred=wristGuide.connections[goal]?.movement
  if(allowed.includes(preferred)){
    allowed.splice(allowed.indexOf(preferred),1)
    allowed.unshift(preferred)
  }
  const check=wristGuide.observation.checks[chosen]?.[segment]
  const probe=check&&allowed.includes(check[0])&&!results[check[0]]?check:null
  if(probe&&probe[0]!==preferred){
    allowed.splice(allowed.indexOf(probe[0]),1)
    allowed.splice(allowed[0]===preferred?1:0,0,probe[0])
  }
  const choices=allowed.filter(id=>results[id]===0)
  const pending=allowed.filter(id=>results[id]===undefined)
  if(task==='stiff'&&variant===0&&choices.includes('flex')&&choices.includes('extend')&&
    Object.values(results).every(v=>v===0))choices.push('hold')
  const target=allowed.find(id=>results[id]===0||results[id]===undefined)
  return {keys,primary,refs,choices,pending,target,blocked,conflict,checks,context,path,goal,preferred,probe}
}
function openWrist(follow,previewDesk){
  const {directions,muscles:paths,care,tasks,sources,observation}=wristGuide
  const faces={back:'손등',palm:'손바닥'}
  const edges=['새끼손가락 쪽','가운데','엄지 쪽']
  const bands=['아래팔 쪽','손목 중앙선','손과 만나는 쪽']
  const armBands=['팔꿈치 가까이','아래팔 중간','손목 가까이']
  const feelings=['편했어요','불편했어요','모르겠어요']
  const opposite={extend:'flex',flex:'extend',radial:'ulnar',ulnar:'radial',up:'down',down:'up'}
  let face='back',spot,relief,task,selected,interest,side=pick.side,unavailable=flat
  let edge,band=1,results={},variant,route,viewedPair,chosen,segmentIndex=-1,byTask=false
  const segments=['전체','시작 쪽','중간','끝 쪽']
  const targetText=()=>chosen?[paths[chosen].name,segments[segmentIndex+1]].join(' · '):''
  const offset=pt=>pt.x<-.010?0:pt.x>.010?2:1
  const position=()=>[side+' 손목',faces[face],edges[edge],bands[band]].filter(Boolean).join(' · ')
  const locationText=()=>spot?position():side+' 손목 · '+faces[face]
  const thumbLeft=(view=face)=>(side==='오른쪽')===(view==='back')
  const markerCaption=()=>relief&&relief.face!==face?'빨강은 불편한 곳 · 빈 주황 원은 반대편에 표시한 곳':'빨강은 불편한 곳 · 주황은 편해졌던 곳'
  const armText=pt=>pt.upper?'위팔 앞쪽 · 어깨와 팔꿈치 사이':[pt.face==='palm'?'아래팔 안쪽':'아래팔 뒤쪽',armBands[pt.y<-.19?0:pt.y<-.116?1:2],edges[offset(pt)]].join(' · ')
  const initial=()=>face==='back'?'extend':'flex'
  const tilt=()=>edge===2?'radial':edge===0?'ulnar':null
  const entries=()=>Object.keys(results).filter(k=>directions[k])
  const hands={spread:'손가락 벌리기',curl:'손가락 가볍게 굽히기'}
  const motionName=id=>hands[id]||directions[id].name
  const updateRoute=()=>{route=wristRoute(face,edge,results,task,variant,chosen,segmentIndex)}
  const answered=value=>entries().filter(id=>results[id]===value)
  const heading=(title,description,step)=>{
    render('wrist',step,locationText(),title,description)
    record={area:locationText(),note:record.note}
    $('sources').hidden=false
    $('wrist-return').hidden=true
    $('wrist-stop').hidden=step!==1&&step!==2
    $('wrist-stop').onclick=()=>end(true)
    $('halt').hidden=true
    $('wrist-view').dataset.step=step
    $('wrist-missing').hidden=!unavailable
  }
  function cite(...keys){
    for(const key of new Set(keys)){
      const [name,url]=sources[key]
      const a=document.createElement('a')
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name+' ↗'
      $('source-list').append(a)
    }
    const p=document.createElement('p')
    p.textContent='시연은 동작 방향을 단순화한 예시예요. 위치와 답변을 조합하는 방식은 임상 검증을 거치지 않았어요.'
    $('source-list').append(p)
  }
  function text(tag,value,style='',parent=panel){
    const n=document.createElement(tag)
    n.className=style;n.textContent=value;parent.append(n)
    return n
  }
  function group(labels,active,choose,style='w-options'){
    const box=text('div','',style)
    for(const [key,label] of Object.entries(labels)){
      const b=text('button',label,'',box)
      b.setAttribute('aria-pressed',key===String(active))
      b.onclick=()=>choose(key)
    }
    return box
  }
  function show(label,caption,details={}){
    if(details.stretch)details.cutaway=details.stretch
    if(details.pair?.family==='braced_wrist'){
      details.resistance=details.practice||details.resistance==='extension'?'extension':'combined'
      if(details.resistance==='extension'){
        const {id,family,side,phase,range}=details.pair
        details.pair={id,family,side,phase,range,directions:['extend'],centered:true}
      }
    }
    if(chosen&&!details.history&&(details.cutaway||details.direction||details.body||details.demo)){
      details.chosen=chosen
      details.part=segmentIndex
    }
    $('wrist-view').toggleAttribute('data-cutaway',!!(details.cutaway||details.anatomy)&&!unavailable)
    if(details.anatomy)$('wrist-layer').textContent='근육 위치 · '+details.anatomy.map(k=>muscles[k].label).join(' · ')
    if(details.cutaway){
      const role=details.direction&&['up','down'].includes(details.direction)&&details.cutaway!==details.direction?'반대 회전에 참여':details.checking?'선택한 위치':details.stretch?'늘어나는 쪽':details.direction==='curl'?'손목 지지에 참여':'동작에 참여'
      const ids=directions[details.cutaway].groups
      const focus=details.history?null:details.resistance==='combined'?'ecu':ids.includes(chosen)?chosen:route?.keys.find(k=>ids.includes(k)&&route.refs(k).length)
      if(focus&&(ids.length>1||chosen===focus))details.focus=focus
      const named=chosen&&focus===chosen?targetText():details.resistance==='combined'?paths.ecu.name:details.focus?paths[focus].name+' 외 '+(ids.length-1)+'개':ids.map(k=>paths[k].name).join(' · ')
      $('wrist-layer').textContent=role+' · '+named
    }
    $('wrist-view').toggleAttribute('data-target',!!details.focus&&details.focus===chosen&&segmentIndex>=0)
    $('wrist-view').toggleAttribute('data-muscle',!!details.muscle&&details.segment===-1&&!unavailable)
    $('wrist-head').textContent=label
    $('wrist-caption').textContent=caption
    const animate=Boolean((details.direction||details.pair||details.demo||details.body)&&!details.contact&&!unavailable)
    $('wrist-player').hidden=!animate
    $('wrist-view').classList.toggle('animated',animate)
    wristScene={side,spot,face,...details}
    wristModel?.show(wristScene)
  }
  function pickSpot(pt){
    spot=pt
    edge=offset(pt)
    band=pt.y<wristRows[1]?0:pt.y>wristRows[2]?2:1
    locationStep()
  }
  function locate(){
    spot=edge===undefined?null:{x:(edge-1)*.019,y:[-.032,0,.024][band],face}
    locationStep()
  }
  function locationStep(){
    byTask=false
    chosen=interest=undefined
    segmentIndex=-1
    heading('손목 어디가 불편하세요?',unavailable?'아래에서 손목의 방향과 높이를 골라 주세요.':'모델에서 청록색 칸을 누르거나 아래에서 방향과 높이를 골라 주세요.',0)
    $('wrist-return').hidden=false
    show(side+' · '+faces[face],thumbLeft()?'← 엄지 쪽　 ·　 새끼손가락 쪽 →':'← 새끼손가락 쪽　 ·　 엄지 쪽 →',{onPick:pickSpot})
    const positionControls=text('div','','w-position')
    const sides=group({'왼쪽':'왼쪽 손목','오른쪽':'오른쪽 손목'},side,id=>{side=id;locationStep()})
    const surfaces=group(faces,face,id=>{face=id;spot=null;edge=undefined;locationStep()})
    positionControls.append(sides,surfaces)
    const order=thumbLeft()?[2,1,0]:[0,1,2]
    const across=group(order.map(i=>edges[i]),order.indexOf(edge),i=>{edge=order[i];locate()})
    const along=group(bands,band,i=>{band=+i;locate()})
    for(const [row,title] of [[sides,'왼쪽과 오른쪽'],[surfaces,'손의 앞뒷면'],[across,'손목 너비 방향'],[along,'손과 팔 사이의 높이']]){
      row.setAttribute('role','group')
      row.setAttribute('aria-label',title)
    }
    button(spot?'이 위치로 계속':'위치를 표시해 주세요',()=>{
      variant=undefined
      results={};relief=task=interest=selected=route=viewedPair=null
      pick=bodyPoint({key:'wrist',side})
      safety()
    },'primary').disabled=!spot
    if(!spot)button('손목 위치가 모호해요 · 상황으로 설명하기',()=>{pick=bodyPoint({key:'wrist',side});safety(true)},'choice')
    button('위치만 메모하기',locationNote)
    button('← 전신에서 다시 고르기',start,'lite')
    note('위치 구분은 기록용이에요. 한쪽 팔 모델을 좌우로 반전해 보여 줘요.')
    cite('anatomy')
  }
  function guidedWrist(){
    const display=(label,title,desc,id,step,adjust)=>{
      heading(title,desc,step)
      panel.querySelector('.eyebrow').textContent=label
      let details={},caption='붉은 점은 처음 표시한 곳이에요',name=locationText()
      if(['bench','upperarm','shoulder','chest'].includes(id)){
        const region=id==='bench'?'wrist':id
        details={body:'bench',region,anatomy:lessons.maps['bench_'+region],compare:id==='bench'?'alignment':undefined}
        name='바를 밀 때 · '+lessons.regions[region][0]
        caption='기구 사용 관찰 · 따라 하지 마세요'
        cite('bench','benchGrip')
      }else if(['weight','reverse'].includes(id)){
        const demo=demoFor(id==='weight'?'12':'13')
        details={demo,cutaway:demo.directions[0]}
        name=demo.name
        caption='덤벨과 손목 각도 관찰'
        cite('weighted')
      }else if(['09','10','hold'].includes(id)){
        const pair=demoFor(id==='hold'?'11':id)
        details={pair,stretch:pair.stretchGroup,cutaway:id==='hold'?'extend':null,resistance:id==='hold'?'extension':undefined,correct:adjust}
        name=pair.name
        caption='보조 손의 위치를 보세요'
        cite(id==='hold'?'strength':'assisted')
      }else if(['desk','supported','wheel','turnWheel'].includes(id)){
        details={direction:'curl',setting:id}
        name={desk:'책상 모서리',supported:'아래팔 지지',wheel:'운전대 · 오래 잡기',turnWheel:'운전대 · 회전'}[id]
        caption=id==='desk'||id==='supported'?'지지하는 위치만 비교해요':'정차 상태의 손 위치 예시'
        if(id==='desk'||id==='supported')cite('desk')
        else bodyLink($('source-list'),'운전 시 팔 움직임 연구 · 시뮬레이터 사용','https://pubmed.ncbi.nlm.nih.gov/29571031/')
      }else if(id){
        const stretch=step===2&&['flex','extend'].includes(id)?opposite[id]:null
        details={direction:id,cutaway:stretch||(directions[id]?id:id==='curl'?'extend':null),stretch,practice:step===2,correct:adjust}
        name=motionName(id)
        caption=adjust?'표시한 기준점 하나만 보세요':step===2?'편했던 범위만 · 불편하면 중단':'방향만 관찰해요'
      }
      show(name,caption,details)
      if(adjust)wristModel?.seek(.44)
      cite('motion','safety')
    }
    if(previewDesk)return previewDesk(display)
    function focus(key){
      const group=directions[wristScene?.cutaway]?.groups
      if(!group?.includes(key)||unavailable)return
      wristScene.focus=key
      $('wrist-layer').textContent='주황 · '+paths[key].name+(group.length>1?' / 청록 · 함께 보는 근육':'')
      wristModel?.seek(Number($('wrist-time').value)/100)
    }
    coachOpen('',{face,edge,back:locationStep,page:display,summary:wristSummary,focus,sources:id=>cite(...care[id].sources)})
  }
  function safety(uncertain=false){
    heading('움직이기 전에 확인해요','성인의 가벼운 불편감만 다뤄요. 지금 동작을 따라 할 필요는 없어요.',0)
    if(follow){
      record.area=follow.area
      panel.querySelector('.eyebrow').textContent=follow.area
    }
    if(uncertain)panel.querySelector('.eyebrow').textContent=record.area=side+' 손목 · 세부 위치 미정'
    show(follow?.area||(uncertain?side+' 손목':locationText()),follow?'저장한 상황을 다시 비교해요':uncertain?'세부 위치 미정':'붉은 점은 직접 표시한 곳이에요')
    const box=text('div','','safety')
    text('strong','지금 응급실 또는 119', '',box)
    text('p','손이 차고 창백하거나 파래짐, 변형, 감각 소실, 갑작스러운 힘 빠짐, 큰 사고가 있어요. 갑작스러운 가슴 압박감이나 심한 호흡곤란도 해당돼요.','',box)
    text('strong','오늘 바로 진료','',box)
    text('p','심한 통증, 손을 못 움직이거나 물건을 못 쥠, 열·오한이나 뜨겁게 부은 손목, 넘어져 손을 짚은 뒤 통증이나 다칠 때 뚝 하는 소리가 났어요.','',box)
    text('strong','운동보다 상담이 먼저예요','',box)
    text('p','최근 부상·수술, 당뇨, 저림, 힘이 약해짐, 아픈 딸깍거림·걸림, 새 혹, 일상 제한, 악화·반복 또는 2주간 호전이 없어요. 임신·산후, 지병이나 운동 제한이 있어도 먼저 상담하세요.','',box)
    button('해당돼요 / 판단하기 어려워요',()=>end(false),'choice danger')
    if(!follow)button('응급·당일 증상 없이 반복돼요 · 상담 준비',()=>wristHistory(true,uncertain),'choice case-start')
    if(!follow&&!uncertain){
      if(!coachAvailable()){
        note('코칭 자료를 열 수 없어요. 새로고침하거나 위치만 기록해 주세요.')
        button('다시 불러오기',()=>location.reload())
        button('위치만 메모하기',locationNote)
        return
      }
      button('위 항목 없음 · 상황별 코칭 시작',guidedWrist,'primary')
      note('직접 방향별로 비교하려면 아래에서 계속하세요.')
    }
    button('해당 없고 가벼운 불편감이에요',follow?follow.next:uncertain?()=>wristHistory(false,true):()=>motionStep(tilt()||initial()),follow||uncertain?'primary':'choice')
    if(follow)button('다시 기록 취소',start,'lite')
    else button('← 위치 수정',locationStep,'lite')
    cite('safety','ulnar','cool','urgentChest')
  }
  function end(worse,comparison){
    heading(worse?'여기서 멈추세요':'진료를 먼저 받아보세요','동작이나 압박으로 증상을 다시 확인하지 마세요. 위급하면 119에 도움을 요청하세요.',3)
    if(follow)record.area=follow.area
    show(follow?.area||locationText(),'불편한 곳만 기록할 수 있어요')
    text('p','갑작스러운 가슴 압박감·심한 호흡곤란은 즉시 119에 도움을 요청하세요. 손이 차고 파래지거나 변형·감각 소실·갑작스러운 힘 빠짐이 있으면 지금 응급실로 가세요. 심한 통증, 사용 불가, 손을 짚은 뒤 통증, 발열이나 뜨거운 부종은 오늘 바로 진료받으세요. 그 밖의 증상이나 불확실한 경우에도 운동 전에 상담하세요.','safety')
    const tel=text('a','응급상황이면 119 전화','emergency')
    tel.href='tel:119'
    if(!follow&&!worse)button('반복되는 불편 · 상담용 상황 메모',()=>wristHistory(true,!spot,false,true),'choice case-start')
    button('위치만 메모하기',locationNote,'choice')
    if(worse)button('변화까지 기록하기',()=>comparison?finish(comparison.answer,true,comparison.reference):finish('더 불편해졌거나 새 증상이 생겼어요',false),'choice')
    button('처음으로',start,'lite')
    cite('safety','cool')
  }
  function wristHistory(recurrent,uncertain,fromTasks=false,memoOnly=false){
    const area=uncertain?side+' 손목 · 세부 위치 미정':locationText()
    const selectedTasks=new Set()
    const options={
      mouse:['마우스 오래 쓰기','손목을 고정한 시간이 길어져요. 마우스를 키보드 가까이 두고 아래팔을 받쳐 보세요. 손목 한 점을 책상 모서리에 누르지 마세요.'],
      wheel:['운전대 오래 잡기','쥐고 버틴 시간과 핸들을 돌리는 순간을 구분해요. 조작이 힘들면 운전을 피하고 안전한 곳에 정차하세요.'],
      bench:['무거운 벤치프레스','바를 받칠 때 손목 각도와 하중이 함께 달라져요. 아픈 중량은 쉬세요. 통증 위치만으로 그립 폭이나 바를 내릴 지점을 정할 수 없어요.'],
      turn:['손바닥 뒤집기','손바닥이 위아래로 돌아갈 때 아래팔의 두 뼈가 서로 움직여요. 손목만 꺾는 동작과 달라요.'],
      circle:['손목 원 그리기','손바닥 쪽 굽힘, 손등 쪽 폄, 양옆 기울임이 이어져요. 어느 방향이 불편했는지 기억나지 않으면 원을 그려 다시 확인하지 마세요.'],
      other:['구분하기 어려움','자세가 불분명하면 불편이 시작된 때와 지속 시간을 메모해도 좋아요.']
    }
    const context=()=>[...selectedTasks].map(id=>options[id][0]).join(' · ')
    const details=uncertain?'‘바깥쪽’은 사람마다 달라요. 엄지 쪽인지 새끼손가락 쪽인지 모르면 지금은 위치를 좁히지 않아도 돼요.':
      edge===0?'새끼손가락 쪽에는 손등 쪽 자쪽손목폄근 힘줄과 손바닥 쪽 자쪽손목굽힘근 힘줄이 있어요. 깊은 곳의 삼각섬유연골복합체(TFCC)나 아래팔 두 뼈가 만나는 관절도 함께 살펴야 해서 회전 불편만으로 원인을 가릴 수 없어요.':
      edge===2?'엄지 쪽에는 엄지를 벌리고 펴는 힘줄과 손목 관절이 가까워요. 엄지를 움직일 때와 바를 받칠 때의 불편을 구분해서 전달하세요.':
      '손목 가운데에는 관절과 여러 힘줄이 가까이 있어요. 쥘 때와 손바닥을 뒤집을 때의 차이가 진료에 도움이 돼요.'
    const back=()=>memoOnly?end(false):fromTasks?activity():safety(uncertain)
    const head=(title,description)=>{
      heading(title,description,1)
      record.area=area
      panel.querySelector('.eyebrow').textContent=area
    }
    const save=()=>{
      record={area,activity:context(),conditions:recurrent?'반복되는 손목 불편 · 운동 전 상담':'평소 불편했던 상황',
        directions:fromTasks?entries().map(k=>motionName(k)+' · '+feelings[results[k]]).join('\n'):undefined,
        note:record.note}
      wristSummary({coach:true})
      button('← 상황 수정',selectContexts,'lite')
    }
    function selectContexts(){
      head('언제 불편했나요?',memoOnly?'진료가 우선이에요. 급한 증상이 있으면 기록을 중단하세요.':'평소 경험을 여러 개 골라도 돼요. 지금 움직이거나 힘을 줘서 확인하지 마세요.')
      show(area,'기억나는 상황을 골라 주세요',{spot:uncertain?null:spot})
      const update=()=>{next.disabled=!selectedTasks.size}
      patternOptions(options,selectedTasks,update)
      const next=button(memoOnly?'상담 메모 확인':'함께 살펴보기',memoOnly?save:()=>explain(),'primary')
      update()
      if(recurrent)note('반복되거나 회전이 매끄럽지 않다면 손·손목을 보는 진료를 예약하세요. 중량 운동과 강한 비틀기는 보류하세요.')
      if(memoOnly)note(details)
      button('← 돌아가기',back,'lite')
      cite('safety','ulnar','anatomy')
    }
    function explain(active){
      const turn=selectedTasks.has('turn'),circle=selectedTasks.has('circle'),press=selectedTasks.has('bench')
      const menus={
        ...(turn?{up:'손바닥 위로',down:'손바닥 아래로'}:{}),
        ...(circle?{flex:'굽힘',extend:'폄',ulnar:'새끼 쪽',radial:'엄지 쪽'}:{}),
        ...(press?{bench:'바 정렬'}:{}),
        support:'쥘 때 지지',hold:'보강 원리',
        ...(selectedTasks.has('mouse')?{desk:'책상 모서리',supported:'아래팔 받침'}:{}),
        ...(selectedTasks.has('wheel')?{wheel:'운전대 잡기',turnWheel:'회전 순간'}:{})
      }
      const sustained=selectedTasks.has('mouse')||selectedTasks.has('wheel')
      const id=active||(sustained?'support':Object.keys(menus)[0])
      const support=id==='support',hold=id==='hold',bench=id==='bench'
      const setting=['wheel','turnWheel','desk','supported'].includes(id)
      const name=setting?menus[id]:hold?'손목 각도를 유지하는 등척성 운동':support?'손가락을 쥘 때 손목은 어떻게 버틸까?':bench?'바를 받칠 때 손목과 아래팔':directions[id].name
      head(name,recurrent?'반복되는 불편은 진료가 먼저예요. 시연만 보고 따라 하지 마세요.':'움직임을 이해하는 예시예요. 아픈 동작을 따라 하지 마세요.')
      if(setting)show(name,'상담할 상황만 구별해요',{direction:'curl',setting:id,history:true})
      else if(bench)show('바와 손목의 위치','점선은 아래팔 방향 · 원은 바의 중심',{body:'bench',region:'wrist',anatomy:lessons.maps.bench_wrist,compare:'alignment'})
      else if(hold)show('손목 고정 · 힘의 방향','손목의 흰 점은 그대로예요',{pair:demoFor('11'),resistance:'extension',cutaway:'extend',history:true})
      else show(menus[id],'관찰용 · 표시한 근육은 동작에 참여해요',{direction:support?'curl':id,cutaway:support?'extend':id,history:true})
      group(menus,id,explain,'w-options case-tabs')
      const info=text('div','','case-focus')
      text('strong',setting?'당시 자세에서 기억나는 점을 남겨요':hold?'힘을 내도 관절 각도는 유지돼요':bench?'두 그림에서 바와 손목의 선을 비교해요':support?'손가락은 굽히고, 손목은 지탱해요':directions[id].groups.map(k=>paths[k].name).join(' · '),'',info)
      const settingText={desk:'손목 한 점이 책상 모서리에 닿았는지 기억해 보세요.',supported:'아래팔을 넓게 받친 날에도 불편했는지 떠올려 보세요.',wheel:'오래 잡고 있을 때 처음 불편해지기까지 걸린 시간을 적어 두세요.',turnWheel:'운전대와 함께 손이 움직이는 순간을 보여 줘요. 운전 중에 따라 하지 마세요.'}
      text('p',setting?settingText[id]:hold?'아래팔을 받치고 손등을 들려는 힘과 반대 손이 막는 힘을 맞추는 예예요. 손목을 실제로 들거나 꺾지 않아요. 진료 때 이 방향으로 저항을 줘도 되는지, 강도와 시간을 어떻게 정할지 확인하세요.':
        bench?'바가 아래팔 위에 놓인 모습과 손목이 뒤로 젖혀진 모습을 비교해요. 바벨은 손목 강화용으로 쓰지 않아요.':
        support?'손가락을 굽혀 쥘 때 손목이 같이 접히지 않도록 아래팔 뒤쪽의 손목폄근도 일해요. 오래 쥐는 것과 무거운 바를 받치는 것은 힘의 크기와 시간이 달라요.':
        id==='up'||id==='down'?'아래팔 전체와 손바닥이 함께 돌아가요. 이 장면은 회전 방향만 보여 줘요. 뼈나 힘줄이 걸리는지 판별할 수 없어요.':directions[id].hint,'',info)
      if(sustained&&press)text('p','마우스나 운전대는 오래 잡는 시간, 벤치프레스는 하중과 꺾이는 각도를 구분해요. '+(turn||circle?'빈손으로 돌릴 때도 불편하다는 점을 진료 때 꼭 알려 주세요.':''),'case-location')
      text('p',details,'case-location')
      button('상담할 상황 메모하기',save,'primary')
      button('← 불편했던 상황 수정',selectContexts,'lite')
      if(bench)keyframes(['내린 순간','중간','올린 순간'],[0,.25,.5])
      else if(hold)keyframes(['준비','힘의 방향','힘 풀기'])
      else keyframes()
      text('h2','평소 상황별로 구분해 볼 점')
      for(const k of selectedTasks){
        const [label,guide]=options[k]
        text('strong',label)
        text('p',guide)
      }
      note('저림·악력 저하·아픈 딸깍거림이나 걸림이 있었다면 진료 때 알려 주세요. 손목을 꺾어 시험하거나 아픈 점을 강하게 누르지 마세요.')
      cite('safety','ulnar','strength','research_grip','desk',...(press?['bench','benchGrip']:[]))
      bodyLink($('source-list'),'마우스와 손목 위치 · OSHA','https://www.osha.gov/etools/computer-workstations/components/pointer-mouse')
    }
    selectContexts()
  }
  function motionStep(id){
    const item=directions[id]
    heading('어느 방향이 불편했나요?','평소 느낌을 떠올려 답해 주세요. 아픈 동작은 다시 시도하지 마세요.',1)
    show(item.name,'방향 예시 · 따라 할 필요 없어요',{direction:id})
    const list=group(Object.fromEntries(Object.entries(directions).map(([k,v])=>[k,v.name])),id,motionStep,'w-options w-moves')
    for(const [i,key] of Object.keys(directions).entries()){
      const b=list.children[i]
      if(key in results)text('small',feelings[results[key]],'w-feel-'+results[key],b)
    }
    text('h2',item.name,'w-current-direction')
    text('p',item.hint)
    group(feelings,results[id],i=>{
      byTask=false
      interest=chosen=null
      segmentIndex=-1
      results[id]=+i
      if(entries().length===1)motionStep(opposite[id])
      else activity()
    },'w-options w-answer-row')
    if(entries().length)button('답변한 방향만으로 계속',activity,'primary')
    text('h2','다른 방향 보기')
    panel.append(list)
    button('← 위치 수정',locationStep,'lite')
    cite('motion','action')
  }
  function activity(id,segment=-1){
    viewed.clear()
    task=selected=viewedPair=null
    variant=undefined
    updateRoute()
    if(typeof id==='string'){
      byTask=false
      chosen=id
      segmentIndex=segment
    }else{
      if(!byTask)chosen||=route.primary
      id=chosen
      segment=segmentIndex
    }
    const isolate=wristScene?.muscle===id&&$('isolate').getAttribute('aria-pressed')==='true'
    const pain=answered(1)
    const movement=pain.length===1?'‘'+motionName(pain[0])+'’':pain.length?'불편했던 동작':'편했던 동작'
    heading('평소엔 언제 불편하세요?',id?movement+'에 쓰이는 근육이에요. 원인으로 단정할 수 없어요.':'평소 경험에 가까운 상황을 선택하세요.',1)
    if(id)anatomy(id,segment,isolate)
    else show(locationText(),'붉은 점은 불편했던 곳이에요')
    if(route.primary){
      const toggle=button(id?'근육 선택 없이 상황만으로 찾기':'근육을 함께 보고 찾기',()=>{
        byTask=!byTask
        chosen=interest=null
        segmentIndex=-1
        activity()
      },'lite w-by-task')
      toggle.setAttribute('aria-pressed',byTask)
    }
    text('h2','상황 선택 · 운동 좁히기','w-question')
    const first=edge===0?'twist':edge===2?'thumb':face==='back'?'load':'grasp'
    const ids=[first,...Object.keys(tasks).filter(k=>k!==first&&k!=='training')]
    const situations=text('div','','w-situations')
    const training=text('div','','w-training',situations)
    const explain=text('button',tasks.training[0],'w-training-info',training)
    explain.setAttribute('aria-label',tasks.training[0])
    explain.setAttribute('aria-description','두 운동 상황의 차이 보기')
    explain.onclick=()=>chooseTask('training')
    for(const [i,label] of ['바를 밀며 손목 고정','덤벨로 손목 굽힘·폄'].entries()){
      const b=text('button',label,'w-training-shortcut',training)
      b.onclick=()=>chooseTask('training',i)
    }
    for(const key of ids){
      const b=text('button',tasks[key][0],'',situations)
      b.onclick=()=>chooseTask(key)
    }
    situations.before(button('운전대를 잡을 때 등 여러 상황 함께 보기',()=>wristHistory(false,false,true),'choice case-start'))
    const bySituation=panel.querySelector('.w-by-task')
    if(bySituation)situations.after(bySituation)
    if(id)panel.querySelector('.w-question').textContent='가까운 상황을 하나 고르세요'
    else panel.querySelector('.w-question').remove()
    const info=panel.querySelector('.w-anatomy-more')
    if(info)panel.append(info)
    const box=text('div','','w-history')
    for(const id of entries()){
      const b=text('button',directions[id].name,'',box)
      text('span',feelings[results[id]],'w-feel-'+results[id],b)
      b.onclick=()=>motionStep(id)
    }
    for(const key of Object.keys(hands)){
      if(results[key]===undefined)continue
      const b=text('button',hands[key],'',box)
      text('span',feelings[results[key]]+' · 지우기','w-feel-'+results[key],b)
      b.onclick=()=>{delete results[key];activity()}
    }
    if(entries().length<6)text('button','＋ 다른 방향 확인','w-more',box).onclick=()=>motionStep(Object.keys(directions).find(k=>!(k in results)))
    if(id){
      const other=route.keys.filter(key=>!route.refs(key).length)
      if(other.length){
        const more=text('details','','extra-choices')
        text('summary','다른 아래팔 근육 '+other.length+'개 보기','',more)
        more.append(group(Object.fromEntries(other.map(k=>[k,paths[k].name])),id,key=>activity(key),'w-options w-tabs'))
      }
      button(interest===id?'메모에서 이 근육 빼기':'이 근육을 메모에 담기',()=>{interest=interest===id?null:id;activity(id,segment)},'lite')
      if(!unavailable)note('시작, 중간, 끝은 모델 길이를 나눈 예시예요. 힘줄 경계나 눌러야 할 곳을 뜻하지 않아요.')
    }
    button('← 동작 다시 보기',()=>motionStep(entries()[0]),'lite')
    cite('action','anatomy','palpation','safety',...(edge===0?['ulnar']:[]))
  }
  function contextMuscles(){
    if(task==='load'&&edge!==0)return directions.extend.groups
    return route.context?.focus.length?route.context.focus:route.keys.filter(id=>route.refs(id).length)
  }
  function chooseTask(key,direct){
    task=key
    updateRoute()
    if(route.blocked||!route.context)noExercise()
    else if(direct!==undefined)choosePath(direct)
    else askContext()
  }
  function choosePath(i){
    variant=i
    updateRoute()
    if(!route.path||route.blocked||route.conflict)noExercise()
    else if(route.pending.includes(route.target))findMotion(route.target)
    else plan()
  }
  function askContext(){
    selected=viewedPair=null
    viewed.clear()
    const previous=variant
    variant=undefined
    updateRoute()
    const {context}=route
    heading(context.question,'평소 경험 중 가장 가까운 것을 골라 주세요. 지금 다시 해 볼 필요는 없어요.',1)
    const groupIds=chosen?[chosen,...contextMuscles().filter(k=>k!==chosen)]:contextMuscles()
    const [muscle,...related]=groupIds
    const label=tasks[task][0]
    if(chosen)show(targetText(),'선택한 근육과 구간이에요',{muscle:chosen,segment:segmentIndex,face:paths[chosen].face})
    else if(muscle)show(label,related.length?'주황과 청록은 이 상황에서 살펴볼 근육이에요':'주황색은 이 동작에 참여하는 근육이에요',{muscle,related,segment:-1,face:paths[muscle].face})
    else show(label,'붉은 점은 표시한 위치예요')
    for(const [i,path] of context.paths.entries()){
      const b=button(path.label,()=>choosePath(i),'choice w-answer')
      if(previous===i)b.setAttribute('aria-pressed','true')
    }
    button('잘 모르겠어요 · 기록만 하기',()=>choosePath(null),'lite')
    const box=text('div','','w-context')
    text('strong',label,'',box)
    if(chosen)text('p','선택한 구간　'+targetText(),'',box)
    const why=task==='load'&&edge!==0?'손을 짚으면 손목이 젖혀진 상태에서 체중도 실려요. 손목을 펴는 근육 외에 관절과 주변 조직도 힘을 받아요.':context.why
    text('p',why,'',box)
    if(muscle)text('small',groupIds.map(k=>paths[k].name).join(' · '),'',box)
    for(const k of route.checks){
      if(k in results)text('p','앞선 답변 · '+motionName(k)+' · '+feelings[results[k]],'note',box)
    }
    button('← 다른 상황 선택',activity,'lite')
    cite('safety','action',...context.sources)
  }
  function explanation(){
    if(!route.path)return
    const box=text('div','','w-context')
    text('strong',route.path.goal,'',box)
    text('p',route.path.why,'',box)
    text('p',route.path.observe,'w-observe',box)
    text('small','내 답변 · '+route.path.label,'',box)
    const edit=text('button','상황 답변 변경','',box)
    edit.onclick=askContext
  }
  function caution(){
    text('p','통증이 생기거나 더 아프면 멈추세요. 새 저림·붓기·힘 빠짐, 반복되거나 2주간 낫지 않는 불편은 진료를 받으세요.','w-caution')
    button('증상이 심해졌거나 새로 생겼어요',()=>end(true),'lite stop')
  }
  function dailyTips(){
    const lead=text('div','','w-plan')
    text('strong',tasks[task][0],'',lead)
    if(route.path)text('p',route.path.label,'',lead)
    text('p',tasks[task][1],'',lead)
    if(edge===0&&['twist','load','grasp'].includes(task))text('p','새끼손가락 쪽에 아픈 딸깍거림이나 힘 빠짐이 있으면 운동을 멈추고 먼저 진료를 받으세요.','',lead)
    if(edge===2&&task==='thumb')text('p','엄지 쪽을 깊게 누르거나 엄지를 감싸 손목을 꺾지 마세요.','',lead)
    const details=text('details','','w-cooling')
    text('summary','냉찜질이 궁금하다면','',details)
    for(const line of care.cool.steps)text('p',line,'note',details)
  }
  function referencesForCare(item){
    cite('motion','action','safety','cool','start',...(route.context?.sources||[]),...(item?.sources||[]),...(edge===0?['ulnar']:[]),...(sources[task]?[task]:[]))
  }
  function noExercise(){
    viewed.clear()
    selected=viewedPair=null
    const unclear=!route.path&&!route.blocked
    if(route.conflict){
      heading('앞서 답한 느낌과 달라요','같은 동작에 대한 두 답변을 확인해 주세요. 직접 다시 해 볼 필요는 없어요.',2)
    }else heading(unclear?'확인한 내용만 기록해요':'운동은 잠시 보류해요',unclear?'어떤 상황에서 불편했는지 불분명해요. 추측해서 운동을 고르지 않아도 돼요.':'편한 움직임을 확인하지 못했어요. 지금 억지로 해보지 마세요. 여러 방향이 아프거나 불편함이 이어지면 진료를 받으세요.',2)
    show(locationText(),'붉은 점은 표시한 위치예요')
    if(route.conflict){
      const compare=text('div','','w-context')
      for(const key of route.checks){
        if(key in results)text('p',motionName(key)+' · '+feelings[results[key]],'',compare)
      }
      text('p','이번 답변 · '+route.path.label,'',compare)
    }
    button('여기까지 메모하기',()=>finish(),'primary')
    if(route.context&&!route.blocked)button('상황 답변 변경',askContext,'choice')
    button('답변 수정',activity,'choice')
    if(!unclear&&!route.conflict)dailyTips()
    referencesForCare()
  }
  function findMotion(key=route.pending[0]){
    if(!route.pending.includes(key)){noExercise();return}
    const label=hands[key]?care[key].name:directions[key].name
    heading(label,'평소 힘을 주지 않고 이 동작을 할 때 편했나요? 지금 따라 하지 말고 기억나는 대로 답하세요.',2)
    const linked=chosen&&key===route.preferred
    show(label,'동작 확인용 시연 · 따라 하지 않아도 돼요',{direction:key,cutaway:linked?route.goal:null,checking:linked})
    if(route.probe?.[0]===key)text('p',targetText()+'　'+route.probe[1],'w-target')
    else if(linked)text('p',targetText()+'　'+wristGuide.connections[route.goal].reason,'w-target')
    const hint={spread:'손목을 곧게 두고 엄지를 뺀 네 손가락만 살짝 벌렸다 모아요.',curl:'손목은 곧게 두고 빈손의 네 손가락만 살짝 굽혔다 펴요. 주먹을 꽉 쥐는 동작은 제외해요.'}
    text('p',hint[key]||directions[key].hint,'w-reason')
    const answer=value=>{
      results[key]=value
      updateRoute()
      if(route.conflict)noExercise()
      else if(value===0)plan(key)
      else if(route.choices.length)plan(selected)
      else if(route.pending.length)findMotion()
      else noExercise()
    }
    button('이 동작은 편했어요 · 운동 보기',()=>answer(0),'primary')
    group(['불편했어요','잘 모르겠어요'],null,i=>answer(+i+1))
    explanation()
    if(['flex','extend'].includes(key))connectionNote(key)
    probeOption(key)
    if(route.pending.length>1){
      text('h2','다른 동작으로 확인하기')
      group(Object.fromEntries(route.pending.map(k=>[k,care[k].tab])),key,findMotion,'w-options w-tabs')
    }
    if(route.choices.length)button(selected?'← 보고 있던 운동으로':'이미 편했던 방향으로 계속',()=>plan(selected),'lite')
    else button('편한 방향이 없어요',noExercise,'lite')
    button('← 답변 수정',activity,'lite')
    referencesForCare(care[key])
  }
  function connectionNote(key){
    const action=opposite[key],link=wristGuide.connections[action]
    const box=text('div','','w-anatomy')
    text('strong',link.region+' · '+directions[action].groups.map(k=>paths[k].name).join(', '),'',box)
    text('p',link.reason,'',box)
    if(wristScene?.focus&&!unavailable&&!(wristScene.chosen===wristScene.focus&&wristScene.part>=0)){
      const m=paths[wristScene.focus]
      text('p','주황색은 앞서 답한 동작에도 참여하는 '+m.name+'이에요. 청록색은 함께 길어지는 근육이에요.','',box)
    }
  }
  function pairedExample(demo,contact=false){
    viewedPair=demo.name
    heading(demo.name,'양손으로 하는 방법을 비교하는 시연이에요. 지금은 눈으로만 살펴보세요. 각도를 따라 하거나 손에 힘을 주지 마세요.',2)
    const pair=demo.family==='assisted_extension'?{...demo,range:[0,demo.range[1]]}:demo
    show(contact?'두 손이 만나는 면':'양손 시연 · '+side,contact?'주황색은 맞닿는 면이에요':'살구색은 선택한 손 · 파란색은 반대 손',{pair,contact,practice:true,stretch:contact?null:demo.stretchGroup})
    group(['양손 움직임','맞닿는 면'],Number(contact),i=>pairedExample(demo,i==='1'))
    if(!contact)keyframes(['시작','두 손 위치','돌아오는 중'])
    const card=text('div','','w-plan')
    text('strong',contact?'주황색으로 표시한 범위':care[selected].name,'',card)
    text('p',contact?demo.site+'이 맞닿아요. 이곳을 누를 필요는 없어요.':demo.note,'',card)
    connectionNote(selected)
    button('한 손 운동으로 돌아가기',()=>plan(selected),'primary')
    button('이후 느낌 기록하기 · 한 손 운동',recheck)
    button('시연만 보고 메모하기',()=>finish())
    caution()
    button('← 답변 수정',activity,'lite')
    cite('motion','stretch',...(demo.family==='assisted_extension'?['assisted']:[]),'safety')
    const source=text('a',demo.provider+' · '+demo.name+' 동작 참고 ↗','',$('source-list'))
    source.href=demo.url;source.target='_blank';source.rel='noopener noreferrer'
  }
  const lessons=wristGuide.lessons
  const viewed=new Set()
  const demoFor=id=>wristDemos.items.find(d=>d.id===id)
  const lessonName=id=>lessons.body[id]?.name||demoFor(id).name
  function lessonOrder(){
    const [a,b]=lessons.routes[task]
    const first=variant===1?b:a
    return [...new Set([first,a,b,'chain',...Object.keys(lessons.groups)])]
  }
  function keyframes(labels=['시작','움직인 순간','돌아오는 중'],times=[0,.5,.75]){
    if(unavailable)return
    const row=group(labels,null,i=>{
      wristModel?.seek(times[i])
      for(const [k,b] of [...row.children].entries())b.setAttribute('aria-pressed',k===+i)
    },'w-options w-keyframe')
    row.setAttribute('aria-label','해당 장면에서 일시정지')
    poseComparison(row,labels,times,times[1]===.25?2:1,true)
  }
  function landmark(){
    if(!chosen||segmentIndex<0)return ''
    const label=observation.landmarks[chosen][segmentIndex]
    const rotation=['pronator','supinator'].includes(chosen)
    const note=rotation?'손목은 곧게 둔 채 아래팔과 손바닥이 함께 도는 모습을 보세요.':observation.segments[segmentIndex]
    return label+' · '+note
  }
  function compareMuscle(action){
    const label=motionName(action)
    const name=paths[chosen].name+' · '+label
    viewed.add(name)
    heading(name,'움직임을 비교하는 장면이에요. 따라 하거나 힘을 주지 마세요.',2)
    show('비교용 · '+label,'손목의 흰 점과 움직이는 방향을 보세요',{direction:action,cutaway:action,study:true})
    keyframes()
    const box=text('div','','w-plan')
    text('strong',targetText(),'',box)
    text('p',paths[chosen].detail,'',box)
    if(landmark())text('p',landmark(),'',box)
    text('p',route.path.observe,'w-observe',box)
    button('내 운동으로 돌아가기 · '+care[selected].tab,()=>plan(selected),'primary')
    button('시연만 보고 메모하기',()=>finish())
    caution()
    referencesForCare(care[selected])
  }
  function roleChoices(){
    if(!chosen||unavailable||selected!==route.preferred)return
    const actions=[route.goal,...route.refs(chosen)].filter(k=>results[k]!==1&&results[k]!==2&&route.path.order.includes(k))
    if(!actions.length)return
    const row=text('div','','w-roles')
    text('strong','이 근육이 힘을 내는 방향 · 관찰만','',row)
    for(const action of new Set(actions)){
      const b=text('button',motionName(action)+'  ›','',row)
      b.onclick=()=>compareMuscle(action)
    }
  }
  function probeOption(current){
    if(!route.probe||route.probe[0]===current)return
    const [id,question]=route.probe
    const box=text('div','','w-plan w-probe')
    text('strong',targetText()+' · 다른 자세와 비교','',box)
    const known=route.choices.includes(id)
    text('p',known?'편하다고 답한 방향이에요. '+landmark():question,'',box)
    const b=text('button',(known?'편했던 운동 보기 · ':'기억으로 답하기 · ')+motionName(id),'choice',box)
    b.onclick=()=>known?plan(id):findMotion(id)
  }
  function priorities(){
    const {choices,preferred,goal}=route
    const matched=chosen&&selected===preferred
    const box=text('div','','w-priority')
    text('strong',chosen?targetText():'먼저 볼 운동','',box)
    if(chosen){
      const reason=matched?wristGuide.connections[goal].reason:
        results[preferred]===1?'불편했던 ‘'+motionName(preferred)+'’는 제외했어요. 아래는 편하다고 답한 대안이에요.':
        results[preferred]===2?'느낌이 불확실했던 동작을 빼고 편한 움직임을 골랐어요.':
        '현재 시연은 편했던 방향이에요. 선택한 근육과의 관계는 동작에 따라 달라요.'
      text('p',reason,'',box)
      if(matched&&landmark())text('p',landmark(),'w-observe',box)
      else if(!matched&&results[preferred]===0&&choices.includes(preferred))text('p','선택한 근육에 연결된 운동은 ‘'+care[preferred].tab+'’예요.','w-observe',box)
    }
    const shortlist=choices.filter(id=>id!=='hold').slice(0,2)
    if(!shortlist.includes(selected))shortlist.splice(1,1,selected)
    const buttons=text('div','','w-priority-actions',box)
    for(const [index,id] of shortlist.entries()){
      const b=text('button','','',buttons)
      b.setAttribute('aria-pressed',id===selected)
      text('small',id==='hold'?'지도받은 경우':index?'편한 대안':chosen&&id===preferred?'선택 근육과 연결':'첫 동작','',b)
      text('span',care[id].tab,'',b)
      b.onclick=()=>plan(id)
    }
    if(chosen&&route.pending.includes(preferred)){
      const b=text('button','선택 근육과 연결된 동작 확인 · '+motionName(preferred)+'  ›','w-check',box)
      b.onclick=()=>findMotion(preferred)
    }
  }
  function contextExample(){
    const back=route.goal==='extend',palm=route.goal==='flex'
    const weight=task==='training'&&variant===1
    const example=weight?['weight',back?'13':palm?'12':undefined,'덤벨 · 굽힘과 폄 비교']:
      task==='training'||task==='load'?['press','bench','벤치프레스 · 손목 정렬 비교']:
      task==='twist'&&variant===0?['move','07','빈손으로 아래팔이 도는 모습']:
      task==='grasp'&&variant===0?['brace','11','손목을 고정할 때의 힘 비교']:
      task==='stiff'&&variant===1?['move','06','손목을 양옆으로 기울이는 모습']:
      task==='desk'||task==='thumb'?['chain','reach','팔을 뻗을 때 어깨 움직임']:null
    if(!example)return
    const [key,id,title]=example
    if(id&&lessonActions(id).some(k=>results[k]===1||results[k]===2))return
    const b=text('button','','w-connection')
    text('strong',title+'  ›','',b)
    text('span',(weight&&id?lessonName(id)+' · ':'')+'자세 관찰용  ·  따라 하지 마세요.','',b)
    b.onclick=()=>lesson(key,id)
  }
  function lessonMenu(active){
    const names={plan:'내 운동'}
    for(const key of lessonOrder())names[key]=lessons.groups[key].name
    if(active==='plan'){
      text('h2','전체 시연 둘러보기')
      text('p','불편했던 방향과 중량 동작도 포함된 참고 자료예요.','note')
    }
    const nav=group(names,active,key=>key==='plan'?plan(selected):lesson(key),'w-options w-lessons')
    nav.setAttribute('role','group')
    nav.setAttribute('aria-label','손목 운동과 연결 동작')
  }
  const modes={alignment:'손목 옆면',deviation:'옆 기울임',grip:'그립 너비',path:'바 경로'}
  const sideBend=()=>results.ulnar===1||results.radial===1
  function pressLesson(region,mode){
    const part=lessons.regions[region]
    const bend=results.radial===1&&results.ulnar!==1?'엄지':'새끼손가락'
    const captions={
      deviation:'정면에서 손목의 점과 손이 바를 쥔 위치가 '+bend+' 쪽으로 어긋나는 모습을 비교하세요.',
      alignment:'같은 바 위치에서 아래팔의 점선과 바의 중심을 비교하세요.',
      grip:'두 장면에서 손 간격과 팔꿈치가 벌어지는 정도를 비교하세요.',
      path:'옆에서 본 바의 중심이 아래로 내려올 때 어디에서 멈추는지 비교하세요.'
    }
    heading('벤치프레스 · 자세 비교','일반 벤치프레스의 동작 예시예요. 손목이 아플 때 무게를 들어 시험하지 마세요.',2)
    const wrist=region==='wrist'
    const anatomy=lessons.maps['bench_'+region]
    show(wrist?'벤치프레스 · '+modes[mode]:part[0]+' · 바를 밀 때','자세 비교용  ·  운동 강도와 통증을 뜻하지 않아요',{
      body:'bench',region,anatomy,compare:wrist?mode:null,radial:bend==='엄지'
    })
    const options=group(modes,wrist?mode:null,k=>lesson('press','bench','wrist',k),'w-options w-press-modes')
    options.setAttribute('aria-label','벤치프레스 비교 방법')
    if(wrist){
      text('p',captions[mode],'w-reason')
      keyframes(['내린 순간','중간','올린 순간'],[0,.25,.5])
      const guide=text('div','','w-plan')
      text('strong',{deviation:'흰 점은 손목, 색이 있는 원은 그립 위치',alignment:'점선은 아래팔 방향, 원은 바의 중심',grip:'위는 기본 간격, 아래는 좁은 간격',path:'위는 기본 간격, 아래는 좁은 간격'}[mode],'',guide)
      text('p',{
        deviation:'바를 쥔 간격이 같아도 손과 아래팔이 이루는 각도는 달라져요. 색은 예시를 구분하며 통증의 원인을 가리키지 않아요.',
        alignment:'옆에서 봤을 때 바가 손바닥 뿌리 쪽에 놓인 모습과 손목이 손등 쪽으로 많이 젖혀진 모습을 비교해요.',
        grip:'아래 장면에서는 팔꿈치가 몸통에 더 가까워요. 한 실험에서는 좁게 쥘 때 팔꿈치에, 넓게 쥘 때 어깨에 더 큰 회전력이 걸렸어요. 손목에 편한 너비는 이 결과로 정할 수 없어요.',
        path:'이 모델에서는 그립을 좁힐 때 바가 가슴 아래쪽으로 조금 더 내려와요. 체형에 따라 경로가 달라져요.'
      }[mode],'',guide)
      if(sideBend()&&mode==='alignment')text('p','답변한 옆 기울임과 화면에서 손등 쪽으로 젖히는 움직임은 서로 다른 방향이에요.','note')
    }else text('p',part[1],'w-plan')
    text('h2','부위별로 보기')
    group(Object.fromEntries(['wrist','upperarm','shoulder','chest'].map(k=>[k,lessons.regions[k][0]])),region,k=>lesson('press','bench',k,mode))
    if(chosen)text('p','내가 선택한 곳　'+targetText()+' · 손목 운동에서 해당 위치를 다시 볼 수 있어요.','note')
    text('p','이 시연은 손목 강화법이나 통증에 맞춘 자세 처방이 아니에요. 그립과 어깨 부하를 비교한 연구로 손목 통증 완화 효과를 판단할 수 없어요.','note')
    text('p','갑작스러운 가슴 압박감이나 심한 호흡곤란은 즉시 119에 도움을 요청하세요.','w-avoid note')
    viewed.add('벤치프레스 · '+(wrist?modes[mode]:part[0]))
    button('내 운동으로 돌아가기 · '+care[selected].tab,()=>plan(selected),'primary')
    lessonMenu('press')
    button('시연만 보고 메모하기',()=>finish())
    caution()
    button('← 답변 수정',activity,'lite')
    cite(...lessons.groups.press.sources,'urgentChest','safety')
  }
  function lessonActions(id){
    const m=demoFor(id)
    if(m?.weight)return ['flex','extend']
    if(id==='forearm')return ['flex']
    return m?.directions||[]
  }
  function lesson(key,id,region,mode=sideBend()?'deviation':'alignment'){
    if(key==='press'){pressLesson(region||'wrist',mode);return}
    const section=lessons.groups[key]
    const items=section.items
    if(!id){
      const back=directions.extend.groups.includes(chosen||route.primary)
      const palm=directions.flex.groups.includes(chosen||route.primary)
      const preferred={
        stretch:chosen&&back?'09':chosen&&palm?'10':results.flex===0&&(back||results.extend!==0)?'09':results.extend===0||palm?'10':'09',
        weight:back||(!palm&&results.extend===0)?'13':'12',
        move:task==='twist'?'07':task==='grasp'?'03':null,
        chain:task==='load'||task==='training'?'open':task==='thumb'||task==='desk'?'reach':'outward'
      }
      id=preferred[key]||items[0]
      if(lessonActions(id).some(k=>results[k]===1)){
        const eligible=items.filter(item=>!lessonActions(item).some(k=>results[k]===1))
        id=eligible.find(item=>lessonActions(item).every(k=>results[k]===0))||eligible[0]||id
      }
    }
    const body=lessons.body[id],m=demoFor(id)
    const name=lessonName(id)
    const focus=region||body?.region
    const blocked=lessonActions(id).filter(k=>results[k]===1)
    const warning=blocked.length?'불편했다고 답한 '+blocked.map(motionName).join(' · ')+' 동작이 포함돼요. 따라 하지 마세요.':
      '비교용 시연이에요. 새로 따라 하거나 통증을 확인하려고 힘을 주지 마세요.'
    heading(name,warning,2)
    if(body){
      const area=lessons.regions[focus][0]
      const anatomy=lessons.maps[id]
      show(area+' · '+name,'색은 움직임을 볼 부위예요',{
        body:id,region:focus,anatomy,stretch:id==='forearm'?'extend':null
      })
    }else if(m.axis==='pair'){
      show(name,'보조 손과 손목 위치를 비교하세요',{pair:m,stretch:m.stretchGroup,cutaway:id==='11'?'extend':null})
    }else{
      show(name,m.weight?'손목과 덤벨을 확대한 모습이에요':'두 방향이 어떻게 다른지 보세요',{demo:m,cutaway:m.weight?m.directions[0]:null})
    }
    if(id==='11')keyframes(['손 놓기','힘의 방향','힘 풀기'])
    else if(m?.weight){
      const peak=m.phase.indexOf(Math.max(...m.phase))/(m.phase.length-1)
      keyframes(['시작','올린 순간','내리는 중'],[0,peak,(1+peak)/2])
    }else if(m?.axis==='pair')keyframes()
    lessonMenu(key)
    if(items.length>1){
      const box=text('div','','w-options w-items')
      for(const item of items){
        const b=text('button',lessonName(item),'',box)
        b.setAttribute('aria-pressed',item===id)
        if(lessonActions(item).some(k=>results[k]===1)){
          b.dataset.caution='true'
          b.setAttribute('aria-description','불편했던 방향이 포함된 관찰용 시연')
        }
        b.onclick=()=>lesson(key,item)
      }
    }
    viewed.add(name)
    const box=text('div','','w-context')
    text('strong',tasks[task][0],'',box)
    const focusId=wristScene.focus||chosen||route.primary
    const target=wristScene.cutaway
    if(target&&directions[target].groups.includes(focusId)&&route.refs(focusId).length){
      const label=route.refs(focusId).map(motionName).join(' · ')
      const role=wristScene.stretch?'이 자세에서 길어져요':m?.weight?'덤벨을 들어 올릴 때 힘을 내요':'손목 각도를 유지하는 데 참여해요'
      text('p',paths[focusId].name+'은 ‘'+label+'’에 참여하고, '+role+'.','',box)
      text('small',paths[focusId].detail,'',box)
    }else text('p',lessons.routes[task][2],'',box)
    if(body){
      if(wristScene.anatomy&&!unavailable){
        const [main,peer]=wristScene.anatomy
        text('p','근육 위치　주황은 '+muscles[main].label+(peer?', 청록은 '+muscles[peer].label:'')+'입니다. 움직임을 설명하는 해부 예시예요.','note')
      }
      for(const step of body.steps)text('p',step,'w-reason')
      text('p',body.limit,'note')
    }else{
      text('p',m.note,'w-reason')
      if(m.stretchGroup)connectionNote(m.directions[0])
      else if(id==='11'){
        text('p','청록은 손등 위와 새끼손가락 쪽으로 힘을 내는 두 방향, 주황은 반대 손의 저항이에요. 두 방향에 모두 참여하는 자쪽손목폄근을 표시했어요.','w-anatomy')
        text('p','손등을 위로만 드는 고정 운동과 힘의 방향이 달라요. 화살표의 길이는 힘의 크기를 뜻하지 않아요.','note')
      }else{
        for(const d of m.directions)text('p',motionName(d)+' · '+directions[d].groups.map(k=>paths[k].name).join(', '),'w-anatomy')
      }
      if(id==='14')text('p','주황색은 원본 영상 후반에 반대 손이 닿은 아래팔 위치예요. 압력은 알 수 없어요. 눌러서 확인하지 마세요.','w-anatomy')
      if(m.weight)text('p','모델은 손과 덤벨만 확대했어요. 아래팔을 받친 채 손목만 움직이는 예예요. 무게와 횟수는 정하지 않아요.','note')
      if(['weight','brace'].includes(key))text('p','저항 운동은 통증이 가라앉은 뒤 본인이 안내받은 범위에서만 진행하세요.','w-avoid note')
    }
    if(key==='chain')text('p','갑작스러운 가슴 압박감이나 심한 호흡곤란은 즉시 119에 도움을 요청하세요.','w-avoid note')
    if(id==='upperarm'){
      button(relief?.upper?'위팔 표시 지우기':'예전에 편해졌던 곳을 위팔 앞쪽으로 기록',()=>{
        relief=relief?.upper?null:{upper:true}
        lesson(key,id)
      })
      if(relief&&!relief.upper)note('이전에 표시한 아래팔 위치를 위팔로 바꿔요.')
      if(relief?.upper)note('메모에 위팔 위치가 글로 남아요. 지금 누르거나 확인할 필요는 없어요.')
    }
    const companion=key==='weight'?(m.directions[0]==='extend'?'09':'10'):key==='stretch'?(m.stretchGroup==='extend'?'13':'12'):null
    if(companion)button('같은 근육의 '+(key==='weight'?'스트레칭':'강화')+' 보기 · '+lessonName(companion),()=>lesson(key==='weight'?'stretch':'weight',companion))
    const order=lessonOrder(),next=order[order.indexOf(key)+1]
    button('내 운동으로 돌아가기 · '+care[selected].tab,()=>plan(selected),'primary')
    if(next)button('다음 시연 · '+lessons.groups[next].name,()=>lesson(next))
    button('시연만 보고 메모하기',()=>finish())
    caution()
    button('← 답변 수정',activity,'lite')
    cite(...section.sources,...route.context.sources,'safety',...(key==='chain'?['urgentChest']:[]))
    if(m){
      const source=text('a',m.provider+' · '+m.name+' 동작 참고 ↗','',$('source-list'))
      source.href=m.url;source.target='_blank';source.rel='noopener noreferrer'
    }
  }
  function plan(key){
    const {choices}=route
    if(!choices.length){findMotion();return}
    const next=choices.includes(key)?key:choices[0]
    if(selected!==next)viewedPair=null
    selected=next
    const item=care[selected],active=item.direction||(hands[selected]?selected:null)
    const avoid=Object.keys(results).filter(k=>results[k]===1).map(motionName)
    const action=opposite[active]
    const stretch=wristGuide.connections[action]
    const demo=stretch?.demo&&wristDemos.items.find(d=>d.id===stretch.demo)
    const reason=active?'편했던 동작 · '+motionName(active)+'　통증 없는 범위에서만 살펴보세요.':'이미 지도받은 분을 위한 강화 운동 원리예요.'
    heading(item.name,reason,2)
    const hold=selected==='hold'
    const cutaway=chosen&&route.preferred===active?route.goal:hold?'extend':active==='curl'?'extend':directions[active]?active:null
    show(active?item.tab:'손목 중립 자세',demo?'아래 주황색은 길어지는 근육이에요':active?'작은 범위로 천천히 · 한 번에 한 방향':'손등 쪽으로 힘주기 · 반대 손으로 막기',{direction:active,pair:hold?demoFor('11'):null,practice:true,cutaway,stretch:demo?action:null})
    if(demo&&!unavailable)group(['한 손 운동','양손 시연 · '+demo.name],0,i=>{if(i==='1')pairedExample(demo)},'w-options w-variants')
    if(hold){
      keyframes(['손 놓기','힘의 방향','힘 풀기'])
      text('p','손등을 들려는 힘과 보조 손이 막는 힘을 화살표로 표시했어요. 손목의 흰 점은 그대로예요.','w-reason')
    }else keyframes()
    const actions=text('div','','w-record')
    const before=beforeExercise(route.path.label)
    actions.append(button('이후 느낌 기록하기',()=>recheck(false,before.score),'primary'),button('시연만 보고 메모하기',()=>finish(),'choice'))
    if(demo&&selected!==route.preferred)connectionNote(active)
    if(active==='curl')text('p','아래팔 뒤쪽의 손목폄근은 쥘 때 손목을 지탱해요. 손가락을 굽히는 근육은 따로 강조하지 않았어요.','w-reason')
    if((active==='up'||active==='down')&&active!==route.preferred)text('p',directions[active].groups.map(k=>paths[k].name).join(', ')+'이 이 회전에 참여해요. 손목을 옆으로 꺾지 않아요.','w-reason')
    if(active==='ulnar'||active==='radial')text('p',directions[active].groups.map(k=>paths[k].name).join(', ')+'이 손목을 이 방향으로 기울일 때 함께 일해요.','w-reason')
    if(active){
      const dose=text('div','','w-dose')
      text('strong','처음엔 천천히 2~3회','',dose)
      text('p','지금도 통증이 없을 때만 해보세요. 아프면 첫 동작에서도 바로 멈추세요.','',dose)
    }
    const ol=text('ol','','w-guide')
    for(const line of item.steps)text('li',line,'',ol)
    if(demo)text('p',stretch.region+'에 약한 당김이 느껴질 수 있어요. 더 밀거나 아픈 곳을 누르지 마세요.','note')
    if(avoid.length)text('p','피할 방향　'+avoid.join(', '),'w-avoid note')
    contextExample()
    probeOption(selected)
    const info=text('details','','extra-choices w-why')
    text('summary','운동을 고른 이유와 함께 쓰는 근육','',info)
    priorities()
    roleChoices()
    explanation()
    const priority=panel.querySelector('.w-priority')
    const why=priority.querySelector('p')
    const lead=text('p',chosen?targetText()+'　'+(why?.textContent||''):route.path.goal,'w-lead')
    actions.before(lead)
    while(info.nextElementSibling)info.append(info.nextElementSibling)
    const others=text('details','','extra-choices w-other')
    text('summary','편한 대안과 다른 방향 확인','',others)
    const buttons=priority.querySelector('.w-priority-actions')
    if(buttons.children.length>1)others.append(buttons)
    if(choices.length>2||choices.includes('hold')){
      text('h2','편했던 방향의 운동')
      group(Object.fromEntries(choices.map(k=>[k,care[k].tab])),selected,plan,'w-options w-tabs')
    }
    if(route.pending.length)button('다른 운동 찾기 · 편한 방향 확인',()=>findMotion())
    while(others.nextElementSibling)others.append(others.nextElementSibling)
    if(others.children.length===1)others.remove()
    if(!unavailable){
      const catalog=text('details','','extra-choices w-catalog')
      text('summary','전체 시연 · 벤치프레스, 덤벨, 어깨와 가슴','',catalog)
      lessonMenu('plan')
      while(catalog.nextElementSibling)catalog.append(catalog.nextElementSibling)
    }
    caution()
    const tips=text('details','','extra-choices')
    text('summary','생활 속 주의점과 참고 자료','',tips)
    dailyTips()
    while(tips.nextElementSibling)tips.append(tips.nextElementSibling)
    button(relief?'편해졌던 위치 수정':'눌렀을 때 편해졌던 곳 표시 · 선택',()=>markRelief(relief?.face||'palm'))
    if(relief)note('이전에 편해졌던 곳　'+armText(relief))
    button('← 답변 수정',activity,'lite')
    referencesForCare(item)
  }
  function markRelief(surface){
    heading('전에 편해졌던 곳이 있나요?','이전에 눌렀을 때 편해진 적이 있는 곳만 표시하세요. 지금 누르거나 확인할 필요는 없어요.',2)
    const update=pt=>{relief=pt;markRelief(surface)}
    show(surface==='palm'?'아래팔 안쪽':'아래팔 뒤쪽',spot.face!==surface?'빈 빨간 원은 반대편에 표시한 곳이에요':'주황색은 본인이 표시한 곳이에요',{whole:true,onPick:update,relief:relief?.upper?null:relief,face:surface})
    group({palm:'아래팔 안쪽',back:'아래팔 뒤쪽'},surface,markRelief)
    text('h2','아래팔에서 위치를 골라요')
    group(armBands,relief?.face===surface?(relief.y<-.19?0:relief.y<-.116?1:2):-1,i=>update({x:0,y:[-.22,-.145,-.077][i],face:surface}))
    if(relief?.face===surface){
      const order=thumbLeft(surface)?[2,1,0]:[0,1,2]
      group(order.map(i=>edges[i]),order.indexOf(offset(relief)),i=>update({...relief,x:(order[i]-1)*.02,z:undefined}))
    }
    button('위팔 앞쪽 위치 보기',()=>lesson('contact','upperarm'))
    if(relief)text('p',armText(relief),'w-plan')
    note('팔꿈치 안쪽에는 신경이 지나가요. 강하게 누르지 마세요. 느낌이 바뀐 곳만으로 원인 근육이나 치료 지점을 찾을 수는 없어요.')
    button('관리 안내로 돌아가기',()=>selected?plan(selected):noExercise(),'primary')
    if(relief)button('표시 지우기',()=>{relief=null;markRelief(surface)},'lite')
    cite('palpation','nerve')
  }
  function anatomy(id,segment,solo){
    const {keys,refs,primary}=route
    const m=paths[id],matched=keys.filter(k=>refs(k).length)
    const related=segment===-1?matched.filter(k=>k!==id&&refs(k).some(d=>refs(id).includes(d))):[]
    show(m.name,segment!==-1?'선택한 구간 · '+observation.landmarks[id][segment]:'주황색 근육을 눌러 구간을 골라요',{muscle:id,face:m.face,segment,related,solo,chooseSegment:i=>activity(id,i)})
    const tabs=group(Object.fromEntries(matched.map(k=>[k,paths[k].name])),id,key=>activity(key),'w-options w-tabs w-related')
    if(!unavailable&&segment===-1)matched.forEach((key,i)=>{
      if(key===id)tabs.children[i].dataset.tint='focus'
      if(related.includes(key))tabs.children[i].dataset.tint='related'
    })
    const more=text('details','','body-more w-anatomy-more')
    text('summary',m.name+'의 위치와 역할','',more)
    const card=text('div','','w-anatomy',more)
    text('strong',m.name,'',card)
    text('p',m.detail,'',card)
    if(!refs(id).length)text('p','비교용으로 살펴보는 다른 근육이에요.','w-reason',card)
    else if(answered(1).length>1)text('p','관련 동작　'+refs(id).map(k=>directions[k].name).join(' · '),'w-reason',card)
    if(!unavailable){
      const segments=group(['전체','시작 쪽','중간','끝 쪽'],segment+1,i=>activity(id,+i-1),'w-options w-segments')
      segments.setAttribute('role','group')
      segments.setAttribute('aria-label','근육 길이를 따라 보기')
    }
    text('p',edge===0?'이쪽에는 힘줄과 관절, 연골도 있어요. 동작만으로 통증의 원인을 구별할 수 없어요.':'여러 구조가 함께 움직여요. 이 답변만으로 통증의 원인을 알 수 없어요.','note',more)
    const shared={ecrb:'extensor_carpi_radialis_brevis',ecrl:'extensor',ecu:'extensor_carpi_ulnaris',fcr:'flexor',fcu:'flexor_carpi_ulnaris',pronator:'pronator',supinator:'supinator_muscle'}
    bodyEvidence(more,shared[id])
    text('small','편하다고 답한 동작 중 이 근육과 연결된 운동을 먼저 살펴봐요.','',more)
  }
  function recheck(other=false,prior){
    const unloaded=other===true
    heading('이후 느낌이 달라졌나요?','직접 해본 경우에만 답하세요. 비교하려고 아픈 동작을 다시 하거나 무게를 들지 마세요.',3)
    show(locationText(),'일상에서 느낀 변화를 기록해요')
    const box=text('div','','w-plan')
    if(!unloaded)text('strong',route.path.label,'',box)
    const reference='빈손 · '+care[selected].name
    const options=group(['처음과 같은 상황','빈손 운동만 비교'],unloaded?1:0,i=>recheck(i==='1',prior),'w-options w-reference')
    box.before(options)
    if(unloaded){
      text('strong',reference,'w-reason',box)
      text('p','빈손으로 같은 동작을 했을 때만 비교해요. 일상 상황의 변화와 따로 기록해요.','',box)
    }else{
      text('p','자세, 무게, 사용 시간이 비슷했던 경우에만 비교해요.','w-reason',box)
    }
    const tip=text('details','','body-more',box)
    text('summary','처음 답변과 관찰할 점','',tip)
    const before=Object.keys(results).filter(k=>results[k]===1).map(motionName)
    if(before.length)text('p','처음 불편했던 동작　'+before.join(', '),'',tip)
    text('p','해 본 운동　'+care[selected].name,'',tip)
    if(chosen)text('p','선택한 구간　'+targetText(),'',tip)
    text('p',route.path.recheck,'',tip)
    const save=(answer,worse)=>{
      const compared=unloaded?reference:undefined
      if(worse)end(true,{answer,reference:compared})
      else finish(answer,true,compared)
    }
    const changes=text('div','','w-changes')
    for(const label of ['조금 편해졌어요','비슷해요','아직 모르겠어요'])changes.append(button(label,()=>save(label)))
    changes.append(button('더 불편해졌거나 새 증상이 있어요',()=>end(true),'choice danger'))
    button('조건이 달라 비교를 보류했어요',()=>finish('조건이 달라 비교를 보류했어요',true))
    const score=easeComparison(save,unloaded?undefined:prior)
    if(score.open)box.after(score)
    button('해보지 않고 메모하기',()=>finish())
    button('← 관리 방법 보기',()=>plan(selected),'lite')
    cite('safety')
  }
  function locationNote(){
    record={area:follow?.area||locationText()}
    pick=bodyPoint({key:'wrist',side})
    wristSummary()
  }
  function finish(after,performed=Boolean(after),reference){
    const context=route?.conflict?'답변이 달라 확인 필요':route?.path?.label||(variant===null?'기억나지 않음':'')
    const involved=route?[...new Set([...route.keys.filter(id=>route.refs(id).length),...(route.path&&!route.conflict?contextMuscles():[])])]:[]
    record={area:locationText(),note:record.note,reference,activity:task?[tasks[task][0],context].filter(Boolean).join(' · '):undefined,relief:relief&&armText(relief),
      directions:Object.keys(results).map(k=>motionName(k)+' · '+feelings[results[k]]).join('\n'),
      involved:involved.map(id=>paths[id].name).join(', '),
      targetArea:targetText(),care:care[selected]?.name,demo:viewedPair,lessons:[...viewed].filter(item=>item!==viewedPair).join('\n'),interest:paths[interest]?.name,did:performed?'직접 해 봤어요':(selected&&!after?'자료만 봤어요':''),after}
    if(reference&&after)record.after='별도 동작 · '+after
    wristSummary()
    if(!after&&selected)button('← 관리 방법으로 돌아가기',()=>plan(selected),'lite')
  }
  function wristSummary(settings={}){
    answers=[]
    summary({
      ...settings,
      onPreview(keys){
        $('stage').dataset.page='wrist'
        $('wrist-view').hidden=false
        $('wrist-view').dataset.step='3'
        $('wrist-stop').hidden=true
        $('wrist-return').hidden=true
        const shown=keys.includes('area')
        const extra=shown&&keys.includes('relief')&&!relief?.upper?relief:null
        show(shown?record.area:'위치 제외',shown?(extra?markerCaption():spot?'빨간 점은 처음 불편했던 곳이에요':'세부 위치 표시 없음'):'저장 이미지에서 모델도 빠져요',
          {spot:shown?spot:null,whole:Boolean(extra),relief:extra})
      },
      illustration:spot&&!unavailable?()=>wristModel?.capture():undefined
    })
    if(wristModel&&spot)note('표시한 위치를 포함하면 이미지에 손목의 표시도 담겨요. 기기 기록과 텍스트 공유에는 구역 이름만 남아요.')
  }
  if(previewDesk)guidedWrist()
  else if(follow)safety()
  else locationStep()
  if(!unavailable&&!wristModel){
    $('wrist-caption').textContent='손목을 확대하고 있어요…'
    prepareWristPack().then(data=>decodeMeshes(data,'wrist-1.js')).then(parts=>{
      if(!wristModel)wristModel=createWristModel(parts)
      if(!wristScene)return
      wristModel.show(wristScene)
      if($('wrist-caption').textContent.includes('확대하고 있어요'))$('wrist-caption').textContent=thumbLeft()?'← 엄지 쪽　 ·　 새끼손가락 쪽 →':'← 새끼손가락 쪽　 ·　 엄지 쪽 →'
    }).catch(()=>{
      unavailable=true
      $('wrist-view').removeAttribute('data-cutaway')
      $('wrist-missing').hidden=false
      $('wrist-player').hidden=true
      $('wrist-caption').textContent='설명으로 계속할 수 있어요.'
    })
  }
}
