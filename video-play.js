// Aura - VIDEO GUARDABILI NEL POST (11/12/2026)
// Nell'editor i video erano solo un fermo immagine: ora si possono avviare (con i comandi del player).
// Se il browser non riesce a leggerli (es. alcuni .mov) compare un avviso con il link per aprirli.
// Nei post pubblicati c'è in alto una riga con i link per vederli su Instagram, Facebook, LinkedIn, TikTok.
(function () {
  if (window.__videoPlayOn) return; window.__videoPlayOn = true;
  const st = document.createElement("style");
  st.textContent = `
  .vp-link { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:4px 0 10px; font-size:13px; }
  .vp-link a { padding:3px 10px; border-radius:14px; color:#fff !important; text-decoration:none; font-weight:600; }
  .vp-link .ig { background:#E1306C; } .vp-link .fb { background:#1877F2; } .vp-link .li { background:#0A66C2; } .vp-link .tt { background:#000; }
  .vp-err { font-size:12px; padding:8px; background:#fff4e0; color:#7a4a00; border-radius:6px; }
  .vp-err a { color:#7a4a00; font-weight:600; }
  video.vp-on { cursor:pointer; }
  #pvImg { position:relative; }
  .vp-play { position:absolute; inset:0; margin:auto; width:64px; height:64px; border-radius:50%; border:0; background:rgba(0,0,0,.55); color:#fff; font-size:26px; cursor:pointer; display:grid; place-items:center; padding-left:5px; }
  .vp-play:hover { background:rgba(0,0,0,.75); }
  .vp-big { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; background:#000; }`;
  document.head.appendChild(st);

  const igLink = (v) => { if (!v) return null; try { const o = JSON.parse(v); return o.permalink || null; } catch { return /^https?:/.test(v) ? v : null; } };
  const fbLink = (v) => v ? (/^https?:/.test(v) ? v : `https://www.facebook.com/${String(v).split("_").pop()}`) : null;
  const url = (v) => (v && /^https?:/.test(String(v))) ? v : null;

  function sistemaVideo() {
    document.querySelectorAll("video:not([data-vp])").forEach(v => {
      v.dataset.vp = "1";
      v.classList.add("vp-on");
      v.setAttribute("playsinline", "");
      const grande = v.offsetWidth >= 100 || v.id === "stVid" || v.closest(".fr");
      if (grande) v.controls = true;
      else v.addEventListener("click", e => { e.stopPropagation(); v.paused ? v.play().catch(() => {}) : v.pause(); });
      v.addEventListener("error", () => {
        if (!grande || v.nextElementSibling?.classList?.contains("vp-err")) return;
        const src = v.currentSrc || v.src;
        v.insertAdjacentHTML("afterend", `<div class="vp-err">Il browser non riesce a mostrare questo video qui. <a href="${esc(src)}" target="_blank" rel="noopener">Apri il video</a></div>`);
      });
    });
  }

  function linkPubblicati(p) {
    document.getElementById("vpLink")?.remove();
    if (!p) return;
    const l = [];
    const acc = S.accounts?.find(x => x.id === p.account_id);
    const ig = igLink(p.instagram_post_id) || (p.instagram_post_id && acc?.ig_username ? `https://www.instagram.com/${acc.ig_username}/` : null); if (ig) l.push(`<a class="ig" href="${esc(ig)}" target="_blank" rel="noopener">Instagram</a>`);
    const fb = fbLink(p.facebook_post_id); if (fb) l.push(`<a class="fb" href="${esc(fb)}" target="_blank" rel="noopener">Facebook</a>`);
    const li = url(p.linkedin_post_id) || url(p.linkedin_persona_post_id); if (li) l.push(`<a class="li" href="${esc(li)}" target="_blank" rel="noopener">LinkedIn</a>`);
    const tt = url(p.tiktok_post_id); if (tt) l.push(`<a class="tt" href="${esc(tt)}" target="_blank" rel="noopener">TikTok</a>`);
    if (!l.length) return;
    document.getElementById("dlgTitle")?.insertAdjacentHTML("afterend", `<div class="vp-link" id="vpLink">Guarda il post pubblicato: ${l.join("")}</div>`);
  }

  // pulsante play sull'anteprima Instagram (che di suo è solo un fermo immagine)
  let corrente = null;
  function videoCorrente() {
    const lista = (Array.isArray(S.sel) && S.sel.length ? S.sel : corrente?.images) || [];
    const v = lista.find(x => typeof x === "string" && isVideo(x));
    return v ? (/^https?:/.test(v) ? v : pub(v)) : null;
  }
  function playAnteprima() {
    const box = document.getElementById("pvImg");
    if (!box || box.querySelector(".vp-play,.vp-big")) return;
    const src = videoCorrente();
    if (!src) return;
    box.insertAdjacentHTML("beforeend", `<button type="button" class="vp-play" title="Guarda il video">▶</button>`);
    box.querySelector(".vp-play").addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      e.currentTarget.remove();
      box.insertAdjacentHTML("beforeend", `<video class="vp-big" src="${esc(src)}" controls autoplay playsinline data-vp="1"></video>`);
      const v = box.querySelector(".vp-big");
      v.addEventListener("error", () => { v.remove(); box.insertAdjacentHTML("beforeend", `<div class="vp-err" style="position:absolute;left:8px;right:8px;bottom:8px">Il browser non riesce a mostrare questo video qui. <a href="${esc(src)}" target="_blank" rel="noopener">Apri il video</a></div>`); });
    });
  }

  const orig = openEditor;
  openEditor = function (p, ...r) {
    corrente = p && typeof p === "object" ? p : S.posts.find(x => x.id === p) || null;
    document.querySelectorAll("#pvImg .vp-play, #pvImg .vp-big, #pvImg .vp-err").forEach(x => x.remove());
    const out = orig.call(this, p, ...r);
    setTimeout(() => { linkPubblicati(p && typeof p === "object" ? p : S.posts.find(x => x.id === p)); sistemaVideo(); }, 60);
    setTimeout(sistemaVideo, 800);
    return out;
  };
  new MutationObserver(() => { sistemaVideo(); playAnteprima(); }).observe(document.body, { childList: true, subtree: true });
})();
