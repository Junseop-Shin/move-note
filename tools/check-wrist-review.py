from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'share.html').resolve().as_uri()
capture = Path(sys.argv[2]) if len(sys.argv) > 2 else None


def press(*names):
    for name in names:
        run("""t=>{
          const bs=[...panel.querySelectorAll('button')]
          const b=bs.find(b=>b.textContent===t)||bs.find(b=>b.textContent.includes(t))
          if(!b)throw Error('Missing option '+t)
          b.click()
        }""", name)
        assert run("document.documentElement.scrollWidth<=innerWidth"), name


def snapshot(name):
    page.wait_for_selector('#wrist-canvas[data-ready=true]')
    if capture:
        page.locator('#wrist-view').screenshot(path=capture / f'{width}-{name}.png')


def scenario(edge, *feelings):
    run("start();viewer.select(bodyPoint({key:'wrist',side:'오른쪽'}))")
    press(side + ' 손목', edge, '이 위치로 계속', '해당 없고', *feelings)


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for side, width in [('오른쪽', 1280), ('왼쪽', 375)]:
        errors = []
        page = browser.new_page(viewport={'width': width, 'height': 860}, reduced_motion='reduce')
        page.on('pageerror', lambda error: errors.append(str(error)))
        run = page.evaluate
        page.goto(entry + '#wrist')
        page.wait_for_selector('#wrist-canvas[width]')
        page.set_default_timeout(12000)
        assert run('''()=>{
          let checked=0
          for(const [task,context] of Object.entries(wristGuide.contexts)){
            for(const [variant,path] of context.paths.entries()){
              if(!path.observe||!context.sources.some(k=>k.startsWith('task_')))return false
              for(const id of Object.keys(wristGuide.muscles)){
                const {preferred}=wristRoute('back',0,{},task,variant,id)
                for(const answer of [0,1,2,undefined]){
                  const responses=answer===undefined?{}:{[preferred]:answer}
                  const route=wristRoute('back',0,responses,task,variant,id)
                  if(route.conflict){
                    if(route.choices.length||route.pending.length)return false
                  }else if(path.order.includes(preferred)){
                    if(answer===0&&route.choices[0]!==preferred)return false
                    if(answer===undefined&&route.target!==preferred)return false
                    if(answer&&[...route.choices,...route.pending].includes(preferred))return false
                  }else if(route.choices.includes(preferred)||route.pending.includes(preferred))return false
                  checked++
                }
              }
            }
          }
          return checked===392
        }''')
        scenario('새끼손가락 쪽', '불편했어요', '편했어요')
        press('자쪽손목폄근', '중간', '벤치프레스나', '벤치프레스처럼', '이 동작은 편했어요')
        assert run("wristScene.focus==='ecu'&&wristScene.part===1&&wristScene.direction==='flex'")
        assert run("!!document.querySelector('#source-list a[href*=\"37125755\"]')")
        assert run("panel.querySelector('.w-priority').textContent.includes('아래팔 뒤')")
        assert run("panel.querySelectorAll('.w-roles button').length===1")
        snapshot('plan')
        for name, value in [('시작', 0), ('움직인 순간', 50), ('돌아오는 중', 75)]:
            press(name)
            assert run("+$('wrist-time').value") == value
        run("panel.querySelector('.w-roles button').click()")
        assert run("wristScene.study&&wristScene.direction==='extend'&&wristScene.focus==='ecu'&&!wristScene.practice")
        press('움직인 순간')
        snapshot('role')
        press('내 운동으로 돌아가기', '양손 시연', '두 손 위치')
        snapshot('pair')
        press('한 손 운동', '손목 고정 · 저항', '힘의 방향')
        assert run("wristScene.resistance==='combined'&&wristScene.focus==='ecu'&&panel.textContent.includes('따라 하지 마세요')")
        snapshot('combined')
        press('덤벨 강화', '덤벨 굽힘 · 탁자 지지', '올린 순간')
        assert run("wristScene.demo.id==='14'&&wristScene.cutaway==='flex'")
        snapshot('weight')
        press('시연만 보고')
        assert run("record.lessons.includes('자쪽손목폄근')&&!record.after&&record.did==='자료만 봤어요'")
        scenario('가운데', '편했어요', '편했어요')
        press('뻣뻣', '손목을 굽히거나', '강화 원리', '힘의 방향')
        assert run("wristScene.resistance==='extension'&&wristScene.pair.centered&&wristScene.pair.directions.join()==='extend'")
        snapshot('extension')
        scenario('새끼손가락 쪽', '불편했어요', '편했어요')
        press('자쪽손목굽힘근', '끝 쪽', '벤치프레스나', '덤벨로 손목을', '이 동작은 편했어요')
        assert run("wristScene.direction==='extend'&&wristScene.focus==='fcu'&&wristScene.part===2")
        assert run("panel.querySelector('.w-connection').textContent.includes('덤벨 굽힘')")
        press('양손 시연','두 손 위치')
        snapshot('assisted')
        assert not errors, errors
        print(f'Passed role, cues, two resistance directions, grip support, landmarks and memo at {width}')
        page.close()
    browser.close()
