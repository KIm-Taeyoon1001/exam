import {writingPrompts} from './english-writing.js'
const KEY='exam-study-english-v1'
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const blank=()=>({text:'',known:[],writingKnown:[]})
let lessons={3:blank(),4:blank()},custom=[]
try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');for(const n of [3,4])if(typeof p[n]?.text==='string')lessons[n]={text:p[n].text,known:Array.isArray(p[n].known)?p[n].known:[],writingKnown:Array.isArray(p[n].writingKnown)?p[n].writingKnown:[]};custom=Array.isArray(p.custom)?p.custom:[]}catch{}
let lesson=3,mode='dictation',index=0,revealed=false,answer='',feedback='',editing='',activeCustom='',showText=false
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({...lessons,custom}))}catch{}}
const normalized=v=>String(v).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9\s']/g,' ').replace(/'/g,' ').replace(/\s+/g,' ').trim()
function sentences(text){const s=String(text).replace(/\r/g,'').replace(/\b(U\.S|U\.K|Mr|Ms|Dr|e\.g|i\.e)\./g,v=>v.replaceAll('.','∯'));return(s.match(/[^.!?\n]+[.!?]+[”’"']?|[^.!?\n]+(?=\n|$)/g)||[]).map(x=>x.replaceAll('∯','.').trim()).filter(x=>x.length>8&&/[a-zA-Z]{3}/.test(x))}
function current(){return activeCustom?custom.find(x=>x.id===activeCustom):lessons[lesson]}
function dictationCards(){return sentences(current()?.text||'').map(line=>({prompt:'본문을 기억해서 영어 문장을 써 보세요.',hint:line.split(' ').slice(0,3).join(' ')+' …',answer:line}))}
function writingCards(){const body=sentences(lessons[4].text);return writingPrompts.map(([ko,key])=>{const full=body.find(line=>normalized(line).includes(normalized(key)));return {prompt:ko,hint:key.split(' ').slice(0,2).join(' ')+' …',answer:full||key,key,full:!!full}})}
const cards=()=>mode==='writing'?writingCards():dictationCards()
const knownList=()=>{const item=mode==='writing'?lessons[4]:current();return mode==='writing'?(item.writingKnown||(item.writingKnown=[])):(item.known||(item.known=[]))}
function reset(){index=0;revealed=false;answer='';feedback='';showText=false}
async function readText(file){const buf=await file.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(buf).replace(/^﻿/,'')}catch{return new TextDecoder('euc-kr').decode(buf)}}
function lessonButtons(){return [3,4].map(n=>`<div class="english-lesson ${!activeCustom&&lesson===n?'active':''}"><button data-english="lesson${n}"><strong>${n}단원 본문</strong><small>${lessons[n].text?sentences(lessons[n].text).length+'문장 · '+(lessons[n].known||[]).length+'개 외움':'아직 불러오지 않음'}</small></button><label class="button secondary english-file">TXT 불러오기<input type="file" accept=".txt,text/plain" data-english-file="${n}" style="display:none"></label><button class="button secondary" data-english="paste${n}">붙여넣기</button></div>`).join('')}
export function englishView(){
 const item=current()||blank()
 let html='<section class="english-practice"><div class="section-intro"><span class="eyebrow">ENGLISH RECALL</span><h3>영어 본문 학습</h3><p>3·4단원 본문은 교과서 저작권 때문에 공개 저장소에 넣지 않았습니다. PC의 <b>private-text</b> 폴더에 있는 본문 TXT를 한 번 불러오면 이 기기에 저장되고, 이후에는 바로 학습할 수 있습니다.</p></div>'
 html+=`<div class="english-lessons">${lessonButtons()}</div>`
 html+='<div class="english-custom-list"><strong>추가 본문 세트</strong><div>'+(custom.map(x=>'<button class="'+(activeCustom===x.id?'active':'')+'" data-english="select:'+esc(x.id)+'">'+esc(x.title)+'</button>').join('')||'<small>없음</small>')+'<button data-english="new">'+(editing==='new'?'입력 취소':'+ 새 본문')+'</button></div></div>'
 if(editing){const target=editing==='new'?'새 본문 세트':editing.slice(-1)+'단원 본문';html+=`<div class="english-editor"><strong>${target} 입력</strong>${editing==='new'?'<label class="study-write-label" for="english-title">세트 이름</label><input id="english-title" class="english-title-input" placeholder="예: Lesson 2 본문">':''}<label class="study-write-label" for="english-text">영어 본문 (붙여넣기 또는 TXT 선택)</label><textarea id="english-text" rows="8" placeholder="영어 본문 전체를 붙여넣으세요.">${editing!=='new'?esc(lessons[editing.slice(-1)].text):''}</textarea><div class="button-row"><label class="button secondary english-file">TXT 파일 선택<input type="file" accept=".txt,text/plain" data-english-file="editor" style="display:none"></label><button class="button" data-english="add">저장</button><button class="button secondary" data-english="cancel">취소</button></div></div>`}
 html+='<div class="english-modes"><button data-english="dictation" class="'+(mode==='dictation'?'active':'')+'">본문 문장 암기</button><button data-english="writing" class="'+(mode==='writing'?'active':'')+'">4단원 문장쓰기 '+writingPrompts.length+'문항</button></div>'
 const list=cards();if(index>=list.length)index=0
 if(mode==='dictation'&&!item.text){return html+'<p class="warning">'+(activeCustom?'본문이 비어 있습니다.':lesson+'단원 본문이 아직 없습니다. 위에서 <b>TXT 불러오기</b> 또는 <b>붙여넣기</b>를 누르세요.')+'</p></section>'}
 const known=knownList(),done=known.filter(n=>n<list.length).length,card=list[index]
 if(mode==='writing'&&!lessons[4].text)html+='<p class="note warning">4단원 본문을 불러오지 않아 정답은 핵심 표현만 보입니다. 본문을 불러오면 전체 문장으로 채점합니다.</p>'
 if(mode==='dictation')html+='<div class="english-card english-meta"><span class="tag">'+esc(activeCustom?item.title:lesson+'단원')+'</span><p>'+list.length+'개 문장 · '+done+'개 완료</p><button class="button secondary" data-english="showtext">'+(showText?'본문 닫기':'본문 전체 읽기')+'</button>'+(activeCustom?'<button class="button secondary" data-english="remove">이 세트 삭제</button>':'')+'</div>'+(showText?'<div class="english-fulltext">'+list.map((c,i)=>'<p class="'+(known.includes(i)?'known':'')+'"><b>'+(i+1)+'</b> '+esc(c.answer)+'</p>').join('')+'</div>':'')
 if(card){
  html+='<div class="concept-status"><span>'+(mode==='writing'?'문항 ':'문장 ')+(index+1)+' / '+list.length+'</span><strong>'+done+'개 완료</strong></div><div class="progress"><i style="width:'+Math.round(done/Math.max(list.length,1)*100)+'%"></i></div>'
  html+='<div class="english-card"><h4>'+esc(card.prompt)+'</h4>'+(revealed?'<div class="answer">'+esc(card.answer)+'</div>':'<p class="note">힌트: '+esc(card.hint)+'</p>')+'</div><label class="study-write-label" for="english-answer">'+(mode==='writing'?'영어로 쓰기':'기억한 문장 입력')+'</label><textarea id="english-answer" rows="3">'+esc(answer)+'</textarea>'
  if(feedback)html+='<p class="note '+(feedback.startsWith('정확')||feedback.startsWith('핵심')?'success':'warning')+'">'+esc(feedback)+'</p>'
  html+='<div class="button-row"><button class="button" data-english="check">채점하기</button><button class="button secondary" data-english="reveal">'+(revealed?'정답 가리기':'정답 보기')+'</button><button class="button secondary" data-english="known">외웠어요 ✓</button><button class="button secondary" data-english="prev">← 이전</button><button class="button secondary" data-english="next">다음 →</button></div>'
 }
 return html+'</section>'
}
function mark(){const list=knownList();if(!list.includes(index))list.push(index);save()}
export function bindEnglish(render){
 document.querySelectorAll('[data-english]').forEach(button=>button.addEventListener('click',()=>{
  const action=button.dataset.english
  if(action.startsWith('select:')){activeCustom=action.slice(7);mode='dictation';editing='';reset()}
  else if(action==='lesson3'||action==='lesson4'){activeCustom='';lesson=Number(action.slice(-1));if(mode!=='writing')mode='dictation';editing='';reset()}
  else if(action==='paste3'||action==='paste4'){editing=editing===action?'':action;activeCustom='';lesson=Number(action.slice(-1))}
  else if(action==='new')editing=editing==='new'?'':'new'
  else if(action==='cancel')editing=''
  else if(action==='add'){const text=document.querySelector('#english-text')?.value.trim()||'';if(text){if(editing==='new'){const title=document.querySelector('#english-title')?.value.trim()||'새 영어 본문',id='passage-'+Date.now();custom.push({id,title,text,known:[]});activeCustom=id}else{const n=Number(editing.slice(-1));lessons[n]={...lessons[n],text,known:[]};lesson=n;activeCustom=''}save();editing='';mode='dictation';reset()}}
  else if(action==='remove'&&activeCustom){custom=custom.filter(x=>x.id!==activeCustom);activeCustom='';save();reset()}
  else if(action==='showtext')showText=!showText
  else if(action==='dictation'||action==='writing'){mode=action;reset()}
  else if(action==='check'){answer=document.querySelector('#english-answer')?.value||'';const card=cards()[index];if(!card)return;const mine=normalized(answer),full=normalized(card.answer);let ok=mine===full;if(!ok&&mode==='writing'&&mine.includes(normalized(card.key)))feedback='핵심 표현은 맞았어요. 전체 문장과 비교해 보세요.';else feedback=ok?'정확해요!':'다른 부분이 있습니다. 정답과 비교해 보세요.';revealed=true;if(ok)mark()}
  else if(action==='reveal')revealed=!revealed
  else if(action==='known'){mark();const count=cards().length;index=count?(index+1)%count:0;revealed=false;answer='';feedback=''}
  else if(action==='next'||action==='prev'){const count=cards().length;if(count)index=(index+(action==='next'?1:-1)+count)%count;revealed=false;answer='';feedback=''}
  render()
 }))
 document.querySelectorAll('[data-english-file]').forEach(input=>input.addEventListener('change',async()=>{
  const file=input.files?.[0];if(!file)return;const text=(await readText(file)).trim();if(!text)return
  const target=input.dataset.englishFile
  if(target==='editor'){const area=document.querySelector('#english-text');if(area)area.value=text;return}
  const n=Number(target);lessons[n]={...lessons[n],text,known:[]};lesson=n;activeCustom='';editing='';mode='dictation';save();reset();render()
 }))
 document.querySelector('#english-answer')?.addEventListener('input',event=>{answer=event.target.value})
}
