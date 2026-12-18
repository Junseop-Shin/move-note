'use strict'
const byId=id=>document.getElementById(id)
const {regions,studies,muscles}=muscleStudy
let area='chest', side='left', context='26749459', zone='', selected=''
let drawSelection=()=>{}
const scope=()=>regions[area]
const nameOf=id=>muscles[id].ko
const titles=ids=>ids.map(nameOf).join(' · ')
const members=()=>scope().subareas[zone]||scope().structures
const labels={emg:'근전도',mri:'자기공명영상',emg_mri:'근전도와 자기공명영상',mechanics:'호흡 역학 모형',mobility:'가동 범위와 길이 지표',ultrasound_emg:'초음파와 근전도',force_model:'근골격 모형으로 추정'}
function option(parent,text,active,click){
  const button=document.createElement('button')
  button.textContent=text
  button.setAttribute('aria-pressed',String(active))
  button.onclick=click
  byId(parent).append(button)
  return button
}
function link(parent,text,href){
  const a=document.createElement('a')
  a.textContent=text+' ↗'
  a.href=href
  a.target='_blank'
  a.rel='noopener noreferrer'
  byId(parent).append(a)
}
function chooseStudy(id){
  context=id
  selected=zone=''
  update()
}
function update(){
  const r=scope(), s=studies[context]
  const focus=s?s.focus.filter(id=>r.structures.includes(id)):[]
  const fixed=s?.fixed_example&&(!selected||focus.includes(selected))
  const direction=side==='left'?'왼쪽':'오른쪽'
  byId('title').textContent=fixed?'오른쪽 회전 · 양쪽 목':direction+' '+r.label
  byId('legend').textContent=s?'연구에서 살펴본 근육':'주변 근육'
  byId('selection').textContent=r.label+' · 전신 '+Object.keys(regions).length+'개 부위'
  byId('safety').textContent=(r.phase==='record_only'?'공개 앱은 위치만 기록합니다. ':'')+r.boundary
  byId('safety').className=r.phase==='record_only'?'caution':''
  for(const key of ['sides','region-list','contexts','paper','names','zones','source','related'])byId(key).replaceChildren()
  if(!fixed)for(const dir of ['left','right'])option('sides',dir==='left'?'왼쪽':'오른쪽',dir===side,()=>{side=dir;update()})
  for(const [key,item] of Object.entries(regions))option('region-list',item.label,area===key,()=>{
    area=key
    byId('areas').open=false
    chooseStudy('')
  })
  option('contexts','주변 전체',!s,()=>chooseStudy(''))
  for(const pmid of r.studies)option('contexts',studies[pmid].label,pmid===context,()=>chooseStudy(pmid))
  const paper=s?.paper
  byId('type').textContent=s?labels[s.measure]+' · '+paper.year+' · 초록 검토':r.scope+' · 위치 기준'
  byId('focus').textContent=s?titles(focus):r.label+(zone?' '+zone:'')+' 주변 '+members().length+'개 근육'
  byId('finding').textContent=s?paper.finding:'위에서 연구 조건을 선택하면 관련 근육만 강조됩니다. 아래에서 근육 하나를 누르면 따로 볼 수 있습니다.'
  byId('limit').textContent=s?paper.boundary:'강조되지 않은 근육도 동작에 참여할 수 있습니다. 색은 통증 원인이나 활성 강도를 나타내지 않습니다.'
  if(s){
    byId('paper').append(paper.population+' · ')
    link('paper','PubMed '+paper.pmid,paper.url)
  }
  if(r.safety_sources)link('paper','안전 자료',r.safety_sources[0])
  if(Object.keys(r.subareas).length)for(const key of ['',...Object.keys(r.subareas)]){
    option('zones',key||'전체',key===zone,()=>{zone=key;context=selected='';update()})
  }
  for(const id of members()){
    const item=muscles[id]
    const b=option('names',item.ko+(item.meshes.length?'':' · 문헌만'),id===selected,()=>{
      selected=selected===id?'':id
      update()
    })
    b.dataset.focus=focus.includes(id)?'yes':'no'
    b.title=item.en
  }
  if(selected){
    const m=muscles[selected]
    const count=m.queries.activation.count
    byId('source').append(m.en+' · 검색 당시 움직임 관련 '+count.toLocaleString('ko')+'건, 운동 관련 '+m.queries.exercise.count.toLocaleString('ko')+'건. 검토 전 검색 결과입니다. ')
    for(const [key,query] of Object.entries(m.queries))link('source',key==='activation'?'근육과 동작 검색':'운동 연구 검색','https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(query.query))
    if(!m.meshes.length)byId('source').prepend('개별 3D 조각이 없습니다. ')
    for(const [pmid,study] of Object.entries(studies)){
      if(!study.focus.includes(selected))continue
      const key=r.studies.includes(pmid)?area:Object.keys(regions).find(k=>regions[k].studies.includes(pmid))
      const prefix=key===area?'':regions[key].label+' · '
      option('related',prefix+study.label,pmid===context,()=>{
        area=key
        chooseStudy(pmid)
        byId('title').scrollIntoView({block:'nearest'})
      })
    }
  }else byId('source').textContent='근육을 선택하면 영문 명칭과 PubMed 검색식을 볼 수 있습니다. 좌우는 모델 기준입니다.'
  const show=selected?[selected]:(s?focus:members())
  const notes=[]
  if(fixed)notes.push('오른쪽으로 고개를 돌린 연구 예시입니다. 왼쪽 흉쇄유돌근과 오른쪽 두판상근을 함께 살펴보세요.')
  if(s&&focus.length<s.focus.length)notes.push('여러 부위에 걸친 연구입니다. 이 부위에 연결한 근육만 표시합니다.')
  const missing=show.filter(id=>!muscles[id].meshes.length)
  if(missing.length)notes.push('개별 조각 없음 · '+titles(missing))
  if(show.some(id=>muscles[id].meshes.some(m=>m.side_basis==='geometry_only')))notes.push('늑간근 좌우는 위치로 추정했습니다.')
  if(show.includes('digastric'))notes.push('이복근 원자료는 좌우 조각 수가 다릅니다.')
  if(show.some(id=>s?.parts?.[id]))notes.push('연구와 대응하는 갈래만 표시합니다. 연구의 측정 지점과 3D 경계는 다를 수 있어요.')
  byId('model-note').textContent=notes.join(' ')||'드래그로 회전하고 휠로 확대하세요. 연구의 동작 조건과 측정 범위를 함께 확인하세요.'
  drawSelection()
}
async function initializeModel(){
  const canvas=byId('model')
  const T=THREE
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,0.01,12)
  const boneMat=studioMaterial('bone',{color:0xefdcbc,opacity:.72})
  const teal=studioMaterial('muscle',{overlay:'related',color:0x20dfbf})
  const red=studioMaterial('muscle',{overlay:'focus',color:0xff7038})
  const active=new Map(), bones=[]
  const ids=new Set(Object.values(muscles).flatMap(m=>m.meshes.map(v=>v.file)))
  for(let i=0;i<atlasPacks.length;i+=3){
    const groups=await Promise.all(atlasPacks.slice(i,i+3).map(file=>readMeshes(file)))
    for(const {part,geometry} of groups.flat()){
      const bone=part.layer==='bone'||part.layer==='cartilage'
      if(!bone&&!ids.has(part.file)){geometry.dispose();continue}
      if(!bone)muscleFibers(geometry)
      const mesh=new T.Mesh(geometry,bone?boneMat:teal)
      if(bone)bones.push(mesh)
      else active.set(part.file,{mesh,part})
      scene.add(mesh)
    }
    byId('waiting').textContent='해부 자료를 여는 중 · '+Math.min(i+3,atlasPacks.length)+' / '+atlasPacks.length
  }
  if(active.size!==ids.size)throw Error('Missing muscle geometry')
  let yaw=0,pitch=0,zoom=1,span=1,last=''
  const target=new T.Vector3()
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const half=span/zoom/2
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(3).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function reset(){
    yaw=['upperback','lumbar','hip'].includes(area)?Math.PI:(side==='left'?.24:-.24)
    pitch=area==='foot'?-1.05:0
    zoom=1
  }
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    draw()
  }
  function rotate(x,y){
    yaw+=x
    pitch=Math.max(-1.45,Math.min(1.45,pitch+y))
    draw()
  }
  function scale(factor){zoom=Math.min(4,Math.max(.45,zoom*factor));draw()}
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))rotate(-e.movementX*.011,e.movementY*.011)}
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))}
  canvas.onkeydown=e=>{
    const fn={ArrowRight:()=>rotate(.16,0),ArrowLeft:()=>rotate(-.16,0),ArrowUp:()=>rotate(0,.16),ArrowDown:()=>rotate(0,-.16),'+':()=>scale(1.2),'-':()=>scale(1/1.2),Home:()=>{reset();draw()}}[e.key]
    if(fn){e.preventDefault();fn()}
  }
  byId('bones').onclick=()=>{
    const visible=byId('bones').getAttribute('aria-pressed')!=='true'
    bones.forEach(m=>m.visible=visible)
    byId('bones').setAttribute('aria-pressed',String(visible))
    draw()
  }
  byId('in').onclick=()=>scale(1.2)
  byId('out').onclick=()=>scale(1/1.2)
  byId('reset').onclick=()=>{reset();draw()}
  drawSelection=()=>{
    const study=studies[context]
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
    for(const {mesh} of active.values())mesh.visible=false
    for(const id of scope().structures){
      for(const ref of muscles[id].meshes){
        const {mesh,part}=active.get(ref.file)
        const fixed=study?.fixed_example
        const sided=fixed&&study.focus.includes(id)?fixed[ref.side].includes(id):ref.side===side
        if(!sided)continue
        for(let i=0;i<3;i++){
          low[i]=Math.min(low[i],part.min[i])
          high[i]=Math.max(high[i],part.max[i])
        }
        const parts=study?.parts?.[id]
        if(parts&&!parts.includes(ref.part))continue
        mesh.visible=selected?selected===id:(study?study.focus.includes(id):members().includes(id))
        mesh.material=selected?red:teal
      }
    }
    target.set(...low.map((v,i)=>(high[i]+v)/2))
    span=Math.max(.16,high[1]-low[1],high[0]-low[0],high[2]-low[2])*1.45
    if(last!==area+side){reset();last=area+side}
    const displayed=[]
    for(const [file,{mesh}] of active)if(mesh.visible)displayed.push(file)
    canvas.dataset.files=displayed.join(' ')
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  byId('waiting').hidden=true
  resize()
  drawSelection()
}
update()
initializeModel().catch(()=>{
  byId('waiting').textContent='3D를 열 수 없어요. 근육 이름과 연구 자료는 계속 확인할 수 있습니다.'
})
