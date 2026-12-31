from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
path=sys.argv[1] if len(sys.argv)>1 else str(root/'share.html')
entry=path if path.startswith('http') else Path(path).resolve().as_uri()
shots=root/'docs/coach'
capture='--capture' in sys.argv
if capture:
    shots.mkdir(exist_ok=True)

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,reduced_motion='reduce')
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    def start():
        p.goto(entry)
        p.wait_for_selector('.body-library')
    start()
    assert p.evaluate('async()=>await prepareRig()&&await prepareDetails()')
    result=p.evaluate("""()=>{
      const image=pose=>{
        const [model,overlay]=pose.querySelectorAll('canvas')
        for(const canvas of [model,overlay]){
          const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
          let count=0
          for(let i=3;i<data.length;i+=4)if(data[i]>45)count++
          if(count<(canvas===model?450:30))throw Error($('view-title').innerText+' '+count)
        }
        return model.toDataURL()
      }
      window.frame=image
      let generated=0
      for(const side of ['왼쪽','오른쪽']){
        for(const [id,row] of Object.entries(taskPoses)){
          const key={stepDown:'knee',pushOff:'foot',sideStep:'ankle',freeReach:'shoulder',forwardHead:'neck',trunkFollow:'upperback'}[id]||'hip'
          viewer.select(bodyPoint({key,side}))
          render('guided',1,'',id,'','body_'+id)
          viewer.guide()
          const [before,after]=viewer.poses([0,.43]).map(image)
          if(before===after)throw Error(id+' static')
          generated++
        }
      }
      for(const id of Object.keys(coachGuide.feedback)){
        render('guided',2,'',id,'','body_'+id)
        viewer.guide()
        $('stage').dataset.correct=id
        viewer.poses([.33]).map(image)
      }
      return [generated,Object.keys(coachGuide.feedback).length]
    }""")
    assert result==[16,27]
    print('Checked 8 new bilateral scenes and 27 correction overlays',flush=True)
    def click(word):
        p.locator('#panel button').filter(has_text=word).first.click()
    def enter(region,side='오른쪽'):
        p.evaluate("([key,side])=>{start();viewer.select(bodyPoint({key,side}))}",[region,side])
        if region=='wrist':
            p.wait_for_selector('#wrist-canvas[data-ready=true]')
            click('새끼손가락 쪽')
        click('이 위치로')
        click('상황별 코칭 시작')
        p.wait_for_selector('#panel.coach')
    def snap(name):
        p.wait_for_timeout(450)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),name
        if capture:p.screenshot(path=shots/(name+'.jpg'),quality=87)
    enter('forearm')
    click('마우스');click('손가락을 움직일');click('받침 위치 비교')
    p.wait_for_selector('#wrist-canvas[data-ready=true]')
    click('아래팔까지');click('이 위치를 함께')
    assert p.evaluate("record.area.includes('아래팔')&&record.conditions.includes('아래팔까지')&&!record.exercise")
    enter('wrist')
    click('마우스');click('선택한 상황')
    desk=p.evaluate("frame(wristModel.poses([.4])[0])")
    snap('desk')
    click('아래팔 지지')
    assert desk!=p.evaluate("frame(wristModel.poses([.4])[0])")
    snap('support')
    click('아래팔도');click('계속 쥐고')
    p.locator('.coach-info > summary').click()
    click('자쪽손목폄근')
    assert p.evaluate("wristScene.focus==='ecu'&&wristScene.direction==='ulnar'&&!record.exercise")
    snap('muscle')
    click('불편했어요');click('편했어요')
    click('이 연습 보기');click('손목도 같이')
    assert p.evaluate("wristScene.correct")
    snap('wrist')
    enter('wrist','왼쪽')
    click('운전대');click('선택한 상황');click('핸들을')
    assert p.evaluate("new Set(wristModel.poses([0,.4]).map(frame)).size===2")
    snap('wheel')
    enter('thigh')
    click('계단을 오를');click('다리를 펴는 중');click('힘을 줄 때는 편')
    p.locator('.coach-info > summary').click()
    p.locator('.coach-peers button').last.click()
    assert p.evaluate("panel.dataset.highlight===coachGuide.paths.thigh1.branches[0].participants.filter(k=>k!==coachGuide.paths.thigh1.branches[0].focus).at(-1)")
    assert not p.evaluate("!!record.exercise")
    enter('lumbar')
    click('앉았다');click('이 순간');click('손을 쓰지');click('힘이 많이');click('때는 편했');click('이 연습 보기')
    click('뒷벅지에만');snap('bridge')
    click('엉덩이 쪽에도');click('같은 조건');click('비슷했어요')
    assert p.evaluate("record.response.includes('엉덩이')&&record.after==='비슷했어요'")
    enter('knee')
    click('계단을 내려가거나');snap('step')
    enter('hip')
    click('골반 앞쪽');click('안으로 돌릴');click('선택한 상황');click('이 방향')
    snap('hip')
    enter('hand')
    click('엄지로 화면');click('엄지를 벌릴')
    p.locator('.coach-info > summary').click()
    before=p.evaluate("[panel.dataset.task,$('time').value,record.area]")
    with p.expect_popup() as page:
        p.locator('.coach-info a[href*="#FJ"]').first.click()
    atlas=page.value
    atlas.wait_for_selector('#detail',timeout=25000)
    assert atlas.evaluate("location.hash.slice(1).split(',').some(id=>document.querySelector('#info').textContent.includes(id))")
    atlas.close()
    assert p.evaluate("[panel.dataset.task,$('time').value,record.area]")==before
    print('Desk, wheel, feedback, hip, stairs and atlas return passed',flush=True)
    p.route('**/assets/coach-guide.js',lambda r:r.abort())
    start()
    p.evaluate("switchToMap();viewer.select(bodyPoint({key:'lumbar',side:'왼쪽'}))")
    click('이 위치로')
    assert p.locator('#panel').get_by_text('다시 불러오기',exact=True).is_visible()
    assert not p.locator('#panel .primary').count()
    click('위치만 메모')
    assert p.evaluate("current==='result'&&!record.exercise")
    p.unroute('**/assets/coach-guide.js')
    p.route('**/coach.js',lambda r:r.abort())
    start()
    p.evaluate("switchToMap();viewer.select(bodyPoint({key:'wrist',side:'왼쪽'}))")
    click('새끼손가락 쪽')
    click('이 위치로')
    assert p.locator('#panel').get_by_text('다시 불러오기',exact=True).is_visible()
    assert not p.locator('#panel .primary').count()
    assert not errors,errors[:3]
    print('Missing coach data stops practice')
    b.close()
