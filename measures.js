/* All readings stay keyed to the device and the Dubai date on which they were recorded. */
window.renderMeasures=function({root,d,ic,esc,today,activities,dateString,isoAdd,fmt5}){
 const $=s=>root.querySelector(s)
 const names=['القلب','النوم','التعافي','الجري واللياقة','النشاط','الجسم','التنفّس والحرارة','التطوّر']
 const tones=['#ff809e','#b1a5ff','#55dec1','#8acbff','#f6cc5b','#55d3df','#ff94b6','#a0e284']
 const devices={g:'Garmin',w:'WHOOP',b:'Withings',c:'محسوب'}
 const short=s=>s?s.slice(5,10).split('-').reverse().join('/'):''
 const pic={
  scale:'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM7 8q5-4 10 0l-2 4H9zM12 11l2-3',
  lungs:'M12 2v9m0-2-5 5m5-5 5 5M9 6Q6 4 3 12 0 23 7 20l2-1q1-1 1-4M15 6q3-2 6 6 3 11-4 8l-2-1q-1-1-1-4',
  drop:'M12 2 Q5 10 5 15a7 7 0 0 0 14 0Q19 10 12 2ZM9 15q0 2 2.5 3.2',
  sleep:'M20.8 14A9 9 0 0 1 10 3.2 9.2 9.2 0 1 0 20.8 14Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8z',steps:'M5 3c-3 0-4 5-3 9h6c0-4 1-9-3-9ZM3 15h5v2a2.5 2.5 0 0 1-5 0ZM18 6c3 0 4 5 3 9h-6c0-4-1-9 3-9Zm-2 12h5v1a2.5 2.5 0 0 1-5 0Z',
  dna:'M6 2c0 13 12 7 12 20M18 2C18 15 6 9 6 22M7 5h10M7 19h10M9 8h6M9 16h6',
  star:'m12 2 3.1 6.3 7 1-5 4.9 1.1 7-6.2-3.3-6.2 3.3 1.1-7-5-4.9 7-1Z',
  prev:'m9 5 7 7-7 7',next:'m15 5-7 7 7 7',
  bars:'M4 20v-6m5 6V4m6 16V9m5 11v-8',
  time:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6v6l4 2',
  temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 10v7M19 4h2m-2 5h2',
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  heart:'M12 21 4 13C-2 7 6-1 12 6 18-1 26 7 20 13Z',
  dial:'M3 18a10 10 0 1 1 18 0ZM12 14l5-6M5 10l1 1M12 5v1',
  mark:'M4 3h16v19l-8-5-8 5Z'
 }
 const icon=k=>pic[k]?'<svg class="i6" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="'+(['sleep','heart','bolt','steps'].includes(k)?'currentColor':'none')+'"><path d="'+pic[k]+'"/></svg>':ic(k)
 const getIcon=m=>({rhr:'pulse',hrv:'pulse',hr:'heart',spo2:'drop',resp:'lungs',wake:'sun',bed:'sleep',steps:'steps',vo2:'lungs',water:'drop',waterKg:'drop',active:'run',strain:'dial',skin:'temp',sleepScore:'bars',efficiency:'target',performance:'bars',consistency:'cal',recovery:'bolt',battery:'bolt'}[m.id]||['heart','sleep','bolt','run','steps','scale','lungs','trend'][m.group])
 const priority='rhr sleep deep rem awake bed wake steps hrv hr spo2 resp vo2 weight fat muscle bone water ffm active recovery strain performance consistency efficiency battery sleepScore'.split(' ')
 const all=[...measureData(d)].map(m=>({...m,scale:!!m.scale||m.sources.includes('b')})).sort((a,b)=>(priority.indexOf(a.id)<0?100+a.group:priority.indexOf(a.id))-(priority.indexOf(b.id)<0?100+b.group:priority.indexOf(b.id)))
 const first=[...Object.keys(d.days),...d.body.map(r=>r.date)].sort()[0]
 const maxDate=today>d.today?today:d.today
 const days=[...new Set([...Object.keys(d.days),...d.body.map(r=>r.date),...activities.map(a=>a.date),maxDate])].filter(s=>/^\d{4}-\d\d-\d\d$/.test(s)).sort()
 const exists=x=>Number.isFinite(x)||typeof x==='string'&&/^\d{1,2}:\d\d$/.test(x)
 const rows=new Map()
 function readings(m,iso){
  const k=m.id+iso
  if(!rows.has(k))rows.set(k,m.read(iso)||{})
  return rows.get(k)
 }
 let day=maxDate,only=false,category=-1,query='',journal,favorites=new Set(),range=30,current
 const storeKey='nabd-pin-8'
 try{favorites=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]'))}catch{}
 const rel=iso=>iso===today?'اليوم':iso===isoAdd(today,-1)?'أمس':short(iso)
 const byDay=(m,iso)=>m.sources.some(k=>exists(readings(m,iso)[k]))
 const previous=(m,base,src)=>days.findLast(dt=>dt<base&&exists(readings(m,dt)[src]))
 const showDate=dt=>dt===today?'اليوم، '+dateString(dt).split('،').pop().trim():dateString(dt)
 const hm=m=>m.group===1||['recoverTime','sleepGap','active','dailyDuration'].includes(m.id)
 const z=n=>String(n).padStart(2,'0')
 const t12m=hm=>{const q=/^(\d{1,2}):(\d{2})$/.exec(String(hm??''));if(!q)return hm;const h=+q[1];return ((h%12)||12)+':'+q[2]+' '+(h<12?'ص':'م')};
 function fmt(m,x){
  if(!exists(x))return 'البيانات غير متوفرة'
  if(m.unit==='time')return t12m(x)
  if(m.unit==='duration'&&hm(m)){
   const total=Math.round(x/60)
   return Math.floor(total/60)+':'+z(total%60)
  }
  if(m.id.startsWith('zone'))return Math.floor(x/60)+':'+z(Math.round(x)%60)
  if(m.unit==='duration'||m.unit==='pace'){
   const s=Math.round(Math.abs(x)*(m.unit==='pace'?60:1)),a=Math.floor(s/3600),b=Math.floor(s/60)%60,c=s%60
   return (x<0?'−':'')+(s>=3600?a+':'+z(b)+(c?':'+z(c):''):b+':'+z(c))
  }
  const val=Number(x.toFixed(m.digits??1))
  return val.toLocaleString('en-US',{maximumFractionDigits:m.digits??1})+(m.unit==='%'?'%':m.unit==='/100'?' /100':'')
 }
 function units(m,x){
  if(!exists(x)||m.unit==='%'||m.unit==='/100'||m.unit==='time')return ''
  if(m.id.startsWith('zone'))return 'د:ث'
  if(m.unit==='duration'&&hm(m))return 'س:د'
  if(m.unit==='duration')return Math.round(Math.abs(x))>=3600?(Math.round(Math.abs(x))%60?'س:د:ث':'س:د'):'د:ث'
  return m.unit==='pace'?'د/كم':m.unit
 }
 const delta=(m,x,y)=>{
  if(!exists(y)||!exists(x))return ''
  if(m.unit==='time'){
   const mins=t=>Number(t.split(':')[0])*60+Number(t.split(':')[1])
   const diff=(mins(x)-mins(y)+2160)%1440-720
   return !diff?'نفس الوقت':Math.abs(diff)+' د '+(diff<0?'أبكر':'لاحقاً')
  }
  if(!y||['hrDrop','speedChange','hrChange'].includes(m.id)||['°C','°م'].includes(m.unit))return ''
  const v=Math.round((x-y)*1000/Math.abs(y))/10
  if(!Number.isFinite(v))return ''
  return '<bdi dir="ltr">'+(v>0?'+':'')+v+'%</bdi>'
 }
 const source=k=>'<span class="m8source s8'+k+'" dir="ltr">'+devices[k]+'</span>'
 function point(m,k,iso,exact){
  const dt=exists(readings(m,iso)[k])?iso:!exact&&previous(m,iso,k)
  return dt?{dt,x:readings(m,dt)[k]}:{dt:null,x:null}
 }
 function points(m){
  // Never pair two separate workouts if a device was absent for a matched session.
  const session=m.session||(['hr','maxHr','hrMax','workKcal','exerciseKcal','workoutDistance','distance'].includes(m.id)||m.id.startsWith('zone')||m.group===3&&m.id!=='vo2'&&m.sources.length>1)
  const iso=!only&&session?days.findLast(t=>t<=day&&byDay(m,t))||day:day
  return m.sources.map(k=>({k,...point(m,k,iso,only||session)}))
 }
 function value(m,x){
  return '<span class="m8v"><bdi dir="ltr">'+fmt(m,x)+'</bdi><span>'+esc(units(m,x))+'</span></span>'
 }
 function spark(m,k,dt){
  if(!dt||m.unit==='time')return ''
  const v=days.filter(t=>t<=dt&&Number.isFinite(readings(m,t)[k])).slice(-12).map(t=>readings(m,t)[k])
  if(v.length<2)return ''
  const lo=Math.min(...v),hi=Math.max(...v)
  const p=v.map((x,i)=>[2+i*76/(v.length-1),hi===lo?14:25-(x-lo)*22/(hi-lo)])
  const path='M'+p.map(a=>a.join(',')).join(' L')
  return '<svg class="m8spark" viewBox="0 0 80 30" aria-hidden="true"><path d="'+path+' L78,30H2Z" fill="currentColor" opacity=".09"/><path d="'+path+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="78" cy="'+p.at(-1)[1]+'" r="2" fill="currentColor"/></svg>'
 }
 const normalize=t=>t.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'').replace(/[₂]/g,'2').trim()
 const moreKeys={g:'قارمن غارمن جارمن',w:'ووب هوب',b:'ميزان ويثنغز',c:'حساب'}
 const queries=all.map(m=>normalize([m.id,m.title,m.id==='vo2'?'vo2 max استهلاك الاكسجين الاقصى':m.id==='hrv'?'التباين':m.id==='spo2'?'تشبع الاكسجين':'',names[m.group],...m.sources.flatMap(k=>[devices[k],moreKeys[k]])].join(' ')))
 function card(m){
  const list=points(m),dual=list.length===2,star=favorites.has(m.id)
  const body=list.map(({k,x,dt})=>{
   const prev=dt&&previous(m,dt,k),rate=prev?delta(m,x,readings(m,prev)[k]):''
   return '<span class="m8col">'+source(k)+value(m,x)+'<span class="m8when"><span>'+(dt?(m.weekLabel&&m.weekLabel(dt)?'أسبوع '+m.weekLabel(dt):rel(dt)):'غير متاح')+'</span>'+(rate&&!dual?'<span title="التغيّر عن القراءة السابقة">'+rate+'</span>':'')+'</span></span>'
  }).join('')
  const compactUnit=dual?(m.unit==='time'?'':m.unit==='duration'?(hm(m)?'س:د':'د:ث'):(m.unit==='%'||m.id==='steps'?'':m.unit)):''
  return '<button class="m8card '+(dual?'m8two':'m8one')+'" style="--mc:'+tones[m.group]+'" data-measure="'+m.id+'" aria-haspopup="dialog"><span class="m8label"><span>'+esc(m.title)+(compactUnit?'<small>'+esc(compactUnit)+'</small>':'')+(star?icon('star'):'')+'</span>'+icon(getIcon(m))+'</span><span class="m8reading">'+body+(!dual?spark(m,list[0].k,list[0].dt):'')+'</span></button>'
 }
 root.innerHTML=`
 <div class="m8toolbar">
  <div class="m8calendar">
   <button id="m8prev" aria-label="اليوم السابق">${icon('prev')}</button>
   <label>${icon('cal')}<span></span><input type="date" min="${first}" max="${maxDate}" aria-label="اختر تاريخ المقاييس"></label>
   <button id="m8next" aria-label="اليوم التالي">${icon('next')}</button>
   <button id="m8now" hidden>اليوم</button>
  </div>
  <div class="m8links"><a href="#today">${icon('home')}ملخّصي</a><button id="m8journal">${icon('time')}سجلّي</button><a href="#labs">${icon('lab')}فحص الدم</a><a href="#genomeLab">${icon('dna')}الجينوم</a></div>
 </div>
 <section id="pulse9" aria-label="اتجاهات التعافي والطاقة والنوم"></section>
 <div id="weeklyMotion" hidden></div>
 <button id="m8day" aria-label="تفاصيل الخط الزمني لليوم"></button>
 <div id="m8quick"></div>
 <div class="m8overview">
 <div class="m8groupHead"><h1><span>جميع </span>المقاييس <b id="m8count"></b></h1>
  <button id="m8sources" aria-label="مصادر المقاييس وآخر المزامنة">${icon('watch')} الأجهزة</button>
  <label class="m8search">${icon('search')}<input type="search" placeholder="ابحث عن مقياس" aria-label="ابحث عن مقياس"></label>
 </div>
 <div class="m8filters"></div>
 <div class="m8mode"><div><button data-strict="0" aria-pressed="true">آخر قراءة</button><button data-strict="1" aria-pressed="false">اليوم المحدّد فقط</button></div><span id="m8summary" aria-live="polite"></span></div>
 </div>
 <div id="m8cards"></div>
 <div id="m8logs"></div>
 <div class="m8foot"><a href="#archive">${icon('bars')} الجدول اليومي</a><a href="#tab-sources">${icon('watch')} مصادر البيانات</a><button id="m8up">أعلى الصفحة</button></div>`
 const sheet=document.createElement('dialog')
 sheet.id='m8modal';sheet.setAttribute('aria-labelledby','m8title')
 document.body.append(sheet)
 const close='<button class="m8close" aria-label="إغلاق التفاصيل" data-m8close>'+icon('close')+'</button>'
 function pop(title,contents,header=''){
  sheet.innerHTML='<div class="m8top"><h2 id="m8title">'+title+'</h2>'+header+close+'</div>'+contents
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
 }
 const motion=window.NabdMotion?.mount({
  host:$('#weeklyMotion'),all,days,isoAdd,dateString,readings,fmt,source,icon,
  openMetric:(m,chosen,end)=>{current=m;range=7;detail(m,chosen,end)}
 })
 let selected=0, lastMode=''
 const gauges=[['recovery','التعافي','#66f4c8'],['battery','بطارية الجسم','#ffcd79'],['sleepScore','درجة النوم','#b4a4ff']].map(([id,label,color])=>({m:all.find(v=>v.id===id),label,color}))
 function pulse(){
  const panel=$('#pulse9')
  const mode=day+only
  if(lastMode===mode)return
  lastMode=mode
  panel.innerHTML='<div class="picks">'+gauges.map(({m,label,color},i)=>{
   const {dt,x}=points(m)[0]
   return '<button type="button" style="--ink:'+color+';--delay:'+i*110+'ms" aria-pressed="'+(selected===i)+'"><span class="dial"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" opacity=".13"/><circle cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="'+(dt?x:0)+' 100"/></svg><bdi>'+(dt?x+(i?'':'%'):'غير متوفر')+'</bdi></span>'+label+'<small>'+(dt?rel(dt):'غير متاح')+'</small></button>'
  }).join('')+'</div><div class="trend9" aria-live="polite"></div>'
  const buttons=panel.querySelectorAll('button')
  buttons.forEach((b,i)=>{const {m,color}=gauges[i],{dt,x}=points(m)[0]
   window.NabdDepth?.gauge(b,dt?x:0,color,i)
  })
  buttons.forEach((b,i)=>b.onclick=()=>{selected=i;buttons.forEach((v,j)=>v.setAttribute('aria-pressed',i===j));plot()})
  function plot(){
   const {m,label,color}=gauges[selected],k=m.sources[0]
   const dates=days.filter(t=>t<=day&&Number.isFinite(readings(m,t)[k])).slice(-14)
   const box=panel.lastElementChild
   panel.style.setProperty('--glow',color)
   const short=t=>t.slice(8)+'/'+t.slice(5,7)
   box.innerHTML='<header><strong>'+label+' · '+devices[k]+'</strong><span>آخر القراءات</span></header>'
   if(!dates.length){box.insertAdjacentHTML('beforeend','<p>ما فيه قراءات لغاية هالتاريخ</p>');return}
   const vals=dates.map(t=>readings(m,t)[k]),lo=Math.min(...vals),hi=Math.max(...vals)
   const pts=vals.map((v,i)=>[6+388*(dates.length===1?1:i/(dates.length-1)),hi===lo?46:78-64*(v-lo)/(hi-lo)])
   const line='M'+pts.map(p=>p.join(',')).join(' L')
   box.insertAdjacentHTML('beforeend','<svg dir="ltr" viewBox="0 0 400 92" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="haze9" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="M0 14H400 M0 46H400 M0 78H400" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 5"/><path d="'+line+' V92 H6Z" fill="url(#haze9)"/><path class="trace9" d="'+line+'" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" pathLength="1"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===pts.length-1?5:2.4)+'" fill="currentColor"/>').join('')+'</svg><footer dir="ltr"><span>'+short(dates[0])+'</span><bdi>'+lo+' – '+hi+(selected?' / 100':'%')+'</bdi><span>'+short(dates.at(-1))+'</span></footer>')
   window.NabdDepth?.trend(box,pts,dates,vals,selected?' / 100':'%',label)
  }
  plot()
 }
 function paint(reason="filter"){
  pulse()
  const words=normalize(query).split(/\s+/)
  const shown=all.filter((m,i)=>(category===-1||category===m.group||category===-2&&favorites.has(m.id)||category===-3&&m.scale)&&words.every(t=>queries[i].includes(t)))
  $('#m8cards').innerHTML=shown.map(card).join('')||'<div class="m8empty">'+(category===-2&&!favorites.size?'افتح أي مقياس واضغط النجمة لإضافته للمفضّلة.':'ما لقينا مقياس بهالاسم في هالقسم.')+'<button id="m8reset">عرض كل المقاييس</button></div>'
  motion?.cards($('#m8cards'),reason)
  $('#m8count').textContent=shown.length
  const available=shown.filter(m=>points(m).some(p=>p.dt)).length
  $('#m8summary').textContent=available+' من '+shown.length+' متاح'
  for(const el of root.querySelectorAll('[data-grp]'))el.setAttribute('aria-pressed',Number(el.dataset.grp)===category)
  for(const el of root.querySelectorAll('[data-strict]'))el.setAttribute('aria-pressed',!!Number(el.dataset.strict)===only)
 }
 const tip=({g:'ترتبط قراءة النوم بتاريخ الاستيقاظ.',w:'يعتمد النوم والتعافي على آخر ليلة مكتملة.',b:'تاريخ القياس قد يسبق تاريخ المزامنة.'})
 $('#m8sources').onclick=()=>{
  const html=['g','w','b'].map(k=>{
   const r=d.v4.sync?.find(v=>v.device===devices[k])||{}
   return '<div class="m8device">'+source(k)+'<p>آخر قراءة <bdi>'+esc(r.latest_data||'البيانات غير متوفرة')+'</bdi> · آخر مزامنة <bdi>'+esc(r.last_sync?r.last_sync.replace(/(\d{4}-\d\d-\d\d) (\d\d:\d\d)/,(_,d,t)=>d+' '+t12m(t)):'البيانات غير متوفرة')+'</bdi></p><small>'+esc(k==='b'&&r.state==='not_synced'?'المزامنة المباشرة للميزان متوقفة. نعرض آخر قياس محفوظ في المصدر.':tip[k])+'</small></div>'
  }).join('')
  pop('الأجهزة والمزامنة',html+'<p>زر التحديث يجلب أحدث بيانات الأجهزة المنشورة في GitHub. التواريخ بتوقيت دبي، وكل قراءة تحمل تاريخها حتى لو اختلف عن الجهاز الثاني.</p><p>تقارير الدم والجينوم وإدخالات السجل تبقى على هذا المتصفّح. أي شخص يستخدمه على نفس الجهاز يقدر يشوف المحفوظ منها.</p><a href="#tab-sources" data-m8close>تفاصيل الربط</a>')
 }
 const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5))
 const wall=n=>{const H=Math.floor(n/60)%24;return ((H%12)||12)+':'+z(Math.floor(n%60))+' '+(H<12?'ص':'م')}
 const blocks=()=>{
  const out=[],ts=Date.parse(day+'T00:00Z')
  const add=(start,end,kind,label,act)=>{
   if(!Number.isFinite(start+end)||end<=0||start>=1440||end<=start)return
   out.push({start:Math.max(0,start),end:Math.min(1440,end),kind,label,act})
  }
  for(const date of [day,isoAdd(day,1)]){
   const x=d.days[date]||{}
   for(const k of ['g','w']){
    const stamp=v=>(Date.parse(String(v).replace(' ','T')+'Z')-ts)/60000
    add(stamp(x[k+'_bed']),stamp(x[k+'_wake']),'night','النوم · '+devices[k])
   }
  }
  for(const a of activities){
   if(!a.time||!(a.dur_s>0))continue
   const from=mins(a.time)+(Date.parse(a.date)-ts)/86400000*1440
   add(from,from+a.dur_s/60,'sport',a.type==='walking'?'مشي':a.type==='running'?'جري':'تمرين',a)
  }
  for(const e of journal.entries(day))add(mins(e.time),mins(e.time)+1,'entry',e.label)
  return out.sort((a,b)=>a.start-b.start)
 }
 function timeline(){
  const events=blocks()
  const colors={night:'#a49aff',sport:'#f3c15c',entry:'#56e3bf'}
  const range=(s,t)=>wall(s)+(t!=null?' – '+(t===1440?'12:00 ص':wall(t)):'')
  const spans=events.map((e,i)=>'<i style="left:'+e.start/14.4+'%;width:'+(e.end-e.start)/14.4+'%;--event:'+colors[e.kind]+'" title="'+esc(e.label)+' · '+range(e.start,e.end)+'"></i>').join('')
  const width=$('#m8day').clientWidth||390
  const marked=[]
  for(const e of events){
   if(!['sport','entry'].includes(e.kind))continue
   const prev=marked.at(-1)
   if(prev&&Math.abs(e.start+e.end-prev.start-prev.end)/2880*width<29)continue
   marked.push(e)
  }
  const marks=marked.map(e=>'<b style="left:'+Math.min(98,Math.max(2,(e.start+e.end)/28.8))+'%;color:'+colors[e.kind]+'">'+icon(e.kind==='entry'?'plus':e.act.type==='walking'?'walk':'run')+'</b>').join('')
  $('#m8day').innerHTML='<span class="m8rail">'+spans+marks+'</span><span class="m8ticks"><span>12 ص</span><span>6 ص</span><span>12 م</span><span>6 م</span><span>12 ص</span></span>'
  $('#m8day').onclick=()=>{
   const rows=events.map(e=>'<div class="m8event"><i style="background:'+colors[e.kind]+'"></i>'+esc(e.label)+'<bdi dir="ltr">'+range(e.start,e.kind==='entry'?null:e.end)+'</bdi></div>').join('')
   pop('يومك بالساعة','<p>'+dateString(day)+' · توقيت دبي</p>'+(rows||'<p>ما فيه نوم أو تمارين أو إدخالات مسجّلة لهاليوم.</p>')+'<button class="m8action" id="m8add">إضافة ملاحظة</button>')
   sheet.querySelector('#m8add').onclick=()=>{sheet.close();journal.open()}
  }
 }
 function setDate(dt){
  if(!dt||dt<first||dt>maxDate)return
  day=dt
  const field=$('.m8calendar input');field.value=day
  $('.m8calendar label span').textContent=showDate(day)
  $('#m8next').disabled=day===maxDate;$('#m8prev').disabled=day===first;$('#m8now').hidden=day===maxDate
  journal=measureLogs($('#m8quick'),$('#m8logs'),day)
  timeline();paint('day');motion?.week(day,only)
 }
 $('#m8prev').onclick=()=>setDate(isoAdd(day,-1));$('#m8next').onclick=()=>setDate(isoAdd(day,1))
 $('#m8now').onclick=()=>setDate(maxDate)
 $('.m8calendar input').onchange=e=>{if(e.target.validity.valid&&e.target.value)setDate(e.target.value);else e.target.value=day}
 $('#m8journal').onclick=()=>journal.history()
 document.addEventListener('measurelogchange',timeline)
 if('ResizeObserver' in window){
  let width
  new ResizeObserver(([e])=>{if(e.contentRect.width&&e.contentRect.width!==width){width=e.contentRect.width;timeline()}}).observe($('#m8day'))
 }
 $('#m8up').onclick=()=>window.scrollTo({top:0,behavior:'smooth'})
 $('.m8filters').innerHTML=[-1,-2,-3,...names.keys()].map(g=>'<button data-grp="'+g+'">'+(g===-1?'الكل':g===-2?icon('star')+'المفضّلة':g===-3?icon('scale')+'الميزان':names[g])+'</button>').join('')
 const search=$('.m8search input')
 const calendar=$('.m8calendar input')
 calendar.addEventListener('click',()=>{try{calendar.showPicker?.()}catch{}})
 search.oninput=()=>{query=search.value;paint('search')}
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.id==='m8reset'){search.value=query='';category=-1;paint();$('.m8filters').scrollLeft=0}
  if(b.hasAttribute('data-grp')){category=Number(b.dataset.grp);paint();b.scrollIntoView({block:'nearest',inline:'nearest'})}
  if(b.hasAttribute('data-strict')){only=!!Number(b.dataset.strict);paint();motion?.week(day,only)}
  if(b.dataset.measure){current=all.find(m=>m.id===b.dataset.measure);range=30;detail(current)}
 })
 function detail(m,chosen,end){
  // A chart selection is a specific date, even if one device has no record.
  const list=chosen?m.sources.map(k=>({k,...point(m,k,chosen,true)})):points(m)
  const pin=favorites.has(m.id)
  const dates=list.map(x=>x.dt).filter(Boolean).sort()
  const last=end||dates.at(-1)||day
  const summary=list.map(({k,x,dt})=>{
   const prev=dt&&previous(m,dt,k),diff=prev&&delta(m,x,readings(m,prev)[k])
   return '<div>'+source(k)+value(m,x)+'<small>'+(dt?(m.weekLabel&&m.weekLabel(dt)?'متوسط أسبوع '+m.weekLabel(dt):dateString(dt)):chosen?'غير متاح · '+dateString(chosen):'غير متاح في هذا التاريخ')+'</small>'+(diff?'<small>'+diff+' عن '+short(prev)+'</small>':'')+'</div>'
  }).join('')
  let gap=''
  if(list.length===2&&dates.length===2){
   let diff
   if(dates[0]!==dates[1])diff='تاريخ القراءتين مختلف، اختر يومًا واحدًا من السجل للمقارنة.'
   else if(m.unit==='time')diff='وقت Garmin مقارنةً بـ WHOOP · '+delta(m,list[0].x,list[1].x)
   else {
    const v=Math.abs(list[0].x-list[1].x)
    diff='الفرق بين الجهازين · '+(m.unit==='%'?fmt5(v)+' نقطة مئوية':('<bdi>'+fmt(m,v)+'</bdi> '+esc(units(m,v))))
   }
   gap='<div class="m8diff">'+diff+'</div>'
  }
  pop(esc(m.title),'<div class="m8pairs">'+summary+'</div>'+gap+'<p>'+esc(m.note)+'</p><div class="m8range">'+[7,30,90].map(n=>'<button data-mdays="'+n+'" aria-pressed="'+(range===n)+'">'+n+(n===7?' أيام':' يوم')+'</button>').join('')+'</div><div id="m8chart"></div><div id="m8history"></div><p class="m8explain">التغيّر النسبي محسوب من القراءة السابقة لنفس الجهاز. اختلاف طرق القياس ممكن يغيّر النتيجة.</p>',
  '<button class="m8fav" aria-pressed="'+pin+'" title="المفضّلة" aria-label="المفضّلة">'+icon('star')+'</button>')
  const redraw=()=>{
   for(const el of sheet.querySelectorAll('[data-mdays]'))el.setAttribute('aria-pressed',Number(el.dataset.mdays)===range)
   const start=isoAdd(last,1-range)
   const dates=days.filter(t=>t>=start&&t<=last&&byDay(m,t))
   const wrap=sheet.querySelector('#m8chart')
   const label=short(start)+' – '+short(last)
   const vals=dates.flatMap(dt=>Object.values(readings(m,dt))).filter(Number.isFinite)
   const extra=chosen?'':last!==day?' · حتى آخر قراءة':''
   wrap.innerHTML='<div class="m8span"><bdi dir="ltr">'+label+'</bdi>'+extra+'</div>'
   if(vals.length){
    const low=Math.min(...vals),high=Math.max(...vals)
    const series=m.sources.map(k=>{
     let coords=[]
     for(const dt of dates){
      const v=readings(m,dt)[k]
      if(Number.isFinite(v))coords.push([10+380*(Date.parse(dt)-Date.parse(start))/86400000/(range-1),high===low?67:119-102*(v-low)/(high-low),fmt(m,v),dt])
     }
     const line=coords.map((p,i)=>(i&&(!chosen||isoAdd(coords[i-1][3],1)===p[3])?'L':'M')+p[0]+','+p[1]).join(' ')
     return '<g class="s8'+k+'"><path d="'+line+'" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'+coords.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[3]===chosen?5.5:coords.length>31?2:3.4)+'" fill="currentColor"><title>'+devices[k]+' · '+short(p[3])+' · '+p[2]+'</title></circle>').join('')+'</g>'
    }).join('')
    wrap.insertAdjacentHTML('beforeend','<div class="m8plot" dir="ltr"><div><bdi>'+fmt(m,high)+'</bdi><bdi>'+(high!==low?fmt(m,low):'')+'</bdi></div><svg viewBox="0 0 400 136" role="img" aria-label="تطور القراءة من اليسار إلى اليمين"><path d="M10 17H390M10 68H390M10 119H390" stroke="#405051" stroke-dasharray="4,4"/>'+series+'</svg></div>')
   }
   const table=sheet.querySelector('#m8history')
   table.innerHTML=dates.length?'<table><thead><tr><th>التاريخ</th>'+m.sources.map(k=>'<th>'+source(k)+'</th>').join('')+'</tr></thead><tbody>'+dates.reverse().map(dt=>'<tr'+(chosen===dt?' aria-current="date"':'')+'><td><button data-mdate="'+dt+'" title="عرض قراءات اليوم">'+short(dt)+'</button></td>'+m.sources.map(k=>'<td><bdi dir="ltr">'+fmt(m,readings(m,dt)[k])+'</bdi></td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>ما توفّرت قراءات في هالفترة.</p>'
  }
  for(const b of sheet.querySelectorAll('[data-mdays]'))b.onclick=()=>{range=Number(b.dataset.mdays);redraw()}
  redraw()
 }
 sheet.addEventListener('click',e=>{
  const b=e.target.closest('button,a')
  if(!b)return
  if(b.hasAttribute('data-m8close'))sheet.close()
  if(b.dataset.mdate){sheet.close();only=true;setDate(b.dataset.mdate);root.querySelector('[data-measure="'+current.id+'"]')?.scrollIntoView({block:'center'})}
  if(b.classList.contains('m8fav')){
   const key=current.id
   if(favorites.has(key))favorites.delete(key);else favorites.add(key)
   b.setAttribute('aria-pressed',favorites.has(key))
   try{localStorage.setItem(storeKey,JSON.stringify([...favorites]))}catch{}
   paint('pin')
  }
 })
 setDate(maxDate)
}
