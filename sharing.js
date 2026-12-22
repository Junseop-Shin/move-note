'use strict'
const closing='본인이 기록한 경험입니다. 진단이나 운동 처방으로 사용할 수 없습니다.'
function noteText(rows){
  return ['내 움직임 메모',...rows.map(([name,value])=>name+'　'+value),closing].join('\n')
}
function renderCard(rows,picture){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const font=' -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
  function wrap(text,width){
    ctx.font='600 34px'+font
    const lines=[]
    for(const block of text.split('\n')){
      let line=''
      for(const ch of block){
        if(ctx.measureText(line+ch).width>width){lines.push(line);line=''}
        line+=ch
      }
      lines.push(line)
    }
    return lines
  }
  const entries=rows.map(([key,value])=>{
    const stacked=key.length>9||value.length>27||value.includes('\n')
    const lines=wrap(value,stacked?860:594)
    return {key,stacked,lines,height:(stacked?80:50)+lines.length*48}
  })
  const h=entries.reduce((n,row)=>n+row.height,375+(picture?picture.height+82:0))
  canvas.width=1080
  canvas.height=h
  ctx.fillStyle='#e2f1eb';ctx.fillRect(0,0,1080,h)
  ctx.fillStyle='white';ctx.fillRect(48,48,984,h-96)
  function text(content,x,y,size,weight,color){
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px'+font
    ctx.fillText(content,x,y)
  }
  ctx.fillStyle='#006956';ctx.fillRect(48,48,984,12)
  text('무브노트',104,137,32,800,'#006956')
  text('MOVE NOTE',798,137,24,700,'#407167')
  text('내 움직임 메모',104,224,56,800,'#143331')
  let y=258
  if(picture){
    ctx.drawImage(picture,104,y)
    y+=picture.height
    text('BodyParts3D © The Database Center for Life Science · 모델 발췌, 자세와 색상 변경',104,y+23,18,500,'#506761')
    text('dbarchive.biosciencedbc.jp/en/bodyparts3d/  ·  CC BY 4.0  ·  creativecommons.org/licenses/by/4.0/',104,y+49,17,500,'#506761')
    y+=82
  }
  for(const {key,stacked,lines,height} of entries){
    const accent=key===fields.after||key===fields.activity
    if(accent){
      ctx.fillStyle='#e8f6ee'
      ctx.fillRect(80,y,920,height)
    }
    ctx.fillStyle='#d8e7e2';ctx.fillRect(104,y,872,2)
    text(key,104,y+(stacked?43:60),26,600,'#437267')
    lines.forEach((line,i)=>text(line,stacked?104:367,y+(stacked?90:61)+48*i,34,600,accent?'#025c4f':'#173431'))
    y+=height
  }
  text(closing,104,h-73,24,500,'#506761')
  return canvas
}
function saveCard(rows,picture,canvas=renderCard(rows,picture)){
  const link=document.createElement('a')
  link.href=canvas.toDataURL('image/png')
  link.download='move-note.png'
  link.click()
}
function previewCard(rows,picture){
  const box=document.createElement('dialog')
  box.className='card-preview'
  box.setAttribute('aria-labelledby','card-title')
  const header=bodyText(box,'div','','preview-top')
  bodyText(header,'h2','공유 미리보기').id='card-title'
  bodyText(header,'button','닫기').onclick=()=>box.close()
  const tabs=bodyText(box,'div','','preview-tabs')
  const imageTab=bodyText(tabs,'button','이미지')
  const textTab=bodyText(tabs,'button','텍스트')
  const content=bodyText(box,'div','','preview-scroll')
  const image=renderCard(rows,picture)
  if(!image)imageTab.disabled=true
  const text=bodyText(content,'p',noteText(rows))
  if(image){
    image.setAttribute('role','img')
    image.setAttribute('aria-label',(picture?'표시한 부위의 모델과 ':'')+'기록 '+rows.length+'개 항목. 텍스트 탭에서 내용을 읽을 수 있어요.')
    content.prepend(image)
  }
  const status=bodyText(box,'small','')
  status.setAttribute('role','status')
  const buttons=bodyText(box,'div','','preview-bottom')
  const send=bodyText(buttons,'button','기기 공유')
  const action=bodyText(buttons,'button','','primary')
  let file
  function change(isImage){
    if(image)image.hidden=!isImage
    text.hidden=isImage
    imageTab.setAttribute('aria-pressed',isImage)
    textTab.setAttribute('aria-pressed',!isImage)
    status.textContent=rows.length+'개 항목 · '+(isImage&&picture?'위치 그림 포함':'위치 그림 없음')
    send.hidden=isImage?!file:!navigator.share
    action.textContent=isImage?'이미지 저장':'메모 복사'
    content.scrollTop=0
  }
  imageTab.onclick=()=>change(true)
  textTab.onclick=()=>change(false)
  action.onclick=async()=>{
    if(image&&!image.hidden)return saveCard(rows,picture,image)
    try{
      await navigator.clipboard.writeText(text.textContent)
      status.textContent='복사했어요. 전달할 곳에 붙여 넣으세요.'
    }catch{
      window.getSelection().selectAllChildren(text)
      status.textContent='선택된 내용을 직접 복사해 주세요.'
    }
  }
  send.onclick=async()=>{
    try{await navigator.share(text.hidden?{files:[file]}:{text:text.textContent})}
    catch(e){if(e.name!=='AbortError')status.textContent='기기 공유가 어려워요. 저장하거나 복사해 주세요.'}
  }
  change(Boolean(image))
  box.onclose=()=>box.remove()
  document.body.append(box)
  box.showModal()
  if(image&&navigator.share&&navigator.canShare)image.toBlob(blob=>{
    if(!blob||!box.open)return
    const png=new File([blob],'move-note.png',{type:'image/png'})
    if(navigator.canShare({files:[png]})){
      file=png
      if(!image.hidden)send.hidden=false
    }
  })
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
