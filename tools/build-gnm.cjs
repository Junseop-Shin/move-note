'use strict'
// Source: https://google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0
// Use the downloaded Google asset as data, never as executable JavaScript.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const zlib=require('node:zlib')
const assets=path.join(__dirname,'../assets')
const read=name=>fs.readFileSync(path.join(assets,name),'utf8')
const T=vm.runInNewContext(read('three.min.js')+';THREE')
const V=T.Vector3,Q=T.Quaternion
const input=file=>JSON.parse(file.slice(file.indexOf(' = {')+3).trim().replace(/;$/,''))
const source=input(fs.readFileSync(process.argv[2],'utf8'))
assert.equal(source.variant,'body')
assert.equal(source.version,'4.0')
assert.equal(source.numVertices,37105)
assert.equal(source.numDeformationJoints,88)
const {rig}=input(read('model.js'))
const eye=new Uint8Array(source.numVertices)
const inner=decode(source.innerRemap,Uint16Array),region=decode(source.innerRegion,Uint8Array)
inner.forEach((v,i)=>{if(region[i]<=3)eye[v]=Math.max(eye[v],region[i])})
const controlCount=rig.length
const id=name=>rig.findIndex(row=>row[0]===name)
const joint=name=>new V(...rig[id(name)].slice(2))
function decode(data,Type){return new Type(Uint8Array.from(Buffer.from(data,'base64')).buffer)}
const vertices=decode(source.templateVertices,Float32Array)
const joints=decode(source.templateJointPositions,Float32Array)
const indices=decode(source.sparseSkinJoints,Uint8Array)
const weights=decode(source.sparseSkinWeights,Float32Array)
const faces=decode(source.visibleTriangles,Uint16Array)
const names=source.jointNames
const at=name=>new V().fromArray(joints,3*names.indexOf(name))
const controls=[]
const twists=[]
function bind(name,target,rotation=new Q(),destination=joint(target)){
  const index=names.indexOf(name)
  assert(index>=0&&id(target)>=0)
  controls[index]={name:target,rotation,offset:destination.sub(at(name).applyQuaternion(rotation))}
}
function basis(forward,across){
  forward.normalize()
  const normal=forward.clone().cross(across).normalize()
  return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(forward,normal.clone().cross(forward),normal))
}
bind('hips','pelvis')
for(const [key,target,z] of [['spine_1','spine_01',-.02],['spine_2','spine_02',-.006],['spine_3','spine_03',.003],['neck','neck_01',.013],['head','head',.017]]){
  bind(key,target,new Q(),at(key).add(new V(0,0,z)))
}
for(const [side,s] of [['right_','_r'],['left_','_l']]){
  const point=name=>at(side+name)
  const dest=name=>joint(name+s)
  const limb=(from,to,a,b)=>new Q().setFromUnitVectors(point(to).sub(point(from)).normalize(),dest(b).sub(dest(a)).normalize())
  bind(side+'eye','head',new Q(),point('eye').add(new V(0,0,.017)))
  bind(side+'shoulder','clavicle'+s)
  bind(side+'arm','upperarm'+s,limb('arm','elbow','upperarm','lowerarm'))
  bind(side+'elbow','lowerarm'+s,limb('elbow','hand','lowerarm','hand'))
  bind(side+'leg','thigh'+s,limb('leg','knee','thigh','calf'))
  bind(side+'knee','calf'+s,limb('knee','foot','calf','foot'))
  bind(side+'foot','foot'+s)
  bind(side+'toe_base','ball'+s,new Q(),point('toe_base').sub(point('foot')).add(dest('foot')))
  const from=basis(point('hand_middle_1').sub(point('hand')),point('hand_index_1').sub(point('hand_pinky_1')))
  const to=basis(dest('middle_01').sub(dest('hand')),dest('index_01').sub(dest('pinky_01')))
  const rotation=to.multiply(from.invert())
  bind(side+'hand','hand'+s,rotation)
  for(const finger of ['thumb','index','middle','ring','pinky']){
    for(let k=1;k<=4;k++){
      const name='hand_'+finger+'_'+k,target=finger+'_0'+Math.min(3,k)+s
      const p=point(name).sub(point('hand')).applyQuaternion(rotation).add(dest('hand'))
      if(k<4)rig[id(target)].splice(2,3,...p.toArray())
      bind(side+name,target,rotation,p)
    }
  }
}
assert.equal(controls.filter(Boolean).length,64)
// Keep all limb twist bands. The explicit start of a lower limb cancels axial
// rotation baked into the old lowerarm/calf controls before distributing it.
const skin=source.rigControlJointIndices.map((jointIndex,i)=>{
  const target=controls[jointIndex].name
  const driver=source.rigTwistDriverIndices[i]
  const lower=/^(lowerarm|calf)_/.test(target)
  if(driver<0&&!lower)return id(target)
  const child={upperarm:'lowerarm',lowerarm:'hand',thigh:'calf',calf:'foot'}[target.split('_')[0]]+target.slice(-2)
  const fraction=driver<0?0:Math.round(source.rigTwistFractions[i]*4)/4
  const row=rig.length
  twists.push([row,id(target),id(child),fraction,lower])
  rig.push([target+'@'+fraction,id(target),...joint(target).toArray()])
  return row
})
assert.equal(twists.length,32)
const p=new Int16Array(vertices.length),j=new Uint8Array(4*source.numVertices),w=new Uint8Array(j.length)
const point=new V(),sum=new V(),temp=new V()
for(let i=0;i<source.numVertices;i++){
  point.fromArray(vertices,3*i)
  sum.set(0,0,0)
  const values=new Map()
  for(let k=5*i;k<5*i+5;k++){
    if(!weights[k])continue
    const index=indices[k],control=controls[source.rigControlJointIndices[index]]
    temp.copy(point).applyQuaternion(control.rotation).add(control.offset)
    sum.addScaledVector(temp,weights[k])
    values.set(skin[index],(values.get(skin[index])||0)+weights[k])
  }
  const influences=[...values].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=influences.reduce((v,item)=>v+item[1],0)
  let remaining=255
  for(let k=influences.length-1;k>=0;k--){
    j[4*i+k]=influences[k][0]
    const count=k?Math.round(255*influences[k][1]/total):remaining
    w[4*i+k]=count
    remaining-=count
  }
  assert.equal(remaining,0)
  for(const [k,v] of sum.toArray().entries()){
    assert(Math.abs(v*16600)<32767)
    p[3*i+k]=Math.round(v*16600)
  }
}
assert.equal(faces.length%3,0)
assert(faces.every(k=>k<source.numVertices))
const encode=a=>Buffer.from(a.buffer).toString('base64')
const data={model:'GNM Body 4.0',rig,twists,eye:encode(eye),p:encode(p),j:encode(j),w:encode(w),f:encode(faces)}
const output='// Google GNM Body 4.0, Copyright 2026 Google LLC, Apache-2.0. See GNM-LICENSE.txt and MODEL-CREDITS.txt.\n'+
  '// Modified: retargeted to Move Note controls, fixed shape, reduced skin weights, quantized.\n'+
  'document.currentScript.payload = '+JSON.stringify(data)+';\n'
fs.writeFileSync(path.join(assets,'gnm-motion.js'),output)
console.log({controls:controlCount,twistBands:twists.length,vertices:p.length/3,faces:faces.length/3,bytes:Buffer.byteLength(output),gzip:zlib.gzipSync(output).length})
