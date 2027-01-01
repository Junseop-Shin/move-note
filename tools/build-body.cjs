'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..')
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8'))
const source=name=>read('research/2026-12-16-whole-body/'+name)
const index=read('knowledge/muscle_index'), group=id=>index[id].app_groups[0]||id
const areas=source('regions'),activities=read('knowledge/body-paths')
const moves=source('motions'),guides=source('sources'),videos=source('videos')
const audit=name=>read('research/2026-12-17-all/'+name)
const checked=audit('motions'),report=audit('muscles')
const {context,length}=read('knowledge/body-learning')
const groups=read('knowledge/body-scenes'),scenes={},sections={}
for(const [section,items] of Object.entries(groups)){
  sections[section]=Object.keys(items)
  for(const [id,row] of Object.entries(items)){
    assert(!scenes[id]&&moves[id]&&row.length===4,id)
    scenes[id]=row
  }
}
const studies=Object.fromEntries(audit('focus').map(r=>[r.pmid,[r.design,r.finding,r.limit]]))
const samples=read('research/2026-12-17-wrist/frames').videos
const parts={},library={},refs={}
const lengths={}
for(const [keys,description] of length)for(const key of keys.split(' ')){
  assert(!lengths[key],key)
  lengths[key]=description
}
const muscleFiles=fs.readdirSync(path.join(root,'research/2026-12-16-whole-body/muscles')).filter(f=>f.endsWith('.json'))
const records=muscleFiles.flatMap(file=>source('muscles/'+file.slice(0,-5)))
assert.deepEqual(records.map(r=>r.id).sort(),Object.keys(index).sort())
const byId=new Map(records.map(r=>[r.id,r]))
for(const muscleId of Object.keys(index)){
  const row=byId.get(muscleId)
  const {id,action,landmark,compare,observe,movementOrStretch:mobility,strength,abstractReviews,priorReviews}=row
  for(const key of [...observe,...mobility,...strength])assert(moves[key],key)
  const key=group(id)
  assert(!parts[key])
  const papers=[...new Set([...abstractReviews,...priorReviews])].slice(0,2)
  assert(papers.length&&papers.every(pmid=>/^\d+$/.test(pmid)),key)
  const {primary,studies:ids}=report[id]
  assert(lengths[key]&&ids.includes(primary)&&ids.every(p=>studies[p]),id)
  parts[key]={action,landmark,compare,observe,mobility,strength,papers,length:lengths[key],primary,studies:ids}
}
assert.equal(Object.keys(parts).length,Object.keys(index).length)
for(const [region,r] of Object.entries(areas)){
  if(region==='wrist'||r.recordOnly){assert(!activities[region]);continue}
  assert(activities[region]?.length>=2)
  for(const [title,note,keys,ids] of activities[region]){
    assert(title&&note)
    for(const key of keys.split(' '))assert(r.muscles.map(group).includes(key),region+'/'+key)
    for(const id of ids.split(' '))assert(moves[id],id)
  }
}
for(const [id,row] of Object.entries(moves)){
  const {kind,label,watch,guides:pages,videoLeads}=row
  const ref=pages[0],entry=checked[id]
  const [focus,anchor,caption,contrast]=scenes[id]
  assert.deepEqual(Object.keys(entry.videos).sort(),[...videoLeads].sort())
  assert(parts[focus]&&entry.studies.length&&entry.studies.every(p=>studies[p]),id)
  const exact=videoLeads.find(k=>entry.videos[k]==='일치')
  const variant=videoLeads.find(k=>entry.videos[k]==='변형')
  const replacement=['wristCurl','reverseCurl'].includes(id)?samples.find(s=>s.id===entry.priorWrist[0]):null
  const video=videos[exact]||replacement||videos[variant]
  assert(guides[ref].url.startsWith('https://'))
  if(video){
    assert(video.url.startsWith('https://'))
    for(const [key,status] of Object.entries(entry.videos)){
      if(status==='제외')assert.notEqual(video.url,videos[key].url,id)
    }
  }
  refs[ref]=guides[ref].url
  library[id]={kind,label,watch,ref,focus,anchor,caption,contrast,studies:entry.studies,
    example:video?.url,exampleKind:exact?'형태 비교':replacement?'기구 비교':variant?'자세가 다른 예':'문서 참고',note:entry.review}
}
const {chapters,zones,overlap,landmarks,parts:routes}=read('knowledge/body-routes')
const {review,sources,observationOnly}=read('knowledge/body-review')
const active=new Set(Object.keys(activities).flatMap(id=>areas[id].muscles.map(group)))
assert.equal(active.size,77)
assert.deepEqual(Object.keys(routes).sort(),Object.keys(parts).sort())
for(const [id,url] of Object.entries(sources)){
  assert(library[id]&&url.startsWith('https://'))
  refs[id]=url
  library[id].ref=id
}
for(const [key,[state,id,limit,reuse,paper]] of Object.entries(review)){
  const part=parts[key]
  assert(active.has(key)&&library[id]&&limit&&['new','reuse','observe','hold'].includes(state),key)
  assert(id===reuse||[...part.observe,...part.mobility,...part.strength].includes(id),key+' '+id)
  if(reuse){
    assert(library[reuse]&&!part.mobility.includes(reuse),reuse)
    part.mobility.push(reuse)
  }
  if(paper){
    assert(/^\d+$/.test(paper))
    part.papers=[...new Set([paper,...part.papers])]
  }
  part.review={state,id,limit}
}
for(const [key,part] of Object.entries(parts)){
  for(const field of ['strength','mobility']){
    for(const id of part[field].filter(id=>observationOnly.includes(id)))part.observe.push(id)
    part[field]=part[field].filter(id=>!observationOnly.includes(id))
  }
  const r=routes[key]
  assert(r.start&&r.end&&r.joints&&r.reason&&parts[r.peer]&&chapters[r.chapter],key)
  assert(['order','highlight','pending','observe'].includes(r.policy))
  assert.equal(!!r.order,r.policy==='order')
  assert.equal(!!r.labels,['order','highlight'].includes(r.policy))
  if(r.labels)assert(r.labels.length===3&&r.direction.length===3&&Math.hypot(...r.direction)>0)
  if(r.order)assert(r.order.length===3&&r.order.every(id=>!id||[...part.mobility,...part.strength].includes(id)),key)
  part.route=r
}
for(const [id,names,scope] of read('knowledge/motion-scope')){
  for(const key of names.split(' ')){
    const p=parts[key]
    assert(active.has(key)&&[...p.mobility,...p.strength].includes(id)&&scope,key+' '+id)
    p.scope??={}
    assert(!p.scope[id])
    p.scope[id]=scope
  }
}
for(const [key,comparison] of Object.entries(read('knowledge/movement-comparisons'))){
  const [id,other,reason]=comparison
  const part=parts[key],peer=parts[part.route.peer]
  assert(active.has(key)&&[...part.mobility,...part.strength].includes(id),key)
  assert(other!==id&&library[other]&&reason,key)
  assert([...part.observe,...peer.mobility,...peer.strength].includes(other),key+' '+other)
  part.comparison=comparison
}
for(const [names,checks] of read('knowledge/segment-checks')){
  for(const key of names.split(' ')){
    const part=parts[key],route=part.route
    assert(!route.checks&&route.labels?.length===checks.length,key)
    for(const [id,question] of checks){
      assert([...part.mobility,...part.strength].includes(id)&&question.endsWith('?'),key+' '+id)
    }
    route.checks=checks
  }
}
for(const [key,r] of Object.entries(routes))assert.equal(!!r.labels,!!r.checks,key)
const packs=require('./check-models.cjs')(routes,landmarks)
assert.equal(Object.keys(library).length,73)
assert.equal(Object.keys(lengths).length,87)
assert.equal(Object.values(checked).flatMap(m=>Object.values(m.videos)).filter(v=>v==='제외').length,8)
const guide={parts,activities,library,refs,chapters,zones,overlap,sections,context,studies,packs}
require('./check-routes.cjs')(guide)
const data='const bodyGuide='+JSON.stringify(guide)+'\n'
fs.writeFileSync(path.join(root,'assets/body-guide.js'),data)
console.log('Body guide:',Object.keys(parts).length,'muscles,',Object.keys(library).length,'movements,',Buffer.byteLength(data),'bytes')
