'use strict'
function createSurface(scene,geo) {
  const T=THREE,V=T.Vector3
  const points=geo.getAttribute('position')
  const colors=new Float32Array(points.count*3),regions=[]
  const color=new T.BufferAttribute(colors,3)
  geo.setAttribute('color',color)
  const skin=new T.Color('#c9a58a'),shorts=new T.Color('#365866'),hot=new T.Color('#ed3029')
  function zoneAt(key,z){
    if(key==='thigh')return z>=.089?'front':'back'
    if(key==='shin')return z>=.055?'front':'back'
    if(key==='shoulder')return z>.091?'front':z<.041?'back':'outer'
    return ''
  }
  const shoulderEdge=y=>.113+Math.max(0,1.297-y)*.48-Math.max(0,y-1.305)*.3
  const groinEdge=x=>.798+.54*x
  const groinBase=x=>.704+.31*x
  function colorStrength(key,zone,x,y,z){
    let margin=.024
    if(key==='thigh')margin=Math.min(y-.45,.743-y,Math.abs(z-.089))
    if(key==='shin')margin=Math.min(y-.057,.312-y,Math.abs(z-.055))
    if(key==='shoulder'){
      margin=Math.min(y-1.196,x-shoulderEdge(y))
      if(zone==='front')margin=Math.min(margin,z-.091)
      if(zone==='back')margin=Math.min(margin,.041-z)
      if(zone==='outer')margin=Math.min(margin,z-.041,.091-z)
    }
    if(key==='groin')margin=Math.min(.12-x,groinEdge(x)-y,y-groinBase(x))
    if(key==='abdomen')margin=Math.min(1.084-y,y-groinEdge(x))
    return .8*Math.min(1,Math.max(0,margin/.024))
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
          area.push({side:sign,key,zone:zoneAt(key,z),x,y,z})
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
    const obj=new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}))
    const band=tone.clone().multiplyScalar(.65),tint=new T.Color()
    obj.tint=mark=>{
      area.forEach(({key,side,x,y,z,zone},i)=>{
        const active=mark?.key===key&&(!mark.zone||mark.zone===zone)&&(mark.side==='가운데'||side===sideOf(mark))
        tint.copy(y>=.917?band:tone)
        if(active)tint.lerp(hot,colorStrength(key,zone,x,y,z))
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
    regions.push(region)
    const arm=y>.619&&y<1.39&&ax>armEdge(y)
    const garment=y<.915&&y>.632&&!arm
    if(y<.816&&y>.638&&ax<.06)points.setZ(i,Math.min(z,.10+.06*ax/.06))
    const tone=garment?shorts:skin
    tone.toArray(colors,i*3)
  }
  const fabric=makeShorts(shorts)
  scene.add(fabric)
  const baseColors=colors.slice()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
  const model=new T.Mesh(geo,material)
  scene.add(model)
  const anatomy=new T.Group()
  scene.add(anatomy)
  const sideOf=mark=>mark.side==='오른쪽'?-1:1
  const frames=new Map()
  function addDetails(parts){
    const bone=new T.MeshStandardMaterial({color:0xdec8a5,roughness:.85,side:T.DoubleSide})
    const muscle=new T.MeshStandardMaterial({color:0x00a68a,roughness:.78,side:T.DoubleSide})
    for(const {part:data,geometry} of parts){
      const part=new T.Mesh(geometry,data.group==='bone'?bone:muscle)
      part.userData={group:data.group,side:data.side}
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
  function frame(group,mark){
    const {min,max}=frames.get(group+sideOf(mark))
    const center=min.map((v,i)=>(v+max[i])/2)
    const width=max[0]-min[0],depth=max[2]-min[2]
    if(mark.side==='가운데')center[0]=0
    return {center,span:Math.max(.26,(max[1]-min[1])*1.53,Math.hypot(width,depth)*1.9)}
  }
  function reveal(group,mark){
    anatomy.visible=!!group
    fabric.visible=!group&&model.visible
    for(const part of anatomy.children){
      const data=part.userData
      part.visible=data.group==='bone'||(data.group===group&&(mark.side==='가운데'||data.side===sideOf(mark)))
    }
    material.transparent=!!group
    material.depthWrite=!group
    material.opacity=group?.14:1
    material.needsUpdate=true
  }
  function paint(mark){
    colors.set(baseColors)
    if(mark){
      const tint=new T.Color()
      for(let i=0;i<points.count;i++){
        if(regions[i]!==mark.key)continue
        const {x,y,z}=getPoint(i)
        const middle=mark.side==='가운데'
        if(!middle&&x*sideOf(mark)<0)continue
        if(mark.zone&&zoneAt(mark.key,z)!==mark.zone)continue
        tint.fromArray(baseColors,3*i).lerp(hot,colorStrength(mark.key,mark.zone,Math.abs(x),y,z)).toArray(colors,i*3)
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
    const center=['head','neck','upperback','chest','abdomen','groin','lumbar','hip'].includes(key)&&Math.abs(pos.x)<.033
    const side=center?'가운데':pos.x>0?'왼쪽':'오른쪽'
    return {pos,key,side,angle,zone:zoneAt(key,pos.z)}
  }
  return {show,locate,paint,reveal,addDetails,frame}
}
