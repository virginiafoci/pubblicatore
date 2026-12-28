// Area del commercialista: vede solo la parte fiscale (dashboard, fatture emesse e incassate, scarico CSV).
// Niente social, clienti dei post o lavori del team: il database glieli nega comunque (RLS).
(() => {
  const isComm = () => S.me?.role === "commercialista";
  const eur = (n) => n == null || n === "" ? "" : Number(n).toLocaleString("it-IT", { style:"currency", currency:"EUR", useGrouping:"always" });
  const fmt = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("it-IT") : "";
  const STATO = { INCASSATA:"incassata", DA_INCASSARE:"da incassare", STORNATA:"stornata", RIMBORSATA:"rimborsata", NOTA_CREDITO:"nota di credito" };
  let filtro = null;

  async function vista() {
    const view = $("view"), oggi = romeDay(new Date().toISOString()), y = oggi.slice(0, 4);
    filtro ??= { da:`${y}-01-01`, a:oggi, tipo:"tutti" };
    const [r1, r2] = await Promise.all([
      sb.from("documenti_fiscali").select("*").gte("data", filtro.da).lte("data", filtro.a).order("data"),
      sb.from("invoices").select("id,mese,cliente,descrizione,imponibile,stato,numero,incassata_il,emessa_il").in("stato", ["emessa", "incassata"]).or("mese.gte.2027-01,fic_doc_id.not.is.null"),
    ]);
    if (r1.error) return toast(r1.error.message);
    let docs = r1.data.concat((r2.data ?? []).map(f => ({ ...f, data: f.emessa_il || `${f.mese}-01` })).filter(f => f.data >= filtro.da && f.data <= filtro.a).map(f => ({
      tipo:"fattura", numero:f.numero, data:f.data, cliente:f.cliente, importo:f.imponibile, rimborsi:0, incassata_il:f.incassata_il,
      stato: f.stato === "incassata" ? "INCASSATA" : "DA_INCASSARE" })));
    if (filtro.tipo !== "tutti") docs = docs.filter(d => filtro.tipo === "nc" ? d.tipo === "nota_credito" : filtro.tipo === "incassate" ? d.stato === "INCASSATA" : d.stato === "DA_INCASSARE");
    const tot = docs.filter(d => d.tipo === "fattura" && d.stato !== "STORNATA").reduce((s, d) => s + Number(d.importo || 0) - Number(d.rimborsi || 0), 0);

    view.innerHTML = `<div class="card"><h3 style="margin:0">Area commercialista</h3>
        <p class="note" style="margin:4px 0 0">Foci Virginia, P.IVA 02979120355, regime forfettario. Accesso in sola lettura.</p></div>
      <div id="fsAnchor"></div>
      <div class="card" style="margin-top:16px"><h3>Fatture e note di credito</h3>
        <div class="row" style="flex-wrap:wrap;gap:8px;align-items:end">
          <label class="note">Dal<br><input type="date" id="cmDa" value="${filtro.da}"></label>
          <label class="note">Al<br><input type="date" id="cmA" value="${filtro.a}"></label>
          <label class="note">Mostra<br><select id="cmTipo">${[["tutti","tutto"],["incassate","fatture incassate"],["da","da incassare"],["nc","note di credito"]].map(([v, l]) => `<option value="${v}" ${filtro.tipo === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
          <button id="cmVai">Aggiorna</button> <button id="cmCsv" class="primary">Scarica CSV</button>
        </div>
        <p class="note">${docs.length} documenti · compensi fatturati (esclusi rimborsi spese e fatture stornate): <b>${eur(tot)}</b></p>
        <div class="hm-tw"><table><tr><th>Data</th><th>Numero</th><th>Cliente</th><th class="num">Importo</th><th class="num">Rimborsi</th><th>Incassata il</th><th>Stato</th></tr>
        ${docs.map(d => `<tr><td>${fmt(d.data)}</td><td>${esc(d.numero ?? "")}</td><td>${esc(d.cliente ?? "")}</td><td class="num">${eur(d.importo)}</td><td class="num">${Number(d.rimborsi) ? eur(d.rimborsi) : ""}</td><td>${fmt(d.incassata_il)}</td><td>${STATO[d.stato] ?? esc(d.stato ?? "")}</td></tr>`).join("") || `<tr><td colspan="7" class="note">Nessun documento nel periodo.</td></tr>`}
        </table></div></div>`;
    const leggi = () => { filtro = { da:$("cmDa").value, a:$("cmA").value, tipo:$("cmTipo").value }; vista(); };
    $("cmVai").onclick = leggi;
    $("cmCsv").onclick = () => {
      const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`, n = (v) => v == null || v === "" ? "" : String(Number(v).toFixed(2)).replace(".", ",");
      const rows = [["Tipo","Data","Numero","Cliente","Importo","Rimborsi spese","Incassata il","Stato"]]
        .concat(docs.map(d => [d.tipo === "nota_credito" ? "Nota di credito" : "Fattura", d.data, d.numero, d.cliente, n(d.importo), n(d.rimborsi), d.incassata_il ?? "", STATO[d.stato] ?? d.stato]));
      const csv = "﻿" + rows.map(r => r.map((v, i) => [4, 5].includes(i) ? v : q(v)).join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type:"text/csv;charset=utf-8" }));
      a.download = `fatture_${filtro.da}_${filtro.a}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }

  const orig = window.render;
  window.render = function () {
    if (!isComm()) return orig.apply(this, arguments);
    S.view = "fisco";
    document.querySelectorAll("#nav, #btnNew, #btnImport, main > aside").forEach(e => { e.style.display = "none"; });
    const main = document.querySelector("main"); if (main) main.style.gridTemplateColumns = "1fr";
    vista();
  };
})();
