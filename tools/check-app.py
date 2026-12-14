from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


entry = sys.argv[1] if len(sys.argv)>1 else str(Path(__file__).resolve().parents[1]/'share.html')
if not entry.startswith(('https://','http://')):
    entry=Path(entry).resolve().as_uri()
origin=urlsplit(entry).netloc
points = [
    ('head', .015, 1.52), ('chest', -.06, 1.2), ('abdomen', 0, .967), ('groin', -.05, .782),
    ('neck', 0, 1.379), ('shoulder', -.169, 1.255), ('upperarm', .199, 1.135),
    ('elbow', -.214, 1.043), ('forearm', .239, .929), ('wrist', -.254, .818),
    ('hand', .262, .747), ('upperback', 0, 1.194), ('lumbar', .069, 1.005),
    ('hip', -.072, .817), ('thigh', .071, .573), ('knee', -.072, .387),
    ('shin', .075, .165), ('ankle', -.071, .026), ('foot', -.08, -.051),
    ('shin', -.069, .167), ('thigh', -.082, .58), ('shoulder', .175, 1.25)
]


def settle():
    evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')


def hit(text):
    evaluate("""text=>{
      const button=[...panel.querySelectorAll('button')].find(b=>b.textContent.includes(text))
      if(!button)throw Error('Missing '+text+' at '+current)
      button.click()
    }""", text)


def choose_point(region, x, y, back):
    evaluate('start()')
    settle()
    if back:
        page.locator('#back').click()
        settle()
    bounds=page.locator('#scene').bounding_box()
    scale=bounds['height']/2.01
    page.mouse.click(bounds['x']+bounds['width']/2+x*scale,bounds['y']+bounds['height']/2+(.775-y)*scale)
    assert evaluate('pick?.key')==region, (region,evaluate('pick?.key'))
    if region in ['thigh','shin','shoulder']:
        assert evaluate('pick.zone')==('back' if back else 'front')


def enter():
    hit('이 위치로')
    hit('해당하지')
    page.wait_for_selector('[aria-label=편했어요]')


def check_areas():
    for i,(region,x,y) in enumerate(points):
        choose_point(region,x,y,i>=19 or region in ['hip','lumbar','upperback'])
        if i<4:
            assert not evaluate("panel.textContent.includes('동작 확인하기')")
            hit('위치만 메모하기')
            assert evaluate("visible().join()==='area'&&!panel.querySelector('.xyle-link')")
            continue
        hit('이 위치로')
        hit('해당돼요')
        assert evaluate("current==='stop'&&$('controls').hidden&&$('halt').hidden")
        evaluate('choose(pick)')
        enter()
        hit('불편했어요')
        evaluate("panel.querySelector('.choice').click()")
        hit('당겼어요')
        hit('편했어요')
        assert evaluate("current==='comparison'&&record.second!==record.first")
        hit('주변 근육')
        page.wait_for_selector('#panel .options')
        evaluate("route().muscles.forEach(id=>inspectArea(id,0))")
        assert evaluate("current==='anatomy'&&!flat")
        hit('운동 살펴보기')
        assert evaluate("examples().length>0&&examples().every(id=>referenceFor(id,'example')?.fit!=='gap')")
        evaluate("panel.querySelector('.exercise-choice').click()")
        hit('전에 해 봤어요')
        assert evaluate("current==='recheck'&&record.reference===clips[answers[0].id].label")
        hit('비슷했어요')
        assert evaluate("current==='result'&&visible().includes('second')")
    print('Passed 22 surface paths, stop routes, practice and recheck')


def check_records():
    choose_point('knee',-.072,.387,False)
    enter()
    for text in ['불편했어요','다시 앉을 때','뻐근했어요','편했어요','운동 살펴보기']:
        hit(text)
    assert evaluate("answers[1].id==='slide'")
    evaluate("panel.querySelector('.exercise-choice').click()")
    hit('시연만')
    assert evaluate('!record.after&&!record.reference')
    link=page.locator('.xyle-link a')
    assert link.get_attribute('href')=='https://xyle.co.kr/'
    assert 'noreferrer' in link.get_attribute('rel')
    page.emulate_media(media='print')
    assert not link.is_visible()
    page.emulate_media(media='screen')
    page.locator('#panel details summary').click()
    page.locator('#panel textarea').first.fill('<b>private</b>')
    for field in ['전할 말','두 번째 동작']:
        page.locator('[aria-label="'+field+' 빼기"]').click()
    hit('이 기기에 저장')
    data=evaluate('readNotes()[0]')
    assert 'private' not in str(data) and '밀고 당기기' not in str(data)
    assert len(data['resume']['items'])==1 and 'xyle.co.kr' not in str(data) and '자일' not in str(data)
    with page.expect_download() as event:
        hit('이미지 저장')
    assert event.value.suggested_filename=='move-note.png'
    assert event.value.path().read_bytes().startswith(b'\x89PNG')
    page.locator('#history').click()
    page.locator('#entries summary').click()
    page.locator('#entries .choice').first.click()
    assert evaluate("current==='safety'")
    hit('해당하지')
    page.wait_for_selector('[aria-label=더\\ 불편했어요]')
    hit('더 불편했어요')
    assert evaluate("$('info').open&&current==='result'&&!visible().includes('exercise')&&!panel.querySelector('.xyle-link')")
    page.locator('#close').click()
    page.locator('#history').click()
    page.locator('#clear-notes').click()
    assert not evaluate('readNotes().length')
    page.locator('#close-notes').click()
    print('Passed redaction, image export, repeat assessment and deletion')


def check_fallback():
    page.set_viewport_size({'width':320,'height':680})
    page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
    page.reload()
    page.wait_for_selector('#map svg')
    page.locator('#map [data-key=shin]').first.click()
    enter()
    hit('편했어요')
    hit('첫 동작만')
    hit('운동 살펴보기')
    page.locator('.exercise-choice').first.click()
    hit('설명만')
    assert evaluate("flat&&current==='result'&&!record.second&&document.documentElement.scrollWidth<=innerWidth")
    print('Passed mobile fallback without 3D')


with sync_playwright() as playwright:
    browser=playwright.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':840},reduced_motion='reduce')
    page.set_default_timeout(13000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith(('http:','https:')) and urlsplit(r.url).netloc!=origin else None)
    page.on('dialog',lambda d:d.accept())
    page.goto(entry)
    evaluate=page.evaluate
    page.wait_for_selector('h1')
    check_areas()
    check_records()
    for name in evaluate('Object.keys(clips)'):
        evaluate("id=>{viewer.show(id,false);for(const t of [0,.25,.5,.75,.99])viewer.seek(t)}",name)
    print('Passed motion poses')
    check_fallback()
    assert not errors,errors
    browser.close()
