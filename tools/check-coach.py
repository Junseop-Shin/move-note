import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
target = sys.argv[1] if len(sys.argv)>1 else str(root/'share.html')
entry = target if target.startswith(('http:', 'https:')) else Path(target).resolve().as_uri()
engine = sys.argv[2] if len(sys.argv)>2 else 'chromium'
plan = json.loads((root/'research/2026-12-24-coach-plan/scenario-map.json').read_text())
with sync_playwright() as pw:
    b = getattr(pw,engine).launch(args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    p = b.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce', is_mobile=True)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.goto(entry)
    p.wait_for_selector('.body-library')
    p.evaluate("""()=>{
      switchToMap()
      window.check=(cond,msg)=>{if(!cond)throw Error((panel.dataset.task||pick.key)+' '+msg+' '+panel.innerText.slice(0,320))}
      window.btn=word=>[...panel.querySelectorAll('button')].find(b=>!b.disabled&&(word[0]==='='?b.textContent===word.slice(1):b.textContent.includes(word)))
      window.hit=(...words)=>{for(const word of words){check(btn(word),'missing '+word);btn(word).click()}}
      window.enter=(region,side='오른쪽',open=true)=>{
        viewer.select(bodyPoint({key:region,side,zone:regions[region].zones?.front?'front':''}))
        if(region==='wrist')hit('새끼손가락 쪽')
        hit('이 위치로')
        if(open)hit('상황별 코칭 시작')
      }
      window.multi=(...ids)=>{
        for(const id of ids){const el=panel.querySelector('.case-options button[data-id="'+id+'"]');check(el,id);el.click()}
        hit('선택한 상황')
      }
      window.branch=(id,i)=>{
        const row=coachGuide.paths[id]
        enter(row.region,i?'왼쪽':'오른쪽')
        hit('='+row.activity)
        if(['lumbar1','hip1'].includes(id)){
          hit(id==='lumbar1'?(i?'=일어나기':'=기울이기'):(i?'=몸 펴기':'=일어나기'),'이 순간','손을 쓰지','힘이 많이')
        }else{
          hit('='+row.branches[i].label)
          if(id==='thigh2'&&i){multi('thigh');hit('당김이 줄었')}
          if(['hip3','lumbar3','thigh3'].includes(id))hit('그런 느낌')
          if(id==='shoulder3')hit('가벼운 물체')
          if(id==='shoulder1'&&!i)hit('=편했어요')
        }
        if(btn('힘을 줄 때는 편했'))hit('힘을 줄 때는 편했')
      }
    }""")
    result=p.evaluate("""plan=>{
      let practice=0,observed=0,checks=0
      const seen=new Set()
      for(const row of plan.body){
        const {id,proposal}=row
        for(let i=0;i<2;i++){
          branch(id,i)
          const ex=id==='lumbar1'&&i?'bridge':coachGuide.paths[id].branches[i].practice
          if(ex){
            const labels=panel.querySelectorAll('.coach-peers button')
            const count=proposal.linkedMuscles.length
            if(proposal.practice==='body:'+ex&&count>1){
              check(labels.length===count,'unreachable comparison '+id)
              const before=JSON.stringify(record)
              labels[count-1].click()
              check(labels[count-1].getAttribute('aria-pressed')==='true'&&before===JSON.stringify(record),'focus modified answer')
            }
            const tip=coachGuide.feedback[ex]
            hit('이 연습 보기',tip.other)
            check(panel.textContent.includes(tip.adjust),'wrong adjustment')
            hit(ex==='bridge'?'엉덩이 쪽에도':'편하게 구분','같은 조건으로','비슷했어요')
            check(record.phase&&record.did&&record.adjustment===tip.adjust&&record.response&&record.after==='비슷했어요','bad record')
            practice++;seen.add(ex)
          }else{
            hit('정리와 다음 행동')
            check(!record.exercise&&!record.after&&record.phase,'observation leak')
            observed++
          }
          check(current==='result'&&record.area&&record.activity&&!panel.textContent.includes('undefined'),'missing summary')
        }
        for(const focus of proposal.linkedMuscles){
          if(!proposal.practice)continue
          const exercise=proposal.practice.slice(5)
          const phase=coachGuide.paths[id].branches.find(b=>b.practice===exercise).label
          const s={checks:{},focus,exercise,activity:row.title,phase,force:'편했어요',task:id}
          check(!coachDecision(s).exercise,'unknown')
          for(const value of ['불편했어요','모르겠어요','편했어요']){
            s.checks[exercise]=value
            check(!!coachDecision(s).exercise===(value==='편했어요'),[exercise,focus,value].join(' '))
          }
          checks++
        }
      }
      return {practice,observed,checks,distinct:seen.size}
    }""",plan)
    print(result,flush=True)
    assert result['practice']+result['observed']==84 and result['checks']==66
    wrist=p.evaluate("""rows=>{
      const runs=[]
      for(const row of rows){
        const id=row.sourceKey,i=row.sourceIndex
        enter('wrist',i?'왼쪽':'오른쪽')
        multi(id);hit('='+row.answer)
        if(id==='desk')hit(i?'계속 쥐고':'받쳤던 적')
        if(id==='training')hit('무게 없이')
        hit(i&&['twist','load'].includes(id)?'=불편했어요':'=편했어요','=편했어요')
        if(btn('손가락만 편하게'))hit('손가락만 편하게')
        hit('이 연습 보기','편하게 구분','조건이 달랐')
        check(record.phase===row.answer&&record.did&&record.after.includes('보류')&&!record.baseline,'wrong wrist result')
        runs.push(row.id)
      }
      return runs
    }""",plan['wrist'])
    assert len(wrist)==14
    print('Wrist branches',len(wrist),flush=True)
    extra=p.evaluate("""()=>{
      const safeNote=()=>{
        check(!btn('이 연습 보기')&&!btn('같은 조건으로'),'blocked action')
        hit('정리와 다음 행동')
        check(current==='result'&&!record.exercise&&!record.after&&record.decision,'no stop reason')
      }
      let held=0
      let variants=0
      const regionsChecked=new Set()
      for(const [id,path] of Object.entries(coachGuide.paths)){
        enter(path.region)
        hit('='+path.activity)
        if(['hip1','lumbar1'].includes(id))hit('구분하기 어려워요')
        else hit('잘 모르겠어요','잘 모르겠어요')
        safeNote()
        for(let i=0;i<2;i++){
          if(!path.branches[i].practice&&!(id==='lumbar1'&&i))continue
          if(!regionsChecked.has(path.region)){
            regionsChecked.add(path.region)
            branch(id,i)
            hit('이 연습 보기');hit(btn('엉덩이 쪽에도')?'엉덩이 쪽에도':'편하게 구분','조건이 달랐어요')
            check(record.after.includes('보류')&&!record.after.includes('→'),'different setup '+id)
            branch(id,i)
            hit('이 연습 보기','구분하기 어려웠어요')
            check(current==='result'&&!record.after&&record.decision,'uncertain feedback '+id)
            branch(id,i)
            hit('이 연습 보기','통증·저림')
            check($('info').open&&!record.after&&record.decision.includes('중단'),'stop '+id)
            $('info').close()
            variants+=3
          }
          for(const word of ['=불편했어요','잘 모르겠어요']){
            branch(id,i);hit(word);safeNote();held++
          }
        }
      }
      for(const region of ['lumbar','knee','hip']){
        for(const support of ['손을 쓰지','손을 짚었']){
          enter(region)
          hit(region==='lumbar'?'앉았다':'의자에서 일어','이 순간',support,'힘이 많이','힘을 줄 때는 편했','이 연습 보기','엉덩이 쪽에도','아직 비교')
          check(record.exercise===bodyScenes.bridge[3]&&record.area.includes(regions[region].label)&&record.phase.includes('떨어질'),'seat transfer')
        }
      }
      enter('lumbar');hit('앉았다','이 순간','손을 쓰지','힘이 많이','힘을 주거나');safeNote()
      enter('shoulder');hit('선반에','맨손으로 들','불편했어요');safeNote()
      enter('shoulder');hit('문이나 바','펴서 밀','무거운 물체');safeNote()
      enter('hip');hit('골반 앞쪽');multi('inward','catching');safeNote()
      check(!btn('상황부터 다시 선택'),'lock reentry')
      enter('hip','가운데')
      check(!btn('한 발 지지'),'center is not a limb side')
      hit('골반 앞쪽')
      check(btn('오른쪽 고관절')&&btn('왼쪽 고관절'),'side required')
      enter('hip');hit('골반 앞쪽');multi('lifting');hit('들어 올리던','찝히거나');safeNote()
      enter('lumbar');hit('뒷벅지');multi('knee','pinch');safeNote()
      enter('lumbar');hit('뒷벅지');multi('load');hit('버틸 때만');safeNote()
      enter('lumbar','왼쪽',false);hit('반복되는 불편','앉았다','이 순간','손을 쓰지','힘이 많이');safeNote()
      check(record.decision.includes('반복되는'),'recurrence')
      enter('wrist');multi('load');hit('짚을 때만','=불편했어요','=편했어요');safeNote()
      enter('wrist');multi('desk');hit('손목만','써 보지');safeNote()
      enter('wrist');multi('twist');hit('잡고 돌릴','=잘 모르겠어요','=잘 모르겠어요');safeNote()
      enter('wrist');multi('stiff');hit('굽히거나','=편했어요','=편했어요','이미 배운','없어요');safeNote()
      enter('wrist');multi('stiff');hit('굽히거나','=편했어요','=편했어요','이미 배운','지도받았','힘을 주거나');safeNote()
      enter('wrist');multi('stiff');hit('굽히거나','=편했어요','=편했어요','아래팔을 가볍게','이 연습 보기','양손 자세')
      check(wristScene.pair&&wristScene.pair.id==='09','assisted hand')
      hit('한 손 연습','시연만 봤')
      check(record.did==='시연만 봤어요'&&!record.sensation&&!record.after,'preview')
      for(const order of [['wheel','desk'],['desk','wheel']]){
        enter('wrist')
        multi(...order);hit('마우스나','아래팔도','계속 쥐고','=불편했어요','=편했어요','이 연습 보기','손목도 같이','편하게 구분','아직 비교')
        check(record.other==='운전대 오래 잡기'&&record.involved.includes('자쪽손목폄근')&&record.exercise===wristGuide.care.spread.name,'wrist order')
      }
      hit('이 기기에 저장')
      const saved=readNotes()[0]
      check(resumable(saved),'failed wrist resume')
      followUp(saved)
      check(!btn('같은 조건으로'),'safety skipped')
      hit('해당 없고','조건이 달랐')
      check(record.previous&&!dailyHistory([{rows:visible().map(k=>[fields[k],record[k]])}]).size,'mismatched history')
      branch('hip1',0);hit('이 연습 보기','뒷벅지에만','뒷벅지에만')
      check(current==='result'&&record.response===record.sensation&&!record.after,'second adjustment')
      branch('hip1',0);hit('이 연습 보기','뒷벅지에만','엉덩이 쪽에도','경험 수정','통증·저림')
      check($('info').open&&!record.after&&record.response.includes('중단'),'adjustment stop')
      $('info').close()
      branch('hip1',0);hit('이 연습 보기','엉덩이 쪽에도','같은 조건으로','더 불편')
      check($('info').open&&record.decision.includes('중단'),'worsening')
      $('info').close()
      branch('hip1',0);hit('이 연습 보기')
      panel.querySelector('.ease-before button:nth-child(2)').click()
      hit('엉덩이 쪽에도','같은 조건으로')
      const scores=panel.querySelectorAll('.ease-compare button')
      check(scores[0].disabled,'baseline not locked')
      scores[8].click()
      hit('이 점수로')
      check(record.after.includes('2 → 4'),'wrong score')
      for(const key of ['baseline','conditions','exercise'])panel.querySelector('[data-field="'+key+'"] button').click()
      hit('이 기기에 저장')
      const stripped=readNotes()[0]
      check(!stripped.resume&&!stripped.text.includes('2 → 4')&&![record.exercise,record.conditions].some(k=>stripped.text.includes(k)),'redaction')
      branch('hip1',0);hit('이 연습 보기','엉덩이 쪽에도','같은 조건으로','비슷했','이 기기에 저장')
      const full=readNotes()[0]
      check(resumable(full),'body resume')
      followUp(full)
      check(!btn('같은 조건으로'),'body safety skipped')
      hit('해당하지 않아요','같은 조건으로','비슷했')
      check(record.after==='비슷했어요'&&record.previous,'resume outcome')
      branch('shoulder1',0);hit('이 연습 보기','상황부터 다시 선택','선반에','벽에 손을 댈','정리와 다음 행동')
      check(!record.exercise&&!record.after&&!record.sensation,'stale answer')
      for(const id of ['wheel','turn','circle']){
        enter('wrist');multi(id);hit('이 순간을 기록')
        check(!record.exercise&&record.phase,'observation '+id)
      }
      for(const type of ['hip','back']){
        const ids=type==='hip'?['seated','lifting','inward','outward','catching','other']:['thigh','load','knee','arch','pinch','other']
        for(const id of ids){
          enter(type==='hip'?'hip':'lumbar')
          hit(type==='hip'?'골반 앞쪽':'뒷벅지');multi(id)
          if(['inward','outward'].includes(id))hit('이 방향')
          if(id==='seated')hit('시간이 지나고')
          if(id==='lifting')hit('딛고 있던')
          if(id==='load')hit('버틸 때만')
          if(['thigh','knee'].includes(id))hit('비슷했어요')
          if(btn('정리와 다음 행동'))hit('정리와 다음 행동')
          else safeNote()
          check(!record.exercise,'history '+id)
        }
      }
      return {held,variants,regionCount:regionsChecked.size}
    }""")
    print('Safety, exercise revision, 18 history inputs, redaction, scores and follow-up',extra,flush=True)
    assert extra=={'held':94,'variants':42,'regionCount':14}
    assert not errors,errors[:4]
    b.close()
