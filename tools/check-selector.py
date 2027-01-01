from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
page = sys.argv[1] if len(sys.argv) > 1 else str(root / 'share.html')
entry = page if page.startswith('http') else Path(page).resolve().as_uri()
engine = sys.argv[2] if len(sys.argv) > 2 else 'chromium'

with sync_playwright() as pw:
    browser = getattr(pw, engine).launch(args=['--enable-unsafe-swiftshader'] if engine == 'chromium' else [])
    errors = []

    def open_page(width, reduced):
        p = browser.new_page(viewport={'width':width, 'height':820}, reduced_motion=reduced, has_touch=True)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type=='error' and 'Shader Error' in m.text else None)
        p.goto(entry)
        p.wait_for_selector('#landmarks button')
        return p

    p = open_page(390, 'no-preference')
    run = p.evaluate
    p.locator('#zone-toggle').tap()
    assert run("$('zone-toggle').getAttribute('aria-pressed')==='false'")
    p.locator('#zone-toggle').tap()
    samples = run("""async()=>{
      const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const pin=$('location-pin')
      const target=$('landmarks').querySelector('[aria-label*="무릎"]')
      target.click()
      const distances=[]
      const start=performance.now()
      do{
        await wait()
        if(!pin.hidden)distances.push(Math.hypot(parseFloat(pin.style.top)-50,parseFloat(pin.style.left)-50))
      }while(performance.now()-start<1000)
      return distances
    }""")
    assert samples[-1] < .1 and any(.3<d<18 for d in samples), samples
    p.locator('#full-view').tap()
    p.locator('#landmarks button:has-text("손목")').tap()
    p.wait_for_selector('#wrist-canvas[data-ready=true]')
    p.wait_for_timeout(850)
    assert run("current==='wrist'&&$('wrist-missing').hidden")
    bounds = p.locator('#wrist-canvas').bounding_box()
    p.touchscreen.tap(bounds['x']+bounds['width']*.49,bounds['y']+bounds['height']*.546)
    assert run("wristScene.spot&&!$('wrist-pin').hidden")
    p.locator('#wrist-return').tap()
    p.wait_for_selector('#landmarks button')
    assert run("current==='start'&&!pick")
    p.locator('.body-library').click()
    p.wait_for_selector('.body-study')
    assert run("""()=>{
      showBodyStudy('bridge')
      const transition=document.querySelector('#stage .previous-pose')
      return transition&&getComputedStyle(transition).pointerEvents==='none'
    }""")
    p.wait_for_selector('#stage .previous-pose', state='detached')
    assert run("current==='study'&&!$('controls').hidden&&!$('motion-lines').hidden")
    p.close()
    print('Passed animated zoom, wrist hit, return and movement transition')

    p = open_page(320, 'reduce')
    run = p.evaluate
    assert run("""()=>{
      const covered=new Set()
      for(let i=0;i<3;i++){
        const buttons=()=>panel.querySelectorAll('.region-items button')
        const open=()=>panel.querySelectorAll('.region-tabs button')[i].click()
        open()
        const count=buttons().length
        for(let j=0;j<count;j++){
          open()
          const b=buttons()[j]
          const id=Object.keys(regions).find(k=>regions[k].label===b.textContent)
          if(!id||b.classList.contains('memo-only')===!!regions[id].observe.length)throw Error(b.textContent)
          covered.add(id)
          b.click()
          if(document.documentElement.scrollWidth>innerWidth)throw Error(id+' overflow')
          const right=[...panel.querySelectorAll('.region-sides button')].find(b=>b.textContent==='오른쪽')
          right.click()
          if(pick.key!==id||pick.side!=='오른쪽')throw Error(id+' wrong region')
          start()
        }
      }
      return covered.size===Object.keys(regions).length&&
        noteGroups.flatMap(([,ids])=>ids).sort().join()===Object.keys(fields).sort().join()
    }""")
    p.locator('#scene').focus()
    p.keyboard.press('ArrowRight')
    assert run("!$('aim').hidden&&!$('hover').hidden")
    p.keyboard.press('Enter')
    assert run("!!pick&&!$('location-pin').hidden&&current==='location'")
    print('Passed 19 regions at 320px, keyboard picking and reduced motion')
    run("""()=>{
      viewer.select(bodyPoint({key:'lumbar',side:'오른쪽'}))
      Object.assign(record,{activity:'A',involved:'B',baseline:'2 / 5',after:'더 편했어요 · 수월함 2 → 4 / 5 (+2점)'})
      summary()
      panel.querySelector('.record-heading button').click()
      if(!visible().includes('after')||panel.querySelectorAll('.ease-plot .filled').length!==6)throw Error('score')
    }""")
    def preview():
        p.locator('.preview-note').first.click()
        text = p.locator('.card-preview small').inner_text()
        h = run("document.querySelector('.card-preview canvas').height")
        p.locator('.preview-top button').click()
        return text,h
    included,h1 = preview()
    p.locator('.picture-option input').uncheck()
    omitted,h2 = preview()
    assert '그림 포함' in included and '그림 없음' in omitted and h1>h2
    p.locator('.save-note').click()
    p.locator('.record-items').evaluate('d=>d.open=true')
    p.locator('[data-field=baseline] button').click()
    assert run("!visible().includes('after')&&panel.querySelector('.result-outcome').hidden")
    p.locator('[data-field=area] button').click()
    assert run("panel.querySelector('.picture-option').hidden&&!viewer.capture()")
    p.locator('.save-note').click()
    p.locator('#history').click()
    p.locator('#note-search').fill('허리')
    assert p.locator('#entries details:visible').count()==1 and not p.locator('#clear-notes').is_visible()
    p.locator('#entries details:visible summary').click()
    p.locator('details[open] input[aria-label="처음 수월함 공유에 포함"]').uncheck()
    p.locator('details[open] .preview-note').click()
    assert run("""!document.querySelector('.card-preview p').textContent.includes('2 → 4')&&readNotes()[1].text.includes('2 → 4')""")
    assert not errors,errors[:2]
    print('Passed compact notes, location image opt-out, score privacy and local search')
    browser.close()
