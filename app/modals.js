/* Puriy · ventanas modales y formularios. Cada formulario escribe en la base de datos compartida. */
(function(){
"use strict";
const A = window.PA, P = A.P, M = A.M = {};
const esc = A.esc, ic = A.ic, money = A.money;

function shell(title, body, foot, wide, formAttr){
  const inner = '<div class="modal-h"><h3>' + title + '</h3><button class="x" type="button" data-act="close" aria-label="Cerrar">×</button></div><div class="modal-b">' + body + '</div>' + (foot ? '<div class="modal-f">' + foot + '</div>' : "");
  return '<div class="modal-bg" data-act="bg-close"><div class="modal' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-label="' + esc(title.replace(/<[^>]+>/g, "")) + '">' + (formAttr ? '<form ' + formAttr + '>' + inner + '</form>' : inner) + '</div></div>';
}
const field = (label, input, cls, hint) => '<div class="field ' + (cls || "") + '"><label>' + label + '</label>' + input + (hint ? '<span class="hint">' + hint + '</span>' : "") + '</div>';
const cancel = '<button type="button" class="btn btn-ghost" data-act="close">Cancelar</button>';
M.field = field;

A.openModal = (type, args) => { A.UI.modal = Object.assign({type}, args || {}); A.renderModal(true); };
A.closeModal = () => { A.UI.modal = null; A.$("#modal").innerHTML = ""; document.body.style.overflow = ""; };
A.renderModal = (force) => {
  const m = A.UI.modal, root = A.$("#modal");
  if (!m) { root.innerHTML = ""; return; }
  const fn = M[m.type]; if (!fn) return;
  if (!force && !fn.live) return;
  const sc = root.querySelector(".modal") ? root.querySelector(".modal").scrollTop : 0;
  root.innerHTML = fn(m);
  document.body.style.overflow = "hidden";
  const md = root.querySelector(".modal"); if (md) md.scrollTop = sc;
  if (force) { const first = root.querySelector("input:not([type=hidden]):not([type=file]),select,textarea"); if (first && window.innerWidth > 820) first.focus(); if (fn.after) fn.after(m, root); }
};

/* ---------- Confirmación genérica ---------- */
M.confirm = m => shell(esc(m.title), '<p>' + m.text + '</p>', cancel + '<button class="btn ' + (m.danger ? "btn-bad" : "btn-primary") + '" data-act="confirm-ok">' + esc(m.ok || "Confirmar") + '</button>');
A.confirm = (title, text, ok, onOk, danger) => A.openModal("confirm", {title, text, ok, onOk, danger});

/* ---------- Viaje ---------- */
const EMOJIS = ["🌊","🏔️","🌋","🚣","🏛️","🏜️","🌳","🦙","⛰️","🧭"];
function cuotaRow(c){ return '<div class="r" style="grid-template-columns:1.4fr .8fr 1fr 30px"><input data-c="n" value="' + esc(c.n || "") + '" placeholder="Concepto" required><input data-c="v" type="number" min="1" value="' + esc(c.v || "") + '" placeholder="US$" required><input data-c="due" type="date" value="' + esc(c.due || "") + '" required><button type="button" class="del" data-act="row-del" aria-label="Quitar">×</button></div>'; }
function itinRow(x){ return '<div class="r" style="grid-template-columns:48px 70px 1.3fr 1.3fr .9fr 30px"><input data-c="d" type="number" min="1" value="' + esc(x.d || 1) + '" title="Día"><input data-c="t" value="' + esc(x.t || "") + '" placeholder="08:00"><input data-c="what" value="' + esc(x.what || "") + '" placeholder="Actividad / punto de control" required><input data-c="where" value="' + esc(x.where || "") + '" placeholder="Lugar"><input data-c="stamp" value="' + esc(x.stamp || "") + '" placeholder="Sello (opcional)"><button type="button" class="del" data-act="row-del" aria-label="Quitar">×</button></div>'; }
A.autoCuotas = (price, start) => {
  const s = P.parseIso(start), n = 3, base = Math.floor(price / n / 5) * 5, last = price - base * (n - 1), today = P.startOfDay(Date.now());
  const due = (off, k) => P.iso(Math.min(s, Math.max(s - off*P.DAY, today + (k + 1) * 7 * P.DAY)));   // nunca en el pasado ni después de la salida
  return [{n:"Reserva", v:base, due:due(60, 0)}, {n:"Cuota 2", v:base, due:due(30, 1)}, {n:"Saldo", v:last, due:due(10, 2)}];
};
A.cuotaRow = cuotaRow; A.itinRow = itinRow;
M.trip = m => {
  const t = m.tid ? A.D.trips[m.tid] : {start:P.iso(Date.now() + 45*P.DAY), end:P.iso(Date.now() + 48*P.DAY), cap:35, price:450, icon:"🧭", grade:"5.° de secundaria", status:"preparacion"};
  const cuotas = t.cuotas || A.autoCuotas(t.price, t.start);
  const itin = t.itin || [{d:1,t:"07:00",what:"Embarque",where:"Puerta del colegio",stamp:"Lima"},{d:1,t:"13:00",what:"Llegada al destino",where:"Hotel",stamp:""},{d:2,t:"09:00",what:"Actividad principal",where:"",stamp:""},{d:3,t:"16:00",what:"Retorno",where:"Puerta del colegio",stamp:""}];
  const n = m.tid ? A.C.studentsOf(m.tid).length : 0;
  return shell(m.tid ? "Editar viaje" : "Crear nuevo viaje",
    '<div class="form">' + field("Nombre del viaje", '<input name="name" required maxlength="120" value="' + esc(t.name || "") + '" placeholder="Ej. Viaje de promoción a Ica">', "full") +
      field("Destino", '<input name="dest" required value="' + esc(t.dest || "") + '" placeholder="Ej. Ica">') + field("Colegio / cliente", '<input name="school" required value="' + esc(t.school || "") + '" placeholder="Nombre del colegio">') +
      field("Grado", '<input name="grade" value="' + esc(t.grade || "") + '">') + field("Ícono", '<select name="icon">' + EMOJIS.map(e => '<option' + (t.icon === e ? " selected" : "") + '>' + e + '</option>').join("") + '</select>') +
      field("Fecha de salida", '<input name="start" type="date" required value="' + esc(t.start) + '">') + field("Fecha de retorno", '<input name="end" type="date" required value="' + esc(t.end) + '">') +
      field("Cupo máximo", '<input name="cap" type="number" min="' + Math.max(1, n) + '" required value="' + esc(t.cap) + '">', "", n ? n + " ya inscritos" : "") + field("Precio por alumno (US$)", '<input name="price" type="number" min="1" required value="' + esc(t.price) + '">') +
      field("Coordinador(a)", '<input name="coord" value="' + esc(t.coord || "") + '" placeholder="Nombre">') + field("Teléfono de emergencia", '<input name="coordPhone" value="' + esc(t.coordPhone || "") + '" placeholder="999 999 999">') +
      field("Hospedaje", '<input name="hotel" value="' + esc(t.hotel || "") + '">') + field("Punto de encuentro", '<input name="meet" value="' + esc(t.meet || "") + '">') +
      (m.tid ? field("Estado", '<select name="status">' + Object.entries(P.STATUS).map(([k, v]) => '<option value="' + k + '"' + (t.status === k ? " selected" : "") + '>' + v + '</option>').join("") + '</select>') : "") + '</div>' +
    '<div class="field"><div class="split"><label>Plan de cuotas</label><span><button type="button" class="link" data-act="cuotas-auto">Repartir en 3 cuotas</button> · <button type="button" class="link" data-act="row-add" data-ed="cuotas">+ Cuota</button></span></div><div class="rows-ed" data-ed="cuotas">' + cuotas.map(cuotaRow).join("") + '</div><span class="hint" id="cuota-sum"></span></div>' +
    '<div class="field"><div class="split"><label>Itinerario · cada fila es un punto de control con escaneo QR</label><button type="button" class="link" data-act="row-add" data-ed="itin">+ Punto</button></div><div class="rows-ed" data-ed="itin">' + itin.map(itinRow).join("") + '</div></div>',
    (m.tid && !n ? '<button type="button" class="btn btn-bad" data-act="del-trip" data-trip="' + m.tid + '" style="margin-right:auto">' + ic.trash + 'Eliminar</button>' : "") + cancel + '<button class="btn btn-primary" type="submit">' + (m.tid ? "Guardar cambios" : "Crear viaje") + '</button>', true, 'data-form="trip"');
};
M.trip.after = (m, root) => A.updCuotaSum(root);
A.updCuotaSum = root => {
  const f = root.querySelector("form"); if (!f) return;
  const sum = [...f.querySelectorAll('.rows-ed[data-ed=cuotas] [data-c=v]')].reduce((a, i) => a + (+i.value || 0), 0), price = +f.price.value || 0;
  const el = root.querySelector("#cuota-sum"); if (el) { el.textContent = "Suma de cuotas: " + money(sum) + (sum === price ? " · coincide con el precio" : " · el precio es " + money(price)); el.style.color = sum === price ? "var(--ok)" : "var(--bad)"; }
};

/* ---------- Pasajero ---------- */
M.student = m => {
  const s = m.sid ? A.D.students[m.sid] : {trip: m.trip || A.C.trips().find(t => t.status === "preparacion")?.id || A.activeTrip(), rel:"mamá", grade:"5.° A"};
  return shell(m.sid ? "Editar participante" : "Registrar participante",
    '<div class="form">' + field("Nombres", '<input name="first" required maxlength="80" value="' + esc(s.first || "") + '">') + field("Apellidos", '<input name="last" required maxlength="80" value="' + esc(s.last || "") + '">') +
      field("DNI", '<input name="dni" required inputmode="numeric" maxlength="8" pattern="[0-9]{8}" value="' + esc(s.dni || "") + '" placeholder="8 dígitos">') + field("Viaje", '<select name="trip"' + (m.sid ? " disabled" : "") + '>' + A.tripOpts(s.trip) + '</select>') +
      field("Grado y sección", '<input name="grade" value="' + esc(s.grade || "") + '">') + field("Ficha médica (alergias, condiciones)", '<input name="med" value="' + esc(s.med || "") + '" placeholder="Sin alergias registradas">') +
      field("Apoderado", '<input name="guardian" required value="' + esc(s.guardian || "") + '" placeholder="Nombre y apellido">') + field("Parentesco", '<select name="rel">' + ["mamá","papá","apoderado","apoderada"].map(r => '<option' + (s.rel === r ? " selected" : "") + '>' + r + '</option>').join("") + '</select>') +
      field("Teléfono (WhatsApp)", '<input name="phone" value="' + esc(s.phone || "") + '" placeholder="999 999 999">', "full") + '</div>' +
    (m.sid ? "" : '<div class="due warn" id="late-box" hidden></div>') +
    '<p class="small muted">Demo: usa datos ficticios. En producción los datos personales se guardan cifrados y con acceso restringido.</p>',
    cancel + '<button class="btn btn-primary" type="submit">' + (m.sid ? "Guardar" : "Registrar") + '</button>', false, 'data-form="student"');
};
M.student.after = (m, root) => A.updLate(root);
A.updLate = root => {
  const box = root.querySelector("#late-box"), f = root.querySelector("form"); if (!box || !f) return;
  const tid = f.trip.value, fee = A.C.lateFee(tid), t = A.D.trips[tid];
  const st = A.C.tripStats(tid);
  let html = "";
  if (st.n >= t.cap) html += '<span><b>Viaje lleno:</b> ' + st.n + ' de ' + t.cap + ' cupos ocupados.</span>';
  else if (fee) html += '<span>Inscripción a ' + P.daysBetween(Date.now(), P.parseIso(t.start)) + ' días de la salida: <b>recargo automático de ' + money(fee) + '</b>.</span><label class="check" style="margin-left:auto"><input type="checkbox" name="applyFee" checked> Aplicar</label>';
  box.innerHTML = html; box.hidden = !html;
};

M.import = m => shell("Importar lista de participantes",
  field("Viaje", '<select name="trip">' + A.tripOpts(m.trip || A.C.trips().find(t => t.status === "preparacion")?.id) + '</select>') +
  field("Pega la lista (una fila por alumno)", '<textarea name="csv" rows="8" required placeholder="Nombres;Apellidos;DNI;Apoderado;Teléfono\nLucía;Ramos Paz;71234567;Elena Paz;987111222\nIván;Soto Gil;72345678;Raúl Soto;986333444"></textarea>', "", "Separador «;» o «,». La primera fila puede ser el encabezado. Se validan DNI repetidos y el cupo del viaje.") +
  '<div id="imp-prev" class="small"></div>',
  cancel + '<button class="btn btn-primary" type="submit">Importar</button>', false, 'data-form="import"');
A.parseImport = (text, tid) => {
  const used = new Set(Object.values(A.D.students).map(s => s.dni)), ok = [], bad = [];
  text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach((l, i) => {
    const c = l.split(/[;,\t]/).map(x => x.trim());
    if (i === 0 && !/^\d{8}$/.test(c[2] || "")) return;
    if (c.length < 4 || !c[0] || !c[1]) return bad.push("Fila " + (i + 1) + ": faltan columnas");
    if (!/^\d{8}$/.test(c[2])) return bad.push("Fila " + (i + 1) + ": DNI inválido (" + esc(c[2]) + ")");
    if (used.has(c[2])) return bad.push("Fila " + (i + 1) + ": DNI " + c[2] + " ya registrado");
    used.add(c[2]); ok.push({first:c[0], last:c[1], dni:c[2], guardian:c[3], phone:c[4] || ""});
  });
  const t = A.D.trips[tid], free = t.cap - A.C.studentsOf(tid).length;
  if (ok.length > free) bad.push("Solo quedan " + free + " cupos: se importarán los primeros " + free);
  return {ok: ok.slice(0, Math.max(0, free)), bad};
};

/* ---------- Ficha del participante (se actualiza en vivo) ---------- */
M.ficha = m => {
  const C = A.C, D = A.D, s = D.students[m.sid];
  if (!s) return shell("Participante", '<p class="empty">Este participante ya no existe.</p>', '<button class="btn btn-ghost" data-act="close">Cerrar</button>');
  const t = Object.assign({id:s.trip}, D.trips[s.trip]), a = C.account(m.sid), dc = C.docState(m.sid);
  const att = (t.itin || []).map((it, i) => { const sc = C.scansOf(s.trip, i)[m.sid]; return '<div class="doc"><div class="grow"><b>' + esc(it.what) + '</b><span>Día ' + it.d + ' · ' + esc(it.t) + '</span></div>' + (sc ? '<span class="chip ok">✓ ' + A.hhmm(sc.at) + '</span>' : t.status === "en_curso" && i === (t.cp || 0) ? '<span class="chip warn">Pendiente</span>' : '<span class="chip gray">—</span>') + '</div>'; }).join("");
  return shell('<span class="person"><span class="av lg">' + A.initials(s.first + " " + s.last) + '</span><span><span style="display:block">' + esc(C.fullName(s)) + '</span><span class="muted small" style="font-family:var(--body);font-weight:500">' + esc(t.name || "") + ' · DNI ' + esc(s.dni) + '</span></span></span>',
    '<div class="grid g2"><div style="display:flex;flex-direction:column;gap:14px;min-width:0">' +
      '<div class="card card-b"><div class="split" style="margin-bottom:10px"><h3 style="font-size:15px">Datos</h3><button class="link" data-act="edit-student" data-sid="' + m.sid + '">' + ic.edit.replace('aria-hidden', 'width="14" height="14" aria-hidden') + ' Editar</button></div><div class="kv"><div><span>Grado</span><b>' + esc(s.grade || "—") + '</b></div><div><span>Inscripción</span><b>' + A.fmtD(s.joined) + (s.recargo ? ' · recargo ' + money(s.recargo) : "") + '</b></div><div><span>Apoderado</span><b>' + esc(s.guardian) + ' (' + esc(s.rel || "") + ')</b></div><div><span>Teléfono</span><b>' + esc(s.phone || "—") + '</b></div><div style="grid-column:1/-1"><span>Ficha médica</span><b>' + esc(s.med || "—") + '</b></div></div></div>' +
      '<div class="card card-b"><div class="split" style="margin-bottom:10px"><h3 style="font-size:15px">Documentos · ' + dc.ok + '/4</h3>' + (dc.missing ? '<button class="link" data-act="doc-remind" data-sid="' + m.sid + '">' + ic.send.replace('aria-hidden', 'width="14" height="14" aria-hidden') + ' Recordar</button>' : "") + '</div><div class="docs">' + dc.list.map(d => '<div class="doc"><div class="grow"><b>' + esc(d.short) + '</b><span>' + (d.f ? esc(d.f) + ' · ' + A.fmtD(d.at) : "Sin archivo") + (d.s === "observado" && d.note ? ' · <span style="color:var(--bad)">' + esc(d.note) + '</span>' : "") + '</span></div>' + (d.s === "revision" ? '<button class="btn btn-ok btn-sm" data-act="doc-ok" data-sid="' + m.sid + '" data-k="' + d.k + '">Validar</button><button class="btn btn-bad btn-sm" data-act="doc-obs" data-sid="' + m.sid + '" data-k="' + d.k + '">Observar</button>' : A.docChip(d.s)) + '</div>').join("") + '</div></div>' +
      '<div class="card card-b"><h3 style="font-size:15px;margin-bottom:10px">Asistencia por punto de control</h3><div class="docs">' + (att || '<p class="empty">Sin itinerario.</p>') + '</div></div>' +
    '</div><div style="display:flex;flex-direction:column;gap:14px;min-width:0">' +
      '<div class="card card-b"><div class="split" style="margin-bottom:8px"><h3 style="font-size:15px">Estado de cuenta</h3>' + A.accChip(a) + '</div><div class="split small"><span class="muted">Pagado</span><b class="num">' + money(a.paid) + ' de ' + money(a.total) + '</b></div><div class="bar lg" style="margin:8px 0 12px"><i style="width:' + a.pct + '%"></i></div><div class="docs">' + a.items.map(it => '<div class="doc"><div class="grow"><b>' + esc(it.n) + '</b><span>' + money(it.v) + ' · vence ' + A.fmtD(it.due) + '</span></div>' + A.cuotaChip(it.status) + '</div>').join("") + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-act="new-pay" data-sid="' + m.sid + '">' + ic.plus + 'Registrar pago</button>' + (a.balance > 0 ? '<button class="btn btn-soft btn-sm" data-act="remind-pay" data-sid="' + m.sid + '">' + ic.send + 'Recordar pago</button>' : "") + '</div></div>' +
      '<div class="card card-b"><h3 style="font-size:15px;margin-bottom:10px">Pagos</h3><div class="docs">' + (a.pays.map(p => '<div class="doc"><div class="grow"><b>' + money(p.amount) + ' · ' + esc(p.concept || "") + '</b><span>' + A.dateTime(p.at) + ' · ' + esc(p.method) + '</span></div>' + (p.status === "conciliar" ? '<button class="btn btn-ok btn-sm" data-act="conc" data-pid="' + p.id + '">Conciliar</button>' : p.status === "confirmado" ? '<button class="link" data-act="receipt" data-pid="' + p.id + '">Comprobante</button>' : A.payChip(p.status)) + '</div>').join("") || '<p class="empty small">Sin pagos registrados.</p>') + '</div></div>' +
      '<div class="card card-b" style="display:flex;gap:14px;align-items:center"><div class="qr-box" style="width:120px;padding:6px">' + A.qrSvg(A.baseUrl() + "#scan/" + m.sid) + '</div><div style="display:flex;flex-direction:column;gap:8px"><b style="font-size:13px">Tarjeta QR y vistas</b><a class="btn btn-ghost btn-sm" href="#apoderado/' + m.sid + '" data-act="close-go">' + ic.eye + 'Ver como apoderado</a><a class="btn btn-ghost btn-sm" href="#estudiante/' + m.sid + '" data-act="close-go">' + ic.eye + 'Ver como alumno</a></div></div>' +
    '</div></div>',
    '<button class="btn btn-bad" data-act="del-student" data-sid="' + m.sid + '" style="margin-right:auto">' + ic.trash + 'Retirar del viaje</button><button class="btn btn-ghost" data-act="close">Cerrar</button>', true);
};
M.ficha.live = true;

/* ---------- Ficha de emergencia (coordinador) ---------- */
M.emer = m => {
  const C = A.C, D = A.D, s = D.students[m.sid]; if (!s) return "";
  const t = D.trips[s.trip], cp = t.cp || 0, sc = C.scansOf(s.trip, cp)[m.sid], dc = C.docState(m.sid);
  return shell(esc(C.fullName(s)),
    '<div class="due ' + (/alerg|asma|inhal/i.test(s.med || "") ? "bad" : "idle") + '"><span><b>Ficha médica</b><br>' + esc(s.med || "Sin datos") + '</span></div>' +
    '<div class="kv"><div><span>Grado</span><b>' + esc(s.grade || "") + '</b></div><div><span>DNI</span><b>' + esc(s.dni) + '</b></div><div><span>Apoderado</span><b>' + esc(s.guardian) + ' (' + esc(s.rel || "") + ')</b></div><div><span>Teléfono</span><b><a href="tel:' + esc((s.phone || "").replace(/\s/g, "")) + '">' + esc(s.phone || "") + '</a></b></div></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap">' + dc.list.map(d => '<span class="chip ' + (d.s === "ok" ? "ok" : "warn") + '">' + esc(d.short) + (d.s === "ok" ? " ✓" : "") + '</span>').join("") + '</div>' +
    '<div class="due ' + (sc ? "ok" : "warn") + '"><span>' + esc(((t.itin || [])[cp] || {}).what || "") + '</span><b>' + (sc ? "Registrado " + A.hhmm(sc.at) : "Sin registrar") + '</b></div>',
    '<a class="btn btn-ghost" href="tel:' + esc((s.phone || "").replace(/\s/g, "")) + '">' + ic.phone + 'Llamar al apoderado</a>' + (sc ? "" : '<button class="btn btn-primary" data-act="scan" data-sid="' + m.sid + '" data-close="1">Registrar presente</button>'));
};
M.emer.live = true;

/* ---------- Pagos ---------- */
M.payAgency = m => {
  const sid = m.sid || Object.keys(A.D.students)[0];
  return shell("Registrar pago",
    '<div class="form">' + field("Participante", '<select name="sid" required>' + A.studentOpts(sid) + '</select>', "full") +
      field("Concepto", '<select name="concept" id="pay-concept"></select>', "full") +
      field("Monto (US$)", '<input name="amount" type="number" min="1" step="1" required>') + field("Medio de pago", '<select name="method">' + P.METHODS.map(x => '<option>' + x + '</option>').join("") + '</select>') +
      field("Fecha", '<input name="date" type="date" required value="' + P.iso(Date.now()) + '">') + field("Estado", '<select name="status"><option value="confirmado">Confirmado</option><option value="conciliar">Por conciliar</option></select>') +
      field("N.° de operación (opcional)", '<input name="op" maxlength="20">', "full") + '</div><p class="small muted">Registro de demostración: no se conecta con bancos ni realiza cobros.</p>',
    cancel + '<button class="btn btn-primary" type="submit">Registrar pago</button>', false, 'data-form="payAgency"');
};
M.payAgency.after = (m, root) => A.updConcepts(root);
A.updConcepts = root => {
  const f = root.querySelector("form"), a = A.C.account(f.sid.value);
  const open = a.items.filter(i => i.status !== "pagada");
  f.concept.innerHTML = open.map(i => '<option value="' + esc(i.n) + '" data-v="' + (i.v - i.paid) + '">' + esc(i.n) + ' · ' + money(i.v - i.paid) + '</option>').join("") + '<option value="Otro" data-v="">Otro concepto</option>';
  f.amount.value = open[0] ? open[0].v - open[0].paid : "";
};

M.payParent = m => {
  const s = A.D.students[m.sid], a = A.C.account(m.sid);
  const open = a.items.map((it, i) => Object.assign({i}, it)).filter(i => i.status !== "pagada" && i.status !== "validando");
  const sel = open.find(i => i.i === +m.item) || open[0];
  if (!sel) return shell("Pagar", '<p>No tienes cuotas pendientes. ¡Gracias!</p>', '<button class="btn btn-ghost" data-act="close">Cerrar</button>');
  if (m.done) return shell("Pago " + (m.done.status === "confirmado" ? "realizado" : "enviado"),
    '<div class="big-ok"><div class="ring' + (m.done.status === "confirmado" ? "" : " warn") + '"><svg viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h2>' + money(m.done.amount) + '</h2><p class="muted">' + (m.done.status === "confirmado" ? "Pago confirmado. La agencia ya lo ve en su panel de finanzas." : "Recibimos tu constancia. La agencia la conciliará y te avisaremos.") + '</p></div>',
    (m.done.status === "confirmado" ? '<button class="btn btn-ghost" data-act="receipt" data-pid="' + m.done.pid + '">' + ic.down + 'Comprobante</button>' : "") + '<button class="btn btn-primary" data-act="close">Listo</button>');
  const amt = sel.v - sel.paid;
  return shell("Pagar cuota",
    field("Cuota", '<select name="item">' + open.map(i => '<option value="' + i.i + '"' + (i.i === sel.i ? " selected" : "") + '>' + esc(i.n) + ' · ' + money(i.v - i.paid) + (i.status === "vencida" ? " · vencida" : "") + '</option>').join("") + (open.length > 1 ? '<option value="all">Todo el saldo · ' + money(open.reduce((x, i) => x + i.v - i.paid, 0)) + '</option>' : "") + '</select>') +
    '<div class="split"><span class="muted">Total a pagar</span><b style="font-family:var(--display);font-size:24px" id="pp-amt" class="num">' + money(amt) + '</b></div>' +
    '<div class="field"><label>Medio de pago</label><div class="method" data-radio="method"><button type="button" class="on" data-v="Yape / Plin"><b>Yape / Plin</b><span>Confirmación inmediata</span></button><button type="button" data-v="Tarjeta"><b>Tarjeta</b><span>Débito o crédito</span></button><button type="button" data-v="Transferencia"><b>Transferencia</b><span>Sube tu constancia</span></button></div><input type="hidden" name="method" value="Yape / Plin"></div>' +
    '<div data-show="Yape / Plin" class="yape"><div class="qr-box">' + A.qrSvg("PURIY-DEMO-YAPE-" + m.sid) + '</div><div class="small">Escanea con Yape o Plin y paga <b id="pp-sol">' + A.soles(amt) + '</b> (tipo de cambio referencial S/ ' + P.FX.toFixed(2) + ').<br><span class="muted">QR de demostración: no realiza cobros.</span></div></div>' +
    '<div data-show="Tarjeta" hidden class="due idle"><span>Serás redirigido a la pasarela de pago segura. <b>En esta demo el pago se simula</b>: no se pide ni guarda ningún dato de tarjeta.</span></div>' +
    '<div data-show="Transferencia" hidden style="display:flex;flex-direction:column;gap:10px"><div class="due idle"><span>Cuenta de la agencia (ficticia): <b>Banco de ejemplo · Cta. 000-0000000-0-00</b></span></div>' + field("Constancia de la transferencia", '<input type="file" name="voucher" accept="image/*,.pdf">', "", "En la demo solo se registra el nombre del archivo.") + field("N.° de operación", '<input name="op" maxlength="20" placeholder="Opcional">') + '</div>' +
    '<p class="small muted">Pagando como ' + esc(s.guardian) + ' · ' + esc(A.C.fullName(s)) + '</p>',
    cancel + '<button class="btn btn-sun" type="submit" id="pp-go">Pagar ' + money(amt) + '</button>', false, 'data-form="payParent"');
};

M.receipt = m => {
  const D = A.D, p = D.payments[m.pid]; if (!p) return shell("Comprobante", '<p class="empty">Pago no encontrado.</p>', "");
  const s = D.students[p.sid] || {}, t = D.trips[p.trip] || {};
  return shell("Comprobante de pago",
    '<div class="receipt"><div class="r-h"><div style="display:flex;align-items:center;gap:8px"><span style="width:34px;height:34px;display:block">' + A.MARK + '</span><div><b style="font-family:var(--display);font-size:18px">' + esc((D.meta && D.meta.agency) || "Agencia") + '</b><br><span class="muted small">Gestionado con Puriy</span></div></div><div style="text-align:right"><b>N.° ' + esc(m.pid.slice(-8).toUpperCase()) + '</b><br><span class="muted small">' + A.dateTime(p.at) + '</span></div></div>' +
    '<table><tbody><tr><td class="muted">Participante</td><td><b>' + esc(A.C.fullName(s)) + '</b> · DNI ' + esc(s.dni || "") + '</td></tr><tr><td class="muted">Apoderado</td><td>' + esc(s.guardian || "") + '</td></tr><tr><td class="muted">Viaje</td><td>' + esc(t.name || "") + ' · ' + esc(t.school || "") + '</td></tr><tr><td class="muted">Concepto</td><td>' + esc(p.concept || "") + '</td></tr><tr><td class="muted">Medio de pago</td><td>' + esc(p.method) + (p.op ? " · op. " + esc(p.op) : "") + '</td></tr><tr><td class="muted">Estado</td><td>' + A.payChip(p.status) + '</td></tr><tr><td class="muted">Monto</td><td><b style="font-family:var(--display);font-size:22px">' + money(p.amount) + '</b></td></tr></tbody></table>' +
    '<p class="small muted" style="margin-top:12px">Documento de demostración sin valor tributario.</p></div>',
    '<button class="btn btn-ghost" data-act="close">Cerrar</button><button class="btn btn-primary" data-act="print-modal">' + ic.print + 'Imprimir / PDF</button>');
};

/* ---------- Documentos ---------- */
M.docUp = m => {
  const s = A.D.students[m.sid], d = A.C.docState(m.sid).list.find(x => x.k === m.k);
  return shell("Subir " + esc(d.n.toLowerCase()),
    (d.s === "observado" ? '<div class="due bad"><span><b>Observación de la agencia:</b> ' + esc(d.note || "") + '</span></div>' : "") +
    field("Archivo (PDF o foto)", '<input type="file" name="file" accept="image/*,.pdf" required>', "", "En la demo solo se registra el nombre y tamaño del archivo; no se sube el contenido.") +
    (m.k === "aut" ? '<label class="check"><input type="checkbox" name="decl" required> Declaro que la autorización está firmada por ambos padres y legalizada notarialmente.</label>' : "") +
    (m.k === "med" ? field("Alergias o condiciones (se comparte con la coordinadora)", '<input name="med" value="' + esc(s.med || "") + '">') : "") +
    '<p class="small muted">' + esc(A.C.fullName(s)) + ' · la agencia validará el documento.</p>',
    cancel + '<button class="btn btn-primary" type="submit">' + ic.up + 'Subir documento</button>', false, 'data-form="docUp"');
};
M.docObs = m => {
  const d = A.C.docState(m.sid).list.find(x => x.k === m.k), s = A.D.students[m.sid];
  return shell("Observar documento", '<p><b>' + esc(d.n) + '</b> de ' + esc(A.C.fullName(s)) + '</p>' + field("Motivo (lo verá la familia en su app)", '<textarea name="note" required maxlength="300" placeholder="Ej. La foto está borrosa, vuelve a subirla."></textarea>'),
    cancel + '<button class="btn btn-bad" type="submit">Observar y avisar</button>', false, 'data-form="docObs"');
};

/* ---------- Operación ---------- */
M.incident = m => shell("Reportar incidencia",
  '<div class="form">' + field("Viaje", '<select name="trip">' + A.tripOpts(m.trip) + '</select>') + field("Tipo", '<select name="type">' + P.INCIDENT_TYPES.map(x => '<option>' + x + '</option>').join("") + '</select>') +
  field("Alumno involucrado (opcional)", '<select name="sid"><option value="">Ninguno en particular</option>' + A.studentOpts("", m.trip) + '</select>', "full") +
  field("Descripción", '<textarea name="desc" required maxlength="900" placeholder="Qué ocurrió, dónde y quiénes están involucrados…"></textarea>', "full") +
  field("Prioridad", '<select name="prio"><option>Alta</option><option selected>Media</option><option>Baja</option></select>') + field("Reporta", '<input name="by" value="' + esc(m.by === "coord" ? (A.D.trips[m.trip] || {}).coord || "Coordinación" : "Agencia") + '">') + '</div>' +
  '<label class="check"><input type="checkbox" name="notify"> Avisar a la familia del alumno involucrado (o a todas, si no se elige alumno)</label>',
  cancel + '<button class="btn btn-bad" type="submit">Enviar reporte</button>', false, 'data-form="incident"');
M.resolve = m => { const i = A.D.incidents[m.id] || {}; return shell("Resolver incidencia", '<p><b>' + esc(i.type) + '</b> · ' + esc(i.desc) + '</p>' + field("¿Cómo se resolvió?", '<textarea name="resolution" required maxlength="500"></textarea>'), cancel + '<button class="btn btn-ok" type="submit">Marcar como resuelta</button>', false, 'data-form="resolve"'); };
M.message = m => shell("Enviar aviso a las familias",
  field("Viaje", '<select name="trip">' + A.tripOpts(m.trip) + '</select>') +
  field("Mensaje", '<textarea name="text" required maxlength="600" placeholder="Ej. Llegamos al hotel. Cena a las 7:00 p. m."></textarea>', "", "Lo reciben al instante en la app del apoderado (y del alumno).") +
  '<div style="display:flex;gap:6px;flex-wrap:wrap">' + ["Llegamos bien al destino. Todos los alumnos están registrados.", "Hay un pequeño retraso en el itinerario; les avisaremos la nueva hora.", "Recuerden: mañana salimos a las 7:00 a. m. con casaca y bloqueador."].map(x => '<button type="button" class="chip idle" style="border:0" data-act="msg-tpl" data-t="' + esc(x) + '">' + esc(x.slice(0, 34)) + '…</button>').join("") + '</div>',
  cancel + '<button class="btn btn-primary" type="submit">' + ic.send + 'Enviar</button>', false, 'data-form="message"');
M.help = m => shell("¿Qué pasó?",
  '<div class="method" data-radio="type">' + ["Me perdí del grupo", "Me siento mal", "Perdí algo", "Otra cosa"].map((x, i) => '<button type="button" data-v="' + x + '" class="' + (i === 0 ? "on" : "") + '"><b>' + x + '</b></button>').join("") + '</div><input type="hidden" name="type" value="Me perdí del grupo">' +
  field("Cuéntanos dónde estás (opcional)", '<input name="text" maxlength="200" placeholder="Ej. Estoy en la puerta del museo">') +
  '<p class="small muted">Tu coordinador(a) recibe la alerta al instante con tu ficha de emergencia.</p>',
  cancel + '<button class="btn btn-bad" type="submit">' + ic.sos + 'Pedir ayuda</button>', false, 'data-form="help"');
M.survey = m => shell("Evaluar experiencia", '<p class="muted small">Tu opinión nos ayuda a mejorar los próximos viajes.</p>' + A.V.surveyFields(), cancel + '<button class="btn btn-primary" type="submit">Enviar evaluación</button>', false, 'data-form="survey"');

/* ---------- Notificaciones (campana de la agencia) ---------- */
A.renderPop = () => {
  const el = A.$("#pop"); if (!A.UI.pop) { el.innerHTML = ""; el.hidden = true; return; }
  const al = A.V.alerts();
  el.hidden = false;
  el.innerHTML = '<div class="card-h"><div><h3>Pendientes</h3><p>' + al.length + ' por atender</p></div><button class="x link" data-act="pop">Cerrar</button></div><div class="card-b" style="display:flex;flex-direction:column;gap:8px">' + (al.map(A.V.alertRow).join("") || '<p class="empty">Todo al día.</p>') + '</div><div class="card-h" style="border-top:1px solid var(--line-2)"><h3>Actividad</h3></div><div class="card-b tight">' + A.V.activityList(A.V.activity(8)) + '</div>';
};
})();
