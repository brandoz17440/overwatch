/* Overwatch Fitness Force Element Program on the 2-2-2-4 roster.
   Look and roster strip from the TRG Program app; set discs, weight sheet, rest timer and finish summary from Askesis.
   Everything lives in this browser (localStorage key "overwatch-v1"). */
(function () {
"use strict";
const OW = window.OW;
const SESS = {}; OW.sessions.forEach(s => { SESS[s.id] = s; });
const ORDER = OW.sessions.map(s => s.id);
const BASE = {}; OW.plan.forEach(p => { BASE[p[0]] = p[1]; });
const TESTS = new Set(OW.tests), LONG = new Set(OW.long);
const LAND = ["1.1", "6.1", "12.2"], RUNSWIM = ["1.2", "6.2", "12.3"];
const SHIFT = ["DAY", "DAY", "ARVO", "ARVO", "NIGHT", "NIGHT", "OFF", "OFF", "OFF", "OFF"];
const FAM = { str: ["S", "Strength", "--k-str"], run: ["R", "Run", "--k-run"], swim: ["W", "Swim", "--k-swim"], cond: ["C", "Conditioning", "--k-cond"], test: ["T", "Fitness test", "--k-test"] };
const RM_TABLE = [[1, 100], [2, 95], [3, 90], [5, 85], [8, 80], [10, 75], [12, 70], [15, 65]];
const DEFPLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
// implement per 1RM group: bb = barbell (plate maths), db = per dumbbell, cable = stack or machine, free = not named in the PDF
const IMPL = {
  "Barbell Back Squat": "bb", "Bench Press": "bb", "Close Grip Bench Press": "bb", "Deadlift": "bb", "Standing Barbell Shoulder Press": "bb",
  "Dumbbell Bench Press": "db", "Dumbbell Incline Bench Press": "db", "Seated Dumbbell Shoulder Press": "db", "Seated Dumbbell Curl": "db",
  "Lateral Pull Down": "cable", "Seated Row": "cable", "Tricep Push Down": "cable", "Low Cable Cross Overs": "cable", "Cable Torso Twists": "cable",
  "Cable leg extension (ankle strap)": "cable", "Standing cable leg curl (ankle strap)": "cable", "Explosive cable chop, high to low": "cable", "Leg Press": "cable"
};
const SWAPK = { "Cable leg extension (ankle strap)": "Seated Leg Extension", "Standing cable leg curl (ankle strap)": "Hamstring Curls / Seated Leg Curl",
  "Prone back extension on the floor, no hyperextension": "Back Extension (Body Weight)", "Explosive cable chop, high to low": "Ball Slams (10kg Ball)" };

/* ---------------- helpers ---------------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function h(tag, attrs) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "html") e.innerHTML = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null || c === false) continue;
    if (Array.isArray(c)) c.forEach(x => { if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x))); });
    else e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const pad = n => String(n).padStart(2, "0");
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
function dnum(iso) { const [y, m, d] = iso.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }
function fromNum(n) { const d = new Date(n * 864e5); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function todayISO() { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
const addD = (iso, n) => fromNum(dnum(iso) + n);
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dow(iso) { return new Date(dnum(iso) * 864e5).getUTCDay(); }
function fmt(iso) { const [, m, d] = iso.split("-").map(Number); return DOW[dow(iso)] + " " + d + " " + MON[m - 1]; }
function fmtS(iso) { const [, m, d] = iso.split("-").map(Number); return d + " " + MON[m - 1]; }
const num = v => { if (v == null || v === "") return null; const x = Number(String(v).replace(",", ".")); return isFinite(x) ? x : null; };
const clone = o => JSON.parse(JSON.stringify(o));
function parseTime(s) {
  s = String(s || "").trim(); if (!s) return null;
  const p = s.split(":").map(Number); if (p.some(x => !isFinite(x))) return null;
  if (p.length === 1) return p[0] * 60;
  if (p.length === 2) return p[0] * 60 + p[1];
  return p[0] * 3600 + p[1] * 60 + p[2];
}
function fmtSec(sec) { if (sec == null) return ""; sec = Math.round(sec); const hh = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (hh ? hh + ":" + pad(m) : m) + ":" + pad(s); }
const kgTxt = x => (Math.round(x * 100) / 100).toString();

/* ---------------- state ---------------- */
const LSK = "overwatch-v1";
const DEF = { d1: "", start: "", age: "", hrmax: "", oneRM: {}, rmSrc: {}, names: {}, moves: {}, bar: 20, plates: DEFPLATES.slice(), barStep: 2.5, dbStep: 2.5, cableStep: 2.5, rest: 120, restOn: true, theme: "auto" };
let S = clone(DEF), LOGS = {};
try {
  const x = JSON.parse(localStorage.getItem(LSK) || "null");
  if (x && x.S) { S = Object.assign(clone(DEF), x.S); LOGS = x.LOGS || {}; }
} catch (e) { /* fresh start */ }
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LSK, JSON.stringify({ v: 1, S, LOGS })); } catch (e) { toast("This browser is out of space. Export a backup."); } }, 200); }
const ui = { tab: "day", date: null, cyc: null, prog: null, flash: "" };

/* ---------------- roster and plan ---------------- */
const ready = () => isISO(S.d1) && isISO(S.start);
function rdOf(iso) { return ((dnum(iso) - dnum(S.d1)) % 10 + 10) % 10 + 1; }
const shiftOf = iso => SHIFT[rdOf(iso) - 1];
function posOf(sid) { return S.moves[sid] != null ? S.moves[sid] : BASE[sid]; }
function planMap() { const m = {}; ORDER.forEach(sid => { m[posOf(sid)] = sid; }); return m; }
function offOf(iso) { return dnum(iso) - dnum(S.start); }
function sidOn(iso) { if (!ready()) return null; return planMap()[offOf(iso)] || null; }
function dateOf(sid) { return addD(S.start, posOf(sid)); }
function lastOff() { return Math.max.apply(null, ORDER.map(posOf)); }
function cycleStart(k) { return addD(S.start, -7 + 10 * (k - 1)); } // program cycle 1 holds the start (its D8)
function cycleOf(iso) { return Math.floor((dnum(iso) - dnum(cycleStart(1))) / 10) + 1; }
function nCycles() { return cycleOf(addD(S.start, lastOff())); }
function whenText(iso) {
  const d = rdOf(iso), fs = dow(iso) === 5 || dow(iso) === 6;
  return ["Day shift 0700-1500. Train after shift.", "Day shift 0700-1500. Train after shift.",
    "Arvo shift from " + (fs ? "1500 (Fri/Sat)" : "1400") + ". Train in the morning.", "Arvo shift from " + (fs ? "1500 (Fri/Sat)" : "1400") + ". Train in the morning.",
    "Night shift 2100-0700. Rest day.", "Night shift 2100-0700. Rest day.", "Day off after nights. Any time.", "Day off. Any time.", "Day off. Any time.",
    "Last day off before day shift. Rest day."][d - 1];
}
const restName = d => d === 5 ? "Night shift 1" : d === 6 ? "Night shift 2" : d === 10 ? "Last day off" : "Spare day";
const isDone = sid => !!(LOGS[sid] && LOGS[sid].done);
function famOf(s) { return FAM[s.fam] || FAM.cond; }

/* ---------------- program text ---------------- */
const itTxt = it => it.t || it.p;
const blkTxt = b => b.t || b.h;
const stripHR = s => s.replace(/\s*\(\d+%\s*Max HR\)/gi, "").replace(/\s*\(Body Weight\)/gi, "").trim();
function nameOf(it) { if (it.sw && S.names[it.name]) return S.names[it.name]; return it.name; }
function mainItems(s) { return s.b.filter(b => !/^(Warm Up|Cool Down)$/i.test(b.h)).reduce((a, b) => a.concat(b.items), []); }
function titleOf(s) {
  if (LAND.indexOf(s.id) >= 0) return "Fitness tests: land";
  if (RUNSWIM.indexOf(s.id) >= 0) return "Fitness tests: run and swim";
  const m = mainItems(s);
  if (s.label === "1RM") return "1RM test";
  if (s.fam === "str") { const b = s.b.find(x => /^Strength/i.test(x.h)); return stripHR(blkTxt(b)).replace(/\s*1\s*RM\)/i, " 1RM)").replace(/\(\s*/, "(").replace(/\s+/g, " "); }
  const parts = m.map(i => i.k === "lift" ? nameOf(i) : stripHR(itTxt(i)));
  return parts.slice(0, 2).join(", ") + (parts.length > 2 ? " +" + (parts.length - 2) : "");
}
function planLine(s) { return mainItems(s).map(i => i.k === "lift" ? nameOf(i) : stripHR(itTxt(i))).filter((x, i, a) => a.indexOf(x) === i).join(" · "); }
const pcOf = (it, b) => it.pc || b.pc || null;
const pcTxt = pc => pc ? (pc[0] === pc[1] ? pc[0] : pc[0] + "-" + pc[1]) + "% 1RM" : "";
const isRMTest = (it, b) => it.k === "lift" && it.r.length === 1 && it.r[0] === 1 && (pcOf(it, b) || [])[1] === 100;
function specOf(it, b) {
  const r = it.r, same = r.every(x => x === r[0]);
  let t = same ? r.length + " x " + (it.note || r[0]) : r.join(", ");
  if (isRMTest(it, b)) t = "1 rep, heavy single";
  if (it.each) t += " each leg";
  const bits = [t];
  if (it.kg) bits.push(it.kg + " kg");
  else if (it.bw) bits.push("body weight");
  else if (pcOf(it, b)) bits.push(pcTxt(pcOf(it, b)));
  return bits.join(" · ");
}

/* ---------------- heart rate ---------------- */
function hrmax() { const m = num(S.hrmax); if (m) return m; const a = num(S.age); return a ? Math.round(206.9 - 0.67 * a) : null; }
function bpmTxt(p) { const m = hrmax(); if (!m || !p || p < 50) return ""; return Math.round(m * p / 100) + " bpm"; }

/* ---------------- weights ---------------- */
function pctFor(r) {
  if (r <= 1) return 100;
  if (r > 15) return 100 / (1 + r / 30);
  for (let i = 1; i < RM_TABLE.length; i++) { const a = RM_TABLE[i - 1], b = RM_TABLE[i]; if (r <= b[0]) return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); }
  return 65;
}
const e1rm = (kg, r) => Math.round(kg / (pctFor(r) / 100) * 10) / 10;
const implOf = x => IMPL[x] || "free";
function stepOf(x) { const i = implOf(x); return num(i === "bb" ? S.barStep : i === "cable" ? S.cableStep : S.dbStep) || 2.5; }
const roundTo = (v, st) => Math.round(v / st) * st;
const unitOf = x => implOf(x) === "db" ? "kg each" : "kg";
function lastLift(x, notSid) {
  let best = null;
  Object.keys(LOGS).forEach(sid => {
    if (sid === notSid) return; const L = LOGS[sid]; if (!L || !L.it) return;
    eachItem(SESS[sid], (it, b, key) => {
      if (it.x !== x) return; const e = L.it[key]; if (!e || !num(e.kg) || !(e.s || []).some(v => v > 0)) return;
      const t = (L.t1 || L.t0 || 0); if (!best || t > best.t) best = { kg: num(e.kg), pc: e.pc, t };
    });
  });
  return best;
}
function suggestKg(it, b, sid) {
  if (it.kg) return it.kg;
  if (it.bw || !it.x) return null;
  const pc = pcOf(it, b), rm = num(S.oneRM[it.x]);
  if (isRMTest(it, b)) return rm || null;
  const mid = pc ? (pc[0] + pc[1]) / 2 : null;
  if (rm && mid) return roundTo(rm * mid / 100, stepOf(it.x));
  const last = lastLift(it.x, sid);
  if (last && mid && last.pc) return roundTo(last.kg * mid / last.pc, stepOf(it.x));
  return last ? last.kg : null;
}
function platesText(kg) {
  const bar = num(S.bar) != null ? num(S.bar) : 20;
  let side = (kg - bar) / 2; if (side < -1e-9) return "Less than the bar (" + bar + " kg).";
  const have = (S.plates && S.plates.length ? S.plates : DEFPLATES).map(Number).filter(x => x > 0).sort((a, b) => b - a);
  const out = []; have.forEach(p => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  const left = Math.round(side * 200) / 100;
  if (!out.length) return left ? "Just the bar, " + left + " kg short with your plates." : "Just the bar (" + bar + " kg).";
  return "Each side: " + out.join(" + ") + (left ? ". " + left + " kg short with your plates." : ".") + " Bar " + bar + " kg.";
}

/* ---------------- logs ---------------- */
function eachItem(s, fn) { s.b.forEach((b, bi) => b.items.forEach((it, ii) => fn(it, b, bi + "." + ii))); }
function logOf(sid, make) {
  if (!LOGS[sid] && make) LOGS[sid] = { date: todayISO(), t0: null, t1: null, done: false, it: {}, note: "" };
  return LOGS[sid] || null;
}
function entry(sid, key, it, b) {
  const L = logOf(sid, true);
  if (!L.it[key]) {
    const e = {};
    if (it.k === "lift") { const pc = pcOf(it, b); e.kg = suggestKg(it, b, sid); e.pc = pc ? (pc[0] + pc[1]) / 2 : null; e.s = it.r.map(() => null); }
    else if (it.k === "max" || it.k === "hold") e.s = Array(it.n).fill(null);
    else if (it.k === "iv") e.s = Array(it.n).fill(null);
    else if (it.k === "emom") e.s = Array(30).fill(null);
    L.it[key] = e;
  }
  return L.it[key];
}
function touch(sid) { const L = logOf(sid, true); if (!L.t0) { L.t0 = Date.now(); L.date = ui.date || todayISO(); } save(); }
function itemDone(it, e) {
  if (!e) return false;
  if (it.k === "lift" || it.k === "max" || it.k === "hold" || it.k === "iv") return (e.s || []).every(v => v != null);
  if (it.k === "emom") return (e.s || []).filter(Boolean).length >= 30;
  if (it.k === "tt") return parseTime(e.time) != null;
  if (it.k === "beep") return !!e.lvl;
  return !!e.ok;
}

/* ---------------- rest, hold and EMOM timer (ported from TRG / Askesis) ---------------- */
let TMR = null, tmrI = 0, audio = null;
function wakeAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) { /* no audio */ } }
function beep(times) {
  try {
    wakeAudio();
    for (let k = 0; k < (times || 3); k++) { const t = k * 0.25, o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(0.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.2); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.22); }
  } catch (e) { /* no audio */ }
  if (navigator.vibrate) navigator.vibrate([250, 120, 250]);
}
function startTimer(sec, what, mode) {
  sec = Math.round(sec); if (!(sec > 0)) return;
  wakeAudio();
  TMR = { end: Date.now() + sec * 1000, start: Date.now(), total: sec, what: what || "", mode: mode || "rest", lastMin: 0 };
  tickTimer(); clearInterval(tmrI); tmrI = setInterval(tickTimer, 250);
}
function stopTimer() { TMR = null; clearInterval(tmrI); const b = $("#timer"); if (b) b.classList.add("hidden"); document.body.classList.remove("timing"); }
function tickTimer() {
  const b = $("#timer"); if (!b || !TMR) return;
  const left = Math.max(0, Math.ceil((TMR.end - Date.now()) / 1000)), tabs = $("nav.tabs");
  if (tabs) b.style.bottom = tabs.offsetHeight + "px";
  b.classList.remove("hidden"); document.body.classList.add("timing");
  let big, small;
  if (TMR.mode === "emom") {
    const el = Math.floor((Date.now() - TMR.start) / 1000), minute = Math.min(30, Math.floor(el / 60) + 1), inMin = 60 - (el % 60);
    if (left && minute > TMR.lastMin) { if (TMR.lastMin) beep(1); TMR.lastMin = minute; }
    big = left ? "Min " + minute + " · " + fmtSec(inMin) : "EMOM done"; small = left ? TMR.what + " · " + fmtSec(left) + " left" : "30 minutes";
  } else {
    const lab = TMR.mode === "hold" ? "Hold " : TMR.mode === "test" ? "" : "Rest ";
    big = left ? lab + Math.floor(left / 60) + ":" + pad(left % 60) : (TMR.mode === "rest" ? "Rest done" : "Time");
    small = left ? TMR.what : (TMR.mode === "rest" ? "Next set" : TMR.what);
  }
  $(".tt", b).textContent = big; $(".tw2", b).textContent = small;
  $(".tbar i", b).style.width = (100 * (1 - left / TMR.total)) + "%";
  b.classList.toggle("done", !left);
  if (!left && !TMR.rang) { TMR.rang = true; beep(3); setTimeout(() => { if (TMR && TMR.rang) stopTimer(); }, 6000); }
}
function restAfter(what) { if (S.restOn && num(S.rest) > 0) startTimer(num(S.rest), what ? "Next: " + what : "", "rest"); }

/* ---------------- sheets and toast ---------------- */
function closeSheet() { const w = $(".sheetw"); if (w) w.remove(); }
function sheet(title, body, actions) {
  closeSheet();
  const w = h("div", { class: "sheetw", onclick: e => { if (e.target === w) closeSheet(); } },
    h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title }, h("h2", { text: title }), body, actions ? h("div", { class: "sact" }, actions) : null));
  document.body.append(w);
  const f = $("input", w); if (f) setTimeout(() => { try { f.focus(); f.select && f.select(); } catch (e) { /* */ } }, 60);
  return w;
}
let toastT = 0;
function toast(msg) { let t = $(".toast"); if (!t) { t = h("div", { class: "toast", role: "status" }); document.body.append(t); } t.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600); }
function stepper(val, step, onchange) {
  const i = h("input", { class: "in", inputmode: "decimal", value: val == null ? "" : kgTxt(val) });
  const set = v => { i.value = kgTxt(Math.max(0, v)); onchange && onchange(num(i.value)); };
  i.addEventListener("input", () => onchange && onchange(num(i.value)));
  return { el: h("div", { class: "stepper" }, h("button", { type: "button", "aria-label": "Less", onclick: () => set((num(i.value) || 0) - step) }, "−"), i, h("button", { type: "button", "aria-label": "More", onclick: () => set((num(i.value) || 0) + step) }, "+")), input: i };
}

/* ---------------- disc with tap and hold ---------------- */
function disc(cls, big, small, onTap, onHold, label) {
  const b = h("button", { type: "button", class: "disc " + cls, "aria-label": label || "" }, h("span", { class: "dn", text: big }), small ? h("span", { class: "ds", text: small }) : null);
  let tm = 0, held = false, sx = 0, sy = 0;
  b.addEventListener("pointerdown", e => { held = false; sx = e.clientX; sy = e.clientY; clearTimeout(tm); if (onHold) tm = setTimeout(() => { held = true; onHold(); }, 480); });
  b.addEventListener("pointermove", e => { if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) clearTimeout(tm); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => b.addEventListener(ev, () => clearTimeout(tm)));
  b.addEventListener("contextmenu", e => e.preventDefault());
  b.addEventListener("click", e => { e.preventDefault(); if (held) { held = false; return; } onTap(); b.classList.add("pop"); });
  return b;
}

/* ---------------- rendering ---------------- */
const view = () => $("#view");
function render(keepScroll) {
  const y = window.scrollY;
  applyTheme();
  $$("nav.tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === ui.tab ? "page" : "false"));
  const v = view(); v.textContent = "";
  if (!ready() && ui.tab !== "setup") v.append(viewWelcome());
  else if (ui.tab === "day") v.append(viewDay());
  else if (ui.tab === "plan") v.append(viewPlan());
  else if (ui.tab === "progress") v.append(viewProgress());
  else v.append(viewSetup());
  renderStrip(); renderHead();
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}
function renderHead() {
  const el = $("#hstat"); if (!el) return;
  if (!ready()) { el.textContent = "Set up to start"; return; }
  const done = ORDER.filter(isDone).length;
  el.textContent = done + " / " + ORDER.length + " sessions";
}
function renderStrip() {
  const st = $("#strip"); st.textContent = "";
  if (!ready() || (ui.tab !== "day" && ui.tab !== "plan")) { st.classList.add("hidden"); return; }
  st.classList.remove("hidden");
  const sel = ui.date || todayISO(), k = cycleOf(sel), c0 = cycleStart(k), t = todayISO();
  const cells = h("div", { class: "cells" });
  for (let i = 0; i < 10; i++) {
    const iso = addD(c0, i), d = rdOf(iso), sid = sidOn(iso), s = sid && SESS[sid], f = s && famOf(s);
    const mk = s ? h("span", { class: "mk" + (isDone(sid) ? " on" : ""), style: "--kc:var(" + f[2] + ")", text: f[0] }) : h("span", { class: "mk r", text: "·" });
    cells.append(h("button", { type: "button", class: "sc " + SHIFT[d - 1] + (iso === t ? " now" : "") + (iso === sel ? " sel" : ""), "aria-label": fmt(iso) + ", D" + d + (s ? ", session " + sid : ", rest"), onclick: () => { ui.date = iso; ui.tab = "day"; render(); } },
      h("span", { class: "dt", text: iso.slice(8).replace(/^0/, "") }), h("span", { class: "c", text: "D" + d }), mk));
  }
  const inProg = k >= 1 && k <= nCycles();
  st.append(h("div", { class: "in2" }, h("div", { class: "sh" }, h("b", { text: inProg ? "Cycle " + k + " of " + nCycles() : "Roster" }), h("span", { text: fmtS(c0) + " - " + fmtS(addD(c0, 9)) })), cells));
}
function applyTheme() { const r = document.documentElement; if (S.theme === "light" || S.theme === "dark") r.dataset.theme = S.theme; else delete r.dataset.theme; }

function viewWelcome() {
  return h("div", { class: "stack", style: "padding-top:16px" },
    h("h1", { text: "Overwatch on your roster" }),
    h("p", { class: "muted", text: "The Overwatch Fitness Force Element program, laid over the 2-2-2-4: two day shifts, two arvos, two nights and four days off. Nights and the last day off are rest days. Sessions follow the printed order, with fitness tests and long sessions on days off." }),
    h("div", { class: "card" }, h("p", { style: "margin:0 0 10px", text: "Set your roster and start date first." }), h("button", { class: "btn pri", onclick: () => { ui.tab = "setup"; render(); } }, "Go to Setup")));
}

/* ----- Day ----- */
function viewDay() {
  const iso = ui.date || todayISO(); ui.date = iso;
  const d = rdOf(iso), sid = sidOn(iso), k = cycleOf(iso), wrap = h("div", { class: "stack" });
  const head = h("div", { class: "dayhead" },
    h("div", { class: "cyc" }, h("span", { class: "chip " + SHIFT[d - 1], text: "D" + d + " " + SHIFT[d - 1] }), k >= 1 && k <= nCycles() ? h("span", { text: "Cycle " + k }) : null, sid ? h("span", { text: "Week " + SESS[sid].wk + " · Session " + sid }) : null, iso === todayISO() ? h("span", { class: "tag", text: "Today" }) : null),
    h("h1", { text: sid ? titleOf(SESS[sid]) : fmt(iso) }),
    sid ? h("div", { class: "meta", text: planLine(SESS[sid]) }) : null,
    h("div", { class: "when" }, h("span", { text: (sid ? fmt(iso) + ". " : "") + whenText(iso) })));
  wrap.append(head);
  if (!sid) wrap.append(restCard(iso, d));
  else wrap.append(sessionView(sid, iso));
  wrap.append(h("div", { class: "navrow" },
    h("button", { class: "btn sm", onclick: () => { ui.date = addD(iso, -1); render(); } }, "‹ " + fmtS(addD(iso, -1))),
    iso !== todayISO() ? h("button", { class: "btn sm", onclick: () => { ui.date = todayISO(); render(); } }, "Today") : h("span"),
    h("button", { class: "btn sm", onclick: () => { ui.date = addD(iso, 1); render(); } }, fmtS(addD(iso, 1)) + " ›")));
  return wrap;
}
function restCard(iso, d) {
  const off = offOf(iso), out = h("div", { class: "stack" });
  let msg;
  if (off < 0) { const n = -off; msg = h("div", { class: "banner rest" }, h("b", { text: "Program starts " + fmt(S.start) }), n + " day" + (n === 1 ? "" : "s") + " to go. Session 1.1 runs on D8, your second day off after nights."); }
  else if (off > lastOff()) msg = h("div", { class: "banner rest" }, h("b", { text: "Program complete" }), "The last session was " + fmt(addD(S.start, lastOff())) + ".");
  else if (d === 5 || d === 6 || d === 10) msg = h("div", { class: "banner rest" }, h("b", { text: "Rest: " + restName(d) }), d === 10 ? "Rest before the day shifts start." : "Night shift tonight. No training.");
  else msg = h("div", { class: "banner rest" }, h("b", { text: "Spare day" }), nextSession(iso) === "6.1" && dateOf("6.1") === addD(iso, 1) ? "Rest after nights, so the Week 6 retest on D8 and D9 runs fresh." : "No session lands here.");
  out.append(msg);
  if (off >= 0 && off <= lastOff()) out.append(h("div", { class: "row" }, h("button", { class: "btn sm", onclick: () => moveSheet(null, iso) }, "Move a session here")));
  const nx = nextSession(iso);
  if (nx) out.append(h("div", { class: "card" }, h("h3", { text: "Next session" }), h("p", { style: "margin:6px 0 0" }, h("button", { class: "lnk", onclick: () => { ui.date = dateOf(nx); render(); } }, fmt(dateOf(nx)) + ": " + nx + " " + titleOf(SESS[nx])))));
  return out;
}
function nextSession(iso) { let best = null; ORDER.forEach(sid => { const dt = dateOf(sid); if (dt > iso && !isDone(sid) && (!best || dt < dateOf(best))) best = sid; }); return best; }
// clusters of sessions the roster plan runs out of printed order (from the planned days, not your own moves)
const isSwim = sid => SESS[sid].b.some(b => b.items.some(it => it.m === "swim"));
const CLUSTERS = (function () {
  const run = ORDER.slice().sort((a, b) => BASE[a] - BASE[b]), par = {};
  const find = x => (par[x] === x ? x : (par[x] = find(par[x])));
  ORDER.forEach(x => { par[x] = x; });
  ORDER.forEach((x, i) => ORDER.forEach((y, j) => { if (i < j && BASE[x] > BASE[y]) par[find(x)] = find(y); }));
  const g = {}; ORDER.forEach(x => { const r = find(x); (g[r] = g[r] || []).push(x); });
  const out = {};
  Object.values(g).filter(m => m.length > 1).forEach(m => {
    const runO = run.filter(x => m.indexOf(x) >= 0);
    const why = m.some(x => TESTS.has(x)) ? "so the fitness tests run as a pair on D8 and D9" : m.some(x => LONG.has(x)) ? "so the long session lands on a day off" : m.some(isSwim) ? "so the swim stays off a day-shift day" : "";
    const c = { printed: m, run: runO, why };
    m.forEach(x => { out[x] = c; });
  });
  return out;
})();
const clusterTxt = c => "Printed " + c.printed.join(", ") + "; runs " + c.run.join(", ") + (c.why ? ", " + c.why : "") + ".";
function placeNote(sid) {
  const bits = [];
  if (TESTS.has(sid)) bits.push("Fitness test: D8 or D9, paired with its partner test.");
  else if (LONG.has(sid)) bits.push("Long session (45 min or more of main work): on a day off.");
  else if (isSwim(sid)) bits.push("Swim session: kept off day-shift days.");
  if (CLUSTERS[sid]) bits.push(clusterTxt(CLUSTERS[sid]));
  if (S.moves[sid] != null) bits.push("You moved it here.");
  return bits.join(" ");
}
function sessionView(sid, iso) {
  const s = SESS[sid], L = logOf(sid, false), out = h("div", { class: "stack" });
  const pn = placeNote(sid);
  if (TESTS.has(sid)) out.append(h("div", { class: "banner test" }, h("b", { text: "Test day. " }), "Results land in Progress beside Weeks 1, 6 and 12."));
  if (s.label === "1RM") out.append(h("div", { class: "banner info" }, "1RM day: work up to one heavy single per lift. Finishing the session saves each logged single as that lift's 1RM, and later % sessions use it."));
  if (s.ed) s.ed.forEach(t => out.append(h("div", { class: "banner blue" }, h("b", { text: "Edited from PDF. " }), t)));
  if (pn) out.append(h("p", { class: "meta", style: "margin:0", text: pn }));
  s.b.forEach((b, bi) => {
    const blk = h("section", { class: "blk" }, h("h2", null, h("span", { text: blkTxt(b) }), b.t ? h("small", { text: b.h ? "PDF: " + b.h.slice(0, 40) : "PDF: under the cool-down" }) : null));
    if (b.ed) blk.append(h("p", { class: "small", style: "margin:-4px 0 0;color:var(--blue)", text: "Edited from PDF. " + b.ed }));
    b.items.forEach((it, ii) => blk.append(itemCard(sid, s, b, it, bi + "." + ii)));
    out.append(blk);
  });
  out.append(finishBar(sid, iso));
  out.append(h("div", { class: "row" }, h("button", { class: "btn sm", onclick: () => moveSheet(sid, iso) }, "Move or swap")));
  return out;
}
function rerender() { render(true); }

function itemCard(sid, s, b, it, key) {
  const L = logOf(sid, false), e = L && L.it[key];
  const card = h("div", { class: "ex" + (itemDone(it, e) ? " done" : "") });
  if (it.k === "lift") liftCard(card, sid, b, it, key, e);
  else if (it.k === "max") maxCard(card, sid, it, key, e);
  else if (it.k === "hold") holdCard(card, sid, it, key, e);
  else if (it.k === "iv") ivCard(card, sid, b, it, key, e);
  else if (it.k === "tt") ttCard(card, sid, b, it, key, e);
  else if (it.k === "beep") beepCard(card, sid, it, key, e);
  else if (it.k === "emom") emomCard(card, sid, it, key, e);
  else effortCard(card, sid, b, it, key, e);
  return card;
}
function nameBlock(it, b, specTxt) {
  const nm = h("div", { class: "nm" }, h("b", { text: it.k === "lift" ? nameOf(it) : stripHR(itTxt(it)) }), specTxt ? h("span", { class: "spec", text: specTxt }) : null);
  if (it.sw) nm.append(h("span", { class: "sb", text: "Kit swap for " + it.swf + ". PDF: " + it.p }));
  else if (it.ed) nm.append(h("span", { class: "ed", text: it.ed + (it.t ? " PDF: " + it.p : "") }));
  return nm;
}
function hrLine(it) { const t = bpmTxt(it.hr); return it.hr ? it.hr + "% Max HR" + (t ? " · " + t : "") : ""; }

function liftCard(card, sid, b, it, key, e) {
  const sets = (e && e.s) || it.r.map(() => null), kg = e ? e.kg : suggestKg(it, b, sid);
  const rmTest = isRMTest(it, b), loaded = !it.bw && !it.kg;
  const top = h("div", { class: "exh" }, nameBlock(it, b, specOf(it, b)));
  if (loaded) top.append(h("button", { type: "button", class: "wbtn", "aria-label": "Weight for " + nameOf(it), onclick: () => weightSheet(sid, b, it, key) },
    kg != null ? h("b", { text: kgTxt(kg) }) : h("b", { class: "q", text: "Set kg" }), h("span", { text: kg != null ? unitOf(it.x) : (rmTest ? "1RM test" : "no 1RM yet") })));
  card.append(top);
  const ds = h("div", { class: "discs" });
  it.r.forEach((tgt, k) => {
    const v = sets[k], cls = v == null ? "" : v >= tgt ? "ok" : "miss";
    ds.append(disc(cls, v == null ? String(tgt) : String(v), it.r.length > 1 ? "set " + (k + 1) : (rmTest ? "single" : ""), () => {
      const en = entry(sid, key, it, b); touch(sid);
      const cur = en.s[k];
      if (cur == null) { en.s[k] = tgt; const nx = en.s.indexOf(null) >= 0 ? nameOf(it) : nextName(sid, key); restAfter(nx); }
      else if (cur > 1) en.s[k] = cur - 1; else en.s[k] = null;
      save(); rerender();
    }, () => repsSheet(sid, b, it, key, k), "Set " + (k + 1) + " of " + nameOf(it) + ", " + tgt + " reps"));
  });
  card.append(ds);
  const foot = h("div", { class: "exf" });
  const rm = num(S.oneRM[it.x]);
  if (loaded && it.x) {
    if (rm && !rmTest) foot.append(h("span", { text: "1RM " + kgTxt(rm) + " " + unitOf(it.x) }));
    if (rmTest) foot.append(h("span", { text: rm ? "Current 1RM " + kgTxt(rm) + " " + unitOf(it.x) + (S.rmSrc[it.x] ? " (" + srcTxt(S.rmSrc[it.x]) + ")" : "") : "No 1RM yet: work up to a heavy single." }));
    const best = e && num(e.kg) ? bestSet(e) : null;
    if (best && !rmTest) {
      const est = e1rm(num(e.kg), best);
      foot.append(h("span", { text: "e1RM " + kgTxt(est) }));
      if (!rm || est > rm + 0.01) foot.append(h("button", { class: "mini-btn b", onclick: () => { setRM(it.x, est, sid, "est"); rerender(); } }, "Use as 1RM"));
    }
    if (implOf(it.x) === "bb" && kg) foot.append(h("span", { class: "plates", text: platesText(kg) }));
  }
  card.append(foot);
}
function bestSet(e) { const r = (e.s || []).filter(v => v > 0); return r.length ? Math.max.apply(null, r) : null; }
function nextName(sid, key) {
  const s = SESS[sid]; let found = false, nx = "";
  eachItem(s, (it, b, k) => { if (nx) return; if (found && (it.k === "lift" || it.k === "max" || it.k === "hold")) nx = it.k === "lift" ? nameOf(it) : stripHR(itTxt(it)); if (k === key) found = true; });
  return nx;
}
function srcTxt(src) { return src.how === "test" ? "tested " + fmtS(src.date) : src.how === "est" ? "estimated " + fmtS(src.date) : "entered"; }
function setRM(x, kg, sid, how) { S.oneRM[x] = kg; S.rmSrc[x] = { date: (LOGS[sid] && LOGS[sid].date) || todayISO(), sid: sid, how: how }; save(); }

function weightSheet(sid, b, it, key) {
  const en = entry(sid, key, it, b), st = stepOf(it.x);
  const pl = h("p", { class: "plates" });
  const paint = v => { pl.textContent = implOf(it.x) === "bb" && v ? platesText(v) : ""; };
  const sp = stepper(en.kg, st, v => paint(v)); paint(en.kg);
  const pc = pcOf(it, b), rm = num(S.oneRM[it.x]);
  const info = h("p", { class: "small", style: "margin:0" }, pc && rm ? pcTxt(pc) + " of " + kgTxt(rm) + " = " + kgTxt(roundTo(rm * pc[0] / 100, st)) + (pc[0] !== pc[1] ? " to " + kgTxt(roundTo(rm * pc[1] / 100, st)) : "") + " " + unitOf(it.x) + "." : (rm ? "1RM " + kgTxt(rm) + "." : "No 1RM for this lift yet. Pick a weight; the app estimates a 1RM from your sets."));
  sheet(nameOf(it), h("div", { class: "stack" }, info, sp.el, pl, h("p", { class: "small", style: "margin:0", text: "Steps of " + st + " kg. Change step sizes in Setup." })), [
    h("button", { class: "btn", onclick: closeSheet }, "Cancel"),
    h("button", { class: "btn pri", onclick: () => { en.kg = num(sp.input.value); touch(sid); save(); closeSheet(); rerender(); } }, "Save")]);
}
function repsSheet(sid, b, it, key, k) {
  const en = entry(sid, key, it, b), sp = stepper(en.s[k] == null ? it.r[k] : en.s[k], 1);
  sheet(nameOf(it) + ", set " + (k + 1), h("div", { class: "stack" }, h("p", { class: "small", style: "margin:0", text: "Target " + it.r[k] + " reps. Enter what you did." }), sp.el), [
    h("button", { class: "btn", onclick: () => { en.s[k] = null; save(); closeSheet(); rerender(); } }, "Clear"),
    h("button", { class: "btn pri", onclick: () => { const v = num(sp.input.value); en.s[k] = v == null ? null : Math.max(0, Math.round(v)); touch(sid); save(); closeSheet(); rerender(); } }, "Save")]);
}
function numSheet(title, hint, val, onSave, onClear) {
  const i = h("input", { class: "in", inputmode: "numeric", value: val == null ? "" : String(val), style: "font-size:26px;text-align:center;font-family:var(--display);font-weight:700" });
  sheet(title, h("div", { class: "stack" }, hint ? h("p", { class: "small", style: "margin:0", text: hint }) : null, i), [
    h("button", { class: "btn", onclick: () => { onClear(); closeSheet(); rerender(); } }, "Clear"),
    h("button", { class: "btn pri", onclick: () => { onSave(i.value); closeSheet(); rerender(); } }, "Save")]);
}
function timeSheet(title, hint, val, onSave, onClear) {
  const i = h("input", { class: "in", inputmode: "decimal", placeholder: "mm:ss", value: val || "", style: "font-size:26px;text-align:center;font-family:var(--display);font-weight:700" });
  sheet(title, h("div", { class: "stack" }, h("p", { class: "small", style: "margin:0", text: hint || "Time as mm:ss, for example 10:45." }), i), [
    h("button", { class: "btn", onclick: () => { onClear(); closeSheet(); rerender(); } }, "Clear"),
    h("button", { class: "btn pri", onclick: () => { const v = i.value.trim(); if (v && parseTime(v) == null) { toast("Use mm:ss, for example 10:45."); return; } onSave(v); closeSheet(); rerender(); } }, "Save")]);
}
function maxCard(card, sid, it, key, e) {
  const sets = (e && e.s) || Array(it.n).fill(null);
  card.append(h("div", { class: "exh" }, nameBlock(it, null, (it.n > 1 ? it.n + " sets, max reps" : "Max reps") + (it.kg ? " · " + it.kg + " kg" : "") + (it.lim ? " · " + fmtSec(it.lim) + " limit" : ""))));
  const ds = h("div", { class: "discs" });
  sets.forEach((v, k) => {
    const open = () => numSheet(it.name + (it.n > 1 ? ", set " + (k + 1) : ""), "Reps done.", v, val => { const en = entry(sid, key, it, null); touch(sid); const n = num(val); en.s[k] = n == null ? null : Math.round(n); save(); if (n != null) restAfter(nextName(sid, key)); }, () => { const en = entry(sid, key, it, null); en.s[k] = null; save(); });
    ds.append(disc(v == null ? "txt" : "ok", v == null ? "Max" : String(v), it.n > 1 ? "set " + (k + 1) : "reps", open, open, it.name + " set " + (k + 1)));
  });
  card.append(ds);
  const f = h("div", { class: "exf" });
  if (it.lim) f.append(h("button", { class: "mini-btn b", onclick: () => startTimer(it.lim, it.name, "test") }, "Start " + fmtSec(it.lim) + " timer"));
  const prev = prevTest(sid, key); if (prev) f.append(h("span", { text: prev }));
  card.append(f);
}
function holdCard(card, sid, it, key, e) {
  const sets = (e && e.s) || Array(it.n).fill(null);
  card.append(h("div", { class: "exh" }, nameBlock(it, null, it.n + " x " + (it.sec >= 60 ? it.sec / 60 + " min" : it.sec + " sec") + " · body weight")));
  const ds = h("div", { class: "discs" });
  sets.forEach((v, k) => ds.append(disc(v ? "ok" : "", it.sec >= 60 ? it.sec / 60 + "m" : it.sec + "s", "set " + (k + 1), () => {
    const en = entry(sid, key, it, null); touch(sid); en.s[k] = en.s[k] ? null : 1; save(); if (en.s[k]) restAfter(en.s.indexOf(null) >= 0 ? "Hold" : nextName(sid, key)); rerender();
  }, null, "Hold set " + (k + 1))));
  card.append(ds);
  card.append(h("div", { class: "exf" }, h("button", { class: "mini-btn b", onclick: () => startTimer(it.sec, stripHR(itTxt(it)), "hold") }, "Time a " + (it.sec >= 60 ? it.sec / 60 + " min" : it.sec + " sec") + " hold")));
}
function paceTxt(it, sec, dist) {
  if (!sec || !dist) return "";
  if (it.m === "swim") return fmtSec(sec / (dist / 100)) + " /100m";
  if (it.m === "row") return fmtSec(sec / (dist / 500)) + " /500m";
  if (it.m === "bike" || it.m === "cross" || it.m === "stretch") return "";
  return fmtSec(sec / (dist / 1000)) + " /km";
}
function ivCard(card, sid, b, it, key, e) {
  const sets = (e && e.s) || Array(it.n).fill(null);
  card.append(h("div", { class: "exh" }, nameBlock(it, b, it.n + " x " + it.d + "m" + (hrLine(it) ? " · " + hrLine(it) : ""))));
  const ds = h("div", { class: "discs" });
  sets.forEach((v, k) => {
    const edit = () => timeSheet(stripHR(itTxt(it)) + ", rep " + (k + 1), "Rep time as mm:ss (optional).", v || "", val => { const en = entry(sid, key, it, b); touch(sid); en.s[k] = val || ""; save(); }, () => { const en = entry(sid, key, it, b); en.s[k] = null; save(); });
    ds.append(disc(v == null ? "" : "ok", String(k + 1), v ? v : (v === "" ? "done" : it.d + "m"), () => {
      const en = entry(sid, key, it, b); touch(sid); en.s[k] = en.s[k] == null ? "" : null; save(); rerender();
    }, edit, "Rep " + (k + 1)));
  });
  card.append(ds);
  const times = sets.map(parseTime).filter(x => x != null);
  if (times.length) card.append(h("div", { class: "exf" }, h("span", { text: "Best " + fmtSec(Math.min.apply(null, times)) + (paceTxt(it, Math.min.apply(null, times), it.d) ? " (" + paceTxt(it, Math.min.apply(null, times), it.d) + ")" : "") + " · hold a disc to add a time" })));
  else card.append(h("div", { class: "exf" }, h("span", { text: "Tap a disc when the rep is done. Hold it to add a time." })));
}
function effortCard(card, sid, b, it, key, e) {
  const ok = e && e.ok, big = it.k === "cd" && ((it.d || 0) >= 2000 || (it.min || 0) >= 15 || it.m === "stretch");
  const sub = [it.d ? (it.d >= 1000 ? it.d / 1000 + " km" : it.d + " m") : "", it.min ? it.min + " min" : "", hrLine(it)].filter(Boolean).join(" · ");
  const edit = () => timeSheet(stripHR(itTxt(it)), "Time as mm:ss (optional)" + (it.d ? ". The app works out your pace." : "."), (e && e.time) || "", val => { const en = entry(sid, key, it, b); touch(sid); en.time = val; en.ok = true; save(); }, () => { const en = entry(sid, key, it, b); en.time = ""; en.ok = false; save(); });
  const d = disc((ok ? "ok" : "") + " big", ok ? "✓ Done" : "Done", "", () => { const en = entry(sid, key, it, b); touch(sid); en.ok = !en.ok; save(); rerender(); }, edit, stripHR(itTxt(it)));
  const tx = h("div", { class: "tx" }, h("b", { text: stripHR(itTxt(it)) }), sub ? h("span", { text: sub }) : null);
  if (it.ed) tx.append(h("span", { class: "ed", text: it.ed }));
  card.append(h("div", { class: "cdo" }, d, tx));
  const sec = e && parseTime(e.time);
  if (sec) card.append(h("div", { class: "exf" }, h("span", { text: "Time " + fmtSec(sec) + (paceTxt(it, sec, it.d) ? " · " + paceTxt(it, sec, it.d) : "") }), h("button", { class: "mini-btn", onclick: edit }, "Edit")));
  else if (big) card.append(h("div", { class: "exf" }, h("button", { class: "mini-btn b", onclick: edit }, "Add time")));
  card.classList.add("cd");
}
function prevTest(sid, key) {
  const grp = LAND.indexOf(sid) >= 0 ? LAND : RUNSWIM.indexOf(sid) >= 0 ? RUNSWIM : null; if (!grp) return "";
  const i = grp.indexOf(sid); if (i <= 0) return "";
  for (let j = i - 1; j >= 0; j--) {
    const L = LOGS[grp[j]], e = L && L.it[key]; if (!e) continue;
    if (e.time) return "Week " + SESS[grp[j]].wk + ": " + e.time;
    if (e.lvl) return "Week " + SESS[grp[j]].wk + ": level " + e.lvl + (e.sh ? "." + e.sh : "");
    if (e.s && e.s[0] != null) return "Week " + SESS[grp[j]].wk + ": " + e.s[0] + " reps";
  }
  return "";
}
function ttCard(card, sid, b, it, key, e) {
  const sec = e && parseTime(e.time);
  const edit = () => timeSheet(stripHR(itTxt(it)), "Your test time as mm:ss.", (e && e.time) || "", val => { const en = entry(sid, key, it, b); touch(sid); en.time = val; save(); }, () => { const en = entry(sid, key, it, b); en.time = ""; save(); });
  card.append(h("div", { class: "cdo" }, disc((sec ? "ok" : "") + " big", sec ? fmtSec(sec) : "Time", "", edit, edit, "Test time"),
    h("div", { class: "tx" }, h("b", { text: stripHR(itTxt(it)) }), h("span", { text: [it.d >= 1000 ? it.d / 1000 + " km" : it.d + " m", "test", hrLine(it)].filter(Boolean).join(" · ") }))));
  const f = h("div", { class: "exf" });
  if (sec) f.append(h("span", { text: paceTxt(it, sec, it.d) }));
  const p = prevTest(sid, key); if (p) f.append(h("span", { text: p }));
  card.append(f);
}
function beepCard(card, sid, it, key, e) {
  const lv = e && e.lvl;
  const edit = () => {
    const a = h("input", { class: "in", inputmode: "numeric", value: (e && e.lvl) || "", placeholder: "Level" }), bb = h("input", { class: "in", inputmode: "numeric", value: (e && e.sh) || "", placeholder: "Shuttle" });
    sheet("Beep test", h("div", { class: "stack" }, h("p", { class: "small", style: "margin:0", text: "Last level and shuttle completed, for example level 11 shuttle 1." }), h("div", { class: "g2" }, h("label", { class: "f" }, "Level", a), h("label", { class: "f" }, "Shuttle", bb))), [
      h("button", { class: "btn", onclick: () => { const en = entry(sid, key, it, null); en.lvl = ""; en.sh = ""; save(); closeSheet(); rerender(); } }, "Clear"),
      h("button", { class: "btn pri", onclick: () => { const en = entry(sid, key, it, null); touch(sid); en.lvl = a.value.trim(); en.sh = bb.value.trim(); save(); closeSheet(); rerender(); } }, "Save")]);
  };
  card.append(h("div", { class: "cdo" }, disc((lv ? "ok" : "") + " big", lv ? lv + (e.sh ? "." + e.sh : "") : "Level", "", edit, edit, "Beep test result"), h("div", { class: "tx" }, h("b", { text: "Beep test" }), h("span", { text: "Log the level and shuttle you reach." }))));
  const p = prevTest(sid, key); if (p) card.append(h("div", { class: "exf" }, h("span", { text: p })));
}
function emomCard(card, sid, it, key, e) {
  const sets = (e && e.s) || Array(30).fill(null), n = sets.filter(Boolean).length;
  card.append(h("div", { class: "exh" }, h("div", { class: "nm" }, h("b", { text: "30 min EMOM" }), h("span", { class: "spec", text: it.reps.map(r => r[0]).join(" · ") + " every minute" }))));
  const tk = h("div", { class: "ticks" });
  sets.forEach((v, k) => tk.append(h("button", { type: "button", class: v ? "on" : "", "aria-label": "Minute " + (k + 1), "aria-pressed": v ? "true" : "false", onclick: () => { const en = entry(sid, key, it, null); touch(sid); en.s[k] = en.s[k] ? null : 1; save(); rerender(); } }, String(k + 1))));
  card.append(tk);
  card.append(h("div", { class: "exf" }, h("span", { text: n + " / 30 minutes" }), h("button", { class: "mini-btn b", onclick: () => startTimer(1800, it.reps.map(r => r[0]).join(", "), "emom") }, "Start EMOM clock")));
}

/* ----- finish ----- */
function finishBar(sid, iso) {
  const L = logOf(sid, false), out = h("div", { class: "finbar" });
  const note = h("textarea", { class: "in", placeholder: "Notes (optional)", oninput: ev => { const l = logOf(sid, true); l.note = ev.target.value; save(); } });
  note.value = (L && L.note) || "";
  if (L && L.done) {
    out.append(summaryCard(sid));
    out.append(h("label", { class: "f" }, "Notes", note));
    out.append(h("div", { class: "row" }, h("button", { class: "btn sm", onclick: () => { L.done = false; save(); rerender(); } }, "Reopen session")));
    return out;
  }
  out.append(h("label", { class: "f" }, "Notes", note));
  out.append(h("button", { class: "btn pri", onclick: () => finish(sid, iso) }, "Finish session"));
  return out;
}
function finish(sid, iso) {
  const L = logOf(sid, true), s = SESS[sid];
  if (!L.t0) L.t0 = Date.now();
  L.t1 = Date.now(); L.done = true; L.date = L.date || iso;
  const res = { pr: [], rm: [] };
  eachItem(s, (it, b, key) => {
    const e = L.it[key]; if (it.k !== "lift" || !it.x || !e || !num(e.kg)) return;
    const best = bestSet(e); if (!best) return;
    if (isRMTest(it, b)) { const prev = num(S.oneRM[it.x]); setRM(it.x, num(e.kg), sid, "test"); res.rm.push(nameOf(it) + ": " + kgTxt(num(e.kg)) + " " + unitOf(it.x) + (prev ? " (was " + kgTxt(prev) + ")" : "")); return; }
    const est = e1rm(num(e.kg), best), before = bestE1rmBefore(it.x, sid);
    if (before != null && est > before + 0.01) res.pr.push(nameOf(it) + ": e1RM " + kgTxt(est) + " (best was " + kgTxt(before) + ")");
    if (!num(S.oneRM[it.x])) { setRM(it.x, est, sid, "est"); res.rm.push(nameOf(it) + ": estimated 1RM " + kgTxt(est) + " " + unitOf(it.x)); }
  });
  L.res = res; stopTimer(); save(); rerender();
}
function bestE1rmBefore(x, sid) {
  let b = null;
  Object.keys(LOGS).forEach(k => { if (k === sid) return; const L = LOGS[k]; if (!L || !L.it) return; eachItem(SESS[k], (it, bl, key) => { if (it.x !== x || isRMTest(it, bl)) return; const e = L.it[key]; if (!e || !num(e.kg)) return; const r = bestSet(e); if (!r) return; const v = e1rm(num(e.kg), r); if (b == null || v > b) b = v; }); });
  return b;
}
function summaryCard(sid) {
  const L = LOGS[sid], s = SESS[sid]; let sets = 0, reps = 0, vol = 0;
  eachItem(s, (it, b, key) => { const e = L.it[key]; if (!e) return; if (it.k === "lift" || it.k === "max") (e.s || []).forEach(v => { if (v > 0) { sets++; reps += v; const kg = num(e.kg) || it.kg || 0; vol += kg * v * (implOf(it.x) === "db" ? 2 : 1); } }); });
  const mins = L.t0 && L.t1 ? Math.round((L.t1 - L.t0) / 60000) : null;
  const ul = h("ul");
  ul.append(h("li", { text: "Done " + fmt(L.date) + (mins != null ? " · " + mins + " min" : "") }));
  if (sets) ul.append(h("li", { text: sets + " sets · " + reps + " reps" + (vol ? " · " + Math.round(vol) + " kg lifted" : "") }));
  (L.res && L.res.rm || []).forEach(t => ul.append(h("li", { class: "pr", text: "1RM " + t })));
  (L.res && L.res.pr || []).forEach(t => ul.append(h("li", { class: "pr", text: "Best " + t })));
  return h("div", { class: "summ" }, h("h2", { text: "Session " + sid + " done" }), ul);
}

/* ----- move or swap ----- */
function moveSheet(sid, iso) {
  const t0 = offOf(iso), list = h("div", { class: "dlist" }), map = planMap();
  for (let t = Math.max(0, t0 - 10); t <= Math.min(lastOff() + 10, t0 + 10); t++) {
    if (t === t0) continue;
    const d = addD(S.start, t), rd = rdOf(d), other = map[t] || null;
    if (!sid && !other) continue;
    list.append(h("button", { class: "drow" + (other ? "" : " rest"), onclick: () => { doMove(sid, t0, other, t); closeSheet(); render(true); } },
      h("span", { class: "dn" }, "D" + rd, h("small", { text: fmtS(d) })),
      h("span", null, h("div", { class: "tt", text: other ? other + " " + titleOf(SESS[other]) : (rd === 5 || rd === 6 || rd === 10 ? "Rest: " + restName(rd) : "Spare day") }), h("div", { class: "pl", text: SHIFT[rd - 1] + (other && isDone(other) ? " · done" : "") })), h("span")));
  }
  sheet(sid ? "Move " + sid + " to" : "Bring a session to " + fmtS(iso), h("div", { class: "stack" }, h("p", { class: "small", style: "margin:0", text: sid ? "Pick a day within ten days. A day with a session swaps with this one." : "Pick the session to bring here. Its old day becomes spare." }), list), [h("button", { class: "btn", onclick: closeSheet }, "Cancel")]);
}
function doMove(sidA, tA, sidB, tB) {
  const setPos = (sid, t) => { if (t === BASE[sid]) delete S.moves[sid]; else S.moves[sid] = t; };
  if (sidA) setPos(sidA, tB);
  if (sidB) setPos(sidB, tA);
  ui.date = addD(S.start, sidA ? tB : tA);
  save(); toast("Moved.");
}

/* ----- Plan ----- */
function viewPlan() {
  const out = h("div", { class: "stack", style: "padding-top:14px" }), nC = nCycles(), t = todayISO(), kNow = cycleOf(t);
  const done = ORDER.filter(isDone).length;
  out.append(h("div", null, h("h1", { text: "Plan" }), h("p", { class: "meta", style: "margin:4px 0 0", text: fmt(S.start) + " to " + fmt(addD(S.start, lastOff())) + " · " + (lastOff() + 1) + " days · " + done + " of " + ORDER.length + " sessions done" })));
  out.append(h("div", { class: "legend" }, Object.keys(FAM).map(k => h("span", null, h("span", { class: "mk", style: "--kc:var(" + FAM[k][2] + ")", text: FAM[k][0] }), FAM[k][1])), h("span", null, h("span", { class: "chip DAY", text: "DAY" })), h("span", null, h("span", { class: "chip ARVO", text: "ARVO" })), h("span", null, h("span", { class: "chip NIGHT", text: "NIGHT" })), h("span", null, h("span", { class: "chip OFF", text: "OFF" }))));
  for (let k = 1; k <= nC; k++) {
    const c0 = cycleStart(k), days = [], mini = h("div", { class: "mini" });
    let nS = 0, nD = 0;
    for (let i = 0; i < 10; i++) {
      const iso = addD(c0, i), sid = sidOn(iso); days.push([iso, sid]);
      if (sid) { nS++; if (isDone(sid)) nD++; }
      const f = sid && famOf(SESS[sid]);
      mini.append(sid ? h("span", { class: "mk" + (isDone(sid) ? " on" : ""), style: "--kc:var(" + f[2] + ")", text: f[0] }) : h("span", { class: "mk r", text: "·" }));
    }
    const open = ui.cyc === k;
    const wk = Array.from(new Set(days.filter(x => x[1]).map(x => SESS[x[1]].wk)));
    out.append(h("button", { class: "cyrow" + (k === kNow ? " now" : ""), "aria-expanded": open ? "true" : "false", onclick: () => { ui.cyc = open ? null : k; render(true); } },
      h("span", { class: "id", text: "C" + k }), h("span", null, h("div", { class: "t", text: fmtS(c0) + " - " + fmtS(addD(c0, 9)) }), h("div", { class: "d", text: "Weeks " + wk.join(", ") + " · " + nS + " sessions" })),
      h("span", null, h("div", { class: "bar" }, h("i", { style: "width:" + (nS ? 100 * nD / nS : 0) + "%" })), h("div", { class: "cnt", text: nD + "/" + nS })), mini));
    if (open) {
      const dl = h("div", { class: "dlist card", style: "padding:4px 12px" });
      days.forEach(([iso, sid]) => {
        const rd = rdOf(iso), f = sid && famOf(SESS[sid]);
        dl.append(h("button", { class: "drow" + (sid ? "" : " rest") + (iso === t ? " today" : ""), style: f ? "--kc:var(" + f[2] + ")" : "", onclick: () => { ui.date = iso; ui.tab = "day"; render(); } },
          h("span", { class: "dn" }, "D" + rd, h("small", { text: DOW[dow(iso)] + " " + iso.slice(8).replace(/^0/, "") })),
          h("span", null, h("div", { class: "tt", text: sid ? sid + " " + titleOf(SESS[sid]) : (offOf(iso) < 0 ? "Before start" : rd === 5 || rd === 6 || rd === 10 ? "Rest: " + restName(rd) : offOf(iso) > lastOff() ? "After the program" : "Spare day") }), h("div", { class: "pl", text: SHIFT[rd - 1] + (sid ? " · " + planLine(SESS[sid]) : "") })),
          sid ? h("span", { class: "ck" + (isDone(sid) ? " on" : "") }) : h("span")));
      });
      out.append(dl);
    }
  }
  return out;
}

/* ----- Progress ----- */
function testVal(sid, kind) {
  const L = LOGS[sid]; if (!L) return null; let v = null;
  eachItem(SESS[sid], (it, b, key) => {
    const e = L.it[key]; if (!e) return;
    if (kind === "push" && it.k === "max" && /^Push/.test(it.name)) v = e.s && e.s[0];
    if (kind === "sit" && it.k === "max" && /^Sit/.test(it.name)) v = e.s && e.s[0];
    if (kind === "chin" && it.k === "max" && /^Chin/.test(it.name)) v = e.s && e.s[0];
    if (kind === "beep" && it.k === "beep" && e.lvl) v = num(e.lvl) + (num(e.sh) || 0) / 100;
    if (kind === "run" && it.k === "tt" && it.m === "run") v = parseTime(e.time);
    if (kind === "swim" && it.k === "tt" && it.m === "swim") v = parseTime(e.time);
  });
  return v == null ? null : v;
}
const TESTROWS = [["push", "Push-ups (2 min)", LAND, false], ["sit", "Sit-ups", LAND, false], ["chin", "Chin-ups", LAND, false], ["beep", "Beep test", LAND, false], ["run", "2.4km run", RUNSWIM, true], ["swim", "200m swim", RUNSWIM, true]];
function showTest(kind, v) { if (v == null) return "-"; if (kind === "run" || kind === "swim") return fmtSec(v); if (kind === "beep") { const l = Math.floor(v), s = Math.round((v - l) * 100); return l + (s ? "." + s : ""); } return String(v); }
function viewProgress() {
  const out = h("div", { class: "stack", style: "padding-top:14px" });
  out.append(h("h1", { text: "Progress" }));
  const done = ORDER.filter(isDone).length, t = todayISO(), dayN = offOf(t) + 1, nx = nextSession(addD(t, -1));
  out.append(h("div", { class: "tiles" },
    h("div", { class: "tile" }, h("div", { class: "l", text: "Sessions done" }), h("div", { class: "v", text: done + " / " + ORDER.length }), h("div", { class: "s", text: Math.round(100 * done / ORDER.length) + "%" })),
    h("div", { class: "tile" }, h("div", { class: "l", text: "Program day" }), h("div", { class: "v", text: dayN < 1 ? "-" : Math.min(dayN, lastOff() + 1) + " / " + (lastOff() + 1) }), h("div", { class: "s", text: dayN < 1 ? "Starts " + fmtS(S.start) : "Ends " + fmtS(addD(S.start, lastOff())) })),
    h("div", { class: "tile", style: "grid-column:1/-1" }, h("div", { class: "l", text: "Next session" }), h("div", { class: "v", style: "font-size:18px", text: nx ? nx + " " + titleOf(SESS[nx]) : "None left" }), h("div", { class: "s", text: nx ? fmt(dateOf(nx)) : "" }))));
  // fitness tests
  const tb = h("table", { class: "tt" }, h("tr", null, h("th", { text: "Test" }), h("th", { class: "n", text: "Wk 1" }), h("th", { class: "n", text: "Wk 6" }), h("th", { class: "n", text: "Wk 12" }), h("th", { class: "n", text: "Change" })));
  TESTROWS.forEach(([kind, lab, grp, lowGood]) => {
    const vals = grp.map(sid => testVal(sid, kind)), have = vals.filter(v => v != null);
    let ch = "";
    if (have.length >= 2) {
      const d = have[have.length - 1] - have[0], good = lowGood ? d < 0 : d > 0;
      const txt = kind === "beep" ? (d > 0 ? "Up" : d < 0 ? "Down" : "Same") : (d > 0 ? "+" : d < 0 ? "−" : "") + showTest(kind, Math.abs(d));
      ch = h("span", { class: d === 0 ? "" : good ? "up" : "dn2", text: txt });
    }
    tb.append(h("tr", null, h("td", { text: lab }), vals.map(v => h("td", { class: "n", text: showTest(kind, v) })), h("td", { class: "n" }, ch)));
  });
  out.append(h("div", { class: "card" }, h("h2", { text: "Fitness tests" }), h("div", { style: "overflow-x:auto;margin-top:8px" }, tb)));
  // lift chart
  const lifts = liftHistory(), names = Object.keys(lifts).filter(k => lifts[k].length);
  const chartCard = h("div", { class: "card" }, h("h2", { text: "Estimated 1RM" }));
  if (!names.length) chartCard.append(h("div", { class: "empty", style: "margin-top:8px", text: "Log a few loaded sets and each lift's estimated 1RM shows here." }));
  else {
    if (!ui.prog || names.indexOf(ui.prog) < 0) ui.prog = names[0];
    chartCard.append(h("div", { class: "seg", style: "margin:8px 0" }, names.map(n => h("button", { "aria-pressed": n === ui.prog ? "true" : "false", onclick: () => { ui.prog = n; render(true); } }, n))));
    chartCard.append(lineChart(lifts[ui.prog], ui.prog));
  }
  out.append(chartCard);
  // 1RMs
  const rms = h("div", { class: "prs" });
  Object.keys(S.oneRM).filter(k => num(S.oneRM[k])).sort().forEach(k => rms.append(h("div", { class: "p" }, h("b", { text: k }), h("b", { class: "prv", text: kgTxt(num(S.oneRM[k])) + " " + unitOf(k) }), S.rmSrc[k] ? h("span", { class: "small", text: srcTxt(S.rmSrc[k]) + (S.rmSrc[k].sid ? ", session " + S.rmSrc[k].sid : "") }) : null)));
  out.append(h("div", { class: "card" }, h("h2", { text: "1RMs" }), rms.children.length ? rms : h("div", { class: "empty", style: "margin-top:8px", text: "Sessions 1.3 and 1.4 set your first tested 1RMs." })));
  return out;
}
function liftHistory() {
  const by = {};
  Object.keys(LOGS).forEach(sid => {
    const L = LOGS[sid]; if (!L || !L.it || !SESS[sid]) return;
    eachItem(SESS[sid], (it, b, key) => {
      if (it.k !== "lift" || !it.x) return; const e = L.it[key]; if (!e || !num(e.kg)) return; const r = bestSet(e); if (!r) return;
      const v = isRMTest(it, b) ? num(e.kg) : e1rm(num(e.kg), r);
      (by[it.x] = by[it.x] || []).push({ d: L.date, v });
    });
  });
  Object.keys(by).forEach(k => { const m = {}; by[k].forEach(p => { if (!m[p.d] || p.v > m[p.d]) m[p.d] = p.v; }); by[k] = Object.keys(m).sort().map(d => ({ d, v: m[d] })); });
  return by;
}
function lineChart(pts, name) {
  const W = 560, H = 220, L = 40, R = 14, T = 14, B = 28;
  const vs = pts.map(p => p.v), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
  const pad0 = (hi - lo) * 0.15 || Math.max(2.5, hi * 0.05), y0 = Math.max(0, lo - pad0), y1 = hi + pad0;
  const xs = pts.map(p => dnum(p.d)), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
  const X = n => L + (x1 === x0 ? (W - L - R) / 2 : (n - x0) / (x1 - x0) * (W - L - R)), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", name + " estimated 1RM over time");
  const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; svg.append(e); return e; };
  for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3, y = Y(v); el("line", { class: "gl", x1: L, x2: W - R, y1: y, y2: y }); el("text", { class: "ax", x: L - 6, y: y + 4, "text-anchor": "end" }, kgTxt(Math.round(v))); }
  el("text", { class: "ax", x: X(x0), y: H - 8, "text-anchor": "start" }, fmtS(fromNum(x0)));
  if (x1 !== x0) el("text", { class: "ax", x: X(x1), y: H - 8, "text-anchor": "end" }, fmtS(fromNum(x1)));
  if (pts.length > 1) el("path", { class: "ln", d: pts.map((p, i) => (i ? "L" : "M") + X(dnum(p.d)).toFixed(1) + " " + Y(p.v).toFixed(1)).join(" ") });
  pts.forEach(p => el("circle", { class: "dt", cx: X(dnum(p.d)), cy: Y(p.v), r: 4.5 }));
  const lst = pts[pts.length - 1]; el("text", { class: "lb", x: Math.min(X(dnum(lst.d)), W - R - 2), y: Y(lst.v) - 9, "text-anchor": "end" }, kgTxt(lst.v) + " kg");
  return h("div", { class: "chart" }, svg);
}

/* ----- Setup ----- */
function nextD8s(from) {
  if (!isISO(S.d1)) return [];
  const out = []; let d = from;
  for (let i = 0; i < 10; i++) { if (rdOf(d) === 8) break; d = addD(d, 1); }
  for (let i = 0; i < 8; i++) out.push(addD(d, 10 * i));
  return out;
}
function field(label, input, hint) { return h("label", { class: "f" }, label, input, hint ? h("span", { class: "small", text: hint }) : null); }
function viewSetup() {
  const out = h("div", { class: "stack", style: "padding-top:14px" });
  out.append(h("h1", { text: "Setup" }));
  // roster
  const d1 = h("input", { class: "in", type: "date", value: S.d1 || "", onchange: e => { S.d1 = e.target.value; if (S.start && rdOf(S.start) !== 8) S.start = ""; save(); render(true); } });
  const rcard = h("div", { class: "card stack" }, h("h2", { text: "Roster" }), field("Date of any first day shift (D1)", d1, "Anchors the 10-day cycle: D1-D2 days, D3-D4 arvos, D5-D6 nights, D7-D10 off."));
  if (isISO(S.d1)) {
    const prev = h("div", { class: "cells", style: "margin-top:4px" }), t = todayISO(), c0 = addD(t, -(rdOf(t) - 1));
    for (let i = 0; i < 10; i++) { const iso = addD(c0, i), d = rdOf(iso); prev.append(h("div", { class: "sc " + SHIFT[d - 1] + (iso === t ? " now" : "") }, h("span", { class: "dt", text: iso.slice(8).replace(/^0/, "") }), h("span", { class: "c", text: "D" + d }))); }
    rcard.append(h("div", null, h("div", { class: "small", text: "This cycle: " + fmtS(c0) + " - " + fmtS(addD(c0, 9)) }), prev));
    const opts = nextD8s(addD(t, -20));
    if (S.start && opts.indexOf(S.start) < 0) opts.unshift(S.start);
    const sel = h("select", { class: "in", onchange: e => { S.start = e.target.value; save(); render(true); } }, h("option", { value: "", text: "Pick a D8" }), opts.map(o => h("option", { value: o, selected: o === S.start, text: fmt(o) + (o < t ? " (past)" : "") })));
    rcard.append(field("Program start (Session 1.1)", sel, "Starts on D8, the second day off after nights, so the baseline tests run fresh on D8 and D9."));
    if (isISO(S.start)) rcard.append(h("p", { class: "small", style: "margin:0", text: "Runs " + fmt(S.start) + " to " + fmt(addD(S.start, lastOff())) + ", " + (lastOff() + 1) + " days over " + nCycles() + " roster cycles." }));
  }
  out.append(rcard);
  // heart rate
  const age = h("input", { class: "in", inputmode: "numeric", value: S.age || "", oninput: e => { S.age = e.target.value; save(); hrTxt.textContent = hrNote(); } });
  const mx = h("input", { class: "in", inputmode: "numeric", value: S.hrmax || "", placeholder: "optional", oninput: e => { S.hrmax = e.target.value; save(); hrTxt.textContent = hrNote(); } });
  const hrTxt = h("p", { class: "small", style: "margin:0", text: hrNote() });
  out.append(h("div", { class: "card stack" }, h("h2", { text: "Heart rate" }), h("div", { class: "g2" }, field("Age", age), field("Measured max HR", mx)), hrTxt));
  // 1RMs
  const rmBox = h("div");
  const keys = Array.from(new Set(OW.sessions.reduce((a, s) => { eachItem(s, it => { if (it.x) a.push(it.x); }); return a; }, []))).sort();
  keys.forEach(k => {
    const i = h("input", { class: "in", inputmode: "decimal", value: S.oneRM[k] != null ? S.oneRM[k] : "", placeholder: "kg", onchange: e => { const v = num(e.target.value); if (v) { S.oneRM[k] = v; S.rmSrc[k] = { date: todayISO(), how: "manual" }; } else { delete S.oneRM[k]; delete S.rmSrc[k]; } save(); } });
    rmBox.append(h("div", { class: "rm" }, h("span", null, k + (SWAPK[k] ? " " : ""), SWAPK[k] ? h("span", { class: "sb", style: "display:inline", text: "(swap)" }) : null), i, h("span", { class: "pc", text: unitOf(k) + (S.rmSrc[k] ? " · " + srcTxt(S.rmSrc[k]) : "") })));
  });
  out.append(h("details", { class: "ref" }, h("summary", { text: "1RMs (" + Object.keys(S.oneRM).filter(k => num(S.oneRM[k])).length + " of " + keys.length + " set)" }), h("div", { class: "refbody" }, h("p", { class: "small", text: "Sessions 1.3, 1.4, 6.3, 6.4, 12.6 and 12.7 set tested 1RMs. A lift with no 1RM gets an estimate from your first logged sets (load table: 15 reps 65%, 12 70%, 10 75%, 8 80%, 5 85%, 3 90%). Dumbbell lifts are per dumbbell." }), rmBox)));
  // kit swaps
  const sw = h("div");
  Object.keys(SWAPK).forEach(k => {
    const i = h("input", { class: "in", value: S.names[k] || "", placeholder: k, onchange: e => { const v = e.target.value.trim(); if (v) S.names[k] = v; else delete S.names[k]; save(); } });
    sw.append(h("div", { class: "rm", style: "grid-template-columns:1fr" }, h("span", { class: "small", text: "For " + SWAPK[k] }), i));
  });
  out.append(h("details", { class: "ref" }, h("summary", { text: "Kit swaps" }), h("div", { class: "refbody" }, h("p", { class: "small", text: "Swapped to suit dumbbells, squat rack, cable machine, bench, dip bars and pull-up bars. Rename a swap here if you pick a different movement; 1RMs stay with the swap." }), sw)));
  // weights and timer
  const inp = (k, ph) => h("input", { class: "in", inputmode: "decimal", value: S[k], placeholder: ph || "", onchange: e => { S[k] = num(e.target.value) != null ? num(e.target.value) : DEF[k]; save(); } });
  const plates = h("input", { class: "in", value: (S.plates || DEFPLATES).join(", "), onchange: e => { const p = e.target.value.split(/[ ,]+/).map(num).filter(x => x > 0); S.plates = p.length ? p : DEFPLATES.slice(); save(); } });
  out.append(h("details", { class: "ref" }, h("summary", { text: "Weights and rest timer" }), h("div", { class: "refbody stack" },
    h("div", { class: "g3" }, field("Barbell step", inp("barStep")), field("Dumbbell step", inp("dbStep")), field("Cable step", inp("cableStep"))),
    h("div", { class: "g2" }, field("Bar kg", inp("bar")), field("Plates (pairs)", plates)),
    h("div", { class: "g2" }, field("Rest after a set (sec)", inp("rest")), field("Rest timer", h("select", { class: "in", onchange: e => { S.restOn = e.target.value === "on"; save(); } }, h("option", { value: "on", selected: S.restOn, text: "On" }), h("option", { value: "off", selected: !S.restOn, text: "Off" })))),
    h("p", { class: "small", style: "margin:0", text: "The PDF sets no rest periods. The timer runs after each logged set for the time you pick here." }))));
  // look
  out.append(h("div", { class: "card stack" }, h("h2", { text: "Look" }), h("div", { class: "seg" }, [["auto", "Match phone"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => h("button", { "aria-pressed": S.theme === v ? "true" : "false", onclick: () => { S.theme = v; save(); render(true); } }, l)))));
  // backup
  out.append(h("div", { class: "card stack" }, h("h2", { text: "Backup" }), h("p", { class: "small", style: "margin:0", text: "Your log lives in this browser only. Export a backup at the end of each cycle, and import it on a new phone." }),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: exportBackup }, "Export backup"), h("button", { class: "btn", onclick: () => $("#importFile").click() }, "Import backup"))));
  out.append(reference());
  out.append(h("div", { class: "card danger stack" }, h("h2", { text: "Reset" }), h("div", { class: "row" },
    h("button", { class: "btn sm", onclick: () => { if (ask("Put every moved session back on its planned day?")) { S.moves = {}; save(); render(true); } } }, "Undo all moves"),
    h("button", { class: "btn sm bad", onclick: () => { if (ask("Delete every log, 1RM and setting on this device?")) { S = clone(DEF); LOGS = {}; save(); ui.date = null; render(); } } }, "Erase everything"))));
  return out;
}
function ask(msg) { return window.confirm(msg); }
function hrNote() { const m = hrmax(); return m ? "Max HR " + m + (num(S.hrmax) ? " (measured)." : " (206.9 − 0.67 × age, as in the TRG app).") + " Targets show in bpm from 50% up; the PDF's 20-40% recovery figures show as % only." : "Add your age or a measured max HR to see bpm targets."; }
function reference() {
  const moved = Array.from(new Set(ORDER.filter(x => CLUSTERS[x]).map(x => CLUSTERS[x])));
  const edits = [];
  OW.sessions.forEach(s => { (s.ed || []).forEach(t => edits.push(s.id + ": " + t)); s.b.forEach(b => { if (b.ed) edits.push(s.id + ": " + b.ed); b.items.forEach(it => { if (it.ed && !/Spelling/.test(it.ed)) edits.push(s.id + ": " + it.ed); }); }); });
  const spell = []; OW.sessions.forEach(s => s.b.forEach(b => b.items.forEach(it => { if (it.ed && /Spelling/.test(it.ed)) spell.push(s.id); })));
  const restList = Object.keys(OW.pdfRest).map(k => k + " " + OW.pdfRest[k]);
  const body = h("div", { class: "refbody" },
    h("h3", { text: "How the roster fits" }),
    h("ul", null,
      h("li", { text: "Each 10-day cycle gives 7 training days: D1-D2 after the day shift, D3-D4 before the arvo shift, D7-D9 off. D5, D6 (nights) and D10 (last day off) are rest days." }),
      h("li", { text: "The 61 sessions keep the printed order. The PDF's own rest days drop out, as the roster supplies three rest days a cycle." }),
      h("li", { text: "Fitness tests run as pairs on D8 and D9. Long sessions (printed main work of 45 min or more: 5.5, 8.1, 8.5, 9.2, 10.1, 10.3, 11.4) sit on D7-D9. Swims stay off the day-shift days." }),
      h("li", { text: "Neighbouring swaps make that work. Cycle 5's D7 stays empty, so the Week 6 retest follows three days without training (D5, D6, D7)." }),
      h("li", { text: "Start on a D8 so the Week 1 baseline tests run on full days off, not the day after nights." })),
    h("h3", { text: "Sessions out of printed order" }),
    moved.length ? h("ul", null, moved.map(c => h("li", { text: clusterTxt(c) }))) : h("p", { text: "None." }),
    h("h3", { text: "Edits from the PDF" }),
    h("ul", null, edits.map(t => h("li", { text: t })), h("li", { text: "Spelling fixed (Ex Curl to EZ Curl, Dumbell and Dumbbel to Dumbbell, Ez to EZ) in " + Array.from(new Set(spell)).join(", ") + "." })),
    h("h3", { text: "Kit swaps" }),
    h("ul", null, Object.keys(OW.swaps).map(k => h("li", { text: k + " → " + OW.swaps[k] + "." }))),
    h("h3", { text: "PDF rest days not used" }),
    h("p", { class: "small", text: restList.join("; ") + "." }));
  return h("details", { class: "ref" }, h("summary", { text: "Reference" }), body);
}
function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "overwatch", v: 1, saved: new Date().toISOString(), S, LOGS }, null, 1)], { type: "application/json" });
  const a = h("a", { href: URL.createObjectURL(blob), download: "overwatch-backup-" + todayISO() + ".json" });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Backup exported.");
}
$("#importFile").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const x = JSON.parse(r.result);
      if (!x || x.app !== "overwatch" || !x.S) throw new Error("not an Overwatch backup");
      S = Object.assign(clone(DEF), x.S); LOGS = x.LOGS || {}; save(); toast("Backup imported."); render();
    } catch (err) { toast("That file is not an Overwatch backup."); }
    e.target.value = "";
  };
  r.readAsText(f);
});

/* ---------------- wiring ---------------- */
$$("nav.tabs button").forEach(b => b.addEventListener("click", () => { ui.tab = b.dataset.tab; if (ui.tab === "day" && !ui.date) ui.date = todayISO(); render(); }));
$("#timer").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !TMR) return;
  const t = b.dataset.t;
  if (t === "x") stopTimer();
  else { TMR.end += Number(t) * 1000; TMR.total = Math.max(1, TMR.total + Number(t)); TMR.rang = false; tickTimer(); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
window.__ow = { S: () => S, LOGS: () => LOGS, planMap, sidOn, rdOf };
ui.date = todayISO();
render();
})();
