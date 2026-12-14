'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const tables={
  regions:'region label search_terms phase',
  motions:'motion label source_url scope',
  region_motions:'region motion role ordinal state',
  structures:'region fma mesh_id structure_en',
  motion_structures:'motion region group_id fma right_file left_file source_url',
  papers:'pmid year title url study_group design scope population finding boundary review_state checked_on',
  paper_regions:'region pmid'
}
const rows={}
for(const [table,columns] of Object.entries(tables)){
  rows[table]=JSON.parse(fs.readFileSync(path.join(root,'knowledge',table+'.json'),'utf8'))
  for(const row of rows[table]){
    for(const key of columns.split(' ')){
      const value=row[key]
      if(value==null||value===''||/[\r\n\t]/.test(value))throw Error('Invalid '+table+'.'+key)
    }
    const link=row.source_url||row.url
    if(link&&new URL(link).protocol!=='https:')throw Error('Expected HTTPS in '+table)
  }
}
function unique(table,fields){
  const keys=new Set()
  for(const row of rows[table]){
    const id=fields.map(key=>row[key]).join('/')
    if(keys.has(id))throw Error('Duplicate '+table+': '+id)
    keys.add(id)
  }
  return keys
}
const locations=unique('regions',['region'])
const animations=unique('motions',['motion'])
const structures=unique('structures',['region','fma'])
const papers=unique('papers',['pmid'])
unique('region_motions',['region','role','ordinal'])
unique('region_motions',['region','role','motion'])
unique('motion_structures',['motion','region','fma'])
unique('paper_regions',['region','pmid'])
for(const {region,motion,pmid} of Object.values(rows).flat()){
  if(region&&!locations.has(region))throw Error('Unknown region '+region)
  if(motion&&!animations.has(motion))throw Error('Unknown motion '+motion)
  if(pmid&&!papers.has(pmid))throw Error('Unknown PMID '+pmid)
}
for(const {region,fma} of rows.motion_structures){
  if(!structures.has(region+'/'+fma))throw Error('Missing structure '+fma)
}
const clips=Object.create(null),regions=Object.create(null)
for(const {motion,label,description,phases,source_url,scope} of rows.motions){
  if(!description||!Array.isArray(phases))throw Error('Missing description or phases for '+motion)
  clips[motion]={label,description,phases,url:source_url,scope}
}
for(const {region,label,phase,zones} of rows.regions){
  if(phase!=='common')regions[region]={label,zones,observe:[],example:[]}
}
for(const {region,motion,ordinal,role,state} of rows.region_motions.slice().sort((a,b)=>a.ordinal-b.ordinal)){
  const group=regions[region]
  if(!group||!['observe','example'].includes(role)||!Number.isInteger(ordinal)||state!=='mock'){
    throw Error('Invalid preview relation '+region+'/'+motion)
  }
  if(role==='observe'&&!clips[motion].phases.length)throw Error('Missing phases for '+motion)
  group[role].push(motion)
}
for(const {region,phase} of rows.regions){
  if(phase==='common')continue
  const {observe,example}=regions[region]
  if(phase==='record_only' ? observe.length||example.length : observe.length!==(region==='shoulder'?2:1)||!example.length){
    throw Error('Invalid flow for '+region)
  }
}
const {paths,groups}=require('../knowledge/exploration.json')
const muscles={}
for(const [name,{label,description,yaw,files}] of Object.entries(groups)){
  if(!label||!description||!Number.isFinite(yaw)||(!files?.length&&!rows.motion_structures.some(r=>r.group_id===name)))throw Error('Missing anatomy for '+name)
  muscles[name]={label,description,yaw}
}
for(const [key,region] of Object.entries(regions)){
  const path=paths[key]
  if(!region.observe.length){
    if(path)throw Error('No movement allowed for '+key)
    continue
  }
  if(!path||region.observe[1]&&region.observe[1]!==path.second)throw Error('Check comparisons for '+key)
  if(path.alternate&&!clips[region.observe[0]].phases.includes(path.alternate.phase))throw Error('Check phase for '+key)
  if(path.back&&!region.zones?.back)throw Error('Missing back zone for '+key)
  for(const variant of [path,path.back,path.alternate].filter(Boolean)){
    const {second,why,muscles:items}={...path,...variant}
    if(!clips[second]?.phases.length||second===region.observe[0]||!why||!items.length||items.some(k=>!muscles[k]))throw Error('Invalid comparison for '+key)
  }
  region.path=path
}
const review=require('../research/2026-12-14/motion-review.json')
const references={}
if(review.clinical_approval!==false||review.purpose!=='editorial_only')throw Error('Check review scope')
for(const {region,motion,role,fit,pmids} of review.links){
  const key=[region,role,motion].join('/')
  if(references[key]||!regions[region]?.[role]?.includes(motion)||pmids.some(id=>!papers.has(id)))throw Error('Invalid review '+key)
  if(!['related','program','mismatch','gap'].includes(fit)||(fit==='gap')!==!pmids.length)throw Error('Check review '+key)
  references[key]={fit,pmids}
}
if(Object.keys(references).length!==rows.region_motions.length)throw Error('Review missing for a preview link')
const {library,guides}=require('../knowledge/practice.json')
for(const id of animations){
  const guide=guides[id]
  if(!guide?.goal||!guide.position||guide.steps.length!==3||guide.steps.some(text=>!text))throw Error('Missing guidance for '+id)
  clips[id].guide=guide
}
for(const [key,ids] of Object.entries(library)){
  const group=regions[key]
  if(!group?.observe.length)throw Error('No library allowed for '+key)
  const reviewed=group.example.filter(id=>references[key+'/example/'+id].fit!=='gap')
  group.practice=[...reviewed,...ids]
  if(new Set(group.practice).size!==group.practice.length||group.practice.some(id=>!animations.has(id)||references[key+'/example/'+id]?.fit==='gap'))throw Error('Check practice choices for '+key)
}
for(const [key,group] of Object.entries(regions)){
  if(group.observe.length&&!group.practice?.length)throw Error('Missing practice choices for '+key)
}
const output='// Generated app data. Edit knowledge/*.json and run node tools/build-knowledge.cjs\n'+
  'const {regions,clips,muscles,references} = '+JSON.stringify({regions,clips,muscles,references})+'\n'
fs.writeFileSync(path.join(root,'assets/knowledge.js'),output)
console.log('App:',Object.keys(regions).length,'regions,',animations.size,'motions,',rows.region_motions.length,'links,',Buffer.byteLength(output),'bytes')

// Optional export for the original research queries. Only reference IDs and review categories go to the browser.
if(process.argv.includes('--tables')){
  for(const [name,columns] of Object.entries(tables)){
    const fields=columns.split(' ')
    const lines=[fields,...rows[name].map(row=>fields.map(key=>row[key]))]
    fs.writeFileSync(path.join(root,'data',name+'.tsv'),lines.map(line=>line.join('\t')).join('\n')+'\n')
  }
}
