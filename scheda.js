// Aura - SCHEDA CLIENTE, ATTIVITÀ, CONTRATTI E PREVENTIVI (24/12/2026)
// 1) Nella colonna del cliente: pulsante "Apri Canva" (link al suo progetto), timer delle ore,
//    banca idee e (solo Virginia) contratto con servizi, prezzo e data di rinnovo.
// 2) Menu "Attività": cose da fare, riprese e appuntamenti, con "Aggiungi a Google Calendar".
// 3) Menu "Contratti" (solo Virginia): rinnovi in scadenza, ore del mese e resa oraria per cliente.
// 4) Menu "Preventivi" (solo Virginia): preventivi a pacchetti, testo da copiare, "Crea cliente".
// Tabelle: clients.canva_url, client_contracts, client_ideas, time_entries, tasks, quotes (con RLS).
(function () {
  if (window.__schedaOn) return; window.__schedaOn = true;
  const css = document.createElement("style");
  css.textContent = `
  .sc-card h2 { display:flex; align-items:center; gap:8px; }
  .sc-row { display:flex; gap:6px; align-items:center; margin:6px 0; flex-wrap:wrap; }
  .sc-row input, .sc-row select, .sc-row textarea { flex:1; min-width:0; }
  .sc-btn { height:36px; padding:0 12px; border-radius:10px; font-weight:600; cursor:pointer; }
  .sc-canva { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; height:44px; border-radius:12px; border:0; background:linear-gradient(135deg,#00c4cc,#7d2ae8) !important; color:#fff !important; font-weight:700; font-size:15px; cursor:pointer; text-decoration:none; }
  .sc-timer { display:flex; align-items:center; gap:8px; margin:10px 0; }
  .sc-timer b { font-variant-numeric:tabular-nums; font-size:18px; }
  #scStart#scStart, .sc-go { background:#1f7a3d !important; color:#fff !important; border:0 !important; }
  #scStop#scStop, .sc-stop { background:#b42318 !important; color:#fff !important; border:0 !important; }
  .sc-sec { font-size:12px; font-weight:700; color:var(--muted); text-transform:uppercase; margin:14px 0 4px; }
  .sc-idea { display:flex; gap:8px; align-items:flex-start; font-size:13px; padding:4px 0; border-bottom:1px solid var(--line); }
  .sc-idea.fatta span { text-decoration:line-through; color:var(--muted); }
  .sc-idea span { flex:1; } .sc-idea button { border:0; background:none; color:var(--muted); cursor:pointer; padding:0 2px; }
  .sc-warn { color:#b42318; font-weight:600; } .sc-ok { color:#1f7a3d; font-weight:600; }
  .sc-page h1 { font-size:24px; margin:0 0 14px; }
  .sc-box { background:var(--card,#fff); border:1px solid var(--line); border-radius:16px; padding:16px; margin:0 0 16px; }
  .sc-form { display:grid; grid-template-columns:2fr 1.2fr 1fr 1.2fr auto; gap:8px; align-items:end; }
  .sc-form label { font-size:12px; color:var(--muted); display:flex; flex-direction:column; gap:3px; }
  .sc-task { display:flex; gap:10px; align-items:center; padding:9px 0; border-bottom:1px solid var(--line); }
  .sc-task:last-child { border-bottom:0; }
  .sc-task .t { flex:1; min-width:0; } .sc-task .t b { display:block; font-size:14px; } .sc-task .t span { font-size:12px; color:var(--muted); }
  .sc-task.fatto .t b { text-decoration:line-through; color:var(--muted); }
  .sc-tag { font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; background:#eef0f5; color:#3d4766; }
  .sc-tag.ripresa { background:#fde8d7; color:#9a3412; } .sc-tag.appuntamento { background:#e0ecff; color:#1d4fd8; }
  .sc-gcal { font-size:12px; font-weight:600; white-space:nowrap; }
  .sc-table { width:100%; border-collapse:collapse; font-size:13px; }
  .sc-table th, .sc-table td { padding:8px 6px; border-bottom:1px solid var(--line); text-align:left; }
  .sc-table td.n, .sc-table th.n { text-align:right; font-variant-numeric:tabular-nums; }
  .sc-table tr.clk { cursor:pointer; } .sc-table tr.clk:hover { background:var(--soft,#f5f6fa); }
  .sc-voce { display:grid; grid-template-columns:3fr 70px 100px 90px 30px; gap:6px; align-items:center; margin:4px 0; }
  .sc-preset { display:flex; gap:6px; flex-wrap:wrap; margin:8px 0; }
  .sc-preset button { font-size:12px; padding:5px 10px; border-radius:999px; cursor:pointer; }
  .sc-tot { font-size:18px; font-weight:700; text-align:right; margin:10px 0; }
  .sc-stato { font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; }
  .sc-stato.bozza { background:#eef0f5; color:#3d4766; } .sc-stato.inviato { background:#fff3c9; color:#6e4e00; }
  .sc-stato.accettato { background:#dff2e7; color:#1f5f3f; } .sc-stato.rifiutato { background:#fde2e2; color:#a11f14; }
  @media (max-width: 900px) { .sc-form { grid-template-columns:1fr; } .sc-voce { grid-template-columns:1fr 60px 80px 70px 26px; } }`;
  document.head.appendChild(css);

  const agency = () => typeof isAgency === "function" && isAgency();
  const eur = (n) => (Number(n) || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const hm = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const ore = (ms) => (ms / 3600000).toLocaleString("it-IT", { maximumFractionDigits: 1 });
  const giorniA = (d) => d ? Math.ceil((new Date(d + "T12:00:00") - new Date()) / 864e5) : null;
  const meseInizio = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString(); };
  const D = { tasks: [], timer: null, contratti: [], ore: [], quotes: [], idee: {}, cur: null };

  // ---------------- dati ----------------
  async function caricaTimer() {
    const { data } = await sb.from("time_entries").select("*").is("fine", null).eq("user_id", S.me?.user_id ?? "").order("inizio", { ascending: false }).limit(1);
    D.timer = data?.[0] ?? null;
  }
  async function caricaOre() {
    const { data } = await sb.from("time_entries").select("client_id,user_id,inizio,fine").gte("inizio", meseInizio());
    D.ore = data ?? [];
  }
  const oreCliente = (cid) => D.ore.filter(e => e.client_id === cid).reduce((a, e) => a + ((e.fine ? new Date(e.fine) : new Date()) - new Date(e.inizio)), 0);

  // ---------------- colonna del cliente ----------------
  let card = null;
  function preparaCard() {
    if (card && document.body.contains(card)) return card;
    const acc = document.getElementById("accounts")?.closest(".card");
    if (!acc) return null;
    card = document.createElement("div"); card.className = "card sc-card"; card.style.marginTop = "14px";
    acc.insertAdjacentElement("afterend", card);
    return card;
  }
  // la scheda (Canva, ore, idee, contratto) la vedono solo Virginia e i collaboratori, mai i clienti
  const team = () => ["admin", "collaboratore"].includes(S.me?.role);
  async function disegnaCard() {
    if (!team()) { card?.remove(); card = null; return; }
    const el = preparaCard(); if (!el) return;
    const c = clientOf(S.client);
    if (!c) { el.innerHTML = `<h2>Scheda cliente</h2><p class="note">Seleziona un cliente.</p>`; return; }
    const cid = c.id;
    if (D.cur !== cid) {
      D.cur = cid;
      const [{ data: idee }, contr] = await Promise.all([
        sb.from("client_ideas").select("*").eq("client_id", cid).order("created_at", { ascending: false }).limit(40),
        agency() ? sb.from("client_contracts").select("*").eq("client_id", cid).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      D.idee[cid] = { list: idee ?? [], contratto: contr.data };
      if (D.cur !== cid) return;
    }
    const X = D.idee[cid] ?? { list: [], contratto: null };
    const k = X.contratto ?? {};
    const timerQui = D.timer && D.timer.client_id === cid;
    const timerAltrove = D.timer && D.timer.client_id !== cid ? clientOf(D.timer.client_id)?.name : null;
    const gg = giorniA(k.rinnovo);
    el.innerHTML = `<h2>Scheda cliente</h2>
      <div class="lg-row">${typeof logoHtml === "function" ? logoHtml(c, 52) : ""}<span class="n">${esc(c.name)}</span>${agency() ? `<button class="sm" id="lgUp">${c.logo_path ? "Cambia logo" : "Carica logo"}</button>${c.logo_path ? `<button class="sm" id="lgDel" title="Torna all'immagine della pagina Facebook">✕</button>` : ""}` : ""}</div>
      ${c.canva_url ? `<a class="sc-canva" href="${esc(c.canva_url)}" target="_blank" rel="noopener">🎨 Apri il progetto Canva</a>
        <div class="sc-row"><button class="sm" id="scCanvaEdit" style="margin-left:auto">Cambia link</button></div>`
        : `<div class="sc-row"><input id="scCanva" placeholder="Incolla il link del progetto Canva di ${esc(c.name)}"><button class="sm" id="scCanvaSave">Salva</button></div>`}
      <div class="sc-timer">${timerQui ? `<button class="sc-btn sc-stop" id="scStop">■ Ferma</button><b id="scClock">${hm(Date.now() - new Date(D.timer.inizio))}</b>`
        : `<button class="sc-btn sc-go" id="scStart">▶ Avvia ore</button>${timerAltrove ? `<span class="note">attivo su ${esc(timerAltrove)}</span>` : ""}`}
        <span class="note" style="margin-left:auto">mese: ${hm(oreCliente(cid))} h</span></div>
      <div class="sc-sec">Idee</div>
      <div class="sc-row"><input id="scIdea" placeholder="Nuova idea per ${esc(c.name)}"><button class="sm" id="scIdeaAdd">+</button></div>
      <div>${X.list.slice(0, 12).map(i => `<div class="sc-idea ${i.fatta ? "fatta" : ""}"><input type="checkbox" data-idea="${i.id}" ${i.fatta ? "checked" : ""}><span>${esc(i.testo)}</span><button data-idel="${i.id}" title="Togli">✕</button></div>`).join("") || `<p class="note">Nessuna idea salvata.</p>`}</div>
      ${agency() ? `<div class="sc-sec">Contratto ${gg !== null ? (gg < 0 ? `<span class="sc-warn">· scaduto</span>` : gg <= 30 ? `<span class="sc-warn">· rinnovo tra ${gg} gg</span>` : `<span class="sc-ok">· rinnovo tra ${gg} gg</span>`) : ""}</div>
        <div class="sc-row"><textarea id="scServ" placeholder="Servizi (es. 8 uscite FB+IG, 2 reel, ADV)" style="min-height:52px">${esc(k.servizi ?? "")}</textarea></div>
        <div class="sc-row"><label class="note" style="flex:1">€ al mese<input id="scPrezzo" type="number" step="1" value="${k.prezzo_mese ?? ""}"></label>
          <label class="note" style="flex:1">Post al mese<input id="scPost" type="number" step="1" value="${c.posts_per_month ?? ""}"></label></div>
        <div class="sc-row"><label class="note" style="flex:1">Inizio<input id="scInizio" type="date" value="${k.inizio ?? ""}"></label>
          <label class="note" style="flex:1">Rinnovo<input id="scRinnovo" type="date" value="${k.rinnovo ?? ""}"></label></div>
        <div class="sc-row"><input id="scNote" placeholder="Note sul contratto" value="${esc(k.note ?? "")}"><button class="sm" id="scContrSave">Salva</button></div>` : ""}`;

    const q = (id) => el.querySelector("#" + id);
    q("scCanvaSave") && (q("scCanvaSave").onclick = async () => {
      const u = q("scCanva").value.trim();
      if (u && !/^https:\/\/(www\.)?canva\.(com|link)\//i.test(u)) return toast("Incolla un link di Canva (https://www.canva.com/...)");
      const { error } = await sb.from("clients").update({ canva_url: u || null }).eq("id", cid);
      if (error) return toast(error.message);
      c.canva_url = u || null; toast(u ? "Link Canva salvato" : "Link tolto"); disegnaCard();
    });
    q("scCanvaEdit") && (q("scCanvaEdit").onclick = () => { const old = c.canva_url; c.canva_url = null; disegnaCard().then(() => { const i = el.querySelector("#scCanva"); if (i) { i.value = old; i.focus(); } }); });
    q("scStart") && (q("scStart").onclick = async () => {
      if (D.timer) await sb.from("time_entries").update({ fine: new Date().toISOString() }).eq("id", D.timer.id);
      const { data, error } = await sb.from("time_entries").insert({ client_id: cid }).select().single();
      if (error) return toast(error.message);
      D.timer = data; await caricaOre(); disegnaCard(); toast(`Ore avviate per ${c.name}`);
    });
    q("scStop") && (q("scStop").onclick = async () => {
      const { error } = await sb.from("time_entries").update({ fine: new Date().toISOString() }).eq("id", D.timer.id);
      if (error) return toast(error.message);
      toast(`Fermato: ${hm(Date.now() - new Date(D.timer.inizio))} h su ${c.name}`); D.timer = null; await caricaOre(); disegnaCard();
    });
    const addIdea = async () => {
      const t = q("scIdea").value.trim(); if (!t) return;
      const { data, error } = await sb.from("client_ideas").insert({ client_id: cid, testo: t }).select().single();
      if (error) return toast(error.message);
      X.list.unshift(data); disegnaCard();
    };
    q("scIdeaAdd").onclick = addIdea;
    q("scIdea").onkeydown = (e) => { if (e.key === "Enter") addIdea(); };
    el.querySelectorAll("[data-idea]").forEach(b => b.onchange = async () => {
      const i = X.list.find(x => x.id === b.dataset.idea); i.fatta = b.checked;
      await sb.from("client_ideas").update({ fatta: b.checked }).eq("id", i.id); disegnaCard();
    });
    el.querySelectorAll("[data-idel]").forEach(b => b.onclick = async () => {
      if (!confirm("Togliere questa idea?")) return;
      await sb.from("client_ideas").delete().eq("id", b.dataset.idel);
      X.list = X.list.filter(x => x.id !== b.dataset.idel); disegnaCard();
    });
    q("scContrSave") && (q("scContrSave").onclick = async () => {
      const row = { client_id: cid, servizi: q("scServ").value.trim() || null, prezzo_mese: q("scPrezzo").value === "" ? null : Number(q("scPrezzo").value),
        inizio: q("scInizio").value || null, rinnovo: q("scRinnovo").value || null, note: q("scNote").value.trim() || null, updated_at: new Date().toISOString() };
      const { error } = await sb.from("client_contracts").upsert(row);
      if (error) return toast(error.message);
      const pm = q("scPost").value === "" ? null : Number(q("scPost").value);
      if (pm !== (c.posts_per_month ?? null)) { await sb.from("clients").update({ posts_per_month: pm }).eq("id", cid); c.posts_per_month = pm; }
      X.contratto = row; D.contratti = []; toast("Contratto salvato"); disegnaCard();
    });
  }
  setInterval(() => { const ck = document.getElementById("scClock"); if (ck && D.timer) ck.textContent = hm(Date.now() - new Date(D.timer.inizio)); }, 30000);

  // ---------------- menu ----------------
  const nav = document.getElementById("nav");
  const mk = (v, label, solo) => { const b = document.createElement("button"); b.dataset.v = v; b.textContent = label; b.dataset.scSolo = solo ? "1" : ""; b.onclick = () => { S.view = v; render(); }; nav?.appendChild(b); return b; };
  const bAtt = mk("attivita", "Attività", false), bCon = mk("contratti", "Contratti", true), bPrev = mk("preventivi", "Preventivi", true);
  // sul telefono le stesse voci stanno nel menu "Altro"
  const sheet = document.querySelector(".th-sheet");
  if (sheet) [["attivita", "🗒️ Attività", false], ["contratti", "📑 Contratti", true], ["preventivi", "🧾 Preventivi", true]].forEach(([v, l, solo]) => {
    const b = document.createElement("button"); b.textContent = l; b.className = "th-sc" + (solo ? " th-sc-solo" : "");
    b.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = v; render(); window.scrollTo({ top: 0 }); };
    sheet.insertBefore(b, sheet.children[4] ?? null);
  });

  // ---------------- Attività ----------------
  const gcal = (t) => {
    if (!t.quando) return "";
    const s = new Date(t.quando), e = new Date(s.getTime() + (t.tipo === "ripresa" ? 2 : 1) * 3600000);
    const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const cl = clientOf(t.client_id)?.name;
    const u = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent((cl ? cl + ": " : "") + t.titolo)}&dates=${f(s)}/${f(e)}&details=${encodeURIComponent("Da Aura")}`;
    return `<a class="sc-gcal" href="${u}" target="_blank" rel="noopener">📅 Google Calendar</a>`;
  };
  const TIPI = { attivita: "Attività", ripresa: "Ripresa", appuntamento: "Appuntamento" };
  async function vAttivita() {
    const view = document.getElementById("view");
    const { data } = await sb.from("tasks").select("*").order("quando", { ascending: true, nullsFirst: false }).limit(300);
    D.tasks = data ?? [];
    const oggi = romeDay(new Date().toISOString());
    const aperte = D.tasks.filter(t => !t.fatto), fatte = D.tasks.filter(t => t.fatto).slice(-15).reverse();
    const scad = aperte.filter(t => t.quando && romeDay(t.quando) < oggi), diOggi = aperte.filter(t => t.quando && romeDay(t.quando) === oggi);
    const poi = aperte.filter(t => t.quando && romeDay(t.quando) > oggi), senza = aperte.filter(t => !t.quando);
    const riga = (t) => `<div class="sc-task ${t.fatto ? "fatto" : ""}"><input type="checkbox" data-tk="${t.id}" ${t.fatto ? "checked" : ""}>
      <div class="t"><b>${esc(t.titolo)}</b><span>${t.quando ? new Date(t.quando).toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "senza data"}${t.client_id ? " · " + esc(clientOf(t.client_id)?.name ?? "") : ""}</span></div>
      <span class="sc-tag ${t.tipo}">${TIPI[t.tipo] ?? t.tipo}</span>${t.fatto ? "" : gcal(t)}<button class="sm" data-tdel="${t.id}" title="Elimina">✕</button></div>`;
    const blocco = (tit, list, warn) => list.length ? `<div class="sc-box"><h3 style="margin:0 0 6px" class="${warn ? "sc-warn" : ""}">${tit} (${list.length})</h3>${list.map(riga).join("")}</div>` : "";
    const tot = D.timer ? `<div class="banner">⏱ Ore in corso su ${esc(clientOf(D.timer.client_id)?.name ?? "")}: ${hm(Date.now() - new Date(D.timer.inizio))}</div>` : "";
    view.innerHTML = `<div class="sc-page"><h1>Attività</h1>${tot}
      <div class="sc-box"><div class="sc-form">
        <label>Cosa<input id="tkT" placeholder="Es. riprese reel, call con il cliente, grafica locandina"></label>
        <label>Cliente<select id="tkC"><option value="">nessuno</option>${S.clients.map(c => `<option value="${c.id}" ${c.id === S.client ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
        <label>Tipo<select id="tkTipo">${Object.entries(TIPI).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>Quando<input id="tkQ" type="datetime-local"></label>
        <button class="primary" id="tkAdd" style="height:40px">Aggiungi</button></div></div>
      ${blocco("In ritardo", scad, true)}${blocco("Oggi", diOggi)}${blocco("Prossimi giorni", poi)}${blocco("Senza data", senza)}
      ${!aperte.length ? `<div class="sc-box"><p class="note" style="margin:0">Niente da fare in elenco.</p></div>` : ""}
      ${fatte.length ? `<details class="sc-box"><summary>Fatte di recente (${fatte.length})</summary>${fatte.map(riga).join("")}</details>` : ""}</div>`;
    const add = async () => {
      const titolo = $("tkT").value.trim(); if (!titolo) return toast("Scrivi cosa c'è da fare");
      const q = $("tkQ").value;
      const { error } = await sb.from("tasks").insert({ titolo, client_id: $("tkC").value || null, tipo: $("tkTipo").value, quando: q ? new Date(q).toISOString() : null });
      if (error) return toast(error.message);
      vAttivita();
    };
    $("tkAdd").onclick = add; $("tkT").onkeydown = (e) => { if (e.key === "Enter") add(); };
    view.querySelectorAll("[data-tk]").forEach(b => b.onchange = async () => { await sb.from("tasks").update({ fatto: b.checked }).eq("id", b.dataset.tk); vAttivita(); });
    view.querySelectorAll("[data-tdel]").forEach(b => b.onclick = async () => { if (!confirm("Eliminare questa attività?")) return; await sb.from("tasks").delete().eq("id", b.dataset.tdel); vAttivita(); });
  }

  // ---------------- Contratti ----------------
  async function vContratti() {
    const view = document.getElementById("view");
    const [{ data: cc }] = await Promise.all([sb.from("client_contracts").select("*"), caricaOre()]);
    D.contratti = cc ?? [];
    const righe = S.clients.map(c => {
      const k = D.contratti.find(x => x.client_id === c.id) ?? {};
      const ms = oreCliente(c.id), h = ms / 3600000;
      const gg = giorniA(k.rinnovo);
      return { c, k, ms, h, gg, resa: k.prezzo_mese && h > 0 ? k.prezzo_mese / h : null };
    }).sort((a, b) => (a.gg ?? 9999) - (b.gg ?? 9999));
    const inScad = righe.filter(r => r.gg !== null && r.gg <= 30);
    const totMese = righe.reduce((a, r) => a + (Number(r.k.prezzo_mese) || 0), 0), totOre = righe.reduce((a, r) => a + r.ms, 0);
    view.innerHTML = `<div class="sc-page"><h1>Contratti</h1>
      ${inScad.length ? `<div class="banner">🔔 Da rinnovare entro 30 giorni: ${inScad.map(r => `${esc(r.c.name)} (${r.gg < 0 ? "scaduto" : r.gg + " gg"})`).join(", ")}</div>` : ""}
      <div class="sc-box"><div class="sc-row" style="gap:24px"><div><div class="note">Contratti al mese</div><b style="font-size:22px">${eur(totMese)}</b></div>
        <div><div class="note">Ore questo mese</div><b style="font-size:22px">${hm(totOre)}</b></div>
        <div><div class="note">Resa media</div><b style="font-size:22px">${totOre ? eur(totMese / (totOre / 3600000)) + "/h" : "–"}</b></div></div></div>
      <div class="sc-box" style="overflow-x:auto"><table class="sc-table"><tr><th>Cliente</th><th>Servizi</th><th class="n">€/mese</th><th class="n">Post</th><th>Rinnovo</th><th class="n">Ore mese</th><th class="n">€/ora</th></tr>
        ${righe.map(r => `<tr class="clk" data-cc="${r.c.id}"><td><span class="dot" style="background:${esc(r.c.color)}"></span> ${esc(r.c.name)}</td><td>${esc(r.k.servizi ?? "")}</td>
          <td class="n">${r.k.prezzo_mese != null ? eur(r.k.prezzo_mese) : "–"}</td><td class="n">${r.c.posts_per_month ?? "–"}</td>
          <td>${r.k.rinnovo ? `${new Date(r.k.rinnovo + "T12:00:00").toLocaleDateString("it-IT")} ${r.gg < 0 ? `<span class="sc-warn">scaduto</span>` : r.gg <= 30 ? `<span class="sc-warn">${r.gg} gg</span>` : ""}` : "–"}</td>
          <td class="n">${r.ms ? ore(r.ms) : "–"}</td><td class="n">${r.resa ? `<span class="${r.resa < 25 ? "sc-warn" : ""}">${eur(r.resa)}</span>` : "–"}</td></tr>`).join("")}</table>
        <p class="note">Tocca un cliente per modificare il contratto nella sua scheda (colonna a sinistra). Le ore arrivano dal pulsante "Avvia ore".</p></div></div>`;
    view.querySelectorAll("[data-cc]").forEach(r => r.onclick = () => { S.client = r.dataset.cc; D.cur = null; render(); setTimeout(() => card?.scrollIntoView({ behavior: "smooth" }), 200); });
  }

  // ---------------- Preventivi ----------------
  const PRESET = [["4 uscite al mese (FB, IG, LinkedIn, TikTok)", 1, ""], ["8 uscite al mese (FB, IG, LinkedIn, TikTok)", 1, ""], ["12 uscite al mese (FB, IG, LinkedIn, TikTok)", 1, ""], ["Registrazione video (ore)", 1, 70], ["Gestione sponsorizzate", 1, ""], ["Grafica singola", 1, ""]];
  let bozza = null;
  const totale = (v) => v.reduce((a, x) => a + (Number(x.q) || 0) * (Number(x.p) || 0), 0);
  const testoPrev = (q) => `Preventivo per ${q.cliente_nome}\n\n${q.voci.map(v => `- ${v.d}${Number(v.q) !== 1 ? ` × ${v.q}` : ""}: ${eur((Number(v.q) || 0) * (Number(v.p) || 0))}`).join("\n")}\n\nTotale: ${eur(totale(q.voci))}\n${q.note ? "\n" + q.note + "\n" : ""}\nOperazione in regime forfettario, senza IVA.\nSocialmediare di Virginia Foci`;
  async function vPreventivi() {
    const view = document.getElementById("view");
    const { data } = await sb.from("quotes").select("*").order("created_at", { ascending: false }).limit(100);
    D.quotes = data ?? [];
    if (!bozza) bozza = { cliente_nome: "", email: "", telefono: "", voci: [], note: "", stato: "bozza" };
    const b = bozza;
    view.innerHTML = `<div class="sc-page"><h1>Preventivi</h1>
      <div class="sc-box"><h3 style="margin:0 0 8px">${b.id ? "Modifica preventivo" : "Nuovo preventivo"}</h3>
        <div class="sc-row"><input id="pvN" placeholder="Cliente o azienda" value="${esc(b.cliente_nome)}"><input id="pvE" placeholder="Email" value="${esc(b.email ?? "")}"><input id="pvT" placeholder="Telefono" value="${esc(b.telefono ?? "")}"></div>
        <div class="sc-preset">${PRESET.map((p, i) => `<button data-pre="${i}">+ ${esc(p[0])}</button>`).join("")}<button data-pre="-1">+ Voce libera</button></div>
        <div class="sc-voce note"><span>Voce</span><span>Q.tà</span><span>Prezzo €</span><span style="text-align:right">Totale</span><span></span></div>
        <div id="pvVoci">${b.voci.map((v, i) => `<div class="sc-voce"><input data-v="${i}" data-k="d" value="${esc(v.d)}"><input data-v="${i}" data-k="q" type="number" step="0.5" value="${v.q}"><input data-v="${i}" data-k="p" type="number" step="1" value="${v.p}"><span style="text-align:right">${eur((Number(v.q) || 0) * (Number(v.p) || 0))}</span><button class="sm" data-vdel="${i}">✕</button></div>`).join("") || `<p class="note">Aggiungi le voci con i pulsanti qui sopra.</p>`}</div>
        <div class="sc-tot">Totale ${eur(totale(b.voci))}</div>
        <div class="sc-row"><textarea id="pvNote" placeholder="Note (durata, modalità di pagamento, cosa è incluso)" style="min-height:52px">${esc(b.note ?? "")}</textarea></div>
        <div class="sc-row"><button class="primary" id="pvSave">Salva</button><button id="pvCopy">Copia testo</button>${b.id ? `<button id="pvNew">Nuovo</button>` : ""}</div></div>
      <div class="sc-box" style="overflow-x:auto"><h3 style="margin:0 0 8px">Preventivi salvati</h3><table class="sc-table"><tr><th>Data</th><th>Cliente</th><th class="n">Totale</th><th>Stato</th><th></th></tr>
        ${D.quotes.map(q => `<tr><td>${new Date(q.created_at).toLocaleDateString("it-IT")}</td><td>${esc(q.cliente_nome)}</td><td class="n">${eur(q.totale)}</td><td><span class="sc-stato ${q.stato}">${q.stato}</span></td>
          <td style="white-space:nowrap"><button class="sm" data-qed="${q.id}">Apri</button> <select data-qst="${q.id}" style="width:auto">${["bozza", "inviato", "accettato", "rifiutato"].map(s => `<option ${s === q.stato ? "selected" : ""}>${s}</option>`).join("")}</select>
          ${q.stato === "accettato" && !q.client_id ? `<button class="sm primary" data-qcl="${q.id}">Crea cliente</button>` : q.client_id ? `<span class="note">cliente creato</span>` : ""}</td></tr>`).join("") || `<tr><td colspan="5" class="note">Nessun preventivo.</td></tr>`}</table></div></div>`;
    const leggi = () => { b.cliente_nome = $("pvN").value.trim(); b.email = $("pvE").value.trim(); b.telefono = $("pvT").value.trim(); b.note = $("pvNote").value.trim(); };
    view.querySelectorAll("[data-pre]").forEach(x => x.onclick = () => { leggi(); const p = PRESET[+x.dataset.pre]; b.voci.push(p ? { d: p[0], q: p[1], p: p[2] } : { d: "", q: 1, p: "" }); vPreventivi(); });
    view.querySelectorAll("[data-v]").forEach(x => x.onchange = () => { leggi(); b.voci[+x.dataset.v][x.dataset.k] = x.value; vPreventivi(); });
    view.querySelectorAll("[data-vdel]").forEach(x => x.onclick = () => { leggi(); b.voci.splice(+x.dataset.vdel, 1); vPreventivi(); });
    $("pvSave").onclick = async () => {
      leggi(); if (!b.cliente_nome) return toast("Scrivi il nome del cliente");
      const row = { cliente_nome: b.cliente_nome, email: b.email || null, telefono: b.telefono || null, voci: b.voci, totale: totale(b.voci), note: b.note || null };
      const r = b.id ? await sb.from("quotes").update(row).eq("id", b.id).select().single() : await sb.from("quotes").insert(row).select().single();
      if (r.error) return toast(r.error.message);
      bozza = { ...r.data }; toast("Preventivo salvato"); vPreventivi();
    };
    $("pvCopy").onclick = () => { leggi(); navigator.clipboard.writeText(testoPrev(b)).then(() => toast("Testo copiato: incollalo in email o WhatsApp")); };
    $("pvNew") && ($("pvNew").onclick = () => { bozza = null; vPreventivi(); });
    view.querySelectorAll("[data-qed]").forEach(x => x.onclick = () => { const q = D.quotes.find(y => y.id === x.dataset.qed); bozza = { ...q, voci: [...(q.voci ?? [])] }; vPreventivi(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    view.querySelectorAll("[data-qst]").forEach(x => x.onchange = async () => {
      await sb.from("quotes").update({ stato: x.value, accettato_at: x.value === "accettato" ? new Date().toISOString() : null }).eq("id", x.dataset.qst); vPreventivi();
    });
    view.querySelectorAll("[data-qcl]").forEach(x => x.onclick = async () => {
      const q = D.quotes.find(y => y.id === x.dataset.qcl);
      if (!confirm(`Creare il cliente "${q.cliente_nome}" in Aura con il contratto di questo preventivo?`)) return;
      const colors = ["#2f6f4f", "#b5652d", "#3a5ba0", "#8a3f8f", "#c08a1e", "#3f8f8a"];
      const usc = (q.voci ?? []).map(v => /(\d+)\s*uscite/i.exec(v.d)?.[1]).find(Boolean);
      const { data: cl, error } = await sb.from("clients").insert({ name: q.cliente_nome, color: colors[S.clients.length % colors.length], posts_per_month: usc ? Number(usc) : null }).select().single();
      if (error) return toast(error.message);
      const oggi = new Date().toISOString().slice(0, 10), rin = new Date(); rin.setFullYear(rin.getFullYear() + 1);
      await sb.from("client_contracts").upsert({ client_id: cl.id, servizi: (q.voci ?? []).map(v => v.d).join(", "), prezzo_mese: q.totale, inizio: oggi, rinnovo: rin.toISOString().slice(0, 10), note: q.note });
      await sb.from("quotes").update({ client_id: cl.id }).eq("id", q.id);
      toast(`Cliente ${q.cliente_nome} creato`); S.client = cl.id; S.view = "calendario"; loadAll();
    });
  }

  // ---------------- aggancio ----------------
  const VISTE = { attivita: vAttivita, contratti: vContratti, preventivi: vPreventivi };
  const orig = render;
  render = function () {
    const ag = agency();
    bCon.style.display = bPrev.style.display = ag ? "" : "none";
    document.querySelectorAll(".th-sc-solo").forEach(b => { b.style.display = ag ? "" : "none"; });
    if (VISTE[S.view] && (S.view === "attivita" || ag)) {
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === S.view));
      try { orig.apply(this, arguments); } catch (_) {}
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === S.view));
      VISTE[S.view]().catch(e => toast(e.message));
    } else orig.apply(this, arguments);
    if (S.client !== D.cur) D.cur = D.cur === S.client ? D.cur : null;
    disegnaCard().catch(() => null);
  };
  let giri = 0;
  const pronto = setInterval(() => {
    if (++giri > 60) clearInterval(pronto);
    if (!S.me?.user_id) return;
    clearInterval(pronto);
    Promise.all([caricaTimer(), caricaOre()]).then(() => disegnaCard()).catch(() => null);
    bCon.style.display = bPrev.style.display = agency() ? "" : "none";
  }, 500);
})();
