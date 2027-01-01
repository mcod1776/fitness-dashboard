globalThis.setupNabdLabs=({ic,openChat,last,activities,today,clearChat})=>{
 const C=NabdLabCore
 const root=document.getElementById('lab-home')
 const q=s=>root.querySelector(s)
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const val=t=>'<bdi dir="ltr">'+esc(t)+'</bdi>'
 const title=r=>C.catalog.find(x=>x.id===r.id)||{ar:r.name||'تحليل إضافي',en:'',group:'other'}
 const txtDate=s=>s?new Date(s+'T12:00:00Z').toLocaleDateString('ar-AE-u-nu-latn',{year:'numeric',month:'long',day:'numeric'}):'تاريخ غير محدّد'
 const labels={in:'ضمن المدى',low:'منخفض',high:'مرتفع',unknown:'يحتاج مراجعة'}
 const groups=C.groups
 const key='nabd.reviewed.labs.v1'
 let records=[],active,stage,token=0,filter='all',group='',find='',tab='result',notice='',metric='',sourceFile
 try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(data))records=data.filter(x=>Array.isArray(x.rows)&&x.date&&x.saved)}catch{}
 const sort=()=>records.sort((a,b)=>b.date.localeCompare(a.date)||(b.edited||0)-(a.edited||0))
 sort();active=records[0]
 function write(next){
 try{localStorage.setItem(key,JSON.stringify(next.filter(r=>r.saved)));return true}catch{return false}
 }
 const labURL='https://medlineplus.gov/lab-tests/'
 const ods='https://ods.od.nih.gov/factsheets/'
 const info={
 b12:['يدعم B12 تكوّن كريات الدم الحمراء ووظائف الأعصاب. نقصه قد يسبب تعباً أو ضعفاً يبان مع الجري. إذا عندك أعراض، اسأل الطبيب إذا تحتاج فحصاً مكمّلاً مثل MMA.',ods+'VitaminB12-HealthProfessional/'],
 d:['فيتامين D مهم للعضلات والعظام. نقصه قد يصاحبه ضعف عضلي أو ألم بالعظام. تأكّد إن التقرير يقيس 25(OH)D، لأن فحوص فيتامين D تختلف.',ods+'VitaminD-Consumer/'],
 hb:['الهيموغلوبين ينقل الأكسجين للعضلات. انخفاضه قد يصاحبه تعب أسرع في الجري، وأسبابه متعددة. راجعه مع صورة الدم ومخزون الحديد.',labURL+'hemoglobin-test/'],
 iron:['الحديد يدخل في تصنيع الهيموغلوبين. قراءة الحديد وحدها ما تكفي لتحديد المخزون أو سبب تعبك مع الجري. راجعها مع الفيريتين وصورة الدم.',labURL+'iron-tests/'],
 fer:['الفيريتين يعكس مخزون الحديد. نقص الحديد قد يصاحبه تعب أو ضيق نفس مع الجهد. ارتفاع الفيريتين له أسباب مختلفة، منها الالتهاب. راجع النتيجة مع الهيموغلوبين وباقي تحاليل الحديد.',labURL+'ferritin-blood-test/'],
 mg:['المغنيسيوم يدعم عمل العضلات والأعصاب. نقصه قد يسبّب ضعفاً أو تقلّصات، لكن التقلص وحده ما يحدّد السبب.',ods+'Magnesium-Consumer/'],
 salts:['الأملاح تساهم في توازن السوائل وعمل الأعصاب والعضلات. الارتفاع والانخفاض يحتاجان تفسيراً مع ظروف سحب العينة والأعراض، ولا يحددان كمية الأملاح المناسبة للجري.',labURL+'electrolyte-panel/'],
 glu:['الجلوكوز مصدر للطاقة. قراءة الصيام تختلف عن قراءة بعد الأكل، ونتيجة واحدة ما تقيس قدرتك على التحمّل.',labURL+'blood-glucose-test/'],
 cbc:['صورة الدم تساعد في تقييم خلايا الدم. لفهم التعب مع الجري، اسأل الطبيب عن الهيموغلوبين وباقي مؤشرات الكريات معاً.',labURL+'complete-blood-count-cbc/'],
 other:['هالنتيجة تُقرأ مع بقية التحاليل والأعراض وتوقيت العينة. ما عندنا أساس كافٍ لربطها وحدها بسرعة الجري أو القدرة على التحمّل.',labURL+'how-to-understand-your-lab-results/']
 }
 function guide(r){
 const k=r.id,g=title(r).group
 return info[k]||info[['na','k','cl','ca','phos'].includes(k)?'salts':g]||info.other
 }
 const guard='المدى من تقرير مختبرك. النتيجة خارج المدى ما تثبت مرض، ووجودها داخله ما يستبعده. لا تغيّر جرعاتك أو شدّة تمرينك بناءً عليها وحدها. إذا المختبر علّم نتيجة كحرجة، اتبع تعليماته فوراً.'
 const demoTag='<div class="notice6">تجربة بأرقام افتراضية فقط. ما تنحفظ في سجلك ولا تدخل في المقارنات.</div>'
 function btn(action,text,cls='btn6',icon=''){return `<button type="button" class="${cls}" data-action="${action}">${icon?ic(icon):''}${text}</button>`}
 const status=r=>r.conflict?'unknown':C.status(r)
 const pill=r=>`<span class="labFlag ${status(r)}">${labels[status(r)]}</span>`
 const panel=C.catalog.filter(m=>m.panel)
 const foundIds=()=>new Set((active?.rows||[]).map(r=>r.id))
 const panelCount=()=>{const ids=foundIds();return panel.filter(m=>ids.has(m.id)).length}
 const markerName=m=>`<span class="labNames"><strong>${esc(m.ar)}</strong><bdi dir="ltr">${esc(m.en)}</bdi></span>`
 function directory(embedded=false){
  const el=document.createElement('section')
  el.className='labDirectory box6'
  const ids=foundIds()
  const compare=!!active
  let scope=embedded?'panel':'all'
  el.innerHTML=`<div class="labDirTop"><h2>دليل الفحوصات</h2>
   <div class="labScope" role="group" aria-label="مجموعة الفحوصات">
   <button type="button" data-scope="panel"><bdi>WHOOP</bdi> الشاملة <b>${panel.length}</b></button>
   <button type="button" data-scope="all">الكل <b>${C.catalog.length}</b></button></div></div>
   <div class="labDirTools"><label class="labSearchBox"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input id="labDirQuery" type="search" aria-label="ابحث في دليل الفحوصات" placeholder="ابحث باسم الفحص أو اختصاره" autocomplete="off"></label>
   ${compare?`<select id="labMatch" aria-label="وجود الفحص في التقرير"><option value="">كل المؤشرات</option><option value="in">في التقرير</option><option value="out">غير وارد في التقرير</option></select>`:''}</div>
   <div class="labDirLine"><small role="status" id="labDirCount"></small><button type="button" class="link6" id="labExpand"></button></div>
   <div id="labDirList"></div>
   <small class="labDisclaimer">الباقة الشاملة حسب <a class="link6" href="https://support.whoop.com/s/article/Advanced-Labs-FAQ" target="_blank" rel="noopener noreferrer">قائمة WHOOP</a>. الدليل الكامل يشمل باقات أخرى وفحوصات إضافية. غياب فحص من التقرير ما يعني إن عندك نقص أو إنك محتاج تسويه. النتائج النصّية تُعرض للمراجعة فقط.</small>`
  q(embedded?'#labBoard':'#labWorkspace').append(el)
  const input=q('#labDirQuery'),select=q('#labMatch'),items=q('#labDirList'),expand=q('#labExpand')
  const buttons=el.querySelectorAll('[data-scope]')
  const expanded=()=>[...items.querySelectorAll('details')].every(d=>d.open)
  const update=()=>{expand.textContent=expanded()?'طيّ الكل':'عرض الكل'}
  function draw(){
   const base=scope==='panel'?panel:C.catalog
   buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope))
   const list=base.filter(m=>(!select?.value||(select.value==='in')===ids.has(m.id))&&C.matches(m,input.value))
   const seen=base.filter(m=>ids.has(m.id)).length
   const filtered=input.value.trim()||select?.value
   q('#labDirCount').textContent=filtered?list.length+' من '+base.length+' مؤشراً':compare?seen+' من '+base.length+' في '+(active.demo?'التقرير التجريبي':'هذا التقرير'):list.length+' مؤشراً في '+new Set(list.map(m=>m.group)).size+' فئة'
   expand.hidden=!list.length
   items.innerHTML=Object.entries(groups).map(([group,name])=>{
    const members=list.filter(m=>m.group===group)
    if(!members.length)return ''
    return `<details ${filtered?'open':''}><summary><span>${name}</span><b>${members.length}</b><i aria-hidden="true"></i></summary>
    <div class="labDirRows">${members.map(m=>`<button type="button" data-marker="${m.id}">${markerName(m)}${ids.has(m.id)?'<span class="labFound">عرض النتيجة</span>':'<span class="labEnter">'+ic('plus')+' إدخال</span>'}</button>`).join('')}</div></details>`
   }).join('')||`<p>ما لقينا فحص بهالاختيار.</p>${scope==='panel'&&C.catalog.some(m=>C.matches(m,input.value))?'<button type="button" class="btn6" data-more>البحث في كل الفحوصات</button>':''}`
   items.querySelectorAll('details').forEach(d=>d.ontoggle=update)
   update()
  }
  buttons.forEach(b=>b.onclick=()=>{scope=b.dataset.scope;draw()})
  expand.onclick=()=>{const open=!expanded();items.querySelectorAll('details').forEach(d=>d.open=open);update()}
  input.oninput=draw
  if(select)select.onchange=draw
  items.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-more')){scope='all';if(select)select.value='';draw();return}
   const id=b.dataset.marker
   if(ids.has(id)){
    tab='result';render()
    const row=q('[data-lab-result="'+id+'"]')
    row?.scrollIntoView({block:'center'});row?.focus({preventScroll:true})
   }else{
    sourceFile=null;stage={rows:[{...empty(),id}]};review();window.scrollTo(0,0)
   }
  }
  draw()
 }
 function pickMarker(i){
  const modal=document.createElement('dialog')
  modal.className='labPicker'
  modal.setAttribute('aria-labelledby','labPickTitle')
  modal.innerHTML=`<div class="spread"><h2 id="labPickTitle">اختر الفحص</h2><button type="button" class="sq" aria-label="إغلاق">${ic('close')}</button></div>
   <input type="search" autocomplete="off" placeholder="ابحث بالعربي أو الإنجليزي" aria-label="بحث عن فحص" autofocus>
   <div class="labPickItems"></div>`
  root.append(modal)
  const input=modal.querySelector('input'),out=modal.querySelector('.labPickItems')
  function draw(){
   const list=C.catalog.filter(m=>C.matches(m,input.value))
   out.innerHTML=Object.entries(groups).map(([k,g])=>{
    const a=list.filter(m=>m.group===k)
    return a.length?`<h3>${g}</h3>${a.map(m=>`<button type="button" data-pick="${m.id}">${markerName(m)}</button>`).join('')}`:''
   }).join('')+'<button type="button" data-pick="custom" class="link6">إدخال اسم فحص آخر</button>'
   out.scrollTop=0
  }
  input.oninput=draw
  modal.querySelector('.sq').onclick=()=>modal.close()
  modal.onclose=()=>modal.remove()
  out.onclick=e=>{
   const id=e.target.closest('[data-pick]')?.dataset.pick
   if(!id)return
   modal.close()
   if(i===stage.rows.length)stage.rows.push({...empty(),id})
   else Object.assign(stage.rows[i],{id,checked:false})
   refreshRows()
   const row=q('[data-idx="'+i+'"]')
   row.scrollIntoView({block:'center'})
   row.querySelector('input[data-prop]').focus({preventScroll:true})
  }
  draw();modal.showModal()
 }

 function render(){
 filter='all';group='';find=''
 const has=!!active
 root.innerHTML=`<div class="labsTop"><div><span class="labKicker">${ic('lab')} سجل المختبر</span><h1>فحوصاتي</h1></div>${has||records.length?btn('upload','إضافة تقرير','primary','up'):''}</div>
 <input id="labFile" type="file" accept="application/pdf,.pdf,image/*,.jpg,.jpeg,.png,.webp,.heic,.txt,.csv,.tsv,.json,.html,.htm,text/plain,text/csv" multiple hidden>
 <div id="labAlert" role="status">${esc(notice)}</div>
 <div id="labWorkspace"></div>
 <div class="privacy6">${ic('lock')}<span>القراءة داخل المتصفح. ما نرسل التحاليل لموقع خارجي ولا نضيفها لتصدير التمارين. الحفظ الاختياري على هذا المتصفح فقط، ومن يستخدمه يقدر يشوف النتائج. مسح بيانات الموقع يحذف المحفوظ.</span></div>`
 notice=''
 const host=q('#labWorkspace')
 if(!has&&tab==='result'){
 host.innerHTML=`<div id="dropLab" class="labDrop"><div class="labSample" aria-hidden="true"><div class="sheetBack"></div><div class="labSheet"><div class="spread"><b>LAB</b>${ic('lab')}</div>${['B12','D','Fe'].map((n,i)=>`<div class="labIllustration"><span>${n}</span><i style="--x:${[45,71,25][i]}%"></i></div>`).join('')}<div class="labGraph"><svg viewBox="0 0 220 48"><path d="M3 38L43 25L83 31L126 12L169 21L215 4" stroke="currentColor" stroke-width="3" fill="none"/>${[[43,25],[83,31],[126,12],[169,21]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="currentColor"/>`).join('')}</svg></div></div></div>
 <div><h2>ارفق تقرير المختبر</h2><p>ارفع ملف PDF أو صورة أو لقطة شاشة أو ملف نصي، وبنفرز النتائج تلقائياً. راجع النتائج بالوحدات والمدى المكتوب في تقريرك، وشوف علاقتها بالجري.</p>
 <div class="labActions">${btn('upload','اختيار ملف','primary','up')}${btn('manual','إدخال يدوي','btn6','plus')}</div>
 <div class="labActions">${btn('sample','جرّب تقريراً افتراضياً','link6','play')}${btn('paste','لصق نص التقرير','link6')}</div></div></div>
 ${records.length?btn('history','الرجوع للسجل'):''}`
 directory()
 const drop=q('#dropLab')
 window.NabdDepth?.blood(drop.querySelector('.labSample'))
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('overLab')};drop.ondragleave=()=>drop.classList.remove('overLab')
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('overLab');if(e.dataTransfer.files.length)readMany([...e.dataTransfer.files])}
 }else{
 host.innerHTML=`<div class="labActions labTabs">${[['result','نتائج التقرير'],['directory','دليل الفحوصات'],['timeline','التطوّر'],['history','السجل ('+records.length+')']].map(([k,t])=>btn(k,t,k===tab?'primary':'btn6')).join('')}</div>
 <div id="labBoard"></div>`
 if(tab==='directory')directory(true)
 else if(tab==='history')historyView()
 else if(tab==='timeline')timeline()
 else results()
 }
 }
 function historyView(){
 q('#labBoard').innerHTML=`<div class="box6">${records.map((x,i)=>`<div class="labHistory"><button data-report="${i}"><b>${esc(x.lab||'تقرير مختبر')} · ${txtDate(x.date)}</b><small>${x.rows.length} نتائج · ${x.saved?'محفوظ على الجهاز':'مؤقت في الصفحة'}</small></button>${btn('del-'+i,'حذف','link6')}</div>`).join('')||'<p>ما عندك تحاليل محفوظة.</p>'}<div class="labActions">${btn('manual','إدخال يدوي')}${btn('paste','لصق نص')}${btn('sample','تجربة','link6')}</div></div>`
 }
 const idFor=r=>r.id==='custom'?'custom-'+r.name:r.id
 const seriesKey=r=>idFor(r)+'|'+C.unitKey(r.unit)
 const trackRows=()=>records.flatMap(rec=>rec.rows.filter(r=>r.unit&&/^\d*\.?\d+$/.test(r.value)).map(r=>({...r,date:rec.date,lab:rec.lab}))).sort((a,b)=>a.date.localeCompare(b.date))
 function timeline(){
 const rows=trackRows(),series=new Map(rows.map(r=>[seriesKey(r),r]))
 if(!series.size){q('#labBoard').innerHTML='<div class="box6">اعتمد نتيجة رقمية بوحدتها عشان تتابعها هني. التقرير التجريبي ما يدخل في سجلك.</div>';return}
 if(!series.has(metric))metric=series.keys().next().value
 const list=rows.filter(x=>seriesKey(x)===metric),min=Math.min(...list.map(x=>+x.value)),max=Math.max(...list.map(x=>+x.value)),end=list.at(-1)
 const span=max-min||Math.max(1,max*.1)
 const points=list.map((x,i)=>[30+540*i/Math.max(1,list.length-1),max===min?75:128-101*(+x.value-min)/span])
 q('#labBoard').innerHTML=`<div class="box6 labTimeline"><div class="spread"><h2>نتائجك عبر الوقت</h2><select id="labMetric" aria-label="المؤشر">${[...series].map(([k,r])=>`<option value="${esc(k)}" ${metric===k?'selected':''}>${esc(title(r).ar)} · ${esc(r.unit)}</option>`).join('')}</select></div>
 <small>الترتيب من الأقدم لليديد، وبنفس الوحدة. اختلاف المختبر أو طريقة الفحص ممكن يغيّر المقارنة.</small>
 ${list.length<2?'<p>توجد قراءة واحدة. أضف تقريراً آخر لنفس الفحص والوحدة.</p>':`<svg viewBox="0 0 600 155" role="img" aria-label="اتجاه النتائج حسب ترتيب الفحوصات"><path d="M30 28H570 M30 79H570 M30 128H570" stroke="#39424b" stroke-dasharray="4 6"/><polyline points="${points.join(' ')}" fill="none" stroke="var(--lime)" stroke-width="3"/>${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="5" fill="var(--lime)"><title>${esc(list[i].date)} · ${esc(list[i].value)}</title></circle>`).join('')}</svg><div class="spread" dir="ltr">${val(list[0].date)}${val(end.date)}</div>`}
 ${list.slice().reverse().map(r=>`<div class="labHistory"><div>${txtDate(r.date)} · ${esc(r.lab)}<small>المدى ${val(r.ref||'—')}</small></div>${val(r.value+' '+r.unit)}${pill(r)}</div>`).join('')}</div>`
 }
 function results(){
 const r=active,counts={all:r.rows.length,in:0,low:0,high:0,unknown:0}
 for(const x of r.rows)counts[status(x)]++
 q('#labBoard').innerHTML=`${r.demo?demoTag:''}<div class="spread labCaption"><div><h2>${esc(r.lab||'تقرير المختبر')}</h2><small>${txtDate(r.date)} · ${r.demo?'تجريبي':r.saved?'محفوظ محلياً':'مؤقت في هذه الصفحة'}</small></div><div class="labActions">${!r.demo?btn('edit','تعديل')+btn('ask','اسأل نبض','btn6','chat'):btn('exitdemo','إنهاء التجربة')}</div></div>
 <button type="button" class="labCoverage" data-action="directory"><span>${ic('lab')} <span>باقة <bdi>WHOOP</bdi> الشاملة</span></span><span class="labProgressLine" aria-hidden="true"><i style="width:${100*panelCount()/panel.length}%"></i></span><span><strong>${panelCount()}</strong> من ${panel.length} في التقرير</span><span class="link6">قارن الفحوصات</span></button>
 <div class="labSummary">${['all','low','high','in','unknown'].map(k=>`<button data-filter-lab="${k}" class="${k}" aria-pressed="${k==='all'}"><strong>${counts[k]}</strong><span>${labels[k]||'الكل'}</span></button>`).join('')}</div>
 <div class="labFind"><input id="labSearch" type="search" placeholder="ابحث باسم التحليل" aria-label="اسم التحليل"><select id="labGroup" aria-label="فئة التحاليل"><option value="">كل الفئات</option>${Object.entries(groups).filter(([k,g])=>r.rows.some(x=>title(x).group===k)).map(([k,g])=>`<option value="${k}">${g}</option>`).join('')}</select></div>
 <div id="labList"></div>
 <div class="notice6">${guard} <a class="link6" href="${labURL}how-to-understand-your-lab-results/" rel="noopener noreferrer" target="_blank">فهم نتائج المختبر</a></div>
 ${!r.demo?exercise(r):''}
 <div class="labActions">${btn('manual','إضافة يدوية','btn6','plus')}${btn('paste','لصق نص')}${btn('print','طباعة التقرير')}</div>`
 listing()
 }
 function exercise(r){
 const before=activities.filter(a=>{const age=(Date.parse(r.date)-Date.parse(a.date))/86400000;return age>0&&age<=7&&a.type==='running'})
 if(!before.length)return ''
 const km=before.reduce((s,x)=>s+(x.km||0),0)
 return `<div class="box6"><h2>الجري خلال الأسبوع قبل الفحص</h2><p>${before.length} حصص · ${val(km.toFixed(2))} كم مسجّلة</p><small>للمقارنة الزمنية فقط. ما نقدر نحدّد إن نتيجة معيّنة غيّرت أداءك بنسبة محددة.</small></div>`
 }
 function listing(){
 const list=active.rows.map((r,i)=>({r,i})).filter(({r})=>(filter==='all'||status(r)===filter)&&(!group||title(r).group===group)&&C.matches(title(r),find))
 q('#labList').innerHTML=list.map(({r,i})=>{
 const t=title(r),ref=C.parseRange(r.ref),[explain,refUrl]=guide(r)
 let gauge=''
 if(status(r)!=='unknown'&&ref?.min!=null&&ref.max!=null){
 const p=Math.min(99,Math.max(1,18+64*(+r.value-ref.min)/(ref.max-ref.min)))
 gauge=`<div class="labMeter" style="--pct:${p}%"><i></i></div>`
 }
 const prev=active.demo?null:trackRows().filter(x=>seriesKey(x)===seriesKey(r)&&x.date<active.date&&r.unit).at(-1)
 return `<article class="box6 labItem" data-lab-result="${esc(r.id)}" tabindex="-1"><div class="spread"><div><h3>${esc(t.ar)}</h3><small>${esc(t.en)}</small></div>${pill(r)}</div>
 <div class="labValue" dir="ltr"><strong>${esc(r.value||'—')}</strong> ${esc(r.unit)}</div>${gauge}
 <div class="spread"><span class="labRange">مدى المختبر ${val(r.ref||'—')}</span>${prev?`<button class="link6" data-chart="${i}">السابق ${val(prev.value)}</button>`:''}</div>
 ${status(r)==='unknown'?'<small>'+(t.textOnly?'نتيجة نصيّة للمراجعة مع المختص، ما لها تصنيف رقمي.':'راجع القيمة والوحدة والمدى وأي علامة تحذير في التقرير.')+'</small>':''}
 <details><summary>شو علاقته بالجري؟</summary><p>${explain}</p><a href="${refUrl}" class="link6" target="_blank" rel="noopener noreferrer">المصدر الطبي</a></details></article>`
 }).join('')||'<p>ما فيه نتيجة مطابقة.</p>'
 }
 const empty=()=>({id:'b12',value:'',unit:'',ref:''})
 const original=r=>r.scan?`<details class="labPreview" ${r.strip?'open':''}><summary>${r.strip?'السطر من الصورة الأصلية':'صورة الصفحة للمطابقة'}</summary><div><img alt="سطر التحليل في تقرير المختبر" loading="lazy" src="${r.strip||stage.pages.find(x=>x.no===r.page)?.image||''}"></div></details>`:''
 const formRow=(r,i)=>`<article class="labRow" data-idx="${i}"><div class="spread"><b>فحص ${i+1}${r.page?' · صفحة '+r.page:''}${r.scan?' · قراءة صورة':''}</b>${btn('remove-'+i,'إزالة','link6')}</div>
 ${r.source?`<div class="labRaw" dir="auto">${esc(r.source)}</div>`:''}
 ${original(r)}
 ${r.uncertain||r.scan?'<small class="hotLab">طابق الأرقام مع الأصل قبل الاعتماد.</small>':''}
 <div class="labInputs"><div class="labPickWrap">الفحص<button type="button" class="labPickOpen" data-action="pick-${i}" aria-label="تغيير الفحص ${i+1}، ${esc(title(r).ar)}">${markerName(title(r))}<i aria-hidden="true"></i></button></div>
 ${r.id==='custom'?`<label>اسم الفحص<input data-prop="name" value="${esc(r.name)}" maxlength="60" required></label>`:''}
 <label>النتيجة<input dir="ltr" data-prop="value" value="${esc(r.value)}" placeholder="${title(r).textOnly?'كما وردت في التقرير':'—'}" maxlength="120" required></label>
 <label ${title(r).textOnly?'hidden':''}>الوحدة<input dir="ltr" data-prop="unit" value="${esc(r.unit)}" placeholder="مثال: ng/mL" maxlength="32"></label>
 <label ${title(r).textOnly?'hidden':''}>مدى التقرير<input dir="ltr" data-prop="ref" value="${esc(r.ref)}" placeholder="20 - 80" maxlength="40"></label></div>
 <small class="flagNote" role="status"></small>
 ${r.scan&&!stage.demo?`<label class="labCheck"><input type="checkbox" required class="scanCheck" ${r.checked?'checked':''}> طابقت هذا السطر مع صورة التحليل، بما فيه الفاصلة العشرية.</label>`:''}</article>`
 function review(){
 const st=stage
 q('#labWorkspace').innerHTML=`<div class="spread labCaption"><div><h2>راجع النتائج قبل اعتمادها</h2><small>عدد الفحوصات ${st.rows.length} · الصفحات المقروءة ${st.pages?.length||0}</small></div>${btn('cancel','إلغاء')}</div>
 ${st.demo?demoTag:''}
 ${st.noResults?'<div class="notice6" role="alert">ما قدرنا نستخرج نتائج من هذا الملف. جرّب صورة أوضح أو أعد القراءة كصورة، أو الصق نص التقرير.</div>':''}
 ${st.pages?.length?`<div class="notice6">طابق كل سطر مع تقريرك، خصوصاً الكسور العشرية والوحدة وحدود المختبر. قد تفوت القراءة بعض الفحوصات. ${st.unread?.length?'ما تعرّفنا على فحوصات في الصفحات '+st.unread.join('، ')+'.':''}</div>
 <details><summary>عرض النص المستخرج</summary>${st.pages.map(p=>`<b>صفحة ${p.no}</b>${p.image?`<div class="labPhoto"><img loading="lazy" src="${p.image}" alt="صورة الصفحة ${p.no}"></div>`:''}<pre dir="auto">${esc(p.lines.join('\n'))}</pre>`).join('')}</details>${sourceFile&&(/\.pdf$/i.test(sourceFile.name||'')||sourceFile.type==='application/pdf')&&!st.pages.every(p=>p.scan)?btn('rescan','إعادة القراءة كصورة','link6'):''}`:''}
 <form id="labReview" autocomplete="off"><div class="labMeta"><label>تاريخ أخذ العينة<input id="labDate" type="date" required max="${today}" value="${esc(st.date)}"></label><label>المختبر (اختياري)<input id="labName" value="${esc(st.lab)}" placeholder="اسم المختبر" maxlength="45"></label></div>
 <p class="labHint">أدخل المدى الخاص بك بنفس وحدة النتيجة، مثل <bdi>10 - 40</bdi> أو <bdi>&lt; 5</bdi>. اترك المدى فارغاً إذا ما كان واضح. استخدم النقطة للكسور.</p>
 <div id="labRows">${st.rows.map(formRow).join('')}</div>
 ${btn('append','إضافة فحص','btn6','plus')}
 ${st.demo?'':`<label class="labCheck"><input id="labConfirm" type="checkbox" required> راجعت اسم كل فحص والنتيجة والوحدة والمدى مع الأصل.</label>
 <label class="labCheck"><input id="labSave" type="checkbox" ${st.saved?'checked':''}> حفظ النتائج على هذا المتصفح فقط بعد إغلاق الصفحة</label>`}
 <div class="labActions"><button type="submit" class="primary">${st.demo?'عرض التحليل التجريبي':'اعتماد وعرض النتائج'}</button>${btn('cancel','إلغاء')}</div><div id="labErr" role="alert"></div>
 </form>`
 q('#labReview').onsubmit=approve
 markRows()
 }
 function markRows(){
 root.querySelectorAll('.labRow').forEach(el=>{
 const r=stage.rows[el.dataset.idx],c=C.status(r)
 if(title(r).textOnly){el.querySelector('.flagNote').textContent='انسخ النتيجة النصيّة كما وردت. ما نصنّفها رقمياً.';return}
 el.querySelector('.flagNote').textContent=r.flag&&r.flag!==c?'علامة المختبر مختلفة عن الحساب، راجعها. لن تُصنّف هذه القراءة تلقائياً.':c==='unknown'?'المقارنة غير مكتملة، ستظهر للمراجعة.':''
 })
 }
 function refreshRows(){
 q('#labRows').innerHTML=stage.rows.map(formRow).join('')
 q('.labCaption small').textContent='عدد الفحوصات '+stage.rows.length+' · الصفحات المقروءة '+(stage.pages?.length||0)
 if(q('#labConfirm'))q('#labConfirm').checked=false
 markRows()
 }
 function approve(e){
 e.preventDefault()
 const st=stage
 const err=m=>q('#labErr').textContent=m
 if(!st.rows.length)return err('أضف فحصاً واحداً على الأقل.')
 const rec={id:st.id||crypto.randomUUID(),date:q('#labDate').value,lab:q('#labName').value.trim(),saved:!!q('#labSave')?.checked,demo:!!st.demo,edited:Date.now()}
 if(!rec.date||rec.date>today)return err('راجع تاريخ أخذ العينة.')
 rec.rows=st.rows.map(r=>({
 id:r.id,name:r.id==='custom'?C.clean(r.name):'',value:C.clean(r.value),unit:title(r).textOnly?'':C.clean(r.unit),ref:title(r).textOnly?'':C.clean(r.ref),
 flag:r.flag||'',conflict:!!r.flag&&r.flag!==C.status(r)
 }))
 if(rec.rows.some(r=>!r.value||r.id==='custom'&&!r.name))return err('راجع أسماء الفحوصات والنتائج الفارغة.')
 const keys=rec.rows.map(seriesKey)
 if(new Set(keys).size!==keys.length)return err('فيه فحص مكرّر بنفس الوحدة. احذف التكرار أو غيّر اسم الفحص إلى اسم أكثر تحديداً. لكل تاريخ تقرير مستقل.')
 if(!rec.demo){
 if(st.saved&&!rec.saved&&!confirm('بهالتغيير بتنحذف النسخة المحفوظة، وبتبقى النتيجة مؤقتة لين تسكّر الصفحة. تبي تكمل؟'))return
 const next=[rec,...records.filter(x=>x.id!==rec.id)]
 if((rec.saved||st.saved)&&!write(next))return err('تعذّر الحفظ على جهازك. راجع مساحة المتصفح أو اعرض النتائج من دون حفظ.')
 records=next;sort();clearChat()
 }
 active=rec;stage=null;sourceFile=null;tab='result';render();window.scrollTo(0,0)
 }
 
async function readMany(files){
 if(files.length===1)return read(files[0])
 const cur=++token
 sourceFile=null
 q('#labWorkspace').innerHTML='<div class="box6 readingLab"><h2 id="labProgress" role="status">نقرأ التقرير على جهازك…</h2><small>خلّ الصفحة مفتوحة. ما يتم رفع ملفك.</small>'+btn('cancel','إلغاء')+'</div>'
 const combined={readDate:'',pages:[],candidates:[],unread:[]}
 const dates=new Set()
 try{
  for(let i=0;i<files.length;i++){
   const progress=msg=>{if(cur===token&&q('#labProgress'))q('#labProgress').textContent='ملف '+(i+1)+' من '+files.length+' · '+msg}
   const x=await NabdReader.parse(files[i],progress,()=>cur!==token,false)
   if(cur!==token)return
   const offset=combined.pages.length
   if(x.readDate)dates.add(x.readDate)
   combined.pages.push(...x.pages.map(p=>({...p,no:p.no+offset})))
   combined.candidates.push(...x.candidates.map(r=>({...r,page:r.page+offset})))
   combined.unread.push(...x.unread.map(n=>n+offset))
  }
  if(dates.size>1)throw Object.assign(new Error('different-dates'),{name:'DifferentDates'})
  combined.readDate=[...dates][0]||''
  stage={rows:combined.candidates.length?combined.candidates:[empty()],pages:combined.pages,unread:combined.unread,date:combined.readDate,lab:'',demo:false,noResults:!combined.candidates.length}
  review()
 }catch(e){
  if(cur!==token)return
  const bad=e.name==='DifferentDates'?'الملفات فيها تواريخ فحص مختلفة. ارفع كل تاريخ في تقرير مستقل.':'تعذّرت قراءة أحد الملفات. جرّب رفع الملفات واحداً واحداً، أو الصق النص.'
  q('#labWorkspace').innerHTML='<div class="box6"><p role="alert">'+esc(bad)+'</p><div class="labActions">'+btn('upload','اختيار ملف')+btn('paste','لصق النص')+btn('manual','إدخال يدوي')+btn('cancel','رجوع')+'</div></div>'
 }
}

async function read(file,demo=false,force=false){
 const cur=++token
 if(!file)return
 sourceFile=file
 q('#labWorkspace').innerHTML=`<div class="box6 readingLab"><span class="iconBox">${ic('lab')}</span><h2 id="labProgress" role="status">نقرأ التقرير على جهازك…</h2><small>خلّ الصفحة مفتوحة. ما يتم رفع ملفك.</small>${btn('cancel','إلغاء')}</div>`
 const progress=msg=>{if(cur===token&&q('#labProgress'))q('#labProgress').textContent=msg}
 try{
 const x=await NabdReader.parse(file,progress,()=>cur!==token,force)
 if(cur!==token)return
 stage={rows:x.candidates.length?x.candidates:[empty()],pages:x.pages,unread:x.unread,date:x.readDate,lab:demo?'مختبر تجريبي':(/dubai\s*health|صحة دبي|دبي الصحية/i.test(x.pages.flatMap(p=>p.lines).join(' '))?'Dubai Health':''),demo,noResults:!x.candidates.length}
 review()
 }catch(e){
 if(cur!==token)return
 sourceFile=null
 const bad=e.name==='PasswordException'?'الملف محمي بكلمة مرور. استخدم نسخة تسمح بقراءتها.':e.name==='UnsupportedFile'?'نوع الملف غير مدعوم. ارفع PDF أو صورة أو ملف نصي، أو الصق النص.':'تعذّرت قراءة الملف. جرّب نسخة PDF ثانية أو صورة واضحة، أو الصق النص.'
 q('#labWorkspace').innerHTML=`<div class="box6"><p role="alert">${bad}</p><div class="labActions">${btn('upload','اختيار ملف')}${btn('paste','لصق النص')}${btn('manual','إدخال يدوي')}${btn('cancel','رجوع')}</div></div>`
 }
 }
 function askLab(text,force=false){
 const norm=C.norm(text),m=C.lookup(norm)||(/(?:^|\s)d(?:\s|$)/i.test(norm)?C.catalog.find(x=>x.id==='d'):null)
 if(!force&&!m&&!/تحاليل|فحوص|مختبر|فيتامين|معادن|شو الناقص|شو المرتفع|نقص الحديد/.test(norm))return null
 if(!active||active.demo||stage)return 'افتح فحوصاتي وارفع تقريرك وراجعه أول. ما أستخدم نتائج التجربة أو الأرقام غير المعتمدة.'
 const list=active.rows.filter(x=>!m||x.id===m.id)
 if(!list.length)return 'ما لقيت هالفحص في التقرير المختار. تقدر تختار تقريراً آخر من السجل.'
 const line=r=>title(r).ar+' '+r.value+' '+r.unit+' · '+labels[status(r)]+(r.ref?' (المرجع '+r.ref+')':'')
 const outside=list.filter(x=>status(x)!=='in')
 const desc=m?list.map(line).join('\n')+'\n'+guide(list[0])[0]:outside.length?outside.map(line).join('\n'):'كل النتائج المعتمدة بهالتقرير ضمن مدى مختبرها.'
 return 'تقرير '+txtDate(active.date)+'\n'+desc+'\n'+guard
 }
 root.addEventListener('change',e=>{
 const t=e.target
 if(t.classList.contains('scanCheck'))stage.rows[t.closest('.labRow').dataset.idx].checked=t.checked
 if(t.id==='labFile'){const files=[...t.files];t.value='';if(files.length)readMany(files)}
 if(t.id==='labGroup'){group=t.value;listing()}
 if(t.id==='labMetric'){metric=t.value;timeline()}
 })
 root.addEventListener('input',e=>{
 const t=e.target
 if(t.id==='labSearch'){find=t.value;listing()}
 if(t.dataset.prop&&stage){
 const r=stage.rows[t.closest('.labRow').dataset.idx]
 r[t.dataset.prop]=t.value
 r.checked=false
 const check=t.closest('.labRow').querySelector('.scanCheck')
 if(check)check.checked=false

 if(q('#labConfirm'))q('#labConfirm').checked=false
 markRows()
 }
 })
 root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const {action:a,filterLab,report,chart}=b.dataset
 if(filterLab){
 filter=filterLab;root.querySelectorAll('[data-filter-lab]').forEach(x=>x.setAttribute('aria-pressed',x===b));listing();return
 }
 if(report!=null){active=records[report];tab='result';render();return}
 if(chart!=null){metric=seriesKey(active.rows[chart]);tab='timeline';render();return}
 if(!a)return
 if(a==='upload')q('#labFile').click()
 if(a==='sample')read(NabdReader.sample(),true)
 if(a==='rescan'&&sourceFile)read(sourceFile,stage.demo,true)
 if(a==='cancel'||a==='exitdemo'){token++;if(a==='exitdemo')active=records[0];stage=null;sourceFile=null;tab='result';render()}
 if(a==='manual'){sourceFile=null;stage={rows:[empty()]};review();window.scrollTo(0,0)}
 if(a==='edit'){stage={...active,rows:active.rows.map(r=>({...r}))};review()}
 if(a==='append')pickMarker(stage.rows.length)
 if(a.startsWith('pick-'))pickMarker(+a.slice(5))
 if(a.startsWith('remove-')){stage.rows.splice(+a.slice(7),1);refreshRows()}
 if(a==='paste')q('#labWorkspace').innerHTML=`<div class="box6"><h2>الصق نصّ التحاليل</h2><p>الصق نص التقرير كما هو، حتى لو كان كل فحص موزعاً على عدة أسطر. تقدر تحذف اسمك ورقم الملف قبل اللصق.</p><textarea id="labText" rows="7" aria-label="نص التقرير" dir="auto" placeholder="Ferritin   32   ng/mL   20 - 300"></textarea><div class="labActions">${btn('extract','قراءة النص','primary')}${btn('cancel','إلغاء')}</div></div>`
 if(a==='extract'){
 ++token
 const text=q('#labText').value,lines=NabdReader.textLines?NabdReader.textLines(text):text.split(/\r?\n/),rows=C.fromLines(lines)
 sourceFile=null;stage={rows:rows.length?rows:[empty()],date:C.dateGuess(text),pages:[{no:1,lines}],unread:rows.length?[]:[1],noResults:!rows.length};review()
 }
 if(['result','directory','history','timeline'].includes(a)){tab=a;render();window.scrollTo(0,0)}
 if(a.startsWith('del-')){
 const rec=records[+a.slice(4)]
 if(!confirm('تأكيد حذف نتائج '+txtDate(rec.date)+' من هذا المتصفح؟'))return
 const next=records.filter(x=>x!==rec)
 if(rec.saved&&!write(next)){q('#labAlert').textContent='تعذّر الحذف، حاول مجدداً.';return}
 records=next;if(active===rec)active=records[0];if(!active)tab='result';clearChat();render()
 }
 if(a==='ask')openChat(last,true)
 if(a==='print'){filter='all';group='';find='';listing();window.print();render()}
 })
 render()
 setupGenome(root,esc)
 return {askLab}
}

function genomeCandidates(pages){
 const categories=[
 ['الرياضة والتحمّل',/اللياق|التحمل|الرياض|العضل|الجر[يى]|endurance|sport|fitness|muscle|performance/i],
 ['التغذية والمعادن',/تغذي|طعام|فيتامين|حديد|كالسيوم|كافيين|القهو|دهون|غذا|حليب|nutrition|food|vitamin|caffeine|iron|lactose/i],
 ['النوم والتوتر',/نوم|التوتر|يقظ|قلق|sleep|stress|anxiety/i],
 ['الصفات والحواس',/الشعر|الشم|الروائح|العين|العطاس|البصر|صفات|hair|eye|smell|trait/i],
 ['الأدوية',/ادوي|دواء|دوائي|drug|medication|pharmacogen/i],
 ['الصحة',/مرض|سرطان|صحه|قلب|سكري|هيموغلوبين|health|risk|disease|cancer|heart|diabetes/i],
 ['أخرى',/$/]]
 const rows=[]
 const heading=/^(?:الجين(?:ات)?|الصفة|السمة|اسم الفحص|الفحص|المؤشر|trait|test|genes?|marker|variant|rsid)\s*[:：\-]?\s*/i
 const result=/^(?:نتيجتك|النتيجه|النتيجة|نتيجة الفحص|النتيجة الجينية|النمط الجيني|your result|result|genotype|finding|outcome)\s*[:：\-]?\s*/i
 const skip=/^(?:DNA|RNA|PDF|UAE|PAGE|SNP|BMI|WHO|RESULT|GENE|GENES|TEST|AND|THE|GENOTYPE|YOUR|TRAIT|RISK|HIGH|LOW|NORMAL|REPORT|GENOME|GENETIC|LAB|ID|REF|ALT|AST|B12|VITAMIN|HDL|LDL|HGB|MCV|MCH|TSH|CRP|RBC|WBC|CBC|TIBC|HCT|PLT|RDW|MCHC)$/
 for(const p of pages){
  const lines=p.lines.map(NabdLabCore.clean).filter(x=>x&&!/^(?:page|صفحة)?\s*\d+(?:\s*\/\s*\d+)?$/i.test(x))
  const anchors=[]
  for(const [i,line] of lines.entries()){
   const genes=[...new Set((line.match(/\b(?:rs\d{3,}|[A-Z][A-Z0-9]{2,12}(?:-[A-Z0-9]+)?)\b/g)||[]).filter(g=>!skip.test(g)))]
   const tagged=heading.test(line)&&!!line.replace(heading,'').trim()
   const rs=genes.some(g=>/^rs/i.test(g))
   const strong=genes.some(g=>/\d/.test(g))||/^(?:الجين|gene)/i.test(line)||genes.length>=2||genes.join(' ')===line
   if(!tagged&&(!genes.length||!strong||line.length>220))continue
   const last=anchors.at(-1)
   if(last&&i===last.end+1&&!last.rs&&(rs||/^(الجين|genes?\b)/i.test(line)||last.tagged&&genes.length&&!tagged)){
    last.end=i;last.genes.push(...genes);last.rs=rs;continue
   }
   anchors.push({i,end:i,genes,rs,tagged})
  }
  if(!anchors.length&&lines.some(l=>result.test(l)))anchors.push({i:0,end:0,genes:[]})
  for(const [idx,a] of anchors.entries()){
   const start=idx?a.i:0,end=anchors[idx+1]?.i??lines.length
   const block=lines.slice(start,end),line=lines[a.i],genes=[...new Set(a.genes)].join(', ')
   const nearby=lines.slice(Math.max(0,a.i-3),a.i).filter(l=>l.length<110&&!result.test(l)&&!heading.test(l))
   const prev=nearby.at(-1)||''
   const rm=block.findIndex(l=>result.test(l))
   const inline=line.match(/(?:^|\s)([ACGT][-\/]?[ACGT]|[+\-]\/[+\-])(?:\s|$)/i)
   const label=line.replace(heading,'').replace(/\b(?:rs\d+|[A-Z][A-Z0-9]{2,12})\b/g,g=>a.genes.includes(g)?'':g).replace(/\b[ACGT][\/-]?[ACGT]\b/g,'').replace(/^[\s:|،,–-]+|[\s:|،,–-]+$/g,'').trim()
   const title=label.length>2?label:(!idx||/^(الجين|gene)/i.test(line))&&prev?prev:genes
   const value=rm>=0?(block[rm].replace(result,'')||block[rm+1]||''):inline?.[1]||''
   const group=categories.find(([,re])=>re.test(NabdLabCore.norm([title,value,line].join(' '))))[0]
   rows.push({title,genes,value,group,page:p.no,scan:p.scan,source:lines.slice(Math.max(0,a.i-3),Math.min(end,a.end+5)).join('\n'),ok:false})
  }
 }
 return {rows,groups:categories.map(x=>x[0])}
}

function setupGenome(root,esc){
 const nav=document.createElement('div'),host=document.createElement('section')
 nav.className='labScope genomeNav'
 nav.innerHTML='<button type="button" aria-pressed="true">فحوصات الدم</button><button type="button" aria-pressed="false">الجينوم <b>211</b></button>'
 host.id='genomeLab';host.hidden=true
 root.before(nav);root.after(host)
 const q=s=>host.querySelector(s),key='nabd.genome.v1'
 let saved=[],draft=null,pages=[],seq=0
 try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))saved=a}catch{}
 const groups=genomeCandidates([]).groups
 const opts=g=>groups.map(x=>'<option '+(x===g?'selected':'')+'>'+x+'</option>').join('')
 nav.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  root.hidden=!!i;host.hidden=!i
  nav.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))
 })
 const unique=r=>NabdLabCore.norm(r.title+' '+r.genes).toLowerCase().replace(/[\s،,]+/g,'')
 function render(){
  host.innerHTML=`<div class="labsTop"><div><span class="labKicker">تقرير الجينوم</span><h1>فحوصاتي الجينية</h1></div><strong>${saved.length} من 211</strong></div>
  <div class="box6"><h2>ارفع تقرير الجينوم</h2><p>نفرز النتائج حسب الموضوع ونبيّن رقم الصفحة. كل صفة تُحسب مرة حتى لو ارتبطت بأكثر من جين. راجع الأسماء والنتائج مع الأصل قبل اعتمادها.</p>
  <div class="labActions"><label class="primary">اختيار ملف PDF<input type="file" accept=".pdf,application/pdf" hidden></label><button class="btn6" data-g="manual">إدخال يدوي</button></div>
  <small>القراءة على جهازك. النتائج الجينية منفصلة عن تحاليل الدم، وما نصنّفها مرتفعة أو منخفضة. الحفظ الاختياري متاح لكل من يستخدم هذا المتصفّح.</small></div>
  <div id="geneNote" role="status"></div><div id="geneBoard"></div>`
  window.NabdDepth?.helix(host.querySelector('.box6'))
  q('input[type=file]').onchange=async e=>{
   const f=e.target.files[0];e.target.value='';if(!f)return
   if(draft&&!confirm('استبدال مسودة المراجعة بالتقرير الجديد؟'))return
   const id=++seq
   const progress=t=>{if(seq===id)q('#geneNote').textContent=t}
   progress('نقرأ تقريرك…')
   q('#geneBoard').innerHTML='<button class="btn6" data-g="cancel">إلغاء القراءة</button>'
   try{
    const x=await NabdReader.parse(f,progress,()=>seq!==id,false,true)
    if(seq!==id)return
    pages=x.pages;draft=genomeCandidates(pages).rows;board()
   }catch{if(id===seq){draft=null;pages=[];board();progress('تعذّرت القراءة. جرّب ملف PDF واضح وغير محمي بكلمة مرور.')}}
  }
  board()
 }
 function board(){
  const review=!!draft,rows=draft||saved
  const missing=pages.filter(p=>!rows.some(r=>r.page===p.no))
  q('#geneNote').textContent=review?('للمراجعة · '+rows.length+' بنداً مقترحاً من '+pages.length+' صفحة. قد تُدمج أو تفوت بعض النتائج.'+(missing.length?' صفحات بلا بنود واضحة · '+missing.map(p=>p.no).join('، '):'')):''
  q('#geneBoard').innerHTML=`${pages.length?'<details><summary>مراجعة نص الصفحات</summary>'+pages.map(p=>'<details><summary>صفحة '+p.no+'</summary><pre dir="auto">'+esc(p.lines.join('\n'))+'</pre></details>').join('')+'</details>':''}
  ${rows.length?`<div class="labFind"><input type="search" aria-label="بحث في الجينوم" placeholder="ابحث بالصفة أو الجين"><select aria-label="فئة الجينوم"><option value="">كل الفئات</option>${opts()}</select></div><small id="geneCount"></small>`:''}
  <div id="geneList"></div>
  ${review?`<button class="btn6" data-g="add">إضافة فحص فاتته القراءة</button>
  <label class="labCheck"><input type="checkbox" id="gConfirm">راجعت كل البنود مع التقرير، بما فيها الفئات المخفية بالبحث.</label>
  <label class="labCheck"><input type="checkbox" id="gPersist">حفظ النتائج المعتمدة في هذا المتصفح</label>
  <div class="labActions"><button class="primary" data-g="save">اعتماد النتائج</button><button class="btn6" data-g="cancel">إلغاء</button></div><p role="alert" id="geneErr"></p>`:saved.length?'<button class="btn6" data-g="clear">مسح سجل الجينوم</button>':''}`
  function draw(){
   const word=NabdLabCore.norm(q('[type=search]')?.value).toLowerCase(),group=q('.labFind select')?.value
   let count=0
   q('#geneList').innerHTML=groups.map(g=>{
    if(group&&g!==group)return ''
    const subset=rows.map((r,i)=>({r,i})).filter(({r})=>r.group===g&&NabdLabCore.norm([r.title,r.genes,r.value].join(' ')).toLowerCase().includes(word))
    count+=subset.length
    return subset.length?`<h2>${g} · ${subset.length}</h2>`+subset.map(({r,i})=>`<article class="labRow" data-i="${i}"><div class="spread"><small>${r.page?'صفحة '+esc(r.page):'إدخال يدوي'}${r.scan?' · قراءة صورة':''}</small><button class="link6" data-g="remove">إزالة</button></div>
    ${review?`<div class="labInputs">${[['title','الفحص أو الصفة'],['genes','الجينات أو المتغيّر'],['value','النتيجة كما وردت']].map(([k,n])=>`<label>${n}<input dir="auto" data-field="${k}" value="${esc(r[k])}"></label>`).join('')}<label>الفئة<select data-field="group">${opts(r.group)}</select></label></div>
    ${!r.value?'<small class="hotLab">راجع النتيجة وأدخلها من الأصل.</small>':''}
    ${r.source?'<details><summary>النص المحيط بالفحص</summary><pre dir="auto">'+esc(r.source)+'</pre></details>':''}`:`<h3>${esc(r.title)}</h3><small dir="ltr">${esc(r.genes)}</small><p dir="auto">${esc(r.value)}</p>`}</article>`).join(''):''
   }).join('')
   if(q('#geneCount'))q('#geneCount').textContent='المعروض '+count+' من '+rows.length
  }
  if(rows.length){q('[type=search]').oninput=draw;q('.labFind select').onchange=draw}
  draw()
 }
 host.oninput=e=>{
  const k=e.target.dataset.field
  if(!k)return
  draft[e.target.closest('article').dataset.i][k]=e.target.value
  q('#gConfirm').checked=false
 }
 host.onclick=e=>{
  const a=e.target.closest('button')?.dataset.g
  if(!a)return
  if(a==='cancel'){seq++;pages=[];draft=null;render()}
  if(a==='manual'||a==='add'){
   if(a==='manual')seq++
   draft=draft||[];draft.push({title:'',genes:'',value:'',group:'أخرى'});board()
   q('[data-i="'+(draft.length-1)+'"] input').focus()
  }
  if(a==='clear'&&confirm('مسح جميع نتائج الجينوم من هذا المتصفح؟')){localStorage.removeItem(key);saved=[];render()}
  if(a==='remove'){
   const i=+e.target.closest('article').dataset.i
   if(draft)draft.splice(i,1)
   else if(confirm('إزالة هذه النتيجة من سجل الجينوم؟')){
    const next=saved.filter((_,j)=>i!==j)
    if(localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(next.filter(r=>r.persist)))
    saved=next
   }
   render()
  }
  if(a==='save'){
   const err=t=>q('#geneErr').textContent=t
   if(!draft.length)return err('أضف فحصاً أولاً.')
   const bad=draft.find(r=>!r.title.trim()||!r.value.trim())
   if(bad)return err('أكمل الاسم والنتيجة أو أزل السطر غير الواضح · '+(bad.title||'بلا اسم')+' '+(bad.page?'صفحة '+bad.page:''))
   if(!q('#gConfirm').checked)return err('أكّد المراجعة قبل الاعتماد.')
   const persist=q('#gPersist').checked, by=new Map(saved.map(r=>[unique(r),r]))
   const seen=new Set()
   for(const {title,genes,group,value,page} of draft){
    const r={title,genes,group,value,page,persist},id=unique(r)
    if(seen.has(id))return err('راجع الفحص المكرر · '+title)
    seen.add(id)
    if(by.has(id)&&by.get(id).value!==value)return err('توجد نتيجة مختلفة محفوظة لنفس الفحص · '+title)
    if(!by.has(id)||persist)by.set(id,r)
   }
   const next=[...by.values()]
   if(persist)try{localStorage.setItem(key,JSON.stringify(next.filter(r=>r.persist)))}catch{return err('تعذّر الحفظ في المتصفح.')}
   saved=next;draft=null;pages=[];render();window.scrollTo(0,0)
   q('#geneNote').textContent=persist?'تم الحفظ على جهازك.':'النتائج الجديدة مؤقتة حتى تغلق الصفحة أو تحدّثها.'
  }
 }
 render()
}
