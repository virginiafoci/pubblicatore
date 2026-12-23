// Pubblicatore - modulo TEMA: grafica a colori Socialmediare, animazioni leggere,
// ricerca clienti e versione da telefono (barra in basso, pulsante +, scelta cliente a tendina).
// Non tocca dati né pubblicazione: cambia solo l'aspetto e la navigazione.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    :root { --bg:#fbf7f4; --card:#fff; --ink:#1f1d2b; --muted:#6f6a7d; --line:#ece6e1; --accent:#c94f35; --soft:#fdeee8;
      --warn:#c8372d; --gold:#d99a12; --coral:#e8735a; --violet:#6c5ce7; --teal:#139c93; --blue:#3a6ea5; --green:#1f9d6b; --pink:#e0679a;
      --shadow:0 1px 2px rgba(31,29,43,.06), 0 6px 18px rgba(31,29,43,.06); }
    body { background:var(--bg); -webkit-tap-highlight-color:transparent; }
    header { background:var(--ink); border-bottom:none; color:#fff; padding:10px 22px; box-shadow:0 2px 12px rgba(31,29,43,.25); }
    header h1 { color:#fff; display:flex; align-items:center; gap:9px; font-size:18px; letter-spacing:.2px; }
    header h1::before { content:""; width:16px; height:16px; border-radius:4px; background:linear-gradient(135deg,#f2a792,var(--coral)); display:inline-block; }
    nav button { color:#c9c5d6; border-radius:20px; padding:7px 13px; transition:background .15s, color .15s; }
    nav button:hover { color:#fff; background:rgba(255,255,255,.08); }
    nav button.on { background:var(--coral); color:#fff; }
    header button:not(.primary) { background:transparent; color:#e9e6f2; border-color:rgba(255,255,255,.25); }
    header button:not(.primary):hover { background:rgba(255,255,255,.1); }
    button { border-radius:10px; transition:transform .12s, box-shadow .15s, background .15s; }
    button:active { transform:scale(.97); }
    button.primary { background:linear-gradient(135deg,#e2664b,var(--accent)); border:none; color:#fff; font-weight:600; box-shadow:0 2px 8px rgba(201,79,53,.35); }
    button.primary:hover { box-shadow:0 4px 14px rgba(201,79,53,.45); }
    input:focus, textarea:focus, select:focus { outline:none; border-color:var(--coral); box-shadow:0 0 0 3px rgba(232,115,90,.18); }
    .card { border:none; border-radius:14px; box-shadow:var(--shadow); }
    h2 { color:var(--muted); letter-spacing:1px; }
    .client { border-radius:10px; transition:background .15s; position:relative; }
    .client:hover { background:#f7f2ee; }
    .client.active { background:var(--soft); color:var(--ink); }
    .client.active::before { content:""; position:absolute; left:0; top:6px; bottom:6px; width:3px; border-radius:3px; background:var(--coral); }
    .dot { width:12px; height:12px; box-shadow:0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,.06); }
    .th-search { margin-bottom:8px; }
    .kpi, .hm-kpi { border:none; border-radius:14px; box-shadow:var(--shadow); position:relative; overflow:hidden; padding:14px 14px 12px 18px; transition:transform .15s, box-shadow .15s; }
    .kpi::before, .hm-kpi::before { content:""; position:absolute; left:0; top:0; bottom:0; width:5px; background:var(--c, var(--coral)); }
    .kpi b, .hm-kpi b { color:var(--ink); font-size:28px; letter-spacing:-.5px; }
    .hm-kpi:hover { transform:translateY(-2px); box-shadow:0 10px 24px rgba(31,29,43,.1); }
    .kpis > :nth-child(6n+1), .hm-grid > :nth-child(6n+1) { --c:var(--coral); }
    .kpis > :nth-child(6n+2), .hm-grid > :nth-child(6n+2) { --c:var(--violet); }
    .kpis > :nth-child(6n+3), .hm-grid > :nth-child(6n+3) { --c:var(--teal); }
    .kpis > :nth-child(6n+4), .hm-grid > :nth-child(6n+4) { --c:var(--gold); }
    .kpis > :nth-child(6n+5), .hm-grid > :nth-child(6n+5) { --c:var(--blue); }
    .kpis > :nth-child(6n+6), .hm-grid > :nth-child(6n+6) { --c:var(--pink); }
    .hm-kpi.alert { --c:var(--warn); background:#fff6f4; }
    .px-up { color:var(--green); }
    .badge { border:none; font-weight:600; font-size:11.5px; padding:2px 9px; }
    .badge.s-bozza, .s-bozza .badge { background:#efedf3; color:#5d5870; }
    .badge.s-da_approvare { background:#ffe9b0; color:#7a5200; }
    .badge.s-da_rivedere { background:#ffd9c7; color:#9a3a17; }
    .badge.s-programmato { background:#d8e6fa; color:#1f4a82; }
    .badge.s-in_corso { background:#ffedb8; color:#6e5100; }
    .badge.s-pubblicato { background:#d3efe0; color:#146a48; }
    .badge.s-errore { background:#fbd3ce; color:#9e221a; }
    .badge.s-pausa { background:#e6e2ee; color:#5d5870; }
    .chip.s-bozza, .px-card.s-bozza { background:#f6f5f8; } .chip.s-da_approvare, .px-card.s-da_approvare { background:#fff8e3; }
    .chip.s-da_rivedere, .px-card.s-da_rivedere { background:#fff1ea; } .chip.s-programmato, .px-card.s-programmato { background:#f0f5fd; }
    .chip.s-pubblicato, .px-card.s-pubblicato { background:#f1faf5; } .chip.s-errore, .px-card.s-errore { background:#fef0ee; }
    .px-charts rect[fill="#2f6f4f"] { fill:var(--coral); }
    .banner { border:none; border-left:4px solid var(--warn); background:#fff1ee; border-radius:12px; box-shadow:var(--shadow); }
    .cell { border:none; border-radius:12px; box-shadow:0 1px 2px rgba(31,29,43,.06); transition:box-shadow .15s; }
    .cell:hover { box-shadow:0 4px 14px rgba(31,29,43,.1); }
    .cell.today { box-shadow:0 0 0 2px var(--coral); }
    .cell.today .n { background:var(--coral); color:#fff; border-radius:10px; padding:0 7px; display:inline-block; font-weight:700; }
    .cal .h { font-weight:700; letter-spacing:.8px; }
    .chip, .px-card, .post, .hm-row, .cmt, .asset { transition:transform .12s, box-shadow .15s; }
    .chip:hover { transform:translateX(2px); box-shadow:0 2px 8px rgba(31,29,43,.12); }
    .px-col { border:none; border-radius:14px; box-shadow:0 1px 2px rgba(31,29,43,.06); }
    .px-col.today { box-shadow:0 0 0 2px var(--coral); border:none; }
    .px-col.today .hd span:first-child { color:var(--coral); font-weight:700; }
    .px-card { border:none; border-left:4px solid; box-shadow:0 1px 3px rgba(31,29,43,.1); border-radius:10px; }
    .px-card:hover, .post:hover, .asset:hover { transform:translateY(-2px); box-shadow:0 8px 20px rgba(31,29,43,.12); }
    .post { border:none; border-radius:14px; box-shadow:var(--shadow); }
    .px-seg { border:none; background:#f1ece8; padding:3px; border-radius:12px; gap:2px; }
    .px-seg button { border-radius:9px; background:transparent; color:var(--muted); }
    .px-seg button.on { background:#fff; color:var(--ink); box-shadow:0 1px 4px rgba(31,29,43,.12); }
    dialog { border-radius:18px; box-shadow:0 20px 60px rgba(31,29,43,.35); }
    dialog::backdrop { background:rgba(31,29,43,.45); backdrop-filter:blur(3px); }
    .toast { border-radius:12px; box-shadow:0 10px 30px rgba(31,29,43,.3); animation:thUp .25s ease; }
    #view > * { animation:thUp .28s ease both; }
    @keyframes thUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
    @media (prefers-reduced-motion: reduce) { #view > *, .toast { animation:none; } * { transition:none !important; } }
    .th-rec { margin:16px 22px 0; }
    .th-bar, .th-fab, .th-cbar, .th-sheet { display:none; }
    @media (max-width: 760px) {
      header { padding:10px 14px; gap:8px; position:sticky; }
      header nav, #btnImport, #btnNew { display:none !important; }
      #btnLogout { padding:5px 10px; font-size:13px; }
      main { padding:12px 12px 96px; gap:12px; display:block; }
      aside { display:none; }
      body.th-cl-open aside { display:block; position:fixed; inset:56px 0 72px 0; z-index:30; overflow:auto; background:var(--bg); padding:12px; animation:thUp .2s ease; }
      .th-cbar { display:flex; align-items:center; gap:10px; background:#fff; border-radius:14px; box-shadow:var(--shadow); padding:10px 14px; margin-bottom:12px; font-weight:600; cursor:pointer; }
      .th-cbar .dot { flex:none; } .th-cbar span.nm { flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .th-cbar .ch { color:var(--muted); font-weight:400; font-size:13px; }
      .th-bar { display:grid; grid-template-columns:repeat(5,1fr); position:fixed; left:0; right:0; bottom:0; z-index:40; background:rgba(31,29,43,.97); padding:6px 4px calc(6px + env(safe-area-inset-bottom)); backdrop-filter:blur(8px); }
      .th-bar button { background:none; border:none; color:#a9a4ba; display:flex; flex-direction:column; align-items:center; gap:2px; font-size:10.5px; padding:6px 0; position:relative; }
      .th-bar button svg { width:23px; height:23px; }
      .th-bar button.on { color:#fff; } .th-bar button.on svg { color:var(--coral); }
      .th-bar .pill { position:absolute; top:0; right:22%; }
      .th-fab { display:flex; position:fixed; right:18px; bottom:calc(78px + env(safe-area-inset-bottom)); z-index:41; width:58px; height:58px; border-radius:50%; border:none; align-items:center; justify-content:center; font-size:30px; color:#fff; background:linear-gradient(135deg,#ef8a70,var(--accent)); box-shadow:0 8px 22px rgba(201,79,53,.5); }
      .th-sheet.open { display:block; position:fixed; left:0; right:0; bottom:0; z-index:50; background:#fff; border-radius:20px 20px 0 0; padding:10px 16px calc(18px + env(safe-area-inset-bottom)); box-shadow:0 -10px 40px rgba(31,29,43,.3); animation:thUp .2s ease; }
      .th-sheet button { display:flex; width:100%; text-align:left; border:none; background:none; padding:14px 6px; font-size:16px; border-bottom:1px solid var(--line); gap:12px; align-items:center; }
      .th-sheet button:last-child { border-bottom:none; }
      .th-shade.open { position:fixed; inset:0; z-index:45; background:rgba(31,29,43,.4); }
      .toolbar { gap:6px; } .toolbar h3 { min-width:0 !important; font-size:15px; }
      dialog { width:100vw; max-width:100vw; height:100dvh; max-height:100dvh; margin:0; border-radius:0; }
      dialog .in { padding:16px 14px calc(16px + env(safe-area-inset-bottom)); }
      .toast { bottom:calc(150px + env(safe-area-inset-bottom)); }
      .kpis { grid-template-columns:repeat(2, 1fr); } .hm-grid { grid-template-columns:repeat(2, 1fr); }
      .hm-two { grid-template-columns:1fr; }
      table { font-size:13px; } .card { overflow-x:auto; }
      input, select, textarea { font-size:16px; }
      .hm-row { grid-template-columns:70px minmax(0,1fr); } .hm-row > :last-child { grid-column:2; justify-self:start; }
      .hm-cap { max-width:100%; } .hm-row > div { min-width:0; }
      .th-rec { margin:12px 12px 0; }
    }
  `;
  document.head.appendChild(css);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = "#1f1d2b";

  const ico = {
    home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    elenco: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    statistiche: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    altro: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico[k]}</svg>`;
  const go = (v) => { S.view = v; S.checked?.clear(); closeAll(); render(); window.scrollTo({ top:0, behavior:"smooth" }); };

  // barra in basso
  const bar = document.createElement("div"); bar.className = "th-bar";
  bar.innerHTML = [["home","Home"],["calendario","Calendario"],["elenco","Elenco"],["statistiche","Statistiche"],["altro","Altro"]]
    .map(([k, t]) => `<button data-th="${k}">${svg(k)}<span>${t}</span><span class="th-n"></span></button>`).join("");
  document.body.appendChild(bar);
  const fab = document.createElement("button"); fab.className = "th-fab"; fab.textContent = "+"; fab.setAttribute("aria-label", "Nuovo post");
  fab.onclick = () => openEditor(null); document.body.appendChild(fab);
  const shade = document.createElement("div"); shade.className = "th-shade"; document.body.appendChild(shade);
  const sheet = document.createElement("div"); sheet.className = "th-sheet";
  sheet.innerHTML = `<button data-go="approvazioni">✅ Approvazioni <span id="thApp"></span></button><button data-go="commenti">💬 Commenti <span id="thCmt"></span></button>
    <button data-go="libreria">🖼️ Libreria</button><button data-go="team" class="th-team">👥 Team</button>
    <button data-act="import">📥 Importa settimana</button><button data-act="logout">↩️ Esci</button>`;
  document.body.appendChild(sheet);
  function closeAll() { sheet.classList.remove("open"); shade.classList.remove("open"); document.body.classList.remove("th-cl-open"); }
  shade.onclick = closeAll;
  bar.querySelectorAll("button").forEach(b => b.onclick = () => {
    if (b.dataset.th === "altro") { const o = !sheet.classList.contains("open"); closeAll(); sheet.classList.toggle("open", o); shade.classList.toggle("open", o); }
    else go(b.dataset.th);
  });
  sheet.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  sheet.querySelector('[data-act="import"]').onclick = () => { closeAll(); $("btnImport").click(); };
  sheet.querySelector('[data-act="logout"]').onclick = () => { closeAll(); $("btnLogout").click(); };

  // barra del cliente (telefono) e ricerca clienti
  const cbar = document.createElement("div"); cbar.className = "th-cbar";
  document.querySelector("main").prepend(cbar);
  cbar.onclick = () => { const o = !document.body.classList.contains("th-cl-open"); closeAll(); document.body.classList.toggle("th-cl-open", o); };
  const search = document.createElement("input"); search.className = "th-search"; search.placeholder = "Cerca cliente…"; search.type = "search";
  $("clients").before(search);
  const filterClients = () => { const q = search.value.trim().toLowerCase(); document.querySelectorAll("#clients .client").forEach(el => el.style.display = !q || el.textContent.toLowerCase().includes(q) ? "" : "none"); };
  search.oninput = filterClients;

  // ricollega in un colpo solo tutte le pagine scadute (ognuna resta al suo cliente)
  const rec = document.createElement("div"); rec.className = "banner th-rec"; rec.style.display = "none";
  rec.innerHTML = `<b></b> Tocca il pulsante, nella finestra di Meta seleziona tutte le pagine dei clienti e conferma: ogni pagina resta al suo cliente. <p style="margin:8px 0 0"><button class="primary" id="thRec">Ricollega tutte le pagine</button></p>`;
  document.querySelector("main").before(rec);
  rec.querySelector("#thRec").onclick = async () => { try { location.href = (await fn("meta-oauth", { client_id:"tutti" })).url; } catch (e) { toast(e.message); } };

  const isPhone = () => matchMedia("(max-width: 760px)").matches;
  if (isPhone()) { S.calMode = "settimana"; }

  const NEEDS_CLIENT = ["elenco", "statistiche", "libreria", "commenti", "approvazioni"];
  let lastClient = S.client;
  const origRender = render;
  render = function () {
    origRender();
    filterClients();
    if (S.client !== lastClient) { lastClient = S.client; document.body.classList.remove("th-cl-open"); }
    const v = S.view ?? "home";
    bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.th === v || (b.dataset.th === "altro" && ["approvazioni","commenti","libreria","team"].includes(v))));
    const c = clientOf(S.client);
    const show = NEEDS_CLIENT.includes(v) || (v === "calendario" && !S.calAll);
    cbar.style.display = show ? "" : "none";
    cbar.innerHTML = c ? `<span class="dot" style="background:${esc(c.color)}"></span><span class="nm">${esc(c.name)}</span><span class="ch">cambia ▾</span>` : `<span class="nm">Scegli un cliente</span>`;
    const nApp = S.posts.filter(p => p.status === "da_rivedere").length, nCmt = S.comments.length;
    bar.querySelector('[data-th="altro"] .th-n').innerHTML = nApp + nCmt ? `<span class="pill">${nApp + nCmt}</span>` : "";
    $("thApp").innerHTML = nApp ? `<span class="pill">${nApp}</span>` : "";
    $("thCmt").innerHTML = nCmt ? `<span class="pill">${nCmt}</span>` : "";
    sheet.querySelector(".th-team").style.display = typeof isAgency === "function" && isAgency() ? "" : "none";
    const bad = S.accounts.filter(a => a.token_ok === false).length;
    rec.style.display = v === "home" && bad && typeof isAdmin === "function" && isAdmin() ? "" : "none";
    rec.querySelector("b").textContent = `${bad} pagine da ricollegare.`;
  };
  if (S.me && !document.getElementById("app").hidden) render();
})();
