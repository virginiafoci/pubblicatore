// Pubblicatore - TESTO E FOTO UGUALI PER TUTTI, DIVERSI SE SERVE (30/11/2026)
// Il primo testo vale per tutti i social; sotto "Testi diversi per singolo social" si può cambiarlo solo per uno.
// Le foto scelte valgono per tutti; con i pulsanti "Foto per…" si sceglie una serie diversa per un social
// (stesso caricamento, libreria e ritaglio dell'editor). Si salva in posts.media_social.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    #pPerSoc{margin:10px 0;border:1px solid var(--line);border-radius:12px;padding:6px 12px;background:var(--card)}
    #pPerSoc summary{cursor:pointer;font-weight:600;font-size:13.5px;padding:4px 0}
    #pPerSoc .note{font-size:12px}
    .ms-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0 2px;font-size:12.5px}
    .ms-bar button{font-size:12px;padding:4px 10px;border-radius:999px}
    .ms-bar button.on{background:var(--ink,#1d1d1f);color:#fff;border-color:transparent}
    .ms-bar button.diff:after{content:" ●";color:#e8590c}
    .ms-banner{margin:6px 0;padding:6px 10px;border-radius:10px;background:#fff4e5;color:#7a4300;font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    body.dark .ms-banner{background:#3a2a12;color:#ffd8a8}`;
  document.head.appendChild(css);

  // ---------- TESTI ----------
  const capFb = $("pCapFb");
  capFb.previousElementSibling.innerHTML = `Testo per tutti i social <span class="note">(oppure scrivi qui un brief e usa “Scrivi da brief”)</span>`;
  const fbRow = capFb.nextElementSibling;            // riga con pulsanti AI e contatore
  const det = document.createElement("details"); det.id = "pPerSoc";
  det.innerHTML = `<summary>Testi diversi per singolo social</summary>
    <p class="note" style="margin:2px 0 8px">Lascia vuoto un campo e quel social usa il testo per tutti.</p>
    <label>Solo Facebook</label><textarea id="pCapFbOnly" placeholder="Vuoto = testo per tutti"></textarea>`;
  fbRow.after(det);
  // Instagram: etichetta, testo e riga pulsanti
  const ig = $("pCapIg"), igLbl = ig.previousElementSibling, igRow = ig.nextElementSibling;
  igLbl.textContent = "Solo Instagram"; ig.placeholder = "Vuoto = testo per tutti";
  det.append(igLbl, ig, igRow);
  // LinkedIn, Threads e Google compaiono qui solo se il social è spuntato
  ["pLiBox", "pThBox", "pGoBox"].forEach(id => { const b = document.getElementById(id); if (b) det.append(b); });
  const fixNote = (id) => { const t = document.getElementById(id); if (!t) return; t.placeholder = "Vuoto = testo per tutti"; const n = t.previousElementSibling?.querySelector(".note"); if (n) n.textContent = "(vuoto = testo per tutti)"; };
  ["pCapLi", "pCapTh", "pCapGo", "pCapTt"].forEach(fixNote);
  if ($("btnCopy")) $("btnCopy").textContent = "Copia dal testo per tutti";
  const OVR = ["pCapFbOnly", "pCapIg", "pCapLi", "pCapTh", "pCapGo", "pCapTt"];

  // ---------- FOTO ----------
  const SOC = [["facebook", "Facebook", "pFb"], ["instagram", "Instagram", "pIg"], ["linkedin", "LinkedIn", "pLi"],
               ["threads", "Threads", "pTh"], ["tiktok", "TikTok", "pTt"], ["google", "Google", "pGo"]];
  let tgt = "all", main = [], soc = {};
  const bar = document.createElement("div"); bar.className = "ms-bar"; bar.id = "msBar";
  const banner = document.createElement("div"); banner.className = "ms-banner"; banner.style.display = "none";
  $("pMedia").before(bar); bar.after(banner);
  const checked = (k) => { const s = SOC.find(x => x[0] === k); const el = s && document.getElementById(s[2]); return el ? el.checked : false; };
  function store() { if (tgt === "all") main = [...S.sel]; else soc[tgt] = [...S.sel]; }
  function switchTo(t) {
    store(); tgt = t;
    if (t === "all") S.sel = [...main];
    else S.sel = [...(soc[t] ?? main)];
    drawMedia(); drawBar();
  }
  function drawBar() {
    const vis = SOC.filter(([k]) => checked(k) || soc[k]);
    bar.innerHTML = `<span class="note">Foto:</span><button type="button" data-ms="all" class="${tgt === "all" ? "on" : ""}">Per tutti</button>` +
      vis.map(([k, n]) => `<button type="button" data-ms="${k}" class="${tgt === k ? "on" : ""} ${soc[k] ? "diff" : ""}" title="${soc[k] ? "Foto diverse da quelle per tutti" : "Usa le foto per tutti"}">Solo ${n}</button>`).join("");
    bar.querySelectorAll("[data-ms]").forEach(b => b.onclick = () => switchTo(b.dataset.ms));
    bar.style.display = vis.length > 1 || tgt !== "all" ? "" : "none";
    if (tgt === "all") { banner.style.display = "none"; return; }
    const n = SOC.find(x => x[0] === tgt)[1];
    banner.style.display = "";
    banner.innerHTML = `Stai scegliendo le foto solo per <b>${n}</b>: carica, togli, riordina o ritaglia qui sotto. <button type="button" class="sm" id="msBack">Fatto</button> <button type="button" class="sm" id="msReset">Usa quelle per tutti</button>`;
    $("msBack").onclick = () => switchTo("all");
    $("msReset").onclick = () => { delete soc[tgt]; tgt = "all"; S.sel = [...main]; drawMedia(); drawBar(); toast(`${n}: torna a usare le foto per tutti`); };
  }
  SOC.forEach(([, , id]) => document.getElementById(id)?.addEventListener("change", drawBar));

  // ---------- APERTURA ----------
  const origOpen = openEditor;
  openEditor = function (p, whenLocal) {
    tgt = "all"; soc = JSON.parse(JSON.stringify(p?.media_social ?? {}));
    origOpen(p, whenLocal);
    main = [...S.sel];
    const common = p ? (p.caption_all ?? p.caption_facebook ?? p.caption_instagram ?? "") || p.caption_instagram || p.caption_linkedin || "" : "";
    capFb.value = common; $("pCapFbOnly").value = p && p.caption_facebook && p.caption_facebook !== common ? p.caption_facebook : "";
    for (const id of ["pCapIg", "pCapLi", "pCapTh", "pCapGo", "pCapTt"]) { const t = document.getElementById(id); if (t && t.value === common) t.value = ""; }
    det.open = OVR.some(id => document.getElementById(id)?.value.trim());
    drawBar(); capFb.dispatchEvent(new Event("input"));
  };

  // ---------- SALVATAGGIO ----------
  const origFrom = sb.from.bind(sb);
  sb.from = function (t) {
    const q = origFrom(t);
    if (t === "posts" && S.__soc) {
      const extra = S.__soc, oi = q.insert.bind(q), ou = q.update.bind(q);
      q.insert = (row, ...a) => oi(Array.isArray(row) ? row.map(r => ({ ...r, ...extra })) : { ...row, ...extra }, ...a);
      q.update = (row, ...a) => ou({ ...row, ...extra }, ...a);
    }
    return q;
  };
  const origSave = save;
  save = async function (asCopy = false) {
    if (tgt !== "all") switchTo("all");
    // tolgo le serie uguali a quelle per tutti o di social non spuntati
    const clean = {};
    for (const [k, list] of Object.entries(soc)) if (checked(k) && list.length && JSON.stringify(list) !== JSON.stringify(main)) clean[k] = list;
    // ogni testo vuoto prende il testo per tutti (solo durante il salvataggio, poi i campi tornano come prima)
    const common = capFb.value, keep = {};
    S.__soc = { media_social: clean, caption_all: common };
    OVR.concat("pCapFb").forEach(id => { const t = document.getElementById(id); if (t) keep[id] = t.value; });
    capFb.value = keep.pCapFbOnly.trim() ? keep.pCapFbOnly : common;
    for (const id of ["pCapIg", "pCapLi", "pCapTh", "pCapGo", "pCapTt"]) { const t = document.getElementById(id); if (t && !t.value.trim()) t.value = common; }
    try { return await origSave(asCopy); }
    finally { S.__soc = null; for (const [id, v] of Object.entries(keep)) { const t = document.getElementById(id); if (t) t.value = v; } }
  };
  if (S.me && !document.getElementById("app").hidden) drawBar();
})();
