from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
samples=json.loads((root/'observations.json').read_text())
expected=json.loads((root/'sources.json').read_text())
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--use-angle=metal','--enable-gpu'])
    page=browser.new_page(viewport={'width':1320,'height':890},offline=True,reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') or '/catalog/' in r.url else None)
    page.goto((root/'index.html').as_uri())
    page.locator('#notice').wait_for(state='hidden',timeout=4500)
    run=page.evaluate
    run("""() => {
      const original=T.SkinnedMesh.prototype.onAfterRender
      T.SkinnedMesh.prototype.onAfterRender=function(...args){
        if (this.name.startsWith('FJ')) window.rendered.push(this.name)
        else window.actor=this
        original.call(this,...args)
      }
      window.rendered=[]
    }""")
    results={}
    for key in expected:
        page.locator(f'#choices [value="{key}"]').click()
        assert run('selected')==key
        assert run('items[selected].phase')==samples[key]['phase']
        assert run('el("source").href')==expected[key]['url']
        check=run("""() => {
          const motion=items[selected]
          const bones=Object.fromEntries(actor.skeleton.bones.map(b=>[b.name,b]))
          const track={rise:'pelvis',bridge:'pelvis',extension:'foot_l',hug:'calf_l'}[selected]
          const fixed={rise:['foot_r','foot_l'],bridge:['foot_r','foot_l','neck_01'],
            extension:['foot_r','hand_r','hand_l'],hug:['neck_01']}[selected]
          const point=name=>bones[name].getWorldPosition(new V())
          const start=fixed.map(point), path=[]
          let drift=0,minimumFoot=10
          const pos=actor.geometry.attributes.position, vertices=[]
          for(let i=0;i<pos.count;i++)if(pos.getX(i)>0&&pos.getY(i)<.113)vertices.push(i)
          for(let i=0;i<motion.phase.length;i++){
            window.rendered=[]
            seek(i)
            const v=point(track)
            path.push(selected==='extension'||selected==='hug'?-v.z:v.y)
            for(let k=0;k<fixed.length;k++)drift=Math.max(drift,point(fixed[k]).distanceTo(start[k]))
            if(!actor.skeleton.boneMatrices.every(Number.isFinite)||rendered.join()!=='FJ1418M')throw Error('Invalid rig or overlay')
            if(selected==='extension'){
              const vec=new V()
              for(const j of vertices){
                actor.applyBoneTransform(j,vec.fromBufferAttribute(pos,j))
                minimumFoot=Math.min(minimumFoot,vec.applyMatrix4(actor.matrixWorld).y)
              }
            }
          }
          const delta=path[motion.peak]-Math.max(path[0],path.at(-1))
          return {samples:path.length,drift,delta,minimumFoot}
        }""")
        assert check['drift']<.0001, (key,check)
        assert check['delta']>{'rise':.30,'bridge':.04,'extension':.25,'hug':.16}[key], (key,check)
        if key=='extension':
            assert check['minimumFoot']>=0, check
        print(key,check['samples'],'samples')
        results[key]={'samples':check['samples'],'maxAnchorDriftMm':round(check['drift']*1000,3),
                      'modelExcursionMm':round(check['delta']*1000,1)}
        if key=='extension':
            results[key]['minMovingFootHeightMm']=round(check['minimumFoot']*1000,2)
        page.locator('#steps button').nth(1).click()
        assert run('frame===items[selected].peak && !request')
        for control,expected_mesh in [('switch',['FJ1418']),('show',[]),('show',['FJ1418']),('switch',['FJ1418M'])]:
            run('window.rendered=[]')
            page.locator('#'+control).click()
            assert run('rendered')==expected_mesh
        page.locator('#focus').click()
        assert run('focus')
        for i in range(3):
            page.locator('#angle').click()
            assert run('angle')==(i+1)%3
        page.locator('#focus').click()
    for width in (320,390,768,1280):
        page.set_viewport_size({'width':width,'height':844})
        for key in expected:
            page.locator(f'#choices [value="{key}"]').click()
            assert run('document.documentElement.scrollWidth<=innerWidth'),(width,key)
    page.locator('#rate').click()
    page.locator('#play').click()
    page.wait_for_timeout(700)
    assert run('frame>0 && rate===.5 && request!==0')
    assert not errors,errors
    browser.close()
(root/'model-check.json').write_text(json.dumps(results,indent=2)+'\n')
