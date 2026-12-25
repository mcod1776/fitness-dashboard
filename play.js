(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 let current
 const stop=()=>current?.()
 for(const event of ['hashchange','pagehide','blur'])window.addEventListener(event,stop)
 document.addEventListener('visibilitychange',stop)
 for(const event of ['pointerdown','keydown','input','click'])document.addEventListener(event,e=>{
   if(!e.target.closest?.('.replay10 button,.venue11,.view11')&&e.key!=='Tab')stop()
 },true)
 window.nabdPlayer=(anchor,label,count,step,ms=1450,frame=null)=>{
   const bar=document.createElement('div')
   bar.className='replay10'
   bar.innerHTML='<button type="button"></button><span></span><i></i>'
   anchor.after(bar)
   const b=bar.firstElementChild,info=b.nextElementSibling
   let timer,idx=0,start=0,raf,run=false
   function pause(){
     clearTimeout(timer);cancelAnimationFrame(raf);run=false
     bar.classList.remove('playing')
     b.textContent='▶ '+label
     if(current===pause)current=null
   }
   function reset(){
     pause();idx=0;info.textContent='';bar.style.setProperty('--done','0%');bar.hidden=count()<1
   }
   function tick(){
     if(!bar.isConnected||!bar.getClientRects().length||idx>=count()){pause();return}
     const index=idx++,duration=typeof ms==='function'?ms():ms
     const show=t=>{
       bar.style.setProperty('--done',100*(index+t)/count()+'%')
       if(frame)info.textContent=frame(index,t)
     }
     info.textContent=step(index)||''
     if(!frame||reduced.matches)show(1)
     else{
       start=performance.now()
       function draw(now){
         const t=Math.min(1,(now-start)/duration)
         show(t)
         if(t<1)raf=requestAnimationFrame(draw)
       }
       draw(start)
     }
     timer=setTimeout(()=>{cancelAnimationFrame(raf);show(1);tick()},duration)
   }
   b.onclick=()=>{
     if(run){pause();return}
     stop();current=pause;run=true
     if(idx>=count()||frame)idx=0
     b.textContent='Ⅱ إيقاف';bar.classList.add('playing');tick()
   }
   reset()
   return reset
 }
})()
