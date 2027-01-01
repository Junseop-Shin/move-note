from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
page = sys.argv[1] if len(sys.argv)>1 else str(root/'share.html')
url = page if page.startswith('http') else Path(page).resolve().as_uri()
engine = sys.argv[2] if len(sys.argv)>2 else 'chromium'

with sync_playwright() as pw:
    browser = getattr(pw,engine).launch(args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    p = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Shader Error' in m.text else None)
    p.goto(url)
    p.wait_for_selector('.body-library')
    run=p.evaluate
    assert run('async()=>!!(await prepareRig()&&await prepareDetails())')
    result=run("""()=>{
      if(rigData.model!=='GNM Body 4.0')throw Error('Unexpected motion model')
      const m=createMotionRig(new THREE.Scene(),rigData)
      const {mesh,rig}=m,V=THREE.Vector3,vert=mesh.geometry.attributes.position
      const point=b=>b.getWorldPosition(new V())
      if(vert.count!==37105||mesh.geometry.index.count!==72464*3)throw Error('Incomplete mesh')
      const axis=rig.hand_r.position.clone().normalize()
      const origin=point(rig.lowerarm_r)
      const length=rig.hand_r.position.length()
      rig.lowerarm_r.quaternion.setFromAxisAngle(axis,70*Math.PI/180)
      mesh.updateMatrixWorld(true)
      mesh.skeleton.update()
      const bands=[[],[],[]]
      for(let i=0;i<vert.count;i++){
        const start=new V().fromBufferAttribute(vert,i)
        const delta=start.clone().sub(origin),t=delta.dot(axis)/length
        const band=Math.round((t-.2)/.3)
        if(!bands[band]||Math.abs(.2+band*.3-t)>.07)continue
        delta.addScaledVector(axis,-t*length)
        if(delta.length()>.068)continue
        const end=mesh.applyBoneTransform(i,start).sub(origin)
        end.addScaledVector(axis,-axis.dot(end))
        bands[band].push(180/Math.PI*Math.atan2(new V().crossVectors(delta,end).dot(axis),delta.dot(end)))
      }
      const median=bands.map(values=>{
        if(values.length<15)throw Error('Empty rotation band')
        values.sort((a,b)=>a-b)
        return Math.round(values[Math.floor(values.length/2)]*10)/10
      })
      if(!(median[0]<median[1]-5&&median[1]<median[2]-5))throw Error('No twist distribution '+median)
      let samples=0,max=0,peak
      for(const side of ['왼쪽','오른쪽'])for(const id of Object.keys(visualPoses)){
        let before,anchor
        const wrist=rig[side==='왼쪽'?'hand_l':'hand_r']
        for(let i=0;i<=60;i++){
          m.pose('body_'+id,{side,key:'hip'},i/60)
          if(id==='palmUp'||id==='palmDown'){
            anchor??=point(wrist)
            if(point(wrist).distanceTo(anchor)>.001)throw Error('Wrist drift: '+id)
          }
          const next=mesh.skeleton.bones.map(b=>b.getWorldQuaternion(new THREE.Quaternion()))
          if(before)for(let j=0;j<next.length;j++){
            const d=next[j].angleTo(before[j])
            if(!Number.isFinite(d)||d>.58)throw Error([id,side,i,mesh.skeleton.bones[j].name,d])
            if(d>max){max=d;peak=id}
          }
          samples++
          before=next
        }
      }
      return {median,samples,scenes:Object.keys(visualPoses).length,peak,maxDegrees:Math.round(max*180/Math.PI*10)/10}
    }""")
    assert result['scenes']>=85
    print(result, flush=True)

    def click(text):
        p.locator('#panel button').filter(has_text=text).first.click()

    for side in ['오른쪽','왼쪽']:
        run("side=>{start();viewer.select(bodyPoint({key:'wrist',side}))}",side)
        p.wait_for_selector('#wrist-canvas[data-ready=true]')
        for label in ['새끼손가락 쪽','이 위치로','상황별 코칭 시작','벤치','선택한 상황','벤치']:
            click(label)
        for label,key in [('위팔','triceps'),('어깨','deltoid'),('가슴','pectoralis_major')]:
            p.locator('#panel .coach-tabs button').filter(has_text=label).first.click()
            p.wait_for_selector('#wrist-canvas[data-ready=true]')
            assert run("([key,side])=>wristScene.anatomy[0]===key&&wristScene.side===side",[key,side])
            run('wristModel.seek(.38)')
            p.locator('#wrist-study-muscle').click()
            p.wait_for_selector('.study-structure canvas')
            assert p.locator('.study-structure strong').inner_text()==run("k=>muscles[k].label",key)
            p.locator('.study-heading button').click()
            assert p.locator('#wrist-time').input_value()=='38'
            assert run("!record.exercise&&document.documentElement.scrollWidth<=innerWidth+1")
        p.locator('#panel .coach-tabs button').filter(has_text='손목').first.click()
        assert run("wristScene.compare==='alignment'&&!record.exercise")
    assert not errors,errors
    print('Passed bilateral bench views, anatomy, playback position and observation status')
    browser.close()
