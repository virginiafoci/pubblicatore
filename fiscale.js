// Home: dashboard fiscale sul modello di Fiscozen (solo admin).
// Fonti: documenti_fiscali (storico Fiscozen) + fatture di Aura dal 2027 (tabella invoices).
// Sono stime: calcoli e F24 definitivi li conferma il commercialista.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #fsCard { --fs-s1:#257de0; --fs-s2:#f47230; --fs-ok:#067647; --fs-warn:#b54708; --fs-bad:#b42318; }
    :root[data-theme="dark"] #fsCard { --fs-s1:#338ced; --fs-s2:#e76624; }
    #fsCard .fs-head { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; }
    #fsCard .fs-tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:10px; margin:12px 0; }
    #fsCard .fs-tile { border:1px solid var(--line); border-radius:12px; padding:12px; }
    #fsCard .fs-tile b { display:block; font-size:22px; line-height:1.2; }
    #fsCard .fs-tile span { font-size:13px; color:var(--muted); }
    #fsCard .fs-bar { height:12px; border-radius:99px; background:var(--line); overflow:hidden; margin:6px 0 4px; }
    #fsCard .fs-bar i { display:block; height:100%; border-radius:99px; background:var(--fs-s1); }
    #fsCard .fs-bar.warn i { background:var(--fs-warn); } #fsCard .fs-bar.bad i { background:var(--fs-bad); }
    #fsCard .fs-sub { font-size:13px; color:var(--muted); }
    #fsCard .fs-grid { display:grid; grid-template-columns:minmax(0,3fr) minmax(0,2fr); gap:16px; margin-top:8px; }
    @media (max-width:860px) { #fsCard .fs-grid { grid-template-columns:1fr; } }
    #fsCard svg text { fill:var(--muted); font-size:11px; }
    #fsCard .fs-leg { display:flex; gap:14px; font-size:12px; color:var(--muted); margin-bottom:4px; }
    #fsCard .fs-leg i { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:5px; vertical-align:-1px; }
    #fsCard .fs-tip { position:fixed; pointer-events:none; background:var(--card,#fff); border:1px solid var(--line); border-radius:8px; padding:6px 9px; font-size:12px; box-shadow:0 4px 14px rgba(0,0,0,.12); z-index:9999; display:none; }
    #fsCard .fs-cal td { padding:5px 6px; vertical-align:top; font-size:13px; }
    #fsCard .fs-cal .fs-when { white-space:nowrap; font-weight:600; }
    #fsCard .fs-soon { color:var(--fs-warn); } #fsCard .fs-late { color:var(--fs-bad); }
    #fsCard details form { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; margin-top:10px; }
    #fsCard details label { font-size:12px; color:var(--muted); display:grid; gap:3px; }
  `;
  document.head.appendChild(st);

  const eur = (n, d = 0) => n == null || isNaN(n) ? "–" : Number(n).toLocaleString("it-IT", { style:"currency", currency:"EUR", maximumFractionDigits:d, minimumFractionDigits:d, useGrouping:"always" });
  const MESI = ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"2-digit", month:"2-digit", year:"numeric" });
  const DEF = { coefficiente:78, imposta:5, limite:85000, inps_minimale:18808, inps_fisso:4611.64, inps_aliquota:24.48, inps_soglia2:56224, inps_aliquota2:25.48, riduzione_35:false, gestione:"INPS commercianti" };
  let busy = false, anno = null;

  // compenso = importo meno i rimborsi spese (come Fiscozen)
  const comp = (d) => Number(d.importo || 0) - Number(d.rimborsi || 0);

  function stima(incassato, p) {
    const reddito = incassato * (p.coefficiente / 100);
    let inps = 0;
    if (p.gestione === "INPS commercianti") {
      inps = Number(p.inps_fisso) + Math.max(0, Math.min(reddito, p.inps_soglia2) - p.inps_minimale) * p.inps_aliquota / 100
        + Math.max(0, reddito - p.inps_soglia2) * p.inps_aliquota2 / 100;
      if (p.riduzione_35) inps *= 0.65;
    }
    const imponibile = Math.max(0, reddito - inps);
    return { reddito, inps, imposta: imponibile * p.imposta / 100 };
  }

  // scadenze fiscali dei prossimi 12 mesi (date di legge ordinarie; il commercialista conferma gli importi)
  function scadenze(docs, p) {
    const oggi = romeDay(new Date().toISOString()), out = [];
    const bolli = (y, q) => docs.filter(d => d.tipo === "fattura" && d.bollo && d.data && Number(d.data.slice(0, 4)) === y && Math.floor((Number(d.data.slice(5, 7)) - 1) / 3) === q).length;
    const y0 = Number(oggi.slice(0, 4));
    for (const y of [y0 - 1, y0, y0 + 1]) {
      const fissa = p.gestione === "INPS commercianti" ? Number(p.inps_fisso) / 4 * (p.riduzione_35 ? 0.65 : 1) : null;
      [["02-16", `INPS: 4ª rata contributi fissi ${y - 1}`], ["05-16", "INPS: 1ª rata contributi fissi"], ["08-20", "INPS: 2ª rata contributi fissi"], ["11-16", "INPS: 3ª rata contributi fissi"]]
        .forEach(([md, cosa]) => out.push({ data:`${y}-${md}`, cosa, importo: fissa }));
      out.push({ data:`${y}-06-30`, cosa:`Saldo ${y - 1} e 1° acconto ${y}: imposta sostitutiva e contributi INPS sull'eccedenza`, importo:null });
      out.push({ data:`${y}-11-30`, cosa:`2° acconto ${y}: imposta sostitutiva e contributi INPS sull'eccedenza`, importo:null });
      [[0, `${y}-05-31`], [1, `${y}-09-30`], [2, `${y}-11-30`], [3, `${y + 1}-02-28`]].forEach(([q, d]) => {
        const n = bolli(y, q);
        out.push({ data:d, cosa:`Imposta di bollo fatture elettroniche, ${q + 1}° trimestre ${y}${n ? ` (${n} ${n === 1 ? "fattura" : "fatture"})` : ""}`, importo: n ? n * 2 : null, bollo:true, n });
      });
    }
    const fine = new Date(new Date(oggi).getTime() + 365 * 86400000).toISOString().slice(0, 10);
    const da = new Date(new Date(oggi).getTime() - 30 * 86400000).toISOString().slice(0, 10);
    return out.filter(s => s.data >= da && s.data <= fine && !(s.bollo && !s.n && s.data < oggi)).sort((a, b) => a.data.localeCompare(b.data));
  }

  function grafico(docs, y) {
    const serie = (yy) => { const m = Array(12).fill(0); docs.forEach(d => { if (d.tipo === "fattura" && d.stato === "INCASSATA" && d.incassata_il?.startsWith(String(yy))) m[Number(d.incassata_il.slice(5, 7)) - 1] += comp(d); }); return m; };
    const a = serie(y), b = serie(y - 1), max = Math.max(1, ...a, ...b);
    const W = 640, H = 220, L = 46, B = 24, T = 8, bw = (W - L - 10) / 12, h = (v) => (H - B - T) * v / max;
    const step = max > 20000 ? 5000 : max > 8000 ? 2000 : 1000;
    let g = "";
    for (let v = 0; v <= max; v += step) { const yy = H - B - h(v); g += `<line x1="${L}" x2="${W - 6}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${yy + 4}" text-anchor="end">${v >= 1000 ? (v / 1000) + "k" : v}</text>`; }
    for (let i = 0; i < 12; i++) {
      const x = L + i * bw + 4, w = (bw - 10) / 2;
      const r = (v, xx, c) => v > 0 ? `<path d="M${xx},${H - B} V${H - B - h(v) + 3} q0,-3 3,-3 h${w - 6} q3,0 3,3 V${H - B} Z" fill="${c}"/>` : "";
      g += r(b[i], x, "var(--fs-s2)") + r(a[i], x + w + 2, "var(--fs-s1)");
      g += `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - B - T}" fill="transparent" data-m="${i}"/>`;
      g += `<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${MESI[i]}</text>`;
    }
    return { html:`<div class="fs-leg"><span><i style="background:var(--fs-s1)"></i>${y}</span><span><i style="background:var(--fs-s2)"></i>${y - 1}</span></div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Incassi mese per mese, ${y} e ${y - 1}">${g}</svg>`, a, b };
  }

  // ultima lettura delle fatture: in rosso se manca da più di due giorni
  function aggiornato(righe) {
    const NOMI = { fiscozen:"Fiscozen", fic:"Fatture in Cloud" };
    const pezzi = righe.filter(r => NOMI[r.nome]).map(r => {
      const t = r.ultimo_ok ? new Date(r.ultimo_ok) : null, vecchio = !t || Date.now() - t > 2 * 86400000;
      const quando = t ? t.toLocaleString("it-IT", { timeZone:"Europe/Rome", day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" }) : "mai";
      return `<span class="${vecchio ? "fs-late" : ""}">${NOMI[r.nome]}: ${quando}</span>`;
    });
    if (!pezzi.length) return "";
    const cloud = isAgency() && righe.some(r => r.nome === "fic");
    return `<p class="fs-sub" style="margin:4px 0 0">Fatture e incassi aggiornati, ${pezzi.join(" · ")}${cloud ? ` <button type="button" class="sm" id="fsSync">Aggiorna adesso</button>` : ""}</p>`;
  }

  async function draw() {
    const qui = () => (S.view === "home" && isAgency()) || (S.view === "fisco" && S.me?.role === "commercialista");
    if (!qui() || busy) return;
    const view = $("view");
    const anchor = () => view.querySelector("#dlCard") || view.querySelector("#fsAnchor");
    if (!anchor() || view.querySelector("#fsCard")) return;
    busy = true;
    try {
      const [r1, r2, r3, r4] = await Promise.all([
        sb.from("documenti_fiscali").select("chiave,tipo,numero,data,cliente,importo,rimborsi,incassata_il,stato,bollo").order("data"),
        sb.from("fisco_parametri").select("*"),
        sb.from("invoices").select("id,mese,cliente,descrizione,imponibile,stato,numero,incassata_il,emessa_il").in("stato", ["emessa", "incassata"]).or("mese.gte.2027-01,fic_doc_id.not.is.null"),
        sb.from("sincronizzazioni").select("*"),
      ]);
      if (r1.error) throw r1.error;
      if (!qui() || !anchor() || view.querySelector("#fsCard")) return;
      // fatture emesse con Aura dal 2027
      const docs = (r1.data ?? []).concat((r3.data ?? []).map(f => ({ chiave:"aura-" + f.id, tipo:"fattura", numero:f.numero, data:f.emessa_il || `${f.mese}-01`, cliente:f.cliente,
        importo:f.imponibile, rimborsi:0, incassata_il:f.incassata_il, stato: f.stato === "incassata" ? "INCASSATA" : "DA_INCASSARE", bollo: Number(f.imponibile) > 77.47 })));
      const params = Object.fromEntries((r2.data ?? []).map(r => [r.anno, { ...DEF, ...r.dati }]));
      const oggi = romeDay(new Date().toISOString()), y0 = Number(oggi.slice(0, 4));
      const anni = [...new Set(docs.map(d => Number((d.data || "").slice(0, 4))).filter(Boolean).concat([y0]))].sort((a, b) => b - a);
      anno ??= y0;
      const p = params[anno] ?? params[Math.max(...Object.keys(params).map(Number).filter(a => a <= anno), 0)] ?? DEF;

      const fatt = docs.filter(d => d.tipo === "fattura");
      const incassato = fatt.filter(d => d.stato === "INCASSATA" && d.incassata_il?.startsWith(String(anno))).reduce((s, d) => s + comp(d), 0);
      const fatturato = fatt.filter(d => d.data?.startsWith(String(anno)) && d.stato !== "STORNATA").reduce((s, d) => s + comp(d), 0);
      const daIncassare = fatt.filter(d => d.stato === "DA_INCASSARE");
      const sumDa = daIncassare.reduce((s, d) => s + comp(d), 0);
      const resta = p.limite - incassato, perc = Math.min(100, incassato / p.limite * 100);
      const cls = perc >= 100 ? "bad" : perc >= 85 ? "warn" : "";
      const es = stima(incassato, p);
      const g = grafico(docs, anno);
      const cal = scadenze(docs, params[y0] ?? p);

      const card = document.createElement("div");
      card.className = "card"; card.id = "fsCard"; card.style.marginTop = "16px";
      card.innerHTML = `<div class="fs-head"><h3 style="margin:0">Fisco ${anno}</h3>
          <select id="fsAnno" style="width:auto">${anni.map(a => `<option ${a === anno ? "selected" : ""}>${a}</option>`).join("")}</select></div>
        <p class="fs-sub" style="margin:4px 0 0">Regime forfettario, ${esc(p.gestione)}, coefficiente ${p.coefficiente}%, imposta ${p.imposta}%. Sono stime: importi e F24 definitivi li conferma il commercialista.</p>
        ${aggiornato(r4?.data ?? [])}
        <div class="fs-tiles">
          <div class="fs-tile" style="grid-column:span 2"><span>Incassato nel ${anno}</span><b>${eur(incassato)} <span>/ ${eur(p.limite)}</span></b>
            <div class="fs-bar ${cls}"><i style="width:${perc.toFixed(1)}%"></i></div>
            <span class="${cls ? "fs-" + (cls === "bad" ? "late" : "soon") : ""}">${resta >= 0 ? `Puoi incassare ancora ${eur(resta)} nel ${anno} per restare nel forfettario.` : `Hai superato il limite di ${eur(-resta)}: parlane con il commercialista.`}</span>
            ${anno === y0 && sumDa > 0 ? `<div class="fs-sub" style="margin-top:4px">${sumDa > resta ? `Attenzione: hai ${eur(sumDa)} da incassare, più di quanto puoi incassare quest'anno.` : `Hai ${eur(sumDa)} da incassare.`}</div>` : ""}</div>
          <div class="fs-tile"><span>Fatturato ${anno}</span><b>${eur(fatturato)}</b></div>
          <div class="fs-tile"><span>Da incassare</span><b>${eur(sumDa)}</b><span>${daIncassare.length} fatture</span></div>
          <div class="fs-tile"><span>Imposta sostitutiva stimata</span><b>${eur(es.imposta)}</b><span>reddito ${eur(es.reddito)}</span></div>
          <div class="fs-tile"><span>Contributi INPS stimati</span><b>${p.gestione === "INPS commercianti" ? eur(es.inps) : "–"}</b><span>${p.riduzione_35 ? "con riduzione 35%" : esc(p.gestione)}</span></div>
          <div class="fs-tile"><span>Da mettere da parte</span><b>${eur(es.imposta + es.inps)}</b><span>${incassato ? Math.round((es.imposta + es.inps) / incassato * 100) + "% dell'incassato" : ""}</span></div>
        </div>
        <div class="fs-grid">
          <div><h4 style="margin:0 0 6px">Incassi mese per mese</h4>${g.html}
            <details style="margin-top:6px"><summary class="fs-sub" style="cursor:pointer">Tabella</summary>
              <table><tr><th>Mese</th><th class="num">${anno}</th><th class="num">${anno - 1}</th></tr>${MESI.map((m, i) => `<tr><td>${m}</td><td class="num">${eur(g.a[i])}</td><td class="num">${eur(g.b[i])}</td></tr>`).join("")}</table></details></div>
          <div><h4 style="margin:0 0 6px">Calendario fiscale</h4>
            <table class="fs-cal">${cal.map(s => `<tr><td class="fs-when ${s.data < oggi ? "fs-late" : (new Date(s.data) - new Date(oggi)) / 86400000 <= 15 ? "fs-soon" : ""}">${fmt(s.data)}</td><td>${esc(s.cosa)}</td><td class="num" style="white-space:nowrap">${s.importo ? eur(s.importo, 2) : ""}</td></tr>`).join("")}</table>
            <p class="fs-sub">Il bollo è dovuto sulle fatture sopra 77,47 €. Se il bollo del 1° trimestre è sotto 5.000 € si può versare entro il 30/09.</p></div>
        </div>
        ${isAgency() ? `<details style="margin-top:10px"><summary class="fs-sub" style="cursor:pointer">Parametri ${anno}</summary>
          <form id="fsPar">
            <label>Coefficiente di redditività %<input name="coefficiente" type="number" step="0.01" value="${p.coefficiente}"></label>
            <label>Imposta sostitutiva %<input name="imposta" type="number" step="0.01" value="${p.imposta}"></label>
            <label>Limite forfettario €<input name="limite" type="number" step="1" value="${p.limite}"></label>
            <label>Gestione<select name="gestione">${["INPS commercianti", "Gestione separata", "Altro"].map(o => `<option ${o === p.gestione ? "selected" : ""}>${o}</option>`).join("")}</select></label>
            <label>Minimale INPS €<input name="inps_minimale" type="number" step="0.01" value="${p.inps_minimale}"></label>
            <label>Contributi fissi annui €<input name="inps_fisso" type="number" step="0.01" value="${p.inps_fisso}"></label>
            <label>Aliquota INPS %<input name="inps_aliquota" type="number" step="0.01" value="${p.inps_aliquota}"></label>
            <label>Soglia 2ª aliquota €<input name="inps_soglia2" type="number" step="1" value="${p.inps_soglia2}"></label>
            <label>2ª aliquota INPS %<input name="inps_aliquota2" type="number" step="0.01" value="${p.inps_aliquota2}"></label>
            <label style="display:flex;gap:6px;align-items:center"><input name="riduzione_35" type="checkbox" ${p.riduzione_35 ? "checked" : ""}> Riduzione contributiva 35%</label>
            <button class="primary" type="submit">Salva parametri ${anno}</button>
          </form></details>` : ""}
        <div class="fs-tip"></div>`;

      anchor().before(card);
      const redraw = () => { card.remove(); draw(); };
      card.querySelector("#fsAnno").onchange = (e) => { anno = Number(e.target.value); redraw(); };
      if (isAgency()) card.querySelector("#fsPar").onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target), dati = {};
        for (const k of Object.keys(DEF)) dati[k] = k === "riduzione_35" ? f.has(k) : k === "gestione" ? f.get(k) : Number(f.get(k));
        const { error } = await sb.from("fisco_parametri").upsert({ anno, dati });
        if (error) return toast(error.message);
        toast("Parametri salvati"); redraw();
      };
      const ora = card.querySelector("#fsSync");
      if (ora) ora.onclick = async () => {
        ora.disabled = true; ora.textContent = "Aggiorno…";
        try { const r = await fn("fic", { azione: "sincronizza" }); toast(r.modificati ? `${r.modificati} fatture aggiornate` : "Era già tutto aggiornato"); }
        catch (e) { toast(e.message); }
        redraw();
      };
      const tip = card.querySelector(".fs-tip");
      card.querySelectorAll("[data-m]").forEach(r => {
        r.onmousemove = (e) => { const i = Number(r.dataset.m); tip.style.display = "block"; tip.style.left = e.clientX + 12 + "px"; tip.style.top = e.clientY + 12 + "px";
          tip.innerHTML = `<b>${MESI[i]}</b><br>${anno}: ${eur(g.a[i])}<br>${anno - 1}: ${eur(g.b[i])}`; };
        r.onmouseleave = () => { tip.style.display = "none"; };
      });
    } catch (e) { toast(e.message); }
    finally { busy = false; }
  }

  new MutationObserver(() => draw()).observe($("view"), { childList:true });
  setInterval(draw, 2000); // il riquadro scadenze arriva dopo: controllo finché c'è
})();
