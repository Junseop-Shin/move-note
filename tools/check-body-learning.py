from pathlib import Path
import sys

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
entry = sys.argv[1] if len(sys.argv) > 1 else (root / 'share.html').as_uri()
if not entry.startswith(('https://', 'http://', 'file://')):
    entry = Path(entry).resolve().as_uri()
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 840}, reduced_motion='reduce')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/metrics/*.txt', lambda route: route.fulfill(status=200, body='ok'))
    page.route('**/cdn-cgi/rum**', lambda route: route.fulfill(status=204))
    page.goto(entry + '#guide', timeout=60000)
    page.locator('.body-study').wait_for(timeout=60000)
    run = page.evaluate
    assert run('async()=>!flat&&await prepareDetails()')
    run("""()=>{
      window.tapGuide=selector=>{
        const el=panel.querySelector(selector)
        if(!el)throw Error('Missing '+selector+' in '+current)
        el.click()
      }
      window.selectTask=(key,i)=>{
        viewer.select(bodyPoint({key,side:'오른쪽',zone:regions[key].zones?'front':''}))
        answers=[{id:route().first||regions[key].observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
        comparisonResult()
        tapGuide('.body-tasks button:nth-child('+(i+1)+')')
      }
    }""")
    assert run("""()=>{
      const ids=Object.values(bodyGuide.sections).flat()
      const available=new Set()
      for(const key of Object.keys(bodyGuide.parts)){
        const box=document.createElement('div')
        bodyEvidence(box,key)
        for(const a of box.querySelectorAll('a'))available.add(a.pathname.split('/')[1])
      }
      for(const id of ids){
        const box=document.createElement('div')
        bodyEvidence(box,bodyGuide.library[id].focus,id)
        for(const a of box.querySelectorAll('a'))available.add(a.pathname.split('/')[1])
      }
      return new Set(ids).size===73&&ids.length===73&&Object.keys(studyPoses).length===7&&
        Object.keys(bodyGuide.studies).length===78&&Object.keys(bodyGuide.studies).every(k=>available.has(k))
    }""")
    print('Passed study links across all 87 anatomy entries and 73 scenes')
    for width, height, side in [(1280, 840, '오른쪽'), (375, 812, '왼쪽')]:
        page.set_viewport_size({'width': width, 'height': height})
        total = 0
        for group, ids in enumerate(run('Object.values(bodyGuide.sections)')):
            run("i=>tapGuide('.body-categories button:nth-child('+(i+1)+')')", group)
            if width == 375:
                run("tapGuide('.body-side button:last-child')")
            for index, motion in enumerate(ids):
                outcome = run("""async ([i,id,side])=>{
                  tapGuide('.body-list button:nth-child('+(i+1)+')')
                  await prepareDetails()
                  const selected=panel.querySelector('.body-side [aria-pressed=true]').textContent
                  if(!selected.includes(side)||panel.querySelector('h1').textContent!==bodyScenes[id][3])return 'selection'
                  if(panel.querySelector('.body-confirm,.body-recheck,.body-next')||pick||record.exercise)return 'safety'
                  if(!panel.querySelector('.body-evidence a')||!panel.textContent.includes(bodyGuide.library[id].caption))return 'content'
                  if(panel.querySelector('.body-gear'))tapGuide('.body-gear button:last-child')
                  await prepareDetails()
                  tapGuide('.body-scrub button:last-child')
                  await new Promise(requestAnimationFrame)
                  const c=$('motion-lines'),ctx=c.getContext('2d')
                  if(c.hidden||$('muscle-detail').hidden||!ctx.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>100))return 'visual'
                  if(document.documentElement.scrollWidth>innerWidth)return 'overflow'
                  return 'ok'
                }""", [index, motion, side])
                assert outcome == 'ok', (width, motion, outcome, errors[:1])
                total += 1
        assert total == 73
        print('Passed all 73 scenes, side selection, equipment, overlays and width', width)

    print(run("""async ()=>{
      start()
      let tasks=0,compared=0
      for(const [region,rows] of Object.entries(bodyGuide.activities)){
        for(const [i,row] of rows.entries()){
          selectTask(region,i)
          const ids=row[3].split(' ')
          if(panel.querySelectorAll('.body-pair button').length!==ids.length)throw Error(region+': pair')
          for(const [j,id] of ids.entries()){
            tapGuide('.body-pair button:nth-child('+(j+1)+')')
            await prepareDetails()
            if(bodyChoice.preview!==id||$('quick-stop').hidden)throw Error(region+': preview')
            if(studyPoses[id]){
              if(panel.querySelector('.body-answer')||bodyPlan().candidates.some(c=>c.id===id))throw Error(id+': scope')
              continue
            }
            tapGuide('.body-answer button:last-child')
            if(bodyPlan().candidates.some(c=>c.id===id)||!record.conditions.includes('잘 모르겠어요'))throw Error(id+': held')
            tapGuide('.body-chips button')
            if(record.conditions)throw Error(id+': clear')
            if(document.documentElement.scrollWidth>innerWidth)throw Error(id+': overflow')
            compared++
          }
          tasks++
        }
      }
      if(tasks!==42)throw Error('Incomplete task coverage')
      return [tasks+' tasks',compared+' preview and exclusion paths']
    }"""))
    for first, choice in [(True, 'clam'), (False, 'abduct')]:
        run("""first=>{
          selectTask('hip',1)
          tapGuide('.body-pair button:first-child')
          tapGuide('.body-answer button:nth-child('+(first?2:1)+')')
          tapGuide('.body-answer button:nth-child('+(first?1:2)+')')
        }""", first)
        assert run('bodyPlan().candidates[0].id') == choice
        run("tapGuide('.body-next');if(panel.querySelector('.body-confirm'))throw Error('Repeated comfort check');tapGuide('.body-recheck');tapGuide('.choice')")
        assert run("current==='result'&&visible().includes('conditions')&&visible().includes('after')")
        page.get_by_role('button', name='자세별 추가 응답 빼기', exact=True).click()
        assert run("!visible().includes('conditions')")
    run("""selectTask('hip',1);tapGuide('.body-pair button:first-child');tapGuide('.body-limits button:last-child')""")
    assert run("""bodyPlan().candidates.length>0&&bodyPlan().candidates.every(c=>bodyGuide.library[c.id].kind!=='strength')""")
    run("tapGuide('.body-chips button');tapGuide('.body-goals button:last-child')")
    assert run("bodyGuide.library[bodyPlan().candidates[0].id].kind==='strength'")
    run("tapGuide('.body-next');tapGuide('.body-peers button:last-child')")
    assert run("panel.querySelector('.body-peers button:last-child').ariaPressed==='true'")
    run("start();switchToMap();tapGuide('.body-library')")
    assert run("flat&&current==='study'&&!panel.querySelector('.body-scrub')&&!!panel.querySelector('.body-evidence')")
    assert not errors, errors[:3]
    print('Passed reversed hip choices, load and goal filters, peers, recheck, redaction and map fallback')
    browser.close()
