from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = sys.argv[1] if len(sys.argv)>1 else str(root/'share.html')
target = source if source.startswith('http') else Path(source).resolve().as_uri()
engine = sys.argv[2] if len(sys.argv)>2 else 'chromium'


def check(page, side):
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(target)
    page.wait_for_selector('.body-library')
    run = page.evaluate
    node = page.locator
    assert run("async()=>!!(await prepareRig()&&await prepareDetails())")

    def hit(*labels):
        for label in labels:
            node('#panel button').filter(has_text=label).first.click()

    def enter(key):
        run("([key,side])=>{start();viewer.select(bodyPoint({key,side}))}", [key,side])
        if key=='wrist':
            page.wait_for_selector('#wrist-canvas[data-ready=true]')
            hit('새끼손가락 쪽')
        hit('이 위치로','상황별 코칭 시작')

    def visible(selector):
        return node(selector).first.evaluate("""b=>{
          const r=b.getBoundingClientRect()
          return r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }""")

    def practice():
        if page.viewport_size['width']>=390:
            assert visible('#panel .watch-only') and visible('#panel .primary'), node('#panel').inner_text()
        assert run("document.documentElement.scrollWidth<=innerWidth")

    def compare(axis):
        state = """()=>JSON.stringify([record,panel.innerText,wristScene?.direction,wristScene?.setting,
          wristScene?$('wrist-time').value:$('time').value])"""
        run("()=>wristScene?wristModel.seek(.31):viewer.seek(.31)")
        before = run(state)
        node('#stage .open-motion:visible').click()
        dual = node('.study-dual')
        assert dual.is_visible() and dual.get_attribute('data-axis')==axis, axis
        assert run("document.querySelector('.motion-study').scrollWidth<=document.querySelector('.motion-study').clientWidth+1")
        frames = """()=>[...document.querySelectorAll('.study-dual .pose-shot canvas:first-child')].map(c=>{
          const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
          if(!data.some((v,i)=>i%4===0&&v>65))throw Error('Empty comparison')
          return c.toDataURL()
        })"""
        a,b = run(frames)
        assert a!=b, axis
        if axis!='desk':
            node('.study-motion button').filter(has_text='시작').click()
            c,d = run(frames)
            assert a!=c or b!=d, axis
        if axis=='hinge':
            node('.study-actions button').click()
            node('.study-actions strong').filter(has_not_text='0%').wait_for()
            node('.study-actions button').click()
        node('.study-actions input').fill('28')
        node('.study-actions strong').filter(has_text='28%').wait_for()
        node('.study-tabs button').first.click()
        assert node('.study-figure').is_visible() and not dual.is_visible()
        node('.study-heading button').click()
        page.wait_for_selector('.motion-study',state='detached')
        assert run(state)==before, axis

    enter('wrist')
    hit('마우스')
    if page.viewport_size['width']>=390:
        assert visible('.confirm-cases')
    hit('선택한 상황')
    compare('desk')
    hit('아래팔도','계속 쥐고')
    compare('ulnar')
    hit('불편했어요','편했어요')
    assert '불편했던 ‘새끼 쪽 기울이기’' in node('#panel h1+p').inner_text()
    node('.coach-answers button').first.click()
    node('.study-structure canvas').wait_for()
    assert '자쪽손목폄근' in node('.study-structure').inner_text()
    assert not node('.study-motion').is_visible()
    node('.study-heading button').click()
    hit('이 연습 보기')
    practice()
    node('.action-focus').click()
    node('.action-reason .coach-answers button').last.click()
    node('.study-structure canvas').wait_for()
    assert '엄지' in node('.study-heading').inner_text()
    node('.study-footer .primary').click()
    hit('시연만 봤어요','이 기기에 저장')
    original=run("JSON.stringify(readNotes())")
    assert '시연만 봤어요' in original
    node('.preview-note').first.click()
    node('.preview-presets button').last.click()
    for item in ['운동 경험','표시한 위치','방향별 느낌']:
        node('.share-choices input[aria-label="'+item+' 전달"]').uncheck()
    assert run("""()=>{
      const rows=readNotes()[0].rows.filter(([k])=>![fields.did,fields.area,fields.directions,fields.next,fields.questions].includes(k))
      return document.querySelector('.preview-scroll canvas').toDataURL()===renderCard(rows).toDataURL()
        &&document.querySelector('.preview-scroll p').textContent===noteText(rows)
    }""")
    node('.preview-top button').click()
    assert run("JSON.stringify(readNotes())")==original
    for name,axis in [('운전대','wheel'),('손바닥 뒤집기','up'),('손목 원','flex')]:
        enter('wrist')
        hit(name,'선택한 상황')
        compare(axis)
    for region in ['골반·엉덩이','사타구니']:
        run('start()')
        hit('골반 · 다리')
        node('.region-items button').filter(has_text=region).first.click()
        node('.crease-side').filter(has_text=side).click()
        assert run("side=>pick.zone==='crease'&&pick.side===side&&record.area.includes('앞쪽')",side)
    hit('이 위치로','상황별 코칭 시작','골반 앞쪽','안으로 돌릴','선택한 상황')
    compare('hipIn')
    hit('이 방향','정리와 다음 행동')
    assert run("!record.exercise&&!record.did&&record.decision.includes('관찰')")
    run("start()")
    hit('사타구니 찝힘',side+' 고관절','상황별 코칭 시작','밖으로 돌릴','선택한 상황')
    compare('hipIn')
    hit('이 방향','정리와 다음 행동')
    assert run("side=>pick.zone==='crease'&&record.area===side+' 골반 앞쪽 접힘'&&!record.did", side)
    enter('lumbar')
    hit('뒷벅지','숙일 때 뒷벅지','선택한 상황')
    compare('hinge')
    hit('뒷벅지 당김이 줄었어요','이 연습 보기')
    practice()
    hit('편하게 구분','아직 비교')
    assert run("record.did==='직접 해 봤어요'&&!!record.sensation")
    assert not errors, errors
    print(engine,page.viewport_size,side,'passed 7 contrasts, muscle review, viewing, practice and draft privacy',flush=True)
    page.close()


with sync_playwright() as pw:
    b = getattr(pw,engine).launch(args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    for width,height,side in [(390,844,'오른쪽'), (320,640,'왼쪽'), (1280,850,'오른쪽')]:
        check(b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce',has_touch=True),side)
    b.close()
