'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const source=['assets/knowledge','body-poses','body-coach'].map(name=>fs.readFileSync(path.join(root,name+'.js'),'utf8')).join('\n')
module.exports=function validate(bodyGuide){
  const stats={order:0,highlight:0,observe:0,pending:0},samples={},covered=new Set(),seen=new Set()
  const context={bodyGuide,assert,stats,samples,covered,seen}
  vm.runInNewContext(source+'\n'+String.raw`
  this.poses=bodyPoses
  const usedStudies=new Set()
  const sceneIds=Object.keys(bodyScenes).sort()
  assert.equal(sceneIds.length,73)
  assert.deepEqual(Array.from(Object.values(bodyGuide.sections).flat()).sort(),sceneIds)
  assert.deepEqual(Array.from(Object.keys(bodyGuide.library)).sort(),sceneIds)
  for(const [id,move] of Object.entries(bodyGuide.library)){
    assert(bodySteps[id]&&move.anchor&&move.caption&&move.contrast&&move.note,id)
    assert(bodyGuide.parts[move.focus]&&muscles[move.focus].modeled,id)
    assert(Object.values(regions).some(r=>r.nearby.includes(move.focus)),id)
    assert(clips['body_'+id].url.startsWith('https://'),id)
    for(const pmid of move.studies)usedStudies.add(pmid)
  }
  assert.equal(Object.keys(studyPoses).length,7)
  assert.equal(Object.keys(bodyGuide.context).length,15)
  for(const k of [...Object.keys(bodyGuide.activities),'wrist']){
    const [pmid,text]=bodyGuide.context[k]
    assert(/^\d+$/.test(pmid)&&text,k)
  }
  assert.equal(Object.keys(bodyGuide.overlap).length,Object.keys(bodyPoses).length)
  for(const [id,keys] of Object.entries(bodyGuide.overlap)){
    assert(bodyPoses[id]&&keys.every(key=>clips[key]),id)
  }
  for(const [key,ids] of Object.entries(bodyGuide.zones)){
    const [region]=key.split('.')
    assert(ids.every(id=>regions[region].nearby.includes(id)),key)
  }
  for(const [region,tasks] of Object.entries(bodyGuide.activities)){
    const r=regions[region]
    for(const key of r.nearby){
      const part=bodyGuide.parts[key],{policy,labels,order}=part.route
      if(!seen.has(key))stats[policy]++
      seen.add(key)
      if(labels)assert(muscles[key].modeled,key)
      const direct=[...part.mobility,...part.strength].filter(id=>bodyPoses[id])
      if(direct.length===1)assert.equal(part.comparison?.[0],direct[0],key)
      for(const id of direct){
        const shared=bodyGuide.library[id].studies.some(k=>part.studies.includes(k))
        assert(shared||part.scope?.[id],key+' '+id+' missing review')
      }
      if(order)for(const id of order.filter(Boolean))assert(bodyPoses[id],id)
      for(const zone of region==='hip'?['','crease']:Object.keys(r.zones||{'':1})){
        this.pick={key:region,zone}
        const inner=['inner','proximal'].includes(zone)
        const first=inner?'body_squeeze':r.observe[0]
        const second=inner?'body_groinStretch':zone==='crease'?'body_squeeze':zone==='back'&&r.path.back?r.path.back.second:r.path.second
        for(const task of [-1,...tasks.keys()]){
          const state={key,index:-1,task,rejected:new Set()}
          this.answers=[first,second].map(id=>({id,value:'편했어요'}))
          const list=bodyPlan(state).candidates
          assert(list.length,key)
          for(const {id,role} of list){
            assert(bodySteps[id]&&clips['body_'+id].url.startsWith('https://'),id)
            if(policy==='observe')assert.equal(role,'observe')
            covered.add(id)
            for(const value of ['불편했어요','잘 모르겠어요','끝 자세에서 불편했어요','힘을 주거나 버틸 때 불편했어요']){
              const checks={[id]:value}
              const next=bodyPlan({...state,checks,goal:'strength'})
              assert(next.candidates.every(c=>c.id!==id&&!bodyHeld({checks},c.id)),id)
              if(value.startsWith('힘을'))assert(next.candidates.every(c=>bodyGuide.library[c.id].kind!=='strength'),id)
            }
            if(role!=='observe'){
              const next=bodyPlan({...state,checks:{[id]:'편했어요'}})
              assert.equal(next.candidates[0].id,id)
            }
          }
          if(labels){
            for(const [index,[id]] of part.route.checks.entries()){
              assert(bodyPoses[id],key+' '+id)
              const confirmed=bodyPlan({...state,index,checks:{[id]:'편했어요'}})
              assert.equal(confirmed.candidates[0].id,id)
              for(const value of ['불편했어요','잘 모르겠어요']){
                const held=bodyPlan({...state,index,checks:{[id]:value}})
                assert(held.blocked.includes(id)&&!held.candidates.some(c=>c.id===id),key+' '+id)
              }
            }
            const sequence=[0,1,2].map(index=>bodyPlan({...state,index}).candidates[0].id)
            if(order){
              order.forEach((id,i)=>{if(id)assert.equal(sequence[i],id,key)})
              if(new Set(sequence).size>1&&!samples[key])samples[key]={region,zone,task,sequence}
            }else assert(sequence.every(id=>id===list[0].id),key)
          }
          state.rejected=new Set(list.map(c=>c.id))
          assert.equal(bodyPlan(state).candidates.length,0)
          state.rejected.clear()
          for(const a of answers){
            a.value='잘 모르겠어요'
            assert(bodyPlan(state).candidates.every(c=>!bodyGuide.overlap[c.id].includes(a.id)))
          }
          assert.equal(bodyPlan(state).candidates.length,0)
        }
      }
    }
  }
  for(const key of Object.keys(bodySegments))assert(samples[key],key)
  assert.equal(Object.keys(bodyGuide.parts).length,87)
  for(const [key,part] of Object.entries(bodyGuide.parts)){
    assert(part.length&&part.action&&part.route.joints&&bodyGuide.parts[part.route.peer],key)
    assert(muscles[key].modeled,key)
    for(const pmid of part.studies)usedStudies.add(pmid)
    if(!seen.has(key))assert.equal(part.route.policy,'observe')
    if(part.review)assert(part.papers.length&&bodyPoses[part.review.id])
  }
  assert.equal(usedStudies.size,78)
  for(const pmid of usedStudies)assert(bodyGuide.studies[pmid]?.every(Boolean),pmid)
`,context)
  assert.equal(seen.size,77)
  assert.equal(covered.size,Object.keys(context.poses).length)
  console.log('Common paths',stats,'reachable scenes',covered.size)
  return samples
}
if(require.main===module)module.exports(vm.runInNewContext(fs.readFileSync(path.join(root,'assets/body-guide.js'),'utf8')+'\nbodyGuide'))
