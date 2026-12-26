// Aura - CONTEGGIO ANNUALE DELLE USCITE IN CIMA ALLA PAGINA DEL CLIENTE (26/12/2026)
// Per ogni cliente (tranne Estelab, che paga a contenuto) in alto si vede: "2026: usciti / accordati" e "2027: usciti / accordati".
// Usciti = stesso calcolo del "Resoconto uscite": per ogni mese il numero più alto tra Instagram, Postpickr e Aura (Facebook solo se mancano le altre: ripete lo stesso contenuto),
// da quando il cliente è gestito. Accordati = post al mese del contratto x mesi gestiti in quell'anno.
// Lo vedono Virginia, i collaboratori e anche il cliente quando accede (solo i numeri del suo profilo, tramite la funzione uscite_mensili).
(function () {
  if (window.__annualeOn) return; window.__annualeOn = true;
  const css = document.createElement("style");
  css.textContent = `#anBar{flex-basis:100%;display:flex;gap:10px;flex-wrap:wrap;margin-top:2px}
    #anBar .an{flex:1;min-width:150px;display:flex;align-items:baseline;gap:8px;padding:8px 12px;border-radius:12px;background:var(--soft,#f5f6fa)}
    #anBar .an .y{font-size:12px;font-weight:700;color:var(--muted,#64748b)}
    #anBar .an b{font-size:20px;font-variant-numeric:tabular-nums}
    #anBar .an span{font-size:12px;color:var(--muted,#64748b)}`;
  document.head.appendChild(css);

  const team = () => ["admin", "collaboratore"].includes(S.me?.role);
  const escluso = (c) => /estelab/i.test(c?.name || "");
  const CAN = ["to_facebook", "to_instagram", "to_telegram", "to_linkedin", "to_linkedin_persona", "to_threads", "to_tiktok", "to_google", "to_youtube"];
  const cache = {};

  async function calcola(c) {
    const [st, posts] = await Promise.all([
      sb.rpc("uscite_mensili", { p_client: c.id }),
      (async () => { let all = [];
        for (let f = 0; f < 20000; f += 1000) {
          const r = await sb.from("posts").select("scheduled_at,media_kind," + CAN.join(",")).eq("client_id", c.id).eq("status", "pubblicato").order("scheduled_at").range(f, f + 999);
          if (r.error) break; all = all.concat(r.data); if (r.data.length < 1000) break;
        } return all; })(),
    ]);
    if (st.error) throw st.error;
    const M = {};
    (st.data ?? []).forEach(r => { (M[r.mese] ??= {})[r.fonte] = r.usciti || 0; });
    // Aura: stesso contenuto su più canali (o post + storia nello stesso giorno) = 1 uscita
    const giorni = {};
    posts.forEach(p => { const d = romeDay(p.scheduled_at); const g = (giorni[d] ??= {});
      const chi = p.media_kind === "storia" ? ["storia"] : CAN.filter(k => p[k]);
      (chi.length ? chi : ["x"]).forEach(k => g[k] = (g[k] || 0) + 1); });
    Object.entries(giorni).forEach(([d, g]) => { const k = d.slice(0, 7); (M[k] ??= {}).aura = (M[k].aura || 0) + Math.max(...Object.values(g)); });
    const oggi = romeDay(new Date().toISOString()).slice(0, 7);
    const gestiti = Object.keys(M).filter(k => (M[k].postpickr || 0) + (M[k].aura || 0) > 0).sort();
    const inizio = (c.gestito_dal || "").slice(0, 7) || gestiti[0] || Object.keys(M).sort()[0] || oggi;
    const q = c.posts_per_month || 0;
    return ["2026", "2027"].map(y => {
      let usciti = 0;
      Object.keys(M).forEach(k => { if (k.startsWith(y) && k >= inizio && k <= oggi) usciti += Math.max(M[k].instagram || 0, M[k].postpickr || 0, M[k].aura || 0) || (M[k].facebook || 0); });
      const primo = inizio.slice(0, 4) < y ? 1 : inizio.slice(0, 4) === y ? Number(inizio.slice(5, 7)) : 13;
      const mesi = Math.max(0, 13 - primo);
      return { y, usciti, accordati: q ? q * mesi : null, mesi };
    });
  }
  const html = (r) => r.map(a => `<div class="an"><span class="y">${a.y}</span><b>${a.usciti}${a.accordati !== null ? ` / ${a.accordati}` : ""}</b><span>${a.accordati !== null ? `usciti / accordati (${a.mesi} ${a.mesi === 1 ? "mese" : "mesi"})` : "usciti · post al mese non indicati"}</span></div>`).join("");

  // chiamata dalla tendina del cliente
  window.annualeBar = (div) => {
    const c = clientOf(S.client);
    if (!c || !div || !S.me || S.me.role === "commercialista" || escluso(c) || (S.view === "calendario" && S.calAll)) return;
    const el = document.createElement("div"); el.id = "anBar"; div.appendChild(el);
    const k = c.id + "|" + (c.posts_per_month || 0) + "|" + (c.gestito_dal || "");
    if (cache[k]?.r) { el.innerHTML = html(cache[k].r); return; }
    el.innerHTML = `<div class="an"><span>Conto le uscite…</span></div>`;
    (cache[k] ??= { p: calcola(c) }).p.then(r => { cache[k].r = r; const now = document.getElementById("anBar"); if (now && S.client === c.id) now.innerHTML = html(r); })
      .catch(() => { delete cache[k]; el.remove(); });
  };
})();
