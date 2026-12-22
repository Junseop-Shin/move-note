from io import BytesIO
from pathlib import Path
import sys

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
entry = sys.argv[1] if len(sys.argv) > 1 else str(root / 'share.html')
if not entry.startswith(('https://', 'http://')):
    entry = Path(entry).resolve().as_uri()
width = int(sys.argv[2]) if len(sys.argv) > 2 else 375


def tap(label):
    page.get_by_role('button', name=label, exact=True).tap()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), label


def frame(value):
    page.evaluate("""value => {
        const control = $('wrist-time')
        control.value = value
        control.dispatchEvent(new Event('input'))
    }""", value)
    return Image.open(BytesIO(canvas.screenshot())).convert('RGB')


def check_frame(item):
    page.wait_for_selector('#wrist-canvas[data-ready=true]')
    assert page.evaluate("wristScene.side==='왼쪽' && $('wrist-missing').hidden && !$('wrist-player').hidden"), item
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), item
    start, middle = frame(0), frame(50)
    w, h = start.size
    # Ignore the slider and lower anatomy when measuring changes in the upper demonstration.
    difference = ImageChops.difference(start, middle).convert('L')
    active = sum(difference.crop((0, 0, w, int(h * .56))).histogram()[18:])
    assert active > 100, (item, active)
    if page.evaluate('!!wristScene.anatomy || !!wristScene.cutaway'):
        layer = middle.crop((0, int(h * .565), w, h - 40))
        colors = layer.getcolors(maxcolors=layer.width * layer.height)
        warm = sum(n for n, (r, g, b) in colors if r > 145 and r > b * 1.4)
        assert warm > 15, (item, warm)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': width, 'height': 832}, reduced_motion='reduce',
                            has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/metrics/*.txt', lambda route: route.fulfill(status=200, body='ok'))
    page.route('**/cdn-cgi/rum**', lambda route: route.fulfill(status=204))
    page.goto(entry.split('#')[0] + '#wrist', wait_until='domcontentloaded')
    page.set_default_timeout(15000)
    page.wait_for_selector('#wrist-canvas[width]')
    canvas = page.locator('#wrist-canvas')
    for text in ['왼쪽 손목', '손바닥', '엄지 쪽', '이 위치로 계속', '해당 없고 가벼운 불편감이에요',
                 '불편했어요', '편했어요', '벤치프레스나 덤벨 운동을 할 때', '덤벨로 손목을 굽히거나 펼 때',
                 '이 동작은 편했어요 · 운동 보기']:
        tap(text)
    page.locator('.w-catalog summary').tap()
    groups = page.evaluate('wristGuide.lessons.groups')
    for group in groups.values():
        tap(group['name'])
        for index, item in enumerate(group['items']):
            if len(group['items']) > 1:
                page.locator('.w-items button').nth(index).tap()
            check_frame(item)
            if item == 'bench':
                shots = []
                for mode in ['손목 옆면', '옆 기울임', '그립 너비', '바 경로']:
                    tap(mode)
                    check_frame(mode)
                    tap('내린 순간')
                    assert page.locator('#wrist-time').input_value() == '0'
                    shots.append(canvas.screenshot())
                    assert page.evaluate('''() => {
                        const c = $('wrist-cues')
                        const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data
                        let count = 0
                        for(let i=3;i<data.length;i+=4) if(data[i]>150) count++
                        return count>500
                    }''')
                    tap('올린 순간')
                    assert page.locator('#wrist-time').input_value() == '50'
                assert len(set(shots)) == 4
                for region in ['위팔', '어깨', '가슴', '손목']:
                    tap(region)
                    check_frame(region)
    tap('덤벨 강화')
    tap('덤벨 폄 · 허벅지 지지')
    page.locator('button').filter(has_text='같은 근육의 스트레칭').tap()
    assert page.evaluate("wristScene.pair?.id==='09' && wristScene.stretch==='extend'")
    page.locator('button').filter(has_text='같은 근육의 강화').tap()
    assert page.evaluate("wristScene.demo?.id==='13' && wristScene.cutaway==='extend'")
    tap('내 운동')
    tap('이후 느낌 기록하기')
    tap('비슷해요')
    assert page.evaluate("record.lessons.includes('어깨 바깥돌림') && record.did.includes('직접') && !record.care.includes('덤벨')")
    assert not errors, errors
    print('Passed rendered wrist lessons, press regions, paired transitions and recheck at width', width)
    browser.close()
