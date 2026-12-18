from pathlib import Path
from playwright.sync_api import sync_playwright
import json

ROOT = Path(__file__).resolve().parent
review = json.loads((ROOT/'review.json').read_text())
results = json.loads((ROOT/'results.json').read_text())
data = json.loads((ROOT/'motions.json').read_text())
HZ = data['hz']
assert data['publish'] is False
assert set(data['motions']) == set(review)
assert set(review) == set(results)

# Observe scene geometry after Three.js applies the full camera and model transforms.
PROBE = """() => {
  window.highlighted=new Set()
  const base = THREE.Mesh.prototype.onAfterRender
  THREE.Mesh.prototype.onAfterRender = function(renderer,scene,camera,...args) {
    if (this.geometry.type === 'CylinderGeometry' && this.position.x === 0) {
      window.projectedY = this.getWorldPosition(new THREE.Vector3()).project(camera).y
    }
    if (this.name==='skin') window.surfaceMesh=this
    if (this.name==='primary') window.primaryMesh=this
    if (this.name==='support') window.supportMesh=this
    if (this.material.defines?.STUDIO_FOCUS) window.highlighted.add(this.name)
    base.call(this,renderer,scene,camera,...args)
  }
  const canvas = el('scene')
  const context = canvas.getContext('webgl2')
  if (!context) throw Error('Missing WebGL context')
  return context.drawingBufferWidth
}"""

# Measure mesh proximity within the designated hand regions, excluding the forearms.
PAIR_PROBE = """() => {
  const A=primaryMesh, B=supportMesh
  const [start,end]=motion.contactFrames
  const joined=motion.family==='back_to_back'
  const braced=motion.family==='braced_wrist'
  const v=new THREE.Vector3()
  function visit(mesh,low,high,callback) {
    const {position,height}=mesh.geometry.attributes
    for (let i=0;i<position.count;i++) {
      const h=height.getX(i)
      if (h<low || h>high) continue
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
      callback(Math.floor(100*v.x)*1e6+Math.floor(100*v.y)*1000+Math.floor(100*v.z))
    }
  }
  function gap() {
    const grid=new Map()
    visit(A,joined || braced ? .01 : .065,joined || braced ? .095 : .13, key=>{
      if (!grid.has(key)) grid.set(key,[])
      grid.get(key).push(v.clone())
    })
    let best=.01
    visit(B,joined ? .01 : .06,joined ? .095 : .16,key=>{
      for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) for (let k=-1;k<=1;k++) {
        const bucket=grid.get(key+i*1e6+j*1000+k)
        if (bucket) for (const p of bucket) best=Math.min(best,p.distanceTo(v))
      }
    })
    return best
  }
  const {position,height}=A.geometry.attributes
  let tip=0
  for (let i=1;i<height.count;i++) if (height.getX(i)>height.getX(tip)) tip=i
  const initial=A.matrixWorld.clone(), rest=position.array.slice(), gaps=[], ys=[]
  for (let i=0;i<images.length;i++) {
    window.primaryMesh=window.supportMesh=window.surfaceMesh=window.projectedY=null
    seek(i)
    if (primaryMesh!==A || supportMesh!==B || surfaceMesh || projectedY!==null) throw Error('Unexpected mesh')
    if (el('frame').src!==images[i].src || +el('seek').value!==i ||
        el('overlay').childElementCount!==item.points[i].length) throw Error('Pair sync failed')
    if (braced && (!A.matrixWorld.equals(initial) || position.array.some((n,j)=>n!==rest[j])))
      throw Error('Fixed wrist moved')
    if (i===0 && start>0 && gap()<.01) throw Error('Premature contact')
    if (i>=start && i<=end) gaps.push(gap()*1000)
    ys.push(v.fromBufferAttribute(position,tip).applyMatrix4(A.matrixWorld).y)
  }
  if (!joined && !braced && ys[end]-ys[0]<.08) throw Error('Missing assisted extension')
  return gaps
}"""


def check_pair(page, key, rec):
    run = page.evaluate
    motion = data['motions'][key]
    assert motion['contactModel']=='illustrative' and motion['force'] is None
    assert results[key]['measured'] == results[key]['selected']
    gaps = run(PAIR_PROBE)
    assert 0 < min(gaps) <= max(gaps) < 5, (key,gaps)
    page.locator('#peak').click()
    assert run('activeFrame===motion.inspectFrame && !playing')
    page.locator('#turn').click()
    assert run('view!==0')
    page.locator('[data-layer="contact"]').click()
    assert run("""() => {
      if (study!=='contact' || playing || view || activeFrame!==motion.inspectFrame) return false
      if (supportMesh.position.x-primaryMesh.position.x<.15) return false
      return [primaryMesh,supportMesh].every(mesh=>{
        const c=mesh.geometry.attributes.color.array
        return c.some((v,i)=>i%3===0 && v>.9 && c[i+1]<.47)
      })
    }""")
    page.locator('#turn').click()
    assert run('view!==0 && study==="contact"')
    if 'stretchGroup' in rec:
        run('highlighted.clear();window.projectedY=null')
        page.locator('[data-layer="stretch"]').click()
        assert run('study==="stretch" && !playing && projectedY===null')
        groups=run('wristGuide.directions[motion.stretchGroup].groups')
        assert groups and sorted(run('[...highlighted]')) == sorted(groups)
        assert run('el("note").textContent.includes(wristGuide.muscles[wristGuide.directions[motion.stretchGroup].groups[0]].name)')
    else:
        assert not page.locator('[data-layer="stretch"]').count()
    page.locator('#back').click()
    assert run('!study && !playing && activeFrame===motion.inspectFrame-1')
    if rec['signal']=='gap':
        page.locator('#zoom').click()
        assert run('!el("raw").classList.contains("closeup")')
    return dict(samples=len(gaps),minGapMm=round(min(gaps),2),maxGapMm=round(max(gaps),2))


def normalize(values):
    span = max(values)-min(values)
    assert span > 0
    return [(v-min(values))/span for v in values]


def compare_weight(key, heights):
    interval, _, _, _, marks = review[key]['check']
    observed = normalize([-v for v in marks])
    rendered = normalize(heights[::round(interval*HZ)])
    assert len(observed) == len(rendered)
    errors = [abs(a-b) for a,b in zip(observed[1:],rendered[1:])]
    peak = review[key]['window'][0] + heights.index(max(heights))/HZ
    lo,hi = review[key]['turn']
    return dict(count=len(errors), meanPct=round(sum(errors)/len(errors)*100,2),
                maxPct=round(max(errors)*100,2), peak=round(peak,1), inWindow=lo<=peak<=hi)


def test():
    errors, external, render_checks, pairs = [], [], {}, {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-angle=metal','--enable-gpu'])
        page = browser.new_page(viewport={'width':1360,'height':960},offline=True,reduced_motion='reduce')
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        page.on('request',lambda req:external.append(req.url) if req.url.startswith('http') else None)
        page.goto((ROOT/'index.html').as_uri()+'#10')
        page.locator('#notice').wait_for(state='hidden')
        run = page.evaluate
        assert run(PROBE) > 0 and run('item.id')=='10'
        assert run('pilot.motions') == data['motions']
        for key, rec in review.items():
            page.locator(f'[data-id="{key}"]').click()
            assert run('item.id') == key
            assert not run('el("scene").hidden')
            assert run('images.length') == results[key]['selected']
            run('Promise.all(images.map(photo=>photo.decode()))')
            assert results[key]['peakInWindow']
            if rec['axis']=='pair':
                pairs[key]=check_pair(page,key,rec)
                continue
            assert results[key]['endpointsNearStart']
            if not run('motion.weight'):
                delta = run("""() => {
                  // Identify a dorsal and a palmar vertex in the resting atlas.
                  setLayer(motion.directions[0])
                  const mesh = window.surfaceMesh, p = mesh.geometry.attributes.position
                  function nearest(z) {
                    const target = new THREE.Vector3(0,.065,z)
                    let d=Infinity, index
                    for (let i=0; i<p.count; ++i) {
                      const dist=new THREE.Vector3().fromBufferAttribute(p,i).distanceToSquared(target)
                      if (dist<d) {d=dist;index=i}
                    }
                    return index
                  }
                  const back=nearest(.015), front=nearest(-.019)
                  const world = i => mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(p,i))
                  function signal(i) {
                    seek(i)
                    if (motion.axis!=='twist') return -world(back).y
                    const normal = world(back).sub(world(front)).normalize()
                    return motion.palm==='vertical' ? -normal.z : -normal.y
                  }
                  const start=signal(0), peak=signal(motion.phase.indexOf(1)), end=signal(images.length-1)
                  return peak-Math.max(start,end)
                }""")
                assert delta > .005, (key, delta)
            heights = run("""() => {
              const ys=[]
              for (let i=0; i<images.length; ++i) {
                seek(i)
                if (+el('seek').value!==i || el('frame').src!==images[i].src) throw Error('Sync failed')
                if (motion.weight) {
                  if (!Number.isFinite(window.projectedY)) throw Error('No projected handle')
                  ys.push(window.projectedY)
                  window.projectedY = null
                }
              }
              return ys
            }""")
            if heights:
                baseline = run("""() => {
                  const original = poseAngle
                  poseAngle = (m,t) => (m.range[0]+(m.range[1]-m.range[0])*t)*Math.PI/180
                  try {
                    return motion.phase.map((_, i) => {seek(i);return window.projectedY})
                  } finally { poseAngle = original; seek(0) }
                }""")
                render_checks[key]=compare_weight(key, heights)
                render_checks[key]['linearMeanPct']=compare_weight(key, baseline)['meanPct']
            page.locator('#peak').click()
            assert run('activeFrame===motion.phase.indexOf(1)')
            for d in rec['directions']:
                page.locator(f'[data-layer="{d}"]').click()
                assert run('study')==d and run('!playing && el("note").textContent.includes(wristGuide.muscles[wristGuide.directions[study].groups[0]].name)')
                page.locator('#turn').click()
            page.locator('#back').click()
            assert run("!study && !playing")
            page.locator('#next').click()
            assert run('activeFrame===motion.phase.indexOf(1)')
        page.locator('#summary summary').click()
        for row, stats in zip(page.locator('#summary tbody tr').all(),render_checks.values(),strict=True):
            cells=row.locator('td').all_inner_texts()
            assert [float(s.rstrip('%')) for s in cells[1:]] == [stats['linearMeanPct'],stats['meanPct']]
        for width in (320,390,768,1280):
            page.set_viewport_size({'width':width,'height':840})
            for key in review:
                page.locator(f'[data-id="{key}"]').click()
                assert run('document.documentElement.scrollWidth<=innerWidth'), (width,key)
        page.locator('#summary summary').click()
        page.locator('[data-id="10"]').click()
        page.locator('[data-layer="contact"]').click()
        page.locator('#play').click()
        assert run('!study && playing')
        page.locator('[data-id="07"]').click()
        page.locator('#play').click()
        page.wait_for_timeout(650)
        assert run('activeFrame > 1')
        page.locator('#play').click()
        assert run('!playing')
        page.locator('#points').click()
        assert run("el('overlay').style.display==='none'")
        browser.close()
    assert not external and not errors, (external,errors)
    assert all(d['inWindow'] for d in render_checks.values())
    assert len(render_checks)==5
    (ROOT/'projection.json').write_text(json.dumps(render_checks,indent=2)+'\n')
    assert len(pairs)==3
    (ROOT/'pair-check.json').write_text(json.dumps(pairs,indent=2)+'\n')
    print('Passed 10 single-hand and 3 paired clips, 4 widths, offline. Model proximity:',pairs)


if __name__ == '__main__':
    test()
