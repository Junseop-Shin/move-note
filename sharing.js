'use strict'
const closing='본인이 기록한 경험입니다. 진단이나 운동 처방으로 사용할 수 없습니다.'
function noteText(rows){
  return ['내 움직임 메모',...rows.map(([name,value])=>name+'　'+value),closing].join('\n')
}
function saveCard(rows,picture){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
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
  const entries=rows.map(([key,value])=>[key,wrap(value,860)])
  const h=entries.reduce((n,[,lines])=>n+104+lines.length*51,420+(picture?picture.height+82:0))
  canvas.width=1080
  canvas.height=h
  ctx.fillStyle='#e8f3ed';ctx.fillRect(0,0,1080,h)
  ctx.fillStyle='white';ctx.fillRect(48,48,984,h-96)
  function text(content,x,y,size,weight,color){
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px'+font
    ctx.fillText(content,x,y)
  }
  text('무브노트',104,137,32,800,'#006956')
  text('내 움직임 메모',104,224,56,800,'#143331')
  let y=275
  if(picture){
    ctx.drawImage(picture,104,y)
    y+=picture.height
    text('BodyParts3D © The Database Center for Life Science · 모델 발췌, 자세와 색상 변경',104,y+23,18,500,'#506761')
    text('dbarchive.biosciencedbc.jp/en/bodyparts3d/  ·  CC BY 4.0  ·  creativecommons.org/licenses/by/4.0/',104,y+49,17,500,'#506761')
    y+=82
  }
  for(const [key,lines] of entries){
    ctx.fillStyle='#d8e7e2';ctx.fillRect(104,y,872,2)
    text(key,104,y+51,27,600,'#437267')
    y+=102
    for(const line of lines){text(line,104,y,34,600,'#173431');y+=51}
    y+=2
  }
  text(closing,104,h-97,24,500,'#506761')
  const link=document.createElement('a')
  link.href=canvas.toDataURL('image/png')
  link.download='move-note.png'
  link.click()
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
  if(navigator.share)add('기기 공유',rows=>navigator.share({text:noteText(rows)}))
  add('이미지 저장',rows=>saveCard(rows,illustration?.()))
  if(box.id==='panel')add('인쇄 / PDF',()=>window.print())
  box.append(group,fallback)
  return enabled=>{
    fallback.hidden=true
    fallback.value=''
    for(const b of group.children)b.disabled=!enabled
  }
}
