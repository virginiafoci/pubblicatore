// LINGUE (27/12/2026): Aura in italiano e in inglese.
// L'italiano è la lingua in cui è scritta Aura e resta la predefinita: in italiano questo file non tocca niente.
// In inglese carica il file delle traduzioni (lingue-en.js: testo italiano -> testo inglese) e sostituisce a schermo
// i testi dell'interfaccia man mano che compaiono. Non cambia dati, permessi né invii: lavora solo su ciò che si vede.
// Regole:
//  - si traduce solo un testo che coincide con una voce del file (intera, o con parti variabili al posto di {0}, {1}…);
//    quello che scrivono le persone (didascalie, note, nomi, messaggi) non è nel file e resta com'è;
//  - mai dentro campi di scrittura (textarea, input, testo modificabile);
//  - date, ore e numeri prendono il formato inglese; il fuso orario non cambia.
// Scelta della lingua: selettore IT / EN, ricordato sul dispositivo e salvato nel profilo (profiles.lingua).
// Al primo accesso vale la lingua del browser. Le pagine in /en/ e la pagina di approvazione del cliente la fissano da sole.
(() => {
  const CHIAVE = "aura_lingua";
  const qui = document.currentScript?.src ?? "";
  const fissa = window.AURA_LINGUA_FISSA === "en" || window.AURA_LINGUA_FISSA === "it" ? window.AURA_LINGUA_FISSA : null;
  let salvata = null; try { salvata = localStorage.getItem(CHIAVE); } catch (_) { /* navigazione privata */ }
  // ?l=en oppure ?l=it nell'indirizzo (lo mettono le pagine pubbliche inglesi): vale come scelta fatta
  const daLink = new URLSearchParams(location.search).get("l");
  if (daLink === "en" || daLink === "it") { salvata = daLink; try { localStorage.setItem(CHIAVE, daLink); } catch (_) { /* resta per questa visita */ } }
  if (salvata !== "en" && salvata !== "it") salvata = null;
  const delBrowser = /^en\b/i.test(navigator.language || "") ? "en" : "it";
  let lang = fissa ?? salvata ?? delBrowser;

  const esatti = new Map(); let modelli = [], pronto = false, osserva = null;
  const SALTA = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
  const ATTR = ["placeholder", "title", "aria-label", "alt"];
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function compila(it, en) {
    const pezzi = it.split(/\{\d+\}/), ordine = [...it.matchAll(/\{(\d+)\}/g)].map(m => +m[1]);
    const lettere = pezzi.join("").replace(/[^A-Za-zÀ-ÿ]/g, "").length;
    if (lettere < 3) return null;
    // un modello corto che inizia o finisce con una parte variabile vale solo per testi brevi: così non tocca frasi scritte dalle persone
    const corto = lettere < 14 && (pezzi[0] === "" || pezzi[pezzi.length - 1] === "");
    const buco = corto ? "([^\\n]{0,48}?)" : "([\\s\\S]*?)";
    return { re: new RegExp("^" + pezzi.map(reEsc).join(buco) + "$"), en, ordine, lettere, testa: pezzi[0].slice(0, 3) };
  }
  function carica(diz) {
    for (const [it, en] of Object.entries(diz)) {
      if (typeof en !== "string" || !en || en === it) continue;
      if (/\{\d+\}/.test(it)) { const m = compila(it, en); if (m) modelli.push(m); } else esatti.set(it, en);
    }
    modelli.sort((a, b) => b.lettere - a.lettere);
    pronto = true; avvia();
  }
  function nucleo(testo, giro) {
    const e = esatti.get(testo); if (e !== undefined) return e;
    if (giro > 2 || testo.length > 900) return null;
    if (testo.includes(" · ")) { // righe composte: "Cliente · ogni mese · avviso 7 giorni prima"
      let uno = false; const p = testo.split(" · ").map(x => { const y = x.trim() ? nucleo(x.trim(), giro + 1) : null; if (y != null) uno = true; return y ?? x; });
      if (uno) return p.join(" · ");
    }
    for (const m of modelli) {
      if (m.testa && !testo.startsWith(m.testa)) continue;
      const r = m.re.exec(testo); if (!r) continue;
      return m.en.replace(/\{(\d+)\}/g, (_, n) => { const v = r[m.ordine.indexOf(+n) + 1] ?? ""; const pulito = v.trim().replace(/\s+/g, " "); const t = pulito.length > 1 ? nucleo(pulito, giro + 1) : null; return t == null ? v : v.replace(v.trim(), t); });
    }
    return null;
  }
  // t("testo italiano") -> inglese se la lingua è l'inglese e la voce esiste, altrimenti lo stesso testo
  function t(s) {
    if (lang !== "en" || !pronto || typeof s !== "string" || s.length < 2) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), cuore = m[2].replace(/\s+/g, " ");
    if (cuore.length < 2 || !/[A-Za-zÀ-ÿ]/.test(cuore)) return s;
    const x = nucleo(cuore, 0); return x == null ? s : m[1] + x + m[3];
  }
  function attributi(el) {
    for (const a of ATTR) { const v = el.getAttribute?.(a); if (v) { const n = t(v); if (n !== v) el.setAttribute(a, n); } }
    if (el.nodeName === "INPUT" && /^(button|submit)$/i.test(el.type) && el.value) { const n = t(el.value); if (n !== el.value) el.value = n; }
  }
  function testo(n) {
    const p = n.parentNode; if (!p || SALTA.has(p.nodeName) || p.isContentEditable) return;
    if (p.closest && p.closest("[data-nt]")) return; // data-nt = non tradurre (testo scritto da persone)
    const v = n.nodeValue; if (!v || v.length < 2) return;
    const x = t(v); if (x !== v) n.nodeValue = x;
  }
  function albero(radice) {
    if (radice.nodeType === 3) return testo(radice);
    if (radice.nodeType !== 1 || SALTA.has(radice.nodeName)) return;
    attributi(radice);
    const w = document.createTreeWalker(radice, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeType === 1 && SALTA.has(n.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? testo(n) : attributi(n);
  }
  function avvia() {
    if (lang !== "en" || !pronto || osserva) return;
    document.documentElement.lang = "en";
    albero(document.documentElement);
    osserva = new MutationObserver((lista) => {
      for (const m of lista) {
        if (m.type === "childList") m.addedNodes.forEach(albero);
        else if (m.type === "characterData") testo(m.target);
        else if (m.type === "attributes") attributi(m.target);
      }
    });
    osserva.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    for (const f of ["alert", "confirm", "prompt"]) { const o = window[f]; window[f] = function (msg, ...r) { return o.call(window, t(String(msg ?? "")), ...r); }; }
  }
  // date, ore e numeri nel formato inglese (giorno/mese/anno, 24 ore): il fuso richiesto dal codice resta quello
  let formati = false;
  function formatiInglesi() {
    if (formati) return; formati = true;
    const loc = (l) => (typeof l === "string" && /^(it|de)(-|$)/i.test(l) ? "en-GB" : l);
    for (const [proto, nomi] of [[Date.prototype, ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"]], [Number.prototype, ["toLocaleString"]]])
      for (const n of nomi) { const o = proto[n]; proto[n] = function (l, ...r) { return o.call(this, loc(l), ...r); }; }
    for (const nome of ["DateTimeFormat", "NumberFormat"]) {
      const O = Intl[nome]; const N = function (l, o) { return new O(loc(l), o); };
      N.prototype = O.prototype; N.supportedLocalesOf = O.supportedLocalesOf.bind(O); Intl[nome] = N;
    }
  }
  function prendiDizionario(subito) {
    if (window.AURA_EN) return carica(window.AURA_EN);
    const src = qui ? qui.replace(/lingue\.js(\?.*)?$/, "lingue-en.js$1") : "lingue-en.js";
    if (subito && document.readyState === "loading") document.write(`<script src="${src}"><\/script>`); // prima del resto della pagina, così nulla lampeggia in italiano
    else { const s = document.createElement("script"); s.src = src; document.head.appendChild(s); }
  }
  // passa all'inglese senza ricaricare (la usa la pagina di approvazione, che conosce la lingua solo dopo aver letto il cliente)
  function usa(l) {
    if (l !== "en" || lang === "en") return;
    lang = "en"; A.lang = "en"; formatiInglesi(); prendiDizionario(false);
  }
  async function scegli(l) {
    if (l !== "en" && l !== "it") return;
    try { localStorage.setItem(CHIAVE, l); } catch (_) { /* resta per questa visita */ }
    try { if (typeof sb !== "undefined" && (await sb.auth.getSession()).data?.session) await sb.rpc("imposta_mia_lingua", { p_lingua: l }); } catch (_) { /* la scelta resta sul dispositivo */ }
    if (l !== lang) location.reload();
  }
  // dopo l'accesso: vale la lingua salvata nel profilo; se il profilo non ne ha una, ci scrivo quella in uso (primo accesso)
  function profilo(delProfilo) {
    if (fissa) return;
    if (delProfilo === "en" || delProfilo === "it") {
      if (delProfilo !== lang) { let gia = null; try { gia = sessionStorage.getItem("aura_lingua_giro"); } catch (_) {} if (gia) return; try { sessionStorage.setItem("aura_lingua_giro", "1"); localStorage.setItem(CHIAVE, delProfilo); } catch (_) { return; } location.reload(); }
      else { try { localStorage.setItem(CHIAVE, lang); } catch (_) {} }
    } else scegli(lang);
  }

  // ---------- selettore IT / EN ----------
  const stile = document.createElement("style");
  stile.textContent = `.lg-sel { display:inline-flex; border:1px solid rgba(120,130,160,.45); border-radius:999px; overflow:hidden; font:600 12px/1 system-ui,-apple-system,Segoe UI,Arial,sans-serif; background:#fff; vertical-align:middle; flex:none; }
    .lg-sel button { all:unset; cursor:pointer; padding:6px 9px; color:#4b5568; } .lg-sel button.on { background:#17203a; color:#fff; } .lg-sel button:focus-visible { outline:2px solid #2b4fd6; outline-offset:-2px; }
    .lg-sel.lg-fisso { position:fixed; top:10px; right:10px; z-index:2147483000; box-shadow:0 2px 10px rgba(23,32,58,.12); }`;
  let sel = null;
  function selettore() {
    if (fissa || window.AURA_LINGUA_SENZA_SELETTORE) return;
    if (!sel) {
      sel = document.createElement("span"); sel.className = "lg-sel"; sel.setAttribute("role", "group"); sel.setAttribute("aria-label", "Lingua");
      sel.innerHTML = `<button type="button" data-l="it" aria-label="Italiano">IT</button><button type="button" data-l="en" aria-label="English">EN</button>`;
      sel.querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.l === lang); b.setAttribute("aria-pressed", b.dataset.l === lang ? "true" : "false"); b.onclick = () => scegli(b.dataset.l); });
      (document.head ?? document.documentElement).appendChild(stile);
    }
    const visibile = (e) => e && e.offsetParent !== null;
    const posto = [...document.querySelectorAll("[data-lingua]")].find(visibile);
    const esci = document.getElementById("btnLogout");
    if (posto) { if (sel.parentNode !== posto) { sel.classList.remove("lg-fisso"); posto.appendChild(sel); } }
    else if (visibile(esci)) { if (sel.nextSibling !== esci) { sel.classList.remove("lg-fisso"); esci.before(sel); } }
    else if (document.body && (sel.parentNode !== document.body || !sel.classList.contains("lg-fisso"))) { sel.classList.add("lg-fisso"); document.body.appendChild(sel); }
  }

  const A = window.AuraLingua = { lang, t, usa, scegli, profilo, delBrowser };
  document.documentElement.lang = lang;
  if (lang === "en") { formatiInglesi(); prendiDizionario(true); }
  window.AuraLinguaCarica = carica; // la chiama lingue-en.js appena arriva
  const parti = () => { selettore(); setInterval(selettore, 1500); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", parti) : parti();
  // pannello principale: quando il profilo è stato letto, allineo la lingua
  let giri = 0; const aspetta = setInterval(() => {
    giri++;
    try { if (typeof S !== "undefined" && S && S.me && S.me.user_id) { clearInterval(aspetta); profilo(S.me.lingua ?? null); } } catch (_) { /* pagina senza pannello */ }
    if (giri > 120) clearInterval(aspetta);
  }, 500);
})();
