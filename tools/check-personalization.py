from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'share.html').resolve().as_uri()
engine = sys.argv[2] if len(sys.argv) > 2 else 'chromium'
errors = []

with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(args=['--enable-unsafe-swiftshader'] if engine == 'chromium' else [])
    page = browser.new_page(viewport={'width': 375, 'height': 812}, reduced_motion='reduce', is_mobile=True, has_touch=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.goto(entry)
    page.set_default_timeout(12000)
    page.wait_for_selector('#landmarks button')
    run = page.evaluate
    assert run('async()=>!flat&&await prepareRig()&&await prepareDetails()')
    run("""()=>{
      window.selectMuscle=(key,index,side='오른쪽')=>{
        const region=key==='calf'?'shin':Object.keys(bodyGuide.activities).find(r=>regions[r].nearby.includes(key))
        viewer.select(bodyPoint({key:region,side}))
        answers=[{id:regions[region].observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
        const labels=bodyGuide.parts[key].route.labels||[]
        Object.assign(bodyChoice,{key,pinned:true,index,labels,task:0})
        comparisonResult()
      }
      window.tapOption=label=>{
        const b=[...panel.querySelectorAll('button')].find(b=>b.textContent===label)
        if(!b)throw Error('Missing '+label)
        b.click()
      }
      window.mustFit=b=>{
        const rect=b.getBoundingClientRect()
        return rect.bottom<=innerHeight&&rect.left>=0&&rect.right<=innerWidth&&
          b.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))
      }
    }""")
    counts = run("""async()=>{
      const keys=new Set(Object.keys(bodyGuide.activities).flatMap(r=>regions[r].nearby))
      let pairs=0, prompts=0
      const click=s=>{
        const el=panel.querySelector(s)
        if(!el)throw Error(s+' '+bodyChoice.key+' '+bodyChoice.index)
        el.click()
      }
      for(const key of keys){
        const r=bodyGuide.parts[key].route
        for(const side of ['왼쪽','오른쪽']){
          selectMuscle(key,-1,side)
          await Promise.resolve()
          const button=document.querySelector('#layers [data-layer=pair]')
          if(button.hidden)throw Error('Pair disabled '+key)
          await button.onclick()
          if(button.ariaPressed!=='true'||!$('view-title').textContent.includes(muscles[r.peer].label))throw Error(key)
          if(document.documentElement.scrollWidth>innerWidth)throw Error('Pair overflow '+key)
          pairs++
        }
        for(const [index,[id,q]] of (r.checks||[]).entries()){
          selectMuscle(key,index)
          if(!panel.querySelector('.body-probe')?.textContent.includes(q))throw Error(key+' '+q)
          click('.body-probe button')
          if(bodyChoice.preview!==id)throw Error(key+' preview')
          click('.body-answer button')
          const top=bodyPlan().candidates[0]
          if(top.id!==id||!top.confirmed||bodyChoice.preview)throw Error(key+' ranking')
          click('.body-probe button')
          click('.body-answer button:nth-child(3)')
          if(!bodyPlan().blocked.includes(id)||panel.querySelector('.body-probe button'))throw Error(key+' held')
          prompts++
        }
      }
      return [pairs,prompts]
    }""")
    assert counts == [154, 75], counts
    assert not errors, errors[:3]
    print('Passed 77 bilateral pair views and 75 segment question, priority and exclusion paths')
    run("selectMuscle('calf',1)")
    page.locator('.body-probe button').tap()
    page.locator('.body-answer button').first.tap()
    assert run("mustFit(panel.querySelector('.body-next'))")
    page.locator('.body-next').tap()
    page.locator('.body-link button').tap()
    assert run("bodyChoice.key==='soleus'&&!!panel.querySelector('.body-confirm')&&!record.exercise&&record.targetArea.includes('가자미근')")
    page.locator('.body-confirm').tap()
    page.locator('.ease-before summary').tap()
    page.locator('.ease-before button').nth(3).tap()
    page.locator('.body-recheck').tap()
    assert page.locator('.ease-compare[open] .ease-values [aria-pressed=true]').inner_text() == '4'
    assert page.locator('.ease-compare>button').is_hidden()
    page.locator('.ease-values').last.locator('button').nth(1).tap()
    page.locator('.ease-compare>button').tap()
    assert run("$('info').open&&record.after.includes('4 → 2')&&!panel.textContent.includes('동작과 운동 기록 수정')")
    run("$('info').close()")
    print('Passed peer change, new comfort gate and worsening intervention')
    assert run("""()=>{
      let n=0
      for(const [task,context] of Object.entries(wristGuide.contexts)){
        for(const [index,path] of context.paths.entries()){
          for(const [key,checks] of Object.entries(wristGuide.observation.checks)){
            for(const [segment,[id]] of checks.entries()){
              for(const answer of [undefined,0,1,2]){
                const results=answer===undefined?{}:{[id]:answer}
                const route=wristRoute('back',0,results,task,index,key,segment)
                const can=path.order.includes(id)&&!route.conflict&&!answer
                if(Boolean(route.probe)!==can)throw Error(task+' '+key+' '+segment)
                if(!can&&[...route.choices,...route.pending].includes(id))throw Error('Invalid candidate '+id)
                n++
              }
            }
          }
        }
      }
      return n===1176
    }""")
    print('Passed 1,176 wrist segment and response combinations')
    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))
      for(const option of ['새끼손가락 쪽','이 위치로 계속','해당 없고 가벼운 불편감이에요','불편했어요','편했어요'])tapOption(option)
    }""")
    page.locator('#isolate').tap()
    page.locator('#wrist-view .segment-tags button').nth(1).tap()
    for name in ['벤치프레스나 덤벨 운동을 할 때', '벤치프레스처럼 바를 밀며 손목을 고정할 때', '이 동작은 편했어요 · 운동 보기']:
        page.get_by_role('button', name=name, exact=True).first.tap()
    assert run("mustFit(panel.querySelector('.w-record button'))")
    page.locator('.ease-before summary').tap()
    page.locator('.ease-before button').nth(2).tap()
    page.locator('.w-record button').first.tap()
    assert page.locator('.ease-compare[open] .ease-values [aria-pressed=true]').inner_text() == '3'
    page.locator('.w-reference button').last.tap()
    assert page.locator('.ease-compare .ease-values [aria-pressed=true]').count() == 0
    page.locator('.ease-compare summary').tap()
    page.locator('.ease-values').first.locator('button').nth(1).tap()
    page.locator('.ease-values').last.locator('button').nth(3).tap()
    page.locator('.ease-compare>button').tap()
    assert run("record.reference.startsWith('빈손')&&record.after.includes('2 → 4')")
    page.get_by_role('button', name='다시 비교한 동작 빼기', exact=True).tap()
    page.locator('.save-note').tap()
    assert run("!readNotes()[0].text.includes('빈손')&&dailyHistory(readNotes()).size===0")
    page.get_by_role('button', name='비교한 느낌 빼기', exact=True).tap()
    assert run("!visible().includes('after')&&!panel.querySelector('.result-list').innerText.includes('2 → 4')")
    assert run("""()=>{
      const task=record.activity,area=record.area
      const sample=(after,reference)=>({time:1,rows:[[fields.area,area],[fields.activity,task],[fields.after,after],[fields.reference,reference]]})
      const history=dailyHistory([sample('아직 모르겠어요',task),sample('조건이 달라 비교를 보류했어요',task),sample('비슷해요','빈손'),sample('더 편했어요',task)])
      return history.size===1&&[...history.values()][0].length===1
    }""")
    assert not errors, errors[:3]
    print('Passed mobile CTA, different-condition scoring, privacy and history filtering')
    browser.close()
