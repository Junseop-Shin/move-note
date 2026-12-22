from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'share.html').resolve().as_uri()
engine = sys.argv[2] if len(sys.argv) > 2 else 'chromium'
errors = []

with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(args=['--enable-unsafe-swiftshader'] if engine == 'chromium' else [])
    p = browser.new_page(viewport={'width': 375, 'height': 812}, is_mobile=True, has_touch=True, reduced_motion='reduce')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(entry + '#guide')
    p.locator('.body-study').wait_for(timeout=60000)
    run = p.evaluate
    assert run('async()=>!flat&&await prepareDetails()')
    run("""()=>{
      window.clickLabel=name=>{
        const button=[...panel.querySelectorAll('button')].find(b=>b.textContent===name)
        if(!button)throw Error('Missing '+name)
        button.click()
      }
      window.checkTags=selector=>{
        const tags=[...document.querySelectorAll(selector+' .segment-tags button')]
        return tags.length===3&&tags.every(b=>{
          const r=b.getBoundingClientRect()
          return r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })
      }
      window.checkDialog=()=>{
        const dialog=document.querySelector('.pose-dialog[open]')
        if(!dialog||dialog.scrollWidth>dialog.clientWidth)return 'layout'
        const shots=[...dialog.querySelectorAll('.pose-shot canvas:first-child')]
        if(shots.length!==2||shots.some(canvas=>{
          const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
          return !pixels.some((v,i)=>i%4===3&&v>80)
        }))return 'blank frame'
        dialog.querySelector('.pose-tabs button:nth-child(2)').click()
        dialog.querySelector('.pose-bottom button').click()
        if(!dialog.querySelector('.plain'))return 'guides'
        dialog.close()
        return 'ok'
      }
    }""")
    scenes = run("Object.keys(bodyScenes)")
    assert len(scenes) == 73
    for scene in scenes:
        result = run("""async id=>{
          showBodyStudy(id)
          await new Promise(requestAnimationFrame)
          viewer.seek(.38)
          panel.querySelector('.pose-open').click()
          return $('time').value==='380'?checkDialog():'lost position'
        }""", scene)
        assert result == 'ok', (scene, result, errors)
    print('Passed paired camera views and timeline restoration in all 73 scenes')

    groups = run('Object.keys(bodyGuide.parts).filter(k=>bodyGuide.parts[k].route.labels?.length)')
    assert len(groups) >= 25
    for key in groups:
        result = run("""async key=>{
          const region=Object.keys(regions).find(r=>regions[r].nearby.includes(key))
          viewer.select(bodyPoint({key:region,side:'왼쪽'}))
          render('comparison',1,'','')
          bodyDetails(key,-1,panel,i=>window.chosenSection=i)
          await new Promise(requestAnimationFrame)
          document.querySelector('#layers [data-layer=solo]').click()
          await new Promise(requestAnimationFrame)
          if(!checkTags('#stage'))return 'tag covered'
          window.chosenSection=-1
          document.querySelector('#stage>.segment-tags button:nth-child(2)').click()
          return chosenSection===1?'ok':'segment'
        }""", key)
        assert result == 'ok', (key, result, errors)
    print('Passed isolated muscle labels for', len(groups), 'body muscles')

    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'thigh',side:'오른쪽',zone:'proximal'}))
      panel.querySelector('.spot button').click()
    }""")
    assert run("pick.side==='왼쪽'&&pick.zone==='proximal'&&pick.pos.x>0&&pick.pos.y>.646")
    run("start();viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))")
    p.wait_for_selector('#wrist-canvas[data-ready=true]')
    run("""()=>{
      clickLabel('새끼손가락 쪽')
      clickLabel('아래팔 쪽')
      clickLabel('왼쪽 손목')
      clickLabel('위치만 메모하기')
    }""")
    assert run("pick.side==='왼쪽'&&wristScene.side===pick.side&&record.area.includes('새끼손가락 쪽 · 아래팔 쪽')&&wristScene.spot.x<0")
    print('Passed side correction and wrist location-only record')
    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'wrist',side:'왼쪽'}))
      clickLabel('새끼손가락 쪽')
      clickLabel('이 위치로 계속')
      clickLabel('해당 없고 가벼운 불편감이에요')
      for(const id of Object.keys(wristGuide.directions))clickLabel(wristGuide.directions[id].name)
      clickLabel('불편했어요')
      clickLabel('편했어요')
    }""")
    for key in run('Object.keys(wristGuide.muscles)'):
        assert run("""key=>{
          clickLabel(wristGuide.muscles[key].name)
          if(!wristScene.solo)$('isolate').click()
          return checkTags('#wrist-view')
        }""", key), key
    print('Passed isolated wrist muscle labels')

    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))
      clickLabel('새끼손가락 쪽')
      clickLabel('이 위치로 계속')
      clickLabel('해당 없고 가벼운 불편감이에요')
      clickLabel('불편했어요')
      clickLabel('편했어요')
      $('isolate').click()
    }""")
    p.locator('#wrist-view .segment-tags button').nth(1).tap()
    assert run("wristScene.muscle==='ecu'&&wristScene.segment===1&&wristScene.solo")
    run("""()=>{
      clickLabel('벤치프레스나 덤벨 운동을 할 때')
      clickLabel('벤치프레스처럼 바를 밀며 손목을 고정할 때')
      clickLabel('이 동작은 편했어요 · 운동 보기')
    }""")
    for pair in (False, True):
        if pair:
            p.locator('.w-variants button').last.tap()
        p.locator('.pose-open').tap()
        assert run('checkDialog()') == 'ok'
    print('Passed one- and two-hand reference poses')

    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'shoulder',side:'오른쪽',zone:'front'}))
      record.activity='task'
      record.after='result'
      record.note='private'
      summary()
      clickLabel('이 기기에 저장')
      record.after='repeat'
      summary()
      clickLabel('이 기기에 저장')
      Object.defineProperty(navigator,'share',{value:async data=>{window.lastShare=data}})
      Object.defineProperty(navigator,'canShare',{value:data=>!!data.files})
    }""")
    p.locator('#history').tap()
    p.locator('#entries summary').first.tap()
    assert p.locator('.saved-log time').count() == 2
    p.locator('details[open] input[aria-label="전할 말 공유에 포함"]').uncheck()
    p.locator('details[open] .preview-note').tap()
    p.locator('.preview-tabs button').last.tap()
    p.locator('.preview-bottom button').first.tap()
    assert run("lastShare.text.includes('repeat')&&!lastShare.text.includes('private')&&readNotes()[0].text.includes('private')")
    p.locator('.preview-tabs button').first.tap()
    p.locator('.preview-bottom button').first.tap()
    assert run("""async()=>{
      const png=lastShare.files[0]
      return png.type==='image/png'&&await new Promise(resolve=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result===document.querySelector('.card-preview canvas').toDataURL())
        reader.readAsDataURL(png)
      })
    }""")
    assert not errors, errors[:2]
    print('Passed daily history, redaction, text and exact PNG payload using a mock share target')
    browser.close()
