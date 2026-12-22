'use strict'
function createBodyVisual(renderer,scene,surface,stage,canvas){
  const V=THREE.Vector3,overlay=document.getElementById('motion-lines'),detail=document.getElementById('muscle-detail')
  const cues=createWristCues(overlay)
  const frames={
    face:[0,1.531,.067,.38,.41,1.01,.03],chestView:[0,.833,.035,.83,.84,.28,.16],
    hold:[.068,1.10,.277,.49,.65,.63,.64],inside:[.19,.094,.492,.27,.4,-1.35,.12],
    behind:[0,1.16,-.08,1.05,1.26,2.96,.21],lever:[.25,1.1,.254,.65,.74,.46,.49],
    crossLeg:[0,.32,.04,1.38,1.82,.67,.82],squat:[0,.86,.05,2.02,1.5,.96,.12],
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
    detail.hidden=overlay.hidden=true
    stage.classList.remove('body-guided')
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
    const def=bodyScenes[clip.slice(5)]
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
    stage.classList.add('body-guided')
  }
  function camera(goal,clip,s,ratio){
    if(!clip.startsWith('body_'))return false
    const id=clip.slice(5),type=bodyScenes[id][1]
    const [x,y,z,h,w,yaw,pitch]=frames[type]
    goal.pitch=pitch
    goal.center.set(x*s,y,z)
    goal.span=Math.max(h,w*ratio)
    if(id==='tricepsStretch'){goal.center.y=1.54;goal.span=Math.max(1.23,ratio*.97)}
    if(type==='side'&&id!=='sidePlank')goal.center.x=-s*(id==='adduct'?-.07:.07)
    goal.yaw=s*(id==='sitStand'?1.19:id==='squeeze'?.24:yaw)
    if(['wristCurl','reverseCurl'].includes(id)){goal.pitch=.44;goal.yaw=s*.93;goal.center.z=.277}
    if(id==='squeeze')goal.pitch=.52
    if(id==='neckIso'){goal.center.y=1.072;goal.yaw=s*.52;goal.span=Math.max(.75,ratio*.84)}
    if(id==='passiveOut'){goal.pitch=.27;goal.center.y=1.2;goal.yaw=s*.38}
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
      pen.fillText(text,16,h*.5+(i?11:-11),width-w-21)
    }
    surface.reveal('',mark)
    surface.show(false)
    for(const node of visible)node.visible=true
    state.cache=size
  }
  function draw(motion,camera,width,full,h){
    if(!state){renderer.render(scene,camera);return}
    if(state.key)inset(width,full)
    renderer.setViewport(0,full-h,width,h)
    renderer.render(scene,camera)
    renderer.setViewport(0,0,width,full)
    cues.reset(width,full)
    const project=cues.project(camera,0,0,width,h)
    const current=positions(motion).map(project),origin=state.start.map(project)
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
      if(['body_neckTurn','body_neckTilt','body_trunkTurn','body_sideBend','body_rotateLoad','turn','twist'].includes(state.clip)){
        peak=t>.5?9:3
        const start=t>.5?6:0
        cues.trail(trail.slice(start,peak+1).map(row=>row[joint]))
      }else cues.trail(trail.slice(0,peak+1).map(row=>row[joint]))
    }
    if(['body_squeeze','body_groinStretch','body_adduct','body_hipMarch'].includes(state.clip)||state.mark.zone==='crease'){
      const hip=s=>project(motion.rig['thigh_'+s].getWorldPosition(new V()))
      const a=hip('l'),b=hip('r')
      cues.line(a,b,cues.light,true,2)
      cues.label('골반 기준선',(a[0]+b[0])/2,Math.min(a[1],b[1])-24,cues.light)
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
      cues.pointer(point,move.caption,full<480?32:49,h-3,cues.light)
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
  }
  const depth=()=>['palm','thumb','forearm'].includes(state?.frame)?5.31:30
  return {reset,draw,start,camera,height,depth}
}
