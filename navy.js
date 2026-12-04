// Aura - TEMA NAVY ISTITUZIONALE (05/12/2026)
// Aspetto "da studio professionale": menu laterale blu notte, fondo caldo, schede bianche,
// carattere Manrope, niente sfumature. Cambia solo l'aspetto: dati e pubblicazione restano uguali.
// Caricato per ultimo, così prevale sui temi precedenti (theme.js, stile.js).
(function () {
  if (!document.querySelector('link[href*="family=Manrope"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(l);
  }
  const css = document.createElement("style");
  css.id = "navy-css";
  css.textContent = `
  :root { --bg:#F3F1EC; --card:#FFFFFF; --ink:#13294B; --muted:#5B6B84; --line:#E4DFD5; --soft:#E6EEF8;
    --accent:#13294B; --coral:#1D4E89; --violet:#1D4E89; --teal:#1D4E89; --blue:#1D4E89; --pink:#1D4E89; --gold:#C98A1B;
    --green:#1F7A4D; --warn:#A61B1B; --navy:#13294B;
    --grad:none; --grad2:none; --r:14px;
    --shadow:0 1px 2px rgba(19,41,75,.05); --shadow-h:0 6px 18px rgba(19,41,75,.08); }
  body.dark { --bg:#0D1524; --card:#142038; --ink:#E7ECF4; --muted:#9FB0C8; --line:#22314D; --soft:#1B2B47; --accent:#8FB3E8; --coral:#8FB3E8; }
  body { font-family:Manrope, -apple-system, "Segoe UI", Roboto, sans-serif !important; background:var(--bg) !important; color:var(--ink); letter-spacing:0; }
  h1, h2, h3, h4, b, strong { letter-spacing:-.01em; }

  /* barra di navigazione */
  header { background:var(--navy) !important; backdrop-filter:none !important; box-shadow:none !important; border-bottom:0 !important; }
  header h1 { color:#fff !important; font-weight:800 !important; font-size:20px !important; }
  header h1::before { display:none !important; }
  nav button { color:#C9D3E2 !important; background:transparent !important; border:0 !important; border-radius:8px !important; font-weight:600 !important; }
  nav button:hover { color:#fff !important; background:rgba(255,255,255,.08) !important; }
  nav button.on { color:#fff !important; background:rgba(255,255,255,.14) !important; box-shadow:none !important; }
  header button:not(.primary) { background:transparent !important; color:#DCE3EE !important; border:1px solid rgba(255,255,255,.22) !important; border-radius:8px !important; }
  header button.primary, #btnNew { background:#FFFFFF !important; color:var(--navy) !important; border:0 !important; box-shadow:none !important; font-weight:800 !important; border-radius:8px !important; }

  /* menu laterale su schermi larghi */
  @media (min-width: 1100px) {
    #app { display:grid !important; grid-template-columns:248px minmax(0,1fr); align-items:start; }
    #app > header { grid-column:1; grid-row:1 / span 20; position:sticky !important; top:0; height:100vh; box-sizing:border-box;
      flex-direction:column !important; align-items:stretch !important; justify-content:flex-start !important; gap:6px !important; padding:24px 16px !important; overflow-y:auto; }
    #app > header h1 { padding:0 12px 18px; margin:0; }
    #app > header nav { display:flex !important; flex-direction:column !important; gap:2px !important; align-items:stretch !important; }
    #app > header nav button { text-align:left !important; padding:10px 12px !important; width:100%; font-size:14px !important; }
    #app > header .sp { flex:1 1 auto; min-height:16px; }
    #app > header > button { width:100%; justify-content:center; margin:0 !important; }
    #app > :not(header) { grid-column:2; min-width:0; }
  }

  header nav button, header nav button:not(.primary) { border:0 !important; background:transparent !important; color:#C9D3E2 !important; }
  header nav button:hover { background:rgba(255,255,255,.08) !important; color:#fff !important; }
  header nav button.on { background:rgba(255,255,255,.14) !important; color:#fff !important; font-weight:700 !important; }
  header .st-theme { border:0 !important; }

  /* pulsanti e campi */
  button { border-radius:8px; }
  button.primary { background:var(--navy) !important; color:#fff !important; border:0 !important; box-shadow:none !important; font-weight:700; }
  button.primary:hover { background:#0A1830 !important; }
  input:focus, textarea:focus, select:focus { outline:none; border-color:var(--navy) !important; box-shadow:0 0 0 3px rgba(19,41,75,.12) !important; }

  /* schede */
  .card, .kpi, .hm-kpi, .px-col, .cell, .post, .asset, .hm-row, .cmt { border:1px solid var(--line) !important; box-shadow:none !important; border-radius:14px !important; }
  .card h2, h2 { color:var(--muted) !important; text-transform:uppercase; font-size:12px; letter-spacing:.08em !important; font-weight:700; }
  .kpi::before, .hm-kpi::before { display:none !important; }
  .kpi, .hm-kpi { background:var(--card) !important; padding:18px 20px !important; }
  .kpi b, .hm-kpi b { color:var(--ink) !important; font-size:34px !important; font-weight:800 !important; }
  .hm-kpi.alert { background:#FFF5F5 !important; border-color:#F2C9C9 !important; }
  .hm-kpi.alert b { color:var(--warn) !important; }
  .hm-kpi:hover, .post:hover, .asset:hover, .px-card:hover, .chip:hover { transform:none !important; box-shadow:var(--shadow-h) !important; }

  /* clienti */
  .client.active { background:var(--soft) !important; color:var(--ink) !important; font-weight:700; }
  .client.active::before { background:var(--navy) !important; }
  .client:hover { background:#F7F4EE !important; }

  /* avvisi */
  .banner { background:#FFF4DE !important; color:#6B4600 !important; border:0 !important; border-left:0 !important; border-radius:12px !important; box-shadow:none !important; }

  /* stati */
  .badge { border-radius:999px !important; font-weight:700 !important; }
  .badge.s-programmato { background:#E6EEF8 !important; color:#1D4E89 !important; }
  .badge.s-da_approvare { background:#FBEACB !important; color:#7A4B00 !important; }
  .badge.s-da_rivedere { background:#FBE0D3 !important; color:#8A3412 !important; }
  .badge.s-pubblicato { background:#DFF1E7 !important; color:#1F6B45 !important; }
  .badge.s-errore { background:#F8DADA !important; color:#9E1C1C !important; }
  .badge.s-bozza, .badge.s-pausa { background:#ECE9E2 !important; color:#4A5568 !important; }

  /* calendario */
  .cell.today, .px-col.today { box-shadow:0 0 0 2px var(--navy) !important; }
  .cell.today .n { background:var(--navy) !important; }
  .px-col.today .hd span:first-child { color:var(--navy) !important; }
  .px-charts rect[fill="#2f6f4f"] { fill:var(--navy); }
  `;
  document.head.appendChild(css);
})();
