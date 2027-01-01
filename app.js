(async()=>{

let status=document.createElement('button')
const cached=()=>{try{
const key='nabd-recent'
const data=JSON.parse(sessionStorage.getItem(key)||'null')
if(data?.['data/dashboard.json']?.generated>window.__FD['data/dashboard.json'].generated)window.__FD=data
}catch{}}
cached()
// Rendering is independent of network speed. Only the JSON block is consumed.
const source='https://raw.githubusercontent.com/mcod1776/fitness-dashboard/gh-pages/index.html'
const mirror='https://mcod1776.github.io/fitness-dashboard/'
async function readUpdate(url){
 const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error('source unavailable')
 const t=await res.text(),start='<script>window.__FD=',end=';(function(){const of=window.fetch'
 const a=t.indexOf(start),b=t.indexOf(end,a+start.length)
 if(a<0||b<0)throw Error('snapshot not found')
 const raw=t.slice(a+start.length,b)
 const obj=JSON.parse(raw),d=obj['data/dashboard.json']
 if(!d?.v4?.summary||!d.daily||!d.acts?.length||!d.v4.test3200?.cfg||!d.v4.today_metrics||!d.generated||!d.days||!Array.isArray(d.body)||!d.today)throw Error('snapshot incomplete')
 return {obj,raw,stamp:d.generated}
}
async function fromGithub(){
 // Use the current revision so a manual refresh isn't hidden by branch URL caching.
 try{
  const res=await fetch('https://api.github.com/repos/mcod1776/fitness-dashboard/commits/gh-pages?t='+Date.now(),{cache:'no-store',credentials:'omit',headers:{Accept:'application/vnd.github.sha'},signal:AbortSignal.timeout(4500)})
  if(res.ok){
   const sha=(await res.text()).trim()
   if(/^[a-f0-9]{40}$/.test(sha))return await readUpdate(source.replace('gh-pages',sha))
  }
 }catch{}
 return readUpdate(source+'?t='+Date.now()).catch(()=>readUpdate(mirror))
}
async function refresh(manual=false){
 if(status.disabled)return
 status.disabled=true
 status.setAttribute('aria-busy','true')
 const caption=status.querySelector('span')
 if(manual&&caption)caption.textContent='جارٍ التحديث'
 const note=document.getElementById('stamp5')
 const banner=document.getElementById('nabdBar')
 const show=text=>{banner.textContent=text;banner.className='on';setTimeout(()=>{if(banner.textContent===text)banner.className=''},5000)}
 try{
  const latest=manual?await fromGithub():await initialRequest
  if(!latest)throw Error('unavailable')
  const title=note.querySelector('span')
  if(title)title.textContent='آخر تحديث'
  if(latest.stamp>loaded){
   try{sessionStorage.setItem('nabd-recent',latest.raw)}catch{throw Error('storage')}
   try{sessionStorage.setItem('nabd-updated',latest.stamp)}catch{}
   const btn=document.createElement('button')
   btn.textContent='عرض البيانات الجديدة'
   btn.onclick=()=>location.reload()
   note.replaceChildren(btn)
   if((manual||!touched)&&!document.querySelector('dialog[open]')&&!['labs','body'].includes(FD.current)&&!document.querySelector('input:focus,textarea:focus'))location.reload()
   else{
    banner.replaceChildren('وصل تحديث جديد ',btn.cloneNode(true))
    banner.lastChild.onclick=btn.onclick
    banner.className='on ok'
    const hide=document.createElement('button');hide.textContent='لاحقاً';hide.onclick=()=>banner.className='';banner.append(hide)
   }
  }else if(manual)show('آخر نسخة منشورة على GitHub · '+loaded)
  document.documentElement.dataset.fresh='yes'
 }catch{
  document.documentElement.dataset.fresh='unknown'
  const label=note.querySelector('span')
  if(label)label.textContent='نسخة محفوظة'
  if(manual)show('تعذّر الاتصال بالمصدر. تقدر تراجع آخر نسخة محفوظة.')
 }finally{status.disabled=false;status.removeAttribute('aria-busy');if(caption)caption.textContent='تحديث'}
}
// Use fresh data immediately when available, without blocking the UI on slow connections.
let touched=false
for(const event of ['keydown','pointerdown','wheel','touchstart','input']){
 window.addEventListener(event,()=>{touched=true},{once:true,capture:true,passive:true})
}
const initialRequest=readUpdate(source).catch(()=>readUpdate(mirror)).catch(()=>null)
const first=await Promise.race([initialRequest,new Promise(resolve=>setTimeout(()=>resolve(null),550))])
if(first?.stamp>window.__FD['data/dashboard.json'].generated){
 window.__FD=first.obj
 try{sessionStorage.setItem('nabd-recent',first.raw)}catch{}
}

const loaded=window.__FD['data/dashboard.json'].generated
await window.loadNabd()

;(()=>{
const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const nav=q('#bottomNav'),dialog=q('#tools5')
q('.nb').insertBefore(nav,q('.tool5'))
all('#bottomNav span').forEach((e,i)=>e.textContent=['المقاييس','التمارين','التطوّر','الاختبار','الجسم','الفحوصات'][i])
q('#toolsOpen').onclick=()=>dialog.showModal()
for(const [name,id] of [['جميع المقاييس','metrics'],['ملخّص اليوم','today'],['تصدير بياناتي','openAiModalBtn'],['نسخ الملخّص','quickCopyAiBtn'],['الأجهزة والمزامنة','tab-sources'],['سجل القياسات','sec-fresh'],['الخطة التدريبية','sec-plan']]){
 const b=document.createElement('button');b.className='action5';b.textContent=name
 b.onclick=()=>{dialog.close();if(id.endsWith('Btn'))q('#'+id).click();else location.hash=id}
 dialog.append(b)
}
q('#tab-sources').prepend(q('#syncStrip'),q('#syncBtn'),q('#srcPills'))
const home=q('#screen-today'),hub=document.createElement('div')
hub.id='hub';home.prepend(hub)
const captions=['ملخّص اليوم','سجل التمارين','تطوّر الأداء','اختبار ٣٢٠٠ متر','الجسم والتغذية']
all('main .screen').forEach((e,i)=>{
 if(i&&captions[i])e.insertAdjacentHTML('afterbegin','<h2 class="page5">'+captions[i]+'</h2>')
})
const chips=home.querySelector('.chips')
chips.insertAdjacentHTML('afterbegin','<button class="chip" data-goto="hub">ملخّصي</button><button class="chip" data-goto="sec-summary">التقرير</button>')
function select(){
 const id=location.hash.slice(1).split('/').pop()
 if(id==='tab-maps' && !P.map)requestAnimationFrame(()=>{if(!P.map)proMapInit()})
 const t=document.getElementById(id)
 for(const el of all('main .screen')){
  if(el.id==='screen-labs')continue
  const secs=[...el.children].filter(x=>x.matches("section,#hub"))
  const current=secs.find(x=>x===t||x.contains(t))||secs[0]
  for(const sec of secs)sec.classList.toggle('fold5',sec!==current)
  for(const btn of el.querySelectorAll('.chip'))btn.classList.toggle('active5',btn.dataset.goto===current?.id)
  if(el===home){chips.hidden=current===hub||current?.id==='metrics';el.prepend(chips)}
  if(el.querySelector('.switchPage'))el.querySelector('.switchPage').value=current.id
  for(const b of el.querySelectorAll('.chip'))b.setAttribute('aria-pressed',b.classList.contains('active5'))
  if(!el.hidden)el.querySelector('.chip.active5')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 if(typeof P!=='undefined'&&P.map)setTimeout(()=>P.map.invalidateSize(),100)
 window.dispatchEvent(new Event('resize'))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('.chip[data-goto]')
 if(b){e.stopPropagation();location.hash=b.dataset.goto==='hub'?'today':b.dataset.goto}
},true)
window.addEventListener('hashchange',select,true)
window.addEventListener('hashchange',()=>{const el=document.getElementById(location.hash.slice(1));if(!el||el.matches('section,#hub'))window.scrollTo({top:0,behavior:'instant'})})
const d=window.__FD['data/dashboard.json'],v=d.v4,s=v.summary,c=v.test3200.cfg
const fmt5=x=>x==null?'—':Number(x).toLocaleString('en-US',{maximumFractionDigits:2})
const date=x=>x?x.slice(5).split('-').reverse().join('/'):'—'
const clock=n=>!Number.isFinite(n)?'—':Math.floor(Math.round(n)/60)+':'+String(Math.round(n)%60).padStart(2,'0')
const day=new Date(d.today+'T12:00:00Z').toLocaleDateString('ar-AE-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
const today=new Date(Date.now()+14400000).toISOString().slice(0,10)
const symbols={
 lab:'M8 3h8M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7.5 14h9',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',up:'M12 16V3m-5 5 5-5 5 5M3 14v7h18v-7',plus:'M12 4v16M4 12h16',
 home:'M3 10L12 3l9 7v11h-6v-7H9v7H3z',run:'M14 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M4 11l3-4h6l3 5h5M13 7l-4 7 6 2 1 5M9 14l-3 5H2',
 walk:'M12 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0M5 13l2-4 6-2 3 5h4M13 7l-2 7 4 2 2 6M11 14l-4 7',
 trend:'M3 17l7-7 4 4 7-9M14 5h7v7',target:'M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4M12 12l9-9m-5 5V4l3-3v4h4l-3 3z',
 body:'M10 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0M3 9h18M9 9v6l-2 7m8-13v6l2 7',
 chat:'M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 4v-4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM6 11h3l2-4 2 8 2-4h3',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',adjust:'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',pulse:'M2 12h5l3-8 4 16 3-8h5',watch:'M8 6l1-4h6l1 4M8 18l1 4h6l1-4M5 9q0-3 3-3h8q3 0 3 3v6q0 3-3 3H8q-3 0-3-3zM12 9v3l2 1',
 dots:'M5 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 sync:'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2M3 14l1 2a8.5 8.5 0 0 0 16-1',
 bolt:'M13 2 4 14h7l-1 8 10-13h-8z',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12zM17 3v6m-3-3h6',
 heart:'M20 5Q16 1 12 6Q8 1 4 5Q-1 10 12 21Q25 10 20 5M3 12h5l2-3 3 6 2-3h6',
 steps:'M6 3c-3 0-4 5-3 9h6c0-4 1-9-3-9zM4 15h5v2a2.5 2.5 0 0 1-5 0zM17 6c3 0 4 5 3 9h-6c0-4-1-9 3-9zM19 18h-5v1a2.5 2.5 0 0 0 5 0z',
 play:'M6 4l13 8-13 8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',close:'M6 6l12 12M6 18L18 6',send:'M4 12h16m-7-7 7 7-7 7',cal:'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16',info:'M12 7v.3m0 3v6m9-4.5a9 9 0 1 1-18 0 9 9 0 1 1 18 0',download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5'
}
const ic=k=>`<svg class="i6" aria-hidden="true" viewBox="0 0 24 24" fill="${['play','pause','dots'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[k]}"/></svg>`
all('#bottomNav .bn-item').forEach((b,i)=>{
 b.firstElementChild.outerHTML=ic(['pulse','run','trend','target','body','lab'][i])
 b.addEventListener('click',()=>{if(location.hash!==b.hash)location.hash=b.hash})
})
q('#toolsOpen').innerHTML=ic('dots')
q('#askAI').innerHTML=ic('chat')+'اسأل نبض'
function addScreen(screen,id,title){
 const bar=q('#screen-'+screen+' .chips')
 bar.insertAdjacentHTML('afterbegin',`<button class="chip" data-goto="${id}">${title}</button>`)
 bar.insertAdjacentHTML('afterend',`<section id="${id}"></section>`)
 return q('#'+id)
}
const ledger=addScreen('workouts','ledger','السجل'), trend=addScreen('progress','trend6','نظرة عامة')
const activities=[...d.acts.map(a=>({...a,src:a.merge?.merged?'Garmin + WHOOP':'Garmin'})),...d.whoop_only.map(a=>({...a,src:'WHOOP',type:a.sport,avg_hr:a.avg,max_hr:a.max})),...(d.manual_only||[]).map(a=>({...a,src:'يدوي',type:a.type||a.sport}))].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))
const num=Number.isFinite, sum=(arr,f)=>arr.reduce((acc,x)=>acc+(f(x)||0),0)
const kind=a=>a.type==='running'?'جري':a.type==='walking'?'مشي':a.type==='cycling'?'دراجة':'نشاط'
const rate=a=>a?.dur_s>0&&a.km>0?a.km*3600/a.dur_s:null
const dayGap=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
const delta=(x,y)=>num(x)&&y>0?100*(x/y-1):null
const pct=x=>num(x)?((x.toFixed(1)>0?'+':'')+x.toFixed(1)+'%'):'—'
const color=x=>!num(x)?'':x<0?'down6':'green6'
const hrDiff=(a,b)=>num(a.avg_hr)&&num(b?.avg_hr)?a.avg_hr-b.avg_hr:null
const pulseNote=(a,b)=>{
 const n=hrDiff(a,b)
 return n===null?'ما عندنا نبض للحصتين.':Math.abs(n)<1?'متوسط النبض متساوٍ في الحصتين.':`متوسط النبض ${n>0?'ارتفع':'نزل'} من ${b.avg_hr} إلى ${a.avg_hr} نبضة/د.`
}
const fullDate=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString('ar-AE-u-nu-latn',{day:'numeric',month:'long',timeZone:'Asia/Dubai'})
const label=a=>kind(a)+' · '+date(a.date)+' · '+t12(a.time)
const comparable=(a,b)=>rate(a)&&rate(b)&&a.type===b.type&&a.env===b.env&&a.gps===b.gps&&a.src!=='WHOOP'&&b.src!=='WHOOP'&&Math.abs(b.km/a.km-1)<=.15&&dayGap(a.date,b.date)>0&&dayGap(a.date,b.date)<=90
activities.forEach((a,i)=>{
 a.idx=i
 a.peers=activities.filter(b=>comparable(a,b))
 a.base=a.peers[0]
 a.change=delta(rate(a),rate(a.base))
 a.even=a.peers.find(b=>hrDiff(a,b)!==null&&Math.abs(hrDiff(a,b))<=5)
 // Inverse-distance k-nearest-neighbor estimate from prior same-type efforts.
 if(a.avg_hr&&rate(a)){
 const near=activities.filter(b=>b.avg_hr&&comparable(a,b)&&Math.abs(b.avg_hr-a.avg_hr)<=12).map(b=>({b,dist:Math.hypot((b.avg_hr-a.avg_hr)/12,(b.km/a.km-1)/.15)})).sort((x,y)=>x.dist-y.dist).slice(0,4)
 if(near.length>=3){
 const w=x=>1/(.2+x.dist)
 a.expected=sum(near,x=>rate(x.b)*w(x))/sum(near,w)
 a.samples=near.length
 }
 }
})
const last=activities[0],base=last.base
const te=a=>num(a.aero_te)?Math.round(a.aero_te*10)/10:null
const effect=a=>te(a)===null?'غير متوفر':te(a)>=5?'حمل مفرط':te(a)>=4?'تطوير هوائي مرتفع':te(a)>=3?'تطوير هوائي محتمل':te(a)>=2?'محافظة على اللياقة الهوائية':te(a)>=1?'أثر هوائي طفيف':'أثر هوائي محدود'
const stress=a=>a.cls4?.c==='red'
const warning=a=>[...(a.cls4?.flags||[]).slice(0,1),...(a.cls4?.plan_flags||[]).slice(-1)].join(' · ')
const benefit=a=>{
 const value=te(a)
 const intro=value!==null?`تقدير Garmin للأثر الهوائي ${value.toFixed(1)} من 5 يشير إلى ${effect(a)}.`:`أنجزت ${clock(a.dur_s)} دقيقة من النشاط. ما وصلنا تقييم الأثر الهوائي لهالحصة.`
 const an=a.an
 const more=an?.run_s>0&&a.type==='running'?` سجّلت ${clock(an.run_s)} دقيقة جري فعلي${an.longest_bout_m?' وأطول مقطع متواصل كان '+fmt5(an.longest_bout_m)+' متر':''}.`:a.km>0?` قطعت ${fmt5(a.km)} كم في ${clock(a.dur_s)} دقيقة.`:''
 return intro+more+(stress(a)?' الحصة مسجّلة بإجهاد مرتفع، فخذ هالشي في الحسبان.':'')
}
const reason=a=>!rate(a)?'ما عندنا مسافة وزمن كافيين لحساب السرعة.':'ما لقينا حصة أقدم بنفس النوع وطريقة القياس وبمسافة قريبة خلال 90 يوم.'
function compare(a,b=a.base){
 if(!b)return reason(a)
 const change=delta(rate(a),rate(b))
 return `مقارنة بحصة ${fullDate(b.date)} (${fmt5(b.km)} كم)، متوسط سرعتك ${change>0?'زاد':change<0?'انخفض':'ما تغيّر'} ${change?Math.abs(change).toFixed(1)+'٪':''} من ${rate(b).toFixed(2)} إلى ${rate(a).toFixed(2)} كم/س. ${pulseNote(a,b)} ${hrDiff(a,b)>5&&change>0?'السرعة الأعلى رافقها مجهود أكبر. ':''}هالنسبة تخص السرعة، وزيادة اللياقة تحتاج اتجاهاً متكرراً.`
}
const evenNote=a=>a.even?`عند نبض متقارب (فرق 5 نبضات أو أقل)، ${compare(a,a.even)}`:'ما حصلت حصة مشابهة بمتوسط نبض قريب، بفرق 5 نبضات أو أقل.'
const modelNote=a=>a.expected?`تقدير النموذج المحلي لسرعتك عند هالمجهود ${a.expected.toFixed(2)} كم/س، اعتماداً على أقرب ${a.samples} حصص سابقة بالمسافة والنبض. سرعتك المسجّلة تختلف عنه بمقدار ${pct(delta(rate(a),a.expected))}. هالتقدير تقريبي.`:'النموذج يحتاج 3 حصص مشابهة على الأقل بفرق نبض ما يتعدّى 12 نبضة، عشان يقدّر سرعتك المعتادة عند هالمجهود.'
function parts(a){
 if(a.type!=='running'||!a.an?.run_kmh)return a.type==='walking'&&a.an?.walk_kmh?'سرعة مقاطع المشي '+fmt5(a.an.walk_kmh)+' كم/س.':''
 const prev=a.base?.an,now=a.an
 const speed=delta(now.run_kmh,prev?.run_kmh)
 const endurance=delta(now.longest_bout_m,prev?.longest_bout_m)
 return 'سرعة مقاطع الجري وحدها '+fmt5(now.run_kmh)+' كم/س'+(num(speed)?' ('+pct(speed)+')':'')+'، وأطول مقطع متواصل '+fmt5(now.longest_bout_m)+' م'+(num(endurance)?' ('+pct(endurance)+')':'')+'. '+(speed>0&&endurance<0?'يعني جريت أسرع على فترات أقصر.':speed<0&&endurance>0?'يعني قطعت مسافة متواصلة أطول بسرعة أقل.':'')
}
function changes(a){
 const b=a.base
 if(!b)return ''
 const pairs=[['سرعة الحصة','كم/س',rate],['سرعة الجري فقط','كم/س',x=>x.type==='running'?x.an?.run_kmh:null],['أطول جري متواصل','م',x=>x.type==='running'?x.an?.longest_bout_m:null],['سرعة المشي','كم/س',x=>x.an?.walk_kmh]]
 const series=pairs.filter(([l,u,f])=>f(a)>0&&f(b)>0)
 if(series.length<2)return ''
 return `<div class="breakdown6"><h3>وين تغيّر أداؤك؟</h3><small>من ${fullDate(b.date)} إلى ${fullDate(a.date)}</small>${series.map(([name,u,f])=>{
 const k=delta(f(a),f(b))
 return `<div class="splitRow6"><span>${name}<small>من ${fmt5(f(b))} إلى ${fmt5(f(a))} ${u}</small></span><bdi class="${color(k)}">${pct(k)}</bdi></div>`
 }).join('')}</div>`
}
const detailBtn=(a,title='تحليل التمرين')=>`<button class="primary" data-review="${a.idx}">${ic('trend')}${title}</button>`
const chatBtn=a=>`<button class="btn6" data-chat="${a.idx}">${ic('chat')}اسأل نبض</button>`
const playBtn=a=>`<button class="btn6" data-clip="${a.idx}">${ic('play')}ملخّص الفيديو</button>`
const method='نقارن متوسط سرعة الحصة كاملة، مع المشي والتوقفات المسجّلة، بآخر حصة من يوم سابق خلال 90 يوم من نفس النوع والبيئة وطريقة القياس بمسافة تختلف حتى 15٪ عن الحالية. النسبة = (السرعة الحالية ÷ السابقة − 1) × 100. التضاريس والجو والجهد قد تختلف.'
const days=[]
for(let i=0;i<Math.min(365,Math.max(30,dayGap(d.today,activities.at(-1).date)+1));i++){
 const iso=new Date(Date.parse(d.today)-i*86400000).toISOString().slice(0,10)
 const items=activities.filter(a=>a.date===iso),matched=items.filter(a=>a.base)
 const pctDay=delta(sum(matched,a=>a.km),sum(matched,a=>rate(a.base)*a.dur_s/3600))
 days.push({iso,items,matched,pctDay,km:items.some(a=>a.km>0)?sum(items,a=>a.km):null})
}
const dayMethod='إذا فيه أكثر من حصة في اليوم، نحسب فرق مجموع المسافات الفعلية عن المسافة المتوقعة لو حافظت في كل حصة على سرعة مرجعها لنفس المدة. ندخل الحصص القابلة للمقارنة فقط. اليوم بلا تمرين أو مرجع يبقى بلا نسبة.'
const meters=[['w_recovery','الاستشفاء','%','#bcf76a','sec-ready','bolt','rec'],['w_asleep_h','النوم','ساعة','#b9a5ff','tab-today','moon','sleep_h'],['g_rhr','نبض الراحة','نبضة/د','#ff8591','tab-today','heart','rhr_g'],['g_steps','الخطوات','خطوة','#6acafa','sec-fresh','steps','steps']]
function spark(key,col){
 const vals=d.daily.filter(x=>num(x[key])).slice(-10).map(x=>x[key])
 if(vals.length<2)return ''
 const mn=Math.min(...vals),range=Math.max(1,Math.max(...vals)-mn)
 const pts=vals.map((v,i)=>[i*104/(vals.length-1)+2,36-30*(v-mn)/range])
 let path='M'+pts[0]
 for(let i=1;i<pts.length;i++){let x=(pts[i-1][0]+pts[i][0])/2;path+=' C'+x+' '+pts[i-1][1]+' '+x+' '+pts[i][1]+' '+pts[i]}
 return `<svg class="spark6" preserveAspectRatio="none" viewBox="0 0 114 50" aria-label="آخر ${vals.length} قراءات"><defs><linearGradient id="g${key}" x2="0" y2="1"><stop stop-color="${col}" stop-opacity=".24"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${path}V50H2Z" fill="url(#g${key})"/><path d="${path}" stroke="${col}" stroke-width="2.5" fill="none"/><circle cx="106" cy="${pts.at(-1)[1]}" r="3" fill="${col}"/></svg>`
}
const getM=k=>v.today_metrics.find(x=>x.key===k)||{}
const rings=[['g_readiness','جاهزية Garmin','#c0fa5e'],['w_recovery','استشفاء WHOOP','#71ddd4'],['g_bb_high','أعلى طاقة Garmin','#b8a2ff']]
const rowItem=a=>`<button class="session6" data-review="${a.idx}"><span class="iconBox" style="--tone:${a.type==='running'?'#bdf66d':'#78c6ff'}">${ic(a.type==='running'?'run':'walk')}</span><span><b>${kind(a)}${a.km?' · <bdi>'+fmt5(a.km)+'</bdi> كم':''}</b><small><bdi>${date(a.date)} · ${t12(a.time)}</bdi> · ${a.src}</small></span><span class="extra6"><bdi>${clock(a.dur_s)}</bdi> د<small>${fmt5(a.avg_hr)} نبضة/د</small></span><span class="eff6">${effect(a)}<small class="${stress(a)?'hot6':''}">${stress(a)?'إجهاد مرتفع':te(a)==null?'لا يوجد تقييم للأثر':'الأثر الهوائي '+te(a).toFixed(1)}</small></span><span class="chg6"><bdi class="${color(a.change)}">${pct(a.change)}</bdi><small>${a.base?'السرعة':'بلا مقارنة'}</small></span></button>`
const dailyPanel=()=>`<div class="box6 perf6"><div class="spread"><h2>أداؤك اليومي</h2><div class="seg6"><button data-n="7">٧ أيام</button><button data-n="14">١٤ يوم</button><button data-n="30">٣٠ يوم</button></div></div><div class="spread"><div class="switch6"><button data-m="pctDay">تغيّر السرعة</button><button data-m="km">المسافة</button></div><button class="link6" data-help aria-label="طريقة الحساب">${ic('info')}</button></div><div class="dateBars"></div><div class="dayRead6" aria-live="polite"></div></div>`

const dayLink=(to,txt,icon)=>`<a class="goTile" href="#${to}"><span>${ic(icon)}</span>${txt}</a>`
const formatDuration=(n)=>!num(n)?'—':n>=3600?Math.floor(n/3600)+':'+clock(n%3600).padStart(5,'0'):clock(n)
const todayData=today===d.today
const redNotes=s.notes.filter(n=>n.level==='red')
const bestNote=redNotes.at(-1)
const noteText7=txt=>esc(txt).replace(/(\d+) ث متواصلة/g,(_,secs)=>'<bdi>'+Math.floor(secs/60)+'</bdi> د و<bdi>'+secs%60+'</bdi> ث متواصلة').replace(/حصة (\d+\/\d+) (\d+:\d+ [صم]) \(Garmin\): نبض فوق (\d+)/,'سجّل Garmin في حصة <bdi>$1</bdi> الساعة <bdi>$2</bdi> نبض فوق <bdi>$3</bdi>')
const stamp=`<div class="syncRow"><div id="stamp5" role="status" title="بتوقيت دبي"><span>آخر تحديث</span><bdi class="stampDT">${date(d.today)} · ${esc(t12(d.generated.slice(-5)))}</bdi></div><button id="sync5" class="sq" title="جلب أحدث القراءات المنشورة على GitHub" aria-label="تحديث البيانات من GitHub">${ic('sync')}<span>تحديث</span></button></div>`
const dateString=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString('ar-AE-u-nu-latn',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Dubai'})
const restTitle=(s.readiness.label==='راحة'&&todayData)?'اليوم راحة':s.readiness.label
const deltaDays=dayGap(c.date,today)
const progressText=deltaDays<0?'تاريخ الاختبار':deltaDays===0?'موعد الاختبار اليوم':deltaDays===1?'باقي يوم':deltaDays===2?'باقي يومين':'باقي '+deltaDays+(deltaDays<=10?' أيام':' يوم')
const hrLabel=num(last.avg_hr)?fmt5(last.avg_hr):'—'
const sessionDelta=base?`<span class="changeTag" dir="ltr">${pct(last.change)}</span> السرعة عن ${fullDate(base.date)}`:''
const readyRings=`<svg class="todayRings" viewBox="0 0 140 140" role="img" aria-label="مؤشرات الجاهزية" fill="none">
 <g transform="rotate(-90 70 70)">${rings.map(([key,name,col],i)=>{
 const val=getM(key).value
 const r=60-i*16
 return `<circle cx="70" cy="70" r="${r}" stroke="${col}" opacity=".115" stroke-width="11"/>`+(num(val)&&val>0?`<circle cx="70" cy="70" r="${r}" stroke="${col}" stroke-linecap="round" stroke-width="11" pathLength="100" stroke-dasharray="${val} 100"/>`:'')
 }).join('')}</g><g transform="translate(57 57) scale(1.08)" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${symbols.pulse}"/></g></svg>`
const readyRows=rings.map(([key,name,col],i)=>{
 const m=getM(key)
 return `<div><em style="--tone:${col}"></em><span>${['الجاهزية','الاستشفاء','أعلى طاقة'][i]} <small>${esc(m.source)} ${m.date===d.today?'':date(m.date)}</small></span><bdi>${fmt5(m.value)}${num(m.value)&&i===1?'%':''}</bdi></div>`
}).join('')
const intro=document.createElement('div')
intro.id='pageTop'
intro.innerHTML=`<div><h1></h1><span></span></div>${stamp}`
q('main').prepend(intro)
hub.innerHTML=`
<div class="heroGrid">
 <article class="lastRun">
  <div class="lastInside">
   <div class="lastTitle">${ic(last.type==='walking'?'walk':'run')} آخر تمرين <i></i> ${kind(last)} <i></i> ${fullDate(last.date)}</div>
   <div class="lastNumber"><bdi dir="ltr">${last.km>0?last.km.toFixed(2):formatDuration(last.dur_s)}</bdi> ${last.km>0?'كم':'المدة'}</div>
   <div class="lastStats">
    <span><small>المدّة</small><bdi>${formatDuration(last.dur_s)}</bdi></span>
    <span><small>الوتيرة <u>د/كم</u></small><bdi>${rate(last)?clock(3600/rate(last)):'—'}</bdi></span>
    <span><small>متوسط النبض</small><bdi>${hrLabel}</bdi></span>
   </div>
   <div class="lastActions">${detailBtn(last)}<button class="filmButton" data-clip="0">${ic('play')} الملخّص <bdi>0:15</bdi></button></div>
  </div>
 </article>
 <article class="panel7 readyPanel">
  <div class="spread"><h2>جاهزيتك</h2><a class="link6" href="#sec-ready">التفاصيل</a></div>
  <div class="ringBox">${readyRings}<div class="ringKeys">${readyRows}</div></div>
  <div class="planToday"><div><strong>${esc(restTitle)}</strong><small>تقدير آلي · ${fullDate(d.today)}</small></div><a href="#sec-plan" class="btn6">${ic('cal')} خطّتي</a></div>
 </article>
</div>
${bestNote?`<a class="alertLine" href="#sec-summary">${ic('heart')}<span>${noteText7(bestNote.text).replaceAll('؛','،')}</span><b>التقرير</b></a>`:''}
<div class="matchTitle spread"><h2>مؤشراتي</h2><a class="link6" href="#metrics" style="margin-inline-start:auto;margin-inline-end:8px">جميع المقاييس</a><button class="link6" id="arrange">${ic('adjust')} تخصيص</button></div>
<div class="meters6" id="myMetrics"></div>
<div class="dayGrid">
 <article class="panel7 weekFlow">
  <div class="spread"><h2>آخر سبعة أيام</h2><a class="link6" href="#workouts">كل التمارين</a></div>
  <div id="weekDays"></div>
  <div id="weekInfo" aria-live="polite"></div>
 </article>
 <a href="#test3200" class="panel7 targetPanel">
  <div class="spread"><h2 class="row6">${ic('target')} هدف الاختبار</h2><b>${progressText}</b></div>
  <strong><bdi>${fmt5(c.distance_m)}</bdi> متر في <bdi>${clock(c.target_s)}</bdi></strong>
  <span>${esc(c.date_label)} · الوتيرة <bdi>${clock(c.pace_s_km)}</bdi> د/كم</span>
 </a>
</div>
<div class="links7">${dayLink('sec-summary','تقريري','info')}${dayLink('tab-cal','التقويم','cal')}${dayLink('metrics','جميع المقاييس','pulse')}${dayLink('tab-sources','أجهزتي','watch')}</div>
`
const week=days.slice(0,7).reverse()
const namesAr=['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت']
q('#weekDays').innerHTML=week.map(({iso,items},i)=>`<button data-wd="${i}" aria-label="${fullDate(iso)}"><span>${namesAr[new Date(iso).getUTCDay()]}</span><bdi>${Number(iso.slice(-2))}</bdi><em>${items.slice(0,3).map(x=>`<i class="${x.type==='running'?'run':'walk'}"></i>`).join('')}</em></button>`).join('')
function showWd(i){
 const o=week[i]
 all('[data-wd]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.wd)===i))
 q('#weekInfo').innerHTML=`<button data-day="${o.iso}"><span>${fullDate(o.iso)} · ${o.items.length===0?'ما تسجّلت حصة':o.items.length===1?kind(o.items[0]):o.items.length===2?'حصّتين':o.items.length+' حصص'} ${o.km?' · <bdi>'+fmt5(o.km)+'</bdi> كم':''}</span><b>${o.matched.length?'<bdi dir="ltr">'+pct(o.pctDay)+'</bdi> في السرعة':'تفاصيل اليوم'}</b></button>`
}
all('[data-wd]').forEach(b=>b.onclick=()=>showWd(+b.dataset.wd))
showWd(6)
const metricOptions=[
 ['g_steps','الخطوات','خطوة','#70d8fa','steps'],
 ['w_asleep_h','النوم','ساعة','#b8a1ff','moon'],
 ['g_rhr','نبض الراحة','نبضة/د','#ff899c','heart'],
 ['w_hrv','تباين النبض','ملّي ثانية','#bff875','pulse'],
 ['w_recovery','الاستشفاء','%','#6ee4cf','bolt'],
 ['g_readiness','الجاهزية','من 100','#cbf476','watch'],
 ['g_bb_high','أعلى طاقة','من 100','#baabff','bolt'],
 ['g_vo2','VO₂ Max','مل/كغ/د','#75d5fb','run'],
 ['g_endurance','درجة التحمّل','نقطة','#ffc581','trend'],
 ['w_rhr','نبض WHOOP','نبضة/د','#ff94a6','heart'],
 ['body_weight','الوزن','كغ','#c2f969','body'],
 ['body_fat_pct','نسبة الدهون','%','#ffa6b1','body'],
 ['body_muscle','كتلة العضلات','كغ','#71dbf8','body'],
 ['body_water','ماء الجسم','كغ','#a3bdff','body']
]
const series7=key=>key.startsWith('body_')?d.body.map(r=>({iso:r.date,val:r[key.slice(5)]})):Object.keys(d.days).sort().map(iso=>({iso,val:d.days[iso][key]}))
const dots7=key=>series7(key).filter(x=>num(x.val)).slice(-14)
const asMetric=(key,val)=>key==='w_asleep_h'&&num(val)?clock(val*60):fmt5(val)
function line7(key,col,id,wide=false){
 const points=dots7(key)
 if(points.length<2)return ''
 const vals=points.map(x=>x.val),lo=Math.min(...vals),hi=Math.max(...vals),width=wide?440:158,height=wide?100:42
 const coords=vals.map((n,i)=>[+(4+i*(width-8)/(vals.length-1)).toFixed(1),+(hi===lo?height/2:height-5-(height-10)*(n-lo)/(hi-lo)).toFixed(1)])
 const path='M'+coords.join('L')
 return `<svg class="miniTrend" role="img" aria-label="آخر ${vals.length} قراءة من ${fullDate(points[0].iso)} إلى ${fullDate(points.at(-1).iso)}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><defs><linearGradient x2="0" y2="1" id="${id}"><stop stop-color="${col}" stop-opacity=".27"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${path}V${height}H4Z" fill="url(#${id})"/><path d="${path}" stroke="${col}" stroke-linejoin="round" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/><circle cx="${coords.at(-1)[0]}" cy="${coords.at(-1)[1]}" r="3" fill="${col}"/></svg>`
}
let picks=[0,1,2,3]
try{const p=JSON.parse(localStorage.getItem('nabd-metrics-1'));if(p?.length===4&&p.every(i=>metricOptions[i]))picks=p}catch{}
function drawMetrics(){
 q('#myMetrics').innerHTML=picks.map(i=>{
 const [key,name,u,col,icon]=metricOptions[i],m=getM(key)
 return `<button data-metric="${i}" class="tile6" style="--tone:${col}"><span class="metric6"><span class="iconBox">${ic(icon)}</span>${name}</span>
 <span class="read6"><bdi dir="ltr">${asMetric(key,m.value)}</bdi> ${u}</span>
 ${line7(key,col,'metric'+i)}<small>${esc(m.source||'')} · ${date(m.date)}</small></button>`
 }).join('')
}
drawMetrics()

const insight=q('#insight'),coach=q('#coach'),cinema=q('#cinema')
const close6=`<button class="sq" data-dismiss aria-label="إغلاق">${ic('close')}</button>`
const open6=(el,html)=>{el.innerHTML=html;if(!el.open)el.showModal();el.scrollTop=0}
const methods=`<details><summary>كيف نحسب النسبة؟</summary><p>${method}</p><p>${dayMethod}</p><p>نقدّر السرعة المعتادة بمتوسط موزون لأقرب 3 إلى 4 حصص مشابهة. نعطي وزناً أعلى لتقارب المسافة ومتوسط النبض. النتيجة وصف للسجل المتاح، وقد تتأثر بالمشي والحرارة والمرتفعات.</p></details>`
const choose=a=>`<label class="choice6"><span>التمرين</span><select aria-label="اختيار التمرين" data-session>${activities.map(x=>`<option value="${x.idx}" ${x===a?'selected':''}>${label(x)}${x.km?' · '+fmt5(x.km)+' كم':''}</option>`).join('')}</select></label>`
function hrChart(a){
 const stream=window.__FD['data/streams/'+a.id+'.json']
 if(!stream?.hr)return ''
 const pts=stream.hr.map((h,i)=>[stream.t[i],h]).filter(([t,h])=>num(t)&&h>0)
 if(pts.length<3)return ''
 const low=Math.min(...pts.map(x=>x[1])),high=Math.max(...pts.map(x=>x[1]))
 const path='M'+pts.map(([t,h])=>(t/Math.max(1,pts.at(-1)[0])*540).toFixed(1)+','+(92-(h-low)*82/Math.max(high-low,1)).toFixed(1)).join(' L')
 return `<div class="trace6"><div class="spread"><b>نبض القلب</b><span>المتوسط ${fmt5(a.avg_hr)} · الأعلى ${fmt5(a.max_hr)}</span></div><svg viewBox="0 0 540 100"><defs><linearGradient id="heart6" x2="0" y2="1"><stop stop-color="#ff8390" stop-opacity=".28"/><stop offset="1" stop-color="#ff8390" stop-opacity="0"/></linearGradient></defs><path d="${path}V100H0Z" fill="url(#heart6)"/><path d="${path}" stroke="#ff8390" stroke-width="2" fill="none"/></svg><div class="spread" dir="ltr"><small>0:00</small><small>${clock(a.dur_s)}</small></div></div>`
}
function review(a){
 const b=a.base
 const rows=[['المسافة (كم)',x=>fmt5(x.km)],['الوقت (د:ث)',x=>clock(x.dur_s)],['السرعة (كم/س)',x=>fmt5(rate(x))],['الوتيرة (د/كم)',x=>rate(x)?clock(Math.round(3600/rate(x))):'—'],['متوسط النبض',x=>fmt5(x.avg_hr)],['أعلى نبض',x=>fmt5(x.max_hr)],['أطول جري متواصل (م)',x=>fmt5(x.an?.longest_bout_m)],['هبوط النبض في دقيقة',x=>fmt5(x.an?.hr_rec_60s)],['السعرات',x=>fmt5(x.kcal)],['الأثر الهوائي',x=>fmt5(te(x))]]
 open6(insight,`<div class="spread"><h2>تحليل التمرين</h2>${close6}</div>${choose(a)}
 <div class="reviewHero"><span>${a.src} · ${a.gps?'GPS':a.km?'مسافة تقديرية':'دون مسافة'}</span><h2 class="${color(a.change)}">${b?'<bdi dir=ltr>'+pct(a.change)+'</bdi> في السرعة':effect(a)}</h2><p>${compare(a)}</p></div>
 <div class="row6 controls6">${chatBtn(a)}${playBtn(a)}</div>
 ${warning(a)?`<div class="notice6">${esc(warning(a))}</div>`:''}
 <h3>شو استفدت؟</h3><p>${benefit(a)}</p>${changes(a)}
 ${b?`<h3>واللياقة؟</h3><p>${a.even===b?'متوسط النبض متقارب. راقب تكرار النتيجة في حصص أخرى.':evenNote(a)}</p>${a.expected?'<p>'+modelNote(a)+'</p>':''}`:''}
 ${hrChart(a)}
 <div class="matrix6"><div><b>المؤشر</b><b>${date(a.date)}</b><b>${b?date(b.date):'المرجع'}</b></div>${rows.filter(([l,f])=>f(a)!=='—'||b&&f(b)!=='—').map(([l,f])=>`<div><span>${l}</span><bdi>${f(a)}</bdi><bdi>${b?f(b):'—'}</bdi></div>`).join('')}</div>
 ${methods}${a.id&&a.src!=='WHOOP'?`<button class="btn6" data-expert="${a.idx}">كل تفاصيل الحصة</button>`:''}`)
}
const dayText=o=>!o.items.length?'ما تسجّل تمرين في هاليوم.':o.matched.length?`تغيّر السرعة ⁦${pct(o.pctDay)}⁩ · ${o.matched.length} من ${o.items.length} للمقارنة`:'ما فيه حصة قابلة للمقارنة.'
function dayDetails(o){
 open6(insight,`<div class="spread"><h2>${fullDate(o.iso)}</h2>${close6}</div><p>${dayText(o)}</p>${o.items.map(rowItem).join('')}${methods}`)
}
trend.innerHTML=dailyPanel()+`<div class="box6"><div class="spread"><h2>يوم بيوم</h2><input id="dayPicker" aria-label="اختر اليوم" type="date" min="${days.at(-1).iso}" max="${d.today}" value="${d.today}"></div><div id="daySelected"></div>${methods}<div id="history6"></div><button class="btn6" id="older6">أيام أقدم</button></div>`
function dayRow(o){
 return `<button class="daily6" data-day="${o.iso}"><span>${fullDate(o.iso)} · ${o.items.length===0?'بدون حصة':o.items.length===1?'حصّة واحدة':o.items.length===2?'حصّتين':o.items.length+' حصص'}</span><span class="${color(o.pctDay)}">${dayText(o)}</span></button>`
}
let shown=0
function moreDays(){
 q('#history6').insertAdjacentHTML('beforeend',days.slice(shown,shown+10).map(dayRow).join(''))
 shown+=10;q('#older6').hidden=shown>=days.length
}
q('#older6').onclick=moreDays;moreDays()
q('#dayPicker').onchange=e=>{const o=days.find(x=>x.iso===e.target.value);if(o)dayDetails(o)}
all('.perf6').forEach(el=>{
 let n=7,metric='pctDay',pos=days.findIndex(x=>x.items.length)
 const bars=el.querySelector('.dateBars'),read=el.querySelector('.dayRead6')
 const playDays=nabdPlayer(read,'عرض الأيام',()=>bars.children.length,i=>{
   const col=bars.children[i]
   activate(+col.dataset.i)
   return col.getAttribute('aria-label')
 })
 function activate(i){
 pos=i
 const o=days[i]
 bars.querySelectorAll('button').forEach(b=>b.classList.toggle('pick',+b.dataset.i===i))
 read.innerHTML=`<button class="daily6" data-day="${o.iso}"><span>${fullDate(o.iso)} · ${o.items.length?o.items.map(kind).join(' و '):'لا توجد حصة'}</span><span class="${metric==='km'?'':color(o.pctDay)}">${metric==='km'?(o.km?fmt5(o.km)+' كم':'لا توجد مسافة'):o.matched.length?'<bdi>'+pct(o.pctDay)+'</bdi> في السرعة':o.items.length?'بلا مقارنة':'—'}</span></button>`
 }
 function draw(){
 const win=days.slice(0,n).reverse(),km=metric==='km'
 const max=Math.max(1,...win.map(x=>Math.abs(x[metric]||0)))
 bars.className='dateBars'+(km?' km6':'')+(n===30?' many':'')
 el.querySelectorAll('.seg6 button,.switch6 button').forEach(b=>{const on=+b.dataset.n===n||b.dataset.m===metric;b.classList.toggle('pick',on);b.setAttribute('aria-pressed',on)})
 bars.innerHTML=win.map((x,j)=>{
 const val=x[metric],h=num(val)?Math.max(3,Math.abs(val)/max*(km?127:53)):5,top=(km?152:76)-(val<0?0:num(val)?h:2.5)
 const tag=km?fmt5(val):pct(val)
 return `<button data-i="${n-j-1}" aria-label="${fullDate(x.iso)} ${tag}"><i class="${!num(val)?'off':val<0?'neg':''}" style="height:${h}px;top:${top}px"></i>${num(val)&&n<=7?`<b style="top:${val<0?top+h:top-21}px">${tag}</b>`:''}<span>${x.iso.slice(-2)}</span></button>`
 }).join('')
 playDays();activate(pos>=0&&pos<n?pos:0)
 }
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return
 if(b.dataset.n){n=+b.dataset.n;draw()}
 if(b.dataset.m){metric=b.dataset.m;draw()}
 if(b.dataset.i)activate(+b.dataset.i)
 }
 draw()
})
// Show both devices side by side for a single Dubai calendar day.
const dailyRoot=document.createElement('section')
dailyRoot.id='archive'
const allRoot=document.createElement('section')
allRoot.id='metrics'
home.append(allRoot)
window.renderMeasures({root:allRoot,d,ic,esc,today,activities,dateString,isoAdd,fmt5})
home.append(dailyRoot)
chips.querySelector('[data-goto="hub"]').insertAdjacentHTML('afterend','<button class="chip" data-goto="metrics">المقاييس</button><button class="chip" data-goto="archive">الجدول</button>')
function renderArchive(){
 const sections=[
 ['النبض والتنفس','heart',[
 ['نبض الراحة','نبضة/د','g_rhr','w_rhr'],
 ['تباين النبض HRV','ملّي ثانية','g_hrv','w_hrv'],
 ['الأكسجين SpO₂','%','g_spo2','w_spo2'],
 ['معدّل التنفس','نفس/د','g_resp','w_resp'],
 ['حرارة الجلد','°C',null,'w_skin']]],
 ['النوم','moon',[
 ['وقت النوم','وقت','g_bed','w_bed'],
 ['الاستيقاظ','وقت','g_wake','w_wake'],
 ['إجمالي النوم','س:د','g_sleep_h','w_asleep_h'],
 ['النوم العميق','س:د','g_deep_h','w_deep_h'],
 ['النوم الخفيف','س:د','g_light_h','w_light_h'],
 ['حركة العين السريعة','س:د','g_rem_h','w_rem_h'],
 ['اليقظة','س:د','g_awake_h','w_awake_h'],
 ['الوقت في السرير','س:د',null,'w_inbed_h'],
 ['احتياج النوم','س:د',null,'w_need_h'],
 ['درجة النوم','من 100','g_sleep_score',null],
 ['أداء النوم','%',null,'w_sleep_perf'],
 ['كفاءة النوم','%',null,'w_sleep_eff'],
 ['انتظام النوم','%',null,'w_sleep_cons'],
 ['انقطاعات النوم','مرّة',null,'w_disturb']]],
 ['الجاهزية والطاقة','bolt',[
 ['الجاهزية','من 100','g_readiness',null],
 ['الاستشفاء','%',null,'w_recovery'],
 ['أعلى طاقة','من 100','g_bb_high',null],
 ['أدنى طاقة','من 100','g_bb_low',null],
 ['وقت التعافي','س:د','g_recovery_h',null],
 ['التوتر','من 100','g_stress',null],
 ['أعلى توتر','من 100','g_stress_max',null],
 ['الإجهاد Strain','من 21',null,'w_strain']]],
 ['الحركة واللياقة','run',[
 ['الخطوات','خطوة','g_steps','w_steps'],
 ['السعرات','سعرة','g_kcal','w_kcal'],
 ['سعرات النشاط','سعرة','g_active_kcal',null],
 ['دقائق الشدّة','دقيقة','g_intensity',null],
 ['VO₂ Max','مل/كغ/د','g_vo2',null],
 ['التحمّل','نقطة','g_endurance',null],
 ['الحمل الحاد','','g_load_acute',null],
 ['الحمل المزمن','','g_load_chronic',null]]]
 ]
 const dates=[...new Set([...Object.keys(d.days),...d.body.map(o=>o.date)])].sort()
 const vals=[['weight','الوزن'],['muscle','العضلات'],['fat_pct','نسبة الدهون'],['fat_kg','الدهون'],['water','الماء'],['bone','العظم'],['visceral','مؤشر الدهون الحشوية'],['ffm','الكتلة الخالية من الدهون']]
 let position=dates.length-1
 dailyRoot.innerHTML=`<div class="panel7 log7Head">
 <div class="spread"><h2>سجلّ القراءات</h2><label><input type="date" aria-label="تاريخ القراءات" id="recordsDate" min="${dates[0]}" max="${dates.at(-1)}" value="${dates[position]}"></label></div>
 <div class="spread log7day"><button class="btn6" data-shift="-1">السابق</button><b></b><button class="btn6" data-shift="1">التالي</button></div>
 <p>القراءات بتوقيت دبي. كل جهاز يحسب بطريقته، والشرطة (—) تعني إن القراءة ما توفّرت في هاليوم.</p></div>
 <div class="log7out" aria-live="polite"></div>
 <div class="links7">${dayLink('tab-today','المؤشرات بالتفصيل','pulse')}${dayLink('sec-fresh','تاريخ القياسات','cal')}${dayLink('body','تكوين الجسم','body')}${dayLink('tab-sources','أجهزتي','watch')}</div>`
 const picker=q('#recordsDate')
 function paint(iso){
  position=dates.indexOf(iso)
  const x=d.days[iso]||{}
  const b=d.body.filter(y=>y.date===iso).at(-1)
  picker.value=iso
  const prev=dates.filter(t=>t<iso).at(-1),next=dates.find(t=>t>iso)
  const shift=all('#archive [data-shift]')
  shift[0].disabled=!prev;shift[1].disabled=!next
  shift[0].onclick=()=>prev&&paint(prev)
  shift[1].onclick=()=>next&&paint(next)
  q('.log7day b').textContent=dateString(iso)
  const val=(key,unit)=>{
   if(!key||x[key]==null)return '—'
   if(unit==='وقت')return esc(t12(x[key].slice(11,16)))
   if(!num(x[key]))return '—'
   return unit==='س:د'?clock(x[key]*60):fmt5(x[key])+(unit==='%'?'%':'')
  }
  const sessions=activities.filter(a=>a.date===iso)
  const out=sections.map(([title,icon,fields])=>{
   const content=fields.map(([name,u,g,w])=>`<div class="log7row"><span>${name} <small>${u!=='وقت'&&u!=='%'?u:''}</small></span><bdi>${val(g,u)}</bdi><bdi>${val(w,u)}</bdi></div>`).join('')
   return `<details class="panel7" ${icon==='heart'?'open':''}><summary><span>${ic(icon)}${title}</span></summary><div class="log7row log7key"><span>المؤشر</span><bdi>Garmin</bdi><bdi>WHOOP</bdi></div>${content}</details>`
  }).join('')
  q('.log7out').innerHTML=(position<0?'<p class="panel7">ما فيه بيانات في هالتاريخ. اختر تاريخ ثاني.</p>':out+
   `<details class="panel7"><summary><span>${ic('body')} الجسم · Withings</span></summary>${b?vals.map(([k,n])=>`<div class="log7row log7scale"><span>${n}</span><bdi>${fmt5(b[k])}</bdi> ${k==='fat_pct'?'%':k==='visceral'?'':'كغ'}</div>`).join(''):'<p>ما فيه قياس للميزان في هاليوم.</p>'}</details>
    <details class="panel7" ${sessions.length?'open':''}><summary><span>${ic('watch')} تمارين اليوم (${sessions.length})</span></summary>${sessions.map(rowItem).join('')||'<p>ما تسجّل تمرين.</p>'}</details>`)
 }
 picker.onchange=()=>{if(picker.value&&picker.validity.valid)paint(picker.value)}
 paint(dates[position])
}
renderArchive()

window.renderWorkoutLog({root:ledger,activities,d,ic,esc,fmt5,clock,rate,pct,te,stress,kind,fullDate})
const bodyRoot=addScreen('body','bodyOverview','نظرة عامة')
window.renderBodyOverview({root:bodyRoot,d,v,ic,esc,fmt5,fullDate,clock})
const goalRoot=addScreen('test3200','goalOverview','الهدف والوتيرة')
window.renderGoalOverview({root:goalRoot,d,v,c,ic,esc,fmt5,fullDate,clock,today})
const labels7={metrics:'جميع المقاييس',archive:'الجدول اليومي','sec-test':'تفاصيل الاختبار','tab-body':'سجل الجسم والتغذية','sec-manual':'إدخالاتي','tab-workouts':'تحليل متقدّم','tab-cal':'التقويم','tab-maps':'المسارات','sec-load':'الحمل التدريبي','sec-progress':'كل المقارنات','tab-more':'النوم وGarmin','sec-radar':'رادار اللياقة','sec-fresh':'تاريخ القياسات','tab-today':'المؤشرات','tab-sources':'الأجهزة'}
const titles={today:'هلا بو سيف',workouts:'تماريني',progress:'تطوّر الأداء',test3200:'اختبار الجري',body:'الجسم والتغذية',labs:'فحوصاتي'}
const pages7=all('main .screen')
for(const el of pages7){
 const bar=el.querySelector('.chips')
 el.querySelector('.page5')?.remove()
 if(!bar)continue
 let btns=[...bar.querySelectorAll('.chip')]
 btns.forEach(b=>{if(labels7[b.dataset.goto])b.textContent=labels7[b.dataset.goto]})
 if(el.id==='screen-workouts')for(const id of ['ledger','tab-cal','tab-maps','tab-workouts','sec-load','sec-zones'])bar.append(bar.querySelector('[data-goto="'+id+'"]'))
 btns=[...bar.querySelectorAll('.chip')]
 if(btns.length>=5){
  const opt=document.createElement('select');opt.setAttribute('aria-label','كل أقسام الصفحة');opt.className='switchPage'
  opt.innerHTML='<option value="" disabled>المزيد</option>'+btns.map(b=>`<option value="${b.dataset.goto}">${b.textContent}</option>`).join('')
  opt.onchange=()=>{location.hash=opt.value==='hub'?'today':opt.value}
  bar.append(opt)
 }
}
function headRoute(){
 const screen=FD.current||'today'
 const id=location.hash.slice(1).split('/').pop()
 const simple=screen==='today'&&(!id||['today','hub'].includes(id))
 const target=document.getElementById(id)
 const extra=target?.closest('section')?.id
 const title=simple?titles.today:screen==='today'?labels7[extra]||home.querySelector('.active5')?.textContent||'تفاصيل اليوم':titles[screen]
 document.body.classList.toggle('onMeasures',id==='metrics')
 const owner=id==='metrics'?q('.m8toolbar'):intro
 const updateEl=q('#sync5').closest('.syncRow')
 if(updateEl.parentElement!==owner)owner.append(updateEl)
 intro.querySelector('h1').textContent=title
 intro.firstElementChild.querySelector('span').textContent=simple?dateString(d.today):id==='metrics'?'Garmin  ·  WHOOP  ·  Withings':''
 intro.hidden=screen==='labs'
 const stale=!todayData&&screen!=='labs'&&id!=='metrics'
 q('#oldData')?.remove()
 if(stale)intro.insertAdjacentHTML('afterend','<a id="oldData" href="#tab-sources">آخر بيانات متاحة من '+fullDate(d.today)+' · راجع حالة الأجهزة</a>')
 for(const el of all('.switchPage')){
 const chosen=el.parentElement.querySelector('.active5')
 const pos=[...el.parentElement.querySelectorAll('button')].indexOf(chosen)
 el.value=pos<3?'':chosen?.dataset.goto||''
 el.classList.toggle('picked',pos>=3)
 }
 document.title='نبض · '+(simple?'اليوم':title)
}
const anchorPages={metrics:"today",archive:"today",bodyOverview:'body',goalOverview:'test3200',ledger:'workouts',trend6:'progress',hub:'today',genomeLab:'labs','lab-home':'labs'}
function routingFix(){
 const key=location.hash.slice(1).split('/').pop()
 if(anchorPages[key]&&FD.current!==anchorPages[key]){FD.show(anchorPages[key]);history.replaceState(null,'','#'+key)}
 if(FD.current==='labs'){
  const labBtns=all('.genomeNav button')
  if(key==='genomeLab')labBtns[1]?.click()
  if(key==='lab-home'||key==='labs')labBtns[0]?.click()
 }
 headRoute()
}
window.addEventListener('hashchange',routingFix)
q('#screen-progress .chips').querySelector('[data-goto="sec-progress"]').textContent='المقارنات'
const comparePeriods=v.progress.windows.filter(w=>[7,14,30,60,90].includes(w.days))
const indicators=[['run_kmh','سرعة الجري','كم/س'],['longest_bout','أطول جري متواصل','د:ث'],['walk_kmh','سرعة المشي','كم/س'],['rhr_g','نبض الراحة','نبضة/د'],['hrv_w','تباين النبض','ملّي ثانية'],['vo2','VO₂ Max','مل/كغ/د']]
const timeline=q('#trend6')
timeline.insertAdjacentHTML('afterbegin',`<article class="panel7 progress7"><div class="spread"><h2>مقارنة بالفترة السابقة</h2><select aria-label="مدة المقارنة" class="perSelect">${comparePeriods.map((x,i)=>`<option value="${i}">${x.days} ${x.days===7?'أيام':'يوم'}</option>`).join('')}</select></div>
 <div id="range7"></div><div id="trends7"></div><p>الشريط الفيروزي للفترة المختارة، والرمادي للسابقة. كل نسبة تخصّ المؤشر المعروض. التفاصيل تبيّن عدد القياسات ومصدرها.</p><a class="link6" href="#sec-progress">تفاصيل المقارنة</a></article>`)
function period(i){
 const w=comparePeriods[i]
 if(!w)return
 const prior=isoAdd(d.today,-w.days)
 q('#range7').textContent=fullDate(isoAdd(d.today,1-w.days))+' إلى '+fullDate(d.today)+' · مقابل '+fullDate(isoAdd(prior,1-w.days))+' إلى '+fullDate(prior)
 q('#trends7').innerHTML=indicators.map(([key,name,u])=>{
 const it=w.rows.find(x=>x.key===key)
 if(!it)return ''
 const val=x=>key==='longest_bout'?clock(x):fmt5(x)
 return `<div><span>${name}</span><bdi dir="ltr" class="${!num(it.pct)||it.pct===0?'':it.better?'green6':'down6'}">${pct(it.pct)}</bdi>
 <strong><bdi>${val(it.b)}</bdi> <small>${u}</small></strong>
 <span aria-hidden="true" class="pair10">${[it.a,it.b].map(x=>num(x)?'<i style="width:'+100*Math.abs(x)/Math.max(.0001,...[it.a,it.b].filter(num).map(Math.abs))+'%"></i>':'<i style="width:0"></i>').join('')}</span>
 <small>السابق <bdi>${val(it.a)}</bdi> · ${esc(it.src)}</small></div>`
 }).join('')
 window.NabdDepth?.comparison(q('#trends7'),indicators.map(([k])=>w.rows.find(x=>x.key===k)).filter(Boolean).map(x=>[x.a,x.b]))
}
period(0);q('.perSelect').onchange=e=>period(+e.target.value)
q('#trend6 #history6').parentElement.classList.add('dayHistory')

document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const f=b.dataset
 if('dismiss' in f)b.closest('dialog').close()
 if('help' in f){open6(insight,`<div class="spread"><h2>قراءة الأرقام</h2>${close6}</div>${methods.replace('<details>','<details open>')}`)}
 if(f.day)dayDetails(days.find(x=>x.iso===f.day))
 if(f.review)review(activities[+f.review])
 if(f.chat)openChat(f.chat==='latest'?last:activities[+f.chat])
 if(f.clip)clip(activities[+f.clip])
 if(f.expert){insight.close();window.v4Analyze(activities[+f.expert].id)}
})
document.addEventListener('change',e=>{
 if(!e.target.matches('[data-session]'))return
 const a=activities[+e.target.value]
 if(e.target.closest('dialog')===coach)openChat(a);else review(a)
})
select()
q("#starting6")?.remove()
// Compact Arabic intent retrieval. Fit character n-gram TF-IDF vectors once per load.
const corpus={
 gain:'شو استفدت من التمرين|شو استفدت منه|الفائدة وش فادني|وش استفدت من تمرين اليوم|فوائد الحصة|شو الفايدة من اخر تمرين|كم الأثر الهوائي|فايدة الجري|شو استفدت من هذا التمرين|حلل التمرين|تحليل النتائج|كيف كان تمريني|شو استفدت من المشي',
 change:'كم تحسنت بالمية|قارن مع التمرين السابق|شو نسبة التحسن|هل تطورت سرعتي|كم بالمئة تحسني اليوم|تحسن ادائي|شو الفرق عن قبل|قارن السرعة|تحسنت ولا تراجعت|كم نسبة تطوري|وين تحسنت|نسبة مئوية|كم زادت سرعتي|شو رايك في ادائي',
 bpm:'كيف كان النبض|كم دقات القلب|نبضي مرتفع|النبض العالي|اقصى نبض|متوسط ضربات القلب|دقات قلبي|الذروة|اعلى نبض|مناطق النبض|الزون|كم نزل نبضي',
 fit:'هل زادت لياقتي|اللياقة البدنية|بنفس النبض|عند جهد مشابه|بنفس المجهود|كيف اعرف اني تحسنت|مستوى لياقتي|هل تحسن التحمل|هل تطورت لياقتي|الكفاءة',
 recovery:'كم نمت|كيف نومي|استشفاء اليوم|شو عندي اليوم|الجاهزية|جاهز للتمرين|شو اسوي اليوم|شو تمرين اليوم|اروح اجري|كم الاستشفاء|خطة اليوم|تعافي|كم رقدت',
 goal:'شو هدفي|الاختبار متى|كم باقي على الاختبار|سرعة الاختبار|ثلاثة كيلو وميتين|اختبار الشرطة|الهدف|كم الوتيرة المطلوبة|٣٢٠٠|3200',
 distance:'كم قطعت|كم المسافة|كم كيلو|المدة|كم وقت التمرين|كم ركضت|كم مشيت|كم دقيقة|تفاصيل الحصة|كم سرعتي|كم وتيرتي|شو البيس|سرعة الجري|طول المسافه|كم حرقت من السعرات|سعرات حرارية|الخطوات|كم عدد الخطوات',
 streak:'اطول جري متواصل|كم ركضت بدون توقف|كم جولة|كم جريت متواصل|جري فعلي|أطول مسافة متواصلة|شو اطول مقطع',
 stats:'كم تمرين|ملخص الاسبوع|خلال اسبوع|الاسبوعي|احصائيات|مجموع المسافة|اخر سبع ايام|كل التمارين|عدد الحصص',
 best:'افضل تمرين|اسرع حصة|اعلى تحسن|احسن تمرين عندي|اقوى تمرين|متى احسن اداء|افضل نتيجة لي|أكثر تحسن',
 why:'ليش|كيف حسبت|شو السبب|كيف تحسب النسبة|طريقة الحساب|على اي اساس|كيف عرفت|وضح اكثر',
 greet:'هلا|مرحبا|السلام عليكم|من انت|شو تقدر تسوي|مساعدة|شو اسالك|اهلين|صباح الخير'
}
const norm6=s=>s.toLowerCase().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[أآإ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ٟـ]/g,'').replace(/[^a-zا-ي0-9 ]/g,' ').replace(/\s+/g,' ').trim()
function feats(t){
 const f=new Map()
 for(let word of norm6(t).split(' ')){
 word=word.replace(/^ال(?=...)/,'')
 if(word.length<2||['كم','شو','في','من','وش','هل','عن','هذا','كان','لي','و','انا','عندي'].includes(word))continue
 f.set(word,2)
 const x=' '+word+' '
 for(let i=0;i<x.length-2;i++)f.set('#'+x.slice(i,i+3),1)
 }
 return f
}
const train=Object.entries(corpus).flatMap(([key,ex])=>ex.split('|').map(t=>({key,t,f:feats(t)})))
const df=new Map()
for(const r of train)for(const k of r.f.keys())df.set(k,(df.get(k)||0)+1)
function vector(f){
 let len=0
 for(const [k,v] of f){const w=v*Math.log(1+train.length/((df.get(k)||0)+1));f.set(k,w);len+=w*w}
 for(const [k,v] of f)f.set(k,v/Math.sqrt(len))
 return f
}
train.forEach(r=>vector(r.f))
function classify(text){
 const f=vector(feats(text))
 const scores=train.map(r=>({key:r.key,val:[...f].reduce((s,[k,v])=>s+v*(r.f.get(k)||0),0)})).sort((a,b)=>b.val-a.val)
 if(scores[0].val<.235)return 'unknown'
 const vote={}
 for(const {key,val} of scores.slice(0,5))vote[key]=(vote[key]||0)+val**3
 return Object.keys(vote).sort((a,b)=>vote[b]-vote[a])[0]
}
const conversations=new Map()
let current,prevKey
function respond(a,question){
 const labReply=labs?.askLab(question)
 if(labReply)return labReply
 const text=norm6(question)
 if(/الم صدر|صدري|دوخه|اغماء|ضيق نفس|علاج|دواء|خطير|امن لي/.test(text))return 'أقدر أشرح قراءات الحصة فقط. ما أقدر أشخّص أعراض أو أعطيك تصريح بالتمرين. '+s.disclaimer
 let key=classify(text)
 if(/شو كانت سرعتي|كم كانت سرعتي|كم سرعتي/.test(text))key='distance'
 if(/استفد|الفايد|فايد|الفوايد/.test(text))key='gain'
 if(/لياقت|نفس النبض|نفس المجهود/.test(text))key='fit'
 if(/تحسن|بالم|مئوي|قارن/.test(text)&&!/اعلي|اكثر|كيف حسب|لياقت/.test(text))key='change'
 if(/تحسن/.test(text)&&/اعلي|اكثر/.test(text))key='best'
 if(/الاسبوع|سبع ايام/.test(text))key='stats'
 if(/سرعه الجري|الجري الفعلي|سرعه المشي/.test(text))key='distance'
 if(/امس|البارح/.test(text)){
 const prevDay=days.find(x=>dayGap(today,x.iso)===1)
 if(!prevDay?.items.length)return 'ما عندي تمرين مسجّل أمس بتوقيت دبي.'
 a=prevDay.items.find(x=>text.includes('مشي')?x.type==='walking':text.includes('جري')?x.type==='running':true)
 if(!a)return 'ما حصلت تمرين بهالنوع أمس.'
 if(key==='unknown')key='gain'
 }
 if(/نصيحه|تنصح|تنصحني/.test(text))return 'ملخّص سجلك بتاريخ '+fullDate(d.today)+'\n'+s.next_step+'\n'+s.disclaimer
 if(/جري متواصل|بدون توقف/.test(text))key='streak'
 if(/اليوم/.test(text)&&key!=='recovery'&&['gain','change','distance','bpm','fit'].includes(key)){
 const o=days.find(x=>x.iso===today)
 if(!o?.items.length)return 'ما وصلني تمرين لليوم بتوقيت دبي، فما فيه نسبة لليوم. آخر تمرين مسجّل '+fullDate(last.date)+'، '+compare(last)
 a=o.items[0]
 if(key==='change')return dayText(o)+'\n'+o.items.map(x=>kind(x)+' '+t12(x.time)+' · '+compare(x)).join('\n')
 }
 const hits=[...question.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).matchAll(/(?:^|\s)(\d{1,2})[\/-](\d{1,2})(?=\s|$|[؟?])/g)]
 if(hits.length){
 const list=hits.map(m=>activities.find(x=>x.type===a.type&&x.date.endsWith('-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'))))
 if(list.some(x=>!x))return 'ما حصلت نفس نوع التمرين في هالتاريخ. اختَر الحصة من القائمة فوق.'
 if(list.length>1||key==='change'&&list[0]!==a){
 const pair=(list.length>1?list:[a,list[0]]).sort((x,y)=>x.idx-y.idx)
 return comparable(pair[0],pair[1])?label(pair[0])+'\n'+compare(pair[0],pair[1]):'المقارنة ما تنطبق على هالحصتين. '+method
 }
 a=list[0]
 }
 if(/اخر تمرين|اخر حصه|اخر مشي|اخر جري/.test(text)){
 const x=activities.find(x=>text.includes('مشي')?x.type==='walking':text.includes('جري')?x.type==='running':true)
 if(x)a=x
 }
 if(/اللي قبله|الي قبله|التمرين قبله|والسابق/.test(text)&&prevKey){if(!a.base)return reason(a);a=a.base;key=prevKey}
 if(key!=='why'&&key!=='unknown')prevKey=key
 const tag=label(a)+'\n'
 switch(key){
 case 'gain':return tag+benefit(a)+'\n'+parts(a)+'\n'+compare(a)
 case 'change':return tag+compare(a)+'\n'+parts(a)+(a.even&&a.even!==a.base?'\n'+evenNote(a):'')
 case 'fit':return tag+evenNote(a)+'\n'+modelNote(a)+'\n'+benefit(a)
 case 'bpm':return tag+`متوسط النبض ${fmt5(a.avg_hr)} وأعلى قراءة ${fmt5(a.max_hr)} نبضة/د. `+pulseNote(a,a.base)+(a.an?.hr_rec_60s!=null?' متوسط هبوط النبض في دقيقة '+fmt5(a.an.hr_rec_60s)+' نبضة.':'')+'\n'+(a.zones||[]).map(z=>'Z'+z.z+' '+clock(z.s)).join(' · ')+'\n'+warning(a)
 case 'distance':return tag+parts(a)+'\n'+`المسافة ${fmt5(a.km)} كم، والوقت ${clock(a.dur_s)} دقيقة. `+(rate(a)?`السرعة ${fmt5(rate(a))} كم/س والوتيرة ${clock(Math.round(3600/rate(a)))} دقيقة لكل كم.`:'المسافة ناقصة.')+`\nالخطوات ${fmt5(a.steps)} · السعرات ${fmt5(a.kcal)}`
 case 'recovery':return 'آخر ملخّص بتاريخ '+fullDate(d.today)+'\n'+meters.map(([key,title,unit])=>title+' '+fmt5(getM(key).value)+' '+unit+' ('+date(getM(key).date)+')').join(' · ')+'\n'+s.next_step
 case 'streak':return tag+(a.an?.n_bouts?`رصد الجهاز ${a.an.n_bouts} مقاطع جري. المدة الإجمالية ${clock(a.an.run_s)} دقيقة، وأطول مقطع ${fmt5(a.an.longest_bout_m)} متر. `+(a.base?.an?.longest_bout_m?'في '+date(a.base.date)+' كان أطول مقطع '+fmt5(a.base.an.longest_bout_m)+' متر.':''):'ما عندي مقاطع جري مسجّلة لهالحصة.')
 case 'goal':return `اختبارك بتاريخ ${c.date_label}. هدفك ${c.distance_m} متر في ${clock(c.target_s)} دقيقة، يعني ${clock(c.pace_s_km)} دقيقة لكل كم و${clock(c.lap400_s)} لكل 400 متر. هذي أرقام الهدف، ما تعتبر تقييم جاهزيتك.`
 case 'stats':{
 const list=activities.filter(x=>dayGap(d.today,x.date)<7)
 return `آخر 7 أيام حتى ${date(d.today)} عندك ${list.length} حصص، مجموعها ${Math.round(sum(list,x=>x.dur_s)/60)} دقيقة و${fmt5(sum(list,x=>x.km))} كم مسجّلة. ${list.filter(x=>x.change>0).length} حصص أسرع من مرجعها من أصل ${list.filter(x=>x.base).length} قابلة للمقارنة.\n`+days.slice(0,7).map(x=>date(x.iso)+' · '+dayText(x)).join('\n')
 }
 case 'best':{
 const list=activities.filter(x=>x.type===(text.includes('مشي')?'walking':text.includes('جري')?'running':a.type)&&x.base)
 const x=list.sort((x,y)=>text.includes('اسرع')?rate(y)-rate(x):y.change-x.change)[0]
 return x?'من الحصص القابلة للمقارنة، '+(text.includes('اسرع')?'الأسرع':'أعلى تغيّر في السرعة')+' في '+label(x)+'\n'+compare(x)+'\n'+benefit(x):'ما فيه حصص كفاية للمقارنة.'
 }
 case 'why':return tag+parts(a)+'\n'+method+'\n'+compare(a)+'\n'+modelNote(a)
 case 'greet':return 'حيّاك بو سيف! اختَر حصة واسألني عن سرعتك أو نبضك أو أطول جري متواصل. تقدر تقول «قارن مع 9/12» أو «شو استفدت؟».'
 default:return 'ما فهمت قصدك بالكامل. أقدر أقارن حصصك وأشرح السرعة والنبض واللياقة والهدف. جرّب «كم تحسنت؟» أو «كيف كان نبضي؟».'
 }
}
function bubble(t,mine=false){
 const item=document.createElement('article')
 if(mine)item.className='mine6';else item.innerHTML='<small>نبض</small>'
 item.append(document.createTextNode(t.replace(/([+\-]?[0-9]+[.]?[0-9]*%)/g,"\u2066$1\u2069")))
 q('#talk6').append(item);q('#talk6').scrollTop=q('#talk6').scrollHeight
}
function openChat(a,labMode=false){
 current=a;prevKey=null
 open6(coach,`<div class="spread"><div><h2 class="row6"><span class="green6">${ic('chat')}</span>مساعد نبض</h2><small>${labMode?'مساعد محلي لشرح الفحوصات':'مساعد محلي مخصّص لتحليل حصصك'}</small></div>${close6}</div>${labMode?'<p class="meta6">الأجوبة تعتمد على التقرير اللي اخترته</p>':choose(a)}<div id="talk6"  role="log" aria-live="polite"></div><div id="suggest6">${(labMode?['شو الناقص والمرتفع؟','فيتامين B12','فيتامين D','مخزون الحديد','الهيموغلوبين','المغنيسيوم']:['كم تحسّنت؟','شو استفدت؟','هل زادت لياقتي؟','كيف كان نبضي؟','ملخّص الأسبوع','أطول جري متواصل','كيف حسبت؟']).map(t=>`<button class="chip6">${t}</button>`).join('')}</div><form><input type="text" placeholder="${labMode?'اسأل عن اسم فحص…':'اسألني عن حصّتك…'}" aria-label="سؤالك" maxlength="300" autocomplete="off"><button type="submit" class="primary">إرسال</button></form>`)
 if(!conversations.has(a.idx))conversations.set(a.idx,[[`هلا بو سيف، اخترت ${label(a)}.\n${compare(a)}\n${benefit(a)}`,false]])
 const history=labMode?[[labs.askLab('تحاليل',true),false]]:conversations.get(a.idx)
 history.forEach(m=>bubble(...m))
 function ask(t){
 if(!t.trim())return
 const result=labMode?labs.askLab(t,true):respond(current,t)
 history.push([t,true],[result,false]);if(history.length>25)history.splice(1,2)
 bubble(t,true);bubble(result)
 }
 q('#suggest6').onclick=e=>{if(e.target.tagName==='BUTTON')ask(e.target.textContent)}
 q('#coach form').onsubmit=e=>{e.preventDefault();const input=q('#coach input');ask(input.value);input.value=''}
}
const labs=window.setupNabdLabs?.({ic,openChat,last,activities,today,clearChat:()=>{conversations.clear();q('#talk6')?.replaceChildren()}})
routingFix()
const modal7=document.createElement('dialog')
modal7.id='quick7';modal7.setAttribute('aria-labelledby','qTitle')
document.body.append(modal7)
const pop7=(heading,content)=>open6(modal7,`<div class="spread"><h2 id="qTitle">${heading}</h2>${close6}</div>${content}`)
function metricInfo(i){
 const [key,name,u,col,icon]=metricOptions[i],m=getM(key),series=dots7(key)
 const link=key.startsWith('body_')?'body':key==='w_asleep_h'?'tab-more':'tab-today'
 pop7(name,`<div class="detailRead"><bdi style="color:${col}">${asMetric(key,m.value)}</bdi> ${u}<small>${esc(m.source||'')} · ${m.type==='estimated'?'تقديري':'قراءة الجهاز'} · ${m.date?fullDate(m.date):'غير متوفرة'}</small></div>
 ${line7(key,col,'m7',true)}
 ${series.length>1?`<div class="spread" dir="ltr"><small>${date(series[0].iso)}</small><small>${date(series.at(-1).iso)}</small></div>`:''}
 <div class="records7">${series.slice(-5).reverse().map(x=>`<div class="spread"><span>${dateString(x.iso)}</span><bdi>${asMetric(key,x.val)}</bdi></div>`).join('')}</div>
 <a href="#${link}" class="btn6">عرض التفاصيل</a>`)
}
q('#myMetrics').onclick=e=>{const b=e.target.closest('[data-metric]');if(b)metricInfo(+b.dataset.metric)}
q('#arrange').onclick=()=>{
 let selected=picks.slice()
 pop7('خصّص مؤشراتك',`<p>اختر أربعة مؤشرات بالترتيب اللي تبيه.</p>
 <div class="pick7">${metricOptions.map(([k,n,u,col,icon],i)=>`<button data-pick7="${i}" style="--tone:${col}">${ic(icon)}${n}<b></b></button>`).join('')}</div>
 <div class="spread submit7"><button class="primary" id="save7">حفظ الترتيب</button><button class="link6" id="reset7">إرجاع الافتراضي</button></div>`)
 const renderPicks=()=>{
 all('[data-pick7]').forEach(b=>{
 const index=selected.indexOf(+b.dataset.pick7)
 b.setAttribute('aria-pressed',index>=0);b.querySelector('b').textContent=index<0?'':index+1
 b.disabled=index<0&&selected.length===4
 })
 q('#save7').disabled=selected.length!==4
 q('#save7').textContent=selected.length===4?'حفظ الترتيب':'باقي '+(4-selected.length)
 }
 renderPicks()
 q('.pick7').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.pick7;selected=selected.includes(i)?selected.filter(n=>n!==i):[...selected,i];renderPicks()}
 q('#reset7').onclick=()=>{selected=[0,1,2,3];renderPicks()}
 q('#save7').onclick=()=>{picks=selected;try{localStorage.setItem('nabd-metrics-1',JSON.stringify(picks))}catch{}drawMetrics();modal7.close()}
}
const findPages=[
 ['today','ملخّص اليوم','home','الرئيسية اليوم'],
 ['workouts','سجل التمارين','run','التمارين الجري المشي التصفية مقارنة التمارين'],
 ['progress','تطوّر الأداء','trend','التحسن النسبة السرعة'],
 ['test3200','الاختبار وحاسبة اللفات','target','3200 الوتيرة الوقت الهدف'],
 ['sec-plan','خطّة التدريب','cal','التمرين باجر باچر غدا'],
 ['sec-ready','الجاهزية والاستشفاء','bolt','نبض راحة WHOOP اكسجين الأعراض'],
 ['archive','الجدول اليومي','cal','سجل القراءات'],
 ['metrics','جميع المقاييس','watch','كل المؤشرات السجل التاريخ النوم النبض الضغط التنفس التباين HRV Garmin WHOOP'],
 ['tab-today','المؤشرات اليومية','pulse','Garmin WHOOP النوم النبض الطاقة الخطوات HRV التوتر'],
 ['tab-more','النوم وبيانات Garmin','moon','ساعات نوم مراحل النوم احصائيات'],
 ['body','قياسات الجسم','body','وزن عضلات دهون الماء Withings'],
 ['v4Body','الأكل والتغذية','plus','وجبات السعرات بروتين ماء'],
 ['lab-home','فحوصات المختبر','lab','المختبر تحاليل الدم فيتامينات معادن B12 PDF'],
 ['genomeLab','تقرير الجينوم','lab','فحوصات جينات DNA PDF جينية 211'],
 ['tab-cal','تقويم النشاط','cal','تاريخ يوم شهر اسبوع'],
 ['tab-maps','خرائط التمارين','run','GPS المسارات الخريطة'],
 ['tab-workouts','التحليل المتقدّم','trend','جلسات تفاصيل'],
 ['sec-load','الحمل التدريبي','bolt','جهد حمل'],
 ['sec-zones','مناطق النبض','heart','zones'],
 ['sec-radar','رادار اللياقة','target','رادار'],
 ['sec-progress','كل مقارنات الأداء','trend','احصائيات'],
 ['tab-plan','الإنجازات','target','أرقام'],
 ['sec-test','تجارب الاختبار','run','تجربة اختبار 3200'],
 ['sec-summary','التقرير اليومي','info','التنبيهات الخلاصة'],
 ['sec-manual','الإدخالات اليدوية','plus','تسجيل بيانات استيراد'],
 ['tab-sources','الأجهزة والمزامنة','watch','تحديث جهاز قارمن ووب ميزان Withings Garmin WHOOP'],
 ['sec-fresh','سجل القياسات','cal','حداثة البيانات'],
 ['sec-methods','طريقة الحساب','info','المنهجية']
]
const normalize7=t=>t.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
q('#findNow').innerHTML=ic('search')
q('#findNow').onclick=()=>{
 pop7('ابحث في نبض',`<label class="search7">${ic('search')}<input type="search" placeholder="مثلاً النوم، الجينوم، جري 16/12" aria-label="البحث عن قسم أو تمرين"></label><div class="results7"></div>`)
 const field=q('.search7 input')
 function search(){
 const terms=normalize7(field.value.trim()).split(/\s+/)
 const match=t=>terms.every(x=>normalize7(t).includes(x))
 const filtered=findPages.filter(([k,t,icon,hint])=>match(t+' '+hint))
 const sessions=terms[0]?activities.filter(a=>match([kind(a),a.date,a.time,date(a.date),fullDate(a.date),fmt5(a.km),a.src].join(' '))):[]
 q('.results7').innerHTML=filtered.map(([k,t,icon])=>`<a href="#${k}">${ic(icon)}${t}</a>`).join('')+sessions.map(a=>`<button data-review="${a.idx}">${ic(a.type==='running'?'run':'walk')} ${kind(a)} ${a.km>0?fmt5(a.km)+' كم':''} · ${fullDate(a.date)} <bdi>${t12(a.time)}</bdi></button>`).join('')||'<p>ما لقينا نتيجة. جرّب كلمة ثانية أو تاريخ التمرين.</p>'
 q('.results7').scrollTop=0
 }
 field.oninput=search;search();field.focus()
 field.onkeydown=e=>{if(e.key==='Enter')q('.results7 :is(a,button)')?.click()}
}
modal7.addEventListener('click',e=>{if(e.target.closest('a,button[data-review]'))modal7.close()})
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!q('dialog[open]')){e.preventDefault();q('#findNow').click()}
 if(e.key==='Escape')proCloseAi()
})
for(const el of all('dialog'))el.addEventListener('click',e=>{
 if(e.target!==el)return
 const b=el.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close()
})
{const cb=q('#copyAllAI');if(cb){q('.nb').append(cb);const a=document.createElement('button');a.className='action5';a.textContent='نسخ كل البيانات للذكاء الاصطناعي';a.onclick=()=>{dialog.close();cb.click()};dialog.append(a)}} /* 2026-12-16: copy button stays top-left in the header */
const note7=document.createElement('small')
note7.textContent='النسخ والتصدير يشملان بيانات شخصية من أجهزة اللياقة. نتائج المختبر والجينوم تبقى على متصفّحك.'
dialog.append(note7)
const oldSync=q('#syncbar')
if(oldSync)q('#tab-sources').append(oldSync)

let endClip=()=>{}
function clip(a){
 endClip()
 const canSave=typeof MediaRecorder!=='undefined'&&HTMLCanvasElement.prototype.captureStream
 open6(cinema,`<div class="spread"><h2>ملخّص ${kind(a)} · ${fullDate(a.date)}</h2>${close6}</div><canvas width="960" height="800" id="film6" aria-label="ملخص بصري متحرك للأداء"></canvas>
 <div class="row6" dir="ltr"><button class="sq" id="toggle6" aria-label="تشغيل أو إيقاف"></button><input type="range" min="0" max="15" step=".05" value="0" aria-label="زمن الفيديو"><bdi id="sec6"></bdi></div>
 <div class="spread"><button class="btn6" id="save6">${ic('download')}حفظ الفيديو</button><button class="btn6" id="next6">التمرين الأقدم</button></div><small id="videoStatus" role="status"></small>`)
 const canvas=q('#film6'),ctx=canvas.getContext('2d'),range=q('#cinema input'),save=q('#save6'),btn=q('#toggle6'),msg=q('#videoStatus')
 const seq=window.__FD['data/streams/'+a.id+'.json']
 const hr=(seq?.hr||[]).map((h,i)=>[seq.t[i],h]).filter(([t,h])=>num(t)&&h>0)
 const lo=Math.min(...hr.map(p=>p[1])),hi=Math.max(...hr.map(p=>p[1]))
 const ink='#f8fafc',lime='#c0fa5e',shade='#b8c4ce',salmon='#ff8995'
 let time=0,start=performance.now(),playing=true,raf,rec,disposed=false,url
 function title(str,y,size=38,col=ink,x=888,align='right'){
 ctx.textAlign=align;ctx.direction=/^[+−0-9-].*%$/.test(str)?'ltr':'rtl';ctx.font='700 '+size+'px Num,Plex,sans-serif';ctx.fillStyle=col;ctx.fillText(str,x,y,816)
 }
 function box(x,y,w,h,col,r=12){ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function frame(){
 const k=Math.min(2,Math.floor(time/5)),t=time-5*k,ease=Math.min(1,t/1.15),p=1-(1-ease)**3
 const bg=ctx.createLinearGradient(0,0,960,800);bg.addColorStop(0,'#172a32');bg.addColorStop(.85,'#0b1015');ctx.fillStyle=bg;ctx.fillRect(0,0,960,800)
 for(let i=0;i<3;i++){box(68+278*i,42,264,6,'#314049');box(68+278*i,42,264*Math.min(1,Math.max(0,(time-5*i)/5)),6,lime)}
 title('نبض',118,48,lime);title(label(a),113,30,shade,72,'left')
 ctx.save();ctx.translate(0,(1-p)*16)
 if(k===0){
 title('متوسط سرعة الحصة',220,40)
 title(a.base?pct(a.change):clock(a.dur_s)+' د',347,108,a.change<0?'#ffbd77':lime)
 title(a.base?'كم/س مقارنة بآخر تمرين مشابه':'مدة الحصة المسجّلة',409,32,shade)
 const rows=a.base?[a,a.base]:[a]
 rows.forEach((x,i)=>{
 const y=507+i*110
 title(fullDate(x.date),y,32)
 title(rate(x)?fmt5(rate(x))+' كم/س':'لا توجد مسافة',y,32,ink,72,'left')
 box(72,y+22,816,21,'#293941');const w=816*p*rate(x)/Math.max(rate(a)||0,rate(a.base)||0,1);box(888-w,y+22,w,21,i?'#72b5d4':lime)
 })
 }else if(k===1){
 title('الجهد والنبض',220,40)
 title(a.avg_hr?fmt5(a.avg_hr)+' نبضة/د':'لا توجد قراءة',336,78,salmon)
 title('متوسط النبض · أعلى قراءة '+fmt5(a.max_hr),403,34,shade)
 if(hr.length>1){
 for(let j=0;j<4;j++)box(72,465+j*60,816,2,'#2f3942')
 ctx.beginPath();hr.slice(0,Math.ceil(hr.length*Math.min(t/3.2,1))).forEach(([x,h],i)=>{
 const xx=72+816*x/(hr.at(-1)[0]||1),yy=645-180*(h-lo)/(hi-lo||1)
 if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy)})
 ctx.strokeStyle=salmon;ctx.lineWidth=4;ctx.stroke()
 }else title('لا يتوفر منحنى زمني لهالحصة.',560,36,shade)
 }else{
 title('شو استفدت؟',220,42)
 title(effect(a),320,56,lime)
 title(te(a)!==null?'الأثر الهوائي من Garmin  ·  '+te(a).toFixed(1)+' / 5':'مدة النشاط '+clock(a.dur_s)+' دقيقة',394,34,shade)
 if(te(a)!==null){box(72,446,816,28,'#2c3840');const w=816*te(a)/5*p;box(888-w,446,w,28,lime)}
 title(a.an?.longest_bout_m?'أطول جري متواصل '+fmt5(a.an.longest_bout_m)+' م':a.km?'المسافة '+fmt5(a.km)+' كم':'الوقت '+clock(a.dur_s)+' دقيقة',564,40)
 title(stress(a)?'إجهاد مرتفع حسب سجل التمرين':'النسبة تقيس تغيّر السرعة فقط',640,34,stress(a)?salmon:shade)
 }
 ctx.restore()
 title(k===0?(a.base?pulseNote(a,a.base):'لا توجد مقارنة مكتملة'):k===1?'زمن الحصة '+clock(a.dur_s)+' دقيقة':'حصة واحدة ما تكفي لإثبات تحسّن اللياقة.',742,31,shade)
 range.value=time;q('#sec6').textContent=clock(Math.floor(time))+' / 0:15'
 }
 function tick(now){
 if(disposed)return
 time=Math.max(0,Math.min(15,(now-start)/1000));frame()
 if(time<15)raf=requestAnimationFrame(tick)
 else{playing=false;btn.innerHTML=ic('play');if(rec?.state==='recording')rec.stop()}
 }
 function go(){cancelAnimationFrame(raf);playing=true;btn.innerHTML=ic('pause');start=performance.now()-time*1000;raf=requestAnimationFrame(tick)}
 btn.onclick=()=>{if(playing){playing=false;cancelAnimationFrame(raf);btn.innerHTML=ic('play')}else{if(time>=15)time=0;go()}}
 range.oninput=()=>{time=+range.value;start=performance.now()-time*1000;frame()}
 q('#next6').disabled=a.idx>=activities.length-1
 q('#next6').onclick=()=>clip(activities[a.idx+1])
 save.hidden=!canSave
 save.onclick=()=>{
 try{
 const stream=canvas.captureStream(25),parts=[]
 const mimeType=['video/webm;codecs=vp8','video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
 rec=new MediaRecorder(stream,mimeType?{mimeType}:undefined)
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onstop=()=>{
 stream.getTracks().forEach(t=>t.stop())
 if(disposed)return
 btn.disabled=range.disabled=save.disabled=false
 if(!parts.length){msg.textContent='تعذّر حفظ الفيديو في هالمتصفح.';return}
 const blob=new Blob(parts,{type:rec.mimeType})
 if(url)URL.revokeObjectURL(url)
 url=URL.createObjectURL(blob)
 const link=document.createElement('a');link.download='Nabd-'+a.date+'-'+a.idx+(rec.mimeType.includes('mp4')?'.mp4':'.webm')
 link.href=url;link.className='link6';link.textContent='اضغط لتنزيل الفيديو';msg.replaceChildren(link);link.click()
 }
 time=0;frame();rec.start();go()
 btn.disabled=range.disabled=save.disabled=true
 msg.textContent='جارٍ تجهيز الفيديو، خلّ الصفحة مفتوحة لمدة 15 ثانية.'
 }catch{msg.textContent='متصفحك ما يدعم حفظ الفيديو.'}
 }
 endClip=()=>{disposed=true;cancelAnimationFrame(raf);if(rec?.state==='recording')rec.stop();if(url)URL.revokeObjectURL(url)}
 cinema.onclose=endClip
 frame();go()
}
})()

status=document.getElementById('sync5')
status.onclick=()=>refresh(true)
refresh()

})().catch(err=>{console.error(err);document.getElementById('starting6')?.remove()})