'use strict'
const coachWithLoad='힘을 주거나 버티면 불편했어요'
function coachDecision(s){
  const block=reason=>({reason})
  if(s.lock)return block(s.lock)
  if(!s.activity||!s.phase)return block('어느 순간인지 확인되지 않아 운동은 보류했어요.')
  if(!s.exercise)return block(s.why)
  if(s.wrist){
    const r=wristRoute(s.wrist.face,s.wrist.edge,s.results,s.task,s.variant)
    if(r.conflict||r.blocked||!r.choices.includes(s.exercise))return block('방향과 상황의 답이 맞지 않거나 편했던 방향을 확인하지 못했어요.')
    if(s.exercise==='hold'&&(!s.taught||s.force!=='편했어요'))return block('개별 지도를 받고 힘을 주는 자세도 편했던 경우에만 볼 수 있어요.')
  }else{
    const def=bodyGuide.library[s.exercise],p=bodyGuide.parts[s.focus]
    const expected={hinge:'hamStretch',rotation:'abduct',hip1:'bridge',lumbar1:'bridge'}[s.task]||
      coachGuide.paths[s.task]?.branches.find(b=>b.label===s.phase)?.practice
    if(expected!==s.exercise)return block('답변한 순간과 연결된 운동을 찾지 못했어요.')
    if(!def||!p||!coachGuide.feedback[s.exercise]||!p.mobility.concat(p.strength).includes(s.exercise))
      return block('이 상황과 운동을 연결할 자료가 부족해요.')
    if(bodyHeld(s,s.exercise)||s.force===coachWithLoad||def.kind==='strength'&&s.force!=='편했어요')
      return block('힘을 쓰는 조건이나 관련 자세의 편안함을 확인하지 못했어요.')
    if(s.checks?.[s.exercise]!=='편했어요')return block('이 자세가 편했는지 확인되지 않아 보류했어요.')
  }
  return {exercise:s.exercise}
}
function coachResult(s){
  const out={area:s.area,activity:s.activity,phase:s.phase,conditions:s.conditions,other:s.other,directions:s.directions,
    involved:s.involved,exercise:s.title,did:s.did,sensation:s.sensation,adjustment:s.adjustment,response:s.response,
    baseline:s.baseline,after:s.after,note:record.note,previous:s.previous}
  if(s.lock||s.observation)out.decision=s.lock||s.observation
  return out
}
// Where each chain name sits on the schematic figure, in the body-map frame (x from the midline, y from the floor).
const chainSpots={
  '목':[0,1.38],'어깨뼈':[.1,1.2],'등 위쪽':[0,1.2],'어깨 관절':'shoulder','어깨':'shoulder','위팔':'upperarm','팔꿈치':'elbow',
  '아래팔':'forearm','손목':'wrist','손가락':'hand','허리':[0,.975],'골반':[0,.86],'고관절':'hip','고관절 앞쪽':'hip',
  '허벅지':'thigh','뒷벅지':'thigh','무릎':'knee','종아리':'shin','발목':'ankle','발':'foot','발가락':[.11,-.05]
}
function coachFigure(nodes,current){
  const c=bodyCenters,at=([x,y])=>[x.toFixed(3),(1.7-y).toFixed(3)].join(' ')
  const limb=keys=>[-1,1].map(s=>'M'+keys.map(key=>at([s*c[key][0],c[key][1]])).join('L')).join('')
  const bones='M'+at([0,1.42])+'L'+at([0,.84])+'M'+at([-c.shoulder[0],c.shoulder[1]])+'L'+at([c.shoulder[0],c.shoulder[1]])+
    'M'+at([-c.hip[0],c.hip[1]])+'L'+at([c.hip[0],c.hip[1]])+limb(['shoulder','elbow','wrist','hand'])+limb(['hip','knee','ankle'])+
    [-1,1].map(s=>'M'+at([s*c.ankle[0],c.ankle[1]])+'L'+at([s*.13,-.02])).join('')
  const spots=nodes.map(([name])=>[name,chainSpots[name]]).filter(([,spot])=>spot).map(([name,spot])=>[name,typeof spot==='string'?c[spot]:spot])
  if(spots.length<2)return null
  const figure=document.createElement('div')
  figure.className='link-figure'
  figure.setAttribute('aria-hidden','true')
  figure.innerHTML='<svg viewBox="-.42 0 .84 1.82"><circle class="head" cx="0" cy=".14" r=".09"/><path class="bones" d="'+bones+'"/>'+
    '<path class="route" d="M'+spots.map(([,spot])=>at(spot)).join('L')+'"/>'+
    spots.map(([name,spot])=>{const [x,y]=at(spot).split(' ');return '<circle class="'+(current&&current.includes(name)?'here':'spot')+'" cx="'+x+'" cy="'+y+'" r=".04"/>'}).join('')+'</svg>'
  return figure
}
function coachChain(parent,nodes,current){
  if(!nodes)return
  const map=bodyText(parent,'div','','link-map')
  const figure=coachFigure(nodes,current)
  if(figure)map.append(figure)
  const list=bodyText(map,'ol','','link-chain')
  list.setAttribute('aria-label','함께 움직이는 부위')
  for(const [name,role] of nodes){
    const item=bodyText(list,'li','')
    if(current&&current.includes(name))item.className='here'
    bodyText(item,'strong',name)
    bodyText(item,'span',role)
  }
}
function coachBasis(parent){
  const box=bodyText(parent,'p','설명의 바탕 · 전문가 검수 전이에요. ','link-basis')
  for(const [label,url] of coachGuide.wrapup.sources){
    const link=bodyText(box,'a',label+' ↗')
    link.href=url
    link.target='_blank'
    link.rel='noopener noreferrer'
  }
}
// Public videos where a practitioner works through a similar question. Links only: nothing from them drives the app's rules.
function coachVideos(parent,region){
  const ids=coachGuide.wrapup.videos?.regions[region]
  if(!ids)return
  const box=bodyText(parent,'details','','link-videos no-print')
  bodyText(box,'summary','전문가가 공개한 관련 영상 '+ids.length+'편')
  bodyText(box,'p','움직임 전문가가 비슷한 주제를 다룬 공개 영상이에요. 출연자의 자문이나 추천을 받은 것은 아니고, 영상 속 방법을 따라 하라는 뜻도 아니에요. 새 창에서 유튜브가 열려요.')
  for(const id of ids){
    const video=coachGuide.wrapup.videos.items[id],link=bodyText(box,'a','')
    link.href=video.url
    link.target='_blank'
    link.rel='noopener noreferrer'
    bodyText(link,'strong',video.about)
    bodyText(link,'span',video.channel+' · '+Math.floor(video.seconds/60)+'분'+(video.seconds%60?' '+video.seconds%60+'초':'')+'부터 ↗')
  }
}
function coachWrap(s,worse){
  const data=coachGuide.wrapup
  if(!data)return null
  const task=data.tasks[s.task]||{}
  const region=data.regions[s.wrist?'wrist':coachGuide.paths[s.task]?.region||pick.key]||{}
  const after=s.after||''
  const kind=worse||s.end==='stop'?'stop':s.end==='care'?'care':s.did==='시연만 봤어요'?'watched':
    after.startsWith('더 편')?'better':after.startsWith('비슷')?'same':after?'pending':
    s.did?'unclear':s.observation?'observe':s.end==='unknown'?'unknown':s.lock?'hold':'noted'
  const watch=task.watch||(s.recheck?'다음에 같은 일이 생기면 이 조건을 함께 적어 두세요. '+s.recheck:'다음에 같은 일이 생기면 무엇을 하던 중이었는지와 자세를 적어 두세요.')
  const again='‘저장한 기록’에서 ‘같은 상황 다시 기록’을 누르면 지난 결과와 나란히 볼 수 있어요.'
  const care='불편이 이어지거나 심해지면 운동을 더 찾지 말고 진료를 받아 보세요.'
  const texts={
    better:['같은 조건에서 처음보다 편했다고 기록했어요. 한 번 비교한 결과라서 운동 효과로 단정하기는 일러요.',
      ['같은 조건에서 한두 번 더 비교해 보세요. '+again,watch]],
    same:['같은 조건에서 비슷했다고 기록했어요. 이 연습이 맞지 않는다는 뜻은 아니에요. 다른 조건이 영향을 줬을 수도 있어요.',
      ['횟수나 범위를 늘려서 확인하지 않아요. 같은 조건에서 한 번 더 비교해 보세요.',watch,care]],
    pending:['연습할 때의 느낌만 기록했어요. 생활 동작에서 달라졌는지는 아직 비교하지 않았어요.',
      ['같은 상황을 다시 겪은 뒤 비교해 주세요.'+(s.recheck?' 비교할 조건은 '+s.recheck+'예요.':''),'기록을 저장해 두세요. '+again]],
    watched:['시연만 보고 직접 하지는 않았어요. 운동한 기록으로 남지 않아요.',
      ['직접 해 본다면 편한 범위에서 천천히 3~5번만 하고 느낌을 기록해 주세요.',watch]],
    unclear:['연습에서 느낌을 구별하기 어려웠어요. 반복해서 확인하지 않고 여기서 마쳤어요.',
      ['같은 연습을 여러 번 되풀이하지 않아요.','수업이나 상담에서 자세를 직접 봐 달라고 요청해 보세요.',care]],
    observe:['운동은 고르지 않고 불편했던 순간만 구분했어요.',[watch,care]],
    hold:['이번에는 운동을 보류했어요.',[watch,care]],
    noted:['여기까지 본 내용만 남겼어요. 운동은 고르지 않았어요.',[watch,care]],
    unknown:['어느 순간인지 아직 분명하지 않아서 기억나는 상황만 남겼어요.',
      ['다음에 같은 불편이 생기면 무엇을 하던 중이었는지, 어떤 자세였는지, 얼마나 오래 했는지를 적어 두세요.','그 메모를 보고 다시 기록하면 순간을 고르기 쉬워요.',care]],
    care:['운동보다 진료 상담이 먼저인 상황으로 기록했어요.',
      ['아픈 동작을 다시 해 보거나 운동으로 확인하지 않아요.','정형외과나 재활의학과 같은 의료기관에서 상담할 때 이 메모를 보여 주세요.','갑자기 심해지거나 힘이 빠지고 감각이 달라지면 바로 진료를 받으세요.']],
    stop:['불편이 생겨 중단했어요.',
      ['이 운동은 더 하지 않아요.','불편이 가라앉지 않거나 저림, 힘 빠짐이 있으면 진료를 받으세요.']]
  }
  const [result,next]=texts[kind]
  const medical=kind==='care'||kind==='stop'
  const ask=[]
  if(s.activity)ask.push('‘'+s.activity+'’ 상황'+(s.phase&&s.phase!==s.activity?'(‘'+s.phase+'’)':'')+'에서 불편했어요. 이 동작을 같이 봐 주실 수 있나요?')
  if(!medical&&(task.ask||region.ask))ask.push(task.ask||region.ask)
  ask.push(medical?'어떤 확인이나 검사가 필요한가요? 그동안 피해야 할 동작이 있나요?':
    ['better','same','pending','watched'].includes(kind)&&s.title?'‘'+s.title+'’ 연습을 계속해도 될까요? 횟수와 범위는 어떻게 잡으면 좋을까요?':
    kind==='unknown'?'어떤 상황을 기록해 오면 확인하기 쉬울까요?':'지금 해도 되는 움직임과 피해야 할 움직임을 알려 주실 수 있나요?')
  return {kind,result,link:task.link||region.link,chain:task.chain||region.chain,region:s.wrist?'wrist':coachGuide.paths[s.task]?.region||pick.key,next:next.filter(Boolean),ask}
}
function coachOpen(initial='',wrist=null,consult=false){
  const area=record.area
  const back=()=>wrist?wrist.back():choose(pick)
  const paths=coachGuide.paths
  let s,previous
  function remember(revisit){
    const snapshot={...s,results:{...s.results},checks:{...s.checks}}
    const prior=previous
    previous=()=>{
      s={...snapshot,results:{...snapshot.results},checks:{...snapshot.checks}}
      previous=prior
      revisit()
    }
  }
  const field=(tag,label,cls,parent=panel)=>bodyText(parent,tag,label,cls)
  const option=(label,action,cls='choice')=>button(label,action,cls)
  const nav=(action,label='← 답변 수정')=>option(label,action,'lite')
  const noteOnly=()=>nav(()=>finish(),'여기까지 메모하기')
  function clear(){
    previous=null
    answers=[]
    hidden.clear()
    record={area,note:record.note}
    s={area,wrist,results:{},checks:{},task:'',phase:'',other:'',conditions:''}
    if(consult){
      s.lock='반복되는 불편은 진료를 먼저 받아보세요. 상담할 상황만 남겼어요.'
      s.end='care'
    }
  }
  function participants(key,task=s.task){
    const source=paths[task==='hinge'?'thigh2':task]
    const linked=s.exercise&&source?.branches.find(b=>b.practice===s.exercise&&b.label===s.phase)
    const related=linked||(s.exercise&&source?.branches.find(b=>b.practice===s.exercise&&b.focus===key))
    return [key,...(related?.participants||[]).filter(k=>k!==key)]
  }
  function page(title,desc,scene='',step=1,focus='',at,adjust=false){
    const label=[s.area,s.activity].filter(Boolean).join(' · ')
    if(wrist){
      wrist.page(label,title,desc,scene,step,adjust)
    }else{
      const clip=scene.startsWith('base:')?scene.slice(5):scene?'body_'+scene.split(':').pop():''
      render('guided',step,label,title,desc,clip)
      if(clip&&!flat){
        const id=clip.slice(5)
        const move=bodyGuide.library[id]
        viewer.guide()
        if(at!==undefined)viewer.seek(at)
        const token=panel.firstChild
        if(focus)highlight(focus,token)
        if(adjust&&move){
          $('stage').dataset.correct=id
          viewer.seek(alternatingMoves.has(id)?.25:.42)
        }
      }
    }
    panel.classList.add('coach')
    panel.dataset.task=s.task
    if(matchMedia('(max-width:850px)').matches)window.scrollTo(0,document.querySelector('main').offsetTop)
    if(!flat&&scene&&typeof viewMovement==='function')motionTools(focus,step,scene)
    if(s.phase&&s.activity&&step!==3){
      const path=field('div','','choice-path')
      const eyebrow=panel.querySelector('.eyebrow')
      eyebrow.textContent=s.area
      eyebrow.after(path)
      field('span',s.activity,null,path)
      if(s.phase!==s.activity)field('strong',s.phase,null,path)
    }
    if(wrist&&s.directions&&step===1){
      panel.querySelector('h1').before(directionAnswers(panel))
    }
    if(consult)field('p','상담 준비 중이에요. 동작을 따라 하지 말고 상황만 남겨요.','coach-hint')
  }
  function directionAnswers(parent){
    const history=field('div','','coach-answers',parent)
    history.setAttribute('aria-label','앞에서 확인한 방향')
    const answers=Object.entries(s.directionAnswers)
    if(answers.length===2)history.classList.add('both')
    for(const [k,n] of answers){
      const d=wristGuide.directions[k]
      const line=field('div',d.name,null,history)
      field('strong',['편했어요','불편했어요','모르겠어요'][n],['easy','hard','unsure'][n],line)
      if(flat||!wristModel||typeof viewMovement!=='function'||$('wrist-player').hidden||answers.length!==2)continue
      const entries=d.groups.map(id=>({key:wristStructures[id],name:wristGuide.muscles[id].name})).filter(item=>muscles[item.key]?.modeled)
      if(!entries.length)continue
      const link=field('button','근육 '+entries.length+'개 보기 ↗',null,line)
      link.setAttribute('aria-haspopup','dialog')
      link.setAttribute('aria-label',d.name+'에 참여하는 근육 보기')
      link.onclick=()=>viewMovement(true,entries,'recall',null,d.name)
    }
    return history
  }
  function motionTools(focus,step,scene){
    const prefix=wrist?'wrist-':''
    const open=$(prefix+'study-open'),muscle=$(prefix+'study-muscle')
    const ids=wrist&&wristGuide.directions[wristScene?.cutaway]?.groups
    const keys=wrist?wristScene?.anatomy||[]:focus?participants(focus):[]
    const entries=ids?ids.map(id=>({key:wristStructures[id],name:wristGuide.muscles[id].name})):
      keys.map(key=>({key,name:muscles[key]?.label}))
    const modeled=entries.filter(item=>muscles[item.key]?.modeled)
    if(wrist?$('wrist-player').hidden:$('controls').hidden)return
    const contrast=step===1&&!s.exercise&&(wrist||scene.startsWith('compare:'))&&studyContrasts.find(([ids])=>ids.includes(scene.split(':').pop()))
    open.textContent=contrast?contrast[1]+' 비교':'자세 비교'
    open.hidden=false
    open.setAttribute('aria-haspopup','dialog')
    function view(tab){
      const active=wrist?wristStructures[wristScene?.focus]:panel.dataset.highlight
      const ordered=modeled.slice().sort((a,b)=>Number(b.key===active)-Number(a.key===active))
      viewMovement(!!wrist,ordered,tab,contrast)
    }
    open.onclick=()=>view(contrast?'contrast':'motion')
    if(modeled.length){
      muscle.hidden=false
      muscle.setAttribute('aria-haspopup','dialog')
      muscle.onclick=()=>view('anatomy')
    }
    if(step===2){
      const info=currentInfo()
      const reason=field('details','','action-reason')
      const focusBox=field('summary','','action-focus',reason)
      focusBox.setAttribute('aria-label',info.anchor+' · 이 연습을 보는 이유')
      field('span','볼 곳',null,focusBox)
      field('strong',info.anchor,null,focusBox)
      if(modeled.length)field('span',modeled[0].name+(modeled.length>1?' 외 '+(modeled.length-1):''),'focus-name',focusBox)
      field('span','이유','reason-toggle',focusBox)
      if(s.conditions&&!s.why?.includes(s.conditions))field('div',s.conditions,'reason-history',reason)
      if(s.directions){
        field('div','앞에서 확인한 손목 방향','reason-history',reason)
        directionAnswers(reason)
      }
      if(s.why)field('p',s.why,null,reason)
    }
  }
  function highlight(key,token){
    if(flat||!muscles[key]?.modeled)return
    panel.dataset.highlight=key
    prepareDetails(key).then(ok=>{
      if(!token.isConnected||panel.dataset.highlight!==key)return
      if(ok)viewer.guide(key)
      else $('status').textContent='근육 그림을 열지 못했어요. 아래 설명에서 위치와 역할을 확인해 주세요.'
    })
  }
  function block(reason,edit,kind='hold'){
    const revisit=previous
    s.lock=reason
    s.end=kind
    page(kind==='care'?'진료 상담을 먼저 받아 보세요':'여기까지 확인했어요',reason)
    option('정리와 다음 행동 보기',()=>finish(),'primary')
    if(revisit)nav(revisit,'← 직전 답변 수정')
    if(edit)nav(edit,revisit?'← 상황 다시 선택':'← 답변 수정')
    nav(back,'← 위치부터 다시 확인')
  }
  function unknown(edit){
    block('정확히 기억나지 않아도 괜찮아요. 아픈 동작을 다시 해 보지 말고 기억나는 상황만 남겨요.',edit,'unknown')
  }
  function finish(worse=false){
    record=coachResult(s)
    const wrap=coachWrap(s,worse)
    if(wrap){
      record.next=wrap.next.join('\n')
      record.questions=wrap.ask.join('\n')
    }
    const allowResume=!!s.did&&!s.lock&&s.did!=='시연만 봤어요'&&!worse
    const settings={coach:true,allowResume,reference:s.recheck,wrap}
    if(wrist)wrist.summary(settings)
    else summary(settings)
    if(worse)openAdvice()
    else if(!s.lock)nav(menu,'← 상황부터 다시 선택')
  }
  function menu(){
    clear()
    if(wrist)return wristMenu()
    const key=pick.key
    page('어떤 일을 할 때였어요?','가장 신경 쓰였던 순간 하나를 골라 주세요. 지금 동작을 따라 할 필요는 없어요.')
    if(key==='lumbar'||key==='thigh'&&pick.zone==='back')option('몸을 숙이거나 뒷벅지가 당길 때',()=>history('back'))
    if(key==='hip'||key==='thigh'&&['proximal','inner'].includes(pick.zone))option('골반 앞쪽이 접히거나 안쪽이 찝힐 때',()=>pick.side==='가운데'?pickHipSide(pick.side):history('hip'))
    for(const [id,path] of Object.entries(paths)){
      if(path.region!==key)continue
      if(key==='hip'&&pick.side==='가운데'&&id!=='hip1')continue
      option(path.activity,()=>pickTask(id))
    }
    if(['knee','hip','lumbar'].includes(key)){
      if(key==='hip'&&pick.side==='가운데')nav(back,'좌우를 골라 한쪽 다리 동작 보기')
      if(key==='knee')option('의자에서 일어날 때',()=>pickTask('hip1'))
      else option('의자에 다시 앉을 때',()=>pickTask('knee1',1))
    }
    option('딱히 모르겠어요',()=>unknown(menu),'lite')
    nav(back,'← 위치 다시 확인')
  }
  function explain(key,task=s.task){
    const part=bodyGuide.parts[key]
    if(!part)return
    const keys=participants(key,task)
    s.involved=keys.map(k=>muscles[k].label+' · '+bodyGuide.parts[k].action).join('\n')
    const box=field('details','','coach-info')
    field('summary',muscles[key].label+(keys.length>1?' 외 '+(keys.length-1)+'개':'')+' · 왜 이 부위를 보나요?',null,box)
    const link=coachGuide.wrapup?.tasks[task]?.link||coachGuide.wrapup?.regions[paths[task]?.region]?.link
    if(link){
      coachChain(box,coachGuide.wrapup.tasks[task]?.chain||coachGuide.wrapup.regions[paths[task]?.region]?.chain,record.area)
      field('p',link,'coach-link',box)
      coachBasis(box)
      coachVideos(box,wrist?'wrist':paths[task]?.region||pick.key)
    }
    const detail=field('div','',null,box)
    function describe(k){
      const current=bodyGuide.parts[k],route=current.route
      detail.replaceChildren()
      field('p',current.landmark+' · '+current.action,null,detail)
      field('small','붙는 곳 · '+route.start+'에서 '+route.end+'까지\n지나는 관절 · '+route.joints,'route-line',detail)
      if(keys.length===1)field('p','함께 살펴볼 곳 · '+muscles[route.peer].label+' · '+bodyGuide.parts[route.peer].action,null,detail)
      if(s.exercise&&current.scope?.[s.exercise])field('p',current.scope[s.exercise],null,detail)
    }
    if(keys.length>1){
      const tabs=bodyButtons(box,keys.map(k=>[k,muscles[k].label]),key,k=>{
        for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',keys[i]===k)
        highlight(k,box)
        const name=panel.querySelector('.focus-name')
        if(name)name.textContent=muscles[k].label
        describe(k)
      },'coach-tabs coach-peers')
      detail.before(tabs)
    }
    describe(key)
    field('small','같은 관절에서 서로 다른 역할을 하는 근육들이에요. 표시한 곳이 불편한 원인을 특정할 수는 없어요.',null,box)
    coachAtlas(box,task)
  }
  function explainWrist(){
    const context=wristGuide.contexts[s.task]
    const lines=Object.keys(s.results).filter(k=>wristGuide.directions[k]&&s.results[k]!==2).map(k=>{
      const d=wristGuide.directions[k]
      return d.name+' · '+d.groups.map(key=>wristGuide.muscles[key].name).join(', ')
    })
    if(!context||!lines.length)return
    s.involved=lines.join('\n')
    const box=field('details','','coach-info')
    field('summary','이 움직임에 어떤 근육이 쓰이나요?',null,box)
    field('p',context.why,null,box)
    for(const line of lines)field('p',line,null,box)
    const ids=new Set(Object.keys(s.results).flatMap(k=>s.results[k]===2?[]:wristGuide.directions[k]?.groups||[]))
    for(const id of ids){
      const detail=field('details','',null,box)
      field('summary',wristGuide.muscles[id].name+'의 위치와 역할',null,detail)
      field('p',wristGuide.muscles[id].detail,null,detail)
    }
    field('small','참여하는 근육을 보여 줘요. 어느 근육이 원인인지, 어느 지점을 눌러야 하는지 알 수는 없어요.',null,box)
    coachAtlas(box,s.task)
  }
  function pickTask(id,automatic){
    clear()
    const path=paths[id]
    s.task=id
    s.activity=path.activity
    s.recheck=path.recheck
    if(id==='lumbar1'||id==='hip1')return chair()
    const show=(i=0,again=false)=>{
      const b=path.branches[i]
      page(again?'둘 중 어느 쪽이 더 가까웠어요?':path.question,'보기로 차이를 먼저 살펴보고, 기억나는 쪽으로 답해 주세요.',b.scene,1,'',b.at)
      const views=path.branches.map((v,j)=>[j,v.label])
      if(path.branches[0].scene!==path.branches[1].scene||b.at!==undefined){
        bodyButtons(panel,views.map(([j])=>[j,path.branches[j].tab]),i,j=>show(j,again),'coach-tabs')
        field('p','지금 보는 구간 · '+b.label,'coach-hint')
      }
      for(const [j,label] of views)option(label,()=>chooseBranch(j))
      nav(()=>again?unknown(()=>pickTask(id)):show(1,true),'잘 모르겠어요')
      nav(menu,'← 다른 상황 선택')
    }
    function chooseBranch(i){
      remember(()=>show(i))
      const b=path.branches[i]
      s.phase=b.label
      s.scene=b.scene
      s.at=b.at
      s.why=path.message
      if(id==='thigh2'&&i===1)return history('back')
      if(id==='knee1'){
        if(i===1)return seated()
        s.activity='계단 내려가기'
        s.recheck='같은 단 높이·난간·지지한 다리'
      }
      if(id==='hip3'||id==='lumbar3'||id==='thigh3')return guardHip(()=>ready(b))
      if(id==='shoulder3')return ask('무엇을 밀었어요?',[
        ['문처럼 가벼운 물체',()=>{s.conditions='가벼운 물체 밀기';ready(b)}],
        ['바벨이나 무거운 물체',()=>block('무게를 다시 들어 확인하지 마세요. 당시 자세와 구간만 남겨요.',menu)]
      ],menu)
      if(id==='shoulder1'&&b.practice)return ask('맨손으로 팔을 앞쪽으로 들 때는 편했어요?',[
        ['편했어요',()=>ready(b)],['불편했어요',()=>block('팔을 드는 방향이 겹쳐 벽에서 올리기도 보류했어요.',menu)]
      ],menu)
      ready(b)
    }
    function ready(b){
      if(!b.practice){
        s.why=b.observe||path.message
        return observe(b.focus||path.muscles[0])
      }
      candidate(b.practice,b.focus)
    }
    if(automatic!==undefined)chooseBranch(automatic)
    else show()
  }
  function ask(question,choices,edit,desc='기억나는 경험으로 답해 주세요. 아픈 동작을 다시 해 볼 필요는 없어요.'){
    page(question,desc,s.scene)
    for(const [label,fn] of choices)option(label,()=>{
      remember(()=>ask(question,choices,edit,desc))
      fn()
    })
    nav(()=>unknown(edit),'잘 모르겠어요')
    nav(previous||edit)
  }
  function guardHip(next){
    ask('앞쪽이 깊게 찝히거나 아프게 걸린 적이 있나요?',[
      ['찝히거나 걸리고 잠겼어요',()=>block('운동이나 재확인을 멈추고 진료를 먼저 받으세요. 어느 때였는지 메모할 수 있어요.',undefined,'care')],
      ['그런 느낌은 없었어요',next]
    ],menu)
  }
  function observe(key){
    s.observation='관찰만 했어요. '+s.why
    page('먼저 이 차이를 살펴봐요',s.why,s.scene,1,key,s.at)
    option('정리와 다음 행동 보기',()=>finish(),'primary')
    if(s.task==='forearm2')option('마우스를 쓸 때 받침 위치 비교',()=>openWrist(null,display=>{
      const compare=scene=>{
        display(s.area,'팔을 어디에 받치고 있었나요?','그때의 받침 위치만 구별해요. 모서리로 손목을 눌러 보지 마세요.',scene,1)
        panel.classList.add('coach')
        $('wrist-stop').onclick=()=>block('시연을 중단했어요. 불편한 동작을 다시 하지 마세요.')
        const rows=[['desk','손목 가까이'],['supported','아래팔까지']]
        bodyButtons(panel,rows,scene,compare,'coach-tabs')
        option('이 위치를 함께 기록',()=>{
          s.conditions='책상 지지 · '+rows.find(row=>row[0]===scene)[1]
          finish()
        },'primary')
        nav(()=>observe(key),'← 관찰로 돌아가기')
      }
      compare('desk')
    }))
    if(key)explain(key)
    else{
      const info=field('details','','coach-info')
      field('summary','왜 한 근육을 고르지 않나요?',null,info)
      field('p','관절을 접은 각도에 따라 주변 근육이 회전에 기여하는 방식이 달라져요. 무릎과 발이 움직인 방향만 기록해요.',null,info)
      bodyLink(info,'고관절 굽힘과 회전에 관한 연구','https://pubmed.ncbi.nlm.nih.gov/10327003/')
      coachAtlas(info,s.task)
    }
    nav(menu)
  }
  function seated(){
    s.activity='의자에 앉기'
    s.scene='body:sitStand'
    s.recheck='같은 의자 높이·손 지지·내려앉는 순간'
    s.why='의자에 다시 앉는 구간을 봐요. 일어설 때와 내려앉을 때는 따로 기록해요.'
    s.at=.79
    observe('vastus')
  }
  function chair(){
    s.activity='의자에서 일어나기'
    s.scene='body:sitStand'
    s.recheck='의자 높이·손 지지·발 위치·앉아 있던 시간'
    const moments=['앞으로 기울일 때','엉덩이가 의자에서 떨어질 때','몸을 펴는 중']
    function part(i=1){
      const times=[.12,.21,.35]
      page('언제 가장 신경 쓰였어요?','시점을 바꿔 같은 의자에서 일어나는 순서를 확인해요.',s.scene,1,'',times[i])
      bodyButtons(panel,[[0,'기울이기'],[1,'일어나기'],[2,'몸 펴기']],i,part,'coach-tabs')
      option('이 순간이에요 · '+moments[i],()=>{
        remember(()=>part(i))
        s.phase=moments[i]
        s.at=times[i]
        ask('일어날 때 손을 짚었어요?',[
          ['손을 짚었어요',()=>effort(true)],['손을 쓰지 않았어요',()=>effort(false)]
        ],()=>pickTask(s.task))
      },'primary')
      option('앉는 중이었어요',()=>pickTask('knee1',1))
      nav(()=>unknown(menu),'구분하기 어려워요')
      nav(menu,'← 다른 상황 선택')
    }
    function effort(hand){
      s.conditions=hand?'손을 짚고 일어남':'손 지지 없이 일어남'
      ask('그 순간 어떤 느낌이었나요?',[
        ['힘이 많이 들었어요',()=>{
          if(s.at===.12){
            s.why='몸이 앞으로 기울어지는 구간이에요. 엉덩이를 펴는 연습과 구별해서 손 지지와 앉은 시간을 남겨요.'
            return observe('lumbar')
          }
          s.why=paths.hip1.message
          candidate('bridge','maximus')
        }],
        ['아프거나 걸렸어요',()=>block('아팠던 동작을 다시 하지 마세요. 불편했던 순간과 지지 방식을 남기고 진료 때 보여 주세요.',undefined,'care')]
      ],()=>pickTask(s.task))
    }
    part()
  }
  function history(type){
    clear()
    const backTask=type==='back'
    s.task=backTask?'hinge':'rotation'
    s.activity=backTask?'몸 숙이기':'고관절 앞쪽 움직임'
    const options=backTask?{
      thigh:['숙일 때 뒷벅지 당김'],knee:['무릎을 펴면 더 당김'],arch:['허리를 세울 때'],load:['덤벨·바벨을 들 때'],pinch:['사타구니도 찝힘'],other:['구분하기 어려움']
    }:{
      seated:['앉거나 깊이 접을 때'],lifting:['무릎을 들어 올릴 때'],inward:['허벅지를 안으로 돌릴 때'],outward:['허벅지를 밖으로 돌릴 때'],catching:['아프게 걸리거나 잠김'],other:['구분하기 어려움']
    }
    const edit=()=>history(type)
    page(backTask?'숙일 때 언제 불편했어요?':'어떤 순간이 기억나세요?','해당하는 상황을 모두 선택하세요. 기억이 모호하면 운동을 건너뛸 수 있어요.')
    multi(options,items=>{
      s.other=items.map(i=>options[i][0]).join(' · ')
      if(items.includes('pinch')||items.includes('catching'))return block('앞쪽 찝힘이나 아픈 걸림이 함께 있어요. 더 깊이 숙이거나 비틀어 확인하지 말고 진료를 먼저 받으세요.',edit,'care')
      if(items.includes('other'))return unknown(edit)
      const ids=items.filter(k=>k!=='knee'||!items.includes('thigh'))
      primary(options,ids,edit,id=>{
        s.phase=options[id][0]
        s.other=items.filter(k=>k!==id).map(k=>options[k][0]).join(' · ')
        if(!backTask)return rotation(id,edit)
        s.scene='compare:hinge'
        s.recheck='같은 깊이·무릎 각도·손 지지·맨손 여부'
        if(id==='load')return ask('무게를 들고 있을 때만 그랬어요?',[
          ['무게를 들고 버틸 때만',()=>block('중량을 들어 재현하지 마세요. 무게와 유지 시간은 별도 메모에 남겨요.',edit)],
          ['맨손으로 숙일 때도',()=>{s.other=[s.other,s.phase].filter(Boolean).join(' · ');s.phase='맨손으로 숙일 때';hinge(edit)}]
        ],edit)
        if(id==='arch'){
          s.why='몸을 일으키는 부분과 숙인 채 버티는 상황은 구분해요. 허리를 억지로 더 젖히지 마세요.'
          s.at=.79
          return observe('lumbar_multifidus')
        }
        hinge(edit)
      })
    })
    nav(menu,'← 다른 상황 선택')
  }
  function multi(options,done){
    const selection=new Set()
    patternOptions(options,selection,()=>{
      next.disabled=!selection.size
      next.textContent='선택한 상황 확인'+(selection.size?' · '+selection.size+'개':'')
      next.setAttribute('aria-label',next.textContent)
    })
    const next=option('선택한 상황 확인',()=>done(Object.keys(options).filter(k=>selection.has(k))),'primary confirm-cases')
    next.disabled=true
  }
  function primary(options,ids,edit,done){
    if(ids.length===1)return done(ids[0])
    page('이번에 비교할 일 하나를 골라 주세요.','나머지도 메모에 남겨요. 연습 후에는 지금 고른 일만 비교해요.')
    for(const id of ids)option(options[id][0],()=>done(id))
    nav(edit)
  }
  function hinge(edit,i=0){
    const scenes=['compare:hinge','compare:hingeSoft']
    s.scene=scenes[i]
    page('무릎을 조금 더 굽히면 어땠어요?','비슷한 깊이에서 맨손으로 숙였던 때를 떠올리세요. 억지로 허리 아치를 만들지 마세요.',s.scene,1,'semitendinosus',.46)
    bodyButtons(panel,[[0,'살짝 굽힘'],[1,'조금 더 굽힘']],i,j=>hinge(edit,j),'coach-tabs')
    option('뒷벅지 당김이 줄었어요',()=>{
      remember(()=>hinge(edit,i))
      s.conditions='맨손으로 숙일 때 무릎을 더 굽히면 뒷벅지 당김이 줄었음'
      s.why='같은 깊이에서 무릎 각도를 바꾸니 당김이 줄었다고 했어요. 뒷벅지 근육은 고관절과 무릎을 함께 지나기도 해요. 누워서 허벅지를 받치고 무릎 각도만 달라지는 모습을 봐요.'
      candidate('hamStretch','semitendinosus')
    })
    option('비슷했어요',()=>{
      remember(()=>hinge(edit,i))
      s.why='무릎 각도에 따라 차이가 분명하지 않았어요. 뒷벅지가 짧아서 생긴 문제라고 볼 수는 없어요.'
      observe('semitendinosus')
    })
    option('아프거나 저렸어요',()=>{remember(()=>hinge(edit,i));block('더 늘리거나 반복하지 말고 상담할 상황을 남겨요.',undefined,'care')},'choice danger')
    nav(()=>unknown(edit),'기억나지 않아요')
    nav(edit)
  }
  function rotation(id,edit){
    s.recheck='같은 쪽·좌석 높이·앉은 시간·움직임 방향'
    if(id==='inward'||id==='outward'){
      const inward=id==='inward'
      s.scene=inward?'compare:hipIn':'compare:hipOut'
      const direction=inward?'바깥쪽으로':'반대쪽 발 가까이로'
      s.why='앉아 무릎 위치를 유지하면 허벅지와 발은 서로 반대 방향으로 움직여요. 방향만으로 어느 근육이 문제인지 정하기 어려워요.'
      return ask('앉아 있을 때 발이 '+direction+' 갔나요?',[
        ['네, 이 방향이에요',()=>{s.conditions='앉아서 발이 '+direction+' 이동';observe()}],
        ['다른 방향이었어요',edit]
      ],edit,'앉은 자세의 방향만 보여 드려요. 끝까지 돌려 확인하지 마세요.')
    }
    s.scene='body:hipMarch'
    if(id==='seated')return ask('의자에 앉는 중이었나요?',[
      ['내려앉는 도중',()=>{s.phase='의자에 내려앉을 때';seated()}],
      ['앉아서 시간이 지나고',()=>{s.why='앉아 있던 시간과 좌석 높이를 적어 주세요. 그림은 접힘 방향만 보여 줘요.';observe('iliacus')}]
    ],edit)
    ask('어느 다리 쪽이었나요?',[
      ['들어 올리던 다리',()=>{
        s.why='앞쪽을 더 깊게 접지 않고, 옆으로 누워 다리를 벌리는 다른 방향이 평소 편했는지 구분해요.'
        guardHip(()=>candidate('abduct','medius'))
      }],
      ['딛고 있던 다리',()=>{s.scene='compare:stance';s.why='서서 딛는 쪽과 앉아서 드는 쪽을 구별해요. 지지했던 다리와 난간 사용을 기록해요.';observe('medius')}]
    ],edit)
  }
  function wristMenu(){
    const options={desk:['마우스나 키보드'],wheel:['운전대 오래 잡기'],training:['벤치프레스·덤벨'],twist:['뚜껑이나 손잡이 돌리기'],grasp:['물건 쥐고 들기'],load:['손바닥 짚기'],thumb:['휴대폰 엄지 사용'],stiff:['가볍게 움직일 때'],turn:['손바닥 뒤집기'],circle:['손목 원 그리기'],other:['구분하기 어려움']}
    page('평소 어떤 일을 할 때였어요?','기억나는 상황을 골라 주세요. 여러 개라면 이번에 비교할 일을 하나 정해요.')
    multi(options,items=>{
      if(items.includes('other'))return unknown(menu)
      primary(options,items,menu,id=>{
        s.other=items.filter(k=>k!==id).map(k=>options[k][0]).join(' · ')
        s.task=id
        s.activity=options[id][0]
        if(id==='wheel'||id==='turn'||id==='circle')return wristObservation(id)
        s.recheck=coachGuide.conditions[id]
        const context=wristGuide.contexts[id]
        const preview=scene=>{
          page(context.question,'평소를 떠올리며 답해 주세요. 따라 하거나 힘을 줄 필요는 없어요.',scene)
          if(id==='desk')bodyButtons(panel,[['desk','모서리 근처'],['supported','아래팔 지지']],scene,preview,'coach-tabs')
          context.paths.forEach((path,i)=>option(path.label,()=>{
            remember(()=>preview(scene))
            s.variant=i
            s.phase=path.label
            s.why=path.why
            s.scene={desk:i?'supported':'desk',training:i?'weight':'bench',twist:'up',grasp:'curl',load:'extend',thumb:'spread',stiff:i?'ulnar':'flex'}[id]
            if(id==='training')return equipment(i)
            if(id==='desk'){
              if(i===0)return ask('받침이 달랐던 날도 기억나세요?',[
                ['아래팔을 받쳤던 적이 있어요',()=>{s.conditions='받침을 바꿔 본 적 있음';wristDirection()}],
                ['다른 받침은 써 보지 않았어요',()=>block('손목의 한 지점과 아래팔을 넓게 받치는 모습만 비교해요. 실제 사용 시간과 지지를 메모해 두세요.',menu)]
              ],menu)
              return ask('팔을 받친 상태에서 언제였어요?',[
                ['계속 쥐고 있을 때',()=>{s.conditions='계속 쥐고 있을 때';wristDirection()}],
                ['손가락을 움직일 때',()=>{s.conditions='손가락을 움직일 때';s.skipFingers=true;wristDirection()}]
              ],menu)
            }
            wristDirection()
          }))
          nav(()=>unknown(menu),'잘 모르겠어요')
          nav(menu)
        }
        preview(id==='desk'?'desk':'')
      })
    })
    nav(back,'← 위치 다시 확인')
  }
  function equipment(i){
    const items=i?[['weight','굽히기'],['reverse','펴기']]:[['bench','손목'],['upperarm','위팔'],['shoulder','어깨'],['chest','가슴']]
    const watch=id=>{
      page(i?'덤벨과 손목 각도':'바를 받치는 위치','기구 동작을 관찰하는 예시예요. 무게를 들어 시험하지 마세요.',id)
      bodyButtons(panel,items,id,watch,'coach-tabs')
      const focus=id==='bench'?'wrist':id
      const detail=i?'아래팔은 받치고 손목 각도가 달라지는 모습이에요. 바를 받치고 각도를 유지할 때와 구분해요.':
        wristGuide.lessons.regions[focus][1]
      field('p',detail,'case-focus')
      if(id==='bench')field('small','아래 두 장면에서 바 중심을 나타내는 원과 아래팔 점선의 간격을 비교해 보세요.','coach-hint')
      option('무게 없이 편했던 방향 확인',wristDirection,'primary')
      noteOnly()
      nav(menu)
    }
    watch(items[0][0])
  }
  function wristObservation(id){
    const group=id==='wheel'?[['wheel','오래 쥐는 동안'],['turnWheel','핸들을 돌릴 때']]:id==='turn'?[['up','손바닥이 위로'],['down','손바닥이 아래로']]:[['flex','손바닥 쪽'],['extend','손등 쪽'],['ulnar','새끼손가락 쪽'],['radial','엄지 쪽']]
    const watch=scene=>{
      page('어느 순간이 떠오르세요?',id==='wheel'?'정차한 상황을 떠올려 주세요. 운전 중에는 확인하지 마세요.':'기억나는 방향만 구분해요. 다시 돌려 확인하지 마세요.',scene)
      bodyButtons(panel,group,scene,watch,'coach-tabs')
      option('이 순간을 기록하기',()=>{
        s.phase=group.find(x=>x[0]===scene)[1]
        s.conditions=id==='wheel'?'운전대 · 지지 시간과 회전 구분':'빈손 방향 관찰'
        finish()
      },'primary')
      nav(()=>unknown(menu),'모르겠어요')
      nav(menu)
    }
    watch(group[0][0])
  }
  function wristDirection(){
    const context=wristGuide.contexts[s.task]
    const first=s.task==='stiff'?(s.variant?'ulnar':'flex'):s.task==='twist'?'up':s.task==='load'?'extend':wrist.edge===0?'ulnar':wrist.edge===2?'radial':wrist.face==='back'?'extend':'flex'
    const reverse={up:'down',down:'up',flex:'extend',extend:'flex',radial:'ulnar',ulnar:'radial'}
    const pair=[first,reverse[first]]
    function check(i){
      const id=pair[i],d=wristGuide.directions[id]
      page(d.name+'는 어땠어요?','지금 따라 하지 말고 평소 빈손일 때를 떠올리세요.',id)
      const heading=panel.querySelector('h1')
      const count=field('span',(i+1)+' / 2','direction-count',heading)
      heading.prepend(count)
      const answer=value=>{
        remember(()=>check(i))
        s.results[id]=value
        s.directionAnswers={...s.results}
        s.directions=Object.entries(s.directionAnswers).map(([k,n])=>wristGuide.directions[k].name+' · '+['편했어요','불편했어요','모르겠어요'][n]).join('\n')
        if(!i)return check(1)
        if(!Object.values(s.results).includes(0))return block('편했다고 확인된 방향이 없어 운동은 보류했어요.',menu)
        const r=wristRoute(wrist.face,wrist.edge,s.results,s.task,s.variant)
        if(r.conflict)return block('방향과 상황에 대한 답이 엇갈려요. 지금 다시 움직여 확인하지 마세요.',menu)
        const options=r.path.order.filter(k=>(r.choices.includes(k)||r.pending.includes(k))&&!(s.skipFingers&&['curl','spread'].includes(k)))
        if(s.variant===1&&(s.task==='stiff'||s.task==='desk'&&!s.skipFingers))return wristGoal(options.filter(k=>k==='spread'),context)
        if(s.task==='training'&&!s.variant&&!s.skipFingers)options.sort((a,b)=>Number(b==='spread')-Number(a==='spread'))
        if(r.choices.includes('hold'))options.push('hold')
        wristGoal(options,context)
      }
      const replies=field('div','','quick-replies')
      replies.append(option('편했어요',()=>answer(0)),option('불편했어요',()=>answer(1)),nav(()=>answer(2),'잘 모르겠어요'))
      field('small',d.hint,'coach-hint')
      const musclesBox=field('details','','coach-info')
      field('summary','이 방향에 참여하는 근육 '+d.groups.length+'개',null,musclesBox)
      const detail=field('p','근육을 고르면 위치와 역할을 볼 수 있어요. 방향에 대한 답은 바뀌지 않아요.',null,musclesBox)
      const tabs=bodyButtons(musclesBox,d.groups.map(k=>[k,wristGuide.muscles[k].name]),null,k=>{
        for(const [j,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',d.groups[j]===k)
        detail.textContent=wristGuide.muscles[k].detail
        wrist.focus(k)
      },'coach-tabs coach-peers')
      detail.before(tabs)
      nav(previous||menu)
    }
    check(0)
  }
  function wristGoal(ids,context){
    const groups=[
      ['손가락만 편하게 움직이기',['spread','curl']],
      ['아래팔을 가볍게 늘리기',['flex','extend']],
      ['손바닥 방향 조절하기',['up','down']],
      ['이미 배운 손목 고정 복습',['hold']]
    ].map(([name,list])=>[name,ids.find(k=>list.includes(k))]).filter(row=>row[1]).sort((a,b)=>ids.indexOf(a[1])-ids.indexOf(b[1]))
    if(!groups.length)return block('지금 답변으로 편안한 방법을 정하기 어려워요.',menu)
    const use=id=>{
      s.exercise=id
      s.why=({curl:'물건과 무게를 빼고 손가락이 감기는 부분만 살펴봐요.',spread:'쥐는 힘을 푼 상태에서 손목은 그대로 두고 손가락만 움직이는 모습을 봐요.',flex:wristGuide.connections.extend.reason,extend:wristGuide.connections.flex.reason,hold:'이미 배운 경우에만 힘의 방향을 복습해요.'})[id]||'물건을 비트는 힘을 빼고 아래팔이 돌아가는 방향만 봐요.'
      const skipped=Object.keys(s.directionAnswers).find(k=>s.directionAnswers[k]===1)
      if(skipped)s.why='불편했던 ‘'+wristGuide.directions[skipped].name+'’ 동작은 뺐어요. '+s.why
      s.why=[s.conditions,s.why].filter(Boolean).join(' · ')
      if(id==='hold')return ask('이 저항 운동을 개별 지도받은 적이 있나요?',[
        ['이미 지도받았어요',()=>{s.taught=true;effort()}],
        ['없어요',()=>block('힘의 방향만 확인하고 강도와 시간은 담당자에게 문의하세요.',menu)]
      ],menu)
      confirmPractice()
    }
    if(groups.length===1)return use(groups[0][1])
    page('어느 쪽을 먼저 보고 싶어요?',context.paths[s.variant].goal+' · 평소 편했던 자세인지 이어서 확인해요.',s.scene)
    for(const [i,[label,id]]of groups.entries())option(i?label:'먼저 확인 · '+label,()=>use(id),i?'choice':'primary')
    explainWrist()
    noteOnly()
    nav(menu)
  }
  function candidate(id,key){
    if(s.lock)return block(s.lock)
    s.exercise=id
    s.focus=key
    if(bodyGuide.library[id].kind!=='strength')return confirmPractice()
    effort()
  }
  function effort(){
    ask('힘을 줄 때도 불편했나요?',[
      ['힘을 줄 때는 편했어요',()=>{s.force='편했어요';confirmPractice()}],
      [coachWithLoad,()=>{s.force=coachWithLoad;block('힘을 쓰는 상황에서 불편해 강화 동작을 제외했어요. 무게를 들어 재현하지 마세요.',menu)}]
    ],menu)
  }
  function currentInfo(){
    const id=s.exercise
    if(!wrist){
      const m=bodyGuide.library[id],tip=coachGuide.feedback[id]
      return {scene:'body:'+id,title:bodyScenes[id][3],how:bodySteps[id],label:bodyKinds[m.kind],...tip}
    }
    const card=wristGuide.care[id],finger=['curl','spread'].includes(id),turn=['up','down'].includes(id)
    return {scene:id,title:card.name,how:card.steps.join(' '),label:finger?'손가락 조절':turn?'아래팔 회전':id==='hold'?'고정 원리':'가벼운 스트레칭',
      anchor:finger||turn||id==='hold'?'손목 중심선':'아래팔 지지',
      other:finger||turn||id==='hold'?'손목도 같이 꺾였어요':'아래팔까지 같이 들렸어요',
      adjust:finger?'손등과 아래팔이 한 줄로 남아 있는 구간만 봐요.':turn?'손목을 곧게 둔 상태에서 손바닥 방향만 봐요.':id==='hold'?'손목 각도는 그대로예요. 힘의 방향만 확인해요.':'아래팔이 받침에 남아 있는 범위만 살펴봐요.'}
  }
  function confirmPractice(){
    const info=currentInfo()
    const question=wrist?(s.results[s.exercise]===0?'이 방향에서 아래팔을 받친 자세도 편했나요?':''):info.question
    page(question||'평소 이 자세는 편했나요?',s.why,info.scene,1,s.focus)
    const title=field('strong',info.title,'candidate-title')
    panel.querySelector('h1').before(title)
    field('small','지금 따라 하지 말고 기억나는 대로 답해 주세요.','coach-hint')
    option('편했어요 · 이 연습 보기',()=>{
      if(wrist&&s.exercise!=='hold')s.results[s.exercise]=0
      else if(!wrist)s.checks[s.exercise]='편했어요'
      const decision=coachDecision(s)
      if(!decision.exercise)return block(decision.reason,menu)
      s.title=info.title
      practice()
    },'primary')
    const decline=()=>{
      s.scene=''
      block('이 자세가 불편하거나 확실하지 않아 보류했어요. 비슷한 자세를 반복해 확인하지 마세요.',menu)
    }
    const replies=field('div','','quick-replies')
    replies.append(option('불편했어요',decline),nav(decline,'잘 모르겠어요'))
    if(wrist)explainWrist()
    else explain(s.focus)
    if(previous)nav(previous,'← 직전 답변 수정')
    nav(menu,'← 상황 수정')
  }
  function practice(adjust=false){
    if(!adjust){
      delete s.sensation
      delete s.adjustment
      delete s.baseline
    }
    delete s.response
    if(!adjust)delete s.did
    const info=currentInfo()
    const decision=coachDecision(s)
    if(!decision.exercise)return block(decision.reason,menu)
    page(adjust?info.anchor+'만 다시 보기':info.title,adjust?info.adjust:info.how,info.scene,2,s.focus,undefined,adjust)
    const guide=coachGuide.wrapup
    const rows=adjust||!guide?null:wrist?[['준비',wristGuide.care[s.exercise].steps[0]],['움직임',wristGuide.care[s.exercise].steps.slice(1).join(' ')],['느낄 곳',guide.wristMoves[s.exercise]]]:
      [['준비',guide.moves[s.exercise]?.setup],['움직임',info.how],['느낄 곳',guide.moves[s.exercise]?.feel]]
    const intro=panel.querySelector('h1+p')
    if(rows&&intro&&rows.every(row=>row[1])){
      const list=document.createElement('dl')
      list.className='move-guide'
      for(const [name,text] of rows){
        const row=field('div','',null,list)
        field('dt',name,null,row)
        field('dd',text,null,row)
      }
      intro.replaceWith(list)
    }
    const feedback=coachFeedback(s.exercise,wrist)
    const before=adjust?null:beforeExercise(s.activity+' · '+s.phase)
    const tools=field('div','','practice-tools')
    if(before){
      before.box.querySelector('summary').textContent='운동 전 수월함 · 선택'
      tools.append(before.box)
    }
    tools.append(option(adjust?'다시 해 보지 않고 기록':'시연만 봤어요 · 메모하기',()=>{
      if(!adjust)s.did='시연만 봤어요'
      else s.response='수정 시연만 봤어요'
      s.lock='생활 변화 확인 전'
      finish()
    },'watch-only'))
    const performed=()=>{
      s.did='직접 해 봤어요'
      if(before?.score)s.baseline=before.score+' / 5'
    }
    const feel=(value,state)=>{
      performed()
      if(adjust)s.response=value
      else s.sensation=value
      if(state==='stop'){
        s.lock='불편이 생겨 중단했어요. 운동을 더 하지 마세요.'
        s.end='stop'
        return finish(true)
      }
      if(state==='adjust'&&!adjust){
        s.adjustment=info.adjust
        return practice(true)
      }
      if(state==='unsure'||state==='adjust'){
        s.lock='느낌을 구별하기 어려워 연습을 여기서 마쳤어요.'
        return finish()
      }
      coachRecheck(s,finish,()=>practice(adjust))
    }
    field('small','직접 한다면 천천히 3~5번만, 편했던 범위에서 하세요. 통증·저림·걸림이 생기면 바로 멈추세요.','coach-hint stop-cue')
    field('strong',adjust?'한 가지를 바꾼 뒤에는요?':feedback.question,'coach-question')
    option(feedback.yes,()=>feel(feedback.yes,'ok'),'primary')
    option(info.other,()=>feel(info.other,'adjust'))
    option('통증·저림·걸림이 생겼어요',()=>feel('불편이 생겨 중단','stop'),'choice danger')
    nav(()=>feel('구분하기 어려웠어요','unsure'),'구분하기 어려웠어요')
    if(!wrist)explain(s.focus)
    else{
      wrist.sources(s.exercise)
      explainWrist()
      const pair=s.exercise==='flex'?'09':s.exercise==='extend'?'10':''
      if(pair&&!adjust)nav(()=>{
        page('반대 손의 위치','도움을 받는 방향을 보여 주는 예시예요. 지금 손으로 누르거나 더 당기지 마세요.',pair,1)
        option('한 손 연습으로 돌아가기',()=>practice(),'primary')
      },'양손 자세는 어떻게 다른가요?')
    }
    nav(menu,'← 상황부터 다시 선택')
  }
  clear()
  if(initial)history(initial)
  else menu()
}
function coachFeedback(id,wrist){
  if(!wrist&&id==='bridge')return {question:'어디에 힘이 들었어요?',yes:'엉덩이 쪽에도 힘이 들었어요'}
  return {question:'직접 해 봤다면 어땠어요?',yes:'편하게 구분할 수 있었어요'}
}
function coachAtlas(parent,task){
  const extras=coachGuide.extra.filter(row=>row.tasks.includes(task))
  if(!extras.length)return
  bodyText(parent,'p','주변 구조의 위치만 보기 · 새 창에서 열려요.')
  for(const row of extras){
    const a=bodyText(parent,'a',row.name)
    a.href=$('atlas-link').href+'#'+row.ids.join(',')
    a.target='_blank'
    a.rel='noopener noreferrer'
  }
}
function coachRecheck(s,finish,back){
  const show=(title,desc)=>{
    if(s.wrist)s.wrist.page(s.area,title,desc,s.scene,2)
    else{
      const clip=s.scene?(s.scene.startsWith('base:')?s.scene.slice(5):'body_'+s.scene.split(':').pop()):''
      render('recheck',2,s.area,title,desc,clip)
      if(clip&&!flat){
        viewer.guide()
        if(s.at!==undefined)viewer.seek(s.at)
      }
    }
    panel.classList.add('coach')
  }
  const store=(v,worse)=>{
    s.after=v
    if(worse)s.lock='더 불편해져서 중단했어요.'
    finish(worse)
  }
  const compare=()=>{
    show('처음보다 어땠어요?',s.activity+' · '+s.phase)
    for(const v of ['더 편했어요','비슷했어요','더 불편했어요'])button(v,()=>store(v,v==='더 불편했어요'),v==='더 불편했어요'?'choice danger':'choice')
    if(s.baseline)easeComparison(store,parseInt(s.baseline),true)
    button('← 비교 조건 다시 확인',()=>coachRecheck(s,finish,back),'lite')
  }
  show('같은 상황을 다시 겪었나요?',s.activity+' · '+s.phase)
  bodyText(panel,'div',[s.conditions,'비교할 조건 · '+s.recheck].filter(Boolean).join(' / '),'case-focus')
  if(s.response||s.sensation)bodyText(panel,'p','연습할 때 · '+(s.response||s.sensation),'coach-hint')
  button('같은 조건으로 다시 겪었어요',compare,'primary')
  button('아직 비교하지 못했어요',()=>store('아직 비교하지 못했어요'))
  button('조건이 달랐어요',()=>store('조건이 달라 비교를 보류했어요'))
  note('기억나는 경험만 남겨요. 통증이나 무거운 동작을 다시 만들 필요는 없어요.')
  if(back)button('← 경험 수정',back,'lite')
}
