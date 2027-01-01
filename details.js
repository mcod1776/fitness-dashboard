/* v4 «منظومة القيادة الصحية والرياضية» — readiness, 3200 m test, coach plan, progress, analyzer, load, zones, radar,
   body & nutrition, manual entries, methods/team. Real data only (D.v4 from build_data.py + analytics_v4.py);
   missing = «البيانات غير متوفرة», never 0. Times Asia/Dubai, 12-hour ص/م. Manual entries: localStorage + «حفظ للمزامنة»
   (prefilled GitHub issue, label "log", same pattern as the refresh button; the box poller ingests it). */
(function () {
"use strict";
const REPO = "mcod1776/fitness-dashboard";
const V = () => (typeof D !== "undefined" && D && D.v4) || null;
const N = v => isNum(v) ? v : null;
const n0 = (v, d = 0) => isNum(v) ? `<span class="num">${fmt(v, d)}</span>` : `<span class="na">${NA}</span>`;
const sec = s => isNum(s) ? `<span class="num">${hms(Math.round(s))}</span>` : `<span class="na">${NA}</span>`;
const dmy = iso => iso ? `<span class="num">${+iso.slice(8, 10)}/${+iso.slice(5, 7)}</span>` : `<span class="na">${NA}</span>`;
const pct = (v, better) => !isNum(v) ? `<span class="na">—</span>` : `<span class="num font-bold ${better === true ? "text-emerald-400" : better === false ? "text-rose-400" : "text-slate-300"}">${v > 0 ? "+" : ""}${fmt(v, 1)}%</span>`;
const LV = {red: ["أحمر", "bg-rose-500/20 text-rose-200 border-rose-500/50"], yellow: ["أصفر", "bg-amber-500/20 text-amber-100 border-amber-400/50"], green: ["أخضر", "bg-emerald-500/20 text-emerald-100 border-emerald-400/50"], strong: ["إشارة قوية", "bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-400/60"]};
const chip = (lvl, txt) => `<span class="v4chip border ${(LV[lvl] || ["", "bg-slate-800 text-slate-300 border-slate-700"])[1]}">${txt ?? (LV[lvl] || ["—"])[0]}</span>`;
const card = (inner, cls = "") => `<div class="card rounded-2xl p-4 sm:p-5 ${cls}">${inner}</div>`;
const h3 = (t, extra = "") => `<h3 class="font-black text-white text-sm sm:text-base flex flex-wrap items-center gap-2">${t}${extra}</h3>`;
const today = () => D.today;
const actBy = id => D.acts.find(a => String(a.id) === String(id));
const kmh = v => isNum(v) ? `<span class="num">${fmt(v, 2)}</span> كم/س` : `<span class="na">${NA}</span>`;
const paceS = s => isNum(s) ? `<span class="num">${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}</span>/كم` : `<span class="na">${NA}</span>`;
const parseT = t => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(String(t || "").trim()); return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) : (isFinite(+t) && t !== "" ? +t : null); };

/* ---------------- local store for manual entries ---------------- */
const LS = "fd_logs_v4";
const store = {
  all() { try { return JSON.parse(localStorage.getItem(LS) || "{}"); } catch (_) { return {}; } },
  add(kind, entry) { const a = store.all(); (a[kind] = a[kind] || []).push(Object.assign({at: nowDxb()}, entry)); try { localStorage.setItem(LS, JSON.stringify(a)); } catch (_) {} return a; },
  list(kind) { const srv = ((V() || {}).logs || {})[kind] || []; const loc = (store.all()[kind] || []).map(x => Object.assign({local: true}, x)); return [...srv, ...loc]; },
};
function nowDxb() { const d = new Date(Date.now() + 4 * 3600e3); return d.toISOString().slice(0, 16).replace("T", " "); }
function todayDxb() { return nowDxb().slice(0, 10); }
function syncUrl(kind, entry) {
  const body = "سجل يدوي من اللوحة — لا تعدّل الكتلة التالية:\n```json\n" + JSON.stringify({kind, entry}, null, 1) + "\n```";
  return `https://github.com/${REPO}/issues/new?title=log&labels=log&body=${encodeURIComponent(body)}`;
}
const syncLink = (kind, entry) => `<a class="v4btn v4btn-sync" href="${syncUrl(kind, entry)}" target="_blank" rel="noopener">مشاركة عبر GitHub العام</a>`;
function saved(kind, entry, where) {
  store.add(kind, entry);
  const el = document.getElementById(where);
  if (el) el.innerHTML = `<div class="v4ok">تم الحفظ في جوالك ✓ (يظهر محلياً فوراً). اختياري. فتح الرابط التالي يرسل هذا الإدخال إلى GitHub، وإرسال الطلب ينشره للعامة. ${syncLink(kind, entry)}</div>`;
  if (window.proToast) proToast("تم الحفظ في جوالك");
}

/* ---------------- lazy sections ---------------- */
const RENDER = {};
const done = new Set();
function lazy(id, fn) { RENDER[id] = fn; }
function runLazy() {
  const go = id => { if (done.has(id)) return; done.add(id); try { RENDER[id](); } catch (e) { console.warn("v4 " + id + " " + (e && e.stack ? e.stack.split("\n").slice(0,3).join(" | ") : e)); } try { window.lucide && lucide.createIcons(); } catch (_) {} };
  if (!("IntersectionObserver" in window)) { Object.keys(RENDER).forEach(go); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { go(e.target.id); io.unobserve(e.target); } }), {rootMargin: "600px 0px"});
  Object.keys(RENDER).forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
}

/* ================= 5. READINESS ================= */
lazy("v4Ready", function () {
  const R = V().readiness, el = $("#v4Ready");
  const recCls = {"جاهزية جيدة": "text-emerald-300", "تمرين معتدل": "text-amber-300", "تمرين استشفائي": "text-violet-300", "راحة": "text-rose-300"}[R.recommendation] || "text-slate-300";
  const locSym = store.list("symptoms").filter(x => x.date === todayDxb() && x.local && (x.items || []).length);
  const locSp = store.list("spo2").filter(x => x.date === todayDxb() && x.local).slice(-1)[0];
  let localWarn = "";
  if (locSym.length) localWarn += `<div class="v4alert red">⛔ أعراض أدخلتها اليوم: ${esc(locSym.slice(-1)[0].items.join("، "))} — لا جري اليوم. أوقف أي تمرين فوراً.</div>`;
  if (locSp) localWarn += `<div class="v4alert ${+locSp.value <= 92 ? "red" : +locSp.value <= 94 ? "yellow" : "green"}">أكسجين الإصبع (إدخالك): <span class="num">${esc(locSp.value)}%</span>${+locSp.value <= 92 ? " — مراجعة الطبيب في نفس اليوم" : ""}</div>`;
  const pt = R.plan_today;
  const items = R.items.map(i => `<div class="v4item ${i.status || "na"}"><div class="flex items-center justify-between gap-2"><b>${esc(i.name)}</b>${i.status ? chip(i.status) : chip(null, "غير مقيَّم")}</div>
    <div class="num text-lg font-black text-white">${i.value != null ? fmt(i.value, i.unit === "h" ? 2 : 1) + (i.unit ? ` <small>${esc(i.unit)}</small>` : "") : `<span class="na text-sm">${NA}</span>`}</div>
    <div class="text-[11px] ${i.today ? "text-emerald-300" : "text-slate-400"}">${i.date ? (i.today ? "قراءة اليوم" : "آخر قراءة متاحة: ") + (i.today ? "" : dmy(i.date)) : ""} · ${esc(i.src)}</div>
    <div class="text-[11px] text-slate-400 leading-relaxed">${esc(timesInText(i.why))}</div></div>`).join("");
  const ctx = R.context.map(c => `<span class="v4pill">${esc(c.name)}: <b class="num">${c.value != null ? esc(c.key === "g_status" ? statusAr(c.value) : fmt(c.value, 1)) + (c.unit || "") : NA}</b> ${c.date ? `<small class="${c.today ? "text-emerald-300" : "text-slate-400"}">(${c.today ? "اليوم" : "آخر قراءة " + dmy(c.date)})</small>` : ""}</span>`).join("");
  const alerts = R.alerts.map(a => `<div class="v4alert ${a.level}">${a.level === "strong" ? "⚡ " : ""}${esc(a.text)}</div>`).join("");
  const l48 = R.last48.length ? R.last48.map(a => `<span class="v4pill"><i class="dot ${a.c || "grey"}"></i>${dmy(a.date)} <bdi>${t12(a.time)}</bdi> ${TYPE_AR[a.type] || esc(a.type)} <span class="num">${a.min}</span> د</span>`).join("") : `<span class="text-slate-400 text-xs">لا تمارين في آخر 48 ساعة</span>`;
  const L = V().load;
  el.innerHTML = `
  <div class="grid grid-cols-1 xl:grid-cols-12 gap-4">
    ${card(`<div class="flex flex-wrap items-start justify-between gap-3"><div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">${chip(R.level, R.level ? "مستوى اليوم: " + LV[R.level][0] : "مستوى اليوم: " + NA)}<span class="text-xs text-slate-400">${dmy(R.date)} · ${wdOf(R.date)}</span></div>
        <div class="text-2xl sm:text-3xl font-black ${recCls}">${esc(R.recommendation)}</div>
        <div class="text-xs text-slate-300">${pt ? `حصة الخطة اليوم: <b class="text-white">${esc(pt.title)}</b>` : "لا توجد حصة مخزّنة لليوم في الخطة"} ${R.train_before ? ` · التدريب قبل <bdi>${esc(R.train_before)}</bdi>` : ""}</div></div>
        <div class="text-[11px] text-slate-400 max-w-xs leading-relaxed">${esc(R.rule)}</div></div>
      ${localWarn}
      ${R.conflict ? `<div class="v4alert yellow"><b>${esc(R.conflict.text)}</b><br><span class="text-[11px]">${esc(R.conflict.detail)}</span></div>` : ""}
      <ul class="v4reasons">${R.reasons.map(x => `<li>${esc(x)}</li>`).join("") || `<li>${NA}</li>`}</ul>
      <div class="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">${items}</div>
      <div class="flex flex-wrap gap-2 mt-3 text-xs">${ctx}</div>
      <div class="flex flex-wrap gap-2 mt-2 text-xs"><span class="v4pill">الحمل: حاد <b class="num">${fmt(L.acute, 1) ?? NA}</b> · مزمن <b class="num">${fmt(L.chronic, 1) ?? NA}</b> · النسبة <b class="num">${L.acwr != null ? fmt(L.acwr, 2) : NA}</b></span>
        <span class="v4pill">أيام تدريب متتالية: <b class="num">${L.consecutive_train}</b></span></div>
      <div class="text-xs text-slate-300 mt-2"><b>تمارين آخر 48 ساعة:</b> <div class="flex flex-wrap gap-1.5 mt-1">${l48}</div></div>
      <div class="text-[11px] text-slate-400 mt-2">${R.notes.map(esc).join(" · ")}</div>`, "xl:col-span-8 card-amber")}
    ${card(`${h3("🛑 أوقف التمرين فوراً عند")}
      <ul class="v4stop">${R.symptoms_list.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="v4alert red mt-2"><b>${esc(R.emergency)}</b></div>
      <div class="mt-3 space-y-2" id="v4ReadyForm">
        <div class="text-xs font-bold text-white">سجّل صباح اليوم (يُحتسب فوراً في جوالك):</div>
        <label class="v4lbl">أكسجين الإصبع وقت الراحة (%) <input id="v4Sp" type="number" min="70" max="100" step="1" inputmode="numeric" class="v4in"></label>
        <div class="grid grid-cols-1 gap-1 text-[12px]">${R.symptoms_list.map((x, i) => `<label class="flex items-center gap-2"><input type="checkbox" class="v4sym" value="${esc(x)}"> ${esc(x)}</label>`).join("")}</div>
        <button type="button" id="v4SaveMorning" class="v4btn">حفظ</button><div id="v4MorningOut"></div>
      </div>
      <div class="text-[11px] text-slate-400 mt-2">جاهزية الساعة أو السوار ليست تصريحاً طبياً بالتمرين.</div>`, "xl:col-span-4 card-rose")}
  </div>`;
  $("#v4SaveMorning").onclick = () => {
    const sp = $("#v4Sp").value, sy = [...document.querySelectorAll(".v4sym:checked")].map(x => x.value), d = todayDxb();
    if (sp) saved("spo2", {date: d, value: +sp}, "v4MorningOut");
    saved("symptoms", {date: d, items: sy}, "v4MorningOut");
    done.delete("v4Ready"); RENDER.v4Ready(); done.add("v4Ready");
  };
});

/* ================= 3. TEST 3200 ================= */
let cdTimer = null;
lazy("v4Test", function () {
  const T = V().test3200, C = T.cfg, el = $("#v4Test");
  const trials = [...T.trials, ...store.list("trials").filter(x => x.local).map(x => Object.assign({src: "إدخال محلي", type: "manual"}, x))];
  trials.forEach(t => { if (t.time_s && t.distance_m) { t.kmh = t.kmh ?? +(t.distance_m / t.time_s * 3.6).toFixed(2); t.pace_s_km = t.pace_s_km ?? Math.round(t.time_s / t.distance_m * 1000); t.gap_to_target_s = t.gap_to_target_s ?? Math.round(t.time_s / t.distance_m * 3200 - C.target_s); } });
  // prediction (mirrors analytics_v4: Riegel only from a continuous effort ≥ 1600 m; recomputed when a trial is logged)
  let pred = T.prediction;
  const RM = V().team.researcher.prediction_3200;
  const cands = trials.filter(t => t.continuous && t.time_s && (t.distance_m || 0) >= RM.min_continuous_m)
    .concat(trials.filter(t => !t.continuous && t.cont_before_walk_s && (t.cont_before_walk_m || 0) >= RM.min_continuous_m).map(t => Object.assign({}, t, {distance_m: t.cont_before_walk_m, time_s: t.cont_before_walk_s})));
  if (cands.length) { const b = cands.reduce((a, x) => (x.time_s / x.distance_m < a.time_s / a.distance_m ? x : a)); const lo = b.time_s * Math.pow(3200 / b.distance_m, RM.k_optimistic), hi = b.time_s * Math.pow(3200 / b.distance_m, RM.k_conservative); if (!pred || b.local) pred = {lo_s: Math.round(lo), hi_s: Math.round(hi), basis: b, method: RM.method + ` (k ${RM.k_optimistic}–${RM.k_conservative})`}; }
  const A = T.acsm, G = T.garmin_riegel, S = T.staged;
  const trow = trials.length ? trials.map(t => `<tr><td>${dmy(t.date)}</td><td>${esc(t.src)}${t.local ? " (محلي)" : ""}</td><td class="num">${t.distance_m ?? "—"}</td><td>${sec(t.time_s)}</td><td>${kmh(t.kmh)}</td><td>${paceS(t.pace_s_km)}</td><td>${t.format ? esc(t.format) : t.continuous ? "متواصل" : "جري/مشي"}</td><td>${sec(t.time_s)}</td><td>${t.total_walk_s != null ? sec(t.total_walk_s) : `<span class="na">—</span>`}</td><td>${t.cont_before_walk_m != null ? `<span class="num">${Math.round(t.cont_before_walk_m)}</span> م` : `<span class="na">—</span>`}</td>
      <td>${isNum(t.gap_to_target_s) ? `<span class="num ${t.gap_to_target_s <= 0 ? "text-emerald-400" : "text-rose-300"}">${t.gap_to_target_s > 0 ? "+" : "−"}${hms(Math.abs(t.gap_to_target_s))}</span>` : "—"}</td>
      <td>${isNum(t.vs_prev_pace_s) ? `<span class="num">${t.vs_prev_pace_s > 0 ? "+" : ""}${t.vs_prev_pace_s} ث/كم</span>` : "—"}</td></tr>`).join("") : `<tr><td colspan="12" class="text-center text-slate-400">لا توجد اختبارات تجريبية مسجّلة بعد — التجربة 1 مقررة <span class="num">13/12</span></td></tr>`;
  const splits = trials.filter(t => (t.splits_400 || []).length).slice(-1)[0];
  el.innerHTML = `
  <div class="grid grid-cols-1 xl:grid-cols-12 gap-4">
    ${card(`<div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1"><div class="text-xs font-extrabold text-cyan-400">الموعد الرئيسي: ${esc(C.date_label)} (${wdOf(C.date)})</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs mt-2">
          <div class="v4kv"><span>المسافة</span><b class="num">3,200 م</b></div><div class="v4kv"><span>الهدف الرسمي</span><b class="num">≤ 20:00</b></div>
          <div class="v4kv"><span>السرعة للهدف الرسمي فقط</span><b class="num">9.6 كم/س</b></div><div class="v4kv"><span>الإيقاع</span><b class="num">≤ 6:15 /كم</b></div>
          <div class="v4kv"><span>كل 400 م</span><b class="num">≤ 2:30</b></div><div class="v4kv"><span>الهدف المرحلي الوحيد (قرار المدير)</span><b class="num text-emerald-300">32–34 د</b></div></div></div>
      <div class="v4count"><div id="v4Cd" class="num">—</div><div class="text-[11px]">حتى بداية يوم الاختبار (توقيت دبي)</div></div></div>
      <div class="v4alert yellow mt-3">🩺 ${esc(T.doctor_note)}</div>
      ${S ? `<div class="text-xs text-slate-300 mt-2"><b>الهدف المرحلي:</b> ${esc(S.text)} — <span class="text-slate-400">${esc(S.basis)}</span>${G ? ` · حساب حي: توقع Garmin لـ 5 كم ${sec(G.t5k_s)} (${dmy(G.date)}) → ${sec(G.est_3200_s)} (تقدير)` : ""}</div>${S.rejected ? `<div class="text-[11px] text-slate-400 mt-1">${esc(S.rejected)}</div>` : ""}` : ""}
      ${T.plan_test ? `<div class="text-xs text-slate-300 mt-2"><b>صيغة يوم الاختبار:</b> ${esc(T.plan_test.title)}</div>` : ""}
      ${T.peak_gate ? `<div class="v4alert yellow mt-2"><b>${esc(T.peak_gate.label)}</b> — ${esc(T.peak_gate.default_until_check)} (${esc(T.peak_gate.status)})</div>` : ""}
      <div class="text-xs text-slate-400 mt-1">${esc((T.official || {}).team_view || "")}</div>`, "xl:col-span-7 card-cyan")}
    ${card(`${h3("التوقع لزمن 3200 م")}
      ${pred ? `<div class="text-2xl font-black text-white num">${hms(pred.lo_s)} – ${hms(pred.hi_s)}</div><div class="text-xs text-slate-300">${esc(pred.method)} · الأساس: ${esc(pred.basis.src || "")} ${dmy(pred.basis.date)} ${pred.basis.distance_m} م في ${hms(pred.basis.time_s)}</div><div class="text-[11px] text-slate-400">${esc(pred.uncertainty || "مدى تقديري؛ الخطأ الفعلي قد يتجاوزه")}</div>`
        : `<div class="v4alert yellow">${esc(T.insufficient)}</div>`}
      ${A ? `<details class="v4det mt-2"><summary>ℹ️ تقدير ثانوي ACSM: <span class="num">${A.minutes.join("–")}</span> د — «${esc(A.phrase)}»</summary><div class="text-xs text-slate-300 leading-relaxed mt-1">
        ${esc(A.equation)}: سرعة <span class="num">9.6</span> كم/س تحتاج VO2 ≈ <b class="num">${A.required_vo2}</b> ml/kg/min، أعلى من VO2max في Garmin <b class="num">${A.vo2max}</b> (${dmy(A.vo2_date)}).
        عند <span class="num">${A.fractions.map(f => Math.round(f * 100)).join("–")}%</span> من VO2max: سرعة ≈ <span class="num">${A.kmh.join("–")}</span> كم/س، أي ≈ <span class="num">${A.minutes.join("–")}</span> دقيقة لـ 3200 م.<br>
        <b>${esc(A.phrase)}</b><br><span class="text-slate-400">${esc(A.resolution)}</span></div></details>` : ""}
      <div class="mt-2 text-xs"><b>نقاط الضعف:</b><ul class="v4reasons">${T.weak_points.map(w => `<li><b>${esc(w.area)}:</b> ${esc(w.text)}</li>`).join("") || `<li>${NA}</li>`}</ul></div>`, "xl:col-span-5")}
  </div>
  ${card(`${h3("سجل الاختبارات التجريبية والمقارنة")}<div class="tablewrap mt-2"><table class="v4t"><tr><th>التاريخ</th><th>المصدر</th><th>المسافة م</th><th>الزمن</th><th>السرعة</th><th>الإيقاع</th><th>الصيغة</th><th>الزمن الكلي</th><th>زمن المشي الكلي</th><th>المسافة المتواصلة قبل أول مشي</th><th>الفرق عن 20:00 (محوَّل لـ 3200)</th><th>مقابل السابق</th></tr>${trow}</table></div>
    ${splits ? `<div class="mt-3">${h3("تحليل كل 400 م (" + dmy(splits.date) + ")")}<div class="tablewrap"><table class="v4t"><tr><th>المقطع</th><th>الزمن</th><th>الفرق عن 2:30</th><th>متوسط النبض</th></tr>${splits.splits_400.map(s => `<tr><td class="num">${s.m}</td><td>${sec(s.s)}</td><td class="num ${s.s <= 150 ? "text-emerald-400" : "text-rose-300"}">${s.s - 150 > 0 ? "+" : ""}${s.s - 150} ث</td><td>${n0(s.avg_hr)}</td></tr>`).join("")}</table></div></div>`
      : `<div class="text-xs text-slate-400 mt-2">تحليل 400 م يظهر فقط من بيانات لفات/مسافة حقيقية لاختبار تجريبي (Garmin يوم التجربة، أو أزمنة 400 م تدخلها). لا توجد بيانات كافية بعد.</div>`}
    <details class="v4det mt-3"><summary>➕ تسجيل نتيجة اختبار تجريبي</summary><div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2 text-xs">
      <label class="v4lbl">التاريخ<input id="v4TrD" type="date" class="v4in" value="${todayDxb()}"></label><label class="v4lbl">المسافة (م)<input id="v4TrM" type="number" class="v4in" value="1600"></label>
      <label class="v4lbl">الزمن (د:ث)<input id="v4TrT" class="v4in" placeholder="12:30"></label><label class="v4lbl flex-row items-center gap-2"><input id="v4TrC" type="checkbox"> جري متواصل بلا مشي</label>
      <label class="v4lbl">زمن المشي الكلي (د:ث)<input id="v4TrW" class="v4in" placeholder="4:00"></label><label class="v4lbl">المسافة المتواصلة قبل أول مشي (م)<input id="v4TrCB" type="number" class="v4in"></label>
      <label class="v4lbl col-span-2 sm:col-span-5">أزمنة كل 400 م (اختياري، مفصولة بفاصلة)<input id="v4TrS" class="v4in" placeholder="2:45, 2:50, 2:55, 3:00"></label></div>
      <button type="button" id="v4TrSave" class="v4btn mt-2">حفظ وإعادة الحساب</button><div id="v4TrOut"></div></details>`)}
  ${card(`${h3("محاكي الزمن والإيقاع (حساب رياضي وليس بيانات جهاز)")}<input id="v4Sim" type="range" min="15" max="40" step="0.5" value="20" class="w-full accent-cyan-400"><div id="v4SimOut" class="grid grid-cols-4 gap-2 text-center text-xs mt-2"></div>`)}`;
  const tick = () => { const ms = new Date(C.countdown_to).getTime() - Date.now(), e = $("#v4Cd"); if (!e) return; if (ms <= 0) { e.textContent = "يوم الاختبار"; return; } const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3); e.textContent = `${d} يوم ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`; };
  tick(); clearInterval(cdTimer); cdTimer = setInterval(tick, 1000);
  const sim = () => { const mins = +$("#v4Sim").value, t = mins * 60, k = 3200 / t * 3.6; $("#v4SimOut").innerHTML = [["الزمن", hms(t)], ["الإيقاع/كم", hms(t / 3.2)], ["السرعة", fmt(k, 2) + " كم/س"], ["كل 400 م", hms(t / 8)]].map(([a, b]) => `<div class="v4kv"><span>${a}</span><b class="num">${b}</b></div>`).join(""); };
  $("#v4Sim").oninput = sim; sim();
  $("#v4TrSave").onclick = () => {
    const t = parseT($("#v4TrT").value), m = +$("#v4TrM").value;
    if (!t || !m) { $("#v4TrOut").innerHTML = `<div class="v4alert yellow">أدخل المسافة والزمن (مثل 12:30)</div>`; return; }
    const sp = $("#v4TrS").value.split(/[,،]/).map(parseT).filter(Boolean);
    saved("trials", {date: $("#v4TrD").value, distance_m: m, time_s: t, continuous: $("#v4TrC").checked, splits_400: sp.map((s, i) => ({m: (i + 1) * 400, s})),
      total_walk_s: parseT($("#v4TrW").value), cont_before_walk_m: +$("#v4TrCB").value || null}, "v4TrOut");
    const keep = $("#v4TrOut").innerHTML; done.delete("v4Test"); RENDER.v4Test(); done.add("v4Test"); $("#v4TrOut").innerHTML = keep;
  };
});

/* ================= 11. PLAN ================= */
const KIND_AR = {walk: "مشي", run: "جري/مشي", walk_or_rest: "مشي أو راحة", rest: "راحة", trial: "تجربة", test: "اختبار"};
const ST_CLS = {"مكتمل": "text-emerald-300", "متبقٍ": "text-slate-300", "راحة": "text-slate-400", "لم يُنفَّذ": "text-rose-300", "اليوم": "text-amber-300", "نشاط في يوم راحة": "text-amber-300", "راحة (اختياري)": "text-slate-400"};
lazy("v4Plan", function () {
  const P = V().plan, el = $("#v4Plan");
  if (!P || !(P.days || []).length) { el.innerHTML = card(`<div class="na">لا توجد خطة حالية</div>`); return; }
  const loc = store.list("plan_edits").filter(x => x.local);
  const days = P.days.map(d => Object.assign({}, d, ...loc.filter(e => e.date === d.date).map(e => ({title: e.title || d.title, kind: e.kind || d.kind, edited: e.at, localEdit: true}))));
  const RR = P.run_rules || {};
  const rows = days.map(d => {
    const s = d.success;
    return `<tr class="${d.date === today() ? "v4today" : ""}"><td class="whitespace-nowrap">${esc(d.dow)} ${dmy(d.date)}</td><td><span class="v4pill">${KIND_AR[d.kind] || esc(d.kind)}</span></td><td class="text-right">${esc(d.title)}${d.conditional ? `<div class="mt-1"><span class="v4chip border bg-amber-500/15 text-amber-200 border-amber-400/50">⚠ ${esc(d.conditional)}</span> <small class="text-slate-400">${esc(d.default_until_check || "")}</small></div>` : ""}${d.localEdit ? ` <small class="text-amber-300">(معدَّل محلياً)</small>` : d.edited ? ` <small class="text-amber-300">(معدَّل)</small>` : ""}</td>
      <td class="${ST_CLS[d.status] || ""} font-bold whitespace-nowrap">${esc(d.status)}</td>
      <td>${s ? `${s.ok === true ? "✅ ناجحة" : s.ok === false ? "❌ غير ناجحة" : "—"}<div class="text-[10.5px] text-slate-400">جولات <span class="num">${s.rounds}</span> · بدايات النبض <span class="num">${(s.bout_start_hrs || []).join("، ") || "—"}</span> · فوق 160: ${sec(s.over160_s)} · فوق 170: ${sec(s.over170_s)}${s.stair_step ? " · ⚠ تصاعد درجي" : ""}</div>` : (d.activities || []).length ? `<button type="button" class="v4link" data-an="${d.activities[0]}">تحليل</button>` : "—"}</td></tr>`;
  }).join("");
  const C = P.counts;
  el.innerHTML = card(`<div class="flex flex-wrap items-center justify-between gap-2">${h3("الجدول " + esc(P.version) + " · " + esc(P.status || ""))}<div class="flex flex-wrap gap-2 text-xs">
      <span class="v4pill">مكتمل <b class="num">${C.completed}</b></span><span class="v4pill">متبقٍ <b class="num">${C.remaining}</b></span><span class="v4pill">أيام راحة <b class="num">${C.rest}</b></span><span class="v4pill">لم يُنفَّذ <b class="num">${C.missed}</b></span></div></div>
    <div class="tablewrap mt-2"><table class="v4t"><tr><th>اليوم</th><th>النوع</th><th>الحصة</th><th>الحالة</th><th>نجاح الحصة</th></tr>${rows}</table></div>
    <details class="v4det mt-2"><summary>✏️ تعديل يوم في الجدول</summary><div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2 text-xs">
      <label class="v4lbl">اليوم<select id="v4PlD" class="v4in">${days.map(d => `<option value="${d.date}">${esc(d.dow)} ${d.date}</option>`).join("")}</select></label>
      <label class="v4lbl">النوع<select id="v4PlK" class="v4in">${Object.entries(KIND_AR).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="v4lbl">الوصف<input id="v4PlT" class="v4in" placeholder="مثال: مشي 30 د تحت 135"></label></div>
      <button type="button" id="v4PlSave" class="v4btn mt-2">حفظ التعديل</button><div id="v4PlOut"></div><div class="text-[11px] text-slate-400 mt-1">تعديل الخطة بقرار المدرب. يُحفظ في جوالك، و«حفظ للمزامنة» يعتمده في الموقع.</div></details>`, "card-emerald") +
  `<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">` +
  card(`${h3("سقوف النبض وقواعد الجري (معتمدة من الطبيب)")}<ul class="v4reasons">
    <li><b>الحصص العادية:</b> سقف الجري <span class="num">155</span> في كل التواريخ (بما فيها من 9/12). فوق 155: خفّف السرعة. عند <span class="num">160</span>: امشِ فوراً.</li>
    <li><b>التجارب (13/12، 17/12) واختبار 21/12:</b> مسموح حتى <span class="num">160</span>. عند <span class="num">165</span>: امشِ. فوق <span class="num">170</span> لأكثر من 30 ث: أوقف الجري. ذروة ≥ <span class="num">185</span>: الحصة إجهاد مرتفع (أحمر).</li>
    <li>سقف المشي <span class="num">${RR.walk_cap_hr}</span> · السقوف قابلة للتعديل</li>
    <li>سرعة الجري <span class="num">${(RR.run_speed_kmh || []).join("–")}</span> كم/س · إحماء ${RR.warmup_walk_min} د مشي وتهدئة ${RR.cooldown_walk_min} د</li>
    <li>ابدأ الجولة التالية عند نبض ≤ <span class="num">${RR.next_bout_when_hr_at_or_below}</span> أو بعد ${RR.max_walk_between_bouts_min} د مشي كحد أقصى</li>
    <li>إذا بقي النبض فوق <span class="num">${RR.stop_running_if_hr_above_after_3min_walk}</span> بعد 3 د مشي: أوقف الجري وامشِ الباقي</li>
    <li>${esc(RR.stair_step_rule || "")}</li>
    <li><b>التدرّج:</b> ${esc(RR.progression || "")}</li></ul>`) +
  card(`${h3("نجاح الحصة")}<ul class="v4reasons">${(P.session_success || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>`) +
  card(`${h3("شروط الصباح")}<ul class="v4reasons">${((P.morning_conditions || {}).no_running_walk_instead_if || []).map(x => `<li>لا جري (مشي بدلاً منه) إذا: ${esc(x)}</li>`).join("")}<li>يوم الجري يحتاج: ${esc(((P.morning_conditions || {}).run_day_requires_any || []).join(" أو "))}</li><li>${esc((P.morning_conditions || {}).recovery_34_49 || "")}</li><li>التدريب قبل <bdi>${esc((P.morning_conditions || {}).train_before || "")}</bdi></li></ul>`) +
  `</div>`;
  const G = P.peak_gate;
  if (G) el.insertAdjacentHTML("beforeend", card(`${h3("بوابة قمم النبض (10/12 والتجارب)")}<div class="v4alert yellow"><b>${esc(G.label || "")}</b> — ${esc(G.default_until_check || "")}</div>
      <div class="text-xs text-slate-300 mt-1">${esc(G.coach_rule || "")}</div><div class="text-xs text-slate-400">الحالة: ${esc(G.status || "")}. نتائج تحليل شكل الذروة المبدئية في قسم «المنهجية والفريق».</div>`));
  $("#v4PlSave").onclick = () => { const e = {date: $("#v4PlD").value, kind: $("#v4PlK").value, title: $("#v4PlT").value.trim() || undefined}; saved("plan_edits", e, "v4PlOut"); const k = $("#v4PlOut").innerHTML; done.delete("v4Plan"); RENDER.v4Plan(); done.add("v4Plan"); $("#v4PlOut").innerHTML = k; };
});

/* ================= 2. PROGRESS ================= */
let progWin = 0;
lazy("v4Progress", function () {
  const P = V().progress, el = $("#v4Progress");
  const fmtv = (r, v) => v == null ? `<span class="na">${NA}</span>` : r.unit === "s" ? sec(v) : `<span class="num">${fmt(v, 2)}</span> <small class="text-slate-400">${esc(r.unit)}</small>`;
  const draw = () => {
    const W = P.windows[progWin];
    $("#v4ProgBody").innerHTML = `<div class="text-[11px] text-slate-400 mb-2">${esc(W.desc)}</div><div class="tablewrap"><table class="v4t"><tr><th>المؤشر</th><th>الفترة السابقة</th><th>الفترة الحالية</th><th>التغيّر</th><th>المصدر</th></tr>${W.rows.map(r =>
      `<tr><td class="text-right">${esc(r.name)}${r.type !== "measured" ? ` <small class="text-slate-500">(${r.type === "estimated" ? "تقدير" : "محسوب"})</small>` : ""}</td><td>${fmtv(r, r.a)} <small class="text-slate-500">n=${r.na}</small></td><td>${fmtv(r, r.b)} <small class="text-slate-500">n=${r.nb}</small></td><td>${pct(r.pct, r.better)} ${r.better === true ? "تحسّن" : r.better === false ? "تراجع" : ""}</td><td>${esc(r.src)}</td></tr>`).join("")}</table></div>`;
    document.querySelectorAll(".v4pw").forEach((b, i) => b.classList.toggle("tab-active", i === progWin));
  };
  el.innerHTML = card(`<div class="flex flex-wrap gap-2 mb-3">${P.windows.map((w, i) => `<button type="button" class="v4pw v4btn-o" data-i="${i}">${esc(w.label)}</button>`).join("")}</div><div id="v4ProgBody"></div>
    <div class="text-[11px] text-slate-400 mt-2 leading-relaxed">${esc(P.method)}<br><b>${esc(P.no_overall)}</b></div>`);
  el.querySelectorAll(".v4pw").forEach(b => b.onclick = () => { progWin = +b.dataset.i; draw(); });
  draw();
});

/* ================= 4. WORKOUT ANALYZER ================= */
function similarPrev(a, n = 3) {
  const k = a.cls4 && a.cls4.kind; const idx = D.acts.findIndex(x => x.id === a.id);
  return D.acts.slice(0, idx).filter(x => x.cls4 && x.cls4.kind === k).slice(-n).reverse();
}
const myCaps = () => { try { return Object.assign({run: null, walk: null}, JSON.parse(localStorage.getItem("fd_caps") || "{}")); } catch (_) { return {run: null, walk: null}; } };
const myZones = () => { try { return JSON.parse(localStorage.getItem("fd_zones") || "null"); } catch (_) { return null; } };
window.v4Analyze = async function (id) {
  const a = actBy(id); if (!a) return;
  const an = a.an, c = a.cls4 || {}, m = $("#anModal"), b = $("#anBody");
  const ZR = (a.zones || []).map((z, i, arr) => ({z: z.z, low: z.low, high: arr[i + 1] ? arr[i + 1].low - 1 : null, s: z.s}));
  const zt = ZR.reduce((s, z) => s + z.s, 0);
  const DT = V().team.doctor.during_workout;
  const docFlags = [];
  if (an) {
    if (an.longest_over170_s > DT.stop_hr_over_seconds) docFlags.push(["red", `النبض فوق ${DT.stop_hr_over} لمدة ${an.longest_over170_s} ث متواصلة (> ${DT.stop_hr_over_seconds} ث): القاعدة = أوقف الجري وامشِ`]);
    const f = an.gaps.filter(g => g.rec125_fail); if (f.length) docFlags.push(["red", `النبض لم ينزل تحت ${DT.recovery_hr_below} خلال 4 د مشي بعد ${f.length} جولة`]);
    if (an.stair_step) docFlags.push(["yellow", `تصاعد درجي في نبض بداية الجولات (${an.bout_start_hrs.join(" → ")}): أوقف الجري من الجولة 3`]);
  }
  if ((a.max_hr || 0) >= DT.peak_flag_hr) docFlags.push(["red", DT.peak_flag_text + ` — هذه الحصة ${a.max_hr}`]);
  const pr = (V().peak_review || []).find(p => String(p.activity_id) === String(a.id));
  const sim = similarPrev(a);
  const ps = ((V().plan || {}).days || []).find(d => d.success && String(d.success.activity_id) === String(a.id));
  const caps = myCaps(), cap = c.cap || {};
  const rpe = store.list("rpe").filter(x => String(x.activity_id) === String(a.id)).slice(-1)[0];
  b.innerHTML = `<div class="space-y-3">
    <div class="flex flex-wrap items-center gap-2"><span class="cbadge ${c.c}">${esc(COL_AR[c.c] || c.c || NA)}</span>${c.c === "red" && c.benefit ? `<span class="v4pill">فئة الفائدة: ${esc(COL_SHORT[c.benefit] || c.benefit)}</span>` : ""}${c.off_plan ? `<span class="v4pill text-amber-300">${esc(c.off_plan)}</span>` : ""}<span class="v4pill">مستوى الإجهاد: ${{high: "مرتفع", moderate: "متوسط", low: "منخفض"}[c.stress] || NA}</span><span class="text-[11px] text-slate-400">قاعدة ${esc(c.rule_version || "")}${c.frozen ? " · مجمَّد " + esc(when(c.frozen)) : c.final === false ? " · مؤقت (ينتظر استشفاء اليوم التالي)" : ""}</span></div>
    <h3 class="text-lg font-black text-white">${TYPE_AR[a.type] || esc(a.type)} · ${wdOf(a.date)} ${dmy(a.date)} <bdi>${t12(a.time)}</bdi></h3>
    <ul class="v4reasons">${(c.why || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    ${c.components ? `<div>${h3("مكوّنات قاعدة الأحمر (كل مكوّن منفصل)" + (c.tag ? ` <small class="text-amber-300">موسومة: ${c.tag === "trial" ? "تجربة" : "اختبار"}</small>` : ""))}
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs mt-1">${c.components.items.map(x => `<div class="v4item ${x.hit ? "red" : ""}"><span class="text-[10.5px] text-slate-400">${esc(x.name)}</span><b class="num text-white">${x.value_s !== undefined ? (x.value_s != null ? hms(x.value_s) : NA) : (x.value != null ? fmt(x.value, x.unit === "%" ? 0 : 0) + " " + esc(x.unit) : NA)}</b>${x.longest_s != null ? `<small class="text-slate-400">أطول مقطع ${hms(x.longest_s)}</small>` : ""}${x.rule ? `<small class="${x.hit ? "text-rose-300 font-bold" : "text-slate-500"}">${x.hit ? "✔ متحقق: " : ""}${esc(x.rule)}</small>` : ""}</div>`).join("")}</div>
      ${c.c === "red" ? `<div class="v4alert red mt-1"><b>سبب الأحمر:</b> ${esc(c.components.red_reasons.join(" · ") || (c.flags || []).join(" · "))}</div>` : `<div class="text-[11px] text-slate-400 mt-1">لا يتحقق أي مكوّن من مكوّنات الأحمر في هذه الحصة.</div>`}</div>` : ""}
    ${docFlags.length ? `<div class="space-y-1">${docFlags.map(([l, t]) => `<div class="v4alert ${l}">${esc(t)}</div>`).join("")}</div>` : ""}
    ${pr ? `<div class="v4alert yellow"><b>مراجعة الذروة (${esc(pr.status)}):</b> ${esc(pr.verdict)} · فوق 170: ${sec(pr.over170_s)} (أطول مقطع ${sec(pr.longest_over170_s)}) · السرعة عند الذروة ${kmh(pr.kmh_at_peak)}</div>` : ""}
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
      ${[["متوسط النبض", n0(a.avg_hr)], ["أعلى نبض", n0(a.max_hr)], ["سرعة الجري الفعلية (الجولات فقط)", kmh(an && an.run_kmh)], ["متوسط سرعة الحصة كاملة", kmh(a.kmh) + (a.gps ? "" : " *")],
         ["مجموع الجري", sec(an && an.run_s)], ["مجموع المشي", sec(an && an.walk_s)], ["أطول جري متواصل", sec(an && an.longest_bout_s) + (an && an.longest_bout_m ? ` (<span class="num">${an.longest_bout_m}</span> م)` : "")], ["عدد جولات الجري", n0(an && an.n_bouts)],
         ["المدة", sec(a.dur_s)], ["المسافة", isNum(a.km) ? `<span class="num">${a.km}</span> كم${a.gps ? "" : " *"}` : `<span class="na">${NA}</span>`], ["الأثر الهوائي/اللاهوائي (تقدير)", `<span class="num">${fmt(a.aero_te, 1) ?? "—"} / ${fmt(a.anaero_te, 1) ?? "—"}</span>`], ["سقف هذه الحصة", `<span class="num">${cap.hr ?? "—"}</span> (${esc(cap.applies || "")}) · فوقه ${sec(cap.over_s)}`]
        ].map(([k, v]) => `<div class="v4kv"><span>${k}</span><b>${v}</b></div>`).join("")}</div>
    ${!an ? `<div class="v4alert yellow">${esc(a.an_note || "لا توجد بيانات ثانية بثانية لهذا التمرين")}</div>` : `
    <div class="text-xs"><b>الوقت فوق حدود النبض:</b> ${["135", "155", "160", "165", "170"].map(t => `<span class="v4pill">فوق ${t}: ${sec(an.over[t])}</span>`).join(" ")} <span class="v4pill">أطول مقطع فوق 170: ${sec(an.longest_over170_s)}</span>${caps.run || caps.walk ? ` <span class="v4pill text-cyan-300">سقفك المعدَّل: يُحسب في الرسم أدناه</span>` : ""}</div>
    ${an.bouts.length ? `<div class="tablewrap"><table class="v4t"><tr><th>الجولة</th><th>المدة</th><th>المسافة م</th><th>السرعة</th><th>متوسط/أعلى نبض</th><th>نبض البداية→النهاية</th><th>مشي بعدها</th><th>هبوط 60 ث</th><th>حتى &lt;125</th><th>نبض بداية التالية</th></tr>${an.bouts.map((x, i) => { const g = an.gaps[i] || {}; return `<tr><td class="num">${i + 1}</td><td>${sec(x.dur_s)}</td><td>${n0(x.dist_m)}</td><td>${kmh(x.kmh)}</td><td><span class="num">${x.avg_hr ?? "—"}/${x.max_hr ?? "—"}</span></td><td><span class="num">${x.start_hr ?? "—"}→${x.end_hr ?? "—"}</span></td><td>${sec(g.walk_s)}</td><td>${n0(g.drop_60s)}</td><td class="${g.rec125_fail ? "text-rose-300" : ""}">${g.t_to_125_s != null ? sec(g.t_to_125_s) : "لم ينزل"}</td><td>${n0(g.next_start_hr)}</td></tr>`; }).join("")}</table></div>`
      : `<div class="text-xs text-slate-400">لا توجد جولات جري (إيقاع مزدوج ≥ 135 خطوة/د لمدة ≥ 20 ث) في هذه الحصة.</div>`}
    <div class="chartbox"><canvas id="anHr"></canvas></div><div class="text-[11px] text-slate-400">النبض والسرعة كل 10 ث من Garmin. الخط الأحمر = سقف الحصة${caps.run || caps.walk ? "، والبرتقالي = سقفك المعدَّل" : ""}.</div>`}
    ${ZR.length ? `<div>${h3("الوقت في مناطق النبض (حدود Garmin المحفوظة مع هذه الحصة)")}<div class="grid grid-cols-5 gap-1.5 text-center text-[11px] mt-1">${ZR.map(z => `<div class="v4zone z${z.z}"><b>Z${z.z}</b><div class="num">${z.low ?? "—"}${z.high ? "–" + z.high : "+"}</div><div class="num">${hms(z.s)}</div><div class="num">${zt ? Math.round(z.s / zt * 100) : "—"}%</div></div>`).join("")}</div></div>` : ""}
    ${an && an.splits_km.length ? `<div class="text-xs"><b>كل كيلومتر (مسافة الساعة):</b> ${an.splits_km.map(s => `<span class="v4pill">كم ${s.m / 1000}: ${sec(s.s)} · نبض ${s.avg_hr ?? "—"}</span>`).join(" ")}</div>` : ""}
    ${ps ? `<div class="v4alert ${ps.success.ok ? "green" : ps.success.ok === false ? "red" : "yellow"}"><b>نجاح حصة الخطة (${esc(ps.title)}):</b> ${ps.success.checks.map(([t, v]) => `${v === true ? "✅" : v === false ? "❌" : "—"} ${esc(t)}`).join(" · ")}</div>` : ""}
    <div>${h3("مقارنة تلقائية بآخر 3 تمارين مشابهة (" + esc({walk: "مشي", intervals: "جري/مشي متقطع", run: "جري"}[c.kind] || "") + ")")}${sim.length ? `<div class="tablewrap"><table class="v4t"><tr><th>الحصة</th><th>اللون</th><th>الجولات</th><th>أطول جولة</th><th>سرعة الجري</th><th>متوسط/أعلى نبض</th><th>فوق السقف</th><th>هبوط 60 ث</th></tr>${[a, ...sim].map((x, i) => `<tr class="${i === 0 ? "v4today" : ""}"><td>${i === 0 ? "هذه" : ""} ${dmy(x.date)}</td><td><i class="dot ${x.cls4 ? x.cls4.c : "grey"}"></i></td><td>${n0(x.an && x.an.n_bouts)}</td><td>${sec(x.an && x.an.longest_bout_s)}</td><td>${kmh(x.an && x.an.run_kmh)}</td><td><span class="num">${x.avg_hr ?? "—"}/${x.max_hr ?? "—"}</span></td><td>${sec(x.cls4 && x.cls4.cap.over_s)}</td><td>${n0(x.an && x.an.hr_rec_60s, 1)}</td></tr>`).join("")}</table></div>` : `<div class="text-xs text-slate-400">لا توجد تمارين مشابهة سابقة</div>`}</div>
    <div class="flex flex-wrap items-end gap-2 text-xs"><label class="v4lbl">الجهد المُدرك RPE (1–10)<input id="anRpe" type="number" min="1" max="10" class="v4in w-24" value="${rpe ? esc(rpe.rpe) : ""}"></label><button type="button" id="anRpeSave" class="v4btn">حفظ RPE</button><button type="button" class="v4btn-o" id="anDay">افتح اليوم في التقويم</button><div id="anRpeOut" class="w-full"></div></div>
    <div class="text-[11px] text-slate-400">* بلا GPS: المسافة والسرعة تقدير ساعة المعصم. الأثر التدريبي تقدير من Garmin وليس دليلاً على اكتساب لياقة فورية.</div></div>`;
  m.hidden = false; document.body.classList.add("v4noscroll");
  $("#anRpeSave").onclick = () => { const v = +$("#anRpe").value; if (v >= 1 && v <= 10) saved("rpe", {activity_id: a.id, date: a.date, rpe: v}, "anRpeOut"); };
  $("#anDay").onclick = () => { v4Close(); if (window.proOpenDay) proOpenDay(a.date, true); };
  if (an && a.stream) {
    try {
      const st = await (await fetch(`data/streams/${a.id}.json`)).json();
      if (st && st.t) {
        const capLine = cap.hr, my = c.kind === "walk" ? caps.walk : caps.run;
        mk("anHr", {type: "line", data: {labels: st.t.map(t => hms(t)), datasets: [
          {label: "النبض", data: st.hr, borderColor: "#f43f5e", pointRadius: 0, borderWidth: 1.5, yAxisID: "y"},
          {label: "السرعة كم/س", data: (st.speed || []).map(s => s == null ? null : +(s * 3.6).toFixed(2)), borderColor: "#22d3ee", pointRadius: 0, borderWidth: 1, yAxisID: "y1"},
          ...(capLine ? [{label: "سقف الحصة " + capLine, data: st.t.map(() => capLine), borderColor: "#ef4444", borderDash: [6, 4], pointRadius: 0, borderWidth: 1}] : []),
          ...(my ? [{label: "سقفك " + my, data: st.t.map(() => my), borderColor: "#f59e0b", borderDash: [3, 3], pointRadius: 0, borderWidth: 1}] : [])]},
          options: {animation: false, interaction: {mode: "index", intersect: false}, scales: {x: {ticks: {maxTicksLimit: 8}}, y: {title: {display: true, text: "bpm"}}, y1: {position: "right", grid: {display: false}}}}});
        if (my) { const over = st.hr.reduce((s, h) => s + (h != null && h > my ? 10 : 0), 0); b.querySelector(".text-cyan-300") && (b.querySelector(".text-cyan-300").innerHTML = `سقفك المعدَّل ${my}: فوقه ≈ ${hms(over)} (من عينات 10 ث)`); }
      }
    } catch (e) { console.warn("stream", e); }
  }
};
function v4Close() { $("#anModal").hidden = true; document.body.classList.remove("v4noscroll"); if (charts.anHr) { charts.anHr.destroy(); delete charts.anHr; } }

/* ================= 6. LOAD MONITORING ================= */
lazy("v4Load", function () {
  const L = V().load, el = $("#v4Load");
  const d = L.daily.slice(-90), wk = L.weeks.slice(-12);
  el.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
      ${[["حمل آخر 7 أيام", n0(L.sum7, 1)], ["حمل آخر 28 يوماً", n0(L.sum28, 1)], ["الحاد (EWMA 7)", n0(L.acute, 1)], ["المزمن (EWMA 28)", n0(L.chronic, 1)],
         ["النسبة الحاد/المزمن", L.acwr != null ? `<span class="num ${L.acwr > 1.5 ? "text-rose-300" : ""}">${fmt(L.acwr, 2)}</span>` : `<span class="na">${L.enough_days ? NA : "أقل من 21 يوماً"}</span>`], ["أيام تدريب متتالية", n0(L.consecutive_train)],
         ["أيام راحة (7 / 28)", `<span class="num">${L.rest7} / ${L.rest28}</span>`], ["استشفاء WHOOP (7 أيام مقابل قبلها)", `<span class="num">${L.rec7 ?? "—"}% / ${L.rec7_prev ?? "—"}%</span>`]].map(([k, v]) => `<div class="v4kv"><span>${k}</span><b>${v}</b></div>`).join("")}</div>
    ${L.flags.length ? L.flags.map(f => `<div class="v4alert yellow">⚠ ${esc(f)}</div>`).join("") : `<div class="v4alert green">لا توجد مؤشرات إجهاد متراكم حسب القواعد الحالية.</div>`}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${card(`${h3("الحمل اليومي والحاد والمزمن (آخر 90 يوماً)")}<div class="chartbox"><canvas id="v4LoadC"></canvas></div>`)}
      ${card(`${h3("نسبة الحمل الحاد إلى المزمن (ACWR)")}<div class="chartbox"><canvas id="v4AcwrC"></canvas></div><div class="text-[11px] text-slate-400">تنبيه فقط فوق <span class="num">1.5</span>، وليس بوابة قرار.</div>`)}
      ${card(`${h3("حجم التدريب الأسبوعي (الإثنين–الأحد)")}<div class="chartbox"><canvas id="v4WeekC"></canvas></div><div class="tablewrap"><table class="v4t"><tr><th>الأسبوع</th><th>الحمل</th><th>الدقائق</th><th>أيام تدريب/راحة</th><th>تغيّر الحمل</th></tr>${wk.slice().reverse().map(w => `<tr><td>${dmy(w.week)}${w.complete ? "" : " (جارٍ)"}</td><td>${n0(w.load, 1)}</td><td>${n0(w.min)}</td><td class="num">${w.train_days}/${w.rest_days}</td><td>${pct(w.load_change_pct, null)}</td></tr>`).join("")}</table></div>`)}
      ${card(`${h3("اتجاه الاستشفاء (WHOOP)")}<div class="chartbox"><canvas id="v4RecC"></canvas></div>`)}
    </div>
    <div class="text-[11px] text-slate-400 leading-relaxed">${esc(L.method)} · مصدر الحمل: ${esc(L.load_sources.join("، ") || NA)}. ${esc(L.caveat)}<br><b>${esc(L.disclaimer)}</b></div>`;
  const lab = d.map(x => x.d);
  mk("v4LoadC", {type: "bar", data: {labels: lab, datasets: [{label: "الحمل اليومي", data: d.map(x => x.load), backgroundColor: "#22d3ee66"}, {type: "line", label: "حاد", data: d.map(x => x.acute), borderColor: "#f59e0b", pointRadius: 0}, {type: "line", label: "مزمن", data: d.map(x => x.chronic), borderColor: "#a78bfa", pointRadius: 0}]}, options: {scales: {x: {ticks: {maxTicksLimit: 8}}}}});
  mk("v4AcwrC", {type: "line", data: {labels: lab, datasets: [{label: "ACWR", data: d.map(x => x.acwr), borderColor: "#10b981", pointRadius: 0, spanGaps: false}, {label: "1.5", data: lab.map(() => 1.5), borderColor: "#f43f5e", borderDash: [5, 4], pointRadius: 0}]}, options: {scales: {x: {ticks: {maxTicksLimit: 8}}}}});
  mk("v4WeekC", {type: "bar", data: {labels: wk.map(w => w.week), datasets: [{label: "الحمل", data: wk.map(w => w.load), backgroundColor: "#10b98188"}, {label: "الدقائق", data: wk.map(w => w.min), backgroundColor: "#3b82f688"}]}});
  const dd = Object.keys(D.days).sort().slice(-60);
  mk("v4RecC", {type: "line", data: {labels: dd, datasets: [{label: "استشفاء WHOOP %", data: dd.map(k => D.days[k].w_recovery), borderColor: "#10b981", pointRadius: 1.5, spanGaps: false}]}, options: {scales: {y: {min: 0, max: 100}, x: {ticks: {maxTicksLimit: 8}}}}});
});

/* ================= 8. HR ZONES ================= */
lazy("v4Zones", function () {
  const Z = V().zones, el = $("#v4Zones"), caps = myCaps(), mz = myZones();
  const cur = Z.current || [];
  const wk = Z.weekly.slice(-8), mo = Z.monthly.slice(-6);
  const rows = (arr, lbl) => arr.slice().reverse().map(r => `<tr><td>${lbl(r.k)}</td>${r.min.map((m, i) => `<td><span class="num">${m}</span> د <small class="text-slate-500">${r.pct[i] ?? "—"}%</small></td>`).join("")}</tr>`).join("");
  const capRows = D.acts.slice(-12).reverse().map(a => { const c = a.cls4 && a.cls4.cap; return `<tr><td>${dmy(a.date)}</td><td>${TYPE_AR[a.type] || ""}</td><td class="num">${c ? c.hr : "—"}</td><td>${sec(c && c.over_s)}</td><td>${a.an ? sec(a.an.over["155"]) : "—"}</td><td>${a.an ? sec(a.an.over["160"]) : "—"}</td></tr>`; }).join("");
  el.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    ${card(`${h3("حدود المناطق الحالية (Garmin)", ` <small class="text-slate-400 font-normal">من آخر تمرين ${dmy(Z.current_from)}</small>`)}
      <div class="grid grid-cols-5 gap-1.5 text-center text-[11px] mt-2">${cur.map((z, i) => `<div class="v4zone z${z.z}"><b>Z${z.z}</b><div class="num">${z.low ?? "—"}${z.high ? "–" + z.high : "+"}</div>${mz && mz[i] ? `<div class="text-amber-300 num">معدَّل: ${mz[i]}+</div>` : ""}</div>`).join("") || `<div class="na col-span-5">${NA}</div>`}</div>
      <details class="v4det mt-2"><summary>✏️ عدّل الحدود لتطابق إعدادات ساعتك</summary><div class="grid grid-cols-5 gap-1 mt-2">${[0, 1, 2, 3, 4].map(i => `<input class="v4in v4zin" type="number" placeholder="Z${i + 1}" value="${mz ? mz[i] : (cur[i] ? cur[i].low : "")}">`).join("")}</div><button type="button" id="v4ZSave" class="v4btn mt-2">حفظ</button><div id="v4ZOut"></div></details>
      <div class="text-[11px] text-slate-400 mt-2">${esc(Z.note)}</div>`)}
    ${card(`${h3("سقف النبض")}<div class="grid grid-cols-2 gap-2 text-xs">
      <div class="v4kv"><span>سقف الجري الآن (${esc(Z.caps_now.label || "")})</span><b class="num">${Z.caps_now.run}</b></div><div class="v4kv"><span>سقف المشي</span><b class="num">${Z.caps_now.walk}</b></div></div>
      <div class="text-xs mt-2 space-y-1">${(Z.caps_history || []).map(c => c.applies_to === "trial_or_test"
        ? `<div class="v4pill">${esc(c.label)}: مسموح حتى <b class="num">${c.allowed_up_to}</b> · عند <b class="num">${c.walk_at}</b> امشِ · فوق 170 لأكثر من 30 ث أوقف الجري · ذروة ≥ 185 أحمر</div>`
        : `<div class="v4pill">${esc(c.label)}${c.from !== undefined && !c.applies_to ? (c.from ? " من " + c.from : " حتى " + c.to) : ""}: جري <b class="num">${c.run}</b> (فوقه خفّف، وعند <b class="num">${c.walk_at ?? 160}</b> امشِ) / مشي <b class="num">${c.walk}</b></div>`).join("")}</div>
      ${Z.caps_rule ? `<div class="text-[11px] text-slate-400 mt-1">${esc(Z.caps_rule)}</div>` : ""}
      <div class="grid grid-cols-2 gap-2 mt-2 text-xs"><label class="v4lbl">سقفي للجري<input id="v4CapR" type="number" class="v4in" value="${caps.run ?? ""}" placeholder="${Z.caps_now.run}"></label><label class="v4lbl">سقفي للمشي<input id="v4CapW" type="number" class="v4in" value="${caps.walk ?? ""}" placeholder="${Z.caps_now.walk}"></label></div>
      <button type="button" id="v4CapSave" class="v4btn mt-2">حفظ السقف</button><div id="v4CapOut"></div>
      <div class="text-[11px] text-slate-400 mt-2">${esc(V().team.doctor.hr_caps.note)}</div>`)}
  </div>
  ${card(`${h3("الوقت فوق السقف في آخر 12 حصة (كل حصة بسقف تاريخها)")}<div class="tablewrap"><table class="v4t"><tr><th>التاريخ</th><th>النوع</th><th>السقف</th><th>فوق السقف</th><th>فوق 155</th><th>فوق 160</th></tr>${capRows}</table></div>`)}
  ${(() => { const A = V().cap_adherence; if (!A) return ""; const wk = A.weeks.slice(-12);
    return card(`${h3("الالتزام بالسقف — دقائق فوق 160 أسبوعياً (مؤشر المدرب الرئيسي للتقدّم)")}<div class="chartbox"><canvas id="v4CapAdh"></canvas></div>
      <div class="tablewrap"><table class="v4t"><tr><th>الأسبوع (الإثنين)</th><th>حصص</th><th>دقائق فوق 160</th><th>التغيّر عن الأسبوع السابق</th><th>دقائق فوق 155</th><th>حصص حمراء</th></tr>${wk.slice().reverse().map(w => `<tr><td>${dmy(w.week)}${w.complete ? "" : " (جارٍ)"}</td><td class="num">${w.n}</td><td>${w.over160_min != null ? `<b class="num">${fmt(w.over160_min, 1)}</b>` : `<span class="na">${NA}</span>`}</td><td>${w.change_min != null ? `<span class="num ${w.change_min < 0 ? "text-emerald-400" : w.change_min > 0 ? "text-rose-300" : ""}">${w.change_min > 0 ? "+" : ""}${fmt(w.change_min, 1)} د</span>${w.change_pct != null ? ` <small class="text-slate-400">(${w.change_pct > 0 ? "+" : ""}${fmt(w.change_pct, 0)}%)</small>` : ""}` : "—"}</td><td>${w.over155_min != null ? `<span class="num">${fmt(w.over155_min, 1)}</span>` : NA}</td><td class="num">${w.red}</td></tr>`).join("")}</table></div>
      <div class="text-[11px] text-slate-400 mt-1">${esc(A.note)}</div>`); })()}
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    ${card(`${h3("المقارنة الأسبوعية (دقائق ونسبة)")}<div class="chartbox"><canvas id="v4ZW"></canvas></div><div class="tablewrap"><table class="v4t"><tr><th>الأسبوع</th><th>Z1</th><th>Z2</th><th>Z3</th><th>Z4</th><th>Z5</th></tr>${rows(wk, k => dmy(k))}</table></div>`)}
    ${card(`${h3("المقارنة الشهرية")}<div class="tablewrap"><table class="v4t"><tr><th>الشهر</th><th>Z1</th><th>Z2</th><th>Z3</th><th>Z4</th><th>Z5</th></tr>${rows(mo, k => AR_MONTHS[+k.slice(5) - 1])}</table></div>`)}
  </div>`;
  const ZC = ["#64748b", "#10b981", "#06b6d4", "#f59e0b", "#f43f5e"];
  mk("v4ZW", {type: "bar", data: {labels: wk.map(w => w.k), datasets: [0, 1, 2, 3, 4].map(i => ({label: "Z" + (i + 1), data: wk.map(w => w.min[i]), backgroundColor: ZC[i]}))}, options: {scales: {x: {stacked: true}, y: {stacked: true}}}});
  if (V().cap_adherence && $("#v4CapAdh")) { const wk = V().cap_adherence.weeks.slice(-12); mk("v4CapAdh", {type: "bar", data: {labels: wk.map(w => w.week.slice(5).split("-").reverse().map(Number).join("/")), datasets: [{label: "دقائق فوق 160", data: wk.map(w => w.over160_min), backgroundColor: wk.map(w => w.complete ? "#f43f5e99" : "#f43f5e44")}]}, options: {plugins: {legend: {display: false}}}}); }
  $("#v4ZSave").onclick = () => { const v = [...document.querySelectorAll(".v4zin")].map(x => x.value ? +x.value : null); try { localStorage.setItem("fd_zones", JSON.stringify(v)); } catch (_) {} saved("zones", {date: todayDxb(), lows: v}, "v4ZOut"); };
  $("#v4CapSave").onclick = () => { const c = {run: +$("#v4CapR").value || null, walk: +$("#v4CapW").value || null}; try { localStorage.setItem("fd_caps", JSON.stringify(c)); } catch (_) {} saved("hr_caps", Object.assign({date: todayDxb()}, c), "v4CapOut"); };
});

/* ================= 7. RADAR ================= */
lazy("v4Radar", function () {
  const R = V().radar, el = $("#v4Radar");
  const tests = store.list("tests");
  const axes = p => p.axes.map(x => { if ((x.key === "strength" || x.key === "flexibility") && x.v == null) { const t = tests.filter(y => y.test === (x.key === "strength" ? "pushups_full" : "sit_reach_cm") && y.date <= p.end).slice(-1)[0]; if (t) return Object.assign({}, x, {v: Math.min(100, Math.round(+t.value / (x.key === "strength" ? 24 : 21) * 1000) / 10), date: t.date, src: "إدخال محلي"}); } return x; });
  const now = axes(R.now), prev = axes(R.prev);
  el.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    ${card(`<div class="chartbox sq"><canvas id="v4RadarC"></canvas></div><div class="text-[11px] text-slate-400">${esc(R.note)} المحور غير المقاس لا يُرسم كصفر: يظهر فراغاً ويُكتب «${NA}».</div>`)}
    ${card(`<div class="tablewrap"><table class="v4t"><tr><th>المحور</th><th>هذا الأسبوع</th><th>الأسبوع السابق</th><th>المصدر والتاريخ</th></tr>${now.map((x, i) => `<tr><td class="text-right">${esc(x.label)}</td><td>${n0(x.v, 1)}</td><td>${n0(prev[i].v, 1)}</td><td class="text-[11px]">${esc(x.src)} ${dmy(x.date)}</td></tr>`).join("")}</table></div>
      <details class="v4det mt-2"><summary>معادلة كل محور</summary><ul class="v4reasons">${now.map(x => `<li><b>${esc(x.label)}:</b> ${esc(x.formula)}</li>`).join("")}</ul></details>
      <details class="v4det mt-2"><summary>➕ تسجيل اختبار قوة أو مرونة</summary><div class="grid grid-cols-3 gap-2 mt-2 text-xs"><label class="v4lbl">الاختبار<select id="v4TsK" class="v4in"><option value="pushups_full">ضغط كامل (عدد)</option><option value="sit_reach_cm">الجلوس ومد اليدين (سم)</option></select></label><label class="v4lbl">القيمة<input id="v4TsV" type="number" class="v4in"></label><label class="v4lbl">التاريخ<input id="v4TsD" type="date" class="v4in" value="${todayDxb()}"></label></div><button type="button" id="v4TsSave" class="v4btn mt-2">حفظ</button><div id="v4TsOut"></div></details>
      ${(R.history || []).length > 1 ? `<details class="v4det mt-2"><summary>سجل الرادار الأسبوعي المحفوظ (${R.history.length} أسابيع)</summary><div class="tablewrap"><table class="v4t"><tr><th>الأسبوع</th>${R.history[0].axes.map(a => `<th>${esc(a.label)}</th>`).join("")}</tr>${R.history.slice().reverse().map(h => `<tr><td>${dmy(h.start)}${h.frozen ? "" : " (جارٍ)"}</td>${h.axes.map(a => `<td>${n0(a.v, 1)}</td>`).join("")}</tr>`).join("")}</table></div></details>` : ""}`)}
  </div>`;
  mk("v4RadarC", {type: "radar", data: {labels: now.map(x => x.label), datasets: [
    {label: "هذا الأسبوع", data: now.map(x => x.v), borderColor: "#3fe0d0", backgroundColor: "#3fe0d033", spanGaps: false},
    {label: "الأسبوع السابق", data: prev.map(x => x.v), borderColor: "#a88bff", backgroundColor: "#a88bff22", borderDash: [5, 4], spanGaps: false}]},
    options: {scales: {r: {min: 0, max: 100, ticks: {display: false}, grid: {color: "#2a3658"}, angleLines: {color: "#2a3658"}, pointLabels: {font: {size: 10.5}}}}}});
  $("#v4TsSave").onclick = () => { const v = +$("#v4TsV").value; if (!v) return; saved("tests", {date: $("#v4TsD").value, test: $("#v4TsK").value, value: v}, "v4TsOut"); };
});

/* ================= 9. BODY & NUTRITION ================= */
const NUT = d => "fd_nut_" + d;
function nutGet(d) { let n = {}; try { n = JSON.parse(localStorage.getItem(NUT(d)) || "{}"); } catch (_) {} let f = {}; try { f = JSON.parse(localStorage.getItem("fd_fuel_" + d) || "{}"); } catch (_) {} return {kcal: n.kcal ?? null, meals: n.meals || [], protein: isNum(f.protein) ? f.protein : null, water: isNum(f.water) ? f.water : null}; }
function nutSet(d, n) { try { localStorage.setItem(NUT(d), JSON.stringify({kcal: n.kcal, meals: n.meals})); } catch (_) {} }
lazy("v4Body", function () {
  const B = V().body, el = $("#v4Body");
  const F = [["weight", "الوزن", "كغ"], ["fat_pct", "الدهون", "نقطة"], ["muscle", "العضل", "كغ"], ["water", "الماء", "كغ"]];
  const tr = F.map(([k, n, u]) => `<tr><td class="text-right">${n}</td>${["d7", "d30", "d60", "d90"].map(w => { const t = (B.trends[w] || {})[k]; return `<td>${t ? `<span class="num ${t.delta < 0 && k === "muscle" ? "text-rose-300" : ""}">${t.delta > 0 ? "+" : ""}${t.delta}</span> ${u}<div class="text-[10px] text-slate-500 num">${t.from_date.slice(5)}→${t.to_date.slice(5)} (n=${t.n})</div>` : `<span class="na">${NA}</span>`}</td>`; }).join("")}</tr>`).join("");
  const d = todayDxb(), cur = nutGet(d);
  const hist = []; for (let i = 0; i < 14; i++) { const k = isoAdd(d, -i), x = nutGet(k); const srv = (B.nutrition || []).filter(y => y.date === k).slice(-1)[0]; hist.push([k, x, srv]); }
  el.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    ${card(`${h3("التغيّر خلال 7 / 30 / 60 / 90 يوماً (Withings)")}<div class="tablewrap"><table class="v4t"><tr><th>المؤشر</th><th>7 أيام</th><th>30 يوماً</th><th>60 يوماً</th><th>90 يوماً</th></tr>${tr}</table></div>
      ${B.muscle_alert ? `<div class="v4alert red mt-2">${esc(B.muscle_alert)}</div>` : `<div class="text-xs text-emerald-300 mt-2">لا يوجد اتجاه مستمر لانخفاض الكتلة العضلية حسب القاعدة.</div>`}
      ${B.outliers.length ? `<div class="v4alert yellow mt-2"><b>قراءات شاذة محتملة (معلَّمة، لم تُحذف، ومستبعدة من الاتجاهات):</b><ul>${B.outliers.map(o => `<li>${dmy(o.date)}: ${esc(o.why.join("؛ "))}</li>`).join("")}</ul></div>` : ""}
      <div class="text-[11px] text-slate-400 mt-2">${esc(B.outlier_rule)} ${esc(B.muscle_rule)}<br><b>${esc(B.note)}</b></div>`)}
    ${card(`${h3("متتبع التغذية اليومي (البروتين والماء من العدّاد أعلاه + السعرات والوجبات)")}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs"><div class="v4kv"><span>البروتين اليوم</span><b>${cur.protein != null ? `<span class="num">${cur.protein}</span> g` : `<span class="na">لم يُسجَّل</span>`}</b></div><div class="v4kv"><span>الماء اليوم</span><b>${cur.water != null ? `<span class="num">${cur.water}</span> L` : `<span class="na">لم يُسجَّل</span>`}</b></div>
        <div class="v4kv"><span>السعرات اليوم</span><b>${cur.kcal != null ? `<span class="num">${cur.kcal}</span> kcal` : `<span class="na">لم يُسجَّل</span>`}</b></div><div class="v4kv"><span>الوجبات</span><b class="num">${cur.meals.length}</b></div></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs"><label class="v4lbl col-span-2">الوجبة<input id="v4MlN" class="v4in" placeholder="مثال: فطور بيض وخبز"></label><label class="v4lbl">سعرات<input id="v4MlK" type="number" class="v4in"></label><label class="v4lbl">بروتين g<input id="v4MlP" type="number" class="v4in"></label></div>
      <div class="flex flex-wrap gap-2 mt-2"><button type="button" id="v4MlAdd" class="v4btn">إضافة وجبة</button><button type="button" id="v4NutSync" class="v4btn-o">حفظ اليوم على الجهاز</button></div><div id="v4NutOut"></div>
      ${cur.meals.length ? `<ul class="v4reasons mt-2">${cur.meals.map(m => `<li><bdi>${t12(m.t)}</bdi> ${esc(m.name)} · <span class="num">${m.kcal ?? "—"}</span> kcal · <span class="num">${m.protein ?? "—"}</span> g</li>`).join("")}</ul>` : ""}
      <details class="v4det mt-2"><summary>السجل اليومي (آخر 14 يوماً)</summary><div class="tablewrap"><table class="v4t"><tr><th>اليوم</th><th>بروتين g</th><th>ماء L</th><th>سعرات</th><th>وجبات</th></tr>${hist.map(([k, x, s]) => `<tr><td>${dmy(k)}</td><td>${n0(x.protein ?? (s && s.protein))}</td><td>${n0(x.water ?? (s && s.water), 2)}</td><td>${n0(x.kcal ?? (s && s.kcal))}</td><td>${n0(x.meals.length || (s && (s.meals || []).length) || null)}</td></tr>`).join("")}</table></div></details>
      <div class="text-[11px] text-slate-400 mt-2">لا توجد أهداف غذائية مسجّلة من الفريق، لذلك لا تُعرض أهداف افتراضية. يُحفظ كل يوم في جوالك ويبقى سجلاً.</div>`)}
  </div>`;
  $("#v4MlAdd").onclick = () => { const n = nutGet(d), k = +$("#v4MlK").value || null, p = +$("#v4MlP").value || null; n.meals.push({t: nowDxb().slice(11), name: $("#v4MlN").value.trim() || "وجبة", kcal: k, protein: p}); n.kcal = n.meals.reduce((s, m) => s + (m.kcal || 0), 0) || null; nutSet(d, n); if (p && typeof fuel !== "undefined") { fuel.protein = (fuel.protein || 0) + p; fuelSave(); } done.delete("v4Body"); RENDER.v4Body(); done.add("v4Body"); };
  $("#v4NutSync").onclick = () => { const n = nutGet(d); saved("nutrition", {date: d, protein: n.protein, water: n.water, kcal: n.kcal, meals: n.meals}, "v4NutOut"); };
});

/* ================= manual entries hub ================= */
lazy("v4Manual", function () {
  const el = $("#v4Manual"), loc = store.all();
  const KN = {spo2: "أكسجين الإصبع", symptoms: "الأعراض", rpe: "RPE", trials: "اختبارات تجريبية", tests: "قوة/مرونة", nutrition: "تغذية", plan_edits: "تعديلات الخطة", zones: "المناطق", hr_caps: "سقف النبض"};
  const srv = (V().logs) || {};
  const rows = Object.keys(KN).map(k => `<tr><td class="text-right">${KN[k]}</td><td class="num">${(srv[k] || []).length}</td><td class="num">${(loc[k] || []).length}</td><td>${(loc[k] || []).slice(-1).map(e => syncLink(k, e)).join("") || "—"}</td></tr>`).join("");
  el.innerHTML = card(`<div class="tablewrap"><table class="v4t"><tr><th>النوع</th><th>معتمد في الموقع</th><th>في جوالك</th><th>آخر إدخال</th></tr>${rows}</table></div>
    <div class="flex flex-wrap gap-2 mt-3"><button type="button" id="v4Exp" class="v4btn">تصدير إدخالاتي (JSON)</button><label class="v4btn-o cursor-pointer">استيراد<input id="v4Imp" type="file" accept="application/json" class="hidden"></label></div><div id="v4ManOut"></div>
    <div class="text-[11px] text-slate-400 mt-2 leading-relaxed">الإدخالات تبقى في متصفحك. يمكنك نقلها إلى جهاز آخر بتصدير الملف واستيراده. تجنّب مشاركة البيانات الشخصية في طلبات GitHub العامة.</div>`);
  $("#v4Exp").onclick = () => { const u = URL.createObjectURL(new Blob([JSON.stringify(store.all(), null, 1)], {type: "application/json"})); const a = document.createElement("a"); a.href = u; a.download = `fd_manual_${todayDxb()}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(u); };
  $("#v4Imp").onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const inc = JSON.parse(t), cur = store.all(); let n = 0; for (const [k, arr] of Object.entries(inc)) { if (!Array.isArray(arr)) continue; cur[k] = cur[k] || []; for (const x of arr) if (!cur[k].some(y => JSON.stringify(y) === JSON.stringify(x))) { cur[k].push(x); n++; } } localStorage.setItem(LS, JSON.stringify(cur)); $("#v4ManOut").innerHTML = `<div class="v4ok">تم استيراد <span class="num">${n}</span> إدخال</div>`; }).catch(() => { $("#v4ManOut").innerHTML = `<div class="v4alert yellow">ملف غير صالح</div>`; }); };
});

/* ================= methods / team / citations ================= */
lazy("v4Methods", function () {
  const T = V().team, el = $("#v4Methods");
  const slot = (role, obj, body) => card(`${h3(esc(role), ` <small class="text-slate-400 font-normal">${esc(obj && obj.version || "بانتظار المدخلات")}</small>`)}${body}`);
  const an = T.analyst || {}, pr = V().peak_review || [];
  el.innerHTML = card(`${h3("قاعدة تصنيف التمارين " + esc(V().rule_version))}<ul class="v4rules">${V().rule.map(r => `<li>${["gold", "green", "blue", "purple", "red", "grey"].includes(r.k) ? `<i class="dot ${r.k}"></i>` : ""}<b>${esc(r.name)}:</b> ${esc(r.text)}</li>`).join("")}</ul>
      <div class="text-[11px] text-slate-400 mt-2">${esc(V().dedup_rule)}</div><div class="text-[11px] text-slate-400">تصنيفات مجمَّدة في السجل التاريخي: <span class="num">${V().frozen_classifications}</span> · أيام محفوظة: <span class="num">${V().history_days}</span> · أسابيع رادار: <span class="num">${V().radar_weeks}</span></div>`, "card-indigo") +
  `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">` +
  slot("الطبيب — عتبات التنبيه", T.doctor, `<ul class="v4reasons"><li>الأساس: ${esc(T.doctor.baseline.method)}</li><li>HRV: أصفر ≥ 10% تحت الأساس يومين متتاليين؛ أحمر ≥ 20% يومين، أو متوسط 7 أيام ≥ 15% تحت</li><li>نبض الراحة: أصفر +3–4 يومين؛ أحمر ≥ +5 يومين أو +8 في يوم واحد</li><li>النوم: أصفر &lt; 6 س أو ليلتان &lt; 6:30؛ أحمر &lt; 5 س</li><li>استشفاء WHOOP: أصفر 34–49؛ أحمر &lt; 34</li><li>أكسجين الإصبع: أصفر 93–94؛ أحمر ≤ 92 (مراجعة الطبيب في نفس اليوم)</li><li>إشارتان صفراوان = أحمر. اليوم الأحمر = مشي سهل أو راحة بلا تعويض.</li><li>${esc(T.doctor.combination.whoop_sleep_spo2)}</li></ul>`) +
  slot("الباحثة — المنهجية", T.researcher, `<ul class="v4reasons"><li>التوقع: ${esc(T.researcher.prediction_3200.method)}، k ${T.researcher.prediction_3200.k_optimistic}–${T.researcher.prediction_3200.k_conservative}، فقط من جهد متواصل ≥ <span class="num">${T.researcher.prediction_3200.min_continuous_m}</span> م</li><li>${esc(T.researcher.acwr.method)}؛ لا يُحسب قبل ${T.researcher.acwr.min_days} يوماً</li><li>${esc(T.researcher.acwr.caveat)}</li><li>${esc(T.researcher.classification.model)}</li></ul>
    <details class="v4det"><summary>المراجع</summary><ul class="v4reasons" dir="ltr">${T.researcher.citations.map(c => `<li>${esc(c.short)} — ${esc(c.ref)}</li>`).join("")}</ul></details>`) +
  slot("المدرب — الخطة", T.coach, `<div class="text-xs text-slate-300">الخطة ${esc(V().plan.version || "")} في قسم «الخطة» أعلاه. ${esc(((V().plan.targets || {}).manager_resolution) || "")}</div>${(T.coach.notes || []).length ? `<ul class="v4reasons">${T.coach.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}`) +
  slot("محللة البيانات — جودة البيانات", an, `<div class="text-xs text-slate-300">مراجعة الذروات: <b>${esc(an.status || "")}</b>. النتائج أدناه محسوبة آلياً من نبض Garmin ثانية بثانية وهي <b>مبدئية</b> حتى تعتمدها المحللة.</div>
    <div class="tablewrap mt-1"><table class="v4t"><tr><th>الحصة</th><th>الذروة</th><th>فوق 170</th><th>أطول مقطع</th><th>فوق 170 أثناء المشي*</th><th>السرعة عند الذروة</th><th>النتيجة المبدئية</th></tr>${pr.map(p => `<tr><td>${dmy(p.date)} <bdi>${t12(p.time || "")}</bdi></td><td>${n0(p.max_hr)}</td><td>${sec(p.over170_s)}</td><td>${sec(p.longest_over170_s)}</td><td>${sec(p.over170_walk_s)}</td><td>${kmh(p.kmh_at_peak)}</td><td class="text-right">${esc(p.verdict || p.result || NA)}</td></tr>`).join("")}</table></div>
    <div class="text-[10.5px] text-slate-500">* يستثني أول 90 ث بعد نهاية كل جولة جري (تأخر هبوط النبض الطبيعي).</div>
    <div class="mt-3">${h3("تحليل شكل ارتفاع النبض (مبدئي — بانتظار محللة البيانات)")}</div>
    ${pr.filter(p => p.shape).map(p => { const h = p.shape; return `<details class="v4det mt-2" open><summary>${dmy(p.date)} <bdi>${t12(p.time || "")}</bdi> — الذروة <span class="num">${fmt(h.peak)}</span> عند ${esc(h.peak_clock)}</summary>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mt-2">
        ${[["السرعة عند الذروة", kmh(h.kmh_at_peak)], ["الإيقاع عند الذروة (مزدوج)", n0(h.cad_at_peak) + " خطوة/د"], ["النبض قبل 30 ث", n0(h.hr_30s_before)], ["النبض قبل 60 ث", n0(h.hr_60s_before)],
           ["أكبر ارتفاع في 10 ث قرب الذروة", h.max_rise_10s_near_peak ? `<span class="num">+${fmt(h.max_rise_10s_near_peak.rise)}</span>` : NA], ["أكبر ارتفاع في 10 ث في الحصة", h.max_rise_10s_session ? `<span class="num">+${fmt(h.max_rise_10s_session.rise)}</span> <small>(${esc(h.max_rise_10s_session.clock)})</small>` : NA],
           ["النبض بعد 60 ث", `${n0(h.hr_60s_after)} <small>(هبوط ${fmt(h.drop_60s_after)})</small>`], ["بدء التباطؤ/المشي بعد الذروة", h.slowdown_after_peak_s != null ? `<span class="num">${h.slowdown_after_peak_s}</span> ث` : NA],
           ["من الذروة حتى &lt;170 / &lt;160", `<span class="num">${h.s_to_below_170 ?? "—"} / ${h.s_to_below_160 ?? "—"}</span> ث`]].map(([k, v]) => `<div class="v4kv"><span>${k}</span><b>${v}</b></div>`).join("")}</div>
      <div class="v4alert yellow mt-2"><b>الشكل:</b> ${esc(h.shape)}. ${h.peak_in_run_bout ? "الذروة داخل جولة جري (إيقاع مزدوج ≥ 135)." : "الذروة بعد نهاية جولة الجري مباشرة (لحظة التحوّل إلى المشي)."}</div>
      ${h.jumps_gt25_10s.length ? `<div class="text-xs text-slate-300 mt-1"><b>قفزات &gt; 25 نبضة خلال 10 ث:</b> ${h.jumps_gt25_10s.map(j => `${esc(j.clock)}: ${fmt(j.hr_from)}→${fmt(j.hr_to)}، السرعة ${fmt(j.kmh_before, 2)}→${fmt(j.kmh_during, 2)} كم/س${j.moving ? "" : " (واقف/بداية الحصة)"}${j.near_peak ? " — قرب الذروة" : " — بعيدة عن الذروة"}`).join(" · ")}</div>` : `<div class="text-xs text-slate-300 mt-1">لا توجد قفزة أكثر من 25 نبضة خلال 10 ث في الحصة.</div>`}
      <div class="tablewrap mt-2"><table class="v4t"><tr><th>مقاطع الجري (إيقاع ≥ 135 لـ ≥ 20 ث)</th><th>المدة</th><th>المسافة م</th><th>السرعة</th><th>أعلى نبض</th></tr>${h.run_bouts.map(b => `<tr class="${b.contains_peak ? "v4today" : ""}"><td>${esc(b.start)} – ${esc(b.end)}${b.contains_peak ? " ★ الذروة" : ""}</td><td>${sec(b.dur_s)}</td><td>${n0(b.dist_m)}</td><td>${kmh(b.kmh)}</td><td>${n0(b.hr_max)}</td></tr>`).join("") || `<tr><td colspan="5" class="text-slate-400">لا مقاطع جري</td></tr>`}</table></div>
      <details class="v4det mt-1"><summary>المسار حول الذروة (كل 15 ث)</summary><div class="tablewrap"><table class="v4t"><tr><th>عن الذروة</th>${h.timecourse.map(x => `<th class="num">${x.offset_s > 0 ? "+" : ""}${x.offset_s} ث</th>`).join("")}</tr>
        <tr><td>النبض</td>${h.timecourse.map(x => `<td class="num">${x.hr ?? "—"}</td>`).join("")}</tr><tr><td>كم/س</td>${h.timecourse.map(x => `<td class="num">${x.kmh ?? "—"}</td>`).join("")}</tr><tr><td>الإيقاع</td>${h.timecourse.map(x => `<td class="num">${x.cad ?? "—"}</td>`).join("")}</tr></table></div></details>
    </details>`; }).join("")}${(an.data_quality_notes || []).length ? `<ul class="v4reasons">${an.data_quality_notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}`) +
  `</div>` + card(`<p class="text-xs text-slate-300 leading-relaxed">${esc(V().disclaimer)}</p><p class="text-xs text-slate-400 mt-1">${esc(V().footer)}</p>`, "card-rose");
});

/* ================= 11. per-device sync ================= */
const TYPE_LB = {measured: "مقاس", estimated: "تقديري", calculated: "مقاس (محسوب)", manual: "يدوي"};
const typeLb = t => TYPE_LB[t] || NA;
const UNIT_AR = {"%": "%", ms: "ms", h: "ساعة", bpm: "نبضة/د", kg: "كغ", km: "كم", min: "د", count: "حصة", "Garmin load": "Garmin load"};
const unitAr = u => UNIT_AR[u] != null ? UNIT_AR[u] : (u || "");
const freshPill = f => (f && f.date) ? '<span class="fpill ' + (f.is_today ? "today" : "old") + '">' + esc(f.label) + '<br>' + dmy(f.date) + (f.is_today ? "" : ' <small>(' + esc(f.age_text || "") + ')</small>') + '</span>' : '<span class="na">' + NA + '</span>';
const lblCell = (label, src, type) => '<td class="lbl"><b class="text-slate-100">' + esc(label) + '</b><div class="sub">' + esc(src || NA) + ' · ' + typeLb(type) + '</div></td>';
const valCell = (v, u, d = 1) => isNum(v) ? '<span class="num big">' + fmt(v, d) + '</span> <small class="text-slate-400">' + esc(unitAr(u)) + '</small>' : '<span class="na">' + NA + '</span>';
const dec = u => (u === "count" || u === "min") ? 0 : (u === "h" || u === "km") ? 2 : 1;

/* ================= Phase 1: today vs latest + week vs last week (frozen snapshots) ================= */
lazy("v4Fresh", function () {
  const M = V().today_metrics || [], W = V().week_compare, el = $("#v4Fresh");
  const rows = M.map(m => '<tr>' + lblCell(m.label, m.source, m.type) + '<td>' + valCell(m.value, m.unit, dec(m.unit)) + '</td><td>' + freshPill(m.fresh) + '</td></tr>').join("");
  let html = card(h3("كل مؤشر: بيانات اليوم أم آخر بيانات متاحة؟ (توقيت دبي)") +
    '<div class="tablewrap"><table class="v4t"><tr><th>المؤشر · المصدر · النوع</th><th>القيمة</th><th>الحداثة والتاريخ</th></tr>' + (rows || '<tr><td colspan="3" class="na">' + NA + '</td></tr>') + '</table></div>' +
    '<div class="text-[11px] text-slate-400 mt-2">«بيانات اليوم» = تاريخ القراءة هو اليوم بتوقيت دبي. غير ذلك يظهر تاريخه وعمره كما هو، ولا يُعرض على أنه اليوم. نوم/استشفاء WHOOP يُنسب لتاريخ دبي الذي انتهى فيه النوم الرئيسي.</div>');
  if (W && W.rows) {
    const tw = W.this_week || {}, lw = W.last_week || {};
    const hd = (w, nm) => nm + ': <bdi class="num">' + dmy(w.start) + ' – ' + dmy(w.end) + '</bdi> · ' + (w.final ? "مجمّد" : "مؤقت (لم ينتهِ بعد)") + ' · قاعدة <span class="num">' + esc(w.rule_version || "") + '</span>' + (w.backfilled ? ' · مُعاد بناؤه من بيانات محفوظة' : '') + (w.computed_at ? ' · حُسب <bdi>' + esc(when(w.computed_at)) + '</bdi>' : '');
    const wr = W.rows.map(r => {
      const dl = isNum(r.delta) ? '<span class="num ' + (r.delta > 0 ? "text-emerald-300" : r.delta < 0 ? "text-amber-300" : "text-slate-300") + '">' + (r.delta > 0 ? "+" : "") + fmt(r.delta, dec(r.unit)) + '</span>' : '<span class="na">' + NA + '</span>';
      return '<tr>' + lblCell(r.label, r.source, r.type) + '<td>' + valCell(r.this_week, r.unit, dec(r.unit)) + '</td><td>' + valCell(r.last_week, r.unit, dec(r.unit)) + '</td><td>' + dl + '</td></tr>';
    }).join("");
    html += card(h3("هذا الأسبوع مقابل الأسبوع الماضي (من لقطات مجمّدة)") +
      '<div class="text-[11px] text-slate-300 leading-relaxed space-y-0.5"><div>' + hd(tw, "هذا الأسبوع") + '</div><div>' + hd(lw, "الأسبوع الماضي") + '</div></div>' +
      '<div class="tablewrap mt-2"><table class="v4t"><tr><th>المؤشر · المصدر · النوع</th><th>هذا الأسبوع</th><th>الماضي</th><th>الفرق</th></tr>' + wr + '</table></div>' +
      '<div class="text-[11px] text-slate-400 mt-2">' + esc(W.note || "") + '</div>', "card-emerald");
  }
  el.innerHTML = html;
});

/* ================= 11. per-device sync + duplicate merge ================= */
lazy("v4Sync", function () {
  const S = V().sync || [], el = $("#v4Sync"), MG = V().merge || {}, st = MG.stats || {};
  const SL = {ok: "متصل", stale: "متأخر", not_synced: "المزامنة المباشرة متوقفة", unknown: NA};
  let html = card(h3("آخر مزامنة وآخر بيانات لكل جهاز (توقيت دبي)") + '<div class="tablewrap"><table class="v4t"><tr><th>الجهاز</th><th>الحالة</th><th>آخر مزامنة</th><th>آخر بيانات متاحة</th><th>ملاحظة</th></tr>' + S.map(s =>
    '<tr><td class="font-bold">' + esc(s.device) + '</td><td>' + esc(SL[s.state] || NA) + '</td><td><bdi>' + (s.last_sync_ar ? esc(s.last_sync_ar) : NA) + '</bdi>' + (isNum(s.last_sync_age_h) ? '<div class="text-[11px] text-slate-400">قبل <span class="num">' + fmt(s.last_sync_age_h, 1) + '</span> ساعة</div>' : '') + '</td><td>' + freshPill(s.latest) +
    (s.latest_workout ? '<div class="text-[11px] text-slate-400">آخر تمرين ' + esc(when(s.latest_workout)) + '</div>' : '') + '</td><td class="text-[11px] text-right">' + esc(s.explain || s.note || s.rule || "") + '</td></tr>').join("") + '</table></div>');
  if (st.records_in != null) {
    const ex = (MG.groups || []).filter(g => g.merged).slice(-3).reverse();
    html += card(h3("دمج التمارين المكرّرة بين المصادر") +
      '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs"><div class="v4kv"><span>سجلات قبل الدمج</span><b class="num">' + fmt(st.records_in, 0) + '</b></div><div class="v4kv"><span>تمارين بعد الدمج</span><b class="num">' + fmt(st.workouts_out, 0) + '</b></div><div class="v4kv"><span>مكرّرات مدموجة</span><b class="num">' + fmt(st.duplicates_found, 0) + '</b></div><div class="v4kv"><span>القاعدة</span><b class="num">' + esc(st.rule_version || "") + '</b></div></div>' +
      '<div class="text-[11px] text-slate-400 mt-2 leading-relaxed">' + esc(st.rule || "") + ' السجلات الخام تبقى محفوظة، والمجاميع الأسبوعية والحمل يحسبان التمرين مرة واحدة.</div>' +
      (ex.length ? '<div class="tablewrap mt-2"><table class="v4t"><tr><th>التاريخ</th><th>الوقت</th><th>المصادر</th><th>المسافة (Garmin)</th><th>فرق البدء</th></tr>' + ex.map(g => '<tr><td>' + dmy(g.date) + '</td><td><bdi>' + t12((g.start || "").slice(11, 16)) + '</bdi></td><td>' + esc((g.sources || []).join(" + ")) + '</td><td>' + (isNum(g.km) ? '<span class="num">' + fmt(g.km, 2) + '</span> كم' : '<span class="na">' + NA + '</span>') + '</td><td>' + ((g.matched || [])[0] ? '<span class="num">' + fmt(g.matched[0].basis.start_gap_s, 0) + '</span> ث' : NA) + '</td></tr>').join("") + '</table></div>' : ""));
  }
  el.innerHTML = html;
});


/* ================= Phase 1b: «الخلاصة» card (built by summary_card.py on every build) ================= */
const SUM_CLS = {ready: "ok", light: "warn", recovery: "rec", rest: "stop", unknown: "na2"};
lazy("v4Summary", function () {
  const S = V().summary, el = $("#v4Summary");
  if (!S || S.error || !S.readiness) { el.innerHTML = card('<h3 class="font-black text-white">الخلاصة</h3><div class="na mt-1">' + NA + '</div>'); return; }
  const R = S.readiness, P = S.progress || {}, cls = SUM_CLS[R.key] || "na2";
  const chips = (R.numbers || []).map(x => '<div class="sumnum' + (x.today ? " today" : "") + '"><span class="k">' + esc(x.name) + '</span><b class="num">' + fmt(x.value, x.name === "نوم" ? 2 : 1) + '</b><small>' + esc(x.unit) + '</small><span class="ds">' + esc(x.source) + " · " + dmy(x.date) + '</span></div>').join("");
  const notes = (S.notes || []).map(n_ => '<li class="' + esc(n_.level || "") + '"><i></i><span>' + esc(n_.text) + '</span></li>').join("");
  const pt = (S.lines.find(l => l.id === "progress") || {}).text || "", pi = P.label ? pt.indexOf(P.label) : -1;
  const progBody = pi >= 0 ? pt.slice(pi + P.label.length).replace(/^[\s.:،]+/, "") : pt;
  const pcls = {clear: "ok", partial: "ok", flat: "na2", mixed: "warn", decline: "stop", insufficient: "na2"}[P.key] || "na2";
  el.innerHTML = '<div class="sumcard ' + cls + '" role="region" aria-label="الخلاصة">' +
    '<div class="sum-top"><span class="sum-tag">الخلاصة</span><span class="sum-time">أُنشئت <bdi class="num">' + esc(S.generated_ar || NA) + '</bdi> (دبي)</span></div>' +
    '<div class="sum-q">هل أنا جاهز اليوم؟</div><div class="sum-big">' + esc(R.label) + '</div>' +
    ((R.steps || []).length ? '<div class="sum-why">' + esc(R.steps.join(" · ")) + '</div>' : '') +
    '<div class="sum-nums">' + chips + '</div>' +
    '<div class="sum-basis ' + (R.uses_latest ? "late" : "") + '">' + esc((S.lines.find(l => l.id === "basis") || {}).text || "") + '</div>' +
    '<div class="sum-sec"><span class="sum-h">التقدّم</span><span class="sum-badge ' + pcls + '">' + esc(P.label || NA) + '</span><p>' + esc(progBody) + '</p></div>' +
    (notes ? '<div class="sum-sec"><span class="sum-h">ملاحظات</span><ul class="sum-notes">' + notes + '</ul></div>' : '') +
    '<div class="sum-next"><span class="sum-h">الخطوة التالية</span><p>' + esc(S.next_step || NA) + '</p></div>' +
    '<div class="sum-disc">' + esc(S.disclaimer || "") + '</div></div>';
});

/* ================= AI export file links ================= */
function aiFiles() {
  const el = $("#aiFiles"); if (!el) return;
  const F = [["summary.txt", "ملخص نصي"], ["summary.html", "تقرير HTML بلا JavaScript"], ["data.json", "البيانات الكاملة المنظمة"], ["summary_card.json", "الخلاصة"], ["latest_workout.json", "آخر تمرين"], ["fitness_progress.json", "تطور اللياقة"], ["readiness.json", "الجاهزية والاستشفاء"], ["test_3200.json", "اختبار 3200 والتوقعات"], ["training_plan.json", "جدول التدريب"]];
  el.innerHTML = `<span class="text-slate-400">ملفات للقراءة المباشرة (ChatGPT · Gemini · Claude · Grok):</span>` + F.map(([f, n]) => `<a class="v4link" href="https://mcod1776.github.io/fitness-dashboard/${f}" target="_blank" rel="noopener">${n} <span class="num" dir="ltr">${f}</span></a>`).join("");
}

/* ================= init ================= */
function init() {
  if (!V()) { console.warn("v4 data missing"); return; }
  aiFiles(); runLazy();
  $("#anClose").onclick = v4Close;
  $("#anModal").addEventListener("click", e => { if (e.target.id === "anModal") v4Close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#anModal").hidden) v4Close(); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-an]"); if (b) { e.preventDefault(); window.v4Analyze(b.dataset.an); } });
  if (window.proSyncAi) proSyncAi();  // AI Direct Feed now carries the v4 blocks (app.js proPayload → v4)
}
const wait = () => (V() && document.getElementById("v4Ready")) ? init() : setTimeout(wait, 60);
wait();
})();
