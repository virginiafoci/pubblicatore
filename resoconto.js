// Aura - RESOCONTO USCITE DEL CLIENTE (25/12/2026)
// Nella "Scheda cliente" (che vedono solo Virginia e i collaboratori) c'e' il pulsante "Resoconto uscite":
// mese per mese, da quando il cliente e' gestito, quante uscite sono state fatte e di che tipo.
// Fonti: Instagram e Facebook (letti da Meta), Postpickr (storico importato) e Aura.
// Le fonti si sovrappongono (lo stesso post compare in piu' posti), quindi per ogni mese vale il numero piu' alto, non la somma.
// Tabella: uscite_storico (lettura solo admin e collaboratori). Data di inizio: clients.gestito_dal (la cambia solo Virginia).
(function () {
  if (window.__resocontoOn) return; window.__resocontoOn = true;
  const css = document.createElement("style");
  css.textContent = `
  #rsBtn#rsBtn { width:100%; height:40px; border-radius:12px; font-weight:700; margin-top:12px; cursor:pointer; }
  .rs-shade { position:fixed; inset:0; background:rgba(15,23,42,.45); z-index:9998; display:flex; align-items:flex-start; justify-content:center; padding:4vh 12px; overflow:auto; }
  .rs-box { background:var(--card,#fff); color:var(--ink,#0f172a); border-radius:18px; width:min(760px,100%); padding:20px; box-shadow:0 20px 60px rgba(0,0,0,.25); }
  .rs-head { display:flex; align-items:flex-start; gap:12px; margin-bottom:6px; }
  .rs-head h2 { margin:0; font-size:20px; flex:1; }
  .rs-x#rsX { border:0 !important; background:none !important; font-size:22px; line-height:1; cursor:pointer; padding:4px 8px; }
  .rs-kpi { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:12px 0; }
  .rs-kpi div { border:1px solid var(--line,#e5e7eb); border-radius:12px; padding:10px; }
  .rs-kpi b { display:block; font-size:22px; font-variant-numeric:tabular-nums; }
  .rs-kpi span { font-size:12px; color:var(--muted,#64748b); }
  .rs-start { display:flex; align-items:center; gap:8px; font-size:13px; color:var(--muted,#64748b); flex-wrap:wrap; }
  .rs-start input#rsDa { height:32px; width:160px !important; flex:0 0 auto !important; }
  .rs-tab { width:100%; border-collapse:collapse; font-size:13px; }
  .rs-tab th, .rs-tab td { padding:7px 6px; border-bottom:1px solid var(--line,#e5e7eb); text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .rs-tab th:first-child, .rs-tab td:first-child { text-align:left; }
  .rs-tab th { font-size:11px; text-transform:uppercase; color:var(--muted,#64748b); position:sticky; top:0; background:var(--card,#fff); }
  .rs-tab tr.anno td { font-weight:700; background:var(--soft,#f5f6fa); }
  .rs-tab tr.futuro td { color:var(--muted,#64748b); font-style:italic; }
  .rs-tab td.tot { font-weight:700; }
  .rs-scroll { max-height:52vh; overflow:auto; border:1px solid var(--line,#e5e7eb); border-radius:12px; }
  .rs-note { font-size:12px; color:var(--muted,#64748b); margin-top:10px; line-height:1.45; }
  @media (max-width:640px) { .rs-kpi { grid-template-columns:repeat(2,1fr); } .rs-box { padding:14px; } .rs-tab .sec { display:none; } }`;
  document.head.appendChild(css);

  const team = () => ["admin", "collaboratore"].includes(S.me?.role);
  const admin = () => S.me?.role === "admin";
  const nomeMese = (k) => { const s = new Date(k + "-15T12:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const PROG = ["programmato", "approvato", "da_approvare", "da_rivedere", "in_corso"];
  const VID = /\.(mp4|mov|m4v|webm)(\?|$)/i;

  // post di Aura del cliente, tutto lo storico (a pagine)
  async function postAura(cid) {
    let all = [];
    for (let f = 0; f < 20000; f += 1000) {
      const r = await sb.from("posts").select("scheduled_at,status,images,media_kind,to_facebook,to_instagram,to_telegram,to_linkedin,to_linkedin_persona,to_threads,to_tiktok,to_google,to_youtube").eq("client_id", cid).order("scheduled_at").range(f, f + 999);
      if (r.error) break; all = all.concat(r.data); if (r.data.length < 1000) break;
    }
    return all;
  }
  const vuoto = () => ({ usciti: 0, programmati: 0, reel: 0, caroselli: 0, foto: 0, storie: 0, altro: 0 });

  async function apri(c) {
    const shade = document.createElement("div"); shade.className = "rs-shade";
    shade.innerHTML = `<div class="rs-box" role="dialog" aria-label="Resoconto uscite"><div class="rs-head"><h2>Resoconto uscite · ${esc(c.name)}</h2><button class="rs-x" id="rsX" aria-label="Chiudi">×</button></div><p class="note">Carico lo storico…</p></div>`;
    document.body.appendChild(shade);
    const chiudi = () => shade.remove();
    shade.addEventListener("click", (e) => { if (e.target === shade || e.target.id === "rsX") chiudi(); });
    const box = shade.querySelector(".rs-box");

    const [{ data: righe, error }, posts, est] = await Promise.all([
      sb.from("uscite_storico").select("mese,fonte,usciti,programmati,reel,caroselli,foto,storie,altro,aggiornato").eq("client_id", c.id),
      postAura(c.id),
      sb.from("programmati_esterni").select("quando").eq("client_id", c.id).gt("quando", new Date().toISOString()),
    ]);
    // post ancora da uscire programmati su Postpickr (elenco con data: quando passano, escono dal conteggio)
    const fuori = {}; (est.data ?? []).forEach(e => { const k = romeDay(e.quando).slice(0, 7); fuori[k] = (fuori[k] || 0) + 1; });
    if (error) { box.querySelector("p").textContent = "Non riesco a leggere lo storico: " + error.message; return; }
    // per mese e per fonte
    const M = {}; const metti = (mese, fonte, v) => { (M[mese] ??= {})[fonte] = v; };
    (righe ?? []).forEach(r => metti(r.mese, r.fonte, r));
    const aura = {};
    // stesso contenuto = 1 uscita: per ogni giorno conto i post canale per canale (le storie fanno canale a sé) e tengo il canale che ne ha di più.
    // Così lo stesso contenuto su più canali, o lo storico importato con una riga per canale, vale una volta sola.
    const CAN = ["to_facebook", "to_instagram", "to_telegram", "to_linkedin", "to_linkedin_persona", "to_threads", "to_tiktok", "to_google", "to_youtube"];
    const giorni = {};
    posts.forEach(p => {
      const stato = p.status === "pubblicato" ? "u" : (PROG.includes(p.status) && new Date(p.scheduled_at) > new Date() ? "p" : null);
      if (!stato) return;
      const d = romeDay(p.scheduled_at); const g = (giorni[d + stato] ??= { d, stato, per: {} });
      const chi = p.media_kind === "storia" ? ["storia"] : CAN.filter(k => p[k]);
      (chi.length ? chi : ["x"]).forEach(k => (g.per[k] ??= []).push(p));
    });
    Object.values(giorni).forEach(g => {
      const a = (aura[g.d.slice(0, 7)] ??= vuoto()); const usa = Object.values(g.per).sort((x, y) => y.length - x.length)[0];
      if (g.stato === "p") { a.programmati += usa.length; return; }
      usa.forEach(p => { a.usciti++; const im = p.images ?? [];
        if (p.media_kind === "storia") a.storie++; else if (im.some(x => VID.test(x))) a.reel++; else if (im.length > 1) a.caroselli++; else if (im.length === 1) a.foto++; else a.altro++; });
    });
    Object.entries(aura).forEach(([k, v]) => metti(k, "aura", v));
    Object.keys(fuori).forEach(k => { M[k] ??= {}; });
    const oggi = romeDay(new Date().toISOString()).slice(0, 7);
    // inizio gestione: data scelta da Virginia, altrimenti il primo mese con un'uscita fatta da Postpickr o da Aura
    const gestiti = Object.keys(M).filter(k => (M[k].postpickr?.usciti || 0) + (M[k].aura?.usciti || 0) > 0).sort();
    const auto = gestiti[0] ?? Object.keys(M).sort()[0] ?? oggi;
    let inizio = (c.gestito_dal || "").slice(0, 7) || auto;

    const disegna = () => {
      const mesi = Object.keys(M).filter(k => k >= inizio).sort().reverse();
      let tot = 0, nMesi = 0; const tipi = { reel: 0, caroselli: 0, foto: 0, storie: 0, altro: 0 }; const perAnno = {};
      const riga = mesi.map(k => {
        const f = M[k]; const ig = f.instagram?.usciti || 0, fb = f.facebook?.usciti || 0, pp = f.postpickr?.usciti || 0, au = f.aura?.usciti || 0;
        const n = Math.max(ig, pp, au) || fb;   // 26/12/2026: un contenuto vale 1, Facebook lo ripete (storie, foto): si usa solo se mancano le altre fonti
        const prog = (fuori[k] || 0) + (f.aura?.programmati || 0);
        // i tipi vengono dalla fonte che ha il numero piu' alto (a parita': Instagram, Postpickr, Aura, Facebook)
        const src = Math.max(ig, pp, au) ? [["instagram", ig], ["postpickr", pp], ["aura", au]].sort((a, b) => b[1] - a[1])[0][0] : "facebook";
        const t = f[src] ?? vuoto();
        if (k <= oggi) { tot += n; if (n) nMesi++; Object.keys(tipi).forEach(x => tipi[x] += t[x] || 0); const y = k.slice(0, 4); perAnno[y] = (perAnno[y] || 0) + n; }
        return { k, n, prog, t, ig, fb, pp, au };
      });
      let html = "", annoCorr = "";
      riga.forEach(r => {
        const y = r.k.slice(0, 4);
        if (y !== annoCorr) { annoCorr = y; html += `<tr class="anno"><td>${y}</td><td class="tot">${perAnno[y] ?? ""}</td><td colspan="9"></td></tr>`; }
        const fut = r.k > oggi;
        html += `<tr class="${fut ? "futuro" : ""}"><td>${nomeMese(r.k).replace(" " + y, "")}</td><td class="tot">${fut ? "–" : r.n}</td><td>${r.prog || ""}</td>
          <td>${r.t.reel || ""}</td><td>${r.t.caroselli || ""}</td><td>${r.t.foto || ""}</td><td>${(r.t.storie || 0) + (r.t.altro || 0) || ""}</td>
          <td class="sec">${r.ig || ""}</td><td class="sec">${r.fb || ""}</td><td class="sec">${r.pp || ""}</td><td class="sec">${r.au || ""}</td></tr>`;
      });
      const agg = (righe ?? []).map(r => r.aggiornato).sort().pop();
      box.innerHTML = `<div class="rs-head"><h2>Resoconto uscite · ${esc(c.name)}</h2><button class="rs-x" id="rsX" aria-label="Chiudi">×</button></div>
        <div class="rs-start">Gestito da <b>${nomeMese(inizio)}</b>${admin() ? `<input type="month" id="rsDa" value="${inizio}" max="${oggi}"><button class="sm" id="rsDaSave">Salva</button>${c.gestito_dal ? `<button class="sm" id="rsDaAuto">Automatico</button>` : ""}` : ""}</div>
        <div class="rs-kpi"><div><b>${tot}</b><span>uscite totali</span></div><div><b>${nMesi ? (tot / nMesi).toFixed(1).replace(".", ",") : "–"}</b><span>media al mese</span></div>
          <div><b>${tipi.reel}</b><span>reel e video</span></div><div><b>${tipi.caroselli + tipi.foto}</b><span>caroselli e foto</span></div></div>
        <div class="rs-scroll"><table class="rs-tab"><thead><tr><th>Mese</th><th>Uscite</th><th>In programma</th><th>Reel</th><th>Caroselli</th><th>Foto</th><th>Altro</th>
          <th class="sec">Instagram</th><th class="sec">Facebook</th><th class="sec">Postpickr</th><th class="sec">Aura</th></tr></thead>
          <tbody>${html || `<tr><td colspan="11">Nessuna uscita trovata da ${nomeMese(inizio)}.</td></tr>`}</tbody></table></div>
        <p class="rs-note">Uscite = il numero più alto tra Instagram, Postpickr e Aura in quel mese: lo stesso post compare in più fonti, quindi non si sommano. Facebook ripete lo stesso contenuto (storie, foto), quindi conta solo se mancano le altre fonti. Lo stesso contenuto uscito su più canali, o come post e come storia nello stesso giorno, vale una sola uscita.
          "Altro" comprende storie, testi e link. Le storie pubblicate a mano su Instagram non sono contate, perché Meta non le conserva.
          ${agg ? `Storico aggiornato il ${new Date(agg).toLocaleDateString("it-IT")}.` : ""} Lo vedete solo tu e i collaboratori.</p>`;
      const q = (id) => box.querySelector("#" + id);
      const salva = async (val) => {
        const { error } = await sb.from("clients").update({ gestito_dal: val ? val + "-01" : null }).eq("id", c.id);
        if (error) return toast(error.message);
        c.gestito_dal = val ? val + "-01" : null; inizio = val || auto; toast("Data di inizio salvata"); disegna();
      };
      q("rsDaSave") && (q("rsDaSave").onclick = () => { const v = q("rsDa").value; if (/^\d{4}-\d{2}$/.test(v)) salva(v); });
      q("rsDaAuto") && (q("rsDaAuto").onclick = () => salva(null));
    };
    disegna();
  }

  function bottone() {
    if (!S.me || !team()) return;
    const card = document.querySelector(".sc-card"); if (!card || card.querySelector("#rsBtn")) return;
    const c = clientOf(S.client); if (!c) return;
    const b = document.createElement("button"); b.id = "rsBtn"; b.textContent = "📊 Resoconto uscite";
    b.onclick = () => apri(c);
    const h2 = card.querySelector("h2"); (h2 ?? card).insertAdjacentElement(h2 ? "afterend" : "beforeend", b);
  }
  new MutationObserver(() => { try { bottone(); } catch (_) {} }).observe(document.body, { childList: true, subtree: true });
  bottone();
})();
