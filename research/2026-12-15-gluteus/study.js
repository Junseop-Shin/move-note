'use strict'
const el=id=>document.getElementById(id)
const label=(id,text)=>{el(id).textContent=text}
const {items,hz}=studyData
const clips={rise:{guide:{position:'앉아서'}},bridge:{guide:{position:'누워서'}},hug:{guide:{position:'누워서'}},extension:{guide:{position:'서서'}}}
const T=THREE,V=T.Vector3
let selected='rise',frame=0,angle=0,side=1,focus=false,highlight=true,draw,request=0,last=0,rate=1
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches

// Map the atlas to the rig in its rest pose, then blend pelvic and femoral transforms.
function attachMuscle(body,{part,geometry}){
  const p=geometry.attributes.position
  const joints=new T.BufferAttribute(new Uint16Array(p.count*4),4)
  const weights=new T.BufferAttribute(new Float32Array(p.count*4),4)
  const bone=name=>body.skeleton.bones.findIndex(b=>b.name===name)
  const hip=bone('pelvis'), thigh=bone(part.side>0?'thigh_l':'thigh_r')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const rear=.069-.16*Math.max(0,y-.85)-.14*Math.max(0,.80-y)
    p.setXYZ(i,x*.95,.879+.82*(y-.80),z*.73-rear)
    const t=.78*T.MathUtils.smoothstep(.936-y+.40*(Math.abs(x)-.07),.006,.242)
    joints.setXYZW(i,hip,thigh,0,0)
    weights.setXYZW(i,1-t,t,0,0)
  }
  geometry.setAttribute('skinIndex',joints)
  geometry.setAttribute('skinWeight',weights)
  geometry.deleteAttribute('normal')
  geometry.computeVertexNormals()
  muscleFibers(geometry)
  const model=new T.SkinnedMesh(geometry,studioMaterial('muscle',{color:0xff762f,overlay:'focus'}))
  model.name=part.id
  model.bind(body.skeleton,body.bindMatrix)
  model.frustumCulled=false
  body.add(model)
  return {model,side:part.side}
}

function supportChair(scene){
  const chair=new T.Group()
  scene.add(chair)
  function part(x,y,z,w,h,d,color=0x42686b){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
    m.position.set(x,y,z)
    chair.add(m)
  }
  for(const s of [-1,1]){
    part(.206*s,.476,.434,.032,.952,.034)
    part(.206*s,.225,.818,.032,.45,.034)
  }
  part(0,.444,.629,.48,.049,.432,0x8ebdb5)
  part(0,.91,.435,.48,.14,.045,0x8ebdb5)
  return chair
}
function worldRotation(bone,q){
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
}
function reach(bones,s,wrist,direction){
  const at=k=>bones[k+(s>0?'_l':'_r')]
  const arm=at('upperarm'),forearm=at('lowerarm'),hand=at('hand')
  const shoulder=arm.getWorldPosition(new V())
  const line=wrist.clone().sub(shoulder), d=line.length()
  const a=forearm.position.length(), b=hand.position.length()
  const along=(a*a-b*b+d*d)/(2*d)
  line.normalize()
  const down=selected==='hug'?new V(s*.67,-1,-.33):new V(.18*s,-1,0)
  down.addScaledVector(line,-line.dot(down)).normalize()
  const elbow=shoulder.clone().addScaledVector(line,along).addScaledVector(down,Math.sqrt(Math.max(0,a*a-along*along)))
  function aim(bone,child,dir){
    worldRotation(bone,new T.Quaternion().setFromUnitVectors(child.position.clone().normalize(),dir.normalize()))
  }
  aim(arm,forearm,elbow.clone().sub(shoulder))
  aim(forearm,hand,wrist.sub(elbow))
  aim(hand,at('middle_01'),direction)
}
function sample(values){
  const i=Math.floor(frame)
  return values[i]+((values[i+1]??values[i])-values[i])*(frame-i)
}
async function setup(){
  const canvas=el('scene'),scene=new T.Scene()
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const camera=new T.OrthographicCamera(-1,1,1,-1,.02,15)
  scene.add(new T.HemisphereLight(0xffffff,0xd6eef4,2.2))
  const light=new T.DirectionalLight(0xffeedc,2.5)
  light.position.set(3,4,2)
  scene.add(light)
  const rig=createMotionRig(scene,el('body').payload)
  const body=scene.children.find(o=>o.isSkinnedMesh)
  const bones=Object.fromEntries(body.skeleton.bones.map(b=>[b.name,b]))
  const parts=await decodeMeshes(el('hip').payload,'detail-2.js')
  const glutes=parts.filter(x=>x.part.group==='maximus').map(part=>attachMuscle(body,part))
  if(glutes.length!==2)throw Error('Missing gluteal pair')
  const chair=supportChair(scene)
  const mark={key:'hip'}
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    if(draw)draw()
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  return ()=>{
    const item=items[selected],w=sample(item.phase)
    const supine=selected==='bridge'||selected==='hug', standing=selected==='extension'
    mark.side=side>0?'왼쪽':'오른쪽'
    rig.pose(selected,mark,selected==='hug'?.5:Math.acos(1-2*w)/(Math.PI*2))
    chair.visible=standing
    if(standing){
      bones.pelvis.position.y+=.006
      for(const s of [-1,1]){
        const suffix=s>0?'_l':'_r'
        const active=side===s
        bones['thigh'+suffix].rotation.set(active?.49*w:0,0,-s*.068,'ZXY')
        bones['calf'+suffix].rotation.set(active?.06*w:0,0,0)
        bones['foot'+suffix].rotation.set(active?w*(.60*w-.55):0,0,0)
        reach(bones,s,new V(s*.155,1.017,.362),new V(0,-.27,1))
      }
    }else if(selected==='hug'){
      for(const s of [-1,1]){
        const suffix=s>0?'_l':'_r'
        const thigh=bones['thigh'+suffix], calf=bones['calf'+suffix]
        thigh.rotation.set(-1.31-.83*w,0,-s*.08,'ZXY')
        calf.rotation.set(1.56+.035*w,0,0)
        bones['foot'+suffix].rotation.set(.47-.32*w,0,0)
        const grip=thigh.getWorldPosition(new V()).lerp(calf.getWorldPosition(new V()),.49+.19*w)
        grip.x=s*.186
        grip.z-=.061
        reach(bones,s,grip,new V(-s,.10,-.24))
      }
    }else if(selected==='rise'){
      const lean=Math.max(0,sample(item.shift)-w)*.94
      for(const name of ['spine_01','spine_02','spine_03'])bones[name].rotation.x=lean/3
      bones.neck_01.rotation.x=-.18*lean
      for(const s of [-1,1]){
        const key=s>0?'_l':'_r'
        const arm=bones['upperarm'+key], forearm=bones['lowerarm'+key]
        const q=new T.Quaternion().setFromEuler(new T.Euler(-.45*(1-w),0,-s*.55,'ZXY'))
        worldRotation(arm,q)
        worldRotation(forearm,q.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),.76-.19*(1-w))))
      }
    }
    for(const g of glutes)g.model.visible=highlight&&(side===g.side||(!supine&&!standing&&angle===2))
    body.updateMatrixWorld(true)
    const ratio=canvas.clientWidth/canvas.clientHeight
    const span=focus?Math.max(.74,.96/ratio):supine?Math.max(selected==='hug'?1.32:1.08,1.94/ratio):Math.max(1.94,(standing?1.71:1.40)/ratio)
    const target=focus?bones.pelvis.getWorldPosition(new V()):new V(0,selected==='hug'?.415:supine?.29:.84,supine?-.12:.16)
    const yaw=side*(supine?[1.87,1.57,.98]:[2.22,1.58,2.88])[angle]
    camera.position.set(Math.sin(yaw),supine?.38:.09,Math.cos(yaw)).multiplyScalar(5).add(target)
    camera.lookAt(target)
    camera.top=span/2
    camera.bottom=-span/2
    camera.right=span*ratio/2
    camera.left=-camera.right
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
}
function render(){
  el('timeline').value=frame
  el('timeline').setAttribute('aria-valuetext',(frame/hz).toFixed(1)+'초')
  for(const button of el('steps').children)button.setAttribute('aria-pressed',frame===+button.value)
  if(draw)draw()
}
function pause(){
  cancelAnimationFrame(request)
  request=0
  label('play','재생')
}
function tick(now){
  const end=items[selected].phase.length-1
  frame=Math.min(end,frame+Math.max(0,now-last)*rate*hz/1000)
  last=now
  render()
  if(frame<end)request=requestAnimationFrame(tick)
  else pause()
}
function play(){
  if(!draw)return
  if(frame>=items[selected].phase.length-1)frame=0
  label('play','멈춤')
  last=performance.now()
  request=requestAnimationFrame(tick)
}
function seek(n){pause();frame=n;render()}
function select(key){
  selected=key
  const item=items[key],end=item.phase.length-1
  for(const b of el('choices').children)b.setAttribute('aria-pressed',b.value===key)
  label('title',item.name)
  label('position',({rise:'일상 동작',bridge:'강화 동작',extension:'강화 동작',hug:'스트레칭'})[key]+'　/　'+clips[key].guide.position+'　/　'+(end/hz).toFixed(1)+'초')
  for(const [id,field] of [['description','note'],['evidence','evidence'],['limit','limit']])label(id,item[field])
  label('paper',key==='extension'||key==='hug'?'병원 안내 ↗':'연구 초록 ↗')
  el('paper').href=item.link
  el('source').href=item.url
  el('timeline').max=end
  el('steps').replaceChildren()
  for(const [i,n] of [0,item.peak,end].entries()){
    const b=document.createElement('button')
    b.textContent=item.frames[i]
    b.value=n
    b.onclick=()=>seek(n)
    el('steps').append(b)
  }
  seek(0)
  if(!reduced)play()
}
for(const [key,item] of Object.entries(items)){
  const b=document.createElement('button')
  b.value=key
  b.textContent=item.name
  b.onclick=()=>select(key)
  el('choices').append(b)
}
el('play').onclick=()=>request?pause():play()
el('focus').onclick=()=>{focus=!focus;label('focus',focus?'전신 보기':'골반 확대');render()}
el('angle').onclick=()=>{angle=(angle+1)%3;render()}
el('timeline').oninput=e=>seek(+e.target.value)
el('rate').onclick=()=>{rate=rate===1?.5:1;label('rate',rate+'×')}
el('show').onclick=()=>{
  highlight=!highlight
  el('show').setAttribute('aria-pressed',highlight)
  label('legend',highlight?'주황 · 큰볼기근의 위치 예시':'겉모습')
  render()
}
el('switch').onclick=()=>{side*=-1;render()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
select(selected)
setup().then(fn=>{draw=fn;el('notice').hidden=true;select(selected)}).catch(e=>{
  console.error(e)
  label('notice','3D를 표시할 수 없어요. 자료와 시범 원문을 확인해 주세요.')
  for(const id of ['player','layers','steps','angle'])el(id).hidden=true
})
