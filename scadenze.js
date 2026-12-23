// Scadenze: domini, siti, abbonamenti e fatture da ricordare (solo admin)
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #dlCard table { width:100%; }
    #dlCard td, #dlCard th { vertical-align:top; }
    #dlCard .dl-when { white-space:nowrap; font-weight:600; }
    #dlCard .dl-late { color:#b42318; }
    #dlCard .dl-soon { color:#b54708; }
    #dlCard .dl-tag { display:inline-block; font-size:11px; padding:1px 7px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
    #dlCard .dl-da_fare { background:#fef3f2; border-color:#fecdca; color:#b42318; }
    #dlCard .dl-da_verificare { background:#fffaeb; border-color:#fedf89; color:#b54708; }
    #dlCard .dl-ok { background:#ecfdf3; border-color:#abefc6; color:#067647; }
    #dlCard .dl-nota { font-size:12px; color:var(--muted); margin-top:2px; }
    #dlCard .dl-acts button { font-size:12px; padding:3px 8px; }
    #dlCard form { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px,1fr)); gap:8px; margin-top:10px; }
    #dlCard .dl-filter { display:flex; gap:6px; flex-wrap:wrap; margin:6px 0 10px; }
    #dlCard .dl-filter button { font-size:12px; padding:3px 10px; }
    #dlCard .dl-filter button.on { background:var(--ink); color:#fff; }
  `;
  document.head.appendChild(st);

  const STATO = { da_fare:"da fare", da_verificare:"da verificare", ok:"in regola" };
  const eur = (n) => n == null ? "" : Number(n).toLocaleString("it-IT", { style:"currency", currency:"EUR" });
  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"2-digit", month:"2-digit", year:"numeric" });
  let filtro = "tutte", busy = false;

  async function draw() {
    if (S.view !== "home" || !isAgency() || busy) return;
    const view = $("view");
    if (!view.querySelector(".hm-soon") || view.querySelector("#dlCard")) return;
    busy = true;
    try {
      // tolgo il segnaposto "Scadenze" dalla card "In arrivo"
      [...view.querySelectorAll(".hm-soon div")].forEach(d => { if (/^Scadenze/.test(d.textContent)) d.remove(); });
      const { data, error } = await sb.from("deadlines").select("*").neq("stato", "fatto").order("scadenza", { ascending:true, nullsFirst:false });
      if (error) throw error;
      if (S.view !== "home" || view.querySelector("#dlCard")) return;
      const oggi = romeDay(new Date().toISOString());
      const tra30 = romeDay(new Date(Date.now() + 30 * 864e5).toISOString());
      const clienti = [...new Set((data ?? []).map(r => r.per_chi))];
      const righe = (data ?? []).filter(r => filtro === "tutte" || r.per_chi === filtro);
      const rows = righe.map(r => {
        const cls = !r.scadenza ? "" : r.scadenza < oggi ? "dl-late" : r.scadenza <= tra30 ? "dl-soon" : "";
        const quando = r.scadenza ? `${fmt(r.scadenza)}${r.scadenza < oggi ? "<br>passata" : r.scadenza <= tra30 ? "<br>entro 30 gg" : ""}` : "data da trovare";
        return `<tr>
          <td class="dl-when ${cls}">${quando}</td>
          <td><b>${esc(r.cosa)}</b><div class="dl-nota">${esc(r.per_chi)}${r.fornitore ? " · " + esc(r.fornitore) : ""}${r.frequenza ? " · " + esc(r.frequenza) : ""}${r.rinnovo_auto ? " · rinnovo automatico" : ""}</div>
            ${r.nota ? `<div class="dl-nota">${esc(r.nota)}</div>` : ""}${r.riaddebito && r.riaddebito !== "No" ? `<div class="dl-nota">Da riaddebitare: ${esc(r.riaddebito)}</div>` : ""}</td>
          <td class="num">${r.importo != null ? eur(r.importo) : `<span class="note">–</span>`}</td>
          <td><span class="dl-tag dl-${r.stato}">${STATO[r.stato] ?? r.stato}</span></td>
          <td class="dl-acts"><button data-dl-done="${r.id}" title="Segna come fatto: sparisce dalla lista">Fatto</button></td></tr>`;
      }).join("") || `<tr><td colspan="5" class="note">Nessuna scadenza.</td></tr>`;
      const card = document.createElement("div");
      card.className = "card"; card.id = "dlCard"; card.style.marginTop = "16px";
      card.innerHTML = `<h3>Scadenze: domini, siti e pagamenti</h3>
        <div class="dl-filter">${["tutte", ...clienti].map(c => `<button data-dl-f="${esc(c)}" class="${c === filtro ? "on" : ""}">${esc(c === "tutte" ? "Tutte" : c)}</button>`).join("")}</div>
        <div class="hm-tw"><table><tr><th>Quando</th><th>Cosa</th><th class="num">Importo</th><th>Stato</th><th></th></tr>${rows}</table></div>
        <details><summary class="note" style="cursor:pointer;margin-top:8px">+ Aggiungi una scadenza</summary>
          <form id="dlForm">
            <input name="per_chi" placeholder="Per chi (cliente)" required list="dlCli">
            <datalist id="dlCli">${[...new Set([...clienti, ...S.clients.map(c => c.name)])].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
            <input name="cosa" placeholder="Cosa (es. dominio, hosting)" required>
            <input name="fornitore" placeholder="Fornitore">
            <input name="scadenza" type="date">
            <input name="importo" type="number" step="0.01" placeholder="Importo €">
            <input name="nota" placeholder="Nota">
            <button class="primary" type="submit">Salva</button>
          </form></details>`;
      const anchor = [...view.querySelectorAll(".card")].find(c => c.querySelector(".hm-soon"));
      anchor ? anchor.before(card) : view.appendChild(card);
      if (anchor && !anchor.querySelector(".hm-soon div")) anchor.remove();

      card.querySelectorAll("[data-dl-f]").forEach(b => b.onclick = () => { filtro = b.dataset.dlF; card.remove(); draw(); });
      card.querySelectorAll("[data-dl-done]").forEach(b => b.onclick = async () => {
        const { error } = await sb.from("deadlines").update({ stato:"fatto" }).eq("id", b.dataset.dlDone);
        if (error) return toast(error.message);
        toast("Segnata come fatta"); card.remove(); draw();
      });
      card.querySelector("#dlForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const row = { per_chi:f.per_chi.trim(), cosa:f.cosa.trim(), fornitore:f.fornitore || null, scadenza:f.scadenza || null,
          importo:f.importo ? Number(f.importo) : null, nota:f.nota || null, stato:f.scadenza ? "ok" : "da_verificare",
          client_id:S.clients.find(c => c.name === f.per_chi.trim())?.id ?? null, fonte:"inserita a mano" };
        const { error } = await sb.from("deadlines").insert(row);
        if (error) return toast(error.message);
        toast("Scadenza aggiunta"); card.remove(); draw();
      };
    } catch (e) { toast(e.message); }
    finally { busy = false; }
  }

  new MutationObserver(() => draw()).observe($("view"), { childList:true });
})();
