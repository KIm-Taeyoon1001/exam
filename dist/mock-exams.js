import {mockExamPool,recordAnswer} from './study.js'

const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const labels={korean:'공통국어2',algebra:'대수',calculus:'미적분Ⅱ',english:'공통영어2',social:'통합사회2',biology:'생명과학',earth:'지구과학',physics:'전자기와 양자',chemistry:'화학반응의 세계',research:'과학과제연구'}
const state={subject:'',set:0,started:false,index:0,answers:[],finished:false}
const hash=value=>{let n=0;for(let i=0;i<value.length;i++)n=(n*31+value.charCodeAt(i))>>>0;return n}
const shuffled=(arr,seed)=>{const out=[...arr];let x=seed||1;for(let i=out.length-1;i>0;i--){x=(x*1664525+1013904223)>>>0;const j=x%(i+1);[out[i],out[j]]=[out[j],out[i]]}return out}
function normalized(value){return String(value).normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase()}
function examBank(id){
 const groups=new Map()
 for(const item of mockExamPool(id).filter(x=>x.q&&x.a)){
  const key=normalized(item.q)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(item)
 }
 // 동일 질문에 서로 다른 답이 붙은 데이터는 모의고사에서 제외한다.
 return [...groups.values()].filter(group=>new Set(group.map(x=>normalized(x.a))).size===1).map(group=>group[0])
}
function examItems(id,set){
 const unique=examBank(id)
 if(!unique.length)return []
 const ordered=shuffled(unique,hash(id+'-'+set))
 const selected=Array.from({length:10},(_,i)=>ordered[(set*10+i)%ordered.length])
 return selected.map((item,i)=>{
  const seen=new Set([normalized(item.a)]),distractors=[]
  for(const candidate of shuffled(unique.filter(x=>normalized(x.q)!==normalized(item.q)),hash(item.id+'-'+set+'-'+i))){
   const key=normalized(candidate.a)
   if(seen.has(key))continue
   seen.add(key);distractors.push(candidate)
   if(distractors.length===3)break
  }
  const choices=shuffled([{text:item.a,correct:true},...distractors.map(x=>({text:x.a,correct:false}))],hash(item.q+'-'+set))
  return {...item,choices,correct:choices.findIndex(x=>x.correct),explanation:item.detail||item.a}
 })
}
function current(id){return examItems(id,state.set)}
export function mockExamView(id){
 if(state.subject!==id){state.subject=id;state.set=0;state.started=false;state.index=0;state.answers=[];state.finished=false}
 const questions=current(id)
 const count=examBank(id).length
 if(!state.started)return `<section class="mock-exam"><div class="section-intro"><span class="eyebrow">MULTIPLE CHOICE · EXAM MODE</span><h1>${esc(labels[id]||id)} 모의고사</h1><p>시험 범위에 등록된 학습 카드와 해설 자료를 바탕으로 구성한 객관식 4지선다 평가입니다.</p></div><div class="mock-exam-info"><strong>총 4회 · 회당 10문항</strong><span>중복·정답 충돌을 제외한 학습 문항 ${count}개</span><span>문항당 10점 · 총 100점</span></div><div class="mock-set-grid">${[0,1,2,3].map((n)=>`<button data-mock-set="${n}" class="${state.set===n?'active':''}"><span>MOCK EXAM 0${n+1}</span><strong>${n+1}회 모의고사</strong><small>객관식 10문항 · 100점</small></button>`).join('')}</div><p class="note">${id==='research'?'주의: 과학과제연구는 저장소에 등록된 전자기 관련 일부 자료만으로 구성되어 전체 시험 범위를 보장하지 않습니다.':'문항의 근거는 저장소에 등록된 과목별 정리·학습지·개념 카드입니다. 원본 자료가 제공되지 않은 부분은 출제 범위에서 제외될 수 있습니다.'}</p><button class="button mock-start" data-mock-start ${count<10?"disabled":""}>선택한 모의고사 시작 →</button>${count<10?'<p class="note warning">서로 다른 유효 문항이 10개 미만이라 시험을 시작할 수 없습니다.</p>':""}</section>`
 const item=questions[state.index]
 if(!questions.length)return `<section class="mock-exam"><h1>문항을 준비할 수 없습니다.</h1><p>이 과목의 학습 문항이 부족합니다. 학습 자료를 먼저 확인해 주세요.</p></section>`
 if(state.finished){
  const correct=state.answers.filter((a,i)=>a===questions[i]?.correct).length
  return `<section class="mock-exam"><div class="mock-result"><span class="eyebrow">MOCK EXAM RESULT</span><h1>${state.set+1}회 모의고사 결과</h1><strong class="mock-score">${correct*10}<small> / 100점</small></strong><p>${correct}개 정답 · ${10-correct}개 오답</p><div class="mock-review">${questions.map((q,i)=>`<article><span>Q${i+1} · ${state.answers[i]===q.correct?'정답':'오답'}</span><h3>${esc(q.q)}</h3><p class="mock-correct-answer">정답: ${esc(q.choices[q.correct].text)}</p><p>${esc(q.explanation)}</p><small>출처: ${esc(q.source||'과목별 학습자료')}</small></article>`).join('')}</div><button class="button" data-mock-home>모의고사 목록으로</button></div></section>`
 }
 return `<section class="mock-exam"><div class="mock-exam-top"><span>${esc(labels[id]||id)} · ${state.set+1}회</span><strong>${state.index+1} / 10</strong></div><div class="progress"><i style="width:${(state.index+1)*10}%"></i></div><div class="mock-question"><span class="eyebrow">QUESTION ${String(state.index+1).padStart(2,'0')}</span><h2>${esc(item.q)}</h2><div class="mock-options">${item.choices.map((choice,i)=>`<button data-mock-answer="${i}" class="${state.answers[state.index]===i?'selected':''}"><span>${'①②③④'[i]}</span>${esc(choice.text)}</button>`).join('')}</div></div><div class="mock-controls"><button class="button secondary" data-mock-prev ${state.index===0?'disabled':''}>이전</button><span>${state.answers.filter(x=>x!==undefined).length} / 10 답변</span><button class="button" data-mock-next ${state.index===9&&state.answers.filter(x=>x!==undefined).length<10?'disabled':''}>${state.index===9?'제출하고 채점':'다음 문제 →'}</button></div></section>`
}
export function bindMockExam(render){
 document.querySelectorAll('[data-mock-set]').forEach(b=>b.onclick=()=>{state.set=Number(b.dataset.mockSet);render()})
 document.querySelector('[data-mock-start]')?.addEventListener('click',()=>{state.started=true;state.index=0;state.answers=[];state.finished=false;render()})
 document.querySelectorAll('[data-mock-answer]').forEach(b=>b.onclick=()=>{state.answers[state.index]=Number(b.dataset.mockAnswer);render()})
 document.querySelector('[data-mock-prev]')?.addEventListener('click',()=>{state.index=Math.max(0,state.index-1);render()})
 document.querySelector('[data-mock-next]')?.addEventListener('click',()=>{if(state.index===9){if(state.answers.filter(x=>x!==undefined).length<10)return;state.finished=true;current(state.subject).forEach((q,i)=>recordAnswer(q,state.answers[i]===q.correct))}else state.index++;render()})
 document.querySelector('[data-mock-home]')?.addEventListener('click',()=>{state.started=false;state.finished=false;state.index=0;state.answers=[];render()})
}

export function resetMockExam(){state.started=false;state.index=0;state.answers=[];state.finished=false;}
