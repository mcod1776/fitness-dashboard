globalThis.NabdReader=(()=>{
 const lib=NabdLabCore
 const base=(typeof document!=='undefined'&&document.currentScript?.src)||location.href
 const src=new URL('reader/',base).href
 const script=(url)=>new Promise((ok,fail)=>{
   const el=document.createElement('script')
   el.onload=ok
   el.onerror=()=>{el.remove();fail(new Error('reader-load'))}
   el.src=url;document.head.append(el)
 })
 let pdfJs
 const quality=rows=>rows.reduce((s,r)=>s+(r.value?3:0)+(r.value&&r.unit?1:0)+(r.value&&r.ref?1:0),0)

 function decodeText(buffer){
   const bytes=new Uint8Array(buffer)
   if(bytes[0]===0xff&&bytes[1]===0xfe)return new TextDecoder('utf-16le').decode(bytes)
   if(bytes[0]===0xfe&&bytes[1]===0xff)return new TextDecoder('utf-16be').decode(bytes)
   try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
   catch{return new TextDecoder('windows-1256').decode(bytes)}
 }
 function csvCells(line,delimiter){
   const out=[];let cur='',quoted=false
   for(let i=0;i<line.length;i++){
     const c=line[i]
     if(c==='"'){
       if(quoted&&line[i+1]==='"'){cur+='"';i++}
       else quoted=!quoted
     }else if(c===delimiter&&!quoted){out.push(cur.trim());cur=''}
     else cur+=c
   }
   out.push(cur.trim());return out
 }
 function objectLine(o){
   if(!o||typeof o!=='object')return ''
   const pick=(...keys)=>{for(const k of keys)if(o[k]!==undefined&&o[k]!==null&&typeof o[k]!=='object')return String(o[k]);return ''}
   let name=pick('name','test','testName','component','marker','analyte','display','label')
   if(!name&&typeof o.code==='object')name=o.code?.text||o.code?.coding?.[0]?.display||''
   let value=pick('value','result','valueString')
   let unit=pick('unit','units')
   let ref=pick('ref','reference','referenceRange','reference_range','normalRange','range')
   if(o.valueQuantity){value=o.valueQuantity.value==null?'':String(o.valueQuantity.value);unit=o.valueQuantity.unit||o.valueQuantity.code||''}
   if(Array.isArray(o.referenceRange)&&o.referenceRange.length){
     const r=o.referenceRange[0]
     ref=r.text||(r.low?.value!=null&&r.high?.value!=null?r.low.value+' - '+r.high.value:r.low?.value!=null?'>= '+r.low.value:r.high?.value!=null?'<= '+r.high.value:'')
   }
   if(!name&&o.id&&lib.catalog.some(m=>m.id===o.id))name=lib.catalog.find(m=>m.id===o.id).en
   if(!name||!value)return ''
   return [name,value,unit,ref?'Reference range: '+ref:''].filter(Boolean).join(' ')
 }
 function textLines(text,kind=''){
   if(kind==='html'||(!kind&&/^\s*(?:<!doctype html|<html|<table)/i.test(text))){
     const doc=new DOMParser().parseFromString(text,'text/html')
     doc.querySelectorAll('script,style,noscript,template').forEach(e=>e.remove())
     doc.querySelectorAll('br').forEach(e=>e.replaceWith('\n'))
     doc.querySelectorAll('tr').forEach(e=>{
       const cells=[...e.children].map(c=>c.textContent.trim()).filter(Boolean)
       e.replaceWith(doc.createTextNode('\n'+cells.join('   ')+'\n'))
     })
     doc.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,section,article,dt,dd').forEach(e=>{
       e.prepend(doc.createTextNode('\n'));e.append(doc.createTextNode('\n'))
     })
     return (doc.body?.textContent||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
   }
   if(kind==='json'){
     const data=JSON.parse(text),out=[]
     const visit=(v,depth=0)=>{
       if(depth>12||v==null)return
       if(Array.isArray(v)){v.forEach(x=>visit(x,depth+1));return}
       if(typeof v!=='object')return
       const line=objectLine(v)
       if(line){out.push(line);return}
       for(const child of Object.values(v))if(child&&typeof child==='object')visit(child,depth+1)
     }
     visit(data)
     const date=data&&!Array.isArray(data)?(data.collectionDate||data.collected||data.date||''):''
     if(typeof date==='string'&&/^20\d{2}-\d{2}-\d{2}/.test(date))out.unshift('Collection date: '+date.slice(0,10))
     return out
   }
   const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/)
   if(kind==='csv'||kind==='tsv'){
     const delimiter=kind==='tsv'?'\t':(lines.find(l=>l.trim())||'').includes(';')&&!(lines.find(l=>l.trim())||'').includes(',')?';':','
     const table=lines.map(l=>csvCells(l,delimiter))
     const header=table.findIndex(r=>r.some(c=>/^(?:test|test name|name|component|marker|analyte|الفحص|التحليل)$/i.test(c))&&r.some(c=>/^(?:value|result|النتيجه|النتيجة|القيمة)$/i.test(c)))
     if(header>=0){
       const h=table[header].map(c=>c.toLowerCase())
       const col=(re)=>h.findIndex(c=>re.test(c))
       const ni=col(/^(?:test|test name|name|component|marker|analyte|الفحص|التحليل)$/)
       const vi=col(/^(?:value|result|النتيجه|النتيجة|القيمة)$/)
       const ui=col(/^(?:units?|الوحدة|الوحده)$/)
       const ri=col(/^(?:ref|reference|reference range|reference_range|normal range|range|المدى الطبيعي)$/)
       const fi=col(/^(?:flag|flags|abnormal flag)$/)
       return table.flatMap((r,i)=>{
         if(i===header)return []
         if(i<header)return [r.join(' ')]
         if(!r[ni]||!r[vi])return []
         return [[r[ni],r[vi],fi>=0?r[fi]:'',ui>=0?r[ui]:'',ri>=0&&r[ri]?'Reference range: '+r[ri]:''].filter(Boolean).join(' ')]
       })
     }
     return table.map(r=>r.join(' '))
   }
   return lines
 }

 function ocrLines(data){
   const original=String(data.text||'').split(/\r?\n/)
   const items=[]
   for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){
     if(l.text?.trim()&&l.bbox)items.push(l)
   }
   if(!items.length)return original
   items.sort((a,b)=>(a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1))
   const groups=[]
   for(const item of items){
     const y=(item.bbox.y0+item.bbox.y1)/2,h=Math.max(1,item.bbox.y1-item.bbox.y0)
     let best=null,dist=Infinity
     for(const g of groups){
       const d=Math.abs(g.y-y)
       if(d<Math.min(g.h,h)*.55&&d<dist){best=g;dist=d}
     }
     if(best)best.items.push(item)
     else groups.push({y,h,items:[item]})
   }
   groups.sort((a,b)=>a.y-b.y)
   const joined=groups.map(g=>{
     const text=g.items.map(i=>i.text).join(' ')
     const ar=(text.match(/[\u0621-\u064a]/g)||[]).length
     const en=(text.match(/[A-Za-z]/g)||[]).length
     g.items.sort((a,b)=>ar>en?b.bbox.x0-a.bbox.x0:a.bbox.x0-b.bbox.x0)
     return g.items.map(i=>i.text.trim()).join('   ')
   })
   return quality(lib.fromLines(joined,1,true))>quality(lib.fromLines(original,1,true))?joined:original
 }

 function preprocess(canvas){
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   try{
     const image=ctx.getImageData(0,0,canvas.width,canvas.height),d=image.data
     let sum=0,count=0
     for(let i=0;i<d.length;i+=64){sum+=(d[i]*.299+d[i+1]*.587+d[i+2]*.114);count++}
     if(count&&sum/count<100){
       for(let i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2]}
       ctx.putImageData(image,0,0)
     }
   }catch{}
   return canvas
 }

 async function imageCanvas(file){
   let pic,url='',close=false
   try{
     try{
       if(window.createImageBitmap){pic=await createImageBitmap(file);close=true}
     }catch{}
     if(!pic){
       url=URL.createObjectURL(file)
       pic=await new Promise((resolve,reject)=>{
         const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('image-decode'));img.src=url
       })
     }
     const w=pic.width||pic.naturalWidth,h=pic.height||pic.naturalHeight
     if(!w||!h)throw new Error('image-decode')
     let scale=Math.min(1,3000/Math.max(w,h),Math.sqrt(7000000/(w*h)))
     if(Math.max(w,h)<1600)scale=Math.min(2,1600/Math.max(w,h))
     const cv=document.createElement('canvas')
     cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale))
     const ctx=cv.getContext('2d',{willReadFrequently:true})
     ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(pic,0,0,cv.width,cv.height)
     return preprocess(cv)
   }finally{
     if(close)pic.close()
     if(url)URL.revokeObjectURL(url)
   }
 }

 async function detect(file){
   const name=String(file.name||'').toLowerCase(),type=String(file.type||'').toLowerCase()
   const b=new Uint8Array(await file.slice(0,16).arrayBuffer())
   const ascii=String.fromCharCode(...b)
   if(ascii.startsWith('%PDF-'))return 'pdf'
   if((b[0]===0x89&&ascii.slice(1,4)==='PNG')||(b[0]===0xff&&b[1]===0xd8)||ascii.startsWith('GIF8')||(ascii.startsWith('RIFF')&&ascii.slice(8,12)==='WEBP')||ascii.startsWith('BM'))return 'image'
   if(type.startsWith('image/')||/\.(?:jpe?g|png|webp|gif|bmp|heic|heif|avif)$/.test(name))return 'image'
   if(type==='application/pdf'||name.endsWith('.pdf'))return 'pdf'
   if(name.endsWith('.csv')||type==='text/csv')return 'csv'
   if(name.endsWith('.tsv'))return 'tsv'
   if(name.endsWith('.json')||type==='application/json')return 'json'
   if(/\.(?:html?|xhtml)$/.test(name)||type==='text/html')return 'html'
   if(name.endsWith('.txt')||type.startsWith('text/'))return 'text'
   return 'unknown'
 }

 async function parse(file,report,stopped,forceScan=false,genome=false){
 let worker,task,pdf,bilingual=false,preview={},snips={},readDate='',pages=[],candidates=[],unread=[]
 const check=()=>{if(stopped())throw new Error('cancel')}
 async function recognize(canvas,no){
 check()
 report('قراءة الصورة في الصفحة '+no+' · قد تستغرق أول مرة دقيقة')
 const options={
 workerPath:src+'worker.min.js',workerBlobURL:false,langPath:src.slice(0,-1),corePath:src+'tesseract-core-lstm.wasm.js',
 cacheMethod:'none',errorHandler:()=>{},
 logger:m=>{if(!stopped()&&m.status==='recognizing text')report('قراءة الصورة · '+Math.round(m.progress*100)+'٪')}
 }
 if(!worker){
   if(!window.Tesseract)await script(src+'tesseract.min.js')
   worker=await Tesseract.createWorker('eng',1,options)
   await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 }
 check()
 const take=async()=>{
   const data=(await worker.recognize(canvas,{}, {text:true,blocks:true})).data
   return {data,lines:genome?String(data.text||'').split(/\r?\n/):ocrLines(data)}
 }
 const score=x=>quality(lib.fromLines(x.lines,1,true))
 if(bilingual){
   await worker.reinitialize('eng',1);bilingual=false
   await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 }
 let best=await take()
 check()
 // Always try the Arabic pack when English did not produce a complete set of results.
 // A mixed report may still contain Arabic rows, so also run it when English confidence is imperfect.
 const english=lib.fromLines(best.lines,1,true)
 const englishComplete=!genome&&english.length>=3&&english.every(r=>r.value&&r.unit&&r.ref&&!r.uncertain)&&Number(best.data.confidence||0)>=85
 if(!englishComplete){
   try{
     await worker.reinitialize(['eng','ara'],1)
     bilingual=true
     await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
     const both=await take()
     if(score(both)>score(best)||(/[\u0621-\u064a]{3}/.test(both.data.text||'')&&score(both)===score(best)))best=both
   }catch(e){
     check()
     if(!best.data.text)throw e
   }
 }
 check()
 if(!genome&&score(best)===0){
   try{
     await worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'})
     const sparse=await take()
     if(score(sparse)>score(best))best=sparse
   }catch(e){check()}
   finally{
     try{await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})}catch{}
   }
 }
 check()
 if(genome)return best.lines
 const data=best.data
 preview[no]=canvas.toDataURL('image/jpeg',.86)
 for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){
   const key=lib.clean(l.text)
   if(!lib.lookup(key)||!l.bbox)continue
   const top=Math.max(0,l.bbox.y0-9),bottom=Math.min(canvas.height,l.bbox.y1+9)
   if(bottom<=top)continue
   const strip=document.createElement('canvas')
   strip.width=canvas.width;strip.height=bottom-top
   strip.getContext('2d').drawImage(canvas,0,-top)
   snips[no+'|'+key]=strip.toDataURL('image/png')
 }
 return best.lines
 }
 function record(lines,no,scan){
 if(!readDate)readDate=lib.dateGuess(lines.join(' '))
 const values=genome?[]:lib.fromLines(lines,no,scan)
 if(scan)values.forEach(r=>{
   const first=lib.clean(String(r.source||'').split(' | ')[0])
   r.strip=snips[no+'|'+r.source]||snips[no+'|'+first]||''
 })
 pages.push({no,scan,lines:lines.filter(Boolean),image:preview[no]})
 candidates.push(...values)
 if(!values.length)unread.push(no)
 }
 try{
 const kind=await detect(file)
 check()
 if(kind==='image'){
   const cv=await imageCanvas(file)
   try{record(await recognize(cv,1),1,true)}
   finally{cv.width=cv.height=0}
 }else if(['text','csv','tsv','json','html'].includes(kind)){
   if(genome)throw new Error('unsupported-file')
   const text=decodeText(await file.arrayBuffer())
   record(textLines(text,kind),1,false)
 }else if(kind==='pdf'){
   if(!Promise.withResolvers)Promise.withResolvers=()=>{let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no});return {promise,resolve,reject}}
   if(!pdfJs)pdfJs=await import(src+'pdf.js')
   pdfJs.GlobalWorkerOptions.workerSrc=src+'pdf-worker.js'
   task=pdfJs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,standardFontDataUrl:src+'standard_fonts/',enableXfa:false,verbosity:0})
   pdf=await task.promise
   for(let no=1;no<=pdf.numPages;no++){
     check();report('فحص الصفحة '+no+' من '+pdf.numPages)
     const page=await pdf.getPage(no)
     let lines=[]
     try{
       const content=await page.getTextContent()
       let items=content.items
       if(page.rotate&&pdfJs.Util){
         const viewport=page.getViewport({scale:1})
         items=items.filter(t=>t.transform).map(t=>{
           const tr=pdfJs.Util.transform(viewport.transform,t.transform)
           return {...t,transform:[tr[0],tr[1],tr[2],tr[3],tr[4],-tr[5]]}
         })
       }
       lines=lib.rows(items)
     }catch(e){check();if(genome)throw e}
     const extracted=genome?[]:lib.fromLines(lines,no,false)
     let scan=forceScan||(genome?lines.join('').trim().length<12:!extracted.some(r=>r.value))
     // Retry OCR when some extracted rows are incomplete, without replacing a better text result.
     if(!genome&&!scan&&extracted.some(r=>!r.value))scan=true
     if(scan){
       let canvas
       try{
         const v=page.getViewport({scale:1}),view=page.getViewport({scale:Math.min(3,2800/Math.max(v.width,v.height))})
         canvas=document.createElement('canvas')
         canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height)
         const ctx=canvas.getContext('2d',{willReadFrequently:true})
         ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
         await page.render({canvas,canvasContext:ctx,viewport:view}).promise
         const scanned=await recognize(canvas,no)
         check()
         if(genome||forceScan||quality(lib.fromLines(scanned,no,true))>quality(extracted)){
           lines=scanned
         }else{
           scan=false
           delete preview[no]
         }
       }catch(e){
         check()
         if(genome||!lines.join('').trim())throw e
         scan=false
         delete preview[no]
       }finally{if(canvas)canvas.width=canvas.height=0}
     }
     record(lines,no,scan)
     page.cleanup()
   }
 }else{
   const error=new Error('unsupported-file');error.name='UnsupportedFile';throw error
 }
 check()
 return {readDate,pages,candidates,unread}
 }finally{
   if(worker){try{await worker.terminate()}catch{}}
   if(task){try{await task.destroy()}catch{}}
 }
 }
 // Fictional text PDF exercises the same import and review flow as a real file.
 function sample(){
 const text=['NABD     /     Example only','Collection date: 2026-10-11','Test                                 Result       Unit             Reference','Vitamin B12                  302          pg/mL           200 - 900','25-OH Vitamin D            18            ng/mL           30 - 80','Ferritin                          12            ng/mL           20 - 300','Hemoglobin                   14.1         g/dL             13 - 17','Magnesium                    1.14        mmol/L          0.7 - 1.05','Potassium                      4.0          mmol/L          3.5 - 5.1','Zinc                               75           ug/dL','Illustrative values only. Never use for clinical decisions.']
 const stream='BT /F1 14 Tf 43 762 Td 36 TL '+text.map(l=>'('+l+') Tj T*').join(' ')+' ET'
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream']
 let pdf='%PDF-1.4\n',index='xref\n0 6\n0000000000 65535 f \n'
 objs.forEach((o,i)=>{index+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'})
 pdf+=index+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF'
 return new File([pdf],'example.pdf',{type:'application/pdf'})
 }
 return {parse,sample,textLines}
})()
