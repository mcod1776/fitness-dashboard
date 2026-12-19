/* Phase 1 router — 5 screens + fixed bottom bar.
   Hash routes: #today · #workouts · #progress · #test3200 · #body  (deep links, back/forward and «last tab remembered» all work).
   Old section anchors (#sec-load, #tab-maps …) and "#screen/section" still resolve: the router opens the owning screen, then scrolls to it.
   Only the ACTIVE screen is rendered: app.js registers per-screen renderers with FD.register(); they run once, the first time the screen is shown
   (the v4 sections additionally lazy-render through IntersectionObserver, which only fires for visible screens). */
(function () {
"use strict";
const SCREENS = ["today", "workouts", "progress", "test3200", "body", "labs"];
const NAMES = {labs: "فحوصاتي", today: "اليوم", workouts: "تمارين", progress: "تطور", test3200: "اختبار 3200", body: "الجسم والغذاء"};
const SHORT = {"sec-ready": "الجاهزية", "sec-fresh": "حداثة البيانات", "sec-plan": "الخطة", "tab-today": "المؤشرات", "tab-sources": "المصادر",
  "tab-workouts": "التحليل", "tab-maps": "الخرائط", "tab-cal": "التقويم", "sec-load": "الحمل", "sec-zones": "مناطق النبض",
  "sec-progress": "التطور", "sec-radar": "الرادار", "tab-more": "Garmin والنوم", "tab-plan": "الإنجازات", "sec-methods": "المنهجية",
  "sec-test": "اختبار 3200", "tab-body": "الجسم", "sec-manual": "إدخالاتي"};
const KEY = "fd_last_screen";
const BASE_TITLE = document.title.replace(/ — .*$/, "");
const FD = window.FD = {screens: SCREENS, renderers: {}, rendered: {}, ready: false, current: null, scroll: {}};

const store = {
  get() { try { return localStorage.getItem(KEY); } catch (_) { return null; } },
  set(v) { try { localStorage.setItem(KEY, v); } catch (_) {} },
};
const screenEl = id => document.getElementById("screen-" + id);

FD.register = function (screen, fns) {
  FD.renderers[screen] = (FD.renderers[screen] || []).concat(fns);
  if (FD.ready && FD.current === screen && !FD.rendered[screen]) run(screen);
};
FD.setReady = function () { FD.ready = true; if (FD.current) run(FD.current); };

function run(screen) {
  if (!FD.ready || FD.rendered[screen]) return;
  FD.rendered[screen] = true;
  (FD.renderers[screen] || []).forEach(fn => { try { fn(); } catch (e) { console.error("render " + screen + "/" + (fn.name || "fn") + ":", e); } });
  try { window.proIcons && proIcons(screenEl(screen)); } catch (_) {}
  document.dispatchEvent(new CustomEvent("fd:screen", {detail: {screen: screen}}));
}

function parseHash() {
  let h = "";
  try { h = decodeURIComponent((location.hash || "").slice(1)); } catch (_) { h = (location.hash || "").slice(1); }
  if (!h) return null;
  if (SCREENS.includes(h)) return {screen: h};
  const aliases = {metrics:'today',archive:'today',genomeLab:'labs',bodyOverview:'body',goalOverview:'test3200',ledger:'workouts',trend6:'progress',hub:'today'};
  if (Object.hasOwn(aliases,h)) return {screen:aliases[h],sub:h};
  if (h.includes("/")) { const p = h.split("/"); if (SCREENS.includes(p[0])) return {screen: p[0], sub: p[1]}; }
  if (h === "ai-export") return {screen: store.get() && SCREENS.includes(store.get()) ? store.get() : "today", keep: true};
  const el = document.getElementById(h);                      // legacy anchors: #sec-load, #tab-maps, #sec-ready ...
  const sc = el && el.closest(".screen");
  if (sc) return {screen: sc.dataset.screen, sub: h};
  return null;
}

function show(screen, sub, restore) {
  if (!SCREENS.includes(screen)) screen = "today";
  const prev = FD.current;
  if (prev) FD.scroll[prev] = window.scrollY;
  SCREENS.forEach(s => { const e = screenEl(s); if (e) e.hidden = s !== screen; });
  document.querySelectorAll("#bottomNav .bn-item").forEach(a => {
    const on = a.dataset.screen === screen;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  FD.current = screen;
  store.set(screen);
  document.title = BASE_TITLE + " — " + NAMES[screen];
  run(screen);
  try { if (window.P && P.map) setTimeout(() => P.map.invalidateSize(), 60); } catch (_) {}
  if (sub && document.getElementById(sub) && !document.getElementById(sub).matches("section,#hub")) {
    setTimeout(() => { const t = document.getElementById(sub); if (t) t.scrollIntoView({behavior: "auto", block: "start"}); }, 80);
  } else if (restore && FD.scroll[screen] != null && prev !== screen) {
    window.scrollTo(0, FD.scroll[screen]);
  } else if (prev !== screen) {
    window.scrollTo(0, 0);
  }
}
FD.show = function (screen, sub) { if (FD.current !== screen) { history.pushState(null, "", "#" + screen); } show(screen, sub, false); };

function route(fromPop) {
  const r = parseHash();
  if (!r) {
    const last = "today";
    const s = last && SCREENS.includes(last) ? last : "today";
    history.replaceState(null, "", "#metrics");                  // last tab remembered
    return show(s, null, fromPop);
  }
  show(r.screen, r.sub, fromPop);
  if (!r.keep && !r.sub && location.hash !== "#" + r.screen) history.replaceState(null, "", "#" + r.screen);
}

function chips() {
  SCREENS.forEach(s => {
    const el = screenEl(s); if (!el) return;
    const all = Array.prototype.filter.call(el.children, c => c.tagName === "SECTION" && c.id);
    const secs = all.filter(c => c.id !== "sec-summary");     // the summary card stays the very first element of its screen
    if (secs.length < 2 && s!=="test3200") return;
    const nav = document.createElement("nav");
    nav.className = "chips navscroll"; nav.setAttribute("aria-label", "أقسام الشاشة");
    nav.innerHTML = secs.map(c => '<button type="button" class="chip" data-goto="' + c.id + '">' + (SHORT[c.id] || c.id) + '</button>').join("");
    const sm = document.getElementById("sec-summary"); if (sm && sm.parentNode === el) el.insertBefore(nav, sm.nextSibling); else el.insertBefore(nav, el.firstChild);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-goto]"); if (!b) return;
    const t = document.getElementById(b.dataset.goto); if (t) t.scrollIntoView({behavior: "smooth", block: "start"});
  });
}

document.addEventListener("click", e => {
  const a = e.target.closest("#bottomNav .bn-item"); if (!a) return;
  if (a.dataset.screen === FD.current) { e.preventDefault(); window.scrollTo({top: 0, behavior: "smooth"}); }
});
window.addEventListener("hashchange", () => route(true));
window.addEventListener("pageshow", e => { if (e.persisted) route(true); });
try { history.scrollRestoration = "manual"; } catch (_) {}
chips();
route(false);
})();
