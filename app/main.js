/* Puriy · arranque, rutas, render, eventos, notificaciones en tiempo real y escáner QR con cámara. */
(function(){
"use strict";
const A = window.PA, P = A.P, S = A.S, V = A.V, M = A.M, W = A.W, UI = A.UI;
const $ = A.$, esc = A.esc, ic = A.ic;

/* ---------- rutas ---------- */
const PAGES = {resumen:["Resumen","Panel de control","home"], viajes:["Viajes","Gestión de viajes","trip"], pasajeros:["Pasajeros","Pasajeros","users"], documentos:["Documentos","Control documental","file"],
  finanzas:["Finanzas","Finanzas y cobranzas","wallet"], operacion:["Operación","Centro de operación","pin"], evaluacion:["Evaluación","Evaluación del servicio","star"], tarjetas:["Tarjetas QR","Tarjetas QR","qr"]};
const ROLES = {agencia:"Agencia", apoderado:"Apoderado", estudiante:"Estudiante", coordinador:"Coordinador", presentacion:"Presentación"};
function route(){
  let h = decodeURIComponent((location.hash || "").slice(1));
  if (/^scan-/.test(h)) h = "scan/" + h.slice(5);
  const p = h.split("/").filter(x => x !== "");
  let role = p[0] || "agencia";
  if (role === "padre") role = "apoderado";
  if (role === "demo") role = "presentacion";
  if (role === "agencia") return {role, page: PAGES[p[1]] ? p[1] : "resumen", arg: p[2]};
  return {role, arg: p[1]};
}
A.route = route;
A.go = h => { if (location.hash === h) render(); else location.hash = h; };

/* ---------- frescura (resaltar lo que acaba de llegar) ---------- */
const fresh = new Set();
A.isFresh = (tid, cp, sid) => fresh.has(tid + "|" + cp + "|" + sid);
function markFresh(tid, cp, sid){ const k = tid + "|" + cp + "|" + sid; fresh.add(k); setTimeout(() => fresh.delete(k), 2800); }

/* ---------- render ---------- */
let lastKey = "";
function render(){
  const r = route(), shell = $("#shell"), content = $("#content");
  const isAg = r.role === "agencia";
  shell.classList.toggle("noside", !isAg);
  $("#role").value = ROLES[r.role] ? r.role : "";
  const conn = $("#conn");
  conn.className = "conn " + (S.mode === "live" ? "live" : S.mode === "local" ? "local" : "");
  $("#conn-t").textContent = S.mode === "live" ? "En vivo" : S.mode === "local" ? "Modo local" : "Conectando…";
  conn.title = S.mode === "live" ? "Sincronizado con Firebase: los cambios se ven en todos los dispositivos." : S.reason || "";
  if (!A.D) { content.innerHTML = '<div class="empty" style="padding:80px 20px">Cargando Puriy…</div>'; return; }
  A.C = P.make(A.D);

  /* barra lateral y superior */
  const al = isAg ? V.alerts() : [];
  if (isAg) {
    let rev = 0, conc = 0; Object.values(A.D.docs || {}).forEach(d => Object.values(d).forEach(x => { if (x.s === "revision") rev++; }));
    Object.values(A.D.payments || {}).forEach(p => { if (p.status === "conciliar") conc++; });
    const opN = A.C.helpOpen().length + A.C.incidentsOf().filter(i => i.status === "abierta").length;
    const counts = {documentos:rev, finanzas:conc, operacion:opN};
    $("#nav").innerHTML = Object.entries(PAGES).map(([k, v]) => '<a href="#agencia/' + k + '" class="' + (r.page === k ? "on" : "") + '">' + ic[v[2]] + v[0] + (counts[k] ? '<span class="count">' + counts[k] + '</span>' : "") + '</a>').join("");
    $("#crumb").textContent = "Agencia / " + PAGES[r.page][0];
    $("#title").textContent = PAGES[r.page][1];
  } else {
    const t = {apoderado:"Portal de familia", estudiante:"Mi viaje", coordinador:"Coordinación del viaje", presentacion:"Demo en vivo", scan:"Registro de tarjeta QR", encuesta:"Encuesta"}[r.role] || "Puriy";
    $("#crumb").textContent = ROLES[r.role] || "";
    $("#title").textContent = t;
  }
  $("#bell").hidden = !isAg; $("#bell-n").textContent = al.length; $("#bell-n").hidden = !al.length;
  $(".search").hidden = !isAg;

  /* aviso de conexión */
  const banner = S.mode !== "local" ? "" : isAg || r.role === "presentacion" ? '<div class="banner"><b>Modo local.</b> ' + esc(S.reason) + ' Los cambios se guardan en este navegador y se sincronizan entre sus pestañas.</div>' : '<div class="banner small" title="' + esc(S.reason) + '"><b>Modo local:</b> los cambios no se comparten con otros dispositivos.</div>';

  /* contenido */
  let html = "", cls = "content";
  try {
    if (isAg) html = (V[r.page === "operacion" ? "operacion" : r.page] || V.resumen)(r.arg);
    else if (r.role === "apoderado") { if (r.arg && A.D.students[r.arg]) UI.who = r.arg; if (!A.D.students[UI.who]) UI.who = Object.keys(A.D.students)[0]; html = V.apoderado(UI.who); cls += " narrow"; }
    else if (r.role === "estudiante") { if (r.arg && A.D.students[r.arg]) UI.stu = r.arg; if (!A.D.students[UI.stu]) UI.stu = Object.keys(A.D.students)[0]; html = V.estudiante(UI.stu); cls += " mobile"; }
    else if (r.role === "coordinador") { html = V.coordinador(r.arg); cls += " mobile"; }
    else if (r.role === "presentacion") html = V.presentacion();
    else if (r.role === "scan") { html = V.scan(r.arg, UI.scanRes && UI.scanRes.h === location.hash ? UI.scanRes.res : null); cls += " mobile"; }
    else if (r.role === "encuesta") { html = V.encuesta(r.arg || A.activeTrip()); cls += " mobile"; }
    else html = V.resumen();
  } catch(e) { console.error(e); html = '<div class="card empty">Ocurrió un error al mostrar esta vista: ' + esc(e.message) + '</div>'; }

  /* conservar foco y scroll */
  const ae = document.activeElement, fid = ae && ae.id && content.contains(ae) ? ae.id : null, sel = fid && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
  const phone = $("#phone-screen"), phoneScroll = phone ? phone.scrollTop : 0;
  content.className = cls;
  content.innerHTML = banner + html;
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch(e) {} } }
  const ph = $("#phone-screen"); if (ph) ph.scrollTop = phoneScroll;
  const key = r.role + "/" + (r.page || "") + "/" + (r.arg || "");
  if (key !== lastKey) { window.scrollTo(0, 0); lastKey = key; $("#side").classList.remove("open"); }
  A.saveUI();
  A.renderModal(false);
  if (UI.pop) A.renderPop();
}
A.render = render;

/* ---------- diferencias entre versiones de datos → eventos ---------- */
function diff(a, b){
  const ev = []; if (!a || !b) return ev;
  const g = (o, ...ks) => ks.reduce((x, k) => x && x[k], o);
  Object.entries(b.scans || {}).forEach(([tid, cps]) => Object.entries(cps || {}).forEach(([cp, ss]) => Object.entries(ss || {}).forEach(([sid, x]) => { if (!g(a, "scans", tid, cp, sid)) ev.push({k:"scan", tid, cp:+cp.slice(2), sid, x}); })));
  Object.entries(b.payments || {}).forEach(([id, p]) => { const o = g(a, "payments", id); if (!o) ev.push({k:"pay", id, x:p}); else if (o.status !== p.status) ev.push({k:p.status === "confirmado" ? "conc" : "rej", id, x:p}); });
  Object.entries(b.help || {}).forEach(([id, h]) => { const o = g(a, "help", id); if (!o) ev.push({k:"help", id, x:h}); else if (o.status !== h.status) ev.push({k:"helpdone", id, x:h}); });
  Object.entries(b.incidents || {}).forEach(([id, i]) => { if (!g(a, "incidents", id)) ev.push({k:"inc", id, x:i}); });
  Object.entries(b.msgs || {}).forEach(([id, m]) => { if (!g(a, "msgs", id)) ev.push({k:"msg", id, x:m}); });
  Object.entries(b.surveys || {}).forEach(([id, s]) => { if (!g(a, "surveys", id)) ev.push({k:"survey", id, x:s}); });
  Object.entries(b.docs || {}).forEach(([sid, d]) => Object.entries(d || {}).forEach(([k, x]) => { const o = g(a, "docs", sid, k); if (!o || o.s !== x.s || o.at !== x.at) ev.push({k:"doc", sid, dk:k, x}); }));
  Object.entries(b.trips || {}).forEach(([tid, t]) => { const o = g(a, "trips", tid); if (o && o.cp !== t.cp) ev.push({k:"cp", tid, x:t}); if (o && o.status !== t.status) ev.push({k:"tstatus", tid, x:t}); });
  Object.entries(b.students || {}).forEach(([sid, s]) => { if (!g(a, "students", sid)) ev.push({k:"student", sid, x:s}); });
  return ev;
}
function notify(evs){
  if (!evs.length) return;
  const r = route(), D = A.D, C = A.C;
  const mine = e => e.x && e.x.dev && e.x.dev === S.device;
  const nm = sid => { const s = D.students[sid]; return s ? s.first + " " + A.first(s.last) : "Alumno"; };
  let bump = false, rang = false;
  const ring = urgent => { if (!rang) { A.ding(urgent); rang = true; } };
  evs.forEach(e => { if (e.k === "scan") { markFresh(e.tid, e.cp, e.sid); bump = true; } });
  const others = evs.filter(e => !mine(e));
  const famSid = r.role === "apoderado" ? UI.who : r.role === "presentacion" ? UI.presWho : null;
  if (famSid) {
    const s = D.students[famSid];
    (r.role === "presentacion" ? evs : others).forEach(e => {   // en el proyector, también los escaneos hechos aquí
      if (e.k === "scan" && e.sid === famSid) { const it = ((D.trips[e.tid] || {}).itin || [])[e.cp] || {}; A.toast(s.first + " · " + (it.what || "punto de control"), "QR escaneado " + A.hhmm(e.x.at) + " · " + (it.where || "").split(" · ")[0] + " · " + ((D.trips[e.tid] || {}).coord || ""), "ok", "qr"); ring(); }
      if (e.k === "msg" && s && e.x.trip === s.trip && (!e.x.sid || e.x.sid === famSid)) { A.toast(e.x.kind === "recordatorio" ? "Recordatorio de la agencia" : "Nuevo aviso", e.x.text, e.x.kind === "recordatorio" ? "sun" : "", "msg"); ring(); }
      if (e.k === "conc" && e.x.sid === famSid) A.toast("Pago confirmado", A.money(e.x.amount) + " · " + (e.x.concept || ""), "ok", "wallet");
      if (e.k === "rej" && e.x.sid === famSid) A.toast("Pago rechazado", "Revisa tu constancia de " + A.money(e.x.amount), "bad", "wallet");
      if (e.k === "doc" && e.sid === famSid && (e.x.s === "ok" || e.x.s === "observado")) A.toast(e.x.s === "ok" ? "Documento validado" : "Documento observado", (P.DOC_TYPES.find(d => d.k === e.dk) || {}).n + (e.x.note && e.x.s === "observado" ? " · " + e.x.note : ""), e.x.s === "ok" ? "ok" : "bad", "file");
    });
  } else if (r.role === "estudiante") {
    const s = D.students[UI.stu];
    others.forEach(e => {
      if (e.k === "msg" && s && e.x.trip === s.trip && !e.x.sid) { A.toast("Aviso de la coordinación", e.x.text, "", "msg"); ring(); }
      if (e.k === "helpdone" && e.x.sid === UI.stu) { A.toast("Te atendieron", (e.x.doneBy || "Coordinación") + " respondió a tu pedido de ayuda", "ok", "sos"); ring(); }
      if (e.k === "scan" && e.sid === UI.stu) A.toast("¡Registrado!", "Tu tarjeta QR fue escaneada", "ok", "qr");
    });
  } else if (r.role === "coordinador") {
    const tid = UI.coordTrip;
    others.forEach(e => {
      if (e.k === "help" && e.x.trip === tid) { A.toast(nm(e.x.sid) + " necesita ayuda", e.x.type + (e.x.text ? " · " + e.x.text : ""), "bad", "sos"); ring(true); }
      if (e.k === "inc" && e.x.trip === tid) A.toast("Incidencia reportada", e.x.type, "bad", "flag");
      if (e.k === "msg" && e.x.trip === tid && !e.x.sid) A.toast("Aviso enviado por la agencia", e.x.text, "", "msg");
    });
    const sc = others.filter(e => e.k === "scan" && e.tid === tid);
    if (sc.length === 1) A.toast(nm(sc[0].sid) + " registrado", "Desde otro dispositivo · " + A.hhmm(sc[0].x.at), "ok", "qr");
  } else if (r.role === "agencia") {
    const sc = others.filter(e => e.k === "scan");
    if (sc.length && sc.length <= 2) sc.forEach(e => { const it = ((D.trips[e.tid] || {}).itin || [])[e.cp] || {}; A.toast(nm(e.sid) + " · QR escaneado", (it.what || "") + " · " + A.hhmm(e.x.at), "ok", "qr"); });
    else if (sc.length > 2) A.toast(sc.length + " registros de asistencia", "Desde la coordinación", "ok", "qr");
    others.forEach(e => {
      if (e.k === "help") { A.toast(nm(e.x.sid) + " pidió ayuda", e.x.type + " · " + ((D.trips[e.x.trip] || {}).name || ""), "bad", "sos"); ring(true); }
      if (e.k === "pay") { A.toast("Pago recibido · " + A.money(e.x.amount), nm(e.x.sid) + " · " + e.x.method + (e.x.status === "conciliar" ? " · por conciliar" : ""), "ok", "wallet"); ring(); }
      if (e.k === "doc" && e.x.s === "revision") A.toast("Documento subido", nm(e.sid) + " · " + ((P.DOC_TYPES.find(d => d.k === e.dk) || {}).short || ""), "", "file");
      if (e.k === "inc") A.toast("Incidencia: " + e.x.type, (D.trips[e.x.trip] || {}).name || "", "bad", "flag");
      if (e.k === "survey") A.toast("Nueva evaluación " + "★".repeat(e.x.stars), (D.trips[e.x.trip] || {}).name || "", "sun", "star");
    });
  }
  if (bump) { const kb = $("#kboard"); if (kb) { kb.classList.remove("bump"); void kb.offsetWidth; kb.classList.add("bump"); } if (!rang && (r.role === "presentacion" || r.role === "coordinador")) ring(); }
}

/* ---------- escaneo desde la URL (#scan/<id>) ---------- */
function maybeScan(){
  const r = route();
  if (r.role !== "scan" || !A.D) return;
  if (UI.scanRes && UI.scanRes.h === location.hash) return;
  UI.scanRes = {h: location.hash, res: W.registerScan(r.arg, "qr")};
  render();
  if (UI.scanRes.res.status === "ok") { try { navigator.vibrate && navigator.vibrate(80); } catch(e) {} }
}

/* ---------- escáner con cámara ---------- */
let cam = null;
A.openCam = async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { A.toast("La cámara no está disponible", "Usa la app de cámara del celular para escanear la tarjeta.", "bad", "cam"); return; }
  const el = document.createElement("div");
  el.className = "cam";
  el.innerHTML = '<video playsinline muted></video><div class="frame"></div><div class="cam-bar"><p id="cam-msg">Apunta a la tarjeta QR del alumno</p><button class="btn btn-ghost" id="cam-close" type="button">Cerrar escáner</button></div>';
  document.body.appendChild(el);
  const video = el.querySelector("video");
  cam = {el, stream:null, timer:null, last:"", lastAt:0};
  el.querySelector("#cam-close").onclick = A.closeCam;
  try {
    cam.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}, audio:false});
    video.srcObject = cam.stream; await video.play();
  } catch(e) { A.closeCam(); A.toast("No se pudo abrir la cámara", "Revisa el permiso del navegador o usa la app de cámara.", "bad", "cam"); return; }
  let detect;
  if ("BarcodeDetector" in window) {
    try { const bd = new BarcodeDetector({formats:["qr_code"]}); detect = async () => { const r = await bd.detect(video); return r[0] && r[0].rawValue; }; } catch(e) {}
  }
  if (!detect) {
    if (!window.jsQR) await new Promise(res => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"; s.onload = res; s.onerror = res; document.head.appendChild(s); });
    const cv = document.createElement("canvas"), cx = cv.getContext("2d", {willReadFrequently:true});
    detect = async () => { if (!window.jsQR || !video.videoWidth) return null; const w = 480, h = Math.round(video.videoHeight / video.videoWidth * w); cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h); const r = jsQR(cx.getImageData(0, 0, w, h).data, w, h, {inversionAttempts:"dontInvert"}); return r && r.data; };
  }
  const tick = async () => {
    if (!cam) return;
    try {
      const txt = await detect();
      if (txt) {
        const m = /#scan[\/-]([\w-]+)/.exec(txt) || /^([\w-]+)$/.exec(txt);
        const sid = m && m[1];
        if (sid && !(sid === cam.last && Date.now() - cam.lastAt < 3500)) {
          cam.last = sid; cam.lastAt = Date.now();
          const res = W.registerScan(sid, "qr"), s = A.D.students[sid], msg = $("#cam-msg");
          const txtMsg = !s ? "Código no reconocido" : res.status === "ok" ? "✓ " + s.first + " " + A.first(s.last) + " registrado" : res.status === "dup" ? s.first + " ya estaba registrado (" + A.hhmm(res.at) + ")" : res.status === "notrip" ? "El viaje de " + s.first + " no está en curso" : res.msg;
          if (msg) msg.textContent = txtMsg;
          A.toast(txtMsg, s ? s.med || "" : "", res.status === "ok" ? "ok" : res.status === "dup" ? "sun" : "bad", "qr");
          if (res.status === "ok") { try { navigator.vibrate && navigator.vibrate(90); } catch(e) {} A.ding(); }
        }
      }
    } catch(e) {}
    if (cam) cam.timer = setTimeout(tick, 220);
  };
  tick();
};
A.closeCam = () => { if (!cam) return; clearTimeout(cam.timer); try { cam.stream && cam.stream.getTracks().forEach(t => t.stop()); } catch(e) {} cam.el.remove(); cam = null; };

/* ---------- impresión ---------- */
function printHtml(html){
  const root = $("#print"); root.innerHTML = html; root.className = "print-root";
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); root.className = ""; root.innerHTML = ""; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 60);
}

/* ---------- exportaciones ---------- */
function exportPax(){
  const C = A.C, D = A.D, rows = [["Participante","DNI","Viaje","Grado","Apoderado","Teléfono","Documentos validados","Total US$","Pagado US$","Vencido US$","Recargo US$","Ficha médica"]];
  V.pasajerosList().forEach(s => { const a = C.account(s.id), d = C.docState(s.id); rows.push([C.fullName(s), s.dni, (D.trips[s.trip] || {}).name, s.grade, s.guardian, s.phone, d.ok + "/4", a.total, a.paid, a.overdueAmt, s.recargo || 0, s.med]); });
  A.csv("puriy_pasajeros.csv", rows);
}
function exportDocs(){
  const C = A.C, D = A.D, rows = [["Participante","Apoderado","Teléfono","Viaje","Documento","Estado","Observación"]];
  V.docEntries().filter(x => x.d.s !== "ok").forEach(({s, d}) => rows.push([C.fullName(s), s.guardian, s.phone, (D.trips[s.trip] || {}).name, d.n, {revision:"Por validar", observado:"Observado", falta:"No entregado"}[d.s], d.note || ""]));
  A.csv("puriy_documentos_pendientes.csv", rows);
}
function exportFin(){
  const C = A.C, D = A.D, rows = [["Fecha","Participante","Viaje","Concepto","Medio","N.° operación","Monto US$","Estado"]];
  Object.values(D.payments || {}).filter(p => UI.f.fTrip === "all" || p.trip === UI.f.fTrip).sort((a,b) => b.at - a.at).forEach(p => rows.push([new Date(p.at).toLocaleString("es-PE"), C.fullName(D.students[p.sid]), (D.trips[p.trip] || {}).name, p.concept, p.method, p.op || "", p.amount, p.status]));
  A.csv("puriy_pagos.csv", rows);
}
function exportReport(){
  const C = A.C, rows = [["Viaje","Colegio","Salida","Estado","Inscritos","Cupo","Documentos %","Esperado US$","Recaudado US$","Cobranza %","Morosos","Vencido US$"]];
  C.trips().forEach(t => { const s = C.tripStats(t.id); rows.push([t.name, t.school, t.start, P.STATUS[t.status], s.n, t.cap, s.docsPct, s.expected, s.collected, s.collectPct, s.overdueN, s.overdueAmt]); });
  A.csv("puriy_reporte_viajes.csv", rows);
}

/* ---------- formularios ---------- */
function rowsOf(form, ed){ return [...form.querySelectorAll('.rows-ed[data-ed="' + ed + '"] .r')].map(r => { const o = {}; r.querySelectorAll("[data-c]").forEach(i => o[i.dataset.c] = i.value.trim()); return o; }); }
const FORMS = {
  trip(f){
    const fd = Object.fromEntries(new FormData(f)), tid = UI.modal.tid, old = tid ? A.D.trips[tid] : null;
    if (fd.end < fd.start) return A.toast("Revisa las fechas", "El retorno no puede ser antes de la salida.", "bad");
    const cuotas = rowsOf(f, "cuotas").filter(c => c.n && +c.v > 0).map(c => ({n:c.n, v:+c.v, due:c.due || fd.start}));
    const itin = rowsOf(f, "itin").filter(x => x.what).map(x => ({d:Math.max(1, +x.d || 1), t:x.t || "08:00", what:x.what, where:x.where || "", stamp:x.stamp || ""}));
    if (!cuotas.length) return A.toast("Agrega al menos una cuota", "", "bad");
    if (!itin.length) return A.toast("Agrega al menos un punto del itinerario", "", "bad");
    const obj = Object.assign({}, old || {cur:"US$", status:"preparacion", cp:0, created:Date.now()}, {
      name:fd.name.trim(), dest:fd.dest.trim(), school:fd.school.trim(), grade:fd.grade.trim(), icon:fd.icon, start:fd.start, end:fd.end, cap:+fd.cap, price:+fd.price,
      coord:fd.coord.trim(), coordPhone:fd.coordPhone.trim(), hotel:fd.hotel.trim(), meet:fd.meet.trim(), cuotas, itin});
    if (fd.status) obj.status = fd.status;
    if ((obj.cp || 0) >= itin.length) obj.cp = itin.length - 1;
    const id = tid || A.uid("t");
    W.saveTrip(id, obj); A.closeModal();
    A.toast(tid ? "Viaje actualizado" : "Viaje creado", obj.name + " · " + cuotas.length + " cuotas · " + itin.length + " puntos de control", "ok", "trip");
    if (!tid) A.go("#agencia/viajes/" + id);
  },
  student(f){
    const fd = Object.fromEntries(new FormData(f)), sid = UI.modal.sid, old = sid ? A.D.students[sid] : null;
    const tid = old ? old.trip : fd.trip;
    if (Object.entries(A.D.students).some(([k, s]) => s.dni === fd.dni && k !== sid)) return A.toast("DNI ya registrado", "Ya existe un participante con el DNI " + fd.dni + ".", "bad");
    if (!old && A.C.studentsOf(tid).length >= A.D.trips[tid].cap) return A.toast("Viaje lleno", "Aumenta el cupo del viaje o elige otro.", "bad");
    const base = {first:fd.first.trim(), last:fd.last.trim(), dni:fd.dni, grade:fd.grade.trim(), med:fd.med.trim() || "Sin alergias registradas", guardian:fd.guardian.trim(), rel:fd.rel, phone:fd.phone.trim()};
    if (old) { W.saveStudent(sid, Object.assign({}, old, base)); A.toast("Datos actualizados", base.first + " " + base.last, "ok", "users"); UI.modal = {type:"ficha", sid}; A.renderModal(true); return; }
    const fee = f.applyFee && f.applyFee.checked ? A.C.lateFee(tid) : 0, id = A.uid("s");
    W.saveStudent(id, Object.assign(base, {trip:tid, joined:P.iso(Date.now()), recargo:fee, created:Date.now()}));
    A.closeModal();
    A.toast("Participante registrado", base.first + " " + base.last + (fee ? " · recargo automático " + A.money(fee) : ""), "ok", "users");
  },
  import(f){
    const tid = f.trip.value, res = A.parseImport(f.csv.value, tid);
    if (!res.ok.length) { $("#imp-prev").innerHTML = '<div class="due bad"><span>' + (res.bad.join("<br>") || "No hay filas válidas.") + '</span></div>'; return; }
    const paths = {}, today = P.iso(Date.now()), fee = A.C.lateFee(tid);
    res.ok.forEach((s, i) => paths["students/" + A.uid("s") + i] = Object.assign(s, {trip:tid, grade:"", rel:"apoderado", med:"Sin alergias registradas", joined:today, recargo:fee, created:Date.now()}));
    S.update(paths); A.closeModal();
    A.toast(res.ok.length + " participantes importados", (res.bad.length ? res.bad.length + " filas omitidas · " : "") + (A.D.trips[tid] || {}).name, "ok", "users");
  },
  payAgency(f){
    const fd = Object.fromEntries(new FormData(f)), s = A.D.students[fd.sid];
    const d = P.parseIso(fd.date), now = new Date(), at = d + (now.getHours() * 60 + now.getMinutes()) * 6e4;
    W.pay({sid:fd.sid, trip:s.trip, amount:+fd.amount, method:fd.method, at, concept:fd.concept, status:fd.status, by:"agencia", op:fd.op || ""});
    A.closeModal(); A.toast("Pago registrado", A.C.fullName(s) + " · " + A.money(+fd.amount), "ok", "wallet");
  },
  payParent(f){
    const m = UI.modal, a = A.C.account(m.sid), s = A.D.students[m.sid], v = f.item.value;
    const open = a.items.filter(i => i.status !== "pagada" && i.status !== "validando");
    const it = v === "all" ? null : a.items[+v];
    const amount = v === "all" ? open.reduce((x, i) => x + i.v - i.paid, 0) : it.v - it.paid;
    const method = f.method.value, file = f.voucher && f.voucher.files[0];
    if (method === "Transferencia" && !file) return A.toast("Adjunta la constancia", "Sube la foto o PDF de tu transferencia.", "bad");
    const btn = $("#pp-go"); btn.disabled = true; btn.textContent = "Procesando…";
    setTimeout(() => {
      const status = method === "Transferencia" ? "conciliar" : "confirmado";
      const pid = W.pay({sid:m.sid, trip:s.trip, amount, method, concept: v === "all" ? "Saldo total" : it.n, status, by:"padre", op: (f.op && f.op.value) || String(Math.floor(1e5 + Math.random() * 9e5)), file: file ? file.name : ""});
      UI.modal.done = {pid, amount, status}; A.renderModal(true);
    }, 900);
  },
  docUp(f){
    const m = UI.modal, file = f.file.files[0]; if (!file) return;
    const paths = {["docs/" + m.sid + "/" + m.k]: {s:"revision", at:Date.now(), f:file.name.slice(0, 80), size:file.size}};
    if (f.med) paths["students/" + m.sid + "/med"] = f.med.value.trim() || "Sin alergias registradas";
    S.update(paths); A.closeModal(); A.toast("Documento enviado", "La agencia lo revisará y te avisará aquí.", "ok", "file");
  },
  docObs(f){
    const m = UI.modal, cur = (A.D.docs[m.sid] || {})[m.k] || {}, s = A.D.students[m.sid], dn = (P.DOC_TYPES.find(d => d.k === m.k) || {}).n;
    W.docSet(m.sid, m.k, Object.assign({}, cur, {s:"observado", note:f.note.value.trim(), reviewedAt:Date.now()}));
    W.msg({trip:s.trip, sid:m.sid, text:"Tu documento «" + dn + "» fue observado: " + f.note.value.trim() + " Vuelve a subirlo desde Documentos.", from:(A.D.meta || {}).agency || "Agencia", kind:"recordatorio"});
    A.closeModal(); A.toast("Documento observado", "Se avisó a la familia de " + s.first, "sun", "file");
  },
  incident(f){
    const fd = Object.fromEntries(new FormData(f));
    W.incident({trip:fd.trip, type:fd.type, desc:fd.desc.trim(), prio:fd.prio, by:fd.by.trim() || "Agencia", sid:fd.sid || ""});
    if (f.notify.checked) W.msg(Object.assign({trip:fd.trip, text:fd.type + ": " + fd.desc.trim(), from:fd.by.trim() || "Agencia", kind:"aviso"}, fd.sid ? {sid:fd.sid} : {}));   // con alumno: solo a su familia
    A.closeModal(); A.toast("Incidencia reportada", "La agencia y la coordinación ya la ven.", "bad", "flag");
  },
  resolve(f){ W.incidentStatus(UI.modal.id, "resuelta", f.resolution.value.trim()); A.closeModal(); A.toast("Incidencia resuelta", "", "ok", "check"); },
  message(f){
    const tid = f.trip.value, t = A.D.trips[tid], r = route();
    W.msg({trip:tid, text:f.text.value.trim(), from: r.role === "coordinador" ? (t.coord || "Coordinación") + " · coordinación" : (A.D.meta || {}).agency || "Agencia", kind:"aviso"});
    A.closeModal(); A.toast("Aviso enviado", A.C.studentsOf(tid).length + " familias lo reciben en su app", "ok", "send");
  },
  help(f){
    const sid = UI.modal.sid, s = A.D.students[sid], t = A.D.trips[s.trip];
    W.help({sid, trip:s.trip, type:f.type.value, text:f.text.value.trim(), cp:t.cp || 0});
    A.closeModal(); A.toast("Pedido de ayuda enviado", (t.coord || "La coordinación") + " ya recibió tu alerta", "bad", "sos");
  },
  survey(f){ const m = UI.modal, fd = Object.fromEntries(new FormData(f)); saveSurvey(m.trip, m.sid, m.role, fd); A.closeModal(); },
  "survey-public"(f){ const fd = Object.fromEntries(new FormData(f)); saveSurvey(f.dataset.trip, fd.sid, fd.role, fd); f.reset(); A.go("#" + (fd.role === "estudiante" ? "estudiante/" : "apoderado/") + fd.sid); }
};
function saveSurvey(trip, sid, role, fd){
  W.survey({trip, sid:sid || "", role:role || "apoderado", stars:+fd.stars || 5, org:+fd.org || 5, trans:+fd.trans || 5, hosp:+fd.hosp || 5, act:+fd.act || 5, comment:(fd.comment || "").trim().slice(0, 500)});
  A.toast("¡Gracias por tu evaluación!", "★".repeat(+fd.stars || 5), "ok", "star");
}

/* ---------- acciones por clic ---------- */
const ACT = {
  close(){ A.closeModal(); },
  "close-go"(){ A.closeModal(); return true; },
  "bg-close"(el, e){ if (e.target === el) A.closeModal(); },
  "confirm-ok"(){ const fn = UI.modal && UI.modal.onOk; A.closeModal(); fn && fn(); },
  menu(){ $("#side").classList.toggle("open"); },
  pop(){ UI.pop = !UI.pop; A.renderPop(); },
  "new-trip"(){ A.openModal("trip"); },
  "edit-trip"(el){ A.openModal("trip", {tid:el.dataset.trip}); },
  "trip-status"(el){
    const tid = el.dataset.trip, to = el.dataset.to, t = A.D.trips[tid];
    if (to === "finalizado") return A.confirm("Finalizar viaje", "Se cerrará la operación de <b>" + esc(t.name) + "</b>. Las familias podrán evaluar el viaje.", "Finalizar", () => { W.tripStatus(tid, to); A.toast("Viaje finalizado", t.name, "ok", "check"); });
    W.tripStatus(tid, to); A.toast("Viaje en curso", t.name + " · ya se pueden escanear las tarjetas QR", "ok", "trip");
  },
  "del-trip"(el){ const tid = el.dataset.trip; A.confirm("Eliminar viaje", "Se eliminará <b>" + esc(A.D.trips[tid].name) + "</b>. No tiene pasajeros.", "Eliminar", () => { W.deleteTrip(tid); A.toast("Viaje eliminado", "", "ok", "trash"); }, true); },
  "trip-pax"(el){ UI.f.pTrip = el.dataset.trip; UI.f.pState = "all"; UI.f.pSearch = ""; A.go("#agencia/pasajeros"); },
  "cuotas-auto"(){ const f = $("#modal form"); const c = A.autoCuotas(+f.price.value || 0, f.start.value || P.iso(Date.now())); f.querySelector('.rows-ed[data-ed="cuotas"]').innerHTML = c.map(A.cuotaRow).join(""); A.updCuotaSum($("#modal")); },
  "row-add"(el){ const box = $('#modal .rows-ed[data-ed="' + el.dataset.ed + '"]'); box.insertAdjacentHTML("beforeend", el.dataset.ed === "cuotas" ? A.cuotaRow({}) : A.itinRow({d:1})); A.updCuotaSum($("#modal")); },
  "row-del"(el){ const box = el.closest(".rows-ed"); if (box.children.length > 1) el.closest(".r").remove(); A.updCuotaSum($("#modal")); },
  "new-student"(el){ A.openModal("student", {trip: UI.f.pTrip !== "all" ? UI.f.pTrip : null}); },
  "edit-student"(el){ A.openModal("student", {sid:el.dataset.sid}); },
  "del-student"(el){ const sid = el.dataset.sid, s = A.D.students[sid]; A.confirm("Retirar del viaje", "Se eliminarán los datos, documentos, pagos y asistencia de <b>" + esc(A.C.fullName(s)) + "</b>. Esta acción no se puede deshacer.", "Retirar", () => { W.deleteStudent(sid); A.toast("Participante retirado", A.C.fullName(s), "ok", "trash"); }, true); },
  import(){ A.openModal("import", {trip: UI.f.pTrip !== "all" ? UI.f.pTrip : null}); },
  "export-pax"(){ exportPax(); A.toast("Exportado", "puriy_pasajeros.csv", "ok", "down"); },
  ficha(el){ A.openModal("ficha", {sid:el.dataset.sid}); },
  emer(el){ A.openModal("emer", {sid:el.dataset.sid}); },
  "doc-ok"(el){ const cur = (A.D.docs[el.dataset.sid] || {})[el.dataset.k] || {}; W.docSet(el.dataset.sid, el.dataset.k, Object.assign({}, cur, {s:"ok", note:"", reviewedAt:Date.now()})); A.toast("Documento validado", A.C.fullName(A.D.students[el.dataset.sid]), "ok", "check"); },
  "doc-obs"(el){ A.openModal("docObs", {sid:el.dataset.sid, k:el.dataset.k}); },
  "doc-remind"(el){ const m = A.docReminder(el.dataset.sid); if (!m) return A.toast("Sin pendientes", "", "ok"); W.msg(m); A.toast("Recordatorio enviado", "A " + A.D.students[el.dataset.sid].guardian, "ok", "send"); },
  "remind-docs-all"(){ const list = A.C.allStudents().filter(s => UI.f.dTrip === "all" || s.trip === UI.f.dTrip).map(s => A.docReminder(s.id)).filter(Boolean); A.confirm("Recordar documentos", "Se enviará un recordatorio a <b>" + list.length + " familias</b> con documentos faltantes u observados.", "Enviar", () => { W.msgs(list); A.toast(list.length + " recordatorios enviados", "Llegan a la app de cada familia", "ok", "send"); }); },
  "export-docs"(){ exportDocs(); A.toast("Exportado", "puriy_documentos_pendientes.csv", "ok", "down"); },
  "doc-up"(el){ A.openModal("docUp", {sid:el.dataset.sid, k:el.dataset.k}); },
  "new-pay"(el){ A.openModal("payAgency", {sid:el.dataset.sid}); },
  conc(el){ const p = A.D.payments[el.dataset.pid]; W.payStatus(el.dataset.pid, "confirmado"); A.toast("Pago conciliado", A.C.fullName(A.D.students[p.sid]) + " · " + A.money(p.amount), "ok", "check"); },
  "reject-pay"(el){ const pid = el.dataset.pid, p = A.D.payments[pid], s = A.D.students[p.sid]; A.confirm("Rechazar pago", "La transferencia de " + A.money(p.amount) + " de <b>" + esc(A.C.fullName(s)) + "</b> se marcará como rechazada y se avisará a la familia.", "Rechazar", () => { W.payStatus(pid, "rechazado"); W.msg({trip:p.trip, sid:p.sid, text:"No pudimos validar tu transferencia de " + A.money(p.amount) + " (" + (p.concept || "") + "). Revisa la constancia o comunícate con la agencia.", from:(A.D.meta || {}).agency, kind:"recordatorio"}); A.toast("Pago rechazado", "Se avisó a la familia", "sun", "x"); }, true); },
  "remind-pay"(el){ const m = A.payReminder(el.dataset.sid); if (!m) return A.toast("Sin deuda", "Esta familia está al día.", "ok"); W.msg(m); A.toast("Recordatorio enviado", "A " + A.D.students[el.dataset.sid].guardian + " por la app (y WhatsApp en producción)", "ok", "send"); },
  "remind-pay-all"(){ const list = A.C.allStudents().filter(s => (UI.f.fTrip === "all" || s.trip === UI.f.fTrip) && A.C.account(s.id).overdue.length).map(s => A.payReminder(s.id)).filter(Boolean); A.confirm("Recordar cuotas vencidas", "Se enviará un recordatorio con el detalle de su deuda a <b>" + list.length + " familias</b>.", "Enviar", () => { W.msgs(list); A.toast(list.length + " recordatorios enviados", "", "ok", "send"); }); },
  "export-fin"(){ exportFin(); A.toast("Exportado", "puriy_pagos.csv", "ok", "down"); },
  "export-report"(){ exportReport(); A.toast("Reporte exportado", "puriy_reporte_viajes.csv", "ok", "down"); },
  receipt(el){ A.openModal("receipt", {pid:el.dataset.pid}); },
  "parent-pay"(el){ A.openModal("payParent", {sid:el.dataset.sid, item:el.dataset.item}); },
  "print-modal"(){ const md = $("#modal .modal"); if (md) printHtml('<div class="modal" style="width:100%">' + md.innerHTML + '</div>'); },
  "print-qr"(){ const sh = $("#qr-sheet"); if (sh) printHtml('<div class="qr-sheet">' + sh.innerHTML + '</div>'); },
  "cp-next"(el){ const t = A.D.trips[el.dataset.trip]; W.setCp(el.dataset.trip, (t.cp || 0) + 1); },
  "cp-prev"(el){ const t = A.D.trips[el.dataset.trip]; W.setCp(el.dataset.trip, (t.cp || 0) - 1); },
  "cp-set"(el){ W.setCp(el.dataset.trip, +el.dataset.cp); },
  scan(el){
    const sid = el.dataset.sid, s = A.D.students[sid], res = W.registerScan(sid, route().role === "presentacion" ? "qr" : "manual");
    if (res.status === "ok") { if (route().role !== "presentacion") A.toast(s.first + " " + A.first(s.last) + " registrado", "Su familia recibió el aviso", "ok", "check"); }
    else if (res.status === "dup") A.toast(s.first + " ya estaba registrado", A.hhmm(res.at), "sun", "check");
    else if (res.status === "notrip") A.toast("El viaje no está en curso", "Inícialo para registrar asistencia.", "bad", "clock");
    if (el.dataset.close) A.closeModal();
  },
  unscan(el){ const s = A.D.students[el.dataset.sid]; A.confirm("Quitar registro", "¿Quitar el registro de <b>" + esc(A.C.fullName(s)) + "</b> en este punto de control?", "Quitar", () => W.unscan(el.dataset.trip, el.dataset.cp, el.dataset.sid), true); },
  "scan-all"(el){ const n = W.scanAll(el.dataset.trip); A.toast(n + " alumnos marcados", "Registro manual de asistencia", "ok", "check"); },
  "new-incident"(el){ A.openModal("incident", {trip:el.dataset.trip || A.activeTrip(), by:el.dataset.by || (route().role === "coordinador" ? "coord" : "")}); },
  "inc-follow"(el){ W.incidentStatus(el.dataset.id, "seguimiento"); A.toast("Incidencia en seguimiento", "", "sun", "flag"); },
  resolve(el){ A.openModal("resolve", {id:el.dataset.id}); },
  "new-msg"(el){ A.openModal("message", {trip:el.dataset.trip || A.activeTrip()}); },
  "msg-tpl"(el){ const ta = $("#modal textarea[name=text]"); if (ta) ta.value = el.dataset.t; },
  "help-done"(el){ const r = route(), h = A.D.help[el.dataset.id], t = A.D.trips[h.trip] || {}; W.helpDone(el.dataset.id, r.role === "coordinador" ? t.coord : "La agencia"); A.toast("Solicitud atendida", "El alumno ve la confirmación en su app", "ok", "check"); },
  help(el){ A.openModal("help", {sid:el.dataset.sid}); },
  survey(el){ A.openModal("survey", {trip:el.dataset.trip, sid:el.dataset.sid, role:el.dataset.role}); },
  "msgs-all"(){ UI.msgsAll = !UI.msgsAll; render(); },
  "coord-filter"(el){ UI.f.coordFilter = el.dataset.v; render(); },
  cam(){ A.openCam(); },
  "pres-who"(el){ UI.presWho = el.dataset.sid; render(); },
  "pres-reset"(){
    const s = A.D.students[UI.presWho]; if (!s) return; const tid = s.trip, t = A.D.trips[tid], cp = Math.min(2, (t.itin || []).length - 1), paths = {["trips/" + tid + "/cp"]: cp};
    ["mateo","valeria","diego","camila"].forEach(id => { for (let i = cp; i < (t.itin || []).length; i++) if (A.C.scansOf(tid, i)[id]) paths["scans/" + tid + "/cp" + i + "/" + id] = null; });
    S.update(paths); A.toast("Escena reiniciada", "Punto: " + ((t.itin || [])[cp] || {}).what, "ok", "refresh");
  },
  sound(){ UI.sound = !UI.sound; A.saveUI(); if (UI.sound) A.ding(); render(); },
  async "share-survey"(el){ const ok = await A.copy(el.dataset.link); A.toast(ok ? "Enlace copiado" : "Copia este enlace", el.dataset.link, "ok", "share"); },
  "reset-data"(){ A.confirm("Restaurar datos de ejemplo", "Se reemplazarán <b>todos</b> los viajes, pagos, documentos, escaneos y mensajes por los datos de ejemplo" + (S.mode === "live" ? " para todas las personas que usan la demo" : "") + ".", "Restaurar", () => { UI.scanRes = null; S.reset().then(() => A.toast("Datos restaurados", "Fechas recalculadas a partir de hoy", "ok", "refresh")).catch(() => A.toast("No se pudo restaurar", "Revisa la conexión o las reglas de Firebase.", "bad")); }, true); }
};

/* ---------- eventos ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (el && el.dataset.act === "bg-close") { if (e.target === el) { A.closeModal(); return; } }
  else if (el && ACT[el.dataset.act]) {
    if (el.dataset.act !== "close-go") e.preventDefault();
    ACT[el.dataset.act](el, e);
    return;
  }
  const go = e.target.closest("[data-go]");
  if (go && !e.target.closest("a,button")) { A.go(go.dataset.go); return; }
  const rad = e.target.closest("[data-radio] > button");
  if (rad) { const box = rad.parentElement; box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === rad)); const inp = box.parentElement.querySelector('input[name="' + box.dataset.radio + '"]'); if (inp) inp.value = rad.dataset.v; const form = rad.closest("form"); if (form) { form.querySelectorAll("[data-show]").forEach(x => x.hidden = x.dataset.show !== rad.dataset.v); } return; }
  const star = e.target.closest("[data-stars] > button");
  if (star) { const box = star.parentElement, v = +star.dataset.v; box.querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.v <= v)); const inp = box.parentElement.querySelector('input[name="' + box.dataset.stars + '"]'); if (inp) inp.value = v; return; }
  if (UI.pop && !e.target.closest("#pop") && !e.target.closest("#bell")) { UI.pop = false; A.renderPop(); }
  if ($("#side").classList.contains("open") && !e.target.closest("#side") && !e.target.closest(".menu")) $("#side").classList.remove("open");
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.f && t.tagName === "INPUT") { UI.f[t.dataset.f] = t.value; render(); return; }
  if (t.closest("#modal [data-form=trip]") && (t.name === "price" || t.dataset.c === "v")) A.updCuotaSum($("#modal"));
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.f && t.tagName === "SELECT") { UI.f[t.dataset.f] = t.value; if (t.dataset.f === "opTrip") return A.go("#agencia/operacion/" + t.value); if (t.dataset.f === "qrTrip") return A.go("#agencia/tarjetas/" + t.value); if (t.dataset.f === "evTrip") return A.go("#agencia/evaluacion/" + t.value); render(); return; }
  if (t.dataset.pick) { const k = t.dataset.pick; UI[k] = t.value; A.saveUI(); A.go("#" + ({who:"apoderado", stu:"estudiante", coordTrip:"coordinador"})[k] + "/" + t.value); return; }
  const form = t.closest("#modal form"); if (!form) return;
  if (form.dataset.form === "student" && t.name === "trip") A.updLate($("#modal"));
  if (form.dataset.form === "payAgency" && t.name === "sid") A.updConcepts($("#modal"));
  if (form.dataset.form === "payAgency" && t.name === "concept") { const o = t.selectedOptions[0]; if (o && o.dataset.v) form.amount.value = o.dataset.v; }
  if (form.dataset.form === "payParent" && t.name === "item") { UI.modal.item = t.value === "all" ? null : t.value; const a = A.C.account(UI.modal.sid); const amt = t.value === "all" ? a.items.filter(i => i.status !== "pagada" && i.status !== "validando").reduce((x, i) => x + i.v - i.paid, 0) : a.items[+t.value].v - a.items[+t.value].paid; $("#pp-amt").textContent = A.money(amt); $("#pp-sol").textContent = A.soles(amt); $("#pp-go").textContent = "Pagar " + A.money(amt); }
});
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form]; if (fn) fn(f);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (cam) A.closeCam(); else if (UI.modal) A.closeModal(); else if (UI.pop) { UI.pop = false; A.renderPop(); } return; }
  if ((e.target.closest && e.target.closest("input,textarea,select")) || e.metaKey || e.ctrlKey || e.altKey || UI.modal) return;
  if (route().role === "presentacion" && A.D) {
    const ids = ["mateo","valeria","diego","camila"], n = parseInt(e.key, 10);
    if (n >= 1 && n <= 4 && A.D.students[ids[n-1]]) W.registerScan(ids[n-1], "qr");
    if (e.key === "n" || e.key === "N") { const s = A.D.students[UI.presWho]; if (s) W.setCp(s.trip, (A.D.trips[s.trip].cp || 0) + 1); }
  }
});
$("#role").addEventListener("change", e => { const v = e.target.value; A.go("#" + (v === "agencia" ? "agencia/resumen" : v === "apoderado" ? "apoderado/" + UI.who : v === "estudiante" ? "estudiante/" + UI.stu : v === "coordinador" ? "coordinador/" + (UI.coordTrip || "") : v)); });
$("#gsearch").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.value.trim()) { UI.f.pSearch = e.target.value.trim(); UI.f.pTrip = "all"; UI.f.pState = "all"; e.target.value = ""; A.go("#agencia/pasajeros"); } });
window.addEventListener("hashchange", () => { UI.pop = false; A.renderPop(); if (UI.modal && !A.M[UI.modal.type].live) A.closeModal(); render(); maybeScan(); });
window.addEventListener("puriy:write-error", e => A.toast("No se pudo guardar en Firebase", (e.detail && e.detail.code) || "Revisa las reglas de la base de datos", "bad", "alert"));
setInterval(() => { const ae = document.activeElement; if (!UI.modal && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) render(); }, 60000);

/* ---------- arranque ---------- */
S.onChange(data => {
  const prev = A.D; A.D = data; A.C = P.make(data);
  if (UI.modal && UI.modal.type === "payParent" && !UI.modal.done) { /* no re-render del formulario de pago */ }
  const evs = diff(prev, data);
  render(); notify(evs); maybeScan();
});
render();
S.start();
})();
