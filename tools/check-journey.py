from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'share.html').resolve().as_uri()

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(entry)
    p.wait_for_selector('.body-library')
    result=p.evaluate("""()=>{
      switchToMap()
      const click=s=>{let el=panel.querySelector(s);if(!el)throw new Error(s+' '+current); el.click()}
      const output=[]
      for (const [region,tasks] of Object.entries(bodyGuide.activities)){
         for(const [task,[name,reason,parts,list]] of tasks.entries()){
           const ids=list.split(' ')
           for(const good of ids.filter(k=>bodyPoses[k]))for(const bad of ids.filter(k=>bodyPoses[k]&&k!==good)){
             viewer.select(bodyPoint({key:region,side:'오른쪽',zone:regions[region].zones?.front?'front':''}))
             answers=[{id:route().first||regions[region].observe[0],value:'편했어요'},{id:route().second,value:'편했어요'}]
             comparisonResult()
             click('.body-tasks button:nth-child('+(task+1)+')')
             const select=id=>click('.body-pair button:nth-child('+(ids.indexOf(id)+1)+')')
             select(good)
             click('.body-answer button')
             if(bodyChoice.preview!==bad)select(bad)
             click('.body-answer button:nth-child(2)')
             const plan=bodyPlan(), top=plan.candidates[0]?.id
             if(plan.candidates.some(c=>c.id===bad))throw Error('Offered held action '+bad)
             const out={top,good,held:plan.blocked.includes(good),task:name}
             if(out.held&&!panel.querySelector('.body-hold-reason'))throw Error('No explanation '+good)
             click('.body-next')
             if(panel.querySelector('.body-confirm')){
               if(top===good)throw Error('Repeated question '+good)
               click('.body-confirm')
             }
             if(panel.querySelector('.body-recheck')){
               click('.body-recheck')
               if(record.reference!==name)throw Error('Wrong comparison '+name)
               out.compared=true
               click('.choice')
               if(!record.after||record.activity!==name)throw Error('Incomplete record '+name)
             }else if(!record.lessons)throw Error('No exercise or observation '+top)
             output.push(out)
           }
         }
      }
      return output
    }""")
    assert len(result)==94 and len({r['task'] for r in result})==41
    assert sum(bool(r.get('compared')) for r in result)==90
    assert not errors,errors[:3]
    print('Passed 94 mixed responses, 90 daily comparisons and 4 observation paths')

    p.close()
    p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True,reduced_motion='reduce')
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.route('**/assets/detail-more-6.js',lambda route:route.abort())
    p.goto(entry)
    p.wait_for_selector('#landmarks button')
    run=p.evaluate
    run("""()=>{
      window.tapExact=name=>{
        const b=[...panel.querySelectorAll('button')].find(el=>el.textContent===name)
        if(!b)throw Error(name+' / '+current)
        b.click()
      }
      window.tapPart=name=>{
        const b=[...panel.querySelectorAll('button')].find(el=>el.textContent.includes(name))
        if(!b)throw Error(name+' / '+current)
        b.click()
      }
      window.selectWrist=()=>{
        start()
        viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))
        for(const name of ['새끼손가락 쪽','이 위치로 계속','해당 없고'])tapPart(name)
        tapExact('불편했어요')
        tapExact('편했어요')
      }
    }""")
    for width,height in [(320,640),(375,812),(430,932),(1360,900)]:
        p.set_viewport_size({'width':width,'height':height})
        for view in ['front','back']:
            p.locator('#'+view).tap()
            p.wait_for_timeout(240)
            assert run("""()=>{
              const labels=[...document.querySelectorAll('#landmarks button')]
              return labels.length===6&&labels.every(node=>{
                const r=node.getBoundingClientRect()
                return [r.top+4,r.bottom-4].every(y=>document.elementFromPoint(r.x+r.width/2,y)===node)
              })
            }"""),(width,view)
    print('Passed front and rear tap targets at 320, 375, 430 and 1360')
    p.set_viewport_size({'width':375,'height':812})
    run('selectWrist()')
    p.wait_for_selector('#wrist-canvas[data-ready=true]')
    assert run("""()=>{
      for(const [task,context] of Object.entries(wristGuide.contexts)){
        for(const [i,path] of context.paths.entries()){
          const start=explicit=>{
            selectWrist()
            if(explicit)tapExact('자쪽손목폄근')
            tapExact(wristGuide.tasks[task][0])
            tapExact(path.label)
            return [wristScene.direction,wristScene.chosen,panel.querySelector('h1').textContent]
          }
          const a=start(false),b=start(true)
          if(!a[0]||a[1]!=='ecu'||a.join()!==b.join())throw Error(task+' '+i+' '+a+' '+b)
        }
      }
      return true
    }""")
    print('Passed 14 wrist paths with and without repeat selection')
    run("""()=>{
      selectWrist()
      tapExact('중간')
      tapPart('벤치프레스나 덤벨')
      tapPart('벤치프레스처럼 바를 밀며')
      tapPart('이 동작은 편했어요')
    }""")
    assert run("wristScene.direction==='flex'&&wristScene.part===1&&!!panel.querySelector('.w-variants')")
    p.locator('#wrist-speed').tap()
    assert p.locator('#wrist-speed').inner_text()=='0.5×'
    p.locator('#wrist-guides').tap()
    assert not p.locator('#wrist-cues').is_visible()
    p.locator('#wrist-guides').tap()
    run("tapPart('시연만 보고 메모하기')")
    p.get_by_role('button',name='선택한 근육과 구간 빼기',exact=True).tap()
    run("tapPart('관리 방법으로 돌아가기');tapPart('시연만 보고 메모하기')")
    assert run("!visible().includes('targetArea')")
    run("tapExact('이 기기에 저장')")
    assert run("!JSON.stringify(readNotes()[0]).includes('중간')&&resumable(readNotes()[0])")
    p.locator('#history').tap()
    p.locator('#entries summary').tap()
    p.locator('.daily-repeat').tap()
    assert run("panel.innerText.includes('응급실')")
    run("tapPart('해당 없고')")
    assert run("current==='recheck'&&record.reference.includes('벤치프레스')")
    run("tapExact('비슷했어요')")
    assert run("current==='result'&&record.after==='비슷했어요'")
    print('Passed slow motion, guides, private edits, storage, safety and daily follow-up')
    run("""()=>{
      start()
      viewer.select(bodyPoint({key:'shoulder',side:'오른쪽',zone:'front'}))
      tapPart('이 위치로')
      tapPart('해당하지')
    }""")
    p.wait_for_selector('#stage[data-page=compare]')
    run("tapExact('편했어요');tapExact('편했어요')")
    p.wait_for_selector('#layers:not([hidden])')
    assert run("preparedPacks.size===bodyGuide.packs.bone.length")
    for layer in ['bones','solo','all']:
        p.locator(f'#layers [data-layer="{layer}"]').tap()
        assert run("document.querySelector('#layers [aria-pressed=true]').dataset.layer")==layer
    assert not errors,errors[:3]
    print('Passed anatomy layers with an unrelated pack blocked')
    b.close()
