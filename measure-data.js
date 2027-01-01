/* Values are aligned to the source's Dubai dates. No carry-forward between dates. */
globalThis.measureData = function measureData(d) {
  'use strict'
  const finite = Number.isFinite
  const safe = x => finite(x) ? x : null
  const sec = h => finite(h) ? Math.round(h * 3600) : null
  const clock = value => typeof value === 'string' ? value.match(/(?:^|[T ])([01]\d:[0-5]\d|2[0-3]:[0-5]\d)(?:$|:)/)?.[1] ?? null : null
  const days = d.days || {}
  const dayMs = 86400000
  const daily = new Map()
  const weights = new Map()
  const addEvent = (a,whoopOnly) => {
    if (!a.date) return
    if (!daily.has(a.date)) daily.set(a.date,[])
    daily.get(a.date).push({
      at:a.time||'', seconds:safe(a.dur_s),
      gar:whoopOnly?null:a, who:whoopOnly?a:a.merge?.merged===false?null:a.whoop
    })
  }
  for (const a of d.acts || []) addEvent(a,false)
  for (const a of d.whoop_only || []) addEvent(a,true)
  const flagged = new Set((d.v4?.body?.outliers||[]).map(x=>x.date))
  for (const a of d.body || []) {
    if (flagged.has(a.date)) continue
    if (a.date && (weights.get(a.date)?.time || '') <= (a.time||'')) weights.set(a.date,a)
  }
  for (const events of daily.values()) events.sort((a,b)=>
    (b.seconds??-1)-(a.seconds??-1) || b.at.localeCompare(a.at))
  const day = date => days[date] || {}
  const session = date => daily.get(date)?.[0]
  const running = a => a?.type==='running' || a?.typekey==='running'
  const run = date => daily.get(date)?.find(e=>running(e.gar))?.gar
  const longest = date => {
    const vals=(daily.get(date)||[]).filter(e=>running(e.gar)).map(e=>e.gar.an?.longest_bout_m).filter(finite)
    return vals.length?Math.max(...vals):null
  }
  const weekly = new Map()
  const minutes = new Map()
  for (const date of Object.keys(days)) {
    const t=Date.parse(date)
    if (!finite(t)) continue
    const span=Array.from({length:7},(_,i)=>new Date(t-i*dayMs).toISOString().slice(0,10))
    weekly.set(date,span)
    const events=daily.get(date)||[]
    minutes.set(date,events.every(e=>finite(e.seconds))?events.reduce((sum,e)=>sum+e.seconds,0):null)
  }
  const speed = a => a?.km>0 && a.dur_s>0 ? a.km*3600/a.dur_s : null
  const runs=(d.acts||[]).filter(a=>running(a)&&a.gps&&speed(a)>0)
      .sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))
  const prior = date => {
    const current=run(date)
    if (!current?.gps||!speed(current)) return null
    return runs.find(a=>a.date<date && Date.parse(date)-Date.parse(a.date)<=90*dayMs &&
      a.env===current.env && Math.abs(a.km/current.km-1)<=0.15)
  }
  const list=[]
  let group=0
  function card(id,title,unit,digits,note,readers) {
    const sources=Object.freeze(Object.keys(readers))
    const read=iso=>{
      const values={}
      for(const key of sources) {
        const value=readers[key](iso)
        values[key]=unit==='time'?clock(value):value<0&&!['hrDrop','speedChange','hrChange'].includes(id)?null:safe(value)
      }
      return Object.freeze(values)
    }
    list.push({id,group,title,unit,digits,note,sources,read})
  }
  const both = (field,other=field) => ({g:t=>day(t)['g_'+field],w:t=>day(t)['w_'+other]})
  const hours = field => ({g:t=>sec(day(t)['g_'+field]),w:t=>sec(day(t)['w_'+field])})
  const one = (src,field) => ({[src]:t=>day(t)[src+'_'+field]})
  const average = field => Object.fromEntries(['g','w'].map(src=>[src,t=>{
    const values=(weekly.get(t)||[]).map(k=>day(k)[src+'_'+field]).filter(x=>finite(x)&&x>=0)
    return values.length===7?values.reduce((a,b)=>a+b,0)/7:null
  }]))
  const workout = (g,w) => ({g:t=>session(t)?.gar?.[g],w:t=>session(t)?.who?.[w]})
  const directRun=field=>({g:t=>run(t)?.[field]})
  const split=field=>({c:t=>run(t)?.an?.[field]})
  const scale=field=>({b:t=>weights.get(t)?.[field]})
  const extra=field=>({b:t=>weights.get(t)?.other?.[field]})
  const hr='نبضة/د', ms='ملّي ث', score='من 100', dur='duration'
  const same='لأطول تمرين في اليوم. تظهر القراءتان معاً إذا طابَق المصدر بين التسجيلين.'
  const Avg7='متوسط حسابي لكل جهاز على حدة، ويشترط وجود قراءة لكل يوم من الأيام السبعة المنتهية في التاريخ المختار.'
  const picked='في أطول حصة جري من Garmin خلال اليوم، بما فيها فترات المشي.'
  const estimated='تقدير من مقاطع الحركة في أطول حصة جري من Garmin خلال اليوم.'
  const bNote='بحسب آخر قياس للميزان في اليوم المختار، مع استبعاد القراءات التي صنّفها السجل شاذّة.'
  card('rhr','نبض الراحة',hr,0,'نبض الراحة كما يسجّله كل جهاز بطريقته.',both('rhr'))
  card('hrv','تباين النبض HRV',ms,1,'تباين الفترات بين النبضات حسب كل جهاز. قد تختلف فترات القياس.',both('hrv'))
  card('hr','متوسط نبض التمرين',hr,0,'متوسط النبض '+same,workout('avg_hr','avg'))
  card('maxHr','ذروة نبض التمرين',hr,0,'أعلى نبض مسجّل '+same,workout('max_hr','max'))
  card('hrDrop','نزول النبض في دقيقة',hr,1,'متوسط فرق النبض بين نهاية كل جولة وبعد 60 ثانية في أطول تمرين من Garmin تتوفر فيه القراءة خلال اليوم. القيمة السالبة تعني أن النبض ارتفع.',{c:t=>daily.get(t)?.find(e=>finite(e.gar?.an?.hr_rec_60s))?.gar?.an?.hr_rec_60s})
  for (let z=1;z<=5;z++) {
    card('zone'+z,'منطقة النبض '+z,dur,0,'الوقت في المنطقة '+z+' '+same+' قد تختلف حدود المناطق بين الجهازين.',{
      g:t=>session(t)?.gar?.zones?.find(x=>x.z===z)?.s,
      w:t=>{const zones=session(t)?.who?.zones;return zones?.length===6 && finite(zones[z]) ? Math.round(zones[z]/1000) : null}
    })
  }
  card('rhr7','نبض الراحة الأسبوعي',hr,1,Avg7,average('rhr'))
  card('hrv7','تباين النبض الأسبوعي',ms,1,Avg7,average('hrv'))
  group=1
  const sleepDay='النوم الرئيسي منسوب إلى يوم الاستيقاظ بتوقيت دبي.'
  card('sleep','مدة النوم',dur,0,'مدة النوم الفعلي حسب الجهاز. '+sleepDay,{g:t=>sec(day(t).g_sleep_h),w:t=>sec(day(t).w_asleep_h)})
  for (const [id,title] of [['deep','النوم العميق'],['light','النوم الخفيف'],['rem','نوم حركة العين REM'],['awake','اليقظة أثناء النوم']])
    card(id,title,dur,0,'مدة '+title+' حسب تقدير كل جهاز. '+sleepDay,hours(id+'_h'))
  card('bed','موعد النوم','time',0,'وقت بدء فترة النوم بتوقيت دبي، وقد يكون في الليلة السابقة.',both('bed'))
  card('wake','وقت الاستيقاظ','time',0,'نهاية فترة النوم الرئيسية بتوقيت دبي.',both('wake'))
  card('need','احتياج النوم',dur,0,'مدة النوم التي قدّر WHOOP أنك تحتاج إليها.',{w:t=>sec(day(t).w_need_h)})
  card('performance','أداء النوم','%',0,'نسبة أداء النوم التي حسبها WHOOP.',one('w','sleep_perf'))
  card('consistency','انتظام النوم','%',0,'انتظام مواعيد نومك واستيقاظك حسب WHOOP.',one('w','sleep_cons'))
  card('efficiency','كفاءة النوم','%',0,'النسبة التي سجّلها WHOOP للنوم الفعلي من وقت السرير.',one('w','sleep_eff'))
  card('sleepScore','درجة النوم',score,0,'درجة النوم التي قدّرها Garmin من 100.',one('g','sleep_score'))
  group=2
  card('recovery','درجة التعافي','%',0,'تقدير WHOOP للتعافي بعد النوم الرئيسي.',one('w','recovery'))
  card('strain','الإجهاد اليومي','من 21',1,'إجهاد دورة WHOOP المرتبطة بهذا اليوم. يتغيّر الرقم ما دامت الدورة مفتوحة.',one('w','strain'))
  card('battery','بطارية الجسم',score,0,'أعلى مستوى لطاقة الجسم خلال اليوم حسب Garmin.',one('g','bb_high'))
  card('batteryLow','أدنى طاقة للجسم',score,0,'أدنى مستوى لطاقة الجسم خلال اليوم حسب Garmin.',one('g','bb_low'))
  card('readiness','جاهزية التدريب',score,0,'تقدير Garmin لجاهزيتك للتدريب في اليوم المختار.',one('g','readiness'))
  card('recoverTime','وقت التعافي',dur,0,'الوقت المتبقي للتعافي حسب تقدير Garmin عند تسجيل القراءة.',{g:t=>sec(day(t).g_recovery_h)})
  card('stress','متوسط التوتر',score,0,'مستوى التوتر اليومي حسب Garmin.',one('g','stress'))
  card('maxStress','أعلى توتر',score,0,'أعلى مستوى توتر رصده Garmin خلال اليوم.',one('g','stress_max'))
  card('sleepGap','نقص نوم الليلة',dur,0,'الفرق بين احتياج WHOOP والنوم الفعلي لهذه الليلة فقط. يظهر صفر عند تلبية الاحتياج أو تجاوزه.',{c:t=>{
    const {w_need_h:n,w_asleep_h:h}=day(t)
    return finite(n)&&finite(h)?sec(Math.max(0,n-h)):null
  }})
  card('disturb','انقطاعات النوم','مرة',0,'عدد الانقطاعات التي رصدها WHOOP خلال النوم الرئيسي.',one('w','disturb'))
  group=3
  card('vo2','الأكسجين VO₂ Max','مل/كغ/د',1,'تقدير Garmin لأقصى استهلاك للأكسجين VO₂ Max.',one('g','vo2'))
  card('endurance','درجة التحمل','نقطة',0,'درجة التحمل اليومية التي يقدّرها Garmin.',one('g','endurance'))
  card('acute','الحمل الحاد','نقطة',0,'الحمل التدريبي قصير المدى الذي يحسبه Garmin.',one('g','load_acute'))
  card('chronic','الحمل المزمن','نقطة',0,'الحمل التدريبي طويل المدى الذي يحسبه Garmin.',one('g','load_chronic'))
  card('distance','مسافة حصة الجري','كم',2,'المسافة الكلية '+picked,{
    g:t=>run(t)?.km,w:t=>{const a=run(t);return a?.merge?.merged?a.merge.matched?.find(e=>e.source==='WHOOP')?.km:null}
  })
  card('duration','مدة حصة الجري',dur,0,'المدة الكلية '+picked,directRun('dur_s'))
  card('pace','متوسط الوتيرة','pace',0,'الدقائق لكل كيلومتر من الوقت الكلي والمسافة '+picked,{c:t=>{const v=speed(run(t));return v>0?60/v:null}})
  card('speed','متوسط سرعة الحصة','كم/س',2,'المسافة مقسومة على الوقت الكلي '+picked,{c:t=>speed(run(t))})
  card('cadence','تردد الخطوات','خطوة/د',1,'متوسط عدد الخطوات في الدقيقة '+picked,directRun('cad'))
  card('stride','طول الخطوة','م',2,'متوسط طول الخطوة '+picked,directRun('stride_m'))
  card('contact','زمن ملامسة الأرض',ms,1,'متوسط مدة تماس القدم مع الأرض '+picked,directRun('gct_ms'))
  card('vertical','التذبذب العمودي','سم',1,'متوسط الحركة الرأسية '+picked,directRun('vo_cm'))
  card('aerobic','الأثر الهوائي','من 5',1,'تقدير Garmin للأثر الهوائي '+picked,directRun('aero_te'))
  card('anaerobic','الأثر اللاهوائي','من 5',1,'تقدير Garmin للأثر اللاهوائي '+picked,directRun('anaero_te'))
  card('load','حمل حصة الجري','نقطة',1,'الحمل التدريبي '+picked,directRun('load'))
  card('runSpeed','سرعة مقاطع الجري','كم/س',2,'متوسط السرعة خلال الجري فقط. '+estimated,split('run_kmh'))
  card('runDistance','مسافة الجري الفعلي','م',0,'مجموع مسافات مقاطع الجري. '+estimated,split('run_m'))
  card('runTime','وقت الجري الفعلي',dur,0,'مجموع مدد مقاطع الجري. '+estimated,split('run_s'))
  card('longestRun','أطول جري متواصل','م',0,'أطول مسافة متواصلة قدّرها تحليل مقاطع الجري لجميع حصص الجري من Garmin في هذا اليوم.',{c:longest})
  card('longestTime','أطول مدة جري',dur,0,'أطول مدة متواصلة قدّرها تحليل مقاطع الجري لجميع حصص الجري من Garmin في هذا اليوم.',{c:t=>{
    const vals=(daily.get(t)||[]).filter(e=>running(e.gar)).map(e=>e.gar.an?.longest_bout_s).filter(finite)
    return vals.length?Math.max(...vals):null
  }})
  group=4
  const eventsNote='تُحسب تمارين الجهازين مرة واحدة بعد دمج التسجيلات المتطابقة، دون الإدخالات اليدوية.'
  card('steps','الخطوات','خطوة',0,'الخطوات المسجّلة على كل جهاز. قد تختلف فترة حساب اليوم من جهاز لآخر.',both('steps'))
  card('kcal','السعرات اليومية','سعرة',0,'إجمالي السعرات المسجّل لكل جهاز. قد تغطي دورة WHOOP فترة مختلفة عن يوم Garmin.',both('kcal'))
  card('activeKcal','سعرات النشاط','سعرة',0,'السعرات الناتجة عن النشاط حسب Garmin.',one('g','active_kcal'))
  card('intensity','دقائق الشدة','دقيقة',0,'رصيد دقائق الشدة المسجّل لدى Garmin.',one('g','intensity'))
  card('sessions','عدد التمارين','تمرين',0,eventsNote,{c:t=>days[t]||daily.has(t)?daily.get(t)?.length||0:null})
  card('active','النشاط في 7 أيام',dur,0,'مجموع مدد التمارين لسبعة أيام تنتهي في التاريخ المختار. '+eventsNote,{c:t=>{
    const span=weekly.get(t)
    return span?.every(iso=>finite(minutes.get(iso)))?span.reduce((s,k)=>s+minutes.get(k),0):null
  }})
  card('dailyDuration','مدة تمارين اليوم',dur,0,eventsNote,{c:t=>minutes.get(t)})
  card('workKcal','سعرات التمرين','سعرة',0,'السعرات المحسوبة '+same,workout('kcal','kcal'))
  group=5
  for (const [id,title,key] of [['weight','الوزن','weight'],['muscle','كتلة العضلات','muscle'],['bone','كتلة العظام','bone'],['ffm','الكتلة الخالية من الدهون','ffm'],['fatKg','كتلة الدهون','fat_kg'],['waterKg','كتلة الماء','water']])
    card(id,title,'كغ',1,title+' '+bNote,scale(key))
  card('fat','نسبة الدهون','%',1,'نسبة الدهون من وزن الجسم '+bNote,scale('fat_pct'))
  card('water','نسبة ماء الجسم','%',1,'نسبة الماء من وزن الجسم '+bNote,extra('Water Percent'))
  card('musclePct','نسبة العضلات','%',1,'نسبة العضلات من وزن الجسم '+bNote,extra('Musclemass Percent'))
  card('visceral','الدهون الحشوية','مؤشر',0,'مؤشر الدهون الحشوية على مقياس Withings '+bNote,scale('visceral'))
  group=6
  card('spo2','أكسجين الدم','%',1,'تشبّع الأكسجين SpO₂ حسب كل جهاز. قد تختلف فترات القياس.',both('spo2'))
  card('resp','معدل التنفس','نفَس/د',1,'عدد الأنفاس في الدقيقة حسب كل جهاز. قد تختلف فترات القياس.',both('resp'))
  card('skin','حرارة الجلد','°C',2,'حرارة الجلد التي سجّلها WHOOP أثناء النوم.',one('w','skin'))
  card('spo27','الأكسجين الأسبوعي','%',1,Avg7,average('spo2'))
  card('resp7','التنفس الأسبوعي','نفَس/د',1,Avg7,average('resp'))
  group=7
  const compare='المقارنة بين أطول حصة جري في هذا اليوم وآخر حصة من يوم سابق خلال 90 يوماً. يُشترط GPS ونفس بيئة الجري ومسافة ضمن 15٪، وتُحسب الحصة كاملة بمشيها.'
  card('speedChange','تغيّر سرعة الجري','%',1,'النسبة المئوية لتغيّر السرعة بالنسبة للحصة السابقة. '+compare,{c:t=>{
    const v=speed(prior(t));return v>0?100*(speed(run(t))/v-1):null
  }})
  card('hrChange','تغيّر نبض الجري',hr,0,'متوسط النبض الحالي ناقص السابق. '+compare,{c:t=>{
    const a=run(t)?.avg_hr,b=prior(t)?.avg_hr
    return finite(a)&&finite(b)?a-b:null
  }})
  const goal=d.test3200?.distance_m
  card('goalProgress','نسبة مسافة الهدف','%',1,'أطول جري متواصل في هذا اليوم مقسوماً على مسافة هدف الاختبار'+(goal>0?' ('+goal+' م)':'')+'. تقيس المسافة وحدها، دون شرط الزمن.',{c:t=>goal>0&&finite(longest(t))?100*longest(t)/goal:null})
  // ---- 2026-12-17: «الميزان» (Withings Body Scan) extra metrics. Recorded values only; missing stays null. ECG/AFib excluded. ----
  const scaleIds = new Set(['weight','muscle','bone','ffm','fatKg','waterKg','fat','water','musclePct','visceral'])
  for (const m of list) if (scaleIds.has(m.id)) m.scale = true
  const nerveNum = x => {
    if (finite(x)) return x
    if (typeof x === 'string') { const q = x.match(/-?\d+(?:\.\d+)?/); return q ? Number(q[0]) : null }
    return null
  }
  const ws = d.withings_scale || null
  const vitWeeks = (ws?.vitality?.weekly || []).filter(w => w && /^\d{4}-\d\d-\d\d$/.test(w.week_start || '') && /^\d{4}-\d\d-\d\d$/.test(w.week_end || ''))
  const vitWeek = t => vitWeeks.find(w => w.week_start <= t && t <= w.week_end)
  const vitDays = new Map((ws?.vitality?.daily || []).filter(x => x && x.date).map(x => [x.date, x]))
  const vitWeekText = t => { const w = vitWeek(t); return w ? w.week_start.slice(5).split('-').reverse().join('/') + ' – ' + w.week_end.slice(5).split('-').reverse().join('/') : null }
  function scaleCard(id,title,unit,digits,note,reader,extraProps) {
    card(id,title,unit,digits,note,{b:reader})
    const m = list[list.length-1]
    m.scale = true
    if (extraProps) Object.assign(m, extraProps)
  }
  const scaleNote = 'بحسب آخر قياس للميزان في اليوم المختار، مع استبعاد القراءات التي صنّفها السجل شاذّة.'
  scaleCard('bonePct','نسبة العظام','%',1,'نسبة كتلة العظام من وزن الجسم كما يقدّرها ميزان Withings. '+scaleNote,t=>weights.get(t)?.bone_pct)
  scaleCard('ffmPct','نسبة الكتلة الخالية من الدهون','%',1,'نسبة الكتلة الخالية من الدهون من وزن الجسم كما يقدّرها ميزان Withings. '+scaleNote,t=>weights.get(t)?.ffm_pct)
  scaleCard('nerveFeet','صحة أعصاب القدم','/100',0,'درجة استجابة أعصاب القدم (Nerve Response Score) من ميزان Withings Body Scan. '+scaleNote,t=>nerveNum(weights.get(t)?.nerve_feet))
  const weekNote = 'متوسط درجة الحيوية الأسبوعي من Withings (الأسبوع من الإثنين إلى الأحد). يظهر المتوسط الأسبوعي المسجّل للأسبوع الذي يقع فيه اليوم المختار.'
  const wkProp = {weekLabel: vitWeekText}
  scaleCard('vitality','درجة الحيوية','/100',0,weekNote+' الدرجة من 100.',t=>vitWeek(t)?.vitality_score,wkProp)
  scaleCard('vitalityRecovery','تعافي الحيوية','/100',0,weekNote+' مكوّن التعافي من 100.',t=>vitWeek(t)?.vitality_recovery,wkProp)
  scaleCard('vitalityEffort','جهد الحيوية','نقطة',0,weekNote+' مكوّن الجهد بالنقاط.',t=>vitWeek(t)?.vitality_effort,wkProp)
  scaleCard('vitalityDay','درجة الحيوية اليومية','/100',0,'درجة الحيوية اليومية من Withings لليوم المختار فقط، دون ترحيل من يوم آخر.',t=>vitDays.get(t)?.vitality_score)
  const ageVal = (blk,key,t) => {
    if (!blk) return null
    const dd = blk.date || blk.week_start
    return dd && dd <= t ? nerveNum(blk[key]) : null
  }
  scaleCard('vascularAge','عمر الأوعية / PWV','سنة',0,'عمر الأوعية الدموية من ميزان Withings Body Scan. إذا لم يسجّل الميزان أي قراءة تظهر «البيانات غير متوفرة».',t=>ageVal(ws?.vascular_age,'vascular_age',t))
  scaleCard('heartAge','عمر القلب','سنة',0,'عمر القلب من ميزان Withings Body Scan. إذا لم يسجّل الميزان أي قراءة تظهر «البيانات غير متوفرة».',t=>ageVal(ws?.heart_age,'heart_age',t))
  return Object.freeze(list)
}
