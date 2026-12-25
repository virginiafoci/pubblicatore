// Aura - icone dei social e colore del cliente sui post del calendario (11/12/2026)
// Ogni post ha la barra del colore del suo cliente e le icone dei social su cui esce.
// L'aspetto (colori, bordi, stati) sta in tema.css.
(function () {
  if (window.__coloriOn) return; window.__coloriOn = true;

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
  AuraBase.dopo("colori", decora, 30, 400);
  new MutationObserver(() => decora()).observe(document.getElementById("view") ?? document.body, { childList: true, subtree: true });
  decora();
})();


/* Firma Socialmediare sotto il nome Aura (richiesta TikTok: nome app visibile) */
(()=>{const f=()=>{const h=[...document.querySelectorAll('body *')].find(e=>e.childElementCount===0&&e.textContent.trim()==='Aura'&&e.getBoundingClientRect().left<260&&e.getBoundingClientRect().top<80);if(h&&!h.dataset.sm){h.dataset.sm='1';const s=document.createElement('div');s.textContent='by Socialmediare';s.style.cssText='font-size:11px;font-weight:500;opacity:.7;margin-top:2px';h.after(s);}};setTimeout(f,300);setInterval(f,2000);})();
