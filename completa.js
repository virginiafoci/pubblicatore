// Aura Completa (27/12/2026): social, commerciale e gestione dello studio insieme, con più persone al lavoro.
// La attiva Virginia a mano per ogni azienda (profiles.versione = "completa"): niente pagamento online.
// Cosa aggiunge al titolare: Persone (inviti e ruoli), Conti (fatture da emettere, emesse, incassi, contratti), Registro (ore e attività
// per cliente) e l'accesso ad Aura Commerciali. Il commercialista dell'azienda vede i conti in sola lettura; l'approvatore vede le richieste.
// Chi vede cosa lo decide il database (RLS): qui c'è solo la pagina. Nomi, email e descrizioni sono testo di persone: sempre con esc().
(() => {
  const st = document.createElement("style");
  st.textContent = `
    .az h2 { margin:0 0 4px; } .az table { width:100%; border-collapse:collapse; font-size:14px; } .az th, .az td { text-align:left; padding:8px 6px; border-top:1px solid var(--line); vertical-align:middle; }
    .az th { font-size:12px; color:var(--muted); font-weight:600; border-top:0; } .az td.n, .az th.n { text-align:right; white-space:nowrap; } .az .az-scroll { overflow-x:auto; }
    .az .az-form { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px,1fr)); gap:10px; margin:12px 0; } .az .az-form label { font-size:12px; color:var(--muted); display:grid; gap:4px; }
    .az .az-wide { grid-column:1 / -1; } .az .az-tot { display:flex; gap:10px; flex-wrap:wrap; margin:12px 0; } .az .az-tot div { flex:1; min-width:130px; border:1px solid var(--line); border-radius:12px; padding:10px 12px; }
    .az .az-tot b { display:block; font-size:20px; } .az .az-tot span { font-size:12px; color:var(--muted); } .az h3 { margin:18px 0 6px; font-size:15px; }
    .az .az-del { border:0; background:none; color:var(--muted); font-size:15px; padding:4px 6px; } .az select { width:auto; } .az .az-late { color:#b42318; font-weight:600; }
    body.az-solo header #nav, body.az-solo #btnNew, body.az-solo #btnImport, body.az-solo aside, body.az-solo .th-bar { display:none !important; } body.az-solo main { display:block; }
  `;
  document.head.appendChild(st);

  const eur = (n) => Number(n || 0).toLocaleString("it-IT", { style:"currency", currency:"EUR" });
  const fmt = (d) => d ? new Date(String(d).slice(0, 10) + "T12:00:00").toLocaleDateString("it-IT", { day:"numeric", month:"short", year:"numeric" }) : "";
  const oggi = () => romeDay(new Date().toISOString());
  const titolare = () => S.me?.role === "titolare" && S.me?.versione === "completa";
  const commercialistaAz = () => S.me?.role === "commercialista" && !!S.me?.azienda_id;
  const approvatore = () => S.me?.role === "approvatore";
  // Aura Commerciali + LinkedIn (passo 6): il titolare invita commerciali e approvatori, e ha la pagina LinkedIn
  const titolareLi = () => S.me?.role === "titolare" && S.me?.versione === "commerciali_linkedin";
  const TUTTI = { collaboratore:"Collaboratore", commercialista:"Commercialista", approvatore:"Approvatore", commerciale:"Commerciale" };
  const ruoli = () => Object.fromEntries(Object.entries(TUTTI).filter(([k]) => titolareLi() ? ["commerciale", "approvatore"].includes(k) : true));
  const COSA = { collaboratore:"lavora sui clienti che gli assegni", commercialista:"vede contratti, fatture e incassi, senza poter cambiare nulla", approvatore:"vede e risponde alle richieste di approvazione", commerciale:"usa Aura Commerciali e propone i post per LinkedIn" };
  const STATI = { da_emettere:"Da emettere", emessa:"Emessa, da incassare", incassata:"Incassata" };
  const A = { persone:[], membri:[], fatture:[], contratti:[], mese:null };
  const nomeCli = (id) => S.clients.find(c => c.id === id)?.name ?? "";
  const view = () => $("view");
  const errore = async (r) => { let m = r.error?.message ?? "Qualcosa non ha funzionato"; try { const j = await r.error?.context?.json?.(); if (j?.error) m = j.error; } catch (_) { /* resta il messaggio generico */ } return m; };

  // ---------- Persone ----------
  async function persone() {
    const [p, m] = await Promise.all([sb.from("profiles").select("user_id, email, name, role, created_at").eq("azienda_id", S.me.user_id).order("created_at"), sb.from("client_members").select("client_id, user_id")]);
    A.persone = p.data ?? []; A.membri = m.data ?? [];
    if (S.view !== "azPersone") return;
    const cli = S.clients.filter(c => !c.archived);
    view().innerHTML = `<div class="card az"><h2>Persone</h2>
      <p class="note">Invita chi lavora con te e scegli cosa può fare. Ognuno entra con la sua email e vede solo quello che il suo ruolo permette.</p>
      <form class="az-form" id="azInvita">
        <label>Email<input name="email" type="email" required maxlength="200" placeholder="nome@azienda.it"></label>
        <label>Ruolo<select name="ruolo" style="width:100%">${Object.entries(ruoli()).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <div style="align-self:end"><button class="primary" type="submit">Manda l'invito</button></div>
        <p class="note az-wide" style="margin:0">${Object.keys(ruoli()).map(k => `${TUTTI[k]}: ${COSA[k]}`).map(esc).join(". ")}.</p>
      </form>
      ${A.persone.length ? `<div class="az-scroll"><table><tr><th>Persona</th><th>Ruolo</th>${cli.map(c => `<th style="text-align:center">${esc(c.name)}</th>`).join("")}<th></th></tr>
        ${A.persone.map(u => `<tr><td>${esc(u.name || u.email)}${u.name ? `<br><small style="color:var(--muted)">${esc(u.email)}</small>` : ""}</td>
          <td><select data-az-ruolo="${u.user_id}">${Object.entries(ruoli()).map(([k, v]) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${v}</option>`).join("")}</select></td>
          ${cli.map(c => `<td style="text-align:center">${u.role === "collaboratore" ? `<input type="checkbox" aria-label="${esc(c.name)}" data-az-mem="${u.user_id}|${c.id}" ${A.membri.some(x => x.user_id === u.user_id && x.client_id === c.id) ? "checked" : ""}>` : "–"}</td>`).join("")}
          <td><button class="az-del" data-az-togli="${u.user_id}" title="Togli l'accesso" aria-label="Togli l'accesso">✕</button></td></tr>`).join("")}</table></div>
        <p class="note">Per i collaboratori spunta i clienti su cui lavorano.</p>` : `<p class="note">Ancora nessuna persona invitata.</p>`}
    </div>`;
    const chiama = async (body) => { const r = await sb.functions.invoke("azienda", { body }); if (r.error || r.data?.error) { toast(r.data?.error ?? await errore(r)); return false; } return true; };
    $("azInvita").onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector("button"); b.disabled = true;
      if (await chiama({ azione:"invita", email:f.email, ruolo:f.ruolo })) toast("Invito mandato"); persone(); };
    view().querySelectorAll("[data-az-ruolo]").forEach(s => s.onchange = async () => { if (await chiama({ azione:"ruolo", user_id:s.dataset.azRuolo, ruolo:s.value })) toast("Ruolo salvato"); persone(); });
    view().querySelectorAll("[data-az-mem]").forEach(c => c.onchange = async () => { const [user_id, client_id] = c.dataset.azMem.split("|");
      const r = c.checked ? await sb.from("client_members").insert({ user_id, client_id }) : await sb.from("client_members").delete().eq("user_id", user_id).eq("client_id", client_id);
      if (r.error) { toast(r.error.message); persone(); } });
    view().querySelectorAll("[data-az-togli]").forEach(b => b.onclick = async () => { const u = A.persone.find(x => x.user_id === b.dataset.azTogli);
      if (!confirm(`Togliere l'accesso a ${u?.email ?? "questa persona"}? Non vedrà più nulla della tua azienda.`)) return;
      if (await chiama({ azione:"togli", user_id:b.dataset.azTogli })) toast("Accesso tolto"); persone(); });
  }

  // ---------- Conti (il titolare scrive, il commercialista legge) ----------
  async function conti(soloLettura) {
    const [f, k, cl] = await Promise.all([sb.from("az_fatture").select("*").order("data_prevista"), sb.from("client_contracts").select("*"), soloLettura ? sb.from("clients").select("id, name") : Promise.resolve({ data:null })]);
    if (f.error) return view().innerHTML = `<div class="card"><p class="note">Non riesco a leggere i conti: ${esc(f.error.message)}</p></div>`;
    A.fatture = f.data ?? []; A.contratti = k.data ?? [];
    const nomi = new Map((cl.data ?? S.clients).map(c => [c.id, c.name])), o = oggi(), anno = o.slice(0, 4);
    const da = A.fatture.filter(x => x.stato === "da_emettere"), em = A.fatture.filter(x => x.stato === "emessa"), inc = A.fatture.filter(x => x.stato === "incassata" && String(x.incassata_il ?? "").startsWith(anno));
    const somma = (l) => l.reduce((s, x) => s + Number(x.imponibile || 0), 0);
    const riga = (x) => `<tr><td class="${x.stato === "da_emettere" && x.data_prevista < o ? "az-late" : ""}">${esc(fmt(x.stato === "incassata" ? x.incassata_il : x.stato === "emessa" ? x.emessa_il : x.data_prevista))}</td>
      <td>${esc(x.cliente)}${x.descrizione ? `<br><small style="color:var(--muted)">${esc(x.descrizione)}</small>` : ""}</td><td>${esc(x.numero ?? "")}</td><td class="n">${esc(eur(x.imponibile))}</td>
      ${soloLettura ? "" : `<td class="n">${x.stato === "da_emettere" ? `<button data-az-emessa="${x.id}">Emessa</button>` : x.stato === "emessa" ? `<button data-az-incassata="${x.id}">Incassata</button>` : ""} <button class="az-del" data-az-delf="${x.id}" title="Elimina" aria-label="Elimina la fattura">✕</button></td>`}</tr>`;
    const tabella = (l, vuoto) => l.length ? `<div class="az-scroll"><table><tr><th>Data</th><th>Cliente</th><th>N.</th><th class="n">Imponibile</th>${soloLettura ? "" : "<th></th>"}</tr>${l.map(riga).join("")}</table></div>` : `<p class="note">${vuoto}</p>`;
    view().innerHTML = `<div class="card az"><h2>Conti</h2>
      <p class="note">${soloLettura ? "Contratti, fatture da emettere e incassi dell'azienda. Accesso in sola lettura." : "Le fatture da emettere, quelle emesse e gli incassi. Il tuo commercialista li vede in sola lettura dal suo accesso."}</p>
      <div class="az-tot"><div><b>${esc(eur(somma(da)))}</b><span>da emettere</span></div><div><b>${esc(eur(somma(em)))}</b><span>emesse, da incassare</span></div><div><b>${esc(eur(somma(inc)))}</b><span>incassato nel ${anno}</span></div></div>
      ${soloLettura ? "" : `<form class="az-form" id="azFatt">
        <label>Cliente<input name="cliente" required maxlength="160" list="azCli" placeholder="nome del cliente"><datalist id="azCli">${S.clients.map(c => `<option value="${esc(c.name)}">`).join("")}</datalist></label>
        <label>Imponibile €<input name="imponibile" inputmode="decimal" required placeholder="es. 480"></label>
        <label>Da emettere il<input name="data_prevista" type="date" required value="${o}"></label>
        <label class="az-wide">Descrizione (facoltativa)<input name="descrizione" maxlength="500"></label>
        <div class="az-wide"><button class="primary" type="submit">Aggiungi la fattura da emettere</button></div></form>`}
      <h3>Da emettere</h3>${tabella(da, "Niente da emettere.")}
      <h3>Emesse, da incassare</h3>${tabella(em, "Nessuna fattura in attesa di incasso.")}
      <h3>Incassi del ${anno}</h3>${tabella(inc.slice().reverse(), "Ancora nessun incasso quest'anno.")}
      <h3>Contratti</h3>${A.contratti.length ? `<div class="az-scroll"><table><tr><th>Cliente</th><th>Servizi</th><th class="n">€ al mese</th><th>Inizio</th><th>Rinnovo</th></tr>
        ${A.contratti.map(c => `<tr><td>${esc(nomi.get(c.client_id) ?? "")}</td><td>${esc(c.servizi ?? "")}</td><td class="n">${c.prezzo_mese != null ? esc(eur(c.prezzo_mese)) : ""}</td><td>${esc(fmt(c.inizio))}</td><td>${esc(fmt(c.rinnovo))}</td></tr>`).join("")}</table></div>` : `<p class="note">Nessun contratto registrato.</p>`}
    </div>`;
    if (soloLettura) return;
    $("azFatt").onsubmit = async (e) => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)), imp = Number(String(x.imponibile).replace(/\./g, "").replace(",", "."));
      if (!(imp >= 0) || !isFinite(imp)) return toast("L'imponibile deve essere un numero");
      const { error } = await sb.from("az_fatture").insert({ cliente:x.cliente.trim(), client_id:S.clients.find(c => c.name === x.cliente.trim())?.id ?? null, imponibile:imp, data_prevista:x.data_prevista, descrizione:x.descrizione.trim() || null });
      if (error) return toast(error.message); toast("Fattura aggiunta"); conti(false); };
    view().querySelectorAll("[data-az-emessa]").forEach(b => b.onclick = async () => { const n = prompt("Numero della fattura (facoltativo)") ?? ""; const { error } = await sb.from("az_fatture").update({ stato:"emessa", emessa_il:o, numero:n.trim().slice(0, 40) || null }).eq("id", b.dataset.azEmessa); if (error) return toast(error.message); conti(false); });
    view().querySelectorAll("[data-az-incassata]").forEach(b => b.onclick = async () => { const { error } = await sb.from("az_fatture").update({ stato:"incassata", incassata_il:o }).eq("id", b.dataset.azIncassata); if (error) return toast(error.message); toast("Segnata come incassata"); conti(false); });
    view().querySelectorAll("[data-az-delf]").forEach(b => b.onclick = async () => { if (!confirm("Eliminare questa fattura dall'elenco? Non si può annullare.")) return; const { error } = await sb.from("az_fatture").delete().eq("id", b.dataset.azDelf); if (error) return toast(error.message); conti(false); });
  }

  // ---------- Registro: ore e attività per cliente ----------
  async function registro() {
    A.mese ??= oggi().slice(0, 7);
    const da = new Date(A.mese + "-01T00:00:00"), a = new Date(da); a.setMonth(a.getMonth() + 1);
    const [ore, att, pp] = await Promise.all([
      sb.from("time_entries").select("client_id, user_id, inizio, fine, nota").gte("inizio", da.toISOString()).lt("inizio", a.toISOString()).not("fine", "is", null).limit(5000),
      sb.from("tasks").select("client_id, user_id, titolo, quando, fatto").eq("fatto", true).gte("quando", da.toISOString()).lt("quando", a.toISOString()).limit(2000),
      sb.from("profiles").select("user_id, email, name"),
    ]);
    if (S.view !== "azRegistro") return;
    const chi = new Map((pp.data ?? []).map(p => [p.user_id, p.name || String(p.email ?? "").split("@")[0]])); chi.set(S.me.user_id, "io");
    const mio = new Set(S.clients.map(c => c.id)), righe = new Map();
    for (const t of ore.data ?? []) { if (!mio.has(t.client_id)) continue; const h = (new Date(t.fine) - new Date(t.inizio)) / 36e5; if (!(h > 0)) continue;
      const k = t.client_id + "|" + t.user_id, r = righe.get(k) ?? { client_id:t.client_id, user_id:t.user_id, ore:0, att:0 }; r.ore += h; righe.set(k, r); }
    for (const t of att.data ?? []) { if (!t.client_id || !mio.has(t.client_id)) continue; const k = t.client_id + "|" + t.user_id, r = righe.get(k) ?? { client_id:t.client_id, user_id:t.user_id, ore:0, att:0 }; r.att++; righe.set(k, r); }
    const lista = [...righe.values()].sort((x, y) => nomeCli(x.client_id).localeCompare(nomeCli(y.client_id)) || y.ore - x.ore);
    const tot = lista.reduce((s, r) => s + r.ore, 0), hh = (n) => n.toLocaleString("it-IT", { minimumFractionDigits:1, maximumFractionDigits:1 });
    view().innerHTML = `<div class="card az"><h2>Registro</h2>
      <p class="note">Ore lavorate e attività concluse su ogni cliente, per persona. Le ore arrivano dal pulsante “Avvia ore” nella scheda del cliente.</p>
      <div class="az-form"><label>Mese<input type="month" id="azMese" value="${A.mese}"></label><div style="align-self:end"><button id="azCsv">Scarica CSV</button></div></div>
      <div class="az-tot"><div><b>${hh(tot)} h</b><span>ore del mese</span></div><div><b>${lista.reduce((s, r) => s + r.att, 0)}</b><span>attività concluse</span></div><div><b>${new Set(lista.map(r => r.client_id)).size}</b><span>clienti seguiti</span></div></div>
      ${lista.length ? `<div class="az-scroll"><table><tr><th>Cliente</th><th>Persona</th><th class="n">Ore</th><th class="n">Attività</th></tr>
        ${lista.map(r => `<tr><td>${esc(nomeCli(r.client_id))}</td><td>${esc(chi.get(r.user_id) ?? "")}</td><td class="n">${hh(r.ore)}</td><td class="n">${r.att}</td></tr>`).join("")}</table></div>` : `<p class="note">Niente registrato in questo mese.</p>`}
    </div>`;
    $("azMese").onchange = (e) => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { A.mese = e.target.value; registro(); } };
    $("azCsv").onclick = () => { const q = (s) => `"${String(s ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`; // niente formule nei fogli
      const csv = "\ufeff" + ["cliente;persona;ore;attivita", ...lista.map(r => [q(nomeCli(r.client_id)), q(chi.get(r.user_id) ?? ""), r.ore.toFixed(2).replace(".", ","), r.att].join(";"))].join("\r\n");
      const u = URL.createObjectURL(new Blob([csv], { type:"text/csv;charset=utf-8" })), l = document.createElement("a"); l.href = u; l.download = `registro-${A.mese}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  }

  // ---------- Approvatore: le richieste dell'azienda ----------
  async function richieste() {
    const { data, error } = await sb.from("approvazioni").select("titolo, tipo, stato, created_at, risposto_il, token, approvatore_nome").order("created_at", { ascending:false }).limit(100);
    const ST = { in_attesa:"Da approvare", approvata:"Approvata", rifiutata:"Rifiutata", modifiche:"Chieste modifiche" };
    view().innerHTML = `<div class="card az"><h2>Richieste di approvazione</h2>
      ${error || !S.me?.azienda_id ? `<p class="note">Questo accesso non è collegato a nessuna azienda. Chiedi a chi ti ha invitato.</p>` : (data ?? []).length ? `<div class="az-scroll"><table><tr><th>Richiesta</th><th>Stato</th><th>Del</th><th></th></tr>
        ${data.map(x => `<tr><td>${esc(x.titolo)}</td><td>${esc(ST[x.stato] ?? x.stato)}</td><td>${esc(fmt(x.created_at))}</td><td class="n">${/^[0-9a-f-]{36}$/i.test(String(x.token)) ? `<a href="documento.html?d=${encodeURIComponent(x.token)}">${x.stato === "in_attesa" ? "Apri e rispondi" : "Apri"}</a>` : ""}</td></tr>`).join("")}</table></div>` : `<p class="note">Nessuna richiesta per ora.</p>`}</div>`;
  }

  // ---------- Virginia: attivazione a mano delle versioni ----------
  const VERS = { "":"Social (prova o base)", social:"Social", solo:"Solo", commerciali_linkedin:"Commerciali + LinkedIn", completa:"Completa" };
  function aziende() {
    if (S.me?.role !== "admin" || S.view !== "team" || view().querySelector("#azVers")) return;
    const tit = (S.profiles ?? []).filter(p => p.role === "titolare"); if (!tit.length) return;
    const card = document.createElement("div"); card.className = "card az"; card.id = "azVers"; card.style.marginBottom = "16px";
    card.innerHTML = `<h3 style="margin-top:0">Aziende e versioni</h3><p class="note">La versione e il numero di clienti di ogni azienda li attivi tu a mano. Aura Completa non ha pagamento online.</p>
      <div class="az-scroll"><table><tr><th>Azienda</th><th>Versione</th><th>Clienti</th><th>Prova fino al</th></tr>${tit.map(p => `<tr><td>${esc(p.agenzia_nome || p.name || p.email)}<br><small style="color:var(--muted)">${esc(p.email)}</small></td>
        <td><select data-az-vers="${p.user_id}">${Object.entries(VERS).map(([k, v]) => `<option value="${k}" ${(p.versione ?? "") === k ? "selected" : ""}>${v}</option>`).join("")}</select></td>
        <td><select data-az-max="${p.user_id}">${[["", "Senza limite"], ["3", "Fino a 3"], ["10", "Fino a 10"], ["25", "Fino a 25"], ["50", "Fino a 50"]].map(([k, v]) => `<option value="${k}" ${String(p.clienti_max ?? "") === k ? "selected" : ""}>${v}</option>`).join("")}</select></td><td>${esc(fmt(p.prova_fino))}</td></tr>`).join("")}</table></div>`;
    view().prepend(card);
    card.querySelectorAll("[data-az-vers]").forEach(s => s.onchange = async () => { const { error } = await sb.rpc("imposta_versione", { p_user:s.dataset.azVers, p_versione:s.value || null });
      if (error) return toast(error.message); const p = S.profiles.find(x => x.user_id === s.dataset.azVers); if (p) p.versione = s.value || null; toast("Versione salvata"); });
    // Tetto di clienti attivi del piano Social (3, 10, 25, 50): lo imposta solo l'amministratore, il controllo sta nel database.
    card.querySelectorAll("[data-az-max]").forEach(s => s.onchange = async () => { const n = s.value ? Number(s.value) : null; const { error } = await sb.rpc("imposta_clienti_max", { p_user:s.dataset.azMax, p_max:n });
      if (error) return toast(error.message); const p = S.profiles.find(x => x.user_id === s.dataset.azMax); if (p) p.clienti_max = n; toast("Piano salvato"); });
  }
  new MutationObserver(() => aziende()).observe($("view"), { childList:true });

  // ---------- aggancio al menu ----------
  const VOCI = [["azPersone", "Persone", persone], ["azConti", "Conti", () => conti(false)], ["azRegistro", "Registro", registro]];
  const nav = $("nav"), bottoni = VOCI.map(([v, nome]) => { const b = document.createElement("button"); b.dataset.v = v; b.textContent = nome; b.style.display = "none"; nav?.appendChild(b); b.onclick = () => { S.view = v; render(); }; return b; });
  const comm = document.createElement("button"); comm.textContent = "Commerciale"; comm.style.display = "none"; comm.onclick = () => { location.href = "contatti.html"; }; nav?.appendChild(comm);
  const li = document.createElement("button"); li.textContent = "LinkedIn"; li.style.display = "none"; li.onclick = () => { location.href = "linkedin.html"; }; nav?.appendChild(li);
  const orig = render;
  render = function () {
    const tit = titolare();
    const tli = titolareLi();
    bottoni.forEach(b => b.style.display = tit || (tli && b.dataset.v === "azPersone") ? "" : "none"); comm.style.display = tit || tli ? "" : "none";
    li.style.display = tit || tli || S.me?.role === "admin" ? "" : "none";
    if (commercialistaAz() || approvatore()) { // accessi che vedono una sola pagina
      document.body.classList.add("az-solo"); document.body.classList.remove("hm-on");
      view().innerHTML = `<div class="card"><p class="note">Carico…</p></div>`;
      return commercialistaAz() ? conti(true) : richieste();
    }
    const voce = VOCI.find(x => x[0] === S.view);
    if (voce && (tit || (tli && voce[0] === "azPersone"))) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === S.view));
      view().innerHTML = `<div class="card"><p class="note">Carico…</p></div>`;
      return voce[2]();
    }
    orig();
  };
  let giri = 0; const pronto = setInterval(() => { giri++; if (S.me) { clearInterval(pronto); if (titolare() || titolareLi() || commercialistaAz() || approvatore() || S.me.role === "admin") render(); } if (giri > 60) clearInterval(pronto); }, 500);
})();
