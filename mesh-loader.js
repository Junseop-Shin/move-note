'use strict'
// Classic scripts also work when the HTML is opened directly from a local folder.
function loadAsset(file,priority='auto'){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.fetchPriority=priority
    script.src='assets/'+file
    script.onload=()=>{
      const payload=script.payload
      script.remove()
      if(payload)resolve(payload)
      else reject(Error('Missing model data in '+file))
    }
    script.onerror=()=>{
      script.remove()
      reject(Error('Cannot load '+file))
    }
    document.head.append(script)
  })
}
function binaryBytes(str){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str)
  const raw=atob(str),out=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
  return out
}
async function readMeshes(file,priority){
  return decodeMeshes(await loadAsset(file,priority),file)
}
async function decodeMeshes({catalog,data},file){
  const stream=new Blob([binaryBytes(data)]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer=await new Response(stream).arrayBuffer()
  let offset=0
  function read(Type,count){
    const end=offset+count*Type.BYTES_PER_ELEMENT
    if(end>buffer.byteLength)throw Error('Incomplete mesh in '+file)
    const values=new Type(buffer.slice(offset,end))
    offset=end
    for(let i=3;i<count;i++)values[i]+=values[i-3]
    return values
  }
  const parts=catalog.map(part=>{
    const {n,k,min,max}=part
    const raw=read(min?Uint16Array:Int16Array,3*n)
    const positions=new Float32Array(raw.length)
    for(let i=0;i<raw.length;i++){
      const axis=i%3
      positions[i]=min?min[axis]+raw[i]/65535*(max[axis]-min[axis]):raw[i]/18000
    }
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
    geometry.setAttribute('normal',new THREE.BufferAttribute(read(Int8Array,n*3),3,true))
    geometry.setIndex(new THREE.BufferAttribute(read(n>65535?Uint32Array:Uint16Array,k),1))
    return {part,geometry}
  })
  if(offset!==buffer.byteLength)throw Error('Unexpected mesh size in '+file)
  return parts
}
