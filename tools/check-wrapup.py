from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = sys.argv[1] if len(sys.argv)>1 else str(root/'share.html')
target = source if source.startswith('http') else Path(source).resolve().as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(target)
    page.wait_for_selector('.body-library')
    assert page.evaluate("async()=>!!(await prepareRig()&&await prepareDetails())")

    def hit(*labels):
        for label in labels:
            page.locator('#panel button').filter(has_text=label).first.click()

    def enter(key, side='오른쪽'):
        page.evaluate("([key,side])=>{start();viewer.select(bodyPoint({key,side}))}", [key,side])

    def card():
        box = page.locator('#panel .wrap-up')
        assert box.locator('ol li').count()>=2 and box.locator('.wrap-asks input:checked').count()>=2
        return box.get_attribute('data-kind'), box.inner_text()

    # Practice with a same-condition comparison
    enter('lumbar','가운데')
    hit('힙힌지','상황별 코칭 시작','숙일 때 뒷벅지 당김','선택한 상황 확인','뒷벅지 당김이 줄었어요')
    assert '골반' in page.locator('#panel .coach-link').text_content()
    assert page.locator('#panel .link-videos a').count()==2 and page.locator('#panel .link-videos a').first.get_attribute('href').startswith('https://www.youtube.com/watch?v=')
    assert page.locator('#panel .link-chain li').count()==4 and page.locator('#panel .link-chain li.here strong').text_content()=='허리'
    hit('이 연습 보기')
    guide = page.locator('#panel .move-guide')
    assert [t.strip() for t in guide.locator('dt').all_inner_texts()]==['준비','움직임','느낄 곳']
    for selector in ['#panel .watch-only','#panel .primary']:
        assert page.locator(selector).first.evaluate("b=>b.getBoundingClientRect().bottom<=innerHeight"), selector
    hit('편하게 구분','같은 조건으로','더 편했어요')
    kind, text = card()
    assert kind=='better' and '단정하기는 일러요' in text and '골반과 허리' in text
    rows = page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('#panel .item')].map(r=>[r.dataset.field,r.querySelector('dd').textContent]))")
    assert '누워서 무릎 펴기' in rows['questions'] and rows['next']
    # Removing a field also removes derived lines that would reveal it
    assert not page.locator('#panel .record-items').evaluate('d=>d.open')
    page.locator('#panel .record-items > summary').click()
    page.locator('#panel [data-field=exercise] button').click()
    assert page.locator('#panel [data-field=questions]').count()==0 and page.locator('#panel [data-field=next]').count()==0
    assert '함께 뺐어요' in page.locator('#panel .confirmation').inner_text()
    # A deselected question leaves the record
    page.locator('#panel .wrap-asks input').first.uncheck()
    assert page.locator('#panel [data-field=questions] dd').text_content().count('\n')==1

    # Safety stop leads to care guidance and the previous answer can be revised
    enter('lumbar','가운데')
    hit('힙힌지','상황별 코칭 시작','숙일 때 뒷벅지 당김','선택한 상황 확인','아프거나 저렸어요')
    assert '진료' in page.locator('#panel h1').inner_text()
    hit('직전 답변 수정')
    assert '무릎을 조금 더' in page.locator('#panel h1').inner_text()
    hit('아프거나 저렸어요','정리와 다음 행동')
    kind, text = card()
    assert kind=='care' and '의료기관' in text and '진료 때 물어볼 질문' in text and '연습을 계속' not in text

    # Withheld exercise explains the next observation
    page.evaluate("start()")
    hit('고관절 앞','오른쪽 고관절','상황별 코칭 시작','허벅지를 안으로','선택한 상황 확인','이 방향','정리와 다음 행동')
    kind, text = card()
    assert kind=='observe' and '좌석 높이' in text and '피할 움직임' in text

    # Unknown moment and wrist observation
    enter('knee')
    hit('이 위치로','상황별 코칭 시작','딱히 모르겠어요','정리와 다음 행동')
    assert card()[0]=='unknown'
    enter('wrist')
    page.wait_for_selector('#wrist-canvas[data-ready=true]')
    hit('새끼손가락 쪽','이 위치로','상황별 코칭 시작','벤치프레스','선택한 상황','벤치프레스처럼','여기까지 메모')
    kind, text = card()
    assert kind=='noted' and '그립 너비' in text
    # Backup: export keeps the notes, import merges without duplicates and rejects foreign files
    import json, tempfile, pathlib
    page.evaluate("localStorage.setItem('move-note.saved.v1',JSON.stringify([{time:1,text:'a',rows:[['표시한 위치','허리']]}]))")
    page.locator('#history').click()
    with page.expect_download() as got:
        page.locator('.notes-backup button').filter(has_text='백업 파일로 저장').click()
    saved = json.loads(pathlib.Path(got.value.path()).read_text())
    assert saved['app']=='move-note' and len(saved['notes'])==1
    folder = pathlib.Path(tempfile.mkdtemp())
    good = folder/'good.json'
    good.write_text(json.dumps({'app':'move-note','version':1,'notes':saved['notes']+[{'time':2,'text':'b','rows':[['표시한 위치','무릎']]}]}))
    page.locator('.notes-backup input').set_input_files(str(good))
    page.wait_for_function("()=>JSON.parse(localStorage.getItem('move-note.saved.v1')).length===2")
    assert '1개를 가져왔어요' in page.locator('#notes-status').inner_text()
    bad = folder/'bad.json'
    bad.write_text(json.dumps({'notes':[{'time':'x'}]}))
    page.locator('.notes-backup input').set_input_files(str(bad))
    page.wait_for_function("()=>document.querySelector('#notes-status').innerText.includes('불러올 수 없어요')")
    assert page.evaluate("JSON.parse(localStorage.getItem('move-note.saved.v1')).length")==2
    assert not errors, errors
    browser.close()
print('Passed wrap-up kinds, structured guide, care routing, revision, derived redaction and backup')
