/* Puriy · vistas de la agencia: Resumen, Viajes, Pasajeros, Documentos, Finanzas, Operación, Evaluación y Tarjetas QR. */
(function(){
"use strict";
const A = window.PA, P = A.P, V = A.V = A.V || {};
const esc = A.esc, ic = A.ic, money = A.money;

function stat(label, value, foot, icon, tone){
  return '<div class="card stat"><div class="l"><span>' + label + '</span><span class="ic ' + (tone || "ic-teal") + '">' + (ic[icon] || "") + '</span></div><div class="v num">' + value + '</div><div class="s">' + foot + '</div></div>';
}
function pbar(pct, tone){ return '<div class="pbar"><div class="bar ' + (tone || "") + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div><small class="num">' + pct + ' %</small></div>'; }
V.stat = stat; V.pbar = pbar;

/* ---------- alertas y actividad ---------- */
V.alerts = () => {
  const C = A.C, D = A.D, out = [];
  C.helpOpen().forEach(h => { const s = D.students[h.sid]; out.push({sev:"bad", icon:"sos", title:(s ? A.first(s.first) + " " + A.first(s.last) : "Un alumno") + " pidió ayuda", text:(h.type || "Ayuda") + (h.text ? " · «" + h.text + "»" : "") + " · " + A.ago(h.at), href:"#agencia/operacion/" + h.trip, at:h.at}); });
  C.incidentsOf().filter(i => i.status !== "resuelta").forEach(i => out.push({sev:i.prio === "Alta" ? "bad" : "warn", icon:"flag", title:i.type, text:(D.trips[i.trip] || {}).name + " · " + (i.status === "abierta" ? "abierta" : "en seguimiento") + " · " + A.ago(i.at), href:"#agencia/evaluacion/" + i.trip, at:i.at}));
  let conc = 0, concAmt = 0; Object.values(D.payments || {}).forEach(p => { if (p.status === "conciliar") { conc++; concAmt += p.amount; } });
  C.trips().filter(t => t.status !== "finalizado").forEach(t => {
    const st = C.tripStats(t.id);
    if (st.overdueN) out.push({sev:"bad", icon:"wallet", title:"Cuotas vencidas · " + t.name, text:st.overdueN + " participante" + (st.overdueN > 1 ? "s" : "") + " deben " + money(st.overdueAmt), href:"#agencia/finanzas/" + t.id, at:0});
    if (t.status === "preparacion" && st.daysTo <= 30) {
      const miss = C.studentsOf(t.id).filter(s => C.docState(s.id).missing > 0).length;
      if (miss) out.push({sev:"warn", icon:"file", title:"Faltan documentos · " + t.name, text:miss + " participantes · sale en " + st.daysTo + " días", href:"#agencia/documentos/" + t.id, at:0});
    }
  });
  if (conc) out.push({sev:"warn", icon:"refresh", title:"Pagos por conciliar", text:conc + " transferencia" + (conc > 1 ? "s" : "") + " por " + money(concAmt) + " esperan revisión", href:"#agencia/finanzas", at:0});
  let rev = 0; Object.values(D.docs || {}).forEach(d => Object.values(d).forEach(x => { if (x.s === "revision") rev++; }));
  if (rev) out.push({sev:"info", icon:"file", title:"Documentos por validar", text:rev + " archivos subidos por las familias", href:"#agencia/documentos", at:0});
  return out;
};
V.alertRow = a => '<a class="alert ' + a.sev + '" href="' + a.href + '" style="text-decoration:none;color:inherit"><span class="ic" style="width:30px;height:30px;display:grid;place-items:center;flex:none">' + (ic[a.icon] || "") + '</span><div><b>' + esc(a.title) + '</b>' + esc(a.text) + '</div></a>';

V.activity = (limit, tripFilter) => {
  const D = A.D, C = A.C, ev = [];
  const nm = sid => { const s = D.students[sid]; return s ? A.first(s.first) + " " + A.first(s.last) : "—"; };
  const ok = tid => !tripFilter || tid === tripFilter;
  Object.values(D.payments || {}).forEach(p => { if (ok(p.trip)) ev.push({at:p.at, icon:"wallet", tone:"ic-ok", t:"<b>" + esc(nm(p.sid)) + "</b> · pago de " + money(p.amount) + " (" + esc(p.method) + ")" + (p.status === "conciliar" ? " · por conciliar" : "")}); });
  Object.entries(D.docs || {}).forEach(([sid, d]) => Object.entries(d).forEach(([k, x]) => { const s = D.students[sid]; if (s && ok(s.trip) && x.at) ev.push({at:x.at, icon:"file", tone:"ic-info", t:"<b>" + esc(nm(sid)) + "</b> · " + (P.DOC_TYPES.find(q => q.k === k) || {}).short + " " + (x.s === "ok" ? "validado" : x.s === "observado" ? "observado" : "subido")}); }));
  Object.entries(D.scans || {}).forEach(([tid, cps]) => { if (!ok(tid)) return; Object.entries(cps).forEach(([cp, ss]) => Object.entries(ss).forEach(([sid, x]) => { const it = ((D.trips[tid] || {}).itin || [])[+cp.slice(2)] || {}; ev.push({at:x.at, icon:"qr", tone:"ic-teal", t:"<b>" + esc(nm(sid)) + "</b> · " + esc(it.what || "punto de control")}); })); });
  C.incidentsOf(tripFilter).forEach(i => ev.push({at:i.at, icon:"flag", tone:"ic-bad", t:"Incidencia · <b>" + esc(i.type) + "</b>"}));
  Object.values(D.help || {}).forEach(h => { if (ok(h.trip)) ev.push({at:h.at, icon:"sos", tone:"ic-bad", t:"<b>" + esc(nm(h.sid)) + "</b> pidió ayuda"}); });
  Object.values(D.msgs || {}).forEach(m => { if (ok(m.trip)) ev.push({at:m.at, icon:"msg", tone:"ic-sun", t:(m.sid ? "Recordatorio a la familia de <b>" + esc(nm(m.sid)) + "</b>" : "Aviso a las familias · " + esc((D.trips[m.trip] || {}).name || ""))}); });
  C.surveysOf(tripFilter).forEach(r => ev.push({at:r.at, icon:"star", tone:"ic-sun", t:"Encuesta recibida · " + "★".repeat(r.stars)}));
  return ev.filter(e => e.at && e.at <= Date.now() + 6e4).sort((a,b) => b.at - a.at).slice(0, limit || 10);
};
V.activityList = list => list.length ? '<div class="list">' + list.map(e => '<div class="row"><span class="ic ' + e.tone + '">' + ic[e.icon] + '</span><div class="grow" style="font-size:12.5px">' + e.t + '<span style="display:block">' + A.ago(e.at) + '</span></div></div>').join("") + '</div>' : '<p class="empty">Sin actividad todavía.</p>';

/* ---------- Resumen ---------- */
V.resumen = () => {
  const C = A.C, D = A.D, trips = C.trips();
  const active = trips.filter(t => t.status !== "finalizado");
  let pax = 0, cap = 0, exp = 0, col = 0;
  active.forEach(t => { const s = C.tripStats(t.id); pax += s.n; cap += t.cap; exp += s.expected; col += s.collected; });
  const alerts = V.alerts();
  const pend = alerts.length;
  const ORD = {en_curso:0, preparacion:1, finalizado:2};
  const rows = trips.slice().sort((a,b) => ORD[a.status] - ORD[b.status] || P.parseIso(a.start) - P.parseIso(b.start)).map(t => { const s = C.tripStats(t.id); return '<tr class="click" data-go="#agencia/viajes/' + t.id + '"><td style="min-width:190px"><div class="person"><span class="av" style="border-radius:10px;font-size:18px">' + (t.icon || "🧭") + '</span><div><b class="nowrap">' + esc(t.name) + '</b><span class="sub">' + esc(t.school) + ' · ' + A.fmtRange(t.start, t.end) + '</span></div></div></td><td class="num nowrap"><b>' + s.n + '</b> / ' + t.cap + '</td><td>' + pbar(s.docsPct) + '</td><td>' + pbar(s.collectPct, "ok") + '</td><td>' + A.tripChip(t) + '</td></tr>'; }).join("");
  const upcoming = trips.filter(t => t.status === "preparacion").sort((a,b) => P.parseIso(a.start) - P.parseIso(b.start));
  const coll = active.map(t => { const s = C.tripStats(t.id); return '<div style="display:flex;flex-direction:column;gap:6px;padding:10px 0;border-bottom:1px solid var(--line-2)"><div class="split"><b style="font-size:13px">' + esc(t.name) + '</b><span class="small num"><b>' + money(s.collected) + '</b> <span class="muted">de ' + money(s.expected) + '</span></span></div><div class="bar lg ok"><i style="width:' + s.collectPct + '%"></i></div><div class="split small muted"><span>' + s.full + ' de ' + s.n + ' pagaron todo</span><span>' + (s.overdueN ? '<span class="neg">' + s.overdueN + ' con cuotas vencidas</span>' : "Sin morosidad") + '</span></div></div>'; }).join("");
  return '<div class="head"><div><h2>' + A.greeting() + ' 👋</h2><p>Así va la operación de ' + esc((D.meta && D.meta.agency) || "tu agencia") + ' hoy, ' + A.fmtDL(Date.now()) + '.</p></div><div class="actions"><button class="btn btn-ghost" data-act="export-report">' + ic.down + 'Exportar reporte</button><button class="btn btn-primary" data-act="new-trip">' + ic.plus + 'Crear viaje</button></div></div>' +
    '<div class="grid g4">' +
      stat("Viajes activos", active.length, trips.filter(t => t.status === "en_curso").length + " en curso · " + upcoming.length + " en preparación", "trip") +
      stat("Pasajeros inscritos", pax, '<span class="pos">' + Math.round(pax / Math.max(1, cap) * 100) + ' %</span> de ocupación (' + cap + ' cupos)', "users", "ic-info") +
      stat("Cobranza acumulada", money(col), '<span class="pos">' + Math.round(col / Math.max(1, exp) * 100) + ' %</span> de ' + money(exp) + ' esperado', "wallet", "ic-sun") +
      stat("Pendientes por atender", pend, pend ? '<span class="neg">Requieren atención</span>' : '<span class="pos">Todo en orden</span>', "alert", "ic-bad") +
    '</div>' +
    '<div class="grid g-main mt">' +
      '<div class="card"><div class="card-h"><div><h3>Viajes</h3><p>Ocupación, documentos y cobranza de cada grupo</p></div><a class="link" href="#agencia/viajes">Ver todos →</a></div><div class="tbl"><table><thead><tr><th>Viaje</th><th>Pasajeros</th><th>Documentos</th><th>Cobranza</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Alertas y pendientes</h3><p>Se calculan solas a partir de los datos</p></div><span class="chip ' + (pend ? "warn" : "ok") + '">' + pend + ' activas</span></div><div class="card-b" style="display:flex;flex-direction:column;gap:8px">' + (alerts.length ? alerts.slice(0, 7).map(V.alertRow).join("") : '<p class="empty">Sin alertas. Todo está al día.</p>') + '</div></div>' +
    '</div>' +
    '<div class="grid g3 mt">' +
      '<div class="card"><div class="card-h"><div><h3>Cobranza por viaje</h3><p>Pagos confirmados frente a lo esperado</p></div><a class="link" href="#agencia/finanzas">Finanzas →</a></div><div class="card-b tight">' + (coll || '<p class="empty">Sin viajes activos.</p>') + '</div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Próximas salidas</h3><p>Grupos en preparación</p></div></div><div class="card-b tight"><div class="list">' + (upcoming.map(t => { const s = C.tripStats(t.id); return '<div class="row clickable" data-go="#agencia/viajes/' + t.id + '"><div class="grow"><b>' + esc(t.name) + '</b><span>' + esc(t.school) + ' · ' + s.n + ' pasajeros</span></div><div style="text-align:right;font-size:12px"><b>' + A.fmtD(t.start) + '</b><br><span class="muted">en ' + s.daysTo + ' días</span></div></div>'; }).join("") || '<p class="empty">No hay salidas programadas.</p>') + '</div></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Actividad reciente</h3><p>En tiempo real desde todas las vistas</p></div></div><div class="card-b tight">' + V.activityList(V.activity(7)) + '</div></div>' +
    '</div>';
};

/* ---------- Viajes ---------- */
V.viajes = (focus) => {
  const C = A.C, trips = C.trips().sort((a,b) => ({en_curso:0, preparacion:1, finalizado:2}[a.status] - {en_curso:0, preparacion:1, finalizado:2}[b.status]) || P.parseIso(a.start) - P.parseIso(b.start));
  const cards = trips.map(t => {
    const s = C.tripStats(t.id), day = C.tripDay(t);
    const next = t.status === "preparacion" ? '<button class="btn btn-soft btn-sm" data-act="trip-status" data-trip="' + t.id + '" data-to="en_curso">Iniciar viaje</button>' : t.status === "en_curso" ? '<a class="btn btn-soft btn-sm" href="#agencia/operacion/' + t.id + '">' + ic.pin + 'Operación</a><button class="btn btn-ghost btn-sm" data-act="trip-status" data-trip="' + t.id + '" data-to="finalizado">Finalizar</button>' : '<a class="btn btn-soft btn-sm" href="#agencia/evaluacion/' + t.id + '">' + ic.star + 'Evaluación</a>';
    return '<div class="card trip-card' + (focus === t.id ? " fresh" : "") + '" id="trip-' + t.id + '"><div class="trip-art"><span class="emo">' + (t.icon || "🧭") + '</span>' + A.tripChip(t) + '</div><div class="card-b">' +
      '<div><h3>' + esc(t.name) + '</h3><p class="muted small">' + esc(t.school) + ' · ' + esc(t.grade || "") + ' · ' + esc(t.dest || "") + '</p></div>' +
      '<div class="trip-meta"><div><span>Fechas</span><b>' + A.fmtRange(t.start, t.end) + '</b></div><div><span>' + (t.status === "en_curso" ? "Hoy" : t.status === "finalizado" ? "Duración" : "Salida") + '</span><b>' + (t.status === "en_curso" ? "Día " + day.n + " de " + day.len : t.status === "finalizado" ? day.len + " días" : "en " + s.daysTo + " días") + '</b></div>' +
      '<div><span>Coordinador(a)</span><b>' + esc(t.coord || "Por asignar") + '</b></div><div><span>Precio por alumno</span><b>' + money(t.price) + '</b></div>' +
      '<div><span>Pasajeros</span><b>' + s.n + ' / ' + t.cap + '</b></div><div><span>Cuotas</span><b>' + (t.cuotas || []).length + ' · ' + s.full + ' pagaron todo</b></div></div>' +
      '<div><div class="split small muted"><span>Documentos</span></div>' + pbar(s.docsPct) + '<div class="split small muted" style="margin-top:6px"><span>Cobranza</span></div>' + pbar(s.collectPct, "ok") + '</div>' +
      '<div class="trip-foot"><button class="btn btn-ghost btn-sm" data-act="trip-pax" data-trip="' + t.id + '">' + ic.users + 'Pasajeros</button><button class="btn btn-ghost btn-sm" data-act="edit-trip" data-trip="' + t.id + '">' + ic.edit + 'Editar</button><a class="btn btn-ghost btn-sm" href="#agencia/tarjetas/' + t.id + '">' + ic.qr + 'QR</a>' + next + '</div>' +
    '</div></div>';
  }).join("");
  return '<div class="head"><div><h2>Gestión de viajes</h2><p>Paquetes, fechas, aforo, plan de cuotas, itinerario y coordinadores en un solo lugar.</p></div><div class="actions"><button class="btn btn-primary" data-act="new-trip">' + ic.plus + 'Nuevo viaje</button></div></div>' +
    '<div class="grid g3">' + (cards || '<div class="card empty">Aún no hay viajes. Crea el primero.</div>') + '</div>';
};

/* ---------- Pasajeros ---------- */
V.pasajerosList = () => {
  const C = A.C, f = A.UI.f, q = f.pSearch.trim().toLowerCase();
  return C.allStudents().filter(s => {
    if (f.pTrip !== "all" && s.trip !== f.pTrip) return false;
    if (q && !(C.fullName(s).toLowerCase().includes(q) || s.dni.includes(q) || (s.guardian || "").toLowerCase().includes(q))) return false;
    if (f.pState !== "all") {
      const a = C.account(s.id), d = C.docState(s.id);
      if (f.pState === "vencida" && !a.overdue.length) return false;
      if (f.pState === "pagado" && a.paid < a.total) return false;
      if (f.pState === "docs" && d.complete) return false;
      if (f.pState === "recargo" && !s.recargo) return false;
    }
    return true;
  }).sort((a,b) => (a.trip + a.last).localeCompare(b.trip + b.last));
};
V.pasajeros = () => {
  const C = A.C, D = A.D, f = A.UI.f, list = V.pasajerosList();
  const rows = list.slice(0, 250).map(s => {
    const a = C.account(s.id), d = C.docState(s.id), t = D.trips[s.trip] || {};
    return '<tr class="click" data-act="ficha" data-sid="' + s.id + '"><td><div class="person"><span class="av">' + A.initials(s.first + " " + s.last) + '</span><div><b>' + esc(C.fullName(s)) + '</b><span class="sub">' + esc(s.grade || "") + (s.recargo ? ' · <span style="color:var(--sun-ink)">recargo ' + money(s.recargo) + '</span>' : "") + '</span></div></div></td>' +
      '<td class="num">' + esc(s.dni) + '</td><td>' + esc(t.name || "—") + '</td><td>' + esc(s.guardian) + '<span class="sub">' + esc(s.phone || "") + '</span></td>' +
      '<td>' + (d.complete ? '<span class="chip ok">Completo</span>' : d.revision ? '<span class="chip info">' + d.ok + '/4 · por validar</span>' : '<span class="chip warn">' + d.ok + '/4</span>') + '</td><td>' + A.accChip(a) + '</td><td><button class="link" data-act="ficha" data-sid="' + s.id + '">Ficha →</button></td></tr>';
  }).join("");
  return '<div class="head"><div><h2>Pasajeros</h2><p>Participantes, apoderados, documentos y estado de cuenta de cada inscripción.</p></div><div class="actions"><button class="btn btn-ghost" data-act="import">' + ic.up + 'Importar lista</button><button class="btn btn-ghost" data-act="export-pax">' + ic.down + 'Exportar</button><button class="btn btn-primary" data-act="new-student">' + ic.plus + 'Registrar pasajero</button></div></div>' +
    '<div class="toolbar"><input class="inp grow" id="f-pSearch" data-f="pSearch" placeholder="Buscar por nombre, DNI o apoderado…" value="' + esc(f.pSearch) + '">' +
    '<select class="sel" data-f="pTrip">' + A.tripOpts(f.pTrip, true) + '</select>' +
    '<select class="sel" data-f="pState">' + [["all","Todos los estados"],["vencida","Con cuotas vencidas"],["pagado","Pagado al 100 %"],["docs","Documentos incompletos"],["recargo","Con recargo por inscripción tardía"]].map(o => '<option value="' + o[0] + '"' + (f.pState === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("") + '</select>' +
    '<span class="sp"></span><span class="chip idle">' + list.length + ' participantes</span></div>' +
    '<div class="card"><div class="tbl"><table><thead><tr><th>Participante</th><th>DNI</th><th>Viaje</th><th>Apoderado</th><th>Documentos</th><th>Estado de cuenta</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="7"><div class="empty">No se encontraron participantes con esos filtros.</div></td></tr>') + '</tbody></table></div></div>';
};

/* ---------- Documentos ---------- */
V.docEntries = () => {
  const C = A.C, f = A.UI.f, q = f.dSearch.trim().toLowerCase(), out = [];
  C.allStudents().forEach(s => {
    if (f.dTrip !== "all" && s.trip !== f.dTrip) return;
    if (q && !C.fullName(s).toLowerCase().includes(q)) return;
    C.docState(s.id).list.forEach(d => {
      if (f.dType !== "all" && d.k !== f.dType) return;
      if (f.dStatus === "pend" && d.s === "ok") return;
      if (f.dStatus !== "all" && f.dStatus !== "pend" && d.s !== f.dStatus) return;
      out.push({s, d});
    });
  });
  const ord = {revision:0, observado:1, falta:2, ok:3};
  return out.sort((a,b) => ord[a.d.s] - ord[b.d.s] || (b.d.at || 0) - (a.d.at || 0));
};
V.documentos = () => {
  const C = A.C, D = A.D, f = A.UI.f, list = V.docEntries();
  const scope = C.allStudents().filter(s => f.dTrip === "all" || s.trip === f.dTrip);
  const all = scope.map(s => C.docState(s.id));
  const tot = all.length * 4, ok = all.reduce((a, d) => a + d.ok, 0), rev = all.reduce((a, d) => a + d.revision, 0);
  const byType = P.DOC_TYPES.map(dt => { const n = all.filter(d => d.list.find(x => x.k === dt.k).s === "ok").length; return {dt, pct: all.length ? Math.round(n / all.length * 100) : 0}; });
  const missStudents = scope.filter(s => C.docState(s.id).missing > 0).length;
  const rows = list.slice(0, 300).map(({s, d}) => {
    const t = D.trips[s.trip] || {};
    const act = d.s === "revision" ? '<button class="btn btn-ok btn-sm" data-act="doc-ok" data-sid="' + s.id + '" data-k="' + d.k + '">' + ic.check + 'Validar</button> <button class="btn btn-bad btn-sm" data-act="doc-obs" data-sid="' + s.id + '" data-k="' + d.k + '">Observar</button>'
      : d.s === "falta" || d.s === "observado" ? '<button class="btn btn-soft btn-sm" data-act="doc-remind" data-sid="' + s.id + '">' + ic.send + 'Recordar</button>' : '<span class="muted small">Validado ' + (d.at ? A.fmtD(d.at) : "") + '</span>';
    return '<tr><td><button class="link" style="font-size:13px;color:var(--ink);text-align:left" data-act="ficha" data-sid="' + s.id + '"><b>' + esc(C.fullName(s)) + '</b></button><span class="sub">' + esc(s.guardian) + '</span></td><td>' + esc(d.n) + (d.f ? '<span class="sub">' + esc(d.f) + '</span>' : "") + (d.note && d.s === "observado" ? '<span class="sub" style="color:var(--bad)">' + esc(d.note) + '</span>' : "") + '</td><td>' + esc(t.name || "") + '</td><td class="nowrap">' + (d.at ? A.dateTime(d.at) : "—") + '</td><td>' + A.docChip(d.s) + '</td><td class="nowrap">' + act + '</td></tr>';
  }).join("");
  return '<div class="head"><div><h2>Control documental</h2><p>Las familias suben sus documentos desde la app; aquí se validan u observan antes del cierre de inscripción.</p></div><div class="actions"><button class="btn btn-ghost" data-act="export-docs">' + ic.down + 'Descargar pendientes</button><button class="btn btn-soft" data-act="remind-docs-all"' + (missStudents ? "" : " disabled") + '>' + ic.send + 'Recordar a ' + missStudents + ' familias</button></div></div>' +
    '<div class="grid g-side"><div style="min-width:0"><div class="toolbar"><input class="inp grow" id="f-dSearch" data-f="dSearch" placeholder="Buscar participante…" value="' + esc(f.dSearch) + '">' +
      '<select class="sel" data-f="dTrip">' + A.tripOpts(f.dTrip, true) + '</select>' +
      '<select class="sel" data-f="dStatus">' + [["pend","Pendientes (todo menos validados)"],["revision","Por validar"],["observado","Observados"],["falta","No entregados"],["ok","Validados"],["all","Todos"]].map(o => '<option value="' + o[0] + '"' + (f.dStatus === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("") + '</select>' +
      '<select class="sel" data-f="dType"><option value="all">Todos los documentos</option>' + P.DOC_TYPES.map(d => '<option value="' + d.k + '"' + (f.dType === d.k ? " selected" : "") + '>' + d.short + '</option>').join("") + '</select></div>' +
      '<div class="card"><div class="tbl"><table><thead><tr><th>Participante</th><th>Documento</th><th>Viaje</th><th>Fecha de carga</th><th>Estado</th><th>Acción</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6"><div class="empty">No hay documentos con ese filtro.</div></td></tr>') + '</tbody></table></div>' + (list.length > 300 ? '<p class="empty small">Mostrando 300 de ' + list.length + '. Usa los filtros.</p>' : "") + '</div></div>' +
    '<aside class="card card-b" style="display:flex;flex-direction:column;gap:14px;align-self:start"><div><span class="muted small">Por validar</span><div class="stat" style="padding:0"><div class="v num">' + rev + '</div><div class="s">archivos subidos por las familias</div></div></div>' +
      '<div><span class="muted small">Completitud ' + (f.dTrip === "all" ? "general" : "del viaje") + '</span><div class="stat" style="padding:0"><div class="v num">' + (tot ? Math.round(ok / tot * 100) : 0) + ' %</div></div><div class="bar lg"><i style="width:' + (tot ? Math.round(ok / tot * 100) : 0) + '%"></i></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px"><span class="muted small">Por requisito</span>' + byType.map(x => '<div><div class="split small"><span>' + x.dt.short + '</span><b class="num">' + x.pct + ' %</b></div><div class="bar"><i style="width:' + x.pct + '%"></i></div></div>').join("") + '</div>' +
      '<p class="small muted">Las familias con documentos faltantes u observados reciben el recordatorio en su app.</p></aside></div>';
};

/* ---------- Finanzas ---------- */
V.finanzas = () => {
  const C = A.C, D = A.D, f = A.UI.f, tf = f.fTrip, q = f.fSearch.trim().toLowerCase();
  const students = C.allStudents().filter(s => tf === "all" || s.trip === tf);
  let exp = 0, col = 0, conc = 0, concN = 0, od = 0, odN = 0, bal = 0, balN = 0, sur = 0, surN = 0;
  students.forEach(s => { const a = C.account(s.id); exp += a.total; col += a.paid; conc += a.pend; if (a.overdue.length) { od += a.overdueAmt; odN++; } if (a.balance > 0) { bal += a.balance; balN++; } if (s.recargo) { sur += s.recargo; surN++; } });
  const pays = Object.entries(D.payments || {}).map(([id, p]) => Object.assign({id}, p)).filter(p => tf === "all" || p.trip === tf);
  pays.forEach(p => { if (p.status === "conciliar") concN++; });
  const conf = pays.filter(p => p.status === "confirmado");
  const byM = P.METHODS.map(m => { const sum = conf.filter(p => p.method === m).reduce((a, p) => a + p.amount, 0); return {m, sum, pct: col ? Math.round(sum / Math.max(1, conf.reduce((a, p) => a + p.amount, 0)) * 100) : 0}; });
  const list = pays.filter(p => (f.fStatus === "all" || p.status === f.fStatus) && (f.fMethod === "all" || p.method === f.fMethod) && (!q || C.fullName(D.students[p.sid]).toLowerCase().includes(q))).sort((a,b) => (a.status === "conciliar" ? -1 : 0) - (b.status === "conciliar" ? -1 : 0) || b.at - a.at);
  const rows = list.slice(0, 200).map(p => { const s = D.students[p.sid]; return '<tr><td><button class="link" style="font-size:13px;color:var(--ink);text-align:left" data-act="ficha" data-sid="' + p.sid + '"><b>' + esc(C.fullName(s)) + '</b></button><span class="sub">' + esc((D.trips[p.trip] || {}).name || "") + '</span></td><td>' + esc(p.concept || "Pago") + '<span class="sub">' + esc(p.method) + (p.op ? " · op. " + esc(p.op) : "") + (p.file ? " · " + esc(p.file) : "") + '</span></td><td class="nowrap">' + A.dateTime(p.at) + '</td><td class="num"><b>' + money(p.amount) + '</b></td><td>' + A.payChip(p.status) + '</td><td class="nowrap">' + (p.status === "conciliar" ? '<button class="btn btn-ok btn-sm" data-act="conc" data-pid="' + p.id + '">Conciliar</button> <button class="btn btn-bad btn-sm" data-act="reject-pay" data-pid="' + p.id + '">Rechazar</button>' : '<button class="link" data-act="receipt" data-pid="' + p.id + '">Comprobante</button>') + '</td></tr>'; }).join("");
  const morosos = students.map(s => ({s, a: C.account(s.id)})).filter(x => x.a.overdue.length).sort((a,b) => b.a.overdueAmt - a.a.overdueAmt);
  return '<div class="head"><div><h2>Finanzas y cobranzas</h2><p>Cuotas, pagos de las familias, conciliación de transferencias y morosidad, en tiempo real.</p></div><div class="actions"><select class="sel" data-f="fTrip">' + A.tripOpts(tf, true) + '</select><button class="btn btn-ghost" data-act="export-fin">' + ic.down + 'Exportar</button><button class="btn btn-primary" data-act="new-pay">' + ic.plus + 'Registrar pago</button></div></div>' +
    '<div class="grid g4">' + stat("Monto esperado", money(exp), students.length + " participantes" + (surN ? " · incluye " + money(sur) + " de recargos" : ""), "wallet", "ic-info") +
      stat("Total recaudado", money(col), '<span class="pos">' + (exp ? Math.round(col / exp * 100) : 0) + ' %</span> · saldo ' + money(bal) + ' (' + balN + ' con saldo)', "check", "ic-ok") +
      stat("Por conciliar", concN, money(conc) + " en transferencias por revisar", "refresh", "ic-sun") +
      stat("Cuotas vencidas", money(od), odN ? '<span class="neg">' + odN + ' participantes en mora</span>' : '<span class="pos">Sin morosidad</span>', "alert", "ic-bad") + '</div>' +
    '<div class="grid g-main mt"><div class="card"><div class="card-h"><div><h3>Movimientos de pago</h3><p>Los pagos hechos desde la app de las familias aparecen aquí al instante</p></div></div>' +
      '<div class="card-b" style="padding-bottom:0"><div class="toolbar" style="margin:0"><input class="inp grow" id="f-fSearch" data-f="fSearch" placeholder="Buscar participante…" value="' + esc(f.fSearch) + '"><select class="sel" data-f="fStatus">' + [["all","Todos los estados"],["conciliar","Por conciliar"],["confirmado","Confirmados"],["rechazado","Rechazados"]].map(o => '<option value="' + o[0] + '"' + (f.fStatus === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("") + '</select><select class="sel" data-f="fMethod"><option value="all">Todos los medios</option>' + P.METHODS.map(m => '<option' + (f.fMethod === m ? " selected" : "") + '>' + m + '</option>').join("") + '</select></div></div>' +
      '<div class="tbl" style="margin-top:12px"><table><thead><tr><th>Participante</th><th>Concepto</th><th>Fecha</th><th>Monto</th><th>Estado</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="6"><div class="empty">No hay movimientos con ese filtro.</div></td></tr>') + '</tbody></table></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:16px;min-width:0"><div class="card"><div class="card-h"><div><h3>Morosidad</h3><p>Cuotas vencidas por participante</p></div>' + (morosos.length ? '<button class="btn btn-soft btn-sm" data-act="remind-pay-all">' + ic.send + 'Recordar a todos</button>' : "") + '</div><div class="card-b tight"><div class="list">' +
        (morosos.slice(0, 12).map(x => '<div class="row"><span class="av">' + A.initials(x.s.first + " " + x.s.last) + '</span><div class="grow"><b>' + esc(C.fullName(x.s)) + '</b><span>' + x.a.overdue.map(i => esc(i.n)).join(", ") + ' · ' + money(x.a.overdueAmt) + '</span></div><button class="btn btn-soft btn-sm" data-act="remind-pay" data-sid="' + x.s.id + '">' + ic.send + '</button></div>').join("") || '<p class="empty">Nadie tiene cuotas vencidas.</p>') + '</div></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Medios de pago</h3><p>Sobre pagos confirmados</p></div></div><div class="card-b" style="display:flex;flex-direction:column;gap:10px">' + byM.map((x, i) => '<div><div class="split small"><span>' + x.m + '</span><b class="num">' + money(x.sum) + ' · ' + x.pct + ' %</b></div><div class="bar ' + ["", "info", "sun", "ok"][i] + '"><i style="width:' + x.pct + '%"></i></div></div>').join("") +
        '<p class="small muted">Recargos automáticos por inscripción tardía: <b>' + money(sur) + '</b> en ' + surN + ' inscripciones (US$ 50 a 60 días, US$ 100 a 30 días de la salida).</p></div></div></div></div>';
};

/* ---------- Operación ---------- */
V.operacion = (tidArg) => {
  const C = A.C, D = A.D, f = A.UI.f;
  const tid = tidArg && D.trips[tidArg] ? tidArg : (f.opTrip && D.trips[f.opTrip] ? f.opTrip : A.activeTrip());
  const t = D.trips[tid];
  if (!t) return '<div class="card empty">No hay viajes.</div>';
  f.opTrip = tid;
  const st = C.tripStats(tid), day = C.tripDay(t), cp = t.cp || 0, itin = t.itin || [];
  const studs = C.studentsOf(tid).sort((a,b) => a.first.localeCompare(b.first)), scans = C.scansOf(tid, cp);
  const n = studs.filter(s => scans[s.id]).length, all = n >= studs.length && studs.length > 0;
  const openInc = C.incidentsOf(tid).filter(i => i.status !== "resuelta"), help = C.helpOpen(tid);
  const tl = itin.map((it, i) => { const done = t.status === "finalizado" || i < cp, now = t.status === "en_curso" && i === cp; const cnt = Object.keys(C.scansOf(tid, i)).length;
    return '<li class="' + (done ? "done" : now ? "now" : "pending") + '"><time>Día ' + it.d + '<br>' + esc(it.t) + '</time><span class="dot">' + (done ? '<svg viewBox="0 0 10 10" width="10" height="10" fill="none"><path d="M2 5.3l2 2 4-4.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>' : "") + '</span><div class="what"><b>' + esc(it.what) + '</b><span>' + esc(it.where) + (cnt ? ' · ' + cnt + '/' + studs.length + ' registrados' : "") + '</span></div>' + (t.status === "en_curso" && !now ? '<button class="link" data-act="cp-set" data-trip="' + tid + '" data-cp="' + i + '">Ir aquí</button>' : now ? '<span class="chip warn">Ahora</span>' : "") + '</li>'; }).join("");
  const missing = studs.filter(s => !scans[s.id]);
  const att = (missing.length ? missing : studs).slice(0, 60).map(s => { const sc = scans[s.id]; return '<div class="row' + (A.isFresh(tid, cp, s.id) ? " fresh" : "") + '"><span class="av">' + A.initials(s.first + " " + s.last) + '</span><div class="grow"><b>' + esc(C.fullName(s)) + '</b><span>' + (sc ? "Registrado " + A.hhmm(sc.at) + (sc.by === "manual" ? " · manual" : " · QR") : esc(s.med || "")) + '</span></div>' + (sc ? '<button class="btn btn-ok btn-sm" data-act="unscan" data-trip="' + tid + '" data-cp="' + cp + '" data-sid="' + s.id + '">✓ ' + A.hhmm(sc.at) + '</button>' : '<button class="btn btn-soft btn-sm" data-act="scan" data-sid="' + s.id + '"' + (t.status !== "en_curso" ? " disabled" : "") + '>Marcar</button>') + '</div>'; }).join("");
  const msgs = Object.entries(D.msgs || {}).map(([id, m]) => Object.assign({id}, m)).filter(m => m.trip === tid && !m.sid).sort((a,b) => b.at - a.at).slice(0, 5);
  return '<div class="head"><div><h2>Centro de operación</h2><p>Lo que ve la coordinadora en el celular, desde la oficina: asistencia por QR, itinerario, incidencias y avisos.</p></div><div class="actions"><select class="sel" data-f="opTrip">' + A.tripOpts(tid) + '</select><a class="btn btn-ghost" href="#coordinador/' + tid + '">' + ic.phone + 'Vista coordinador</a></div></div>' +
    (help.length ? '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">' + help.map(h => { const s = D.students[h.sid]; return '<div class="alert bad"><span style="flex:none;width:22px">' + ic.sos + '</span><div><b>' + esc(C.fullName(s)) + ' pidió ayuda · ' + A.ago(h.at) + '</b>' + esc(h.type || "") + (h.text ? ' · «' + esc(h.text) + '»' : "") + ' · Apoderado: ' + esc(s ? s.guardian + " " + s.phone : "") + '</div><button class="btn btn-bad btn-sm act" data-act="help-done" data-id="' + h.id + '">Marcar atendida</button></div>'; }).join("") + '</div>' : "") +
    '<div class="op-banner"><div><div class="crumb">' + (t.status === "en_curso" ? "Viaje activo · día " + day.n + " de " + day.len : t.status === "finalizado" ? "Viaje finalizado" : "En preparación · sale en " + st.daysTo + " días") + '</div><h2>' + esc(t.name) + '</h2><p>' + esc(t.school) + ' · Coordinador(a): ' + esc(t.coord || "—") + ' · ' + esc(t.coordPhone || "") + '</p></div>' +
      '<div class="op-stats"><div><b class="num">' + n + '/' + studs.length + '</b><span>Presentes en «' + esc((itin[cp] || {}).what || "—") + '»</span></div><div><b class="num">' + (t.status === "finalizado" ? itin.length : cp) + '/' + itin.length + '</b><span>Actividades completadas</span></div><div><b class="num">' + openInc.length + '</b><span>Incidencias abiertas</span></div></div></div>' +
    (t.status === "preparacion" ? '<div class="banner"><span>Este viaje aún no inicia. Al iniciarlo, la coordinadora puede escanear las tarjetas QR y las familias ven el avance en vivo.</span><button class="btn btn-sun btn-sm" data-act="trip-status" data-trip="' + tid + '" data-to="en_curso">Iniciar viaje ahora</button></div>' : "") +
    '<div class="grid g-main"><div class="card"><div class="card-h"><div><h3>Itinerario y puntos de control</h3><p>Cada punto es un escaneo QR que avisa a las familias</p></div>' + (t.status === "en_curso" ? '<div style="display:flex;gap:6px"><button class="btn btn-ghost btn-sm" data-act="cp-prev" data-trip="' + tid + '"' + (cp === 0 ? " disabled" : "") + '>‹ Anterior</button><button class="btn btn-primary btn-sm" data-act="cp-next" data-trip="' + tid + '"' + (cp >= itin.length - 1 ? " disabled" : "") + '>Siguiente punto ›</button></div>' : "") + '</div><div class="card-b"><ol class="tl">' + tl + '</ol></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:16px;min-width:0"><div class="board' + (all ? " all" : "") + '" id="kboard"><span class="l">' + (all ? "Todos presentes" : "Presentes ahora") + '</span><span class="v num">' + n + ' / ' + studs.length + '</span><div class="bar"><i style="width:' + Math.round(n / Math.max(1, studs.length) * 100) + '%"></i></div><span class="s">' + (all ? "Grupo completo · " : "Faltan " + (studs.length - n) + " · ") + esc((itin[cp] || {}).what || "") + '</span></div>' +
        '<div class="card"><div class="card-h"><div><h3>' + (missing.length ? "Faltan registrar" : "Asistencia") + '</h3><p>' + (missing.length ? missing.length + " alumnos sin escanear en este punto" : "Todos registrados en este punto") + '</p></div>' + (missing.length && t.status === "en_curso" ? '<button class="link" data-act="scan-all" data-trip="' + tid + '">Marcar todos</button>' : "") + '</div><div class="card-b tight" style="max-height:380px;overflow:auto"><div class="list">' + (att || '<p class="empty">Sin pasajeros.</p>') + '</div></div></div></div></div>' +
    '<div class="grid g3 mt"><div class="card"><div class="card-h"><div><h3>Incidencias</h3><p>Abiertas y en seguimiento</p></div><button class="btn btn-bad btn-sm" data-act="new-incident" data-trip="' + tid + '">' + ic.flag + 'Reportar</button></div><div class="card-b tight"><div class="list">' + (openInc.map(i => '<div class="row"><div class="grow"><b>' + esc(i.type) + ' · <span class="' + (i.prio === "Alta" ? "neg" : "") + '">' + esc(i.prio || "") + '</span></b><span>' + esc(i.desc) + ' · ' + A.ago(i.at) + '</span></div><button class="btn btn-ok btn-sm" data-act="resolve" data-id="' + i.id + '">Resolver</button></div>').join("") || '<p class="empty">Sin incidencias abiertas.</p>') + '</div></div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Avisos a las familias</h3><p>Llegan a la app de cada apoderado</p></div><button class="btn btn-soft btn-sm" data-act="new-msg" data-trip="' + tid + '">' + ic.send + 'Enviar aviso</button></div><div class="card-b tight">' + (msgs.map(m => '<div class="msg"><span class="ic ic-sun">' + ic.msg + '</span><div>' + esc(m.text) + '<small>' + esc(m.from || "") + ' · ' + A.ago(m.at) + '</small></div></div>').join("") || '<p class="empty">Aún no se enviaron avisos.</p>') + '</div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Escaneos en vivo</h3><p>' + (A.S.mode === "live" ? "Sincronizado con todos los celulares" : "Modo local") + '</p></div><span class="chip ' + (A.S.mode === "live" ? "ok" : "warn") + '">' + (A.S.mode === "live" ? "En vivo" : "Local") + '</span></div><div class="card-b tight">' + V.activityList(V.activity(6, tid).filter(e => e.icon === "qr")) + '</div></div></div>';
};

/* ---------- Evaluación ---------- */
V.evaluacion = (tidArg) => {
  const C = A.C, D = A.D, f = A.UI.f;
  if (tidArg && (D.trips[tidArg] || tidArg === "all")) f.evTrip = tidArg;
  if (!f.evTrip) f.evTrip = (C.trips().find(t => C.surveysOf(t.id).length) || {}).id || "all";
  const tf = f.evTrip === "all" ? null : f.evTrip;
  const rs = C.surveysOf(tf), inc = C.incidentsOf(tf);
  const avg = k => rs.length ? (rs.reduce((a, r) => a + (+r[k] || 0), 0) / rs.filter(r => r[k]).length || 0) : 0;
  const pax = tf ? C.studentsOf(tf).length : C.allStudents().filter(s => (D.trips[s.trip] || {}).status !== "preparacion").length;
  const responders = new Set(rs.map(r => r.sid).filter(Boolean)).size;
  const resolved = inc.filter(i => i.status === "resuelta").length;
  const link = A.baseUrl() + "#encuesta/" + (tf || A.activeTrip());
  return '<div class="head"><div><h2>Evaluación del servicio</h2><p>Encuestas de familias y alumnos, e incidencias registradas en el viaje, convertidas en mejoras.</p></div><div class="actions"><select class="sel" data-f="evTrip">' + A.tripOpts(f.evTrip, true, "Todos los viajes") + '</select><button class="btn btn-ghost" data-act="share-survey" data-link="' + esc(link) + '">' + ic.share + 'Copiar enlace de encuesta</button><a class="btn btn-primary" href="#encuesta/' + (tf || A.activeTrip()) + '">' + ic.star + 'Abrir encuesta</a></div></div>' +
    '<div class="grid g4">' + stat("Satisfacción promedio", rs.length ? avg("stars").toFixed(1) + " / 5" : "—", rs.length ? (avg("stars") >= 4.5 ? '<span class="pos">Excelente</span>' : avg("stars") >= 4 ? '<span class="pos">Muy buena</span>' : "Mejorable") + " valoración general" : "Aún sin respuestas", "star", "ic-sun") +
      stat("Encuestas recibidas", rs.length, "de " + pax + " participantes", "msg", "ic-info") +
      stat("Tasa de respuesta", (pax ? Math.min(100, Math.round(responders / pax * 100)) : 0) + " %", "familias o alumnos que respondieron", "users") +
      stat("Incidencias", inc.length, resolved + " resueltas · " + (inc.length - resolved) + " en seguimiento", "flag", "ic-bad") + '</div>' +
    '<div class="grid g-main mt"><div class="card"><div class="card-h"><div><h3>Resultados por dimensión</h3><p>Promedio de 1 a 5</p></div></div><div class="card-b" style="display:flex;flex-direction:column;gap:12px">' + P.DIMS.map((d, i) => { const v = avg(d.k); return '<div><div class="split small"><span>' + d.n + '</span><b class="num">' + (v ? v.toFixed(1) : "—") + ' / 5</b></div><div class="bar lg ' + ["", "info", "sun", "ok"][i] + '"><i style="width:' + Math.round(v / 5 * 100) + '%"></i></div></div>'; }).join("") + '</div></div>' +
      '<div class="card"><div class="card-h"><div><h3>Comentarios recientes</h3><p>De padres y participantes</p></div></div><div class="card-b tight">' + (rs.filter(r => r.comment).slice(0, 6).map(r => { const s = D.students[r.sid]; return '<div class="msg"><span class="ic ic-sun">' + ic.star + '</span><div>“' + esc(r.comment) + '”<small>' + "★".repeat(r.stars) + ' · ' + (r.role === "estudiante" ? "Estudiante" : "Apoderado") + (s ? " de " + esc(A.first(s.first)) : "") + ' · ' + A.ago(r.at) + '</small></div></div>'; }).join("") || '<p class="empty">Sin comentarios todavía.</p>') + '</div></div></div>' +
    '<div class="card mt"><div class="card-h"><div><h3>Incidencias y oportunidades de mejora</h3><p>Registradas por la coordinación durante el viaje</p></div><button class="btn btn-bad btn-sm" data-act="new-incident" data-trip="' + (tf || A.activeTrip()) + '">' + ic.flag + 'Reportar incidencia</button></div><div class="tbl"><table><thead><tr><th>Incidencia</th><th>Viaje</th><th>Fecha</th><th>Responsable</th><th>Prioridad</th><th>Estado</th><th>Acción</th></tr></thead><tbody>' +
      (inc.map(i => '<tr><td><b>' + esc(i.type) + '</b><span class="sub">' + esc(i.desc) + '</span>' + (i.resolution ? '<span class="sub" style="color:var(--ok)">Resolución: ' + esc(i.resolution) + '</span>' : "") + '</td><td>' + esc((D.trips[i.trip] || {}).name || "") + '</td><td class="nowrap">' + A.dateTime(i.at) + '</td><td>' + esc(i.by || "—") + '</td><td>' + (i.prio === "Alta" ? '<span class="chip bad">Alta</span>' : i.prio === "Baja" ? '<span class="chip gray">Baja</span>' : '<span class="chip warn">' + esc(i.prio || "Media") + '</span>') + '</td><td>' + (i.status === "resuelta" ? '<span class="chip ok">Resuelta</span>' : i.status === "seguimiento" ? '<span class="chip warn">En seguimiento</span>' : '<span class="chip bad">Abierta</span>') + '</td><td class="nowrap">' + (i.status === "abierta" ? '<button class="btn btn-soft btn-sm" data-act="inc-follow" data-id="' + i.id + '">Dar seguimiento</button> ' : "") + (i.status !== "resuelta" ? '<button class="btn btn-ok btn-sm" data-act="resolve" data-id="' + i.id + '">Resolver</button>' : '<span class="muted small">' + (i.resolvedAt ? A.fmtD(i.resolvedAt) : "—") + '</span>') + '</td></tr>').join("") || '<tr><td colspan="7"><div class="empty">Sin incidencias registradas.</div></td></tr>') + '</tbody></table></div></div>';
};

/* ---------- Tarjetas QR ---------- */
V.qrCard = s => {
  const D = A.D, t = D.trips[s.trip] || {};
  return '<div class="qr-card"><div class="top-l"><span style="display:flex;align-items:center;gap:6px">' + A.MARK + 'puriy</span><span style="font-family:var(--body);font-size:11px;font-weight:600;color:#8A5A00">' + esc(t.name || "") + '</span></div>' + A.qrSvg(A.baseUrl() + "#scan/" + s.id) + '<b>' + esc(s.first + " " + s.last) + '</b><span>' + esc(s.grade || "") + ' · ' + esc(t.school || "") + '<br>Emergencias: ' + esc(t.coordPhone || "") + '</span></div>';
};
V.tarjetas = (tidArg) => {
  const C = A.C, D = A.D, f = A.UI.f;
  if (tidArg && D.trips[tidArg]) f.qrTrip = tidArg;
  if (!f.qrTrip || !D.trips[f.qrTrip]) f.qrTrip = A.activeTrip();
  const studs = C.studentsOf(f.qrTrip).sort((a,b) => a.first.localeCompare(b.first));
  return '<div class="head"><div><h2>Tarjetas QR</h2><p>Una tarjeta por alumno. Al escanearla, la coordinadora registra el punto de control y la familia recibe el aviso.</p></div><div class="actions"><select class="sel" data-f="qrTrip">' + A.tripOpts(f.qrTrip) + '</select><button class="btn btn-primary" data-act="print-qr">' + ic.print + 'Imprimir ' + studs.length + ' tarjetas</button></div></div>' +
    '<div class="banner">Prueba: abre la cámara del celular y escanea cualquier tarjeta, o usa el botón «Escanear QR» de la vista Coordinador. El viaje debe estar «En curso».</div>' +
    '<div class="qr-sheet" id="qr-sheet">' + (studs.map(V.qrCard).join("") || '<div class="card empty">Este viaje aún no tiene pasajeros.</div>') + '</div>';
};
})();
