/* The planner changes only the displayed splits. It never updates the test target. */
window.renderGoalOverview = function ({root,d,v,c,ic,esc,fmt5,fullDate,clock,today}) {
  const test = v.test3200 || {}, actual = test.longest_continuous || {}
  const valid = n => Number.isFinite(n) && n > 0
  const number = n => '<bdi dir="ltr">' + fmt5(n) + '</bdi>'
  const stamp = s => valid(s) ? clock(Math.round(s)) : '—'
  const time = s => '<bdi dir="ltr">' + stamp(s) + '</bdi>'
  const dateText = x => x && Number.isFinite(Date.parse(x)) ? esc(fullDate(x)) : '—'
  const distance = c?.distance_m, limit = c?.target_s
  const link = '<a class="ng-link" href="#sec-test">تفاصيل الاختبار</a>'
  if (!valid(distance) || !valid(limit)) {
    root.innerHTML = '<div class="ng-card">ما وصلنا هدف الاختبار بعد. ' + link + '</div>'
    return
  }
  const ratio = valid(actual.m) ? actual.m / distance : null
  const diff = Math.round((Date.parse(c.date) - Date.parse(today)) / 86400000)
  const countdown = !Number.isFinite(diff) ? '' : diff < 0 ? 'موعد سابق' : diff === 0 ? 'موعدك اليوم'
    : diff === 1 ? 'موعدك باچر' : diff === 2 ? 'باقي يومين' : 'باقي ' + diff + (diff <= 10 ? ' أيام' : ' يوم')
  const stage = test.staged || {}
  const choices = [...new Set([limit,stage.min_s,stage.max_s].filter(valid))]
  const upcoming = (v.plan?.days || []).filter(a => a.date >= today && (!c.date || a.date <= c.date))
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0,3)
  const trials = [...(test.trials || [])].sort((a,b) => String(b.date).localeCompare(String(a.date)))
  const stat = (name,val) => '<div><span>' + name + '</span><strong>' + val + '</strong></div>'
  const rates = secs => stat('دقيقة / كم', time(secs * 1000 / distance)) +
    stat('كل 400 م',time(secs * 400 / distance)) + stat('كم / ساعة',number(distance * 3.6 / secs))

  // Two 84.39 m straights and two semicircles. Use a normalized perimeter for the distance comparison.
  const path = r => 'M42.195 ' + r + 'h-84.39a' + r + ' ' + r + ' 0 0 1 0 ' + (-2*r) +
    'h84.39a' + r + ' ' + r + ' 0 0 1 0 ' + (2*r) + 'Z'
  const lanes = Array.from({length:9},(_,i) => '<path d="' + path(36.5+i*1.22) +
    '" stroke="#86b0bf" opacity="' + (i===8 || i===0 ? .85 : .45) + '" stroke-width=".22"/>').join('')
  const marks = Array.from({length:8},(_,i) =>
    '<path stroke="#dceef0" stroke-width=".29" d="M'+(42.195 - 2.6*i)+' '+(36.5+i*1.22)+'v1.22"/>').join('')
  const track = `<figure class="ng-track">
    <div class="ng-art">
      <svg viewBox="-100 -54 200 108" aria-hidden="true" fill="none">
        <defs>
          <linearGradient id="ngLanes" x1="0" y1="0" x2="1" y2=".75"><stop stop-color="#335a70"/><stop offset=".55" stop-color="#24435a"/><stop offset="1" stop-color="#193444"/></linearGradient>
          <linearGradient id="ngGrass" x1=".1" y1=".2" x2=".9" y2="1"><stop stop-color="#17373d"/><stop offset="1" stop-color="#101f29"/></linearGradient>
          <pattern id="ngTurf" width="14" height="9" patternUnits="userSpaceOnUse"><rect width="7" height="9" fill="#83e6df" opacity=".033"/></pattern>
        </defs>
        <g transform="rotate(-7)">
          <path d="${path(46.26)}" fill="url(#ngLanes)" stroke="#253e4b" stroke-width="1.5"/>
          <path d="${path(36.5)}" fill="url(#ngGrass)"/>
          <path d="${path(36.5)}" fill="url(#ngTurf)"/>
          <g opacity=".24" stroke="#7cb4bc" stroke-width=".27">
            <rect x="-50" y="-30" width="100" height="60" rx=".5"/>
            <path d="M-50 -19h16v38h-16m0-10h6V-9h-6M50 -19H34v38h16m0-10h-6V-9h6M-34 -8q7 8 0 16M34 -8q-7 8 0 16"/>
          </g>
          ${lanes}${marks}
          <path id="lane10" d="${path(42)}"/>
          <g id="runner10" visibility="hidden"><circle r="6" fill="#78faff" opacity=".25"/><circle r="3" fill="#90ffff" stroke="#102938" stroke-width="1"/></g>
          <path d="M42.195 36.5v9.76M-42.195 -36.5v-9.76M-42.195 37.7v8.56M42.195 -37.7v-8.56" stroke="#dceef0" stroke-width=".45"/>
          <path d="${path(38.85)}" stroke="#a6ddff" stroke-opacity=".38" stroke-width="3.25" stroke-dasharray=".24 20"/>
          ${ratio == null ? '' : `<path d="${path(36.8)}" pathLength="100" stroke="#c2f969" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${Math.min(100, ratio * 100)} 100"/>
            <circle cx="42.195" cy="36.8" r="2.05" stroke="#c2f969" stroke-width=".8" fill="#0e1824"/>`}
        </g>
      </svg>
      <div>${ratio == null ? '<strong>' + number(distance/400) + '</strong>لفة' :
        '<strong><bdi dir="ltr">' + Math.round(ratio*100) + '%</bdi></strong><span>من مسافة الاختبار</span>'}</div>
    </div>
    <figcaption>${ratio == null ? 'مضمار 400 متر' : 'أطول جري متواصل <b>' + number(actual.m) + ' م</b> · ' + dateText(actual.date)}</figcaption>
  </figure>`

  function trialRow(a) {
    const act = a.activity_id && d.acts?.find(x => String(x.id) === String(a.activity_id))
    const kind = act?.type === 'walking' ? 'مشي' : a.continuous === true ? 'متواصل' : a.continuous === false ? 'غير متواصل' : 'تجربة'
    const splits = (a.splits_400 || []).filter(x => valid(x.s) && valid(x.m))
    return `<details class="ng-trial">
      <summary><span>${number(a.distance_m)} م · ${kind}<small>${dateText(a.date)} · ${esc(a.src || 'التجارب')}</small></span>
        <strong>${time(a.time_s)}</strong><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 6l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </summary>
      ${splits.length ? '<p>زمن كل لفة مسجلة</p><div class="ng-splits">' + splits.map(x => stat(number(x.m)+' م',time(x.s))).join('') + '</div>' : '<p>أزمنة اللفات غير متوفرة.</p>'}
    </details>`
  }
  function scheduleRow(a) {
    const name = {trial:'تجربة',test:'الاختبار',walk:'مشي',run:'جري',rest:'راحة',walk_or_rest:'مشي أو راحة'}[a.kind]
    const length = valid(a.distance_m) ? ' · ' + number(a.distance_m) + ' م' : ''
    const dateLabel = a.date === today ? 'اليوم' : esc(a.dow || '')
    return `<div class="ng-day" ${a.date === today ? 'aria-current="date"' : ''}>
      <span>${ic(a.kind === 'rest' ? 'moon' : a.kind === 'test' ? 'target' : a.kind?.startsWith('walk') ? 'walk' : 'run')}</span>
      <div><b>${name ? name + length : esc(a.title)}</b><small>${dateLabel} · ${dateText(a.date)}</small></div>
      ${a.format && a.kind === 'trial' ? '<small>' + esc(a.format) + '</small>' : ''}
    </div>`
  }
  const min = Math.min(600, ...choices), max = Math.max(3600, ...choices)
  const points = Array.from({length:Math.ceil(distance/400)},(_,i) => Math.min(distance,400*(i+1)))
  root.innerHTML = `<div class="ng-shell">
    <article class="ng-card ng-top">
      <div class="ng-goal">
        <div class="ng-date">${ic('cal')} ${esc(c.date_label || c.date || 'موعد غير محدد')}${countdown ? '<span>' + countdown + '</span>' : ''}</div>
        <h2>الهدف الرسمي · ${number(distance)} متر</h2>
        <div class="ng-target">${time(limit)} <span>دقيقة أو أقل</span></div>
        <div class="ng-rates">${rates(limit)}</div>
      </div>
      ${track}
    </article>

    <article class="ng-card ng-calc">
      <div class="ng-head"><h2>حاسبة اللفات</h2><span>${number(distance/400)} لفات × 400 م</span></div>
      <p>${stage.text ? 'هدف الخطة المرحلي هو ' + esc(stage.text) + '.' : 'اختر الزمن لحساب الوتيرة وزمن كل لفة.'}</p>
      <div class="ng-presets">${choices.map((s,i) =>
        '<button type="button" data-ng-time="' + s + '">' + (i ? 'الخطة ' : 'الرسمي ') + time(s) + '</button>').join('')}
      </div>
      <div class="ng-control" dir="ltr">
        <button type="button" data-ng-step="-15" aria-label="إنقاص 15 ثانية"><svg viewBox="0 0 24 24" width="22" height="22" fill="none"><path d="M4 12h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <output for="ng-slider" aria-label="الزمن المختار بالدقائق والثواني"></output>
        <button type="button" data-ng-step="15" aria-label="إضافة 15 ثانية">${ic('plus')}</button>
      </div>
      <input type="range" id="ng-slider" dir="ltr" aria-label="الزمن الكلي" min="${min}" max="${max}" step="1" value="${limit}">
      <div class="ng-rates" data-ng-rates></div>
      <h3>الوقت من البداية عند كل لفة</h3>
      <div class="ng-splits" data-ng-times></div>
      <p class="ng-hint">الأزمنة محسوبة على وتيرة ثابتة ومقرّبة لأقرب ثانية. الحاسبة ما تغيّر خطتك.</p>
    </article>

    <div class="ng-side">
      <article class="ng-card">
        <div class="ng-head"><h2>تجاربك المسجّلة</h2>${link}</div>
        ${trials.length ? trials.slice(0,3).map(trialRow).join('') : '<p>ما تسجّلت أي تجربة للحين.</p>'}
        ${test.insufficient && !test.prediction ? '<p class="ng-hint">' + esc(test.insufficient) + '</p>' : ''}
      </article>
      <article class="ng-card">
        <div class="ng-head"><h2>جدولك</h2><a class="ng-link" href="#sec-plan">الخطة كاملة</a></div>
        ${upcoming.length ? upcoming.map(scheduleRow).join('') : '<p>ما في حصص قادمة ضمن الخطة المحفوظة.</p>'}
      </article>
    </div>
  </div>`
  const slider = root.querySelector('#ng-slider')
  const presets = root.querySelectorAll('[data-ng-time]')
  const steps = root.querySelectorAll('[data-ng-step]')
  const lane=root.querySelector('#lane10'),runner=root.querySelector('#runner10')
  const stadium=window.NabdDepth?.stadium(root.querySelector('.ng-art'),ratio)
  let len
  const resetTrack=nabdPlayer(root.querySelector('.ng-art'),'محاكاة اللفات',()=>Math.ceil(distance/400),
    i=>{
      runner.setAttribute('visibility','visible')
      root.querySelectorAll('[data-ng-times]>div').forEach((cell,j)=>cell.classList.toggle('lap10',i===j))
    },()=>1000*Number(slider.value)*400/distance/80,
    (i,t)=>{
      const meters=Math.min(distance,400*(i+t))
      stadium?.lap((meters%400)/400,i+1)
      len ||= lane.getTotalLength()
      const pt=lane.getPointAtLength(len*(meters%400)/400)
      runner.setAttribute('transform','translate('+pt.x+' '+pt.y+')')
      return 'لفة '+(i+1)+' · '+Math.floor(meters)+' م · '+(meters?stamp(Number(slider.value)*meters/distance):'0:00')+' · تسريع ×٨٠'
    })
  function update(seconds) {
    resetTrack()
    stadium?.reset()
    runner.setAttribute('visibility','hidden')
    const total = Math.min(max,Math.max(min,seconds))
    slider.value = total
    slider.setAttribute('aria-valuetext', Math.floor(total/60) + ' دقيقة و' + (total%60) + ' ثانية')
    slider.style.setProperty('--ng-fill', (100 * (total-min) / (max-min)) + '%')
    root.querySelector('output').textContent = stamp(total)
    root.querySelector('[data-ng-rates]').innerHTML = rates(total)
    root.querySelector('[data-ng-times]').innerHTML = points.map(m => stat(number(m) + ' م',time(total*m/distance))).join('')
    presets.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.ngTime)===total)))
    steps.forEach(b => { b.disabled = Number(b.dataset.ngStep) > 0 ? total >= max : total <= min })
  }
  presets.forEach(b => { b.onclick = () => update(Number(b.dataset.ngTime)) })
  steps.forEach(b => { b.onclick = () => update(Number(slider.value) + Number(b.dataset.ngStep)) })
  slider.oninput = () => update(Number(slider.value))
  update(limit)
}
