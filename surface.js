'use strict'
function createSurface(scene,geo) {
  const T=THREE,V=T.Vector3
  const points=geo.getAttribute('position')
  const colors=new Float32Array(points.count*3),areas=[]
  const color=new T.BufferAttribute(colors,3)
  geo.setAttribute('color',color)
  const skin=new T.Color('#cec2b8'),shorts=new T.Color('#315568'),hot=new T.Color('#ff4730')
  function zoneAt(key,z,x,y){
    if(key==='thigh'&&Math.abs(x)<.051)return y>.646?'proximal':'inner'
    if(key==='thigh')return z>=.089?'front':'back'
    if(key==='shin')return z>=.055?'front':'back'
    if(key==='shoulder')return z>.091?'front':z<.041?'back':'outer'
    return ''
  }
  const shoulderEdge=y=>.113+Math.max(0,1.297-y)*.48-Math.max(0,y-1.305)*.3
  const groinEdge=x=>.798+.54*x
  const groinBase=x=>.704+.31*x
  function colorStrength(key,zone,x,y,z){
    if(zone==='crease'){
      const [cx,cy]=bodyCenters.hip
      const dx=x-cx,dy=y-cy-.54*dx
      const t=Math.max(0,1-(dx/.036)**2-(dy/.032)**2)
      return .94*t*t*(3-2*t)
    }
    const ends={neck:[1.345,1.423],upperarm:[1.093,1.196],elbow:[.99,1.093],forearm:[.86,.99],wrist:[.794,.86],knee:[.312,.45],lumbar:[.924,1.084],upperback:[1.084,1.35],hip:[.743,.924],ankle:[-.023,.057]}[key]
    let margin=ends?Math.min(y-ends[0],ends[1]-y):.024
    if(key==='thigh')margin=Math.min(y-.45,.743-y,zone==='inner'||zone==='proximal'?.03:Math.abs(z-.089))
    if(key==='shin')margin=Math.min(y-.057,.312-y,Math.abs(z-.055))
    if(key==='shoulder'){
      margin=Math.min(y-1.196,x-shoulderEdge(y))
      if(zone==='front')margin=Math.min(margin,z-.091)
      if(zone==='back')margin=Math.min(margin,.041-z)
      if(zone==='outer')margin=Math.min(margin,z-.041,.091-z)
    }
    if(key==='groin')margin=Math.min(.12-x,groinEdge(x)-y,y-groinBase(x))
    if(key==='abdomen')margin=Math.min(1.084-y,y-groinEdge(x))
    const t=Math.min(1,Math.max(0,margin/(key==='wrist'?.021:.036)))
    return .84*t*t*(3-2*t)
  }
  function matches(mark,key,zone,x,y,z){
    if(mark.zone==='crease')return key==='groin'&&Math.abs(x)>.048&&y>.742&&z>.1
    return mark.key===key&&(!mark.zone||mark.zone===zone)
  }
  const atlas={value:new V(1,0,.5)}
  const keys=Object.keys(regions)
  const zones=['','front','back','outer','proximal','inner']
  const tones=[
    ['neck','elbow','hand','abdomen','thigh','ankle'],
    ['head','upperarm','forearm','chest','hip','knee','foot'],
    ['shoulder','wrist','lumbar','shin'],
    ['upperback','groin']
  ]
  const palette=Object.fromEntries(tones.flatMap((list,i)=>list.map(key=>[key,[[1,0],[-1,0],[0,1],[0,-1]][i]])))
  const sideAt=(key,x)=>hasMidline(key)&&Math.abs(x)<.033?'가운데':x>0?'왼쪽':'오른쪽'
  function regionCode(key,zone,side){
    return 100*(keys.indexOf(key)+1)+10*Math.max(0,zones.indexOf(zone))+(side==='왼쪽'?1:side==='오른쪽'?2:0)
  }
  // Store a continuous boundary field so the contours don't follow triangle edges.
  function territoryAt(key,x,y,z){
    let nearest=.021,neighbor=key
    for(const axis of [1,0,2]){
      const sample=d=>classify(axis===0?Math.abs(x+d):Math.abs(x),axis===1?y+d:y,axis===2?z+d:z)
      for(const direction of [-1,1]){
        if(sample(direction*nearest)===key)continue
        let lo=0,hi=nearest
        for(let j=0;j<6;j++){
          const mid=(lo+hi)*.5
          if(sample(direction*mid)===key)lo=mid
          else hi=mid
        }
        nearest=hi
        neighbor=sample(direction*hi)
      }
    }
    const [a,b]=palette[key],[u,v]=palette[neighbor]
    const mix=.5-nearest/.042
    return [a+(u-a)*mix,b+(v-b)*mix]
  }
  function addAtlas(shape){
    const p=shape.getAttribute('position')
    const attr=new T.BufferAttribute(new Float32Array(4*p.count),4)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const key=classify(Math.abs(x),y,z),zone=zoneAt(key,z,x,y)
      const [a,b]=territoryAt(key,x,y,z)
      attr.setXYZW(i,a,b,regions[key].observe.length?1:0,regionCode(key,zone,sideAt(key,x)))
    }
    shape.setAttribute('territory',attr)
  }
  function preview(enabled,hit){
    const id=hit?regionCode(hit.key,hit.zone,hit.side):0
    atlas.value.set(Number(enabled),id,hit&&!hit.side?60:.5)
  }
  function makeShorts(tone) {
    const pos=[],faces=[],segments=128
    const profile=[
      [.947,.146,.098,.11,0],[.947,.158,.101,.119,0],[.94,.158,.101,.119,0],
      [.917,.162,.098,.121,0],[.91,.165,.096,.121,0],[.877,.174,.085,.131,0],
      [.835,.18,.076,.137,0],[.8,.182,.075,.134,.05],[.765,.185,.08,.127,.21],
      [.735,.187,.085,.116,.62],[.716,.187,.088,.111,.89],[.69,.186,.09,.107,1],
      [.62,.181,.092,.101,1],[.61,.181,.092,.101,1],[.61,.14,.092,.068,1]
    ]
    const rows=[profile[0]]
    for(let k=1;k<profile.length;k++){
      const previous=profile[k-1],next=profile[k]
      const steps=Math.max(1,Math.ceil((previous[0]-next[0])/.008))
      for(let j=1;j<=steps;j++)rows.push(next.map((v,i)=>previous[i]+(v-previous[i])*j/steps))
    }
    const power=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n)
    const area=[]
    for(const sign of [-1,1]){
      for(const [row,[y,r,cz,depth,split]] of rows.entries()){
        for(let j=0;j<segments;j++){
          const a=j/segments*2*Math.PI, u=Math.cos(a), v=Math.sin(a)
          const x1=r*Math.max(0,power(u,.76)),z1=cz+depth*(u<0?Math.sign(v):power(v,.76))
          const x2=r*.5*(1+power(u,.84)),z2=cz+depth*power(v,.84)
          let x=x1*(1-split)+x2*split,z=z1*(1-split)+z2*split
          if(u<0&&split<1){
            const inner=(j/segments-.25)*2
            z=cz+depth*((1-split)*Math.cos(Math.PI*inner)+split*power(v,.84))
          }
          const i=pos.length/3,other=j===segments-1?i-segments+1:i+1
          pos.push(sign*x,y,z)
          const key=classify(x,y,z)
          area.push({side:sign,key,zone:zoneAt(key,z,x,y),x,y,z})
          if(row&&(j<segments/4||j>=3*segments/4||split>0)){
            const pair=[i-segments,other-segments,i,other-segments,other,i]
            faces.push(...(sign===1?pair:pair.reverse()))
          }
        }
      }
    }
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
    const colors=new T.BufferAttribute(new Float32Array(pos.length),3)
    shape.setAttribute('color',colors)
    shape.setIndex(new T.BufferAttribute(new Uint16Array(faces),1))
    shape.computeVertexNormals()
    addAtlas(shape)
    const obj=new T.Mesh(shape,studioMaterial('fabric',{vertexColors:true,atlas}))
    const band=tone.clone().multiplyScalar(.65),tint=new T.Color()
    obj.tint=mark=>{
      area.forEach(({key,side,x,y,z,zone},i)=>{
        const active=mark&&matches(mark,key,zone,x,y,z)&&(mark.side==='가운데'||side===sideOf(mark))
        tint.copy(y>=.917||y<.622?band:tone)
        if(x>.135&&Math.abs(z-.075)<.007)tint.lerp(skin,.29)
        if(active)tint.lerp(hot,colorStrength(key,mark.zone||zone,x,y,z))
        tint.toArray(colors.array,i*3)
      })
      colors.needsUpdate=true
    }
    return obj
  }
  const getPoint=i=>new V().fromBufferAttribute(points,i)
  const armEdge=y=>y<.84?.20:y<1.04?.20-(y-.84)*.20:y<1.21?.16-(y-1.04)*.045:.152
  function classify(x,y,z){
    if(y>1.423)return 'head'
    if(y>1.345&&x<.081)return 'neck'
    if(y>1.196&&x>shoulderEdge(y))return 'shoulder'
    if(y>.619&&x>armEdge(y)){
      if(y>1.093)return 'upperarm'
      if(y>.99)return 'elbow'
      if(y>.86)return 'forearm'
      if(y>.794)return 'wrist'
      return 'hand'
    }
    if(y>1.084)return z>.101?'chest':'upperback'
    if(y>.924)return z>.097?'abdomen':'lumbar'
    if(z>.08+.38*x&&x<.12&&y>groinBase(x))return y>groinEdge(x)?'abdomen':'groin'
    if(y>.743)return 'hip'
    if(y>.45)return 'thigh'
    if(y>.312)return 'knee'
    if(y>.057)return 'shin'
    return y>-.023&&z<.13?'ankle':'foot'
  }
  for(let i=0;i<points.count;i++){
    const {x,y,z}=getPoint(i),ax=Math.abs(x)
    const region=classify(ax,y,z)
    areas.push(region)
    const arm=y>.619&&y<1.39&&ax>armEdge(y)
    const garment=y<.915&&y>.632&&!arm
    if(y<.816&&y>.638&&ax<.06)points.setZ(i,Math.min(z,.10+.06*ax/.06))
    const tone=garment?shorts:skin
    tone.toArray(colors,i*3)
  }
  const fabric=makeShorts(shorts)
  scene.add(fabric)
  const baseColors=colors.slice()
  addAtlas(geo)
  const material=studioMaterial('skin',{vertexColors:true,atlas})
  const shell=studioMaterial('shell',{opacity:.95})
  surfaceRelief(geo,material)
  const model=new T.Mesh(geo,material)
  const eyes=studioEyes(model,[.032,1.518,.155],[.017,.010,.009])
  scene.add(model)
  const anatomy=new T.Group()
  scene.add(anatomy)
  const sideOf=mark=>mark.side==='오른쪽'?-1:1
  const frames=new Map()
  const context=studioMaterial('muscle',{color:0x64849a,opacity:.74})
  const focus=studioMaterial('muscle',{overlay:'focus',color:0xff7038})
  const peer=studioMaterial('muscle',{overlay:'related',color:0x23dcc7})
  const band=studioMaterial('muscle',{overlay:'focus',vertexColors:true})
  function projection(p,i,[x,y,z]){
    return p.getX(i)*x+p.getY(i)*y+p.getZ(i)*z
  }
  function section(group,mark,index,pair=false){
    const {labels=[],axes}=bodyGuide.parts[group].route
    if(!labels.length)return {labels}
    if(index>=0)for(const part of anatomy.children){
      const {side,group:key}=part.userData
      if(key!==group||mark.side!=='가운데'&&side!==sideOf(mark))continue
      const geo=part.geometry,position=geo.attributes.position
      const [x,y,z,lo,hi]=axes[side]
      const direction=[x,y,z]
      const color=geo.attributes.color||new T.BufferAttribute(new Float32Array(3*position.count),3)
      for(let i=0;i<position.count;i++){
        const t=(projection(position,i,direction)-lo)/(hi-lo)
        const on=(t<.28?0:t<.72?1:2)===index
        if(on)color.setXYZ(i,1,.20,.035)
        else if(pair)color.setXYZ(i,.43,.12,.055)
        else color.setXYZ(i,.025,.30,.32)
      }
      geo.setAttribute('color',color)
      color.needsUpdate=true
      part.material=band
    }
    return {labels}
  }
  const bone=studioMaterial('bone',{color:0xefdcbc})
  const boneRange={lowerBound:{value:new T.Vector3()},upperBound:{value:new T.Vector3()}}
  const localBone=studioMaterial('bone',{color:0xefdcbc,boneRange})
  function addDetails(parts){
    for(const {part:data,geometry} of parts){
      if(data.group!=='bone')muscleFibers(geometry)
      const part=new T.Mesh(geometry,data.group==='bone'?bone:context)
      part.userData={group:data.group,side:data.side}
      if(['FJ3152','FJ3288'].includes(data.id)){
        const pos=geometry.attributes.position
        const color=new T.BufferAttribute(new Float32Array(pos.count*3),3)
        for(let i=0;i<pos.count;i++){
          const central=Math.abs(pos.getX(i))<.031&&pos.getZ(i)>.105&&pos.getY(i)<.841
          if(central)color.setXYZ(i,1,.3,.04)
          else color.setXYZ(i,.16,.62,.62)
        }
        geometry.setAttribute('color',color)
        part.userData.pelvis={marked:studioMaterial('bone',{vertexColors:true,overlay:'focus'})}
      }
      anatomy.add(part)
      if(data.group==='bone')continue
      const key=data.group+data.side
      if(!frames.has(key))frames.set(key,{min:[2,2,2],max:[-2,-2,-2]})
      const {min,max}=frames.get(key),p=geometry.getAttribute('position').array
      for(let i=0;i<p.length;i++){
        min[i%3]=Math.min(min[i%3],p[i])
        max[i%3]=Math.max(max[i%3],p[i])
      }
    }
  }
  function frame(group,mark,peer){
    if(group==='pelvis')return {center:[0,.833,.092],span:.49}
    let {min,max}=frames.get(group+sideOf(mark))
    let pairYaw
    if(peer){
      const other=frames.get(peer+sideOf(mark))
      const offset=min.map((v,i)=>other.min[i]+other.max[i]-v-max[i])
      if(Math.hypot(offset[0],offset[2])>.006)pairYaw=Math.atan2(-offset[2],offset[0])
      min=min.map((v,i)=>Math.min(v,other.min[i]))
      max=max.map((v,i)=>Math.max(v,other.max[i]))
    }
    const center=min.map((v,i)=>(v+max[i])/2)
    const width=mark.side==='가운데'?Math.max(Math.abs(min[0]),Math.abs(max[0]))*2:max[0]-min[0],depth=max[2]-min[2]
    if(mark.side==='가운데')center[0]=0
    return {center,pairYaw,span:Math.max(.26,(max[1]-min[1])*1.53,Math.hypot(width,depth)*1.9)}
  }
  function centers(group,mark){
    const side=sideOf(mark),route=bodyGuide.parts[group].route
    if(!route.labels?.length||mark.side==='가운데')return []
    const [x,y,z,lo,hi]=route.axes[side]
    const parts=anatomy.children.filter(p=>p.userData.group===group&&p.userData.side===side)
    return segmentCenters(parts,p=>(p.x*x+p.y*y+p.z*z-lo)/(hi-lo))
  }
  function reveal(group,mark,related=[],layer='all'){
    eyes.visible=!group
    anatomy.visible=!!group
    fabric.visible=!group&&model.visible
    model.material=group?shell:material
    if(group)model.visible=layer==='all'
    model.renderOrder=group?2:0
    if(!group)return
    if(layer==='local'){
      const {min,max}=frames.get(group+sideOf(mark))
      const low=boneRange.lowerBound.value.fromArray(min)
      const high=boneRange.upperBound.value.fromArray(max)
      if(mark.side==='가운데'){
        high.x=Math.max(Math.abs(low.x),Math.abs(high.x))
        low.x=-high.x
      }
    }
    for(const part of anatomy.children){
      const data=part.userData
      if(data.group==='bone'){
        part.material=layer==='local'?localBone:group==='pelvis'&&data.pelvis?data.pelvis.marked:bone
        part.visible=layer!=='solo'&&layer!=='pair'
        continue
      }
      if(group==='pelvis'){part.visible=false;continue}
      const show=mark.side==='가운데'||data.side===sideOf(mark)
      part.visible=layer==='all'||(show&&(data.group===group||layer==='pair'&&related.includes(data.group)))
      part.material=!show?context:data.group===group?focus:related.includes(data.group)?peer:context
    }
  }
  function paint(mark){
    colors.set(baseColors)
    if(mark){
      const tint=new T.Color()
      for(let i=0;i<points.count;i++){
        const {x,y,z}=getPoint(i)
        const middle=mark.side==='가운데'
        if(!middle&&x*sideOf(mark)<0)continue
        if(!matches(mark,areas[i],zoneAt(mark.key,z,x,y),x,y,z))continue
        const side=middle?1:Math.min(1,Math.abs(x)/.032)
        tint.fromArray(baseColors,3*i).lerp(hot,side*colorStrength(mark.key,mark.zone,Math.abs(x),y,z)).toArray(colors,i*3)
      }
    }
    fabric.tint(mark)
    color.needsUpdate=true
  }
  function show(visible){
    model.visible=visible
    fabric.visible=visible&&!anatomy.visible
  }
  function locate(ray,angle){
    const hit=ray.intersectObjects([model,fabric],false)[0]
    if(!hit)return
    const pos=hit.point,key=classify(Math.abs(pos.x),pos.y,pos.z)
    const side=sideAt(key,pos.x)
    return {pos,key,side,angle,zone:zoneAt(key,pos.z,pos.x,pos.y)}
  }
  return {show,locate,paint,preview,reveal,addDetails,frame,section,centers}
}
