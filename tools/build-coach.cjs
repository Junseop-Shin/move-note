'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const data=name=>JSON.parse(read('knowledge/'+name+'.json'))
const guide=JSON.parse(read('assets/body-guide.js').split(/^[^=]*=/)[1])
const paths=data('coach-paths'),feedback=data('coach-feedback')
const all=new Set()
for(const [region,activities] of Object.entries(guide.activities)){
  for(const [title,,keys] of activities){
    const rows=Object.entries(paths).filter(([,r])=>r.activity===title&&r.region===region)
    assert.equal(rows.length,1,region+' '+title)
    const [id,r]=rows[0]
    assert(!all.has(id))
    all.add(id)
    assert(r.branches.length===2&&r.question&&r.message&&r.recheck)
    r.muscles=keys.split(' ')
    for(const b of r.branches){
      assert(b.label&&b.tab&&(b.scene==='base:sit'||b.scene.startsWith('body:')&&guide.library[b.scene.slice(5)]||
        b.scene.startsWith('compare:')&&['hinge','stance','pushOff','hipOpen','stepDown','freeReach','forwardHead','sideStep','trunkFollow'].includes(b.scene.slice(8))),id)
      if(b.focus)assert(guide.parts[b.focus],b.focus)
      if(!b.practice)continue
      const move=guide.library[b.practice]
      assert(move&&guide.overlap[b.practice]&&feedback[b.practice],id)
      const valid=k=>guide.parts[k].mobility.concat(guide.parts[k].strength).includes(b.practice)
      b.participants=r.muscles.filter(valid)
      b.focus=b.participants.find(k=>k===move.focus)||b.participants[0]
      if(id==='shin2'&&b.practice==='calfBent')b.focus='soleus'
      if(!b.participants.includes(b.focus))b.participants.unshift(b.focus)
      assert(b.focus&&valid(b.focus),id)
    }
  }
}
assert.equal(all.size,Object.keys(paths).length)
for(const [id,r] of Object.entries(feedback))assert(r.anchor&&r.other&&r.adjust&&guide.library[id],id)
const wrist=data('wrist-contexts')
const conditions={grasp:'손잡이 크기·무게·시간',twist:'뚜껑 저항·회전 방향',load:'의자 높이와 손 지지',thumb:'기기·받치는 방식·사용한 손',desk:'기기·받침·사용 시간',training:'운동·장비·무게',stiff:'방향·팔꿈치 위치'}
assert.deepEqual(Object.keys(conditions).sort(),Object.keys(wrist).sort())
const extra=data('coach-structures')
const atlas=new Set()
for(const file of fs.readdirSync(path.join(root,'assets')).filter(name=>/^atlas-\d+\.js$/.test(name))){
  const text=read('assets/'+file)
  const list=JSON.parse(text.slice(text.indexOf('payload = ')+10).trim().replace(/;$/,'')).catalog
  for(const part of list)if(part.layer==='muscle')atlas.add(part.file)
}
for(const row of extra){
  assert(row.name&&row.ids.every(id=>atlas.has(id)))
  assert(row.tasks.every(id=>all.has(id)||id in wrist||['rotation','hinge'].includes(id)),row.name)
}
const used=new Set(Object.values(paths).flatMap(path=>path.branches.map(b=>b.practice).filter(Boolean)))
assert.deepEqual(used,new Set(Object.keys(feedback)))
const wrapup=data('coach-wrapup')
assert.deepEqual(Object.keys(wrapup.moves).sort(),Object.keys(feedback).sort())
for(const [id,m] of Object.entries(wrapup.moves))assert(m.setup&&m.feel,id)
const regionIds=new Set(Object.values(paths).map(p=>p.region))
assert.deepEqual(Object.keys(wrapup.regions).sort(),[...regionIds,'wrist'].sort())
const videoData=JSON.parse(fs.readFileSync(path.join(root,'knowledge/coach-videos.json'),'utf8'))
for(const [region,ids] of Object.entries(videoData.regions)){
  assert(wrapup.regions[region],'video region '+region)
  for(const id of ids)assert(videoData.videos[id]?.url.startsWith('https://www.youtube.com/watch?v='+id),'video '+id)
}
const videos={regions:videoData.regions,items:videoData.videos}
assert(wrapup.sources.length&&wrapup.sources.every(([label,url])=>label&&url.startsWith('https://')),'wrapup sources')
for(const [id,r] of Object.entries(wrapup.regions))assert(r.link&&r.ask&&r.chain.length>=3&&r.chain.every(n=>n.length===2),id)
for(const [id,t] of Object.entries(wrapup.tasks)){
  assert(all.has(id)||id in wrist||['rotation','hinge','wheel','turn','circle'].includes(id),id)
  assert(t.watch,id)
}
for(const id of ['hinge','rotation'])assert(wrapup.tasks[id].link&&wrapup.tasks[id].ask,id)
const wristCare=data('wrist').care
for(const id of Object.keys(wrapup.wristMoves))assert(wristCare[id],id)
const output={version:1,paths,feedback,conditions,extra,wrapup:{regions:wrapup.regions,tasks:wrapup.tasks,moves:wrapup.moves,wristMoves:wrapup.wristMoves,sources:wrapup.sources,videos}}
fs.writeFileSync(path.join(root,'assets/coach-guide.js'),'const coachGuide='+JSON.stringify(output)+'\n')
console.log('Coach activities',all.size,'feedback',Object.keys(feedback).length,'additional atlas labels',extra.length)
