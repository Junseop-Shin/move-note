'use strict'
const el = id => document.getElementById(id)
async function loadAtlas() {
  const T = THREE
  const canvas = el('atlas')
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,16)
  scene.add(new T.HemisphereLight(0xfff9f2,0xbfc8d2,1.12))
  const lights = [[-3,5,4,1.72,0xfffaf5],[3,1,3,.58,0xf3fbff],[1,2,-4,1.6,0xfff8f0]]
  for (const [x,y,z,power,color] of lights) {
    const light = new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    camera.add(light)
  }
  scene.add(camera)
  const materials = new Map()
  const selectedMaterial = new T.MeshStandardMaterial({color:0x00b799,roughness:.63,side:T.DoubleSide})
  const highlight = new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    color:0x00cbae,transparent:true,opacity:.34,depthTest:false,depthWrite:false
  }))
  highlight.renderOrder=10
  scene.add(highlight)
  const meshes=[]
  function addMesh({part,geometry:geom}) {
    const {color}=part
    geom.computeBoundingBox()
    geom.computeBoundingSphere()
    if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
      color:parseInt(color,16),roughness:.79,side:T.DoubleSide
    }))
    const mesh = new T.Mesh(geom, materials.get(color))
    mesh.name=part.file
    mesh.userData={...part,...labelPart(part)}
    scene.add(mesh)
    meshes.push(mesh)
  }
  for(let i=0;i<atlasPacks.length;i+=3){
    const batch=await Promise.all(atlasPacks.slice(i,i+3).map(file=>readMeshes(file)))
    for(const parts of batch)parts.forEach(addMesh)
    el('loading').textContent='전신 모델을 준비하고 있어요 · '+meshes.length+'개 조각'
  }

  const V = T.Vector3
  const center = new V(0,.778,.085), target = center.clone()
  let yaw=0, pitch=0, zoom=1, height=1, width=1, span=2
  let layer='all', selected=null, single=false, opacity=1, pending=false
  const hidden=new Set()
  const muscle = mesh => mesh.userData.layer==='muscle'
  const layerButtons = document.querySelectorAll('[data-layer]')
  const views = document.querySelectorAll('[data-view]')
  const clamp = T.MathUtils.clamp
  function draw() {
    pending=false
    const horizontal=span*width/height/zoom/2, vertical=span/zoom/2
    Object.assign(camera,{left:-horizontal,right:horizontal,top:vertical,bottom:-vertical})
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    camera.position.multiplyScalar(6).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    for (const button of views) {
      const active = Math.cos(yaw-button.dataset.view*Math.PI/180)>.9999 && Math.abs(pitch)<.01
      button.setAttribute('aria-pressed',active)
    }
  }
  function requestDraw() {
    if (!pending) requestAnimationFrame(draw)
    pending=true
  }
  function resize() {
    width=canvas.clientWidth
    height=canvas.clientHeight
    span=Math.max(1.98,.82*height/width)
    renderer.setSize(width,height,false)
    requestDraw()
  }
  function home() {
    zoom=1
    target.copy(center)
    single=false
    refresh()
  }
  function focus(mesh) {
    const sphere=mesh.geometry.boundingSphere
    target.copy(sphere.center)
    zoom=clamp(Math.min(1,width/height)*span/(sphere.radius*3.6),1,24)
    requestDraw()
  }
  function refresh() {
    for (const button of layerButtons) button.setAttribute('aria-pressed',button.dataset.layer===layer)
    el('opacity').disabled=layer==='bone'||single
    el('percent').textContent=layer==='bone'||single ? '—' : Math.round(opacity*100)+'%'
    for (const mesh of meshes) {
      const isMuscle=muscle(mesh)
      const match=layer==='all'||mesh.userData.layer===layer
      const active=mesh===selected
      const mat=materials.get(mesh.userData.color)
      const fade=isMuscle ? opacity : 1
      if (mat.opacity!==fade) {
        mat.opacity=fade
        mat.depthWrite=fade===1
        mat.transparent=fade<1
        mat.needsUpdate=true
      }
      mesh.visible=active||(!single&&match&&!hidden.has(mesh)&&fade>0)
      mesh.material=active ? selectedMaterial : mat
    }
    highlight.visible=!!selected&&!single
    if (selected) highlight.geometry=selected.geometry
    el('empty').hidden=!!selected
    el('detail').hidden=!selected
    if (selected) {
      const {title,name,id,bp,file,layer} = selected.userData
      el('type').textContent=layerLabels[layer]
      el('name').textContent=title
      el('original').textContent=(selected.userData.sideReview ? '원본 표기 · ' : '') + name
      el('info').textContent=[id,bp,file].join(' · ')
      el('isolate').textContent=single ? '함께 보기' : '단독 보기'
      el('isolate').setAttribute('aria-pressed',single)
    }
    el('restore').hidden=!hidden.size
    el('restore').textContent='숨김 해제 ('+hidden.size+')'
    for (const row of el('list').querySelectorAll('[aria-current=true]')) row.removeAttribute('aria-current')
    if (selected) el('list').querySelector('[data-file='+selected.name+']')?.setAttribute('aria-current','true')
    requestDraw()
  }
  function select(mesh,fromSearch=false) {
    selected=mesh
    single=false
    if (mesh) {
      hidden.delete(mesh)
      if (fromSearch) {
        if (layer!=='all' && layer!==mesh.userData.layer) layer='all'
        focus(mesh)
      }
    }
    refresh()
  }
  for (const button of layerButtons) button.onclick=() => {
    layer=button.dataset.layer
    opacity=1
    el('opacity').value=100
    select(null)
  }
  for (const button of views) button.onclick=() => {
    yaw=button.dataset.view*Math.PI/180
    pitch=0
    requestDraw()
  }
  el('opacity').oninput=event => {
    opacity=Number(event.target.value)/100
    if (!opacity && selected && muscle(selected)) selected=null
    refresh()
  }
  el('focus').onclick=() => focus(selected)
  el('home').onclick=home
  el('clear').onclick=() => select(null)
  el('hide').onclick=() => { hidden.add(selected); select(null) }
  el('restore').onclick=() => { hidden.clear(); refresh() }
  el('isolate').onclick=() => {
    single=!single
    if (single) focus(selected)
    refresh()
  }
  const quick = ['FJ1467','FJ3384','FJ3165','FJ1418','FJ1433','FJ3381','FJ1405']
  const sorted=meshes.slice().sort((a,b) => a.userData.title.localeCompare(b.userData.title,'ko'))
  const featured=quick.map(file => meshes.find(mesh => mesh.name===file))
  const results=[...featured,...sorted.filter(mesh => !quick.includes(mesh.name))]
  const repeated=new Set(results.filter((mesh,i,all) => all.some(other => mesh!==other && mesh.userData.title===other.userData.title)).map(mesh => mesh.userData.title))
  function search() {
    const words=el('query').value.toLowerCase().trim().split(/\s+/)
    const matches=results.filter(mesh => words.every(word => mesh.userData.search.includes(word)))
    const list=el('list')
    list.replaceChildren()
    list.scrollTop=0
    el('number').textContent=words[0] ? matches.length+'개 일치' : '전체 '+meshes.length+'개 조각'
    const fragment=document.createDocumentFragment()
    for (const mesh of matches) {
      const {title,layer,file,name}=mesh.userData
      const row=document.createElement('button'), tag=document.createElement('small')
      row.className=layer
      row.dataset.file=file
      row.title=name+' · '+file
      row.textContent=title
      tag.textContent=repeated.has(title) ? file : layerLabels[layer]
      row.append(tag)
      row.onclick=() => select(mesh,true)
      row.setAttribute('aria-current',mesh===selected)
      fragment.append(row)
    }
    if (!matches.length) {
      const hint=document.createElement('p')
      hint.textContent='일치하는 구조가 없습니다. 영문명이나 다른 이름을 입력해 보세요.'
      fragment.append(hint)
    }
    list.append(fragment)
  }
  el('query').oninput=search
  el('query').onkeydown=event => {
    if (event.key==='Enter'&&!event.isComposing) el('list').querySelector('button')?.click()
  }
  const ray = new T.Raycaster()
  function pick(x,y) {
    const bounds=canvas.getBoundingClientRect()
    const ndc=new T.Vector2(2*(x-bounds.left)/width-1,1-2*(y-bounds.top)/height)
    ray.setFromCamera(ndc,camera)
    return ray.intersectObjects(meshes.filter(mesh => mesh.visible),false)[0]?.object
  }
  function pan(dx,dy) {
    target.add(new V(-dx,dy,0).multiplyScalar(span/height/zoom).applyQuaternion(camera.quaternion))
  }
  function scale(factor,x=width/2,y=height/2) {
    const before=zoom
    zoom=clamp(zoom*factor,1,32)
    if (zoom===1&&!single) target.copy(center)
    else pan((x-width/2)*(1-zoom/before),(y-height/2)*(1-zoom/before))
    requestDraw()
  }
  el('plus').onclick=() => scale(1.4)
  el('minus').onclick=() => scale(1/1.4)
  canvas.onwheel=event => {
    event.preventDefault()
    const bounds=canvas.getBoundingClientRect()
    scale(Math.exp(-clamp(event.deltaY,-150,150)*.0025),event.clientX-bounds.left,event.clientY-bounds.top)
  }
  const pointers=new Map()
  let start, dragged=false, hoverTimer
  const tip=el('tip')
  function cancelHint() {
    clearTimeout(hoverTimer)
    tip.hidden=true
  }
  function hover(event) {
    cancelHint()
    if (event.pointerType!=='mouse') return
    hoverTimer=setTimeout(() => {
      const hit=pick(event.clientX,event.clientY)
      if (!hit) return
      tip.textContent=hit.userData.title
      tip.hidden=false
      tip.style.left=Math.min(width-tip.offsetWidth-8,event.offsetX+14)+'px'
      tip.style.top=Math.max(8,event.offsetY-42)+'px'
    },100)
  }
  function gesture() {
    const [a,b]=pointers.values()
    return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)} : a
  }
  canvas.onpointerdown=event => {
    cancelHint()
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY})
    start=gesture()
    dragged=pointers.size>1
  }
  canvas.onpointermove=event => {
    if (!pointers.has(event.pointerId)) return hover(event)
    const before=gesture()
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY})
    const point=gesture(), dx=point.x-before.x, dy=point.y-before.y
    if (!dragged&&Math.hypot(point.x-start.x,point.y-start.y)<5) return
    dragged=true
    if (pointers.size>1) {
      const bounds=canvas.getBoundingClientRect()
      if (before.distance) scale(point.distance/before.distance,point.x-bounds.left,point.y-bounds.top)
      pan(dx,dy)
    } else if (event.shiftKey||event.buttons===2) pan(dx,dy)
    else {
      yaw-=dx*.009
      pitch=clamp(pitch+dy*.009,-1.46,1.46)
    }
    requestDraw()
  }
  canvas.onpointerup=event => {
    pointers.delete(event.pointerId)
    if (!dragged && !pointers.size && event.button===0) select(pick(event.clientX,event.clientY)||null)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=event => pointers.delete(event.pointerId)
  canvas.onpointerleave=cancelHint
  canvas.oncontextmenu=event => event.preventDefault()
  canvas.ondblclick=() => { if (selected) focus(selected) }
  canvas.onkeydown=event => {
    switch(event.key) {
      case 'ArrowLeft': yaw-=.18; break
      case 'ArrowRight': yaw+=.18; break
      case 'ArrowDown': pitch=Math.max(-1.46,pitch-.14); break
      case 'ArrowUp': pitch=Math.min(1.46,pitch+.14); break
      case '+': case '=': scale(1.4); break
      case '-': scale(1/1.4); break
      case 'Escape': select(null); break
      case 'Home': home(); break
      default: return
    }
    event.preventDefault()
    requestDraw()
  }
  search()
  new ResizeObserver(resize).observe(canvas)
  resize()
  refresh()
  el('loading').hidden=true
}
loadAtlas().catch(error => {
  console.error(error)
  el('loading').textContent='모델을 열 수 없습니다. 최신 Chrome 또는 Safari에서 하드웨어 가속과 assets 폴더를 확인하세요.'
})
