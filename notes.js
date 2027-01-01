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
  if(data.coach&&(data.coach.version!==1||typeof data.coach.reference!=='string'||!note.rows?.some(r=>r[0]===fields.phase&&r[1])))return false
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
function historyKey(rows){
  const data=Object.fromEntries(rows)
  return JSON.stringify([fields.area,fields.activity,fields.phase,fields.conditions].map(k=>data[k]))
}
function dailyHistory(notes){
  const groups=new Map()
  for(const {rows,time,resume} of notes){
    if(!validRows(rows))continue
    const data=Object.fromEntries(rows)
    const area=data[fields.area],task=data[fields.activity],after=data[fields.after]
    if(!area||!task||!after||/^(아직|조건|비교하지|비교하기|별도 동작|더 불편해졌거나)/.test(after)||resume?.otherReference||(data[fields.reference]&&data[fields.reference]!==task))continue
    const key=historyKey(rows)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push({time,after})
  }
  return groups
}
function showNotes(){
  const box=$('notes'),content=$('entries'),message=$('notes-status'),clear=$('clear-notes')
  content.replaceChildren()
  const search=$('note-search')
  search.value=''
  search.hidden=true
  clear.hidden=true
  if(!box.open)box.showModal()
  let notes
  try{notes=readNotes()}catch{
    message.textContent='이 브라우저에서 저장한 기록을 불러올 수 없어요.'
    return
  }
  message.textContent=notes.length?'이 기기에 저장한 메모 '+notes.length+'개입니다. 기록을 열면 다시 공유하거나 같은 동작을 비교할 수 있어요.':'아직 저장한 기록이 없어요. 마지막 화면에서 ‘이 기기에 저장’을 누르면 여기에서 다시 열 수 있어요.'
  clear.hidden=!notes.length
  search.hidden=notes.length<2
  const summary=message.textContent
  search.oninput=()=>{
    const query=search.value.trim().toLocaleLowerCase()
    let found=0
    for(const [index,entry] of [...content.children].entries()){
      entry.hidden=!notes[index].text.toLocaleLowerCase().includes(query)
      if(!entry.hidden)found++
    }
    message.textContent=!query?summary:found?'저장한 기록 '+notes.length+'개 중 '+found+'개를 찾았어요.':'일치하는 기록이 없어요.'
    clear.hidden=!!query||!notes.length
  }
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
  // Records live only in this browser, so a file copy is the only way to move or keep them.
  let backup=box.querySelector('.notes-backup')
  if(!backup){
    backup=document.createElement('div')
    backup.className='notes-backup'
    clear.before(backup)
  }
  backup.replaceChildren()
  const save=bodyText(backup,'button','백업 파일로 저장','lite'),load=bodyText(backup,'button','백업 파일 불러오기','lite')
  const picker=document.createElement('input')
  picker.type='file'
  picker.accept='application/json,.json'
  picker.hidden=true
  backup.append(picker)
  save.hidden=!notes.length
  save.onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify({app:'move-note',version:1,notes})],{type:'application/json'}))
    link.download='move-note-'+new Date().toISOString().slice(0,10)+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    message.textContent='백업 파일을 저장했어요. 위치와 메모가 그대로 들어 있으니 보관에 주의하세요.'
  }
  load.onclick=()=>picker.click()
  picker.onchange=async()=>{
    try{
      const file=picker.files[0]
      if(!file||file.size>2e6)throw Error('size')
      const data=JSON.parse(await file.text())
      if(data?.app!=='move-note'||!Array.isArray(data.notes)||data.notes.length>500)throw Error('format')
      const incoming=data.notes.map(({time,text,rows,resume})=>({time,text,rows,resume}))
      if(incoming.some(n=>!Number.isFinite(n.time)||typeof n.text!=='string'||(n.rows!==undefined&&!validRows(n.rows))))throw Error('format')
      const latest=readNotes(),known=new Set(latest.map(n=>n.time+'/'+n.text))
      const added=incoming.filter(n=>!known.has(n.time+'/'+n.text))
      localStorage.setItem(notesKey,JSON.stringify([...latest,...added].sort((a,b)=>b.time-a.time)))
      showNotes()
      $('notes-status').textContent='백업에서 기록 '+added.length+'개를 가져왔어요.'+(incoming.length-added.length?' 이미 있는 '+(incoming.length-added.length)+'개는 건너뛰었어요.':'')
    }catch{message.textContent='이 파일은 불러올 수 없어요. 무브노트에서 저장한 백업 파일인지 확인해 주세요.'}
  }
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
    if(field('did'))bodyText(heading,'span',field('did'),'saved-participation')
    if(change)bodyText(heading,'strong',change)
    entry.append(heading)
    if(valid){
      const key=historyKey(rows)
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
          if(label===fields.baseline){
            const after=rows.findIndex(([key,v])=>key===fields.after&&easeScores(v))
            if(after!==-1){
              const score=list.querySelectorAll('input')[after]
              score.disabled=!toggle.checked
              if(score.disabled){
                skipped.add(after)
                score.checked=false
              }
            }
          }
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
