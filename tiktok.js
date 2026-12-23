// Pubblicatore - modulo TIKTOK (29/11/2026)
// Pulsante "Collega TikTok" per ogni cliente e controlli richiesti dalle linee guida TikTok
// (link alle dichiarazioni, durata massima del video, avviso sui tempi di elaborazione).
// Non pubblica nulla: il post esce solo all'orario scelto, con le impostazioni scelte nell'editor.
(function () {
  const MUSIC = "https://www.tiktok.com/legal/page/global/music-usage-confirmation/en";
  const BRAND = "https://www.tiktok.com/legal/page/global/bc-policy/en";

  const css = document.createElement("style");
  css.textContent = `
    .tt-conn { display:flex; align-items:center; gap:10px; margin-top:10px; padding:10px 12px; border-radius:14px; border:1px solid var(--line); background:var(--card); }
    .tt-conn .lg { width:30px; height:30px; border-radius:9px; background:#000; color:#fff; display:inline-flex; align-items:center; justify-content:center; flex:none; }
    .tt-conn .lg svg { width:17px; height:17px; }
    .tt-conn .tx { flex:1; font-size:13px; line-height:1.3; min-width:0; }
    .tt-conn .tx b { display:block; font-size:13.5px; }
    .tt-conn .ok { color:#16a34a; } .tt-conn .ko { color:var(--muted); }
    #ttLegal a, #ttLegal a:visited { color:inherit; text-decoration:underline; }
  `;
  document.head.appendChild(css);

  const logo = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/></svg>`;
  const box = document.createElement("div"); box.className = "tt-conn"; box.style.display = "none";
  box.innerHTML = `<span class="lg">${logo}</span><span class="tx"><b>TikTok</b><span id="ttConnSt" class="ko">non collegato</span></span><button type="button" class="sm" id="ttConnBtn">Collega TikTok</button>`;
  const anchor = document.getElementById("btnConnect")?.closest("p");
  (anchor ?? document.getElementById("accounts")).after(box);

  const stCache = {};
  async function refreshBox() {
    const accs = S.accounts.filter(a => a.client_id === S.client);
    box.style.display = S.client ? "" : "none";   // anche per i clienti senza pagina Facebook (solo TikTok)
    if (!S.client) return;
    const key = S.client;
    if (!(key in stCache)) {
      stCache[key] = null;
      try {
        const res = await Promise.all(accs.map(a => fn("azioni", { azione: "canali", account_id: a.id }).catch(() => ({ canali: [] }))));
        stCache[key] = res.some(r => (r.canali ?? []).some(c => c.canale === "tiktok" && c.ok !== false)) ? "ok" : (res.some(r => (r.canali ?? []).some(c => c.canale === "tiktok")) ? "scaduto" : "no");
      } catch { stCache[key] = "no"; }
    }
    const st = stCache[key];
    $("ttConnSt").className = st === "ok" ? "ok" : "ko";
    $("ttConnSt").textContent = st === "ok" ? "collegato" : st === "scaduto" ? "collegamento da rinnovare" : st === null ? "controllo…" : "non collegato";
    $("ttConnBtn").textContent = st === "ok" ? "Ricollega" : "Collega TikTok";
    if (st === null) setTimeout(refreshBox, 800);
  }
  $("ttConnBtn").onclick = async () => {
    if (!S.client) return toast("Scegli prima un cliente");
    $("ttConnBtn").disabled = true;
    try { location.href = (await fn("tiktok-oauth", { client_id: S.client })).url; }
    catch (e) { toast(e.message); $("ttConnBtn").disabled = false; }
  };
  const origRender = render;
  render = function () { origRender(); refreshBox(); };

  // dichiarazioni TikTok con i link alle pagine ufficiali
  const legal = document.getElementById("ttLegal");
  if (legal) {
    const fix = () => {
      if (legal.querySelector("a") || !legal.textContent) return;
      const bc = legal.textContent.includes("Branded");
      legal.innerHTML = bc
        ? `Pubblicando accetti la <a href="${BRAND}" target="_blank" rel="noopener">Branded Content Policy</a> e la <a href="${MUSIC}" target="_blank" rel="noopener">Music Usage Confirmation</a> di TikTok.<br>By posting, you agree to TikTok's <a href="${BRAND}" target="_blank" rel="noopener">Branded Content Policy</a> and <a href="${MUSIC}" target="_blank" rel="noopener">Music Usage Confirmation</a>.`
        : `Pubblicando accetti la <a href="${MUSIC}" target="_blank" rel="noopener">Music Usage Confirmation</a> di TikTok.<br>By posting, you agree to TikTok's <a href="${MUSIC}" target="_blank" rel="noopener">Music Usage Confirmation</a>.`;
    };
    new MutationObserver(fix).observe(legal, { childList: true, characterData: true, subtree: true });
    fix();
  }

  // durata massima del video consentita dall'account TikTok e avviso dopo il salvataggio
  const durata = (src) => new Promise((res) => {
    const v = document.createElement("video"); v.preload = "metadata"; v.muted = true;
    v.onloadedmetadata = () => res(v.duration || 0); v.onerror = () => res(0); v.src = src;
    setTimeout(() => res(0), 8000);
  });
  const origSave = save;
  save = async function (asCopy = false) {
    const tt = $("pTt")?.checked, vid = S.sel.find(isVideo);
    if (tt && vid && !asCopy) {
      try {
        const info = await fn("azioni", { azione: "tiktok_info", account_id: $("pAccount").value });
        const d = await durata(pub(vid));
        if (info.durata_max && d > info.durata_max) return toast(`TikTok accetta video fino a ${info.durata_max} secondi per questo account: il tuo dura ${Math.round(d)} secondi`);
      } catch { /* se il controllo non risponde, decide TikTok alla pubblicazione */ }
    }
    const r = await origSave(asCopy);
    if (tt && !asCopy && !$("dlg").open) setTimeout(() => toast("Su TikTok il contenuto può impiegare qualche minuto per comparire sul profilo dopo la pubblicazione. (It may take a few minutes for your post to appear on your TikTok profile.)"), 4200);
    return r;
  };

  if (S.me && !document.getElementById("app").hidden) render();
})();
