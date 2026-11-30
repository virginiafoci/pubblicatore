// Pubblicatore - CANALI DEL CLIENTE (30/11/2026)
// Nella colonna del cliente: stato e pulsante "Collega" per LinkedIn (pagina e profilo), Threads, Google Business e Telegram.
// Solo l'amministratore vede i pulsanti. Il link di collegamento lo prepara il server (la chiave non passa dal pannello);
// per Telegram il token del bot lo scrive l'amministratore e il server controlla che il bot possa pubblicare sul canale.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .ch-box { margin-top:10px; padding:10px 12px; border-radius:14px; border:1px solid var(--line); background:var(--card); }
    .ch-box h5 { margin:0 0 6px; font-size:13px; }
    .ch-row { display:flex; align-items:center; gap:8px; padding:5px 0; border-top:1px solid var(--line); font-size:13px; }
    .ch-row:first-of-type { border-top:none; }
    .ch-row .n { flex:1; min-width:0; } .ch-row .n small { display:block; color:var(--muted); font-size:11.5px; }
    .ch-row .ok { color:#16a34a; } .ch-row .ko { color:var(--muted); }
    .ch-tg { display:grid; gap:6px; margin-top:6px; } .ch-tg input { width:100%; }
    .ch-tg .note { margin:0; font-size:11.5px; }`;
  document.head.appendChild(css);

  const CH = [
    { k: "linkedin", t: "LinkedIn pagina", link: "linkedin_pagina" },
    { k: "linkedin_persona", t: "LinkedIn profilo", link: "linkedin_profilo", note: "profilo personale" },
    { k: "threads", t: "Threads", link: "threads", note: "l'account va prima aggiunto come tester dell'app" },
    { k: "google_business", t: "Google Business", link: "google", note: "collega in una volta tutte le schede che gestisci" },
    { k: "youtube", t: "YouTube", link: "youtube", note: "scegli il canale del cliente quando Google te lo chiede" },
    { k: "telegram", t: "Telegram", tg: true },
  ];
  const box = document.createElement("div"); box.className = "ch-box"; box.style.display = "none";
  const after = document.querySelector(".tt-conn") ?? document.getElementById("btnConnect")?.closest("p") ?? document.getElementById("accounts");
  after.after(box);

  const cache = {};
  async function status(clientId) {
    if (cache[clientId]) return cache[clientId];
    const accs = S.accounts.filter(a => a.client_id === clientId);
    const res = await Promise.all(accs.map(a => fn("azioni", { azione: "canali", account_id: a.id }).catch(() => ({ canali: [] }))));
    const m = {}; res.forEach(r => (r.canali ?? []).forEach(c => { m[c.canale] = m[c.canale] === "ok" ? "ok" : (c.ok === false ? "scaduto" : "ok"); }));
    return (cache[clientId] = m);
  }

  let tgOpen = false;
  async function draw() {
    const cli = S.clients.find(c => c.id === S.client);
    const accs = S.accounts.filter(a => a.client_id === S.client);
    if (!cli || !accs.length || !isAdmin()) { box.style.display = "none"; return; }
    box.style.display = "";
    const id = S.client;
    if (!cache[id]) box.innerHTML = `<h5>Altri canali</h5><p class="note" style="margin:0">Controllo…</p>`;
    const st = await status(id);
    if (S.client !== id) return;
    box.innerHTML = `<h5>Altri canali</h5>` + CH.map(c => {
      const s = st[c.k];
      return `<div class="ch-row"><span class="n">${c.t}<small class="${s === "ok" ? "ok" : "ko"}">${s === "ok" ? "collegato" : s === "scaduto" ? "da ricollegare" : "non collegato"}${c.note && s !== "ok" ? " · " + c.note : ""}</small></span>
        <button type="button" class="sm" data-ch="${c.k}">${s === "ok" ? "Ricollega" : "Collega"}</button></div>`;
    }).join("") + `<div id="chTg" class="ch-tg" style="display:${tgOpen ? "" : "none"}">
        <p class="note">1. Su Telegram apri @BotFather, crea un bot e copia il token. 2. Aggiungi il bot come amministratore del canale. 3. Incolla qui sotto.</p>
        <input id="chTgTok" type="password" autocomplete="off" placeholder="Token del bot">
        <input id="chTgChat" type="text" placeholder="@nomecanale">
        <button type="button" class="sm primary" id="chTgGo">Collega il canale</button></div>`;
    box.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => go(CH.find(c => c.k === b.dataset.ch), b));
    const goTg = document.getElementById("chTgGo");
    if (goTg) goTg.onclick = async () => {
      goTg.disabled = true;
      try {
        const r = await fn("azioni", { azione: "telegram_collega", client_id: id, bot_token: $("chTgTok").value, chat: $("chTgChat").value });
        toast(`Telegram collegato: ${r.canale}`); tgOpen = false; delete cache[id]; draw();
      } catch (e) { toast(e.message); goTg.disabled = false; }
      finally { const t = document.getElementById("chTgTok"); if (t) t.value = ""; }
    };
  }
  async function go(c, btn) {
    if (c.tg) { tgOpen = !tgOpen; $("chTg").style.display = tgOpen ? "" : "none"; return; }
    btn.disabled = true;
    const w = window.open("about:blank", "_blank");   // aperta subito, sennò il browser la blocca
    try {
      const { url } = await fn("azioni", { azione: "link_canale", client_id: S.client, canale: c.link });
      if (w) { w.opener = null; w.location.href = url; } else location.href = url;
      toast("Si è aperta la pagina di collegamento. Quando hai finito ricarica il pannello.");
      delete cache[S.client];
    } catch (e) { toast(e.message); w?.close(); }
    btn.disabled = false;
  }
  const origRender = render;
  render = function () { origRender(); draw(); };
  if (S.me && !document.getElementById("app").hidden) draw();
})();
