'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {writeSurface}=require('./pack-meshes.cjs')
const assets = path.join(__dirname,'../assets')
if (!process.argv[2]) throw Error('Usage: node tools/build-surface.cjs <path to IS-A 4.0 FJ2810.obj> or --details')
const detailsOnly=process.argv[2]==='--details'
const source=detailsOnly?'':fs.readFileSync(process.argv[2],'utf8')
if (!detailsOnly && (!source.includes('Concept ID : FMA7163') || !source.includes('File ID : FJ2810'))) throw Error('Unexpected skin model')
const positions=[], normals=[], faces=[]
for (const line of source.split('\n')) {
  const [kind,x,y,z]=line.trim().split(/\s+/)
  if(kind==='v') positions.push(x/1000,z/1000,-y/1000)
  if(kind==='vn') normals.push(+x,+z,-y)
  if(kind==='f') for (const pair of [x,y,z]) {
    const [v,n]=pair.split('//')
    if(v!==n) throw Error('Split normal')
    faces.push(v-1)
  }
}
const parts=[]
function add(id,group,side,p,n,f) {
  if(p.length!==n.length||!p.every(Number.isFinite)||!n.every(Number.isFinite)||!f.every(i=>i>=0&&i<p.length/3)) throw Error(id)
  parts.push({part:{id,group,side},p:Int16Array.from(p,v=>Math.round(v*18000)),
    n:Int8Array.from(n,v=>Math.round(v*127)),f:p.length/3>65535 ? Uint32Array.from(f) : Uint16Array.from(f)})
}
if(!detailsOnly)add('FJ2810','skin',0,positions,normals,faces)
const bytes=fs.readFileSync(path.join(assets,'anatomy.glb'))
const size=bytes.readUInt32LE(12)
const gltf=JSON.parse(bytes.toString('utf8',20,20+size))
function read(ix) {
  const attr=gltf.accessors[ix],view=gltf.bufferViews[attr.bufferView]
  const Type=attr.componentType===5126 ? Float32Array : attr.componentType===5125 ? Uint32Array : Uint16Array
  return new Type(bytes.buffer,bytes.byteOffset+28+size+view.byteOffset,view.byteLength/Type.BYTES_PER_ELEMENT)
}
const groups=new Map()
const exploration=require('../knowledge/exploration.json')
for(const [group,{files=[]}] of Object.entries(exploration.groups)){
  for(const [right,left] of files){
    groups.set(right,{group,side:-1})
    groups.set(left,{group,side:1})
  }
}
const rows=require('../knowledge/motion_structures.json')
for(const {motion,group_id:group,right_file:right,left_file:left} of rows){
  if(motion!=='abduct')continue
  groups.set(right,{group,side:-1})
  groups.set(left,{group,side:1})
}
const additional=new Map()
for(const [id,muscle] of Object.entries(require('../knowledge/muscle_index.json'))){
  for(const {file,side,side_basis,fma} of muscle.meshes){
    if(groups.has(file)){
      if(!muscle.app_groups.includes(groups.get(file).group))throw Error('Check group '+id)
    }else additional.set(file,{group:id,side:side==='left'?1:-1,side_basis,fma})
  }
}
const extra=[]
for(const node of gltf.nodes.filter(n=>n.extras)) {
  const {file,name,layer}=node.extras
  const bone=layer==='bone'&&!/frontal bone|ethmoid|sphenoid|temporal bone|parietal bone|occipital bone|mandible|maxilla|vomer/.test(name)
  const more=additional.get(file)
  const jaw=layer==='bone'&&name.includes('mandible')
  const group=bone||layer==='cartilage'||jaw ? 'bone' : groups.get(file)?.group||more?.group
  if(!group)continue
  if(more){
    const expected=more.side===1?'left':'right'
    if(node.extras.sideReview||layer!=='muscle'||node.extras.id!==more.fma||
       more.side_basis==='name_and_position'&&!name.includes(expected))throw Error('Check additional mesh '+file)
    additional.delete(file)
  }
  if(groups.has(file)){
    const expected=groups.get(file).side===1?'left':'right'
    if(node.extras.sideReview||layer!=='muscle'||!name.includes(expected))throw Error('Check muscle laterality '+file)
    groups.delete(file)
  }
  const mesh=gltf.meshes[node.mesh].primitives[0]
  add(file,group,more?.side??(name.includes('left') ? 1 : name.includes('right') ? -1 : 0),
    read(mesh.attributes.POSITION),read(mesh.attributes.NORMAL),read(mesh.indices))
  if(more||jaw)extra.push(parts.pop())
}
if(groups.size)throw Error('Missing anatomy parts '+[...groups.keys()])
if(additional.size)throw Error('Missing additional meshes '+[...additional.keys()])
writeSurface(parts,extra)
console.log('Packed meshes:',parts.length+extra.length)
