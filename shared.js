/* ===== CONFIGURACIÓN ===== */
const CONFIG = {
  nombre: "Norma’s Style",
  whatsapp: "59179965999",   // 591 (Bolivia) + 79965999
  mapa: "https://maps.app.goo.gl/H4G52wcb759sCX5cA",
  supabaseUrl: "",           // ej: https://xxxx.supabase.co  (vacío = modo de prueba)
  supabaseKey: ""            // clave pública (publishable / anon)
};
const SB = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
const DEMO_HASH = "98507ab3ba03729ccc363e3b935149c5a030d0a0dceba8c57cc84fa5914af5da";  // solo modo de prueba; con Supabase el acceso lo valida Supabase Auth

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const wa = m => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(m)}`;
const bs = n => (n || n === 0) ? "Bs " + Number(n).toLocaleString("es-BO") : "";
document.querySelectorAll("[data-img]").forEach(e => e.src = IMG[e.dataset.img]);

/* ===== Datos de muestra (solo modo de prueba) ===== */
const SEED = {
  trabajos: [
    {id:"d1", titulo:"Recogido con accesorio", categoria:"Peinados", descripcion:"Recogido con rizos sueltos y joya brillante para eventos.", precio:null, imagen_url:IMG.t1},
    {id:"d2", titulo:"Peinado para 15 años", categoria:"Peinados", descripcion:"Peinado con tiara para el día más especial.", precio:null, imagen_url:IMG.t2},
    {id:"d3", titulo:"Ondas largas", categoria:"Peinados", descripcion:"Ondas con volumen y movimiento, listas para lucir.", precio:null, imagen_url:IMG.t3},
    {id:"d4", titulo:"Peinado de novia", categoria:"Peinados", descripcion:"Semirecogido con rizos y accesorio de flores.", precio:null, imagen_url:IMG.t5},
    {id:"d5", titulo:"Maquillaje artístico", categoria:"Maquillaje", descripcion:"Colores intensos, brillos y delineado gráfico.", precio:null, imagen_url:IMG.t4},
    {id:"d6", titulo:"Maquillaje colorido", categoria:"Maquillaje", descripcion:"Sombras en verde, amarillo y rosa con labios coral.", precio:null, imagen_url:IMG.t3},
    {id:"d7", titulo:"Maquillaje para 15 años", categoria:"Maquillaje", descripcion:"Look suave y luminoso que dura toda la fiesta.", precio:null, imagen_url:IMG.t2},
    {id:"d8", titulo:"Maquillaje natural", categoria:"Maquillaje", descripcion:"Piel fresca y ojos suaves para eventos de día.", precio:null, imagen_url:IMG.t1}
  ],
  portada: [{id:"p1", posicion:1, imagen_url:IMG.t1}, {id:"p2", posicion:2, imagen_url:IMG.t3}, {id:"p3", posicion:3, imagen_url:IMG.t4}],
  redes: [
    {id:"r1", nombre:"Facebook", url:"https://www.facebook.com/profile.php?id=100050961611771&locale=es_LA"},
    {id:"r2", nombre:"TikTok", url:"https://www.tiktok.com/@normastyle1"}
  ]
};

/* ===== Acceso a datos: Supabase (REST) o navegador (modo de prueba) ===== */
const tk = () => sessionStorage.getItem("tk");
async function api(path, o = {}) {
  const r = await fetch(CONFIG.supabaseUrl + path, {method: o.method || "GET", body: o.body,
    headers: {apikey: CONFIG.supabaseKey, Authorization: "Bearer " + (tk() || CONFIG.supabaseKey), ...(o.headers || {})}});
  if (!r.ok) { if (r.status === 401) sessionStorage.removeItem("tk"); throw new Error(await r.text()); }
  return r.status === 204 ? null : r.json();
}
const JH = {"Content-Type": "application/json", Prefer: "return=representation"};
const ORDEN = {trabajos: "created_at.asc", portada: "posicion.asc", redes: "created_at.asc"};
const local = t => { try { const v = JSON.parse(localStorage.getItem("ns_" + t)); if (v) return v; } catch (e) {} return structuredClone(SEED[t]); };
const guardar = (t, a) => localStorage.setItem("ns_" + t, JSON.stringify(a));

const DB = {
  async list(t) { return SB ? api(`/rest/v1/${t}?select=*&order=${ORDEN[t]}`) : local(t); },
  async save(t, o) {
    if (SB) return api(o.id ? `/rest/v1/${t}?id=eq.${o.id}` : `/rest/v1/${t}`, {method: o.id ? "PATCH" : "POST", headers: JH, body: JSON.stringify(o)});
    const a = local(t);
    if (o.id) Object.assign(a.find(x => x.id === o.id), o); else a.push({...o, id: "x" + Date.now()});
    guardar(t, a);
  },
  async del(t, id) {
    if (SB) return api(`/rest/v1/${t}?id=eq.${id}`, {method: "DELETE"});
    guardar(t, local(t).filter(x => x.id !== id));
  },
  async upload(file) {   // reduce la foto (máx. 1000 px) para ahorrar espacio
    const im = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(im.width, im.height));
    const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .82));
    if (!SB) return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    const n = Date.now() + "-" + Math.random().toString(36).slice(2, 7) + ".jpg";
    await api(`/storage/v1/object/fotos/${n}`, {method: "POST", headers: {"Content-Type": "image/jpeg"}, body: blob});
    return `${CONFIG.supabaseUrl}/storage/v1/object/public/fotos/${n}`;
  }
};

/* ===== Sesión de la dueña (solo la usa admin.html) ===== */
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const Auth = {
  ok: () => SB ? !!tk() : sessionStorage.getItem("demo") === "1",
  async login(email, pass) {
    email = email.trim().toLowerCase();
    if (SB) {
      const r = await fetch(CONFIG.supabaseUrl + "/auth/v1/token?grant_type=password", {method: "POST",
        headers: {apikey: CONFIG.supabaseKey, "Content-Type": "application/json"}, body: JSON.stringify({email, password: pass})});
      if (!r.ok) throw new Error("login"); return sessionStorage.setItem("tk", (await r.json()).access_token);
    }
    if (await sha(email + ":" + pass) !== DEMO_HASH) throw new Error("login");
    sessionStorage.setItem("demo", "1");
  },
  out() { sessionStorage.removeItem("tk"); sessionStorage.removeItem("demo"); }
};

/* ===== Íconos de redes sociales ===== */
const ICON = {
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.5c0-.8.2-1.3 1.4-1.3H17V2.2C16.7 2.1 15.8 2 14.700 2 12.300 2 10.700 3.500 10.700 6v2H8v3.200h2.700V22H14V11.200h2.600L17 8z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.500" cy="6.500" r="1" fill="currentColor"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.500 2h-3.200v13.200a2.900 2.900 0 1 1-2.900-2.900c.3 0 .6 0 .8.100V9.100a6.100 6.100 0 1 0 5.300 6.100V8.700a7.400 7.400 0 0 0 4.300 1.400V6.900a4.300 4.300 0 0 1-4.300-4.900z"/></svg>'
};
const iconFor = n => { n = (n || "").toLowerCase(); const k = Object.keys(ICON).find(k => n.includes(k)); return k ? ICON[k] : `<b>${esc(n.charAt(0).toUpperCase() || "+")}</b>`; };
