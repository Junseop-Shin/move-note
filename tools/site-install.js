'use strict'
if(location.protocol==='https:'||location.protocol==='http:'){
  const manifest=document.createElement('link')
  manifest.rel='manifest'
  manifest.href='app.webmanifest'
  document.head.append(manifest)
  const entry=document.createElement('button')
  entry.textContent='홈 화면과 오프라인'
  document.querySelector('.info-links').append(entry)
  entry.onclick=()=>{
    viewer?.pause()
    wristModel?.pause()
    const advice=document.getElementById('advice')
    advice.innerHTML='<h2 id="info-title">홈 화면에서 열기</h2><p>휴대폰 브라우저의 공유 또는 메뉴에서 ‘홈 화면에 추가’나 ‘앱 설치’를 선택하세요. 기기와 브라우저에 따라 메뉴가 다를 수 있어요.</p><h2>인터넷 없이 사용하기</h2><p>전신 해부 보기까지 포함해 약 68MB의 앱 파일을 이 브라우저에 저장해요. 답변이나 메모는 포함되지 않습니다. 브라우저가 저장 공간을 비우면 다시 준비해야 할 수 있어요.</p>'
    const b=document.createElement('button')
    b.className='choice'
    b.textContent='오프라인 사용 준비'
    const status=document.createElement('p')
    status.setAttribute('role','status')
    advice.append(b,status)
    document.getElementById('info').showModal()
    if(!isSecureContext||!navigator.serviceWorker){
      b.hidden=true
      status.textContent='오프라인 설치는 이 주소나 브라우저에서 지원하지 않습니다.'
      return
    }
    b.onclick=async()=>{
      b.disabled=true
      status.textContent='앱 파일을 저장하고 있어요. 완료될 때까지 이 탭을 열어 두세요.'
      try{
        const registration=await navigator.serviceWorker.register('./offline.js')
        const worker=registration.installing
        if(worker){
          await new Promise((resolve,reject)=>{
            function check(){
              if(worker.state==='redundant')reject(Error('Install failed'))
              if(['installed','activating','activated'].includes(worker.state))resolve()
            }
            worker.addEventListener('statechange',check)
            check()
          })
        }
        await navigator.serviceWorker.ready
        status.textContent=registration.waiting?'업데이트를 저장했어요. 앱 창을 모두 닫고 다시 열면 적용됩니다.':'준비됐어요. 이제 이 주소를 인터넷 없이도 열 수 있어요.'
      }catch{
        b.disabled=false
        status.textContent='저장하지 못했어요. 네트워크와 기기 저장 공간을 확인하고 다시 시도해 주세요.'
      }
    }
  }
}
