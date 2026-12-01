import {subjects} from './data.js'
import {guides} from './lesson-guides.js'
import {studyStats,wrongStats} from './study.js'

const KEY='exam-study-plan-v1'
const PROGRESS_KEY='exam-study-progress-v1'
const DEFAULT_DATE='2026-12-08'
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
// 노베이스 7일 기준 우선순위: 암기 과목 먼저, 수학은 대표 유형만
const DEFAULT_WEIGHT={social:'high',earth:'high',biology:'high',chemistry:'high',korean:'high',english:'high',physics:'mid',research:'mid',algebra:'low',calculus:'low'}
const WEIGHT_LABEL={high:'암기·우선',mid:'보통',low:'대표 유형만'}
const COVER={high:{concept:1,cards:1},mid:{concept:.8,cards:.6},low:{concept:.5,cards:.3}}
const MIN={concept:4,cards:.5,mock:15,wrong:.5,due:.5}

let plan={exams:{},weights:{},days:{}}
try{plan={...plan,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(plan))}catch{}}

const pad=n=>String(n).padStart(2,'0')
export const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
const dayDiff=(from,to)=>Math.round((new Date(to+'T00:00:00')-new Date(from+'T00:00:00'))/86400000)
export const examDate=id=>plan.exams[id]||DEFAULT_DATE
export const weightOf=id=>plan.weights[id]||DEFAULT_WEIGHT[id]||'mid'
export function firstExam(){return subjects.map(s=>examDate(s.id)).sort()[0]||DEFAULT_DATE}
export function dday(){const d=dayDiff(todayKey(),firstExam());return d>0?`D-${d}`:d===0?'D-DAY':'시험 종료'}
export const daysLeft=id=>dayDiff(todayKey(),examDate(id))

function conceptLeft(id){let done={};try{done=JSON.parse(localStorage.getItem(PROGRESS_KEY)||'{}').concepts||{}}catch{}const list=guides[id]||[];return list.filter(g=>!done[g.id]).length}

function generate(date){
 const tasks=[]
 const order=[...subjects].filter(s=>dayDiff(date,examDate(s.id))>=0).sort((a,b)=>examDate(a.id).localeCompare(examDate(b.id))||['high','mid','low'].indexOf(weightOf(a.id))-['high','mid','low'].indexOf(weightOf(b.id)))
 for(const s of order){
  const d=dayDiff(date,examDate(s.id)),w=weightOf(s.id),stats=studyStats(s.id),wrong=wrongStats(s.id)
  if(d===0){tasks.push({key:`${s.id}:wrong-final`,subject:s.id,kind:'wrong',count:Math.max(wrong,10),label:'시험 직전 틀린 카드 마지막 확인'});continue}
  if(d<=2){
   tasks.push({key:`${s.id}:mock`,subject:s.id,kind:'mock',count:1,label:'모의고사 1회 (10문항)'})
   tasks.push({key:`${s.id}:wrong`,subject:s.id,kind:'wrong',count:Math.max(wrong,10),label:'틀린 카드만 반복'})
   continue
  }
  const L=d-2,c=Math.ceil(conceptLeft(s.id)*COVER[w].concept/L),n=Math.ceil(stats.newCount*COVER[w].cards/L)
  if(c>0)tasks.push({key:`${s.id}:concept`,subject:s.id,kind:'concept',count:c,label:`개념 ${c}개 익히기`})
  if(n>0)tasks.push({key:`${s.id}:cards`,subject:s.id,kind:'cards',count:n,label:`새 암기카드 ${n}장`})
  if(stats.due>0)tasks.push({key:`${s.id}:due`,subject:s.id,kind:'due',count:stats.due,label:`오늘 복습 ${stats.due}장`})
 }
 return tasks
}
function todayPlan(force=false){
 const key=todayKey(),old=plan.days[key]
 if(!old||force){const done=old?.done||{};plan.days[key]={tasks:generate(key),done};for(const k of Object.keys(plan.days))if(dayDiff(k,key)>14)delete plan.days[k];save()}
 return plan.days[key]
}
const minutes=t=>Math.round(t.count*(MIN[t.kind]||1))
export function todaySummary(){const p=todayPlan();const done=p.tasks.filter(t=>p.done[t.key]).length;return {total:p.tasks.length,done,minutes:p.tasks.filter(t=>!p.done[t.key]).reduce((a,t)=>a+minutes(t),0)}}
const nameOf=id=>subjects.find(s=>s.id===id)?.name||id

export function plannerView(){
 const p=todayPlan(),sum=todaySummary(),phase=dayDiff(todayKey(),firstExam())
 const groups=subjects.map(s=>({s,list:p.tasks.filter(t=>t.subject===s.id)})).filter(g=>g.list.length).sort((a,b)=>examDate(a.s.id).localeCompare(examDate(b.s.id)))
 const wrongAll=subjects.reduce((a,s)=>a+wrongStats(s.id),0)
 return `<section class="plan-page">
 <div class="plan-hero"><div><span class="eyebrow">TODAY · ${esc(todayKey())}</span><h1>${esc(dday())} 오늘 할 일</h1><p>${sum.done}/${sum.total}개 완료 · 남은 예상 시간 약 ${Math.floor(sum.minutes/60)}시간 ${sum.minutes%60}분</p></div><div class="plan-ring"><strong>${sum.total?Math.round(sum.done/sum.total*100):0}%</strong><small>오늘 진행률</small></div></div>
 <div class="progress"><i style="width:${sum.total?Math.round(sum.done/sum.total*100):0}%"></i></div>
 <p class="note plan-phase">${phaseText(phase)}</p>
 ${wrongAll?`<button class="plan-wrong-banner" data-plan-open="__wrong:wrong"><strong>전 과목 틀린 카드 ${wrongAll}장</strong><span>오답만 모아서 반복하기 →</span></button>`:''}
 ${groups.length?groups.map(({s,list})=>`<div class="plan-group"><div class="plan-group-head"><strong>${esc(s.name)}</strong><span>시험 ${esc(examDate(s.id).slice(5).replace('-','/'))} · ${daysLeft(s.id)>0?'D-'+daysLeft(s.id):'D-DAY'} · ${WEIGHT_LABEL[weightOf(s.id)]}</span></div>${list.map(t=>`<div class="plan-task ${p.done[t.key]?'done':''}"><label><input type="checkbox" data-plan-done="${esc(t.key)}" ${p.done[t.key]?'checked':''}><span>${esc(t.label)}</span><small>약 ${minutes(t)}분</small></label><button class="button secondary" data-plan-open="${esc(t.subject)}:${esc(t.kind)}">하기 →</button></div>`).join('')}</div>`).join(''):'<div class="study-result"><h3>오늘 할 일이 없습니다</h3><p>모든 시험이 끝났거나 학습할 내용을 모두 마쳤습니다.</p></div>'}
 <div class="button-row"><button class="button secondary" data-plan-regen>남은 분량으로 오늘 계획 다시 짜기</button></div>
 <details class="plan-settings"><summary>과목별 시험 날짜·우선순위 설정</summary><p class="note">시험 시간표가 나오면 날짜를 바꾸세요. 바꾸면 오늘 계획이 다시 계산됩니다.</p><div class="plan-settings-grid">${subjects.map(s=>`<div><strong>${esc(s.name)}</strong><input type="date" data-plan-date="${s.id}" value="${esc(examDate(s.id))}"><select data-plan-weight="${s.id}">${Object.entries(WEIGHT_LABEL).map(([v,l])=>`<option value="${v}" ${weightOf(s.id)===v?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')}</div></details>
 </section>`
}
function phaseText(d){
 if(d>=3)return '지금은 개념 → 암기카드 단계입니다. 모의고사는 시험 이틀 전부터 풉니다. 수학은 교재 대표 예제만 보세요.'
 if(d>=1)return '마무리 단계입니다. 새 내용보다 모의고사와 틀린 카드 반복에 집중하세요.'
 return '시험 당일입니다. 틀린 카드만 빠르게 훑고 들어가세요.'
}
export function bindPlanner(render,open){
 document.querySelectorAll('[data-plan-done]').forEach(box=>box.addEventListener('change',()=>{const p=todayPlan();p.done[box.dataset.planDone]=box.checked;save();render()}))
 document.querySelectorAll('[data-plan-open]').forEach(button=>button.addEventListener('click',()=>{const [id,kind]=button.dataset.planOpen.split(':');open(id,kind)}))
 document.querySelector('[data-plan-regen]')?.addEventListener('click',()=>{todayPlan(true);render()})
 document.querySelectorAll('[data-plan-date]').forEach(input=>input.addEventListener('change',()=>{if(input.value){plan.exams[input.dataset.planDate]=input.value;todayPlan(true);render()}}))
 document.querySelectorAll('[data-plan-weight]').forEach(select=>select.addEventListener('change',()=>{plan.weights[select.dataset.planWeight]=select.value;todayPlan(true);render()}))
}
