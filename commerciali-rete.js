// AURA COMMERCIALI, USO SENZA RETE (31/12/2026)
// Tiene sul telefono una copia dei dati della persona e una coda delle modifiche fatte senza rete; quando la rete torna le invia, in ordine.
// - La copia sta solo su questo dispositivo, divisa per persona, e si cancella quando si esce. Oltre 14 giorni senza rete non si apre più.
// - Ogni riga nuova riceve il suo identificativo qui: se un invio arriva due volte, la riga resta una sola.
// - Le regole di accesso restano sul server: una modifica non ammessa viene rifiutata all'invio e la persona lo vede.
(() => {
  const TAB = new Set(["crm_contatti", "crm_eventi", "crm_mandanti", "crm_listino", "crm_preventivi", "crm_preventivi_link", "crm_impostazioni", "crm_ordini"]);
  const CHIAVE = { crm_preventivi_link: "preventivo_id", crm_impostazioni: "owner_id" }, chiaveDi = (t) => CHIAVE[t] ?? "id";
  const ATTESA = 9000, GIORNI = 14;
  const eRete = (e) => !!e && !e.code && /fetch|network|load failed|timeout|abort|connection/i.test(String(e.message ?? e) + String(e.name ?? ""));
  const nuovoId = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  let uid = null, copia = null, coda = [], scartate = [], giu = false, dbp = null, salva = null, invio = null; const ascolta = [];
  const stato = () => ({ senzaRete: giu || !navigator.onLine, inCoda: coda.length, scartate });
  const avvisa = () => ascolta.forEach((f) => { try { f(stato()); } catch (_) {} });
  const db = () => dbp ??= new Promise((ok, no) => { const r = indexedDB.open("aura-commerciali", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const leggi = async (k) => { try { const d = await db(); return await new Promise((ok) => { const r = d.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); }); } catch (_) { return undefined; } };
  const scrivi = async (k, v) => { try { const d = await db(); await new Promise((ok, no) => { const t = d.transaction("kv", "readwrite"); v === undefined ? t.objectStore("kv").delete(k) : t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = no; t.onabort = no; }); return true; } catch (_) { return false; } };
  const ricorda = () => { clearTimeout(salva); salva = setTimeout(() => { if (uid) scrivi("dati:" + uid, copia); }, 600); };
  const salvaCoda = () => scrivi("coda:" + uid, { coda, scartate });
  const tab = (t) => copia.t[t] ??= [];

  // sessione salvata sul telefono: serve per aprire Aura quando non c'è rete
  const sessioneLocale = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k)) { const s = JSON.parse(localStorage.getItem(k)); return s?.user ? s : s?.currentSession ?? null; } } } catch (_) {} return null; };
  async function apri(u) {
    if (!u || uid === u) return; uid = u; copia = (await leggi("dati:" + u)) ?? { t: {}, ok: 0, ammesso: false };
    const c = await leggi("coda:" + u); coda = c?.coda ?? []; scartate = c?.scartate ?? []; avvisa();
  }

  // le stesse operazioni, sulla copia del telefono
  function locale(t, passi, scrive) {
    let op = "select", v = null, filtri = [], ordini = [], fetta = null, uno = null, conta = false, solo = false; const righe = tab(t), K = chiaveDi(t);
    for (const [m, a] of passi) {
      if (m === "select") { if (a[1]?.count) conta = true; if (a[1]?.head) solo = true; }
      else if (["insert", "update", "upsert", "delete"].includes(m)) { op = m; v = a[0]; }
      else if (m === "eq") filtri.push((r) => r[a[0]] === a[1]); else if (m === "neq") filtri.push((r) => r[a[0]] !== a[1]); else if (m === "in") filtri.push((r) => a[1].includes(r[a[0]]));
      else if (m === "is") filtri.push((r) => (r[a[0]] ?? null) === a[1]); else if (m === "gte") filtri.push((r) => r[a[0]] >= a[1]); else if (m === "lte") filtri.push((r) => r[a[0]] <= a[1]);
      else if (m === "like") { const p = String(a[1]).replace(/%$/, ""); filtri.push((r) => String(r[a[0]] ?? "").startsWith(p)); }
      else if (m === "order") ordini.push([a[0], a[1]?.ascending === false ? -1 : 1]); else if (m === "limit") fetta = [0, a[0] - 1]; else if (m === "range") fetta = a;
      else if (m === "single" || m === "maybeSingle") uno = m; else return { data: null, error: { message: "Serve la rete per questa operazione" } };
    }
    let out;
    if (op === "insert" || op === "upsert") { out = [].concat(v).map((x) => { const i = righe.findIndex((r) => r[K] === x[K]); if (i >= 0) return Object.assign(righe[i], x); righe.push({ ...x }); return righe[righe.length - 1]; }); }
    else {
      out = righe.filter((r) => filtri.every((f) => f(r)));
      if (op === "update") out.forEach((r) => Object.assign(r, v));
      if (op === "delete") { const via = new Set(out.map((r) => r[K])); copia.t[t] = righe.filter((r) => !via.has(r[K]));
        if (t === "crm_contatti") for (const f of ["crm_eventi", "crm_preventivi", "crm_preventivi_link", "crm_ordini"]) copia.t[f] = tab(f).filter((r) => !via.has(r.contatto_id));
        if (t === "crm_mandanti") for (const f of ["crm_eventi", "crm_preventivi", "crm_listino", "crm_ordini"]) tab(f).forEach((r) => { if (via.has(r.mandante_id)) r.mandante_id = null; }); }
    }
    if (scrive) ricorda();
    const n = out.length; out = out.slice(); ordini.reverse().forEach(([k, d]) => out.sort((x, y) => { const p = x[k] ?? "", q = y[k] ?? ""; return (typeof p === "number" && typeof q === "number" ? p - q : String(p).localeCompare(String(q))) * d; }));
    if (fetta) out = out.slice(fetta[0], fetta[1] + 1);
    out = JSON.parse(JSON.stringify(out));
    return { data: solo ? null : uno ? out[0] ?? null : out, count: conta ? n : null, error: uno === "single" && !out.length ? { message: "non trovato" } : null };
  }
  // dopo una lettura riuscita aggiorna la copia: se era tutta la tabella la sostituisce, altrimenti solo le righe chieste
  function impara(t, passi, data) {
    if (data == null) return; const righe = [].concat(data), K = chiaveDi(t); if (righe.length && righe[0][K] === undefined) return;
    const eq = passi.filter((p) => p[0] === "eq"), altri = passi.some((p) => ["in", "is", "gte", "lte", "like", "neq", "single"].includes(p[0])), ran = passi.find((p) => p[0] === "range"), lim = passi.find((p) => p[0] === "limit");
    const idx = new Map(tab(t).map((r) => [r[K], r])), nuove = righe.map((r) => ({ ...(idx.get(r[K]) ?? {}), ...r }));
    const intera = !altri && (!lim || righe.length < lim[1][0]) && (!ran || ran[1][0] === 0), visti = new Set(nuove.map((r) => r[K]));
    copia.t[t] = [...tab(t).filter((r) => !visti.has(r[K]) && !(intera && eq.every((p) => r[p[1][0]] === p[1][1]))), ...nuove]; copia.ok = Date.now(); ricorda();
  }
  const entro = (p) => Promise.race([Promise.resolve(p), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ATTESA))]);
  const reale = async (c, t, passi) => { let q = c.from(t); for (const [m, a] of passi) q = q[m](...a); try { const r = await entro(q); return r; } catch (e) { return { data: null, error: { message: String(e?.message ?? e) } }; } };

  async function svuota(c) { // manda la coda in ordine; si ferma alla prima mancanza di rete
    if (invio) return invio; if (!coda.length || !navigator.onLine) return !coda.length;
    invio = (async () => {
      while (coda.length) { const o = coda[0]; let passi = o.passi;
        if (passi[0][0] === "insert") passi = [["upsert", [passi[0][1][0], { onConflict: "id", ignoreDuplicates: true }]]]; // già arrivata? resta una sola
        const r = await reale(c, o.t, passi.filter((p) => !["select", "single", "maybeSingle"].includes(p[0])));
        if (eRete(r.error)) { giu = true; return false; }
        coda.shift(); if (r.error) scartate = [...scartate, { t: o.t, che: r.error.message.slice(0, 160), il: new Date().toISOString() }].slice(-20);
        await salvaCoda(); avvisa(); }
      giu = false; return true;
    })();
    try { return await invio; } finally { invio = null; avvisa(); }
  }
  async function esegui(c, t, passi) {
    const s = passi.find((p) => ["insert", "update", "upsert", "delete"].includes(p[0]));
    if (!uid) return reale(c, t, passi);
    if (s && s[0] === "insert" && !CHIAVE[t]) { const ora = new Date().toISOString(); s[1][0] = Array.isArray(s[1][0]) ? s[1][0].map((x) => ({ id: nuovoId(), ...x })) : { id: nuovoId(), ...s[1][0] }; s.ora = ora; }
    const conRete = navigator.onLine && (!coda.length || await svuota(c));
    if (conRete) {
      const r = await reale(c, t, passi);
      if (!eRete(r.error)) { if (giu) { giu = false; avvisa(); } if (!r.error) { if (!s) impara(t, passi, r.data); else { locale(t, passi, true); if (r.data) impara(t, [["in", []]], r.data); } } return r; }
    }
    if (!giu) { giu = true; avvisa(); }
    if (!s) return copia.ok ? locale(t, passi) : { data: null, error: { message: "Senza rete" } };
    if (t === "crm_impostazioni" || t === "crm_preventivi_link" || s[0] === "upsert") return { data: null, error: { message: "Serve la rete per questa modifica" } };
    if (s[0] === "insert") { const base = { owner_id: uid, created_at: s.ora, ...(t === "crm_contatti" ? { stato: "nuovo", updated_at: s.ora } : t === "crm_preventivi" ? { stato: "inviato" } : t === "crm_ordini" ? { stato: "da_inviare" } : {}) }; s[1][0] = Array.isArray(s[1][0]) ? s[1][0].map((x) => ({ ...base, ...x })) : { ...base, ...s[1][0] }; }
    coda.push({ t, passi: JSON.parse(JSON.stringify(passi)) }); const ok = await salvaCoda();
    if (!ok) { coda.pop(); return { data: null, error: { message: "Il telefono non ha spazio per salvare" } }; }
    const r = locale(t, passi, true); avvisa(); return r;
  }
  const METODI = ["select", "insert", "update", "upsert", "delete", "eq", "neq", "in", "is", "gte", "lte", "like", "order", "limit", "range", "single", "maybeSingle"];

  window.senzaRete = (c) => {
    if (!("indexedDB" in window)) return c;
    const auth = new Proxy(c.auth, { get: (a, k) => {
      if (k === "getSession") return async () => {
        const l = sessioneLocale(); if (!navigator.onLine && l) { await apri(l.user.id); if (copia.ok && Date.now() - copia.ok < GIORNI * 864e5) return { data: { session: l }, error: null }; }
        const r = await a.getSession(); if (r.data?.session) await apri(r.data.session.user.id); return r; };
      if (k === "signOut") return async (...x) => { const u = uid; uid = null; clearTimeout(salva); if (u) { await scrivi("dati:" + u); await scrivi("coda:" + u); } coda = []; copia = null; return a.signOut(...x); };
      const v = a[k]; return typeof v === "function" ? v.bind(a) : v; } });
    const p = new Proxy(c, { get: (o, k) => {
      if (k === "auth") return auth;
      if (k === "from") return (t) => { if (!TAB.has(t)) return o.from(t); const passi = []; const q = {}; METODI.forEach((m) => q[m] = (...a) => { passi.push([m, a]); return q; }); let pr = null; q.then = (a, b) => (pr ??= esegui(o, t, passi)).then(a, b); return q; };
      if (k === "rpc") return async (f, ...x) => { if (f !== "crm_ammesso" || !uid) return o.rpc(f, ...x); let r; try { r = navigator.onLine ? await entro(o.rpc(f, ...x)) : { error: { message: "network" } }; } catch (e) { r = { error: { message: "timeout" } }; }
        if (!eRete(r.error)) { if (!r.error) { copia.ammesso = r.data === true; ricorda(); } return r; } giu = true; avvisa(); return copia.ammesso && Date.now() - copia.ok < GIORNI * 864e5 ? { data: true, error: null } : r; };
      const v = o[k]; return typeof v === "function" ? v.bind(o) : v; } });
    window.AuraRete = { stato, quando: (f) => { ascolta.push(f); }, invia: () => svuota(c), dimentica: async () => { scartate = []; await salvaCoda(); avvisa(); } };
    window.addEventListener("online", async () => { giu = false; const n = coda.length; const ok = await svuota(c); avvisa(); if (ok) window.dispatchEvent(new CustomEvent("aura-rete-tornata", { detail: { inviate: n } })); });
    window.addEventListener("offline", avvisa);
    return p;
  };
  // la pagina e i suoi file, per aprirla senza rete (li serve sw.js solo quando la rete manca)
  window.preparaGuscio = async () => { if (!("caches" in window)) return; try { const g = await caches.open("aura-commerciali"); const f = ["contatti.html", ...[...document.querySelectorAll("script[src]")].map((s) => s.src).filter((s) => !/stripe/.test(s)), "contatti.webmanifest", "aura-logo-chiaro.svg", "aura-logo.svg", "aura-figtree.woff2", ...[...document.querySelectorAll("link[rel=stylesheet]")].map((l) => l.href), "icon-192.png", "aura-sans-regular.ttf", "aura-figtree-regular.ttf", "aura-figtree-bold.ttf", "aura-sans-bold.ttf", "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js", "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js"];
    await Promise.all(f.map(async (u) => { try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok) await g.put(u, r); } catch (_) {} })); } catch (_) {} };
})();
