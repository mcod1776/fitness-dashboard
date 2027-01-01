/* Nabd • Visual layer. Only display values from the existing per-device readers. */
(() => {
  'use strict'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const finite = Number.isFinite
  const channels = ['g', 'w']
  const themes = [
    ['rhr', 'نبض الراحة', 'pulse', 'نبضة/د', '#ff95ae'],
    ['sleep', 'النوم', 'sleep', 'ساعة ودقيقة', '#b6aaff'],
    ['steps', 'الخطوات', 'steps', 'خطوة', '#ffcf70'],
    ['hrv', 'تباين النبض', 'bars', 'ملّي ثانية', '#7ce8cf']
  ]
  // Dates are evenly spaced. A gap in either device breaks that line.
  function graph(rows) {
    const samples = rows.flatMap(row => channels.map(k => row[k])).filter(finite)
    const lo = Math.min(...samples), hi = Math.max(...samples)
    const marks = channels.map(k=>rows.map((row,i) => {
      const n = row[k]
      if (!finite(n)) return null
      const y = hi===lo ? 50 : 87 - (n-lo)*74/(hi-lo)
      return {x:i*100, y:+y.toFixed(3)}
    }))
    const paths = marks.map(points => {
      const runs = []
      for(const [i,p] of points.entries()) {
        if (!p) continue
        if (!points[i-1]) runs.push([p])
        else runs.at(-1).push(p)
      }
      return runs.filter(run=>run.length>1).map(run=>{
        const [start,...rest] = run
        let line = 'M'+start.x+' '+start.y
        // Horizontal control points keep all segments inside the two readings.
        rest.forEach(({x,y},j) => {
          line += ' C'+(x-59)+' '+run[j].y+' '+(x-41)+' '+y+' '+x+' '+y
        })
        return {line, area:line+' V100 H'+start.x+' Z'}
      })
    })
    return {marks,paths,empty:!samples.length}
  }
  function mount({host,all,days,isoAdd,dateString,readings,fmt,source,icon,openMetric}) {
    const $ = selector => host.querySelector(selector)
    let mode=0, selected=6, timer=null, paused=false, day, exact, dates, labels, rows, metric, plot, dragId
    let inView=false
    const tracks = themes.map(([id])=>all.find(m=>m.id===id))
    if (tracks.some(m=>!m)) return
    host.innerHTML=`
      <div class="nw-menu" role="group" aria-label="مقياس الأسبوع">
        ${themes.map(([,name,ic],i)=>`<button type="button" data-track="${i}" aria-pressed="${i===0}">${icon(ic)}${name}</button>`).join('')}
      </div>
      <div class="nw-action">
        <button type="button" class="nw-play"></button>
      </div>
      <div class="nw-info">
        <div class="nw-line"><time></time><span class="nw-unit"></span></div>
        <div class="nw-stats">${channels.map(k=>`<div>${source(k)}<bdi dir="ltr">غير متوفر</bdi></div>`).join('')}</div>
        <button type="button" class="nw-open">${icon('bars')}<span></span></button>
      </div>
      <div class="nw-trend" dir="ltr">
        <div class="nw-draw" role="slider" aria-label="يوم القراءة على الرسم" aria-orientation="horizontal" tabindex="0" aria-valuemin="1" aria-valuemax="7">
          <div class="nw-lines" aria-hidden="true"></div>
          <div class="nw-pointer" aria-hidden="true"><i class="nw-cursor"></i><i class="nw-g"></i><i class="nw-w"></i></div>
        </div>
        <div class="nw-dates"></div>
      </div>`
    const play=$('.nw-play'), draw=$('.nw-draw'), cursor=$('.nw-pointer')
    const counters=[...host.querySelectorAll('.nw-stats bdi')]
    const buttons=[...host.querySelectorAll('[data-track]')]
    const dots=channels.map(k=>$('.nw-'+k))
    const frame=$('.nw-lines'), dateRow=$('.nw-dates')
    const trackDate=$('time')
    const anims=new Set()
    function animate(el,frames,ms,delay=0){
      if (reduced.matches || !el.animate) return
      const a=el.animate(frames,{duration:ms,delay,fill:'backwards',easing:'cubic-bezier(.2,.72,.25,1)'})
      anims.add(a)
      a.onfinish=a.oncancel=()=>anims.delete(a)
    }
    // The accessible value is always final. No intermediate health numbers.
    function roll(el,text){
      if(el.textContent===text) return
      el.textContent=text
      if (reduced.matches || text==='—'||text==='غير متوفر' || dragId!=null) return
      const digits=Array.from(text,(char,i)=>{
        const span=document.createElement('span')
        span.textContent=char
        span.style.setProperty('--slot',i)
        span.setAttribute('aria-hidden','true')
        return span
      })
      el.replaceChildren(...digits)
    }
    function select(i,force=false) {
      i=Math.min(6,Math.max(0,i))
      if (!force && i===selected) return
      selected=i
      const dt=dates[i], row=rows[i]
      const values=channels.map(k=>fmt(metric,row[k]))
      host.classList.toggle('nw-wide',values.some(n=>n.length>5))
      trackDate.dateTime=dt
      trackDate.textContent=labels[i]
      const desc=labels[i]+'، '+metric.title+'، '+channels.map((k,j)=>
        (k==='g'?'Garmin':'WHOOP')+' '+(finite(row[k])?values[j]+' '+themes[mode][3]:'غير متاح')
      ).join('، ')
      draw.setAttribute('aria-valuenow',i+1)
      draw.setAttribute('aria-valuetext',desc)
      cursor.style.left=(i*100/6)+'%'
      for (const [j,dot] of dots.entries()) {
        const p=plot.marks[j][i]
        dot.hidden=!p
        if(p) dot.style.top=p.y+'%'
        counters[j].setAttribute('aria-label',(values[j]==='—'||values[j]==='غير متوفر')?'غير متاح':values[j])
        roll(counters[j],values[j])
      }
      for(const [j,btn] of [...dateRow.children].entries()) btn.setAttribute('aria-pressed',i===j)
    }
    function playLabel(){
      play.innerHTML=icon(timer?'pause':'play')+(timer?'إيقاف مؤقت':paused?'كمّل العرض':'عرض الأسبوع')
      play.setAttribute('aria-label',timer?'إيقاف مؤقت':paused?'استكمال عرض الأسبوع':'تشغيل قراءات الأسبوع')
    }
    function stop(resume=false) {
      if(timer!==null) clearInterval(timer)
      timer=null
      paused=resume&&selected<6
      playLabel()
    }
    play.onclick=()=>{
      if(timer!==null) return stop(true)
      if (!paused) select(0,true)
      paused=false
      timer=setInterval(()=>{
        select(selected+1)
        if(selected===6) stop()
      },1350)
      playLabel()
    }
    function drawWeek(dt,strict){
      day=dt
      exact=strict
      metric=tracks[mode]
      stop()
      const end=exact?dt:days.findLast(d=>d<=dt && channels.some(k=>finite(readings(metric,d)[k])))||dt
      dates=Array.from({length:7},(_,i)=>isoAdd(end,i-6))
      labels=dates.map(dateString)
      rows=dates.map(date=>readings(metric,date))
      plot=graph(rows)
      host.style.setProperty('--nw-tint',themes[mode][4])
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===mode))
      $('.nw-unit').textContent=themes[mode][3]
      $('.nw-open span').textContent='تفاصيل '+metric.title
      $('.nw-open').onclick=()=>{stop();openMetric(metric,dates[selected],dates.at(-1))}
      const lines=plot.paths.map((parts,j)=>parts.map(({line,area})=>`
        <path d="${area}" fill="url(#nwFill${j})"/>
        <path d="${line}" fill="none" stroke="var(--nw-${channels[j]})" stroke-width="2.7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')).join('')
      const points=plot.marks.map((pts,j)=>pts.map(p=>p?`<i class="nw-node" style="left:${p.x/6}%;top:${p.y}%;color:var(--nw-${channels[j]})"></i>`:'').join('')).join('')
      frame.innerHTML=plot.empty?'<span dir="rtl">ما فيه قراءات لهالأسبوع</span>':`
        <svg viewBox="0 0 600 100" preserveAspectRatio="none">
          <defs>${channels.map((k,j)=>`<linearGradient id="nwFill${j}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--nw-${k})" stop-opacity=".24"/><stop offset="1" stop-color="var(--nw-${k})" stop-opacity=".005"/></linearGradient>`).join('')}</defs>
          ${lines}
        </svg>${points}`
      play.disabled=plot.empty
      cursor.hidden=plot.empty
      dateRow.innerHTML=dates.map((dt,i)=>`<button type="button" data-slot="${i}" aria-label="${labels[i]}" title="${labels[i]}">${dt.slice(8,10)}/${dt.slice(5,7)}</button>`).join('')
      host.hidden=false
      select(6,true)
      host.setAttribute('aria-label',metric.title+' خلال سبعة أيام')
    }
    buttons.forEach((b,j)=>b.onclick=()=>{
      if(mode===j)return
      mode=j
      drawWeek(day,exact)
    })
    function manually(i) {
      if(timer||paused) stop()
      select(i)
    }
    dateRow.onclick=e=>{
      const b=e.target.closest('[data-slot]')
      if (b) manually(+b.dataset.slot)
    }
    function scrub(e){
      const r=draw.getBoundingClientRect()
      if(r.width) manually(Math.round((e.clientX-r.left)*6/r.width))
    }
    draw.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0) return
      dragId=e.pointerId
      draw.setPointerCapture?.(dragId)
      scrub(e)
    }
    draw.onpointermove=e=>{
      if(dragId===e.pointerId) scrub(e)
    }
    draw.onlostpointercapture=draw.onpointercancel=draw.onpointerup=()=>{dragId=null}
    draw.onkeydown=e=>{
      const step={Home:0,End:6,ArrowRight:selected+1,ArrowLeft:selected-1,ArrowUp:selected+1,ArrowDown:selected-1}
      if(Object.hasOwn(step,e.key)){
        e.preventDefault()
        manually(step[e.key])
      }
    }
    const still=()=>{
      if(document.hidden||!inView||document.querySelector('dialog[open]')) {
        host.classList.remove('nw-active')
        if(timer) stop(true)
      }else host.classList.add('nw-active')
    }
    document.addEventListener('visibilitychange',still)
    window.addEventListener('hashchange',()=>{if(timer)stop(true)})
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e])=>{inView=e.isIntersecting;still()}).observe(host)
    }else {inView=true;still()}
    new MutationObserver(still).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
    host.setAttribute('role','group')
    let watcher
    function cards(list,reason){
      watcher?.disconnect()
      if(reduced.matches || reason==='search'||reason==='pin'||!('IntersectionObserver' in window)) return
      const entering=reason==='day'
      watcher=new IntersectionObserver((entries,self)=>{
        let index=0
        for(const e of entries){
          const el=e.target
          if(!e.isIntersecting||!el.isConnected) continue
          self.unobserve(el)
          const delay=Math.min(index++,7)*(entering?38:18)
          animate(el,[{opacity:.35,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],entering?430:260,delay)
          if(entering) {
            for(const n of el.querySelectorAll('.m8v bdi')){
              if(n.textContent!=='—') animate(n,[{opacity:.1,transform:'translateY(32%)'},{opacity:1,transform:'translateY(0)'}],410,delay+48)
            }
          }
          const s=el.querySelector('.m8spark')
          if(s) animate(s,[{clipPath:'inset(-10% 105% -10% -5%)'},{clipPath:'inset(-10% -5% -10% -5%)'}],690,delay+25)
        }
      },{threshold:.01})
      list.querySelectorAll('.m8card').forEach(card=>watcher.observe(card))
    }
    reduced.addEventListener?.('change',()=>{
      if(!reduced.matches) return
      watcher?.disconnect()
      for(const a of anims) a.cancel()
    })
    return {week:drawWeek,cards}
  }
  window.NabdMotion={mount}
})()

