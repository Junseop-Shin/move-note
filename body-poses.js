'use strict'
// Base pose, camera, bone chain and preview caption.
const bodyPoses={
  neckIso:['sit','neck','hand head nose','머리 고정과 회전 힘의 방향'],
  passiveIn:['curl','behind','upperarm lowerarm hand','등 뒤 막대로 어깨 안쪽 돌림'],
  passiveOut:['curl','rotate','upperarm lowerarm hand','막대로 돕는 어깨 바깥 돌림'],
  rotateLoad:['roll','lever','lowerarm hand leverTip','아래팔 지지와 회전 저항'],
  outerHip:['curl','standing','otherHip thigh calf','다리 교차와 골반 옆 이동'],
  neckTurn:['turn','neck','neck_01 head nose','고개 좌우 돌리기'],
  neckTilt:['stretch','neck','upperarm neck_01 head','목 옆 기울이기'],
  neckBack:['turn','profile','neck_01 head nose','턱 뒤로 당기기'],
  armRaise:['raise','arm','upperarm lowerarm hand','팔 앞으로 올리기'],
  wallSlide:['raise','arm','upperarm lowerarm hand','양팔 올리기 · 벽면 기준'],
  wallPress:['reach','arm','upperarm lowerarm hand','벽을 미는 팔의 각도'],
  cross:['across','front','upperarm lowerarm hand','가슴 앞 가로지르기'],
  row:['curl','arm','upperarm lowerarm hand','팔꿈치 뒤로 당기기'],
  internal:['outward','rotate','upperarm lowerarm hand','어깨 안쪽 돌리기'],
  external:['outward','rotate','upperarm lowerarm hand','어깨 바깥 돌리기'],
  scap:['reach','scap','spine_03 upperarm otherArm','양 어깨 앞으로 내밀기'],
  pecStretch:['open','front','upperarm lowerarm hand','가슴 앞 펴기'],
  reach:['reach','back','upperarm lowerarm hand','등 위쪽 늘리기'],
  elbowROM:['curl','arm','upperarm lowerarm hand','팔꿈치 굽혔다 펴기'],
  curl:['curl','arm','upperarm lowerarm hand','팔꿈치 굽히기'],
  tricepsStretch:['curl','front','upperarm lowerarm hand','위팔을 들고 팔꿈치 굽히기'],
  triceps:['curl','arm','upperarm lowerarm hand','팔꿈치 펴기'],
  palmUp:['roll','forearm','hand index_01 pinky_01','손바닥 위로 돌리기'],
  palmDown:['roll','forearm','hand index_01 pinky_01','손바닥 아래로 돌리기'],
  wristExtend:['wrist','forearm','lowerarm hand middle_01','손등 쪽으로 젖히기'],
  wristSide:['spread','palm','lowerarm hand middle_01','손목 좌우 기울이기'],
  wristFlex:['wrist','forearm','lowerarm hand middle_01','손바닥 쪽으로 굽히기'],
  wristCurl:['roll','forearm','lowerarm hand middle_01','손목 굽힘 방향'],
  reverseCurl:['roll','forearm','lowerarm hand middle_01','손목 폄 방향'],
  fingerGlide:['spread','palm','hand middle_01 middle_03','손가락 마디 굽히기'],
  grasp:['spread','palm','hand index_01 index_03','손가락 오므리기'],
  fingerSpread:['spread','palm','index_02 hand pinky_02','손가락 벌리기'],
  thumbAway:['spread','thumb','hand thumb_01 thumb_03','엄지 벌리기'],
  thumbOppose:['spread','thumb','index_03 thumb_03 thumb_01','엄지와 검지 가까이'],
  trunkTurn:['twist','trunk','upperarm spine_03 otherArm','앉아서 몸통 돌리기'],
  sideBend:['lean','trunk','pelvis spine_03 neck_01','앉아서 옆으로 기울이기'],
  pelvic:['pelvic','floor','calf pelvis spine_03','누워서 골반 기울이기'],
  kneeHug:['hug','floor','pelvis thigh calf','두 무릎 안기'],
  hipMarch:['march','seated','pelvis calf foot','앉아서 무릎 들기'],
  legRaise:['bridge','floor','thigh calf foot','무릎을 펴고 다리 들기'],
  groinStretch:['curl','standing','thigh calf foot','다리를 벌리고 옆으로 이동'],
  bridge:['bridge','floor','neck_01 thigh calf','두 발로 골반 들기'],
  hipExtend:['curl','prone','thigh calf foot','엎드려 허벅지 들기'],
  abduct:['curl','side','thigh calf foot','옆으로 누워 다리 벌리기'],
  adduct:['curl','side','thigh calf foot','옆으로 누워 아래 다리 들기'],
  clam:['curl','side','thigh calf foot','발을 모으고 무릎 열기'],
  reverseClam:['curl','side','thigh calf foot','무릎을 모으고 발 열기'],
  quadStretch:['curl','prone','thigh calf foot','엎드려 무릎 굽히기'],
  squat:['curl','squat','thigh calf foot','두 발로 무릎 굽히기'],
  squeeze:['march','seated','thigh calf foot','두 무릎 사이 간격 줄이기'],
  piriformis:['bridge','crossLeg','thigh calf foot','누워서 한쪽 발목 올리기'],
  birdDog:['curl','floor','hand spine_03 otherFoot','네발 자세에서 팔다리 뻗기'],
  kneeExtend:['leg','seated','thigh calf foot','앉아서 무릎 펴기'],
  sitStand:['rise','standing','thigh calf foot','의자에서 일어서기'],
  hamStretch:['bridge','floor','thigh calf foot','누워서 무릎 펴기'],
  hamCurl:['curl','standing','thigh calf foot','서서 무릎 굽히기'],
  calfStraight:['curl','stride','thigh calf foot','뒷무릎 펴고 종아리 늘리기'],
  calfBent:['curl','stride','thigh calf foot','뒷무릎 굽혀 종아리 늘리기'],
  heelRaise:['curl','heel','calf foot ball','뒤꿈치 들기'],
  ankleRange:['circle','ankle','calf foot ball','발목 원 그리기'],
  toeUp:['toe','ankle','calf foot ball','발등 들어 올리기'],
  invert:['circle','sole','foot ball innerFoot','발 안쪽 들기'],
  evert:['circle','sole','foot ball outerFoot','발 바깥쪽 들기'],
  toeMove:['toe','toes','foot ball toeTip','발가락 펴기'],
  toeStretch:['toe','toes','foot ball toeTip','발가락 뿌리 젖히기'],
  towel:['toe','toes','foot ball toeTip','발가락 말기 방향']
}
const studyPoses={
  jawOpen:['turn','face','nose head chin','턱끝 여닫기'],
  breath:['sit','chestView','ribL spine_03 ribR','호흡과 가슴 폭의 변화'],
  brace:['bridge','floor','thigh pelvis spine_02','누워서 몸통 위치 유지'],
  crunch:['bridge','floor','pelvis spine_03 neck_01','누워서 어깨 살짝 들기'],
  wristHold:['spread','hold','lowerarm hand middle_01','반대 손을 대고 손목 고정'],
  sidePlank:['curl','side','lowerarm thigh calf','무릎을 댄 옆 플랭크'],
  arch:['toe','inside','foot arch ball','발 안쪽 아치 들기']
}
const bodyScenes={...bodyPoses,...studyPoses}
const taskPoses={
  trunkFollow:['twist','trunk','upperarm spine_03 otherArm','몸통과 골반이 함께 돌 때','어깨선과 골반선이 같은 방향으로 이동해요.'],
  freeReach:['open','behind','upperarm lowerarm hand','맨손으로 등 뒤에 손 보내기','팔꿈치가 뒤로 가고 손이 허리 뒤에 가까워져요.','https://pubmed.ncbi.nlm.nih.gov/17113324/'],
  stepDown:['open','steps','thigh calf foot','한 단 내려갈 때 · 위쪽 다리','위쪽 다리가 몸을 지탱하는 동안 반대 발이 아래 칸에 닿아요.','https://pmc.ncbi.nlm.nih.gov/articles/PMC7494088/'],
  pushOff:['open','heel','calf foot ball','걸음 끝 · 뒤에 남은 발','뒤꿈치가 먼저 뜨고 앞발이 바닥에 닿아 있는 짧은 구간이에요.','https://pmc.ncbi.nlm.nih.gov/articles/PMC7494088/'],
  hipOpen:['march','hipTurn','thigh calf foot','앉아서 무릎을 옆으로 열 때','발이 함께 움직이며 무릎 사이가 벌어져요. 무릎을 제자리에 둔 회전과 구분해요.'],
  stance:['open','squat','thigh calf foot','한쪽 다리로 받칠 때','몸이 옆으로 이동하면서 반대 발이 조금 떠요. 계단 높이는 반영하지 않은 예시예요.'],
  sideStep:['open','squat','thigh calf foot','한 발을 옆으로 디딜 때','발을 옆으로 옮기는 순간과 옮긴 발로 체중이 이동하는 순간을 나눠 봐요.'],
  forwardHead:['sit','profile','upperarm neck_01 nose','화면을 보며 고개가 앞으로 나올 때','어깨와 귀 사이의 가로 거리를 보세요. 얼마나 오래 앉았는지는 그림으로 알 수 없어요.']
}
const visualPoses={
  ...bodyScenes,
  ...taskPoses,
  hinge:['open','hinge','neck_01 thigh calf','힙힌지 · 무릎 살짝 굽힘'],
  hingeSoft:['open','hinge','neck_01 thigh calf','힙힌지 · 무릎 조금 더 굽힘'],
  hipIn:['march','hipTurn','thigh calf foot','앉아서 고관절 안쪽 돌림'],
  hipOut:['march','hipTurn','thigh calf foot','앉아서 고관절 바깥 돌림']
}
for(const [id,[base,,,label,description,url]] of Object.entries(taskPoses)){
  clips['body_'+id]={label,description,guide:clips[base].guide,url,
    scope:'일상 동작의 한 구간을 단순화한 예시예요. 실제 관절 각도나 힘을 측정하지 않아요.'}
}
for(const id of ['hinge','hingeSoft','hipIn','hipOut']){
  const [base,,,label]=visualPoses[id]
  const hinge=base==='open'
  clips['body_'+id]={label,guide:clips[base].guide,
    description:hinge?'발이 머무는 동안 엉덩이가 뒤로 가고 상체와 골반이 함께 기울어요.':'무릎이 제자리에 있을 때 허벅지가 돌아 발이 '+(id==='hipIn'?'몸 바깥':'몸 안')+'으로 움직여요.',
    url:hinge?'https://www.acefitness.org/resources/everyone/exercise-library/33/hip-hinge/':'https://health.clevelandclinic.org/90-90-stretch',
    scope:hinge?'무게와 막대 없이 방향을 비교한 예예요. 깊이와 무릎 각도는 예시입니다.':'회전 방향만 참고했어요. 앉은 자세로 바꾼 관찰용 예시예요. 90/90 스트레칭을 따라 하지 마세요.'}
}
for(const [id,[base,,,label]] of Object.entries(bodyScenes)){
  const move=bodyGuide.library[id]
  clips['body_'+id]={label,description:move.watch,url:bodyGuide.refs[move.ref],guide:clips[base].guide,
    scope:'관절 방향을 설명하는 단순화한 3D 예시예요. 자료의 자세·기구·지지 방법과 차이가 있어요.'}
}
clips.body_squeeze.phases=['무릎을 모을 때','간격을 다시 벌릴 때']
clips.body_groinStretch.phases=['다리를 벌릴 때','몸을 옆으로 옮길 때','가운데로 돌아올 때']
function createBodyPoses({rig,mesh,mat,worldRotation,rotation,setRotation,solveJoint}){
  const V=THREE.Vector3,Q=THREE.Quaternion
  const neck=rig.neck_01.position.clone()
  const get=b=>b.getWorldPosition(new V())
  const bone=(name,s)=>rig[name+(s>0?'_l':'_r')]
  const rest=[-1,1].map(s=>bone('clavicle',s).position.clone())
  const wall=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.1,.014),new THREE.MeshBasicMaterial({color:0x83dabf,transparent:true,opacity:.1,depthWrite:false}))
  wall.visible=false
  wall.material.opacity=.15
  const rim=new THREE.MeshBasicMaterial({color:0xa5ead6,transparent:true,opacity:.55,depthWrite:false})
  for(const [x,y,w,h] of [[0,.55,1.05,.008],[0,-.55,1.05,.008],[.525,0,.008,1.1],[-.525,0,.008,1.1]]){
    const edge=new THREE.Mesh(new THREE.BoxGeometry(w,h,.016),rim)
    edge.position.set(x,y,0)
    wall.add(edge)
  }
  const touches=[0,1].map(()=>{
    const disc=new THREE.Mesh(new THREE.CircleGeometry(.036,28),new THREE.MeshBasicMaterial({color:0xffc082,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}))
    disc.visible=false
    return disc
  })
  // Hand targets are wrist positions. Seat the wall on the farthest hand joint so the palms read as touching it.
  function seatWall(hands,side){
    const sideways=wall.rotation.y!==0
    const points=hands.map(s=>['hand','index_01','middle_01','pinky_01','index_02','middle_02','index_03','middle_03','pinky_03']
      .map(name=>bone(name,s)).filter(Boolean).map(b=>mesh.parent.worldToLocal(get(b))))
    const depth=p=>sideways?p.x*side:p.z
    const reach=Math.max(...points.flat().map(depth))+.014
    if(sideways)wall.position.x=side*reach
    else wall.position.z=reach
    for(const [i,disc] of touches.entries()){
      const palm=points[i]?.[2]||points[i]?.[0]
      disc.visible=!!palm
      if(!palm)continue
      disc.rotation.y=sideways?Math.PI/2:0
      disc.position.copy(palm)
      if(sideways)disc.position.x=side*(reach-.009)
      else disc.position.z=reach-.009
    }
  }
  const cushion=new THREE.Mesh(new THREE.BoxGeometry(.26,.12,.30),new THREE.MeshStandardMaterial({color:0x6f938c}))
  cushion.visible=false
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,16),new THREE.MeshStandardMaterial({color:0xffc082}))
  const support=new THREE.Mesh(new THREE.BoxGeometry(.2,.06,.22),new THREE.MeshStandardMaterial({color:0x527b89}))
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.073,24,16),new THREE.MeshStandardMaterial({color:0xf3ac61}))
  const steps=new THREE.Group()
  for(let i=0;i<2;i++){
    const tread=new THREE.Mesh(new THREE.BoxGeometry(.74,.09,.344),new THREE.MeshStandardMaterial({color:i?0x498677:0x567383}))
    tread.position.set(0,-.045-.135*i,.02+.344*i)
    steps.add(tread)
  }
  mesh.parent.add(steps)
  steps.visible=false
  rod.visible=support.visible=ball.visible=false
  mesh.parent.add(wall,cushion,rod,support,ball,...touches)
  // The base rig has no mandibular or midfoot bone. Displace only the local surface.
  const attr=mesh.geometry.getAttribute('position'),surface={jawOpen:[],arch:[]}
  const ramp=x=>Math.max(0,Math.min(1,x))
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
    const jaw=ramp((1.548-y)/.04)*ramp((y-1.43)/.03)*ramp((z-.045)/.055)
    if(jaw)surface.jawOpen.push([i,y,z,(.035-z)*jaw*.17,(y-1.539)*jaw*.17])
    const arch=ramp((.065-y)/.04)*ramp((.19-Math.abs(x))/.022)*Math.max(0,1-((z-.075)/.066)**2)
    if(arch)surface.arch.push([i,y,z,.012*arch,0,Math.sign(x)])
  }
  let changed
  function reshape(points,w,side){
    for(const [i,y,z,dy,dz,s] of points){
      const amount=s&&s!==side?0:w
      attr.setY(i,y+dy*amount)
      attr.setZ(i,z+dz*amount)
    }
    attr.needsUpdate=true
    changed=w?points:null
  }
  function reset(){
    if(changed)reshape(changed,0)
    rig.spine_02.scale.set(1,1,1)
    wall.visible=cushion.visible=rod.visible=support.visible=ball.visible=false
    for(const disc of touches)disc.visible=false
    steps.visible=false
    wall.rotation.y=0
    mat.rotation.set(0,0,0)
    mat.position.set(0,-.015,-.10)
    mesh.rotation.set(0,0,0)
    rig.neck_01.position.copy(neck)
    setRotation(rig.head)
    for(const s of [-1,1]){
      bone('clavicle',s).position.copy(rest[+(s>0)])
      for(const b of ['thumb_01','thumb_02','thumb_03'])setRotation(bone(b,s))
    }
  }
  function aim(from,to,end){
    const dir=end.clone().sub(get(from)).normalize()
    worldRotation(from,new Q().setFromUnitVectors(to.position.clone().normalize(),dir))
  }
  function leg(s,target,axis){
    const thigh=bone('thigh',s),shin=bone('calf',s),foot=bone('foot',s)
    const knee=solveJoint(get(thigh),target,shin.position.length(),foot.position.length(),axis)
    aim(thigh,shin,knee)
    aim(shin,foot,target)
    worldRotation(foot,rotation())
  }
  function arm(s,wrist,axis,forward=false){
    const upper=bone('upperarm',s),lower=bone('lowerarm',s),hand=bone('hand',s)
    const elbow=solveJoint(get(upper),wrist,lower.position.length(),hand.position.length(),axis)
    aim(upper,lower,elbow)
    const base=rotation(0,0,-s*.48).multiply(rotation(.76))
    if(forward)base.premultiply(rotation(-Math.PI/2))
    worldRotation(lower,new Q().setFromUnitVectors(hand.position.clone().applyQuaternion(base).normalize(),wrist.clone().sub(elbow).normalize()).multiply(base))
  }
  function wrapHandle(s){
    const axis=new V(-s*.027,.031,.056).normalize()
    for(const finger of ['index','middle','ring','pinky']){
      for(const [i,digit] of ['01','02','03'].entries()){
        bone(finger+'_'+digit,s).quaternion.setFromAxisAngle(axis,-s*[1.13,1.34,.78][i])
      }
    }
    setRotation(bone('thumb_01',s),.24,-s*.33,-s*.44)
    setRotation(bone('thumb_02',s),.21,-s*.11,-s*.44)
  }
  function grip(s){
    for(const finger of ['index','middle','ring','pinky']){
      for(const digit of ['01','02','03'])setRotation(bone(finger+'_'+digit,s),0,0,-s*.9)
    }
    setRotation(bone('thumb_01',s),-.45,-s*.24,-s*.53)
  }
  function directHand(s,direction,across){
    const base=bone('middle_01',s).position.clone().normalize()
    const orient=new Q().setFromUnitVectors(base,direction.normalize())
    if(across){
      const width=bone('index_01',s).position.clone().sub(bone('pinky_01',s).position).applyQuaternion(orient).projectOnPlane(direction).normalize()
      orient.premultiply(new Q().setFromUnitVectors(width,across.projectOnPlane(direction).normalize()))
    }
    worldRotation(bone('hand',s),orient)
  }
  function apply(id,mark,t){
    const side=mark?.side==='오른쪽'?-1:1,b=name=>bone(name,side)
    const w=.5-.5*Math.cos(t*2*Math.PI),wave=Math.sin(t*2*Math.PI)
    const hand=b('hand'),thigh=b('thigh'),shin=b('calf'),foot=b('foot')
    mesh.userData.phase=w
    if(id==='trunkFollow'){
      const feet=[-1,1].map(s=>get(bone('foot',s)))
      setRotation(rig.pelvis,0,.17*wave)
      setRotation(rig.spine_02,0,.085*wave)
      setRotation(rig.spine_03,0,.085*wave)
      for(const s of [-1,1])leg(s,feet[+(s>0)],new V(0,1,1))
    }
    if(id==='freeReach'){
      const wrist=new V(side*(.264-.168*w),.856+.137*w,-.041-.137*w-.044*Math.sin(w*Math.PI))
      arm(side,wrist,new V(side,-1,-.81))
      directHand(side,new V(-side*(.22+.72*w),-.96+.98*w,-.12),new V(-side,.35,0))
    }
    if(id==='forwardHead'){
      rig.neck_01.position.z+=.037*w
      setRotation(rig.neck_01,.21*w)
      setRotation(rig.head,-.18*w)
    }
    if(id==='hipOpen'){
      const swing=new Q().setFromAxisAngle(new V(0,1,0),side*.38*w)
      worldRotation(thigh,swing.multiply(thigh.getWorldQuaternion(new Q())))
    }
    if(id==='stepDown'||id==='stance'||id==='sideStep'||id==='pushOff'){
      const feet=[-1,1].map(s=>get(bone('foot',s)))
      const at=s=>feet[+(s>0)]
      const moving=at(-side)
      const fixed=at(side)
      if(id==='stepDown'){
        steps.visible=true
        const lower=ramp((w-.35)/.65)
        rig.pelvis.position.add(new V(side*.061*Math.sin(w*Math.PI),-.042-.136*lower,.153*w))
        moving.z+=.34*Math.sin(w*Math.PI/2)
        moving.y+=.075*Math.sin(w*Math.PI)-.135*lower
        setRotation(rig.spine_01,.155*w)
      }else if(id==='pushOff'){
        moving.z+=.336
        rig.pelvis.position.add(new V(-side*.041*w,-.089+.015*w,.117+.159*w))
        fixed.y+=.075*w
        fixed.z+=.058*w
      }else{
        const step=id==='sideStep'
        const f=step?Math.min(1,w*1.6):w
        rig.pelvis.position.add(new V(side*(step?-.071*Math.sin(f*Math.PI)+.16*ramp((w-.62)/.38):.095*w),-.052,0))
        if(step){
          fixed.x+=side*.16*f
          fixed.y+=.049*Math.sin(f*Math.PI)
        }else moving.y+=.083*f
      }
      for(const s of [-1,1]){
        leg(s,at(s),new V(.04*s,0,1))
        worldRotation(bone('upperarm',s),rotation(.14*s*side*w,0,-s*.44))
      }
      if(id==='pushOff'){
        worldRotation(foot,rotation(.53*w))
        setRotation(b('ball'),-.53*w)
      }
    }
    if(surface[id])reshape(surface[id],w,side)
    if(id==='breath')rig.spine_02.scale.set(1+.056*w,1,1+.063*w)
    if(id==='brace')rig.spine_02.scale.set(1-.016*w,1,1-.028*w)
    if(id==='crunch'){
      setRotation(rig.spine_02,.15*w)
      setRotation(rig.spine_03,.18*w)
      setRotation(rig.neck_01,-.09+.12*w)
      for(const s of [-1,1]){
        arm(s,new V(s*.254,.067,.012),new V(s,-1,0))
        directHand(s,new V(0,.035,1),new V(-s,0,0))
      }
    }
    if(id==='sidePlank'){
      mat.visible=true
      mat.rotation.y=Math.PI/2
      mat.position.z=0
      mesh.rotation.z=-side*(Math.PI/2-.58+.20*w)
      mesh.position.copy(new V(0,.18+.128*w,0).sub(get(rig.pelvis)))
      const shoulder=get(b('upperarm'))
      const reach=Math.sqrt(Math.max(0,b('lowerarm').position.lengthSq()-(shoulder.y-.04)**2))
      const elbow=new V(shoulder.x+side*reach,.04,shoulder.z)
      aim(b('upperarm'),b('lowerarm'),elbow)
      aim(b('lowerarm'),hand,elbow.clone().add(new V(0,0,.25)))
      directHand(side,new V(0,0,1),new V(-side,0,0))
      worldRotation(bone('upperarm',-side),rotation(0,0,-side*.34))
      arm(-side,new V(side*.04,.47+.11*w,.15),new V(-side,1,0))
      for(const s of [-1,1]){
        const hip=get(bone('thigh',s)),y=s===side?.069:.212
        const dx=Math.sqrt(Math.max(0,bone('calf',s).position.lengthSq()-(hip.y-y)**2-(hip.z-.05)**2))
        const knee=new V(hip.x-side*dx,y,.05)
        aim(bone('thigh',s),bone('calf',s),knee)
        aim(bone('calf',s),bone('foot',s),knee.add(new V(-side*.12,0,-.4)))
        setRotation(bone('foot',s),.44)
      }
    }
    if(id==='curl'&&mark.equipment)wrapHandle(side)
    if(id==='wristHold'||id==='wristCurl'||id==='reverseCurl'){
      const hold=id==='wristHold',up=id==='wristCurl'
      if(hold){
        arm(side,new V(side*.105,1.095,.293),new V(side,-1,-.48))
        arm(-side,new V(-side*.006,1.15+.06*(1-w),.353),new V(-side,-1,-.32))
        directHand(-side,new V(side,-.11,0),new V(0,0,-1))
      }
      directHand(side,new V(0,hold?0:.46*w,1),new V(up?side:-side,0,0))
      if(!hold&&mark.equipment)wrapHandle(side)
      support.visible=true
      support.position.copy(get(b('lowerarm')).lerp(get(hand),.51))
      support.position.y-=.074
    }
    if(id==='neckIso'){
      const face=get(rig.head).add(new V(side*.09,-.077,.041))
      arm(side,face,new V(side,-.68,.32))
      directHand(side,new V(side*.02,1,.08),new V(0,0,1))
    }
    if(id==='passiveIn'||id==='passiveOut'){
      const behind=id==='passiveIn',shift=side*w*(behind?-.084:.096)
      const y=behind?.99:1.094,z=behind?-.168:.32
      rod.visible=true
      rod.position.set(shift,y,z)
      rod.rotation.set(0,0,Math.PI/2)
      rod.scale.y=behind?.51:.64
      for(const s of [-1,1]){
        const hold=shift+s*(behind?.127:.187)
        const wrist=new V(hold,y+(behind?.094:.012),z+(behind?-.021:-.092))
        arm(s,wrist,new V(s*(behind?1:.012),-1,behind?-.68:-.8))
        directHand(s,new V(hold,y,z).sub(wrist),new V(-s,0,0))
        grip(s)
      }
    }
    if(id==='rotateLoad'){
      grip(side)
      const center=get(b('middle_01'))
      const axis=new V(side*.033,-.063,-.053).normalize().applyQuaternion(hand.getWorldQuaternion(new Q()))
      rod.visible=support.visible=true
      rod.position.copy(center).addScaledVector(axis,.019)
      rod.quaternion.setFromUnitVectors(new V(0,1,0),axis)
      rod.scale.y=.24
      support.position.copy(get(b('lowerarm')).lerp(get(hand),.43))
      support.position.y-=.074
    }
    if(id==='outerHip'){
      rig.pelvis.position.set(side*.066*w,.877-.014*w,0)
      leg(side,new V(-side*.062,.069,-.127),new V(.2*side,0,1))
      leg(-side,new V(side*.066,.069,.133),new V(.1*side,0,1))
      setRotation(rig.spine_01,0,0,side*.153*w)
      wall.visible=true
      wall.rotation.y=Math.PI/2
      wall.position.set(side*.47,1.16,0)
      arm(side,new V(side*.432,1.31,.073),new V(.3*side,-1,.26))
      directHand(side,new V(0,1,0),new V(0,0,-1))
    }
    if(id==='tricepsStretch'){
      const upper=rotation(-2.49,0,side*.13).multiply(rotation(0,0,-side*.61))
      worldRotation(b('upperarm'),upper)
      worldRotation(b('lowerarm'),rotation(-.43-1.1*w).multiply(upper).multiply(rotation(.76)))
    }
    if(id==='hinge'||id==='hingeSoft'){
      const feet=[-1,1].map(s=>get(bone('foot',s)))
      setRotation(rig.pelvis,.57*w)
      rig.pelvis.position.z-=.145*w
      rig.pelvis.position.y-=(id==='hingeSoft'?.093:.044)*w
      for(const s of [-1,1]){
        leg(s,feet[+(s>0)],new V(.03*s,0,1))
        worldRotation(bone('upperarm',s),rotation(-.08,0,-s*.43))
      }
    }
    if(id==='hipIn'||id==='hipOut'){
      const axis=get(shin).sub(get(thigh)).normalize()
      const turn=new Q().setFromAxisAngle(axis,side*(id==='hipIn'?.32:-.21)*w)
      worldRotation(thigh,turn.multiply(thigh.getWorldQuaternion(new Q())))
    }
    if(id==='squat'){
      rig.pelvis.position.y-=.147*w
      rig.pelvis.position.z-=.118*w
      setRotation(rig.spine_01,.29*w)
      for(const s of [-1,1]){
        leg(s,new V(s*.185,.069,.03),new V(.12*s,0,1))
        worldRotation(bone('upperarm',s),rotation(-1.12,0,-s*.52))
      }
    }
    if(id==='squeeze'){
      for(const s of [-1,1])leg(s,new V(.183*s,.069,.44),new V((.37-.29*w)*s,1,1))
      ball.visible=true
      ball.position.copy(get(shin)).lerp(get(bone('calf',-side)),.5)
      ball.scale.x=Math.max(.58,(Math.abs(get(shin).x)-.073)/.073)
    }
    if(id==='piriformis'){
      mesh.rotation.x=0
      mesh.position.set(0,0,0)
      const end=get(foot).lerp(get(bone('calf',-side)).add(new V(0,.088,.057)),w)
      end.z+=.10*Math.sin(Math.PI*w)
      leg(side,end,new V(side*(.13+1.24*w),0,1))
      worldRotation(foot,rotation(1.52,-side*.5*w,-side*.58*w))
      mesh.rotation.x=-Math.PI/2
      mesh.position.set(0,.111,.83)
    }
    if(id==='birdDog'){
      for(const s of [-1,1]){
        const lift=s===side?w:0,extend=s!==side?w:0
        const arc=.055+1.516*lift
        const wrist=get(bone('upperarm',s)).add(new V(.006*s,.495*Math.sin(arc),.478*Math.cos(arc)))
        arm(s,wrist,new V(s*.55,-1,.5),true)
        directHand(s,new V(0,1,0),new V(-s,0,0))
        setRotation(bone('thigh',s),-1.5+1.5*extend,0,-s*.1)
        setRotation(bone('calf',s),1.43*(1-extend))
        setRotation(bone('foot',s),.98)
      }
      setRotation(rig.neck_01,-.12)
      mesh.rotation.x=Math.PI/2
      mesh.position.set(0,.489,-.925)
      mat.visible=true
      mat.position.z=0
    }
    if(id==='neckBack')rig.neck_01.position.z-=.028*w
    if(['wallPress','wallSlide','row','scap','reach'].includes(id)){
      const slide=id==='wallSlide',press=id==='wallPress'
      wall.visible=slide||press
      wall.position.set(0,1.32,slide?.376:.472)
      if(press)rig.pelvis.position.z+=.123*w
      for(const s of [-1,1]){
        const shift=id==='scap'||id==='reach'?.055*w:id==='row'?-.032*w:0
        bone('clavicle',s).position.z+=shift
        const target=slide?new V(s*.205,1.17+.35*w,.344):
          press?new V(s*.231,1.34,.44):
          id==='row'?new V(s*.232,1.136,.456-.32*w):
          new V(s*(.16-.06*w),1.269,.481+shift)
        arm(s,target,new V(s*.64,-1,-.2))
        if(slide||press)worldRotation(bone('hand',s),rotation(-2.36,0,s*.20))
      }
      if(id==='reach')setRotation(rig.spine_03,.15*w)
    }
    if(id==='internal'){
      for(const s of [-1,1]){
        const turn=rotation(0,-s*.65*w)
        const base=rotation(0,0,-s*.61)
        worldRotation(bone('upperarm',s),turn.clone().multiply(base))
        worldRotation(bone('lowerarm',s),turn.multiply(rotation(-1.38)).multiply(base).multiply(rotation(.76)))
      }
    }
    if(id==='wristSide')worldRotation(hand,rotation(0,side*.29*wave).multiply(hand.getWorldQuaternion(new Q())))
    if(id==='thumbAway'){
      const along=b('middle_01').position.clone().normalize()
      const across=b('index_01').position.clone().sub(b('pinky_01').position)
      b('thumb_01').quaternion.setFromAxisAngle(along.cross(across).normalize(),.41*w)
    }
    if(id==='thumbOppose'){
      const along=b('middle_01').position.clone().normalize()
      const across=b('index_01').position.clone().sub(b('pinky_01').position).projectOnPlane(along).normalize()
      const thumb=b('thumb_01'),tip=b('thumb_03')
      b('index_01').quaternion.setFromAxisAngle(across,-side*.61*w)
      b('index_02').quaternion.setFromAxisAngle(across,-side*.96*w)
      b('index_03').quaternion.setFromAxisAngle(across,-side*.41*w)
      b('thumb_02').quaternion.setFromAxisAngle(across,-side*.32*w)
      const direction=get(tip).sub(get(thumb)).normalize()
      const target=get(b('index_03')).sub(get(thumb)).normalize()
      const correction=new Q().setFromUnitVectors(direction,target)
      worldRotation(thumb,new Q().slerp(correction,w).multiply(thumb.getWorldQuaternion(new Q())))
    }
    if(id==='grasp'||id==='fingerGlide'){
      const along=b('middle_01').position.clone().normalize()
      const across=b('index_01').position.clone().sub(b('pinky_01').position).projectOnPlane(along).normalize()
      const angles=id==='fingerGlide'?[.12,.98,.68]:[.97,1.1,.70]
      for(const name of ['index','middle','ring','pinky']){
        for(const [i,k] of ['01','02','03'].entries()){
          b(name+'_'+k).quaternion.setFromAxisAngle(across,-side*w*angles[i])
        }
      }
    }
    if(['hipExtend','quadStretch'].includes(id)){
      setRotation(thigh,id==='hipExtend'?.24*w:0)
      setRotation(shin,id==='hipExtend'?1.38:1.75*w)
      mesh.rotation.x=Math.PI/2
      mesh.position.set(0,.165,-.84)
      mat.visible=true
      mat.position.z=0
      for(const s of [-1,1])setRotation(bone('foot',s),.85)
    }
    if(id==='hamCurl'){setRotation(shin,1.42*w);setRotation(foot,.18*w)}
    if(id==='heelRaise'){
      for(const s of [-1,1]){
        setRotation(bone('foot',s),.46*w)
        setRotation(bone('ball',s),-.46*w)
      }
      const toe=get(b('ball'))
      rig.pelvis.position.y+=.008-toe.y
      rig.pelvis.position.z+=.138-toe.z
    }
    if(['calfBent','calfStraight','groinStretch'].includes(id)){
      const wide=id==='groinStretch',bend=id==='calfBent'
      const z=.27+.13*w
      const height=Math.sqrt((bend?.797-.032*w:.8306)**2-z*z-.062**2)
      rig.pelvis.position.set(wide?-side*.155*w:0,wide?.779-.027*w:height+.074,wide?0:z-.217)
      for(const s of [-1,1]){
        const target=wide?new V(.395*s,.069,0):new V(.168*s,.069,s===side?-.222:.246)
        leg(s,target,new V(wide?.85*s:0,0,1))
      }
      if(!wide){
        setRotation(rig.spine_01,.12*w)
        wall.visible=true
        wall.position.set(0,1.23,.526)
        for(const s of [-1,1]){
          arm(s,new V(s*.21,1.27,.494),new V(s,-1,-.2))
          worldRotation(bone('hand',s),rotation(-2.36,0,s*.20))
        }
      }
    }
    if(['abduct','adduct','clam','reverseClam'].includes(id)){
      const low=id==='adduct'?-side:side,clams=id==='clam'||id==='reverseClam'
      cushion.visible=true
      cushion.position.set(-low*.694,.055,.024)
      for(const s of [-1,1]){
        const upper=s===low
        if(clams){
          const open=upper&&id==='clam'?w:0,lift=upper&&id==='reverseClam'?w:0
          const end=new V(low*(upper?.037+.176*lift:-.076),.208,.04)
          leg(s,end,new V(low*(upper?.05+.81*open-.29*lift:-.07),0,1))
        }else if(upper&&id==='adduct'){
          leg(s,new V(-low*.12,.363,.42),new V(low*.65,0,1))
        }else{
          const raise=s===side?(upper?.45:.20)*w:0
          setRotation(bone('thigh',s),0,0,low*raise-s*.09)
        }
        arm(s,upper?new V(low*.056,1.11,.32):new V(-low*.132,1.689,.224),new V(upper?low:-low*.1,0,1))
      }
      mesh.rotation.z=low*Math.PI/2
      mesh.position.set(low*.86,.201,0)
      mat.visible=true
      mat.rotation.y=Math.PI/2
      mat.position.z=0
    }
    if(['legRaise','hamStretch'].includes(id)){
      const stretch=id==='hamStretch'
      setRotation(thigh,stretch?-1.46:-.69*w)
      setRotation(shin,stretch?1.45-1.13*w:0)
      setRotation(foot,.12)
      if(stretch){
        mesh.rotation.x=0
        mesh.position.set(0,0,0)
        const target=get(shin).lerp(get(thigh),.29)
        target.x+=side*.065
        target.y+=.026
        arm(side,target,new V(side,-.1,-.4))
        mesh.rotation.x=-Math.PI/2
        mesh.position.set(0,.111,.83)
      }
    }
    if(id==='invert'||id==='evert')worldRotation(foot,rotation(-.58,0,(id==='invert'?-1:1)*side*.36*w))
    if(['toeMove','toeStretch','towel'].includes(id)){
      setRotation(b('ball'),(id==='towel'?.36:-.52)*w)
      if(id==='towel')setRotation(foot,-.17)
    }
    mesh.updateMatrixWorld(true)
    if(wall.visible)seatWall(id==='outerHip'?[side]:[-1,1],side)
    mesh.skeleton.update()
  }
  return {apply,reset}
}
const bodySteps={
  neckIso:'옆에 댄 손과 얼굴이 서로 반대 방향으로 힘을 주는 모습이에요. 턱과 코의 방향은 그대로예요.',
  passiveIn:'등 뒤의 막대를 반대 손이 옆으로 이끌면 선택한 쪽 손이 등 중앙으로 가까워져요. 몸통은 정면을 유지해요.',
  passiveOut:'도와주는 손이 막대를 바깥으로 밀 때 선택한 팔의 팔꿈치는 몸통 가까이 있고 아래팔이 돌아가요.',
  rotateLoad:'아래팔을 받치고 손목은 곧게 둬요. 손잡이 끝의 원호와 고정된 팔꿈치를 비교하세요. 추가 무게는 사용하지 마세요.',
  outerHip:'벽 쪽 다리를 뒤로 교차한 시작 자세예요. 한 손으로 벽을 짚고 발은 그대로 둔 채 골반이 벽에 가까워져요. 균형이 불안하면 건너뛰세요.',
  neckTurn:'어깨가 정면에 머물러요. 고개가 한쪽으로 조금 돌아갔다가 가운데를 지나 반대쪽으로 움직여요.',
  neckTilt:'시선이 앞을 향한 채 한쪽 귀가 어깨에 가까워졌다가 돌아와요. 어깨는 따라 올라가지 않아요.',
  neckBack:'시선 높이는 그대로 두고 턱이 수평으로 살짝 뒤로 움직였다가 돌아와요.',
  armRaise:'엄지가 위를 향하고 팔꿈치 각도를 유지한 채 팔이 앞으로 올라갔다 내려와요.',
  wallSlide:'양손이 벽을 따라 올라가고 팔꿈치가 조금씩 펴져요. 허리가 뒤로 젖혀지지 않는지 봐요.',
  wallPress:'손이 벽에 닿은 채 팔꿈치가 굽고 몸이 가까워져요. 벽을 밀며 처음 자세로 돌아와요.',
  cross:'어깨를 내린 채 위팔이 가슴 앞을 지나 반대편으로 움직여요. 몸통은 정면을 향해요.',
  row:'팔을 앞으로 뻗은 자세에서 팔꿈치가 뒤로 움직여요. 몸통은 뒤로 젖혀지지 않아요.',
  internal:'팔꿈치가 몸통 옆에 머물고 아래팔이 배 쪽으로 회전했다 돌아와요.',
  external:'팔꿈치가 몸통 옆에 머물고 아래팔이 바깥으로 회전했다 돌아와요.',
  scap:'팔을 앞으로 내민 채 양 어깨가 살짝 앞으로 더 나갔다 돌아와요. 팔꿈치만 펴는 동작과 비교해요.',
  pecStretch:'양팔이 옆으로 열리며 가슴 앞쪽이 펴져요. 어깨가 귀 쪽으로 올라가는지 봐요.',
  reach:'두 팔을 앞으로 뻗고 등 위쪽이 완만하게 둥글어졌다가 돌아와요.',
  elbowROM:'위팔이 몸통 옆에 머문 채 팔꿈치가 굽었다 펴져요.',
  curl:'손에 기구를 들지 않고 팔꿈치가 굽어 손이 어깨 쪽으로 가까워져요.',
  tricepsStretch:'위팔을 들고 팔꿈치가 굽으며 손이 등 쪽으로 향해요. 반대 손으로 팔꿈치를 밀지 않아요.',
  wristExtend:'손등이 아래팔 바깥쪽을 향해 조금 가까워져요. 다른 손으로 젖히거나 손바닥에 체중을 싣지 않아요.',
  squat:'안정된 받침을 가까이 두고 두 발을 딛고 무릎이 조금 굽었다가 펴져요. 뒤꿈치는 바닥에 남아요.',
  squeeze:'의자에 앉아 양발은 그대로 두고 두 무릎이 조금 가까워졌다 돌아와요. 받침이 움직이는 방향만 보세요. 세게 조이지 마세요.',
  piriformis:'누워 무릎을 세운 채 한쪽 발목이 반대쪽 허벅지 위로 이동해요. 무릎을 손으로 누르거나 당기지 않아요.',
  birdDog:'네발 자세에서 한 팔과 반대 다리가 길게 뻗었다가 돌아와요. 지지한 손목과 무릎이 편한 경우에만 살펴보세요.',
  triceps:'굽힌 팔꿈치가 펴지며 손이 허벅지 쪽으로 내려가요. 위팔은 그대로예요.',
  palmUp:'팔꿈치를 옆구리 가까이 둔 채 아래팔이 돌아 손바닥이 위를 향해요.',
  palmDown:'팔꿈치를 옆구리 가까이 둔 채 아래팔이 돌아 손바닥이 바닥을 향해요.',
  wristSide:'아래팔은 그대로 두고 손이 엄지 쪽과 새끼손가락 쪽으로 번갈아 기울어요.',
  wristFlex:'아래팔이 고정된 채 손바닥이 아래팔 안쪽으로 가까워져요. 반대 손으로 당기지 않아요.',
  wristCurl:'아래팔은 지지된 상태에서 손바닥 쪽으로 손목만 굽혔다 펴는 방향을 봐요.',
  reverseCurl:'손등이 아래팔 바깥쪽에 가까워졌다가 가운데로 돌아와요. 손가락에는 힘을 빼요.',
  fingerGlide:'손가락 뿌리는 편 상태에서 중간과 끝마디가 굽어 갈고리 모양이 돼요.',
  grasp:'손목이 곧은 채 손가락이 손바닥을 향해 오므라들었다가 다시 펴져요.',
  fingerSpread:'손목을 움직이지 않고 손가락 사이의 간격이 넓어졌다 좁아져요.',
  thumbAway:'엄지 뿌리부터 검지에서 멀어졌다가 천천히 돌아와요.',
  thumbOppose:'엄지가 돌아오며 검지 끝에 가까워져요. 두 손가락을 힘주어 누르지 않아요.',
  trunkTurn:'앉은 자세에서 골반은 정면을 향하고 어깨선만 좌우로 돌아요.',
  sideBend:'엉덩이가 의자에 닿은 채 몸통이 한쪽으로 기울었다가 돌아와요.',
  pelvic:'누워 무릎을 세운 상태에서 골반이 작게 기울고 허리 뒤 공간이 줄어들어요.',
  kneeHug:'누운 채 굽힌 두 무릎이 가슴 쪽으로 가까워져요. 손으로 끝까지 당기지 않아요.',
  hipMarch:'의자에 앉아 한쪽 무릎이 올라갔다 내려와요. 몸통이 뒤로 기울지 않는지 봐요.',
  legRaise:'한쪽 다리는 굽혀 지지하고 반대쪽 다리는 무릎을 편 채 들었다 내려요.',
  groinStretch:'다리를 벌린 채 한쪽 무릎이 굽고 반대쪽 다리 안쪽이 길어져요. 발바닥은 바닥에 남아요.',
  bridge:'두 발과 어깨가 닿은 채 골반이 들렸다 내려와요. 허리만 뒤로 젖혀지지 않아요.',
  hipExtend:'엎드려 무릎을 굽힌 채 허벅지를 조금 들어요. 골반 앞쪽은 바닥에 남아요.',
  abduct:'옆으로 누워 위쪽 다리가 위로 벌어졌다가 내려와요. 골반은 뒤로 넘어가지 않아요.',
  adduct:'옆으로 누워 위쪽 다리를 앞으로 굽혀 두고 아래쪽 다리가 조금 들렸다 내려와요.',
  clam:'옆으로 누워 두 무릎을 굽히고 두 발을 모은 채 위쪽 무릎만 열었다 닫아요.',
  reverseClam:'옆으로 누워 굽힌 두 무릎은 맞대고 위쪽 발이 천천히 들렸다 내려와요.',
  quadStretch:'엎드려 양쪽 무릎을 나란히 두고 한쪽 뒤꿈치가 엉덩이에 가까워져요. 손으로 당기지 않아요.',
  kneeExtend:'의자에 앉아 허벅지가 앉은 면에 닿은 채 정강이가 앞으로 올라갔다 내려와요.',
  sitStand:'안정된 의자에 앉은 자세에서 상체가 살짝 앞으로 기울고 두 발을 딛고 일어섰다가 천천히 앉아요.',
  hamStretch:'누워 한쪽 허벅지를 받친 상태에서 무릎이 조금씩 펴져요. 허벅지 뒤가 가볍게 당기는 범위만 봐요.',
  hamCurl:'선 자세에서 한쪽 무릎이 굽으며 뒤꿈치가 올라갔다 내려와요. 서는 동작은 안정된 지지대가 필요해요.',
  calfStraight:'벽을 짚고 한 발을 뒤에 둔 자세예요. 뒷무릎을 편 채 뒤꿈치는 바닥에 두고 몸이 조금 앞으로 이동해요.',
  calfBent:'벽을 짚고 한 발을 뒤에 둔 자세예요. 뒷무릎도 조금 굽히고 뒤꿈치를 바닥에 둔 채 정강이가 앞으로 기울어요.',
  heelRaise:'안정된 지지대를 짚고 두 발 앞부분이 닿은 채 뒤꿈치가 함께 올라갔다 내려와요.',
  ankleRange:'앉아서 한 발을 띄우고 무릎을 그대로 둔 채 발끝으로 작은 원을 그려요.',
  toeUp:'뒤꿈치가 바닥에 닿은 채 발 앞부분이 정강이 쪽으로 올라와요.',
  invert:'앉은 자세에서 한 발을 띄우고 발 안쪽 가장자리가 살짝 들렸다 돌아와요.',
  evert:'앉은 자세에서 한 발을 띄우고 발 바깥쪽 가장자리가 살짝 들렸다 돌아와요.',
  toeMove:'발목을 크게 움직이지 않고 발가락 뿌리에서 발가락이 펴졌다 돌아와요.',
  toeStretch:'뒤꿈치를 둔 채 발가락 뿌리에서 위로 조금 젖혀지는 방향을 봐요. 손으로 세게 당기지 않아요.',
  towel:'발 앞부분에서 발가락이 바닥 쪽으로 말리는 방향을 봐요. 수건과 개별 발가락 마디는 생략했어요.'
}

for(const id of Object.keys(studyPoses))bodySteps[id]=bodyGuide.library[id].contrast
