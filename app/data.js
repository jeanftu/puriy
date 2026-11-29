/* Puriy · modelo de datos, datos de ejemplo y cálculos de negocio.
   Todo es ficticio. Las fechas se generan relativas al día en que se restauran los datos. */
(function(){
"use strict";

const VERSION = 2;
const FX = 3.40;               // tipo de cambio referencial S/ por US$
const DOC_TYPES = [
  {k:"dni", n:"DNI vigente", short:"DNI"},
  {k:"aut", n:"Autorización notarial de viaje", short:"Autorización"},
  {k:"med", n:"Ficha médica", short:"Ficha médica"},
  {k:"seg", n:"Seguro de viaje", short:"Seguro"}
];
const METHODS = ["Yape / Plin", "Tarjeta", "Transferencia", "Efectivo"];
const INCIDENT_TYPES = ["Emergencia médica", "Participante no localizado", "Retraso de transporte", "Problema con hospedaje", "Cambio de itinerario", "Otro"];
const DIMS = [{k:"org", n:"Organización"}, {k:"trans", n:"Transporte"}, {k:"hosp", n:"Hospedaje"}, {k:"act", n:"Actividades"}];
const STATUS = {preparacion:"Preparación", en_curso:"En curso", finalizado:"Finalizado"};

/* ---------- fechas ---------- */
const DAY = 864e5;
function startOfDay(t){ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); }
function iso(t){ const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
function parseIso(s){ const [y,m,d] = String(s).split("-").map(Number); return new Date(y, m-1, d).getTime(); }
function daysBetween(a, b){ return Math.round((startOfDay(b) - startOfDay(a)) / DAY); }
function at(dayT, hhmm){ const [h,m] = hhmm.split(":").map(Number); return startOfDay(dayT) + (h*60+m)*6e4; }

/* ---------- generador determinista ---------- */
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const FIRST_M = ["Sebastián","Thiago","Santiago","Gael","Joaquín","Adrián","Leonardo","Bruno","Fabricio","Rodrigo","Gonzalo","Renato","Álvaro","Iker","Luciano","Matías","Daniel","Piero","André","Josué","Emilio","Franco"];
const FIRST_F = ["Luciana","Ximena","Valentina","Isabella","Antonella","Fernanda","Mía","Daniela","Renata","Alessandra","Kiara","Nicole","Abigail","Mariana","Zoe","Micaela","Sofía","Brianna","Ariana","Paula","Romina","Nayeli"];
const LAST = ["Quispe","Huamán","Rojas","Torres","Mamani","Flores","Chávez","García","Vargas","Ramos","Mendoza","Castillo","Paredes","Salazar","Cáceres","Gutiérrez","Ccori","Condori","Espinoza","Palomino","Vega","Soto","Ríos","Cruz","Aguilar","Navarro","Medina","Silva","Campos","Herrera","Ponce","Ticona"];
const PARENT_F = ["Rosa","Carmen","Patricia","Ana","Elena","Gladys","Maritza","Silvia","Liliana","Norma","Pilar","Julia","Mónica","Teresa"];
const PARENT_M = ["Jorge","Luis","Miguel","Carlos","Víctor","Raúl","Óscar","César","Walter","Hugo","Alberto","Ricardo"];
const MED = ["Sin alergias registradas","Sin alergias registradas","Sin alergias registradas","Sin alergias registradas","Rinitis alérgica","Alergia a los mariscos","Asma leve: lleva inhalador","Usa lentes","Alergia al ibuprofeno"];

function makeSeed(now){
  now = now || Date.now();
  const r = rng(20271), pick = a => a[Math.floor(r() * a.length)];
  const today = startOfDay(now), d = off => iso(today + off*DAY), t0 = off => today + off*DAY;
  const db = {meta:{version:VERSION, seededAt:now, agency:"Agencia de ejemplo"}, trips:{}, students:{}, docs:{}, payments:{}, scans:{}, incidents:{}, msgs:{}, help:{}, surveys:{}};
  let pc = 0, ic = 0, mc = 0, rc = 0;
  const pid = () => "p" + String(++pc).padStart(4,"0");

  db.trips = {
    paracas:{name:"Paracas – Ica", dest:"Paracas e Ica", school:"Colegio Santa Rosa de Lima", grade:"5.° de secundaria", start:d(-1), end:d(2), cap:42, price:500, cur:"US$",
      coord:"Lucía Mendoza", coordPhone:"987 654 321", hotel:"Hotel Bahía Paracas", meet:"Recepción del hotel", status:"en_curso", icon:"🌊", cp:2, created:t0(-120),
      cuotas:[{n:"Reserva y transporte", v:200, due:d(-75)}, {n:"Hospedaje", v:200, due:d(-45)}, {n:"Extras y seguro", v:100, due:d(-15)}],
      itin:[{d:1,t:"06:30",what:"Embarque en Lima",where:"Plaza San Miguel · bus 01",stamp:"Lima"},
            {d:1,t:"11:30",what:"Llegada a Paracas",where:"Hotel Bahía · registro de habitación",stamp:"Paracas"},
            {d:2,t:"08:00",what:"Islas Ballestas",where:"Muelle El Chaco · lancha con guía",stamp:"Islas Ballestas"},
            {d:2,t:"15:00",what:"Reserva Nacional de Paracas",where:"Centro de interpretación · guía oficial",stamp:"Reserva Nacional"},
            {d:3,t:"10:00",what:"Oasis de Huacachina",where:"Ica · tubulares y sandboard",stamp:"Huacachina"},
            {d:3,t:"19:00",what:"Regreso al hotel",where:"Cena y descanso",stamp:""},
            {d:4,t:"15:00",what:"Llegada a Lima",where:"Plaza San Miguel · recojo de familias",stamp:""}]},
    cusco:{name:"Promoción 2027 – Cusco", dest:"Cusco y Machu Picchu", school:"Colegio Los Álamos", grade:"5.° de secundaria", start:d(19), end:d(23), cap:40, price:650, cur:"US$",
      coord:"Pedro Salas", coordPhone:"986 112 430", hotel:"Hotel Andino Cusco", meet:"Lobby del hotel", status:"preparacion", icon:"🏔️", cp:0, created:t0(-90),
      cuotas:[{n:"Reserva", v:150, due:d(-50)}, {n:"Cuota 2", v:150, due:d(-20)}, {n:"Cuota 3", v:175, due:d(-3)}, {n:"Cuota 4", v:175, due:d(10)}],
      itin:[{d:1,t:"05:00",what:"Embarque en el aeropuerto",where:"Aeropuerto Jorge Chávez · counter",stamp:"Lima"},
            {d:1,t:"09:30",what:"Llegada a Cusco",where:"Hotel Andino · aclimatación",stamp:"Cusco"},
            {d:2,t:"09:00",what:"Qorikancha y centro histórico",where:"Plaza de Armas · guía oficial",stamp:"Qorikancha"},
            {d:3,t:"06:00",what:"Machu Picchu",where:"Tren a Aguas Calientes",stamp:"Machu Picchu"},
            {d:4,t:"10:00",what:"Valle Sagrado",where:"Pisac y Ollantaytambo",stamp:"Valle Sagrado"},
            {d:5,t:"14:00",what:"Retorno a Lima",where:"Aeropuerto · recojo de familias",stamp:""}]},
    arequipa:{name:"Ruta del Sillar", dest:"Arequipa", school:"IE San Martín de Porres", grade:"4.° de secundaria", start:d(12), end:d(14), cap:35, price:380, cur:"US$",
      coord:"Ana Torres", coordPhone:"981 402 775", hotel:"Casona Mistiana", meet:"Patio de la casona", status:"preparacion", icon:"🌋", cp:0, created:t0(-60),
      cuotas:[{n:"Reserva", v:130, due:d(-14)}, {n:"Cuota 2", v:125, due:d(2)}, {n:"Cuota 3", v:125, due:d(8)}],
      itin:[{d:1,t:"07:00",what:"Embarque en el terminal",where:"Terminal Plaza Norte",stamp:"Lima"},
            {d:1,t:"18:00",what:"Llegada a Arequipa",where:"Casona Mistiana",stamp:"Arequipa"},
            {d:2,t:"09:00",what:"Ruta del Sillar",where:"Cantera de Añashuayco",stamp:"Ruta del Sillar"},
            {d:2,t:"15:00",what:"Monasterio de Santa Catalina",where:"Centro histórico",stamp:"Santa Catalina"},
            {d:3,t:"20:00",what:"Retorno a Lima",where:"Terminal · recojo de familias",stamp:""}]},
    lunahuana:{name:"Aventura en Lunahuaná", dest:"Lunahuaná", school:"Colegio San José", grade:"3.° de secundaria", start:d(-24), end:d(-22), cap:32, price:220, cur:"US$",
      coord:"Lucía Mendoza", coordPhone:"987 654 321", hotel:"Refugio del Río", meet:"Puerta del hotel", status:"finalizado", icon:"🚣", cp:3, created:t0(-110),
      cuotas:[{n:"Reserva", v:120, due:d(-60)}, {n:"Saldo", v:100, due:d(-35)}],
      itin:[{d:1,t:"07:00",what:"Embarque en Lima",where:"Puerta del colegio",stamp:"Lima"},
            {d:1,t:"12:00",what:"Canotaje en el río Cañete",where:"Con instructores certificados",stamp:"Canotaje"},
            {d:2,t:"10:00",what:"Viñedos y bodegas",where:"Visita guiada",stamp:"Viñedos"},
            {d:3,t:"16:00",what:"Llegada a Lima",where:"Puerta del colegio",stamp:""}]}
  };

  const plan = {paracas:42, cusco:30, arequipa:24, lunahuana:30};
  const fixed = {
    paracas:[
      {id:"mateo", first:"Mateo", last:"Quispe Salazar", sex:"m", section:"B", guardian:"Rosa Salazar", rel:"mamá", med:"Alergia a la penicilina", paid:3},
      {id:"valeria", first:"Valeria", last:"Huamán Ríos", sex:"f", section:"A", guardian:"Jorge Huamán", rel:"papá", med:"Sin alergias registradas", paid:3},
      {id:"diego", first:"Diego", last:"Rojas Vega", sex:"m", section:"B", guardian:"Carmen Vega", rel:"mamá", med:"Asma: lleva inhalador", paid:2},
      {id:"camila", first:"Camila", last:"Torres Medina", sex:"f", section:"A", guardian:"Patricia Medina", rel:"mamá", med:"Sin alergias registradas", paid:3, recargo:100}
    ]
  };
  const usedDni = new Set();
  const dni = () => { let x; do { x = "7" + String(Math.floor(r()*1e7)).padStart(7,"0"); } while (usedDni.has(x)); usedDni.add(x); return x; };
  const phone = () => "9" + String(Math.floor(10 + r()*89)) + " " + String(Math.floor(100 + r()*899)) + " " + String(Math.floor(100 + r()*899));
  const methodFor = () => { const x = r(); return x < .36 ? METHODS[0] : x < .66 ? METHODS[1] : x < .9 ? METHODS[2] : METHODS[3]; };

  Object.keys(plan).forEach(tid => {
    const trip = db.trips[tid], tripStart = parseIso(trip.start);
    const list = (fixed[tid] || []).slice();
    while (list.length < plan[tid]) {
      const sex = r() < .5 ? "m" : "f", l1 = pick(LAST); let l2 = pick(LAST); while (l2 === l1) l2 = pick(LAST); const last = l1 + " " + l2;
      const pf = r() < .65;
      list.push({first: pick(sex === "m" ? FIRST_M : FIRST_F), last, sex, section: r() < .5 ? "A" : "B",
        guardian: (pf ? pick(PARENT_F) : pick(PARENT_M)) + " " + last.split(" ")[pf ? 1 : 0], rel: pf ? "mamá" : "papá", med: pick(MED)});
    }
    list.forEach((s, i) => {
      const id = s.id || (tid.slice(0,3) + String(i+1).padStart(2,"0"));
      const g = trip.grade.split(" ")[0];
      const late = s.recargo || (tid === "cusco" && (i === 27 || i === 28) ? 50 : tid === "arequipa" && i === 22 ? 100 : 0);
      const joined = late ? (late >= 100 ? iso(tripStart - 25*DAY) : iso(tripStart - 50*DAY)) : iso(trip.created + Math.floor(r()*20)*DAY);
      db.students[id] = {first:s.first, last:s.last, dni:dni(), trip:tid, grade:g + " " + s.section, guardian:s.guardian, rel:s.rel,
        phone:phone(), med:s.med, joined, recargo:late || 0, created:parseIso(joined)};

      /* documentos */
      const docs = {};
      const okAll = tid === "paracas" || tid === "lunahuana";
      DOC_TYPES.forEach(dt => {
        let st;
        if (okAll) st = "ok";
        else {
          const x = r(), p = tid === "cusco" ? {dni:[.86,.95,1], aut:[.55,.72,.78], med:[.62,.75,.8], seg:[.5,.58,.6]}[dt.k] : {dni:[.7,.85,.9], aut:[.35,.5,.55], med:[.4,.55,.6], seg:[.25,.3,.32]}[dt.k];
          st = x < p[0] ? "ok" : x < p[1] ? "revision" : x < p[2] ? "observado" : null;
        }
        if (st) docs[dt.k] = {s:st, at:t0(-Math.floor(3 + r()*40)) + Math.floor(r()*36e6), f:dt.k + "_" + s.first.toLowerCase().normalize("NFD").replace(/[^a-z]/g,"") + ".pdf",
          note: st === "observado" ? (dt.k === "aut" ? "Falta la firma legalizada de ambos padres." : dt.k === "dni" ? "La foto del DNI está borrosa: vuelve a subirla." : "El documento está incompleto.") : ""};
      });
      if (Object.keys(docs).length) db.docs[id] = docs;

      /* pagos */
      let nPaid, conc = false;
      if (tid === "paracas") { nPaid = s.paid != null ? s.paid : 3; if (i === 11) { nPaid = 2; conc = true; } }
      else if (tid === "lunahuana") nPaid = 2;
      else if (tid === "cusco") { const x = i % 10; nPaid = x < 6 ? 3 : x < 8 ? 2 : x < 9 ? 1 : 2; if (x === 9) conc = true; }
      else { const x = i % 8; nPaid = x < 5 ? 1 : x < 7 ? 2 : 0; if (i === 22) nPaid = 1; }
      const items = trip.cuotas.map(c => ({n:c.n, v:c.v, due:c.due}));
      if (late) items.unshift({n:"Recargo por inscripción tardía", v:late, due:joined});
      const payCount = Math.min(items.length, nPaid + (late ? 1 : 0));
      items.slice(0, payCount).forEach((c, k) => {
        const when = Math.min(parseIso(c.due) - Math.floor(r()*8)*DAY, now - DAY) + Math.floor((9 + r()*11) * 36e5);
        db.payments[pid()] = {sid:id, trip:tid, amount:c.v, method:methodFor(), at:when, concept:c.n, status:"confirmado", by:"padre", op:String(Math.floor(1e5 + r()*9e5))};
      });
      if (conc && items[payCount]) {
        db.payments[pid()] = {sid:id, trip:tid, amount:items[payCount].v, method:"Transferencia", at:now - Math.floor(1 + r()*3)*DAY, concept:items[payCount].n, status:"conciliar", by:"padre", op:String(Math.floor(1e5 + r()*9e5)), file:"voucher_bcp.jpg"};
      }

      /* asistencia por QR */
      if (tid === "paracas" || tid === "lunahuana") {
        const upto = tid === "paracas" ? 2 : 3;
        for (let c = 0; c <= upto; c++) {
          const it = trip.itin[c], day = tripStart + (it.d - 1)*DAY;
          if (tid === "paracas" && c === 2 && fixed.paracas.some(f => f.id === id)) continue;
          const base = c === 2 && tid === "paracas" ? Math.min(at(day, it.t), now - 18*6e4) : at(day, it.t);
          (db.scans[tid] = db.scans[tid] || {})["cp" + c] = db.scans[tid]["cp" + c] || {};
          db.scans[tid]["cp" + c][id] = {at: base - Math.floor(r()*25)*6e4, by: r() < .92 ? "qr" : "manual"};
        }
      }
    });
  });

  /* incidencias */
  const ps = parseIso(db.trips.paracas.start), ls = parseIso(db.trips.lunahuana.start);
  const inc = o => db.incidents["i" + String(++ic).padStart(3,"0")] = o;
  inc({trip:"paracas", type:"Retraso de transporte", desc:"Demora de 25 minutos en el recojo hacia el hotel por tráfico en la Panamericana Sur.", prio:"Media", status:"resuelta", at:at(ps,"10:40"), by:"Lucía Mendoza", resolution:"El bus llegó 11:55. Se avisó a las familias.", resolvedAt:at(ps,"12:05")});
  inc({trip:"paracas", type:"Cambio de itinerario", desc:"Capitanía reporta oleaje: la salida a Islas Ballestas podría moverse a las 10:00.", prio:"Media", status:"seguimiento", at:Math.min(at(today,"06:45"), now - 40*6e4), by:"Lucía Mendoza"});
  inc({trip:"lunahuana", type:"Emergencia médica", desc:"Alumna con mareo leve en el bus. Atendida por la coordinadora, sin consecuencias.", prio:"Alta", status:"resuelta", at:at(ls,"09:15"), by:"Lucía Mendoza", resolution:"Se avisó a la mamá y la alumna continuó el viaje.", resolvedAt:at(ls,"09:50")});

  /* avisos */
  const msg = o => db.msgs["m" + String(++mc).padStart(3,"0")] = o;
  msg({trip:"paracas", text:"El grupo salió de Lima puntual. Próxima parada: Paracas.", at:at(ps,"06:52"), from:"Lucía Mendoza · coordinadora", kind:"aviso"});
  msg({trip:"paracas", text:"Llegamos al hotel. Habitaciones asignadas; almuerzo a la 1:00 p. m.", at:at(ps,"12:10"), from:"Lucía Mendoza · coordinadora", kind:"aviso"});
  msg({trip:"paracas", text:"Hoy vamos a Islas Ballestas por la mañana. Todos llevan casaca y bloqueador.", at:Math.min(at(today,"07:05"), now - 30*6e4), from:"Lucía Mendoza · coordinadora", kind:"aviso"});
  msg({trip:"paracas", sid:"diego", text:"La cuota «Extras y seguro» (US$ 100) está vencida. Puedes pagarla desde la app.", at:now - 2*DAY, from:"Agencia de ejemplo", kind:"recordatorio"});
  msg({trip:"cusco", text:"Reunión informativa de padres el jueves a las 7:00 p. m. en el auditorio del colegio.", at:now - 4*DAY, from:"Agencia de ejemplo", kind:"aviso"});
  msg({trip:"arequipa", text:"Recuerden subir la autorización notarial de viaje antes del cierre de inscripciones.", at:now - 3*DAY, from:"Agencia de ejemplo", kind:"aviso"});

  /* encuestas del viaje finalizado */
  const COMMENTS = ["Muy buena organización, la coordinadora estuvo atenta en todo momento.", "Una experiencia inolvidable. Ampliaría el tiempo libre.", "Recibir el aviso de cada embarque nos dio mucha tranquilidad.", "El hospedaje podría mejorar, pero las actividades fueron excelentes.", "Todo claro desde la inscripción hasta el regreso.", "", "", "", "El canotaje fue lo mejor del viaje."];
  const lunaIds = Object.keys(db.students).filter(k => db.students[k].trip === "lunahuana");
  lunaIds.slice(0, 26).forEach((sid, k) => {
    const hi = () => r() < .78 ? 5 : 4;
    db.surveys["r" + String(++rc).padStart(3,"0")] = {trip:"lunahuana", sid, role: k % 3 === 0 ? "estudiante" : "apoderado", stars: k === 7 ? 3 : hi(), org:hi(), trans: r() < .3 ? 4 : hi(), hosp: r() < .45 ? 4 : hi(), act:5, comment: COMMENTS[k % COMMENTS.length], at: parseIso(db.trips.lunahuana.end) + (k+2)*36e5};
  });
  return db;
}

/* ---------- cálculos ---------- */
function make(D, now){
  now = now || Date.now();
  const today = startOfDay(now);
  const trips = () => Object.entries(D.trips || {}).map(([id, t]) => Object.assign({id}, t));
  const studentsOf = tid => Object.entries(D.students || {}).filter(([,s]) => s.trip === tid).map(([id, s]) => Object.assign({id}, s));
  const allStudents = () => Object.entries(D.students || {}).map(([id, s]) => Object.assign({id}, s));
  const fullName = s => s ? s.first + " " + s.last : "—";
  const paymentsOf = sid => Object.entries(D.payments || {}).filter(([,p]) => p.sid === sid).map(([id, p]) => Object.assign({id}, p)).sort((a,b) => b.at - a.at);

  function account(sid){
    const s = D.students[sid]; if (!s) return null;
    const t = D.trips[s.trip] || {cuotas:[]};
    // Quien se inscribe tarde tiene 3 días para ponerse al día con las cuotas que ya vencieron.
    const grace = s.joined ? iso(parseIso(s.joined) + 3*DAY) : null;
    const items = (t.cuotas || []).map(c => ({n:c.n, v:+c.v, due: grace && c.due < grace ? grace : c.due}));
    if (s.recargo) items.unshift({n:"Recargo por inscripción tardía", v:+s.recargo, due:s.joined || iso(now), surcharge:true});
    const pays = paymentsOf(sid);
    const paid = pays.filter(p => p.status === "confirmado").reduce((a,p) => a + p.amount, 0);
    const pend = pays.filter(p => p.status === "conciliar").reduce((a,p) => a + p.amount, 0);
    let left = paid, leftP = pend;
    items.forEach(it => {
      it.paid = Math.min(it.v, left); left -= it.paid;
      const rest = it.v - it.paid, cov = Math.min(rest, leftP); leftP -= cov;
      const due = parseIso(it.due);
      it.status = it.paid >= it.v ? "pagada" : cov >= rest ? "validando" : due < today ? "vencida" : (due - today) <= 7*DAY ? "porvencer" : "pendiente";
    });
    const total = items.reduce((a,i) => a + i.v, 0);
    const overdue = items.filter(i => i.status === "vencida");
    const next = items.find(i => i.status !== "pagada" && i.status !== "validando");
    return {items, total, paid, pend, balance: Math.max(0, total - paid), pct: total ? Math.round(paid/total*100) : 0,
      overdue, overdueAmt: overdue.reduce((a,i) => a + i.v - i.paid, 0), next, pays,
      state: overdue.length ? "vencida" : paid >= total ? "aldia_full" : pend > 0 && !next ? "validando" : "aldia"};
  }
  function docState(sid){
    const d = (D.docs || {})[sid] || {};
    const list = DOC_TYPES.map(dt => Object.assign({k:dt.k, n:dt.n, short:dt.short}, d[dt.k] || {s:"falta"}));
    const ok = list.filter(x => x.s === "ok").length;
    return {list, ok, total: list.length, complete: ok === list.length, revision: list.filter(x => x.s === "revision").length,
      missing: list.filter(x => x.s === "falta" || x.s === "observado").length};
  }
  function scansOf(tid, cp){ return ((D.scans || {})[tid] || {})["cp" + cp] || {}; }
  function tripDay(t){ const n = daysBetween(parseIso(t.start), now) + 1, len = daysBetween(parseIso(t.start), parseIso(t.end)) + 1; return {n, len}; }
  function tripStats(tid){
    const t = D.trips[tid], st = studentsOf(tid);
    let expected = 0, collected = 0, conc = 0, overdueN = 0, overdueAmt = 0, docsOk = 0, docsAll = 0, revision = 0, full = 0;
    st.forEach(s => {
      const a = account(s.id), dc = docState(s.id);
      expected += a.total; collected += a.paid; conc += a.pend; if (a.overdue.length) { overdueN++; overdueAmt += a.overdueAmt; }
      if (a.paid >= a.total) full++;
      docsOk += dc.ok; docsAll += dc.total; revision += dc.revision;
    });
    const present = Object.keys(scansOf(tid, t.cp || 0)).filter(k => D.students[k]).length;
    return {n: st.length, cap: t.cap, expected, collected, conc, overdueN, overdueAmt, full,
      collectPct: expected ? Math.round(collected/expected*100) : 0, docsPct: docsAll ? Math.round(docsOk/docsAll*100) : 0, revision, present,
      daysTo: daysBetween(now, parseIso(t.start))};
  }
  function surveysOf(tid){ return Object.entries(D.surveys || {}).filter(([,r]) => !tid || r.trip === tid).map(([id, r]) => Object.assign({id}, r)).sort((a,b) => b.at - a.at); }
  function incidentsOf(tid){ return Object.entries(D.incidents || {}).filter(([,r]) => !tid || r.trip === tid).map(([id, r]) => Object.assign({id}, r)).sort((a,b) => b.at - a.at); }
  function msgsFor(tid, sid){ return Object.entries(D.msgs || {}).filter(([,m]) => m.trip === tid && (!m.sid || m.sid === sid)).map(([id, m]) => Object.assign({id}, m)).sort((a,b) => b.at - a.at); }
  function helpOpen(tid){ return Object.entries(D.help || {}).filter(([,h]) => h.status === "pendiente" && (!tid || h.trip === tid)).map(([id, h]) => Object.assign({id}, h)).sort((a,b) => b.at - a.at); }
  function lateFee(tripId, joinedT){
    const t = D.trips[tripId]; if (!t) return 0;
    const days = daysBetween(joinedT || now, parseIso(t.start));
    return days <= 30 ? 100 : days <= 60 ? 50 : 0;
  }
  return {trips, studentsOf, allStudents, fullName, paymentsOf, account, docState, scansOf, tripDay, tripStats, surveysOf, incidentsOf, msgsFor, helpOpen, lateFee, today};
}

window.PuriyData = {VERSION, FX, DOC_TYPES, METHODS, INCIDENT_TYPES, DIMS, STATUS, DAY, iso, parseIso, daysBetween, startOfDay, makeSeed, make};
})();
