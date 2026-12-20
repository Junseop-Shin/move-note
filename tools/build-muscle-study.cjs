'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const dir='research/2026-12-14-muscles'
const muscles=read('knowledge/muscle_index.json')
const {regions,studies,purpose}=read('knowledge/muscle_contexts.json')
const locations=read('knowledge/regions.json').filter(r=>r.phase!=='common')
const papers=new Map(read('knowledge/papers.json').map(p=>[p.pmid,p]))
const pairs=new Set(read('knowledge/paper_regions.json').map(p=>p.region+'/'+p.pmid))
const searches=read(dir+'/search.json').queries
const index=read(dir+'/index.json')
const blocked=new Set([...index.excluded,...index.check_notice])
const queries=new Map(searches.map(q=>[q.id,q]))
const hits=new Set(searches.flatMap(q=>q.pmids))
assert.equal(purpose,'editorial_only')
assert.equal(queries.size,index.queries)
assert.equal(hits.size,index.unique_pmids)
assert.equal(searches.reduce((sum,q)=>sum+q.pmids.length,0),index.returned_ids)
assert.equal(queries.size,Object.keys(muscles).length*2)
assert.deepEqual(new Set(locations.map(r=>r.region)),new Set(Object.keys(regions)))
const atlas=new Map()
for(const name of fs.readdirSync('assets').filter(n=>/^atlas-\d+\.js$/.test(n))){
  const {catalog}=JSON.parse(fs.readFileSync('assets/'+name,'utf8').split('payload = ')[1])
  for(const part of catalog)atlas.set(part.file,part)
}
const used=new Set()
for(const [key,m] of Object.entries(muscles)){
  m.queries={}
  for(const track of ['activation','exercise']){
    const q=queries.get(key+'.'+track)
    assert(q&&q.names[0]===m.en&&q.track===track,key)
    m.queries[track]={query:q.pubmed_query,count:q.total}
  }
  for(const ref of m.meshes){
    const obj=atlas.get(ref.file)
    assert(obj&&obj.layer==='muscle'&&!obj.sideReview&&!used.has(ref.file),ref.file)
    assert.equal(obj.id,ref.fma)
    assert.equal(obj.bp,ref.bp)
    assert.equal(obj.name.replace(/\b(left|right) /g,''),ref.part)
    assert.equal(obj.min[0]+obj.max[0]>0?'left':'right',ref.side,ref.file)
    if(ref.side_basis==='name_and_position')assert(obj.name.includes(ref.side+' '))
    else assert(ref.side_basis==='geometry_only'&&obj.min[0]*obj.max[0]>0)
    used.add(ref.file)
  }
}
const linked=new Set()
for(const {region:key,label,phase} of locations){
  const r=regions[key]
  r.label=label
  r.phase=phase
  assert(r.studies.length&&r.structures.length)
  for(const id of r.structures){assert(muscles[id],id);linked.add(id)}
  for(const ids of Object.values(r.subareas))assert(ids.every(id=>r.structures.includes(id)))
  for(const pmid of r.studies){
    assert(pairs.has(key+'/'+pmid)&&studies[pmid],pmid)
    assert(studies[pmid].focus.some(id=>r.structures.includes(id)),pmid)
  }
}
assert.equal(linked.size,Object.keys(muscles).length)
const records=Object.entries(studies)
const review=index.abstract_review
assert.equal(records.length,review.total)
assert.equal(records.filter(([id])=>hits.has(id)).length,review.from_queries)
assert.deepEqual(new Set(records.map(([id])=>id).filter(id=>!hits.has(id))),new Set(review.supplemental_pmids))
assert.deepEqual(new Set(records.flatMap(([,study])=>study.focus)),linked)
for(const [id,study] of records){
  const paper=papers.get(id)
  assert(paper&&!blocked.has(id)&&paper.url==='https://pubmed.ncbi.nlm.nih.gov/'+id+'/',id)
  assert.equal(study.discovery,hits.has(id)?'muscle_search':'supplemental')
  assert.equal(paper.read_level,'abstract')
  const areas=Object.values(regions).filter(r=>r.studies.includes(id))
  if(study.measure==='review')assert(!study.focus.length&&pairs.has('all/'+id))
  else assert(study.focus.length&&study.focus.every(key=>areas.some(r=>r.structures.includes(key))),id)
  for(const [name,parts] of Object.entries(study.parts||{})){
    assert(study.focus.includes(name))
    for(const part of parts)for(const side of ['left','right']){
      assert(muscles[name].meshes.some(m=>m.side===side&&m.part===part),name)
    }
  }
  if(study.fixed_example){
    const example=study.fixed_example
    assert.deepEqual(new Set([...example.left,...example.right]),new Set(study.focus))
  }
  study.paper=paper
}
const data={regions,studies,muscles}
fs.writeFileSync(dir+'/lab-data.js','const muscleStudy = '+JSON.stringify(data)+'\n')
console.log(locations.length,'regions,',linked.size,'muscles,',used.size,'mesh references,',Object.keys(studies).length,'studies,',hits.size,'unique search results')
