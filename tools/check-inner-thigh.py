import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

entry = Path(sys.argv[1] if len(sys.argv)>1 else 'share.html').resolve().as_uri()
capture = '--capture' in sys.argv


def tap(text):
    run("""text=>{
      const options=[...panel.querySelectorAll('button')]
      const button=options.find(b=>b.textContent===text)||options.find(b=>b.textContent.includes(text))
      if(!button)throw Error(current+' missing '+text)
      button.click()
    }""", text)


def select(key, side, zone=''):
    run("([key,side,zone])=>{start();viewer.select(bodyPoint({key,side,zone}))}", [key,side,zone])


def point(x,y):
    run('start()')
    page.wait_for_timeout(250)
    bounds=page.locator('#scene').bounding_box()
    scale=bounds['height']/2.01
    page.mouse.click(bounds['x']+bounds['width']/2+x*scale,bounds['y']+bounds['height']/2+(.775-y)*scale)
    return run('[pick?.key,pick?.side,pick?.zone]')


def confirm():
    tap('이 위치로')
    tap('해당하지')
    page.wait_for_function("current==='compare'")


def snapshot(name):
    if capture:
        page.wait_for_timeout(225)
        page.screenshot(path='docs/'+name+'.png')


with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1360,'height':945},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(entry)
    run=page.evaluate
    page.wait_for_function("typeof viewer!=='undefined'&&!!viewer")
    assert run('async()=>await prepareRig()&&await prepareDetails()')
    run("""()=>{
      const original=saveCard
      saveCard=(rows,...args)=>{window.exportRows=rows;return original(rows,...args)}
    }""")
    for width in [1360,375]:
        page.set_viewport_size({'width':width,'height':945 if width==1360 else 812})
        for side,s in [('오른쪽',-1),('왼쪽',1)]:
            for x,y,zone in [(.037,.574,'inner'),(.036,.673,'proximal'),(.066,.58,'front')]:
                result=point(x*s,y)
                assert result==['thigh',side,zone],(width,x,y,result)
            select('groin',side)
            tap('골반 앞쪽이 접히는 곳')
            assert run("pick.zone==='crease'&&record.area.includes('골반 앞쪽')")
            confirm()
            tap('편했어요')
            tap('잘 모르겠어요')
            assert run("answers[0].id==='march'&&answers[1].id==='body_squeeze'&&bodyChoice.key==='psoas_major'")
            select('groin',side)
            tap('허벅지 안쪽 맨 위')
            tap('치골 중앙')
            assert run("pick.side==='가운데'&&!panel.textContent.includes('동작 확인하기')")
            tap('골반뼈와 중앙')
            tap('해당하지')
            page.wait_for_function("current==='anatomy'")
            if width==1360 and s<0:
                snapshot('pelvis-center')
            tap('위치만 메모하기')
            assert run("visible().join()==='area'")
            select('thigh',side,'proximal')
            confirm()
            tap('편했어요')
            tap('잘 모르겠어요')
            assert run("bodyPlan().blocked.includes('groinStretch')&&bodyPlan().candidates[0].id==='squeeze'")
            select('thigh',side,'inner')
            confirm()
            tap('불편했어요')
            tap('무릎을 모을 때')
            tap('당겼어요')
            tap('편했어요')
            assert run("""bodyChoice.key==='adductor_longus'&&bodyPlan().candidates.length===1&&
              bodyPlan().candidates[0].id==='groinStretch'&&bodyPlan().blocked.includes('adduct')&&
              bodyPlan().blocked.includes('squeeze')""")
            page.wait_for_selector('.body-segments button')
            tap('허벅지 안쪽 중간')
            assert run("record.targetArea.includes('장내전근')")
            if width==1360 and s<0:
                snapshot('inner-thigh')
            tap('먼저 볼 운동')
            if s>0:
                tap('잘 모르겠어요')
                assert run("""current==='comparison'&&!panel.querySelector('.body-next')&&
                     !panel.textContent.includes('운동 살펴보기')&&!record.exercise""")
                tap('여기까지 메모')
                continue
            tap('편했어요 · 운동 설명')
            run('viewer.seek(.5)')
            page.wait_for_selector('#muscle-detail')
            snapshot('inner-thigh-motion' if width==1360 else 'inner-thigh-mobile')
            assert run("document.documentElement.scrollWidth<=innerWidth")
            if width==1360:
                tap('해 봤어요 · 전후')
                tap('비슷했어요')
                assert run("record.after==='비슷했어요'&&record.did==='해 봤어요'")
            else:
                tap('시연만 봤어요')
                assert run("!record.after&&record.did==='시연만 봤어요'")
            page.get_by_role('button',name='선택한 근육과 구간 빼기',exact=True).click()
            with page.expect_download() as download:
                tap('이미지 저장')
            assert download.value.suggested_filename.endswith('.png')
            tap('이 기기에 저장')
            assert run("""!JSON.stringify(exportRows).includes('장내전근')&&
              !JSON.stringify(readNotes()[0]).includes('장내전근')&&resumable(readNotes()[0])""")
        print('Passed groin, hip crease, bilateral boundaries, answers, recheck, save and PNG at',width)
    run('start();switchToMap()')
    select('groin','오른쪽')
    tap('허벅지 안쪽')
    confirm()
    tap('잘 모르겠어요')
    tap('잘 모르겠어요')
    assert run("flat&&!panel.querySelector('.body-next')&&!panel.textContent.includes('운동 살펴보기')")
    assert not errors,errors[:3]
    browser.close()
