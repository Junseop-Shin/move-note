'use strict'
const wristRows=[-.056,-.016,.014,.045]
function createWristModel(parts){
  const cues=createWristCues($('wrist-cues'))
  const T=THREE,V=T.Vector3,canvas=$('wrist-canvas'),root=$('wrist-view')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,4)
  camera.position.z=1
  const tilt=new T.Group(),arm=new T.Group()
  tilt.add(arm)
  scene.add(tilt)
  const origin=new V(.252,.808,.116),distal=new V(.139,-.963,.231).normalize()
  const dorsal=new V(1,.14,-.03).cross(distal).normalize(),radial=distal.clone().cross(dorsal)
  const skinTone=new T.Color('#c0b9b1'),accent=new T.Color('#13dcba'),fade=new T.Color('#55788e')
  const wristGrid={value:new Float32Array(4)}
  const tissue=studioMaterial('skin',{vertexColors:true,overlay:'armend',wristGrid})
  tissue.transparent=true
  const bone=studioMaterial('bone',{color:0xefdcbc})
  const ghost=studioMaterial('shell',{opacity:.94})
  const focus=studioMaterial('muscle',{overlay:'focus',vertexColors:true})
  const peer=studioMaterial('muscle',{overlay:'related',color:0x23dcc7})
  const warm=new T.Color('#ff7038')
  const context=studioMaterial('muscle',{color:0x64849a,opacity:.74})
  const faintBone=studioMaterial('bone',{color:0xefdcbc,opacity:.38})
  const faintTissue=studioMaterial('muscle',{color:0x64849a,opacity:.26})
  const marked=studioMaterial('muscle',{color:0xff782f,overlay:'focus'})
  const moving=[]
  const pin=new T.Color('#ff3826'),remember=new T.Color('#ffa42d')
  const spans={},v=new V(),tone=new T.Color()
  let skin,state,rest,frame=0,progress=0,last=0,angle=0,pairModel
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  for(const {geometry:g,part:{group}} of parts){
    if(group==='skin')refineHand(g)
    const p=g.attributes.position
    const mesh=new T.Mesh(g,group==='bone'?bone:tissue)
    mesh.name=group
    arm.add(mesh)
    if(group!=='bone'&&group!=='context')g.setAttribute('color',new T.BufferAttribute(new Float32Array(p.count*3),3))
    const span=spans[group]??=[Infinity,-Infinity]
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).sub(origin)
      const y=distal.dot(v)
      p.setXYZ(i,radial.dot(v),y,dorsal.dot(v))
      span[0]=Math.min(span[0],y)
      span[1]=Math.max(span[1],y)
    }
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    if(group==='skin'){
      surfaceRelief(g,tissue)
      skin=mesh;rest=p.array.slice();skin.renderOrder=2
    }
    else{
      if(group!=='bone')muscleFibers(g)
      const indices=[]
      for(let i=0;i<p.count;i++)if(p.getY(i)>-.022)indices.push(i)
      if(indices.length)moving.push({g,p,indices,base:p.array.slice()})
    }
  }
  const blend=y=>{
    const t=Math.max(0,Math.min(1,(y+.022)/.048))
    return t*t*(3-2*t)
  }
  const anchor=new V()
  function shadeSegment(id,segment){
    const [min,max]=spans[id]
    const middle=(segment+.5)/3
    let count=0
    anchor.set(0,0,0)
    for(const part of arm.children){
      if(part.name!==id)continue
      const {position:p,color}=part.geometry.attributes
      for(let i=0;i<p.count;i++){
        const y=(p.getY(i)-min)/(max-min)
        const distance=Math.abs(y-middle)
        if(segment===-1)tone.copy(warm)
        else tone.copy(fade).lerp(accent,Math.max(.09,1-Math.max(0,distance-.13)*24))
        if(distance<.063){anchor.add(v.fromBufferAttribute(p,i));count++}
        tone.toArray(color.array,i*3)
      }
      color.needsUpdate=true
    }
    if(count)anchor.divideScalar(count)
    else anchor.set(0,min+middle*(max-min),0)
  }
  function shade(){
    const {spot,relief,muscle,segment,face,related}=state
    if(state.onPick&&!state.whole)wristGrid.value.set(wristRows)
    else wristGrid.value.fill(0)
    for(const mesh of arm.children){
      mesh.visible=mesh===skin||!!muscle
      if(!mesh.visible||mesh.name==='bone')continue
      if(mesh!==skin){
        mesh.material=mesh.name===muscle?focus:related?.includes(mesh.name)?peer:context
        continue
      }
      const {position:p,color}=mesh.geometry.attributes
      for(let i=0;i<p.count;i++){
        if(mesh===skin){
          v.fromArray(rest,i*3)
          tone.copy(skinTone)
          if(state.practice&&state.stretch){
            const target=state.direction==='flex'?v.z:-v.z
            const side=Math.max(0,Math.min(1,target*44+.14))
            const focused=state.chosen===state.focus&&state.part>=0
            const band=focused?Math.exp(-(((v.y-anchor.y)/.044)**4)-((v.x-anchor.x)**2)/.0006):
              Math.exp(-(((v.y+.125)/.076)**4))
            tone.lerp(accent,.72*side*band)
          }
          for(const pt of [spot,relief]){
            if(!pt)continue
            const dist=Math.hypot(v.x-pt.x,v.y-pt.y)
            const weight=Math.max(0,Math.min(1,.5+v.z*(pt.face==='palm'?-28:28)))
            tone.lerp(pt===spot?pin:remember,Math.exp(-dist*dist/.00032)*weight)
          }
        }
        tone.toArray(color.array,i*3)
      }
      color.needsUpdate=true
    }
    if(muscle)shadeSegment(muscle,segment)
    skin.material=muscle?ghost:tissue
    angle=face==='palm'?Math.PI:0
    if(state.direction==='extend'||state.direction==='flex')angle=-1.22
    if(['spread','radial','ulnar'].includes(state.direction))angle=0
    if(state.direction==='curl')angle=-1.04
  }
  const tagSegments=segmentLabels(root)
  let centers=[]
  const hitRay=new T.Raycaster()
  function locate(el,pt){
    el.hidden=!pt||!!state.pair||!!state.direction||!!state.muscle||(!state.whole&&pt.face!==state.face)
    if(el.hidden)return
    el.classList.toggle('opposite',pt.face!==state.face)
    v.set(pt.x,pt.y,pt.z??(pt.face==='palm'?-.026:.026))
    arm.localToWorld(v).project(camera)
    el.style.left=50*(1+v.x)+'%'
    el.style.top=50*(1-v.y)+'%'
  }
  // The four fingers fan around their knuckles. Blend across the webbing and keep the thumb still.
  const fan=new Float32Array(rest.length/3),knuckle=new Float32Array(fan.length)
  for(let i=0;i<fan.length;i++){
    const x=rest[3*i],y=rest[3*i+1]
    if(y<=.081||(x>.043&&y<.12))continue
    const t=Math.max(0,y-.110)
    if(x<-.032-t*.19){fan[i]=.225;knuckle[i]=-.032}
    else if(x<-.0095-t*.025){fan[i]=.096;knuckle[i]=-.019}
    else if(x>.013+t*.10){fan[i]=-.13;knuckle[i]=.024}
    const weight=Math.min(1,(y-.081)/.037)
    fan[i]*=weight*weight*(3-2*weight)
  }
  function ensurePair(){
    if(pairModel)return
    pairModel=pairedHands(skin,pairedSkin(),rest,flatHand(rest),curledHand(rest))
    scene.add(pairModel.group)
  }
  const wristAngles={extend:.62,flex:-.62,radial:-.29,ulnar:.42}
  function curlPoint(p,i,x,y,z,wave){
    const hinge=.078+.009*smooth((x+.043)/.059)
    let fy=y,fz=z
    for(let j=1;j>=0;j--){
      const joint=hinge+j*.041
      const bend=-wave*.6*smooth((y-joint+.009)/.018)
      const dy=fy-joint,c=Math.cos(bend),s=Math.sin(bend)
      fy=joint+dy*c-fz*s
      fz=dy*s+fz*c
    }
    p.setXYZ(i,x,fy,fz)
  }
  const players={}
  let station,wheel,desk,edge
  function workProps(setting){
    if(!station){
      const light=new T.DirectionalLight(0xffffff,2.4)
      light.position.set(-2,4,3)
      scene.add(light,new T.HemisphereLight(0xe9fcff,0x93afbf,1.65))
      station=new T.Group()
      tilt.add(station)
      wheel=new T.Group()
      const shape=(parent,geometry,color,x,y,z)=>{
        const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.6}))
        m.position.set(x,y,z)
        parent.add(m)
        return m
      }
      const rim=new T.BufferGeometry(),points=[],indices=[]
      for(let i=0;i<80;i++)for(let j=0;j<16;j++){
        const a=Math.PI*i/40,b=Math.PI*j/8,r=.161+.016*Math.cos(b)
        points.push(r*Math.cos(a),r*Math.sin(a),.016*Math.sin(b))
        const x=i*16,y=(i+1)%80*16,n=(j+1)%16
        indices.push(x+j,y+j,x+n,y+j,y+n,x+n)
      }
      rim.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3))
      rim.setIndex(indices)
      rim.computeVertexNormals()
      shape(wheel,rim,0x416276,0,0,0)
      for(const a of [0,Math.PI,1.5*Math.PI]){
        const spoke=shape(wheel,new T.BoxGeometry(.158,.025,.017),0x7394a5,.078*Math.cos(a),.078*Math.sin(a),0)
        spoke.rotation.z=a
      }
      const hub=shape(wheel,new T.SphereGeometry(.053,24,16),0x264558,0,0,0)
      hub.scale.z=.48
      shape(wheel,new T.BoxGeometry(.025,.034,.033),0xffb660,-.062,.149,0).rotation.z=.39
      wheel.rotation.x=.85
      wheel.position.set(0,.103-.161*Math.cos(.85),-.046-.161*Math.sin(.85))
      desk=new T.Group()
      station.add(desk,wheel)
      edge=shape(desk,new T.BoxGeometry(.164,.211,.023),0x597b8e,0,.098,-.053)
      const mouse=shape(desk,new T.SphereGeometry(1,30,20),0x8fe8d9,0,.097,-.038)
      mouse.scale.set(.038,.063,.021)
      shape(desk,new T.BoxGeometry(.005,.024,.006),0x264558,.006,.133,-.022)
    }
    station.visible=true
    station.rotation.y=arm.rotation.y
    station.position.y=arm.position.y
    wheel.visible=setting==='wheel'||setting==='turnWheel'
    desk.visible=!wheel.visible
    const width=setting==='supported'?.377:.211
    edge.scale.y=width/.211
    edge.position.y=.203-width/2
  }
  function preparePlayer(kind){
    if(players[kind])return
    async function load(){
      if(kind==='anatomy'){
        const parts=await decodeMeshes(await prepareArmPack(),'wrist-chain-1.js')
        return createArmAnatomy(renderer,parts)
      }
      if(kind==='body'){
        if(!await prepareRig())throw Error('Motion rig unavailable')
        return createWristBody(renderer,rigData,cues)
      }
      return makeWrist(canvas,await prepareWristPack(),renderer)
    }
    players[kind]=load().then(drawFrame=>{players[kind]=drawFrame;draw()})
      .catch(()=>{
        delete players[kind]
        if(!state?.[kind])return
        if(kind==='anatomy'){
          $('wrist-layer').textContent='근육 위치 모델을 불러오지 못했어요. 설명을 참고하세요.'
          return
        }
        pause()
        $('wrist-missing').hidden=false
        $('wrist-player').hidden=true
        root.removeAttribute('data-cutaway')
        renderer.clear()
      })
  }
  function sample(motion){
    const f=progress*(motion.phase.length-1),i=Math.floor(f)
    const a=motion.phase[i]
    return a+((motion.phase[i+1]??a)-a)*(f-i)
  }
  function drawMain(width,height){
    const {direction:d,practice,muscle,whole,side}=state
    if(station)station.visible=false
    const top=state.cutaway||state.anatomy?(width<500?38:52):0
    const project=cues.project(camera,0,top,width,height)
    if(state.body){
      players.body(state,progress,width,height)
      $('wrist-time').value=Math.round(progress*100)
      return
    }
    if(state.demo){
      const m=state.demo
      const pose=players.demo(m,sample(m),'',0,0,false,height,(side==='오른쪽')!==(m.side==='right'))
      const pixel=cues.project(pose.camera,0,top,width,height)
      const point=(x,y,z)=>pixel(pose.arm.localToWorld(new V(x,y,z)))
      const origin=point(0,0,0)
      if(m.axis==='twist'){
        const r=.071
        cues.arrow(point(r,.102,0),point(r*Math.cos(pose.angle),.102,r*Math.sin(pose.angle)))
        cues.dot(origin,cues.light,4)
      }else{
        const a=pose.angle,r=m.weight?.084:.128
        const target=m.axis==='deviation'?point(-Math.sin(a)*r,Math.cos(a)*r,0):point(0,Math.cos(a)*r,Math.sin(a)*r)
        if(m.weight){
          const grip=pixel(pose.weight.localToWorld(new V(0,handleY,handleZ)))
          cues.line(point(0,-.142,0),point(0,.121,0),cues.light,true)
          if(m.id==='14'){
            const support=point(0,-.129,-.02)
            const x=support[0]+(support[0]<width/2?1:-1)*Math.min(37,width*.08)
            const y=top+height-46
            cues.line(support,[x,y],cues.amber,false,1.5)
            cues.dot(support,cues.amber)
            cues.label('보조 손 위치',x,y,cues.amber)
          }
          cues.line(origin,grip,cues.mint)
          cues.dot(grip,cues.mint)
          const peak=m.phase.indexOf(Math.max(...m.phase))/(m.phase.length-1)
          const phase=progress<.025?'시작':Math.abs(progress-peak)<.04?'위쪽':progress<peak?'올리기':'내리기'
          cues.label((m.palm==='up'?'손바닥 위':'손등 위')+' · '+phase,grip[0],top+17)
          cues.dot(origin,cues.light,4)
        }else cues.hinge(origin,point(0,r,0),target)
      }
      $('wrist-time').value=Math.round(progress*100)
      return
    }
    if(state.pair){
      ensurePair()
      const aspect=width/height,span=state.contact?Math.max(.30,.39/aspect):Math.max(.326,.488/aspect)
      camera.left=-span*aspect*.5;camera.right=-camera.left
      camera.top=span*.5;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      tilt.visible=false
      pairModel.group.visible=true
      pairModel.group.scale.x=(side==='오른쪽')===(state.pair.side==='right')?1:-1
      const t=smooth(Math.min(progress,1-progress)*(state.resistance?3.4:2))
      pairModel.pose(state.pair,t,t*(state.pair.phase.length-1),!!state.contact,0)
      renderer.render(scene,camera)
      if(!state.contact){
        const hand=pairModel.group.getObjectByName('primary')
        const joint=project(hand.localToWorld(new V()))
        if(state.correct){
          cues.pointer(joint,'손목 중심선',top+2,top+height-25,cues.amber)
        }else if(state.resistance){
          const combined=state.resistance==='combined'
          const x=combined?-.017:0
          const projectHand=(dx,dz)=>project(hand.localToWorld(new V(x+dx,.041,.015+dz)))
          const at=projectHand(0,0)
          const engaged=t>.995
          const size=Math.min(60,height*.18)
          const axis=(dx,dz,length)=>{
            const [a,b]=projectHand(dx,dz)
            const s=length/Math.hypot(a-at[0],b-at[1])
            return [at[0]+(a-at[0])*s,at[1]+(b-at[1])*s]
          }
          cues.dot(joint,cues.light,4)
          if(engaged){
            const extension=axis(0,.05,size)
            const lateral=axis(-.05,0,size)
            cues.arrow(at,extension)
            if(combined)cues.arrow(at,lateral)
            const counter=axis(combined?.05:0,-.05,size)
            cues.arrow(at,counter,cues.amber)
            const shift=(lateral[0]>at[0]?1:-1)*Math.min(82,width*.21)
            cues.label('손등 쪽',extension[0],Math.max(top+14,extension[1]-15),cues.mint)
            if(combined)cues.label('새끼 쪽',lateral[0]+shift*.46,Math.min(top+height-43,lateral[1]+10),cues.mint)
            cues.label('반대 손 저항',at[0]-shift,Math.min(top+height-43,counter[1]+8),cues.amber)
          }else cues.pointer(at,progress<.5?'반대 손 닿는 곳':'힘 풀기',top+2,top+height-28,cues.amber)
          cues.dot(at,cues.light,4)
        }else{
          const a=poseAngle(state.pair,t)
          const joined=state.pair.id==='09'
          const along=project(hand.localToWorld(new V(0,.117,0)))
          const bend=project(hand.localToWorld(new V(0,.117*Math.cos(a),.117*Math.sin(a))))
          cues.hinge(joint,joined?along:bend,joined?bend:along)
          const site=joined?new V(0,.065*Math.cos(a),.065*Math.sin(a)):new V(0,.097,-.012)
          const point=project(hand.localToWorld(site))
          if(!joined||t>.87)cues.pointer(point,joined?'손등 맞닿음':'반대 손 받침',top+3,top+height-29,cues.amber)
        }
      }
      $('wrist-time').value=Math.round(progress*100)
      return
    }
    tilt.visible=true
    if(pairModel)pairModel.group.visible=false
    const long=muscle||whole,aspect=width/height
    const profile=d==='flex'||d==='extend'||d==='curl'
    const wide=aspect>1.16
    const solo=muscle&&state.solo
    const length=solo?spans[muscle][1]-spans[muscle][0]:0
    const steering=state.setting==='wheel'||state.setting==='turnWheel'
    const span=steering?Math.max(.61,.57/aspect):solo?Math.max(.16,length*1.62,.145/aspect):long?Math.max(wide?.35:.55,(wide?.54:.33)/aspect):
      profile?Math.max(state.cutaway&&practice?.25:.32,.485/aspect):Math.max(state.onPick?.385:.426,.28/aspect)
    camera.left=-span*aspect*.5;camera.right=-camera.left
    camera.top=span*.5;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    const wave=.5-.5*Math.cos(2*Math.PI*progress)
    const amp=practice?.52:1
    const turn=(d==='up'||d==='down')
    arm.rotation.y=turn?-Math.PI/2+(d==='down'?1:-1)*1.33*wave*amp:angle
    arm.position.y=solo?-(spans[muscle][1]+spans[muscle][0])/2:long?.057:profile?.036:-.018
    tilt.scale.x=side==='오른쪽'?-1:1
    tilt.rotation.z=solo?-.38:long?(wide?-1.32:-.36):profile?-tilt.scale.x*Math.PI/2:d?0:-.24
    tilt.position.set(0,0,0)
    if(state.setting){
      arm.rotation.y=steering?-.43:-1.37
      workProps(state.setting)
      if(steering){
        tilt.rotation.z+=tilt.scale.x*.38
        const pivot=wheel.getWorldPosition(new V())
        if(state.setting==='turnWheel')tilt.rotation.z+=tilt.scale.x*wave*.49
        tilt.position.copy(pivot.sub(wheel.getWorldPosition(new V())))
        tilt.position.y+=.075
      }
    }
    const a=wave*amp*(wristAngles[d]||0)
    const lateral=d==='radial'||d==='ulnar'
    const p=skin.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2]
      const theta=a*blend(y),cos=Math.cos(theta),sin=Math.sin(theta)
      if(d==='curl'&&y>.06&&!isThumb(x,y,z)){
        curlPoint(p,i,x,y,z,steering?1.23:state.setting?.12+.06*wave:wave)
      }else if(d==='spread'){
        const t=fan[i]*wave,dx=x-knuckle[i],dy=y-.080
        p.setXYZ(i,knuckle[i]+Math.cos(t)*dx-Math.sin(t)*dy,.080+Math.sin(t)*dx+Math.cos(t)*dy,z)
      }else if(lateral)p.setXYZ(i,cos*x-sin*y,sin*x+cos*y,z)
      else p.setXYZ(i,x,cos*y-sin*z,sin*y+cos*z)
    }
    p.needsUpdate=true
    skin.geometry.computeVertexNormals()
    skin.geometry.computeBoundingSphere()
    renderer.render(scene,camera)
    const point=(x,y,z)=>project(arm.localToWorld(new V(x,y,z)))
    if(state.onPick&&!whole){
      const center=point(0,0,0)
      const x=Math.min(width-54,center[0]+Math.max(90,width*.26))
      const step=Math.max(30,height*.095)
      for(const [i,name] of ['아래팔 쪽','손목 중앙선','손 쪽'].entries()){
        const y=(wristRows[i]+wristRows[i+1])/2
        const edge=point(tilt.scale.x*(state.face==='palm'?-1:1)*.028,y,0)
        const labelY=center[1]+(1-i)*step
        cues.line(edge,[x-30,labelY],cues.mint,false,1.2)
        cues.label(name,x,labelY,cues.mint)
      }
    }
    if(solo){
      tagSegments(centers.map(v=>arm.localToWorld(v.clone()).project(camera)),wristGuide.observation.landmarks[muscle],state.segment,state.chooseSegment)
    }else if(muscle&&state.segment>=0){
      cues.pointer(project(arm.localToWorld(anchor.clone())),wristGuide.observation.landmarks[muscle][state.segment],62,height-80)
    }
    if(d){
      const joint=point(0,0,0)
      if(state.correct){
        const support=d==='flex'||d==='extend'
        cues.line(point(0,-.108,0),point(0,support?0:.068,0),cues.amber,true,2)
        cues.pointer(support?point(0,-.075,0):joint,support?'아래팔 지지':'손목 중심선',top+2,top+height-24,cues.amber)
      }else if(steering){
        const pivot=project(wheel.localToWorld(new V()))
        const grip=project(wheel.localToWorld(new V(0,.16,0)))
        cues.line(pivot,grip,cues.light,true)
        cues.dot(pivot,cues.light,4)
        if(state.paired)cues.dot(grip,cues.amber,7)
        else cues.pointer(grip,state.setting==='wheel'?'잡은 위치':'손과 운전대가 함께 이동',45,height-58,cues.amber)
      }else if(state.setting){
        const broad=state.setting==='supported'
        const start=point(0,broad?-.16:-.008,-.041),end=point(0,0,-.041)
        cues.line(start,end,broad?cues.mint:cues.amber,false,5)
        if(state.paired){
          cues.dot(start,broad?cues.mint:cues.amber,6)
          cues.dot(end,cues.light,4)
        }else cues.pointer(start,broad?'아래팔까지 닿음':'모서리 근처',46,height-59,broad?cues.mint:cues.amber)
      }else if(lateral||d==='flex'||d==='extend'){
        const r=lateral?.142:.128
        const target=lateral?point(-Math.sin(a)*r,Math.cos(a)*r,0):point(0,Math.cos(a)*r,Math.sin(a)*r)
        cues.trail(Array.from({length:11},(_,i)=>{
          const turn=i*.1*amp*wristAngles[d]
          return lateral?point(-Math.sin(turn)*r,Math.cos(turn)*r,0):point(0,Math.cos(turn)*r,Math.sin(turn)*r)
        }))
        cues.hinge(joint,point(0,r,0),target)
        if(state.cutaway||state.practice){
          const base=point(0,-.125,0)
          cues.line(base,joint,cues.light,true,1.5)
          const phase=progress<.04||progress>.96?'시작':progress>.55?'돌아오는 중':
            {ulnar:'새끼 쪽',radial:'엄지 쪽',extend:'손등 쪽',flex:'손바닥 쪽'}[d]
          cues.label(phase,target[0],top+16)
          if(!lateral&&width>350)cues.label('아래팔 고정',base[0],top+16,cues.light)
        }
      }else if(d==='spread'){
        if(practice)cues.line(point(0,-.093,0),point(0,.073,0),cues.light,true,2)
        for(const s of [-1,1])cues.arrow(point(s*.024,.121,0),point(s*(.05+.017*wave),.129,0))
        cues.dot(joint,cues.light,4)
      }else if(turn){
        const origin=point(0,.025,0)
        const extent=width<500?49:72,sign=(d==='up'?1:-1)*tilt.scale.x
        const path=q=>[origin[0]-sign*extent*Math.cos(q),origin[1]+.28*extent*Math.sin(q)]
        let prev=path(0)
        for(let i=1;i<=14;i++){
          const next=path(i*.2)
          cues.line(prev,next,cues.mint)
          prev=next
        }
        cues.arrow(path(2.42),path(Math.PI),cues.mint)
        cues.dot(path(Math.PI*wave),cues.mint,4)
      }else{
        cues.line(point(0,-.077,0),point(0,.069,0),cues.light,true)
        cues.dot(joint)
        cues.arrow(point(0,.158,0),point(0,.114,-.044))
      }
    }
    locate($('wrist-pin'),state.spot)
    locate($('wrist-relief'),state.relief)
    $('wrist-time').value=Math.round(progress*100)
  }
  let bent=false
  function bendStructures(rad,lateral,curl=0){
    if(!bent&&!rad&&!curl)return
    bent=!!(rad||curl)
    for(const {g,p,indices,base} of moving){
      for(const i of indices){
        const x=base[i*3],y=base[i*3+1],z=base[i*3+2]
        const a=rad*blend(y),c=Math.cos(a),s=Math.sin(a)
        if(curl&&y>.06&&!isThumb(x,y,z))curlPoint(p,i,x,y,z,curl)
        else if(lateral)p.setXYZ(i,c*x-s*y,s*x+c*y,z)
        else p.setXYZ(i,x,c*y-s*z,s*y+c*z)
      }
      p.needsUpdate=true
      g.computeVertexNormals()
    }
  }
  function drawMuscles(width,height){
    const {cutaway,side,pair,direction}=state
    const groups=wristGuide.directions[cutaway].groups
    const lateral=cutaway==='ulnar'||cutaway==='radial'
    const front=cutaway==='flex'||cutaway==='down'
    const wave=.5-.5*Math.cos(2*Math.PI*progress)
    const t=smooth(2*Math.min(progress,1-progress))
    const rad=state.body==='forearm'?-.36*wave:state.demo?.weight?poseAngle(state.demo,sample(state.demo)):
      pair?poseAngle(pair,t):wave*(state.practice?.52:1)*(wristAngles[direction]||0)
    const region=state.focus===state.chosen&&state.part>=0
    const span=Math.max((pair||state.demo?.weight) ? .362 : region?.244:.302,.615*height/width)
    camera.left=-span*width/height/2;camera.right=-camera.left
    camera.top=span/2;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    tilt.visible=true
    if(pairModel)pairModel.group.visible=false
    for(const mesh of arm.children){
      if(mesh===skin){mesh.visible=false;continue}
      mesh.visible=true
      if(mesh.name==='bone')mesh.material=region?faintBone:bone
      else if(region)mesh.material=mesh.name===state.chosen?focus:faintTissue
      else mesh.material=groups.includes(mesh.name)?state.focus&&mesh.name!==state.focus?peer:marked:context
    }
    bendStructures(rad,lateral,direction==='curl'?wave:0)
    tilt.scale.x=(side==='오른쪽'?-1:1)*(pair||state.demo?.weight||state.body==='forearm'?-1:1)
    tilt.rotation.z=-tilt.scale.x*Math.PI/2
    arm.position.y=(pair||state.demo?.weight) ? .096 : .074
    const rotating=direction==='down'||direction==='up'
    arm.rotation.y=rotating?-Math.PI/2+(direction==='down'?1:-1)*1.33*wave*(state.practice?.52:1):
      state.demo?.weight?(front?1.56:-1.56):lateral?-.28:front?-2.04:-1.12
    tilt.position.y=state.demo?.weight?-.038:pair?(front?-.056:.078):.021
    renderer.render(scene,camera)
    if(state.focus===state.chosen&&state.chosen&&state.part>=0){
      const start=root.clientHeight-Math.round(root.clientHeight*.44)
      const project=cues.project(camera,0,start,width,height)
      const a=rad*blend(anchor.y)
      const at=anchor.clone()
      if(lateral)at.applyAxisAngle(new V(0,0,1),a)
      else at.applyAxisAngle(new V(1,0,0),a)
      const point=project(arm.localToWorld(at))
      cues.pointer(point,wristGuide.observation.landmarks[state.chosen][state.part],start,start+height-(width<500?10:25))
    }
    tilt.position.y=0
    for(const mesh of arm.children){
      mesh.visible=mesh===skin
      if(mesh.name==='bone')mesh.material=bone
    }
  }
  function draw(){
    const width=root.clientWidth,height=root.clientHeight
    if(!state||!width||!height)return
    cues.reset(width,height)
    if(state.body||state.demo){
      const kind=state.body?'body':'demo'
      if(typeof players[kind]!=='function'){renderer.clear();return}
    }
    canvas.dataset.ready=String(!state.anatomy||typeof players.anatomy==='function')
    if(!state.cutaway&&!state.anatomy){drawMain(width,height);return}
    const gap=Math.round(height*.44)
    const margin=width<500?38:52
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    renderer.setViewport(0,gap,width,height-gap-margin)
    renderer.setScissor(0,gap,width,height-gap-margin)
    drawMain(width,height-gap-margin)
    renderer.setViewport(0,margin,width,gap-margin)
    renderer.setScissor(0,margin,width,gap-margin)
    if(state.anatomy){
      if(typeof players.anatomy==='function')players.anatomy(state,width,gap-margin)
    }else drawMuscles(width,gap-margin)
    renderer.setScissorTest(false)
    renderer.setViewport(0,0,width,height)
  }
  let rate=1
  const guides=$('wrist-guides'),isolate=$('isolate')
  guides.onclick=()=>{
    const show=guides.getAttribute('aria-pressed')!=='true'
    guides.setAttribute('aria-pressed',show)
    root.classList.toggle('hide-guides',!show)
  }
  function isolateMuscle(solo){
    state.solo=solo
    const [min,max]=spans[state.muscle]
    centers=solo?segmentCenters(arm.children.filter(p=>p.name===state.muscle),p=>(p.y-min)/(max-min)):[]
    if(!solo)tagSegments()
    isolate.setAttribute('aria-pressed',solo)
    isolate.textContent=solo?'주변 함께':'선택 근육만'
    $('wrist-caption').textContent=solo?'선택 근육만 표시 · 좌우로 돌려 보세요':isolate.dataset.caption
    for(const part of arm.children)part.visible=!solo||part.name===state.muscle
  }
  isolate.onclick=()=>{
    isolateMuscle(!state.solo)
    draw()
  }
  $('wrist-speed').onclick=()=>{
    rate=rate===1?.5:1
    $('wrist-speed').textContent=rate+'×'
  }
  function animate(now){
    if(!state||current!=='wrist'||document.hidden){pause();return}
    if(last)progress=(progress+Math.min(130,now-last)*rate/(state.compare?6800:4800))%1
    last=now
    draw()
    frame=requestAnimationFrame(animate)
  }
  function pause(){
    cancelAnimationFrame(frame)
    frame=last=0
    $('wrist-play').textContent='재생'
  }
  function clearPhase(){
    for(const b of panel.querySelectorAll('.w-keyframe button'))b.setAttribute('aria-pressed','false')
  }
  function play(){
    clearPhase()
    frame=requestAnimationFrame(animate)
    $('wrist-play').textContent='일시정지'
  }
  $('wrist-play').onclick=()=>frame?pause():play()
  $('wrist-time').oninput=e=>{pause();clearPhase();progress=+e.target.value/100;draw()}
  let drag
  canvas.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,a:angle,id:e.pointerId,moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=9)drag.moved=true
    if(!drag.moved||!state?.muscle)return
    angle=drag.a+(e.clientX-drag.x)*.012
    draw()
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerup=e=>{
    const click=drag&&drag.id===e.pointerId&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9
    drag=null
    if(!click||!state||(!state.onPick&&!state.chooseSegment))return
    const r=canvas.getBoundingClientRect()
    hitRay.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
    if(state.chooseSegment){
      const parts=arm.children.filter(p=>p.name===state.muscle)
      const [lo,hi]=spans[state.muscle]
      const hit=hitRay.intersectObjects(parts,false)[0]
      if(hit){
        const y=arm.worldToLocal(hit.point).y
        state.chooseSegment(Math.min(2,Math.max(0,Math.floor(3*(y-lo)/(hi-lo)))))
        return
      }
      const touch=segmentCenters(parts,p=>(p.y-lo)/(hi-lo))
      let nearest=-1,radius=14
      touch.forEach((pt,i)=>{
        const v=arm.localToWorld(pt).project(camera)
        const distance=Math.hypot((v.x+1)*r.width/2+r.left-e.clientX,(1-v.y)*r.height/2+r.top-e.clientY)
        if(distance<radius){nearest=i;radius=distance}
      })
      if(nearest>=0)state.chooseSegment(nearest)
      else $('wrist-caption').textContent='색이 있는 근육이나 아래 구간 이름을 눌러 주세요.'
      return
    }
    const hit=hitRay.intersectObject(skin)[0]
    if(hit){
      const {x,y,z}=arm.worldToLocal(hit.point)
      const within=state.whole?y<-.043&&y>-.264:y>=wristRows[0]&&y<=wristRows[3]
      if(within){state.onPick({x,y,z,face:state.face});return}
    }
    $('wrist-caption').textContent=state.whole?'손목과 팔꿈치 사이를 눌러 주세요.':'손과 아래팔이 만나는 손목 주변을 눌러 주세요.'
  }
  new ResizeObserver(()=>{
    if(!root.clientWidth||!root.clientHeight)return
    renderer.setSize(root.clientWidth,root.clientHeight,false)
    draw()
  }).observe(root)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  return {
    pause,
    seek(value){
      pause()
      progress=value
      draw()
    },
    studyPair(ids,targets){
      const original=state
      return t=>{
        if(state!==original)return
        const before=progress
        const width=root.clientWidth,full=root.clientHeight
        if(!width||!full)return
        const wide=['desk','flex'].includes(ids[0])
        const height=wide?Math.min(full,width*(ids[0]==='desk'?.47:.68)):full
        const widthLimit=wide?1.65:1.05
        try{
          progress=t
          ids.forEach((id,i)=>{
            state=original.setting?{...original,setting:id,paired:true}:{...original,direction:id,cutaway:null}
            draw()
            copyPose(canvas,$('wrist-cues'),(full-height)/2,height,targets[i],Math.min(1,widthLimit*full/width))
          })
        }finally{
          state=original
          progress=before
          draw()
        }
      }
    },
    poses(times,bodyOnly=false,target){
      if(!state||canvas.dataset.ready!=='true'||!root.clientHeight)return
      const before=progress
      pause()
      const split=state.cutaway||state.anatomy
      const top=split?(root.clientWidth<500?38:52):0
      const height=root.clientHeight-(split?Math.round(root.clientHeight*.44):0)-top
      const upright=target&&!state.setting&&['up','down','ulnar','radial','spread'].includes(state.direction)
      const portion=upright?Math.min(1,Math.max(1.06*height,.5*height+128)/root.clientWidth):1
      try{
        return times.map(t=>{
          progress=t
          draw()
          return copyPose(canvas,$('wrist-cues'),top,height,target,portion)
        })
      }finally{
        progress=before
        draw()
      }
    },
    capture(){
      if(!state?.spot||state.pair||state.demo||state.body||!root.clientWidth)return
      const picture=document.createElement('canvas')
      const w=picture.width=860,h=picture.height=620
      const c=picture.getContext('2d')
      const backdrop=c.createRadialGradient(w*.5,h*.45,0,w*.5,h*.45,w*.64)
      backdrop.addColorStop(0,'#1c4051')
      backdrop.addColorStop(1,'#07131f')
      c.fillStyle=backdrop
      c.fillRect(0,0,w,h)
      const scale=Math.min(w/root.clientWidth,(h-56)/root.clientHeight)
      const width=Math.round(root.clientWidth*scale),height=Math.round(root.clientHeight*scale)
      const left=(w-width)/2,top=(h-56-height)/2
      try{
        renderer.setSize(width,height,false)
        draw()
        c.drawImage(canvas,left,top,width,height)
      }finally{
        renderer.setSize(root.clientWidth,root.clientHeight,false)
        draw()
      }
      for(const id of ['wrist-pin','wrist-relief']){
        const el=$(id)
        if(el.hidden)continue
        const color=id==='wrist-pin'?'#d2342c':'#ce7c00'
        c.beginPath()
        c.arc(left+parseFloat(el.style.left)*width/100,top+parseFloat(el.style.top)*height/100,10,0,Math.PI*2)
        c.strokeStyle='white';c.lineWidth=7;c.stroke()
        c.fillStyle=color;c.strokeStyle=color;c.lineWidth=4
        if(el.classList.contains('opposite'))c.stroke()
        else c.fill()
      }
      c.fillStyle='#e2f2f7'
      c.font='600 25px sans-serif'
      c.textAlign='center'
      c.fillText($('wrist-caption').textContent,w/2,h-19,w-24)
      return picture
    },
    show(next){
      drag=null
      pause()
      if(state?.cutaway&&!next?.cutaway)bendStructures(0,false)
      root.toggleAttribute('data-compare',!!next?.compare)
      canvas.dataset.ready='false'
      canvas.setAttribute('aria-label',next?$('wrist-head').textContent:'손과 아래팔 확대 모델')
      tagSegments()
      state=next
      if(!state)return
      isolate.hidden=!state.muscle
      isolate.dataset.caption=$('wrist-caption').textContent
      isolate.setAttribute('aria-pressed','false')
      isolate.textContent='선택 근육만'
      if(state.anatomy)preparePlayer('anatomy')
      if(state.chosen&&state.focus===state.chosen&&state.part>=0)shadeSegment(state.chosen,state.part)
      if(state.body||state.demo)preparePlayer(state.body?'body':'demo')
      if(state.pair||state.body||state.demo)$('wrist-pin').hidden=$('wrist-relief').hidden=true
      else shade()
      if(state.muscle&&state.solo)isolateMuscle(true)
      renderer.setSize(root.clientWidth,root.clientHeight,false)
      canvas.style.cursor=state.muscle?'grab':state.onPick?'crosshair':'default'
      const animated=(state.direction||state.pair||state.demo||state.body)&&!state.contact
      progress=reduce&&animated&&!state.compare?.5:0
      draw()
      if(animated&&!reduce)play()
    }
  }
}
