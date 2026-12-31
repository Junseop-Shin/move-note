'use strict'
const closing='본인이 기록한 경험입니다. 진단이나 운동 처방으로 사용할 수 없습니다.'
function reportGroups(rows){
  const sections=new Map()
  for(const row of rows){
    const name=noteGroups.find(([,keys])=>keys.some(k=>fields[k]===row[0]))?.[0]||'추가 기록'
    if(!sections.has(name))sections.set(name,[])
    sections.get(name).push(row)
  }
  return [...sections]
}
function noteText(rows){
  const groups=reportGroups(rows).map(([name,items])=>{
    const lines=items.map(([key,value])=>key+'　'+value)
    if(items.length>1)lines.unshift('['+name+']')
    return lines.join('\n')
  })
  return ['내 움직임 메모',...groups,closing].join('\n\n')
}
const noteGroups=[
  ['위치와 상황',['area','activity','phase','conditions','other','directions','first','second','relief']],
  ['살펴본 움직임',['exercise','did','sensation','adjustment','response','decision','involved','targetArea','interest','care','demo','lessons']],
  ['다시 확인한 느낌',['reference','baseline','after','previous']],
  ['다음 행동과 질문',['next','questions']],
  ['전할 말',['note']]
]
function easeScores(value){
  const match=value?.match(/수월함 ([1-5]) → ([1-5]) \/ 5/)
  return match&&[Number(match[1]),Number(match[2])]
}
function renderCard(rows,picture){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const font=' -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
  const ink='#152f33',green='#006957',muted='#486761'
  function wrap(content,width,size){
    ctx.font='600 '+size+'px'+font
    const lines=[]
    for(const block of content.split('\n')){
      let line=''
      for(const word of block.split(/(\s+)/)){
        if(ctx.measureText(line+word).width>width&&line){
          lines.push(line.trimEnd())
          line=''
        }
        if(ctx.measureText(word).width>width){
          for(const ch of word){
            if(ctx.measureText(line+ch).width>width){lines.push(line);line=''}
            line+=ch
          }
        }else line+=line?word:word.trimStart()
      }
      lines.push(line.trimEnd())
    }
    return lines
  }
  const location=rows.find(([key])=>key===fields.area)
  if(!location)picture=null
  const experience=rows.find(([key,value])=>key===fields.did&&['시연만 봤어요','직접 해 봤어요'].includes(value))
  const areaLines=location?wrap(location[1],422,38):[]
  const banner=picture?Math.max(302,areaLines.length*52+116):0
  const remaining=rows.filter(row=>row!==experience&&(!picture||row!==location))
  const entries=reportGroups(remaining).flatMap(([section,items])=>{
    const group=items.length>1&&section!=='전할 말'
    const content=items.map(([key,value])=>{
      const featured=key===fields.after||key===fields.area||key===fields.note
      const scores=key===fields.after&&easeScores(value)
      const stacked=featured||wrap(key,269,30).length>1||value.includes('\n')||wrap(value,548,37).length>2
      const size=featured?40:37
      const lines=wrap(value,stacked?846:548,size)
      const height=(stacked?89:41)+lines.length*(size+14)+(scores?102:0)
      return {key,lines,stacked,size,height,featured,scores}
    })
    if(group)content.unshift({section,height:81})
    return content
  })
  const h=entries.reduce((n,row)=>n+row.height,354+(picture?banner+110:0))
  canvas.width=1080
  canvas.height=h
  function rect(x,y,w,h,color,r=0){
    ctx.fillStyle=color
    ctx.beginPath()
    if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r)
    else ctx.rect(x,y,w,h)
    ctx.fill()
  }
  function text(content,x,y,size,weight,color){
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px'+font
    ctx.fillText(content,x,y)
  }
  rect(0,0,1080,h,'#eaf2ef')
  rect(36,36,1008,h-72,'white',32)
  rect(36,36,1008,182,'#102f36',32)
  rect(36,165,1008,53,'#102f36')
  text('무브노트',108,109,32,800,'#7bead1')
  text('내 움직임 메모',105,178,56,800,'white')
  if(experience){
    rect(642,101,324,78,'#244850',36)
    ctx.textAlign='center'
    text(experience[1],804,152,37,750,'#a5ffe7')
    ctx.textAlign='left'
  }else text(rows.length+'개 항목',811,168,30,600,'#d1eae3')
  let y=235
  if(picture){
    rect(78,y,924,banner,'#e7f5f0',20)
    const width=420,height=width*picture.height/picture.width
    ctx.drawImage(picture,582,y+(banner-height)/2,width,height)
    text(fields.area,116,y+65,28,600,green)
    areaLines.forEach((line,i)=>text(line,116,y+128+i*52,38,700,ink))
    y+=banner+12
  }
  for(const {section,key,lines,stacked,size,height,featured,scores} of entries){
    if(section){
      rect(112,y+23,8,36,green,3)
      text(section,140,y+54,36,800,green)
      y+=height
      continue
    }
    const worse=key===fields.after&&lines[0].startsWith('더 불편')
    const accent=worse?'#9c3f24':green
    if(featured)rect(78,y+4,924,height-8,worse?'#fff1e8':'#eaf7f2',18)
    else rect(112,y,856,2,'#dce8e4')
    text(key,116,y+(stacked?46:59),30,600,featured?accent:muted)
    lines.forEach((line,i)=>{
      const tone=key===fields.directions&&line.endsWith('불편했어요')?'#a34829':
        key===fields.directions&&line.endsWith('편했어요')?green:featured?accent:ink
      text(line,stacked?116:410,y+(stacked?100:60)+(size+14)*i,size,600,tone)
    })
    if(scores){
      const top=y+height-100
      scores.forEach((score,i)=>{
        const x=116+i*448
        text((i?'이후  ':'처음  ')+score+' / 5',x,top+24,27,600,i?accent:muted)
        for(let n=0;n<5;n++)rect(x+78*n,top+44,69,15,n<score?(i?accent:'#73928e'):'#cfdfd9',6)
      })
    }
    y+=height
  }
  if(picture){
    text('BodyParts3D © The Database Center for Life Science · 모델 발췌, 자세와 색상 변경',110,y+34,18,500,muted)
    text('dbarchive.biosciencedbc.jp/en/bodyparts3d/  ·  CC BY 4.0  ·  creativecommons.org/licenses/by/4.0/',110,y+61,17,500,muted)
  }
  text(closing,110,h-74,24,500,muted)
  return canvas
}
function saveCard(rows,picture,canvas=renderCard(rows,picture)){
  const link=document.createElement('a')
  link.href=canvas.toDataURL('image/png')
  link.download='move-note.png'
  link.click()
}
function previewCard(original,illustration){
  const box=bodyText(document.body,'dialog','','card-preview')
  box.setAttribute('aria-labelledby','card-title')
  const header=bodyText(box,'div','','preview-top')
  bodyText(header,'h2','공유 미리보기').id='card-title'
  bodyText(header,'button','닫기').onclick=()=>box.close()
  const tabs=bodyText(box,'div','','preview-tabs')
  const imageTab=bodyText(tabs,'button','이미지')
  const textTab=bodyText(tabs,'button','텍스트')
  const edit=bodyText(box,'div','','share-edit')
  const modes=bodyText(edit,'div','','preview-presets')
  const basic=bodyText(modes,'button','선택한 내용')
  const consult=bodyText(modes,'button','상담용 요약')
  const customize=bodyText(modes,'button','항목 편집')
  const list=bodyText(edit,'div','','share-choices')
  list.hidden=true
  const keys=['area','activity','phase','conditions','directions','exercise','did','sensation','response','adjustment','decision','reference','after','baseline','questions','note']
  const concise=new Set(keys.map(k=>fields[k]))
  const essential=original.filter(([k])=>concise.has(k))
  consult.hidden=!essential.length||essential.length===original.length
  const selected=new Set(original.map(([k])=>k))
  const controls=new Map()
  const help=bodyText(list,'div','이번에 보낼 내용만 고르세요. 기기 기록은 그대로 남아요.')
  for(const [key,value] of original){
    const item=bodyText(list,'label','')
    const input=bodyText(item,'input','')
    input.type='checkbox'
    input.checked=true
    input.setAttribute('aria-label',key+' 전달')
    const desc=bodyText(item,'span','')
    bodyText(desc,'b',key)
    bodyText(desc,'span',value)
    controls.set(key,input)
    input.onchange=()=>{
      if(input.checked)selected.add(key)
      else selected.delete(key)
      const derived=[fields.next,fields.questions]
      if(!input.checked&&!derived.includes(key)&&(key===fields.area||original.some(([k,v])=>derived.includes(k)&&v.includes(value)))){
        let dropped=false
        for(const name of derived){
          if(!selected.delete(name))continue
          controls.get(name).checked=false
          dropped=true
        }
        if(dropped)help.textContent='뺀 항목이 드러날 수 있는 ‘다음에 해 볼 것’과 ‘물어볼 질문’도 함께 뺐어요. 필요하면 다시 켜 주세요.'
      }
      update()
    }
  }
  const pictureLabel=bodyText(list,'label','')
  const include=bodyText(pictureLabel,'input','')
  include.type='checkbox'
  include.checked=!!illustration
  include.onchange=()=>update()
  pictureLabel.append('위치 그림 포함')
  const content=bodyText(box,'div','','preview-scroll')
  const footer=bodyText(box,'div','','preview-info')
  const status=bodyText(footer,'small','')
  status.setAttribute('role','status')
  const zoom=bodyText(footer,'button','크게 보기')
  function magnify(on){
    content.classList.toggle('zoomed',on)
    zoom.setAttribute('aria-pressed',on)
    zoom.textContent=on?'화면에 맞추기':'크게 보기'
    content.scrollLeft=0
  }
  zoom.onclick=()=>magnify(!content.classList.contains('zoomed'))
  const buttons=bodyText(box,'div','','preview-bottom')
  const send=bodyText(buttons,'button','기기 공유')
  const action=bodyText(buttons,'button','','primary')
  let image,picture,file,text,rows,isImage=true,version=0
  function toggleEdit(value){
    list.hidden=!value
    customize.setAttribute('aria-expanded',value)
    customize.textContent=value?'편집 닫기':'항목 편집'
  }
  customize.onclick=()=>toggleEdit(list.hidden)
  function preset(items){
    selected.clear()
    for(const [key] of items)selected.add(key)
    toggleEdit(false)
    update()
  }
  basic.onclick=()=>preset(original)
  consult.onclick=()=>preset(essential)
  function change(value){
    isImage=value
    zoom.hidden=!isImage
    magnify(false)
    if(image)image.hidden=!isImage
    text.hidden=isImage
    imageTab.setAttribute('aria-pressed',isImage)
    textTab.setAttribute('aria-pressed',!isImage)
    status.textContent=rows.length?rows.length+'개 항목 · '+(isImage&&picture?'위치 그림 포함':'위치 그림 없음'):'보낼 항목을 하나 이상 선택해 주세요.'
    send.hidden=!rows.length||(isImage?!file:!navigator.share)
    action.disabled=!rows.length
    action.textContent=isImage?'이미지 저장':'메모 복사'
    content.scrollTop=0
  }
  function update(){
    const token=++version
    file=null
    const score=original.find(([k])=>k===fields.after)
    const suppress=controls.has(fields.baseline)&&!selected.has(fields.baseline)&&easeScores(score?.[1])
    if(suppress)selected.delete(fields.after)
    for(const [key,input] of controls){
      input.disabled=!!suppress&&key===fields.after
      input.checked=selected.has(key)
    }
    help.textContent=suppress?'처음 수월함을 빼서 두 점수가 함께 있는 비교 결과도 뺐어요.':'보낼 항목을 고르세요. 원래 메모는 그대로 남아요.'
    rows=original.filter(([k])=>selected.has(k))
    basic.setAttribute('aria-pressed',rows.length===original.length)
    consult.setAttribute('aria-pressed',rows.length===essential.length&&rows.every(([k])=>concise.has(k)))
    pictureLabel.hidden=!illustration||!selected.has(fields.area)
    picture=!pictureLabel.hidden&&include.checked?illustration:null
    content.replaceChildren()
    image=rows.length?renderCard(rows,picture):null
    if(image){
      image.setAttribute('role','img')
      image.setAttribute('aria-label',(picture?'표시한 부위의 모델과 ':'')+'기록 '+rows.length+'개 항목. 텍스트 탭에서 내용을 읽을 수 있어요.')
      content.append(image)
    }
    text=bodyText(content,'p',rows.length?noteText(rows):'')
    imageTab.disabled=!image
    change(isImage&&!!image)
    if(image&&navigator.share&&navigator.canShare)image.toBlob(blob=>{
      if(!blob||!box.open||token!==version)return
      const png=new File([blob],'move-note.png',{type:'image/png'})
      if(navigator.canShare({files:[png]})){
        file=png
        if(isImage)send.hidden=false
      }
    })
  }
  imageTab.onclick=()=>change(true)
  textTab.onclick=()=>change(false)
  action.onclick=async()=>{
    if(isImage)return saveCard(rows,picture,image)
    try{
      await navigator.clipboard.writeText(text.textContent)
      status.textContent='복사했어요. 전달할 곳에 붙여 넣으세요.'
    }catch{
      window.getSelection().selectAllChildren(text)
      status.textContent='선택된 내용을 직접 복사해 주세요.'
    }
  }
  send.onclick=async()=>{
    if(!rows.length||isImage&&!file)return
    try{await navigator.share(isImage?{files:[file]}:{text:text.textContent})}
    catch(e){if(e.name!=='AbortError')status.textContent='기기 공유가 어려워요. 저장하거나 복사해 주세요.'}
  }
  box.onclose=()=>box.remove()
  box.showModal()
  toggleEdit(false)
  update()
}
function shareActions(box,getRows,status,illustration){
  const group=document.createElement('div')
  group.className='share-actions'
  const fallback=document.createElement('textarea')
  fallback.readOnly=true
  fallback.rows=7
  fallback.hidden=true
  fallback.setAttribute('aria-label','직접 복사할 메모')
  fallback.className='no-print'
  function add(label,run){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=async()=>{
      status.textContent=''
      fallback.hidden=true
      try{await run(getRows())}
      catch(e){if(e.name!=='AbortError')status.textContent='이 기능을 사용할 수 없어요. 메모 복사를 이용해 주세요.'}
    }
    group.append(b)
    return b
  }
  add('메모 복사',async rows=>{
    const text=noteText(rows)
    try{await navigator.clipboard.writeText(text);status.textContent='복사했어요. 전달할 곳에 붙여 넣으세요.'}
    catch{
      fallback.hidden=false;fallback.value=text;fallback.focus();fallback.select()
      status.textContent='선택된 내용을 직접 복사해 주세요.'
    }
  }).className='primary'
  const preview=add('공유 미리보기',rows=>previewCard(rows,illustration?.()))
  preview.setAttribute('aria-haspopup','dialog')
  preview.className='preview-note'
  box.append(preview)
  if(document.createElement('canvas').getContext('2d'))add('이미지 저장',rows=>saveCard(rows,illustration?.()))
  if(box.closest('#panel'))add('인쇄 / PDF',()=>window.print())
  box.append(group,fallback)
  return enabled=>{
    fallback.hidden=true
    fallback.value=''
    preview.disabled=!enabled
    for(const b of group.children)b.disabled=!enabled
  }
}
