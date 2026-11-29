/* Puriy · núcleo: utilidades, iconos, estado de la interfaz y acciones que escriben en la base de datos. */
(function(){
"use strict";
const P = window.PuriyData, S = window.PuriyStore;
const A = window.PA = {P, S, D:null, C:null};

/* ---------- utilidades ---------- */
A.$ = s => document.querySelector(s);
A.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
A.money = (v, cur) => (cur || "US$") + " " + Math.round(v || 0).toLocaleString("es-PE");
A.soles = v => "S/ " + (Math.round(v * P.FX * 10) / 10).toLocaleString("es-PE", {minimumFractionDigits:2, maximumFractionDigits:2});
A.fmtD = s => { if (!s) return "—"; const t = typeof s === "number" ? s : P.parseIso(s); return new Date(t).toLocaleDateString("es-PE", {day:"numeric", month:"short"}); };
A.fmtDL = s => { if (!s) return "—"; const t = typeof s === "number" ? s : P.parseIso(s); return new Date(t).toLocaleDateString("es-PE", {weekday:"long", day:"numeric", month:"long"}); };
A.fmtRange = (a, b) => A.fmtD(a) + " – " + A.fmtD(b);
A.hhmm = ms => new Date(ms).toLocaleTimeString("es-PE", {hour:"2-digit", minute:"2-digit", hour12:false});
A.dateTime = ms => A.fmtD(ms) + " · " + A.hhmm(ms);
A.ago = ms => {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 50) return "hace un momento";
  if (s < 3600) return "hace " + Math.round(s/60) + " min";
  if (s < 86400 && new Date(ms).getDate() === new Date().getDate()) return "hoy " + A.hhmm(ms);
  if (s < 2*86400) return "ayer " + A.hhmm(ms);
  return A.fmtD(ms);
};
A.initials = name => String(name || "?").split(" ").filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase();
A.first = name => String(name || "").split(" ")[0];
A.uid = p => S.newId(p);
A.copy = async text => { try { await navigator.clipboard.writeText(text); return true; } catch(e) { return false; } };
A.baseUrl = () => location.origin + location.pathname;
A.csv = (name, rows) => {
  const body = rows.map(r => r.map(c => { const v = String(c == null ? "" : c); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";")).join("\r\n");
  const blob = new Blob(["﻿" + body], {type:"text/csv;charset=utf-8"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};
A.qrSvg = (text, cls) => {
  if (!window.qrcode) return '<div class="empty small">QR no disponible sin conexión</div>';
  const q = window.qrcode(0, "M"); q.addData(text); q.make();
  return q.createSvgTag({cellSize:4, margin:2, scalable:true}).replace("<svg ", '<svg class="' + (cls || "qr") + '" role="img" aria-label="Código QR" ');
};
A.greeting = () => { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; };

/* ---------- iconos (trazo 2px, 24×24) ---------- */
const I = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || "") + '>' + d + '</svg>';
A.ic = {
  home: I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'),
  trip: I('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
  users: I('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  file: I('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/>'),
  wallet: I('<rect x="2" y="5" width="20" height="15" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>'),
  pin: I('<path d="M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
  star: I('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'),
  qr: I('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
  bell: I('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
  search: I('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  down: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'),
  up: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>'),
  check: I('<path d="M20 6 9 17l-5-5"/>'),
  x: I('<path d="M18 6 6 18M6 6l12 12"/>'),
  alert: I('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  phone: I('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
  msg: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
  sos: I('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.9 4.9 4.3 4.3M14.8 14.8l4.3 4.3M14.8 9.2l4.3-4.3M4.9 19.1l4.3-4.3"/>'),
  menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  cam: I('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'),
  refresh: I('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>'),
  print: I('<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
  edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  trash: I('<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'),
  send: I('<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  flag: I('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>'),
  share: I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'),
  shield: I('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
  eye: I('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
  sound: I('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  screen: I('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>')
};
A.MARK = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0F4C5C"/><path d="M7 24c4-10 9-4 12-10s4-6 6.5-6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 4.2"/><circle cx="25.5" cy="8" r="3" fill="#E09F3E"/></svg>';

/* ---------- estado de la interfaz ---------- */
A.UI = {
  f: {pSearch:"", pTrip:"all", pState:"all", dSearch:"", dTrip:"all", dStatus:"pend", dType:"all", fTrip:"all", fStatus:"all", fMethod:"all", fSearch:"",
      opTrip:"", evTrip:"", qrTrip:"", coordFilter:"faltan", coordSearch:""},
  who: "mateo", stu: "mateo", coordTrip: "", presWho: "mateo",
  modal: null, pop: false, sound: false, msgsAll: false
};
try { const saved = JSON.parse(localStorage.getItem("puriy.ui") || "{}"); ["who","stu","coordTrip","presWho","sound"].forEach(k => { if (saved[k] != null) A.UI[k] = saved[k]; }); } catch(e) {}
A.saveUI = () => { try { localStorage.setItem("puriy.ui", JSON.stringify({who:A.UI.who, stu:A.UI.stu, coordTrip:A.UI.coordTrip, presWho:A.UI.presWho, sound:A.UI.sound})); } catch(e) {} };

/* ---------- estados y etiquetas ---------- */
A.tripChip = t => t.status === "en_curso" ? '<span class="chip ok">En curso</span>' : t.status === "finalizado" ? '<span class="chip gray">Finalizado</span>' : '<span class="chip warn">Preparación</span>';
A.docChip = s => ({ok:'<span class="chip ok">Validado</span>', revision:'<span class="chip info">Por validar</span>', observado:'<span class="chip bad">Observado</span>', falta:'<span class="chip gray">No entregado</span>'})[s] || "";
A.cuotaChip = s => ({pagada:'<span class="chip ok">Pagada</span>', validando:'<span class="chip info">En validación</span>', vencida:'<span class="chip bad">Vencida</span>', porvencer:'<span class="chip warn">Por vencer</span>', pendiente:'<span class="chip gray">Pendiente</span>'})[s] || "";
A.payChip = s => ({confirmado:'<span class="chip ok">Confirmado</span>', conciliar:'<span class="chip warn">Por conciliar</span>', rechazado:'<span class="chip bad">Rechazado</span>'})[s] || "";
A.accChip = a => a.overdue.length ? '<span class="chip bad">Vencida · ' + A.money(a.overdueAmt) + '</span>' : a.paid >= a.total ? '<span class="chip ok">Pagado</span>' : a.pend > 0 && a.paid + a.pend >= a.total ? '<span class="chip info">En validación</span>' : '<span class="chip idle">Al día · ' + a.pct + ' %</span>';
A.studentOpts = (sel, filterTrip) => A.C.trips().filter(t => !filterTrip || t.id === filterTrip).map(t => '<optgroup label="' + A.esc(t.name) + '">' + A.C.studentsOf(t.id).sort((a,b) => a.first.localeCompare(b.first)).map(s => '<option value="' + s.id + '"' + (s.id === sel ? " selected" : "") + '>' + A.esc(A.C.fullName(s)) + '</option>').join("") + '</optgroup>').join("");
A.tripOpts = (sel, withAll, allLabel) => (withAll ? '<option value="all">' + (allLabel || "Todos los viajes") + '</option>' : "") + A.C.trips().map(t => '<option value="' + t.id + '"' + (t.id === sel ? " selected" : "") + '>' + A.esc(t.name) + '</option>').join("");
A.activeTrip = () => { const ts = A.C.trips(); return (ts.find(t => t.status === "en_curso") || ts[0] || {}).id; };

/* ---------- toasts y sonido ---------- */
A.toast = (title, text, kind, icon) => {
  const box = A.$("#toasts"); if (!box) return;
  const el = document.createElement("div");
  el.className = "toast " + (kind || ""); el.setAttribute("role", "status");
  el.innerHTML = '<div class="ic">' + (A.ic[icon] || (kind === "bad" ? A.ic.alert : A.ic.check)) + '</div><div><b>' + A.esc(title) + '</b>' + (text ? '<span>' + A.esc(text) + '</span>' : "") + '</div>';
  box.prepend(el);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, kind === "bad" ? 7000 : 4200);
};
let audioCtx = null;
A.ding = (urgent) => {
  if (!A.UI.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime, notes = urgent ? [660, 520, 660] : [880, 1320];
    notes.forEach((f, i) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0.0001, now + i*0.13); g.gain.exponentialRampToValueAtTime(0.25, now + i*0.13 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + i*0.13 + 0.35);
      o.connect(g).connect(audioCtx.destination); o.start(now + i*0.13); o.stop(now + i*0.13 + 0.4); });
  } catch(e) {}
};

/* ---------- acciones (escriben en la base de datos) ---------- */
const W = A.W = {};
const D = () => A.D, C = () => A.C;

W.registerScan = (sid, by) => {
  const s = D().students[sid];
  if (!s) return {status:"error", msg:"Esta tarjeta no pertenece a ningún viaje registrado."};
  const t = D().trips[s.trip];
  if (!t) return {status:"error", msg:"El viaje del alumno ya no existe."};
  if (t.status !== "en_curso") return {status:"notrip", trip:t};
  const cp = t.cp || 0, prev = C().scansOf(s.trip, cp)[sid];
  if (prev) return {status:"dup", at:prev.at, cp};
  const at = Date.now();
  S.update({["scans/" + s.trip + "/cp" + cp + "/" + sid]: {at, by: by || "qr"}});
  return {status:"ok", at, cp};
};
W.unscan = (tid, cp, sid) => S.update({["scans/" + tid + "/cp" + cp + "/" + sid]: null});
W.scanAll = tid => {
  const t = D().trips[tid], cp = t.cp || 0, done = C().scansOf(tid, cp), at = Date.now(), paths = {};
  C().studentsOf(tid).forEach(s => { if (!done[s.id]) paths["scans/" + tid + "/cp" + cp + "/" + s.id] = {at, by:"manual"}; });
  const n = Object.keys(paths).length; if (n) S.update(paths); return n;
};
W.setCp = (tid, cp) => { const t = D().trips[tid]; cp = Math.max(0, Math.min((t.itin || []).length - 1, cp)); return S.update({["trips/" + tid + "/cp"]: cp}); };
W.tripStatus = (tid, st) => S.update(Object.assign({["trips/" + tid + "/status"]: st}, st === "en_curso" ? {["trips/" + tid + "/cp"]: 0} : {}));
W.saveTrip = (tid, obj) => S.update({["trips/" + tid]: obj});
W.deleteTrip = tid => S.update({["trips/" + tid]: null, ["scans/" + tid]: null});
W.saveStudent = (sid, obj) => S.update({["students/" + sid]: obj});
W.deleteStudent = sid => {
  const s = D().students[sid], paths = {["students/" + sid]: null, ["docs/" + sid]: null};
  C().paymentsOf(sid).forEach(p => paths["payments/" + p.id] = null);
  const t = D().trips[s.trip]; (t && t.itin || []).forEach((x, i) => { if (C().scansOf(s.trip, i)[sid]) paths["scans/" + s.trip + "/cp" + i + "/" + sid] = null; });
  return S.update(paths);
};
W.docSet = (sid, k, obj) => S.update({["docs/" + sid + "/" + k]: obj});
W.pay = obj => { const id = A.uid("p"); S.update({["payments/" + id]: Object.assign({at:Date.now()}, obj)}); return id; };
W.payStatus = (pid, st) => S.update({["payments/" + pid + "/status"]: st, ["payments/" + pid + "/reviewedAt"]: Date.now(), ["payments/" + pid + "/dev"]: S.device});
W.msg = obj => { const id = A.uid("m"); S.update({["msgs/" + id]: Object.assign({at:Date.now(), kind:"aviso"}, obj)}); return id; };
W.msgs = list => { const paths = {}, at = Date.now(); list.forEach((o, i) => paths["msgs/" + A.uid("m") + i] = Object.assign({at, kind:"recordatorio"}, o)); return S.update(paths); };
W.incident = obj => { const id = A.uid("i"); S.update({["incidents/" + id]: Object.assign({at:Date.now(), status:"abierta"}, obj)}); return id; };
W.incidentStatus = (id, st, resolution) => S.update(Object.assign({["incidents/" + id + "/status"]: st, ["incidents/" + id + "/dev"]: S.device}, st === "resuelta" ? {["incidents/" + id + "/resolvedAt"]: Date.now(), ["incidents/" + id + "/resolution"]: resolution || ""} : {}));
W.help = obj => { const id = A.uid("h"); S.update({["help/" + id]: Object.assign({at:Date.now(), status:"pendiente"}, obj)}); return id; };
W.helpDone = (id, by) => S.update({["help/" + id + "/dev"]: S.device, ["help/" + id + "/status"]: "atendida", ["help/" + id + "/doneAt"]: Date.now(), ["help/" + id + "/doneBy"]: by || "Coordinación"});
W.survey = obj => { const id = A.uid("r"); return S.update({["surveys/" + id]: Object.assign({at:Date.now()}, obj)}); };

/* Recordatorio de pago con el detalle de lo vencido */
A.payReminder = sid => {
  const s = D().students[sid], a = C().account(sid);
  const items = a.overdue.length ? a.overdue : a.next ? [a.next] : [];
  if (!items.length) return null;
  const detail = items.map(i => "«" + i.n + "» (" + A.money(i.v - i.paid) + ", " + (i.status === "vencida" ? "venció el " : "vence el ") + A.fmtD(i.due) + ")").join(", ");
  return {trip:s.trip, sid, text:"Hola, " + A.first(s.guardian) + ": " + (a.overdue.length ? "tienes pendiente " : "te recordamos ") + detail + " del viaje de " + A.first(s.first) + ". Puedes pagar desde Puriy con Yape, tarjeta o transferencia.", from:(D().meta && D().meta.agency) || "Agencia", kind:"recordatorio"};
};
A.docReminder = sid => {
  const s = D().students[sid], dc = C().docState(sid);
  const miss = dc.list.filter(x => x.s === "falta" || x.s === "observado");
  if (!miss.length) return null;
  return {trip:s.trip, sid, text:"Hola, " + A.first(s.guardian) + ": falta completar " + miss.map(x => x.short + (x.s === "observado" ? " (observado)" : "")).join(", ") + " de " + A.first(s.first) + ". Súbelos desde Puriy en la sección Documentos.", from:(D().meta && D().meta.agency) || "Agencia", kind:"recordatorio"};
};
})();
