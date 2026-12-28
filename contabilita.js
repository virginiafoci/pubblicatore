// Aura - CONTABILITÀ (30/11/2026) · solo amministratore
// Ripartizione del mese, costi, estratto conto con abbinamento alle fatture, solleciti,
// resa per cliente e previsione dei prossimi tre mesi. I dati del conto restano nel database di Aura.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .ct-tabs { display:flex; gap:6px; flex-wrap:wrap; margin:0 0 14px; }
    .ct-tabs button.on { background:var(--accent, #257de0); color:#fff; border-color:transparent; }
    .ct-card { border:1px solid var(--line); border-radius:16px; background:var(--card); padding:16px; margin-bottom:14px; }
    .ct-card h3 { margin:0 0 10px; font-size:16px; }
    .ct-kpi { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-bottom:12px; }
    .ct-kpi div { border:1px solid var(--line); border-radius:12px; padding:10px 12px; }
    .ct-kpi small { display:block; color:var(--muted); font-size:12px; } .ct-kpi b { font-size:20px; }
    .ct-kpi .hi { background:#eff8ff; border-color:#b2ddff; }
    .ct-table { width:100%; border-collapse:collapse; font-size:13px; }
    .ct-table th, .ct-table td { text-align:left; padding:6px 8px; border-top:1px solid var(--line); vertical-align:top; }
    .ct-table td.n, .ct-table th.n { text-align:right; white-space:nowrap; }
    .ct-row { display:flex; gap:8px; flex-wrap:wrap; align-items:end; margin:8px 0; }
    .ct-row label { font-size:12px; margin:0; display:grid; gap:3px; }
    .ct-tag { font-size:11px; padding:1px 7px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
    .ct-ok { color:#067647; } .ct-warn { color:#b54708; } .ct-bad { color:#b42318; }
    .ct-alert { padding:10px 12px; border-radius:12px; background:#fffaeb; border:1px solid #fedf89; font-size:13px; margin-bottom:10px; }
    .ct-muted { color:var(--muted); font-size:12px; }`;
  document.head.appendChild(css);

  const eur = (n) => Number(n || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  const labM = (m) => { const [y, mm] = m.split("-"); return `${MESI[+mm - 1]} ${y}`; };
  const ym = (d) => d.toISOString().slice(0, 7);
  const addM = (m, k) => { const [y, mm] = m.split("-").map(Number); const d = new Date(Date.UTC(y, mm - 1 + k, 1)); return ym(d); };
  const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(srl|snc|sas|spa|srls|s\.r\.l\.|di|e|c|societa|consortile|a|responsabilita|limitata)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const sameName = (a, b) => { const x = norm(a), y = norm(b); if (!x || !y) return false; if (x.includes(y) || y.includes(x)) return true; const tx = x.split(" ").filter(w => w.length > 3); return tx.some(w => y.split(" ").includes(w)); };

  let tab = "ripartizione", meseSel = addM(ym(new Date()), -1);
  const D = {}; // cache dati

  // ---------- caricamento ----------
  async function load() {
    const [docs, inv, costi, imp, par, mov] = await Promise.all([
      sb.from("documenti_fiscali").select("chiave,tipo,numero,data,cliente,importo,rimborsi,incassata_il,stato,bollo,sollecitato_il").order("data"),
      sb.from("invoices").select("*").order("mese"),
      sb.from("costi").select("*").order("dal", { ascending: false }),
      sb.from("contabilita_impostazioni").select("dati").eq("id", 1).maybeSingle(),
      sb.from("fisco_parametri").select("*"),
      sb.from("movimenti").select("*").order("data", { ascending: false }).limit(1000),
    ]);
    for (const r of [docs, inv, costi, imp, par, mov]) if (r.error) throw r.error;
    D.docs = docs.data; D.inv = inv.data; D.costi = costi.data; D.imp = imp.data?.dati ?? {}; D.par = par.data; D.mov = mov.data;
  }
  // tutte le fatture in un formato unico
  function fatture() {
    const a = D.docs.filter(d => d.tipo === "fattura").map(d => ({
      fonte: "fz", id: d.chiave, numero: d.numero, data: d.data, cliente: d.cliente, totale: +d.importo,
      netto: +d.importo - +(d.rimborsi || 0), incassata_il: d.incassata_il, aperta: d.stato === "DA_INCASSARE", sollecitato_il: d.sollecitato_il,
    }));
    const b = D.inv.filter(i => ["emessa", "incassata"].includes(i.stato)).map(i => ({
      fonte: "inv", id: i.id, numero: i.numero, data: i.emessa_il || (i.mese || "") + "-01", cliente: i.cliente, totale: +i.imponibile + (+i.imponibile > 77.47 ? 2 : 0),
      netto: +i.imponibile, incassata_il: i.incassata_il, aperta: i.stato === "emessa", sollecitato_il: i.sollecitato_il,
    }));
    return [...a, ...b];
  }
  function params(anno) {
    const p = D.par.find(x => +x.anno === +anno) ?? D.par.sort((a, b) => b.anno - a.anno)[0];
    return p?.dati ?? { coefficiente: 78, imposta: 5, limite: 85000, inps_minimale: 18808, inps_fisso: 4611.64, inps_aliquota: 24.48, inps_soglia2: 56224, inps_aliquota2: 25.48 };
  }
  function stima(inc, p) {
    const red = inc * p.coefficiente / 100;
    const inps = +p.inps_fisso + Math.max(0, Math.min(red, p.inps_soglia2) - p.inps_minimale) * p.inps_aliquota / 100 + Math.max(0, red - p.inps_soglia2) * (p.inps_aliquota2 ?? p.inps_aliquota) / 100;
    const imposta = Math.max(0, red - inps) * p.imposta / 100;
    return { inps, imposta, tot: inps + imposta };
  }
  const incassatoFino = (m) => fatture().filter(f => f.incassata_il && f.incassata_il.slice(0, 4) === m.slice(0, 4) && f.incassata_il.slice(0, 7) <= m).reduce((s, f) => s + f.netto, 0);

  // ---------- pagina ----------
  async function page() {
    const view = $("view");
    view.innerHTML = `<div class="ct-tabs">${[["ripartizione","Ripartizione del mese"],["costi","Costi"],["banca","Estratto conto"],["solleciti","Solleciti"],["clienti","Resa per cliente"],["previsione","Prossimi 3 mesi"],["impostazioni","Impostazioni"]]
      .map(([k, t]) => `<button type="button" class="sm ${k === tab ? "on" : ""}" data-ct="${k}">${t}</button>`).join("")}</div><div id="ctBody"><p class="note">Carico i conti…</p></div>`;
    view.querySelectorAll("[data-ct]").forEach(b => b.onclick = () => { tab = b.dataset.ct; page(); });
    try { await load(); } catch (e) { $("ctBody").innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    if (S.view !== "contabilita") return;
    ({ ripartizione, costi, banca, solleciti, clienti, previsione, impostazioni })[tab]();
  }
  const body = (h) => { $("ctBody").innerHTML = h; return $("ctBody"); };

  // ---------- 1. ripartizione ----------
  async function ripartizione() {
    const { data: r, error } = await sb.rpc("ripartizione_mese", { m: meseSel });
    if (error) return body(`<p class="note">${esc(error.message)}</p>`);
    const p = params(meseSel.slice(0, 4));
    const prima = meseSel.endsWith("-01") ? 0 : incassatoFino(addM(meseSel, -1));
    const ora = incassatoFino(meseSel);
    const accant = Math.max(0, stima(ora, p).tot - stima(prima, p).tot) + (+p.inps_fisso / 12);
    const opts = Array.from({ length: 14 }, (_, i) => addM(ym(new Date()), -i)).map(m => `<option value="${m}" ${m === meseSel ? "selected" : ""}>${labM(m)}</option>`).join("");
    const testo = `Ripartizione ${labM(meseSel)}\nIncassi: ${eur(r.incassi)}\nCosti: ${eur(r.costi)}\nFiorella (${D.imp.fiorella_pct ?? 15}%): ${eur(r.fiorella)}\nDisponibile: ${eur(r.disponibile)}\nTengo (${r.tieni_pct}%): ${eur(r.tieni)}\nStipendio famiglia: ${eur(r.famiglia)}`;
    const el = body(`<div class="ct-card"><div class="ct-row" style="justify-content:space-between"><h3 style="margin:0">Ripartizione di ${labM(meseSel)}</h3>
        <label>Mese <select id="ctMese">${opts}</select></label></div>
      <div class="ct-kpi">
        <div><small>Incassi del mese</small><b>${eur(r.incassi)}</b></div>
        <div><small>Costi</small><b>− ${eur(r.costi)}</b></div>
        <div><small>Fiorella ${D.imp.fiorella_pct ?? 15}%</small><b>− ${eur(r.fiorella)}</b></div>
        <div><small>Disponibile</small><b>${eur(r.disponibile)}</b></div>
        <div class="hi"><small>Tieni ${r.tieni_pct}%</small><b>${eur(r.tieni)}</b></div>
        <div class="hi"><small>Stipendio famiglia ${100 - r.tieni_pct}%</small><b>${eur(r.famiglia)}</b></div>
      </div>
      <p class="ct-muted" style="margin:0 0 6px">Di quello che tieni, metti da parte circa <b>${eur(accant)}</b> per tasse e INPS (stima sul mese, con il fisso INPS diviso per 12).</p>
      ${+r.esclusi ? `<p class="ct-muted" style="margin:0 0 6px">Fuori ripartizione (altro conto): ${eur(r.esclusi)}</p>` : ""}
      ${+r.rimborsi ? `<p class="ct-muted" style="margin:0 0 6px">Rimborsi spese incassati, già tolti dagli incassi: ${eur(r.rimborsi)}</p>` : ""}
      <button type="button" class="sm" id="ctCopy">Copia il riepilogo</button></div>
      <div class="ct-card"><h3>Incassi per cliente</h3><table class="ct-table"><tr><th>Cliente</th><th></th><th class="n">Incassato</th></tr>
        ${(r.clienti || []).map(c => `<tr><td>${esc(c.cliente)}</td><td>${c.escluso ? `<span class="ct-tag">altro conto</span>` : ""}${c.fiorella ? `<span class="ct-tag">Fiorella</span>` : ""}</td><td class="n">${eur(c.netto)}</td></tr>`).join("") || `<tr><td colspan="3" class="ct-muted">Nessun incasso registrato in questo mese.</td></tr>`}</table></div>
      <div class="ct-card"><h3>Costi del mese</h3><table class="ct-table">
        ${(r.voci_costi || []).map(c => `<tr><td>${esc(c.descrizione)}</td><td class="ct-muted">${esc(c.categoria)}</td><td class="n">${eur(c.importo)}</td></tr>`).join("") || `<tr><td class="ct-muted">Nessun costo: aggiungili nella scheda Costi.</td></tr>`}</table></div>`);
    el.querySelector("#ctMese").onchange = (e) => { meseSel = e.target.value; ripartizione(); };
    el.querySelector("#ctCopy").onclick = async () => { try { await navigator.clipboard.writeText(testo); toast("Riepilogo copiato"); } catch { toast("Non riesco a copiare"); } };
  }

  // ---------- 2. costi ----------
  function costi() {
    const RIC = { mensile: "ogni mese", annuale: "ogni anno", una_tantum: "una volta" };
    const attivi = D.costi.filter(c => !c.al || c.al >= today());
    const alMese = attivi.reduce((s, c) => s + (c.ricorrenza === "mensile" ? +c.importo : c.ricorrenza === "annuale" ? c.importo / 12 : 0), 0);
    const el = body(`<div class="ct-card"><h3>Costi fissi e spese</h3>
      <p class="ct-muted" style="margin:0 0 8px">Costi ricorrenti attivi: circa <b>${eur(alMese)}</b> al mese. Nel forfettario non riducono le tasse, ma servono per sapere quanto ti resta davvero.</p>
      <form id="ctCf" class="ct-row">
        <label>Descrizione<input name="descrizione" required placeholder="es. Canva Pro"></label>
        <label>Categoria<select name="categoria"><option>abbonamento</option><option>collaboratore</option><option>pubblicità</option><option>attrezzatura</option><option>formazione</option><option>altro</option></select></label>
        <label>Importo €<input name="importo" type="number" step="0.01" min="0" required style="width:110px"></label>
        <label>Quando<select name="ricorrenza"><option value="mensile">ogni mese</option><option value="annuale">ogni anno</option><option value="una_tantum">una volta</option></select></label>
        <label>Dal<input name="dal" type="date" value="${today()}"></label>
        <label>Fino al<input name="al" type="date"></label>
        <button class="sm primary">Aggiungi</button></form>
      <table class="ct-table"><tr><th>Costo</th><th>Categoria</th><th>Quando</th><th>Periodo</th><th class="n">Importo</th><th></th></tr>
      ${D.costi.map(c => `<tr><td>${esc(c.descrizione)}</td><td>${esc(c.categoria)}</td><td>${RIC[c.ricorrenza]}</td>
        <td class="ct-muted">${c.dal}${c.al ? " → " + c.al : ""}</td><td class="n">${eur(c.importo)}</td>
        <td class="n">${c.ricorrenza !== "una_tantum" && !c.al ? `<button type="button" class="sm" data-stop="${c.id}">Disdetto</button> ` : ""}<button type="button" class="sm" data-del="${c.id}">✕</button></td></tr>`).join("") || `<tr><td colspan="6" class="ct-muted">Nessun costo ancora.</td></tr>`}</table></div>`);
    el.querySelector("#ctCf").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      const { error } = await sb.from("costi").insert({ descrizione: f.descrizione.trim(), categoria: f.categoria, importo: +f.importo, ricorrenza: f.ricorrenza, dal: f.dal || today(), al: f.al || null });
      if (error) return toast(error.message); toast("Costo aggiunto"); page();
    };
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => { if (!confirm("Elimino questo costo?")) return; const { error } = await sb.from("costi").delete().eq("id", b.dataset.del); if (error) return toast(error.message); page(); });
    el.querySelectorAll("[data-stop]").forEach(b => b.onclick = async () => { const { error } = await sb.from("costi").update({ al: today() }).eq("id", b.dataset.stop); if (error) return toast(error.message); toast("Segnato come disdetto da oggi"); page(); });
  }

  // ---------- 3. estratto conto ----------
  let xlsxReady = null;
  const loadXlsx = () => xlsxReady ??= new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload = res; s.onerror = () => rej(new Error("Non riesco a caricare il lettore di file")); document.head.appendChild(s); });
  const num = (v) => { if (typeof v === "number") return v; let s = String(v ?? "").replace(/[€\s]/g, "").replace(/^\+/, ""); if (!s) return NaN; if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else s = s.replace(/,/g, ""); return parseFloat(s); };
  const dat = (v) => {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === "number" && v > 30000 && v < 60000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
    const s = String(v ?? "").trim(); let m;
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
    return null;
  };
  async function parseFile(file) {
    if (!/\.csv$/i.test(file.name)) await loadXlsx();
    const isCsv = /\.csv$|text\/csv/i.test(file.name + " " + file.type);
    let rows;
    if (isCsv) {
      // CSV letto a mano: le date restano gg/mm/aaaa e il separatore può essere ; o ,
      const txt = (await file.text()).replace(/^\uFEFF/, "");
      const first = txt.split(/\r?\n/).find(l => l.trim()) ?? "";
      const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ";" : (first.includes("\t") ? "\t" : ",");
      rows = txt.split(/\r?\n/).filter(l => l.trim()).map(l => { const out = []; let cur = "", q = false;
        for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === sep && !q) { out.push(cur); cur = ""; } else cur += ch; }
        out.push(cur); return out.map(x => x.trim()); });
    } else {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", raw: true });
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "" });
    }
    const hi = rows.findIndex(r => r.some(c => /^(data|date)/i.test(String(c).trim())) && r.some(c => /(importo|ammontare|amount|entrat|uscit|addebit|accredit)/i.test(String(c))));
    if (hi < 0) throw new Error("Non trovo le colonne Data e Importo nel file. Se è un PDF, scarica i movimenti in Excel o CSV.");
    const H = rows[hi].map(c => String(c).toLowerCase().trim());
    const col = (re) => H.findIndex(h => re.test(h));
    const cD = col(/^data( operazione| contabile)?$|^date$|^data|^date/), cI = col(/importo|ammontare|amount/), cE = col(/entrat|accredit|avere/), cU = col(/uscit|addebit|dare/);
    const cDesc = H.map((h, i) => /(descrizion|causale|dettagl|beneficiar|esercente|controparte|ordinante|note|description)/.test(h) ? i : -1).filter(i => i >= 0);
    const out = [];
    for (const r of rows.slice(hi + 1)) {
      const d = dat(r[cD]); if (!d) continue;
      let imp = cI >= 0 ? num(r[cI]) : (num(r[cE]) || 0) - Math.abs(num(r[cU]) || 0);
      if (!isFinite(imp) || imp === 0) continue;
      out.push({ data: d, importo: Math.round(imp * 100) / 100, descrizione: cDesc.map(i => String(r[i] ?? "").trim()).filter(Boolean).join(" · ").slice(0, 400) });
    }
    if (!out.length) throw new Error("Nel file non ci sono movimenti leggibili");
    return out;
  }
  async function hash(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40); }

  // abbina gli accrediti alle fatture aperte (stesso importo; se ce n'è più d'una, quella col nome del cliente nella causale)
  async function abbina() {
    const aperte = fatture().filter(f => f.aperta);
    const usate = new Set(D.mov.filter(m => m.doc_chiave || m.invoice_id).map(m => m.doc_chiave || m.invoice_id));
    let n = 0;
    for (const m of D.mov.filter(m => m.importo > 0 && !m.doc_chiave && !m.invoice_id && !m.ignorato).sort((a, b) => a.data.localeCompare(b.data))) {
      let c = aperte.filter(f => !usate.has(f.id) && (Math.abs(f.totale - m.importo) < 0.01 || Math.abs(f.netto - m.importo) < 0.01) && f.data <= m.data);
      if (c.length > 1) { const byName = c.filter(f => norm(m.descrizione).split(" ").some(w => w.length > 3 && norm(f.cliente).split(" ").includes(w))); if (byName.length) c = byName; }
      if (c.length !== 1) continue;
      await segnaIncasso(m, c[0]); usate.add(c[0].id); n++;
    }
    return n;
  }
  async function segnaIncasso(m, f) {
    const e1 = f.fonte === "fz"
      ? await sb.from("documenti_fiscali").update({ stato: "INCASSATA", incassata_il: m.data }).eq("chiave", f.id)
      : await sb.from("invoices").update({ stato: "incassata", incassata_il: m.data }).eq("id", f.id);
    if (e1.error) throw e1.error;
    const e2 = await sb.from("movimenti").update(f.fonte === "fz" ? { doc_chiave: f.id } : { invoice_id: f.id }).eq("id", m.id);
    if (e2.error) throw e2.error;
  }

  function banca() {
    const aperte = fatture().filter(f => f.aperta);
    const daAbb = D.mov.filter(m => m.importo > 0 && !m.doc_chiave && !m.invoice_id && !m.ignorato);
    const uscite = D.mov.filter(m => m.importo < 0 && !m.costo_id && !m.ignorato).slice(0, 60);
    const ult = D.mov[0]?.data;
    const opt = aperte.map(f => `<option value="${f.fonte}|${f.id}">${esc(f.cliente)} · n. ${esc(f.numero ?? "–")} · ${eur(f.totale)}</option>`).join("");
    const el = body(`<div class="ct-card"><h3>Carica l'estratto conto</h3>
      <p class="ct-muted" style="margin:0 0 8px">Da Hype scarica i movimenti in Excel o CSV (Movimenti → Esporta). I movimenti già caricati vengono saltati, quindi puoi ricaricare anche periodi che si sovrappongono.${ult ? ` Ultimo movimento caricato: ${ult}.` : ""}</p>
      <div class="ct-row"><label>Conto<select id="ctConto"><option value="hype">Hype</option><option value="altro">Altro conto (Mortari)</option></select></label>
        <label>File<input id="ctFile" type="file" accept=".csv,.xls,.xlsx,text/csv"></label>
        <button type="button" class="sm primary" id="ctUp">Carica e abbina</button></div></div>
      <div class="ct-card"><h3>Accrediti da abbinare (${daAbb.length})</h3>
        <table class="ct-table"><tr><th>Data</th><th>Causale</th><th class="n">Importo</th><th>Fattura</th><th></th></tr>
        ${daAbb.map(m => `<tr><td>${m.data}</td><td>${esc(m.descrizione)}</td><td class="n">${eur(m.importo)}</td>
          <td><select data-pick="${m.id}" style="max-width:280px"><option value="">Scegli la fattura…</option>${opt}</select></td>
          <td class="n"><button type="button" class="sm" data-ign="${m.id}" title="Non è un incasso di una fattura">Non è una fattura</button></td></tr>`).join("") || `<tr><td colspan="5" class="ct-muted">Tutto abbinato.</td></tr>`}</table></div>
      <div class="ct-card"><h3>Uscite recenti non registrate</h3><p class="ct-muted" style="margin:0 0 6px">Trasforma in costo quelle di lavoro, ignora le altre.</p>
        <table class="ct-table"><tr><th>Data</th><th>Causale</th><th class="n">Importo</th><th></th></tr>
        ${uscite.map(m => `<tr><td>${m.data}</td><td>${esc(m.descrizione)}</td><td class="n">${eur(m.importo)}</td>
          <td class="n"><button type="button" class="sm" data-cost="${m.id}">È un costo di lavoro</button> <button type="button" class="sm" data-ign="${m.id}">Ignora</button></td></tr>`).join("") || `<tr><td colspan="4" class="ct-muted">Nessuna uscita da guardare.</td></tr>`}</table></div>`);
    el.querySelector("#ctUp").onclick = async (e) => {
      const f = $("ctFile").files[0]; if (!f) return toast("Scegli il file");
      const b = e.currentTarget; b.disabled = true;
      try {
        const rows = await parseFile(f), conto = $("ctConto").value, seen = {};
        const recs = [];
        for (const r of rows) { const k = `${conto}|${r.data}|${r.importo}|${norm(r.descrizione)}`; seen[k] = (seen[k] || 0) + 1; recs.push({ ...r, conto, impronta: await hash(k + "|" + seen[k]) }); }
        const { data, error } = await sb.from("movimenti").upsert(recs, { onConflict: "impronta", ignoreDuplicates: true }).select("id");
        if (error) throw error;
        await load(); const n = await abbina(); await load();
        toast(`${data?.length ?? 0} movimenti nuovi su ${rows.length}, ${n} fatture segnate come incassate`);
        banca();
      } catch (err) { toast(err.message); b.disabled = false; }
    };
    el.querySelectorAll("[data-pick]").forEach(s => s.onchange = async () => {
      if (!s.value) return; const [fonte, id] = s.value.split("|");
      const f = aperte.find(x => x.fonte === fonte && String(x.id) === id), m = D.mov.find(x => x.id === s.dataset.pick);
      try { await segnaIncasso(m, f); toast(`Fattura di ${f.cliente} segnata come incassata il ${m.data}`); await load(); banca(); } catch (e) { toast(e.message); }
    });
    el.querySelectorAll("[data-ign]").forEach(b => b.onclick = async () => { const { error } = await sb.from("movimenti").update({ ignorato: true }).eq("id", b.dataset.ign); if (error) return toast(error.message); await load(); banca(); });
    el.querySelectorAll("[data-cost]").forEach(b => b.onclick = async () => {
      const m = D.mov.find(x => x.id === b.dataset.cost);
      const descr = prompt("Come lo chiamo? (es. Canva Pro, Nico novembre)", (m.descrizione || "").slice(0, 60)); if (!descr) return;
      const { data, error } = await sb.from("costi").insert({ descrizione: descr.trim(), categoria: "altro", importo: Math.abs(m.importo), ricorrenza: "una_tantum", dal: m.data }).select("id").single();
      if (error) return toast(error.message);
      await sb.from("movimenti").update({ costo_id: data.id }).eq("id", m.id);
      toast("Aggiunto ai costi"); await load(); banca();
    });
  }

  // ---------- 4. solleciti ----------
  function solleciti() {
    const gg = +(D.imp.sollecito_giorni ?? 30), lim = new Date(Date.now() - gg * 864e5).toISOString().slice(0, 10);
    const list = fatture().filter(f => f.aperta && f.data <= lim).sort((a, b) => a.data.localeCompare(b.data));
    const tot = list.reduce((s, f) => s + f.totale, 0);
    const mail = (f) => {
      const ogg = `Fattura n. ${f.numero ?? ""} del ${f.data.split("-").reverse().join("/")}`;
      const txt = `Buongiorno,\n\nle scrivo per la fattura n. ${f.numero ?? ""} del ${f.data.split("-").reverse().join("/")}, di ${eur(f.totale)}. Dai miei conti non risulta ancora il pagamento.\n\nSe l'ha già saldata mi basta una conferma, così aggiorno le mie registrazioni. Altrimenti le chiedo gentilmente di provvedere quando le è possibile.\n\nGrazie e buona giornata,\nVirginia Foci\nSocialmediare`;
      return `mailto:?subject=${encodeURIComponent(ogg)}&body=${encodeURIComponent(txt)}`;
    };
    const el = body(`<div class="ct-card"><h3>Fatture non pagate da più di ${gg} giorni</h3>
      <p class="ct-muted" style="margin:0 0 8px">${list.length} fatture per ${eur(tot)}. "Scrivi mail" apre una bozza nella tua posta: controlli e invii tu.</p>
      <table class="ct-table"><tr><th>Cliente</th><th>N.</th><th>Data</th><th class="n">Giorni</th><th class="n">Totale</th><th>Sollecito</th><th></th></tr>
      ${list.map(f => { const g = Math.floor((Date.now() - new Date(f.data)) / 864e5); return `<tr><td>${esc(f.cliente)}</td><td>${esc(f.numero ?? "–")}</td><td>${f.data}</td>
        <td class="n ${g > 90 ? "ct-bad" : g > 60 ? "ct-warn" : ""}">${g}</td><td class="n">${eur(f.totale)}</td><td class="ct-muted">${f.sollecitato_il ? "inviato il " + f.sollecitato_il : "–"}</td>
        <td class="n"><a class="sm" href="${mail(f)}">Scrivi mail</a> <button type="button" class="sm" data-sol="${f.fonte}|${f.id}">Sollecitato oggi</button> <button type="button" class="sm" data-pag="${f.fonte}|${f.id}">Pagata</button></td></tr>`; }).join("") || `<tr><td colspan="7" class="ct-muted">Nessuna fattura in ritardo.</td></tr>`}</table></div>`);
    const upd = (fonte, id, v) => fonte === "fz" ? sb.from("documenti_fiscali").update(v).eq("chiave", id) : sb.from("invoices").update(v).eq("id", id);
    el.querySelectorAll("[data-sol]").forEach(b => b.onclick = async () => { const [f, id] = b.dataset.sol.split("|"); const { error } = await upd(f, id, { sollecitato_il: today() }); if (error) return toast(error.message); await load(); solleciti(); });
    el.querySelectorAll("[data-pag]").forEach(b => b.onclick = async () => {
      const [f, id] = b.dataset.pag.split("|"); const d = prompt("Data dell'incasso (AAAA-MM-GG)", today()); if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      const { error } = await upd(f, id, f === "fz" ? { stato: "INCASSATA", incassata_il: d } : { stato: "incassata", incassata_il: d }); if (error) return toast(error.message); toast("Segnata come incassata"); await load(); solleciti();
    });
  }

  // ---------- 5. resa per cliente ----------
  async function clienti() {
    const da = new Date(Date.now() - 365 * 864e5).toISOString();
    const { data: posts, error } = await sb.from("posts").select("client_id").eq("status", "pubblicato").gte("published_at", da).limit(10000);
    if (error) return body(`<p class="note">${esc(error.message)}</p>`);
    const nPost = {}; posts.forEach(p => nPost[p.client_id] = (nPost[p.client_id] || 0) + 1);
    const inc = {}; fatture().filter(f => f.incassata_il && f.incassata_il >= da.slice(0, 10)).forEach(f => inc[f.cliente] = (inc[f.cliente] || 0) + f.netto);
    const righe = Object.entries(inc).map(([cli, tot]) => { const c = S.clients.find(x => sameName(x.name, cli)); const n = c ? (nPost[c.id] || 0) : null; return { cli, tot, n, per: n ? tot / n : null }; }).sort((a, b) => b.tot - a.tot);
    const tot = righe.reduce((s, r) => s + r.tot, 0);
    body(`<div class="ct-card"><h3>Resa per cliente, ultimi 12 mesi</h3>
      <p class="ct-muted" style="margin:0 0 8px">Incassato confrontato con i post usciti da Aura. Un valore basso per post indica un cliente che paga poco per il lavoro che chiede. I clienti seguiti con Postpickr o per formazione non hanno post in Aura.</p>
      <table class="ct-table"><tr><th>Cliente</th><th class="n">Incassato</th><th class="n">% sul totale</th><th class="n">Post pubblicati</th><th class="n">€ per post</th></tr>
      ${righe.map(r => `<tr><td>${esc(r.cli)}</td><td class="n">${eur(r.tot)}</td><td class="n">${tot ? Math.round(r.tot / tot * 100) : 0}%</td><td class="n">${r.n ?? "–"}</td><td class="n">${r.per ? eur(r.per) : "–"}</td></tr>`).join("")}</table></div>`);
  }

  // ---------- 6. previsione ----------
  function previsione() {
    const m0 = ym(new Date()), mesi = [m0, addM(m0, 1), addM(m0, 2)], anno = m0.slice(0, 4), p = params(anno);
    const aperte = fatture().filter(f => f.aperta);
    const daEmettere = D.inv.filter(i => ["da_emettere", "da_verificare"].includes(i.stato));
    const costoMese = (m) => D.costi.reduce((s, c) => { const dal = c.dal.slice(0, 7), al = c.al?.slice(0, 7); if (dal > m || (al && al < m)) return s; return s + (c.ricorrenza === "mensile" ? +c.importo : c.ricorrenza === "annuale" ? (c.dal.slice(5, 7) === m.slice(5) ? +c.importo : 0) : (dal === m ? +c.importo : 0)); }, 0);
    // scadenze fiscali stimate (forfettario, INPS commercianti)
    const incAnno = incassatoFino(m0), mesiPassati = +m0.slice(5), proiez = incAnno / Math.max(1, mesiPassati) * 12;
    const st = stima(proiez, p), stPrec = stima(fatture().filter(f => f.incassata_il?.slice(0, 4) === String(+anno - 1)).reduce((s, f) => s + f.netto, 0), params(+anno - 1));
    const fisc = { "02": [["INPS rata fissa", p.inps_fisso / 4]], "05": [["INPS rata fissa", p.inps_fisso / 4]], "08": [["INPS rata fissa", p.inps_fisso / 4]], "11": [["INPS rata fissa", p.inps_fisso / 4], ["Secondo acconto imposta e INPS (stima)", (st.imposta + (st.inps - p.inps_fisso)) * 0.6]], "06": [["Saldo e primo acconto imposta e INPS (stima)", (stPrec.imposta + (stPrec.inps - p.inps_fisso)) + (st.imposta + (st.inps - p.inps_fisso)) * 0.4]] };
    const righe = mesi.map(m => {
      const ent = daEmettere.filter(i => i.mese === m).reduce((s, i) => s + +i.imponibile, 0);
      const fx = (fisc[m.slice(5)] ?? []);
      const usc = costoMese(m) + fx.reduce((s, [, v]) => s + v, 0);
      return { m, ent, usc, fx, costi: costoMese(m) };
    });
    const daIncassare = aperte.reduce((s, f) => s + f.totale, 0);
    const lim = +p.limite;
    body(`${proiez > lim * 0.85 ? `<div class="ct-alert">Con il ritmo attuale chiuderesti il ${anno} a circa ${eur(proiez)}: sei vicina al limite di ${eur(lim)} del forfettario. Conviene parlarne con il commercialista.</div>` : ""}
      <div class="ct-card"><h3>Prossimi tre mesi</h3>
      <div class="ct-kpi"><div><small>Incassato nel ${anno}</small><b>${eur(incAnno)}</b></div><div><small>Proiezione a fine anno</small><b>${eur(proiez)}</b></div><div><small>Limite forfettario</small><b>${eur(lim)}</b></div><div><small>Fatture emesse da incassare</small><b>${eur(daIncassare)}</b></div></div>
      <table class="ct-table"><tr><th>Mese</th><th class="n">Fatture da emettere</th><th class="n">Costi</th><th>Scadenze fiscali stimate</th><th class="n">Uscite totali</th></tr>
      ${righe.map(r => `<tr><td>${labM(r.m)}</td><td class="n">${eur(r.ent)}</td><td class="n">${eur(r.costi)}</td><td>${r.fx.map(([t, v]) => `${esc(t)}: ${eur(v)}`).join("<br>") || "–"}</td><td class="n">${eur(r.usc)}</td></tr>`).join("")}</table>
      <p class="ct-muted" style="margin:8px 0 0">Le fatture da emettere vengono dall'elenco in Home. Le scadenze fiscali sono stime: gli importi esatti li conferma il commercialista.</p></div>`);
  }

  // ---------- 7. impostazioni ----------
  function impostazioni() {
    const s = D.imp;
    const el = body(`<div class="ct-card"><h3>Regole della ripartizione</h3><form id="ctImp" style="display:grid;gap:10px;max-width:560px">
      <label>Quota che tieni (%)<input name="tieni_pct" type="number" min="0" max="100" step="1" value="${s.tieni_pct ?? 45}"></label>
      <label>Quota di Fiorella (%)<input name="fiorella_pct" type="number" min="0" max="100" step="0.5" value="${s.fiorella_pct ?? 15}"></label>
      <label>Clienti di Fiorella <span class="ct-muted">(parole del nome, separate da virgola)</span><input name="fiorella_clienti" value="${esc((s.fiorella_clienti ?? []).join(", "))}"></label>
      <label>Clienti fuori ripartizione, pagati su altro conto <span class="ct-muted">(separati da virgola)</span><input name="esclusi" value="${esc((s.esclusi ?? []).join(", "))}"></label>
      <label>Sollecito dopo (giorni)<input name="sollecito_giorni" type="number" min="1" value="${s.sollecito_giorni ?? 30}"></label>
      <button class="sm primary" style="justify-self:start">Salva</button></form></div>`);
    el.querySelector("#ctImp").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const list = (v) => v.split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
      const dati = { tieni_pct: +f.tieni_pct, fiorella_pct: +f.fiorella_pct, fiorella_clienti: list(f.fiorella_clienti), esclusi: list(f.esclusi), sollecito_giorni: +f.sollecito_giorni };
      const { error } = await sb.from("contabilita_impostazioni").upsert({ id: 1, dati }); if (error) return toast(error.message); toast("Impostazioni salvate"); page();
    };
  }

  window.__ctLettore = parseFile; // per controllare un file senza salvarlo

  // ---------- aggancio al pannello ----------
  const nav = document.getElementById("nav");
  const btn = document.createElement("button"); btn.dataset.v = "contabilita"; btn.textContent = "Contabilità"; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "contabilita"; render(); };
  const orig = render;
  render = function () {
    btn.style.display = isAgency() ? "" : "none";
    if (S.view === "contabilita" && isAgency()) {
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "contabilita"));
      page(); return;
    }
    orig();
  };
  if (S.me && !document.getElementById("app").hidden) btn.style.display = isAgency() ? "" : "none";
})();
