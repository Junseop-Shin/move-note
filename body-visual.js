'use strict'
function createBodyVisual(renderer,scene,surface,stage,canvas,overlay=document.getElementById('motion-lines')){
  const V=THREE.Vector3,detail=document.getElementById('muscle-detail')
  const cues=createWristCues(overlay)
  const frames={
    steps:[0,.547,.105,1.67,1.16,1.18,.14],
    face:[0,1.531,.067,.38,.41,1.01,.03],chestView:[0,.833,.035,.83,.84,.28,.16],
    hold:[.068,1.10,.277,.49,.65,.63,.64],inside:[.19,.094,.492,.27,.4,-1.35,.12],
    behind:[0,1.16,-.08,1.05,1.26,2.96,.21],lever:[.25,1.1,.254,.65,.74,.46,.49],
    crossLeg:[0,.32,.04,1.38,1.82,.67,.82],squat:[0,.86,.05,2.02,1.5,.96,.12],
    hinge:[0,.86,.08,2.04,1.45,1.46,.07],hipTurn:[0,.505,.26,1.25,1.24,.08,.27],
    neck:[0,1.46,0,.67,.78,.26,.21],profile:[0,1.46,0,.65,.61,1.41,.08],
    arm:[.1,1.23,.21,1.34,1.16,1.12,.15],front:[0,1.22,.16,1.29,1.94,.3,.26],
    rotate:[.08,1.01,.20,1.05,1.26,.31,.85],scap:[0,1.22,.21,1.16,1.06,2.4,.68],
    back:[0,1.24,.23,1.23,1.03,1.97,.42],forearm:[.28,1.1,.335,.49,.53,.52,.84],
    palm:[.27,1.104,.335,.355,.38,.12,1.42],thumb:[.27,1.104,.335,.335,.38,.27,1.42],
    trunk:[0,.91,.12,1.42,1.24,.27,.26],floor:[0,.33,-.1,1.35,2.04,1.36,.27],
    seated:[.07,.53,.32,1.31,1.27,1.1,.21],standing:[0,.84,.09,2.09,1.47,.49,.13],
    prone:[0,.27,.06,1.06,2.14,1.29,.31],side:[0,.31,0,1.16,2.23,.04,.26],
    stride:[0,.86,.105,1.969,1.55,1.41,.09],heel:[.04,.26,.05,.79,.72,1.88,.22],
    ankle:[.12,.23,.47,.77,.81,.83,.44],sole:[.14,.22,.61,.66,.65,.29,.19],
    toes:[.13,.115,.49,.44,.51,1.19,.34]
  }
  const chains={lateral:'upperarm lowerarm hand',abduct:'upperarm lowerarm hand',grip:'hand index_01 index_03',
    sit:'pelvis spine_03 neck_01',slide:'thigh calf foot',heel:'calf foot ball',sway:'thigh calf foot',fallout:'thigh calf foot'}
  let state
  function reset(){
    state=null
    overlay.hidden=true
    if(stage){
      detail.hidden=true
      stage.classList.remove('body-guided')
    }
  }
  function positions({rig,mesh},chain=state.chain){
    const {side:s}=state
    const limb=(key,side=s)=>rig[key+(side<0?'_r':'_l')]
    return chain.map(name=>{
      const w=mesh.userData.phase||0
      if(name==='otherHand')return limb('middle_01',-s).getWorldPosition(new V())
      if(name==='chin')return rig.head.localToWorld(new V(0,-.068-.014*w,.087-.011*w))
      if(name==='arch')return limb('foot').localToWorld(new V(-s*.026,-.055+.011*w,.059))
      if(name==='ribL'||name==='ribR')return rig.spine_02.localToWorld(new V(name==='ribL'?.14:-.14,.15,.042))
      if(name==='otherHip')return limb('thigh',-s).getWorldPosition(new V())
      if(name==='leverTip'){
        const axis=new V(s*.033,-.063,-.053).normalize().applyQuaternion(limb('hand').getWorldQuaternion(new THREE.Quaternion()))
        return limb('middle_01').getWorldPosition(new V()).addScaledVector(axis,.139)
      }
      if(name==='otherFoot')return limb('foot',-s).getWorldPosition(new V())
      if(name==='heelPoint')return limb('foot').localToWorld(new V(0,-.051,-.024))
      if(name==='nose')return rig.head.localToWorld(new V(0,.025,.11))
      if(name==='otherArm')return limb('upperarm',-s).getWorldPosition(new V())
      if(name==='toeTip')return limb('ball').localToWorld(new V(0,0,.067))
      if(name==='innerFoot'||name==='outerFoot')return limb('ball').localToWorld(new V(s*(name==='innerFoot'?-.05:.05),0,.03))
      return (rig[name]||limb(name)).getWorldPosition(new V())
    })
  }
  function start(motion,clip,mark,key,index,progress){
    const cached=state?.clip===clip&&state.mark===mark?state.path:null
    reset()
    if(!clip){
      if(!key)return
      const {labels}=surface.section(key,mark,index)
      document.getElementById('hint').textContent='주황 · '+muscles[key].label+' '+(labels[index]||'전체')+'  /  드래그로 회전'
      return labels
    }
    const def=visualPoses[clip.slice(5)]
    const chain=def?.[2]||chains[clip]||Object.values(bodyScenes).find(row=>row[0]===clip)?.[2]
    if(!chain||!motion)return
    state={key,mark,index,frame:def?.[1],clip,chain:chain.split(' '),side:mark.side==='오른쪽'?-1:1}
    if(cached)state.path=cached
    else{
      state.path=[]
      for(let i=0;i<=12;i++){
        motion.pose(clip,mark,i/12)
        state.path.push(positions(motion))
      }
      motion.pose(clip,mark,progress)
    }
    state.start=state.path[0]
    overlay.hidden=false
    stage?.classList.add('body-guided')
  }
  function camera(goal,clip,s,ratio){
    if(!clip.startsWith('body_'))return false
    const id=clip.slice(5),type=visualPoses[id][1]
    const [x,y,z,h,w,yaw,pitch]=frames[type]
    goal.pitch=pitch
    goal.center.set(x*s,y,z)
    goal.span=Math.max(h,w*ratio)
    if(id==='abduct'||id==='hamStretch'){
      goal.center.y+=id==='hamStretch'?.08:.03
      goal.span=Math.max(goal.span,ratio*2.62)
    }
    if(id==='tricepsStretch'){goal.center.y=1.54;goal.span=Math.max(1.23,ratio*.97)}
    if(type==='side'&&id!=='sidePlank')goal.center.x=-s*(id==='adduct'?-.07:.07)
    goal.yaw=s*(id==='sitStand'?1.19:id==='squeeze'?.24:yaw)
    if(id==='sitStand'){goal.center.z=.145;goal.span=Math.max(goal.span,ratio*1.77)}
    if(['wristCurl','reverseCurl'].includes(id)){goal.pitch=.44;goal.yaw=s*.93;goal.center.z=.277}
    if(id==='squeeze')goal.pitch=.52
    if(id==='birdDog'){goal.span=Math.max(1.50,ratio*2.42);goal.center.z=.068}
    if(id==='thumbOppose'){goal.yaw=-s*1.35;goal.pitch=.38;goal.center.z=.42;goal.span=Math.max(.35,ratio*.43)}
    if(id==='grasp'||id==='fingerGlide'){goal.yaw=s*1.27;goal.pitch=.73;goal.span=Math.max(.47,ratio*.55)}
    if(id==='neckIso'){goal.center.y=1.072;goal.yaw=s*.52;goal.span=Math.max(.75,ratio*.84)}
    if(id==='passiveOut'){goal.pitch=.27;goal.center.y=1.2;goal.yaw=s*.38}
    if(id==='forwardHead'){goal.center.y=1.067;goal.center.z=.082;goal.span=Math.max(.75,ratio*.81)}
    if(id==='pushOff'){goal.center.z=.205;goal.span=Math.max(.85,ratio*1.05)}
    if(id==='stepDown'){goal.center.y=.745;goal.span=Math.max(2.16,ratio*1.74)}
    if(id==='tricepsStretch')goal.yaw=s*1.17
    return true
  }
  const controls=full=>full<480?54:79
  const band=full=>Math.round(full*.245)
  function height(full){
    return !state?full:Math.max(124,full-controls(full)-(state.key?band(full):0))
  }
  function inset(width,full){
    const {key,mark,index,side:s}=state
    const scale=renderer.getPixelRatio(),h=band(full),w=Math.floor(width*.55)
    const size=[width,full,scale].join('/')
    if(size===state.cache)return
    const visible=scene.children.filter(node=>node.visible&&!node.isLight)
    for(const node of visible)node.visible=false
    surface.reveal(key,mark)
    surface.show(true)
    const {labels}=surface.section(key,mark,index)
    const {center,span}=surface.frame(key,mark)
    const yaw=mark.side==='가운데'?(Math.abs(muscles[key].yaw)>1.6?Math.PI:0):muscles[key].yaw*s
    const pitch=mark.key==='foot'?-1: key==='supraspinatus'?.56:.12
    const top=span*.46*Math.max(1,h/w),right=top*w/h
    const camera=new THREE.OrthographicCamera(-right,right,top,-top,.1,20)
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5).add(new V(...center))
    camera.lookAt(...center)
    renderer.setViewport(0,0,w,h)
    renderer.render(scene,camera)
    detail.hidden=false
    detail.style.height=h+'px'
    detail.style.bottom=controls(full)+'px'
    detail.width=Math.round(width*scale)
    detail.height=Math.round(h*scale)
    const pen=detail.getContext('2d')
    pen.scale(scale,scale)
    pen.drawImage(canvas,0,canvas.height-h*scale,w*scale,h*scale,width-w,0,w,h)
    pen.textBaseline='middle'
    for(const [i,text] of ['근육 위치  /  '+(labels[index]||'전체'),muscles[key].label].entries()){
      pen.fillStyle=i?'#ffba7f':'#b6d5df'
      pen.font=(i?'bold ':'')+(width<460?12+i:14+2*i)+'px sans-serif'
      const compact=stage?.dataset.page==='guided'&&h<130
      if(!compact||i)pen.fillText(text,16,compact?(h-35)*.54:h*.5+(i?11:-11),width-w-21)
    }
    surface.reveal('',mark)
    surface.show(false)
    for(const node of visible)node.visible=true
    state.cache=size
  }
  // Track the same three surface vertices as the hand turns. Do not infer
  // rotation from a screen-space line between the elbow and wrist.
  function forearmGuide({mesh,rig},camera,project){
    const pos=mesh.geometry.attributes.position
    const point=i=>mesh.applyBoneTransform(i,new V().fromBufferAttribute(pos,i)).applyMatrix4(mesh.matrixWorld)
    if(!state.traces){
      const s=state.side<0?'_r':'_l',arm=rig['lowerarm'+s],hand=rig['hand'+s]
      const from=bone=>new V().setFromMatrixPosition(mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bone)].clone().invert())
      const elbow=from(arm),axis=from(hand).sub(elbow),len=axis.length()
      axis.normalize()
      const end=hand.getWorldPosition(new V()),base=arm.getWorldPosition(new V())
      const face=camera.getWorldDirection(new V()).negate()
      const targets=[.2,.5,.8].map(t=>({t,score:-Infinity}))
      const p=new V()
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).sub(elbow)
        const t=p.dot(axis)/len
        if(t<.12||t>.88||p.addScaledVector(axis,-t*len).length()>.068)continue
        for(const target of targets){
          if(Math.abs(t-target.t)>.07)continue
          const radial=point(i).sub(base.clone().lerp(end,t)).normalize()
          const score=radial.dot(face)-Math.abs(t-target.t)*1.4
          if(score>target.score){target.score=score;target.id=i}
        }
      }
      state.traces=targets.map(target=>target.id).filter(Number.isInteger)
    }
    const marks=state.traces.map(i=>project(point(i)))
    for(let i=1;i<marks.length;i++)cues.line(marks[i-1],marks[i],cues.mint,false,2.5)
    for(const p of marks)cues.dot(p,cues.amber,4)
  }
  function draw(motion,camera,width,full,h,paired=false){
    if(!state){renderer.render(scene,camera);return}
    if(state.key)inset(width,full)
    renderer.setViewport(0,full-h,width,h)
    renderer.render(scene,camera)
    renderer.setViewport(0,0,width,full)
    cues.reset(width,full)
    const project=cues.project(camera,0,0,width,h)
    const corrected=stage?.dataset.correct
    if(corrected&&state.clip==='body_'+corrected){
      const tip=coachGuide.feedback[corrected]
      const anchor={abduct:'thigh',bridge:'heelPoint',toeUp:'heelPoint'}[corrected]||bodyGuide.library[corrected].anchor
      const peer={neckTurn:'otherArm',neckTilt:'otherArm',abduct:'otherHip',elbowROM:'lowerarm',triceps:'upperarm',fingerSpread:'pinky_01'}[corrected]
      const [point,end]=positions(motion,peer?[anchor,peer]:[anchor]).map(project)
      if(end)cues.line(point,end,cues.amber,true,2)
      cues.dot(point,cues.amber,7)
      cues.pointer(point,tip.anchor,full<480?32:49,h-3,cues.amber)
      return
    }
    const current=positions(motion).map(project),origin=state.start.map(project)
    if(paired){
      const [first,second,third]=current
      if(state.frame==='hinge'){
        const ankle=project(positions(motion,['foot'])[0])
        const base=[ankle[0],third[1]]
        cues.line([ankle[0],second[1]],ankle,cues.light,true,2)
        cues.line(first,second,cues.light,false,2)
        cues.line(second,third,cues.mint,false,3)
        cues.line(third,ankle,cues.mint,false,3)
        cues.line(base,third,cues.amber,false,4)
        cues.dot(second,cues.light,4)
        cues.dot(third,cues.amber,8)
        cues.dot(ankle,cues.light,5)
      }else{
        cues.line(second,origin[2],cues.light,true,2)
        cues.line(second,third,cues.mint,false,3)
        cues.arrow(origin[2],third,cues.amber)
        cues.dot(second,cues.light,6)
        cues.dot(third,cues.amber,7)
      }
      return
    }
    const delta=current.map(([x,y],i)=>Math.hypot(x-origin[i][0],y-origin[i][1]))
    const end=delta.indexOf(Math.max(...delta))
    const trail=state.path.map(row=>row.map(project))
    let reach=0,joint=0,peak=0
    for(const [t,row] of trail.entries())row.forEach(([x,y],i)=>{
      const d=Math.hypot(x-origin[i][0],y-origin[i][1])
      if(d>reach){reach=d;joint=i;peak=t}
    })
    if(reach>32&&!['body_neckIso','body_wristHold','body_brace'].includes(state.clip)){
      const t=Number(document.getElementById('time').value)/1000
      if(['body_neckTurn','body_neckTilt','body_trunkTurn','body_trunkFollow','body_sideBend','body_rotateLoad','turn','twist'].includes(state.clip)){
        peak=t>.5?9:3
        const start=t>.5?6:0
        cues.trail(trail.slice(start,peak+1).map(row=>row[joint]))
      }else cues.trail(trail.slice(0,peak+1).map(row=>row[joint]))
    }
    if(['body_squeeze','body_groinStretch','body_adduct','body_hipMarch','body_trunkTurn','body_trunkFollow'].includes(state.clip)||state.mark.zone==='crease'){
      const hip=s=>project(motion.rig['thigh_'+s].getWorldPosition(new V()))
      const a=hip('l'),b=hip('r')
      cues.line(a,b,cues.light,true,2)
      cues.label('골반 기준선',(a[0]+b[0])/2,Math.min(a[1],b[1])-24,cues.light)
      if(state.mark.zone==='crease')cues.dot(state.side<0?b:a,'#ff715b',10)
    }
    if(['body_neckTilt','body_neckTurn','body_neckBack'].includes(state.clip)){
      const [a,b]=positions(motion,['upperarm','otherArm']).map(project)
      cues.line(a,b,cues.light,true,1.5)
    }
    if(['body_row','body_armRaise','body_wallSlide','body_cross','body_tricepsStretch','body_wallPress','body_curl','body_triceps'].includes(state.clip)){
      const [a,b]=positions(motion,['pelvis','neck_01']).map(project)
      cues.line(a,b,cues.light,true,1.5)
    }
    if(['body_clam','body_reverseClam','body_abduct','body_legRaise','body_hamStretch','body_quadStretch','body_hipExtend'].includes(state.clip)){
      const [a,b]=positions(motion,['otherHip','thigh']).map(project)
      cues.line(a,b,cues.light,true,1.5)
      cues.dot(a,cues.light,3)
    }
    if(state.frame==='hinge'){
      const [neck,hip,knee]=current
      const ankle=positions(motion,['foot']).map(project)[0]
      cues.line(knee,ankle)
      cues.line(origin[1],hip,cues.amber,true,2)
      const back=hip[0]<neck[0]?-1:1
      const dx=back*Math.min(96,width*.173)
      cues.label('엉덩이 뒤로',Math.min(width-93,hip[0]+dx),hip[1]+15,cues.light)
      cues.line([hip[0],neck[1]],hip,cues.light,true,1.5)
      cues.dot(ankle,cues.mint,3)
    }
    if(state.clip==='body_hipOpen'||state.clip==='body_stance'||state.clip==='body_stepDown'){
      const other=project(positions(motion,['otherFoot'])[0])
      cues.dot(other,cues.light,5)
      cues.label(state.clip==='body_stepDown'?'아래 칸으로':state.clip==='body_stance'?'반대쪽 발':'반대쪽 발 고정',Math.min(width-66,other[0]),Math.min(h-14,other[1]+27),cues.light)
    }else if(state.frame==='hipTurn'){
      const knee=current[1],foot=current[2]
      cues.line(knee,origin[2],cues.light,true,2)
      cues.label(state.clip==='body_hipIn'?'발은 바깥으로':'발은 안쪽으로',foot[0],Math.min(h-14,foot[1]+30),cues.light)
    }
    if(state.clip==='body_freeReach'||state.clip==='body_sideStep'||state.clip==='body_pushOff'){
      const label={body_freeReach:'등 뒤로 가는 손',body_sideStep:'옆으로 디딘 발',body_pushOff:'앞발이 닿는 곳'}
      const [x,y]=current[2]
      if(state.clip==='body_pushOff'){
        const floor=project(new V(0,0,.14))
        cues.line([x-58,floor[1]],[x+54,floor[1]],cues.light,true)
      }
      cues.label(label[state.clip],Math.min(width-90,x),Math.min(h-14,y+32),cues.light)
    }
    if(state.clip==='body_neckIso'){
      const [x,y]=current[0],s=Math.sign(x-current[1][0])||1
      const length=21+12*(.5-.5*Math.cos(2*Math.PI*Number(document.getElementById('time').value)/1000))
      cues.arrow([x+s*(length+7),y],[x+s*5,y],cues.amber)
      cues.arrow([x-s*(length+7),y],[x-s*5,y],cues.amber)
      cues.label('고개 고정 · 힘의 방향',width/2,h*.17,cues.light)
    }
    if(['body_passiveIn','body_passiveOut'].includes(state.clip)){
      const p=project(motion.rig['hand_'+(state.side<0?'l':'r')].getWorldPosition(new V()))
      cues.dot(p,cues.light,5)
      cues.label('돕는 손',p[0],p[1]+27,cues.light)
    }
    if(state.clip==='body_palmUp'||state.clip==='body_palmDown')forearmGuide(motion,camera,project)
    if(state.clip==='body_rotateLoad')cues.label('아래팔 받침',current[0][0],current[0][1]+45,cues.light)
    if(state.frame==='stride'){
      const foot=current[2]
      cues.line([foot[0]-23,foot[1]+h*.037],[foot[0]+23,foot[1]+h*.037],cues.light,true)
      cues.label(state.clip==='body_calfBent'?'뒷무릎 굽힘':'뒷무릎 폄',current[1][0]+(state.side<0?-1:1)*65,current[1][1],cues.light)
    }
    if(delta[end]>1){
      for(let i=1;i<3;i++)cues.line(origin[i-1],origin[i],cues.light,true,1)
      cues.arrow(origin[end],current[end],cues.amber)
    }
    for(let i=1;i<3;i++)cues.line(current[i-1],current[i])
    current.forEach((p,i)=>cues.dot(p,i===end?cues.amber:cues.mint,i===1?5:3))
    const id=state.clip.slice(5),move=bodyGuide.library[id]
    if(move&&!['neckIso','passiveIn','passiveOut','rotateLoad','calfBent','calfStraight','pelvic'].includes(id)){
      const point=project(positions(motion,[move.anchor])[0])
      const caption=state.traces?.length===3?'아래팔 회전 · '+move.caption:move.caption
      cues.pointer(point,caption,full<480?32:49,paired?h-3:h-46,cues.light,[origin,current])
      if(id==='wristHold'||id==='brace'){
        const [x,y]=id==='wristHold'?current[2]:point
        const d=16+13*motion.mesh.userData.phase
        cues.arrow([x,y-d-6],[x,y-6],cues.amber)
        cues.arrow([x,y+d+6],[x,y+6],cues.amber)
      }
    }
    if(state.clip==='body_pelvic'){
      const [x,y]=current[1]
      const center=[x,Math.max(66,y-h*.27)]
      cues.line([x,y-8],center,cues.light,true,1)
      cues.label('골반의 작은 기울임',...center,cues.amber)
    }
    if(!paired&&state.clip.startsWith('body_')){
      // Tells the viewer which half of the repetition is playing.
      const w=motion.mesh.userData.phase||0,held=['neckIso','wristHold','brace','squeeze'].includes(state.clip.slice(5))
      if(Math.abs(w-(state.phase??w))>.0015)state.rising=w>state.phase
      if(w>.6)state.peaked=true
      if(w<.02&&state.peaked){state.peaked=false;state.reps=(state.reps||0)+1}
      state.phase=w
      const step=w>.985?'끝 자세':w<.015?'처음 자세':state.rising===false?(held?'힘 푸는 중':'돌아오는 중'):(held?'힘 주는 중':'움직이는 중')
      const text=((state.reps||0)<5?(state.reps||0)+1+'번째 · ':'')+step
      const y=h-32,length=width<500?96:118
      cues.label(text,14+length/2,y,cues.light)
      cues.line([14,y+19],[14+length,y+19],'#f3fcff40',false,3)
      if(w>.02)cues.line([14,y+19],[14+length*w,y+19],state.rising===false?cues.amber:cues.mint,false,3)
    }
  }
  const depth=()=>['palm','thumb','forearm'].includes(state?.frame)?5.31:30
  return {reset,draw,start,camera,height,depth}
}
