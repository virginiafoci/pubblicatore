// Aura - LOGO DI OGNI CLIENTE (26/12/2026)
// Ogni cliente ha il suo logo: nella tendina del cliente, nella scheda e dentro i cerchi dei mesi in Home.
// Ordine: 1) logo caricato a mano (clients.logo_path)  2) immagine del profilo della pagina Facebook collegata
// 3) iniziali sul colore del cliente. Il logo si carica dalla "Scheda cliente" (solo Virginia).
(function () {
  if (window.__loghiOn) return; window.__loghiOn = true;
  const css = document.createElement("style");
  css.textContent = `.lg{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--s,40px);height:var(--s,40px);border-radius:50%;overflow:hidden;color:#fff;font-weight:700;font-size:calc(var(--s,40px)*.36);letter-spacing:.02em;line-height:1}
    .lg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}
    .lg.mio img{object-fit:contain}
    .lg-row{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
    .lg-row .n{flex:1;min-width:0;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .client{display:flex !important;align-items:center;gap:9px}.client .cn{flex:1;min-width:0}.client .lg{box-shadow:0 0 0 1px rgba(127,127,127,.25)}`;
  document.head.appendChild(css);

  const iniziali = (nome) => String(nome || "?").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  window.logoCliente = (c) => {
    if (!c) return null;
    if (c.logo_path) return pub(c.logo_path);
    const a = (S.accounts || []).find(x => x.client_id === c.id && /^\d+$/.test(String(x.page_id || "")));
    return a ? `https://graph.facebook.com/${a.page_id}/picture?type=large` : null;
  };
  window.logoHtml = (c, px) => {
    const u = logoCliente(c);
    return `<span class="lg ${c?.logo_path ? "mio" : ""}" style="--s:${px || 40}px;background:${esc(c?.color || "#3d4766")}" aria-hidden="true">${esc(iniziali(c?.name))}${u ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span>`;
  };

  // caricamento del logo dalla scheda cliente
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/png,image/jpeg,image/webp"; inp.hidden = true;
  document.body.appendChild(inp);
  document.addEventListener("click", async (e) => {
    if (e.target.closest?.("#lgUp")) { inp.value = ""; inp.click(); }
    if (e.target.closest?.("#lgDel")) {
      const c = clientOf(S.client); if (!c?.logo_path) return;
      const { error } = await sb.from("clients").update({ logo_path: null }).eq("id", c.id);
      if (error) return toast("Non sono riuscita a togliere il logo");
      toast("Logo tolto"); loadAll();
    }
  });
  inp.onchange = async () => {
    const f = inp.files?.[0], c = clientOf(S.client); if (!f || !c) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast("Carica un'immagine PNG, JPG o WebP");
    if (f.size > 3 * 1024 * 1024) return toast("Il logo è troppo pesante (massimo 3 MB)");
    const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const path = `${c.id}/${Date.now()}-logo.${ext}`;
    const up = await sb.storage.from("media").upload(path, f, { contentType: f.type });
    if (up.error) return toast("Caricamento del logo non riuscito");
    const { error } = await sb.from("clients").update({ logo_path: path }).eq("id", c.id);
    if (error) return toast("Logo caricato, ma non sono riuscita a salvarlo sul cliente");
    toast("Logo salvato"); loadAll();
  };
})();
