// Pubblicatore - modulo STILE + REEL (29/11/2026)
// 1) Interfaccia rinnovata: carattere Inter, intestazione in vetro, schede morbide, animazioni,
//    numeri che salgono, modalità scura (pulsante luna in alto).
// 2) Editor dei reel: copertina (fotogramma scelto con il cursore oppure immagine caricata)
//    e musica Instagram (ricerca brani con anteprima e volumi).
// Non pubblica nulla da solo: salva solo le scelte nel post; esce come sempre all'orario.
(function () {
  // ---------- carattere ----------
  if (!document.querySelector('link[href*="family=Inter"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(l);
  }

  const css = document.createElement("style");
  css.id = "stile-css";
  css.textContent = `
  :root { --bg:#f5f3f7; --card:#ffffff; --ink:#17151f; --muted:#6e6a7c; --line:#ebe7f0; --soft:#fff0ea;
    --accent:#e0553b; --coral:#ff7a59; --violet:#7c5cff; --teal:#12a594; --blue:#3b82f6; --green:#16a34a; --gold:#f59e0b; --pink:#ec4899;
    --grad:linear-gradient(135deg,#ff8a65 0%,#ff5f6d 45%,#c2410c 100%);
    --grad2:linear-gradient(135deg,#7c5cff,#c084fc);
    --r:18px; --shadow:0 1px 2px rgba(23,21,31,.04), 0 8px 24px rgba(23,21,31,.06); --shadow-h:0 14px 36px rgba(23,21,31,.12); }
  body.dark { --bg:#0f0e14; --card:#1a1824; --ink:#f1eff7; --muted:#a29db3; --line:#2a2737; --soft:#2a1d1b;
    --shadow:0 1px 2px rgba(0,0,0,.3), 0 8px 24px rgba(0,0,0,.35); --shadow-h:0 16px 40px rgba(0,0,0,.5); }
  body { font-family:Inter, -apple-system, "Segoe UI", Roboto, sans-serif; font-feature-settings:"cv11","ss01"; letter-spacing:-.005em;
    background:radial-gradient(1200px 600px at 100% -10%, rgba(255,122,89,.10), transparent 60%),
               radial-gradient(900px 500px at -10% 0%, rgba(124,92,255,.08), transparent 60%), var(--bg);
    background-attachment:fixed; color:var(--ink); }
  header { background:rgba(23,21,31,.82) !important; backdrop-filter:saturate(160%) blur(14px); -webkit-backdrop-filter:saturate(160%) blur(14px);
    border-bottom:1px solid rgba(255,255,255,.06) !important; box-shadow:0 6px 24px rgba(23,21,31,.18) !important; padding:10px 24px !important; }
  header h1 { font-weight:800; letter-spacing:-.02em; }
  header h1::before { width:22px !important; height:22px !important; border-radius:7px !important; background:var(--grad) !important; box-shadow:0 4px 12px rgba(255,95,109,.45); }
  nav { position:relative; gap:2px !important; background:rgba(255,255,255,.06); padding:4px; border-radius:14px; }
  nav button { border-radius:10px !important; font-weight:500; padding:7px 13px !important; }
  nav button.on { background:var(--grad) !important; box-shadow:0 4px 14px rgba(255,95,109,.35); }
  .card, .kpi, .hm-kpi, .post, .cmt, .px-col, .asset { background:var(--card) !important; border-radius:var(--r) !important; box-shadow:var(--shadow) !important; border:1px solid var(--line) !important; }
  body:not(.dark) .card, body:not(.dark) .kpi, body:not(.dark) .hm-kpi, body:not(.dark) .post { border-color:rgba(23,21,31,.04) !important; }
  .card:hover { box-shadow:var(--shadow-h) !important; }
  .card, .kpi, .hm-kpi, .post, .asset, .cell, button, .chip { transition:transform .18s cubic-bezier(.2,.8,.2,1), box-shadow .2s, background .2s, border-color .2s, color .2s; }
  .kpi b, .hm-kpi b { font-weight:800; letter-spacing:-.03em; font-variant-numeric:tabular-nums; }
  .kpi::before, .hm-kpi::before { width:100% !important; height:4px; bottom:auto !important; background:var(--c, var(--coral)) !important; opacity:.9; }
  .hm-kpi:hover, .kpi:hover { transform:translateY(-3px); box-shadow:var(--shadow-h) !important; }
  h2 { font-weight:700; font-size:11.5px; letter-spacing:.12em; }
  h3 { font-weight:700; letter-spacing:-.01em; }
  button { border-radius:12px; font-weight:500; background:var(--card); color:var(--ink); border-color:var(--line); }
  button:hover:not(:disabled) { border-color:#d9d3e3; }
  button.primary { background:var(--grad) !important; border:none !important; box-shadow:0 6px 18px rgba(255,95,109,.35) !important; position:relative; overflow:hidden; }
  button.primary:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 10px 26px rgba(255,95,109,.45) !important; }
  .st-ripple { position:absolute; border-radius:50%; transform:scale(0); animation:stRip .55s ease-out; background:rgba(255,255,255,.45); pointer-events:none; }
  @keyframes stRip { to { transform:scale(3.2); opacity:0; } }
  input, textarea, select { border-radius:12px !important; border:1px solid var(--line) !important; background:var(--card) !important; color:var(--ink) !important; transition:border-color .15s, box-shadow .15s; }
  input:focus, textarea:focus, select:focus { border-color:var(--coral) !important; box-shadow:0 0 0 4px rgba(255,122,89,.16) !important; }
  label { font-weight:500; }
  .client { border-radius:12px !important; }
  .client.active { background:linear-gradient(90deg, rgba(255,122,89,.16), rgba(255,122,89,.04)) !important; }
  body.dark .client:hover { background:#24212f !important; }
  .cell { background:var(--card) !important; border:1px solid var(--line) !important; border-radius:14px !important; }
  .cell:hover { transform:translateY(-2px); box-shadow:var(--shadow-h) !important; }
  .cell.today { box-shadow:0 0 0 2px var(--coral), 0 10px 26px rgba(255,122,89,.25) !important; }
  .chip { border-radius:9px !important; }
  .chip img { border-radius:6px !important; }
  .badge { border-radius:999px !important; }
  dialog { border-radius:24px !important; background:var(--card); color:var(--ink); box-shadow:0 30px 80px rgba(23,21,31,.45) !important; }
  dialog[open] { animation:stPop .28s cubic-bezier(.2,.9,.25,1.15); }
  @keyframes stPop { from { opacity:0; transform:translateY(16px) scale(.97); } to { opacity:1; transform:none; } }
  dialog::backdrop { background:rgba(15,14,20,.5) !important; backdrop-filter:blur(6px) !important; }
  dialog .in > h2 { font-size:20px; letter-spacing:-.02em; text-transform:none; color:var(--ink); font-weight:800; }
  #dlg .in > p:last-child { position:sticky; bottom:-20px; background:linear-gradient(180deg, transparent, var(--card) 35%); padding:18px 0 20px; margin:6px 0 0 !important; z-index:2; }
  .preview { border-radius:20px !important; box-shadow:var(--shadow) !important; border:1px solid var(--line) !important; background:var(--card) !important; }
  .media img, .media video { border-radius:12px !important; box-shadow:0 2px 8px rgba(23,21,31,.12); }
  .toast { border-radius:14px !important; background:#17151f !important; padding:12px 18px !important; font-weight:500; }
  body.dark .toast { background:#2c2840 !important; }
  .ai button { background:linear-gradient(135deg, rgba(124,92,255,.12), rgba(192,132,252,.12)) !important; border:1px solid rgba(124,92,255,.25) !important; color:#5b3fd6 !important; border-radius:999px !important; }
  body.dark .ai button { color:#c4b5fd !important; }
  body.dark table th, body.dark td { border-color:var(--line); }
  body.dark .note, body.dark .meta { color:var(--muted); }
  body.dark .chip, body.dark .px-card { background:#221f2e !important; color:var(--ink); }
  body.dark .badge { filter:saturate(.9) brightness(.95); }
  body.dark .preview .img { background-color:#24212f; }
  body.dark .px-seg { background:#24212f !important; } body.dark .px-seg button.on { background:#34304a !important; color:#fff !important; }
  body.dark .th-cbar, body.dark .th-sheet { background:var(--card) !important; color:var(--ink); }
  body.dark .px-ric { background:#3a2f12 !important; color:#ffd77a !important; }
  #view > * { animation:stIn .45s cubic-bezier(.2,.8,.2,1) both; }
  #view > *:nth-child(2) { animation-delay:.04s } #view > *:nth-child(3) { animation-delay:.08s } #view > *:nth-child(4) { animation-delay:.12s } #view > *:nth-child(5) { animation-delay:.16s }
  @keyframes stIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
  .st-theme { width:36px; height:36px; padding:0 !important; display:inline-flex; align-items:center; justify-content:center; border-radius:12px !important; font-size:17px; }
  ::-webkit-scrollbar { width:10px; height:10px; } ::-webkit-scrollbar-thumb { background:rgba(110,106,124,.35); border-radius:10px; border:2px solid transparent; background-clip:padding-box; }
  @media (prefers-reduced-motion: reduce) { #view > *, dialog[open] { animation:none !important; } }
  @media (min-width:761px) { header { flex-wrap:nowrap !important; gap:8px !important; } header h1 { margin-right:6px !important; white-space:nowrap; }
    nav { flex-wrap:nowrap !important; overflow-x:auto; scrollbar-width:none; } nav::-webkit-scrollbar { display:none; }
    nav button { padding:6px 11px !important; font-size:14px; white-space:nowrap; } header > button { white-space:nowrap; padding:7px 12px; font-size:14px; } }

  body.dark .px-best { background:rgba(22,163,74,.16) !important; color:#86efac !important; border-color:rgba(134,239,172,.25) !important; }
  body.dark .px-quota { background:#24212f !important; color:var(--ink) !important; border-color:var(--line) !important; }
  body.dark .cell.out { opacity:.4; }
  .px-best { border-radius:8px !important; }
  .px-quota { border-radius:999px !important; font-weight:600; }

  /* ---------- editor reel ---------- */
  .st-reel { margin-top:14px; border:1px solid var(--line); border-radius:18px; padding:14px; background:linear-gradient(180deg, rgba(255,122,89,.06), transparent 60%); }
  .st-reel h4 { margin:0 0 10px; font-size:14px; display:flex; align-items:center; gap:8px; }
  .st-reel h4 .tag { font-size:11px; font-weight:600; padding:2px 8px; border-radius:999px; background:rgba(124,92,255,.12); color:#6d4ee8; }
  .st-tabs { display:inline-flex; background:rgba(23,21,31,.05); border-radius:12px; padding:3px; gap:2px; margin-bottom:10px; }
  body.dark .st-tabs { background:#24212f; }
  .st-tabs button { border:none; background:transparent; padding:6px 12px; font-size:13px; border-radius:9px; color:var(--muted); }
  .st-tabs button.on { background:var(--card); color:var(--ink); box-shadow:0 1px 4px rgba(23,21,31,.12); font-weight:600; }
  .st-cover { display:grid; grid-template-columns:120px 1fr; gap:14px; align-items:center; }
  .st-cover .fr { width:120px; aspect-ratio:9/16; border-radius:14px; overflow:hidden; background:#111 center/cover no-repeat; position:relative; box-shadow:0 6px 18px rgba(23,21,31,.25); }
  .st-cover .fr video { width:100%; height:100%; object-fit:cover; display:block; }
  .st-cover .fr .lbl { position:absolute; left:6px; bottom:6px; background:rgba(0,0,0,.6); color:#fff; font-size:11px; padding:2px 7px; border-radius:8px; }
  .st-range { width:100%; accent-color:#ff5f6d; }
  .st-music-res { display:flex; flex-direction:column; gap:6px; max-height:260px; overflow:auto; margin-top:8px; padding-right:2px; }
  .st-track { display:grid; grid-template-columns:44px 1fr auto auto; gap:10px; align-items:center; padding:6px; border-radius:12px; border:1px solid transparent; cursor:pointer; }
  .st-track:hover { background:rgba(255,122,89,.07); border-color:rgba(255,122,89,.2); }
  .st-track.sel { background:rgba(255,122,89,.12); border-color:var(--coral); }
  .st-track img, .st-track .ph { width:44px; height:44px; border-radius:10px; object-fit:cover; background:var(--grad2); display:block; }
  .st-track .t { font-weight:600; font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .st-track .a { font-size:12px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .st-play { width:32px; height:32px; border-radius:50% !important; padding:0 !important; display:inline-flex; align-items:center; justify-content:center; font-size:12px; }
  .st-picked { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:14px; background:var(--grad2); color:#fff; margin-top:8px; }
  .st-picked .x { margin-left:auto; background:rgba(255,255,255,.2) !important; color:#fff !important; border:none !important; }
  .st-vol { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:10px; }
  .st-vol label { margin:0 0 2px; }
  .st-eq { display:inline-flex; gap:2px; align-items:flex-end; height:14px; }
  .st-eq i { width:3px; background:#fff; border-radius:2px; animation:stEq .9s ease-in-out infinite; }
  .st-eq i:nth-child(2) { animation-delay:.2s } .st-eq i:nth-child(3) { animation-delay:.4s }
  @keyframes stEq { 0%,100% { height:4px } 50% { height:14px } }
  @media (max-width:760px) { .st-cover { grid-template-columns:96px 1fr; } .st-cover .fr { width:96px; } .st-vol { grid-template-columns:1fr; } }
  `;
  document.head.appendChild(css);

  // ---------- modalità scura ----------
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const meta = document.querySelector('meta[name="theme-color"]');
  const applyDark = (on) => { document.body.classList.toggle("dark", on); if (meta) meta.content = on ? "#0f0e14" : "#17151f"; tb.textContent = on ? "☀️" : "🌙"; tb.title = on ? "Tema chiaro" : "Tema scuro"; };
  const tb = document.createElement("button"); tb.className = "st-theme"; tb.type = "button";
  const lo = document.getElementById("btnLogout"); lo?.before(tb);
  const pref = store.get("pub-tema");
  applyDark(pref ? pref === "scuro" : matchMedia("(prefers-color-scheme: dark)").matches);
  tb.onclick = () => { const on = !document.body.classList.contains("dark"); applyDark(on); store.set("pub-tema", on ? "scuro" : "chiaro"); };

  // ---------- effetto onda sui pulsanti principali ----------
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest?.("button.primary"); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement("span");
    s.className = "st-ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s); setTimeout(() => s.remove(), 600);
  });

  // ---------- numeri che salgono ----------
  function countUp() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("#view .kpi b, #view .hm-kpi b").forEach((b) => {
      if (b.dataset.st) return; b.dataset.st = "1";
      const txt = b.textContent.trim(), m = txt.match(/^(\d[\d.]*)$/); if (!m) return;
      const end = parseInt(m[1].replace(/\./g, ""), 10); if (!end || end > 1e7) return;
      const t0 = performance.now(), dur = 700;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
        b.textContent = v.toLocaleString("it-IT"); if (k < 1) requestAnimationFrame(step); else b.textContent = txt; };
      requestAnimationFrame(step);
    });
  }
  const origRender = render;
  render = function () { origRender(); countUp(); };

  // ---------- REEL: copertina e musica ----------
  const R = { coverPath: null, coverMs: null, audio: null, audioVol: 100, videoVol: 100, playing: null };
  const fmt = (ms) => { const s = Math.max(0, Math.round((ms ?? 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const box = document.createElement("div"); box.className = "st-reel"; box.id = "stReel"; box.style.display = "none";
  box.innerHTML = `
    <h4>🎬 Copertina del reel <span class="tag">Instagram · Facebook · TikTok</span></h4>
    <div class="st-tabs" id="stCovTabs"><button type="button" data-ct="frame" class="on">Fotogramma del video</button><button type="button" data-ct="img">Immagine mia</button></div>
    <div class="st-cover">
      <div class="fr" id="stFr"><video id="stVid" muted playsinline preload="metadata"></video><span class="lbl" id="stFrLbl">0:00</span></div>
      <div>
        <div id="stCovFrame">
          <label>Scegli il momento del video da usare come copertina</label>
          <input type="range" class="st-range" id="stRange" min="0" max="1000" value="0" step="1">
          <p class="note" style="margin:6px 0 0">Su TikTok vale solo il fotogramma. Lascia a 0:00 per la copertina automatica.</p>
        </div>
        <div id="stCovImg" class="hidden">
          <label>Immagine di copertina (meglio 1080×1920, il centro si vede anche nella griglia)</label>
          <div class="row"><input type="file" id="stCovFile" accept="image/jpeg,image/png" style="flex:1"><button type="button" class="sm hidden" id="stCovDel">Rimuovi</button></div>
          <p class="note" style="margin:6px 0 0">Vale per Instagram e Facebook. TikTok usa il fotogramma scelto.</p>
        </div>
      </div>
    </div>
    <h4 style="margin-top:16px">🎵 Musica Instagram <span class="tag">solo Instagram</span></h4>
    <div class="st-tabs" id="stAudTabs"><button type="button" data-at="music" class="on">Musica</button><button type="button" data-at="original_sound">Suoni originali</button></div>
    <div class="row"><input id="stQ" type="search" placeholder="Cerca un brano o un artista (vuoto = di tendenza)" style="flex:1"><button type="button" id="stGo">Cerca</button></div>
    <div id="stPicked"></div>
    <div class="st-music-res" id="stRes"></div>
    <p class="note" style="margin:8px 0 0">Instagram mostra solo i brani autorizzati per le app esterne, quindi la scelta può essere diversa da quella dell'app. Su Facebook e TikTok il video esce con il suo audio.</p>`;
  const anchor = document.getElementById("pickBox") ?? document.getElementById("pMedia");
  anchor.after(box);
  const player = new Audio(); player.preload = "none";
  const stopPlay = () => { player.pause(); R.playing = null; drawRes(); };
  player.onended = stopPlay;

  let audType = "music", lastRes = [];
  const videoPath = () => S.sel.length === 1 && isVideo(S.sel[0]) ? S.sel[0] : null;

  function setCovTab(t) {
    box.querySelectorAll("#stCovTabs button").forEach(b => b.classList.toggle("on", b.dataset.ct === t));
    $("stCovFrame").classList.toggle("hidden", t !== "frame"); $("stCovImg").classList.toggle("hidden", t !== "img");
    drawCover();
  }
  box.querySelectorAll("#stCovTabs button").forEach(b => b.onclick = () => setCovTab(b.dataset.ct));
  function drawCover() {
    const img = !$("stCovImg").classList.contains("hidden") && R.coverPath;
    $("stFr").style.backgroundImage = img ? `url("${pub(R.coverPath)}")` : "none";
    $("stVid").style.opacity = img ? "0" : "1";
    $("stFrLbl").textContent = img ? "immagine" : fmt(R.coverMs ?? 0);
    $("stCovDel").classList.toggle("hidden", !R.coverPath);
    pvFrame();
  }
  // anteprima a destra: mostra la copertina scelta (immagine o fotogramma)
  function pvFrame() {
    if (!videoPath()) return;
    const img = !$("stCovImg").classList.contains("hidden") && R.coverPath;
    if (img) { $("pvImg").style.backgroundImage = `url("${pub(R.coverPath)}")`; return; }
    const v = $("stVid"); if (!v.videoWidth) return;
    try {
      const c = document.createElement("canvas"); c.width = 360; c.height = Math.round(360 * v.videoHeight / v.videoWidth);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); R.pv = c.toDataURL("image/jpeg", .8);
      $("pvImg").style.backgroundImage = `url("${R.pv}")`;
    } catch { /* video non leggibile dal browser: l'anteprima resta vuota */ }
  }
  $("stVid").addEventListener("seeked", pvFrame);
  $("stVid").addEventListener("loadeddata", pvFrame);
  const origPv = preview;
  preview = function () { origPv(); if (videoPath()) { const img = !$("stCovImg").classList.contains("hidden") && R.coverPath; if (img) $("pvImg").style.backgroundImage = `url("${pub(R.coverPath)}")`; else if (R.pv) $("pvImg").style.backgroundImage = `url("${R.pv}")`; } };
  $("stVid").onloadedmetadata = () => {
    const d = Math.floor(($("stVid").duration || 0) * 1000); $("stRange").max = String(Math.max(d - 50, 0));
    $("stRange").value = String(R.coverMs ?? 0); $("stVid").currentTime = (R.coverMs ?? 0) / 1000; drawCover();
  };
  $("stRange").oninput = () => { R.coverMs = +$("stRange").value; $("stVid").currentTime = R.coverMs / 1000; drawCover(); };
  $("stCovFile").onchange = async () => {
    const f = $("stCovFile").files[0]; if (!f) return;
    const acc = accOf($("pAccount").value); if (!acc) return toast("Scegli prima l'account");
    toast("Carico la copertina…");
    try { R.coverPath = await uploadFile(f, acc.client_id); toast("Copertina pronta"); } catch (e) { toast("Errore: " + e.message); }
    $("stCovFile").value = ""; drawCover();
  };
  $("stCovDel").onclick = () => { R.coverPath = null; drawCover(); };

  box.querySelectorAll("#stAudTabs button").forEach(b => b.onclick = () => {
    audType = b.dataset.at; box.querySelectorAll("#stAudTabs button").forEach(x => x.classList.toggle("on", x === b)); search();
  });
  async function search() {
    const acc = accOf($("pAccount").value);
    if (!acc?.ig_user_id) { $("stRes").innerHTML = `<p class="note">Questo account non ha Instagram collegato.</p>`; return; }
    $("stRes").innerHTML = `<p class="note">Cerco…</p>`;
    try { lastRes = (await fn("audio", { account_id: acc.id, q: $("stQ").value, tipo: audType })).brani ?? []; lastRes._done = true; drawRes(); }
    catch (e) { lastRes = []; $("stRes").innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  }
  $("stGo").onclick = search;
  $("stQ").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); search(); } };
  function drawRes() {
    if (!lastRes.length) { if (!$("stRes").querySelector(".err")) $("stRes").innerHTML = lastRes._done ? `<p class="note">Nessun brano trovato.</p>` : ""; return; }
    $("stRes").innerHTML = lastRes.map((a, i) => `<div class="st-track ${R.audio?.id === a.id ? "sel" : ""}" data-i="${i}">
      ${a.copertina ? `<img src="${esc(a.copertina)}" loading="lazy" alt="">` : `<span class="ph"></span>`}
      <div style="min-width:0"><div class="t">${esc(a.titolo || "Senza titolo")}</div><div class="a">${esc(a.artista)}${a.durata ? " · " + fmt(a.durata) : ""}</div></div>
      ${a.anteprima ? `<button type="button" class="st-play" data-play="${i}" title="Ascolta">${R.playing === a.id ? "❚❚" : "▶"}</button>` : `<span></span>`}
      <button type="button" class="sm ${R.audio?.id === a.id ? "primary" : ""}" data-pick="${i}">${R.audio?.id === a.id ? "Scelto" : "Scegli"}</button></div>`).join("");
    $("stRes").querySelectorAll("[data-play]").forEach(b => b.onclick = (e) => {
      e.stopPropagation(); const a = lastRes[+b.dataset.play];
      if (R.playing === a.id) return stopPlay();
      player.src = a.anteprima; player.play().catch(() => toast("Anteprima non disponibile")); R.playing = a.id; drawRes();
    });
    $("stRes").querySelectorAll("[data-pick]").forEach(b => b.onclick = (e) => {
      e.stopPropagation(); const a = lastRes[+b.dataset.pick];
      R.audio = R.audio?.id === a.id ? null : { id: a.id, titolo: [a.titolo, a.artista].filter(Boolean).join(" · ") };
      drawPicked(); drawRes();
    });
  }
  function drawPicked() {
    if (!R.audio) { $("stPicked").innerHTML = ""; return; }
    $("stPicked").innerHTML = `<div class="st-picked"><span class="st-eq"><i></i><i></i><i></i></span><b style="font-weight:600">${esc(R.audio.titolo || "Brano scelto")}</b><button type="button" class="sm x" id="stAudX">Togli</button></div>
      <div class="st-vol"><div><label>Volume musica: <b id="stAv">${R.audioVol}</b></label><input type="range" class="st-range" id="stAvR" min="0" max="100" value="${R.audioVol}"></div>
      <div><label>Volume audio del video: <b id="stVv">${R.videoVol}</b></label><input type="range" class="st-range" id="stVvR" min="0" max="100" value="${R.videoVol}"></div></div>`;
    $("stAudX").onclick = () => { R.audio = null; drawPicked(); drawRes(); };
    $("stAvR").oninput = (e) => { R.audioVol = +e.target.value; $("stAv").textContent = R.audioVol; };
    $("stVvR").oninput = (e) => { R.videoVol = +e.target.value; $("stVv").textContent = R.videoVol; };
  }

  function syncBox() {
    const v = videoPath();
    box.style.display = v ? "" : "none";
    if (!v) { stopPlay(); return; }
    if ($("stVid").dataset.src !== v) { $("stVid").dataset.src = v; R.pv = null; $("stVid").crossOrigin = "anonymous"; $("stVid").src = pub(v); }
    drawCover();
  }
  const origDraw = drawMedia;
  drawMedia = function () { origDraw(); syncBox(); };

  const origOpen = openEditor;
  openEditor = function (p, whenLocal) {
    R.coverPath = p?.cover_path ?? null; R.coverMs = p?.cover_ms ?? null;
    R.audio = p?.ig_audio_id ? { id: p.ig_audio_id, titolo: p.ig_audio_title ?? "" } : null;
    R.audioVol = p?.ig_audio_volume ?? 100; R.videoVol = p?.ig_video_volume ?? 100;
    lastRes = []; $("stRes").innerHTML = ""; $("stQ").value = ""; $("stVid").dataset.src = "";
    origOpen(p, whenLocal);
    setCovTab(R.coverPath ? "img" : "frame"); drawPicked(); syncBox();
  };
  document.getElementById("dlg").addEventListener("close", () => player.pause());

  // i campi del reel vengono aggiunti al post solo mentre si salva dall'editor
  const origFrom = sb.from.bind(sb);
  sb.from = function (t) {
    const q = origFrom(t);
    if (t === "posts" && S.__reel) {
      const extra = S.__reel, oi = q.insert.bind(q), ou = q.update.bind(q);
      q.insert = (row, ...a) => oi(Array.isArray(row) ? row.map(r => ({ ...r, ...extra })) : { ...row, ...extra }, ...a);
      q.update = (row, ...a) => ou({ ...row, ...extra }, ...a);
    }
    return q;
  };
  const origSave = save;
  save = async function (asCopy = false) {
    const v = videoPath();
    const imgMode = !$("stCovImg").classList.contains("hidden");
    S.__reel = v ? {
      cover_path: imgMode ? R.coverPath : null,
      cover_ms: !imgMode && R.coverMs ? Math.round(R.coverMs) : null,
      ig_audio_id: R.audio?.id ?? null, ig_audio_title: R.audio?.titolo ?? null,
      ig_audio_volume: R.audio ? R.audioVol : null, ig_video_volume: R.audio ? R.videoVol : null,
    } : { cover_path: null, cover_ms: null, ig_audio_id: null, ig_audio_title: null, ig_audio_volume: null, ig_video_volume: null };
    try { return await origSave(asCopy); } finally { S.__reel = null; }
  };

  if (S.me && !document.getElementById("app").hidden) render();
})();
