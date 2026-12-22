'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {gunzipSync}=require('node:zlib')
const {writePacks}=require('./pack-meshes.cjs')
const assets=path.join(__dirname,'../assets')
const guide=require('../knowledge/wrist.json')
const demos=require('../knowledge/wrist-demos.json')
const contexts=require('../knowledge/wrist-contexts.json')
const evidence=require('../research/2026-12-16-wrist-links/connections.json')
const observation=require('../knowledge/wrist-observation.json')
const screened=require('../research/2026-12-17-wrist/screening.json')
const {videos}=require('../research/2026-12-17-wrist/frames.json')
for(const [pmid,title] of Object.entries(observation.references)){
  const row=screened.find(p=>p.pmid===pmid)
  if(row?.decision!=='context'||!row.limit||!row.finding)throw Error('Missing wrist evidence '+pmid)
  guide.sources['task_'+pmid]=[title,'https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/']
}
for(const id of Object.keys(guide.muscles)){
  const checks=observation.checks[id]
  if(checks?.length!==3||checks.some(([k,q])=>!guide.directions[k]||!q.endsWith('?')))throw Error('Invalid wrist comparisons '+id)
  if(observation.landmarks[id]?.length!==3)throw Error('Missing wrist landmarks '+id)
}
guide.observation={landmarks:observation.landmarks,segments:observation.segments,checks:observation.checks}
const activityIds=Object.keys(guide.tasks).filter(id=>id!=='unknown')
if(Object.keys(contexts).length!==activityIds.length)throw Error('Unexpected wrist contexts')
for(const id of activityIds){
  const context=contexts[id]
  if(!context?.question||!context.why||!context.focus.every(k=>guide.muscles[k])||
     context.paths.length!==2||!context.links.length||(context.checks||[]).some(k=>!guide.directions[k]&&k!=='curl'))throw Error('Missing wrist context '+id)
  for(const path of context.paths){
    if(!path.label||!path.goal||!path.why||!path.recheck||!path.order.length||
      new Set(path.order).size!==path.order.length||
      !path.order.every(k=>guide.directions[k]||k==='spread'||k==='curl'))throw Error('Invalid wrist path '+id)
  }
  const {studies,views}=observation.contexts[id]
  if(!studies.length||!studies.every(k=>observation.references[k])||views.length!==context.paths.length)throw Error('Missing task review '+id)
  context.paths.forEach((path,i)=>{path.observe=views[i]})
  const sources=new Set(studies.map(k=>'task_'+k))
  for(const key of context.links){
    const link=evidence.links.find(row=>row.id===key)
    if(link?.role!=='movement')throw Error('Expected movement evidence '+key)
    for(const ref of link.sourceIds){
      const {title,url}=evidence.sources[ref]
      const name=Object.keys(guide.sources).find(k=>guide.sources[k][1]===url)||'research_'+ref
      guide.sources[name]??=[title,url]
      sources.add(name)
    }
  }
  context.sources=[...sources]
  delete context.links
}
guide.contexts=contexts
const ids=new Set()
for(const demo of demos.items){
  if(ids.has(demo.id)||new URL(demo.url).protocol!=='https:')throw Error('Check wrist demo '+demo.id)
  const video=videos.find(v=>v.id===demo.id)
  if(video?.url!==demo.url||video.sampleSeconds.length!==5||!video.motion||!video.support)throw Error('Missing wrist video review '+demo.id)
  ids.add(demo.id)
  if(demo.phase.length<2 || !demo.phase.every(v=>v>=0&&v<=1))throw Error('Invalid demo timing')
  if(!demo.directions.every(id=>guide.directions[id]) || (demo.stretchGroup && !guide.directions[demo.stretchGroup]))throw Error('Invalid demo direction')
}
const lessons=require('../knowledge/wrist-lessons.json')
const {studies}=require('../knowledge/muscle_contexts.json')
Object.assign(guide.sources,lessons.sources)
delete lessons.sources
const used=new Set()
for(const group of Object.values(lessons.groups)){
  for(const key of group.items){
    const body=lessons.body[key]
    if(used.has(key)||(!ids.has(key)&&(!body?.steps.length||!lessons.regions[body.region])))throw Error('Invalid wrist lesson '+key)
    used.add(key)
  }
  const references=new Set(group.sources)
  for(const id of group.links||[]){
    const link=evidence.links.find(row=>row.id===id)
    if(!link)throw Error('Missing lesson reference '+id)
    for(const ref of link.sourceIds){
      const {title,url}=evidence.sources[ref]
      const key=Object.keys(guide.sources).find(k=>guide.sources[k][1]===url)||'research_'+ref
      guide.sources[key]??=[title,url]
      references.add(key)
    }
  }
  for(const id of group.studies||[]){
    const key='study_'+id
    guide.sources[key]=[studies[id].label,'https://pubmed.ncbi.nlm.nih.gov/'+id+'/']
    references.add(key)
  }
  group.sources=[...references]
  if(!group.sources.every(k=>guide.sources[k]))throw Error('Unknown lesson source')
}
for(const id of [...ids,...Object.keys(lessons.body)])if(!used.has(id))throw Error('Unreachable wrist lesson '+id)
for(const id of activityIds){
  const [first,second,reason]=lessons.routes[id]||[]
  if(!lessons.groups[first]||!lessons.groups[second]||!reason)throw Error('Missing lesson route '+id)
}
guide.lessons=lessons
const parts=[]
const targets=new Map()
for(const [group,{files}] of Object.entries(guide.muscles)){
  for(const id of files)targets.set(id,group)
}
for(const {groups} of Object.values(guide.directions)){
  if(!groups.every(id=>guide.muscles[id]))throw Error('Missing muscle group')
}
const connected=new Set()
for(const [action,{movement,demo,region,reason}] of Object.entries(guide.connections)){
  if(!guide.directions[action]||!guide.care[movement]||!region||!reason||
    guide.connections[movement]?.movement!==action)throw Error('Invalid wrist connection '+action)
  for(const id of guide.directions[action].groups){
    if(connected.has(id))throw Error('Ambiguous wrist connection '+id)
    connected.add(id)
  }
  if(demo){
    const item=demos.items.find(item=>item.id===demo)
    if(item?.axis!=='pair'||item.stretchGroup!==action||item.directions.length!==1||
      item.directions[0]!==movement||item.weight)throw Error('Invalid paired stretch '+demo)
  }
}
if(connected.size!==Object.keys(guide.muscles).length)throw Error('Incomplete wrist connections')
for(const id of Object.keys(guide.directions)){
  if(guide.care[id]?.direction!==id)throw Error('Missing motion exercise '+id)
}
for(const item of Object.values(guide.care)){
  if(!item.sources.every(id=>guide.sources[id]))throw Error('Missing source')
  if(item.direction&&!guide.directions[item.direction])throw Error('Missing direction')
}
for(const [,url] of Object.values(guide.sources))if(new URL(url).protocol!=='https:')throw Error('Invalid URL')
const files=fs.readdirSync(assets).filter(name=>/^(skin-1|detail(-more)?-\d+|atlas-\d+)\.js$/.test(name))
const catalog=file=>JSON.parse(fs.readFileSync(path.join(assets,file),'utf8').split('document.currentScript.payload = ')[1])
const bones=new Set()
const context=new Set()
const packs=files.filter(name=>!name.startsWith('atlas-'))
for(const file of files.filter(name=>name.startsWith('atlas-'))){
  const count=context.size
  for(const item of catalog(file).catalog){
    if(item.layer==='muscle'&&item.name.includes('left')&&!item.sideReview&&
       item.min[0]>.135&&item.min[1]<1.13&&item.max[1]>.61&&!targets.has(item.file))context.add(item.file)
    if(item.layer==='bone'&&item.name.includes('left')&&item.min[0]>.143&&item.max[1]>.61&&item.min[1]<1.14&&!item.sideReview)bones.add(item.file)
  }
  if(context.size>count)packs.push(file)
}
bones.add('FJ3262')
if(bones.size!==30)throw Error('Check wrist bone catalog')
const upperParts=[],upperGroups=new Set(Object.values(lessons.maps).flat())
for(const file of packs){
  const pack=catalog(file),bytes=gunzipSync(Buffer.from(pack.data,'base64'))
  let offset=0
  function read(Type,count){
    const a=new Type(Uint8Array.from(bytes.subarray(offset,offset+count*Type.BYTES_PER_ELEMENT)).buffer)
    offset+=a.byteLength
    for(let i=3;i<a.length;i++)a[i]+=a[i-3]
    return a
  }
  for(const item of pack.catalog){
    const {min,max,group,n,k}=item
    const id=min?item.file:item.id
    const kind=min?(context.has(id)?'context':null):group==='skin'?'skin':bones.has(id)?'bone':targets.get(id)
    const upper=file.startsWith('detail')&&(group==='bone'||(item.side===1&&upperGroups.has(group)))
    if(!kind&&!upper){offset+=n*9+k*(n>65535?4:2);continue}
    const raw=read(min?Uint16Array:Int16Array,3*n),normal=read(Int8Array,3*n),faces=read(n>65535?Uint32Array:Uint16Array,k)
    if(upper){
      let low=Infinity,high=-Infinity,right=-Infinity
      for(let i=0;i<raw.length;i+=3){
        low=Math.min(low,raw[i+1]);high=Math.max(high,raw[i+1]);right=Math.max(right,raw[i])
      }
      if(group!=='bone'||(high>=1.1*18000&&low<=1.34*18000&&right>.015*18000)){
        upperParts.push({part:{group,id},p:raw,n:normal,f:faces})
      }
    }
    if(!kind)continue
    const pos=min?Int16Array.from(raw,(value,i)=>Math.round(18000*(min[i%3]+value/65535*(max[i%3]-min[i%3])))):raw
    const p=[],ns=[],f=[],used=new Map()
    for(let i=0;i<k;i+=3){
      const tri=faces.subarray(i,i+3)
      if((kind==='skin'||kind==='context'||id==='FJ3262')&&tri.some(j=>{
        const x=pos[3*j]/18,y=pos[3*j+1]/18
        return y>1215||y<618||x<Math.max(158,Math.min(200,200-(y-840)*.20))
      }))continue
      for(const j of tri){
        if(!used.has(j)){
          used.set(j,p.length/3)
          p.push(...pos.subarray(j*3,j*3+3))
          ns.push(...normal.subarray(j*3,j*3+3))
        }
        f.push(used.get(j))
      }
    }
    if(!f.length||used.size>65535)throw Error('Check wrist geometry '+id)
    parts.push({part:{id,group:kind},p:new Int16Array(p),n:new Int8Array(ns),f:new Uint16Array(f)})
    context.delete(id)
    targets.delete(id)
    bones.delete(id)
  }
  if(offset!==bytes.byteLength)throw Error(file)
}
if(targets.size||bones.size||context.size||!parts.some(p=>p.part.group==='context')||parts.filter(p=>p.part.group==='skin').length!==1)throw Error('Incomplete wrist geometry')
for(const group of upperGroups)if(!upperParts.some(({part})=>part.group===group))throw Error('Missing arm muscle '+group)
if(writePacks('wrist-chain',upperParts).length!==1)throw Error('Expected one shoulder pack')
const [file,...rest]=writePacks('wrist',parts)
if(rest.length)throw Error('Expected one wrist pack')
fs.writeFileSync(path.join(assets,'wrist-guide.js'),'const wristGuide='+JSON.stringify(guide)+'\n')
fs.writeFileSync(path.join(assets,'wrist-demos.js'),'const wristDemos='+JSON.stringify(demos)+'\n')
console.log('Wrist:',parts.length,'meshes,',fs.statSync(path.join(assets,file)).size,'bytes')
