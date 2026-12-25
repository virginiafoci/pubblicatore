// Aura - STILE APPLE CON I COLORI SOCIALMEDIARE (06/12/2026)
// Vale solo per la pagina dei clienti (approva.html): il pannello usa tema.css dal 25/12/2026.
// Solo aspetto grafico, nessuna logica. Colori: blu navy Socialmediare, blu, pesca del logo.
// Ispirazione: app Apple (font di sistema, sfondi grigio chiaro, schede raggruppate, barre in vetro).
(function () {
  if (document.getElementById("vetroCss")) return;
  const css = document.createElement("style");
  css.id = "vetroCss";
  css.textContent = `
  :root {
    --sm-navy:#13294B; --sm-blue:#1D4E89; --sm-peach:#F4A27E; --sm-peach-soft:#FDEDE4;
    --ios-bg:#F2F2F7; --ios-card:rgba(255,255,255,.82); --ios-line:rgba(60,60,67,.13);
    --ios-label:#13294B; --ios-label2:rgba(60,60,67,.62); --ios-fill:rgba(118,118,128,.12);
    --ios-red:#C8322B; --ios-green:#2E8B57;
    --ios-shadow:0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(19,41,75,.06);
    --ios-blur:blur(24px) saturate(180%);
  }
  .dark {
    --ios-bg:#000; --ios-card:rgba(28,28,30,.82); --ios-line:rgba(84,84,88,.45);
    --ios-label:#F2F4F8; --ios-label2:rgba(235,235,245,.6); --ios-fill:rgba(118,118,128,.24);
    --ios-shadow:0 1px 2px rgba(0,0,0,.4);
  }
  html { background:var(--ios-bg); }
  body {
    font-family:-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", Arial, sans-serif !important;
    -webkit-font-smoothing:antialiased; letter-spacing:-.01em;
    background:
      radial-gradient(900px 500px at 0% -5%, rgba(29,78,137,.10), transparent 60%),
      radial-gradient(700px 450px at 100% 0%, rgba(244,162,126,.14), transparent 60%),
      var(--ios-bg) !important;
    background-attachment:fixed !important;
    color:var(--ios-label);
  }
  .dark body, body.dark {
    background:
      radial-gradient(900px 500px at 0% -5%, rgba(29,78,137,.30), transparent 60%),
      radial-gradient(700px 450px at 100% 0%, rgba(244,162,126,.10), transparent 60%),
      #000 !important;
  }
  .muted, .note, .hm-when, .hm-kpi span, .meta { color:var(--ios-label2) !important; }

  /* schede raggruppate stile iOS */
  .card, .hm-kpi, .cmt, .post, .sez, .box, #pushBar, #contatore, .msg, details, dialog {
    background:var(--ios-card) !important;
    -webkit-backdrop-filter:var(--ios-blur); backdrop-filter:var(--ios-blur);
    border:0.5px solid var(--ios-line) !important;
    box-shadow:var(--ios-shadow) !important;
    border-radius:20px !important;
  }
  h3 { font-weight:700 !important; letter-spacing:-.02em; color:var(--ios-label) !important; }
  .hm-kpi { padding:16px 18px !important; transition:transform .18s cubic-bezier(.2,.8,.2,1); }
  .hm-kpi b { color:var(--sm-navy) !important; font-weight:700 !important; letter-spacing:-.03em; }
  .dark .hm-kpi b { color:#fff !important; }
  .hm-kpi.alert { background:var(--sm-peach-soft) !important; }
  .hm-kpi.alert b { color:var(--ios-red) !important; }
  .dark .hm-kpi.alert { background:rgba(244,162,126,.16) !important; }
  .hm-kpi:active { transform:scale(.96); }
  .hm-kpi.sel { box-shadow:0 0 0 2px var(--sm-blue), var(--ios-shadow) !important; }
  .hm-row { border-bottom:0.5px solid var(--ios-line) !important; }
  .banner { border-radius:14px !important; border-left:0 !important; background:var(--sm-peach-soft) !important; color:#7A3B1C !important; }

  /* barra in alto: navy Socialmediare in vetro */
  header {
    background:rgba(19,41,75,.86) !important;
    -webkit-backdrop-filter:var(--ios-blur); backdrop-filter:var(--ios-blur);
    border-bottom:0.5px solid rgba(255,255,255,.10) !important;
  }
  header h1 { letter-spacing:-.02em !important; }
  header button:not(.primary) { border-radius:999px !important; background:rgba(255,255,255,.12) !important; border:0 !important; color:#fff !important; }
  header nav button.on { background:rgba(255,255,255,.16) !important; border-radius:12px !important; }

  /* barra in basso stile iOS: vetro chiaro, icona attiva navy */
  .th-bar {
    background:rgba(249,249,251,.80) !important;
    -webkit-backdrop-filter:var(--ios-blur); backdrop-filter:var(--ios-blur);
    border-top:0.5px solid var(--ios-line) !important;
  }
  .th-bar button { color:#8E8E93 !important; background:transparent !important; border:0 !important; box-shadow:none !important; }
  .th-bar button.on, .th-bar button.on svg { color:var(--sm-navy) !important; }
  .dark .th-bar { background:rgba(22,22,24,.80) !important; }
  .dark .th-bar button.on, .dark .th-bar button.on svg { color:#fff !important; }
  .th-fab { background:var(--sm-navy) !important; color:#fff !important; box-shadow:0 8px 24px rgba(19,41,75,.35) !important; }
  .th-sheet.open { background:rgba(242,242,247,.92) !important; -webkit-backdrop-filter:var(--ios-blur); backdrop-filter:var(--ios-blur); border-radius:22px 22px 0 0 !important; }
  .dark .th-sheet.open { background:rgba(28,28,30,.92) !important; }
  .th-shade.open { background:rgba(0,0,0,.25) !important; }

  /* pulsanti: capsule iOS */
  button, .btn { border-radius:999px !important; font-weight:600; }
  .primary, .ok {
    background:var(--sm-navy) !important; color:#fff !important; border:0 !important;
    box-shadow:none !important;
  }
  .ok { background:var(--ios-green) !important; }
  .dark .primary { background:#2C5BA0 !important; }
  button:not(.primary):not(.ok):not(.on):not(.danger):not(.th-fab):not(.th-bar button):not(.tabs button):not(header button):not(nav button) {
    background:var(--ios-fill) !important; color:var(--sm-blue) !important; border:0 !important; box-shadow:none !important;
  }
  .dark button:not(.primary):not(.ok):not(.on):not(.danger):not(.th-fab):not(.th-bar button):not(.tabs button):not(header button):not(nav button) { color:#8FB3E8 !important; }
  .danger { color:var(--ios-red) !important; }
  input, textarea, select {
    background:var(--ios-fill) !important; border:0 !important; border-radius:12px !important; color:inherit;
  }
  input:focus, textarea:focus, select:focus { outline:none; box-shadow:0 0 0 3px rgba(29,78,137,.25) !important; }
  .badge { border-radius:999px !important; font-weight:600 !important; }

  /* pagina cliente: controllo segmentato iOS */
  .tabs { background:var(--ios-fill) !important; border:0 !important; box-shadow:none !important; padding:3px !important; border-radius:12px !important; -webkit-backdrop-filter:none; backdrop-filter:none; }
  .tabs button { background:transparent !important; border:0 !important; box-shadow:none !important; border-radius:9px !important; color:var(--ios-label) !important; font-weight:500 !important; }
  .tabs button.on { background:#fff !important; box-shadow:0 3px 8px rgba(0,0,0,.12), 0 0 0 .5px rgba(0,0,0,.04) !important; font-weight:600 !important; }
  .dark .tabs button.on { background:#636366 !important; }
  #title { font-size:30px !important; font-weight:700 !important; letter-spacing:-.025em; color:var(--sm-navy); }
  .dark #title { color:#fff; }
  #guida { background:rgba(0,0,0,.28) !important; }
  #guida .box { background:rgba(242,242,247,.94) !important; -webkit-backdrop-filter:var(--ios-blur); backdrop-filter:var(--ios-blur); }
  #guida h2 { color:var(--sm-navy); letter-spacing:-.02em; }
  #guida .sez { background:#fff !important; }
  #guida .os div { background:var(--ios-fill) !important; }
  .slides { border-radius:20px 20px 0 0; }
  `;
  document.head.appendChild(css);
})();
