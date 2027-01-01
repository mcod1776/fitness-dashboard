/* Local-only journal. All dates and times use the user's Dubai day. */
(() => {
  'use strict';
  const key='nabd-journal-v1';
  const kinds={
    bp:['ضغط الدم','#ff83a4','M12 21 4 13C-2 7 5 0 11 5l1 1 1-1c6-5 13 2 7 8z M5 11h4l1.5-3.5 3 7 1.5-3.5h4'],
    mood:['المزاج','#da98ff','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 14q4 5 8 0 M9 9v1 M15 9v1'],
    symptom:['الأعراض','#8adbb2','M15 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M3 20v-3a6 5 0 0 1 6-5h4 M17 12v9 M12.5 16.5h9'],
    med:['الأدوية','#7bbaff','M4 13l9-9a5 5 0 1 1 7 7l-9 9a5 5 0 1 1-7-7 M9 8l7 7'],
    note:['ملاحظة','#c9e5e4','M12 4v16M4 12h16']
  };
  const esc=t=>String(t).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';');
  const icon=t=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="'+kinds[t][1]+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="'+kinds[t][2]+'"/></svg>';
  const clock=()=>new Date(Date.now()+14400000).toISOString();
  const shift=(iso,n)=>new Date(Date.parse(iso+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const short=iso=>iso.split('-').reverse().join('/');
  const t12m=hm=>{const q=/^(\d{1,2}):(\d{2})$/.exec(String(hm??''));if(!q)return hm;const h=+q[1];return ((h%12)||12)+':'+q[2]+' '+(h<12?'ص':'م')};
  const button=(data,text,cls='')=>'<button type="button" class="'+cls+'" '+data+'>'+text+'</button>';
  let memory=[],period=7,panel,refresh=()=>{};
  const load=()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'[]');
      if(!Array.isArray(saved))return [];
      return saved.filter(e=>e&&Object.hasOwn(kinds,e.type)&&typeof e.text==='string'&&typeof e.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&/^\d\d:\d\d$/.test(e.time));
    }catch{return memory}
  };
  function commit(list){
    try{
      localStorage.setItem(key,JSON.stringify(list));
      if(localStorage.transient)return 'مؤقت';
      return 'تم';
    }catch{
      // A blocked store can still support a session-only journal; do not silently drop full-storage writes.
      try{localStorage.getItem(key);return ''}catch{memory=list;return 'مؤقت'}
    }
  }
  function localOnly(){
    try{return !!localStorage.transient}catch{return true}
  }
  function openPanel(title,body){
    if(!panel){
      panel=document.createElement('dialog');
      panel.id='mlogDia';panel.dir='rtl';
      panel.setAttribute('aria-labelledby','mlogTitle');
      document.body.append(panel);
      panel.addEventListener('close',()=>{if(!panel.open)panel.replaceChildren()});
      window.addEventListener('hashchange',()=>{if(panel.open)panel.close()});
    }
    panel.innerHTML='<div class="mlogBar"><h2 id="mlogTitle">'+title+'</h2>'+button('data-close aria-label="إغلاق"','×','mlogX')+'</div>'+body;
    panel.querySelector('[data-close]').onclick=()=>panel.close();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    return panel;
  }
  const sortLatest=(a,b)=>(b.date+b.time).localeCompare(a.date+a.time);
  const storageNote=()=>localOnly()?'الحفظ مؤقت، وتختفي الإدخالات عند إغلاق الصفحة أو تحديثها.':'تُحفظ الإدخالات في هذا المتصفّح فقط. لا تُرسل إلى GitHub.';
  const common='<p class="mlogErr" role="alert"></p>';
  const showErr=(s='تعذّر الحفظ. تحقّق من المساحة المتاحة في المتصفّح.')=>{panel.querySelector('.mlogErr').textContent=s};
  globalThis.measureLogs=function(top,bottom,iso){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))iso=clock().slice(0,10);
    const entries=(day=iso)=>load().filter(e=>e.date===day).sort((a,b)=>a.time.localeCompare(b.time)).map(e=>({time:e.time,type:e.type,label:kinds[e.type][0]}));
    const recent=()=>load().filter(e=>e.date<=iso&&e.date>=shift(iso,1-period)).sort(sortLatest);
    const row=e=>'<div class="mlogEntry">'+icon(e.type)+'<div><b>'+kinds[e.type][0]+'</b> <time dir="ltr">'+short(e.date)+' · '+t12m(e.time)+'</time><div dir="auto">'+esc(e.text)+'</div></div></div>';
    function history(){
      const data=load().sort(sortLatest);
      const content=data.map((e,i)=>'<div class="mlogRecord">'+row(e)+button('data-remove="'+i+'" aria-label="حذف إدخال '+kinds[e.type][0]+'"','حذف','mlogRemove')+'</div>').join('');
      const dialog=openPanel('كل الإدخالات','<p class="mlogMuted">'+storageNote()+'</p>'+common+(content||'<p>ما سجّلت شي للحين.</p>'));
      for(const btn of dialog.querySelectorAll('[data-remove]')){
        btn.onclick=()=>{
          const target=data[Number(btn.dataset.remove)];
          const confirmBox=document.createElement('div');
          confirmBox.className='mlogConfirm';
          confirmBox.innerHTML=button('data-ok','تأكيد الحذف','mlogRemove')+button('data-back','تراجع');
          btn.replaceWith(confirmBox);
          confirmBox.querySelector('[data-back]').onclick=()=>confirmBox.replaceWith(btn);
          confirmBox.querySelector('[data-ok]').onclick=()=>{
            if(!commit(load().filter(e=>e.id!==target.id)))return showErr();
            changed();history();
          };
        };
      }
    }
    function open(t='note'){
      if(!Object.hasOwn(kinds,t))t='note';
      const fields={
        bp:'<div class="mlogPair"><label>الانقباضي<input type="number" inputmode="numeric" min="1" max="999" required name="sys"></label><label>الانبساطي<input type="number" inputmode="numeric" min="1" max="999" required name="dia"></label></div><small>الوحدة ملم زئبق</small>',
        mood:'<fieldset><legend>كيف كان مزاجك؟</legend><div class="mlogMood">'+['متعكّر','متضايق','عادي','مرتاح','سعيد'].map(x=>'<label><input type="radio" name="mood" value="'+x+'" required><span>'+x+'</span></label>').join('')+'</div></fieldset>',
        med:'<label>اسم الدواء<input name="main" type="text" maxlength="100" required dir="auto"></label><label>الكمية المتناولة والوحدة (اختياري)<input name="amount" type="text" dir="auto" maxlength="60"></label>',
        symptom:'<label>العَرَض<input name="main" type="text" maxlength="100" required dir="auto"></label>',
        note:''
      };
      const now=clock();
      const day=iso>now.slice(0,10)?now.slice(0,10):iso;
      const dialog=openPanel(icon(t)+kinds[t][0],'<form><div class="mlogPair"><label>التاريخ<input type="date" dir="ltr" name="day" max="'+now.slice(0,10)+'" required value="'+day+'"></label><label>الوقت بتوقيت دبي<input type="time" dir="ltr" name="at" required value="'+now.slice(11,16)+'"></label></div>'+fields[t]+'<label>ملاحظة '+(t==='note'?'':'(اختياري)')+'<textarea rows="2" maxlength="500" dir="auto" name="note" '+(t==='note'?'required':'')+'></textarea></label><small>'+storageNote()+'</small>'+common+'<button class="mlogSave" type="submit">حفظ الإدخال</button></form>');
      dialog.querySelector('form').onsubmit=e=>{
        e.preventDefault();
        const fd=new FormData(e.currentTarget);
        const get=k=>String(fd.get(k)||'').trim();
        const date=get('day'),time=get('at');
        if(date+'T'+time>clock().slice(0,16))return showErr('اختر وقتاً مضى أو الوقت الحالي.');
        let text=t==='bp'?'\u2066'+get('sys')+'/'+get('dia')+'\u2069 ملم زئبق':t==='mood'?get('mood'):t==='note'?get('note'):get('main');
        if(!text)return showErr('اكتب تفاصيل الإدخال أولاً.');
        if(get('amount'))text+=' · '+get('amount');
        if(t!=='note'&&get('note'))text+=' · '+get('note');
        const result=commit([{id:Date.now().toString(36)+Math.random().toString(36).slice(2),date,time,type:t,text},...load()]);
        if(!result)return showErr();
        dialog.close();changed();
        const status=top.querySelector('[role=status]');
        if(status){
          status.textContent=(result==='مؤقت'?'حُفظ مؤقتاً':'تم الحفظ')+' · '+short(date)+' · '+time;
          setTimeout(()=>status.textContent='',4500);
        }
      };
    }
    function changed(){
      refresh();document.dispatchEvent(new Event('measurelogchange'));
    }
    top.innerHTML='<div class="mlogQuick" dir="rtl">'+Object.keys(kinds).map(t=>button('data-log="'+t+'" aria-label="تسجيل '+kinds[t][0]+'"',icon(t)+kinds[t][0])).join('')+'</div><div class="mlogStatus" role="status"></div>';
    top.querySelectorAll('[data-log]').forEach(btn=>btn.onclick=()=>open(btn.dataset.log));
    function draw(){
      const data=recent();
      const stats=Object.keys(kinds).map(t=>[t,data.filter(e=>e.type===t).length]).filter(([,n])=>n);
      const periodButton=n=>button('data-days="'+n+'" aria-pressed="'+(period===n)+'"',n+(n===7?' أيام':' يوم'));
      bottom.innerHTML='<div class="mlogBox" dir="rtl"><div class="mlogBar"><h3>سجلّي اليومي</h3>'+button('data-all','كل الإدخالات','mlogAll')+'</div><div class="mlogSummary"><div class="mlogBar"><div class="mlogRange">'+periodButton(7)+periodButton(28)+'</div><time dir="ltr">'+short(shift(iso,1-period))+' – '+short(iso)+'</time></div>'+(stats.length?'<div class="mlogStats">'+stats.map(([t,n])=>'<span>'+icon(t)+kinds[t][0]+' <b>'+n+'</b></span>').join('')+'</div>'+row(data[0]):'<p>ما عندك إدخالات في هالفترة.</p>')+'<div class="mlogBar"><span>'+(localOnly()?'حفظ مؤقت':'على هذا المتصفّح فقط')+'</span>'+button('data-add',icon('note')+'ملاحظة')+'</div></div></div>';
      bottom.querySelector('[data-all]').onclick=history;
      bottom.querySelector('[data-add]').onclick=()=>open();
      bottom.querySelectorAll('[data-days]').forEach(btn=>btn.onclick=()=>{period=Number(btn.dataset.days);draw()});
    }
    refresh=draw;draw();
    return {entries,open,history};
  };
  window.addEventListener('storage',e=>{if(e.key===key){refresh();document.dispatchEvent(new Event('measurelogchange'))}});
})();
