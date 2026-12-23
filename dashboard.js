// Pubblicatore - modulo DASHBOARD (Fase 1): vista Home con il riepilogo di tutti i clienti.
// Si aggancia al pannello esistente senza modificarne la logica: legge solo i dati già caricati
// da loadAll() più la tabella "autopilot" (sola lettura).
(function () {
  // pulsante Home in testa al menu
  const nav = document.getElementById("nav");
  const b = document.createElement("button");
  b.dataset.v = "home"; b.textContent = "Home";
  b.onclick = () => { S.view = "home"; S.checked.clear(); render(); };
  nav.prepend(b);
  S.view = "home";

  const css = document.createElement("style");
  css.textContent = `
    .ok-c { color:#1f7a3d; font-weight:600; }
    .hm-tw { overflow-x:auto; }
    .hm-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px; margin-bottom:16px; }
    .hm-kpi { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px; cursor:pointer; }
    .hm-kpi b { display:block; font-size:26px; }
    .hm-kpi span { font-size:12px; color:var(--muted); }
    .hm-kpi.alert b { color:var(--warn); }
    .hm-two { display:grid; grid-template-columns:1fr; gap:16px; } /* 11/12/2026: tolto l'elenco dei prossimi post, la tabella clienti prende tutta la larghezza */
    .hm-row { display:grid; grid-template-columns:92px 1fr auto; gap:10px; padding:8px 0; border-bottom:1px solid var(--line); cursor:pointer; align-items:start; }
    .hm-row:last-child { border-bottom:none; }
    .hm-when { font-size:13px; color:var(--muted); }
    .hm-cap { font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:420px; }
    tr.hm-click { cursor:pointer; } tr.hm-click:hover { background:var(--soft); }
    .hm-soon { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; }
    .hm-soon div { border:1px dashed var(--line); border-radius:10px; padding:10px; font-size:13px; color:var(--muted); }
    .hm-soon b { display:block; color:var(--ink); }
    body.hm-on aside { display:none; } body.hm-on main { grid-template-columns:1fr; }
    .hm-mesi { display:flex; gap:6px; margin:0 0 10px; } .hm-mesi button { text-transform:capitalize; }
    @media (max-width: 900px) { .hm-two { grid-template-columns:1fr; } }
  `;
  document.head.appendChild(css);

  const dayISO = (offset) => romeDay(new Date(Date.now() + offset * 864e5).toISOString());
  const goClient = (id, view) => { S.client = id; S.view = view; S.checked.clear(); render(); };

  async function vHome() {
    const today = dayISO(0), tomorrow = dayISO(1), in7 = dayISO(7);
    const monthKey = today.slice(0, 7);
    const active = S.posts.filter(p => !["pubblicato", "errore", "pausa"].includes(p.status));
    const onDay = (d) => active.filter(p => romeDay(p.scheduled_at) === d && p.status !== "bozza").length;
    const next7 = active.filter(p => p.status === "programmato" && romeDay(p.scheduled_at) >= today && romeDay(p.scheduled_at) <= in7);
    const toApprove = S.posts.filter(p => ["da_approvare", "da_rivedere"].includes(p.status));
    const errors = S.posts.filter(p => p.status === "errore");
    const badAcc = S.accounts.filter(a => a.token_ok === false);

    const kpi = (n, label, act, alert) => `<div class="hm-kpi ${alert && n ? "alert" : ""}" data-go="${act}"><b>${n}</b><span>${label}</span></div>`;
    let h = "";
    if (badAcc.length) h += `<div class="banner">⚠️ Collegamento scaduto: ${badAcc.map(a => `${esc(clientOf(a.client_id)?.name ?? "")} · ${esc(a.page_name)}`).join(", ")}. I post non usciranno finché non ricolleghi l'account.</div>`;
    if (errors.length) h += `<div class="banner">${errors.length} post in errore. Tocca la casella “In errore” per vederli.</div>`;

    h += `<div class="hm-grid">
      ${kpi(onDay(today), "post oggi", "oggi")}
      ${kpi(onDay(tomorrow), "post domani", "domani")}
      ${kpi(next7.length, "programmati nei prossimi 7 giorni", "sette")}
      ${kpi(toApprove.length, "da approvare o rivedere", "approvazioni", true)}
      ${kpi(errors.length, "in errore", "errori", true)}
      ${kpi(S.comments.length, "commenti senza risposta", "commenti", true)}
    </div><div id="hmDett"></div>`;

    const upcoming = active.filter(p => p.status !== "bozza" && new Date(p.scheduled_at) >= new Date()).slice(0, 12);
    const list = upcoming.map(p => {
      const c = clientOf(p.client_id), a = accOf(p.account_id);
      const d = romeDay(p.scheduled_at);
      const lab = d === today ? "Oggi" : d === tomorrow ? "Domani" : new Date(d + "T12:00:00").toLocaleDateString("it-IT", { weekday:"short", day:"numeric", month:"short" });
      return `<div class="hm-row" data-post="${p.id}">
        <div class="hm-when"><b>${lab}</b><br>${romeTime(p.scheduled_at)}</div>
        <div><div class="meta"><span class="dot" style="background:${esc(c?.color)}"></span> ${esc(c?.name ?? "")} · ${esc(a?.page_name ?? "")} · ${where(p)}</div>
          <div class="hm-cap">${esc((p.caption_facebook || p.caption_instagram || "").split("\n")[0])}</div></div>
        <span class="badge s-${p.status}">${STATI[p.status] ?? p.status}</span></div>`;
    }).join("") || `<p class="note">Nessun post in programma.</p>`;

    // TABELLA CLIENTI (11/12/2026): mese in corso o mese successivo, post da contratto, usciti, in programma,
    // quanti ne mancano, errori del mese e stato di tutti i collegamenti (Meta e altri canali). Uguale per Virginia e Nico.
    const mesi = [today.slice(0, 7), (() => { const [y, m] = today.slice(0, 7).split("-").map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; })()];
    const nomeMese = (k) => new Date(k + "-15T12:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const sel = window.__hmMese === 1 ? 1 : 0;
    const mk = mesi[sel];
    const { data: canali } = await sb.rpc("stato_collegamenti");
    const NOMI = { linkedin: "LinkedIn", linkedin_persona: "LinkedIn profilo", tiktok: "TikTok", threads: "Threads", google_business: "Google Business", youtube: "YouTube", telegram: "Telegram" };
    const IN_PROG = ["programmato", "approvato", "da_approvare", "da_rivedere", "in_corso"];
    const rows = S.clients.map(c => {
      const cp = S.posts.filter(p => p.client_id === c.id && romeDay(p.scheduled_at).startsWith(mk));
      const usciti = cp.filter(p => p.status === "pubblicato").length;
      const prog = cp.filter(p => IN_PROG.includes(p.status)).length;
      const err = cp.filter(p => p.status === "errore").length;
      const q = c.posts_per_month;
      const manca = q ? Math.max(q - usciti - prog, 0) : null;
      const mancaTxt = manca === null ? `<span class="note">–</span>` : manca ? `<span class="bad">${manca}</span>` : `<span class="ok-c">0</span>`;
      const accs = S.accounts.filter(a => a.client_id === c.id);
      const ids = accs.map(a => a.id);
      const probl = [];
      if (accs.some(a => a.token_ok === false)) probl.push("Meta scaduto");
      (canali ?? []).filter(x => ids.includes(x.account_id) && x.token_ok === false).forEach(x => probl.push(`${NOMI[x.channel] ?? x.channel} da ricollegare`));
      const conn = !accs.length ? `<span class="note">non collegato</span>` : probl.length ? `<span class="bad">${probl.map(esc).join("<br>")}</span>` : `<span class="ok-c">ok</span>`;
      return `<tr class="hm-click" data-client="${c.id}"><td><span class="dot" style="background:${esc(c.color)}"></span> ${esc(c.name)}</td>
        <td class="num">${q ?? `<span class="note">–</span>`}</td><td class="num">${usciti}</td><td class="num">${prog}</td><td class="num">${mancaTxt}</td>
        <td class="num">${err ? `<span class="bad">${err}</span>` : 0}</td><td>${conn}</td></tr>`;
    }).join("");

    h += `<div class="hm-two">
      <div class="card"><h3>Clienti</h3>
        <div class="hm-mesi">${mesi.map((k, i) => `<button type="button" class="sm${i === sel ? " primary" : ""}" data-mese="${i}">${nomeMese(k)}</button>`).join("")}</div>
        <div class="hm-tw"><table><tr><th>Cliente</th><th class="num" title="Post al mese previsti dal contratto">Contratto</th><th class="num" title="Post pubblicati dal primo all'ultimo giorno del mese">Usciti</th><th class="num" title="Post del mese già pronti: programmati, approvati o in approvazione">In programma</th><th class="num" title="Post ancora da preparare per arrivare al contratto">Mancano</th><th class="num" title="Post del mese andati in errore">Errori</th><th title="Stato dei collegamenti: Meta e gli altri canali">Collegamenti</th></tr>${rows || `<tr><td colspan="7" class="note">Nessun cliente.</td></tr>`}</table></div>
        <p class="note">Clicca un cliente per aprire il suo calendario.</p></div>
    </div>
    ${isAgency() ? `<div class="card" style="margin-top:16px"><h3>In arrivo nella dashboard</h3>
      <div class="hm-soon">
        <div><b>Scadenze</b>siti, domini e pagamenti</div>
        <div><b>Fatture</b>da emettere ogni mese</div>
        <div><b>Lavori</b>il registro condiviso con Nico</div>
      </div></div>` : ""}`;

    if (S.view !== "home") return; // l'utente ha cambiato vista mentre caricavo
    $("view").innerHTML = h;
    document.querySelectorAll("[data-post]").forEach(el => el.onclick = () => openEditor(S.posts.find(p => p.id === el.dataset.post)));
    document.querySelectorAll("[data-client]").forEach(el => el.onclick = () => goClient(el.dataset.client, "calendario"));
    document.querySelectorAll("[data-mese]").forEach(b => b.onclick = () => { window.__hmMese = +b.dataset.mese; vHome().catch(e => toast(e.message)); });
    // DETTAGLIO DELLE CASELLE (06/12/2026): il clic mostra qui sotto proprio le cose segnalate, di tutti i clienti
    const riga = (p) => {
      const c = clientOf(p.client_id), a = accOf(p.account_id), d = romeDay(p.scheduled_at);
      const lab = d === today ? "Oggi" : d === tomorrow ? "Domani" : new Date(d + "T12:00:00").toLocaleDateString("it-IT", { weekday:"short", day:"numeric", month:"short" });
      const motivo = p.status === "errore" && p.error ? `<div class="note bad" style="white-space:normal">${esc(String(p.error).slice(0, 160))}</div>` : p.client_note ? `<div class="note" style="white-space:normal">💬 ${esc(p.client_note)}</div>` : "";
      return `<div class="hm-row" data-dpost="${p.id}"><div class="hm-when"><b>${lab}</b><br>${romeTime(p.scheduled_at)}</div>
        <div><div class="meta"><span class="dot" style="background:${esc(c?.color)}"></span> ${esc(c?.name ?? "")} · ${esc(a?.page_name ?? "")}</div>
        <div class="hm-cap">${esc((p.caption_facebook || p.caption_instagram || "").split("\n")[0])}</div>${motivo}</div>
        <span class="badge s-${p.status}">${STATI[p.status] ?? p.status}</span></div>`;
    };
    const dett = {
      oggi: ["Post di oggi", () => active.filter(p => p.status !== "bozza" && romeDay(p.scheduled_at) === today)],
      domani: ["Post di domani", () => active.filter(p => p.status !== "bozza" && romeDay(p.scheduled_at) === tomorrow)],
      sette: ["Programmati nei prossimi 7 giorni", () => next7],
      approvazioni: ["Da approvare o rivedere", () => toApprove],
      errori: ["Post in errore", () => errors],
    };
    let aperto = null;
    const caselle = () => [...($("hmDett")?.previousElementSibling?.querySelectorAll("[data-go]") ?? [])]; // solo le 6 caselle in alto
    const mostra = (go) => {
      const box = $("hmDett");
      caselle().forEach(k => k.classList.toggle("sel", k.dataset.go === go && aperto !== go));
      if (aperto === go) { aperto = null; box.innerHTML = ""; return; }
      aperto = go;
      if (go === "commenti") {
        const list = S.comments.slice().sort((x, y) => new Date(y.created_time) - new Date(x.created_time));
        box.innerHTML = `<div class="card" style="margin-bottom:16px"><h3>Commenti senza risposta</h3>${list.map(c => {
          const cl = clientOf(c.client_id), p = S.posts.find(x => x.id === c.post_id);
          return `<div class="hm-row" data-dcmt="${c.client_id}"><div class="hm-when">${c.platform === "instagram" ? "📸" : "📘"}<br>${new Date(c.created_time).toLocaleDateString("it-IT", { day:"numeric", month:"short" })}</div>
            <div><div class="meta"><span class="dot" style="background:${esc(cl?.color)}"></span> ${esc(cl?.name ?? "")} · <b>${esc(c.author ?? "")}</b></div>
            <div class="hm-cap" style="white-space:normal">${esc(c.message ?? "")}</div>${p ? `<div class="note">sotto: ${esc((p.caption_facebook || p.caption_instagram || "").slice(0, 60))}…</div>` : ""}</div>
            <span class="badge">Rispondi</span></div>`; }).join("") || `<p class="note">Nessun commento da gestire.</p>`}</div>`;
        box.querySelectorAll("[data-dcmt]").forEach(el => el.onclick = () => { S.client = el.dataset.dcmt; S.view = "commenti"; S.checked.clear(); render(); });
      } else {
        const [tit, f] = dett[go]; const list = f().slice().sort((x, y) => new Date(x.scheduled_at) - new Date(y.scheduled_at));
        box.innerHTML = `<div class="card" style="margin-bottom:16px"><h3>${tit} (${list.length})</h3>${list.map(riga).join("") || `<p class="note">Niente da mostrare.</p>`}</div>`;
        box.querySelectorAll("[data-dpost]").forEach(el => el.onclick = () => openEditor(S.posts.find(p => p.id === el.dataset.dpost)));
      }
      box.scrollIntoView({ behavior:"smooth", block:"start" });
    };
    caselle().forEach(el => el.onclick = () => mostra(el.dataset.go));
    // gli altri pulsanti con data-go (fuori dalle caselle) aprono la loro sezione come prima
    document.querySelectorAll("[data-go]").forEach(el => { if (caselle().includes(el) || el.onclick) return; el.onclick = () => { const go = el.dataset.go; const first = go === "approvazioni" ? toApprove[0] : go === "commenti" ? S.comments[0] : null; if (first) S.client = first.client_id; S.view = go; S.checked.clear(); render(); }; });
  }

  const orig = render;
  render = function () {
    orig();
    document.body.classList.toggle("hm-on", S.view === "home");
    if (S.view === "home") vHome().catch(e => toast(e.message));
  };
  // se il pannello ha già caricato i dati prima di questo file, ridisegno subito sulla Home
  if (S.me && !document.getElementById("app").hidden) render();
})();
