/* Body Scan overview. The source retains all measurements, including flagged ones. */
window.renderBodyOverview = function ({root, d, v, ic, esc, fmt5, fullDate}) {
  const $ = selector => root.querySelector(selector);
  const num = Number.isFinite;
  const fields = [
    ['weight', 'الوزن', 'كغ', '#c2f969'],
    ['muscle', 'كتلة العضلات', 'كغ', '#65d8f5'],
    ['fat_pct', 'نسبة الدهون', '%', '#ff9eab'],
    ['water', 'ماء الجسم', 'كغ', '#8dbeff'],
    ['fat_kg', 'كتلة الدهون', 'كغ', '#ffbc88'],
    ['ffm', 'الكتلة الخالية من الدهون', 'كغ', '#c4a7ff'],
    ['bone', 'كتلة العظام', 'كغ', '#90e1d2'],
    ['visceral', 'مؤشّر الدهون الحشوية', '', '#ffda85']
  ];
  const all = (d.body || []).filter(m => Number.isFinite(Date.parse(m?.date)))
    .slice().sort((a,b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const flagged = new Set((v?.body?.outliers || []).map(o => o.date));
  const rows = all.filter(m => !flagged.has(m.date));
  const available = fields.filter(([key]) => rows.some(m => num(m[key])));
  const date = iso => fullDate(iso) + ' ' + iso.slice(0,4);
  const clock12 = hm => { const q = /^(\d{1,2}):(\d{2})/.exec(String(hm||'')); if (!q) return String(hm||''); const h=+q[1]; return ((h%12)||12)+':'+q[2]+' '+(h<12?'ص':'م'); };
  const reading = (x,unit) => num(x) ? `<bdi dir="ltr">${fmt5(x)}${unit === '%' ? '%' : ''}</bdi>${unit && unit !== '%' ? ' <small>'+unit+'</small>' : ''}` : '—';
  const NA = 'البيانات غير متوفرة';
  const scaleReading = (x,unit) => num(x) ? (unit === '/100' ? `<bdi dir="ltr">${fmt5(x)} ${esc(unit)}</bdi>` : `<bdi dir="ltr">${fmt5(x)}${unit === '%' ? '%' : ''}</bdi>${unit && unit !== '%' ? ' <small>'+esc(unit)+'</small>' : ''}`) : `<span class="bs-na">${NA}</span>`;
  const dm = iso => iso ? esc(iso.slice(8,10)+'/'+iso.slice(5,7)) : '';
  const chevron = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5l-5 5 5 5"/></svg>';
  const links = [
    ['tab-body','سجلّ القياسات','cal'],
    ['v4Body','تسجيل وجبة','plus'],
    ['waterVal','الماء والبروتين','bolt'],
    ['labs','فحوصاتي','lab']
  ];
  // 2026-12-17: «الميزان» panel — extra Withings Body Scan metrics (ECG/AFib excluded by request).
  const ws = d.withings_scale || {};
  const lastRow = rows.at(-1) || {};
  const lastWith = key => { const r = [...rows].reverse().find(m => num(m[key])); return r ? {value:r[key], date:r.date} : {value:null, date:null}; };
  const whenOf = x => x && x.date ? 'قياس '+dm(x.date) : '';
  const boneP = lastWith('bone_pct'), ffmP = lastWith('ffm_pct'), nerve = lastWith('nerve_feet');
  const vw = ws.vitality?.latest_week || null;
  const vd = ws.vitality?.latest_day || null;
  const wkText = vw ? 'متوسط أسبوع '+dm(vw.week_start)+' – '+dm(vw.week_end) : '';
  const va = ws.vascular_age || null, ha = ws.heart_age || null;
  const ageText = a => a ? 'قياس '+dm(a.date || a.week_start) : 'لا توجد قراءة مسجّلة في Withings';
  const scaleItems = [
    ['الوزن', lastRow.weight, 'كغ', lastRow.date ? 'قياس '+dm(lastRow.date)+(lastRow.time ? ' · '+esc(clock12(lastRow.time)) : '') : '', '#c2f969'],
    ['صحة أعصاب القدم', nerve.value, '/100', whenOf(nerve), '#65d8f5'],
    ['نسبة العظام', boneP.value, '%', whenOf(boneP), '#90e1d2'],
    ['نسبة الكتلة الخالية من الدهون', ffmP.value, '%', whenOf(ffmP), '#c4a7ff'],
    ['درجة الحيوية', vw?.score ?? null, '/100', wkText, '#f6cc5b'],
    ['تعافي الحيوية', vw?.recovery ?? null, '/100', wkText, '#55dec1'],
    ['جهد الحيوية', vw?.effort ?? null, 'نقطة', wkText, '#ffbc88'],
    ['درجة الحيوية اليومية', vd?.score ?? null, '/100', vd ? 'قياس '+dm(vd.date) : '', '#8dbeff'],
    ['عمر الأوعية / PWV', va ? (va.vascular_age ?? null) : null, 'سنة', ageText(va), '#ff94b6'],
    ['عمر القلب', ha ? (ha.heart_age ?? null) : null, 'سنة', ageText(ha), '#ff809e']
  ];
  const segPctNote = ws.segment_percent?.available ? '' : 'نِسَب الدهون والعضلات لكل جزء من الجسم (%): البيانات غير متوفرة من Withings.';
  root.classList.add('bscan');
  root.innerHTML = `
    <div class="bs-grid">
      <article class="bs-panel bs-history">
        <div class="bs-row">
          <label class="bs-select">
            <select aria-label="اختر أحد قياسات الجسم">${available.map(([key,label]) => `<option value="${key}">${label}</option>`).join('')}</select>${chevron}
          </label>
          <div class="bs-tabs" role="group" aria-label="الفترة حتى آخر قياس">
            <button type="button" data-bs-days="30">30 يوم</button>
            <button type="button" data-bs-days="90">90 يوم</button>
            <button type="button" data-bs-days="0">الكل</button>
          </div>
        </div>
        <div class="bs-row bs-current">
          <div class="bs-result" aria-live="polite" aria-atomic="true"></div>
          <div class="bs-steppers" dir="ltr">
            <button type="button" data-bs-step="-1" aria-label="القياس السابق">${chevron}</button>
            <button type="button" data-bs-step="1" aria-label="القياس التالي">${chevron}</button>
          </div>
        </div>
        <div class="bs-chart" dir="ltr" role="slider" tabindex="0" aria-valuemin="1"></div>
        <div class="bs-row bs-source"><span></span><bdi dir="ltr">Withings Body Scan</bdi></div>
      </article>
      <article class="bs-panel bs-segments"></article>
    </div>
    <article class="bs-panel bs-overview">
      <div class="bs-row"><h2>آخر قياس للجسم</h2><span>${rows.length ? esc(date(rows.at(-1).date)) : ''}</span></div>
      <dl>${fields.map(([key,label,unit,color]) => `<div style="--bs-tone:${color}"><dt>${label}</dt><dd>${reading(rows.at(-1)?.[key], unit)}</dd></div>`).join('')}</dl>
      <p>الوزن مقاس، وباقي قيم تكوين الجسم تقديرات الميزان عبر <bdi>Withings</bdi>.${all.length > rows.length ? ' استبعدنا القراءات المعلّمة كشاذّة من الملخّص، وتقدر تشوفها في السجلّ.' : ''}</p>
    </article>
    <article class="bs-panel bs-overview bs-scale" id="bsScale">
      <div class="bs-row"> <h2>الميزان · <bdi>Withings Body Scan</bdi> </h2> <span>${rows.length ? esc(date(rows.at(-1).date)) : ''}</span> </div>
      <dl>${scaleItems.map(([label,val,unit,when,color]) => `<div style="--bs-tone:${color}"><dt>${label}</dt><dd>${scaleReading(val,unit)}</dd><small class="bs-when">${when}</small></div>`).join('')}</dl>
      <p>القيم كما سجّلها ميزان <bdi>Withings</bdi> (عدا الوزن فهي مقاسة). ${esc(segPctNote)}</p>
    </article>
    <nav class="bs-links" aria-label="سجلّ الجسم والتغذية">
      ${links.map(([id,label,icon]) => `<a href="#${id}">${ic(icon)}<span>${label}</span>${chevron}</a>`).join('')}
    </nav>`;

  // These two controls are nested in long, lazily rendered legacy sections.
  $('.bs-links').addEventListener('click', event => {
    const hash = event.target.closest('a')?.hash;
    if (hash !== '#v4Body' && hash !== '#waterVal') return;
    setTimeout(() => {
      if (location.hash !== hash) return;
      const el = document.querySelector(hash);
      el?.scrollIntoView({block: hash === '#waterVal' ? 'center' : 'start'});
      if (hash !== '#v4Body' || !el) return;
      const reveal = () => {
        const form = el.querySelector('#v4MlN');
        if (!form || location.hash !== hash) return false;
        form.scrollIntoView({block: 'center'});
        return true;
      };
      if (reveal()) return;
      const obs = new MutationObserver(() => { if (reveal()) obs.disconnect(); });
      obs.observe(el,{childList:true,subtree:true});
      setTimeout(() => obs.disconnect(),2000);
    }, 180);
  });

  if (!available.length) {
    $('.bs-grid').innerHTML = '<article class="bs-panel"><h2>ما فيه قياسات صالحة للعرض حالياً</h2><a href="#tab-sources">الأجهزة والمزامنة</a></article>';
    $('.bs-overview').hidden = true;
    return;
  }

  // X distances are elapsed time, not record numbers. A long gap never implies daily measurements.
  const chart = $('.bs-chart');
  let field, series, points, selected, days = 90;
  const playBody=nabdPlayer(chart,'تشغيل القياسات',()=>points?.length||0,i=>{
    choose(i)
    return chart.getAttribute('aria-valuetext')
  })
  function choose(index) {
    selected = Math.max(0, Math.min(points.length-1, index));
    const [key, label, unit] = field;
    const {m, x, y, prev} = points[selected];
    const change = prev ? +(m[key]-prev[key]).toFixed(2) : null;
    const delta = change === null ? 'أول قياس مسجّل' :
      `${change === 0 ? 'ثابت' : '<bdi dir="ltr">'+(change>0?'+':'−')+fmt5(Math.abs(change))+'</bdi> '+(unit==='%' ? 'نقطة مئوية' : unit)} عن ${esc(fullDate(prev.date))}${prev.date.slice(0,4) !== m.date.slice(0,4) ? ' '+prev.date.slice(0,4) : ''}`;
    $('.bs-result').innerHTML = `<div class="bs-reading">${reading(m[key],unit)}</div>
      <div class="bs-date">${selected === points.length-1 ? 'آخر قياس · ' : ''}${esc(date(m.date))}</div>
      <div class="bs-change">${delta}</div>`;
    $('[data-bs-step="-1"]').disabled = selected===0;
    $('[data-bs-step="1"]').disabled = selected===points.length-1;
    chart.setAttribute('aria-valuenow', selected+1);
    chart.setAttribute('aria-valuetext', `${date(m.date)}، ${label} ${fmt5(m[key])} ${unit}`);
    $('.bs-cursor').style.left = x+'%';
    $('.bs-pin').style.top = y+'%';
  }
  function plot() {
    field = available.find(([key]) => key === $('.bs-select select').value) || available[0];
    const [key, label, , color] = field;
    $('.bs-history').style.setProperty('--bs-accent', color);
    root.querySelectorAll('[data-bs-days]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.bsDays === days));
    series = rows.filter(m => num(m[key]));
    const latest = Date.parse(series.at(-1).date);
    const shown = days ? series.filter(m => latest-Date.parse(m.date) < days*86400000) : series;
    const first = Date.parse(shown[0].date);
    const values = shown.map(m => m[key]);
    // Round outwards to tenths before spacing the five axis labels.
    const low = Math.floor(Math.min(...values)*10), high = Math.ceil(Math.max(...values)*10);
    const step = Math.max(1, Math.ceil((high-low)/4))/10;
    const base = Math.max(0, Math.floor((high+low)/2)/10-2*step);
    const yFor = n => 5 + 90*(1-(n-base)/(4*step));
    points = shown.map((m,i) => ({
      m, prev:series[series.length-shown.length+i-1],
      x: latest === first ? (shown.length === 1 ? 50 : i*100/(shown.length-1)) : 100*(Date.parse(m.date)-first)/(latest-first),
      y:yFor(m[key])
    }));
    const path = points.map(({x,y},i) => `${i?'L':'M'}${(x*10).toFixed(2)} ${(y*2).toFixed(2)}`).join(' ');
    chart.setAttribute('aria-label','قياسات '+label+' حسب التاريخ');
    chart.setAttribute('aria-valuemax', points.length);
    const acrossYears = shown[0].date.slice(0,4) !== shown.at(-1).date.slice(0,4);
    const axisDate = m => esc(acrossYears ? date(m.date) : fullDate(m.date));
    chart.innerHTML = `<div class="bs-plot" aria-hidden="true">
      ${[0,1,2,3,4].map(i => `<div class="bs-gridline" style="top:${yFor(base+i*step)}%"><span>${fmt5(+(base+i*step).toFixed(2))}</span></div>`).join('')}
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" fill="none">
        <defs><linearGradient id="bs-shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".012"/></linearGradient></defs>
        ${points.length>1 ? `<path fill="url(#bs-shade)" d="${path} L1000 200 H0 Z"/><path d="${path}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" vector-effect="non-scaling-stroke"/>` : ''}
      </svg>
      ${points.map(p => `<i style="left:${p.x}%;top:${p.y}%"></i>`).join('')}
      <div class="bs-cursor"><div class="bs-pin"></div></div>
    </div><div class="bs-axis" aria-hidden="true"><span>${axisDate(shown[0])}</span>${latest!==first ? '<span>'+axisDate(shown.at(-1))+'</span>' : ''}</div>`;
    $('.bs-source span').textContent = points.length === 1 ? 'قياس واحد' : points.length===2 ? 'قياسان' : `${points.length} ${points.length <= 10 ? 'قياسات' : 'قياسًا'}`;
    choose(points.length-1);playBody();
  }
  $('.bs-select select').addEventListener('change',plot);
  $('.bs-history').addEventListener('click',event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.dataset.bsDays) { days=+b.dataset.bsDays; plot(); }
    if (b.dataset.bsStep) choose(selected+Number(b.dataset.bsStep));
  });
  chart.addEventListener('keydown',event => {
    const jumps = {Home:0,End:points.length-1,ArrowLeft:selected-1,ArrowDown:selected-1,ArrowRight:selected+1,ArrowUp:selected+1};
    if (Object.hasOwn(jumps,event.key)) { event.preventDefault(); choose(jumps[event.key]); }
  });
  function inspect(event) {
    const box = $('.bs-plot').getBoundingClientRect();
    const x = 100*(event.clientX-box.left)/box.width;
    const nearest = points.reduce((k,p,i) => Math.abs(x-p.x)<Math.abs(x-points[k].x) ? i : k, 0);
    if (nearest !== selected) choose(nearest);
  }
  chart.addEventListener('pointerdown',event => {
    if (event.button !== 0) return;
    chart.setPointerCapture(event.pointerId);
    inspect(event);
  });
  chart.addEventListener('pointermove',event => { if (chart.hasPointerCapture(event.pointerId)) inspect(event); });
  plot();

  // Frontal view. The user's right side is on the viewer's left.
  const parts = [
    ['Musclemass Segment','العضلات','#65d8f5'],
    ['Fatmass Segment','الدهون','#ff9eab'],
    ['Fat Free Mass Segment','الكتلة الخالية من الدهون','#c2f969']
  ];
  const segmentLabels = [['Right arm','الذراع اليمنى'],['Left arm','الذراع اليسرى'],['Torso','الجذع'],['Right leg','الساق اليمنى'],['Left leg','الساق اليسرى']];
  const valid = (m,key) => segmentLabels.some(([part]) => num(m?.other?.segments?.[key]?.[part]));
  const segmentReading = [...rows].reverse().find(m=>parts.some(([key]) => valid(m,key)));
  const panel = $('.bs-segments');
  if (!segmentReading) {
    panel.remove();
    $('.bs-grid').classList.add('bs-single');
    return;
  }
  const options = parts.filter(([key]) => valid(segmentReading,key));
  const pctAvailable = !!(d.withings_scale?.segment_percent?.available);
  if (!pctAvailable) { options.push(['__pct_fat','الدهون %','#ff9eab',true], ['__pct_muscle','العضلات %','#65d8f5',true]); }
  const half = `
    <path d="M26 50Q35 49 37 61L39 74Q44 83 44 90Q51 96 53 115L55 123 61 132 62 139 59 136 56 131 59 146Q57 149 55 147L50 140 48 124Q38 109 37 96L29 78 27 72 24 59Z"/>
    <path d="M23 133Q29 149 24 175L18 200Q18 208 20 214Q22 227 15 250L14 259 22 267Q23 272 11 271L6 269 6 253Q2 228 6 212L6 200 1 157 1 148Z"/>
    <g fill="none" opacity=".48" stroke-width=".8">
      <path d="M24 54Q33 55 35 67L27 77M39 74Q34 80 37 91L43 94 51 117M53 118L44 101 42 94"/>
      <path d="M21 140Q10 146 8 162L13 193Q20 169 21 140ZM6 201Q11 205 18 200M8 211Q16 217 11 243M18 211L15 228 13 254"/>
      <path d="M6 48L20 55 22 72Q13 78 1 72M23 81L13 87 10 110 18 118M2 85L10 83M1 94L9 93M1 104L9 103M22 126L2 142M1 51V115"/>
    </g>
    <g stroke-width="1" fill="none"><path d="M36 78l20-15h19M18 193l30 14h27"/><circle cx="36" cy="78" r="2" fill="currentColor"/><circle cx="18" cy="193" r="2" fill="currentColor"/></g>`;
  panel.innerHTML = `
    <div class="bs-row"><h2>توزيع الكتلة</h2>
    <label class="bs-select"><select aria-label="نوع الكتلة حسب منطقة الجسم">${options.map(([,label],i) => `<option value="${i}">${label}</option>`).join('')}</select>${chevron}</label></div>
    <div class="bs-map">
      <svg viewBox="-160 0 320 280" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <defs><linearGradient id="bs-scan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity=".12"/></linearGradient></defs>
        <g opacity=".12"><circle cy="131" r="108" stroke-dasharray="1 5"/><circle cy="131" r="75"/><path d="M-155 131H155M0 0V280" stroke-dasharray="3 5"/></g>
        <g fill="url(#bs-scan)" stroke-width="1.25">
          <path d="M0 6Q14 6 12 23L10 30Q6 39 0 39Q-6 39-10 30L-12 23Q-14 6 0 6Z" opacity=".5"/>
          <path d="M-8 36L-9 43 -27 50 -29 69Q-20 93-20 106L-24 132 -2 149 H2L24 132 20 106Q20 93 29 69L27 50 9 43 8 36Q0 45-8 36Z"/>
          ${half}<g transform="scale(-1 1)">${half}</g>
        </g>
      </svg>
      <dl></dl>
    </div>
    <div class="bs-row bs-source"><span>تقديرات بالكيلوغرام</span><span>${esc(date(segmentReading.date))}</span></div>`;
  const segmentSelect = $('.bs-segments select');
  const sculpture=window.NabdDepth?.body($('.bs-map'));
  function showSegments() {
    const [key,,color,isPct] = options[+segmentSelect.value];
    panel.style.setProperty('--bs-accent',color);
    if (isPct) {
      $('.bs-map dl').innerHTML = segmentLabels.map(([name,label]) =>
        `<div><dt>${label}</dt><dd><span class="bs-na">${NA}</span></dd></div>`).join('');
      $('.bs-segments .bs-source span').textContent = 'النسب المئوية لكل جزء: البيانات غير متوفرة من Withings';
      sculpture?.refresh(color);
      return;
    }
    $('.bs-segments .bs-source span').textContent = 'تقديرات بالكيلوغرام';
    const values = segmentReading.other.segments[key];
    $('.bs-map dl').innerHTML = segmentLabels.map(([name,label]) =>
      `<div><dt>${label}</dt><dd>${reading(values[name],'')}</dd></div>`).join('');
    sculpture?.refresh(color);
  }
  segmentSelect.addEventListener('change',showSegments);
  showSegments();
};
