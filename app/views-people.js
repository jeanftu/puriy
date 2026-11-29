/* Puriy · vistas de personas: apoderado, estudiante, coordinador, presentación, escaneo QR y encuesta pública. */
(function(){
"use strict";
const A = window.PA, P = A.P, V = A.V = A.V || {};
const esc = A.esc, ic = A.ic, money = A.money;
const CHECK = '<svg viewBox="0 0 10 10" width="10" height="10" fill="none"><path d="M2 5.3l2 2 4-4.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BIGCHECK = '<svg viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function picker(label, key, sel){
  return '<label class="picker"><span>' + label + '</span><select class="sel" data-pick="' + key + '">' + A.studentOpts(sel) + '</select></label>';
}
function tripTimeline(t, sid){
  const C = A.C, cp = t.cp || 0;
  return '<ol class="tl">' + (t.itin || []).map((it, i) => {
    const sc = C.scansOf(t.id, i)[sid];
    const done = !!sc, now = !done && t.status === "en_curso" && i === cp;
    const sub = sc ? esc(it.where) + " · QR escaneado" : now ? esc(it.where) + " · en curso" : t.status === "en_curso" && i < cp ? esc(it.where) + " · sin registro" : esc(it.where);
    return '<li class="' + (done ? "done" : now ? "now" : "pending") + (sc && A.isFresh(t.id, i, sid) ? " fresh" : "") + '"><time>' + (sc ? A.hhmm(sc.at) : "D" + it.d + " " + esc(it.t)) + '</time><span class="dot">' + (done ? CHECK : "") + '</span><div class="what"><b>' + esc(it.what) + '</b><span>' + sub + '</span></div><span></span></li>';
  }).join("") + '</ol>';
}
function stamps(t, sid){
  const C = A.C, list = (t.itin || []).map((it, i) => ({it, i})).filter(x => x.it.stamp);
  const got = list.filter(x => C.scansOf(t.id, x.i)[sid]).length;
  return '<section class="mcard"><div class="sec-h"><h3>Pasaporte de sellos</h3><span>' + got + ' de ' + list.length + ' sellos</span></div><div class="stamps">' + list.map(x => '<div class="stamp' + (C.scansOf(t.id, x.i)[sid] ? " got" : "") + '">' + esc(x.it.stamp) + '</div>').join("") + '</div></section>';
}
function hero(t, sub){
  const C = A.C, day = C.tripDay(t), d = P.daysBetween(Date.now(), P.parseIso(t.start));
  const badge = t.status === "en_curso" ? '<span class="live"><i></i>En viaje · día ' + day.n + '</span>' : t.status === "finalizado" ? '<span class="live" style="background:rgba(255,255,255,.18)">Finalizado</span>' : '<span class="live" style="background:rgba(224,159,62,.3)">Faltan ' + d + ' días</span>';
  return '<section class="hero"><div class="row-h"><div><small>' + esc(sub) + '</small><h3>' + esc(t.name) + '</h3><small>' + A.fmtRange(t.start, t.end) + ' · ' + esc((A.D.meta && A.D.meta.agency) || "") + '</small></div>' + badge + '</div></section>';
}

/* ---------- Apoderado ---------- */
V.apoderado = (sid, compact) => {
  const C = A.C, D = A.D, s = D.students[sid];
  if (!s) return '<div class="mcard empty">Selecciona un participante.</div>' + picker("Ver como familia de:", "who", "");
  const t = Object.assign({id:s.trip}, D.trips[s.trip]), a = C.account(sid), dc = C.docState(sid);
  const nm = A.first(s.first), msgs = C.msgsFor(s.trip, sid);
  const myS = C.surveysOf(s.trip).find(r => r.sid === sid && r.role === "apoderado");
  const where = t.status === "en_curso" || t.status === "finalizado"
    ? '<section class="mcard"><div class="sec-h"><h3>¿Dónde está ' + esc(nm) + '?</h3><span>Vía escaneo QR</span></div>' + tripTimeline(t, sid) + '</section>'
    : '<section class="mcard"><div class="sec-h"><h3>Antes del viaje</h3><span>Sale el ' + A.fmtD(t.start) + '</span></div>' +
      '<div class="due ' + (a.paid >= a.total ? "ok" : a.overdue.length ? "bad" : "idle") + '"><span>Pagos</span><b>' + (a.paid >= a.total ? "Completo" : a.pct + " % pagado") + '</b></div>' +
      '<div class="due ' + (dc.complete ? "ok" : dc.missing ? "warn" : "info") + '"><span>Documentos</span><b>' + dc.ok + ' de 4 validados</b></div>' +
      '<div class="due idle"><span>Tarjeta QR de ' + esc(nm) + '</span><b>' + (t.status === "preparacion" ? "Se entrega al embarcar" : "Activa") + '</b></div></section>';
  const items = a.items.map((it, i) => {
    const payBtn = (it.status === "vencida" || it.status === "porvencer" || it.status === "pendiente") && a.next && a.next.n === it.n ? '<button class="btn btn-sun btn-sm" data-act="parent-pay" data-sid="' + sid + '" data-item="' + i + '">Pagar</button>' : A.cuotaChip(it.status);
    return '<div class="doc"><div class="grow"><b>' + esc(it.n) + '</b><span>' + money(it.v) + ' · ' + (it.status === "pagada" ? "pagada" : "vence " + A.fmtD(it.due)) + '</span></div>' + payBtn + '</div>';
  }).join("");
  const docs = dc.list.map(d => '<div class="doc"><div class="grow"><b>' + esc(d.n) + '</b><span>' + (d.s === "ok" ? "Validado por la agencia" : d.s === "revision" ? "Subido " + A.fmtD(d.at) + " · en revisión" : d.s === "observado" ? esc(d.note || "Observado") : "Pendiente de subir") + '</span></div>' + (d.s === "ok" ? '<span class="chip ok">' + ic.check.replace('aria-hidden', 'width="13" height="13" aria-hidden') + '</span>' : d.s === "revision" ? '<span class="chip info">En revisión</span>' : '<button class="btn ' + (d.s === "observado" ? "btn-bad" : "btn-soft") + ' btn-sm" data-act="doc-up" data-sid="' + sid + '" data-k="' + d.k + '">' + (d.s === "observado" ? "Volver a subir" : "Subir") + '</button>') + '</div>').join("");
  const shown = A.UI.msgsAll ? msgs : msgs.slice(0, 3);
  const receipts = a.pays.filter(p => p.status !== "rechazado").slice(0, 4);
  const left = where +
    '<section class="mcard"><div class="sec-h"><h3>Mensajes</h3><span>' + msgs.length + ' de la agencia y la coordinación</span></div>' + (shown.map(m => '<div class="msg"><span class="ic ' + (m.kind === "recordatorio" ? "ic-bad" : "ic-sun") + '">' + (m.kind === "recordatorio" ? ic.wallet : ic.msg) + '</span><div>' + esc(m.text) + '<small>' + esc(m.from || "") + ' · ' + A.ago(m.at) + '</small></div></div>').join("") || '<p class="empty small">Sin mensajes por ahora.</p>') + (msgs.length > 3 ? '<button class="link" data-act="msgs-all">' + (A.UI.msgsAll ? "Ver menos" : "Ver los " + msgs.length + " mensajes") + '</button>' : "") + '</section>' +
    (t.itin && t.itin.some(x => x.stamp) ? stamps(t, sid) : "");
  const right =
    '<section class="mcard"><div class="sec-h"><h3>Cuotas</h3><span>' + a.items.filter(i => i.status === "pagada").length + ' de ' + a.items.length + ' pagadas</span></div>' +
      '<div class="split"><div><b style="font-family:var(--display);font-size:24px" class="num">' + money(a.paid) + '</b><br><span class="muted small">pagado de ' + money(a.total) + '</span></div><span class="chip ' + (a.overdue.length ? "bad" : a.paid >= a.total ? "ok" : "idle") + '">' + a.pct + ' %</span></div>' +
      '<div class="bar lg"><i style="width:' + a.pct + '%"></i></div>' +
      (a.overdue.length ? '<div class="due bad"><span>Tienes ' + a.overdue.length + ' cuota' + (a.overdue.length > 1 ? "s" : "") + ' vencida' + (a.overdue.length > 1 ? "s" : "") + '</span><b class="num">' + money(a.overdueAmt) + '</b></div>' : a.paid >= a.total ? '<div class="due ok"><span>Viaje pagado por completo</span><b>Al día</b></div>' : "") +
      (a.pend ? '<div class="due info"><span>Transferencia en validación</span><b class="num">' + money(a.pend) + '</b></div>' : "") +
      (s.recargo ? '<p class="small muted">Incluye recargo automático por inscripción tardía (' + money(s.recargo) + ').</p>' : "") +
      '<div class="docs">' + items + '</div>' +
      (receipts.length ? '<div class="sec-h" style="margin-top:4px"><h3 style="font-size:14px">Comprobantes</h3></div>' + receipts.map(p => '<div class="doc"><div class="grow"><b>' + esc(p.concept || "Pago") + ' · ' + money(p.amount) + '</b><span>' + A.dateTime(p.at) + ' · ' + esc(p.method) + '</span></div>' + (p.status === "confirmado" ? '<button class="link" data-act="receipt" data-pid="' + p.id + '">' + ic.down.replace('aria-hidden', 'width="15" height="15" aria-hidden') + '</button>' : A.payChip(p.status)) + '</div>').join("") : "") + '</section>' +
    '<section class="mcard"><div class="sec-h"><h3>Documentos</h3><span>' + (dc.complete ? "Todo en regla" : dc.ok + " de 4 validados") + '</span></div><div class="docs">' + docs + '</div></section>' +
    '<section class="mcard"><div class="sec-h"><h3>Datos del viaje</h3></div><div class="kv"><div><span>Coordinador(a)</span><b>' + esc(t.coord || "—") + '</b></div><div><span>Teléfono de emergencia</span><b><a href="tel:' + esc((t.coordPhone || "").replace(/\s/g, "")) + '">' + esc(t.coordPhone || "—") + '</a></b></div><div><span>Hospedaje</span><b>' + esc(t.hotel || "—") + '</b></div><div><span>Ficha médica</span><b>' + esc(s.med || "—") + '</b></div></div></section>' +
    (t.status !== "preparacion" ? '<section class="mcard"><div class="sec-h"><h3>¿Cómo va el viaje?</h3><span>Tu opinión mejora el servicio</span></div>' + (myS ? '<div class="due ok"><span>Gracias por evaluar el viaje</span><b>' + "★".repeat(myS.stars) + '</b></div>' : '<button class="btn btn-primary btn-block" data-act="survey" data-trip="' + s.trip + '" data-sid="' + sid + '" data-role="apoderado">' + ic.star + 'Evaluar el viaje</button>') + '</section>' : "");
  return '<div class="app-col">' + (compact ? "" : picker("Demo · ver como familia de:", "who", sid)) +
    '<div class="hello"><h2>Hola, ' + esc(A.first(s.guardian)) + '</h2><p>' + esc(C.fullName(s)) + ' · ' + esc(s.grade || "") + ' · ' + esc(t.school) + '</p></div>' + hero(t, "Viaje de promoción") +
    (compact ? left + right : '<div class="pgrid">' + '<div class="app-col">' + left + '</div><div class="app-col">' + right + '</div></div>') + '</div>';
};

/* ---------- Estudiante ---------- */
V.estudiante = (sid) => {
  const C = A.C, D = A.D, s = D.students[sid];
  if (!s) return picker("Ver como alumno:", "stu", "");
  const t = Object.assign({id:s.trip}, D.trips[s.trip]), cp = t.cp || 0, it = (t.itin || [])[cp] || {}, day = C.tripDay(t);
  const myHelp = Object.entries(D.help || {}).map(([id, h]) => Object.assign({id}, h)).filter(h => h.sid === sid).sort((a,b) => b.at - a.at)[0];
  const myS = C.surveysOf(s.trip).find(r => r.sid === sid && r.role === "estudiante");
  const msgs = C.msgsFor(s.trip, null).filter(m => !m.sid).slice(0, 2);
  const nextIt = (t.itin || [])[cp + 1];
  return '<div class="app-col">' + picker("Demo · ver como alumno:", "stu", sid) +
    '<div class="hello"><h2>¡Hola, ' + esc(s.first) + '! 👋</h2><p>' + (t.status === "en_curso" ? "Día " + day.n + " de " + day.len + " · hoy te espera un gran día." : t.status === "finalizado" ? "Tu viaje terminó. ¡Gracias por viajar con nosotros!" : "Tu viaje empieza el " + A.fmtD(t.start) + ".") + '</p></div>' + hero(t, s.grade + " · " + t.school) +
    (myHelp && myHelp.status === "pendiente" ? '<div class="due bad"><span><b>Pediste ayuda ' + A.ago(myHelp.at) + '.</b> La coordinadora ya fue avisada. Quédate donde estás.</span></div>' : myHelp && myHelp.doneAt && Date.now() - myHelp.doneAt < 36e5 ? '<div class="due ok"><span>' + esc(myHelp.doneBy || "La coordinadora") + ' atendió tu solicitud.</span></div>' : "") +
    (t.status === "en_curso" ? '<section class="mcard"><div class="sec-h"><h3>Ahora</h3><span>Punto ' + (cp + 1) + ' de ' + (t.itin || []).length + '</span></div><div class="due warn"><span><b>' + esc(it.what || "") + '</b><br>' + esc(it.where || "") + '</span><b>' + esc(it.t || "") + '</b></div>' + (C.scansOf(t.id, cp)[sid] ? '<div class="due ok"><span>Ya registraste tu llegada</span><b>' + A.hhmm(C.scansOf(t.id, cp)[sid].at) + '</b></div>' : '<div class="due idle"><span>Muestra tu QR a ' + esc(A.first(t.coord)) + ' para registrarte</span></div>') + (nextIt ? '<p class="small muted">Después: ' + esc(nextIt.what) + ' · día ' + nextIt.d + ', ' + esc(nextIt.t) + '</p>' : "") + '</section>' : "") +
    '<section class="mcard"><div class="sec-h"><h3>Mi tarjeta QR</h3><span>Muéstrala en cada punto de control</span></div><div class="qr-box">' + A.qrSvg(A.baseUrl() + "#scan/" + sid) + '</div></section>' +
    '<button class="sos" data-act="help" data-sid="' + sid + '">' + ic.sos.replace('aria-hidden', 'width="18" height="18" style="vertical-align:-3px;margin-right:6px" aria-hidden') + 'Necesito ayuda</button>' +
    '<section class="mcard"><div class="sec-h"><h3>Itinerario</h3><span>' + esc(t.dest || "") + '</span></div>' + tripTimeline(t, sid) + '</section>' +
    '<section class="mcard"><div class="sec-h"><h3>Información útil</h3></div><div class="list"><div class="row"><div class="grow"><b>Tu coordinador(a)</b><span>' + esc(t.coord || "") + ' · ' + esc(t.coordPhone || "") + '</span></div><a class="btn btn-soft btn-sm" href="tel:' + esc((t.coordPhone || "").replace(/\s/g, "")) + '">' + ic.phone + 'Llamar</a></div><div class="row"><div class="grow"><b>Punto de encuentro</b><span>' + esc(t.meet || it.where || "") + '</span></div></div><div class="row"><div class="grow"><b>Hospedaje</b><span>' + esc(t.hotel || "") + '</span></div></div><div class="row"><div class="grow"><b>Recomendación</b><span>Lleva agua, bloqueador y sigue al grupo.</span></div></div></div></section>' +
    (msgs.length ? '<section class="mcard"><div class="sec-h"><h3>Avisos</h3></div>' + msgs.map(m => '<div class="msg"><span class="ic ic-sun">' + ic.msg + '</span><div>' + esc(m.text) + '<small>' + A.ago(m.at) + '</small></div></div>').join("") + '</section>' : "") +
    (t.itin && t.itin.some(x => x.stamp) ? stamps(t, sid) : "") +
    (t.status !== "preparacion" ? (myS ? '<div class="due ok"><span>Ya evaluaste el viaje</span><b>' + "★".repeat(myS.stars) + '</b></div>' : '<button class="btn btn-primary btn-block btn-lg" data-act="survey" data-trip="' + s.trip + '" data-sid="' + sid + '" data-role="estudiante">' + ic.star + 'Evaluar mi experiencia</button>') : "") +
    '</div>';
};

/* ---------- Coordinador ---------- */
V.coordinador = (tidArg) => {
  const C = A.C, D = A.D, UI = A.UI;
  if (tidArg && D.trips[tidArg]) UI.coordTrip = tidArg;
  if (!UI.coordTrip || !D.trips[UI.coordTrip]) UI.coordTrip = A.activeTrip();
  const tid = UI.coordTrip, t = Object.assign({id:tid}, D.trips[tid]), cp = t.cp || 0, itin = t.itin || [], it = itin[cp] || {};
  const studs = C.studentsOf(tid).sort((a,b) => a.first.localeCompare(b.first)), scans = C.scansOf(tid, cp);
  const n = studs.filter(s => scans[s.id]).length, all = n >= studs.length && studs.length;
  const q = UI.f.coordSearch.trim().toLowerCase(), fl = UI.f.coordFilter;
  const demoIds = ["mateo","valeria","diego","camila"];
  const list = studs.filter(s => (!q || C.fullName(s).toLowerCase().includes(q)) && (fl === "todos" || (fl === "faltan" ? !scans[s.id] : !!scans[s.id])))
    .sort((a,b) => (demoIds.includes(b.id) ? 1 : 0) - (demoIds.includes(a.id) ? 1 : 0));
  const help = C.helpOpen(tid), inc = C.incidentsOf(tid).filter(i => i.status !== "resuelta");
  const rows = list.map(s => { const sc = scans[s.id]; const warn = /alerg|asma|inhal/i.test(s.med || ""); return '<div class="row' + (A.isFresh(tid, cp, s.id) ? " fresh" : "") + '"><span class="av">' + A.initials(s.first + " " + s.last) + '</span><div class="grow" data-act="emer" data-sid="' + s.id + '" style="cursor:pointer"><b>' + esc(C.fullName(s)) + '</b><span' + (warn && !sc ? ' style="color:var(--bad)"' : "") + '>' + (sc ? "Registrado " + A.hhmm(sc.at) + (sc.by === "manual" ? " · manual" : " · QR") : esc(s.med || "")) + '</span></div>' + (sc ? '<button class="btn btn-ok btn-sm" data-act="unscan" data-trip="' + tid + '" data-cp="' + cp + '" data-sid="' + s.id + '">✓ ' + A.hhmm(sc.at) + '</button>' : '<button class="btn btn-soft btn-sm" data-act="scan" data-sid="' + s.id + '"' + (t.status !== "en_curso" ? " disabled" : "") + '>Registrar</button>') + '</div>'; }).join("");
  return '<div class="app-col">' +
    '<label class="picker"><span>Viaje:</span><select class="sel" data-pick="coordTrip">' + A.tripOpts(tid) + '</select></label>' +
    (help.map(h => { const s = D.students[h.sid]; return '<div class="alert bad"><span style="flex:none;width:22px">' + ic.sos + '</span><div><b>' + esc(C.fullName(s)) + ' necesita ayuda</b>' + esc(h.type || "") + (h.text ? ' · «' + esc(h.text) + '»' : "") + ' · ' + A.ago(h.at) + '<br>' + esc(s ? s.med : "") + '</div><button class="btn btn-bad btn-sm act" data-act="help-done" data-id="' + h.id + '">Atendida</button></div>'; }).join("")) +
    (t.status !== "en_curso" ? '<section class="mcard"><div class="sec-h"><h3>' + esc(t.name) + '</h3>' + A.tripChip(t) + '</div><p class="muted small">' + (t.status === "preparacion" ? "El viaje aún no inicia. Inícialo para registrar embarques con las tarjetas QR." : "Este viaje ya terminó. Puedes revisar la asistencia de cada punto.") + '</p>' + (t.status === "preparacion" ? '<button class="btn btn-sun" data-act="trip-status" data-trip="' + tid + '" data-to="en_curso">Iniciar viaje</button>' : "") + '</section>' : "") +
    '<section class="mcard"><div class="sec-h"><h3>' + esc(t.coord || "Coordinación") + '</h3><span>' + esc(t.name) + '</span></div>' +
      '<div class="stepper"><button type="button" data-act="cp-prev" data-trip="' + tid + '" aria-label="Punto anterior"' + (cp === 0 || t.status !== "en_curso" ? " disabled" : "") + '>‹</button><div><span class="muted small">Punto de control ' + (cp + 1) + ' de ' + itin.length + ' · día ' + (it.d || 1) + ' ' + esc(it.t || "") + '</span><b>' + esc(it.what || "—") + '</b><span class="muted small">' + esc(it.where || "") + '</span></div><button type="button" data-act="cp-next" data-trip="' + tid + '" aria-label="Siguiente punto"' + (cp >= itin.length - 1 || t.status !== "en_curso" ? " disabled" : "") + '>›</button></div>' +
      '<div class="board' + (all ? " all" : "") + '" id="kboard"><span class="l">' + (all ? "Todos a bordo" : "A bordo") + '</span><span class="v num">' + n + ' / ' + studs.length + '</span><div class="bar"><i style="width:' + Math.round(n / Math.max(1, studs.length) * 100) + '%"></i></div></div>' +
      '<button class="btn btn-primary btn-lg btn-block" data-act="cam"' + (t.status !== "en_curso" ? " disabled" : "") + '>' + ic.cam + 'Escanear tarjeta QR</button>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn btn-soft" data-act="new-msg" data-trip="' + tid + '">' + ic.send + 'Aviso a familias</button><button class="btn btn-bad" data-act="new-incident" data-trip="' + tid + '" data-by="coord">' + ic.flag + 'Incidencia</button></div></section>' +
    '<section class="mcard stu-list"><div class="sec-h"><h3>Alumnos</h3><span>Toca un nombre para ver su ficha</span></div>' +
      '<div class="seg">' + [["faltan","Faltan (" + (studs.length - n) + ")"],["presentes","Presentes (" + n + ")"],["todos","Todos"]].map(o => '<button data-act="coord-filter" data-v="' + o[0] + '" class="' + (fl === o[0] ? "on" : "") + '">' + o[1] + '</button>').join("") + '</div>' +
      '<input class="inp" id="f-coordSearch" data-f="coordSearch" placeholder="Buscar alumno…" value="' + esc(UI.f.coordSearch) + '">' +
      '<div class="list">' + (rows || '<p class="empty">' + (fl === "faltan" ? "¡Todos registrados en este punto! 🎉" : "Sin resultados.") + '</p>') + '</div>' +
      (studs.length - n > 0 && t.status === "en_curso" ? '<button class="btn btn-ghost btn-block" data-act="scan-all" data-trip="' + tid + '">Marcar a los ' + (studs.length - n) + ' restantes como presentes</button>' : "") + '</section>' +
    (inc.length ? '<section class="mcard"><div class="sec-h"><h3>Incidencias abiertas</h3></div>' + inc.map(i => '<div class="row"><div class="grow"><b>' + esc(i.type) + '</b><span>' + esc(i.desc) + '</span></div><button class="btn btn-ok btn-sm" data-act="resolve" data-id="' + i.id + '">Resolver</button></div>').join("") + '</section>' : "") +
    '<section class="mcard"><div class="sec-h"><h3>Datos de demostración</h3></div><p class="small muted">Restaura viajes, pagos, documentos y escaneos de ejemplo. Afecta a todos los que usan la demo.</p><button class="btn btn-ghost" data-act="reset-data">' + ic.refresh + 'Restaurar datos de ejemplo</button></section>' +
    '</div>';
};

/* ---------- Presentación (proyector) ---------- */
V.presentacion = () => {
  const C = A.C, D = A.D, UI = A.UI, demo = ["mateo","valeria","diego","camila"].filter(id => D.students[id]);
  if (!demo.includes(UI.presWho)) UI.presWho = demo[0];
  const s = D.students[UI.presWho];
  if (!s) return '<div class="card empty">Restaura los datos de ejemplo para usar la presentación.</div>';
  const tid = s.trip, t = Object.assign({id:tid}, D.trips[tid]), cp = t.cp || 0, it = (t.itin || [])[cp] || {};
  const studs = C.studentsOf(tid), scans = C.scansOf(tid, cp), n = studs.filter(x => scans[x.id]).length, all = n >= studs.length;
  const st = C.tripStats(tid);
  const rows = demo.map(id => { const x = D.students[id], a = C.account(id), sc = scans[id]; return '<tr' + (A.isFresh(tid, cp, id) ? ' class="fresh"' : "") + '><td><b>' + esc(C.fullName(x)) + '</b><span class="sub">' + esc(x.grade) + '</span></td><td>' + A.accChip(a) + '</td><td>' + (C.docState(id).complete ? '<span class="chip ok">Completo</span>' : '<span class="chip warn">Pendiente</span>') + '</td><td>' + (sc ? '<span class="chip ok">✓ ' + A.hhmm(sc.at) + '</span>' : '<span class="chip idle">Pendiente</span>') + '</td></tr>'; }).join("");
  const sim = '<div class="sim"><span>Simular escaneo en «' + esc(it.what || "") + '»:</span>' + demo.map((id, i) => '<button class="btn ' + (scans[id] ? "btn-ok" : "btn-ghost") + ' btn-sm" data-act="scan" data-sid="' + id + '">' + (scans[id] ? "✓ " : (i + 1) + " · ") + esc(D.students[id].first) + '</button>').join("") + '<button class="btn btn-ghost btn-sm" data-act="cp-next" data-trip="' + tid + '">Siguiente punto ›</button><button class="btn btn-ghost btn-sm" data-act="pres-reset">Reiniciar escena</button><button class="btn btn-ghost btn-sm" data-act="sound">' + ic.sound + (UI.sound ? "Sonido activado" : "Activar sonido") + '</button></div>';
  return sim + '<div class="stage"><div><div class="phone"><span class="notch"></span><div class="screen" id="phone-screen">' + V.apoderado(UI.presWho, true) + '</div></div><div class="phone-pick"><span class="muted small" style="align-self:center">Ver como familia de:</span>' + demo.map(id => '<button data-act="pres-who" data-sid="' + id + '" class="' + (UI.presWho === id ? "on" : "") + '">' + esc(D.students[id].first) + '</button>').join("") + '</div></div>' +
    '<div style="display:flex;flex-direction:column;gap:16px;min-width:0"><div class="head" style="margin:0"><div><h2>Panel de la agencia</h2><p>' + esc((D.meta && D.meta.agency) || "") + ' · ' + esc(t.name) + ' · ' + esc(t.school) + '</p></div><span class="chip idle">Punto: ' + esc(it.what || "") + '</span></div>' +
      '<div class="grid" style="grid-template-columns:1.4fr 1fr 1fr 1fr"><div class="board' + (all ? " all" : "") + '" id="kboard"><span class="l">' + (all ? "Todos a bordo" : "A bordo ahora") + '</span><span class="v num">' + n + ' / ' + studs.length + '</span><div class="bar"><i style="width:' + Math.round(n / Math.max(1, studs.length) * 100) + '%"></i></div><span class="s">' + (all ? "Grupo completo" : "Faltan " + (studs.length - n)) + '</span></div>' +
      V.stat("Cuotas al día", (st.n - st.overdueN) + " / " + st.n, st.collectPct + " % cobrado", "wallet", "ic-ok") + V.stat("Documentos", st.docsPct + " %", "validados", "file", "ic-info") + V.stat("Recargos", money(C.studentsOf(tid).reduce((a, x) => a + (x.recargo || 0), 0)), "automáticos", "alert", "ic-sun") + '</div>' +
      '<div class="grid g-main"><div class="card"><div class="card-h"><div><h3>Tarjetas QR de la demo</h3><p>' + (studs.length - demo.length) + ' compañeros más registrados por la coordinadora</p></div></div><div class="tbl"><table><thead><tr><th>Alumno</th><th>Cuotas</th><th>Docs.</th><th>' + esc(it.what || "") + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Escaneos en vivo</h3></div><span class="chip ' + (A.S.mode === "live" ? "ok" : "warn") + '">' + (A.S.mode === "live" ? "En tiempo real" : "Modo local") + '</span></div><div class="card-b tight">' + V.activityList(V.activity(5, tid).filter(e => e.icon === "qr")) + '</div></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Alertas</h3></div></div><div class="card-b" style="display:flex;flex-direction:column;gap:8px">' + (V.alerts().filter(x => x.href.indexOf(tid) >= 0 || x.icon === "sos").slice(0, 3).map(V.alertRow).join("") || '<p class="empty">Sin alertas.</p>') + '</div></div></div></div>';
};

/* ---------- Resultado de escanear una tarjeta (#scan/<id>) ---------- */
V.scan = (sid, res) => {
  const C = A.C, D = A.D, s = D.students[sid];
  if (!s) return '<div class="app-col"><section class="mcard big-ok"><div class="ring bad">' + A.ic.x + '</div><h2>Tarjeta no reconocida</h2><p class="muted">Este código no pertenece a ningún alumno registrado.</p><a class="btn btn-primary" href="#coordinador">Ir a la vista del coordinador</a></section></div>';
  const t = Object.assign({id:s.trip}, D.trips[s.trip]), it = (t.itin || [])[res && res.cp != null ? res.cp : t.cp || 0] || {}, dc = C.docState(sid);
  let head;
  if (!res) head = '<div class="ring warn"></div><h2>Registrando a ' + esc(s.first) + '…</h2>';
  else if (res.status === "ok") head = '<div class="ring">' + BIGCHECK + '</div><h2>' + esc(C.fullName(s)) + ' registrado</h2><p class="muted">' + esc(it.what) + ' · ' + A.hhmm(res.at) + ' · su ' + esc(s.rel || "apoderado") + ' ' + esc(A.first(s.guardian)) + ' ya recibió el aviso</p>';
  else if (res.status === "dup") head = '<div class="ring warn">' + BIGCHECK + '</div><h2>' + esc(s.first) + ' ya estaba registrado</h2><p class="muted">' + esc(it.what) + ' · ' + A.hhmm(res.at) + '</p>';
  else if (res.status === "notrip") head = '<div class="ring warn">' + A.ic.clock + '</div><h2>El viaje no está en curso</h2><p class="muted">' + esc(t.name) + ' · ' + (t.status === "finalizado" ? "ya finalizó" : "sale el " + A.fmtD(t.start)) + '</p>';
  else head = '<div class="ring bad">' + A.ic.x + '</div><h2>No se pudo registrar</h2><p class="muted">' + esc(res.msg || "") + '</p>';
  return '<div class="app-col"><section class="mcard big-ok">' + head + '</section>' +
    '<section class="mcard"><div class="sec-h"><h3>Ficha de emergencia</h3><span>' + esc(s.grade || "") + '</span></div><div class="due ' + (/alerg|asma|inhal/i.test(s.med || "") ? "bad" : "idle") + '"><span><b>' + esc(s.med || "Sin datos médicos") + '</b><br>Contacto: ' + esc(s.guardian) + ' (' + esc(s.rel || "") + ') · <a href="tel:' + esc((s.phone || "").replace(/\s/g, "")) + '">' + esc(s.phone || "") + '</a></span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' + dc.list.map(d => '<span class="chip ' + (d.s === "ok" ? "ok" : "warn") + '">' + esc(d.short) + '</span>').join("") + '</div></section>' +
    '<a class="btn btn-primary btn-lg" href="#coordinador/' + s.trip + '">Volver a la vista del coordinador</a>' +
    (A.S.mode !== "live" ? '<p class="small muted" style="text-align:center">Modo local: este registro solo se ve en este navegador.</p>' : "") + '</div>';
};

/* ---------- Encuesta pública (#encuesta/<viaje>) ---------- */
V.encuesta = (tid) => {
  const C = A.C, D = A.D, t = D.trips[tid];
  if (!t) return '<div class="mcard empty">Encuesta no encontrada.</div>';
  return '<div class="app-col"><div class="hello"><h2>¿Cómo estuvo el viaje?</h2><p>' + esc(t.name) + ' · ' + esc(t.school) + '. Te toma un minuto.</p></div>' +
    '<form class="mcard" data-form="survey-public" data-trip="' + tid + '"><div class="field"><label>¿Quién responde?</label><div class="seg" data-radio="role"><button type="button" class="on" data-v="apoderado">Apoderado</button><button type="button" data-v="estudiante">Estudiante</button></div><input type="hidden" name="role" value="apoderado"></div>' +
    '<div class="field"><label>Participante</label><select name="sid" required>' + A.studentOpts("", tid) + '</select></div>' + V.surveyFields() +
    '<button class="btn btn-primary btn-lg" type="submit">Enviar evaluación</button></form></div>';
};
V.surveyFields = () => '<div class="field"><label>Calificación general</label><div class="stars" data-stars="stars">' + [1,2,3,4,5].map(i => '<button type="button" data-v="' + i + '" class="' + (i <= 5 ? "on" : "") + '" aria-label="' + i + ' estrellas">★</button>').join("") + '</div><input type="hidden" name="stars" value="5"></div>' +
  '<div class="form">' + P.DIMS.map(d => '<div class="field"><label>' + d.n + '</label><div class="stars sm" data-stars="' + d.k + '">' + [1,2,3,4,5].map(i => '<button type="button" data-v="' + i + '" class="on" aria-label="' + i + '">★</button>').join("") + '</div><input type="hidden" name="' + d.k + '" value="5"></div>').join("") + '</div>' +
  '<div class="field"><label>Comentario (opcional)</label><textarea name="comment" maxlength="500" placeholder="¿Qué te gustó? ¿Qué podemos mejorar?"></textarea></div>';
})();
