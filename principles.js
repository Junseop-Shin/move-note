'use strict'
const video=document.querySelector('video')
const play=document.getElementById('play')
const timeline=document.getElementById('timeline')
const bar=document.querySelector('.player')
function updatePlayer(){
  const stopped=video.paused
  play.textContent=stopped?'▶ 재생':'Ⅱ 일시정지'
  play.setAttribute('aria-label',stopped?'동작 재생':'동작 일시정지')
}
function still(){
  bar.hidden=true
  video.hidden=true
}
video.controls=false
bar.hidden=false
video.onplay=video.onpause=updatePlayer
video.onerror=still
let ready
let action=0
function loadClip(){
  if(!ready)ready=(async()=>{
    if(location.protocol!=='file:'){
      const response=await fetch(video.src)
      if(!response.ok)throw Error('Video unavailable')
      video.src=URL.createObjectURL(await response.blob())
    }
    await new Promise((resolve,reject)=>{
      video.onloadedmetadata=resolve
      video.addEventListener('error',reject,{once:true})
      video.load()
    })
  })()
  return ready
}
video.ontimeupdate=()=>{
  if(video.duration)timeline.value=Math.round(100*video.currentTime/video.duration)
}
play.onclick=async()=>{
  const id=++action
  if(!video.paused){video.pause();return}
  try{
    play.textContent='준비 중…'
    await loadClip()
    if(action===id)await video.play()
  }catch(error){if(error.name!=='AbortError')still()}
}
timeline.oninput=async()=>{
  const id=++action
  const fraction=Number(timeline.value)/100
  video.pause()
  updatePlayer()
  try{
    await loadClip()
    if(action===id)video.currentTime=fraction*video.duration
  }catch{still()}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){action++;video.pause();updatePlayer()}
})
