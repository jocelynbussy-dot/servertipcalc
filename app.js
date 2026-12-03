// Server Tip Calc: shared code for the three pages.
// Everything stays in this browser (localStorage). Nothing is sent anywhere.
// Settings that may change are at the top (R22).
var APP = {
  name: "Server Tip Calc",          // display name; also in the three index.html files and the manifest
  key: "stc.v1",                    // storage key: NEVER change it, even if the site is renamed (visitors would lose their log)
  kind: "tip-log",                  // fixed tag of backup files, independent of the display name
  format: 2,                        // data format; bump it and add a step in migrate() when the shape changes
  remindDays: 7,                    // backup reminder after this many days...
  remindShifts: 10,                 // ...or this many shifts changed since the last backup
  maxFile: 5000000,                 // biggest backup file accepted, in bytes
  maxAmount: 1000000,               // biggest dollar amount kept for one shift (cash, card, tip out, sales); base wage capped at 1000
  fileStem: "server-tip-log"        // backup file name start
};
var BASES_OK = ["sales", "alc", "tips"];

function blankData() { return { version: APP.format, shifts: [], deleted: [], rules: null, rulesEdited: false, settings: { weekStart: 0, wage: "" }, lastBackup: null, sinceBackup: 0, firstUnsaved: null, inviteHidden: false, draft: null, tipMode: "know", ruleUsed: false }; }

// Brings data of any older format up to the current one, step by step.
function migrate(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
  var v = +d.version || +d.format || 1;
  if (v < 2) { // format 1 -> 2: shifts get "updated", deleted ids are kept
    (Array.isArray(d.shifts) ? d.shifts : []).forEach(function (s) { if (s && !s.updated) s.updated = 0; });
    if (!Array.isArray(d.deleted)) d.deleted = [];
  }
  var b = blankData(); for (var k in b) if (!(k in d)) d[k] = b[k];
  d.version = APP.format;
  d.shifts = (Array.isArray(d.shifts) ? d.shifts : []).map(cleanShift).filter(Boolean);
  d.deleted = (Array.isArray(d.deleted) ? d.deleted : []).map(String).slice(-5000);
  d.rules = d.rules === null ? null : cleanRules(d.rules);
  d.settings = cleanSettings(d.settings, blankData().settings);
  return d;
}

var Store = (function () {
  var mem = null, ok = true;
  function load() {
    if (mem) return mem;
    var raw = null;
    try { raw = localStorage.getItem(APP.key); } catch (e) { ok = false; }
    try { mem = raw ? JSON.parse(raw) : blankData(); }
    catch (e) { try { localStorage.setItem(APP.key + ".corrupt", raw); } catch (e2) {} mem = blankData(); }
    mem = migrate(mem);
    return mem;
  }
  function save() {
    try { localStorage.setItem(APP.key, JSON.stringify(mem)); ok = true; return true; }
    catch (e) { ok = false; return false; }
  }
  return { get: load, save: save, works: function () { load(); return ok; } };
})();

// Reads "12.50", "12,50" (decimal comma), "1,200.50" and "$12". Never returns NaN.
function num(v) {
  var s = String(v == null ? "" : v).replace(/[$\s]/g, "");
  if (/^-?\d+,\d{1,2}$/.test(s)) s = s.replace(",", "."); else s = s.replace(/,/g, "");
  var n = parseFloat(s); return isFinite(n) ? n : 0;
}
function pos(v) { return Math.max(0, num(v)); }
function amt(v) { return Math.min(pos(v), APP.maxAmount); }
function cents(n) { return Math.round(+(n * 100).toFixed(6)) / 100; } // toFixed first: 0.285 * 100 is 28.4999... in floating point (Sonde, 03.12.2026)
function money(n) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function pct(n) { return (Math.round(n * 10) / 10) + "%"; }
function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function validDay(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; var d = parseDay(s); return d.getFullYear() === +s.slice(0, 4) && d.getMonth() + 1 === +s.slice(5, 7) && d.getDate() === +s.slice(8, 10); }
function parseDay(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function daysBetween(a, b) { return Math.floor((b - a) / 86400000); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function cleanShift(s) {
  if (!s || typeof s !== "object" || !s.id || !validDay(String(s.date || "").slice(0, 10))) return null;
  return { id: String(s.id).slice(0, 40), date: String(s.date).slice(0, 10), hours: Math.min(pos(s.hours), 24), cash: amt(s.cash), card: amt(s.card), tipout: amt(s.tipout), wage: Math.min(pos(s.wage), 1000), sales: amt(s.sales), note: String(s.note || "").slice(0, 200), updated: +s.updated || 0 };
}
function cleanRules(r) {
  if (!Array.isArray(r)) return null;
  return r.slice(0, 20).filter(function (x) { return x && typeof x === "object"; }).map(function (x) {
    return { who: String(x.who || "").slice(0, 40), pct: Math.min(pos(x.pct), 100), base: BASES_OK.indexOf(x.base) >= 0 ? x.base : "tips" };
  });
}
function cleanSettings(s, into) {
  s = s && typeof s === "object" ? s : {};
  var out = { weekStart: into.weekStart, wage: into.wage };
  if ("weekStart" in s) out.weekStart = +s.weekStart === 1 ? 1 : 0;
  if ("wage" in s) out.wage = pos(s.wage) || "";
  return out;
}

// Shift maths, shared by the tracker and the calculators.
function shiftTotals(s) {
  var tips = num(s.cash) + num(s.card), out = num(s.tipout), net = tips - out, hours = num(s.hours), pay = num(s.wage) * hours;
  return { tips: tips, out: out, net: net, hours: hours, pay: pay, total: pay + net, perHour: hours > 0 ? (pay + net) / hours : 0 };
}

// ---------- Tip out rule, shared by the tip log form and the tip out calculator (03.12.2026) ----------
// Starting values when a role is added, inside the ranges published by Homebase, 7shifts and Toast (checked 02.12.2026).
// The visitor's own rule is saved and wins. Kitchen starts at 0: allowed only in some pay setups.
var TIPOUT = {
  roles: { "Bartender": [1, "sales"], "Busser": [15, "tips"], "Food runner": [5, "tips"], "Barback": [5, "tips"], "Host": [3, "tips"], "Kitchen": [0, "sales"], "Other": [0, "tips"] },
  start: [["Bartender", 1, "sales"], ["Busser", 15, "tips"]],
  bases: [["sales", "of total sales"], ["alc", "of alcohol sales"], ["tips", "of tips"]]
};
function tipRules() { var d = Store.get(); if (d.rules === null) d.rules = TIPOUT.start.map(function (r) { return { who: r[0], pct: r[1], base: r[2] }; }); return d.rules; }
function usesBase(b) { return tipRules().some(function (r) { return r.base === b && num(r.pct) > 0; }); }
// tips = tips the rule applies to (cash + card, after any card fee). Returns the tip out and one line per role.
function tipOutOf(tips, sales, alc) {
  var out = 0, missing = false, lines = tipRules().map(function (r) {
    var base = r.base === "tips" ? tips : r.base === "alc" ? alc : sales, p = num(r.pct);
    if (r.base !== "tips" && p > 0 && !base) { missing = true; return { who: r.who || "Someone", base: r.base, pct: p, missing: true, amount: 0, of: 0 }; }
    var a = cents(base * p / 100); out += a;
    return { who: r.who || "Someone", base: r.base, pct: p, amount: a, of: base };
  });
  return { out: cents(out), lines: lines, missing: missing };
}
function tipLineText(l, short) {
  if (l.missing) return esc(l.who) + ": <b>enter your " + (l.base === "alc" ? "alcohol sales" : "sales") + "</b>";
  var what = l.base === "tips" ? "tips" : l.base === "alc" ? "alcohol sales" : "sales";
  return esc(l.who) + ": <b>" + money(l.amount) + "</b> <small>(" + l.pct + "% of " + (short ? what : money(l.of) + " " + what) + ")</small>";
}
// Draws the rule editor (rows, "+ role" buttons, example warning) in box; onChange runs after every edit.
function ruleEditor(box, onChange) {
  function edited() { var d = Store.get(); d.rulesEdited = true; Store.save(); var ex = box.querySelector(".example"); if (ex) ex.hidden = true; }
  function draw() {
    var list = tipRules();
    box.innerHTML = '<p class="example"' + (Store.get().rulesEdited ? " hidden" : "") + '>These are example numbers, not your restaurant\'s rule. Change them to match it: your rule is saved for next time.</p>' +
      (list.length ? '<div class="rulehead"><span>Who</span><span>Percent</span><span class="of">Of what</span><span></span></div>' : "") +
      '<div class="rules">' + (list.map(function (r, i) {
        return '<div class="rule"><input aria-label="Who" data-i="' + i + '" data-k="who" value="' + esc(r.who) + '" maxlength="40">' +
          '<div class="pctin"><input aria-label="Percent" data-i="' + i + '" data-k="pct" type="number" step="0.1" min="0" max="100" inputmode="decimal" value="' + esc(r.pct) + '"></div>' +
          '<select aria-label="Percent of what" data-i="' + i + '" data-k="base">' + TIPOUT.bases.map(function (b) { return '<option value="' + b[0] + '"' + (b[0] === r.base ? " selected" : "") + '>' + b[1] + '</option>'; }).join("") + '</select>' +
          '<button type="button" class="x" data-del="' + i + '" aria-label="Remove ' + esc(r.who) + '">&times;</button></div>';
      }).join("") || '<p class="note">No tip out: you keep all your tips. Add a role below if you share.</p>') + '</div>' +
      '<div class="presets">' + Object.keys(TIPOUT.roles).map(function (k) { return '<button type="button" data-role="' + k + '">+ ' + k + '</button>'; }).join("") + '</div>';
  }
  box.oninput = box.onchange = function (e) {
    var i = e.target.getAttribute("data-i"), k = e.target.getAttribute("data-k"); if (i == null) return;
    var r = tipRules()[+i]; r[k] = k === "pct" ? Math.min(pos(e.target.value), 100) : k === "who" ? e.target.value.slice(0, 40) : e.target.value;
    edited(); if (k === "base") draw(); onChange();
  };
  box.onclick = function (e) {
    var btn = e.target.closest ? e.target.closest("button") : e.target; if (!btn) return;
    var role = btn.getAttribute("data-role"), del = btn.getAttribute("data-del"), show = -1, note = "";
    if (role) {
      // A role already in the rule is not added twice: its line is shown instead (Jocelyn, 03.12.2026: "rien ne se passe").
      show = tipRules().map(function (r) { return r.who; }).indexOf(role);
      if (show >= 0) note = role + " is already in your rule: change its percent here.";
      else { tipRules().push({ who: role, pct: TIPOUT.roles[role][0], base: TIPOUT.roles[role][1] }); show = tipRules().length - 1; note = role + " added: check the percent."; }
    } else if (del != null) tipRules().splice(+del, 1);
    else return;
    edited(); draw(); onChange();
    if (show >= 0) {
      var row = box.querySelectorAll(".rule")[show], m = document.createElement("p");
      m.className = "rulenote"; m.setAttribute("role", "status"); m.textContent = note;
      row.parentNode.insertBefore(m, row.nextSibling); row.className += " flash";
      row.scrollIntoView({ block: "center" });
      var p = row.querySelector('[data-k="pct"]'); if (p) p.focus({ preventScroll: true });
    }
  };
  draw();
  return { draw: draw };
}

// ---------- Pictures drawn from the visitor's own numbers (03.12.2026): inline SVG, no image file ----------
// Week chart: one bar per day, the day's take home above it. days = [{label, total, n}]
function weekChartSvg(days) {
  var W = 350, H = 150, top = 22, base = 122, bw = 34, gap = (W - 7 * bw) / 8;
  var max = Math.max.apply(null, days.map(function (d) { return d.total; }).concat([1]));
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="wchart" aria-hidden="true" focusable="false">' +
    '<line x1="0" x2="' + W + '" y1="' + base + '" y2="' + base + '" class="axis"/>' +
    days.map(function (d, i) {
      var x = gap + i * (bw + gap), h = d.total > 0 ? Math.max(3, (base - top) * d.total / max) : 0;
      return (h ? '<rect x="' + x.toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) + '" rx="5" class="bar"/>' : "") +
        (d.n ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base - h - 6).toFixed(1) + '" class="val">' + shortMoney(d.total) + '</text>' : "") +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (base + 18) + '" class="day' + (d.today ? " today" : "") + '">' + d.label + '</text>';
    }).join("") + '</svg>';
}
// $345, $1,005 or $12k: short enough to sit above a bar on a phone
function shortMoney(n) { var a = Math.round(Math.abs(n)), t = a >= 10000 ? Math.round(a / 1000) + "k" : a.toLocaleString("en-US"); return (n < 0 ? "-$" : "$") + t; }
// Shared bar of the tips: what you keep, then each role. parts = [{who, amount}], keep >= 0
function splitBarHtml(tips, keep, parts) {
  if (!(tips > 0) || keep < 0) return ""; // tip out above the tips: the warning says it, a bar of shares would not
  var segs = [{ who: "You keep", amount: Math.max(keep, 0), c: 0 }].concat(parts.filter(function (p) { return p.amount > 0; }).map(function (p, i) { return { who: p.who, amount: p.amount, c: (i % 5) + 1 }; }));
  var total = segs.reduce(function (a, x) { return a + x.amount; }, 0) || 1;
  return '<div class="split" role="img" aria-label="' + esc(segs.map(function (x) { return x.who + " " + money(x.amount) + " (" + pct(x.amount / total * 100) + " of your tips)"; }).join(", ")) + '">' +
    segs.map(function (x) { return '<span class="seg c' + x.c + '" style="width:' + (x.amount / total * 100).toFixed(2) + '%"></span>'; }).join("") + '</div>' +
    '<ul class="splitkey" aria-hidden="true">' + segs.map(function (x) { return '<li><i class="c' + x.c + '"></i>' + esc(x.who) + ' ' + money(x.amount) + '</li>'; }).join("") + '</ul>';
}

// Mark the shift log as changed (counts towards the backup reminder). Returns false if the browser refused to save.
function noteChange(n) {
  var d = Store.get();
  d.sinceBackup = (d.sinceBackup || 0) + (n || 1);
  if (!d.firstUnsaved) d.firstUnsaved = new Date().toISOString();
  var saved = Store.save();
  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }
  return saved;
}

// ---------- Backup bar, shown at the top of every page ----------
function backupState() {
  var d = Store.get(), now = new Date();
  var ref = d.lastBackup || d.firstUnsaved, days = ref ? daysBetween(new Date(ref), now) : 0;
  if (!isFinite(days)) days = 0;
  var due = d.shifts.length > 0 && (d.sinceBackup >= APP.remindShifts || (d.sinceBackup > 0 && days >= APP.remindDays));
  return { d: d, days: days, due: due };
}
function agoText(iso) {
  var n = daysBetween(new Date(iso), new Date());
  return !isFinite(n) ? "unknown" : n <= 0 ? "today" : n === 1 ? "yesterday" : n + " days ago";
}
function drawBackupBar() {
  var box = document.getElementById("backupbar"); if (!box) return;
  var st = backupState(), d = st.d, when, why = "", label = "Back up";
  if (!Store.works()) { when = "<b>This browser does not let the site save anything</b> (private mode, or storage full). Your shifts will not be kept."; }
  else if (!d.shifts.length) { when = "<b>Nothing saved yet.</b> Your shifts stay on this phone."; }
  else if (d.lastBackup) { when = "Last backup: <b>" + agoText(d.lastBackup) + "</b>"; }
  else { when = "Last backup: <b>never</b>"; } // one line until the reminder is due (Agathe, 03.12.2026)
  if (st.due) { why = d.sinceBackup + (d.sinceBackup === 1 ? " change" : " changes") + " not backed up. If this phone is lost or reset, they go with it."; label = "Back up now"; }
  box.parentNode.className = "backupwrap" + (st.due ? " due" : "");
  box.innerHTML = '<span class="when">' + when + (why ? '<span class="why">' + why + '</span>' : "") + "</span>" +
    '<span class="bkbtns">' + (d.shifts.length ? '<button class="btn small" type="button" id="bkNow">' + label + '</button>' : "") +
    (d.shifts.length ? '<button class="btn small ghost" type="button" id="bkRestore">Restore</button>' : "") + '</span>' +
    '<input type="file" id="bkFile" accept=".json,application/json" class="sr" aria-label="Choose a backup file">' +
    '<span class="msg" id="bkMsg" role="status"></span>';
  var b = document.getElementById("bkNow"); if (b) b.onclick = doBackup;
  var rb = document.getElementById("bkRestore"); if (rb) rb.onclick = function () { document.getElementById("bkFile").click(); };
  document.getElementById("bkFile").onchange = function (e) { var f = e.target.files[0]; if (f) doRestore(f); e.target.value = ""; };
}
function bkMsg(t) { var m = document.getElementById("bkMsg"); if (m) m.textContent = t; }

// Backup file contract (see REPRISE.md): { kind, format, app, exported, shifts, deleted, rules, settings }.
function backupFile() {
  var d = Store.get();
  var body = JSON.stringify({ kind: APP.kind, format: APP.format, app: APP.name, exported: new Date().toISOString(), shifts: d.shifts, deleted: d.deleted, rules: d.rules, settings: d.settings }, null, 1);
  return { name: APP.fileStem + "-" + today() + ".json", blob: new Blob([body], { type: "application/json" }) };
}
function markBackedUp() {
  var d = Store.get(); d.lastBackup = new Date().toISOString(); d.sinceBackup = 0; d.firstUnsaved = null; Store.save();
  drawBackupBar(); bkMsg("Backed up. Keep the file somewhere safe."); if (window.onStoreChange) window.onStoreChange();
}
function doBackup() {
  var f = backupFile(), file = null;
  try { file = new File([f.blob], f.name, { type: "application/json" }); } catch (e) {}
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: "My tip log backup" }).then(markBackedUp, function (err) {
      if (err && err.name === "AbortError") bkMsg("Backup cancelled."); else download(f);
    });
  } else download(f);
}
function download(f) {
  var url = URL.createObjectURL(f.blob), a = document.createElement("a");
  a.href = url; a.download = f.name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  markBackedUp();
}
// Restore merges: a shift deleted on either side stays deleted; for the same shift, the most recently edited copy wins.
function doRestore(file) {
  if (file.size > APP.maxFile) { bkMsg("This file is too big to be a tip log backup."); return; }
  var r = new FileReader();
  r.onload = function () {
    var data;
    try { data = JSON.parse(r.result); } catch (e) { data = null; }
    var legacy = data && data.app === APP.name && !data.kind;
    if (!data || typeof data !== "object" || (data.kind !== APP.kind && !legacy) || !Array.isArray(data.shifts)) { bkMsg("This file is not a backup of this tip log."); return; }
    if (+data.format > APP.format) { bkMsg("This backup comes from a newer version of the site. Reload the page, then try again."); return; }
    data = migrate({ version: +data.format || 1, shifts: data.shifts, deleted: data.deleted, rules: data.rules, settings: data.settings });
    var d = Store.get(), gone = {}, byId = {}, added = 0, updated = 0, skipped = 0, emptyPhone = !d.shifts.length;
    d.deleted.concat(data.deleted).forEach(function (id) { gone[id] = true; });
    d.deleted = Object.keys(gone);
    d.shifts = d.shifts.filter(function (s) { return !gone[s.id]; });
    d.shifts.forEach(function (s, i) { byId[s.id] = i; });
    data.shifts.forEach(function (s) {
      if (gone[s.id]) { skipped++; return; }
      if (!(s.id in byId)) { byId[s.id] = d.shifts.length; d.shifts.push(s); added++; }
      else if (s.updated > d.shifts[byId[s.id]].updated) { d.shifts[byId[s.id]] = s; updated++; }
    });
    // The rule and week start of the file are taken when this phone has not set its own (example rule, empty log); otherwise this phone's choice wins.
    if (data.rules && !d.rulesEdited) { d.rules = data.rules; d.rulesEdited = true; }
    if (emptyPhone) d.settings.weekStart = data.settings.weekStart;
    if (!d.settings.wage && data.settings.wage) d.settings.wage = data.settings.wage;
    if (!d.lastBackup) d.lastBackup = new Date().toISOString();
    if (!Store.save()) { bkMsg("This browser would not save the restored shifts (private mode, or storage full)."); return; }
    drawBackupBar();
    bkMsg(added || updated ? "Restored: " + added + (added === 1 ? " shift added" : " shifts added") + (updated ? ", " + updated + " updated" : "") + "." : "Nothing new: all these shifts were already here.");
    if (window.onStoreChange) window.onStoreChange();
  };
  r.readAsText(file);
}
document.addEventListener("DOMContentLoaded", drawBackupBar);
