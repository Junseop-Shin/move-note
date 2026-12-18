'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {gzipSync}=require('node:zlib')

const assets=path.join(__dirname,'../assets')
const credit='// BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International\n'+
  '// https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html · https://creativecommons.org/licenses/by/4.0/ · Selected, reoriented, quantized and compressed.\n'

function delta(array){
  const values=array.slice()
  for(let i=values.length-1;i>=3;i--)values[i]-=values[i-3]
  return Buffer.from(values.buffer)
}
function writePacks(name,parts,header=credit){
  const files=[]
  let catalog=[],bytes=[],size=0
  function flush(){
    const file=name+'-'+(files.length+1)+'.js'
    const data=gzipSync(Buffer.concat(bytes),{level:6}).toString('base64')
    fs.writeFileSync(path.join(assets,file),header+'document.currentScript.payload = '+JSON.stringify({catalog,data})+'\n')
    files.push(file)
    catalog=[];bytes=[];size=0
  }
  for(const {part,p,n,f} of parts){
    const length=p.byteLength+n.byteLength+f.byteLength
    if(size && size+length>3400000)flush()
    catalog.push({...part,n:p.length/3,k:f.length})
    bytes.push(delta(p),delta(n),delta(f))
    size+=length
  }
  if(size)flush()
  return files
}
function writeSurface(parts,extra){
  const skin=parts[0].part.group==='skin'?writePacks('skin',[parts.shift()]):['skin-1.js']
  if(!fs.existsSync(path.join(assets,skin[0])))throw Error('Build the skin before building details')
  const files={skin,detail:[...writePacks('detail',parts),...writePacks('detail-more',extra)]}
  fs.writeFileSync(path.join(assets,'surface-data.js'),credit+'const surfacePacks = '+JSON.stringify(files)+'\n')
}
function writeAtlas(parts){
  const files=writePacks('atlas',parts)
  fs.writeFileSync(path.join(assets,'anatomy-data.js'),credit+'const atlasPacks = '+JSON.stringify(files)+'\n')
}
module.exports={writeSurface,writeAtlas,writePacks}
