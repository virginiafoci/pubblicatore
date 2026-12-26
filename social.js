// Aura - CANALI DEL CLIENTE CON LE ICONE DEI SOCIAL (26/12/2026)
// Come in Postpickr: in cima a ogni pagina del cliente, accanto alla tendina, c'è una fila di icone dei social.
// Colorata = collegato. Con il segnale rosso "!" = collegamento scaduto: toccandola parte subito il ricollegamento.
// Grigia = non collegato (toccandola si collega). I pulsanti funzionano solo per chi amministra (Virginia).
(function () {
  if (window.__socialOn) return; window.__socialOn = true;
  const css = document.createElement("style");
  css.textContent = `#soBar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-left:auto}
    .so{position:relative;width:36px;height:36px;border-radius:50%;border:0;padding:0;display:inline-flex;align-items:center;justify-content:center;color:#fff !important;cursor:default;flex:none}
    .so svg{width:20px;height:20px;display:block}
    .so.clk{cursor:pointer}
    #soBar .so.so-facebook{background:#1877f2 !important}#soBar .so.so-instagram{background:linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7) !important}#soBar .so.so-linkedin{background:#0a66c2 !important}#soBar .so.so-linkedin_persona{background:#0a66c2 !important}#soBar .so.so-threads{background:#000 !important}#soBar .so.so-google_business{background:#4285f4 !important}#soBar .so.so-youtube{background:#ff0000 !important}#soBar .so.so-tiktok{background:#000 !important}#soBar .so.so-telegram{background:#229ed9 !important}
    #soBar .so.so-no{background:transparent !important;color:#9aa3b5 !important;border:2px dashed #c3c9d6 !important;opacity:1}
    .so.so-no::after{content:"+";position:absolute;top:-7px;right:-7px;width:18px;height:18px;border-radius:50%;background:#9aa3b5;color:#fff;font:700 14px/17px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}
    .so.so-ok::after{content:"✓";position:absolute;top:-7px;right:-7px;width:18px;height:18px;border-radius:50%;background:#1f9d55;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}
    .so-leg{flex-basis:100%;text-align:right;font-size:11.5px;color:var(--muted,#64748b)}
    .so.so-ko{box-shadow:0 0 0 2px #fff,0 0 0 4px #d92d20;animation:soP 1.6s ease-in-out infinite}
    .so.so-ko::after{content:"!";position:absolute;top:-7px;right:-7px;width:18px;height:18px;border-radius:50%;background:#d92d20;color:#fff;font:700 12px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}
    .so-msg{flex-basis:100%;font-size:13px;font-weight:600;color:#a11f14;background:#fde2e2;border-radius:10px;padding:8px 10px;margin-top:2px}
    @keyframes soP{50%{box-shadow:0 0 0 2px #fff,0 0 0 7px #d92d2055}}
    @media (max-width:760px){#soBar{margin-left:0;flex-basis:100%} .so{width:34px;height:34px}}`;
  document.head.appendChild(css);

  const sv = (inner, extra) => `<svg viewBox="0 0 24 24" fill="currentColor" ${extra || ""} aria-hidden="true">${inner}</svg>`;
  const IN = `<rect x="5" y="9.5" width="2.6" height="8"/><circle cx="6.3" cy="6.3" r="1.6"/><path d="M10 9.5h2.5v1.2c.5-.8 1.5-1.4 2.8-1.4 2.5 0 3.2 1.6 3.2 3.9v4.3h-2.6v-3.9c0-1-.2-1.9-1.4-1.9s-1.9.9-1.9 2v3.8H10z"/>`;
  const CH = [
    { k: "facebook", t: "Facebook", bg: "#1877f2", meta: true, i: sv(`<path d="M13.5 21v-7h2.4l.4-3h-2.8V9.2c0-.9.3-1.5 1.5-1.5h1.4V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8v3h2.5v7z"/>`) },
    { k: "instagram", t: "Instagram", bg: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)", meta: true, i: sv(`<rect x="4.5" y="4.5" width="15" height="15" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.6" cy="7.4" r="1" fill="currentColor" stroke="none"/>`, `fill="none" stroke="currentColor" stroke-width="1.9"`) },
    { k: "linkedin", t: "LinkedIn pagina", bg: "#0a66c2", link: "linkedin_pagina", i: sv(IN) },
    { k: "linkedin_persona", t: "LinkedIn profilo", bg: "#0a66c2", link: "linkedin_profilo", soloSe: true, i: sv(IN) },
    { k: "threads", t: "Threads", bg: "#000", link: "threads", i: sv(`<text x="12" y="17.2" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif">@</text>`) },
    { k: "google_business", t: "Google Business", bg: "#4285f4", link: "google", i: sv(`<text x="12" y="17" text-anchor="middle" font-size="14.5" font-weight="700" font-family="system-ui,sans-serif">G</text>`) },
    { k: "youtube", t: "YouTube", bg: "#ff0000", link: "youtube", i: sv(`<path d="M9.8 8.2v7.6l6.6-3.8z"/>`) },
    { k: "tiktok", t: "TikTok", bg: "#000", tt: true, i: sv(`<path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/>`) },
    { k: "telegram", t: "Telegram", bg: "#229ed9", tg: true, i: sv(`<path d="M20.5 4.2 3.6 10.8c-.9.3-.9 1 0 1.3l4.2 1.3 1.6 5c.2.6.6.7 1 .3l2.4-2.3 4.4 3.2c.6.4 1.1.2 1.3-.6l2.9-13.6c.2-1-.4-1.5-.9-1.2zM9 13.6l8-5.2-6.3 6.1-.3 3z"/>`) },
  ];
  const vero = (a) => /^\d+$/.test(String(a.page_id || ""));   // pagina Facebook vera (non un segnaposto LinkedIn/TikTok)

  const cache = {};
  async function altri(cid) {
    if (cache[cid]) return cache[cid];
    const accs = S.accounts.filter(a => a.client_id === cid);
    const p = (async () => {
      const res = await Promise.all(accs.map(a => fn("azioni", { azione: "canali", account_id: a.id }).catch(() => ({ canali: [] }))));
      const m = {}; res.forEach(r => (r.canali ?? []).forEach(c => { m[c.canale] = m[c.canale] === "ok" ? "ok" : (c.ok === false ? "ko" : "ok"); }));
      return m;
    })();
    cache[cid] = p; p.catch(() => { delete cache[cid]; });
    return p;
  }
  function stati(cid, m) {
    const fb = S.accounts.filter(a => a.client_id === cid && vero(a));
    const st = { ...(m || {}) };
    if (fb.length) st.facebook = fb.some(a => a.token_ok === false) ? "ko" : "ok";
    const ig = fb.filter(a => a.ig_username || a.ig_user_id);
    if (ig.length) st.instagram = ig.some(a => a.token_ok === false) ? "ko" : "ok";
    // account "segnaposto" dei clienti senza pagina Facebook: li_ = LinkedIn pagina, solo-linkedin = profilo, tt_ = TikTok
    S.accounts.filter(a => a.client_id === cid && !vero(a)).forEach(a => {
      const p = String(a.page_id || ""), k = p.startsWith("li_") ? "linkedin" : p.startsWith("solo-linkedin") ? "linkedin_persona" : p.startsWith("tt_") ? "tiktok" : null;
      if (!k) return;
      if (a.token_ok === false) st[k] = "ko"; else if (!st[k]) st[k] = "ok";
    });
    return st;
  }
  function html(cid, m) {
    const st = stati(cid, m), adm = typeof isAdmin === "function" && isAdmin();
    const ko = CH.filter(c => st[c.k] === "ko");
    return CH.filter(c => st[c.k] || (adm && !c.soloSe)).map(c => {
      const s = st[c.k] || "no";
      const tip = s === "ok" ? `${c.t}: collegato` : s === "ko" ? `${c.t}: collegamento scaduto. Tocca per ricollegare` : `${c.t}: non collegato. Tocca per collegare`;
      return `<button type="button" class="so so-${s} so-${c.k} ${adm ? "clk" : ""}" data-so="${c.k}" data-st="${s}" title="${tip}" aria-label="${tip}">${c.i}</button>`;
    }).join("") + (adm ? `<div class="so-leg">✓ collegato · + da collegare · ! da ricollegare (tocca l'icona)</div>` : "") + (ko.length ? `<div class="so-msg">⚠ ${ko.map(c => c.t).join(", ")}: collegamento scaduto, i post non escono. ${adm ? "Tocca l'icona con il segnale rosso per ricollegare." : "Avvisa Virginia."}</div>` : "");
  }
  async function apri(c, stato) {
    if (!(typeof isAdmin === "function" && isAdmin())) return;
    if (stato === "ok" && !confirm(`${c.t} è già collegato. Vuoi rifare il collegamento?`)) return;
    try {
      if (c.meta) { location.href = (await fn("meta-oauth", { client_id: S.client })).url; return; }
      if (c.tt) { location.href = (await fn("tiktok-oauth", { client_id: S.client })).url; return; }
      if (c.tg) { const b = document.querySelector('.ch-box [data-ch="telegram"]'); if (b) { if (document.getElementById("chTg")?.style.display === "none") b.click(); b.scrollIntoView({ behavior: "smooth", block: "center" }); toast("Telegram si collega dal riquadro «Altri canali» del cliente"); } else toast("Telegram si collega dalla colonna del cliente, in «Altri canali»"); return; }
      const w = window.open("about:blank", "_blank");
      try {
        const { url } = await fn("azioni", { azione: "link_canale", client_id: S.client, canale: c.link });
        if (w) { w.opener = null; w.location.href = url; } else location.href = url;
        toast("Si è aperta la pagina di collegamento. Quando hai finito ricarica Aura.");
        delete cache[S.client];
      } catch (e) { w?.close(); throw e; }
    } catch (e) { toast(e.message || "Collegamento non riuscito"); }
  }
  // chiamata dalla tendina del cliente: riempie la fila di icone
  window.socialBar = (div) => {
    const cid = S.client; if (!cid || !div || (S.view === "calendario" && S.calAll)) return;
    let el = div.querySelector("#soBar"); if (!el) { el = document.createElement("div"); el.id = "soBar"; div.appendChild(el); }
    el.innerHTML = html(cid, null);
    el.onclick = (e) => { const b = e.target.closest("[data-so]"); if (b) apri(CH.find(c => c.k === b.dataset.so), b.dataset.st); };
    altri(cid).then(m => { if (S.client === cid && document.body.contains(el)) el.innerHTML = html(cid, m); }).catch(() => {});
  };
})();
