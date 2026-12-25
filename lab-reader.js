globalThis.NabdReader=(()=>{
 const lib=NabdLabCore
 const src=new URL('reader/',location.href).href
 const script=(url)=>new Promise((ok,fail)=>{const el=document.createElement('script');el.onload=ok;el.onerror=fail;el.src=url;document.head.append(el)})
 let pdfJs
 async function parse(file,report,stopped,forceScan=false,genome=false){
 let worker,task,pdf,bilingual=false,preview={},snips={},readDate='',pages=[],candidates=[],unread=[]
 const isImage=file.type.startsWith('image/')
 const check=()=>{if(stopped())throw new Error('cancel')}
 async function recognize(canvas,no){
 check()
 report('قراءة الصورة في الصفحة '+no+' · قد تستغرق أول مرة دقيقة')
 if(!worker){
 if(!window.Tesseract)await script(src+'tesseract.min.js')
 worker=await Tesseract.createWorker('eng',1,{
 workerPath:src+'worker.min.js',workerBlobURL:false,langPath:src.slice(0,-1),corePath:src+'tesseract-core-lstm.wasm.js',
 cacheMethod:'none',errorHandler:()=>{},
 logger:m=>{if(!stopped()&&m.status==='recognizing text')report('قراءة الصورة · '+Math.round(m.progress*100)+'٪')}
 })
 await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 }
 check()
 const take=async()=> (await worker.recognize(canvas,{}, {text:true,blocks:true})).data
 if(bilingual){await worker.reinitialize('eng',1);bilingual=false}
 let data=await take()
 const score=d=>lib.fromLines(d.text.split(/\r?\n/)).reduce((s,r)=>s+1+(lib.status(r)!=='unknown'?2:0),0)
 
 check()
 // Read the same image with the Arabic language pack for mixed-language reports.
 await worker.reinitialize(['eng','ara'],1)
 bilingual=true
 await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 const both=await take()
 if(score(both)>score(data)||(/[\u0621-\u064a]{3}/.test(both.text)&&score(both)===score(data)))data=both
 if(genome)return data.text.split(/\r?\n/)
 preview[no]=canvas.toDataURL('image/jpeg',.86)
 for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){
 const key=lib.clean(l.text)
 if(!lib.lookup(key)||!l.bbox)continue
 const top=Math.max(0,l.bbox.y0-9),bottom=Math.min(canvas.height,l.bbox.y1+9)
 const strip=document.createElement('canvas')
 strip.width=canvas.width;strip.height=bottom-top
 strip.getContext('2d').drawImage(canvas,0,-top)
 snips[no+'|'+key]=strip.toDataURL('image/png')
 }
 return data.text.split(/\r?\n/)
 }
 function record(lines,no,scan){
 if(!readDate)readDate=lib.dateGuess(lines.join(' '))
 const values=genome?[]:lib.fromLines(lines,no,scan)
 if(scan)values.forEach(r=>r.strip=snips[no+'|'+r.source]||'')
 pages.push({no,scan,lines:lines.filter(Boolean),image:preview[no]})
 candidates.push(...values)
 if(!values.length)unread.push(no)
 }
 try{
 if(isImage){
 const pic=await createImageBitmap(file),cv=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(pic.width,pic.height))
 cv.width=pic.width*scale;cv.height=pic.height*scale
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(pic,0,0,cv.width,cv.height);pic.close()
 record(await recognize(cv,1),1,true)
 }else{
 if(!Promise.withResolvers)Promise.withResolvers=()=>{let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no});return {promise,resolve,reject}}
 pdfJs=pdfJs||await import(src+'pdf.js')
 pdfJs.GlobalWorkerOptions.workerSrc=src+'pdf-worker.js'
 task=pdfJs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,standardFontDataUrl:src+'standard_fonts/',enableXfa:false,verbosity:0})
 pdf=await task.promise
 for(let no=1;no<=pdf.numPages;no++){
 check();report('فحص الصفحة '+no+' من '+pdf.numPages)
 const page=await pdf.getPage(no)
 let lines=lib.rows((await page.getTextContent()).items)
 const scan=forceScan||(genome?lines.join("").trim().length<12:!lines.some(t=>lib.lookup(t)&&/\d/.test(t))&&lines.join('').length<220)
 if(scan){
 const v=page.getViewport({scale:1}),view=page.getViewport({scale:Math.min(3,2400/Math.max(v.width,v.height))})
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height)
 await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise
 lines=await recognize(canvas,no);canvas.width=canvas.height=0
 }
 record(lines,no,scan)
 page.cleanup()
 }
 }
 check()
 return {readDate,pages,candidates,unread}
 }finally{
 if(worker)await worker.terminate()
 if(task)await task.destroy()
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
 return {parse,sample}
})()
