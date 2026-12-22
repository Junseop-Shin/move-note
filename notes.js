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
  if(!data||!Object.hasOwn(regions,data.key))return false
  if(!['가운데','왼쪽','오른쪽'].includes(data.side))return false
  const daily=note.rows?.some(row=>row[0]===fields.activity&&row[1])
  if(data.key==='wrist')return !!daily&&data.side!=='가운데'&&Array.isArray(data.items)&&!data.items.length
  const area=regions[data.key]
  if(!area.path)return false
  const local=locationRoute(data)
  if(!local&&data.zone&&!Object.hasOwn(area.zones||{},data.zone))return false
  const path=area.path
  const allowed=local?[local.first,local.second]:[...area.observe,path.second,path.optional,path.back?.second,path.alternate?.second]
  return Array.isArray(data.items)&&(daily||data.items.length>0)&&data.items.every(item=>
    item&&typeof item.id==='string'&&allowed.includes(item.id)&&typeof item.value==='string')
}
function validRows(rows){
  return Array.isArray(rows)&&rows.length>0&&rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>typeof v==='string'))
}
function dailyHistory(notes){
  const groups=new Map()
  for(const {rows,time,resume} of notes){
    if(!validRows(rows))continue
    const data=Object.fromEntries(rows)
    const area=data[fields.area],task=data[fields.activity],after=data[fields.after]
    if(!area||!task||!after||/^(아직|조건|비교하지|비교하기|별도 동작|더 불편해졌거나)/.test(after)||resume?.otherReference||(data[fields.reference]&&data[fields.reference]!==task))continue
    const key=JSON.stringify([area,task])
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push({time,after})
  }
  return groups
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
  const history=dailyHistory(notes)
  const shown=new Set()
  notes.forEach((note,i)=>{
    const {time,text,rows}=note
    const valid=validRows(rows)
    const area=valid&&rows.find(row=>row[0]==='표시한 위치')
    const entry=document.createElement('details')
    const heading=document.createElement('summary')
    const field=k=>valid&&rows.find(r=>r[0]===fields[k])?.[1]
    bodyText(heading,'span',area?area[1]:'위치를 뺀 메모')
    bodyText(heading,'small',new Date(time).toLocaleString('ko-KR'))
    if(field('activity'))bodyText(heading,'span',field('activity'),'saved-activity')
    const change=field('after')||field('exercise')||field('care')
    if(change)bodyText(heading,'strong',change)
    entry.append(heading)
    if(valid){
      const key=JSON.stringify([field('area'),field('activity')])
      const same=history.get(key)
      if(same?.length>1&&!shown.has(key)&&same[0].time===time){
        shown.add(key)
        const log=bodyText(entry,'div','','saved-log')
        bodyText(log,'strong','같은 상황의 최근 기록')
        for(const item of same.slice(0,4)){
          const row=bodyText(log,'div','')
          bodyText(row,'time',new Date(item.time).toLocaleString('ko-KR',{year:'2-digit',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))
          bodyText(row,'span',item.after)
        }
        bodyText(log,'small','각 시점의 답변이에요. 공유할 내용은 아래에서 확인하세요.')
      }
      if(area&&resumable(note)){
        if(field('activity')){
          const repeat=bodyText(entry,'button','같은 상황 다시 기록','choice daily-repeat')
          repeat.onclick=()=>followUp(note)
        }
        for(const item of note.resume.items){
          const b=document.createElement('button')
          b.className='choice'
          b.textContent=clips[item.id].label+' 다시 기록'
          b.onclick=()=>followUp(note,item)
          entry.append(b)
        }
      }
      const draft=bodyText(entry,'div','','saved-share')
      const status=bodyText(entry,'p','공유할 항목을 고르세요. 저장된 원본은 유지돼요.')
      status.setAttribute('role','status')
      const skipped=new Set()
      const selected=()=>rows.filter((_,n)=>!skipped.has(n))
      const enable=shareActions(draft,selected,status)
      const list=bodyText(entry,'div','','saved-details')
      rows.forEach(([label,value],n)=>{
        const row=bodyText(list,'label','')
        const toggle=document.createElement('input')
        toggle.type='checkbox'
        toggle.checked=true
        toggle.setAttribute('aria-label',label+' 공유에 포함')
        row.append(toggle)
        const item=bodyText(row,'span','')
        bodyText(item,'strong',label)
        bodyText(item,'span',value)
        toggle.onchange=()=>{
          if(toggle.checked)skipped.delete(n)
          else skipped.add(n)
          const count=rows.length-skipped.size
          status.textContent=count?'공유할 항목 '+count+'개 · 저장된 원본은 유지돼요.':'공유할 항목을 하나 이상 선택하세요.'
          enable(count>0)
        }
      })
    }else{
      bodyText(entry,'p',text)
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
