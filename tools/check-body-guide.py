from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

entry = sys.argv[1] if len(sys.argv) > 1 else 'share.html'
if not entry.startswith(('https://', 'http://')):
    entry = Path(entry).resolve().as_uri()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1360, 'height': 900}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(entry)
    page.wait_for_function('typeof viewer!=="undefined"&&!!viewer')
    run = page.evaluate
    assert run("async()=>!flat&&await prepareRig()&&await prepareDetails()")
    print(run("""()=>{
      const seen=new Set(),played=new Set()
      let cases=0
      for(const [key,region] of Object.entries(regions)){
        for(const id of region.nearby){
          const part=bodyGuide.parts[id]
          if(!part?.action||!part.landmark||!part.compare)throw Error(id)
          seen.add(id)
        }
        const tasks=bodyGuide.activities[key]
        if(!tasks){
          if(region.path&&key!=='wrist')throw Error('Missing tasks: '+key)
          continue
        }
        for(const side of ['오른쪽','왼쪽']){
          for(const zone of Object.keys(region.zones||{'':0})){
            viewer.select(bodyPoint({key,side,zone}))
            answers=[{id:route().first||region.observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
            for(const task of [-1,...tasks.keys()]){
              const order=bodyOrder(0,task)
              if(order.length!==region.nearby.length)throw Error(key+' missing muscle')
              if(task>=0&&!tasks[task][2].split(' ').includes(order[0]))throw Error(key+' task order')
              for(const id of order){
                for(const index of [-1,0,1,2]){
                  const state={key:id,index,task,rejected:new Set()}
                  const {candidates}=bodyPlan(state)
                  if(!candidates.length)throw Error(key+' '+id)
                  for(const item of candidates){
                    if(!bodySteps[item.id]||!clips['body_'+item.id]?.url.startsWith('https://'))throw Error(item.id)
                    played.add(item.id)
                  }
                  for(const value of ['불편했어요','잘 모르겠어요']){
                    for(const a of answers){
                      a.value=value
                      const filtered=bodyPlan(state)
                      if(filtered.candidates.some(c=>bodyGuide.overlap[c.id].includes(a.id)))throw Error(id+' bypass')
                      a.value='편했어요'
                      cases++
                    }
                  }
                }
              }
            }
          }
        }
      }
      if(seen.size!==87||played.size!==Object.keys(bodyPoses).length)throw Error('Unreachable guide '+played.size)
      return [seen.size+' muscles',played.size+' reachable scenes',cases+' exclusion cases']
    }"""))
    run("""()=>{
      window.testArea=(key,zone='',side='오른쪽')=>{
        viewer.select(bodyPoint({key,side,zone}))
        answers=[{id:regions[key].observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
        comparisonResult()
      }
      window.tapBody=sel=>{
        const btn=panel.querySelector(sel)
        if(!btn)throw Error('Missing '+sel+' in '+current)
        btn.click()
      }
    }""")
    for region in run('Object.keys(bodyGuide.activities)'):
        for case in range(3):
            result=run("""async ([key,i])=>{
              testArea(key,regions[key].zones?'front':'')
              await Promise.resolve()
              tapBody('.body-tasks button:nth-child('+(i+1)+')')
              await Promise.resolve()
              const muscle=bodyChoice.key
              if(record.activity!==bodyGuide.activities[key][i][0])throw Error('Wrong task '+key)
              if(bodyGuide.parts[muscle].route.labels)tapBody('.body-segments button:nth-child(3)')
              await Promise.resolve()
              const priority=bodyPlan().candidates[0]
              tapBody('.body-next')
              await Promise.resolve()
              tapBody('.body-scrub button:last-child')
              if(priority.role!=='observe'){
                tapBody('.body-confirm')
                await Promise.resolve()
                if(!record.exercise||!panel.querySelector('.body-recheck'))throw Error('No recheck '+key)
              }
              if($('motion-lines').hidden||!$('stage').classList.contains('body-guided'))throw Error('No overlay '+key)
              return [current,document.documentElement.scrollWidth<=innerWidth]
            }""",[region,case])
            assert result == ['guided',True],(region,case,result)
    print('Passed all 42 task paths')
    page.set_viewport_size({'width':375,'height':812})
    run("testArea('shin','back')")
    page.wait_for_selector('.body-segments button')
    run("tapBody('.body-segments button:nth-child(3)')")
    assert run("bodyPlan().candidates[0].id==='calfStraight'&&record.targetArea.includes('중간')")
    run("tapBody('.body-next')")
    page.wait_for_selector('#muscle-detail')
    assert run("!$('quick-stop').hidden && document.documentElement.scrollWidth<=innerWidth")
    run("tapBody('.body-confirm');tapBody('.body-recheck')")
    assert run("current==='recheck'")
    run("tapBody('.choice')")
    assert run("current==='result'&&visible().includes('targetArea')&&visible().includes('after')")
    page.get_by_role('button',name='선택한 근육과 구간 빼기',exact=True).click()
    page.get_by_role('button',name='이 기기에 저장',exact=True).click()
    assert run("!readNotes()[0].text.includes('장딴지근')&&!visible().includes('targetArea')")
    run("testArea('shin','back');tapBody('.body-options button:nth-child(2)')")
    assert run("bodyChoice.key==='soleus'&&bodyPlan().candidates[0].id==='calfBent'")
    run("tapBody('.body-next');tapBody('.body-reject button:nth-child(2)')")
    assert run("!bodyPlan().candidates.some(c=>c.id==='calfBent')&&!record.exercise")
    run("testArea('knee');answers[0].value='잘 모르겠어요';answers[1].value='불편했어요';comparisonResult()")
    assert run("!panel.querySelector('.body-next')||panel.querySelector('.body-next').textContent.includes('시연만')")
    run("testArea('shoulder','back');tapBody('.body-next');$('quick-stop').click()")
    assert run("current==='stop'&&$('muscle-detail').hidden&&$('motion-lines').hidden&&!record.exercise")
    print('Passed mobile muscle priority, comfort gates, recheck, redaction and stop')
    run("viewer.select(bodyPoint({key:'thigh',side:'왼쪽',zone:'back'}))")
    for key in run("Object.keys(bodyPoses)"):
        outcome=run("""async id=>{
          render('guided',2,record.area,bodyPoses[id][3],'','body_'+id)
          viewer.guide('hamstring',1)
          viewer.seek(.25)
          await new Promise(requestAnimationFrame)
          const c=$('motion-lines')
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
          const hasInk=pixels.some((p,i)=>i%4===3&&p>100)
          viewer.seek(.5)
          return [hasInk,!$('muscle-detail').hidden]
        }""",key)
        assert outcome==[True,True],(key,outcome)
    print('Passed mobile motion overlays and anatomy insets')
    run("start();switchToMap();testArea('hip');tapBody('.body-next');tapBody('.body-confirm')")
    assert run("flat&&current==='guided'&&!panel.querySelector('.body-scrub')&&!!record.exercise")
    assert not errors, errors[:5]
    browser.close()
    print('Passed map fallback with no browser errors')
