/* Stable IDs keep reviewed reports readable. The comprehensive list follows
   https://support.whoop.com/s/article/Advanced-Labs-FAQ
   Other panels: https://shop.whoop.com/us/en/advanced-labs/biomarkers/
   Fasting glucose and unspecified glucose stay separate. CRP and B6 are retained.
   Ranges are never inferred from a marker, the person, or another report. */
globalThis.NabdLabCore=(()=>{
const comprehensive=new Set('alt alb agr alp gap apob ast aip basop baso fbg bun buncr ca co2 cl cholhdl cca cort crea eosp eos eag egfr e2 fer fib4 fsh ftest glob glu hdl hct hb a1c hscrp homa hcy ins iron tsat ldl ldlhdl lpa lh lymphop lympho mch mchc mcv mpv monop mono neutp neut nonhdl osm plt k rbc rdw rem shbg na sii test tsh tghdl bili chol tibc prot tg d wbc'.split(' '))
const groups={vit:'الفيتامينات',iron:'الحديد ومخزونه',cbc:'صورة الدم',min:'المعادن والأملاح',met:'السكر والأيض',lip:'الكوليسترول والدهون',heart:'القلب والالتهاب',kidney:'الكلى',liver:'الكبد والبروتينات',thy:'الغدة الدرقية',horm:'الهرمونات',fat:'الأحماض الدهنية',muscle:'العضلات',screen:'فحوص الكشف المبكر',other:'تحاليل أخرى'}
// ID | category | Arabic label | English label | alternative lab spellings
const definitions=`
ag15|met|أنهيدروغلوكيتول 1,5|1,5-AG|1,5-anhydroglucitol|1,5 AG
adip|met|الأديبونكتين|Adiponectin
lar|met|نسبة الأديبونكتين إلى اللبتين|Adiponectin / Leptin|LAR|adiponectin to leptin ratio|adiponectin leptin ratio
alt|liver|إنزيم الكبد ALT|ALT|alanine aminotransferase|alanine transaminase|sgpt|انزيم ناقلة امين الالانين
alb|liver|الألبومين|Albumin|albumin serum|الالبومين|البومين
agr|liver|نسبة الألبومين إلى الغلوبولين|Albumin / Globulin|A/G ratio|albumin globulin ratio|A/G|alb/glob ratio|نسبه الالبومين للجلوبيولين
alp|liver|الفوسفاتاز القلوي|ALP|alkaline phosphatase|alk phos
gap|min|الفجوة الأيونية|Anion gap|الفجوة الانيونية
amh|horm|الهرمون المضاد لمولر|AMH|anti-mullerian hormone
apob|lip|صميم البروتين الشحمي B|ApoB|apolipoprotein B|apo B|apo B100|apolipoprotein B100
aa|fat|حمض الأراكيدونيك|Arachidonic acid|AA
aaepa|fat|نسبة حمض الأراكيدونيك إلى EPA|AA / EPA|arachidonic acid / EPA|AA EPA ratio
ast|liver|إنزيم الكبد AST|AST|aspartate aminotransferase|aspartate transaminase|SGOT
adma|heart|ثنائي ميثيل الأرجينين غير المتماثل|ADMA|asymmetric dimethylarginine
aip|lip|مؤشر تصلّب الشرايين في البلازما|AIP|atherogenic index of plasma
basop|cbc|نسبة الخلايا القاعدية|Basophils %|basophil %|baso %|bas %|basophils percent
baso|cbc|العدد المطلق للخلايا القاعدية|Basophils absolute|absolute basophils|basophil count|basophils|basophil|baso|الخلايا القاعدية
bun|kidney|نيتروجين اليوريا في الدم|BUN|blood urea nitrogen|urea nitrogen
buncr|kidney|نسبة نيتروجين اليوريا إلى الكرياتينين|BUN / Creatinine|bun / cr|bun creatinine ratio|urea nitrogen / creatinine|bun/creat
cpep|met|الببتيد سي|C-peptide|c peptide
ca|min|الكالسيوم|Calcium|calcium total|total calcium|كالسيوم
co2|min|ثاني أكسيد الكربون الكلي|CO₂|carbon dioxide|tco2|total co2|co2 total|ثاني اكسيد الكربون
cl|min|الكلوريد|Chloride|cl
cholhdl|lip|نسبة الكوليسترول الكلي إلى HDL|Cholesterol / HDL|total cholesterol / hdl|chol / hdl|tc / hdl|chol hdl ratio|cholesterol hdl ratio|cholesterol to HDL ratio
cu|min|النحاس|Copper|serum copper|cu
cca|min|الكالسيوم المصحّح|Corrected calcium|adjusted calcium|calcium corrected|calcium adjusted|calcium, corrected|albumin corrected calcium|الكالسيوم المعدل
cort|horm|الكورتيزول|Cortisol|كورتيزول
ck|muscle|إنزيم كرياتين كيناز|CK|creatine kinase|creatine phosphokinase|CPK|انزيم العضلات
crea|kidney|الكرياتينين|Creatinine|serum creatinine|كرياتينين
cys|kidney|السيستاتين C|Cystatin C|cystatin-c
egfrc|kidney|الترشيح الكلوي بالسيستاتين C|Cystatin C eGFR|egfr cystatin c|egfr (cystatin c)|egfrcys|egfr by cystatin c|cystatin c gfr
dheas|horm|كبريتات ديهيدرو إيبي أندروستيرون|DHEA-S|dheas|dehydroepiandrosterone sulfate|dhea sulfate
dht|horm|ثنائي هيدروتستوستيرون|DHT|dihydrotestosterone
dha|fat|حمض الدوكوساهيكسانويك|DHA|docosahexaenoic acid
dpa|fat|حمض الدوكوسابنتانويك|DPA|docosapentaenoic acid
epa|fat|حمض الإيكوسابنتانويك|EPA|eicosapentaenoic acid
eosp|cbc|نسبة الخلايا الحمضية|Eosinophils %|eosinophil %|eos %|eosin %|eosinophils percent|نسبة الحمضات
eos|cbc|العدد المطلق للخلايا الحمضية|Eosinophils absolute|absolute eosinophils|eosinophil count|eosinophils|eosinophil|eos|الحمضات|الخلايا الحمضية
eag|met|متوسط السكر التقديري|eAG|estimated average glucose|estimated avg glucose|متوسط الجلوكوز التقديري
egfr|kidney|معدل الترشيح الكلوي التقديري|eGFR|estimated glomerular filtration rate|gfr|الترشيح الكلوي|معدل الترشيح الكبيبي
e2|horm|الإستراديول|Estradiol|oestradiol|E2
fer|iron|مخزون الحديد|Ferritin|serum ferritin|فيريتين|الفيريتين|الفرتين
fib4|liver|مؤشّر تليّف الكبد|FIB-4|fib4|fibrosis-4 index
fol|vit|الفولات|Folate · B9|folic acid|folate|vitamin b9|b9|حمض الفوليك|فولات|فيتامين ب9
fsh|horm|الهرمون المنبّه للجريبات|FSH|follicle stimulating hormone
ft3|thy|ثلاثي يودوثيرونين الحر|Free T3|ft3|free triiodothyronine|t3 free|T3 الحر
ft4|thy|الثيروكسين الحر|Free T4|ft4|free thyroxine|t4 free|T4 الحر
ftest|horm|التستوستيرون الحر|Free testosterone|testosterone free|testosterone, free|التستستيرون الحر
fruc|met|الفركتوزامين|Fructosamine
galleri|screen|فحص غاليري للكشف المبكر عن عدة سرطانات|Galleri|فحص غاليري
ggt|liver|إنزيم غاما غلوتاميل ترانسفيراز|GGT|gamma glutamyl transferase|gamma gt|ggtp
glob|liver|الغلوبولين|Globulin|calculated globulin|الجلوبيولين|الجلوبولين
glu|met|سكر الدم|Glucose|blood sugar|blood glucose|random glucose|RBS|جلوكوز|غلوكوز|الجلوكوز|الغلوكوز
hdl|lip|الكوليسترول النافع|HDL|HDL cholesterol|HDL-C|الكولسترول النافع
hdll|lip|جزيئات HDL الكبيرة|HDL large|large hdl
hct|cbc|الهيماتوكريت|Hematocrit|haematocrit|hct|pcv|هيماتوكريت
hb|cbc|الهيموغلوبين|Hemoglobin|haemoglobin|hgb|hb|هيموغلوبين|الهيموجلوبين|هيموجلوبين|خضاب الدم
a1c|met|السكر التراكمي|HbA1c|hb a1c|a1c|glycated hemoglobin|glycated haemoglobin|hemoglobin a1c|haemoglobin a1c|الهيموغلوبين السكري
hscrp|heart|البروتين المتفاعل C عالي الحساسية|hs-CRP|high sensitivity C reactive protein|high sensitive crp|hscrp|cardiac crp|crp high sensitivity|crp, high sensitivity|crp hs|البروتين المتفاعل عالي الحساسية
homa|met|مؤشّر مقاومة الإنسولين|HOMA-IR|homair|مقاومة الانسولين
hcy|heart|الهوموسيستين|Homocysteine|hcy
igf|horm|عامل النمو الشبيه بالإنسولين 1|IGF-1|igf1|insulin like growth factor 1
ins|met|الإنسولين|Insulin|fasting insulin|انسولين
iod|min|اليود|Iodine
iron|iron|الحديد|Iron|serum iron|iron serum|الحديد في الدم
tsat|iron|تشبّع الترانسفيرين|TSAT|transferrin saturation|transferrin sat|iron % saturation|iron saturation|iron sat|iron saturation %|نسبة تشبع الحديد|تشبع الحديد
ldl|lip|الكوليسترول الضار|LDL|LDL cholesterol|LDL-C|الكولسترول الضار
ldlm|lip|جزيئات LDL المتوسطة|LDL medium|medium ldl
ldlp|lip|عدد جزيئات LDL|LDL particle number|ldl-p|ldl particles
ldlpattern|lip|نمط جزيئات LDL|LDL pattern|نمط LDL
ldlsize|lip|حجم ذروة جزيئات LDL|LDL peak size|ldl size
ldls|lip|جزيئات LDL الصغيرة|LDL small|small ldl
ldlhdl|lip|نسبة LDL إلى HDL|LDL / HDL|ldl cholesterol / hdl|ldl-c/hdl-c|ldl hdl ratio|ldl to hdl ratio
lept|met|اللبتين|Leptin
la|fat|حمض اللينوليك|Linoleic acid
lpa|lip|البروتين الشحمي (أ)|Lipoprotein (a)|Lipoprotein(a)|lp(a)|lp a|lipoprotein a
lppla|heart|الفوسفوليباز المرتبط بالبروتينات الشحمية|Lp-PLA₂|lppla2|lipoprotein associated phospholipase A2
lh|horm|الهرمون الملوتن|LH|luteinizing hormone|luteinising hormone
lymphop|cbc|نسبة الخلايا اللمفاوية|Lymphocytes %|lymphocyte %|lym %|lymph %|lymphocytes percent|نسبة اللمفاويات
lympho|cbc|العدد المطلق للخلايا اللمفاوية|Lymphocytes absolute|absolute lymphocytes|lymphocyte count|lymphocytes|lymphocyte|lym|lymph|اللمفاويات|الخلايا اللمفاوية
mg|min|المغنيسيوم|Magnesium|مغنيسيوم|مغنسيوم|المغنسيوم
mch|cbc|متوسط هيموغلوبين الكريّة|MCH|mean corpuscular hemoglobin|mean corpuscular haemoglobin|هيموغلوبين الكرية
mchc|cbc|تركيز الهيموغلوبين بالكريّة|MCHC|mean corpuscular hemoglobin concentration|mean corpuscular haemoglobin concentration
mcv|cbc|متوسط حجم الكريّة|MCV|mean corpuscular volume|حجم الكرية
mpv|cbc|متوسط حجم الصفائح|MPV|mean platelet volume|متوسط حجم الصفائح الدموية
monop|cbc|نسبة الخلايا الوحيدة|Monocytes %|monocyte %|mono %|mon %|monocytes percent|نسبة الوحيدات
mono|cbc|العدد المطلق للخلايا الوحيدة|Monocytes absolute|absolute monocytes|monocyte count|monocytes|monocyte|mono|الوحيدات|الخلايا الوحيدة
mpo|heart|إنزيم الميالوبيروكسيداز|MPO|myeloperoxidase
neutp|cbc|نسبة العدلات|Neutrophils %|neutrophil %|neut %|neu %|neutrophils percent
neut|cbc|العدد المطلق للعدلات|Neutrophils absolute|absolute neutrophils|absolute neutrophil count|neutrophil count|neutrophils|neutrophil|neut|neu|anc|العدلات
nonhdl|lip|الكوليسترول غير المرتبط بـ HDL|Non-HDL cholesterol|non-hdl|non-hdl-c|الكوليسترول غير النافع
om3|fat|مجموع أوميغا 3|Omega-3 total|total omega 3|omega 3|اوميغا 3|اوميجا 3
om6|fat|مجموع أوميغا 6|Omega-6 total|total omega 6|omega 6|اوميغا 6|اوميجا 6
omratio|fat|نسبة أوميغا 6 إلى أوميغا 3|Omega-6 / Omega-3|omega 6 to omega 3 ratio|omega-6:omega-3|اوميغا 6 / اوميغا 3
osm|min|أسمولالية البلازما|Osmolality|plasma osmolality|plasma osmolaity|serum osmolality|الاسمولالية
phos|min|الفوسفور|Phosphorus|phosphate|phosphorous|الفوسفات|الفسفور
plt|cbc|الصفائح الدموية|Platelets|platelet count|plt|الصفائح
k|min|البوتاسيوم|Potassium|بوتاسيوم
prog|horm|البروجسترون|Progesterone
prl|horm|البرولاكتين|Prolactin|prl|هرمون الحليب
psap|screen|نسبة مستضد البروستاتا الحر|Free PSA %|psa %, free|psa % free|% free psa|psa free %|psa, % free|psa free/total|psa free percent
psaf|screen|مستضد البروستاتا الحر|Free PSA|psa free|psa, free|fpsa|free prostate specific antigen
psa|screen|مستضد البروستاتا الكلي|Total PSA|psa total|psa, total|psa|prostate specific antigen|tpsa
rbc|cbc|كريات الدم الحمراء|RBC|red blood cell count|red blood cells|red cell count|خلايا الدم الحمراء
rdw|cbc|تفاوت حجم الكريات الحمراء|RDW|red cell distribution width|red blood cell distribution width|تفاوت حجم الكريات
rem|lip|الكوليسترول المتبقّي|Remnant cholesterol|cholesterol remnant
ret|cbc|عدد الخلايا الشبكية|Reticulocyte count|reticulocytes|retic count|retic|ret|الخلايا الشبكية
ri|cbc|مؤشّر الخلايا الشبكية|Reticulocyte index|retic index|ri
se|min|السيلينيوم|Selenium|سيلينيوم
shbg|horm|الغلوبولين الرابط للهرمونات الجنسية|SHBG|sex hormone binding globulin
na|min|الصوديوم|Sodium|na
sdma|kidney|ثنائي ميثيل الأرجينين المتماثل|SDMA|symmetric dimethylarginine
sii|heart|مؤشّر الالتهاب المناعي الجهازي|SII|systemic immune inflammation index
tpo|thy|الأجسام المضادة لبيروكسيداز الدرقية|TPOAb|anti TPO|TPO antibodies|thyroid peroxidase antibodies|tpo ab
tsh|thy|الهرمون المنبّه للدرقية|TSH|thyroid stimulating hormone|منبه الدرقية|هرمون الغدة الدرقية
bili|liver|البيليروبين الكلي|Total bilirubin|bilirubin total|bilirubin, total|tbil|t bili
chol|lip|الكوليسترول الكلي|Total cholesterol|cholesterol total|cholesterol|الكولسترول|الكوليسترول|الكولسترول الكلي
tibc|iron|القدرة الكلية لارتباط الحديد|TIBC|total iron binding capacity|iron binding capacity|قدرة ارتباط الحديد
prot|liver|البروتين الكلي|Total protein|protein total|protein, total
test|horm|التستوستيرون الكلي|Total testosterone|testosterone, total|testosterone total|testosterone|التستوستيرون|التستستيرون
tg|lip|الدهون الثلاثية|Triglycerides|triglyceride|tg|trig
tghdl|lip|نسبة الدهون الثلاثية إلى HDL|Triglycerides / HDL|tg / hdl|trig / hdl|triglyceride / hdl|triglycerides to hdl ratio|tg hdl ratio
ua|kidney|حمض اليوريك|Uric acid|urate|حمض البول
b12|vit|فيتامين B12|Vitamin B12|b12|b 12|vit b12|vit. b12|cobalamin|فيتامين ب12|فيتامين ب 12
d|vit|فيتامين D|25-OH Vitamin D|vitamin d|vit d|vit. d|vitamin d3|vitamin d2|25(oh)d|25 hydroxyvitamin d|25 hydroxy vitamin d|calcidiol|فيتامين د|فيتامين د3
wbc|cbc|كريات الدم البيضاء|WBC|white blood cells|white blood cell count|white cell count|خلايا الدم البيضاء
zn|min|الزنك|Zinc|zn|زنك
fbg|met|سكر الدم الصائم|Fasting glucose|fasting blood glucose|blood fasting glucose|glucose fasting|glucose, fasting|fasting plasma glucose|fasting blood sugar|fbs|fbg|fpg|سكر صائم|السكر الصائم|سكر الدم صائم
crp|heart|البروتين المتفاعل C|CRP|c reactive protein|البروتين المتفاعل
b6|vit|فيتامين B6|Vitamin B6|b6|pyridoxine|فيتامين ب6|فيتامين ب 6
`.trim().split('\n')

const clean=s=>String(s??'').normalize('NFKC').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g,x=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/٫/g,'.').replace(/٪/g,'%').replace(/[‎‏‪-‮⁦-⁩]/g,'').replace(/[–—−‑‒‐]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/\s+/g,' ').trim()
const norm=s=>clean(s).replace(/[أآإ]/g,'ا').replace(/ة/g,'ه').replace(/[ً-ٟـ]/g,'')
const searchKey=s=>norm(s).toLowerCase().replace(/[\s().,·:/_-]+/g,'')
const matches=(m,s)=>!searchKey(s)||(m.search||[searchKey(m.ar)]).some(v=>v.includes(searchKey(s)))
const escape=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
const pattern=s=>escape(s).replace(/\s*([/%])\s*/g,'\\s*$1\\s*').replace(/\\\(/g,'\\s*\\(').replace(/[- ]+/g,'[-\\s]+')
const diff={baso:'basop',eos:'eosp',lympho:'lymphop',mono:'monop',neut:'neutp',psaf:'psap'}
const short={ca:'ca',mg:'mg',k:'k'}
const catalog=definitions.map(line=>{
 const [id,group,ar,en,...other]=line.split('|')
 const names=[...new Set([ar,en,...other].map(norm))].sort((a,b)=>b.length-a.length)
 const re=new RegExp('(?<![\\p{L}\\d])(?:'+names.map(pattern).join('|')+')(?![\\p{L}\\d])','iu')
 const textOnly=id==='galleri'||id==='ldlpattern'
 return {id,group,ar,en,re,textOnly,panel:comprehensive.has(id),search:[...names,short[id]||''].map(searchKey)}
})
const byId=new Map(catalog.map(m=>[m.id,m]))
const order=Object.keys(groups)
catalog.sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group)||(a.id==='b12'?-1:b.id==='b12'?1:0))
function identify(s){
 const line=norm(s)
 if(!line||line.length>500)return
 const abbr=line.match(/^(mg|ca|k)(?=\s*[:=]?\s*(?:[<>]?\s*\d|$))/i)
 if(abbr)return {marker:byId.get(abbr[1].toLowerCase()),rest:line.slice(abbr[0].length),label:abbr[0]}
 let winner,hit
 // Pick the most specific name at the first label, e.g. LDL/HDL before LDL.
 for(const m of catalog){
  const a=m.re.exec(line)
  if(a&&(!hit||a.index<hit.index||a.index===hit.index&&a[0].length>hit[0].length)){
   hit=a;winner=m
  }
 }
 if(!hit)return
 if(diff[winner.id]&&line.includes('%')&&!/absolute|\babs\b|المطلق|#/i.test(line))winner=byId.get(diff[winner.id])
 const rest=line.slice(0,hit.index)+' '+line.slice(hit.index+hit[0].length)
 return {marker:winner,rest,label:hit[0]}
}
const lookup=s=>identify(s)?.marker

const unitKey=s=>clean(s).replace(/[µμ]/g,'u').replace(/\s/g,'').replace(/l$/,'L')
const N='(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)'
const interval=N+'\\s*(?:-|to|الى|إلى)\\s*'+N
const bounds=new RegExp('^('+N+')\\s*(?:-|to|الى|إلى)\\s*('+N+')$','i')
const single=new RegExp('^(<=|>=|<|>)\\s*('+N+')$')
function parseRange(r){
 const ref=clean(r)
 let m=ref.match(bounds)
 if(m&&+m[1]<+m[2]&&Number.isFinite(+m[2]))return {min:+m[1],max:+m[2]}
 m=ref.match(single)
 if(m&&Number.isFinite(+m[2]))return m[1][0]==='<'?{max:+m[2],strict:m[1]==='<'}:{min:+m[2],strict:m[1]==='>'}
 return null
}
const exact=new RegExp('^'+N+'$')
function status(r){
 if(byId.get(r.id)?.textOnly)return 'unknown'
 const ref=parseRange(r.ref),v=clean(r.value)
 if(!ref||!clean(r.unit)||!exact.test(v)||!Number.isFinite(+v))return 'unknown'
 if(+v<ref.min||(ref.strict&&+v===ref.min))return 'low'
 if(+v>ref.max||(ref.strict&&+v===ref.max))return 'high'
 return 'in'
}
const units=/(?:mL\s*\/\s*min(?:\s*\/\s*1[.]73\s*m\^?2)?|mOsm(?:ol)?\s*\/\s*(?:kg|L)|(?:nmol|umol|μmol)\s*\/\s*min\s*\/\s*mL|(?:[x×]\s*)?10\s*(?:\^|\*\*)?\s*(?:12|9|6|3)\s*\/\s*[uµμ]?L|(?:[mnpfukµμ]?g|[mnpfukµμ]?mol|[mµμu]?iu|[mµμu]?U|[mµμu]?eq|cells|[mµμu]?L|[kM])\s*(?:\/|per)\s*(?:[dmuµμ]?L|mm3)|\b(?:pg|fL|mmol\/mol|nm|angstroms?)\b|Å|%|(?:ملغ|نانوغرام|مجم|غم|ميكروغرام|غرام)\s*\/\s*(?:مل|دل|لتر))/gi
function parseLine(source){
 const line=clean(source)
 if(!line||line.length>340)return
 const match=identify(line)
 if(!match)return
 const {marker,label}=match
 const id=marker.id
 let body=match.rest.trim()
 if(marker.textOnly){
  if(!body)return
  const pattern=id==='ldlpattern'&&body.match(/^[:\s]*(A|B|A\/B|I)$/i)
  return {id,value:pattern?pattern[1]:'',unit:'',ref:'',source:line,flag:'',uncertain:true}
 }
 if(!/\d/.test(body))return
 if(id==='d')body=body.replace(/\b25\s*[- ]?(?:\(\s*oh\s*\)|0*oh|hydroxy)\s*(?:vitamin\s*)?d?[23]?\b/ig,' ').replace(/\b(?:vitamin d[23]?|25[- ]?oh)\b/ig,' ')
 // Remove a repeated abbreviation, e.g. "Free T4 (FT4)", never a result digit.
 body=body.replace(/\((?:hb\s?a1c|ft[34]|[et][234]|(?:vitamin )?b(?:9|12)|1,5-ag|lp-pla2|aa\s*\/\s*epa|igf-1|fib-4)\)/ig,' ')
 if(id==='fbg')body=body.replace(/\(needed for homa-ir\)/ig,' ')
 if(id==='egfr'||id==='egfrc')body=body.replace(/\bckd[- ]epi(?:\s+20(?:09|12|21))?\b/ig,' ')
 body=body.replace(/,(?!\d)/g,' ')
 const u=[...body.matchAll(units)]
 body=body.replace(units,' ')
 const rangeRe=new RegExp(interval,'gi')
 const ranges=body.match(rangeRe)||[]
 let ref=ranges.length===1?ranges[0]:''
 body=body.replace(rangeRe,' ')
 const results=body.match(new RegExp('(?:[<>]=?\\s*)?'+N,'g'))||[]
 if(!ranges.length&&results.length===2&&single.test(results[1])&&(u.length||label.includes('%'))&&
  (!u.length||norm(line).indexOf(results[1],norm(line).indexOf(u[0][0]))!==-1))ref=results.pop()
 const percent=Object.values(diff).includes(id)
 const unit=u.length===1?u[0][0].replace(/\s/g,''):u.length===0&&label.includes('%')&&percent?'%':''
 const uncertain=/[,٬]|\d\s*\/\s*\d|\b(?:negative|positive|urine|urinary)\b|\d\s*:\s*\d|(?:^|\s)-\s*\d/i.test(body)
  ||ranges.length>1||results.length!==1||u.length>1
  ||(id==='d'&&/1\s*,\s*25|1,25|\b(?:d2|d3)\b.+\b(?:d2|d3)\b/i.test(line))
  ||(id==='ca'&&/corrected|adjusted|ionized|متاين/i.test(norm(line)))
  ||(percent&&unit!==''&&unit!=='%')||(diff[id]&&unit==='%')
  ||(/\bratio\b/i.test(body)&&!['lar','aaepa','agr','buncr','cholhdl','ldlhdl','tghdl','omratio','psap'].includes(id))
 if(!results.length&&!ref)return
 const value=uncertain?'':results[0]||''
 const flag=/(?:^|\s)(?:H|high|مرتفع)(?:\s|$)/i.test(body)?'high':/(?:^|\s)(?:L|low|منخفض)(?:\s|$)/i.test(body)?'low':''
 return {id,value,unit,ref:uncertain?'':ref,source:line,flag,uncertain}
}
function rows(items){
 const lines=[]
 for(const t of items.filter(t=>t.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5])){
  const y=t.transform[5],line=lines.at(-1)
  if(!line||Math.abs(line.y-y)>Math.max(1.7,Math.min(4,t.height*.3)))lines.push({y,items:[t]})
  else line.items.push(t)
 }
 return lines.map(l=>l.items.sort((a,b)=>a.transform[4]-b.transform[4]).map(x=>x.str.trim()).join(' '))
}
const fromLines=(lines,page=1,scan=false)=>lines.map(parseLine).filter(Boolean).map(r=>{
 const ref=parseRange(r.ref)
 // Missing decimal points on scans can shift an interval by an order of magnitude.
 if(scan&&ref&&(+r.value>0)&&((ref.min>0&&ref.min/+r.value>=4)||(ref.max>0&&+r.value/ref.max>=4))){
 r.ref='';r.uncertain=true
 }
 return {...r,page,scan}
})
function dateGuess(text){
 const m=clean(text).match(/(?:collection date|date of collection|collected(?: on)?|sample date|تاريخ (?:الفحص|سحب العينة|جمع العينة))\s*[:.-]?\s*(20\d\d)[-\/](\d\d)[-\/](\d\d)/i)
 return m?m.slice(1,4).join('-'):''
}
return {catalog,groups,matches,clean,norm,lookup,parseRange,status,unitKey,parseLine,rows,fromLines,dateGuess}
})()
