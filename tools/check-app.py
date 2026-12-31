from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


entry = sys.argv[1] if len(sys.argv)>1 else str(Path(__file__).resolve().parents[1]/'share.html')
if not entry.startswith(('https://','http://')):
    entry=Path(entry).resolve().as_uri()
origin=urlsplit(entry).netloc
points = [
    ('head', .015, 1.52), ('chest', -.06, 1.2), ('abdomen', 0, .967), ('groin', -.05, .782),
    ('neck', 0, 1.379), ('shoulder', -.169, 1.255), ('upperarm', .199, 1.135),
    ('elbow', -.214, 1.043), ('forearm', .239, .929), ('wrist', -.254, .818),
    ('hand', .262, .747), ('upperback', 0, 1.194), ('lumbar', .069, 1.005),
    ('hip', -.072, .817), ('thigh', .071, .573), ('knee', -.072, .387),
    ('shin', .075, .165), ('ankle', -.071, .026), ('foot', -.08, -.051),
    ('shin', -.069, .167), ('thigh', -.082, .58), ('shoulder', .175, 1.25)
]


def settle():
    evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')


def hit(text):
    evaluate("""text=>{
      const button=[...panel.querySelectorAll('button')].find(b=>b.textContent.includes(text))
      if(!button)throw Error('Missing '+text+' at '+current)
      button.click()
    }""", text)


def choose_point(region, x, y, back):
    evaluate('start()')
    settle()
    if back:
        page.locator('#back').click()
        settle()
    bounds=page.locator('#scene').bounding_box()
    scale=bounds['height']/2.01
    page.mouse.click(bounds['x']+bounds['width']/2+x*scale,bounds['y']+bounds['height']/2+(.775-y)*scale)
    assert evaluate('pick?.key')==region, (region,evaluate('pick?.key'))
    if region in ['thigh','shin','shoulder']:
        assert evaluate('pick.zone')==('back' if back else 'front')


def enter():
    if evaluate("pick.key==='wrist'"):
        evaluate("screenSafety()")
    else:
        hit('이 위치로')
    hit('해당하지')
    page.wait_for_selector('[aria-label=편했어요]')


def check_areas():
    for i,(region,x,y) in enumerate(points):
        choose_point(region,x,y,i>=19 or region in ['hip','lumbar','upperback'])
        if region=='wrist':
            assert evaluate("current==='wrist'")
            hit('위치만 메모하기')
            assert evaluate("visible().join()==='area'&&!panel.querySelector('.xyle-link')")
            continue
        if i<4:
            assert not evaluate("panel.textContent.includes('동작 확인하기')")
            hit('위치만 메모하기')
            assert evaluate("visible().join()==='area'&&!panel.querySelector('.xyle-link')")
            continue
        hit('이 위치로')
        hit('해당돼요')
        assert evaluate("current==='stop'&&$('controls').hidden&&$('halt').hidden")
        evaluate('choose(pick)')
        enter()
        hit('불편했어요')
        evaluate("panel.querySelector('.choice').click()")
        hit('당겼어요')
        hit('편했어요')
        assert evaluate("current==='comparison'&&record.second!==record.first")
        hit('주변 근육')
        page.wait_for_selector('#panel .options')
        evaluate("route().muscles.forEach(id=>inspectArea(id,0))")
        assert evaluate("current==='anatomy'&&!flat")
        if not evaluate("bodyPlan().candidates.some(c=>c.role!=='observe')"):
            assert not evaluate("panel.textContent.includes('운동 살펴보기')")
            hit('여기까지 메모')
            assert evaluate("current==='result'&&!record.exercise&&visible().includes('second')")
            continue
        hit('운동 살펴보기')
        assert evaluate("examples().length>0&&examples().every(id=>referenceFor(id,'example')?.fit!=='gap')")
        evaluate("panel.querySelector('.exercise-choice').click()")
        hit('전에 해 봤어요')
        assert evaluate("current==='recheck'&&record.reference===clips[answers[0].id].label")
        hit('비슷했어요')
        assert evaluate("current==='result'&&visible().includes('second')")
    print('Passed 22 surface paths, stop routes, practice and recheck')


def check_records():
    choose_point('knee',-.072,.387,False)
    enter()
    for text in ['불편했어요','다시 앉을 때','뻐근했어요','편했어요','운동 살펴보기']:
        hit(text)
    assert evaluate("answers[1].id==='slide'")
    evaluate("panel.querySelector('.exercise-choice').click()")
    hit('시연만')
    assert evaluate('!record.after&&!record.reference')
    link=page.locator('.xyle-link a')
    assert link.get_attribute('href')=='https://xyle.co.kr/'
    assert 'noreferrer' in link.get_attribute('rel')
    page.emulate_media(media='print')
    assert not link.is_visible()
    page.emulate_media(media='screen')
    page.locator('#panel details:has(textarea) > summary').click()
    page.locator('#panel details textarea').fill('<b>private</b>')
    for field in ['전할 말','두 번째 동작']:
        page.locator('[aria-label="'+field+' 빼기"]').click()
    hit('이 기기에 저장')
    data=evaluate('readNotes()[0]')
    assert 'private' not in str(data) and '밀고 당기기' not in str(data)
    assert len(data['resume']['items'])==1 and 'xyle.co.kr' not in str(data) and '자일' not in str(data)
    with page.expect_download() as event:
        hit('이미지 저장')
    assert event.value.suggested_filename=='move-note.png'
    assert event.value.path().read_bytes().startswith(b'\x89PNG')
    page.locator('#history').click()
    page.locator('#entries summary').click()
    page.locator('#entries .choice').first.click()
    assert evaluate("current==='safety'")
    hit('해당하지')
    page.wait_for_selector('[aria-label=더\\ 불편했어요]')
    hit('더 불편했어요')
    assert evaluate("$('info').open&&current==='result'&&!visible().includes('exercise')&&!panel.querySelector('.xyle-link')")
    page.locator('#close').click()
    page.locator('#history').click()
    page.locator('#clear-notes').click()
    assert not evaluate('readNotes().length')
    page.locator('#close-notes').click()
    print('Passed redaction, image export, repeat assessment and deletion')


def check_connections():
    for key in ['head','chest','abdomen','groin']:
        evaluate("key=>{start();viewer.select(bodyPoint({key,side:'왼쪽'}))}",key)
        hit('주변 구조 알아보기')
        hit('해당돼요')
        assert evaluate("current==='stop'&&!panel.querySelector('.muscle-card')")
        evaluate('choose(pick)')
        hit('주변 구조 알아보기')
        hit('해당하지 않아요')
        page.wait_for_selector('#panel .muscle-card')
        assert evaluate("!panel.querySelector('.save-muscle')&&!panel.textContent.includes('운동 살펴보기')&&$('controls').hidden")
        if key=='chest':
            assert evaluate("$('view-title').textContent.includes('대흉근')")
            hit('다른 주변 근육')
            assert evaluate("panel.querySelectorAll('.anatomy-options button').length===7")
            hit('소흉근')
            assert evaluate("$('view-title').textContent.includes('소흉근')&&panel.querySelector('.muscle-card a').href.endsWith('/26749459/')")
        if key=='abdomen':
            hit('복직근')
            assert evaluate("!panel.textContent.includes('개별 3D 조각이 없어')&&$('view-title').textContent.includes('복직근')")
        hit('위치만 메모하기')
        assert evaluate("visible().join()==='area'")
    choose_point('wrist',-.254,.818,False)
    enter()
    for text in ['불편했어요','손등 쪽으로 젖힐 때','당겼어요','편했어요','주변 근육 보기']:
        hit(text)
    page.wait_for_selector('.save-muscle')
    assert evaluate("""panel.querySelector('.muscle-card a').href.endsWith('/39819577/')&&
        panel.querySelector('.anatomy-options').textContent==='단요측수근신근척측수근신근'&&!record.interest""")
    hit('함께 보고 싶은')
    hit('아래팔 돌리기')
    assert evaluate("record.interest==='단요측수근신근'&&panel.querySelector('.muscle-card a').href.endsWith('/14656682/')")
    hit('여기까지 메모')
    assert evaluate("visible().includes('interest')&&panel.querySelector('dd').textContent.includes('손목')")
    page.locator('[aria-label="함께 보고 싶은 근육 빼기"]').click()
    hit('이 기기에 저장')
    assert '단요측수근신근' not in str(evaluate('readNotes()[0]'))
    hit('뺀 항목')
    hit('이 기기에 저장')
    assert '함께 보고 싶은 근육' in evaluate('readNotes()[0].text')
    evaluate('localStorage.removeItem(notesKey)')
    for key in evaluate("Object.keys(regions).filter(k=>regions[k].path?.optional)"):
        evaluate("key=>{start();viewer.select(bodyPoint({key,side:'오른쪽',zone:regions[key].zones?'front':''}))}",key)
        enter()
        hit('편했어요')
        hit('대신 보기')
        hit('불편했어요')
        evaluate("panel.querySelector('.choice').click()")
        hit('당겼어요')
        assert evaluate("answers[1].id===route().optional")
        hit('주변 근육 보기')
        page.wait_for_selector('.muscle-card')
        if not evaluate("bodyPlan().candidates.some(c=>c.role!=='observe')"):
            assert not evaluate("panel.textContent.includes('운동 살펴보기')")
            hit('여기까지 메모')
            hit('이 기기에 저장')
            assert evaluate("!record.exercise&&resumable(readNotes()[0])")
            continue
        hit('운동 살펴보기')
        evaluate("[...panel.querySelectorAll('.exercise-choice')].find(b=>b.textContent.includes(clips[route().optional].label)).click()")
        assert evaluate("current==='example'&&!panel.textContent.includes('방금 해 봤어요')")
        hit('주변 근육 보기')
        page.wait_for_selector('.muscle-card')
        hit('운동 시연으로')
        hit('시연만 봤어요')
        hit('이 기기에 저장')
        assert evaluate('resumable(readNotes()[0])')
    evaluate('localStorage.removeItem(notesKey)')
    assert evaluate('''()=>{
        const seen=new Set()
        for(const [key,r] of Object.entries(regions)){
          for(const side of ['왼쪽','오른쪽']){
            start()
            viewer.select(bodyPoint({key,side,zone:r.zones?'front':''}))
            if(r.path)answers=[{id:r.observe[0],value:'편했어요'}]
            for(const id of r.nearby){
              inspectArea(id,r.path?0:-1)
              const selected=panel.querySelector('.anatomy-options [aria-pressed=true]')
              if(!selected?.textContent.startsWith(muscles[id].label)||
                 !muscles[id].modeled||!$('view-title').textContent.startsWith('해부 보기'))return false
              seen.add(id)
            }
          }
        }
        return seen.size===Object.keys(muscles).length
    }''')
    print('Passed every muscle on both sides')
    print('Passed four anatomy-only routes, phase-specific studies, optional sharing and all alternative comparisons')


def check_wrist_rules():
    count=evaluate("""()=>{
      const {contexts,directions}=wristGuide, ids=Object.keys(directions)
      let total=0
      for(let code=0;code<4**ids.length;code++){
        const results={}
        ids.forEach((id,i)=>{
          const value=(code>>2*i)&3
          if(value)results[id]=value-1
        })
        if(code%4)results.spread=code%4-1
        if((code>>2)%4)results.curl=(code>>2)%4-1
        const painful=ids.filter(k=>results[k]===1)
        const relevant=painful.length?painful:ids.filter(k=>results[k]===0)
        const possible=relevant.flatMap(k=>directions[k].groups)
        const blocked=painful.length===ids.length
        for(const face of ['back','palm'])for(const edge of [0,1,2]){
          for(const [task,context] of Object.entries(contexts))for(const [index,path] of context.paths.entries()){
            const {primary,target,choices,pending}=wristRoute(face,edge,results,task,index)
            const check=(condition,reason)=>{
              if(!condition)throw Error([reason,face,edge,task,index,code].join('/'))
            }
            check(possible.length?possible.includes(primary):primary===null,'unrelated muscle')
            const conflict=task==='grasp'&&results.curl===1-index||task==='load'&&results.extend===1-index||
              task==='twist'&&(index===0?results.up===1||results.down===1:results.up===0&&results.down===0)
            if(blocked||conflict)check(!choices.length&&!pending.length&&!target,'stop')
            for(const id of [...ids,'spread','curl']){
              const allowed=!blocked&&!conflict&&path.order.includes(id)
              check(choices.includes(id)===(allowed&&results[id]===0),'comfort '+id)
              check(pending.includes(id)===(allowed&&results[id]===undefined),'repeat '+id)
            }
            check(choices.includes('hold')===(task==='stiff'&&index===0&&results.flex===0&&results.extend===0&&
              Object.values(results).every(v=>v===0)),'strength')
            if(target)check(choices[0]===target||pending[0]===target,'priority')
            if(task==='twist'&&index===1)check(!choices.concat(pending).some(k=>['up','down'].includes(k)),'rotation')
            if(task==='load'&&index===1)check(!choices.concat(pending).includes('extend'),'load')
            if(task==='grasp'&&index===1)check(!choices.concat(pending).includes('curl'),'grip')
            total++
          }
        }
      }
      return total
    }""")
    print('Passed',count,'wrist rule combinations')


def check_wrist():
    def exact(label):
        evaluate("""label=>{
          const b=Array.from(panel.querySelectorAll('button')).find(b=>b.textContent===label)
          if(!b||b.disabled)throw Error('Missing option '+label)
          b.click()
        }""",label)

    choose_point('wrist',-.254,.818,False)
    page.wait_for_selector('#wrist-canvas[width]')
    assert evaluate('!!wristModel')
    assert evaluate("wristScene.side==='오른쪽'&&!wristScene.spot")
    assert evaluate("""()=>{
      const locations=new Set()
      for(const side of ['왼쪽 손목','오른쪽 손목']){
        for(const face of ['손등','손바닥']){
          for(const width of ['엄지 쪽','가운데','새끼손가락 쪽']){
            for(const level of ['아래팔 쪽','손목 중앙선','손과 만나는 쪽']){
              for(const label of [side,face,width,level]){
                if(label===side&&label.startsWith(wristScene.side)||label===face&&label===(wristScene.face==='palm'?'손바닥':'손등'))continue
                const b=[...panel.querySelectorAll('button')].find(b=>b.textContent===label)
                if(b.getAttribute('aria-pressed')!=='true')b.click()
              }
              const name=[side,face,width,level].join(' · ')
              if(record.area!==name||$('wrist-pin').hidden)return false
              locations.add(name)
            }
          }
        }
      }
      return locations.size===36
    }""")
    exact('손등')
    bounds=page.locator('#wrist-canvas').bounding_box()
    page.mouse.click(bounds['x']+bounds['width']*.53,bounds['y']+bounds['height']*.54)
    assert evaluate("wristScene.spot?.z>0&&record.area.includes('새끼손가락')")
    hit('이 위치로 계속')
    hit('해당돼요')
    assert evaluate("panel.textContent.includes('진료를 먼저')&&!wristScene.direction")
    hit('위치만 메모')
    assert evaluate("visible().join()==='area'")
    choose_point('wrist',-.254,.818,False)
    for text in ['새끼손가락 쪽','이 위치로 계속','해당 없고']:
        hit(text)
    for id in evaluate('Object.keys(wristGuide.directions)'):
        hit(evaluate("k=>wristGuide.directions[k].name",id))
        assert evaluate('wristScene.direction')==id
        evaluate("()=>{for(const v of [0,50,100]){$('wrist-time').value=v;$('wrist-time').oninput({target:$('wrist-time')})}}")
    hit('손등 쪽으로')
    exact('불편했어요')
    assert evaluate("wristScene.direction==='flex'")
    exact('편했어요')
    for activity,answer in [('가방','빈손으로 쥘 때도'),('병뚜껑','빈손으로 돌릴 때도'),('엄지로','휴대폰을 받친 채'),('바닥을 짚거나','짚지 않고')]:
        hit(activity)
        assert page.locator('.w-answer').count()==2
        hit(answer)
        if evaluate("!wristScene.practice"):
            assert evaluate("wristScene.direction==='spread'")
            exact('잘 모르겠어요')
        assert evaluate("""wristScene.direction==='flex'&&wristScene.practice&&
          panel.querySelector('h1').textContent===wristGuide.care.flex.name&&
          panel.querySelectorAll('.w-guide li').length===3&&!panel.textContent.includes('강화 원리')&&
          !panel.querySelector('.w-cooling').open&&panel.querySelector('.w-dose').textContent.includes('2~3회')""")
        evaluate("panel.querySelector('.w-cooling summary').click()")
        assert evaluate("panel.querySelector('.w-cooling').open&&panel.textContent.includes('혈액순환')")
        hit('답변 수정')
    assert evaluate("!panel.querySelector('.w-structure')")
    assert evaluate("wristScene.muscle==='ecu'&&wristScene.related.slice().sort().join()==='ecrb,ecrl'")
    assert page.locator('.w-tabs [data-tint=related]').count()==2
    for key,label in evaluate('Object.entries(wristGuide.muscles).map(([k,m])=>[k,m.name])'):
        exact(label)
        assert evaluate("wristScene.muscle") == key
        for i,segment in enumerate(['시작 쪽','중간','끝 쪽']):
            exact(segment)
            assert evaluate('wristScene.segment') == i
            assert evaluate('wristScene.related.length') == 0
    exact('노쪽손목굽힘근')
    hit('이 근육을')
    hit('마우스')
    hit('손목만 닿거나')
    assert evaluate("wristScene.direction==='flex'&&wristScene.practice&&!panel.textContent.includes('앞쪽 늘리기')")
    hit('편해졌던 곳')
    hit('팔꿈치 가까이')
    hit('돌아가기')
    hit('이후 느낌')
    hit('조금 편해')
    assert evaluate("current==='result'&&wristScene.relief&&record.interest==='노쪽손목굽힘근'&&wristModel.capture().width===860")
    page.locator('[aria-label="이전에 편해졌던 곳 빼기"]').click()
    assert evaluate("!wristScene.relief&&$('wrist-relief').hidden")
    page.locator('[aria-label="표시한 위치 빼기"]').click()
    assert evaluate("!wristModel.capture()&&$('wrist-pin').hidden")
    hit('이 기기에 저장')
    assert evaluate("!readNotes()[0].text.includes('팔꿈치 가까이')&&!readNotes()[0].resume")
    evaluate('localStorage.removeItem(notesKey)')
    choose_point('wrist',.254,.818,False)
    for text in ['손바닥','엄지 쪽','이 위치로 계속','해당 없고']:
        hit(text)
    exact('불편했어요')
    exact('편했어요')
    assert evaluate("wristScene.muscle==='fcr'&&wristScene.related.includes('ecrb')&&wristScene.related.includes('ecrl')")
    hit('뻣뻣')
    hit('손목을 굽히거나')
    assert evaluate("wristScene.direction==='extend'&&!panel.querySelector('.w-guide')")
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='extend'&&!panel.textContent.includes('강화 원리')")
    hit('양손 시연')
    assert evaluate("wristScene.pair?.id==='10'&&wristScene.side==='왼쪽'&&!$('wrist-player').hidden&&!wristModel.capture()")
    hit('한 손 운동')
    assert evaluate("wristScene.direction==='extend'&&!wristScene.pair")
    hit('이후 느낌')
    hit('더 불편')
    assert evaluate("!wristScene.direction&&panel.textContent.includes('멈추세요')")
    hit('변화까지')
    assert evaluate("current==='result'&&!panel.textContent.includes('관리 방법으로 돌아가기')")
    def select_answers(first,second,action=None,edge='새끼손가락 쪽'):
        evaluate("start();viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))")
        for label in [edge,'이 위치로 계속','해당 없고']:
            hit(label)
        assert evaluate('wristScene.direction')==('ulnar' if edge=='새끼손가락 쪽' else 'extend')
        exact(first)
        assert evaluate('wristScene.direction')==('radial' if edge=='새끼손가락 쪽' else 'flex')
        exact(second)
        if action:
            if evaluate("!!panel.querySelector('.w-by-task')"):hit('근육 선택 없이')
            hit(action)
            if action in ['마우스','뻣뻣','엄지로','바닥을 짚거나','병뚜껑']:
                index=1 if action in ['바닥을 짚거나','병뚜껑'] else 0
                evaluate("i=>panel.querySelectorAll('.w-answer')[i].click()",index)

    select_answers('불편했어요','편했어요')
    assert evaluate("wristScene.muscle==='ecu'&&wristScene.related.join()==='fcu'&&!panel.querySelector('.w-structure')")
    hit('마우스')
    hit('손목만 닿거나')
    assert evaluate("wristScene.direction==='flex'&&!panel.querySelector('.w-guide')&&panel.textContent.includes('자쪽손목폄근')")
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='flex'&&wristScene.practice&&panel.textContent.includes('자쪽손목폄근')")
    hit('양손 시연')
    assert evaluate("wristScene.pair?.id==='09'&&!$('wrist-player').hidden&&!wristModel.capture()")
    for value in [0,50,100]:
        evaluate("v=>{$('wrist-time').value=v;$('wrist-time').oninput({target:$('wrist-time')})}",value)
        assert evaluate("+$('wrist-time').value")==value
    hit('맞닿는 면')
    assert evaluate("wristScene.contact&&$('wrist-player').hidden")
    hit('양손 움직임')
    hit('한 손 운동')
    hit('이후 느낌')
    assert evaluate("panel.textContent.includes('새끼 쪽 기울이기')")
    hit('조금 편해')
    assert evaluate("record.demo==='양쪽 손등 맞대기'&&record.involved.includes('자쪽손목폄근')&&record.did.includes('직접')&&wristModel.capture().width===860")
    page.locator('[aria-label="동작에 쓰이는 근육 빼기"]').click()
    if evaluate("visible().includes('targetArea')"):
        page.locator('[aria-label="선택한 근육과 구간 빼기"]').click()
    page.locator('[aria-label="참고로 본 양손 시연 빼기"]').click()
    hit('이 기기에 저장')
    assert evaluate("!readNotes()[0].text.includes('자쪽손목폄근')&&!readNotes()[0].text.includes('맞대기')")
    evaluate('localStorage.removeItem(notesKey)')
    for unsure in ['잘 모르겠어요','불편했어요']:
        select_answers('불편했어요','편했어요','마우스')
        exact(unsure)
        assert evaluate("wristScene.direction==='radial'&&!!panel.querySelector('.w-guide')&&!panel.textContent.includes('양손 시연')")
        hit('답변 수정')
        hit('손바닥 쪽 굽히기')
        exact('편했어요')
        hit('마우스')
        hit('손목만 닿거나')
        assert evaluate("wristScene.direction==='flex'&&!!panel.querySelector('.w-guide')")
    select_answers('불편했어요','불편했어요','병뚜껑','가운데')
    assert evaluate("wristScene.direction==='spread'&&!panel.querySelector('.w-guide')&&!panel.textContent.includes('위로 돌리기')")
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='spread'&&!!panel.querySelector('.w-guide')&&!panel.textContent.includes('앞쪽 늘리기')")
    hit('시연만 보고')
    assert evaluate("record.directions.includes('손가락 벌리기 · 편했어요')&&record.care===wristGuide.care.spread.name")
    select_answers('불편했어요','불편했어요','바닥을 짚거나','가운데')
    exact('불편했어요')
    assert evaluate("!panel.querySelector('.w-guide')")
    exact('엄지 쪽 이동')
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='radial'&&!!panel.querySelector('.w-guide')")
    hit('다른 운동 찾기')
    exact('위로 돌리기')
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='up'&&wristScene.practice")
    hit('답변 수정')
    hit('병뚜껑')
    hit('빈손으로 돌릴 때도')
    assert evaluate("wristScene.direction==='radial'&&!panel.textContent.includes('위로 돌리기')")
    select_answers('모르겠어요','모르겠어요','마우스')
    hit('편한 방향이 없어요')
    assert evaluate("!wristScene.direction&&!panel.querySelector('.w-guide')&&panel.textContent.includes('운동은 잠시 보류')")
    select_answers('편했어요','편했어요','엄지로')
    hit('이 동작은 편했어요')
    hit('다른 운동 찾기')
    exact('아래로 돌리기')
    hit('이 동작은 편했어요')
    assert evaluate("wristScene.direction==='down'&&wristScene.practice")
    hit('이후 느낌')
    hit('더 불편')
    assert evaluate("!wristScene.direction&&!panel.querySelector('.w-guide')")
    select_answers('편했어요','편했어요','뻣뻣','가운데')
    exact('강화 원리')
    assert evaluate("!wristScene.direction&&wristScene.pair.id==='11'&&!$('wrist-player').hidden")
    select_answers('불편했어요','불편했어요')
    for _ in range(4):
        hit('다른 방향 확인')
        exact('불편했어요')
    hit('마우스')
    assert evaluate("!wristScene.direction&&!panel.querySelector('.w-guide')&&panel.textContent.includes('운동은 잠시 보류')")
    for task,targets in {
        'grasp':['curl','spread'], 'twist':['up','spread'], 'load':['extend','flex'],
        'thumb':['spread','flex'], 'desk':['flex','spread'], 'stiff':['flex','radial'], 'training':['spread','flex']
    }.items():
        for variant,target in enumerate(targets):
            select_answers('불편했어요','편했어요')
            hit('근육 선택 없이')
            data=evaluate('task=>wristGuide.contexts[task]',task)
            path=data['paths'][variant]
            exact(evaluate('task=>wristGuide.tasks[task][0]',task))
            assert evaluate("panel.querySelector('h1').textContent")==data['question']
            assert evaluate("!!wristScene.muscle&&!wristScene.practice")
            assert evaluate("document.querySelectorAll('#source-list a').length")>=3
            exact(path['label'])
            assert evaluate('wristScene.direction')==target
            if target!='radial':
                assert not evaluate('!!wristScene.practice')
                hit('이 동작은 편했어요')
            assert evaluate("wristScene.practice&&panel.querySelectorAll('.w-guide li').length===3")
            assert evaluate("wristScene.direction")==target
            assert path['goal'] in evaluate("panel.textContent")
            assert evaluate("panel.querySelectorAll('.w-lessons button').length===8")
            assert evaluate("panel.querySelector('.w-priority-actions button[aria-pressed=true]').textContent.includes(wristGuide.care[wristScene.direction].tab)")
            assert evaluate("panel.querySelectorAll('.w-priority-actions button').length<=2")
            if task in ('training','load'):
                assert evaluate("t=>panel.querySelector('.w-connection strong').textContent.startsWith(t)", '덤벨' if task=='training' and variant==1 else '벤치프레스')
            if target!='spread':
                assert evaluate("$('wrist-view').hasAttribute('data-cutaway')&&!!wristScene.cutaway")
            if target=='flex':
                assert evaluate("wristScene.stretch==='extend'&&wristScene.focus==='ecu'")
            hit('이후 느낌')
            assert path['recheck'] in evaluate('panel.textContent')
            hit('조금 편해')
            assert path['label'] in evaluate('record.activity')
            assert evaluate('record.care')==evaluate('id=>wristGuide.care[id].name',target)
    select_answers('불편했어요','편했어요','딱히 모르겠어요')
    assert evaluate("!wristScene.direction&&!panel.querySelector('.w-guide')")
    hit('여기까지 메모')
    assert evaluate("!record.care&&!record.did&&!record.demo")
    select_answers('불편했어요','편했어요','가방')
    hit('잘 모르겠어요 · 기록')
    assert evaluate("!wristScene.direction&&!panel.querySelector('.w-guide')")
    hit('상황 답변 변경')
    hit('물건을 쥐고 들')
    exact('불편했어요')
    assert evaluate("!wristScene.direction&&panel.textContent.includes('앞서 답한 느낌')")
    hit('상황 답변 변경')
    hit('빈손으로 쥘 때도')
    assert evaluate("wristScene.direction==='spread'")
    hit('이 동작은 편했어요')
    hit('시연만 보고')
    assert evaluate("record.did.includes('자료만')&&record.activity.includes('빈손으로 쥘 때도')")
    page.locator('[aria-label="불편했던 상황 빼기"]').click()
    hit('이 기기에 저장')
    assert evaluate("!readNotes()[0].text.includes('빈손으로 쥘 때도')")
    evaluate('localStorage.removeItem(notesKey)')
    for activity,answer in [('바닥을 짚거나','바닥이나 의자를'),('병뚜껑','뚜껑을 잡고')]:
        select_answers('불편했어요','편했어요',edge='가운데')
        if activity=='병뚜껑':
            hit('다른 방향 확인')
            hit('손바닥 위로 돌리기')
            exact('불편했어요')
        hit(activity)
        hit(answer)
        assert evaluate("panel.textContent.includes('앞서 답한 느낌')&&!wristScene.direction&&!wristScene.practice")
    for label, muscle, segment, target, group in [
        ('자쪽손목폄근','ecu','중간','flex','extend'),
        ('자쪽손목굽힘근','fcu','중간','extend','flex'),
        ('자쪽손목폄근','ecu','끝 쪽','flex','extend')
    ]:
        select_answers('불편했어요','편했어요')
        exact(label)
        exact(segment)
        hit('벤치프레스나')
        hit('벤치프레스처럼')
        assert evaluate("wristScene.direction")==target
        assert evaluate("wristScene.chosen")==muscle
        assert evaluate("wristScene.checking")
        hit('이 동작은 편했어요')
        assert evaluate('wristScene.focus')==muscle
        assert evaluate('wristScene.cutaway')==group
        assert evaluate('wristScene.part')==(1 if segment=='중간' else 2)
        assert label+' · '+segment in evaluate("panel.querySelector('.w-priority').textContent")
        assert evaluate("panel.querySelectorAll('.w-priority-actions button').length===2")
        assert evaluate("!panel.querySelector('.w-priority').textContent.includes('새끼 쪽 이동')")
        hit('양손 시연')
        assert evaluate('wristScene.focus')==muscle
        hit('한 손 운동')
        hit('벤치프레스 · 손목')
        assert evaluate("wristScene.compare==='deviation'")
        hit('시연만 보고')
        assert evaluate("record.targetArea")==label+' · '+segment
        assert evaluate("record.lessons.includes('옆 기울임')&&!record.after")
        page.locator('[aria-label="선택한 근육과 구간 빼기"]').click()
        assert evaluate("!visible().includes('targetArea')")
    select_answers('불편했어요','편했어요')
    exact('자쪽손목폄근')
    exact('중간')
    hit('벤치프레스나')
    hit('벤치프레스처럼')
    exact('불편했어요')
    assert evaluate("wristScene.direction==='radial'&&!panel.querySelector('.w-priority-actions').textContent.includes('뒤쪽 늘리기')")
    exact('가동성')
    assert evaluate("!wristScene.demo.directions.includes('ulnar')&&panel.querySelector('.w-items [data-caution]')")
    print('Passed selected muscle, segment, exercise order, painful movement exclusions and comparison history')
    select_answers('불편했어요','편했어요','벤치프레스나')
    hit('벤치프레스처럼')
    hit('이 동작은 편했어요')
    assert evaluate("panel.querySelector('.w-connection strong').textContent.startsWith('벤치프레스')")
    groups=evaluate('wristGuide.lessons.groups')
    names=evaluate('Object.fromEntries(wristDemos.items.map(m=>[m.id,m.name]))')
    items=set()
    for key,section in groups.items():
        exact(section['name'])
        for item in section['items']:
            if len(section['items'])>1:
                exact(names[item] if item in names else evaluate('id=>wristGuide.lessons.body[id].name',item))
            items.add(item)
            assert evaluate("wristScene.body||wristScene.demo?.id||wristScene.pair?.id")==item
            assert evaluate("!wristScene.practice&&!$('wrist-player').hidden&&!$('wrist-stop').hidden")
            assert evaluate("id=>wristGuide.lessons.groups[id].sources.every(k=>[...$('source-list').querySelectorAll('a')].some(a=>a.href===new URL(wristGuide.sources[k][1]).href))",key)
            if item in ['05','06']:
                assert '따라 하지 마세요' in evaluate("panel.textContent")
            if key=='weight':
                assert evaluate("wristScene.demo.weight&&wristScene.cutaway===wristScene.demo.directions[0]")
            if item=='upperarm':
                hit('예전에 편해졌던 곳을 위팔')
                assert '위팔 표시 지우기' in evaluate('panel.textContent')
            if item=='bench':
                for region in ['chest','upperarm','shoulder','wrist']:
                    exact(evaluate("key=>wristGuide.lessons.regions[key][0]",region))
                    assert evaluate('wristScene.region')==region
            page.wait_for_selector('#wrist-canvas[data-ready=true], #wrist-missing:not([hidden])')
            assert evaluate("$('wrist-missing').hidden")
            evaluate("()=>{for(const v of [0,50,100]){$('wrist-time').value=v;$('wrist-time').oninput({target:$('wrist-time')});if(+$('wrist-time').value!==v)throw Error('seeking')}}")
    assert len(items)==len(names)+len(evaluate('Object.keys(wristGuide.lessons.body)'))
    hit('시연만 보고')
    assert evaluate("record.relief.includes('위팔 앞쪽')&&!wristScene.relief&&$('wrist-relief').hidden")
    assert evaluate("record.lessons.includes('위팔')&&record.lessons.includes('벤치프레스')&&record.lessons.includes('덤벨')&&record.did.includes('자료만')&&!record.after")
    assert evaluate("record.care===wristGuide.care.spread.name&&!record.demo&&wristModel.capture().width===860")
    page.locator('[aria-label="참고로 본 동작과 부위 빼기"]').click()
    page.locator('[aria-label="이전에 편해졌던 곳 빼기"]').click()
    hit('이 기기에 저장')
    assert evaluate("!readNotes()[0].text.includes('위팔')")
    evaluate('localStorage.removeItem(notesKey)')
    hit('관리 방법으로 돌아가기')
    exact('어깨·가슴')
    hit('답변 수정')
    hit('마우스')
    hit('손목만 닿거나')
    hit('이 동작은 편했어요')
    hit('시연만 보고')
    assert evaluate("!record.lessons")
    hit('관리 방법으로 돌아가기')
    exact('덤벨 강화')
    page.locator('#wrist-stop').click()
    assert evaluate("!panel.querySelector('.w-lessons')&&!wristScene.body&&!wristScene.demo&&!wristScene.pair")
    print('Passed',len(items),'linked wrist demonstrations, four press highlights, source links, viewing-only notes, changes and stop')
    print('Passed 14 task routes with identical directional answers, conflict handling and context redaction')
    print('Passed automatic wrist anatomy, hand demos, comfort checks, correction, safety and task changes')
    print('Passed 36 wrist zones, pointer selection, stop routes, six directions, seven muscle paths, care options and image privacy')


def check_fallback():
    page.set_viewport_size({'width':320,'height':680})
    page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
    page.reload()
    page.wait_for_selector('#map svg')
    page.locator('#map [data-key=shin]').first.click()
    enter()
    hit('편했어요')
    hit('첫 동작만')
    hit('주변 근육 보기')
    assert evaluate("flat&&panel.querySelector('.muscle-card')&&!record.interest")
    hit('운동 살펴보기')
    page.locator('.exercise-choice').first.click()
    hit('설명만')
    assert evaluate("flat&&current==='result'&&!record.second&&document.documentElement.scrollWidth<=innerWidth")
    evaluate("start();viewer.select(bodyPoint({key:'wrist',side:'왼쪽'}))")
    for text in ['엄지 쪽','이 위치로 계속','해당 없고','불편했어요']:
        hit(text)
    evaluate("[...panel.querySelectorAll('button')].find(b=>b.textContent==='편했어요').click()")
    hit('마우스')
    hit('손목만 닿거나')
    hit('이 동작은 편했어요')
    assert evaluate("!$('wrist-missing').hidden&&$('wrist-player').hidden&&document.documentElement.scrollWidth<=innerWidth")
    hit('시연만 보고')
    assert evaluate("current==='result'&&record.care")
    evaluate("start();viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))")
    for label in ['새끼손가락 쪽','이 위치로 계속','해당 없고','불편했어요']:
        hit(label)
    evaluate("[...panel.querySelectorAll('button')].find(b=>b.textContent==='편했어요').click()")
    for label in ['근육 선택 없이','가방','물건을 쥐고 들','이 동작은 편했어요']:
        hit(label)
        assert evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert evaluate("wristScene.direction==='curl'&&!$('wrist-view').hasAttribute('data-cutaway')&&$('wrist-player').hidden")
    print('Passed mobile fallback without 3D')


with sync_playwright() as playwright:
    browser=playwright.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':840},reduced_motion='reduce')
    page.set_default_timeout(13000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type=='error' and 'THREE.WebGLProgram' in msg.text else None)
    public=origin=='move.xyle.co.kr'
    events=[]
    def audit(request):
        url=urlsplit(request.url)
        if url.scheme not in ('http','https'):
            return
        if public and url.netloc=='static.cloudflareinsights.com' and url.path.split('/')[:2]==['','beacon.min.js']:
            return
        if url.netloc!=origin:
            errors.append('Unexpected external request')
        if url.path.startswith('/metrics/'):
            if not public or request.method!='GET' or url.query or request.post_data or 'referer' in request.headers:
                errors.append('Non-static counter request')
            events.append(url.path)
    page.on('request',audit)
    if public:
        page.route('**/metrics/*.txt',lambda route:route.fulfill(status=200,body='ok'))
        page.route('**/cdn-cgi/rum**',lambda route:route.fulfill(status=204))
    page.on('dialog',lambda d:d.accept())
    page.goto(entry)
    evaluate=page.evaluate
    page.wait_for_selector('h1')
    home=page.locator('.xyle-home a')
    assert home.get_attribute('href')=='https://xyle.co.kr/'
    assert 'noreferrer' in home.get_attribute('rel')
    check_areas()
    if public:
        page.wait_for_timeout(200)
        assert events.count('/metrics/begin.txt')==22 and events.count('/metrics/complete.txt')==22,events
    check_records()
    check_connections()
    check_wrist_rules()
    check_wrist()
    for name in evaluate('Object.keys(clips)'):
        evaluate("id=>{viewer.show(id,false);for(const t of [0,.25,.5,.75,.99])viewer.seek(t)}",name)
    print('Passed motion poses')
    check_fallback()
    if not public:
        assert not events
    assert not errors,errors
    browser.close()
