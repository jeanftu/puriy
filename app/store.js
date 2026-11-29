/* Puriy · almacén de datos compartido.
   En vivo: Firebase Realtime Database (ruta /puriy/v2), sincronizado entre todos los dispositivos.
   Local: localStorage + BroadcastChannel (sincroniza pestañas del mismo navegador) cuando no hay Firebase
   o las reglas aún no permiten escribir. */
(function(){
"use strict";
const LS_KEY = "puriy.v2.data";
const DEVICE = "d" + Math.random().toString(36).slice(2, 9);   // único por pestaña: distingue "mis" cambios de los de otros

function setPath(obj, path, val){
  const parts = path.split("/").filter(Boolean);
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null || typeof o[parts[i]] !== "object") o[parts[i]] = {}; o = o[parts[i]]; }
  const last = parts[parts.length - 1];
  if (val === null || val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val));
}
function prune(o){
  if (!o || typeof o !== "object") return o;
  Object.keys(o).forEach(k => { const v = o[k]; if (v && typeof v === "object" && !Array.isArray(v)) { prune(v); if (!Object.keys(v).length) delete o[k]; } });
  return o;
}

const Store = {
  mode: "connecting",       // connecting | live | local
  reason: "",
  data: null,
  device: DEVICE,
  listeners: [],
  _root: null, _bc: null,
  onChange(fn){ this.listeners.push(fn); },
  _emit(){ this.listeners.forEach(fn => { try { fn(this.data); } catch(e) { console.error(e); } }); },

  start(){
    const forceLocal = /[?&]local=1/.test(location.search);
    const cfg = window.PURIY_FIREBASE;
    if (forceLocal || !cfg || !window.firebase) return this._goLocal(forceLocal ? "Modo local forzado (?local=1)." : "Sin configuración de Firebase.");
    let settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; this._goLocal("No se pudo conectar con Firebase en 10 s."); } }, 10000);
    try {
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
      this._root = firebase.database(app).ref("puriy/v2");
    } catch(e) { clearTimeout(timer); return this._goLocal("Error al iniciar Firebase."); }
    const fail = err => {
      settled = true; clearTimeout(timer);
      if (this._root) { this._root.off(); this._root = null; }
      this._goLocal(/permission/i.test(err && (err.code || err.message) || "") ? "Las reglas de Firebase aún no permiten escribir en /puriy/v2 (falta publicar database.rules.json)." : "No se pudo escribir en Firebase.");
    };
    this._root.on("value", snap => {
      if (this._seeding) return;              // esperar la confirmación del servidor, no el eco optimista
      const val = snap.val();
      if (!val || !val.meta) {
        // Base vacía: sembrar datos de ejemplo una sola vez y esperar a que el servidor lo acepte.
        this._seeding = true;
        this._root.set(PuriyData.makeSeed()).then(() => {
          this._seeding = false;
          return this._root && this._root.once("value").then(s => { settled = true; clearTimeout(timer); this.mode = "live"; this.reason = ""; this.data = s.val(); this._emit(); });
        }).catch(fail);
        return;
      }
      if (!settled) { settled = true; clearTimeout(timer); }
      this.mode = "live"; this.reason = "";
      this.data = val; this._emit();
    }, err => {
      if (!settled) { settled = true; clearTimeout(timer); }
      this._root = null;
      this._goLocal("Firebase rechazó la lectura (" + (err && err.code || "error") + ").");
    });
  },

  _goLocal(reason){
    if (this._root) { try { this._root.off(); } catch(e) {} this._root = null; }
    this.mode = "local"; this.reason = reason || "";
    let d = null;
    try { d = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch(e) {}
    if (!d || !d.meta || d.meta.version !== PuriyData.VERSION) { d = PuriyData.makeSeed(); this._save(d); }
    this.data = d;
    try {
      this._bc = new BroadcastChannel("puriy-v2");
      this._bc.onmessage = () => { try { this.data = JSON.parse(localStorage.getItem(LS_KEY)); this._emit(); } catch(e) {} };
    } catch(e) {}
    window.addEventListener("storage", e => { if (e.key === LS_KEY && e.newValue) { try { this.data = JSON.parse(e.newValue); this._emit(); } catch(err) {} } });
    this._emit();
  },
  _save(d){ try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch(e) {} },

  newId(prefix){
    if (this._root) return this._root.child("_").push().key;
    return (prefix || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  },

  /* paths: {"payments/p1": {...}, "students/s1/recargo": 50, "help/h1": null} */
  update(paths){
    Object.keys(paths).forEach(k => { const v = paths[k]; if (v && typeof v === "object" && !Array.isArray(v) && v.at) paths[k] = Object.assign({}, v, {dev: DEVICE}); });
    if (this.mode === "live" && this._root) {
      return this._root.update(paths).catch(err => { window.dispatchEvent(new CustomEvent("puriy:write-error", {detail: err})); throw err; });
    }
    const d = JSON.parse(JSON.stringify(this.data || {}));
    Object.entries(paths).forEach(([p, v]) => setPath(d, p, v));
    prune(d);
    this.data = d; this._save(d);
    try { this._bc && this._bc.postMessage("changed"); } catch(e) {}
    this._emit();
    return Promise.resolve();
  },

  reset(){
    const seed = PuriyData.makeSeed();
    if (this.mode === "live" && this._root) return this._root.set(seed);
    this.data = seed; this._save(seed);
    try { this._bc && this._bc.postMessage("changed"); } catch(e) {}
    this._emit();
    return Promise.resolve();
  }
};
window.PuriyStore = Store;
})();
