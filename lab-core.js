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


// Additional names and tests. Existing IDs remain unchanged for saved reports.
const extraAliases={
alt:['ALT (SGPT)','alanine aminotransferase (ALT)','alanine transaminase (ALT)','الانين ترانس امينيز','ناقلة أمين الألانين','إنزيم ALT'],
ast:['AST (SGOT)','aspartate aminotransferase (AST)','إنزيم AST'],
alb:['albumin, serum','serum albumin','الألبومين في الدم'],
alp:['alkaline phosphatase (ALP)','ALK phosphatase','الفوسفاتاز القلوية'],
bili:['bilirubin','total bilirubin (TBil)','bilirubin total','البيليروبين','البيليروبين الكلي','صفراء الدم'],
prot:['protein, total','total serum protein','البروتين الكلي','مجموع البروتين'],
glob:['globulin, total','total globulin','الغلوبولين'],
ggt:['gamma-glutamyl transpeptidase','gamma glutamyl transpeptidase','γ-GT','GGT (gamma GT)','جاما جي تي'],
wbc:['white blood cell','white blood cells count','total white blood cells','leukocytes','leucocytes','total leukocyte count','total leucocyte count','TLC','WBC count','كريات الدم البيضاء','خلايا الدم البيضاء','عدد كريات الدم البيضاء','الكريات البيضاء'],
rbc:['red blood cell','erythrocytes','RBC count','كريات الدم الحمراء','عدد كريات الدم الحمراء','الكريات الحمراء'],
hb:['haemoglobin (Hb)','hemoglobin (Hgb)','hemoglobin, blood','الهيموغلوبين','الهيموجلوبين','نسبة الهيموجلوبين','خضاب الدم'],
hct:['packed cell volume','hematocrit (HCT)','الهيماتوكريت','الهيماتوكريت','مكداس الدم'],
plt:['platelet','platelets count','PLT count','thrombocytes','الصفائح الدموية','عدد الصفائح الدموية'],
rdw:['RDW-CV','RDW CV','RDW (%)'],
mcv:['MCV (mean corpuscular volume)'],
neutp:['% neutrophils','neutrophils (%)','neutrophils percent','neutrophils percentage','% neut','neutrophils auto %','نسبة العدلات','نسبة الخلايا المتعادلة'],
neut:['neutrophils abs','neut abs','absolute neut','neutrophils #','neut #','neutrophils auto abs','الخلايا المتعادلة','العدلات المطلقة'],
lymphop:['% lymphocytes','lymphocytes (%)','lymphocytes percentage','% lymph','lymphocytes auto %','نسبة الخلايا اللمفاوية'],
lympho:['lymphocytes abs','lymph abs','absolute lymph','lymphocytes #','lymph #','اللمفاويات المطلقة'],
monop:['% monocytes','monocytes (%)','monocytes percentage','% mono','نسبة الخلايا الوحيدة'],
mono:['monocytes abs','mono abs','monocytes #','mono #'],
eosp:['% eosinophils','eosinophils (%)','eosinophils percentage','% eos','نسبة الحمضات'],
eos:['eosinophils abs','eos abs','eosinophils #','eos #'],
basop:['% basophils','basophils (%)','basophils percentage','% baso','نسبة القاعدية'],
baso:['basophils abs','baso abs','basophils #','baso #'],
a1c:['HbAlc','HbAIc','HbAIC','HBA1C','glycosylated hemoglobin','glycosylated haemoglobin','glycated Hb','glycosylated Hb','Hb A1c (NGSP)','hemoglobin A1c (HbA1c)','A1c (HbA1c)','السكر التراكمي','السكري التراكمي','السكر التراكمي HbA1c','الهيموجلوبين السكري','الهيموغلوبين السكري','نسبة السكر التراكمي','السكر التراكمي في الدم'],
glu:['glucose, random','random blood glucose','random blood sugar','blood glucose, random','glucose random','glucose, serum','glucose serum','glucose, plasma','serum glucose','plasma glucose','glucose level','سكر الدم','السكر في الدم','نسبة السكر','سكر الدم العشوائي','السكر العشوائي','الجلوكوز العشوائي'],
fbg:['glucose, fasting','glucose (fasting)','fasting serum glucose','fasting plasma glucose (FPG)','blood glucose fasting','glucose fasting (FBS)','السكر الصائم','سكر الدم الصائم','سكر صايم','السكر الصايم','الجلوكوز الصائم','تحليل السكر الصائم'],
chol:['cholesterol, total','cholesterol total','total chol','CHOL','الكوليسترول الكلي','الكولسترول الكلي','الكوليسترول','الكولسترول','مجموع الكوليسترول'],
hdl:['cholesterol, HDL','cholesterol HDL','HDL-cholesterol','high density lipoprotein','high-density lipoprotein cholesterol','high density lipoprotein cholesterol','الكوليسترول النافع','الكوليسترول الحميد','البروتين الدهني عالي الكثافة'],
ldl:['cholesterol, LDL','cholesterol LDL','LDL-cholesterol','low density lipoprotein','low-density lipoprotein cholesterol','low density lipoprotein cholesterol','LDL calculated','LDL calc','LDL (calculated)','calculated LDL','LDL direct','direct LDL','LDL cholesterol calculated','LDL cholesterol, calculated','LDL cholesterol direct','الكوليسترول الضار','الكوليسترول الخبيث','البروتين الدهني منخفض الكثافة'],
nonhdl:['non HDL cholesterol','non-HDL cholesterol','cholesterol non HDL','الكوليسترول غير النافع'],
tg:['triglycerides, serum','serum triglycerides','triglyceride (TG)','TRI','الدهون الثلاثية','الشحوم الثلاثية'],
crea:['creatinine, serum','creatinine serum','serum creatinine (Cr)','CREA','الكرياتينين','كرياتينين الدم'],
bun:['urea nitrogen, blood','blood urea nitrogen (BUN)','نيتروجين اليوريا'],
egfr:['estimated GFR','eGFR (CKD-EPI)','eGFR CKD-EPI','GFR estimated','eGFR non-African American','eGFR African American','معدل الترشيح الكبيبي','معدل الترشيح الكلوي'],
ua:['uric acid, serum','serum uric acid','حمض اليوريك','حمض البوليك'],
na:['sodium, serum','sodium (Na)','الصوديوم'],
k:['potassium, serum','potassium (K)','البوتاسيوم'],
cl:['chloride, serum','الكلوريد','الكلور'],
ca:['calcium, serum','calcium, total','serum calcium','الكالسيوم','الكالسيوم الكلي'],
mg:['magnesium, serum','المغنيسيوم','الماغنيسيوم','المغنيزيوم'],
phos:['phosphorus, serum','inorganic phosphorus','الفوسفور','الفسفور'],
co2:['carbon dioxide, total','CO2, total','ثاني أكسيد الكربون'],
iron:['iron, serum','iron, total','total iron','serum iron (Fe)','الحديد','حديد الدم','الحديد في الدم'],
fer:['ferritin, serum','الفيريتين','الفريتين','فيريتين','مخزون الحديد'],
tibc:['total iron-binding capacity','iron binding capacity, total','TIBC (total iron binding capacity)'],
tsat:['% iron saturation','% transferrin saturation','transferrin saturation (%)','iron saturation (%)','تشبع الترانسفيرين'],
d:['25-hydroxyvitamin D3','25-hydroxyvitamin D2','25-hydroxy vitamin D3','25-OH vitamin D3','25-OH vitamin D2','25(OH) vitamin D','25(OH)D3','vitamin D, 25-hydroxy','vitamin D 25-hydroxy','vitamin D, 25 hydroxy','vitamin D (25-OH)','vitamin D 25-OH','vitamin D, 25-OH','vitamin D total','total vitamin D','vitamin D, total','25 hydroxyvitamin D total','25-hydroxy cholecalciferol','25-hydroxycholecalciferol','vitamin D3, 25-hydroxy','calcidiol (25-OH vitamin D)','فيتامين د','فيتامين دال','فيتامين D','فيتامين دي','فيتامين د ٣','فيتامين D3'],
b12:['vitamin B-12','vitamin B 12','cyanocobalamin','B12, serum','فيتامين ب١٢','فيتامين بي 12','فيتامين بي12','فيتامين B12','الكوبالامين'],
fol:['folate, serum','serum folate','folic acid, serum','حمض الفوليك'],
tsh:['thyrotropin','TSH, 3rd generation','TSH 3rd generation','TSH ultrasensitive','thyroid-stimulating hormone','الهرمون المنبه للغدة الدرقية','الغدة الدرقية TSH','هرمون TSH'],
ft3:['triiodothyronine, free','free triiodothyronine (FT3)','T3, free','ثلاثي يودوثيرونين الحر'],
ft4:['thyroxine, free','free thyroxine (FT4)','T4, free','الثيروكسين الحر','هرمون T4 الحر'],
crp:['C-reactive protein (CRP)','CRP quantitative','C reactive protein, quantitative','البروتين المتفاعل سي','البروتين التفاعلي C','البروتين سي التفاعلي'],
hscrp:['high-sensitivity CRP','high sensitivity CRP','hs CRP','C-reactive protein, high sensitivity','CRP, cardiac','البروتين المتفاعل عالي الحساسية'],
ins:['insulin, fasting','insulin fasting','الإنسولين','الانسولين الصائم'],
test:['testosterone, total','التستوستيرون الكلي'],
cort:['cortisol, serum','الكورتيزول'],
zn:['الزنك'],
ck:['creatine kinase (CK)','CK total','total CK']
};
const extraDefinitions=`
urea|kidney|اليوريا|Urea|blood urea|serum urea|urea, serum|اليوريا|يوريا
dbili|liver|البيليروبين المباشر|Direct bilirubin|bilirubin direct|bilirubin, direct|conjugated bilirubin|البيليروبين المباشر
ibili|liver|البيليروبين غير المباشر|Indirect bilirubin|bilirubin indirect|bilirubin, indirect|unconjugated bilirubin|البيليروبين غير المباشر
vldl|lip|كوليسترول VLDL|VLDL cholesterol|VLDL|VLDL-C
t3|thy|ثلاثي يودوثيرونين الكلي|Total T3|T3|triiodothyronine|TT3|T3 total
t4|thy|الثيروكسين الكلي|Total T4|T4|thyroxine|TT4|T4 total
esr|heart|سرعة ترسب الدم|ESR|erythrocyte sedimentation rate|sed rate|sedimentation rate|سرعة الترسيب|سرعة ترسيب الدم
transferrin|iron|الترانسفيرين|Transferrin|الترانسفيرين
uibc|iron|القدرة غير المشبعة لارتباط الحديد|UIBC|unsaturated iron binding capacity
ica|min|الكالسيوم المتأين|Ionized calcium|calcium ionized|calcium, ionized|الكالسيوم المتأين
rdwsd|cbc|تفاوت حجم الكريات الحمراء SD|RDW-SD|RDW SD
pct|cbc|حجم الصفائح الدموية|Plateletcrit|PCT
pdw|cbc|تفاوت حجم الصفائح|PDW|platelet distribution width
ldh|liver|نازعة هيدروجين اللاكتات|LDH|lactate dehydrogenase|lactic dehydrogenase
ppglu|met|سكر الدم بعد الأكل|Postprandial glucose|glucose postprandial|glucose, postprandial|2 hour glucose|glucose 2 hour|سكر بعد الأكل|السكر بعد الأكل
bicarb|min|البيكربونات|Bicarbonate|HCO3|البيكربونات
ckmb|heart|إنزيم القلب CK-MB|CK-MB|CK MB|creatine kinase MB
troponini|heart|التروبونين I|Troponin I|hs-troponin I|high sensitivity troponin I
troponint|heart|التروبونين T|Troponin T|hs-troponin T|high sensitivity troponin T
vita|vit|فيتامين A|Vitamin A|retinol|فيتامين أ
vite|vit|فيتامين E|Vitamin E|فيتامين هـ
amylase|liver|الأميليز|Amylase|الأميليز
lipase|liver|الليبيز|Lipase|الليباز
pt|cbc|زمن البروثرومبين|Prothrombin time|PT|زمن البروثرومبين
inr|cbc|النسبة المعيارية الدولية|INR|international normalized ratio
aptt|cbc|زمن الثرومبوبلاستين الجزئي|aPTT|PTT|activated partial thromboplastin time
fibrinogen|cbc|الفيبرينوجين|Fibrinogen|الفيبرينوجين
nrbc|cbc|كريات الدم الحمراء المنواة|NRBC|nucleated red blood cells
dhea|horm|ديهيدرو إيبي أندروستيرون|DHEA
pth|horm|هرمون جارات الدرقية|PTH|parathyroid hormone
prolactin_unused|other|غير مستخدم|__unused_marker__
`.trim().split('\n').filter(l=>!l.startsWith('prolactin_unused|'));

for(const line of extraDefinitions)definitions.push(line);
for(let i=0;i<definitions.length;i++){
 const id=definitions[i].split('|')[0];
 if(extraAliases[id])definitions[i]+='|'+extraAliases[id].join('|');
}

const superscript={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'}
const clean=s=>String(s??'').replace(/10\s*([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,e)=>'10^'+[...e].map(c=>superscript[c]).join('')).normalize('NFKC')
 .replace(/&nbsp;/gi,' ').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&amp;/gi,'&')
 .replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g,x=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(x))
 .replace(/٫/g,'.').replace(/٪/g,'%').replace(/[‎‏؜‪-‮⁦-⁩\u200b\ufeff]/g,'')
 .replace(/[–—−‑‒‐]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/[µμ]/g,'μ').replace(/\s+/g,' ').trim()
const norm=s=>clean(s).replace(/[أآإ]/g,'ا').replace(/ة/g,'ه').replace(/[ى]/g,'ى').replace(/[ً-ٟـ]/g,'')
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
const family=id=>diff[id]||Object.keys(diff).find(k=>diff[k]===id)||id
const sameMarker=(a,b)=>a===b||family(a)===family(b)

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

const denom='(?:mcL|μL|uL|dL|mL|L|mm3|mm\\^3|cmm|cumm|µl)'
const unitBody=[
 'mL\\s*/\\s*min(?:\\s*/\\s*(?:1[.]73\\s*)?m\\s*(?:\\^?2)?|\\s*/\\s*1[.]73)?',
 'mOsm(?:ol)?\\s*/\\s*(?:kg|L)',
 '(?:nmol|umol|μmol|mcMol)\\s*/\\s*min\\s*/\\s*mL',
 '(?:[x×*]\\s*)?10\\s*(?:\\^|\\*\\*|\\*|E|e)\\s*(?:12|11|9|6|3)\\s*/\\s*'+denom,
 '(?:[x×*]\\s*)?10\\s*(?:12|9|6|3)\\s*/\\s*'+denom,
 '(?:x\\s*)?(?:1000|1,000)\\s*/\\s*'+denom,
 '(?:thou(?:sand)?s?|thous|millions?|mill?|mil|cells|cell|K|M)\\s*/\\s*'+denom,
 'mmol\\s*/\\s*mol',
 '(?:mcg|mc|m|n|p|f|u|μ|k)?\\s*g\\s*/\\s*'+denom,
 'gm\\s*/\\s*'+denom,
 '(?:m|n|p|f|u|μ|mc)?mol\\s*/\\s*'+denom,
 '(?:m|μ|u|µ)?\\s*\\[?I\\.?U\\.?\\]?\\s*/\\s*'+denom,
 '(?:m|μ|u)?U\\s*/\\s*'+denom,
 '(?:m|μ|u)?eq\\s*/\\s*'+denom,
 '(?:m|μ|u)?L\\s*/\\s*'+denom,
 '/\\s*(?:μL|uL|mcL|mm3|cmm|cumm)',
 'mm\\s*/\\s*(?:hr|h|hour|1st\\s*h(?:ou)?r?)',
 'pg|fL|nm|angstroms?|Å|%',
 'seconds?|sec',
 '(?:ملغ|ملجم|ملجم|مليغرام|ملليغرام|ملليجرام|نانوغرام|نانوجرام|مجم|غم|جم|جرام|غرام|ميكروغرام|ميكروجرام|مكغ|بيكوغرام|بيكوغرام|مليمول|ملليمول|ملي\\s*مول|ميكرومول|نانومول|وحدة|وحده)\\s*/\\s*(?:مل|دل|ديسيلتر|ديسي\\s*لتر|لتر|ديسيلتر)',
 'غم\\s*%|جرام\\s*%'
].join('|')
// Avoid matching the tail of an unsupported unit, e.g. "g/L" inside "mcg/L".
const units=new RegExp('(?<![\\p{L}\\d])(?:'+unitBody+')(?![\\p{L}\\d])|(?<![\\p{L}\\d])%|(?<=\\d)%','giu')
// Percent and slash-prefixed units can follow a number directly.
const unitRegex=new RegExp('(?:(?<![\p{L}\d])|(?<=\d))(?:'+unitBody+')(?![\p{L}\d])|(?<=\d)%','giu')
function findUnits(s){
 return [...s.matchAll(unitRegex)].filter(m=>m[0].trim())
}
function normalizeUnit(u){return clean(u).replace(/\s/g,'')}

function allMatches(s){
 const line=norm(s),out=[]
 if(!line||line.length>1200)return out
 for(const m of catalog){
   const re=new RegExp(m.re.source,'giu')
   let a
   while((a=re.exec(line))){
     out.push({marker:m,index:a.index,end:a.index+a[0].length,label:a[0]})
     if(!a[0].length)re.lastIndex++
   }
 }
 out.sort((a,b)=>a.index-b.index||(b.end-b.index)-(a.end-a.index))
 return out
}
function identify(s){
 const line=norm(s)
 if(!line||line.length>1200)return
 const abbr=line.match(/^(mg|ca|k)(?=\s*[:=]?\s*(?:[<>]?\s*\d|$))/i)
 if(abbr)return {marker:byId.get(abbr[1].toLowerCase()),rest:line.slice(abbr[0].length),label:abbr[0],index:0,end:abbr[0].length}
 const found=allMatches(line)
 if(!found.length)return
 // A unit is not a test name.
 const us=findUnits(line)
 const valid=found.filter(a=>!us.some(u=>a.index>=u.index&&a.index<u.index+u[0].length))
 if(!valid.length)return
 const hit=valid[0]
 let winner=hit.marker
 if(diff[winner.id]&&line.includes('%')&&!/absolute|\babs\b|المطلق|#/i.test(line))winner=byId.get(diff[winner.id])
 const rest=line.slice(0,hit.index)+' '+line.slice(hit.end)
 return {marker:winner,rest,label:hit.label,index:hit.index,end:hit.end}
}
const lookup=s=>identify(s)?.marker

const month='(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const datePattern='(?:20\\d{2}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.](?:20)?\\d{2}|\\d{1,2}[\\s.-]+'+month+'[\\s.,-]+20\\d{2}|'+month+'\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?[,\\s]+20\\d{2})'
const dateRe=new RegExp('(?<![\d.])(?:'+datePattern+')(?![\d.])','gi')
const timeRe=/\b(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:\s*(?:AM|PM|ص|م))?(?!\d)/gi
const metadata=/^(?:patient(?:\s+name)?|patient\s+id|name|mrn|medical\s+record(?:\s+number)?|date\s+of\s+birth|dob|birth\s*date|age(?:\s*\/\s*(?:sex|gender))?|sex|gender|phone|tel(?:ephone)?|address|physician|doctor|ordering\s+(?:provider|physician)|provider|collected(?:\s+on|\s+date)?|collection\s+(?:date|time)|date\s+of\s+collection|received(?:\s+on)?|reported(?:\s+on)?|report(?:ed)?\s+date|printed(?:\s+on)?|specimen\s+(?:id|number)|accession(?:\s+number)?|lab(?:oratory)?\s+(?:no|id)|page|اسم\s+المريض|اسم|رقم\s+الملف|تاريخ\s+الميلاد|العمر|الجنس|تاريخ\s+(?:الفحص|سحب\s+العينه|جمع\s+العينه|التقرير)|صفحه)(?=$|[\s:#])/i
const noteStart=/^(?:notes?|comments?|interpretation|interpretive|remarks?|method|methodology|performed\s+by|performing\s+lab|ملاحظات|ملاحظه|تفسير|طريقه)(?=$|[\s:])/i
const pending=/\b(?:pending|cancelled|canceled|not\s+performed|not\s+done|in\s+progress|see\s+note|to\s+follow)\b|قيد\s+(?:الانتظار|العمل)|لم\s+يتم/i
const urine=/^(?:urinalysis|urine\s+(?:analysis|routine|examination|test|tests|results)|urine|complete\s+urine|تحليل\s+البول|فحص\s+البول|البول)(?:\b|$|\s)/i
const bloodSection=/^(?:hematology|haematology|complete\s+blood\s+count|cbc|chemistry|clinical\s+chemistry|biochemistry|lipid\s+(?:panel|profile)|liver\s+function|renal\s+function|kidney\s+function|thyroid\s+(?:panel|function)|blood\s+(?:tests?|results)|serum|صوره\s+الدم|تحاليل\s+الدم)(?:\b|$|\s)/i

const refLabel=/(?:normal\s+(?:range|values?|limits)|reference\s+(?:range|interval|values?|limits)|ref\.?\s*(?:range|interval|values?)?|standard\s+range|biological\s+reference(?:\s+interval)?|expected\s+(?:range|values?)|normal\s+interval|المدى\s+الطبيعي|المعدل\s+الطبيعي|المجال\s+الطبيعي|المدى\s+المرجعي|المعدل\s+المرجعي|القيمه\s+المرجعيه|القيم\s+المرجعيه|الحدود\s+الطبيعيه|المجال\s+المرجعي|المرجع)\s*[:=]?/gi
const resultLabel=/(?:your\s+(?:result|value)|current\s+(?:result|value)|result|value|النتيجه|النتيجة|القيمه|القيمة)\s*[:=]?/gi

function normalizeNumbers(s){
 return s
 .replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?![\d,])/g,m=>m.replace(/,/g,''))
 .replace(/(?<![\d.,])(\d+),(\d{1,2})(?![\d,])/g,'$1.$2')
 .replace(/(?<![\d.,])(\d+)\s*\.\s+(\d+)(?!\d)/g,'$1.$2')
}
function normalizeComparators(s){
 return s
 .replace(/\b(?:less\s+than\s+or\s+equal\s+to|less\s+than\s+or\s+equal|at\s+most|up\s+to)\b/ig,' <= ')
 .replace(/\b(?:greater\s+than\s+or\s+equal\s+to|more\s+than\s+or\s+equal\s+to|at\s+least)\b/ig,' >= ')
 .replace(/\b(?:less\s+than|below|under)\b/ig,' < ')
 .replace(/\b(?:greater\s+than|more\s+than|above)\b/ig,' > ')
 .replace(/اقل\s+من\s+او\s+يساوي|أقل\s+من\s+أو\s+يساوي/g,' <= ')
 .replace(/اقل\s+من|أقل\s+من/g,' < ')
 .replace(/اكثر\s+من|أكثر\s+من|اكبر\s+من|أكبر\s+من/g,' > ')
 .replace(new RegExp('('+N+')\\s*(?:or\\s+(?:less|lower|below)|and\\s+(?:below|under))','ig'),'<= $1')
 .replace(new RegExp('('+N+')\\s*(?:or\\s+(?:more|higher|above|greater)|and\\s+(?:above|over))','ig'),'>= $1')
 .replace(/([<>])\s*=/g,'$1=')
}

function stripNumbering(line){
 return line.replace(/^\s*(?:\d{1,2}[.)]|[•▪●])\s+(?=[\p{L}%])/u,'').replace(/^\s*[•▪●]\s*/,'')
}
function csvLine(line){
 // Convert comma-separated exports without destroying thousands separators.
 if(!line.includes(','))return line
 const cells=[]
 let cur='',quoted=false
 for(let i=0;i<line.length;i++){
   const c=line[i]
   if(c==='"'){quoted=!quoted;continue}
   if(c===','&&!quoted){cells.push(cur.trim());cur='';continue}
   cur+=c
 }
 cells.push(cur.trim())
 if(cells.length<2)return line
 // Only treat as CSV when a later cell is a unit or the second cell starts a numeric result
 // and another cell is a reference/unit.
 const hasUnitCell=cells.slice(1).some(c=>{const u=findUnits(c);return u.length===1&&u[0][0].length===c.length})
 if(hasUnitCell)return cells.join(' ')
 return line
}

function removeSynonyms(body,id){
 const m=byId.get(id)
 if(!m)return body
 const related=[m]
 if(diff[id])related.push(byId.get(diff[id]))
 for(const [a,b] of Object.entries(diff))if(b===id)related.push(byId.get(a))
 // Remove repeated names before the result, and parenthesized repeated abbreviations.
 let out=body
 for(const marker of related.filter(Boolean)){
   out=out.replace(new RegExp('\\(\\s*(?:'+marker.re.source.replace(/^\(\?<!\[\\p\{L\}\\d\]\)/,'').replace(/\(\?!\[\\p\{L\}\\d\]\)$/,'')+')\\s*\\)','giu'),' ')
 }
 // Remove a leading repeated synonym, including bilingual labels.
 for(let n=0;n<3;n++){
   let changed=false
   for(const marker of related.filter(Boolean)){
     const a=marker.re.exec(out)
     if(a&&/^[\s,:;()\[\]|/.-]*$/.test(out.slice(0,a.index))){
       out=out.slice(a.index+a[0].length);changed=true;break
     }
   }
   if(!changed)break
 }
 return out
}

function extractFlags(body){
 let high=false,low=false
 let s=body
 s=s.replace(/[↑⬆▲]/g,()=>{high=true;return ' '}).replace(/[↓⬇▼]/g,()=>{low=true;return ' '})
 s=s.replace(/(\d)\s*\(?(HH|LL|H|L)\b\)?(?=\s|$|[),;\]])/g,(all,d,f)=>{
   if(/^H/i.test(f))high=true;else low=true
   return d+' '
 })
 // Attached flags are handled above; separate flags below.
 s=s.replace(/(^|[\s([,;:])(?:HH|H|HI|HIGH|مرتفع|مرتفعة|مرتفعه|عالي|عالية)(?=$|[\s)\],;:])/ig,(_,p)=>{high=true;return p+' '})
 s=s.replace(/(^|[\s([,;:])(?:LL|L|LO|LOW|منخفض|منخفضة|منخفضه|واطي)(?=$|[\s)\],;:])/ig,(_,p)=>{low=true;return p+' '})
 return {body:s,flag:high&&!low?'high':low&&!high?'low':''}
}

function parseLine(source){
 let line=stripNumbering(clean(source))
 if(!line||line.length>1200)return
 line=csvLine(line).replace(/[|│┃]/g,' ')
 const normalized=norm(line)
 if(metadata.test(normalized)||noteStart.test(normalized))return
 if(/\b(?:urine|urinary|urinalysis)\b|في\s+البول|بول/i.test(normalized))return
 const match=identify(line)
 if(!match)return parseCustom(line)
 const {marker,label}=match
 let id=marker.id
 let prefix=normalized.slice(0,match.index).trim()
 let suffix=normalized.slice(match.end).trim()
 let body=(prefix+' '+suffix).trim()
 if(marker.textOnly){
  if(!body)return
  const p=id==='ldlpattern'&&body.match(/^[:\s]*(A|B|A\/B|I)$/i)
  return {id,value:p?p[1]:'',unit:'',ref:'',source:line,flag:'',uncertain:true}
 }
 if(!/\d/.test(body))return

 // Do not turn a different, unrecognized subtype into a known test.
 if(prefix&&/[\p{L}]/u.test(prefix)){
   const allowedPrefix=/^(?:(?:serum|plasma|blood|total|level|test|result|value|your|the|of|in|serum\/plasma|نسبه|نسبة|مستوي|مستوى|تحليل|فحص|نتيجه|النتيجه|نتيجة|دم|مصل|[\s:;,()[\]#*.-]))*$/i
   if(!allowedPrefix.test(prefix)&&!/\d/.test(prefix))return parseCustom(line)
   if(/\d/.test(prefix)&&!/\d/.test(suffix))body=prefix
   else if(/\d/.test(prefix)&&/\d/.test(suffix)){
      // Keep both sides; multiple numeric results will be left unresolved.
      body=prefix+' '+suffix
   }
 }
 body=removeSynonyms(body,id)

 if(id==='d'){
   if(/1\s*,\s*25|1[.]25[- ]?(?:dihydroxy|\(oh\)2)/i.test(line))return
   body=body.replace(/\b25\s*[- ]?(?:\(\s*oh\s*\)|oh|hydroxy(?:vitamin)?)\s*(?:vitamin\s*)?d?[23]?\b/ig,' ')
   body=body.replace(/\b(?:vitamin\s*)?d[23]\b/ig,' ')
 }
 if(id==='fbg')body=body.replace(/\(needed for homa-ir\)/ig,' ')
 if(id==='egfr'||id==='egfrc')body=body.replace(/\b(?:ckd[- ]?epi|mdrd)(?:\s*20(?:09|12|21))?\b/ig,' ')
 if(id==='a1c')body=body.replace(/\b(?:ngsp|ifcc)\b/ig,' ')
 if(id==='rdw')body=body.replace(/^\s*[- ]?cv\b/i,' ')

 // Distinct subtypes that are not represented by the matched marker must not be mislabeled.
 if(id==='bili'&&/^\s*[,(-]?\s*(?:direct|indirect|conjugated|unconjugated)\b/i.test(suffix))return parseCustom(line)
 if(id==='ca'&&/\b(?:corrected|adjusted|ionized|ionised)\b|متاين/i.test(normalized))return
 if(id==='chol'&&/\b(?:vldl|hdl|ldl|non[- ]hdl)\b/i.test(body))return parseCustom(line)

 // Ratios involving another marker are not the first marker itself.
 if(/^\s*(?:\/|to\s+)\s*[\p{L}]/iu.test(suffix)&&!['lar','aaepa','agr','buncr','cholhdl','ldlhdl','tghdl','omratio','psap'].includes(id))return parseCustom(line)

 if(pending.test(body))return
 if(/\b(?:negative|positive|not detected|detected|nil)\b/i.test(body)&&!/\d/.test(body.replace(dateRe,' ')))return

 body=body.replace(dateRe,' ').replace(timeRe,' ')
 // Remove units before normalizing numeric separators, preserving unit text.
 let unitMatches=findUnits(body)
 const foundUnits=unitMatches.map(m=>normalizeUnit(m[0]))
 body=body.replace(unitRegex,' ')
 body=normalizeNumbers(body)
 body=normalizeComparators(body)

 // If a percentage differential has an absolute unit, retain the absolute marker.
 const uniqueUnits=[]
 for(const u of foundUnits)if(!uniqueUnits.some(x=>unitKey(x).toLowerCase()===unitKey(u).toLowerCase()))uniqueUnits.push(u)
 let unit=uniqueUnits.length===1?uniqueUnits[0]:''
 if(Object.values(diff).includes(id)&&uniqueUnits.length===1&&unit!=='%'){
   const abs=Object.keys(diff).find(k=>diff[k]===id)
   if(abs&&!/%|percent|percentage|نسبه/i.test(label))id=abs
 }
 const percent=Object.values(diff).includes(id)
 if(!unit&&!uniqueUnits.length&&label.includes('%')&&percent)unit='%'

 let ref='',ambiguousRef=false
 const rangeRe=new RegExp(interval,'gi')
 const boundRe=new RegExp('(?:<=|>=|<|>)\\s*'+N,'g')

 // Multiple categorical reference bands: use only an explicitly normal/desirable band.
 const category=/(?:borderline(?:\s+(?:high|low))?|very\s+high|high\s+risk|desirable|optimal|normal|sufficient|sufficiency|deficient|deficiency|insufficient|insufficiency|high|low|prediabetes|diabetes|طبيعي|مرغوب)\s*[:=]?\s*(?=(?:<=|>=|<|>|\d|\.))/ig
 const cats=[...body.matchAll(category)]
 const sexSpecific=/\b(?:male|female|men|women|adult\s+male|adult\s+female)\b|ذكور|اناث|إناث/i.test(body)
 if(cats.length>=2&&!sexSpecific){
   const preferred=cats.filter(c=>/^(?:desirable|optimal|normal|sufficient|sufficiency|طبيعي|مرغوب)/i.test(c[0]))
   const first=cats[0].index
   const before=body.slice(0,first)
   // Only apply when the result precedes the categorical bands.
   if(new RegExp(N).test(before)){
     const chosen=[]
     for(const c of preferred){
       const idx=cats.indexOf(c),end=idx+1<cats.length?cats[idx+1].index:body.length
       const part=body.slice(c.index+c[0].length,end)
       const rr=part.match(new RegExp(interval,'i'))||part.match(new RegExp('(?:<=|>=|<|>)\\s*'+N))
       if(rr)chosen.push(rr[0].trim())
     }
     const distinct=[...new Set(chosen)]
     if(distinct.length===1)ref=distinct[0]
     else ambiguousRef=true
     body=before
   }
 }
 if(sexSpecific){
   const sx=body.search(/\b(?:male|female|men|women|adult\s+male|adult\s+female)\b|ذكور|اناث|إناث/i)
   const before=body.slice(0,sx)
   if(new RegExp(N).test(before)){body=before;ambiguousRef=true}
 }

 // Explicitly labeled reference ranges may precede or follow the result.
 if(!ref){
   const labels=[...body.matchAll(refLabel)]
   for(const l of labels){
     const start=l.index+l[0].length
     const tail=body.slice(start)
     const m=tail.match(new RegExp('^\\s*[\\[(]?\\s*('+interval+'|(?:<=|>=|<|>)\\s*'+N+')\\s*[\\])]?','i'))
     if(m){
       if(ref&&ref.replace(/\s/g,'')!==m[1].replace(/\s/g,''))ambiguousRef=true
       else ref=m[1].trim()
       body=body.slice(0,l.index)+' '+tail.slice(m[0].length)
       break
     }
   }
 }

 const ranges=body.match(rangeRe)||[]
 if(ranges.length){
   if(!ref&&ranges.length===1)ref=ranges[0].trim()
   else if(ranges.some(r=>r.replace(/\s/g,'')!==ref.replace(/\s/g,'')))ambiguousRef=true
   body=body.replace(rangeRe,' ')
 }

 // An explicitly labeled result takes priority over other labeled fields.
 let explicitResult=''
 const explicit=body.match(new RegExp('(?:your\\s+(?:result|value)|current\\s+(?:result|value)|result|value|النتيجه|النتيجة|القيمه|القيمة)\\s*[:=]?\\s*((?:<=|>=|<|>)?\\s*'+N+')','i'))
 if(explicit)explicitResult=explicit[1].replace(/\s/g,'')

 let results=(body.match(new RegExp('(?:[<>]=?\\s*)?'+N,'g'))||[]).map(x=>x.replace(/\s/g,''))
 if(!ref&&results.length===2&&single.test(results[1])){
   ref=results[1];results=results.slice(0,1)
 }else if(!ref&&results.length===2&&single.test(results[0])&&!single.test(results[1])&&match.index>0){
   // RTL rows sometimes place the reference before the result.
 }
 if(explicitResult&&results.length>1){
   // Use an explicit result only if every other number is clearly a reference bound.
   const others=[...results];const ix=others.indexOf(explicitResult)
   if(ix>=0)others.splice(ix,1)
   if(!ref&&others.length===1&&single.test(others[0])){ref=others[0];results=[explicitResult]}
 }

 // A lone reference is not a measured result.
 if(!results.length&&!ref)return

 const flags=extractFlags(body)
 const negative=/(?:^|\s)-\s*\d/.test(body)
 const badRatio=/\d\s*\/\s*\d|\d\s*:\s*\d/.test(body)
 const unknownComma=/[,٬]/.test(body.replace(/,(?!\d)/g,''))
 const qualitative=/\b(?:negative|positive)\b/i.test(body)
 const ratioConflict=/\bratio\b/i.test(body)&&!['lar','aaepa','agr','buncr','cholhdl','ldlhdl','tghdl','omratio','psap'].includes(id)
 const incompatible=(percent&&unit!==''&&unit!=='%')||(diff[id]&&unit==='%')
 const badValue=results.length!==1||negative||badRatio||unknownComma||qualitative||ratioConflict||incompatible
 const value=badValue?'':results[0]
 if(ambiguousRef||!parseRange(ref))ref=''
 if(uniqueUnits.length>1)unit=''
 const uncertain=badValue||ambiguousRef||uniqueUnits.length>1
 return {id,value,unit,ref,source:line,flag:flags.flag,uncertain}
}

// Preserve clearly structured tests outside the catalog instead of dropping them.
function parseCustom(line){
 const s=clean(line)
 if(metadata.test(norm(s))||noteStart.test(norm(s))||pending.test(s))return
 if(/\b(?:urine|urinary|urinalysis)\b/i.test(s))return
 const m=s.match(/^([\p{L}][\p{L}\d\s(),.'’/&%-]{1,65}?)\s*[:=]?\s+((?:[<>]=?\s*)?(?:\d+(?:[.,]\d+)*|\.\d+))\s*(.*)$/u)
 if(!m)return
 let name=m[1].trim().replace(/[\s:=,-]+$/,'')
 if(!name||name.length<3||/\d{3,}/.test(name))return
 if(/^(?:page|patient|name|age|date|total|normal|reference|result|value|collected|reported|received|phone|tel|id|mrn|specimen|sample|accession|birth|dob|sex|gender|weight|height|bmi|blood pressure|pulse|temperature)\b/i.test(name))return
 if(/^(?:اسم|تاريخ|العمر|رقم|صفحه|صفحة|النتيجه|النتيجة|الوحده|الوحدة|المدى)/.test(name))return
 let tail=m[3].replace(dateRe,' ').replace(timeRe,' ')
 const us=findUnits(tail)
 if(!us.length)return
 // The unit must immediately follow the result, optionally after a flag.
 const before=tail.slice(0,us[0].index).trim()
 if(before&&!/^(?:\(?H\)?|\(?L\)?|HH|LL|high|low|↑|↓|\*)$/i.test(before))return
 const unique=[...new Set(us.map(u=>normalizeUnit(u[0])))]
 if(new Set(unique.map(u=>unitKey(u).toLowerCase())).size!==1)return
 tail=normalizeComparators(normalizeNumbers(tail.replace(unitRegex,' ')))
 const ranges=tail.match(new RegExp(interval,'gi'))||[]
 let ref=ranges.length===1?ranges[0].trim():''
 tail=tail.replace(new RegExp(interval,'gi'),' ')
 const rest=(tail.match(new RegExp('(?:[<>]=?\\s*)?'+N,'g'))||[]).map(x=>x.replace(/\s/g,''))
 if(!ref&&rest.length===1&&single.test(rest[0])){ref=rest.shift()}
 if(rest.length||ranges.length>1)return
 const value=normalizeNumbers(m[2]).replace(/\s/g,'')
 if(!new RegExp('^(?:[<>]=?)?'+N+'$').test(value))return
 const flags=extractFlags(tail)
 return {id:'custom',name,value,unit:unique[0],ref:parseRange(ref)?ref:'',source:s,flag:flags.flag,uncertain:false}
}

function rows(items){
 const lines=[]
 const valid=items.filter(t=>t.str?.trim()&&Array.isArray(t.transform))
 for(const t of valid.sort((a,b)=>b.transform[5]-a.transform[5]||a.transform[4]-b.transform[4])){
  const y=t.transform[5]
  let line=lines.at(-1)
  const tolerance=Math.max(2,Math.min(5,Math.abs(t.height||t.transform[3]||10)*.45))
  if(!line||Math.abs(line.y-y)>tolerance){
    line=lines.find(l=>Math.abs(l.y-y)<=tolerance)
    if(!line){line={y,items:[]};lines.push(line)}
  }
  line.items.push(t)
 }
 lines.sort((a,b)=>b.y-a.y)
 return lines.map(l=>{
   const sorted=l.items.sort((a,b)=>a.transform[4]-b.transform[4])
   let out='',prev=null
   for(const x of sorted){
     const text=x.str
     if(prev){
       const gap=x.transform[4]-(prev.transform[4]+(prev.width||0))
       const size=Math.max(4,Math.abs(prev.height||prev.transform[0]||10))
       // Join fragments of the same word or decimal number; separate table columns.
       const contiguous=prev.width>0&&gap>=-size*.15&&gap<size*.12&&!/\s$/.test(prev.str)&&!/^\s/.test(text)
       if(!contiguous)out+=gap>size*1.8?'   ':' '
     }
     out+=text.trim()
     prev=x
   }
   return out.trim()
 })
}

function splitPanels(line){
 const s=norm(line)
 const found=allMatches(s)
 const selected=[]
 for(const a of found){
   if(selected.some(b=>a.index<b.end&&a.end>b.index))continue
   selected.push(a)
 }
 if(selected.length<2)return [line]
 const cuts=[]
 let current=selected[0]
 for(let i=1;i<selected.length;i++){
   const next=selected[i]
   if(sameMarker(current.marker.id,next.marker.id))continue
   const between=s.slice(current.end,next.index)
   if(!/\d/.test(between))continue
   // Do not split on a marker mentioned inside a reference or interpretation.
   if(/(?:see|with|and|or|per|حسب|مع)\s*$/i.test(between))continue
   const after=s.slice(next.end)
   if(!/\d/.test(after))continue
   // The next marker should be followed by a result, not be part of a sentence.
   if(!/^[\s:(),-]*(?:[\p{L}]{0,0})/u.test(after))continue
   const immediate=after.match(/^[\s:(),-]*(?:(?:serum|plasma|total|absolute|percent)\s*)?(?:[<>]=?\s*)?\d/i)
   if(!immediate)continue
   cuts.push(next.index)
   current=next
 }
 if(!cuts.length)return [line]
 // norm() preserves length for the characters used in lab reports; fall back if it doesn't.
 if(s.length!==clean(line).length)return [line]
 const original=clean(line),parts=[]
 let start=0
 for(const c of cuts){parts.push(original.slice(start,c).trim());start=c}
 parts.push(original.slice(start).trim())
 return parts.filter(Boolean)
}

const fieldOnly=/^(?:result|results|value|your result|your value|current result|current value|unit|units|flag|flags|normal range|normal value|normal values|reference range|reference interval|reference value|reference values|ref range|ref\.?|standard range|النتيجه|النتيجة|القيمه|القيمة|الوحده|الوحدة|المدى الطبيعي|المعدل الطبيعي|القيم المرجعيه|المدى المرجعي)\s*[:=]?$/i
const referenceStart=/^(?:normal\s+(?:range|values?|limits)|reference(?:\s+(?:range|interval|values?))?|ref\.?(?:\s+(?:range|interval))?|standard\s+range|biological\s+reference(?:\s+interval)?|expected\s+range|المدى\s+الطبيعي|المعدل\s+الطبيعي|المجال\s+الطبيعي|المدى\s+المرجعي|القيم\s+المرجعيه|القيمه\s+المرجعيه|المرجع)(?=$|[\s:=])/i
const resultStart=/^(?:result|value|your result|your value|current result|current value|النتيجه|النتيجة|القيمه|القيمة)(?=$|[\s:=])/i

function isUnitOnly(s){
 const t=clean(s).replace(/^(?:units?|الوحده|الوحدة)\s*[:=]?\s*/i,'').replace(/^[()[\]]+|[()[\]]+$/g,'').trim()
 const u=findUnits(t)
 return u.length===1&&u[0][0].trim()===t
}
function isRangeOnly(s){
 const t=normalizeComparators(normalizeNumbers(norm(s).replace(unitRegex,' ').replace(/^[\[(]+|[\])]+$/g,'').trim()))
 return !!parseRange(t)||!!parseRange(t.replace(/^[\[(]\s*|\s*[\])]$/g,''))
}
function isNumericData(s){
 let t=normalizeComparators(normalizeNumbers(norm(s)))
 t=t.replace(unitRegex,' ')
 t=t.replace(/\b(?:normal|high|low|abnormal|HH|LL|H|L|HI|LO|final|to)\b/ig,' ')
 t=t.replace(/مرتفع|منخفض|طبيعي|الى|إلى/g,' ')
 t=t.replace(/[↑↓⬆⬇▲▼*]/g,' ')
 return /\d/.test(t)&&/^[\d\s.,<>:=+()[\]/\\-]+$/.test(t)
}
function labelOnly(s){
 const t=stripNumbering(clean(s))
 const m=identify(t)
 if(!m)return false
 if(metadata.test(norm(t))||noteStart.test(norm(t)))return false
 let rest=norm(t).slice(0,m.index)+' '+norm(t).slice(m.end)
 rest=removeSynonyms(rest,m.marker.id)
 rest=rest.replace(unitRegex,' ')
 rest=rest.replace(/\b(?:serum|plasma|blood|total|level|test|result|value|calculated|direct|auto|absolute|percent|percentage|serum\/plasma)\b/ig,' ')
 return /^[\s:;,()[\]#*./|%-]*$/.test(rest)
}
function continuation(s){
 const t=norm(s)
 if(!t||metadata.test(t)||noteStart.test(t))return false
 if(referenceStart.test(t)||resultStart.test(t)){
   return !lookup(t.replace(referenceStart,'').replace(resultStart,'')) 
 }
 if(fieldOnly.test(t)||isUnitOnly(t)||isRangeOnly(t)||isNumericData(t))return true
 if(/^(?:H|L|HH|LL|HI|LO|high|low|normal|abnormal|final|مرتفع|منخفض|طبيعي|↑|↓|\*)$/i.test(t))return true
 if(/^(?:desirable|optimal|sufficient|sufficiency|borderline(?:\s+high|\s+low)?|deficient|deficiency|insufficient|insufficiency|prediabetes|diabetes|male|female|men|women)\s*[:=]?\s*(?:[<>]=?\s*)?\d/i.test(t))return true
 if(/^(?:units?|الوحده|الوحدة|flag|flags)\s*[:=]/i.test(t))return true
 return false
}

function assemble(parts){
 // Convert structured fields into an unambiguous single line.
 let label=parts[0],result='',unit='',refs=[],flags=[],extra=[]
 let structured=false
 for(let i=1;i<parts.length;i++){
   const t=norm(parts[i])
   if(resultStart.test(t)&&/\d/.test(t)){structured=true}
 }
 if(structured){
   for(let i=1;i<parts.length;i++){
     const t=clean(parts[i]),n=norm(t)
     if(resultStart.test(n)){
       const v=t.replace(/^(?:result|value|your result|your value|current result|current value|النتيجه|النتيجة|القيمه|القيمة)\s*[:=]?\s*/i,'')
       if(result&&v&&result!==v)extra.push(v)
       else result=v
     }else if(referenceStart.test(n)||isRangeOnly(t))refs.push(t.replace(referenceStart,'').replace(/^\s*[:=]\s*/,''))
     else if(isUnitOnly(t))unit=t.replace(/^(?:units?|الوحده|الوحدة)\s*[:=]?\s*/i,'')
     else extra.push(t)
   }
   return [label,result,...extra,unit,...refs.map(r=>'Reference range: '+r)].filter(Boolean).join(' ')
 }
 // Put the actual result before a reference that appeared first in the document.
 const data=parts.slice(1)
 const before=[],after=[]
 for(const t of data){
   const n=norm(t)
   if(referenceStart.test(n)||isRangeOnly(t))after.push(referenceStart.test(n)?t:'Reference range: '+t)
   else before.push(t)
 }
 return [label,...before,...after].join(' ')
}

function fromLines(input,page=1,scan=false){
 let lines=[]
 for(const raw of input||[]){
   for(const part of String(raw??'').split(/\r?\n/)){
     let c=clean(part)
     if(scan){
       c=c.replace(/(?<![\p{L}])(?:ulU|ulu|uIU|μlU|µlU|uIu|μIU)\s*\/\s*m[lL](?![\p{L}])/gu,'uIU/mL')
       c=c.replace(/((?:mg|g|ng|pg|ug|mcg|μg|mmol|umol|μmol|nmol|pmol|uIU|mIU|IU|U)\s*\/\s*(?:dL|mL|L))(?=[<>]?\d)/gi,'$1 ')
       c=c.replace(/%(?=\d)/g,'% ')
     }
     if(c)lines.push(...splitPanels(c))
   }
 }
 // Join field labels whose content is on the following line.
 for(let i=0;i<lines.length-1;i++){
   if(fieldOnly.test(norm(lines[i]))){
     const next=lines[i+1]
     if(!labelOnly(next)&&!fieldOnly.test(norm(next))&&!metadata.test(norm(next))){
       const f=norm(lines[i]).replace(/\s*[:=]\s*$/,'')
       if(/^(?:result|value|your result|your value|current result|current value|النتيجه|النتيجة|القيمه|القيمة)$/i.test(f)){
         if(isNumericData(next)||/^[<>]?\s*\d/.test(next)){lines[i]='Result: '+next;lines.splice(i+1,1)}
       }else if(referenceStart.test(f)){
         if(isRangeOnly(next)||isNumericData(next)){lines[i]='Reference range: '+next;lines.splice(i+1,1)}
       }else if(/^(?:units?|الوحده|الوحدة)$/i.test(f)&&isUnitOnly(next)){
         lines[i]=next;lines.splice(i+1,1)
       }else if(/^(?:flags?)$/i.test(f)&&/^(?:H|L|HH|LL|high|low|normal|مرتفع|منخفض)$/i.test(next)){
         lines[i]=next;lines.splice(i+1,1)
       }
     }
   }
 }

 const out=[]
 let inUrine=false
 for(let i=0;i<lines.length;i++){
   let line=lines[i],n=norm(line)
   if(urine.test(n)&&!/\d/.test(n)){inUrine=true;continue}
   if(bloodSection.test(n)&&!/\d/.test(n)){inUrine=false;continue}
   if(inUrine)continue
   if(metadata.test(n)||noteStart.test(n))continue

   // Wrapped test names: combine only when the combined label identifies a known test.
   if(i+1<lines.length&&!/\d/.test(line.replace(unitRegex,''))&&!labelOnly(line)){
     const joined=line+' '+lines[i+1]
     const jm=identify(joined)
     if(jm&&jm.index===0&&(labelOnly(joined)||(/\d/.test(lines[i+1])&&parseLine(joined)?.value))){
       const own=lookup(line)
       if(!own||sameMarker(own.id,jm.marker.id)||labelOnly(joined)){
         // Avoid joining unrelated headings to a complete following row unless the first line is a fragment.
         if(!lookup(lines[i+1])||labelOnly(joined)||jm.end>line.length){
           line=joined;i++
         }
       }
     }
   }

   let direct=parseLine(line)
   const m=identify(line)
   const startsLabel=m&&(labelOnly(line)||(!direct&&m.index===0&&!/\d/.test(norm(line).slice(m.end))))
   if(startsLabel){
     const parts=[line]
     let j=i+1
     // A second line may repeat the same test name in another language.
     while(j<lines.length&&j<=i+10){
       const next=lines[j]
       if(labelOnly(next)){
         const other=lookup(next)
         if(other&&sameMarker(other.id,m.marker.id)&&parts.length===1){parts.push(next);j++;continue}
         break
       }
       if(!continuation(next))break
       // Once a numeric result and its reference are present, stop before unrelated numeric data.
       parts.push(next);j++
       const candidate=parseLine(assemble(parts))
       if(candidate?.value&&candidate.unit&&candidate.ref){
         // Consume only immediately following duplicate unit/reference information if needed.
         break
       }
     }
     if(parts.length>1){
       // Bilingual duplicate label is removed before assembly.
       if(parts.length>1&&labelOnly(parts[1]))parts.splice(1,1)
       let combined=assemble(parts)
       let parsed=parseLine(combined)
       // MyChart can print the two ends of the reference interval as chart-axis labels.
       if(parsed&&!parsed.value){
         const ref=parts.slice(1).find(p=>referenceStart.test(norm(p))||isRangeOnly(p))
         if(ref){
           const rr=normalizeNumbers(ref.replace(unitRegex,' ')).match(new RegExp(interval,'i'))
           const range=rr&&parseRange(rr[0])
           if(range){
             const filtered=parts.filter((p,k)=>{
               if(k===0||p===ref)return true
               const nums=clean(p).split(/\s+/)
               return !(nums.length===2&&+nums[0]===range.min&&+nums[1]===range.max)
             })
             if(filtered.length<parts.length){combined=assemble(filtered);parsed=parseLine(combined)}
           }
         }
       }
       if(parsed){
         parsed.source=parts.join(' | ')
         out.push(parsed);i=j-1;continue
       }
     }
   }

   if(direct){
     const parts=[line]
     let j=i+1
     while(j<lines.length&&j<=i+4){
       const next=lines[j],nn=norm(next)
       const isRef=referenceStart.test(nn)||isRangeOnly(next)
       const isUnit=isUnitOnly(next)
       const isFlag=/^(?:H|L|HH|LL|high|low|مرتفع|منخفض|↑|↓)$/i.test(nn)
       if(!(isRef&&!direct.ref)&&!(isUnit&&!direct.unit)&&!(isFlag&&!direct.flag))break
       const trial=parseLine(assemble([...parts,next]))
       if(!trial||!trial.value||(direct.value&&trial.value!==direct.value))break
       parts.push(next);direct=trial;j++
     }
     if(parts.length>1)direct.source=parts.join(' | ')
     out.push(direct);i=j-1
   }
 }
 return out.map(r=>{
   const ref=parseRange(r.ref)
   // Missing decimal points on scans can shift an interval by an order of magnitude.
   if(scan&&ref&&(+r.value>0)&&((ref.min>0&&ref.min/+r.value>=4)||(ref.max>0&&+r.value/ref.max>=4))){
     r.ref='';r.uncertain=true
   }
   return {...r,page,scan}
 })
}

function dateGuess(text){
 const t=norm(text)
 const labels=/(?:collection\s+date(?:\s*\/\s*time)?|date\s+of\s+collection|collected(?:\s+on|\s+date)?|sample\s+(?:collection\s+)?date|specimen\s+(?:collection\s+)?date|specimen\s+collected|date\s+collected|drawn(?:\s+on)?|تاريخ\s+(?:الفحص|سحب\s+العينه|جمع\s+العينه|اخذ\s+العينه|العينه))\s*[:.-]?\s*/ig
 let l
 while((l=labels.exec(t))){
   const tail=t.slice(l.index+l[0].length,l.index+l[0].length+45)
   const m=tail.match(new RegExp('^'+datePattern,'i'))
   if(!m)continue
   const s=m[0]
   let y,mo,d,a
   if((a=s.match(/^(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})$/))){y=+a[1];mo=+a[2];d=+a[3]}
   else if((a=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.]((?:20)?\d{2})$/))){
     // UAE reports use day/month/year; reverse only when the second number cannot be a month.
     d=+a[1];mo=+a[2];y=+a[3];if(y<100)y+=2000
     if(mo>12&&d<=12)[d,mo]=[mo,d]
   }else{
     const names=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
     if((a=s.match(new RegExp('^(\\d{1,2})[\\s.-]+('+month+')[\\s.,-]+(20\\d{2})$','i')))){
       d=+a[1];mo=names.indexOf(a[2].slice(0,3).toLowerCase())+1;y=+a[3]
     }else if((a=s.match(new RegExp('^('+month+')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?[,\\s]+(20\\d{2})$','i')))){
       mo=names.indexOf(a[1].slice(0,3).toLowerCase())+1;d=+a[2];y=+a[3]
     }
   }
   if(y&&mo>=1&&mo<=12&&d>=1&&d<=new Date(Date.UTC(y,mo,0)).getUTCDate())
     return [y,String(mo).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
 }
 return ''
}
return {catalog,groups,matches,clean,norm,lookup,parseRange,status,unitKey,parseLine,rows,fromLines,dateGuess}
})()
