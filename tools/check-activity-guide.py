from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
entry=Path(sys.argv[1] if len(sys.argv)>1 else root/'share.html').resolve().as_uri()
engine=sys.argv[2] if len(sys.argv)>2 else 'chromium'
shots='--capture' in sys.argv
errors=[]
with sync_playwright() as pw:
    browser=getattr(pw,engine).launch(args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    page=browser.new_page(viewport={'width':375,'height':812},has_touch=True,is_mobile=True,reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(entry)
    page.wait_for_selector('#landmarks button')
    page.set_default_timeout(12000)
    run=page.evaluate
    def hit(label):
        page.locator('#panel button').filter(has_text=label).first.tap()
    def home():
        run('start();scrollTo(0,0)')
    def snapshot(name):
        assert not errors,errors[:2]
        assert run('document.documentElement.scrollWidth<=innerWidth'),name
        if shots:
            directory=root/'.package.patterns'
            directory.mkdir(exist_ok=True)
            page.wait_for_timeout(350)
            page.screenshot(path=directory/(name+'.png'))
    def wrist():
        home()
        page.locator('#landmarks button:has-text("손목")').tap()
        page.wait_for_selector('#wrist-canvas[data-ready=true]')
        hit('새끼손가락 쪽')
        hit('이 위치로 계속')
    def scene(name):
        run('viewer.seek(.5)')
        page.wait_for_selector('#motion-lines:not([hidden])')
        snapshot(name)
    snapshot('home')
    wrist()
    hit('응급·당일')
    snapshot('wrist-intake')
    for name in ('마우스','운전대','무거운','손바닥 뒤집기','원 그리기'):
        hit(name)
    snapshot('wrist-selected')
    hit('함께 살펴보기')
    assert run("wristScene.direction==='curl'&&!wristScene.practice")
    snapshot('support')
    hit('손바닥 위로')
    assert run("wristScene.direction==='up'&&!wristScene.practice")
    snapshot('turn')
    for label in ('손바닥 아래로','굽힘','새끼 쪽','쥘 때 지지','바 정렬','보강 원리'):
        hit(label)
        page.wait_for_selector('#wrist-canvas[data-ready=true]')
        if label=='바 정렬':
            assert run("wristScene.compare==='alignment'")
            snapshot('bench')
    assert run("wristScene.resistance==='extension'&&!wristScene.practice&&!panel.querySelector('.w-record')")
    snapshot('hold')
    hit('상담할 상황')
    assert run("current==='result'&&['마우스','운전대','벤치프레스','원 그리기'].every(n=>record.activity.includes(n))&&!record.exercise&&!record.after&&!record.did")
    snapshot('wrist-note')
    page.get_by_role('button',name='불편했던 상황 빼기',exact=True).tap()
    hit('이 기기에 저장')
    assert run("!JSON.stringify(readNotes()[0]).includes('운전대')")
    wrist()
    hit('해당돼요')
    hit('상담용 상황 메모')
    hit('운전대')
    hit('상담 메모 확인')
    assert run("!record.exercise&&!record.did&&record.activity.includes('운전대')")
    home()
    page.locator('#landmarks button:has-text("손목")').tap()
    hit('위치가 모호해요')
    hit('응급·당일')
    hit('구분하기')
    hit('함께 살펴보기')
    hit('상담할 상황')
    assert run("record.area.includes('미정')&&!record.area.includes('손등')")
    print('Passed multi-activity wrist, restricted consultation, uncertain location, redaction and no exercise logging')
    home()
    hit('힙힌지')
    hit('힙힌지')
    hit('해당하지')
    hit('뒷벅지')
    hit('덤벨')
    hit('연결된 부위')
    scene('back')
    hit('무릎 더 굽힘')
    scene('back-soft')
    hit('스트레칭')
    scene('stretch')
    hit('불편했어요 /')
    assert run("!panel.textContent.includes('스트레칭 · 누워서')")
    hit('보강 ·')
    hit('편했어요 · 운동 설명')
    scene('bridge')
    hit('전후 비교')
    hit('비슷했어요')
    assert run("record.after==='비슷했어요'&&record.exercise.includes('골반 들기')&&record.reference===record.activity")
    print('Passed hinge, alternate angle, held stretch, bridge and recheck')
    home()
    hit('힙힌지')
    hit('힙힌지')
    hit('해당하지')
    hit('사타구니도')
    hit('연결된 부위')
    assert run("!panel.querySelector('.case-exercise')")
    hit('상담할 상황')
    assert run("record.activity.includes('찝힘')&&!record.did")
    for side in ('오른쪽','왼쪽'):
        home()
        hit('사타구니 찝힘')
        hit(side+' 고관절')
        assert run("pick.side===%r&&pick.zone==='crease'"%side)
        hit('해당하지')
        hit('앉거나')
        hit('안으로 돌릴')
        hit('연결된 부위')
        scene('hip-bent')
        hit('안쪽 돌림')
        scene('hip-in'+side)
        hit('바깥 돌림')
        scene('hip-out'+side)
        hit('보강 ·')
        hit('편했어요 · 운동 설명')
        scene('abduct')
        hit('시연만')
        assert run("record.area.includes(%r)&&record.did==='시연만 봤어요'&&!record.after"%side)
        snapshot('hip-note')
    print('Passed bilateral deep hip selection, seated rotation, abduction, notes and overlapping symptoms')
    home()
    hit('사타구니 찝힘')
    hit('왼쪽 고관절')
    hit('응급·당일')
    hit('앉거나')
    hit('연결된 부위')
    hit('진료 때 물어볼')
    assert run("!panel.querySelector('.case-confirm,.case-exercise,.body-recheck')&&!record.exercise")
    hit('상담할 상황')
    assert run("!record.exercise&&!record.after&&!record.did")
    assert run("""()=>{
      const m=createMotionRig(new THREE.Scene(),rigData)
      for(const side of ['오른쪽','왼쪽']){
        const s=side==='오른쪽'?-1:1
        const pt=name=>m.rig[name+(s===-1?'_r':'_l')].getWorldPosition(new THREE.Vector3())
        const pose=(id,t)=>{
          m.pose('body_'+id,{key:id.startsWith('hinge')?'lumbar':'hip',side},t)
          return [pt('thigh'),pt('calf'),pt('foot')]
        }
        for(const id of ['hinge','hingeSoft','hipIn','hipOut']){
          const [hip,knee,ankle]=pose(id,0)
          for(let i=0;i<=30;i++){
            const [h,k,a]=pose(id,i/30)
            if(id.startsWith('hinge')){
              if(a.distanceTo(ankle)>.001||i===15&&h.z>=hip.z-.05)return false
            }else{
              if(k.distanceTo(knee)>.001||h.distanceTo(hip)>.001)return false
              if(i===15&&(a.x-ankle.x)*s*(id==='hipIn'?1:-1)<.05)return false
            }
          }
        }
        if(pose('hingeSoft',.5)[1].z<=pose('hinge',.5)[1].z)return false
      }
      return true
    }""")
    print('Passed mirrored stance and rotation constraints for all four motion examples')
    for region,side in [('groin','가운데'),('hip','왼쪽'),('thigh','오른쪽')]:
        run("([key,side])=>{start();viewer.select(bodyPoint({key,side,zone:key==='thigh'?'proximal':''}))}",[region,side])
        hit('안쪽이 찝혀요')
        hit('오른쪽 고관절')
        hit('해당돼요')
        assert run("current==='stop'&&!panel.querySelector('.case-tabs,.case-exercise')")
    home()
    hit('사타구니 찝힘')
    hit('치골 중앙')
    assert run("pick.side==='가운데'&&!panel.textContent.includes('동작 확인하기')")
    home()
    run('switchToMap()')
    hit('사타구니 찝힘')
    hit('오른쪽 고관절')
    hit('응급·당일')
    hit('아프게 걸리')
    hit('연결된 부위')
    hit('바깥 돌림')
    assert run("flat&&!panel.querySelector('.case-exercise')&&panel.textContent.includes('진료')")
    assert not errors,errors[:2]
    print('Passed nearby entry points, center and safety gates, recurrence and map fallback')
    browser.close()
