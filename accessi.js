// Aura - ACCESSI DEI CLIENTI (05/12/2026)
// Pannello in Approvazioni (solo admin): le persone del cliente che possono entrare nell'app Aura
// con la loro mail e un codice. Chi non e' in elenco non riceve nessun codice.
(function () {
  const css = document.createElement("style");
  css.textContent = `#accCli{margin-top:18px;padding-top:14px;border-top:1px solid var(--line,#e5e5e5)}
    #accCli .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;align-items:end;margin:8px 0}
    #accCli label{font-size:12px;display:grid;gap:3px;margin:0}
    #accCli table{width:100%;font-size:13px;border-collapse:collapse;margin:6px 0}
    #accCli td,#accCli th{padding:5px 6px;border-bottom:1px solid var(--line,#eee);text-align:left}
    #accCli .muted{font-size:13px}`;
  document.head.appendChild(css);

  const APP = new URL("scarica.html", location.href).href;
  const stato = { righe: null, cliente: null };

  async function carica() {
    stato.cliente = S.client;
    const { data, error } = await sb.from("cliente_utenti").select("id, email, nome, created_at").eq("client_id", S.client).order("created_at");
    stato.righe = error ? [] : data;
    disegna();
  }

  function disegna() {
    const box = document.getElementById("accCli"); if (!box) return;
    const cli = S.clients.find(c => c.id === S.client);
    if (!cli) { box.innerHTML = `<h3>Accessi all'app Aura</h3><p class="muted">Scegli un cliente in alto per gestire chi può entrare.</p>`; return; }
    const r = stato.righe;
    box.innerHTML = `<h3>Accessi all'app Aura · ${esc(cli.name)}</h3>
      <p class="muted">Le persone entrano da sole: aprono il link di approvazione di ${esc(cli.name)}, scrivono nome e mail e ricevono un codice da aura@socialmediare.it. Da quel momento compaiono qui. Se togli qualcuno e non deve più rientrare, crea un link nuovo e revoca quello vecchio. Puoi anche abilitare una mail a mano qui sotto. Guida per il cliente: <a href="${APP}" target="_blank" rel="noopener">pagina Scarica Aura</a></p>
      ${r === null ? `<p class="muted">Carico…</p>` : r.length ? `<table><tr><th>Nome</th><th>Mail</th><th></th></tr>${r.map(x => `<tr><td>${esc(x.nome ?? "")}</td><td>${esc(x.email)}</td><td style="text-align:right"><button class="sm" data-acc-del="${x.id}">Togli</button></td></tr>`).join("")}</table>` : `<p class="muted">Nessuna persona abilitata per ora.</p>`}
      <form id="accAdd" class="g"><label>Nome e cognome<input name="n" placeholder="Melissa Reggiani" autocomplete="off"></label>
        <label>Mail<input name="e" type="email" placeholder="nome@azienda.it" autocomplete="off" required></label>
        <button class="sm primary" style="justify-self:start">Abilita</button></form>
      <button class="sm" id="accCopia" type="button">📋 Copia il messaggio da mandare al cliente</button>`;
    $("accAdd").onsubmit = async (e) => {
      e.preventDefault();
      const email = e.target.e.value.trim().toLowerCase(), nome = e.target.n.value.trim() || null;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("Mail non valida"); return; }
      const { error } = await sb.from("cliente_utenti").insert({ client_id: S.client, email, nome });
      if (error) { toast(/duplicate/i.test(error.message) ? "Questa mail è già abilitata" : error.message); return; }
      toast("Abilitata: ora può entrare con la sua mail"); carica();
    };
    box.querySelectorAll("[data-acc-del]").forEach(b => b.onclick = async () => {
      const x = stato.righe.find(y => y.id === b.dataset.accDel);
      if (!confirm(`Togliere l'accesso a ${x?.email}? Non potrà più entrare nell'app.`)) return;
      const { error } = await sb.from("cliente_utenti").delete().eq("id", b.dataset.accDel);
      if (error) { toast(error.message); return; } toast("Accesso tolto"); carica();
    });
    $("accCopia").onclick = async () => {
      const t = `Ciao! Da oggi i contenuti da approvare li trovi su Aura, l'app dei clienti Socialmediare. Apri il tuo link di approvazione, scrivi nome e mail e inserisci il codice che ti arriva da aura@socialmediare.it: basta farlo una volta. Puoi girare lo stesso link ai colleghi che devono approvare. Qui c'è la guida per installare l'app e attivare le notifiche: ${APP}`;
      try { await navigator.clipboard.writeText(t); toast("Messaggio copiato"); } catch (_) { prompt("Copia il messaggio:", t); }
    };
  }

  function monta() {
    if (!isAdmin() || S.view !== "approvazioni") return;
    const view = $("view"); if (!view) return;
    const card = view.querySelector(".card"); if (!card) return;
    let box = view.querySelector("#accCli");
    if (!box) { box = document.createElement("div"); box.id = "accCli"; card.appendChild(box); if (stato.cliente === S.client && stato.righe) { disegna(); return; } stato.righe = null; disegna(); carica(); return; }
    if (stato.cliente !== S.client) { stato.righe = null; disegna(); carica(); }
  }
  const orig = render;
  render = function () { orig(); setTimeout(monta, 180); };
})();
