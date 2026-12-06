// Aura - STILE LIQUID GLASS (06/12/2026)
// Vale sia per Aura (index.html) sia per la pagina dei clienti (approva.html).
// Solo aspetto grafico: sfondo sfumato, superfici in vetro sfocato, bordi luminosi. Nessuna logica.
(function () {
  if (document.getElementById("vetroCss")) return;
  const css = document.createElement("style");
  css.id = "vetroCss";
  css.textContent = `
  :root {
    --glass: rgba(255,255,255,.58);
    --glass-strong: rgba(255,255,255,.74);
    --glass-line: rgba(255,255,255,.75);
    --glass-shadow: 0 10px 34px rgba(22,40,80,.12), inset 0 1px 0 rgba(255,255,255,.85);
    --glass-blur: blur(22px) saturate(180%);
  }
  .dark {
    --glass: rgba(26,40,68,.52);
    --glass-strong: rgba(26,40,68,.72);
    --glass-line: rgba(255,255,255,.12);
    --glass-shadow: 0 10px 34px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.08);
  }
  html { background:#e9eef7; }
  body {
    background:
      radial-gradient(1200px 700px at 8% -10%, rgba(120,170,255,.45), transparent 60%),
      radial-gradient(900px 600px at 100% 10%, rgba(255,170,200,.35), transparent 60%),
      radial-gradient(1000px 800px at 50% 110%, rgba(120,220,200,.35), transparent 60%),
      linear-gradient(160deg, #eef2fb 0%, #f6f1f4 50%, #eef6f5 100%) fixed !important;
    background-attachment: fixed !important;
    min-height:100vh;
  }
  body.dark, .dark body {
    background:
      radial-gradient(1100px 700px at 5% -10%, rgba(60,110,220,.40), transparent 60%),
      radial-gradient(900px 600px at 100% 15%, rgba(170,70,140,.28), transparent 60%),
      radial-gradient(1000px 800px at 50% 110%, rgba(30,150,140,.28), transparent 60%),
      linear-gradient(160deg, #0b1222 0%, #121a30 55%, #0c1a22 100%) fixed !important;
  }

  /* superfici in vetro */
  .card, .hm-kpi, .cmt, .post, .sez, .box, .tabs, #pushBar, #contatore, .msg, details, .modal > div, dialog {
    background: var(--glass) !important;
    -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-line) !important;
    box-shadow: var(--glass-shadow) !important;
    border-radius: 22px !important;
  }
  .hm-kpi.alert { background: rgba(255,225,225,.55) !important; }
  .dark .hm-kpi.alert { background: rgba(120,30,40,.35) !important; }
  .hm-kpi { transition: transform .15s ease, box-shadow .15s ease; }
  .hm-kpi:active { transform: scale(.97); }
  @media (hover:hover) { .hm-kpi:hover { transform: translateY(-2px); } }
  .hm-kpi.sel { outline: 2px solid rgba(60,110,220,.55); }

  /* barra in alto e menu in basso in vetro scuro */
  header {
    background: rgba(19,38,74,.72) !important;
    -webkit-backdrop-filter: blur(24px) saturate(180%); backdrop-filter: blur(24px) saturate(180%);
    border-bottom: 1px solid rgba(255,255,255,.12) !important;
  }
  nav.bottom, .tabbar, #tabbar, .bottom-nav, footer nav, .th-bar {
    background: rgba(19,38,74,.70) !important;
    -webkit-backdrop-filter: blur(24px) saturate(180%); backdrop-filter: blur(24px) saturate(180%);
    border-top: 1px solid rgba(255,255,255,.12) !important;
  }

  .th-sheet.open { background: rgba(245,247,252,.82) !important; -webkit-backdrop-filter: blur(26px) saturate(180%); backdrop-filter: blur(26px) saturate(180%); }
  .dark .th-sheet.open { background: rgba(20,30,52,.82) !important; }
  .th-shade.open { background: rgba(20,30,55,.25) !important; -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
  .th-bar button { background: transparent !important; border: 0 !important; box-shadow: none !important; }
  .th-fab { box-shadow: 0 10px 28px rgba(25,50,110,.35), inset 0 1px 0 rgba(255,255,255,.35) !important; }

  /* pulsanti a pillola lucida */
  button, .btn { border-radius: 999px !important; }
  button:not(.primary):not(.ok):not(.on):not(.danger):not(.th-fab):not(.th-bar button):not(.tabs button):not(header button):not(nav button) {
    background: var(--glass-strong) !important;
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    border: 1px solid var(--glass-line) !important;
  }
  header button:not(.primary) { background: rgba(255,255,255,.12) !important; border-color: rgba(255,255,255,.22) !important; color:#fff !important; }
  .primary, .ok {
    background: linear-gradient(180deg, rgba(70,110,200,.95), rgba(25,50,110,.95)) !important;
    color:#fff !important; border: 1px solid rgba(255,255,255,.25) !important;
    box-shadow: 0 6px 18px rgba(25,50,110,.30), inset 0 1px 0 rgba(255,255,255,.35) !important;
  }
  .ok { background: linear-gradient(180deg, rgba(60,150,105,.95), rgba(35,105,70,.95)) !important; }
  input, textarea, select {
    background: rgba(255,255,255,.65) !important; border: 1px solid var(--glass-line) !important; border-radius: 14px !important;
  }
  .dark input, .dark textarea, .dark select { background: rgba(10,20,40,.45) !important; color: inherit; }
  .badge { -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }

  /* pagina cliente */
  .tabs { padding: 5px !important; }
  .tabs button { background: transparent !important; border: 0 !important; box-shadow:none !important; }
  .tabs button.on { background: var(--glass-strong) !important; box-shadow: 0 2px 10px rgba(22,40,80,.12) !important; }
  #guida { background: rgba(20,30,55,.28) !important; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
  #guida .box { background: rgba(245,247,252,.80) !important; }
  #guida .os div { background: rgba(255,255,255,.6) !important; }
  .slides { border-radius: 18px 18px 0 0; }
  `;
  document.head.appendChild(css);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && !document.querySelector("header")) meta.content = "#eef2fb";
})();
