'use strict'
function createWristBody(renderer,data,cues){
  const T=THREE,V=T.Vector3,Q=T.Quaternion
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,12)
  scene.add(new T.HemisphereLight(0xf6fdff,0xb5c9bd,1.75))
  for(const [x,y,z,power] of [[-3,6,-4,2.45],[4,4,3,1.85],[2,1,-4,.55]]){
    const light=new T.DirectionalLight(0xffffff,power)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const {rig,mesh,pose,tint,solveJoint,worldRotation,setRotation}=createMotionRig(scene,data)
  const bench=new T.Group(),bar=new T.Group()
  scene.add(bench)
  bench.add(bar)
  const metal=new T.MeshStandardMaterial({color:0x93adbc,metalness:.25,roughness:.42})
  const pad=new T.MeshStandardMaterial({color:0x294b5b})
  const teal=new T.MeshStandardMaterial({color:0x1f9588})
  function box(x,y,z,w,h,d,material){
    const shape=new T.Mesh(new T.BoxGeometry(w,h,d),material)
    shape.position.set(x,y,z)
    bench.add(shape)
  }
  function rod(x,r,w,material){
    const shape=new T.Mesh(new T.CylinderGeometry(r,r,w,48),material)
    shape.rotation.z=Math.PI/2
    shape.position.x=x
    bar.add(shape)
  }
  box(0,.398,.12,.32,.079,1.23,pad)
  rod(0,.014,1.44,metal)
  for(const s of [-1,1]){
    box(0,.18,.13+s*.45,.075,.36,.062,metal)
    box(0,.018,.13+s*.45,.52,.044,.076,pad)
    rod(s*.565,.035,.048,metal)
    rod(s*.607,.137,.048,teal)
    rod(s*.607,.108,.051,pad)
    rod(s*.607,.053,.06,teal)
    rod(s*.607,.023,.183,metal)
    rod(s*.401,.0146,.009,pad)
  }
  const limb=(s,name)=>rig[name+(s>0?'_l':'_r')]
  const position=bone=>bone.getWorldPosition(new V())
  function aim(bone,child,target){
    worldRotation(bone,new Q().setFromUnitVectors(child.position.clone().normalize(),target.clone().sub(position(bone)).normalize()))
  }
  function reach(s,wrist,pole){
    const arm=limb(s,'upperarm'),fore=limb(s,'lowerarm'),hand=limb(s,'hand')
    const elbow=solveJoint(position(arm),wrist,fore.position.length(),hand.position.length(),pole)
    aim(arm,fore,elbow)
    aim(fore,hand,wrist)
    return elbow
  }
  function basis(forward,across){
    forward.normalize()
    const normal=forward.clone().cross(across).normalize()
    return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(forward,normal.clone().cross(forward),normal))
  }
  function palm(s,forward,across,curl=0){
    const thumb=limb(s,'index_01').position.clone().sub(limb(s,'pinky_01').position)
    const rest=basis(limb(s,'middle_01').position.clone(),thumb)
    const axis=new V(0,-s,0).applyQuaternion(rest)
    worldRotation(limb(s,'hand'),basis(forward,across).multiply(rest.invert()))
    for(const finger of ['index','middle','ring','pinky']){
      for(const digit of ['01','02','03'])limb(s,finger+'_'+digit).quaternion.setFromAxisAngle(axis,curl*(digit==='03'?.73:1))
    }
  }
  // Fit the phalanges to the bar in its cross-section. Each segment keeps
  // its rest length as the wrist angle or the grip width changes.
  function closeGrip(s,center,angle){
    const bend=new Q().setFromAxisAngle(new V(1,0,0),.31-angle)
    const radial=new V()
    for(const name of ['index','middle','ring','pinky']){
      const finger=['01','02','03'].map(n=>limb(s,name+'_'+n))
      for(let k=0;k<3;k++){
        const bone=finger[k],axis=finger[k+1]?.position||bone.position
        radial.copy(position(bone)).sub(center)
        radial.x=0
        const r=Math.max(.001,radial.length()),next=.025-k*.001
        const span=k===2?.022:axis.length()
        const arc=Math.acos(Math.max(-1,Math.min(1,(r*r+next*next-span*span)/(2*r*next))))
        const delta=radial.clone().applyAxisAngle(new V(1,0,0),arc).setLength(next).sub(radial)
        worldRotation(bone,new Q().setFromUnitVectors(axis.clone().normalize(),delta.normalize()))
      }
    }
    const thumb=limb(s,'thumb_01'),middle=limb(s,'thumb_02'),tip=limb(s,'thumb_03')
    const target=(x,y,z)=>new V(-s*x,y,z).applyQuaternion(bend).add(center)
    aim(thumb,middle,target(.043,-.020,-.026))
    aim(middle,tip,target(.036,-.026,-.003))
    const end=target(.030,-.008,.018).sub(position(tip))
    worldRotation(tip,new Q().setFromUnitVectors(tip.position.clone().normalize(),end.normalize()))
  }
  function press(t,narrow,bent,sideTilt=0){
    const grip=narrow?.246:.315
    const barY=(narrow?.713:.718)*(1-t)+1.123*t
    const barZ=(narrow?.066:.016)*(1-t)-.107*t
    const angle=bent?1.03:.31
    const along=1.23-barZ-(.077*Math.sin(angle)-.031*Math.cos(angle))
    const height=barY-.555-(.077*Math.cos(angle)+.031*Math.sin(angle))
    for(const s of [-1,1]){
      const wrist=new V(s*(grip-.077*Math.sin(sideTilt)),along,height+.077*(1-Math.cos(sideTilt)))
      reach(s,wrist,new V(s*(narrow?.39:1),-1,-.42))
      palm(s,new V(s*Math.sin(sideTilt),Math.sin(angle),Math.cos(angle)*Math.cos(sideTilt)),new V(-s,0,Math.sin(sideTilt)))
      closeGrip(s,new V(s*grip,1.23-barZ,barY-.555),angle)
      setRotation(limb(s,'thigh'),-.34,0,s*.08)
      setRotation(limb(s,'calf'),1.8)
      setRotation(limb(s,'foot'),.11)
    }
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(0,.555,1.23)
    bar.position.set(0,barY,barZ)
  }
  function compare(state,progress,width,height){
    const {compare:mode}=state,s=state.side==='오른쪽'?-1:1
    const wave=.5-.5*Math.cos(progress*2*Math.PI)
    const t=smooth(Math.max(0,Math.min(1,(wave-.06)/.88)))
    const compact=width<500,top=compact?38:57,end=height-(compact?45:64)
    const detail=mode==='alignment'||mode==='deviation'
    const split=Math.round(top+(end-top)*(detail?.51:.5))
    const {mint,amber,light,line,arrow,dot,label}=cues
    const mark={key:'wrist',side:'가운데'}
    if(recent!=='compare'){tint(null);recent='compare'}
    const view=(kind,x,y,w,h,narrow=false,bent=false)=>{
      const close=kind==='detail',path=kind==='path'
      bench.visible=true
      pose('open',mark,0)
      const sideways=close&&mode==='deviation'
      press(t,narrow,bent&&!sideways,sideways&&bent?(state.radial?-.31:.42):0)
      mesh.updateMatrixWorld(true)
      mesh.skeleton.update()
      const wrist=position(limb(s,'hand')),elbow=position(limb(s,'lowerarm'))
      const grip=bar.position.clone().setX(s*(narrow?.246:.315))
      const center=close?new V(grip.x,bar.position.y-.104,bar.position.z+.018):
        path?new V(0,.809,.025):new V(0,.827,.026)
      const aspect=w/h
      const span=close?Math.max(.396,.37/aspect):path?Math.max(.84,1.23/aspect):
        kind==='grip'?Math.max(.911,1.65/aspect):Math.max(1.052,1.6/aspect)
      camera.near=.02
      camera.far=sideways?.485:close?.509:path?3.15:12
      const eye=sideways?new V(0,.028,.31):close?new V(.314*s,.016,.07):path?new V(s*3,.38,.26):
        kind==='grip'?new V(0,3.6,1.98):new V(1.33*s,1.08,2.9)
      camera.position.copy(center).add(eye)
      camera.lookAt(center)
      camera.left=-span*aspect/2;camera.right=-camera.left
      camera.top=span/2;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      // Hide the near-side plate for the wrist close-up and the bar path profile.
      bar.children.forEach((object,i)=>{object.visible=i===0||!(close||path)})
      renderer.setViewport(x,height-y-h,w,h)
      renderer.setScissor(x,height-y-h,w,h)
      renderer.render(scene,camera)
      const project=cues.project(camera,x,y,w,h)
      const hand=project(wrist),fore=project(elbow),centerBar=project(grip)
      if(close){
        const color=bent?amber:mint
        const axial=wrist.clone().sub(elbow).normalize()
        const base=project(wrist.clone().addScaledVector(axial,-.124))
        const tip=project(wrist.clone().addScaledVector(axial,.137))
        line(base,tip,light,true)
        line(hand,centerBar,color,false,3)
        dot(hand,light,4)
        dot(centerBar,color,compact?6:9)
        const offset=sideways?(state.radial?'엄지 쪽 기울임':'새끼 쪽 기울임'):'뒤로 젖힌 예'
        label(bent?offset:'정렬 예시',x+w/2,y+h-16,color)
      }else if(path){
        const a=project(new V(0,1.123,-.107))
        const b=project(new V(0,narrow?.713:.718,narrow?.066:.016))
        const color=narrow?amber:mint
        const p=project(bar.position)
        line(a,b,color,true,2.5);dot(b,color,5);dot(p,color,7)
        arrow([b[0]+(a[0]-b[0])*.22,b[1]+(a[1]-b[1])*.22],b,color)
        label(narrow?'좁은 간격':'기본 간격',x+(compact?48:66),y+16,color)
      }else{
        const left=project(grip.clone().setX(-Math.abs(grip.x)))
        const right=project(grip.clone().setX(Math.abs(grip.x)))
        const color=narrow?amber:mint
        if(kind==='grip'){
          const above=Math.max(y+9,left[1]-(compact?12:22))
          line(left,[left[0],above],color,true)
          line(right,[right[0],above],color,true)
          arrow([left[0],above],[right[0],above],color,true)
          label(narrow?'좁은 간격':'기본 간격',compact?47:65,y+15,color)
        }
        for(const sign of kind==='grip'?[-1,1]:[s]){
          const e=sign===s?fore:project(position(limb(sign,'lowerarm')))
          const a=project(grip.clone().setX(sign*Math.abs(grip.x)))
          line(e,a,color,true)
          dot(e,light,3.5);dot(a,color,compact?5:7)
        }
      }
    }
    renderer.clear()
    renderer.setScissorTest(true)
    try{
      if(detail){
        view('main',0,top,width,split-top)
        const half=Math.floor(width/2)
        view('detail',0,split,half,end-split)
        view('detail',half,split,width-half,end-split,false,true)
        line([half,split],[half,end],light,false,.5)
      }else{
        view(mode,0,top,width,split-top)
        view(mode,0,split,width,end-split,true)
      }
      line([12,split],[width-12,split],light,false,.5)
    }finally{
      bar.children.forEach(object=>{object.visible=true})
      renderer.setScissorTest(false)
      renderer.setViewport(0,0,width,height)
      camera.far=12
    }
  }
  function contact(s,upper,t){
    const wrist=new V(s*.063,1.122,.293)
    const elbow=reach(s,wrist,new V(s,-1,-.25))
    const forward=wrist.clone().sub(elbow).normalize()
    forward.y-=upper?0:.38*t
    palm(s,forward,new V(-s,0,-.45),.12)
    const point=upper?elbow.clone().lerp(position(limb(s,'upperarm')),.54):elbow.clone().lerp(wrist,.55)
    const air=.085*(1-t)
    point.x-=s*.077
    if(upper){point.z+=.073+air;point.y-=.012}
    else{point.y+=.058+air;point.z+=.014}
    reach(-s,point,new V(-s,-1,.35))
    palm(-s,new V(s,upper?.2:-.09,upper?-.04:-.13),upper?new V(0,-s,0):new V(0,0,s),.28*t)
  }
  let recent
  return function draw(state,progress,width,height){
    if(state.compare)return compare(state,progress,width,height)
    const {body,region,side}=state,s=side==='오른쪽'?-1:1
    const t=.5-.5*Math.cos(progress*2*Math.PI)
    const pressing=body==='bench',touch=body==='forearm'||body==='upperarm'
    const mark={key:region,side:touch||body==='across'||body==='reach'?side:'가운데'}
    const key=mark.key+mark.side
    if(key!==recent){tint(mark);recent=key}
    bench.visible=pressing
    pose(pressing||touch?'open':body,mark,pressing||touch?0:progress)
    if(pressing)press(t)
    else for(const sign of [-1,1])for(const digit of ['01','02','03'])setRotation(limb(sign,'thumb_'+digit))
    if(touch)contact(s,body==='upperarm',t)
    mesh.updateMatrixWorld(true)
    mesh.skeleton.update()
    let span,aspect=width/height
    if(pressing){
      camera.position.set(s*1.32,1.95,2.7)
      camera.lookAt(0,.867,.042)
      span=Math.max(state.anatomy ? .982 : 1.25,1.53/aspect)
    }else if(touch){
      camera.position.set(s*1.31,2.13,2.76)
      camera.lookAt(s*.03,1.229,.16)
      span=Math.max(.955,.94/aspect)
    }else{
      const center=position(rig.upperarm_l).y-(body==='reach'?.14:.074)
      camera.position.set(.36*s,center+.5,3)
      camera.lookAt(0,center,.09)
      span=Math.max(body==='reach'?1.11:.928,(body==='open'?1.68:1.12)/aspect)
    }
    camera.left=-span*aspect/2;camera.right=-camera.left
    camera.top=span/2;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    const top=state.cutaway||state.anatomy?(width<500?38:52):0
    const pixel=cues.project(camera,0,top,width,height)
    const wrist=pixel(position(limb(s,'hand')))
    const elbow=pixel(position(limb(s,'lowerarm')))
    const shoulder=pixel(position(limb(s,'upperarm')))
    if(pressing){
      const regionPoint=region==='chest'?pixel(new V(s*.08,.686,.028)):region==='upperarm'?
        [(elbow[0]+shoulder[0])/2,(elbow[1]+shoulder[1])/2]:shoulder
      cues.dot(regionPoint,cues.amber)
      cues.line(elbow,wrist,cues.mint,true)
      cues.dot(wrist)
    }else if(touch){
      const target=position(limb(s,'lowerarm')).lerp(position(limb(s,body==='upperarm'?'upperarm':'hand')),.55)
      cues.pointer(pixel(target),'손이 닿는 곳',top+3,top+height-25,cues.amber)
    }else{
      const moving=body==='outward'?[-1,1]:[s]
      for(const sign of moving){
        const pivot=pixel(position(limb(sign,body==='outward'?'lowerarm':'upperarm')))
        const hand=pixel(position(limb(sign,'hand')))
        cues.line(pivot,hand,cues.light,true,1.5)
        cues.dot(pivot,cues.light,4)
        cues.dot(hand)
      }
    }
  }
}

function createArmAnatomy(renderer,parts){
  const T=THREE,V=T.Vector3
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,5)
  const bone=studioMaterial('bone',{color:0xc0d0d6})
  const focus=studioMaterial('muscle',{overlay:'focus',color:0xff7837})
  const related=studioMaterial('muscle',{overlay:'related',color:0x22dec8})
  const context=studioMaterial('muscle',{color:0x6f919f,opacity:.29})
  const bounds={}
  for(const {part:{group},geometry} of parts){
    if(group!=='bone'){
      muscleFibers(geometry)
      const box=bounds[group]??=geometry.boundingBox.clone()
      box.union(geometry.boundingBox)
    }
    const obj=new T.Mesh(geometry,bone)
    obj.name=group
    scene.add(obj)
  }
  let previous
  return function renderMap({anatomy,side},width,height){
    const [id,peer]=anatomy,sign=side==='오른쪽'?-1:1
    const key=[id,peer,side,width,height].join('/')
    if(key!==previous){
      previous=key
      scene.scale.x=sign
      for(const part of scene.children){
        if(part.name!=='bone')part.material=part.name===id?focus:part.name===peer?related:context
      }
      const box=bounds[id].clone()
      if(peer)box.union(bounds[peer])
      const center=box.getCenter(new V()),size=box.getSize(new V())
      center.x*=sign
      const yaw=sign*muscles[id].yaw
      const span=Math.max(.258,size.y*1.56,Math.hypot(size.x,size.z)*1.45*height/width)
      camera.position.copy(center).add(new V(Math.sin(yaw),.08,Math.cos(yaw)))
      camera.lookAt(center)
      camera.left=-span*width/height/2;camera.right=-camera.left
      camera.top=span/2;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
    }
    renderer.render(scene,camera)
  }
}
