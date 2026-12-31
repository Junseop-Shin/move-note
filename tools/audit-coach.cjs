'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8')
const dir='research/2026-12-24-coach-plan/'
const plan=JSON.parse(source(dir+'scenario-map.json'))
const scope=JSON.parse(source(dir+'muscle-scope.json'))
const files=['assets/knowledge','assets/body-guide','assets/wrist-guide','assets/coach-guide','body-poses','body-coach','wrist','coach']
const output=['# 상황별 코칭 구현 대조표','','[사용 방법과 검증 범위](../../docs/coach.md) · [설계 기준](connection-plan.md)','','아래 표는 편집용 자료다. 활동과 연습이 연결된 경우에도 안전 문진과 자세 확인을 거쳐야 한다. 문헌 번호가 같아도 이 조합이 개인에게 효과적이라는 의미는 없다.']
const table=(title,labels,rows)=>{
  output.push('','## '+title,'',labels,'|'+labels.split('|').filter(Boolean).map(()=>'---').join('|')+'|')
  for(const row of rows)output.push('|'+row.map(v=>String(v??'').replaceAll('|',' / ').replaceAll('\n',' ')).join('|')+'|')
}
const bundle=files.map(f=>source(f+'.js')).join('\n')
const context={plan,scope,assert,table,console}
vm.runInNewContext(bundle+'\n'+String.raw`
const paths=coachGuide.paths,parts=bodyGuide.parts
const name=id=>muscles[id].label
const move=id=>bodyGuide.library[id].label
const proposed=new Map(),ordered=[],activity=[],displays=new Set()
let holds=0,unknown=0
for(const row of plan.body){
  const {region,sourceIndex,proposal,id}=row
  const path=paths[id]
  assert.equal(path.activity,row.title)
  for(const branch of path.branches){
    const [kind,clip]=branch.scene.split(':')
    const scene=clips[kind==='base'?clip:'body_'+clip]
    assert(scene&&scene.label,branch.scene)
    if(kind==='body')displays.add(clip)
    if(id==='hip1'||id==='lumbar1')continue
    const target=branch.practice
    activity.push([id,row.title,branch.label,scene.label,target?move(target):'관찰',branch.observe||path.message])
  }
  if(id==='hip1'||id==='lumbar1'){
    for(const [i,phase] of ['앞으로 기울일 때','엉덩이가 의자에서 떨어질 때','몸을 펴는 중'].entries())
      activity.push([id,'의자에서 일어나기',phase,'의자에서 일어서기',i?move('bridge'):'관찰',i?paths.hip1.message:'기울이는 시점과 지지 방식 구분'])
  }
  if(!proposal.practice)continue
  const ref=proposal.practice.slice(5)
  assert(path.branches.some(b=>b.practice===ref),id)
  for(const b of path.branches.filter(b=>b.practice===ref))
    assert.equal([...b.participants].sort().join(),[...proposal.linkedMuscles].sort().join(),id)
  for(const key of proposal.linkedMuscles){
    this.pick={key:region,zone:''}
    const r=regions[region]
    this.answers=[r.observe[0],r.path.second].map(id=>({id,value:'편했어요'}))
    const old={key,index:-1,task:sourceIndex,rejected:new Set()}
    const list=bodyPlan(old).candidates
    assert(list.some(x=>x.id===ref&&x.role==='direct'),id+' '+key)
    const first=list[0].id
    const entry={exercise:ref,activity:row.title,task:id,phase:path.branches.find(b=>b.practice===ref).label,focus:key,force:'편했어요',checks:{}}
    assert(!coachDecision(entry).exercise)
    for(const value of ['불편했어요','잘 모르겠어요']){
      const checks={[ref]:value}
      assert(bodyPlan({...old,checks}).candidates.every(x=>x.id!==ref))
      assert(!coachDecision({...entry,checks}).exercise)
      holds++
    }
    assert.equal(coachDecision({...entry,checks:{[ref]:'편했어요'}}).exercise,ref)
    this.answers.forEach(a=>a.value='잘 모르겠어요')
    assert(!bodyPlan(old).candidates.length)
    unknown++
    const pair=key+'/'+ref
    if(!proposed.has(pair))proposed.set(pair,[])
    proposed.get(pair).push(id)
    ordered.push([id,name(key),move(first),move(ref),first===ref?'유지':'변경',proposal.gate,path.message])
  }
}
assert.equal(ordered.length,66)
assert.equal(ordered.filter(row=>row[4]==='변경').length,25)
assert.equal(holds,132)
assert.equal(unknown,66)
table('공통 42개 상황과 관찰 구간','|ID|상황|순간|시연|조건 충족 시|설명|',activity)
table('기존 첫 후보와 설계안 66건 대조','|상황|검토 근육|기존 첫 후보|코칭 후보|순서|필요한 조건|구분한 이유|',ordered)
const allKeys=new Set(Object.keys(bodyGuide.activities).flatMap(k=>regions[k].nearby))
const pairs=[]
for(const key of allKeys){
  const p=parts[key]
  for(const m of p.mobility.concat(p.strength).filter(m=>bodyPoses[m])){
    const refs=p.studies.filter(study=>bodyGuide.library[m].studies.includes(study))
    const associated=proposed.get(key+'/'+m)||[]
    if(key==='soleus'&&m==='calfBent')associated.push('shin2')
    pairs.push([name(key),move(m),associated.join(' · ')||'기존 상세 탐색',refs.join(' · ')||'공통 번호 없음',p.scope?.[m]||'동작과 근육 참여 설명에 한정'])
  }
}
assert.equal(pairs.length,151)
table('전신 직접 연결 151개','|근육|시범|설계안 연결 또는 용도|공통 PMID|해석 범위|',pairs)
const entries=Object.entries(scope.terms).map(([id,r])=>{
  const entry=coachGuide.extra.find(e=>String(e.term)===id)
  const usage=r.appId?plan.crosswalk.find(k=>k.app===r.appId).scope:entry?'도감 위치만':r.priority==='C'?'범위 보류':r.meshes.length?'좌우 또는 구분 확인 전':'대응 모델 확인 전'
  const link=entry?entry.tasks.join(' · '):r.appId?Object.keys(paths).filter(k=>paths[k].muscles.includes(r.appId)).join(' · '):''
  return [id,r.name,r.appId||'추가 '+r.priority,usage,link||'기본 상황 연결 없음',entry?entry.ids.join(', '):r.scopeNote||'']
})
assert.equal(entries.length,168)
assert.equal(entries.filter(a=>a[3]==='도감 위치만').length,48)
table('기존 87개와 추가 검토 81개','|TA2|이름|기존 ID 또는 순서|사용 범위|관련 활동|도감 ID 또는 제한|',entries)
const motions=Object.entries(plan.scenePolicy).map(([id,policy])=>{
  const k=id.slice(5)
  return [id,move(k),coachGuide.feedback[k]?'조건부 연습':displays.has(k)?'상황 관찰':'상세 탐색에만 유지',policy.why]
})
assert.equal(motions.length,73)
table('기존 전신 시범','|ID|시범|코칭에서의 역할|기존 검토 범위|',motions)
const wrist=plan.wrist.map(row=>{
  const path=wristGuide.contexts[row.sourceKey].paths[row.sourceIndex]
  assert.equal(row.answer,path.label)
  return [row.id,row.answer,path.why,coachGuide.conditions[row.sourceKey]]
})
table('손목 상황 14개','|ID|답변|상황 해석 참고|다시 확인할 조건|',wrist)
const used={'09':'양손 관찰','10':'양손 관찰','11':'개별 지도 후 복습','12':'덤벨 관찰','13':'덤벨 관찰',bench:'벤치프레스 관찰'}
table('기존 손목 시범 20개','|ID|코칭에서의 역할|검토 범위|',plan.wristDemos.map(row=>[row.scene,used[row.scene.split(':')[1]]||'기본 코칭에서 제외',row.limit]))
console.log({pairs:pairs.length,indirect:pairs.filter(r=>r[3]==='공통 번호 없음').length,checks:ordered.length,holds,unknown,entries:entries.length})
`,context)
const report=output.join('\n')+'\n'
if(process.argv.includes('--write'))fs.writeFileSync(path.resolve(__dirname,'..',dir,'implementation.md'),report)
else assert(source(dir+'implementation.md')===report,'Update implementation.md with node tools/audit-coach.cjs --write')
