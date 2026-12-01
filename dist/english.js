import {writingPrompts} from './english-writing.js'
const KEY='exam-study-english-v1'
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const blank=()=>({text:'',known:[],writingKnown:[]})
let lessons={3:blank(),4:blank()},custom=[]
try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');for(const n of [3,4])if(typeof p[n]?.text==='string')lessons[n]={text:p[n].text,known:Array.isArray(p[n].known)?p[n].known:[],writingKnown:Array.isArray(p[n].writingKnown)?p[n].writingKnown:[]};custom=Array.isArray(p.custom)?p.custom:[]}catch{}
let lesson=3,mode='dictation',index=0,revealed=false,answer='',feedback='',editing=false,activeCustom=''
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({...lessons,custom}))}catch{}}
const normalized=v=>String(v).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9\s']/g,'').replace(/\s+/g,' ').trim()
function sentences(text){const s=String(text).replace(/\b(U\.S|U\.K|Mr|Ms|Dr)\./g,v=>v.replaceAll('.','∯'));return(s.match(/[^.!?]+[.!?]+[”’"']?|[^.!?]+$/g)||[]).map(x=>x.replaceAll('∯','.').trim()).filter(x=>x.length>8)}
function current(){return activeCustom?custom.find(x=>x.id===activeCustom):lessons[lesson]}
function cards(){return sentences(current()?.text||'').map(line=>({prompt:'본문을 기억해서 영어 문장을 써 보세요.',answer:line}))}
function reset(){index=0;revealed=false;answer='';feedback=''}
export function englishView(){
 const item=current()||blank(),list=cards();if(index>=list.length)index=0
 const card=list[index],done=(item.known||[]).filter(n=>n<list.length).length
 let html='<section class="english-practice"><div class="section-intro"><span class="eyebrow">ENGLISH RECALL</span><h3>영어 본문 학습 세트</h3><p>본문을 추가하면 문장별 암기·직접 쓰기 학습으로 변환됩니다. 입력한 본문은 이 기기에 저장됩니다.</p></div><div class="english-custom-list"><strong>내 본문 세트</strong><div>'
 html+=custom.map(x=>'<button class="'+(activeCustom===x.id?'active':'')+'" data-english="select:'+esc(x.id)+'">'+esc(x.title)+'</button>').join('')||'<small>아직 추가한 본문이 없습니다.</small>'
 html+='</div></div><div class="button-row"><button class="button secondary" data-english="lesson3">기존 3단원</button><button class="button secondary" data-english="lesson4">기존 4단원</button><button class="button" data-english="new">'+(editing?'입력 취소':'새 본문 추가 +')+'</button></div>'
 if(editing)html+='<label class="study-write-label" for="english-title">세트 이름</label><input id="english-title" class="english-title-input" placeholder="예: Lesson 2 본문"><label class="study-write-label" for="english-text">영어 본문</label><textarea id="english-text" rows="8" placeholder="영어 본문 전체를 붙여넣으세요."></textarea><div class="button-row"><button class="button" data-english="add">본문 세트 저장</button></div>'
 if(item.text){
  html+='<div class="english-card"><span class="tag">'+esc(activeCustom?item.title:lesson+'단원')+'</span><p>'+sentences(item.text).length+'개 문장 · '+done+'개 완료</p>'+(activeCustom?'<button class="button secondary" data-english="remove">이 본문 세트 삭제</button>':'')+'</div>'
  html+='<div class="english-modes"><button data-english="dictation" class="'+(mode==='dictation'?'active':'')+'">문장 암기</button><button data-english="writing" class="'+(mode==='writing'?'active':'')+'">직접 쓰기</button></div>'
  if(card){html+='<div class="concept-status"><span>문장 '+(index+1)+' / '+list.length+'</span><strong>'+done+'개 완료</strong></div><div class="progress"><i style="width:'+Math.round(done/Math.max(list.length,1)*100)+'%"></i></div><div class="english-card"><h4>'+esc(card.prompt)+'</h4>'+(revealed?'<div class="answer">'+esc(card.answer)+'</div>':'<p class="note">정답을 떠올린 뒤 입력하세요.</p>')+'</div><label class="study-write-label" for="english-answer">기억한 문장 입력</label><textarea id="english-answer" rows="3">'+esc(answer)+'</textarea>'
   if(feedback)html+='<p class="note '+(feedback==='정확해요!'?'success':'warning')+'">'+esc(feedback)+'</p>'
   html+='<div class="button-row"><button class="button" data-english="check">채점하기</button><button class="button secondary" data-english="reveal">정답 보기</button><button class="button secondary" data-english="known">외웠어요</button><button class="button secondary" data-english="prev">← 이전</button><button class="button secondary" data-english="next">다음 →</button></div>'
  }
 }else html+='<p class="warning">영어 본문을 추가하거나 기존 단원을 선택하세요.</p>'
 return html+'</section>'
}
export function bindEnglish(render){
 document.querySelectorAll('[data-english]').forEach(button=>button.addEventListener('click',()=>{
  const action=button.dataset.english
  if(action.startsWith('select:')){activeCustom=action.slice(7);mode='dictation';editing=false;reset()}
  else if(action==='lesson3'||action==='lesson4'){activeCustom='';lesson=Number(action.slice(-1));mode='dictation';editing=false;reset()}
  else if(action==='new')editing=!editing
  else if(action==='add'){const title=document.querySelector('#english-title')?.value.trim()||'새 영어 본문',text=document.querySelector('#english-text')?.value.trim()||'';if(text){const id='passage-'+Date.now();custom.push({id,title,text,known:[]});activeCustom=id;save();editing=false;mode='dictation';reset()}}
  else if(action==='remove'&&activeCustom){custom=custom.filter(x=>x.id!==activeCustom);activeCustom='';save();reset()}
  else if(action==='dictation'||action==='writing'){mode=action;reset()}
  else if(action==='check'){answer=document.querySelector('#english-answer')?.value||'';const ok=normalized(answer)===normalized(cards()[index]?.answer||'');feedback=ok?'정확해요!':'다른 부분이 있습니다. 정답과 비교해 보세요.';revealed=true;if(ok){const target=current();target.known=[...new Set([...(target.known||[]),index])];save()}}
  else if(action==='reveal')revealed=!revealed
  else if(action==='known'){const target=current();target.known=[...new Set([...(target.known||[]),index])];save();index++;revealed=false;answer='';feedback=''}
  else if(action==='next'||action==='prev'){const count=cards().length;if(count)index=(index+(action==='next'?1:-1)+count)%count;revealed=false;answer='';feedback=''}
  render()
 }))
 document.querySelector('#english-answer')?.addEventListener('input',event=>{answer=event.target.value})
}
