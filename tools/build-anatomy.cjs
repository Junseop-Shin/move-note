'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { writeAtlas } = require('./pack-meshes.cjs')

const source = process.argv[2]
if (!source) throw Error('Usage: node tools/build-anatomy.cjs <directory with IS-A tables and extracted OBJ files>')
const write = (file, bytes) => fs.writeFileSync(path.join(__dirname, '..', 'assets', file), bytes)
const table = file => fs.readFileSync(path.join(source, file + '.txt'), 'utf8')
  .trim().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const parts = new Map(table('isa_parts_list_e').map(([id, bp, name]) => [id, { id, bp, name, count: 0 }]))
const hierarchy = new Set(table('isa_inclusion_relation_list').map(([parent, , child]) => parent + '/' + child))
const members = new Map()
for (const [id, , file] of table('isa_element_parts')) {
  if (!members.has(file)) members.set(file, [])
  const obj = parts.get(id)
  obj.count++
  members.get(file).push(obj)
}

const layers = {
  bone: [5018,10483,7487,7488],
  muscle: [5022,10474,32558,85453,32555,32557],
  disk: [10446],
  cartilage: [7591],
  tendon: [9721,51061,49071],
  support: [23706,35187,44248,51048,72308],
  tooth: [12516]
}
const directory = {}
function readFiles(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name)
    if (entry.isDirectory()) readFiles(full)
    else if (/^FJ\d+M?\.obj$/.test(entry.name)) directory[entry.name.slice(0,-4)] = full
  }
}
readFiles(source)
// Matching concept and overlapping bounds (within 0.33 mm in this release).
const alternate = {
  FJ2772:'FJ3201', FJ1449M:'FJ2542', FJ1450M:'FJ2543', FJ1450:'FJ2548',
  FJ1465M:'FJ2552', FJ1465:'FJ2553', FJ1453M:'FJ2544', FJ1457M:'FJ2545', FJ1458M:'FJ2546'
}
const review = new Set(['FJ1469','FJ1469M','FJ2742','FJ2754','FJ2780','FJ2798'])
const catalog = []
for (const [file, records] of members) {
  const layer = Object.keys(layers).find(key => records.some(r => layers[key].includes(+r.id.slice(3))))
  if (!layer) continue
  const leaves = records.filter(r => !records.some(child => hierarchy.has(r.id + '/' + child.id)))
  const { id, bp, name } = leaves.sort((a,b) => a.count-b.count || b.name.length-a.name.length)[0]
  if (!directory[file]) throw Error('Missing OBJ ' + file)
  if (Object.values(alternate).includes(file)) continue
  const part = { file, layer, id, bp, name }
  if (review.has(file)) part.sideReview = true
  if (alternate[file]) {
    const alt = alternate[file]
    const bounds = key => fs.readFileSync(directory[key],'utf8').match(/Bounds.+/)[0].match(/-?\d+\.\d+/g).map(Number)
    const other = bounds(alt)
    if (!members.get(alt).some(r => r.id===id) || !bounds(file).every((v,i) => Math.abs(v-other[i])<.34)) {
      throw Error('Review changed geometry for ' + file)
    }
    part.alternate = alt
  }
  catalog.push(part)
}

const colors = {
  bone: ['ead8b8'], muscle: ['b95146','c76451','b7554b','cf715a','ac483e','ba5846'],
  cartilage: ['a7c6c8'], disk: ['82b1bc'], tendon: ['f2e8d2'], support: ['d6d9c7'], tooth: ['fff8ea']
}
const credit = 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International'
const model = {
  asset: { version:'2.0', generator:'Move Note', copyright:credit, extras:{
    source:'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
    license:'https://creativecommons.org/licenses/by/4.0/',
    changes:'Selected IS-A OBJ meshes, omitted overlapping copies, converted from millimeters to meters and Y-up, grouped and colored.'
  }},
  scene:0, scenes:[{name:'BodyParts3D • Move Note',nodes:[]}],
  nodes:[], meshes:[], materials:[], accessors:[], bufferViews:[], buffers:[]
}
const groups = {}, materials = {}
const linear = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055)/1.055, 2.4)
for (const [key, swatches] of Object.entries(colors)) {
  groups[key] = { name:key, children:[] }
  model.scenes[0].nodes.push(model.nodes.push(groups[key])-1)
  for (const color of swatches) {
    const rgb = color.match(/../g).map(hex => linear(parseInt(hex,16)/255))
    materials[color] = model.materials.push({
      name:key + ' ' + color, doubleSided:true,
      pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:0,roughnessFactor:.8}
    }) - 1
  }
}

const binary = [], packed = []
let length = 0
function attribute(data, bounds={}) {
  const vec = data instanceof Float32Array
  const componentType = vec ? 5126 : data instanceof Uint16Array ? 5123 : 5125
  const bytes = Buffer.from(data.buffer)
  const view = {buffer:0,byteOffset:length,byteLength:bytes.length,target:vec ? 34962 : 34963}
  const padding = (4 - bytes.length%4)%4
  binary.push(bytes, Buffer.alloc(padding))
  length += bytes.length + padding
  const bufferView = model.bufferViews.push(view)-1
  return model.accessors.push({bufferView, componentType, count:data.length/(vec?3:1), type:vec?'VEC3':'SCALAR', ...bounds})-1
}

let triangles=0
for (const part of catalog) {
  const text = fs.readFileSync(directory[part.file], 'utf8')
  const src = text.match(/^# Concept ID : (.*)$/m)?.[1]?.trim()
  if (src && src !== part.id) throw Error('Concept mismatch ' + part.file)
  const n = text.match(/^v /gm).length
  const pos = new Float32Array(n*3), normal = new Float32Array(n*3)
  const indices = new (n>65535 ? Uint32Array : Uint16Array)(text.match(/^f /gm).length*3)
  let i=0, j=0, k=0
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) {
      const [,x,y,z] = line.split(' ')
      pos[i++]=x/1000
      pos[i++]=z/1000
      pos[i++]=-y/1000
    } else if (line.startsWith('vn ')) {
      const [,x,y,z] = line.split(' ')
      const norm = Math.hypot(x,y,z)
      if (!(norm>0)) throw Error('Invalid normal ' + part.file)
      normal[j++]=x/norm
      normal[j++]=z/norm
      normal[j++]=-y/norm
    } else if (line.startsWith('f ')) {
      const face = line.trim().split(' ')
      if (face.length!==4) throw Error('Invalid face ' + part.file)
      for (let c=1; c<4; c++) {
        const [v, vn]=face[c].split('//')
        if (v!==vn || !(v>0 && v<=n)) throw Error('Invalid index ' + part.file)
        indices[k++]=v-1
      }
    }
  }
  if (i!==n*3 || j!==i || k!==indices.length || !pos.every(Number.isFinite)) throw Error('Invalid mesh ' + part.file)
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity]
  pos.forEach((x,p) => {
    min[p%3]=Math.min(min[p%3],x)
    max[p%3]=Math.max(max[p%3],x)
  })
  const swatches = colors[part.layer]
  const color = swatches[parseInt(part.file.slice(2))%swatches.length]
  const name = (part.sideReview ? '[check side] ' : '') + part.name + ' • ' + part.file
  const primitive = {
    attributes:{POSITION:attribute(pos,{min,max}), NORMAL:attribute(normal)},
    indices:attribute(indices), material:materials[color]
  }
  const mesh = model.meshes.push({ name, primitives:[primitive] }) - 1
  groups[part.layer].children.push(model.nodes.push({ name, mesh, extras:{ ...part } }) - 1)
  triangles+=k/3

  // Browser copy. Quantize relative to each mesh, retaining the common world coordinates.
  const q = Uint16Array.from(pos,(v,p) => Math.round(65535*(v-min[p%3])/(max[p%3]-min[p%3] || 1)))
  const normals = Int8Array.from(normal, v => Math.round(v*127))
  Object.assign(part, { min,max,color,n,k })
  packed.push({part,p:q,n:normals,f:indices})
}

model.buffers.push({byteLength:length})
const json = Buffer.from(JSON.stringify(model))
const jsonLength = Math.ceil(json.length/4)*4
const header = Buffer.alloc(20+jsonLength+8,32)
header.write('glTF')
header.writeUInt32LE(2,4)
header.writeUInt32LE(header.length+length,8)
header.writeUInt32LE(jsonLength,12)
header.write('JSON',16)
json.copy(header,20)
header.writeUInt32LE(length,20+jsonLength)
header.write('BIN\0',24+jsonLength)
write('anatomy.glb', Buffer.concat([header,...binary]))

writeAtlas(packed)
console.log({meshes:catalog.length, triangles, glb:header.length+length})
