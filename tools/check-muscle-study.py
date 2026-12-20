from pathlib import Path
import sys

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
entry = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'muscle-lab.html'
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 860})
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    page.goto(entry.resolve().as_uri())
    page.locator('#waiting').wait_for(state='hidden', timeout=35000)

    def visible_parts():
        return set(page.locator('#model').get_attribute('data-files').split())

    assert visible_parts() == {'FJ1456M', 'FJ1459M'}
    page.get_by_text('위팔 회전과 가슴 앞으로 모으는 힘', exact=True).click()
    assert {'FJ1447M', 'FJ1464M'} <= visible_parts() and 'FJ1446M' not in visible_parts()
    page.get_by_text('오른쪽', exact=True).click()
    assert page.locator('#title').inner_text() == '오른쪽 가슴'
    assert {'FJ1447', 'FJ1464'} <= visible_parts() and 'FJ1446' not in visible_parts()
    page.locator('#zones').get_by_text('옆', exact=True).click()
    assert page.locator('#names button').count() == 4 and 'FJ1456' not in visible_parts()
    page.locator('#names').get_by_text('전거근', exact=True).click()
    assert visible_parts() == {'FJ1459'}
    page.locator('#related').get_by_text('날개뼈를 앞쪽으로 내미는 동작', exact=True).click()
    assert visible_parts() == {'FJ1456', 'FJ1459'}
    page.locator('#areas summary').click()
    page.locator('#region-list').get_by_text('목', exact=True).click()
    page.locator('#contexts').get_by_text('고개 회전 방향과 시선', exact=True).click()
    assert visible_parts() == {'FJ1573', 'FJ1545'}
    assert page.locator('#sides button').count() == 0
    count = page.evaluate("""()=>{
      let checked=0
      for(const [key,r] of Object.entries(regions)){
        area=key
        for(const d of ['left','right']){
          side=d
          for(const id of ['',...r.studies]){
            chooseStudy(id)
            const study=studies[id]
            const relevant=r.structures.filter(k=>!id||study.focus.includes(k))
            const expected=relevant.flatMap(k=>muscles[k].meshes.filter(ref=>{
              const parts=study?.parts?.[k]
              const fixed=study?.fixed_example
              return (!parts||parts.includes(ref.part))&&(fixed?fixed[ref.side].includes(k):ref.side===d)
            }).map(ref=>ref.file)).sort()
            const actual=byId('model').dataset.files.split(' ').filter(Boolean).sort()
            if(expected.join()!==actual.join())throw Error('Unexpected mesh '+key+'/'+d+'/'+id)
            if(!byId('names').children.length||byId('focus').textContent.includes('undefined')||
              byId('type').textContent.includes('undefined'))throw Error('Missing label '+key)
            if(id&&byId('paper').firstElementChild.href!==study.paper.url)throw Error('Missing reference')
            checked++
          }
        }
      }
      area='chest'
      side='left'
      chooseStudy('26749459')
      return checked
    }""")
    for width in [320, 375, 820, 920, 1280]:
        page.set_viewport_size({'width': width, 'height': 812})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    assert not errors, errors
    print(f'Passed {count} region, side and study combinations, 5 viewport widths, no remote requests.')
    browser.close()
