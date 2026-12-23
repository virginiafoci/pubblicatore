// Home: fatture da emettere e lavori del team (solo admin)
(() => {
  const st = document.createElement("style");
  st.textContent = `
    .fx-card table { width:100%; }
    .fx-card td, .fx-card th { vertical-align:top; }
    .fx-card .fx-sub { font-size:12px; color:var(--muted); margin-top:2px; }
    .fx-card .fx-tag { display:inline-block; font-size:11px; padding:1px 7px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
    .fx-card .fx-da_emettere, .fx-card .fx-Alta { background:#fef3f2; border-color:#fecdca; color:#b42318; }
    .fx-card .fx-da_verificare, .fx-card .fx-Media { background:#fffaeb; border-color:#fedf89; color:#b54708; }
    .fx-card .fx-emessa { background:#eff8ff; border-color:#b2ddff; color:#175cd3; }
    .fx-card .fx-acts { white-space:nowrap; }
    .fx-card .fx-acts button { font-size:12px; padding:3px 8px; }
    .fx-card .fx-acts input { width:80px; font-size:12px; padding:3px 6px; }
    .fx-card .fx-tot { display:flex; gap:18px; flex-wrap:wrap; margin:4px 0 10px; font-size:14px; }
    .fx-card .fx-tot b { font-size:18px; display:block; }
    .fx-card .fx-cli td { background:var(--bg, #f7f7f8); font-weight:600; font-size:13px; }
    .fx-card .fx-lk { font-size:12px; margin-top:4px; }
    .fx-card .fx-lk a { margin-right:10px; }
    .fx-card .fx-ed { display:grid; gap:6px; min-width:220px; }
    .fx-card .fx-ed input, .fx-card .fx-ed textarea { width:100%; font-size:12px; padding:4px 6px; }
  `;
  document.head.appendChild(st);

  const eur = (n) => n == null ? "–" : Number(n).toLocaleString("it-IT", { style:"currency", currency:"EUR", useGrouping:"always" });
  const MESI = ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
  const mese = (m) => { const [y, mm] = String(m).split("-"); return `${MESI[Number(mm) - 1] ?? mm} ${y}`; };
  const fmt = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"2-digit", month:"2-digit" }) : "";
  const STATO = { da_emettere:"da emettere", da_verificare:"da verificare", emessa:"emessa, da incassare" };
  let busy = false, mostraTutti = false;

  async function draw() {
    if (S.view !== "home" || !isAgency() || busy) return;
    const view = $("view");
    if (!view.querySelector("#dlCard") || view.querySelector("#fxInv")) return;
    busy = true;
    try {
      const [{ data: inv, error: e1 }, { data: jobs, error: e2 }] = await Promise.all([
        sb.from("invoices").select("*").neq("stato", "incassata").order("mese").order("cliente"),
        sb.from("jobs").select("*").order("scadenza", { ascending:true, nullsFirst:false }).order("richiesta_il", { ascending:false }),
      ]);
      if (e1) throw e1; if (e2) throw e2;
      let fic = null;
      try { fic = await fn("fic", { azione: "stato" }); } catch (_) { fic = null; }
      if (S.view !== "home" || view.querySelector("#fxInv")) return;
      const oggiMese = romeDay(new Date().toISOString()).slice(0, 7);

      // ---- Fatture
      const adesso = inv.filter(r => r.stato !== "emessa" && r.mese <= oggiMese);
      const dopo = inv.filter(r => r.stato !== "emessa" && r.mese > oggiMese);
      const emesse = inv.filter(r => r.stato === "emessa");
      const sum = (a) => a.reduce((s, r) => s + Number(r.imponibile || 0), 0);
      const righe = (lista) => {
        const perCli = {};
        lista.forEach(r => (perCli[r.cliente] ??= []).push(r));
        return Object.entries(perCli).map(([cli, rs]) => `<tr class="fx-cli"><td colspan="3">${esc(cli)}</td><td class="num">${eur(sum(rs))}</td><td></td></tr>` +
          rs.map(r => `<tr><td style="white-space:nowrap">${mese(r.mese)}</td>
            <td>${esc(r.descrizione)}${r.nota ? `<div class="fx-sub">${esc(r.nota)}</div>` : ""}${r.numero ? `<div class="fx-sub">Fattura ${esc(r.numero)}</div>` : ""}</td>
            <td><span class="fx-tag fx-${r.stato}">${STATO[r.stato] ?? r.stato}</span></td>
            <td class="num">${eur(r.imponibile)}</td>
            <td class="fx-acts" data-inv="${r.id}">${r.stato === "emessa"
              ? `<button data-fx="incassata">Incassata</button>`
              : (!r.fic_doc_id ? `<button data-fic="subito" class="primary" title="Crea la fattura in Fatture in Cloud e la invia allo SdI dopo la tua conferma">Emetti e invia</button> ` : "")
                + (fic?.collegato && !r.fic_doc_id ? `<button data-fic="crea" title="Crea la fattura in Fatture in Cloud, senza inviarla">Prepara</button> ` : "")
                + (fic?.collegato && r.fic_doc_id && r.fic_stato === "creata" ? `<button data-fic="invia" class="primary">Invia allo SdI</button> ` : "")
                + `<button data-fx="emessa" title="Segna come emessa a mano">Emessa</button>`}
              ${r.fic_doc_id ? `<div class="fx-sub">Fatture in Cloud: ${esc(r.fic_stato ?? "")}</div>` : ""}${r.fic_errore ? `<div class="fx-sub bad">${esc(r.fic_errore)}</div>` : ""}
              <div class="fx-lk"><a href="#" data-ed="mod">Modifica</a>${r.stato === "emessa" && r.fic_stato === "inviata" ? "" : `<a href="#" data-ed="del" class="bad">Elimina</a>`}</div></td></tr>`).join("")).join("");
      };
      const card = document.createElement("div");
      card.className = "card fx-card"; card.id = "fxInv"; card.style.marginTop = "16px";
      const ficBox = !fic ? "" : fic.collegato
        ? `<p class="note" style="margin:0 0 8px">Fatture in Cloud collegato${fic.azienda ? `: ${esc(fic.azienda)}` : ""}. "Prepara" crea la fattura senza inviarla; "Invia allo SdI" la manda all'Agenzia delle Entrate dopo la tua conferma.</p>`
        : fic.app
          ? `<p class="note" style="margin:0 0 8px">Fatture in Cloud: app pronta. <button id="fxFicLogin" class="primary">Collega Fatture in Cloud</button></p>`
          : `<details class="fx-fic" style="margin:0 0 10px"><summary class="note" style="cursor:pointer">Collega Fatture in Cloud</summary>
              <p class="note" style="margin:6px 0">In Fatture in Cloud: Impostazioni, Sviluppatori, Crea app privata con "OAuth 2.0". Come URL di reindirizzamento incolla:<br><code style="user-select:all">${esc(fic.redirect)}</code></p>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">
                <input id="fxFicId" placeholder="Client ID" autocomplete="off">
                <input id="fxFicSec" type="password" placeholder="Client Secret" autocomplete="off">
                <button id="fxFicSave" class="primary">Salva e collega</button></div></details>`;
      card.innerHTML = `<h3>Fatture da emettere</h3>${ficBox}
        <div class="fx-tot"><div><b>${eur(sum(adesso))}</b>da emettere adesso</div><div><b>${eur(sum(dopo))}</b>da emettere più avanti</div><div><b>${eur(sum(emesse))}</b>emesse, da incassare</div></div>
        <div class="hm-tw"><table><tr><th>Mese</th><th>Cosa</th><th>Stato</th><th class="num">Imponibile</th><th></th></tr>
        ${righe(adesso) || `<tr><td colspan="5" class="note">Niente da emettere.</td></tr>`}
        ${dopo.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Più avanti</td></tr>${righe(dopo)}` : ""}
        ${emesse.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Emesse, da incassare</td></tr>${righe(emesse)}` : ""}
        </table></div>
        <details><summary class="note" style="cursor:pointer;margin-top:8px">+ Aggiungi una fattura da emettere</summary>
          <form id="fxForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px">
            <input name="cliente" placeholder="Cliente" required list="fxCli">
            <datalist id="fxCli">${[...new Set(inv.map(r => r.cliente))].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
            <input name="descrizione" placeholder="Descrizione" required>
            <input name="mese" type="month" value="${oggiMese}" required>
            <input name="imponibile" type="number" step="0.01" placeholder="Imponibile €">
            <button class="primary" type="submit">Salva</button>
          </form></details>`;

      // ---- Lavori
      const aperti = jobs.filter(j => !["Consegnato", "Annullato"].includes(j.stato));
      const chiusi = jobs.filter(j => j.stato === "Consegnato").slice(0, 5);
      const oggi = romeDay(new Date().toISOString());
      const jobRow = (j) => `<tr><td>${esc(j.cliente)}<div class="fx-sub">${j.richiesto_da ? "da " + esc(j.richiesto_da) : ""}${j.richiesta_il ? " · " + fmt(j.richiesta_il) : ""}</div></td>
        <td>${esc(j.lavoro)}${j.nota ? `<div class="fx-sub">${esc(j.nota)}</div>` : ""}</td>
        <td style="white-space:nowrap">${j.scadenza ? `<span class="${j.scadenza < oggi ? "bad" : ""}">${fmt(j.scadenza)}</span>` : `<span class="note">–</span>`}</td>
        <td><span class="fx-tag fx-${esc(j.priorita ?? "")}">${esc(j.stato)}</span></td>
        <td class="fx-acts" data-job="${j.id}">${["Consegnato", "Annullato"].includes(j.stato) ? "" : `<button data-jb="Consegnato">Consegnato</button>`}</td></tr>`;
      const jcard = document.createElement("div");
      jcard.className = "card fx-card"; jcard.id = "fxJobs"; jcard.style.marginTop = "16px";
      jcard.innerHTML = `<h3>Lavori in corso</h3>
        <div class="hm-tw"><table><tr><th>Cliente</th><th>Lavoro</th><th>Scadenza</th><th>Stato</th><th></th></tr>
        ${aperti.map(jobRow).join("") || `<tr><td colspan="5" class="note">Nessun lavoro aperto.</td></tr>`}
        ${mostraTutti && chiusi.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Consegnati di recente</td></tr>${chiusi.map(jobRow).join("")}` : ""}
        </table></div>
        <p class="note" style="margin-top:8px"><a href="#" id="fxMore">${mostraTutti ? "Nascondi i consegnati" : "Mostra i consegnati"}</a></p>
        <details><summary class="note" style="cursor:pointer">+ Aggiungi un lavoro</summary>
          <form id="fxJobForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px">
            <input name="cliente" placeholder="Cliente" required>
            <input name="lavoro" placeholder="Lavoro" required>
            <input name="richiesto_da" placeholder="Richiesto da">
            <input name="scadenza" type="date">
            <select name="priorita"><option>Media</option><option>Alta</option><option>Bassa</option></select>
            <button class="primary" type="submit">Salva</button>
          </form></details>`;

      const dl = view.querySelector("#dlCard");
      if (dl) dl.after(card); else view.appendChild(card); // la casella scadenze può non esserci
      card.after(jcard);
      // tolgo i segnaposto ormai pronti
      view.querySelectorAll(".hm-soon div").forEach(d => { if (/^(Fatture|Lavori)/.test(d.textContent)) d.remove(); });
      view.querySelectorAll(".card").forEach(c => { const s = c.querySelector(".hm-soon"); if (s && !s.children.length) c.remove(); });

      const redraw = () => { card.remove(); jcard.remove(); draw(); };
      const goLogin = async () => { const { url } = await fn("fic", { azione: "login_url" }); location.href = url; };
      const lg = card.querySelector("#fxFicLogin"); if (lg) lg.onclick = () => goLogin().catch(e => toast(e.message));
      const sv = card.querySelector("#fxFicSave");
      if (sv) sv.onclick = async () => {
        const id = card.querySelector("#fxFicId"), sec = card.querySelector("#fxFicSec");
        try { await fn("fic", { azione: "salva_app", client_id: id.value, client_secret: sec.value }); sec.value = ""; await goLogin(); }
        catch (e) { toast(e.message); }
      };
      // conferma esplicita prima dell'invio allo SdI (non si annulla)
      const confermaInvio = (id, row) => {
        const ov = document.createElement("div");
        ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.5);display:grid;place-items:center;z-index:99999";
        ov.innerHTML = `<div style="background:#fff;border-radius:14px;padding:24px;width:min(440px,92vw);display:grid;gap:12px">
          <h3 style="margin:0">Inviare la fattura all'Agenzia delle Entrate?</h3>
          <p style="margin:0">Fattura ${esc(row.numero ?? "")} per <b>${esc(row.cliente)}</b>, imponibile ${eur(row.imponibile)}${row.totale != null ? `, totale ${eur(row.totale)}` : ""}.</p>
          <p style="margin:0;color:#b42318">Una volta inviata allo SdI non si può annullare: si corregge solo con una nota di credito.</p>
          <div style="display:flex;gap:10px;justify-content:flex-end"><button id="fxNo" class="primary">No, aspetta</button><button id="fxSi">Sì, invia</button></div></div>`;
        document.body.appendChild(ov); ov.querySelector("#fxNo").focus();
        ov.querySelector("#fxNo").onclick = () => { ov.remove(); toast("Fattura creata ma non inviata: la trovi in Fatture in Cloud"); redraw(); };
        ov.querySelector("#fxSi").onclick = async () => { ov.remove();
          try { await fn("fic", { azione: "invia", invoice_id: id, conferma: true }); toast("Fattura inviata allo SdI"); }
          catch (e) { toast(e.message); } redraw(); };
      };
      card.querySelectorAll("[data-fic]").forEach(b => b.onclick = async () => {
        const td = b.closest("[data-inv]"), id = td.dataset.inv, row = inv.find(x => x.id === id);
        const subito = b.dataset.fic === "subito";
        if (subito && !fic?.collegato) {
          const d = card.querySelector(".fx-fic"); if (d) { d.open = true; d.scrollIntoView({ behavior:"smooth", block:"center" }); }
          const l = card.querySelector("#fxFicLogin"); if (l) l.scrollIntoView({ behavior:"smooth", block:"center" });
          return toast("Prima collega Fatture in Cloud (riquadro in cima alle fatture): poi questo pulsante emette e invia in un passaggio");
        }
        if (b.dataset.fic === "crea" || subito) {
          td.innerHTML = `<input placeholder="Cerca cliente in Fatture in Cloud" style="width:180px"> <select style="width:180px"><option value="">scrivi per cercare</option></select>
            <input type="number" step="0.01" value="${row.imponibile ?? ""}" placeholder="Importo" style="width:80px"> <button class="primary">${subito ? "Crea e invia" : "Crea"}</button> <button>Annulla</button>`;
          const [q, imp] = td.querySelectorAll("input"), sel = td.querySelector("select"), [ok, no] = td.querySelectorAll("button");
          let t; q.value = row.cliente.split(" (")[0]; 
          const cerca = async () => { try { const { clienti } = await fn("fic", { azione: "clienti", q: q.value });
            sel.innerHTML = clienti.length ? clienti.map(c => `<option value="${c.id}">${esc(c.nome)}${c.piva ? " · " + esc(c.piva) : ""}</option>`).join("") : `<option value="">nessun cliente: aggiungilo in Fatture in Cloud</option>`; } catch (e) { toast(e.message); } };
          q.oninput = () => { clearTimeout(t); t = setTimeout(cerca, 400); }; cerca();
          no.onclick = redraw;
          ok.onclick = async () => { ok.disabled = true;
            try { const r = await fn("fic", { azione: "crea", invoice_id: id, fic_client_id: sel.value, imponibile: imp.value });
              if (subito) return confermaInvio(id, { ...row, numero: r.numero, imponibile: imp.value || row.imponibile, totale: r.totale });
              toast(`Fattura ${r.numero ?? ""} creata in Fatture in Cloud (totale ${eur(r.totale)}): controllala e poi inviala`); redraw(); }
            catch (e) { toast(e.message); ok.disabled = false; } };
          return;
        }
        confermaInvio(id, row);
      });
      // modifica ed eliminazione di una riga
      card.querySelectorAll("[data-ed]").forEach(a => a.onclick = async (e) => {
        e.preventDefault();
        const td = a.closest("[data-inv]"), id = td.dataset.inv, row = inv.find(x => x.id === id);
        if (a.dataset.ed === "del") {
          if (!confirm(`Eliminare "${row.descrizione}" di ${row.cliente}? Non si può annullare.`)) return;
          const { error } = await sb.from("invoices").delete().eq("id", id);
          if (error) return toast(error.message);
          toast("Riga eliminata"); return redraw();
        }
        td.innerHTML = `<div class="fx-ed">
          <input name="cliente" value="${esc(row.cliente)}" placeholder="Cliente">
          <textarea name="descrizione" rows="2" placeholder="Descrizione">${esc(row.descrizione)}</textarea>
          <input name="mese" type="month" value="${esc(row.mese)}">
          <input name="imponibile" type="number" step="0.01" value="${row.imponibile ?? ""}" placeholder="Imponibile €">
          <select name="stato">${["da_emettere","da_verificare","emessa"].map(s => `<option value="${s}" ${row.stato === s ? "selected" : ""}>${STATO[s]}</option>`).join("")}</select>
          <textarea name="nota" rows="2" placeholder="Nota">${esc(row.nota ?? "")}</textarea>
          <div><button class="primary">Salva</button> <button>Annulla</button></div></div>`;
        const [ok, no] = td.querySelectorAll("button");
        no.onclick = redraw;
        ok.onclick = async () => {
          const v = (n) => td.querySelector(`[name=${n}]`).value.trim();
          const { error } = await sb.from("invoices").update({ cliente: v("cliente"), descrizione: v("descrizione"), mese: v("mese"),
            imponibile: v("imponibile") ? Number(v("imponibile")) : null, stato: v("stato"), nota: v("nota") || null }).eq("id", id);
          if (error) return toast(error.message);
          toast("Fattura aggiornata"); redraw();
        };
      });
      card.querySelectorAll("[data-fx]").forEach(b => b.onclick = async () => {
        const td = b.closest("[data-inv]"), id = td.dataset.inv;
        if (b.dataset.fx === "emessa") {
          td.innerHTML = `<input placeholder="N. fattura"> <button>OK</button>`;
          td.querySelector("input").focus();
          td.querySelector("button").onclick = async () => {
            const { error } = await sb.from("invoices").update({ stato:"emessa", numero: td.querySelector("input").value.trim() || null }).eq("id", id);
            if (error) return toast(error.message);
            toast("Segnata come emessa"); redraw();
          };
          return;
        }
        const { error } = await sb.from("invoices").update({ stato:"incassata", incassata_il: romeDay(new Date().toISOString()) }).eq("id", id);
        if (error) return toast(error.message);
        toast("Segnata come incassata"); redraw();
      });
      card.querySelector("#fxForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const { error } = await sb.from("invoices").insert({ cliente:f.cliente.trim(), descrizione:f.descrizione.trim(), mese:f.mese,
          imponibile: f.imponibile ? Number(f.imponibile) : null, origine:"inserita a mano", stato:"da_emettere" });
        if (error) return toast(error.message);
        toast("Fattura aggiunta"); redraw();
      };
      jcard.querySelectorAll("[data-jb]").forEach(b => b.onclick = async () => {
        const id = b.closest("[data-job]").dataset.job;
        const { error } = await sb.from("jobs").update({ stato:b.dataset.jb, consegnato_il: romeDay(new Date().toISOString()) }).eq("id", id);
        if (error) return toast(error.message);
        toast("Lavoro consegnato"); redraw();
      });
      jcard.querySelector("#fxMore").onclick = (e) => { e.preventDefault(); mostraTutti = !mostraTutti; redraw(); };
      jcard.querySelector("#fxJobForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const { error } = await sb.from("jobs").insert({ cliente:f.cliente.trim(), lavoro:f.lavoro.trim(), richiesto_da:f.richiesto_da || null,
          scadenza:f.scadenza || null, priorita:f.priorita, stato:"Da fare", assegnato_a:"Virginia", richiesta_il: romeDay(new Date().toISOString()) });
        if (error) return toast(error.message);
        toast("Lavoro aggiunto"); redraw();
      };
    } catch (e) { toast(e.message); }
    finally { busy = false; }
  }

  const qp = new URLSearchParams(location.search).get("fic");
  if (qp) { setTimeout(() => toast(qp === "ok" ? "Fatture in Cloud collegato" : "Collegamento a Fatture in Cloud non riuscito: riprova"), 1500);
    history.replaceState(null, "", location.pathname); }
  new MutationObserver(() => draw()).observe($("view"), { childList:true });
})();
