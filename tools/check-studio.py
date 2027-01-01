from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
page = sys.argv[1] if len(sys.argv) > 1 else str(root / 'share.html')
entry = page if page.startswith('http') else Path(page).resolve().as_uri()
engine = sys.argv[2] if len(sys.argv) > 2 else 'chromium'


def check_session(browser, width, height, side):
    p = browser.new_page(viewport={'width':width, 'height':height}, reduced_motion='reduce', has_touch=True)
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type=='error' and 'Shader Error' in m.text else None)
    run = p.evaluate
    node = p.locator
    p.goto(entry)
    p.wait_for_selector('.body-library')
    assert run("async()=>!!(await prepareRig()&&await prepareDetails())")
    print(engine, width, side, flush=True)

    def click(word):
        node('#panel button').filter(has_text=word).first.click()

    def enter(region):
        run("([key,side])=>{start();viewer.select(bodyPoint({key,side}))}", [region,side])
        if region=='wrist':
            p.wait_for_selector('#wrist-canvas[data-ready=true]')
            click('새끼손가락 쪽')
        click('이 위치로')
        click('상황별 코칭 시작')

    def check_width():
        assert run("document.documentElement.scrollWidth<=innerWidth+1")
        assert run("[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")

    def anatomy():
        p.wait_for_selector('.study-structure canvas')
        canvas = node('.study-structure canvas')
        check_width()
        assert canvas.evaluate("c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v>60)")
        frame = "document.querySelector('.study-structure canvas').toDataURL()"
        before = run(frame)
        canvas.press('ArrowLeft')
        assert before != run(frame)
        before = run(frame)
        node('.study-roles button').filter(has_text='근육만').click()
        assert before != run(frame)

    enter('lumbar')
    for word in ['오래 앉았다','일어나기','이 순간','손을 쓰지','힘이 많이']:
        click(word)
    click('힘을 줄 때는 편했')
    click('직전 답변 수정')
    click('힘을 줄 때는 편했')
    click('이 연습 보기')
    run('viewer.seek(.42)')
    assert '의자' in node('.choice-path').inner_text()
    assert '큰볼기근' in node('.action-focus').inner_text()
    if width==390:
        assert node('#panel button.primary').first.evaluate('b=>b.getBoundingClientRect().bottom<=innerHeight')
    node('.action-focus').click()
    assert '손 지지 없이' in node('.action-reason').inner_text()
    node('#study-open').click()
    check_width()
    assert node('.study-actions input').input_value()=='42'
    frame = "document.querySelector('.study-now canvas').toDataURL()"
    before = run(frame)
    node('.study-motion button').filter(has_text='시작').click()
    assert before != run(frame)
    node('.study-actions button').click()
    node('.study-actions strong').filter(has_not_text='0%').wait_for()
    node('.study-actions button').click()
    assert node('.study-actions button').inner_text()=='재생'
    node('.study-actions input').fill('75')
    node('.study-actions strong').filter(has_text='75%').wait_for()
    node('.study-motion button').filter(has_text='나란히').click()
    assert node('.study-figure > canvas:visible').count()==1
    node('.study-tabs button').last.click()
    anatomy()
    node('.study-heading button').click()
    assert node('#time').input_value()=='420'
    assert node('.action-reason').get_attribute('open') is not None
    click('시연만 봤어요')
    assert '시연만' in node('.record-snapshot').inner_text()
    node('.save-note').click()
    saved = run('JSON.stringify(readNotes())')
    assert side+' 허리' in saved
    node('.preview-note').first.click()
    node('.preview-info button').click()
    assert run("document.querySelector('.preview-scroll').scrollWidth>document.querySelector('.preview-scroll').clientWidth")
    node('.preview-info button').click()
    node('.preview-presets button').last.click()
    node('.share-choices input[aria-label="표시한 위치 전달"]').uncheck()
    assert '허리' not in node('.card-preview p').text_content()
    assert '위치 그림 없음' in node('.card-preview small').inner_text()
    node('.preview-tabs button').last.click()
    assert not node('.preview-info button').is_visible()
    check_width()
    node('.preview-top button').click()
    assert run('JSON.stringify(readNotes())')==saved
    print('Passed revision, pose comparison, rotation, playback position and private draft', flush=True)

    enter('wrist')
    for word in ['마우스','선택한 상황','아래팔도','계속 쥐고']:
        click(word)
    run('wristModel.seek(.36)')
    node('#wrist-study-muscle').click()
    anatomy()
    roles = node('.study-anatomy > .study-options button')
    assert roles.count()==2
    roles.last.click()
    p.wait_for_selector('.study-structure canvas')
    assert roles.last.inner_text()==node('.study-structure strong').inner_text()
    node('.study-roles .study-options').last.locator('button').nth(1).click()
    node('.study-tabs button').first.click()
    assert node('.study-actions input').input_value()=='36'
    node('.study-footer .primary').click()
    assert node('#wrist-time').input_value()=='36'
    click('불편했어요')
    assert '새끼' in node('.coach-answers').inner_text()
    click('답변 수정')
    assert node('.coach-answers').count()==0
    click('불편했어요')
    click('편했어요')
    click('이 연습 보기')
    node('.action-focus').click()
    assert '불편했어요' in node('.action-reason').inner_text()
    node('#wrist-study-open').click()
    node('.study-footer .danger').click()
    p.wait_for_selector('.motion-study', state='detached')
    assert '멈추세요' in node('#panel h1').inner_text()
    assert not errors, errors
    print('Passed wrist structures, directional history, response revision and stop', flush=True)
    p.close()


with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(args=['--enable-unsafe-swiftshader'] if engine == 'chromium' else [])
    for size in [(390,844,'오른쪽'), (1280,850,'왼쪽'), (320,640,'오른쪽')]:
        check_session(browser, *size)
    browser.close()
