'use strict'
const notesKey='move-note.saved.v1'
function readNotes(){
  const notes=JSON.parse(localStorage.getItem(notesKey)??'[]')
  if(!Array.isArray(notes)||notes.some(n=>!n||!Number.isFinite(n.time)||typeof n.text!=='string'))throw Error('Invalid notes')
  return notes
}
function storeNote(rows,resume){
  const notes=readNotes()
  notes.unshift({time:Date.now(),text:noteText(rows),rows,resume})
  localStorage.setItem(notesKey,JSON.stringify(notes))
}
function resumable(note){
  const data=note.resume
  if(!data||!Object.hasOwn(regions,data.key)||!regions[data.key].path)return false
  if(!['가운데','왼쪽','오른쪽'].includes(data.side))return false
  const area=regions[data.key]
  const local=locationRoute(data)
  if(!local&&data.zone&&!Object.hasOwn(area.zones||{},data.zone))return false
  const path=area.path
  const allowed=local?[local.first,local.second]:[...area.observe,path.second,path.optional,path.back?.second,path.alternate?.second]
  return Array.isArray(data.items)&&data.items.length>0&&data.items.every(item=>
    item&&typeof item.id==='string'&&allowed.includes(item.id)&&typeof item.value==='string')
}
function showNotes(){
  const box=$('notes'),content=$('entries'),message=$('notes-status'),clear=$('clear-notes')
  content.replaceChildren()
  clear.hidden=true
  if(!box.open)box.showModal()
  let notes
  try{notes=readNotes()}catch{
    message.textContent='이 브라우저에서 저장한 기록을 불러올 수 없어요.'
    return
  }
  message.textContent=notes.length?'이 기기에 저장한 메모 '+notes.length+'개입니다. 기록을 열면 다시 공유하거나 같은 동작을 비교할 수 있어요.':'아직 저장한 기록이 없어요. 마지막 화면에서 ‘이 기기에 저장’을 누르면 여기에서 다시 열 수 있어요.'
  clear.hidden=!notes.length
  function remove(i){
    if(!confirm(i===undefined?'저장한 기록을 모두 삭제할까요?':'이 기록을 삭제할까요?'))return
    try{
      const latest=readNotes()
      if(i!==undefined){
        const index=latest.findIndex(note=>note.time===notes[i].time&&note.text===notes[i].text)
        if(index!==-1)latest.splice(index,1)
      }
      if(i===undefined||!latest.length)localStorage.removeItem(notesKey)
      else localStorage.setItem(notesKey,JSON.stringify(latest))
      showNotes()
    }catch{message.textContent='삭제하지 못했어요. 이 브라우저의 저장 권한을 확인해 주세요.'}
  }
  clear.onclick=()=>remove()
  notes.forEach((note,i)=>{
    const {time,text,rows}=note
    const valid=Array.isArray(rows)&&rows.length>0&&rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>typeof v==='string'))
    const area=valid&&rows.find(row=>row[0]==='표시한 위치')
    const entry=document.createElement('details')
    const heading=document.createElement('summary')
    heading.textContent=(area?area[1]+' · ':'')+new Date(time).toLocaleString('ko-KR')
    const body=document.createElement('p')
    body.textContent=text
    entry.append(heading,body)
    if(valid){
      if(area&&resumable(note)){
        for(const item of note.resume.items){
          const b=document.createElement('button')
          b.className='choice'
          b.textContent=clips[item.id].label+' 다시 기록'
          b.onclick=()=>followUp(note,item)
          entry.append(b)
        }
      }
      shareActions(entry,()=>rows,message)
    }else{
      const copy=document.createElement('button')
      copy.textContent='메모 복사'
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(text);message.textContent='복사했어요.'}
        catch{message.textContent='메모 내용을 직접 선택해 복사해 주세요.'}
      }
      entry.append(copy)
    }
    const del=document.createElement('button')
    del.className='lite danger'
    del.textContent='이 기록 삭제'
    del.onclick=()=>remove(i)
    entry.append(del)
    content.append(entry)
  })
}
