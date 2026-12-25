/* Workout history. Keep dates on the source's Dubai calendar, even when travelling. */
window.renderWorkoutLog = function ({
  root, activities, d, ic, esc, fmt5, clock, rate, pct, te, stress, kind, fullDate
}) {
  const q = selector => root.querySelector(selector)
  const num = Number.isFinite
  const svg = path => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
  const arrows = svg('M4 7h16l-4-4M20 17H4l4 4')
  const sliders = svg('M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0')
  const left = svg('m15 6-6 6 6 6')
  const day = (iso, offset=0) => new Date(Date.parse(iso)+offset*86400000).toISOString().slice(0,10)
  const localDate = (iso,opts) => new Date(iso+'T12:00:00Z').toLocaleDateString('ar-AE-u-nu-latn',{...opts,timeZone:'Asia/Dubai'})
  const between = (from,to) => from===to?fullDate(to):
    (from.slice(0,7)===to.slice(0,7)?Number(from.slice(-2)):fullDate(from))+' – '+fullDate(to)
  const pad = n => String(n).padStart(2,'0')
  const time = n => num(n)?(n<3600?clock(Math.round(n)):Math.floor(n/3600)+':'+pad(Math.floor(n%3600/60))+':'+pad(Math.floor(n%60))):'—'
  const total = (items,key) => items.some(x=>num(x[key]))?items.reduce((v,x)=>v+(num(x[key])?x[key]:0),0):null
  const km = n => num(n)?n.toFixed(2):'—'
  const activityText = a => a.type==='running'||a.type==='walking'?kind(a):esc(a.sport||a.type||'نشاط')
  const getType = a => a.type==='running'?'run':a.type==='walking'?'walk':'activity'
  const sportName = {run:'الجري',walk:'المشي',activity:'أخرى'}
  const sports = ['run','walk',...(activities.some(a=>getType(a)==='activity')?['activity']:[])]
  const allTypes = [['','الكل'],...sports.map(k=>[k,sportName[k]])]
  const pageSize = 10
  let span = 7, sport = '', range = null, limit = pageSize, buckets = []
  const inRange = (a,b) => a.date>=b.from&&a.date<=b.to
  const matchesSport = a => !sport||getType(a)===sport
  root.classList.add('wl')
  root.innerHTML=`
    <div class="wl-overview">
      <div class="wl-flex wl-top">
        <h2>نشاطك<span class="wl-date"></span></h2>
        <div class="wl-switch" role="group" aria-label="مدة ملخص النشاط">
          ${[7,30,90].map(n=>`<button data-wl-span="${n}">${n} ${n===7?'أيام':'يوم'}</button>`).join('')}
        </div>
      </div>
      <div class="wl-summary">
        <div class="wl-numbers" aria-live="polite"></div>
        <div class="wl-chart"></div>
      </div>
    </div>
    <div class="wl-log">
      <div class="wl-flex wl-head">
        <h2><span class="wl-scope">كل التمارين</span> <span class="wl-count" aria-live="polite"></span></h2>
        <button class="wl-compare" aria-haspopup="dialog" ${activities.length<2?'disabled':''}>${arrows}قارن تمرينين</button>
      </div>
      <div class="wl-flex wl-tools">
        <div class="wl-sports" role="group" aria-label="نوع النشاط">
          ${allTypes.map(([k,l])=>`<button data-wl-sport="${k}">${k&&k!=='activity'?ic(k):''}${l}</button>`).join('')}
        </div>
        <button class="wl-open" aria-controls="wl-filters" aria-expanded="false">${sliders}تصفية</button>
      </div>
      <div id="wl-filters" hidden>
        <label>النتيجة<select id="filter6">
          <option value="">كل النتائج</option><option value="up">سرعة أعلى</option><option value="down">سرعة أقل</option>
          <option value="dev">تطوير هوائي</option><option value="keep">محافظة</option><option value="stress">إجهاد مرتفع</option>
          <option value="missing">بلا مقارنة</option><option value="whoop">WHOOP فقط</option>
        </select></label>
        <label>الترتيب<select id="order6">
          <option value="new">الأحدث</option><option value="old">الأقدم</option><option value="change">الأعلى تحسّناً في السرعة</option>
          <option value="dist">الأبعد</option><option value="fast">الأسرع</option>
        </select></label>
        <label>تاريخ التمرين<input type="date" id="date6" max="${esc(d.today)}"></label>
        <button class="wl-reset">مسح الفلاتر</button>
      </div>
      <div class="wl-active"></div>
      <div class="wl-entries"></div>
      <button class="wl-more"></button>
      <button class="wl-help" data-help>${ic('info')}كيف ينحسب تغيّر السرعة؟</button>
    </div>
    <dialog class="wl-dialog" aria-labelledby="wl-cmp-title">
      <div class="wl-flex"><h2 id="wl-cmp-title">مقارنة تمرينين</h2><button class="wl-close" aria-label="إغلاق">${ic('close')}</button></div>
      <div class="wl-selectors"></div>
      <div class="wl-results" aria-live="polite"></div>
    </dialog>`

  const chart10=q('.wl-chart')
  const active10=()=>Array.from(chart10.querySelectorAll('[data-wl-col]:enabled'))
  const replay10=nabdPlayer(chart10,'استعراض التمارين',()=>active10().length,i=>{
    chart10.querySelector('.now10')?.classList.remove('now10')
    const col=active10()[i]
    col.classList.add('now10')
    return col.title
  },2100)
  function renderChart() {
    const step = span===7?1:span===30?3:7
    const from = day(d.today,1-span)
    const items = activities.filter(a=>matchesSport(a)&&inRange(a,{from,to:d.today}))
    const seconds = total(items,'dur_s')
    const minutes = Math.round(seconds/60)
    const missing = items.filter(x=>!num(x.km)).length
    q('.wl-date').textContent = between(from,d.today)
    for(const b of root.querySelectorAll('[data-wl-span]')) b.setAttribute('aria-pressed',+b.dataset.wlSpan===span)
    for(const b of root.querySelectorAll('[data-wl-sport]')) b.setAttribute('aria-pressed',b.dataset.wlSport===sport)
    q('.wl-numbers').innerHTML=`
      <div class="wl-distance"><span>${sport?'مسافة '+sportName[sport]:'مجموع المسافات'}</span><strong><bdi>${km(total(items,'km'))}</bdi> كم</strong></div>
      <div><span>المدة</span><strong>${!num(seconds)?'—':minutes>=60?`<bdi>${Math.floor(minutes/60)}</bdi> س <bdi>${minutes%60}</bdi> د`:minutes?'<bdi>'+minutes+'</bdi> د':'<bdi>'+seconds+'</bdi> ث'}</strong></div>
      <div><span>التمارين</span><strong><bdi>${items.length}</bdi></strong></div>
      ${missing?`<div class="wl-partial">المسافة متوفّرة لـ ${items.length-missing} من ${items.length} تمارين</div>`:''}`
    buckets = []
    for(let end=span-1;end>=0;end-=step) {
      const b={from:day(from,Math.max(0,end-step+1)),to:day(from,end)}
      b.items=items.filter(a=>inRange(a,b))
      b.km=total(b.items,'km')
      buckets.unshift(b)
    }
    const max = Math.max(.01,...buckets.map(b=>b.km||0))
    q('.wl-chart').innerHTML=`
      <div class="wl-bars wl-span-${span}" dir="ltr" role="group" aria-label="اضغط على أي عمود لعرض تمارينه، المسافات بالكيلومتر">
        ${buckets.map((b,i)=>{
          const label = span===7?localDate(b.to,{weekday:'long'}):+b.from.slice(8)+'/'+ +b.from.slice(5,7)
          const detail = between(b.from,b.to)+'، عدد التمارين '+b.items.length+(num(b.km)?'، '+fmt5(b.km)+' كم':b.items.length?'، بلا مسافة':'')
          const parts = sports.map(k=>{
            const value=total(b.items.filter(a=>getType(a)===k),'km')
            return value>0?`<i class="wl-${k}" style="flex:${value*100/b.km}"></i>`:''
          }).join('')
          return `<button data-wl-col="${i}" title="${detail}" aria-label="${detail}" aria-pressed="${range?.from===b.from&&range?.to===b.to}" ${!b.items.length?'disabled':''}>
            <span class="wl-tower"><span class="wl-stack" style="height:${(b.km||0)/max*100}%">
              <b>${b.items.length?num(b.km)?fmt5(b.km):'—':''}</b>${parts}
            </span></span><span class="wl-x">${label}</span>
          </button>`
        }).join('')}
      </div>
      <div class="wl-axis">
        <span>${step===1?'يوميّاً':step===3?'كل ٣ أيام':'أسبوعيّاً'} · كم</span>
        ${sports.filter(k=>!sport||sport===k).map(k=>`<span><i class="wl-${k}"></i>${sportName[k]}</span>`).join('')}
      </div>`
    replay10()
  }

  const resultFilters = {
    up:a=>a.change>0, down:a=>a.change<0, dev:a=>te(a)>=3&&te(a)<5,
    keep:a=>te(a)>=2&&te(a)<3, stress, missing:a=>!a.base, whoop:a=>a.src==='WHOOP'
  }
  const by = f => (a,b) => (f(b)??-Infinity)-(f(a)??-Infinity)
  const orders = {new:(a,b)=>a.idx-b.idx,old:(a,b)=>b.idx-a.idx,change:by(a=>a.change),dist:by(a=>a.km),fast:by(rate)}
  function row(a) {
    const type=getType(a), delta=a.base&&num(a.change)?a.change:null
    const label = activityText(a)+'، '+fullDate(a.date)+'، '+esc(t12(a.time))
    const effect = te(a)===null?'—':te(a)>=5?'حمل مفرط':te(a)>=3?'تطوير محتمل':te(a)>=2?'محافظة':'أثر محدود'
    return `<button class="wl-row" data-review="${a.idx}" aria-label="تحليل تمرين ${label}، ${num(a.km)?fmt5(a.km)+' كم':'دون مسافة'}، المدة ${time(a.dur_s)}">
      <span class="wl-record">
        <span class="wl-symbol wl-${type}">${ic(type==='activity'?'bolt':type)}</span>
        <span><strong>${activityText(a)} <span>· ${fullDate(a.date)}</span></strong><span class="wl-muted"><bdi>${esc(t12(a.time))}</bdi> · <bdi>${esc(a.src)}</bdi></span></span>
      </span>
      <span class="wl-km"><strong><bdi>${km(a.km)}</bdi> <span>كم</span></strong><span class="wl-muted">${a.gps?'GPS':num(a.km)?'تقديرية':'دون مسافة'}</span></span>
      <span class="wl-duration"><strong><bdi>${time(a.dur_s)}</bdi></strong><span class="wl-muted">المدة</span></span>
      <span class="wl-pulse"><strong>${ic('heart')}<bdi>${fmt5(a.avg_hr)}</bdi></strong><span class="wl-muted">متوسط النبض</span></span>
      <span class="wl-effect"><strong class="${stress(a)?'wl-hot':''}">${stress(a)?'إجهاد مرتفع':effect}</strong><span class="wl-muted">الأثر الهوائي <bdi>${fmt5(te(a))}</bdi></span></span>
      <span class="wl-delta"><strong class="${delta>0?'wl-up':delta<0?'wl-hot':''}"><bdi>${pct(delta)}</bdi></strong><span class="wl-muted">${num(delta)?'السرعة':'بلا مقارنة'}</span></span>
      <span class="wl-arrow">${left}</span>
    </button>`
  }
  function renderLog() {
    const filter=q('#filter6'), order=q('#order6'), iso=q('#date6').value
    const data=activities.filter(a=>matchesSport(a)&&(!iso||a.date===iso)&&(!range||inRange(a,range))&&
      (!filter.value||resultFilters[filter.value](a))).sort(orders[order.value])
    q('.wl-count').textContent=data.length.toLocaleString('en-US')
    q('.wl-scope').textContent=range||iso||filter.value||sport?'التمارين':'كل التمارين'
    const labels=[range&&between(range.from,range.to),iso&&fullDate(iso),filter.value&&filter.selectedOptions[0].textContent,
      order.value!=='new'&&order.selectedOptions[0].textContent].filter(Boolean)
    q('.wl-active').innerHTML=labels.length?`<button class="wl-reset" aria-label="مسح الفلاتر">${labels.map(esc).join(' · ')}${ic('close')}</button>`:''
    let prev='', html=''
    for(const a of data.slice(0,limit)) {
      const month=a.date.slice(0,7)
      if(prev!==month&&['new','old'].includes(order.value)) html+='<h3>'+localDate(a.date,{month:'long',year:'numeric'})+'</h3>'
      prev=month
      html+=row(a)
    }
    q('.wl-entries').innerHTML=html||'<div class="wl-empty">ما فيه تمارين بهالمواصفات.<button class="wl-reset">عرض كل التمارين</button></div>'
    q('.wl-more').hidden=data.length<=limit
    q('.wl-more').textContent='عرض المزيد · المتبقّي '+Math.max(0,data.length-limit)
  }

  const dialog=q('.wl-dialog')
  function openCompare() {
    const selected=activities[+q('.wl-row')?.dataset.review]||activities[0]
    const second = selected.base||activities.find(a=>a.idx!==selected.idx&&a.type===selected.type)||activities.find(a=>a.idx!==selected.idx)
    q('.wl-selectors').innerHTML=[selected,second].map((a,i)=>`
      <label>${i?'التمرين الثاني':'التمرين الأول'}<select id="wl-cmp-${i}">
        ${activities.map(b=>`<option value="${b.idx}" ${b.idx===a.idx?'selected':''}>${activityText(b)} · ${b.date.slice(8)}/${b.date.slice(5,7)}/${b.date.slice(2,4)} · ${esc(b.time)}${num(b.km)?' · '+fmt5(b.km)+' كم':''}</option>`).join('')}
      </select></label>`).join('')
    compare()
    dialog.showModal()
    dialog.scrollTop=0
  }
  function compare() {
    const [a,b]=[0,1].map(i=>activities[+q('#wl-cmp-'+i).value])
    if(a===b){ q('.wl-results').innerHTML='<p>اختَر تمرينين مختلفين للمقارنة.</p>'; return }
    const diff = rate(a)&&rate(b)?100*(rate(a)/rate(b)-1):null
    const metrics=[
      ['المسافة (كم)',x=>km(x.km)],['المدة',x=>time(x.dur_s)],['السرعة (كم/س)',x=>fmt5(rate(x))],
      ['الوتيرة (د/كم)',x=>rate(x)?clock(Math.round(3600/rate(x))):'—'],
      ['متوسط النبض',x=>fmt5(x.avg_hr)],['أعلى نبض',x=>fmt5(x.max_hr)],['الأثر الهوائي',x=>fmt5(te(x))],
      ['أطول جري متواصل (م)',x=>x.type==='running'?fmt5(x.an?.longest_bout_m):'—'],['السعرات',x=>fmt5(x.kcal)],
      ['المصدر',x=>esc(x.src)]
    ].filter(([,f])=>f(a)!=='—'||f(b)!=='—')
    const alike = a.type===b.type&&a.env===b.env&&a.gps===b.gps&&Math.abs(b.km/a.km-1)<=.15
    q('.wl-results').innerHTML=`
      <p>${!num(diff)?'ما توفّرت المسافة والمدة لحساب فرق السرعة.':
        'فرق متوسط سرعة الأول مقارنة بالثاني <bdi>'+pct(diff)+'</bdi>.'+(alike?'':' تختلف المسافة أو نوع التمرين أو طريقة القياس.')} فرق السرعة وحده ما يقيس تغيّر اللياقة.</p>
      <table><thead><tr><th scope="col">المؤشر</th><th scope="col">الأول</th><th scope="col">الثاني</th></tr></thead>
      <tbody>${metrics.map(([name,f])=>`<tr><th scope="row">${name}</th><td><bdi>${f(a)}</bdi></td><td><bdi>${f(b)}</bdi></td></tr>`).join('')}</tbody></table>`
  }
  root.addEventListener('change',e=>{
    if(dialog.contains(e.target)){compare();return}
    if(e.target.id==='date6') {range=null;renderChart()}
    limit=pageSize
    renderLog()
  })
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.matches('.wl-compare'))return openCompare()
    if(b.matches('.wl-close'))return dialog.close()
    if(b.matches('.wl-open')){
      const panel=q('#wl-filters')
      panel.hidden=!panel.hidden
      b.setAttribute('aria-expanded',!panel.hidden)
      return
    }
    if(b.matches('.wl-more')){
      const prev=limit
      limit+=pageSize
      renderLog()
      q('.wl-entries').querySelectorAll('.wl-row')[prev]?.focus({preventScroll:true})
      return
    }
    const {wlSport,wlSpan,wlCol}=b.dataset
    if(wlCol!=null){
      const bucket=buckets[+wlCol]
      range=range===bucket?null:bucket
      q('#date6').value=''
      q('#filter6').value=''
      root.querySelectorAll('[data-wl-col]').forEach(c=>c.setAttribute('aria-pressed',!!range&&c===b))
    }else{
      if(wlSpan!=null)span=+wlSpan
      else if(wlSport!=null)sport=wlSport
      else if(b.matches('.wl-reset')){
        sport=''
        q('#filter6').value=''
        q('#order6').value='new'
        q('#date6').value=''
      }else return
      range=null
      renderChart()
    }
    limit=pageSize
    renderLog()
  })
  renderChart()
  renderLog()
}
