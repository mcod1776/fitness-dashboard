/* Fitness dashboard — real data only. Missing => «البيانات غير متوفرة». */
"use strict";
const NA = "البيانات غير متوفرة";
const $ = (s, r = document) => r.querySelector(s);
const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const isNum = v => v !== null && v !== undefined && !Number.isNaN(v);
const fmt = (v, d = 0) => isNum(v) ? Number(v).toLocaleString("en-US", {maximumFractionDigits: d, minimumFractionDigits: 0}) : null;
const mmss = s => isNum(s) ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : null;
const hms = s => isNum(s) ? (s >= 3600 ? `${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,"0")}:${String(Math.round(s%60)).padStart(2,"0")}` : mmss(s)) : null;
const pace = p => isNum(p) ? `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, "0")}/كم` : null;
const na = v => v == null || v === "" ? `<span class="na">${NA}</span>` : v;
const tag = s => s ? `<span class="tag ${s === "Garmin" ? "G" : s === "WHOOP" ? "W" : "Wi"}">${esc(s)}</span>` : "";
/* 12-hour clock (ص/م), Asia/Dubai. All source times are already Dubai-local strings "HH:MM" / "YYYY-MM-DD HH:MM". */
const t12 = hm => { const m = /^(\d{1,2}):(\d{2})/.exec(String(hm ?? "")); if (!m) return hm ?? ""; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? "ص" : "م"}`; };
const when = s => { if (!s) return s; const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}:\d{2})/.exec(String(s)); return m ? `${m[1]} ${t12(m[2])}` : s; };
const when_ar = s => { const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}:\d{2})/.exec(String(s ?? "")); return m ? `${+m[3]} ${AR_MONTHS[+m[2] - 1]} ${m[1]}، ${t12(m[4])}` : (s ?? ""); };
const timesInText = s => String(s ?? "").replace(/(\d{4}-\d{2}-\d{2})[ T](\d{1,2}:\d{2})(?::\d{2})?/g, (_, d, hm) => `${d} ${t12(hm)}`).replace(/(الساعة\s*)(\d{1,2}:\d{2})/g, (_, w, hm) => w + t12(hm));
const AR_MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const STATUS_AR = {MAINTAINING:"محافظة",PRODUCTIVE:"منتج",PEAKING:"ذروة",RECOVERY:"تعافٍ",UNPRODUCTIVE:"غير منتج",DETRAINING:"تراجع اللياقة",OVERREACHING:"إجهاد زائد",STRAINED:"مُجهد",NO_STATUS:"بلا حالة"};
const statusAr = s => { if (!s) return null; const k = String(s).replace(/_\d+$/, ""); return (STATUS_AR[k] || s); };
const TYPE_AR = {walking: "مشي", running: "جري"};
const COL_AR = {gold: "ذهبي — أفضل تمرين تطويري في الأسبوع", green: "أخضر — تطويري", blue: "أزرق — محافظة", purple: "بنفسجي — استشفائي", red: "أحمر — إجهاد مرتفع يحتاج انتباه", grey: "رمادي — بيانات غير كافية"};
const legendHtml = (cls = "") => `<div class="legend ${cls}"><span><i class="dot gold"></i>ذهبي: الأفضل تطويرياً</span><span><i class="dot green"></i>أخضر: تطويري</span><span><i class="dot blue"></i>أزرق: محافظة</span><span><i class="dot purple"></i>بنفسجي: استشفائي</span><span><i class="dot red"></i>أحمر: إجهاد مرتفع</span><span><i class="dot grey"></i>رمادي: غير كافٍ</span><span>⚠ فوق السقف (منفصل عن اللون)</span></div>`;
let D = null, charts = {}, map = null, mapLayer = null, modalMap = null;

Chart.defaults.color = "#94a3b8"; Chart.defaults.borderColor = "rgba(148,163,184,0.12)";
Chart.defaults.font.family = "Num, Plex, sans-serif"; Chart.defaults.font.size = 13;
Chart.defaults.plugins.legend.labels.boxWidth = 10;
Chart.defaults.plugins.tooltip.callbacks.title = items => items.length ? timesInText(items[0].label) : ""; Chart.defaults.maintainAspectRatio = false;
function mk(id, cfg) { if (charts[id]) charts[id].destroy(); const c = document.getElementById(id); if (!c) return; charts[id] = new Chart(c, cfg); return charts[id]; }

async function load() {
  const r = await fetch("data/dashboard.json?ts=" + Date.now(), {cache: "no-store"});
  D = await r.json();
  render();
}

function safe(fn, name) { try { fn(); } catch (e) { console.error("render " + (name || fn.name) + ":", e); } }
function render() {
  $("#gen").innerHTML = `آخر تحديث: <bdi>${esc(when_ar(D.generated))}</bdi>` + (D.public ? " · نسخة عامة مقلَّصة الخصوصية" : "");
  const hb = $("#hold"); hb.classList.toggle("plannote", !D.hold?.active && !!D.plan_note);
  hb.innerHTML = D.hold?.active ? "⚠️ " + esc(timesInText(D.hold.text)) : (D.plan_note ? "📋 " + esc(D.plan_note) : ""); hb.hidden = !hb.innerHTML;
  /* Phase 1: only the always-visible pieces render now; every screen renders lazily the first time it is shown (nav.js -> FD) */
  [renderSyncBar, renderStaticRefresh, renderSyncStrip, proRenderCore].forEach(f => safe(f));
  FD.register("today", [renderAI, renderCards, renderWeather, proVitals, proSleep, fuelRender, renderSources, proSources]);
  FD.register("workouts", [renderList, proWorkouts, proCharts, proCalendar]);
  FD.register("progress", [renderExtras, renderGarmin, renderInsights, renderSleep]);
  FD.register("body", [renderBody, proBody]);
  FD.setReady();
}

/* ---------- sync status strip (Garmin / WHOOP / Withings): last sync in Dubai time + today-vs-latest ---------- */
function renderSyncStrip() {
  const el = $("#syncStrip"); if (!el) return;
  const S = (D.v4 && D.v4.sync) || [];
  if (!S.length) { el.innerHTML = ""; return; }
  const ST = {ok: ["ok", "متصل"], stale: ["stale", "متأخر"], not_synced: ["off", "المزامنة المباشرة متوقفة"], unknown: ["off", NA]};
  el.innerHTML = S.map(x => {
    const [cls, txt] = ST[x.state] || ST.unknown, f = x.latest || {};
    return '<div class="ss-chip ' + cls + '" title="' + esc(x.note || "") + '"><div class="ss-h"><i class="ss-dot"></i><b>' + esc(x.device) + '</b><span class="ss-st">' + esc(txt) + '</span></div>' +
      '<div class="ss-l">آخر مزامنة: <bdi dir="ltr" class="num">' + esc(x.last_sync_ar || NA) + '</bdi></div>' +
      '<div class="ss-d ' + (f.is_today ? "today" : "old") + '">' + esc(f.text || NA) + '</div>' + (x.explain_short ? '<div class="ss-x">' + esc(x.explain_short) + '</div>' : '') + '</div>';
  }).join("");
}
/* always-on part of the old proRender (header pills, AI feed block, event wiring) */
function proRenderCore() {
  fuelLoad();
  [proPills, proSyncAi, proWire].forEach(f => safe(f));
  proIcons();
}

/* ---------------- smart summary («الملخص الذكي») + voice ----------------
   Text is built at build time by ai_summary.py from the real numbers (validated: every number must exist in the facts).
   Voice: pre-generated Arabic MP3 inlined in the encrypted bundle (data/ai_voice.json -> Blob URL). Fallback: speechSynthesis (ar). */
let aiAudio = null, aiUrl = null, aiTts = false;
const aiNums = h => h.replace(/[+−]?\d+(?:[.:\/]\d+)*(?:\/كم)?%?/g, m => `<bdi dir="ltr">${m}</bdi>`);
function aiBtn(state) {
  const b = $("#aiPlay"); if (!b) return;
  b.classList.toggle("playing", state === "play");
  b.innerHTML = state === "play" ? "⏸️ إيقاف مؤقت" : state === "load" ? "⏳ جاري التحميل…" : (state === "resume" ? "▶️ كمّل الاستماع" : "▶️ استمع");
}
function renderAI() {
  const A = D.ai, box = $("#aiSum"); if (!box) return;
  if (aiAudio) { aiAudio.pause(); aiAudio = null; } if (aiUrl) { URL.revokeObjectURL(aiUrl); aiUrl = null; }
  if (!A || !A.sentences) { box.innerHTML = `<h2>🤖 الملخص الذكي لحالتك</h2><div class="na">${NA}</div>`; return; }
  box.innerHTML = `<div class="aihead"><div><h2>🤖 الملخص الذكي لحالتك</h2><span class="aibadge">${esc(A.engine_ar || "")}</span></div>
    <button class="listen" id="aiPlay" type="button" aria-label="استمع للملخص">▶️ استمع</button></div>
    <div class="aiprog"><i id="aiProg"></i></div>
    <ul>${A.sentences.map(x => `<li>${aiNums(esc(x))}</li>`).join("")}</ul>
    <div class="aimeta">${esc(A.measured || "")} ${esc(A.estimated || "")}<br>آخر تحديث للملخص: <b><bdi>${esc(A.generated_ar || when_ar(A.generated))}</bdi></b> (توقيت دبي)${A.voice ? "" : " · الصوت من متصفحك (الملف الصوتي غير متوفر)"}<br>${esc(A.footer || "")}</div>`;
  $("#aiPlay").onclick = aiToggle;
  setTimeout(aiPrepare, 0);
}
async function aiPrepare() {
  if (!D.ai || !D.ai.voice || aiAudio) return;
  try {
    const r = await fetch("data/ai_voice.json?ts=" + Date.now(), {cache: "no-store"}); if (!r.ok) return;
    const j = await r.json(); if (!j || !j.b64 || j.hash !== D.ai.voice.hash) return;
    const bin = atob(j.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    aiUrl = URL.createObjectURL(new Blob([u8], {type: j.mime || "audio/mpeg"}));
    aiAudio = new Audio(); aiAudio.preload = "auto"; aiAudio.src = aiUrl;
    aiAudio.onplay = () => aiBtn("play"); aiAudio.onpause = () => aiBtn(aiAudio.ended || aiAudio.currentTime === 0 ? "idle" : "resume");
    aiAudio.onended = () => { aiAudio.currentTime = 0; aiBtn("idle"); $("#aiProg").style.width = "0"; };
    aiAudio.ontimeupdate = () => { if (aiAudio.duration) $("#aiProg").style.width = (aiAudio.currentTime / aiAudio.duration * 100) + "%"; };
  } catch (_) { aiAudio = null; }
}
async function aiToggle() {
  if (aiTts) { speechSynthesis.cancel(); aiTts = false; aiBtn("idle"); return; }
  if (!aiAudio && D.ai && D.ai.voice) { aiBtn("load"); await aiPrepare(); }
  if (aiAudio) {
    if (aiAudio.paused) { try { await aiAudio.play(); return; } catch (_) { /* fall through to browser voice */ } }
    else { aiAudio.pause(); return; }
  }
  aiSpeak();
}
function aiSpeak() {
  if (!("speechSynthesis" in window)) { aiBtn("idle"); $("#aiPlay").textContent = "الصوت غير متوفر في هذا المتصفح"; return; }
  const parts = String(D.ai.speech || D.ai.sentences.join(" ")).split(/(?<=[.؛])\s+/).filter(Boolean);
  const vs = speechSynthesis.getVoices(), v = vs.find(x => /^ar[-_](AE|SA)/i.test(x.lang)) || vs.find(x => /^ar/i.test(x.lang));
  speechSynthesis.cancel(); aiTts = true; aiBtn("play");
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = v ? v.lang : "ar-SA"; if (v) u.voice = v; u.rate = 0.95;
    u.onstart = () => { $("#aiProg").style.width = (i / parts.length * 100) + "%"; };
    if (i === parts.length - 1) u.onend = () => { aiTts = false; aiBtn("idle"); $("#aiProg").style.width = "0"; };
    speechSynthesis.speak(u); });
}

/* ---------------- sync ---------------- */
function renderSyncBar(st) {
  const s = D.sync, b = $("#syncbar");
  const part = (n, ok, last) => {
    if (!last) return `<span>${n}: <span class="bad">${NA}</span></span>`;
    const good = last.status === "ok";
    return `<span>${n}: <span class="${good ? "ok" : "bad"}">${good ? "✓" : "✗"} <bdi>${esc(when(last.at))}</bdi></span>${!good && ok ? ` (آخر نجاح <bdi>${esc(when(ok.at))}</bdi>)` : ""}</span>`;
  };
  let h = part("Garmin", s.garmin_ok, s.garmin_last) + " · " + part("WHOOP", s.whoop_ok, s.whoop_last) + ` · <span>Withings: ${s.withings ? "<bdi>" + esc(when(s.withings)) + "</bdi>" : `<span class="bad">${NA}</span>`}</span>`;
  if (st && st.result) {
    const r = st.result; h = `<span class="${r.ok ? "ok" : "bad"}">آخر تحديث يدوي ${esc(timesInText(r.finished_dubai || ""))}: ` +
      Object.entries(r.sources || {}).map(([k, v]) => `${k} ${v.ok ? "✓" : "✗"}${v.ok ? "" : " (" + esc(v.message || "") + ")"}`).join(" · ") + "</span><br>" + h;
  }
  b.innerHTML = h;
}
async function syncNow() {
  const btn = $("#syncBtn");
  let tok = localStorage.getItem("syncToken");
  if (!tok) { tok = prompt("أدخل رمز المزامنة (SYNC_TOKEN من ملف .env على الخادم):"); if (!tok) return; localStorage.setItem("syncToken", tok); }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>جاري السحب من Garmin وWHOOP وWithings…';
  try {
    const r = await fetch("api/sync", {method: "POST", headers: {"Authorization": "Bearer " + tok}});
    if (r.status === 401) { localStorage.removeItem("syncToken"); throw new Error("الرمز غير صحيح"); }
    if (r.status === 404 || r.status === 405) throw new Error("زر المزامنة يعمل فقط مع الخادم (النسخة الثابتة تُحدَّث تلقائياً بالجدولة)");
    if (!r.ok && r.status !== 409) throw new Error("خطأ " + r.status);
    let st;
    for (;;) { await new Promise(z => setTimeout(z, 2500)); st = await (await fetch("api/sync/status", {headers: {"Authorization": "Bearer " + tok}})).json(); if (!st.running) break; }
    await load(); renderSyncBar(st);
  } catch (e) { $("#syncbar").insertAdjacentHTML("afterbegin", `<span class="bad">تعذّر التحديث: ${esc(e.message)}</span><br>`); }
  finally { btn.disabled = false; btn.textContent = "تحديث وسحب البيانات الآن"; }
}

/* ---------------- top cards ---------------- */
function card(k, m, opt = {}) {
  const v = m && m.v != null ? (opt.f ? opt.f(m.v) : fmt(m.v, opt.d ?? 0)) : null;
  const stale = m && m.date && m.date.slice(0, 10) !== D.today;
  return `<div class="mcard"><div class="k">${k}${tag(m?.src)}</div>
    <div class="v">${v != null ? esc(v) + (m.unit ? ` <small>${esc(m.unit)}</small>` : "") : `<span class="na">${NA}</span>`}</div>
    <div class="s ${stale ? "stale" : ""}">${m?.date ? `بتاريخ <bdi>${esc(when(m.date))}</bdi>` : ""}${m?.note ? " — " + esc(timesInText(m.note)) : ""}</div></div>`;
}
function card2(k, a, b, opt = {}) {
  const one = m => m && m.v != null ? `${esc(opt.f ? opt.f(m.v) : fmt(m.v, opt.d ?? 0))}<small> ${esc(m.unit || "")}</small>` : `<span class="na">${NA}</span>`;
  return `<div class="mcard"><div class="k">${k}</div><div class="two">
     <div><div class="v">${one(a)}</div><div class="s">${tag(a.src)} <bdi>${esc(when(a.date || ""))}</bdi></div></div>
     <div><div class="v">${one(b)}</div><div class="s">${tag(b.src)} <bdi>${esc(when(b.date || ""))}</bdi></div></div></div></div>`;
}
function renderCards() {
  const t = D.top;
  $("#cards").innerHTML = [
    card("الاستشفاء", t.recovery), card("أداء النوم", t.sleep_perf), card("كفاءة النوم", t.sleep_eff, {d: 1}), card("Body Battery الآن", t.body_battery),
    card("الجهد اليومي Strain", t.strain, {d: 1}), card("حالة التدريب", t.training_status, {f: statusAr}), card("VO2 Max جري", t.vo2, {d: 1}), card("جاهزية التدريب", t.readiness),
    card2("HRV", t.hrv_w, t.hrv_g, {d: 1}), card2("نبض الراحة", t.rhr_w, t.rhr_g), card2("معدل التنفس", t.resp_w, t.resp_g, {d: 1}), card2("الأكسجين الليلي", t.spo2_w, t.spo2_g, {d: 1}),
    (t.steps_g.v != null ? card("خطوات اليوم", t.steps_g) : card("الخطوات (اليوم غير متوفر؛ آخر يوم)", t.steps_g_last)), card2("السعرات اليومية", t.kcal_g, t.kcal_w), card("سعرات نشطة", t.active_kcal), card("حرارة الجلد", t.skin, {d: 2}),
    card("الإجهاد (متوسط)", t.stress), card2("الحمل حاد / مزمن", t.load_acute, t.load_chronic), card("دقائق الشدة", t.intensity), card2("النوم الفعلي / المطلوب", t.sleep_h, t.need_h, {d: 1}),
  ].join("");
}
function renderWeather() {
  const w = D.weather, ic = {sunny: "☀️", cloudy: "⛅", stormy: "⛈️"}[w.icon] || "❔";
  $("#weather").innerHTML = `<h3>طقس الجاهزية</h3><div class="wx"><div class="ic">${ic}</div><div><div class="lbl">${esc(w.label)}</div><div class="s note">بيانات ${esc(w.date || "")} ${tag("WHOOP")}</div></div></div>
    <ul class="note">${(w.parts || []).map(p => `<li>${esc(timesInText(p))}</li>`).join("")}</ul>
    <details class="rule"><summary>القاعدة</summary>استشفاء WHOOP ≥67 = +1، &lt;34 = −1 · أداء النوم ≥85 = +1، &lt;70 = −1 · نبض الراحة (WHOOP) ≤ وسيط 30 يوماً = +1، ≥ الوسيط +5 = −1. المجموع ≥2 مشمس، ≤−1 عاصف، غير ذلك غائم. يلزم مؤشران على الأقل وإلا «${NA}».</details>`;
  $("#coachNotes").innerHTML = `<h3>تنبيهات المدرب الآلي</h3><ul class="coach">${D.tips.map(t => `<li>${esc(timesInText(t))}</li>`).join("")}</ul><div class="note">قواعد آلية ثابتة تقرأ بيانات الجهازين، وليست نصيحة طبية.</div>`;
  $("#sentence").innerHTML = `<b>هذا الأسبوع في جملة:</b> ${esc(timesInText(D.week_sentence))}`;
}

/* ---------------- calendar ---------------- */
function legacyRenderCalendar() {
  $("#yr").textContent = D.year;
  const R = D.cls_rule;
  $("#rule").innerHTML = [["gold", R.gold], ["green", R.green], ["blue", R.blue], ["purple", R.purple], ["red", R.red], ["grey", R.grey], ["", R.cap], ["rest", R.rest], ["", R.skipped]].filter(([, t]) => t).map(([c, t]) => `<li>${c ? `<i class="dot ${c}"></i>` : ""}${esc(t)}</li>`).join("");
  document.querySelectorAll("#cal > .legend").forEach(x => x.remove()); $("#streak").insertAdjacentHTML("beforebegin", legendHtml());
  const S = D.streak;
  $("#streak").innerHTML = `<span class="pill">أطول متتالية: <b>${S.longest}</b> أيام (انتهت ${esc(S.longest_end || "")})</span><span class="pill">المتتالية الحالية: <b>${S.current}</b></span><span class="pill">${tag("Garmin")} يوم تمرين = نشاط مسجّل</span>`;
  const box = $("#months"); box.innerHTML = ""; document.querySelectorAll("#cal > details.rule.untr").forEach(x => x.remove());
  const first = Object.keys(D.days).sort()[0];
  const tracked = D.months.filter(m => m.tracked).reverse(), untracked = D.months.filter(m => !m.tracked);
  let det = null;
  if (untracked.length) { det = el("details", "rule untr"); det.innerHTML = `<summary>أشهر خارج فترة التسجيل (${untracked.map(m => AR_MONTHS[+m.month.slice(5) - 1]).join("، ")}) — ${NA}</summary>`; }
  const holder = el("div", "months");
  for (const m of [...tracked, ...untracked]) {
    const target = m.tracked ? box : holder;
    const [y, mo] = m.month.split("-").map(Number);
    const div = el("div", "month" + (m.tracked ? "" : " off"));
    div.innerHTML = `<div class="mh"><b>${AR_MONTHS[mo - 1]} ${y}</b><span class="ms">${m.tracked ? `تمرين ${m.training} · بلا تمرين ${m.rest} · متتالية ${m.longest}` : NA}</span></div>` +
      (m.tracked ? `<div class="ms" style="margin-bottom:6px">🟨 ${m.gold} · 🟩 ${m.green} · 🟦 ${m.blue ?? 0} · 🟥 ${m.red} · ⬜ ${m.grey ?? 0} · ${m.minutes} دقيقة</div>` : "");
    const g = el("div", "grid7");
    ["ن", "ث", "ر", "خ", "ج", "س", "ح"].forEach(w => g.appendChild(el("div", "wd", w)));
    const firstDow = (new Date(y, mo - 1, 1).getDay() + 6) % 7, nd = new Date(y, mo, 0).getDate();
    for (let i = 0; i < firstDow; i++) g.appendChild(el("div"));
    for (let d = 1; d <= nd; d++) {
      const iso = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const rec = D.days[iso];
      const b = el("button", "day");
      b.textContent = d; b.setAttribute("aria-label", iso);
      if (!rec || iso < first || iso > D.today) { b.classList.add("out"); b.disabled = true; }
      else { b.classList.add(rec.cls ? rec.cls.c : "rest"); if (rec.cls?.cap_breach) b.classList.add("capw"); if (rec.cls) b.title = (COL_AR[rec.cls.c] || "") + " — " + rec.cls.why.join(" · "); b.onclick = () => openDay(iso); }
      if (iso === D.today) b.classList.add("today");
      g.appendChild(b);
    }
    div.appendChild(g); target.appendChild(div);
  }
  if (det) { det.appendChild(holder); box.after(det); }
}
const actById = id => D.acts.find(a => a.id === id);
function kv(rows) { return `<div class="kv">${rows.map(([k, v]) => `<div class="k">${k}</div><div>${na(v)}</div>`).join("")}</div>`; }
function dayHtml(iso) {
  const r = D.days[iso]; if (!r) return `<div class="na">${NA}</div>`; const acts = r.acts.map(actById).filter(Boolean);
  const cl = r.cls ? COL_AR[r.cls.c] : "بلا لون (لا نشاط مسجّل)";
  const whyLi = w => `<li${String(w).startsWith("⚠") ? ' class="capwarn"' : ""}>${esc(w)}</li>`;
  let h = `<div class="blk"><b>اللون: ${r.cls ? `<span class="cbadge ${r.cls.c}">${cl}</span>` : cl}</b><ul class="note">${(r.cls ? r.cls.why : ["لا يوجد نشاط Garmin مسجّل في هذا اليوم"]).map(whyLi).join("")}</ul>${legendHtml("small")}</div>`;
  for (const a of acts) {
    h += `<div class="blk"><b>${esc(a.name)} — ${TYPE_AR[a.type] || esc(a.type)} ${a.pr ? "🏅 PR" : ""}</b> ${tag("Garmin")}${a.merge && a.merge.label ? ` <span class="mergebadge">${esc(a.merge.label)}</span>` : ""} <span class="note"><bdi>${esc(t12(a.time))}</bdi></span>` + (a.cls ? `<div style="margin:6px 0"><span class="cbadge ${a.cls.c}">${COL_AR[a.cls.c]}</span><ul class="note">${a.cls.why.map(whyLi).join("")}</ul></div>` : "") + kv([
      ["المسافة", a.km != null ? `${fmt(a.km, 2)} كم${a.gps ? "" : " (بلا GPS — تقدير الساعة)"}` : null],
      ["المدة / الحركة", `${hms(a.dur_s)} / ${hms(a.mov_s)}`], ["الإيقاع", a.pace ? pace(a.pace) : (a.pace_nogps ? pace(a.pace_nogps) + " (بلا GPS)" : null)],
      ["متوسط / أعلى نبض", a.avg_hr != null ? `${fmt(a.avg_hr)} / ${fmt(a.max_hr)}` : null], ["الوقت فوق 155", mmss(a.over_cap_s)],
      ["السعرات", a.kcal != null ? fmt(a.kcal) + " kcal" : null], ["الخطوات", fmt(a.steps)], ["الإيقاع (خطوة/د)", fmt(a.cad)],
      ["طول الخطوة", a.stride_m != null ? fmt(a.stride_m, 2) + " م" : null], ["زمن ملامسة الأرض", a.gct_ms != null ? fmt(a.gct_ms) + " ms" : null],
      ["أثر تدريبي هوائي/لاهوائي", a.aero_te != null ? `${fmt(a.aero_te, 1)} / ${fmt(a.anaero_te, 1)}` : null], ["الحمل", fmt(a.load)],
      ["مقاطع جري داخل المشي", a.run_segments ? `${a.run_segments} (${mmss(a.run_seg_s)})` : (a.type === "walking" ? "0" : "—")],
      ["درجة الحصة الثابتة", a.score != null ? `${a.score}/100` : null],
      ["WHOOP لنفس الحصة", a.whoop ? `جهد ${a.whoop.strain} · نبض ${a.whoop.avg}/${a.whoop.max} · ${a.whoop.kcal ?? "?"} kcal` : null],
    ]) + (a.route ? `<div id="imap_${a.id}" class="map" style="height:220px"></div>` : `<div class="note">${a.gps ? "" : "لا توجد خريطة: النشاط بلا GPS"}</div>`) + `</div>`;
  }
  const wo = D.whoop_only.filter(w => w.date === iso);
  for (const w of wo) h += `<div class="blk">${tag("WHOOP")} نشاط WHOOP فقط: ${esc(w.sport)} ${esc(t12(w.time))} · ${mmss(w.dur_s)} · جهد ${w.strain ?? NA} · نبض ${w.avg}/${w.max}</div>`;
  const X = r.w_ctx, xl = v => v == null ? null : `<span class="ctxrow">${v}</span>`;   // last scored WHOOP values, labelled with their own date
  const xd = X ? `آخر قراءة ${X.wake.slice(8)}/${X.wake.slice(5, 7)}` : "";
  const wv = (own, ctx) => own != null ? own : (X && ctx != null ? xl(`${ctx} <small>(${xd})</small>`) : null);
  h += `<div class="blk"><b>النوم والاستشفاء</b>` + kv([
    ["الاستشفاء " + tag("WHOOP"), wv(r.w_recovery != null ? r.w_recovery + "%" : null, X && X.recovery != null ? X.recovery + "%" : null)],
    ["الجهد Strain " + tag("WHOOP"), r.w_strain != null ? r.w_strain : (X && X.strain_open != null ? xl(`${X.strain_open} <small>(دورة مفتوحة منذ ${t12(X.cycle_start.slice(11))} ${X.cycle_start.slice(8, 10)}/${X.cycle_start.slice(5, 7)}، حتى ${t12(X.cycle_upd.slice(11))})</small>`) : null)],
    ["أداء / كفاءة النوم " + tag("WHOOP"), wv(r.w_sleep_perf != null ? `${r.w_sleep_perf}% / ${r.w_sleep_eff}%` : null, X && X.sleep_perf != null ? `${X.sleep_perf}% / ${X.sleep_eff}%` : null)],
    ["نوم فعلي / مطلوب " + tag("WHOOP"), wv(r.w_asleep_h != null ? `${r.w_asleep_h} / ${r.w_need_h ?? "?"} س` : null, X && X.asleep_h != null ? `${X.asleep_h} / ${X.need_h ?? "?"} س` : null)],
    ["عميق · خفيف · REM · يقظة " + tag("WHOOP"), wv(r.w_deep_h != null ? `${r.w_deep_h} · ${r.w_light_h} · ${r.w_rem_h} · ${r.w_awake_h} س` : null, X && X.deep_h != null ? `${X.deep_h} · ${X.light_h} · ${X.rem_h} · ${X.awake_h} س` : null)],
    ["النوم → الاستيقاظ " + tag("WHOOP"), r.w_bed ? `${t12(r.w_bed.slice(11))} → ${t12((r.w_wake || "").slice(11))}` : (X && X.wake_at ? xl(`استيقظ ${t12(X.wake_at)} <small>(${xd})</small>`) : null)],
    ["HRV / نبض الراحة " + tag("WHOOP"), wv(r.w_hrv != null ? `${r.w_hrv} ms / ${r.w_rhr}` : null, X && X.hrv != null ? `${X.hrv} ms / ${X.rhr}` : null)],
    ["SpO₂ / حرارة الجلد " + tag("WHOOP"), wv(r.w_spo2 != null ? `${r.w_spo2}% / ${r.w_skin}°C` : null, X && X.spo2 != null ? `${X.spo2}% / ${X.skin}°C` : null)],
    ["التنفس " + tag("WHOOP"), wv(r.w_resp, X && X.resp)],
    ["نوم Garmin / النقاط " + tag("Garmin"), r.g_sleep_h != null ? `${r.g_sleep_h} س / ${r.g_sleep_score ?? "?"}` : null],
    ["Body Battery أعلى/أدنى " + tag("Garmin"), r.g_bb_high != null ? `${r.g_bb_high} / ${r.g_bb_low}` : null], ["الجاهزية " + tag("Garmin"), r.g_readiness],
    ["HRV / نبض الراحة " + tag("Garmin"), r.g_hrv != null ? `${r.g_hrv} ms / ${r.g_rhr}` : null], ["الإجهاد " + tag("Garmin"), r.g_stress],
    ["الخطوات / السعرات " + tag("Garmin"), r.g_steps != null ? `${fmt(r.g_steps)} / ${fmt(r.g_kcal)} kcal` : null],
  ]) + (X ? `<div class="ctxnote">ℹ️ WHOOP لا يحسب التعافي والنوم لهذا اليوم إلا بعد أن تستيقظ من نوم جديد (القاعدة: يُنسب النوم والتعافي إلى تاريخ الاستيقاظ بتوقيت دبي، وآخر استيقاظ مسجّل ${esc(X.wake)}). القيم الرمادية هي آخر قراءة مسجّلة بتاريخها وليست قيم اليوم.</div>` : "") + `</div>`;
  return h;
}
function openDay(iso) { if (typeof proOpenDay === "function") proOpenDay(iso, true); }
if ($("#mclose")) $("#mclose").onclick = () => { $("#modal").hidden = true; };
$("#modal").onclick = e => { if (e.target.id === "modal") $("#modal").hidden = true; };

async function drawRoute(divId, aid, isModal) {
  const pts = (await (await fetch(`data/routes/${aid}.json`)).json()).map(p => [p[0], p[1]]);
  if (!document.getElementById(divId)) return;
  const m = L.map(divId, {zoomControl: true, attributionControl: true});
  L.tileLayer("https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {maxZoom: 18, attribution: "Esri"}).addTo(m);
  const line = L.polyline(pts, {color: "#22d3ee", weight: 4}).addTo(m);
  m.fitBounds(line.getBounds(), {padding: [12, 12]});
  if (String(divId).startsWith("imap_")) { (window.__imaps = window.__imaps || []).push(m); } else if (isModal) { if (modalMap) modalMap.remove(); modalMap = m; } else { if (map) map.remove(); map = m; }
}

/* ---------------- extras ---------------- */
function renderExtras() {
  /* old 5-axis radar removed in v4 (it drew missing axes as 0); the v4 radar is in #sec-radar (v4.js) */
  const p = D.path6, pct = p.best_km ? Math.min(100, p.best_km / p.goal_km * 100) : 0;
  $("#path6").innerHTML = `<div style="font-size:22px;font-weight:700;direction:ltr;text-align:right">${p.best_km != null ? p.best_km + " / " + p.goal_km + " km" : NA}</div>
    <div class="note">${p.best_date ? `أطول مقطع متواصل: ${mmss(p.best_s)} بتاريخ ${esc(p.best_date)} ${p.best_gps ? "(GPS)" : "(بلا GPS)"} ${tag("Garmin")}` : ""}</div>
    <div class="prog"><i style="width:${pct}%"></i></div><div class="milestones"><span>0</span><span>1 km</span><span>3.2 km</span><span>6 km</span></div>
    <div class="note">${esc(p.rule)}${D.hold.active ? " — الجري مؤجّل حالياً حسب خطة v3." : ""}</div>`;
  mk("path6c", {type: "bar", data: {labels: p.hist.map(h => h.date), datasets: [{label: "أطول مقطع جري متواصل (كم)", data: p.hist.map(h => h.km), backgroundColor: "#3fe0d0"}]},
    options: {plugins: {legend: {display: true}}, scales: {y: {beginAtZero: true}}}});
  const icons = {s10: "🔟", s25: "🎯", s50: "💯", st3: "🔥", st5: "🔥", st7: "🔥", km3: "🗺️", m45: "⏱️", run1: "🏃", run32: "🏃‍♂️", run6: "🏆", sl3: "😴", fat2: "⚖️"};
  $("#badges").innerHTML = D.badges.map(b => `<div class="badge ${b.got ? "" : "locked"}"><div class="b">${icons[b.id] || "🏅"}</div><div>${esc(b.name)}</div><div class="p">${esc(b.prog)}</div><div class="note">${esc(b.src)}</div></div>`).join("");
}

/* ---------------- Garmin analytics ---------------- */
const ZC = ["#5b8def", "#2fbf71", "#e7b33a", "#f07b3f", "#e5484d"];
function renderGarmin() {
  const byM = {};
  for (const a of D.acts) { const m = a.date.slice(0, 7); byM[m] = byM[m] || [0, 0, 0, 0, 0]; a.zones.forEach(z => { if (z.z >= 1 && z.z <= 5) byM[m][z.z - 1] += (z.s || 0) / 60; }); }
  const ms = Object.keys(byM).sort();
  mk("zonesMonth", {type: "bar", data: {labels: ms, datasets: [0, 1, 2, 3, 4].map(i => ({label: "Z" + (i + 1), data: ms.map(m => +byM[m][i].toFixed(1)), backgroundColor: ZC[i]}))},
    options: {scales: {x: {stacked: true}, y: {stacked: true}}}});
  const lastZ = D.acts.slice().reverse().find(a => a.zones.length); const lows = lastZ?.zones.map(z => z.low) || [];
  $("#zonesTable").innerHTML = `<tr><th>الشهر</th>${[1,2,3,4,5].map(i => `<th>Z${i}</th>`).join("")}</tr>` + ms.map(m => `<tr><td>${m}</td>${byM[m].map(v => `<td>${v.toFixed(0)}</td>`).join("")}</tr>`).join("");
  $("#zonesNote").innerHTML = `${tag("Garmin")} حدود النطاقات الحالية من الساعة (${lastZ?.date || ""}؛ تغيّرت عبر الوقت وكل حصة تُحسب بحدودها): ${lows.map((l, i) => `Z${i + 1} ≥${l}`).join(" · ")} نبضة/د.`;
  const dd = D.daily.filter(x => x.k >= dateAdd(D.today, -60));
  const dm = d => D.days[d] || {};
  mk("loadChart", {type: "bar", data: {labels: dd.map(x => x.k.slice(5)), datasets: [
    {type: "line", label: "حمل حاد", data: dd.map(x => dm(x.k).g_load_acute), borderColor: "#f07b3f", pointRadius: 0, yAxisID: "y"},
    {type: "line", label: "حمل مزمن", data: dd.map(x => dm(x.k).g_load_chronic), borderColor: "#a88bff", pointRadius: 0, yAxisID: "y"},
    {type: "line", label: "متوسط الإجهاد", data: dd.map(x => dm(x.k).g_stress), borderColor: "#e7b33a", pointRadius: 0, yAxisID: "y1"},
    {label: "دقائق الشدة", data: dd.map(x => dm(x.k).g_intensity), backgroundColor: "#2fbf7188", yAxisID: "y1"}]},
    options: {scales: {y: {position: "left", title: {display: true, text: "الحمل"}}, y1: {position: "right", grid: {display: false}}}}});
  const sel = $("#actSel");
  sel.innerHTML = D.acts.slice().reverse().map(a => `<option value="${a.id}">${a.date} ${t12(a.time)} — ${TYPE_AR[a.type] || a.type} ${a.km != null ? a.km + " كم" : ""}${a.gps ? " · GPS" : ""}${a.pr ? " · PR" : ""}</option>`).join("");
  const firstGps = D.acts.slice().reverse().find(a => a.route);
  if (firstGps) sel.value = firstGps.id;
  sel.onchange = () => showAct(sel.value); showAct(sel.value);
  const grp = k => D.acts.filter(a => a.env === k);
  const row = (n, xs) => { const m = f => { const v = xs.map(f).filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    return `<tr><td>${n}</td><td>${xs.length}</td><td>${xs.length ? fmt(m(a => a.km), 2) : NA}</td><td>${xs.length ? (pace(m(a => a.pace ?? a.pace_nogps)) || NA) : NA}</td><td>${xs.length ? fmt(m(a => a.avg_hr)) : NA}</td></tr>`; };
  $("#envCmp").innerHTML = `<div class="tablewrap"><table><tr><th>النوع</th><th>عدد</th><th>متوسط كم</th><th>متوسط إيقاع</th><th>متوسط نبض</th></tr>
    ${row("مشاية (Treadmill)", grp("treadmill"))}${row("خارجي GPS", grp("outdoor_gps"))}${row("بلا GPS", grp("no_gps"))}</table></div><div class="note">${esc(D.notes.treadmill)}. إيقاع «بلا GPS» من حساس المعصم وأقل دقة.</div>`;
  const rc = D.race, last = rc[rc.length - 1];
  $("#raceNow").innerHTML = kv([["3.2 كم", `<span class="na">${esc(D.notes.race_32)}</span>`], ["5 كم", last ? hms(last.t5k) + ` <span class="note">(${esc(last.cal || last.date)})</span>` : null],
    ["10 كم", last ? hms(last.t10k) : null], ["نصف ماراثون", last ? hms(last.thm) : null]]) + `<div class="note">${tag("Garmin")} توقعات الساعة تعتمد على VO2max وليست نتيجة اختبار.</div>`;
  mk("race", {type: "line", data: {labels: rc.map(x => x.cal || x.date), datasets: [
    {label: "5 كم (دقيقة)", data: rc.map(x => +(x.t5k / 60).toFixed(2)), borderColor: "#3fe0d0", pointRadius: 1},
    {label: "10 كم (دقيقة)", data: rc.map(x => +(x.t10k / 60).toFixed(2)), borderColor: "#a88bff", pointRadius: 1}]},
    options: {scales: {y: {reverse: false, title: {display: true, text: "دقيقة (الأقل أفضل)"}}}}});
}
function dateAdd(iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
async function showAct(id) {
  const a = actById(id);
  mk("zonesAct", {type: "bar", data: {labels: a.zones.map(z => "Z" + z.z), datasets: [{label: "Garmin (دقيقة)", data: a.zones.map(z => +(z.s / 60).toFixed(1)), backgroundColor: ZC},
    ...(a.whoop ? [{label: "WHOOP (دقيقة)", data: a.whoop.zones.slice(1).map(z => z != null ? +(z / 60000).toFixed(1) : null), backgroundColor: "#ffb02088"}] : [])]}, options: {}});
  if (a.route) { $("#map").style.display = ""; await drawRoute("map", a.id, false); $("#mapNote").innerHTML = `خريطة OpenStreetMap ${tag("Garmin")} GPS`; }
  else { if (map) { map.remove(); map = null; } $("#map").style.display = "none"; $("#mapNote").innerHTML = `<span class="na">لا توجد خريطة: ${a.gps ? "مسار GPS غير محفوظ" : "النشاط بلا GPS"}</span>`; }
  const box = $("#curves"); box.innerHTML = "";
  let s = null; if (a.stream) s = await (await fetch(`data/streams/${a.id}.json`)).json();
  const C = [["pace", "الإيقاع (دقيقة/كم)" + (a.gps ? "" : " — بلا GPS"), "#3fe0d0", true], ["hr", "النبض", "#e5484d"], ["dcad", "الإيقاع خطوة/د", "#a88bff"], ["stride", "طول الخطوة (م)", "#2fbf71"], ["gct", "زمن ملامسة الأرض (ms)", "#e7b33a"], ["gct_bal", "توازن ملامسة الأرض", ""]];
  for (const [k, n, col, rev] of C) {
    const d = el("div", "curve"); d.innerHTML = `<h5>${n} ${tag("Garmin")}</h5>`;
    const has = s && s[k] && s[k].some(v => v != null);
    if (!has) { d.innerHTML += `<div class="na">${k === "gct_bal" ? esc(D.notes.gct_balance) : NA + (k === "stride" || k === "gct" ? " (يسجَّل في أنشطة الجري فقط)" : "")}</div>`; box.appendChild(d); continue; }
    d.innerHTML += `<div class="chartbox"><canvas id="cv_${k}"></canvas></div>`; box.appendChild(d);
    mk("cv_" + k, {type: "line", data: {labels: s.t.map(t => mmss(t)), datasets: [{label: n, data: s[k].map(v => k === "pace" && v > 25 ? null : v), borderColor: col, pointRadius: 0, borderWidth: 1.5, spanGaps: false}]},
      options: {plugins: {legend: {display: false}}, scales: {x: {ticks: {maxTicksLimit: 6}}, y: {reverse: !!rev}}}});
  }
}

/* ---------------- insights ---------------- */
let cmpK = "day", cmpM = "km", scK = "hr", devK = "rhr";
const MET = {km: ["المسافة (كم)", "Garmin"], kmh_gps: ["السرعة (كم/س، أنشطة GPS)", "Garmin"], kcal: ["السعرات اليومية (kcal)", "Garmin"], sleep_h: ["ساعات النوم الفعلي", "WHOOP"], strain: ["الجهد Strain", "WHOOP"], rec: ["الاستشفاء %", "WHOOP"]};
function renderInsights() {
  segs("#cmpSeg", "k", v => { cmpK = v; drawCmp(); }); segs("#cmpMet", "m", v => { cmpM = v; drawCmp(); });
  segs("#scSeg", "k", v => { scK = v; drawSc(); }); segs("#devSeg", "k", v => { devK = v; drawDev(); });
  drawCmp(); drawSc(); drawDev();
  const rows = D.acts.filter(a => a.whoop).slice().reverse();
  $("#devTable").innerHTML = `<tr><th>التاريخ</th><th>متوسط G</th><th>متوسط W</th><th>أعلى G</th><th>أعلى W</th><th>kcal G</th><th>kcal W</th></tr>` +
    rows.map(a => `<tr class="click" data-d="${a.date}"><td>${a.date}</td><td>${fmt(a.avg_hr) ?? NA}</td><td>${fmt(a.whoop.avg) ?? NA}</td><td>${fmt(a.max_hr) ?? NA}</td><td>${fmt(a.whoop.max) ?? NA}</td><td>${fmt(a.kcal) ?? NA}</td><td>${fmt(a.whoop.kcal) ?? NA}</td></tr>`).join("");
  $("#devTable").querySelectorAll("tr.click").forEach(tr => tr.onclick = () => openDay(tr.dataset.d));
}
function segs(sel, attr, fn) { $(sel).querySelectorAll("button").forEach(b => b.onclick = () => { $(sel).querySelectorAll("button").forEach(x => x.classList.remove("on")); b.classList.add("on"); fn(b.dataset[attr]); }); }
function drawCmp() {
  const src = cmpK === "day" ? D.daily.slice(-14) : cmpK === "week" ? D.weeks.slice(-10) : D.monthly;
  const [lbl, s] = MET[cmpM];
  const isSum = cmpM === "km";
  mk("cmpChart", {type: "bar", data: {labels: src.map(x => cmpK === "day" ? x.k.slice(5) : x.k), datasets: [{label: lbl + (cmpK !== "day" && !isSum ? " — متوسط" : cmpK !== "day" ? " — مجموع" : ""), data: src.map(x => x[cmpM]),
    backgroundColor: src.map((x, i) => i === src.length - 1 ? "#3fe0d0" : "#3fe0d066")}]}, options: {scales: {y: {beginAtZero: true}}}});
  const miss = src.filter(x => x[cmpM] == null).length;
  $("#cmpNote").innerHTML = `${tag(s)} العمود الأخير = الفترة الحالية (قد تكون غير مكتملة). ${miss ? `${miss} فترة بلا قيمة = ${NA}.` : ""}`;
}
function drawSc() {
  const pts = [];
  for (const a of D.acts) {
    const r = D.days[a.date] || {};
    if (scK === "hr" && r.w_recovery != null && a.avg_hr != null) pts.push({x: r.w_recovery, y: a.avg_hr, t: a.type, d: a.date});
    if (scK === "pace" && r.w_sleep_perf != null && a.kmh != null && a.gps) pts.push({x: r.w_sleep_perf, y: a.kmh, t: a.type, d: a.date});
  }
  const ds = ["walking", "running"].map((t, i) => ({label: TYPE_AR[t], data: pts.filter(p => p.t === t), backgroundColor: i ? "#e5484d" : "#3fe0d0", pointRadius: 5}));
  mk("scatter", {type: "scatter", data: {datasets: ds}, options: {
    onClick: (e, els) => { if (els.length) openDay(ds[els[0].datasetIndex].data[els[0].index].d); },
    plugins: {tooltip: {callbacks: {label: c => `${c.raw.d}: ${c.raw.x} → ${c.raw.y}`}}},
    scales: {x: {title: {display: true, text: scK === "hr" ? "استشفاء WHOOP صباح اليوم %" : "أداء نوم WHOOP %"}}, y: {title: {display: true, text: scK === "hr" ? "متوسط نبض الحصة (Garmin)" : "سرعة GPS كم/س (Garmin)"}}}}});
  $("#scNote").innerHTML = `${pts.length} حصة لها قيم في الجهازين. ${pts.length < 8 ? "عدد قليل؛ لا يكفي لاستنتاج علاقة." : ""} اضغط نقطة لفتح اليوم.`;
}
function drawDev() {
  const c = D.cmp_daily.slice(-45);
  const M = {rhr: [["rhr_g", "Garmin"], ["rhr_w", "WHOOP"], "نبض الراحة"], hrv: [["hrv_g", "Garmin"], ["hrv_w", "WHOOP"], "HRV (ms)"], kcal: [["kcal_g", "Garmin"], ["kcal_w", "WHOOP"], "السعرات اليومية"],
    steps: [["steps_g", "Garmin"], ["steps_w", "WHOOP"], "الخطوات"], spo2: [["spo2_g", "Garmin"], ["spo2_w", "WHOOP"], "SpO₂ ليلي %"], rec: [["ready_g", "Garmin جاهزية"], ["rec_w", "WHOOP استشفاء"], "الاستشفاء مقابل الجاهزية"]}[devK];
  const bar = devK === "kcal" || devK === "steps" || devK === "rec";
  mk("devChart", {type: bar ? "bar" : "line", data: {labels: c.map(x => x.d.slice(5)), datasets: [
    {label: M[0][1], data: c.map(x => x[M[0][0]]), borderColor: "#3fa9f5", backgroundColor: "#3fa9f5aa", pointRadius: 1},
    {label: M[1][1], data: c.map(x => x[M[1][0]]), borderColor: "#ffb020", backgroundColor: "#ffb020aa", pointRadius: 1}]}, options: {}});
  const both = c.filter(x => x[M[0][0]] != null && x[M[1][0]] != null);
  const diff = both.length ? both.reduce((s, x) => s + (x[M[0][0]] - x[M[1][0]]), 0) / both.length : null;
  $("#devNote").innerHTML = `${M[2]}: ${both.length} يوماً بالجهازين. متوسط الفرق (Garmin − WHOOP) = ${diff != null ? fmt(diff, 1) : NA}. ` +
    ({rhr: "طريقتا الحساب مختلفتان.", hrv: "Garmin متوسط ليلي، WHOOP RMSSD أثناء النوم العميق.", kcal: "WHOOP بالكيلوجول محوّل ÷4.184.", spo2: "الجهازان غير تشخيصيين.", rec: "مقياسان مختلفان (0–100)، ليسا نفس الشيء.", steps: ""}[devK] || "");
}

/* ---------------- sleep ---------------- */
function renderSleep() {
  const ds = Object.keys(D.days).sort().slice(-30);
  mk("stagesChart", {type: "bar", data: {labels: ds.map(d => d.slice(5)), datasets: [
    {label: "عميق", data: ds.map(d => D.days[d].w_deep_h), backgroundColor: "#3b4cca"}, {label: "خفيف", data: ds.map(d => D.days[d].w_light_h), backgroundColor: "#5b8def"},
    {label: "REM", data: ds.map(d => D.days[d].w_rem_h), backgroundColor: "#a88bff"}, {label: "يقظة", data: ds.map(d => D.days[d].w_awake_h), backgroundColor: "#e7b33a"},
    {type: "line", label: "النوم المطلوب", data: ds.map(d => D.days[d].w_need_h), borderColor: "#3fe0d0", pointRadius: 0, borderDash: [4, 3]}]},
    options: {scales: {x: {stacked: true}, y: {stacked: true, title: {display: true, text: "ساعة"}}}}});
  const t = D.top;
  const tot = ["deep_h", "light_h", "rem_h", "awake_h"].map(k => t[k].v || 0), sum = tot.reduce((a, b) => a + b, 0);
  $("#sleepLast").innerHTML = `<b>آخر ليلة ${tag("WHOOP")} ${esc(t.sleep_h.date || "")}</b>` + (sum ? `<div class="stages">${tot.map((v, i) => `<i style="width:${v / sum * 100}%;background:${["#3b4cca", "#5b8def", "#a88bff", "#e7b33a"][i]}"></i>`).join("")}</div>` : "") +
    kv([["نوم فعلي", t.sleep_h.v != null ? t.sleep_h.v + " س" : null], ["المطلوب", t.need_h.v != null ? t.need_h.v + " س" : null], ["عميق", t.deep_h.v], ["خفيف", t.light_h.v], ["REM", t.rem_h.v], ["يقظة", t.awake_h.v],
      ["أداء / كفاءة", t.sleep_perf.v != null ? `${t.sleep_perf.v}% / ${fmt(t.sleep_eff.v, 1)}%` : null]]);
  const days = Object.keys(D.days).sort().slice(-60).reverse();
  const pos = iso => { const h = +iso.slice(11, 13) + +iso.slice(14, 16) / 60; return ((h - 18 + 24) % 24) / 20 * 100; }; // 18:00 → 14:00 window
  $("#sleepMap").innerHTML = days.map(d => {
    const r = D.days[d]; let bar = "";
    if (r.w_bed && r.w_wake) { let a = pos(r.w_bed), b = pos(r.w_wake); if (b < a) b = 100; b = Math.min(b, 100);
      const p = r.w_sleep_perf, col = p == null ? "#566" : p >= 85 ? "#2fbf71" : p >= 70 ? "#e7b33a" : "#e5484d";
      bar = `<i style="left:${a}%;width:${Math.max(1, b - a)}%;background:${col}" title="${t12(r.w_bed.slice(11))} → ${t12(r.w_wake.slice(11))}"></i>`; }
    return `<div class="srow"><span class="d">${d.slice(5)} ${r.w_bed ? t12(r.w_bed.slice(11)) : "—"}</span><div class="tr">${bar}</div></div>`;
  }).join("");
}

/* ---------------- body ---------------- */
function arDate(iso) {
  if (!iso) return NA;
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${AR_MONTHS[m - 1]} ${y}`;
}
function bodyNum(v, d = 1) { return isNum(v) ? `<bdi dir="ltr">${esc(fmt(v, d))}</bdi>` : `<span class="na">${NA}</span>`; }
function trendDelta(t) {
  if (!t || !isNum(t.delta)) return `<span class="na">${NA}</span>`;
  if (t.delta === 0) return "ثابت";
  const sign = t.delta > 0 ? "+" : "−";
  const n = Math.abs(t.delta);
  const unit = t.unit ? " " + t.unit : "";
  return `<bdi dir="ltr">${sign}${esc(fmt(n, 2))}${unit}</bdi>`;
}
function renderBody() {
  const b = D.body || [];
  const last = [...b].reverse().find(x => isNum(x.weight)) || b[b.length - 1];
  const latestFields = [
    ["الوزن", last && last.weight, "كغ", 1],
    ["الدهون", last && last.fat_pct, "%", 1],
    ["العضل", last && last.muscle, "كغ", 1],
    ["الماء", last && last.water, "كغ", 1],
    ["العظم", last && last.bone, "كغ", 1],
    ["الدهون الحشوية", last && last.visceral, "", 1],
  ].filter(([label, v]) => {
    if (label === "الدهون الحشوية") return b.some(x => isNum(x.visceral));
    return true;
  });
  const latestEl = $("#bodyLatest");
  if (latestEl) {
    if (!last) latestEl.innerHTML = `<div class="mcard"><div class="k">آخر قياس</div><div class="v na">${NA}</div></div>`;
    else latestEl.innerHTML = latestFields.map(([k, v, u, d]) =>
      `<div class="mcard"><div class="k">${k}</div><div class="v">${isNum(v) ? `${esc(fmt(v, d))}${u ? `<small> ${u}</small>` : ""}` : `<span class="na">${NA}</span>`}</div><div class="s">${last ? "آخر قياس: " + arDate(last.date) + (last.time ? "، " + t12(last.time) : "") : NA}</div></div>`
    ).join("");
  }
  const LABELS = {weight: "الوزن", fat_pct: "الدهون %", muscle: "العضل", water: "الماء", bone: "العظم", visceral: "الدهون الحشوية"};
  const renderTrendCard = (title, pack) => {
    const keys = Object.keys(LABELS).filter(k => k !== "visceral" || b.some(x => isNum(x.visceral)));
    const any = pack && keys.some(k => pack[k]);
    if (!any) return `<div class="mcard"><div class="k">${title}</div><div class="v na">${NA}</div><div class="s">يلزم قياسان على الأقل في الفترة</div></div>`;
    const first = keys.map(k => pack[k]).find(Boolean);
    const head = first ? `من ${arDate(first.from_date)} إلى ${arDate(first.to_date)} · ${first.n} قياسات` : NA;
    return `<div class="mcard"><div class="k">${title}</div><div class="s" style="margin-bottom:6px">${head}</div>` +
      keys.map(k => `<div class="line"><span>${LABELS[k]}</span><span class="n">${trendDelta(pack && pack[k])}</span></div>`).join("") + "</div>";
  };
  const tr = D.body_trends || {};
  const trEl = $("#bodyTrends");
  if (trEl) trEl.innerHTML = renderTrendCard("اتجاه 7 أيام", tr.d7) + renderTrendCard("اتجاه 30 يوماً", tr.d30);

  const hasVisceral = b.some(x => isNum(x.visceral));
  const cols = [["weight","وزن"],["fat_pct","دهون %"],["fat_kg","دهون كغ"],["muscle","عضل"],["water","ماء"],["bone","عظم"],["ffm","كتلة خالية"]];
  if (hasVisceral) cols.push(["visceral","دهون حشوية"]);
  mk("bodyChart", {type: "line", data: {labels: b.map(x => x.date), datasets: [
    {label: "الوزن كغ", data: b.map(x => x.weight), borderColor: "#3fe0d0", yAxisID: "y", spanGaps: false},
    {label: "العضل كغ", data: b.map(x => x.muscle), borderColor: "#2fbf71", yAxisID: "y", spanGaps: false},
    {label: "الدهون %", data: b.map(x => x.fat_pct), borderColor: "#e5484d", yAxisID: "y1", spanGaps: false}]},
    options: {scales: {y: {position: "left"}, y1: {position: "right", grid: {display: false}}}}});
  $("#bodyTable").innerHTML = `<tr><th>التاريخ</th>${cols.map(c => `<th>${c[1]}</th>`).join("")}</tr>` +
    b.slice().reverse().map(x => `<tr><td>${x.date}${x.time ? " " + t12(x.time) : ""}</td>${cols.map(c => `<td>${bodyNum(x[c[0]], 2)}</td>`).join("")}</tr>`).join("");
  const range = b.length ? `من ${arDate(b[0].date)} إلى ${arDate(b[b.length - 1].date)}` : NA;
  $("#bodyNote").innerHTML = `${tag("Withings")} ${b.length ? b.length + " قياسات " + range : NA}. آخر سحب <bdi>${esc(when(D.sync.withings) || NA)}</bdi>. ${esc(timesInText(D.sync.guava || ""))}. قياس BIA يتأثر بالماء والأكل والوقت. الخانة الفارغة = ${NA} (لم يسجّله الميزان ذلك اليوم). لا يُقدَّر أي رقم ناقص.`;
}

/* ---------------- list & sources ---------------- */
function renderList() {
  if ($("#actTable")) $("#actTable").innerHTML = `<tr><th>التاريخ</th><th>النوع</th><th>كم</th><th>المدة</th><th>الإيقاع</th><th>نبض م/أ</th><th>kcal</th><th>اللون</th></tr>` +
    D.acts.slice().reverse().map(a => { const c = a.cls?.c; return `<tr class="click" data-d="${a.date}"><td>${a.date} ${t12(a.time)}</td><td>${TYPE_AR[a.type] || a.type}${a.run_segments ? ` (+${a.run_segments} جري)` : ""}${a.pr ? " 🏅" : ""}</td><td>${a.km ?? NA}${a.gps ? "" : "*"}</td><td>${hms(a.dur_s)}</td><td>${pace(a.pace) || (a.pace_nogps ? pace(a.pace_nogps) + "*" : NA)}</td><td>${fmt(a.avg_hr) ?? "—"}/${fmt(a.max_hr) ?? "—"}</td><td>${fmt(a.kcal) ?? NA}</td><td>${c ? `<i class="dot ${c}"></i>` : ""}</td></tr>`; }).join("");
  if ($("#actTable")) $("#actTable").querySelectorAll("tr.click").forEach(tr => tr.onclick = () => openDay(tr.dataset.d));
  $("#whoopOnly").innerHTML = `<tr><th>التاريخ</th><th>الرياضة</th><th>المدة</th><th>جهد</th><th>نبض م/أ</th></tr>` + (D.whoop_only.length ? D.whoop_only.slice().reverse().map(w => `<tr><td>${w.date} ${t12(w.time)}</td><td>${esc(w.sport)}</td><td>${mmss(w.dur_s)}</td><td>${w.strain ?? NA}</td><td>${w.avg}/${w.max}</td></tr>`).join("") : `<tr><td colspan="5">لا يوجد</td></tr>`);
}
function renderSources() {
  const s = D.sync, l = x => x ? `<bdi>${esc(when(x.at))}</bdi> — ${x.status === "ok" ? "✓ نجح" : "✗ " + esc(x.message || "")}` : NA;
  $("#sync").innerHTML = kv([["Garmin Connect " + tag("Garmin"), "آخر محاولة: " + l(s.garmin_last) + "<br>آخر نجاح: " + l(s.garmin_ok)],
    ["WHOOP API " + tag("WHOOP"), "آخر محاولة: " + l(s.whoop_last) + "<br>آخر نجاح: " + l(s.whoop_ok)],
    ["Withings " + tag("Withings"), s.withings ? `<bdi>${esc(when(s.withings))}</bdi> (${esc(s.withings_tool || "")})` : null], ["Guava Health", esc(timesInText(s.guava))],
    ["ملاحظات", `${esc(D.notes.vo2)}<br>${esc(D.notes.gct_balance)}<br>${esc(D.notes.treadmill)}`]]) +
    `<div class="note" style="margin-top:8px">* = مسافة/إيقاع بلا GPS (تقدير ساعة المعصم). الأوقات بتوقيت دبي (UTC+4) بنظام 12 ساعة: ص = قبل الظهر، م = بعد الظهر.</div>`;
}

/* ---------------- on-demand refresh (encrypted static copy on GitHub Pages) ----------------
   No token in the page: the button opens a prefilled GitHub "new issue" form in the owner's own repo. The owner taps
   Submit; the box poller (publish/refresh_poller.py) sees the owner's open "refresh" issue, re-syncs + re-publishes,
   comments and closes it. Meanwhile this page polls its own URL and offers a reload once a new encrypted copy is live. */
const REFRESH = {repo: "mcod1776/fitness-dashboard", owner: "mcod1776"};
function refreshUrl() {
  const q = new URLSearchParams({title: "refresh", labels: "refresh", assignees: REFRESH.owner,
    body: "طلب تحديث البيانات الآن من لوحة اللياقة. اضغط Submit / Create فقط — سيُغلق تلقائياً بعد التحديث."});
  return `https://github.com/${REFRESH.repo}/issues/new?${q}`;
}
function renderStaticRefresh() {
  const box = $("#syncBtn"); if (!window.__FD || !box) return;
  box.className = "refreshbox"; box.removeAttribute("style");
  box.innerHTML = `<a id="refreshBtn" class="bigsync" href="${refreshUrl()}" target="_blank" rel="noopener">طلب مزامنة الأجهزة</a>
    <div class="refreshnote" id="refreshNote">يرسل طلب مزامنة إلى GitHub بعد موافقتك. لعرض آخر نسخة منشورة اضغط «تحديث» أعلى الصفحة.</div>`;
  $("#refreshBtn").addEventListener("click", () => { sessionStorage.setItem("fd_req", String(Date.now())); refreshWaiting(); });
  const req = +sessionStorage.getItem("fd_req") || 0;
  if (req && Date.now() - req < 20 * 60000) refreshWaiting();
}
let refreshTimer = null;
function refreshWaiting() {
  const n = $("#refreshNote"); if (!n) return;
  n.innerHTML = `<b>تم فتح طلب التحديث ✅</b> في صفحة GitHub اضغط زر <b>Submit</b> (أو Create) مرة واحدة.<br>
    التحديث يأخذ تقريباً <b>2–5 دقائق</b>، بعدها ارجع هنا واضغط «إعادة تحميل الصفحة».<br>
    آخر تحديث حالي: <bdi>${esc(when_ar(D.generated))}</bdi> · <a href="#" id="reloadNow">إعادة تحميل الصفحة</a> <span id="newVer"></span>`;
  $("#reloadNow").onclick = e => { e.preventDefault(); sessionStorage.removeItem("fd_req"); location.reload(); };
  if (refreshTimer) return;
  const mine = sessionStorage.getItem("fd_iv"), t0 = Date.now();
  refreshTimer = setInterval(async () => {
    if (Date.now() - t0 > 20 * 60000) { clearInterval(refreshTimer); refreshTimer = null; return; }
    try {
      const txt = await (await fetch(location.pathname + "?v=" + Date.now(), {cache: "no-store"})).text();
      const iv = (/"iv":\s*"([^"]+)"/.exec(txt) || [])[1];
      if (mine && iv && iv !== mine) { clearInterval(refreshTimer); refreshTimer = null;
        $("#newVer").innerHTML = ' — <b class="ok">✅ النسخة الجديدة جاهزة، اضغط «إعادة تحميل الصفحة»</b>'; }
    } catch (_) { /* offline: keep trying */ }
  }, 20000);
}
if (!window.__FD && $("#syncBtn")) $("#syncBtn").onclick = syncNow;

/* =====================================================================================
   PRO v3 layout (design from Mohammed's template) — every number comes from D (dashboard.json).
   Nothing hard-coded: missing => «البيانات غير متوفرة». Icons: inline subset of Lucide (ISC).
   ===================================================================================== */
const ICONS = {"activity":"<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>","check-circle-2":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","sparkles":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>","bot":"<path d=\"M12 8V4H8\"/><rect width=\"16\" height=\"12\" x=\"4\" y=\"8\" rx=\"2\"/><path d=\"M2 14h2\"/><path d=\"M20 14h2\"/><path d=\"M15 13v2\"/><path d=\"M9 13v2\"/>","layout-dashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>","gauge":"<path d=\"m12 14 4-4\"/><path d=\"M3.34 19a10 10 0 1 1 17.32 0\"/>","map-pin":"<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>","calendar-days":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>","flame":"<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>","scale":"<path d=\"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"M7 21h10\"/><path d=\"M12 3v18\"/><path d=\"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2\"/>","flag":"<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\"/><line x1=\"4\" x2=\"4\" y1=\"22\" y2=\"15\"/>","bar-chart-3":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>","database":"<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M3 5V19A9 3 0 0 0 21 19V5\"/><path d=\"M3 12A9 3 0 0 0 21 12\"/>","timer":"<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>","heart-pulse":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/><path d=\"M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\"/>","droplets":"<path d=\"M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z\"/><path d=\"M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97\"/>","map":"<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","x":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","download":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\"/>","battery-charging":"<path d=\"M15 7h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2\"/><path d=\"M6 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h1\"/><path d=\"m11 7-3 5h4l-3 5\"/><line x1=\"22\" x2=\"22\" y1=\"11\" y2=\"13\"/>","heart":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","moon":"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>","wind":"<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\"/><path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\"/><path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\"/>","zap":"<path d=\"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z\"/>","alert-triangle":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>","info":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>"};
function proIcons(root = document) {
  root.querySelectorAll("i[data-lucide]").forEach(i => {
    const n = i.getAttribute("data-lucide"), body = ICONS[n]; if (!body) return;
    const cls = (i.getAttribute("class") || "") + " lucide";
    i.outerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${body}</svg>`;
  });
}
const P = {month: null, sel: null, filter: "all", gps: null, map: null, tiles: {}, layer: null, bounds: null, aiMode: "json", wired: false};
const CAP = 155;
const NAH = `<span class="na">${NA}</span>`;
const isoAdd = (iso, n) => dateAdd(iso, n);
const dm = iso => iso ? `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}` : "";
const AR_WD = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const wdOf = iso => AR_WD[new Date(iso + "T12:00:00Z").getUTCDay()];
const numS = (v, d = 1) => isNum(v) ? `<span class="num">${esc(fmt(v, d))}</span>` : null;
const HRV_AR = {BALANCED: "متوازن", UNBALANCED: "غير متوازن", LOW: "منخفض", POOR: "ضعيف"};
const ENV_AR = {outdoor_gps: "خارجي GPS", no_gps: "بلا GPS", treadmill: "مشاية"};
const COL_TW = {gold: "bg-amber-500/25 border-amber-400/70 text-amber-100", green: "bg-emerald-500/25 border-emerald-400/60 text-emerald-100",
  blue: "bg-blue-500/25 border-blue-400/60 text-blue-100", purple: "bg-violet-500/25 border-violet-400/60 text-violet-100", red: "bg-rose-500/25 border-rose-500/60 text-rose-100",
  grey: "bg-slate-600/30 border-slate-500/60 text-slate-200 cal-grey", rest: "bg-slate-900/50 border-slate-800 text-slate-400", out: "bg-transparent border-slate-900 text-slate-700"};
const COL_SHORT = {gold: "ذهبي", green: "أخضر", blue: "أزرق", purple: "بنفسجي", red: "أحمر", grey: "غير كافٍ"};
const lastDays = n => Object.keys(D.days).sort().filter(d => d <= D.today).slice(-n);

/* value from a D.top metric: grey + its own date when it is not today's (WHOOP before wake-up rule) */
function tv(m, d = 1, unit = "") {
  if (!m || m.v == null) return NAH;
  const v = typeof m.v === "number" ? fmt(m.v, d) : esc(m.v);
  const st = m.date && m.date.slice(0, 10) !== D.today;
  return `<span class="num ${st ? "text-slate-500" : ""}">${v}${unit ? `<span class="text-xs font-normal text-slate-400"> ${unit}</span>` : ""}</span>` +
    (st ? `<span class="block text-[10px] font-normal text-slate-500">آخر قراءة ${dm(m.date.slice(0, 10))}</span>` : "");
}
const srcB = (s, label) => `<span class="text-[11px] rounded px-1.5 py-0.5 font-bold ${s === "W" ? "bg-emerald-500/15 text-emerald-300" : s === "G" ? "bg-cyan-500/15 text-cyan-300" : "bg-rose-500/15 text-rose-300"}">${label}</span>`;

function vcard(title, icon, color, rows, foot) {
  return `<div class="card card-${color} rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between min-w-0">
    <div class="flex items-center justify-between text-xs text-slate-400"><span class="font-bold">${title}</span><i data-lucide="${icon}" class="w-4 h-4 text-${color}-400"></i></div>
    <div class="my-2.5 space-y-1.5">${rows.map(([b, v]) => `<div class="flex items-start justify-between gap-2"><span class="shrink-0 pt-1">${b}</span><span class="text-lg sm:text-xl font-black text-white text-left">${v}</span></div>`).join("")}</div>
    <div class="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 leading-relaxed">${foot}</div></div>`;
}

/* ---------- header source pills ---------- */
function proPills() {
  const s = D.sync, ok = x => x && x.status === "ok";
  $("#srcPills").innerHTML = `<span class="h-2 w-2 rounded-full ${ok(s.garmin_last) && ok(s.whoop_last) ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}"></span>
    <span class="text-slate-300">Garmin ${ok(s.garmin_last) ? "✓" : "✗"}</span><span class="text-slate-600">|</span><span class="text-slate-300">WHOOP ${ok(s.whoop_last) ? "✓" : "✗"}</span><span class="text-slate-600">|</span><span class="text-slate-300">Withings ${s.withings ? "✓" : "—"}</span>`;
}

/* ---------- readiness gate ---------- */
function proGate() {
  const t = D.top, today = D.days[D.today] || {};
  const g = [
    {label: "تعافي WHOOP", m: t.recovery, val: t.recovery?.v != null ? fmt(t.recovery.v) + "%" : null, rule: "≥ 34%", pass: t.recovery?.v != null ? t.recovery.v >= 34 : null},
    {label: "بطارية Garmin الآن", m: t.body_battery, val: t.body_battery?.v != null ? fmt(t.body_battery.v) : null, rule: "≥ 40", pass: t.body_battery?.v != null ? t.body_battery.v >= 40 : null},
    {label: "نبض الراحة G / W", m: t.rhr_g, val: (t.rhr_g?.v != null || t.rhr_w?.v != null) ? `${fmt(t.rhr_g?.v) ?? "—"} / ${fmt(t.rhr_w?.v) ?? "—"}` : null, rule: "≤ 69",
      pass: (t.rhr_g?.v == null && t.rhr_w?.v == null) ? null : [t.rhr_g?.v, t.rhr_w?.v].filter(isNum).every(v => v <= 69)},
    {label: "ساعات النوم WHOOP", m: t.sleep_h, val: t.sleep_h?.v != null ? fmt(t.sleep_h.v, 2) + " h" : null, rule: "≥ 5 h", pass: t.sleep_h?.v != null ? t.sleep_h.v >= 5 : null},
  ];
  const avail = g.filter(x => x.pass != null), passed = avail.filter(x => x.pass).length;
  const stale = g.some(x => x.m && x.m.date && x.m.date.slice(0, 10) !== D.today);
  $("#gateScoreText").textContent = avail.length ? `${passed} / ${avail.length}` : "—";
  $("#gateDate").innerHTML = `فحص بوابات الأمان · ${wdOf(D.today)} <span class="num text-slate-200">${D.today}</span>`;
  const badge = $("#gateBadge"), H = $("#gateHeadline"), A = $("#gateAdvice");
  const green = avail.length === 4 && passed === 4 && t.recovery.v >= 67 && t.body_battery.v >= 60;
  const yellow = !green && avail.length >= 3 && passed >= 3;
  if (avail.length < 2) {
    badge.className = "inline-flex items-center gap-1.5 rounded-full bg-slate-700/40 border border-slate-600 px-3 py-1 text-xs font-extrabold text-slate-300";
    badge.textContent = "البيانات غير متوفرة"; H.textContent = "لا تكفي القراءات الحالية لفحص الجاهزية"; A.textContent = "";
  } else if (green) {
    badge.className = "inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-extrabold text-emerald-300";
    badge.textContent = "جاهزية خضراء · مسموح بالحصة الأساسية"; H.textContent = "جسمك مشحون للتدريب الرئيسي";
    A.textContent = `كل البوابات مجتازة (تعافي ${fmt(t.recovery.v)}% وبطارية ${fmt(t.body_battery.v)}). نفّذ الحصة المخططة مع احترام سقف ${CAP} نبضة.`;
  } else if (yellow) {
    badge.className = "inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-xs font-extrabold text-amber-300";
    badge.textContent = "جاهزية صفراء · مشي خفيف أو مقاومة فقط"; H.textContent = "البوابات مجتازة لكن الطاقة متوسطة — تجنب الشدة العالية";
    A.textContent = `تعافي WHOOP ${t.recovery?.v != null ? fmt(t.recovery.v) + "%" : NA} · بطارية Garmin ${t.body_battery?.v != null ? fmt(t.body_battery.v) : NA} · HRV ${t.hrv_g?.v != null ? fmt(t.hrv_g.v) : "—"}/${t.hrv_w?.v != null ? fmt(t.hrv_w.v, 1) : "—"} ms. الأنسب اليوم راحة أو مشي/مقاومة خفيفة.`;
  } else {
    badge.className = "inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 px-3 py-1 text-xs font-extrabold text-rose-300";
    badge.textContent = "جاهزية حمراء · راحة"; H.textContent = "مؤشرات الاستشفاء تحت حد الأمان اليوم";
    A.textContent = "ركّز على النوم والسوائل، وراجع المؤشرات بعد الاستيقاظ التالي.";
  }
  if (stale) A.textContent += " (بعض قيم WHOOP من آخر استيقاظ مسجّل، بتاريخها الظاهر.)";
  $("#gatePills").innerHTML = g.map(x => {
    const st = x.m && x.m.date && x.m.date.slice(0, 10) !== D.today;
    const cls = x.pass == null ? "border-slate-700 bg-slate-800/40" : x.pass ? "border-emerald-500/30 bg-emerald-500/10" : "border-rose-500/30 bg-rose-500/10";
    const tg = x.pass == null ? `<span class="rounded px-1.5 text-[10px] font-black bg-slate-700 text-slate-300">غير متوفر</span>` :
      `<span class="rounded px-1.5 text-[10px] font-black ${x.pass ? "bg-emerald-400/20 text-emerald-300" : "bg-rose-400/20 text-rose-300"}">${x.pass ? "مجتاز ✓" : "تنبيه ✕"}</span>`;
    return `<div class="rounded-xl border ${cls} p-2.5 min-w-0"><div class="flex items-center justify-between gap-1"><span class="text-[11px] font-bold text-slate-300">${x.label}</span>${tg}</div>
      <div class="num text-base font-black ${st ? "text-slate-500" : "text-white"} mt-1">${x.val != null ? esc(x.val) : `<span class="na text-xs">${NA}</span>`}</div>
      <div class="text-[10px] text-slate-400">الشرط: <span class="num">${x.rule}</span>${st ? ` · آخر قراءة ${dm(x.m.date.slice(0, 10))}` : ""}</div></div>`;
  }).join("");
}

/* ---------- 3200 m card ---------- */
function proTest() {
  const T = D.test3200 || {}, tgt = isNum(T.target_min) ? T.target_min : null;
  if (T.date) {
    const days = Math.round((new Date(T.date + "T00:00:00Z") - new Date(D.today + "T00:00:00Z")) / 86400000);
    $("#testTitle").innerHTML = `موعد الاختبار: ${wdOf(T.date)} <span class="num text-cyan-300">${T.date}</span>`;
    $("#countdownDays").textContent = days >= 0 ? days : "انتهى"; $("#countdownLbl").textContent = days >= 0 ? "يوماً متبقياً" : "";
  } else {
    $("#testTitle").innerHTML = `موعد الاختبار: <span class="text-slate-400">غير محدد بعد</span>`;
    $("#countdownDays").textContent = "—"; $("#countdownLbl").textContent = "بلا موعد";
  }
  $("#testTarget").innerHTML = tgt ? `الهدف الحالي: أقل من <span class="num font-bold text-emerald-300">${tgt}:00</span> دقيقة` : `الهدف: ${NA}`;
  if (tgt) $("#paceSlider").value = tgt;
  const runs = D.acts.filter(a => a.type === "running" && isNum(a.km));
  const pr = runs.reduce((b, a) => (!b || a.km > b.km) ? a : b, null);
  const p6 = D.path6 || {};
  const vo = Object.keys(D.days).sort().map(d => [d, D.days[d].g_vo2]).filter(x => isNum(x[1]));
  const box = (lbl, v, sub, col) => `<div class="rounded-xl bg-slate-900/80 border border-slate-800 p-2 min-w-0"><div class="text-[10.5px] text-slate-400 leading-tight">${lbl}</div><div class="num font-extrabold ${col} text-sm">${v ?? `<span class="na text-[10px]">${NA}</span>`}</div><div class="num text-[10px] text-slate-500">${sub || ""}</div></div>`;
  $("#testStats").innerHTML =
    box("أطول جري متواصل", isNum(p6.best_km) ? `${fmt(p6.best_km, 2)} km` : null, p6.best_date ? `${mmss(p6.best_s)} · ${dm(p6.best_date)}` : "", "text-amber-300") +
    box("أطول حصة جري (Garmin)", pr ? `${fmt(pr.km, 2)} km` : null, pr ? `${hms(pr.dur_s)} · ${dm(pr.date)}` : "", "text-emerald-400") +
    box("VO2 Max جري", vo.length ? `${fmt(vo[0][1], 1)} → ${fmt(vo[vo.length - 1][1], 1)}` : null, vo.length ? `${dm(vo[0][0])} → ${dm(vo[vo.length - 1][0])}` : "", "text-cyan-300");
  proPace();
}
function proPace() {
  const mins = parseFloat($("#paceSlider").value), tot = Math.round(mins * 60), f = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  $("#targetTimeLabel").textContent = `${f(tot)} min`;
  $("#calcPace").textContent = `${f(tot / 3.2)} /km`;
  $("#calcSpeed").textContent = `${(3.2 / (mins / 60)).toFixed(1)} km/h`;
  $("#calcLap").textContent = f(tot / 8);
}

/* ---------- vitals ---------- */
function proVitals() {
  const t = D.top, td = D.days[D.today] || {}, yIso = isoAdd(D.today, -1), y = D.days[yIso] || {};
  $("#todayCmp").innerHTML = `اليوم <span class="num text-slate-200">${D.today}</span> مقابل أمس <span class="num text-slate-200">${yIso}</span>`;
  const yv = (v, d = 0, u = "") => isNum(v) ? `<span class="num">${fmt(v, d)}${u}</span>` : "—";
  const hrv14 = lastDays(14).map(d => [d, D.days[d].g_hrv]).filter(x => isNum(x[1]));
  const hmax = hrv14.reduce((b, x) => (!b || x[1] > b[1]) ? x : b, null);
  const bbRange = isNum(td.g_bb_low) ? `<span class="text-xs font-normal text-slate-400"> (${fmt(td.g_bb_low)}–${fmt(td.g_bb_high)})</span>` : "";
  $("#vitals").innerHTML = [
    vcard("التعافي والجاهزية", "battery-charging", "amber", [[srcB("W", "WHOOP"), tv(t.recovery, 0, "%")], [srcB("G", "Garmin BB"), tv(t.body_battery, 0) + bbRange]],
      `جاهزية Garmin: ${tv(t.readiness, 0)} · أمس WHOOP: ${yv(y.w_recovery, 0, "%")}`),
    vcard("نبض الراحة (RHR)", "heart", "rose", [[srcB("G", "Garmin"), tv(t.rhr_g, 0, "bpm")], [srcB("W", "WHOOP"), tv(t.rhr_w, 0, "bpm")]],
      `أمس G / W: ${yv(y.g_rhr)} / ${yv(y.w_rhr)}`),
    vcard("تباين النبض (HRV)", "activity", "emerald", [[srcB("G", "Garmin"), tv(t.hrv_g, 0, "ms")], [srcB("W", "WHOOP"), tv(t.hrv_w, 1, "ms")]],
      `حالة Garmin: ${esc(HRV_AR[t.hrv_status?.v] || t.hrv_status?.v || "—")} · أعلى Garmin آخر 14 يوماً: ${hmax ? `<span class="num text-emerald-400">${fmt(hmax[1])} ms</span> (${dm(hmax[0])})` : "—"}`),
    vcard("النوم والكفاءة", "moon", "indigo", [[srcB("W", "WHOOP"), tv(t.sleep_h, 2) + (t.need_h?.v != null ? `<span class="num text-xs font-normal text-slate-400"> / ${fmt(t.need_h.v, 2)}h</span>` : "")],
      [srcB("G", "Garmin"), isNum(td.g_sleep_h) ? `<span class="num">${fmt(td.g_sleep_h, 2)}h</span>${isNum(td.g_sleep_score) ? `<span class="num text-xs text-emerald-400"> (${fmt(td.g_sleep_score)})</span>` : ""}` : NAH]],
      `الكفاءة: ${tv(t.sleep_eff, 1, "%")} · أمس WHOOP: ${yv(y.w_asleep_h, 2, "h")}`),
    vcard("الأكسجين والتنفس", "wind", "cyan", [[srcB("G", "Garmin SpO2"), tv(t.spo2_g, 1, "%")], [srcB("W", "WHOOP SpO2"), tv(t.spo2_w, 1, "%")]],
      `التنفس G / W: ${t.resp_g?.v != null ? numS(t.resp_g.v) : "—"} / ${t.resp_w?.v != null ? numS(t.resp_w.v) : "—"} /min · حرارة الجلد ${t.skin?.v != null ? `<span class="num">${fmt(t.skin.v, 2)}°C</span>` : "—"}`),
    vcard("اللياقة والإجهاد", "zap", "emerald", [[srcB("G", "VO2 Max"), tv(t.vo2, 1)], [srcB("W", "Strain WHOOP"), tv(t.strain, 1) + (t.stress?.v != null ? `<span class="num text-xs font-normal text-slate-400"> · توتر G ${fmt(t.stress.v)}</span>` : "")]],
      `خطوات اليوم: ${t.steps_g?.v != null ? `<span class="num text-white font-bold">${fmt(t.steps_g.v)}</span>` : "—"} · ${t.kcal_g?.v != null ? `<span class="num">${fmt(t.kcal_g.v)} kcal</span>` : "—"}`),
  ].join("");
}

/* ---------- sleep stages + HR zones ---------- */
function proSleep() {
  const t = D.top, sd = t.sleep_h?.date ? t.sleep_h.date.slice(0, 10) : null, r = sd ? (D.days[sd] || {}) : {}, p = sd ? (D.days[isoAdd(sd, -1)] || {}) : {};
  const st = sd && sd !== D.today;
  const parts = [["عميق", "deep", "bg-indigo-500"], ["REM", "rem", "bg-emerald-400"], ["خفيف", "light", "bg-sky-400"], ["يقظة", "awake", "bg-rose-400/80"]];
  const vals = parts.map(([, k]) => r["w_" + k + "_h"]), sum = vals.filter(isNum).reduce((a, b) => a + b, 0);
  const win = r.w_bed && r.w_wake ? `${t12(r.w_bed.slice(11))} → ${t12(r.w_wake.slice(11))}` : null;
  $("#sleepStages").innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span class="font-extrabold text-white">مراحل النوم (WHOOP)${sd ? ` لليلة المنتهية <span class="num">${dm(sd)}</span>` : ""}: <span class="num text-indigo-300">${isNum(r.w_asleep_h) ? fmt(r.w_asleep_h, 2) + "h" : "—"}</span> مقابل الليلة قبلها <span class="num text-emerald-300">${isNum(p.w_asleep_h) ? fmt(p.w_asleep_h, 2) + "h" : "—"}</span></span>
      <span class="text-slate-400">${win ? `النافذة: <bdi>${win}</bdi>` : ""}</span></div>` +
    (st ? `<div class="text-[11px] text-slate-500">لم يُسجَّل نوم جديد لليوم بعد (يُنسب النوم لتاريخ الاستيقاظ بتوقيت دبي) — المعروض آخر ليلة مسجلة.</div>` : "") +
    (sum ? `<div class="flex h-4 w-full overflow-hidden rounded-full bg-slate-800" dir="ltr">${parts.map(([n, k, c], i) => isNum(vals[i]) ? `<div class="${c}" style="width:${(vals[i] / sum * 100).toFixed(1)}%" title="${n} ${vals[i]}h"></div>` : "").join("")}</div>` : `<div class="na text-xs">${NA}</div>`) +
    `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">${parts.map(([n, k, c], i) => `<div class="rounded-lg bg-slate-900/80 p-2 border border-slate-800"><span class="inline-block h-2 w-2 rounded-full ${c} ml-1"></span>${n}: <strong class="num text-white">${isNum(vals[i]) ? fmt(vals[i], 2) + "h" : "—"}</strong> <span class="text-slate-500 num">(قبلها ${isNum(p["w_" + k + "_h"]) ? fmt(p["w_" + k + "_h"], 2) + "h" : "—"})</span></div>`).join("")}</div>`;
  const lastZ = D.acts.slice().reverse().find(a => a.zones && a.zones.length);
  const ZN = [["Z1 إحماء", "bg-slate-800/90 border-slate-700 text-slate-300"], ["Z2 هوائي", "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"], ["Z3 متوسط", "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"], ["Z4 عتبة", "bg-amber-500/15 border-amber-400/30 text-amber-300"], ["Z5 أقصى", "bg-rose-500/15 border-rose-400/30 text-rose-300"]];
  $("#zonesRef").innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2 text-xs"><span class="font-extrabold text-white">نطاقات النبض في ساعتك (Garmin)${lastZ ? ` <span class="text-slate-400 font-normal">حسب نشاط <span class="num">${dm(lastZ.date)}</span></span>` : ""}</span><span class="text-emerald-400 font-bold">سقف الخطة: <span class="num">${CAP} bpm</span></span></div>` +
    (lastZ ? `<div class="grid grid-cols-5 gap-1 sm:gap-1.5 text-center text-xs">${lastZ.zones.slice(0, 5).map((z, i) => `<div class="rounded-lg border p-1.5 sm:p-2 ${ZN[i][1]}"><div class="font-extrabold text-[10.5px] sm:text-xs">${ZN[i][0]}</div><div class="num text-[10.5px]">≥ ${fmt(z.low)}</div></div>`).join("")}</div>` : `<div class="na text-xs">${NA}</div>`);
}

/* ---------- fuel tracker (local only, zero defaults) ---------- */
const FUEL_KEY = () => "fd_fuel_" + new Date(Date.now()+14400000).toISOString().slice(0,10);
let fuel = {protein: 0, water: 0};
function fuelLoad() { try { fuel = Object.assign({protein: 0, water: 0}, JSON.parse(localStorage.getItem(FUEL_KEY()) || "{}")); } catch (_) { fuel = {protein: 0, water: 0}; } }
function fuelSave() { try { localStorage.setItem(FUEL_KEY(), JSON.stringify(fuel)); } catch (_) {} fuelRender(); proSyncAi(); }
function fuelRender() { $("#proteinVal").textContent = `${fuel.protein} g`; $("#waterVal").textContent = `${(+fuel.water).toFixed(2)} L`; }

/* ---------- GPS map ---------- */
const effOf = a => (a.gps && isNum(a.km) && isNum(a.avg_hr) && a.mov_s > 0) ? (a.km * 1000) / (a.avg_hr * a.mov_s / 60) : null;
const overPct = a => a.cls && isNum(a.cls.over_pct) ? a.cls.over_pct : (isNum(a.over_cap_s) && (a.mov_s || a.dur_s) ? Math.round(a.over_cap_s / (a.mov_s || a.dur_s) * 100) : null);
const teOf = a => isNum(a.aero_te) || isNum(a.anaero_te) ? `${fmt(a.aero_te, 1) ?? "—"} / ${fmt(a.anaero_te, 1) ?? "—"}` : null;
const paceOf = a => a.pace ? pace(a.pace) : (a.pace_nogps ? pace(a.pace_nogps) + "*" : null);
function proMapInit() {
  const gpsActs = D.acts.filter(a => a.route).slice().reverse();
  $("#gpsCount").textContent = `تمارين بمسار GPS محفوظ: ${gpsActs.length}`;
  if (!gpsActs.length || typeof L === "undefined") { $("#trainingMap").innerHTML = `<div class="p-6 text-center na">${NA}</div>`; return; }
  if (!P.map) {
    P.map = L.map("trainingMap", {zoomControl: true}).setView([25.2, 55.3], 12);
    const E = "https://services.arcgisonline.com/ArcGIS/rest/services/";
    P.tiles = {
      sat: L.layerGroup([L.tileLayer(E + "World_Imagery/MapServer/tile/{z}/{y}/{x}", {maxZoom: 18, attribution: "Esri World Imagery"}), L.tileLayer(E + "Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {maxZoom: 18})]),
      dark: L.layerGroup([L.tileLayer(E + "Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {maxZoom: 16, attribution: "Esri Dark Gray"}), L.tileLayer(E + "Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}", {maxZoom: 16})]),
      street: L.tileLayer(E + "World_Street_Map/MapServer/tile/{z}/{y}/{x}", {maxZoom: 18, attribution: "Esri Street Map"})};
    P.tiles.sat.addTo(P.map); P.layer = L.layerGroup().addTo(P.map);
  }
  if (!P.gps || !actById(P.gps)) P.gps = gpsActs[0].id;
  proRouteList(); proDrawRoute(P.gps);
}
function proRouteList() {
  $("#gpsRouteList").innerHTML = D.acts.filter(a => a.route).slice().reverse().map(a => {
    const on = a.id === P.gps, op = overPct(a);
    return `<button type="button" data-route="${a.id}" class="route-btn w-full rounded-xl border ${on ? "tab-active border-cyan-400" : "border-slate-800 bg-slate-900/75"} p-2.5 text-right flex items-center justify-between gap-2">
      <div class="min-w-0"><div class="text-xs font-extrabold text-white">${TYPE_AR[a.type] || esc(a.type)} ${a.cls ? `<i class="dot ${a.cls.c}"></i>` : ""}${a.pr ? " 🏅" : ""}${a.cls?.cap_breach ? " ⚠" : ""}</div>
      <div class="text-[11px] text-slate-400"><span class="num">${a.date}</span> · <bdi>${t12(a.time)}</bdi></div></div>
      <div class="text-left shrink-0"><div class="num text-sm font-black text-cyan-300">${fmt(a.km, 2)} km</div><div class="num text-[10px] ${op != null && op < 10 ? "text-emerald-400" : "text-amber-300"}">${fmt(a.avg_hr) ?? "—"}/${fmt(a.max_hr) ?? "—"} bpm</div></div></button>`;
  }).join("");
}
async function proDrawRoute(id) {
  const a = actById(id); if (!a || !P.map) return;
  P.gps = id; proRouteList();
  let pts = [];
  try { pts = await (await fetch(`data/routes/${id}.json`)).json(); } catch (_) { pts = []; }
  P.layer.clearLayers();
  if (!pts || pts.length < 2) { $("#mapRouteStats").innerHTML = `<span class="na">${NA}</span>`; return; }
  const ll = pts.map(p => [p[0], p[1]]);
  const colOf = h => h == null ? "#38bdf8" : (h > CAP ? "#f43f5e" : "#10b981");
  let segStart = 0;
  for (let i = 1; i <= pts.length; i++) {
    if (i === pts.length || colOf(pts[i][2]) !== colOf(pts[segStart][2])) {
      const seg = ll.slice(segStart, Math.min(i + 1, pts.length));
      if (seg.length > 1) L.polyline(seg, {color: colOf(pts[segStart][2]), weight: 6, opacity: 0.92}).addTo(P.layer);
      segStart = i;
    }
  }
  const nOver = pts.filter(p => p[2] != null && p[2] > CAP).length, nHr = pts.filter(p => p[2] != null).length;
  L.circleMarker(ll[0], {radius: 8, fillColor: "#22c55e", color: "#fff", weight: 2.5, fillOpacity: 1}).bindPopup(`<b>بداية المسار المعروض</b><br>${a.date} · ${t12(a.time)}`).addTo(P.layer);
  for (const [i, k] of (a.route_km || [])) if (ll[i]) L.circleMarker(ll[i], {radius: 6, fillColor: "#ffffff", color: "#0f172a", weight: 2, fillOpacity: 1}).bindTooltip(`${k} km`, {permanent: false}).bindPopup(`<b>الكيلومتر ${k}</b> (من مسافة GPS)${pts[i][2] != null ? `<br>النبض: ${pts[i][2]} bpm` : ""}`).addTo(P.layer);
  L.circleMarker(ll[ll.length - 1], {radius: 8, fillColor: "#f59e0b", color: "#fff", weight: 2.5, fillOpacity: 1}).bindPopup(`<b>نهاية المسار المعروض</b><br>${fmt(a.km, 2)} km · ${hms(a.dur_s)}`).addTo(P.layer);
  P.bounds = L.latLngBounds(ll).pad(0.15); P.map.invalidateSize(); P.map.fitBounds(P.bounds);
  const op = overPct(a), e = effOf(a);
  const cell = (l, v, s, c = "text-white") => `<div class="rounded-lg bg-slate-900 p-2 min-w-0"><div class="text-[10px] text-slate-400">${l}</div><div class="num font-bold ${c}">${v ?? "—"}</div><div class="num text-[10px] text-slate-400">${s ?? ""}</div></div>`;
  $("#mapRouteStats").innerHTML = `<div class="flex items-center justify-between border-b border-slate-800 pb-2 gap-2"><span class="font-black text-white text-sm">${TYPE_AR[a.type] || esc(a.type)} · <span class="num">${a.date}</span> <bdi class="text-slate-400 text-xs">${t12(a.time)}</bdi> ${a.pr ? "🏅" : ""}</span><span class="num text-cyan-300 font-bold">${fmt(a.km, 2)} km</span></div>
    <div class="grid grid-cols-3 gap-2 text-center">${cell("المدة / الإيقاع", hms(a.dur_s), paceOf(a))}${cell("النبض G", `${fmt(a.avg_hr) ?? "—"}/${fmt(a.max_hr) ?? "—"}`, op != null ? `&gt;155: ${op}%` : "", op != null && op < 10 ? "text-emerald-400" : "text-white")}${cell("ديناميكية الخطوة", isNum(a.cad) ? `${fmt(a.cad)} spm` : null, isNum(a.stride_m) ? `خطوة ${fmt(a.stride_m, 2)} م` : "")}</div>
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1"><span>الكفاءة: <strong class="num text-emerald-400">${e != null ? e.toFixed(3) + " m/beat" : "—"}</strong></span><span>السعرات G / W: <strong class="num text-white">${fmt(a.kcal) ?? "—"} / ${a.whoop?.kcal ?? "—"}</strong></span></div>
    <div class="text-[10.5px] text-slate-500">${nHr ? `نقاط فوق ${CAP}: ${Math.round(nOver / nHr * 100)}% من نقاط المسار المعروض` : "لا توجد عينات نبض مطابقة لنقاط المسار"}. علامات الكيلومتر من مسافة نقاط GPS (تقريبية).</div>`;
}

/* ---------- charts ---------- */
function proCharts() {
  const ds = lastDays(14);
  mk("recoveryTrendChart", {type: "line", data: {labels: ds.map(d => d.slice(5)), datasets: [
    {label: "تعافي WHOOP %", data: ds.map(d => D.days[d].w_recovery ?? null), borderColor: "#10b981", backgroundColor: "rgba(16,185,129,0.12)", tension: 0.35, borderWidth: 2.4, pointRadius: 3, spanGaps: false},
    {label: "أعلى بطارية Garmin", data: ds.map(d => D.days[d].g_bb_high ?? null), borderColor: "#38bdf8", tension: 0.35, borderWidth: 2.2, pointRadius: 3, spanGaps: false}]},
    options: {scales: {y: {min: 0, max: 100}}}});
  const acts = D.acts.filter(a => isNum(a.avg_hr)).slice(-12);
  const lb = acts.map(a => `${a.date.slice(5)} ${t12(a.time)}`);
  mk("hrChart", {type: "line", data: {labels: lb, datasets: [
    {label: "أقصى نبض", data: acts.map(a => a.max_hr), borderColor: "#f43f5e", tension: 0.3, borderWidth: 2.5, pointRadius: 4},
    {label: "متوسط النبض", data: acts.map(a => a.avg_hr), borderColor: "#38bdf8", tension: 0.3, borderWidth: 2.5, pointRadius: 4},
    {label: `سقف ${CAP}`, data: acts.map(() => CAP), borderColor: "#10b981", borderDash: [6, 5], borderWidth: 2, pointRadius: 0}]},
    options: {scales: {x: {ticks: {maxRotation: 60, font: {size: 9}}}}}});
  const ea = D.acts.filter(a => effOf(a) != null).slice(-12);
  mk("effChart", {type: "bar", data: {labels: ea.map(a => `${a.date.slice(5)} ${TYPE_AR[a.type] || ""}`), datasets: [{label: "الكفاءة (m/beat) — أخضر: أقل من 10% فوق 155",
    data: ea.map(a => +effOf(a).toFixed(3)), backgroundColor: ea.map(a => (overPct(a) ?? 100) < 10 ? "rgba(16,185,129,0.82)" : "rgba(56,189,248,0.70)"), borderRadius: 6}]},
    options: {scales: {x: {grid: {display: false}, ticks: {maxRotation: 60, font: {size: 9}}}}}});
  const vo = Object.keys(D.days).sort().map(d => D.days[d].g_vo2).filter(isNum);
  $("#vo2Range").textContent = vo.length ? `VO2 Max: ${fmt(vo[0], 1)} → ${fmt(vo[vo.length - 1], 1)}` : "";
  const W = D.weeks || [];
  mk("weeksChart", {type: "bar", data: {labels: W.map(w => w.k.slice(5)), datasets: [
    {label: "دقائق التمرين", data: W.map(w => w.minutes), backgroundColor: "rgba(16,185,129,0.75)", borderRadius: 6, yAxisID: "y"},
    {type: "line", label: "كم", data: W.map(w => w.km), borderColor: "#38bdf8", pointRadius: 3, yAxisID: "y1"}]},
    options: {scales: {y: {beginAtZero: true, position: "left"}, y1: {beginAtZero: true, position: "right", grid: {display: false}}}}});
}

/* ---------- workouts table ---------- */
function proWorkouts() {
  const A = D.acts, l7 = A.filter(a => a.date > isoAdd(D.today, -7));
  const effs = l7.map(effOf).filter(isNum);
  $("#woSummary").innerHTML = `آخر 7 أيام: <strong class="num text-white">${l7.length}</strong> حصة · <strong class="num text-white">${fmt(l7.reduce((s, a) => s + (a.km || 0), 0), 2)} km</strong> في <strong class="num text-white">${hms(l7.reduce((s, a) => s + (a.dur_s || 0), 0)) || "0:00"}</strong>` +
    (effs.length ? ` · متوسط الكفاءة (GPS) <strong class="num text-emerald-400">${(effs.reduce((a, b) => a + b, 0) / effs.length).toFixed(3)} m/beat</strong>` : "");
  const F = [["all", `الكل (${A.length})`], ["running", "جري فقط"], ["walking", "مشي فقط"], ["safe", "منضبط (≤5% فوق السقف)"]];
  $("#woFilters").innerHTML = F.map(([k, n]) => `<button type="button" data-filter="${k}" class="filter-btn rounded-lg border border-slate-700 px-3 py-1.5 font-bold ${P.filter === k ? "tab-active" : "text-slate-300"}">${n}</button>`).join("");
  const list = A.slice().reverse().filter(a => P.filter === "running" ? a.type === "running" : P.filter === "walking" ? a.type === "walking" : P.filter === "safe" ? (overPct(a) ?? 100) <= 5 : true);
  $("#workoutsTableBody").innerHTML = list.map(a => {
    const op = overPct(a), e = effOf(a), c = a.cls?.c;
    return `<tr class="click hover:bg-slate-800/40" data-d="${a.date}" data-id="${a.id}">
      <td class="whitespace-nowrap"><span class="num font-bold text-white">${a.date}</span> <bdi class="text-slate-400">${t12(a.time)}</bdi></td>
      <td class="whitespace-nowrap"><span class="rounded-md px-2 py-0.5 text-[11px] font-bold ${a.type === "running" ? "bg-cyan-500/20 text-cyan-300" : "bg-slate-800 text-slate-300"}">${TYPE_AR[a.type] || esc(a.type)}</span>
        <span class="text-[11px] text-slate-400 mr-1">${ENV_AR[a.env] || ""}</span>${c ? ` <span class="cbadge ${c}">${COL_SHORT[c]}</span>` : ""}${a.cls?.cap_breach ? " ⚠" : ""}${a.pr ? " 🏅" : ""}${a.merge && a.merge.label ? ` <span class="mergebadge" title="نفس التمرين وُجد في أكثر من مصدر فدُمج في سجل واحد (Garmin أساسي)">${esc(a.merge.label)}</span>` : ""}</td>
      <td class="num whitespace-nowrap font-bold text-white">${a.km != null ? fmt(a.km, 2) + " km" + (a.gps ? "" : "*") : "—"} <span class="text-slate-400 font-normal">(${hms(a.dur_s)})</span></td>
      <td class="num text-cyan-300 font-bold whitespace-nowrap">${paceOf(a) || "—"}</td>
      <td class="num whitespace-nowrap"><span class="text-white font-bold">${fmt(a.avg_hr) ?? "—"}</span> / <span class="${a.max_hr > 175 ? "text-rose-400" : "text-emerald-400"} font-bold">${fmt(a.max_hr) ?? "—"}</span></td>
      <td class="num whitespace-nowrap ${op == null ? "text-slate-500" : op < 10 ? "text-emerald-400 font-extrabold" : op > 35 ? "text-rose-400 font-bold" : "text-amber-300"}">${isNum(a.over_cap_s) ? mmss(a.over_cap_s) : "—"}${op != null ? ` (${op}%)` : ""}</td>
      <td class="num text-slate-300 whitespace-nowrap">${isNum(a.cad) ? fmt(a.cad) + " spm" : "—"} · ${isNum(a.stride_m) ? fmt(a.stride_m, 2) + "m" : "—"}</td>
      <td class="num font-black text-emerald-300">${e != null ? e.toFixed(3) : "—"}</td>
      <td class="num text-slate-300 whitespace-nowrap">TE ${teOf(a) || "—"} · S ${a.whoop?.strain ?? "—"}</td></tr>`;
  }).join("") || `<tr><td colspan="9" class="text-center text-slate-400">${NA}</td></tr>`;
}

/* ---------- calendar (colour rule from build_data: Garmin TE; gold = best green of the Mon–Sun week; ⚠ = >10% above 155) ---------- */
const calLegend = () => `<div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-300">
  <span class="flex items-center gap-1"><i class="dot gold"></i>ذهبي: أفضل تطويري في الأسبوع</span><span class="flex items-center gap-1"><i class="dot green"></i>أخضر: تطويري</span>
  <span class="flex items-center gap-1"><i class="dot blue"></i>أزرق: محافظة</span><span class="flex items-center gap-1"><i class="dot purple"></i>بنفسجي: استشفائي</span><span class="flex items-center gap-1"><i class="dot red"></i>أحمر: إجهاد مرتفع</span>
  <span class="flex items-center gap-1"><i class="dot grey"></i>رمادي: غير كافٍ</span><span>⚠ فوق السقف (لا يحدد اللون)</span><span>قاعدة ${esc((D.v4 && D.v4.rule_version) || "v4.1")}</span></div>`;
function proCalendar() {
  const tracked = (D.months || []).filter(m => m.tracked).map(m => m.month);
  if (!P.month || !tracked.includes(P.month)) P.month = tracked.includes(D.today.slice(0, 7)) ? D.today.slice(0, 7) : tracked[tracked.length - 1];
  if (!P.sel) P.sel = D.today;
  $("#calLegend").innerHTML = calLegend();
  $("#monthBtns").innerHTML = tracked.slice().reverse().map(m => `<button type="button" data-month="${m}" class="month-btn rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold ${m === P.month ? "tab-active" : "text-slate-300"}">${AR_MONTHS[+m.slice(5) - 1]} <span class="num">${m.slice(0, 4)}</span></button>`).join("");
  const M = (D.months || []).find(m => m.month === P.month);
  $("#monthStats").innerHTML = M ? `تمرين <b class="num">${M.training}</b> · بلا تمرين <b class="num">${M.rest}</b> · ${M.minutes} دقيقة · ذهبي ${M.gold} · أخضر ${M.green} · أزرق ${M.blue ?? 0} · بنفسجي ${M.purple ?? 0} · أحمر ${M.red} · غير كافٍ ${M.grey ?? 0}` : "";
  const [y, mo] = P.month.split("-").map(Number), first = Object.keys(D.days).sort()[0];
  const lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7, nd = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  let h = "";
  for (let i = 0; i < lead; i++) h += `<div></div>`;
  for (let d = 1; d <= nd; d++) {
    const iso = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`, r = D.days[iso];
    const out = !r || iso < first || iso > D.today, c = out ? "out" : (r.cls ? r.cls.c : "rest");
    const acts = r ? r.acts.map(actById).filter(Boolean) : [];
    const km = acts.reduce((s, a) => s + (a.km || 0), 0);
    h += `<button type="button" data-date="${iso}" ${out ? "disabled" : ""} class="cal-day ${COL_TW[c]} ${P.sel === iso ? "cal-selected" : ""} ${iso === D.today ? "cal-today" : ""} relative h-12 sm:h-14 rounded-xl border p-1 flex flex-col items-center justify-between text-center"${r?.cls ? ` title="${esc(COL_AR[r.cls.c] || "")}"` : ""}>
      <span class="num text-xs font-black">${d}</span><span class="text-[9.5px] sm:text-[10px] font-bold truncate w-full">${acts.length ? `<span class="num">${km.toFixed(1)}</span> كم` : (out ? "" : "—")}</span>${r?.cls?.cap_breach ? `<span class="capmark">⚠</span>` : ""}</button>`;
  }
  $("#calendarGrid").innerHTML = h;
  const R = D.cls_rule || {};
  $("#rule").innerHTML = [["gold", R.gold], ["green", R.green], ["blue", R.blue], ["purple", R.purple], ["red", R.red], ["grey", R.grey], ["", R.cap], ["rest", R.rest], ["", R.skipped]].filter(([, x]) => x).map(([c, x]) => `<li>${c ? `<i class="dot ${c}"></i>` : ""}${esc(x)}</li>`).join("");
  const S = D.streak || {};
  $("#streak").innerHTML = `<span class="pill">أطول متتالية: <b class="num">${S.longest ?? "—"}</b> أيام${S.longest_end ? ` (انتهت <span class="num">${esc(S.longest_end)}</span>)` : ""}</span><span class="pill">المتتالية الحالية: <b class="num">${S.current ?? "—"}</b></span>`;
  $("#monthsTable").innerHTML = `<tr><th>الشهر</th><th>تمرين</th><th>دقائق</th><th>ذهبي</th><th>أخضر</th><th>أزرق</th><th>بنفسجي</th><th>أحمر</th><th>غير كافٍ</th></tr>` +
    (D.months || []).filter(m => m.tracked).slice().reverse().map(m => `<tr><td>${AR_MONTHS[+m.month.slice(5) - 1]} ${m.month.slice(0, 4)}</td><td>${m.training}</td><td>${m.minutes}</td><td>${m.gold}</td><td>${m.green}</td><td>${m.blue ?? 0}</td><td>${m.purple ?? 0}</td><td>${m.red}</td><td>${m.grey ?? 0}</td></tr>`).join("");
  proInspector(P.sel);
}
function proInspector(iso) {
  const r = D.days[iso];
  $("#inspDate").innerHTML = `${wdOf(iso)} <span class="num">${iso}</span>`;
  const b = $("#inspBadge");
  if (r && r.cls) { b.className = `cbadge ${r.cls.c} rounded-full px-3 py-1 text-xs`; b.textContent = (COL_AR[r.cls.c] || "") + (r.cls.cap_breach ? " ⚠" : ""); }
  else { b.className = "rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-400"; b.textContent = r ? "بلا تمرين مسجّل" : NA; }
  (window.__imaps || []).forEach(m => { try { m.remove(); } catch (_) {} }); window.__imaps = [];
  $("#inspContent").innerHTML = r ? dayHtml(iso) : `<div class="na">${NA}</div>`;
  if (r) for (const a of r.acts.map(actById).filter(Boolean)) if (a.route) drawRoute("imap_" + a.id, a.id, true);
}
function proOpenDay(iso, scroll) {
  if (!D.days[iso]) return;
  if(location.hash!=="#tab-cal")location.hash="tab-cal";
  P.sel = iso; P.month = iso.slice(0, 7);
  if (P.tab && P.tab !== "all" && P.tab !== "cal") proSwitch("cal");
  proCalendar();
  if (scroll) $("#dayInspector").scrollIntoView({behavior: "smooth", block: "start"});
}

/* ---------- body (Withings) ---------- */
function proBody() {
  const B = D.body || [], last = [...B].reverse().find(x => isNum(x.weight)), d30 = (D.body_trends || {}).d30 || {};
  const dl = (t, u, d = 1) => t && isNum(t.delta) ? `<span class="num">${t.delta > 0 ? "+" : ""}${fmt(t.delta, d)} ${u}</span>` : "";
  const card = (lbl, v, delta, col = "text-white", extra = "") => `<div class="card ${extra} rounded-2xl p-3.5 sm:p-4 min-w-0"><div class="text-xs text-slate-400">${lbl}</div><div class="num mt-1 text-xl sm:text-2xl font-black ${col}">${v ?? `<span class="na text-xs">${NA}</span>`}</div><div class="text-[11px] text-slate-400 mt-1">${delta}</div></div>`;
  const per = d30.weight ? ` (<span class="num">${dm(d30.weight.from_date)} → ${dm(d30.weight.to_date)}</span>)` : "";
  const mPct = d30.muscle && isNum(d30.muscle.delta) && d30.muscle.from_value ? ` · <span class="num">${(d30.muscle.delta / d30.muscle.from_value * 100).toFixed(2)}%</span>` : "";
  $("#bodyCards").innerHTML = last ? [
    card("الوزن (Withings)", isNum(last.weight) ? fmt(last.weight, 1) + " kg" : null, d30.weight ? dl(d30.weight, "kg") + " خلال 30 يوماً" : ""),
    card("الكتلة العضلية", isNum(last.muscle) ? fmt(last.muscle, 1) + " kg" : null, d30.muscle ? dl(d30.muscle, "kg") + mPct : "", "text-rose-300", "card-rose"),
    card("نسبة / كتلة الدهون", isNum(last.fat_pct) ? fmt(last.fat_pct, 1) + "%" : null, (d30.fat_pct ? dl(d30.fat_pct, "نقطة") : "") + (isNum(last.fat_kg) ? ` · <span class="num">${fmt(last.fat_kg, 1)} kg</span>` : ""), "text-amber-300"),
    card("ماء الجسم", isNum(last.water) ? fmt(last.water, 1) + " kg" : null, d30.water ? dl(d30.water, "kg") : "", "text-cyan-300"),
    card("كتلة العظام", isNum(last.bone) ? fmt(last.bone, 1) + " kg" : null, d30.bone ? dl(d30.bone, "kg") : "", "text-slate-200"),
    card("الدهون الحشوية", isNum(last.visceral) ? fmt(last.visceral, 1) : null, d30.visceral ? dl(d30.visceral, "") : "", "text-emerald-400"),
  ].join("") + `<div class="col-span-2 sm:col-span-3 text-[11px] text-slate-400">آخر قياس: <span class="num">${last.date}</span>${last.time ? ` <bdi>${t12(last.time)}</bdi>` : ""} · التغير خلال 30 يوماً${per} من ${d30.weight?.n ?? "—"} قياسات.</div>` : `<div class="na">${NA}</div>`;
  const w = d30.weight, m = d30.muscle;
  if (w && m && isNum(w.delta) && isNum(m.delta) && w.delta < 0 && m.delta < 0) {
    const share = Math.round(m.delta / w.delta * 1000) / 10;
    $("#bodyAlert").innerHTML = `<div class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3"><div class="rounded-xl bg-rose-500/20 p-2.5 text-rose-400 shrink-0"><i data-lucide="alert-triangle" class="w-5 h-5"></i></div>
      <div><h3 class="font-black text-rose-200 text-sm sm:text-base">تنبيه الكتلة العضلية: نزول العضل = <span class="num">${share}%</span> من نزول الوزن</h3>
      <p class="mt-1 text-xs text-rose-100/85 leading-relaxed">خلال الفترة <span class="num">${w.from_date} → ${w.to_date}</span>: الوزن ${dl(w, "kg")}، العضل ${dl(m, "kg")}${d30.water ? `، الماء ${dl(d30.water, "kg")}` : ""}${d30.fat_pct ? `، الدهون ${dl(d30.fat_pct, "نقطة")}` : ""}. قياس BIA من الميزان يتأثر بالماء والأكل ووقت القياس.</p></div></div>`;
  } else $("#bodyAlert").innerHTML = "";
  $("#bodyDeltaTitle").innerHTML = `التغير في مكونات الجسم خلال 30 يوماً${per}`;
  const keys = [["weight", "الوزن (kg)", "#f59e0b"], ["muscle", "العضل (kg)", "#f43f5e"], ["water", "الماء (kg)", "#38bdf8"], ["fat_pct", "الدهون (نقطة %)", "#fb7185"], ["bone", "العظم (kg)", "#94a3b8"]].filter(k => d30[k[0]] && isNum(d30[k[0]].delta));
  mk("bodyDeltaChart", {type: "bar", data: {labels: keys.map(k => k[1]), datasets: [{label: "التغير خلال 30 يوماً", data: keys.map(k => d30[k[0]].delta), backgroundColor: keys.map(k => k[2]), borderRadius: 8}]},
    options: {plugins: {legend: {display: false}}, scales: {x: {grid: {display: false}}}}});
}

/* ---------- plan / team ---------- */
function proPlan() {
  const T = D.test3200 || {};
  $("#planCard").innerHTML = `<h3 class="font-black text-amber-300 text-sm flex items-center gap-2"><i data-lucide="flag" class="w-4 h-4"></i>الخطة</h3>
    <div class="text-slate-300 leading-relaxed">${D.plan_note ? "📋 " + esc(D.plan_note) : `خطة مكتوبة: ${NA}`}</div>
    <div class="text-slate-300">اختبار <span class="num">3,200</span> م: الهدف ${isNum(T.target_min) ? `أقل من <span class="num font-bold text-white">${T.target_min}:00</span> دقيقة` : NA} · الموعد: ${T.date ? `<span class="num">${T.date}</span>` : "غير محدد بعد"}</div>
    <div class="text-slate-400">جدول الحصص اليومي المخطط: ${NA} (لا يوجد جدول خطة رقمي مخزَّن، لذلك لا يُعرض عدّ تنازلي يومي).</div>`;
  $("#teamCard").innerHTML = `<h3 class="font-black text-cyan-300 text-sm flex items-center gap-2"><i data-lucide="users" class="w-4 h-4"></i>الفريق: المدير · الباحثة · الطبيب · المدرب · محلل البيانات</h3>
    <div class="text-slate-400">تقارير الفريق المكتوبة غير منشورة في بيانات الموقع: ${NA}. المعروض هنا تنبيهات آلية من بياناتك فقط:</div>
    <ul class="list-disc pr-5 space-y-1 text-slate-300">${(D.tips || []).map(t => `<li>${esc(timesInText(t))}</li>`).join("") || `<li>${NA}</li>`}</ul>`;
}

/* ---------- sources ---------- */
function proSources() {
  const s = D.sync, st = x => x && x.status === "ok";
  const c = (name, ok, at, sub, badge) => `<div class="card rounded-2xl p-4 space-y-1"><div class="flex items-center justify-between gap-2"><span class="font-extrabold text-white text-sm">${name}</span>
    <span class="rounded-full px-2 py-0.5 text-[11px] font-bold ${ok === true ? "bg-emerald-500/20 text-emerald-300" : ok === false ? "bg-rose-500/20 text-rose-300" : "bg-cyan-500/20 text-cyan-300"}">${badge}</span></div>
    <div class="text-slate-400">${at}</div><div class="text-slate-300">${sub}</div></div>`;
  $("#srcCards").innerHTML =
    c("Garmin Connect", st(s.garmin_last), s.garmin_last ? `<bdi>${esc(when(s.garmin_last.at))}</bdi>` : NA, "الأنشطة · GPS · النبض · النوم · Body Battery · VO2max", st(s.garmin_last) ? "نشط ✓" : "خطأ ✗") +
    c("WHOOP API", st(s.whoop_last), s.whoop_last ? `<bdi>${esc(when(s.whoop_last.at))}</bdi>` : NA, "التعافي · النوم ومراحله · HRV · Strain", st(s.whoop_last) ? "نشط ✓" : "خطأ ✗") +
    c("Withings", s.withings ? true : false, s.withings ? `<bdi>${esc(when(s.withings))}</bdi> (النسخة المحفوظة)` : NA, "الوزن · العضل · الدهون · الماء · الحشوية", s.withings ? "محفوظ ✓" : NA) +
    c("AI Direct Feed (#ai-export)", null, "JSON + Markdown + وسم script", "زر «تصدير للذكاء الاصطناعي» أعلى الصفحة", "جاهز ✓");
}

/* ---------- AI export (real data only, English keys) ---------- */
function proPayload() {
  const t = D.top, v = m => m && m.v != null ? {value: m.v, unit: m.unit || null, source: m.src, date: m.date} : null;
  const yIso = isoAdd(D.today, -1), td = D.days[D.today] || {}, yd = D.days[yIso] || {};
  const B = D.body || [], last = [...B].reverse().find(x => isNum(x.weight)) || null;
  return {
    v4: D.v4 ? {rule_version: D.v4.rule_version, conventions: "each block carries date/source; null = البيانات غير متوفرة", readiness: D.v4.readiness, load: Object.assign({}, D.v4.load, {daily: D.v4.load.daily.slice(-28)}), fitness_progress: D.v4.progress, test_3200: D.v4.test3200, training_plan: D.v4.plan, body_analysis: D.v4.body, zones: {current: D.v4.zones.current, caps_now: D.v4.zones.caps_now, weekly: D.v4.zones.weekly}, radar: {now: D.v4.radar.now, prev: D.v4.radar.prev}, sync: D.v4.sync, peak_review: D.v4.peak_review, classification_rule: D.v4.rule, dedup_rule: D.v4.dedup_rule, files: ["summary.txt", "summary.html", "data.json", "latest_workout.json", "fitness_progress.json", "readiness.json", "test_3200.json", "training_plan.json"]} : null,
    schema_version: "4.0-real-data", generated_dubai: D.generated, timezone: "Asia/Dubai (UTC+4)", public_copy: !!D.public,
    athlete: {name: "Mohammed Almuhairi", location: "Dubai, UAE"},
    goal_3200m: {distance_m: D.test3200?.distance_m ?? 3200, target_time_min: D.test3200?.target_min ?? null, test_date: D.test3200?.date ?? null},
    last_sync: {garmin: D.sync.garmin_last?.at ?? null, whoop: D.sync.whoop_last?.at ?? null, withings: D.sync.withings ?? null},
    ecg_latest: null,
    today: {date: D.today, whoop: {recovery_pct: v(t.recovery), strain: v(t.strain), rhr_bpm: v(t.rhr_w), hrv_ms: v(t.hrv_w), sleep_h: v(t.sleep_h), sleep_need_h: v(t.need_h),
        sleep_efficiency_pct: v(t.sleep_eff), sleep_performance_pct: v(t.sleep_perf), sleep_stages_h: {deep: v(t.deep_h), rem: v(t.rem_h), light: v(t.light_h), awake: v(t.awake_h)},
        spo2_pct: v(t.spo2_w), resp_rpm: v(t.resp_w), skin_temp_c: v(t.skin), calories: v(t.kcal_w)},
      garmin: {readiness: v(t.readiness), body_battery_now: v(t.body_battery), body_battery_low: td.g_bb_low ?? null, body_battery_high: td.g_bb_high ?? null, rhr_bpm: v(t.rhr_g), hrv_ms: v(t.hrv_g),
        hrv_status: v(t.hrv_status), sleep_h: td.g_sleep_h ?? null, sleep_score: td.g_sleep_score ?? null, stress_avg: v(t.stress), spo2_pct: v(t.spo2_g), resp_rpm: v(t.resp_g), vo2_max: v(t.vo2),
        training_status: v(t.training_status), steps: v(t.steps_g), calories_total: v(t.kcal_g), calories_active: v(t.active_kcal), intensity_min: v(t.intensity), load_acute: v(t.load_acute), load_chronic: v(t.load_chronic)},
      fuel_tracker_local: {protein_g: fuel.protein, water_l: fuel.water}},
    yesterday: {date: yIso, day: yd},
    trend_14d: lastDays(14).map(d => ({date: d, whoop_recovery: D.days[d].w_recovery ?? null, garmin_bb_high: D.days[d].g_bb_high ?? null, garmin_hrv: D.days[d].g_hrv ?? null, whoop_hrv: D.days[d].w_hrv ?? null, garmin_rhr: D.days[d].g_rhr ?? null, whoop_rhr: D.days[d].w_rhr ?? null})),
    withings_latest: last, withings_trends: D.body_trends || null,
    weekly: D.weeks, monthly: D.monthly,
    workouts_log: D.acts.slice().reverse().map(a => ({date: a.date, time: a.time, type: a.type, env: a.env, gps: a.gps, dist_km: a.km, duration_s: a.dur_s, moving_s: a.mov_s,
      pace_min_km: a.pace ?? a.pace_nogps ?? null, avg_hr: a.avg_hr, max_hr: a.max_hr, time_over_155_s: a.over_cap_s ?? null, pct_over_155: overPct(a), cadence_spm: a.cad ?? null, stride_m: a.stride_m ?? null,
      cardiac_efficiency_m_per_beat: effOf(a) != null ? +effOf(a).toFixed(3) : null, aerobic_te: a.aero_te != null ? +a.aero_te.toFixed(1) : null, anaerobic_te: a.anaero_te != null ? +a.anaero_te.toFixed(1) : null,
      whoop_strain: a.whoop?.strain ?? null, colour: a.cls?.c ?? null, hr_cap_warning: !!a.cls?.cap_breach, pr: !!a.pr})),
    notes: {efficiency: "GPS distance (m) / (avg Garmin HR x moving minutes); GPS activities only", colour_rule: D.cls_rule, missing: "null = data not available"}};
}
function proMd() {
  const p = proPayload(), g = p.today.garmin, w = p.today.whoop, x = o => o ? `${o.value}${o.unit && o.unit !== "" ? o.unit : ""}${o.date && o.date.slice(0, 10) !== D.today ? ` (as of ${o.date.slice(0, 10)})` : ""}` : "n/a";
  const b = p.withings_latest;
  return [`# HEALTH & TRAINING FEED — ${p.athlete.name} (${D.today}, Dubai UTC+4, generated ${D.generated})`,
    `- Sync: Garmin ${p.last_sync.garmin ?? "n/a"} | WHOOP ${p.last_sync.whoop ?? "n/a"} | Withings ${p.last_sync.withings ?? "n/a"}`,
    `- Goal: 3,200 m in < ${p.goal_3200m.target_time_min ?? "n/a"}:00 min | test date: ${p.goal_3200m.test_date ?? "not set"}`, ``,
    `## TODAY`, `- WHOOP: Recovery ${x(w.recovery_pct)} | Strain ${x(w.strain)} | RHR ${x(w.rhr_bpm)} | HRV ${x(w.hrv_ms)} | Sleep ${x(w.sleep_h)} / need ${x(w.sleep_need_h)} | Eff ${x(w.sleep_efficiency_pct)} | SpO2 ${x(w.spo2_pct)} | Resp ${x(w.resp_rpm)} | Skin ${x(w.skin_temp_c)}`,
    `- Garmin: Readiness ${x(g.readiness)} | Body Battery ${x(g.body_battery_now)} (${g.body_battery_low ?? "?"}-${g.body_battery_high ?? "?"}) | RHR ${x(g.rhr_bpm)} | HRV ${x(g.hrv_ms)} | Sleep ${g.sleep_h ?? "n/a"}h (score ${g.sleep_score ?? "n/a"}) | Stress ${x(g.stress_avg)} | SpO2 ${x(g.spo2_pct)} | VO2max ${x(g.vo2_max)} | Steps ${x(g.steps)}`,
    `- Local tracker: protein ${fuel.protein} g | water ${(+fuel.water).toFixed(2)} L`, ``,
    `## WITHINGS (${b ? b.date : "n/a"})`, b ? `- Weight ${b.weight} kg | Muscle ${b.muscle} kg | Fat ${b.fat_pct}% (${b.fat_kg} kg) | Water ${b.water} kg | Bone ${b.bone} kg | Visceral ${b.visceral ?? "n/a"}` : "- n/a", ``,
    ...(p.v4 ? [`## READINESS (v4, doctor thresholds; not medical clearance)`, `- Level ${p.v4.readiness.level ?? "n/a"} | Recommendation: ${p.v4.readiness.recommendation} | Plan today: ${p.v4.readiness.plan_today ? p.v4.readiness.plan_today.title : "n/a"}`,
      ...p.v4.readiness.items.map(i => `- ${i.name}: ${i.value ?? "n/a"} ${i.unit || ""} (${i.date ?? "n/a"}${i.today ? ", today" : ", last available"}) → ${i.status ?? "not graded"}`),
      `- Load: acute ${p.v4.load.acute} | chronic ${p.v4.load.chronic} | ACWR ${p.v4.load.acwr ?? "n/a"} (EWMA 7/28; alert only >1.5)`, ``,
      `## 3200 m TEST ${p.v4.test_3200.cfg.date} (official ≤20:00; coach staged 32–34 min)`, `- Prediction: ${p.v4.test_3200.prediction ? hms(p.v4.test_3200.prediction.lo_s) + "–" + hms(p.v4.test_3200.prediction.hi_s) : p.v4.test_3200.insufficient}`,
      ...p.v4.test_3200.weak_points.map(w => `- Weak point ${w.area}: ${w.text}`), ``,
      `## CLASSIFICATION RULE ${p.v4.rule_version}`, ...p.v4.classification_rule.map(r => `- ${r.name}: ${r.text}`), ``] : []),
    `## WORKOUTS (newest first)`,
    ...p.workouts_log.slice(0, 30).map(a => `- ${a.date} ${a.time} | ${a.type}${a.gps ? " GPS" : " no-GPS"}${a.pr ? " [PR]" : ""} | ${a.dist_km ?? "n/a"} km in ${hms(a.duration_s)} | HR ${a.avg_hr ?? "?"}/${a.max_hr ?? "?"} | >155: ${a.time_over_155_s != null ? mmss(a.time_over_155_s) : "n/a"} (${a.pct_over_155 ?? "n/a"}%) | cadence ${a.cadence_spm != null ? Math.round(a.cadence_spm) : "n/a"} | eff ${a.cardiac_efficiency_m_per_beat ?? "n/a"} m/beat | TE ${a.aerobic_te ?? "?"}/${a.anaerobic_te ?? "?"} | colour ${a.colour ?? "none"}${a.hr_cap_warning ? " ⚠" : ""}`), ``, `Files: summary.txt summary.html data.json latest_workout.json fitness_progress.json readiness.json test_3200.json training_plan.json`, `راجعته أدوات مساعدة آلية؛ لم يراجعه طبيب مرخّص`].join("\n");
}
const proAi = mode => (mode || P.aiMode) === "json" ? JSON.stringify(proPayload(), null, 2) : proMd();
function proSyncAi() { const e = document.getElementById("ai-direct-json"); if (e) e.textContent = JSON.stringify(proPayload()).replace(/</g, "\\u003c"); }
function proToast(msg) { const t = $("#toast"); $("#toastText").textContent = msg; t.classList.remove("hidden"); t.classList.add("flex"); clearTimeout(window._tt); window._tt = setTimeout(() => { t.classList.add("hidden"); t.classList.remove("flex"); }, 2500); }
function proCopy(text, msg) {
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); proToast(msg); } catch (_) { proToast("حدد النص وانسخه يدوياً"); } document.body.removeChild(ta); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => proToast(msg)).catch(fb); else fb();
}
function proOpenAi() { $("#aiExportOutput").textContent = proAi(); const m = $("#aiModal"); m.classList.remove("hidden"); m.classList.add("flex"); }
function proCloseAi() { const m = $("#aiModal"); m.classList.add("hidden"); m.classList.remove("flex"); }

/* ---------- nav ---------- */
/* one page: the sticky top shortcuts jump to sections (no tabs); scroll-spy highlights the current one */
function proSwitch(id) {   // scroll to a section; opens its screen first (hash router in nav.js)
  const t = document.getElementById(id); if (!t) return;
  const sc = t.closest(".screen"); if (sc && window.FD && FD.current !== sc.dataset.screen) FD.show(sc.dataset.screen);
  t.scrollIntoView({behavior: "smooth", block: "start"});
}
function proWire() {
  if (P.wired) return; P.wired = true;
  $("#addProteinBtn").onclick = () => { fuel.protein = Math.min(400, fuel.protein + 25); fuelSave(); };
  $("#subProteinBtn").onclick = () => { fuel.protein = Math.max(0, fuel.protein - 15); fuelSave(); };
  $("#addWaterBtn").onclick = () => { fuel.water = Math.min(8, +(fuel.water + 0.25).toFixed(2)); fuelSave(); };
  $("#subWaterBtn").onclick = () => { fuel.water = Math.max(0, +(fuel.water - 0.25).toFixed(2)); fuelSave(); };
  $("#resetTrackerBtn").onclick = () => { fuel = {protein: 0, water: 0}; fuelSave(); proToast("تم تصفير عدّاد اليوم"); };
  $("#gpsRouteList").addEventListener("click", e => { const b = e.target.closest(".route-btn"); if (b) proDrawRoute(b.dataset.route); });
  document.querySelectorAll(".mapstyle-btn").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".mapstyle-btn").forEach(x => { x.classList.remove("tab-active"); x.classList.add("text-slate-300"); }); b.classList.add("tab-active"); b.classList.remove("text-slate-300");
    if (!P.map) return; Object.values(P.tiles).forEach(l => P.map.removeLayer(l)); P.tiles[b.dataset.mapstyle].addTo(P.map); }));
  $("#recenterMapBtn").onclick = () => { if (P.map && P.bounds) P.map.fitBounds(P.bounds); };
  $("#monthBtns").addEventListener("click", e => { const b = e.target.closest(".month-btn"); if (b) { P.month = b.dataset.month; proCalendar(); } });
  $("#calendarGrid").addEventListener("click", e => { const b = e.target.closest(".cal-day"); if (b && !b.disabled) { P.sel = b.dataset.date; proCalendar(); if (window.innerWidth < 1024) $("#dayInspector").scrollIntoView({behavior: "smooth", block: "start"}); } });
  $("#woFilters").addEventListener("click", e => { const b = e.target.closest(".filter-btn"); if (b) { P.filter = b.dataset.filter; proWorkouts(); } });
  $("#workoutsTableBody").addEventListener("click", e => { const tr = e.target.closest("tr[data-d]"); if (!tr) return; if (tr.dataset.id && window.v4Analyze) window.v4Analyze(tr.dataset.id); else proOpenDay(tr.dataset.d, true); });
  $("#quickCopyAiBtn").onclick = () => proCopy(proMd(), "تم نسخ ملخص بياناتك الحقيقية");
  $("#openAiModalBtn").onclick = proOpenAi; $("#closeAiModalBtn").onclick = proCloseAi;
  $("#aiModal").addEventListener("click", e => { if (e.target.id === "aiModal") proCloseAi(); });
  const mode = m => { P.aiMode = m; $("#aiModeJsonBtn").classList.toggle("tab-active", m === "json"); $("#aiModeMdBtn").classList.toggle("tab-active", m === "md"); $("#aiExportOutput").textContent = proAi(); };
  $("#aiModeJsonBtn").onclick = () => mode("json"); $("#aiModeMdBtn").onclick = () => mode("md");
  $("#copyAiDataBtn").onclick = () => proCopy(proAi(), "تم نسخ حزمة البيانات");
  $("#downloadAiJsonBtn").onclick = () => { const u = URL.createObjectURL(new Blob([proAi("json")], {type: "application/json"})); const a = document.createElement("a"); a.href = u; a.download = `mohammed_fitness_${D.today}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(u); proToast("تم تحميل ملف JSON"); };
  if ((location.hash || "").slice(1) === "ai-export") proOpenAi();
}

function proRender() { proRenderCore(); }

window.loadNabd=()=>load().catch(e => { document.body.insertAdjacentHTML("afterbegin", `<div class="hold">تعذّر تحميل البيانات: ${esc(e.message)}</div>`); });
