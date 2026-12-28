// Aura - HOME A+C (24/12/2026, mese in corso + mese successivo per cliente)
// In cima alla Home: saluto con il numero di cose da fare, tre riquadri d'azione
// (da modificare, in attesa del cliente, non pubblicati), i clienti del mese con l'anello
// post fatti/contratto e la colonna "Escono a breve". Sotto resta la tabella clienti di prima.
// Legge solo i dati già caricati (S.posts, S.clients, S.accounts): non scrive nulla.
(function () {
  if (window.__homeAC) return; window.__homeAC = true;
  const css = document.createElement("style");
  css.textContent = `
  .ac-wrap { display:flex; flex-direction:column; gap:18px; margin:0 0 22px; }
  .ac-head { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; }
  .ac-head .d { font-size:14px; color:var(--muted); }
  .ac-head h1 { margin:4px 0 0; font-size:28px; line-height:1.2; font-weight:650; }
  .ac-new { height:46px; padding:0 20px; border:0; border-radius:14px; background:#1d4fd8; color:#fff; font-size:15px; font-weight:600; cursor:pointer; }
  .ac-act { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
  .ac-card { background:var(--card,#fff); border:1px solid var(--line); border-radius:18px; padding:16px 18px; display:flex; align-items:center; gap:12px; }
  .ac-ic { width:42px; height:42px; flex:none; border-radius:13px; display:flex; align-items:center; justify-content:center; font-size:19px; }
  .ac-card .t { flex:1; min-width:0; } .ac-card .t b { font-size:16px; display:block; }
  .ac-card .t span { font-size:12px; color:var(--muted); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ac-card button { height:40px; padding:0 14px; border-radius:12px; font-size:13px; font-weight:600; cursor:pointer; border:0; color:#fff; }
  .ac-card.ac-zero { opacity:.6; } .ac-card.ac-zero button { display:none; }
  .ac-body { display:flex; gap:18px; align-items:flex-start; }
  .ac-cli { flex:1; min-width:0; }
  .ac-cli h2, .ac-side h2 { margin:0 0 12px; font-size:17px; }
  .ac-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr)); gap:12px; }
  .ac-c { background:var(--card,#fff); border:1px solid var(--line); border-radius:18px; padding:14px; display:flex; gap:14px; align-items:center; cursor:pointer; text-align:left; font:inherit; color:inherit; }
  .ac-c:hover { border-color:#1d4fd8; }
  .ac-ring { width:64px; height:64px; flex:none; border-radius:50%; display:flex; align-items:center; justify-content:center; }
  .ac-ring i { width:50px; height:50px; border-radius:50%; background:var(--card,#fff); display:flex; align-items:center; justify-content:center; font-style:normal; font-weight:700; font-size:15px; }
  .ac-c .n { display:flex; flex-direction:column; gap:4px; min-width:0; }
  .ac-c .n b { font-size:15px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ac-c .n span { font-size:12px; color:var(--muted); }
  .ac-pill { align-self:flex-start; font-size:12px; font-weight:600; padding:3px 9px; border-radius:999px; }
  .ac-side { width:310px; flex:none; background:var(--card,#fff); border:1px solid var(--line); border-radius:18px; padding:16px; }
  .ac-day { font-size:12px; font-weight:700; color:var(--muted); margin:10px 0 6px; text-transform:uppercase; }
  .ac-up { display:flex; gap:10px; align-items:center; padding:5px 0; cursor:pointer; }
  .ac-up img, .ac-up .ph { width:42px; height:42px; border-radius:10px; flex:none; object-fit:cover; background:#eef0f5; }
  .ac-up .m { min-width:0; } .ac-up .m div:first-child { font-size:12px; color:var(--muted); }
  .ac-up .m div:last-child { font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:220px; }
  body.ac-on .hm-grid, body.ac-on .hm-two { display:none; }
  .ac-m .i span.pp { font-size:11px; font-weight:600; color:#5b6690 !important; }
  #view .ac-card { background:var(--card,#fff) !important; }
  #view .ac-c { background:var(--card,#fff) !important; color:inherit !important; border:1px solid var(--line) !important; border-radius:18px !important; padding:14px !important; box-shadow:none !important; }
  #view .ac-card button { color:#fff !important; border:0 !important; }
  #view .ac-card button[data-ac="modifica"] { background:#b4540f !important; }
  #view .ac-card button[data-ac="attesa"] { background:#8a6200 !important; }
  #view .ac-card button[data-ac="errori"] { background:#b42318 !important; }
  #view button.ac-new { background:#1d4fd8 !important; color:#fff !important; }
  .ac-c { flex-direction:column; align-items:stretch !important; gap:10px !important; }
  .ac-top { display:flex; align-items:center; gap:8px; justify-content:space-between; }
  .ac-top b { font-size:15px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ac-rin { background:#fff0cc; color:#6b4500; border-radius:14px; padding:10px 14px; margin:0 0 12px; font-size:14px; font-weight:600; }
  .ac-tot { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:0 0 18px; }
  .ac-t { display:flex; gap:14px; align-items:center; background:var(--card,#fff); border:1px solid var(--line); border-radius:18px; padding:14px 18px; min-width:0; }
  .ac-t .n { font-size:34px; font-weight:800; line-height:1; letter-spacing:-.02em; min-width:56px; text-align:center; }
  .ac-t .i { display:flex; flex-direction:column; gap:2px; font-size:13px; color:var(--muted); min-width:0; }
  .ac-t .i .mn { font-weight:700; font-size:14px; color:inherit; }
  @media (max-width:640px) { .ac-tot { grid-template-columns:1fr; } .ac-t .n { font-size:28px; min-width:46px; } }
  .ac-two { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .ac-m { display:flex; gap:10px; align-items:center; min-width:0; }
  .ac-m + .ac-m { border-left:1px solid var(--line); padding-left:10px; }
  .ac-m .i { display:flex; flex-direction:column; gap:2px; min-width:0; font-size:12px; color:var(--muted); }
  .ac-m .i .mn { font-weight:700; color:inherit; text-transform:capitalize; font-size:13px; }
  .ac-m .ac-ring { width:58px; height:58px; } .ac-m .ac-ring i { width:46px; height:46px; font-size:13px; overflow:hidden; }
  .ac-sel { display:flex; align-items:center; gap:10px; margin:0 0 14px; padding:10px 12px; border-radius:16px; background:var(--card,#fff); border:1px solid var(--line,#e5e5e5); }
  .ac-sel label { font-size:13px; color:var(--muted,#666); font-weight:600; }
  .ac-sel select { flex:1; min-width:0; max-width:460px; height:46px; font-size:17px; font-weight:700; border-radius:12px; padding:0 12px; border:1px solid var(--line,#ddd); background:var(--bg,#fff); color:var(--ink,#111); cursor:pointer; }
  .ac-wrap { min-width:0; max-width:100%; } #view { min-width:0; }
  .ac-logos { min-width:0; max-width:100%; display:flex; gap:6px; overflow-x:auto; padding:2px 2px 10px; margin:-4px 0 6px; scrollbar-width:thin; -webkit-overflow-scrolling:touch; }
  .ac-logos button { flex:none; width:72px; display:flex; flex-direction:column; align-items:center; gap:5px; padding:6px 2px; border:0; background:none; cursor:pointer; font:inherit; color:inherit; border-radius:12px; }
  .ac-logos button:hover { background:rgba(127,127,127,.12); }
  .ac-logos button span { font-size:11px; line-height:1.2; max-width:70px; text-align:center; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  #view .ac-logos button { background:none !important; border:0 !important; box-shadow:none !important; padding:6px 2px !important; color:inherit !important; height:auto !important; }
  @media (max-width:760px){ .ac-sel { position:sticky; top:0; z-index:20; } .ac-sel select { max-width:none; font-size:16px; } }
  @media (max-width: 900px) {
    .ac-act { grid-template-columns:minmax(0,1fr); } .ac-body { flex-direction:column; align-items:stretch; } .ac-side { width:auto; align-self:stretch; }
    .ac-wrap, .ac-body, .ac-cli, .ac-card { min-width:0; max-width:100%; } .ac-grid { grid-template-columns:minmax(0,1fr); }
    #view { overflow-x:clip; }
    .ac-head h1 { font-size:22px; }
  }`;
  document.head.appendChild(css);

  const PROG = ["programmato", "approvato", "da_approvare", "da_rivedere", "in_corso"];
  // uscite reali lette da Instagram/Facebook (funzione uscite-reali): aggiornate al massimo ogni 6 ore
  // ESTERNI: post ancora da uscire programmati su Postpickr (tabella programmati_esterni), sommati a quelli di Aura
  let REALI = {}, ESTERNI = [], RINNOVI = [];
  async function caricaReali() { const { data } = await sb.from("uscite_reali").select("client_id,mese,ig,fb"); REALI = {}; (data ?? []).forEach(r => { REALI[r.client_id + "|" + r.mese] = r.ig || r.fb || 0; });
    try { const e = await sb.from("programmati_esterni").select("client_id,quando").gt("quando", new Date().toISOString()); ESTERNI = e.data ?? []; } catch (_) { ESTERNI = []; }
    // contratti in scadenza entro 30 giorni (solo chi guida l'agenzia li vede: il database lo nega agli altri)
    try { const lim = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
      const k = await sb.from("client_contracts").select("client_id,rinnovo").not("rinnovo", "is", null).lte("rinnovo", lim); RINNOVI = k.data ?? []; } catch (_) { RINNOVI = []; } }
  setTimeout(async () => {
    try {
      await caricaReali();
      let last = 0; try { last = +(localStorage.getItem("aura_reali_at") || 0); } catch (_) {}
      if (Date.now() - last > 6 * 3600e3 && ["admin", "collaboratore"].includes(S.me?.role)) {
        try { localStorage.setItem("aura_reali_at", String(Date.now())); } catch (_) {}
        await sb.functions.invoke("uscite-reali", { body: {} }); await caricaReali();
      }
      if (S.view === "home") { document.querySelector(".ac-wrap")?.remove(); blocco(); }
    } catch (_) {}
  }, 2500);
  const dayISO = (o) => romeDay(new Date(Date.now() + o * 864e5).toISOString());
  const capOf = (p) => (p.caption_all || p.caption_facebook || p.caption_instagram || p.caption_linkedin || p.caption_tiktok || "").split("\n")[0];
  const nomi = (list) => [...new Set(list.map(p => clientOf(p.client_id)?.name).filter(Boolean))].slice(0, 3).join(", ");
  const go = (cid, view) => { if (cid) S.client = cid; S.view = view; S.checked?.clear?.(); render(); };

  function blocco() {
    const view = document.getElementById("view");
    if (!view || S.view !== "home" || view.querySelector(".ac-wrap")) return;
    const today = dayISO(0), tomorrow = dayISO(1), mk = today.slice(0, 7);
    const modificare = S.posts.filter(p => p.status === "da_rivedere");
    const attesa = S.posts.filter(p => p.status === "da_approvare");
    const errori = S.posts.filter(p => p.status === "errore");
    const totale = modificare.length + attesa.length + errori.length;
    const ora = Number(new Date().toLocaleString("en-GB", { timeZone: "Europe/Rome", hour: "numeric" }));
    const saluto = ora < 5 ? "Buonasera" : ora < 13 ? "Buongiorno" : ora < 18 ? "Buon pomeriggio" : "Buonasera";
    const dataTxt = new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" });
    const cosa = totale === 0 ? "oggi è tutto a posto" : totale === 1 ? "oggi c'è 1 cosa da fare" : `oggi ci sono ${totale} cose da fare`;

    const card = (n, tit, sub, ic, bg, col, btn, act) => `<div class="ac-card ${n ? "" : "ac-zero"}">
      <span class="ac-ic" style="background:${bg};color:${col}">${ic}</span>
      <div class="t"><b>${tit}</b><span>${esc(sub)}</span></div>
      <button style="background:${col}" data-ac="${act}">${btn}</button></div>`;

    // clienti: mese in corso e mese successivo. Anello pieno = usciti davvero (pubblicati), parte chiara = in programma.
    const [yy, mm] = mk.split("-").map(Number);
    const mk2 = mm === 12 ? `${yy + 1}-01` : `${yy}-${String(mm + 1).padStart(2, "0")}`;
    const VERDE = "#1f9d55", GIALLO = "#e0a800", ROSSO = "#d92d20", GRIGIO = "#9aa3b5";
    const giornoM = Number(today.slice(8, 10)), giorniM = new Date(yy, mm, 0).getDate();
    const nomeM = (k) => new Date(k + "-15T12:00:00").toLocaleDateString("it-IT", { month: "long" });
    const ring = (col, a, b, q, lab, logo) => { const pa = q ? Math.min(100, a / q * 100) : (a ? 100 : 0), pb = q ? Math.min(100, (a + b) / q * 100) : (a + b ? 100 : 0);
      return `<div class="ac-ring" role="img" aria-label="${lab}" style="background:conic-gradient(${esc(col)} 0 ${pa}%, ${esc(col)}88 ${pa}% ${pb}%, ${esc(col)}30 ${pb}% 100%)"><i>${logo || lab}</i></div>`; };
    // stesso contenuto = 1 uscita: nello stesso giorno un post e la sua storia contano una volta sola
    const uni = (arr) => { const g = {}; arr.forEach(p => { const d = romeDay(p.scheduled_at); (g[d] ??= [0, 0])[p.media_kind === "storia" ? 1 : 0]++; }); return Object.values(g).reduce((s, v) => s + Math.max(v[0], v[1]), 0); };
    const cards = S.clients.map(c => {
      const col = c.color || "#1d4fd8", q = c.posts_per_month || 0;
      const lg = typeof logoHtml === "function" ? logoHtml(c, 44) : "";
      const nel = (k) => S.posts.filter(p => p.client_id === c.id && romeDay(p.scheduled_at).startsWith(k));
      const cp = nel(mk), np = nel(mk2);
      const usciti = REALI[c.id + "|" + mk] ?? uni(cp.filter(p => p.status === "pubblicato"));
      const est = (k) => ESTERNI.filter(e => e.client_id === c.id && new Date(e.quando) > new Date() && (k === ">" ? romeDay(e.quando).slice(0, 7) > mk2 : romeDay(e.quando).startsWith(k))).length;
      const prog = uni(cp.filter(p => PROG.includes(p.status))) + est(mk);
      const prog2 = uni(np.filter(p => PROG.includes(p.status) || p.status === "pubblicato")) + est(mk2);
      const oltre = uni(S.posts.filter(p => p.client_id === c.id && PROG.includes(p.status) && romeDay(p.scheduled_at).slice(0, 7) > mk2)) + est(">");
      const manca = q ? Math.max(q - usciti - prog, 0) : 0, manca2 = q ? Math.max(q - prog2, 0) : 0;
      const extra = q ? Math.max(usciti + prog - q, 0) : 0;   // post oltre quelli previsti dal contratto
      // semaforo (26/12/2026): verde = in linea, giallo = leggermente indietro, rosso = sotto il ritmo del contratto
      // ritmo = post del contratto distribuiti sul mese (8 al mese = 2 a settimana)
      const atteso = q ? Math.ceil(q * giornoM / giorniM - 0.001) : 0, soglia = Math.max(1, Math.round(q / 8));
      const dietro = Math.max(atteso - usciti, 0);
      const sem1 = !q ? GRIGIO : (usciti + prog >= q || dietro === 0) ? VERDE : dietro <= soglia ? GIALLO : ROSSO;
      const sem2 = !q ? GRIGIO : prog2 >= q ? VERDE : giornoM < 20 ? (prog2 ? VERDE : GRIGIO) : prog2 >= Math.ceil(q / 4) ? GIALLO : ROSSO;
      const prossimo = S.posts.filter(p => p.client_id === c.id && ["programmato", "approvato"].includes(p.status) && new Date(p.scheduled_at) > new Date())
        .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
      const quando = prossimo ? (() => { const d = romeDay(prossimo.scheduled_at); const g = d === today ? "oggi" : d === tomorrow ? "domani" : new Date(d + "T12:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }); return `Prossimo: ${g} ${romeTime(prossimo.scheduled_at)}`; })() : "Nessun post in programma";
      const mod = [...cp, ...np].filter(p => p.status === "da_rivedere").length, att = [...cp, ...np].filter(p => p.status === "da_approvare").length, err = cp.filter(p => p.status === "errore").length;
      const scad = S.accounts.some(a => a.client_id === c.id && a.token_ok === false);
      const pill = scad ? ["⚠ Da ricollegare", "#a11f14", "#fde2e2"] : err ? [`⚠ ${err} non pubblicat${err > 1 ? "i" : "o"}`, "#a11f14", "#fde2e2"]
        : mod ? [`✎ ${mod} da modificare`, "#9a3412", "#fdeadf"] : att ? [`◷ ${att} in attesa`, "#6e4e00", "#fdf1c8"]
        : manca ? [`${manca} da preparare`, "#3d4766", "#eef0f5"] : manca2 ? [`${nomeM(mk2)}: ${manca2} da preparare`, "#3d4766", "#eef0f5"] : extra ? [`${extra} oltre il contratto`, "#8a5a00", "#fff0cc"] : ["✓ Tutto a posto", "#1f5f3f", "#dff2e7"];
      return { c, html: `<div class="ac-c" role="button" tabindex="0" data-acc="${c.id}" title="${esc(quando)}">
        <div class="ac-top"><b>${esc(c.name)}</b><span class="ac-pill" style="color:${pill[1]};background:${pill[2]}">${esc(pill[0])}</span></div>
        <div class="ac-two">
          <div class="ac-m">${ring(sem1, usciti, prog, q, `${usciti + prog}/${q || "–"}`, lg)}<div class="i"><span class="mn">${nomeM(mk)} · ${usciti + prog}/${q || "–"}</span><span>${usciti} usciti · ${prog} programmati</span><span>${q ? (manca ? `${manca} da preparare` : extra ? `${extra} oltre il contratto` : "contratto coperto") : "contratto non indicato"}</span>${est(mk) ? `<span class="pp">${est(mk)} programmati su Postpickr</span>` : ""}</div></div>
          <div class="ac-m">${ring(sem2, 0, prog2, q, `${prog2}/${q || "–"}`, lg)}<div class="i"><span class="mn">${nomeM(mk2)} · ${prog2}/${q || "–"}</span><span>${prog2} programmati${oltre ? ` · +${oltre} dopo` : ""}</span><span>${q ? (manca2 ? `${manca2} da preparare` : "contratto coperto") : "&nbsp;"}</span>${est(mk2) + est(">") ? `<span class="pp">${est(mk2) + est(">")} programmati su Postpickr</span>` : ""}</div></div>
        </div></div>`,
        serve: !!(scad || err || mod || att),
        n: { x: extra, u: usciti, p: prog, pp: est(mk), q, m: manca, p2: prog2, pp2: est(mk2), m2: manca2, dopo: oltre } };
    }).sort((a, b) => b.serve - a.serve || a.c.name.localeCompare(b.c.name));

    // riepilogo generale (25/12/2026): totale = usciti + programmati di tutti i clienti, con il dettaglio di fianco
    const T = cards.reduce((t, x) => { for (const k in x.n) t[k] = (t[k] || 0) + x.n[k]; return t; }, { x: 0, u: 0, p: 0, pp: 0, q: 0, m: 0, p2: 0, pp2: 0, m2: 0, dopo: 0 });
    const totBox = (nome, tot, righe) => `<div class="ac-t"><b class="n">${tot}</b><div class="i"><span class="mn">Totale ${nome}</span>${righe.map(r => `<span>${r}</span>`).join("")}</div></div>`;
    const rinn = RINNOVI.map(r => { const c = S.clients.find(x => x.id === r.client_id); const gg = Math.round((new Date(r.rinnovo + "T12:00:00") - Date.now()) / 864e5); return c ? `${esc(c.name)} (${gg < 0 ? "scaduto" : gg + " gg"})` : null; }).filter(Boolean);
    const avvisoRinnovi = rinn.length ? `<div class="ac-rin">Contratti da rinnovare entro 30 giorni: ${rinn.join(", ")}</div>` : "";
    const riepilogo = avvisoRinnovi + `<section class="ac-tot" aria-label="Riepilogo generale">
      ${totBox(nomeM(mk), T.u + T.p, [`${T.u} usciti · ${T.p} programmati${T.pp ? ` (${T.pp} su Postpickr)` : ""}`, `${T.m} da preparare su ${T.q} previsti dai contratti${T.x ? ` · ${T.x} oltre il contratto` : ""}`])}
      ${totBox(nomeM(mk2), T.p2, [`${T.p2} programmati${T.pp2 ? ` (${T.pp2} su Postpickr)` : ""}${T.dopo ? ` · +${T.dopo} dopo` : ""}`, `${T.m2} da preparare su ${T.q} previsti dai contratti`])}</section>`;

    // escono a breve: oggi e domani
    const prossimi = S.posts.filter(p => ["programmato", "approvato"].includes(p.status) && new Date(p.scheduled_at) > new Date() && romeDay(p.scheduled_at) <= tomorrow)
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)).slice(0, 10);
    const riga = (p) => `<div class="ac-up" data-acp="${p.id}">${p.images?.[0] && typeof listMedia === "function" ? listMedia(p.images[0]) : `<span class="ph"></span>`}
      <div class="m"><div>${romeTime(p.scheduled_at)} · ${esc(clientOf(p.client_id)?.name ?? "")}</div><div>${esc(capOf(p) || "(senza testo)")}</div></div></div>`;
    const oggi = prossimi.filter(p => romeDay(p.scheduled_at) === today), dom = prossimi.filter(p => romeDay(p.scheduled_at) === tomorrow);

    const h = `<div class="ac-wrap">
      <div class="ac-sel"><label for="acSel">Cliente</label>
        <select id="acSel"><option value="">Scegli un cliente…</option>${S.clients.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></div>
      <div class="ac-logos" aria-label="Clienti">${S.clients.filter(x => !x.archived).map(x => `<button type="button" data-acc="${x.id}" title="${esc(x.name)}">${typeof logoHtml === "function" ? logoHtml(x, 46) : ""}<span>${esc(x.name)}</span></button>`).join("")}</div>
      <div class="ac-head"><div><div class="d">${esc(dataTxt.charAt(0).toUpperCase() + dataTxt.slice(1))}</div><h1>${saluto}, ${cosa}</h1></div>
        <button class="ac-new" data-ac="nuovo">+ Nuovo post</button></div>
      <div class="ac-act">
        ${card(modificare.length, `${modificare.length} da modificare`, modificare.length ? nomi(modificare) : "Nessuna modifica richiesta", "✎", "#fde8d7", "#b4540f", "Modifica", "modifica")}
        ${card(attesa.length, `${attesa.length} in attesa`, attesa.length ? nomi(attesa) : "Nessun post in approvazione", "◷", "#fff3c9", "#8a6200", "Vedi", "attesa")}
        ${card(errori.length, `${errori.length} non pubblicat${errori.length === 1 ? "o" : "i"}`, errori.length ? nomi(errori) : "Nessun errore", "⚠", "#fde2e2", "#b42318", "Risolvi", "errori")}
      </div>
      ${riepilogo}
      <div class="ac-body">
        <section class="ac-cli"><h2>I tuoi clienti</h2>
          <div class="ac-grid">${cards.map(x => x.html).join("") || `<p class="note">Nessun cliente.</p>`}</div></section>
        <aside class="ac-side"><h2>Escono a breve</h2>
          ${oggi.length ? `<div class="ac-day">Oggi</div>${oggi.map(riga).join("")}` : ""}
          ${dom.length ? `<div class="ac-day">Domani</div>${dom.map(riga).join("")}` : ""}
          ${prossimi.length ? "" : `<p class="note">Niente in uscita oggi e domani.</p>`}</aside>
      </div></div>`;
    view.insertAdjacentHTML("afterbegin", h);
    document.body.classList.add("ac-on");

    const w = view.querySelector(".ac-wrap");
    const sel = w.querySelector("#acSel"); if (sel) sel.onchange = () => { if (!sel.value) return; try { localStorage.setItem("aura_cliente", sel.value); } catch (_) {} S.calAll = false; go(sel.value, "calendario"); };
    w.querySelectorAll("[data-acc]").forEach(b => { b.onclick = () => go(b.dataset.acc, "calendario"); b.onkeydown = (e) => { if (e.key === "Enter") go(b.dataset.acc, "calendario"); }; });
    w.querySelectorAll("[data-acp]").forEach(el => el.onclick = () => openEditor(S.posts.find(p => p.id === el.dataset.acp)));
    w.querySelectorAll("[data-ac]").forEach(b => b.onclick = () => {
      const a = b.dataset.ac;
      if (a === "nuovo") return document.getElementById("btnNew")?.click();
      if (a === "modifica") { const p = modificare[0]; return p ? openEditor(p) : null; }
      if (a === "attesa") return go(attesa[0]?.client_id, "approvazioni");
      if (a === "errori") { const k = view.querySelector('.hm-kpi[data-go="errori"]'); if (k) { k.click(); return; } return go(errori[0]?.client_id, "elenco"); }
    });
  }

  AuraBase.dopo("home-ac", () => {
    document.body.classList.toggle("ac-on", S.view === "home");
    if (S.view === "home") setTimeout(blocco, 0);
  });
  // la Home di dashboard.js è asincrona: se riscrive #view, rimetto il blocco in cima
  const v = document.getElementById("view");
  if (v) new MutationObserver(() => { if (S.view === "home" && !v.querySelector(".ac-wrap")) blocco(); }).observe(v, { childList: true });
  if (S.me && S.view === "home") setTimeout(blocco, 0);
})();
