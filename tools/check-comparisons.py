from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'share.html').resolve().as_uri()
engine = sys.argv[2] if len(sys.argv) > 2 else 'chromium'
errors = []

with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(args=['--enable-unsafe-swiftshader'] if engine == 'chromium' else [])
    page = browser.new_page(viewport={'width': 375, 'height': 812}, is_mobile=True, has_touch=True, reduced_motion='reduce')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.goto(entry)
    page.wait_for_selector('#landmarks button')
    page.set_default_timeout(12000)
    run = page.evaluate
    def tap(label):
        page.get_by_role('button', name=label, exact=True).first.tap()
    page.locator('#landmarks button:has-text("손목")').tap()
    page.wait_for_selector('#wrist-canvas[data-ready=true]')
    tap('새끼손가락 쪽')
    assert run("panel.querySelector('.primary').getBoundingClientRect().bottom<=innerHeight")
    tap('이 위치로 계속')
    tap('해당 없고 가벼운 불편감이에요')
    tap('불편했어요')
    tap('편했어요')
    assert run("wristScene.muscle==='ecu'&&wristScene.segment===-1&&!wristScene.solo")
    bounds = page.locator('#wrist-canvas').bounding_box()
    x,y=bounds['x']+bounds['width']*.40,bounds['y']+bounds['height']*.55
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+65,y)
    page.mouse.move(x,y)
    page.mouse.up()
    assert run('wristScene.segment===-1')
    page.touchscreen.tap(x,y)
    assert run("wristScene.muscle==='ecu'&&wristScene.segment===1&&!wristScene.solo")
    tap('바를 밀며 손목 고정')
    assert run("wristScene.direction==='flex'&&wristScene.checking&&!wristScene.practice")
    tap('이 동작은 편했어요 · 운동 보기')
    assert run("wristScene.practice&&wristScene.part===1&&!!panel.querySelector('.w-connection')")
    print('Passed nine-tap wrist path and drag rejection')

    run("""()=>{
      window.wristExample=(side,segment,shortcut,variant)=>{
        const hit=label=>{
          const b=[...panel.querySelectorAll('button')].find(b=>b.textContent===label)
          if(!b)throw Error(label)
          b.click()
        }
        start()
        viewer.select(bodyPoint({key:'wrist',side}))
        for(const label of ['새끼손가락 쪽','이 위치로 계속','해당 없고 가벼운 불편감이에요','불편했어요','편했어요',segment])hit(label)
        if(shortcut)panel.querySelectorAll('.w-training-shortcut')[variant].click()
        else{
          hit(wristGuide.tasks.training[0])
          hit(wristGuide.contexts.training.paths[variant].label)
        }
        const before=[wristScene.direction,wristScene.chosen,wristScene.part,wristScene.practice]
        hit('이 동작은 편했어요 · 운동 보기')
        hit('시연만 보고 메모하기')
        if(record.did!=='자료만 봤어요'||record.after)throw Error('Wrong completion')
        return JSON.stringify([before,record])
      }
    }""")
    assert run("""()=>{
      for(const side of ['왼쪽','오른쪽'])for(const s of ['시작 쪽','중간','끝 쪽'])for(const v of [0,1]){
        if(wristExample(side,s,true,v)!==wristExample(side,s,false,v))return false
      }
      start()
      return true
    }""")
    assert not errors,errors[:2]
    print('Passed 12 shortcut equivalence cases including shared notes')
    assert run('async()=>await prepareRig()&&await prepareDetails()')
    run("""()=>{
      window.selectTask=async(region,key,task)=>{
        viewer.select(bodyPoint({key:region,side:'오른쪽'}))
        answers=[{id:regions[region].observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
        Object.assign(bodyChoice,{key,task,pinned:true})
        comparisonResult()
        await Promise.resolve()
      }
      window.checkPair=async (selector,answer=false)=>{
        const button=panel.querySelector(selector)
        if(!button)throw Error('No comparison '+bodyChoice.key+' '+bodyChoice.task)
        const snapshot=()=>JSON.stringify([record,bodyChoice,$('time').value,$('view-title').textContent,$('layers').hidden])
        const saved=snapshot()
        button.click()
        const box=document.querySelector('.compare-dialog[open]')
        if(!box||box.scrollWidth>box.clientWidth+1)throw Error('Layout '+bodyChoice.key)
        const pixels=()=>{
          const shots=[...box.querySelectorAll('.pose-shot canvas:first-child')]
          if(shots.length!==2)throw Error('Missing frame')
          return shots.map(canvas=>{
            const ctx=canvas.getContext('2d')
            const data=ctx.getImageData(0,0,canvas.width,canvas.height).data
            let count=0
            for(let i=3;i<data.length;i+=4)if(data[i]>80)count++
            if(count<100)throw Error('Empty frame '+bodyChoice.key)
            return count
          })
        }
        pixels()
        for(const b of box.querySelectorAll('.compare-phase button')){
          b.click()
          pixels()
        }
        const list=box.querySelectorAll('.pose-tabs')
        if(list.length){
          list[0].lastChild.click()
          pixels()
        }
        box.querySelector('.pose-bottom button').click()
        if(!box.querySelector('.plain'))throw Error('Missing guide toggle')
        const closed=new Promise(resolve=>box.addEventListener('close',resolve,{once:true}))
        if(answer){
          const buttons=[...box.querySelectorAll('.compare-answer')]
          const chosen=buttons.at(-1)
          const label=chosen.previousElementSibling.querySelector('strong').textContent
          const before=JSON.stringify([bodyChoice.checks,record.conditions,record.did,record.exercise])
          chosen.click()
          await closed
          if(bodyScenes[bodyChoice.preview][3]!==label||!panel.querySelector('.body-answer'))throw Error('Wrong preview '+label)
          if(before!==JSON.stringify([bodyChoice.checks,record.conditions,record.did,record.exercise]))throw Error('Automatic response '+label)
        }else{
          box.close()
          await closed
          if(snapshot()!==saved)throw Error('Changed comparison state '+bodyChoice.key)
        }
      }
    }""")
    counts=run("""async()=>{
      let tasks=0,pairs=0
      for(const [region,items] of Object.entries(bodyGuide.activities)){
        for(const [task,[,,group]] of items.entries()){
          await selectTask(region,group.split(' ')[0],task)
          await checkPair('.body-checks .compare-moves')
          await checkPair('.body-checks .compare-moves',true)
          tasks++
        }
      }
      for(const [key,part] of Object.entries(bodyGuide.parts)){
        if(!part.comparison)continue
        const region=Object.keys(bodyGuide.activities).find(k=>regions[k].nearby.includes(key))
        await selectTask(region,key,-1)
        const [id,other]=part.comparison
        bodyLesson(id)
        await Promise.resolve()
        viewer.seek(.37)
        await checkPair('.compare-peer button')
        if(!panel.querySelector('.body-confirm'))throw Error('Skipped comfort check '+key)
        bodyChoice.checks[other]='잘 모르겠어요'
        bodyLesson(id)
        if(panel.querySelector('.compare-peer')?.textContent.includes(bodyScenes[other][3]))throw Error('Held '+key)
        pairs++
      }
      return [tasks,pairs]
    }""")
    assert counts == [42,12], counts
    assert not errors,errors[:3]
    print('Passed 42 task transitions and 12 single-exercise muscle comparisons, including exclusions and state restoration')
    switches=run("""async()=>{
      let count=0
      for(const [region,tasks] of Object.entries(bodyGuide.activities)){
        for(const [task,[,,group,list]] of tasks.entries()){
          const keys=group.split(' ')
          for(const key of keys)for(const id of list.split(' ')){
            const direct=k=>[...bodyGuide.parts[k].mobility,...bodyGuide.parts[k].strength].includes(id)
            if(!bodyPoses[id]||direct(key)||!bodyGuide.parts[key].observe.includes(id))continue
            const target=keys.find(direct)
            if(!target)continue
            await selectTask(region,key,task)
            const area=record.targetArea
            panel.querySelectorAll('.body-pair button')[list.split(' ').indexOf(id)].click()
            if(!panel.querySelector('.body-preview-focus')?.textContent.includes(muscles[target].label))throw Error('Missing focus '+id)
            panel.querySelector('.body-answer button').click()
            if(bodyChoice.preview)panel.querySelector('.body-checks > .body-options:not(.body-pair,.body-answer,.body-chips) button').click()
            const change=panel.querySelector('.body-focus-switch')
            if(!change||record.targetArea!==area||bodyChoice.key!==key)throw Error('Changed before consent '+id)
            const checks=record.conditions
            change.click()
            if(bodyChoice.key!==target||record.conditions!==checks||!record.targetArea.includes(muscles[target].label))throw Error('Wrong focus '+id)
            if(!bodyPlan().candidates.some(c=>c.id===id&&c.role==='direct'&&c.confirmed))throw Error('Wrong link '+id)
            await selectTask(region,key,task)
            bodyChoice.checks[id]='잘 모르겠어요'
            comparisonResult()
            if(panel.querySelector('.body-focus-switch'))throw Error('Offered held switch '+id)
            count++
          }
        }
      }
      return count
    }""")
    assert switches == 10,switches
    print('Passed 10 optional switches to directly linked muscles, preserving consent and answers')
    for width,height in ((320,568),(1360,900)):
        page.set_viewport_size({'width':width,'height':height})
        run("""async()=>{
          await selectTask('shin','calf',1)
          await checkPair('.body-checks .compare-moves',true)
          if(document.documentElement.scrollWidth>innerWidth)throw Error('Overflow')
        }""")
        assert not errors,errors[:3]
        print('Passed comparison handoff at width',width)
    browser.close()
