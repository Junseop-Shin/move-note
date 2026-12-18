'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {createHash}=require('node:crypto')
const {writePacks}=require('./pack-meshes.cjs')
const root=path.resolve(__dirname,'..')
const supplement=require('../knowledge/supplement.json')
function glb(file,sha){
  const bin=fs.readFileSync(file),offset=20+bin.readUInt32LE(12)
  if(sha)assert.equal(createHash('sha256').update(bin).digest('hex'),sha)
  const {nodes,meshes,accessors,bufferViews}=JSON.parse(bin.toString('utf8',20,offset))
  function read(i){
    const a=accessors[i],v=bufferViews[a.bufferView],n=a.type==='SCALAR'?1:3
    const Type={5120:Int8Array,5122:Int16Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
    const stride=v.byteStride/Type.BYTES_PER_ELEMENT||n
    const data=new Type(bin.buffer,bin.byteOffset+offset+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*stride)
    return Array.from({length:a.count*n},(_,j)=>data[Math.floor(j/n)*stride+j%n])
  }
  return nodes.filter(node=>node.mesh!=null).map(node=>{
    const p=meshes[node.mesh].primitives[0],a=accessors[p.attributes.POSITION]
    const center=a.min.map((v,i)=>(v+a.max[i])/(sha?20000:2))
    return {...node,center,read:()=>({xyz:read(p.attributes.POSITION),normal:read(p.attributes.NORMAL),faces:read(p.indices)})}
  })
}
const atlas=glb(path.join(root,'assets/anatomy.glb')),extra=glb(process.argv[2],supplement.sha256)
const anchors=atlas.filter(n=>n.extras.layer==='bone'&&/hip bone|humerus|rib|lumbar vertebra/.test(n.name))
const offsets=anchors.flatMap(n=>{
  const other=extra.find(o=>o.extras.fma===n.extras.id)
  return other?[n.center.map((v,i)=>v-other.center[i])]:[]
})
assert(offsets.length>=10)
const shift=[0,1,2].map(i=>offsets.map(v=>v[i]).sort((a,b)=>a-b)[Math.floor(offsets.length/2)])
const errors=offsets.map(v=>Math.hypot(...v.map((a,i)=>a-shift[i])))
console.log('Anchors, shift, maximum residual (m)',offsets.length,shift,Math.max(...errors))
assert(Math.max(...errors)<.004)
function firstSpace({xyz,normal,faces},side){
  const parent=Array.from({length:xyz.length/3},(_,i)=>i)
  const find=i=>parent[i]===i?i:parent[i]=find(parent[i])
  const seen=new Map()
  for(const i of parent.slice()){
    const point=xyz.slice(i*3,i*3+3).join(',')
    if(seen.has(point))parent[i]=seen.get(point)
    else seen.set(point,i)
  }
  for(let j=0;j<faces.length;j+=3)for(let k=1;k<=2;k++)parent[find(faces[j+k])]=find(faces[j])
  const islands=new Map()
  for(const i of faces){
    const key=find(i)
    if(!islands.has(key))islands.set(key,new Set())
    islands.get(key).add(i)
  }
  const spaces=[...islands.values()].filter(ids=>ids.size>180).map(ids=>{
    const center=[0,1,2].map(k=>[...ids].reduce((v,i)=>v+xyz[3*i+k],0)/ids.size)
    return {ids,center}
  }).sort((a,b)=>side*(b.center[0]-a.center[0]))
  assert.equal(spaces.length,4)
  const {ids,center}=spaces[0]
  for(const ordinal of ['first','second']){
    const metacarpal=atlas.find(n=>n.name.startsWith((side===1?'left ':'right ')+ordinal+' metacarpal bone'))
    assert(Math.hypot(...center.map((v,i)=>v-metacarpal.center[i]))<.035)
  }
  console.log('First space',side,ids.size,center)
  const map=new Map([...ids].map((id,i)=>[id,i]))
  const select=a=>[...ids].flatMap(i=>a.slice(i*3,i*3+3))
  return {xyz:select(xyz),normal:select(normal),faces:faces.filter(i=>ids.has(i)).map(i=>map.get(i))}
}
const parts=[]
for(const [group,names] of Object.entries(supplement.groups))for(const side of [-1,1]){
  const labels=[names[side===1?1:0]].flat()
  const hand=labels[0].startsWith('FJ')
  const xyz=[],normal=[],faces=[]
  for(const label of labels){
    const node=hand?atlas.find(n=>n.extras.file===label):extra.find(n=>n.name===label)
    assert(node&&node.center[0]*side>0,label)
    const part=hand?firstSpace(node.read(),side):node.read()
    const offset=xyz.length/3
    for(const face of part.faces)faces.push(offset+face)
    for(const v of part.xyz)xyz.push(v)
    for(const v of part.normal)normal.push(v)
  }
  assert(xyz.length===normal.length&&faces.length%3===0&&faces.every(i=>i<65536&&i<xyz.length/3))
  const p=Int16Array.from(xyz,(v,i)=>Math.round((hand?v:v/10000+shift[i%3])*18000))
  const n=Int8Array.from(normal,v=>hand?Math.round(v*127):v)
  parts.push({part:{group,side,id:group+(side===1?'_l':'_r')},p,n,f:Uint16Array.from(faces)})
}
const notice='// Adapted from Écorché / Charleeh, Z-Anatomy / Gauthier Kervyn, BodyExplorer / Johan Bellander, BodyParts3D © The Database Center for Life Science. CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ See MODEL-CREDITS.txt\n'
assert.deepEqual(writePacks('detail-supplement',parts,notice),['detail-supplement-1.js'])
