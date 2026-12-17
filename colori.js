// Aura - TEMA COLORATO stile PostPickr (11/12/2026)
// Barra in alto blu notte, accento azzurro, fondo grigio chiaro, schede bianche.
// Nel calendario ogni post ha la barra del colore del suo cliente, l'orario colorato secondo lo stato
// e le icone colorate dei social su cui esce. Caricato per ultimo, quindi vince sugli stili precedenti.
// Per tornare al tema di prima basta togliere "colori.js" dall'elenco dei moduli in wa.js.
(function () {
  if (window.__coloriOn) return; window.__coloriOn = true;
  const css = document.createElement("style");
  css.id = "temaColori";
  css.textContent = `
  :root { --pp-navy:#101B4A; --pp-blu:#21ADD1; --pp-blu-sc:#1893b3; --pp-rosa:#E8336D; --pp-fondo:#F5F5F5;
    --pp-ok:#2EB872; --pp-attesa:#F5A623; --pp-err:#E5484D; --pp-bozza:#9AA3B2; --pp-prog:#21ADD1; }
  body:not(.dark) { background:var(--pp-fondo) !important; font-family:Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif !important; }
  body:not(.dark) header { background:var(--pp-navy) !important; color:#fff !important; box-shadow:0 2px 6px rgba(0,0,0,.18) !important; border:0 !important; backdrop-filter:none !important; }
  body:not(.dark) header h1 { color:#fff !important; }
  body:not(.dark) header nav button { color:#dfe4f2 !important; background:transparent !important; border:0 !important; border-radius:20px !important; box-shadow:none !important; }
  body:not(.dark) header nav button:hover { background:rgba(255,255,255,.10) !important; color:#fff !important; }
  body:not(.dark) header nav button.on { background:var(--pp-blu) !important; color:#fff !important; }
  body:not(.dark) header > button { border-radius:20px !important; }
  body:not(.dark) button.primary, body:not(.dark) #btnNew { background:var(--pp-blu) !important; border-color:var(--pp-blu) !important; color:#fff !important; border-radius:20px !important; }
  body:not(.dark) button.primary:hover, body:not(.dark) #btnNew:hover { background:var(--pp-blu-sc) !important; }
  body:not(.dark) .pill { background:var(--pp-rosa) !important; color:#fff !important; }
  body:not(.dark) .card { background:#fff !important; border:1px solid #e6e8ee !important; border-radius:8px !important; box-shadow:0 1px 3px rgba(16,27,74,.06) !important; backdrop-filter:none !important; }
  body:not(.dark) .card h3, body:not(.dark) h3 { color:var(--pp-navy) !important; }
  /* calendario */
  body:not(.dark) .cal .h { background:#fff !important; color:#555 !important; text-transform:uppercase; font-weight:600; letter-spacing:.03em; border-bottom:2px solid #e6e8ee; }
  body:not(.dark) .cell { background:#fff !important; border:1px solid #e9ebf0 !important; border-radius:6px !important; }
  body:not(.dark) .cell.out { background:#fafafa !important; }
  body:not(.dark) .cell.today { border:2px solid var(--pp-blu) !important; box-shadow:0 0 0 3px rgba(33,173,209,.15) !important; }
  body:not(.dark) .cell.today .n { background:var(--pp-blu) !important; color:#fff !important; border-radius:12px; padding:0 7px; display:inline-block; }
  body:not(.dark) .chip { background:#fff !important; border:1px solid #e3e6ec !important; border-left:4px solid var(--pp-c, #21ADD1) !important; border-radius:6px !important; box-shadow:0 1px 2px rgba(0,0,0,.06) !important; color:#333 !important; }
  .chip b { display:inline-block; padding:0 5px; border-radius:4px; color:#fff !important; font-weight:600; background:var(--pp-prog); }
  .chip.s-pubblicato b { background:var(--pp-ok); } .chip.s-da_approvare b, .chip.s-da_rivedere b { background:var(--pp-attesa); }
  .chip.s-errore b { background:var(--pp-err); } .chip.s-bozza b, .chip.s-pausa b { background:var(--pp-bozza); }
  .pp-soc { display:inline-flex; gap:2px; vertical-align:middle; margin-right:3px; }
  .pp-soc i { width:14px; height:14px; border-radius:50%; display:inline-grid; place-items:center; font:700 8px/1 Arial, sans-serif; color:#fff; font-style:normal; }
  .pp-soc .fb { background:#1877F2; } .pp-soc .ig { background:radial-gradient(circle at 30% 110%, #FDD54F 0%, #F86F2D 30%, #E1306C 60%, #833AB4 100%); }
  .pp-soc .li { background:#0A66C2; } .pp-soc .tt { background:#000; } .pp-soc .th { background:#222; } .pp-soc .gb { background:#4285F4; } .pp-soc .yt { background:#FF0000; }
  .pp-soc .st { background:#fff; color:#E1306C; border:1px solid #E1306C; }
  /* stati nelle liste */
  body:not(.dark) .badge.s-programmato { background:#e6f6fb !important; color:#137c97 !important; }
  body:not(.dark) .badge.s-pubblicato { background:#e7f7ef !important; color:#1e7d4d !important; }
  body:not(.dark) .badge.s-da_approvare, body:not(.dark) .badge.s-da_rivedere { background:#fff4e0 !important; color:#a86500 !important; }
  body:not(.dark) .badge.s-errore { background:#fdeaea !important; color:#b42318 !important; }
  body:not(.dark) .badge.s-bozza { background:#eef0f4 !important; color:#5b6474 !important; }
  /* Home */
  body:not(.dark) .hm-kpi { background:#fff !important; border:1px solid #e6e8ee !important; border-top:4px solid var(--pp-blu) !important; border-radius:8px !important; }
  body:not(.dark) .hm-kpi:nth-child(2) { border-top-color:#7B61FF !important; } body:not(.dark) .hm-kpi:nth-child(3) { border-top-color:var(--pp-ok) !important; }
  body:not(.dark) .hm-kpi:nth-child(4) { border-top-color:var(--pp-attesa) !important; } body:not(.dark) .hm-kpi:nth-child(5) { border-top-color:var(--pp-err) !important; }
  body:not(.dark) .hm-kpi:nth-child(6) { border-top-color:var(--pp-rosa) !important; }
  body:not(.dark) .hm-kpi b { color:var(--pp-navy) !important; }
  body:not(.dark) table th { background:#f7f8fb !important; color:#5b6474 !important; }
  body:not(.dark) aside .card li.on, body:not(.dark) aside .on { background:#e6f6fb !important; color:var(--pp-navy) !important; }
  /* post del calendario su due righe: anteprima, social e orario sopra, cliente sotto */
  body:not(.dark) .cal .chip { height:auto !important; min-height:28px; flex-wrap:wrap !important; white-space:normal !important; align-items:center; gap:3px; padding:3px 5px !important; font-size:11px; line-height:1.25; overflow:hidden; color:#444 !important; }
  .cal .chip .pp-soc ~ .px-ch { display:none !important; }
  .cal .chip img { width:22px !important; height:22px !important; object-fit:cover; flex:0 0 auto; }
  .cal .chip b { margin-left:auto; font-size:11px; }
  `;
  document.head.appendChild(css);

  // icone dei social e colore del cliente su ogni post del calendario
  const SOC = (p) => {
    const t = [];
    if (p.media_kind === "storia") t.push(`<i class="st" title="Storia">S</i>`);
    if (p.to_facebook) t.push(`<i class="fb" title="Facebook">f</i>`);
    if (p.to_instagram) t.push(`<i class="ig" title="Instagram">ig</i>`);
    if (p.to_linkedin || p.to_linkedin_persona) t.push(`<i class="li" title="LinkedIn">in</i>`);
    if (p.to_tiktok) t.push(`<i class="tt" title="TikTok">tt</i>`);
    if (p.to_threads) t.push(`<i class="th" title="Threads">@</i>`);
    if (p.to_google) t.push(`<i class="gb" title="Google">G</i>`);
    if (p.to_youtube) t.push(`<i class="yt" title="YouTube">▶</i>`);
    return t.length ? `<span class="pp-soc">${t.join("")}</span>` : "";
  };
  function decora() {
    document.querySelectorAll(".chip[data-post]:not([data-pp])").forEach(c => {
      const p = S.posts.find(x => String(x.id) === c.dataset.post);
      c.dataset.pp = "1";
      if (!p) return;
      const col = clientOf(p.client_id)?.color;
      if (col) c.style.setProperty("--pp-c", col);
      const b = c.querySelector("b");
      if (b) b.insertAdjacentHTML("beforebegin", SOC(p));
    });
  }
  const orig = render;
  render = function () { orig(); setTimeout(decora, 30); setTimeout(decora, 400); };
  new MutationObserver(() => decora()).observe(document.getElementById("view") ?? document.body, { childList: true, subtree: true });
  decora();
})();


/* Firma Socialmediare sotto il nome Aura (richiesta TikTok: nome app visibile) */
(()=>{const f=()=>{const h=[...document.querySelectorAll('body *')].find(e=>e.childElementCount===0&&e.textContent.trim()==='Aura'&&e.getBoundingClientRect().left<260&&e.getBoundingClientRect().top<80);if(h&&!h.dataset.sm){h.dataset.sm='1';const s=document.createElement('div');s.textContent='by Socialmediare';s.style.cssText='font-size:11px;font-weight:500;opacity:.7;margin-top:2px';h.after(s);}};setTimeout(f,300);setInterval(f,2000);})();
