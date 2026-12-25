// Aura - WHATSAPP AUTOMATICO (03/12/2026)
// Pannello in Approvazioni (solo admin): stato del numero, chiave di accesso, modelli di messaggio,
// invio di prova, invio manuale al referente del cliente e interruttore dell'invio automatico.
// Tutto passa dalla funzione "whatsapp" sul server: la chiave non torna mai nella pagina.
(function () {
  const css = document.createElement("style");
  css.textContent = `#waAuto{margin-top:18px;padding-top:14px;border-top:1px solid var(--line,#e5e5e5)}
    #waAuto .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;align-items:end;margin:8px 0}
    #waAuto label{font-size:12px;display:grid;gap:3px;margin:0}
    #waAuto table{width:100%;font-size:13px;border-collapse:collapse;margin:6px 0}
    #waAuto td,#waAuto th{padding:4px 6px;border-bottom:1px solid var(--line,#eee);text-align:left}
    #waAuto .ok{color:#1d7a46} #waAuto .ko{color:#b5432d} #waAuto .muted{font-size:13px}`;
  document.head.appendChild(css);

  const call = async (body) => {
    const { data, error } = await sb.functions.invoke("whatsapp", { body });
    if (error) { let m = error.message; try { m = (await error.context.json()).error ?? m; } catch (_) {} throw new Error(m); }
    return data;
  };
  const stato = { s: null, busy: false };
  const badge = (st) => ({ APPROVED: "✅ approvato", PENDING: "⏳ in revisione", REJECTED: "❌ rifiutato", PAUSED: "⏸ in pausa" }[st] ?? st);

  async function carica() {
    if (stato.busy) return; stato.busy = true;
    try { stato.s = await call({ azione: "stato" }); } catch (e) { stato.s = { errore: e.message }; }
    stato.busy = false; disegna();
  }

  function disegna() {
    const box = document.getElementById("waAuto"); if (!box) return;
    const s = stato.s;
    if (!s) { box.innerHTML = `<h3>WhatsApp automatico</h3><p class="muted">Carico…</p>`; return; }
    const cli = S.clients.find(c => c.id === S.client);
    box.innerHTML = `<h3>WhatsApp automatico</h3>
      <p class="muted">${s.numero ? `Mittente: <b>${esc(s.numero.display_phone_number)}</b> · ${esc(s.numero.verified_name ?? "")}` : s.token ? "Chiave salvata, numero non raggiungibile." : "Chiave di accesso non ancora inserita."}${s.errore ? ` · <span class="ko">${esc(s.errore)}</span>` : ""}</p>
      <form id="waTok" class="g"><label>Chiave di accesso WhatsApp (la incolli tu, non viene mai mostrata)<input name="t" type="password" autocomplete="off" placeholder="${s.token ? "già salvata: incolla per sostituirla" : "incolla qui la chiave"}"></label>
        <button class="sm primary" style="justify-self:start">Salva chiave</button></form>
      <h4 style="margin:12px 0 4px">Modelli di messaggio</h4>
      ${s.modelli?.length ? `<table><tr><th>Nome</th><th>Categoria</th><th>Lingua</th><th>Stato</th></tr>${s.modelli.map(m => `<tr><td>${esc(m.name)}</td><td>${esc(m.category)}</td><td>${esc(m.language)}</td><td>${esc(badge(m.status))}</td></tr>`).join("")}</table>` : `<p class="muted">Nessun modello letto.</p>`}
      <button class="sm" id="waCrea" ${s.token ? "" : "disabled"}>Crea i modelli di Aura (nuovi post e sollecito)</button>
      <h4 style="margin:14px 0 4px">Invio di prova</h4>
      <form id="waProva" class="g"><label>Numero WhatsApp<input name="n" placeholder="+39 333 1234567"></label>
        <label>Modello<select name="m"><option value="hello_world">hello_world (di prova Meta)</option><option value="aura_nuovi_post">aura_nuovi_post</option><option value="aura_sollecito">aura_sollecito</option></select></label>
        <button class="sm primary" style="justify-self:start" ${s.token ? "" : "disabled"}>Invia prova</button></form>
      ${cli ? `<h4 style="margin:14px 0 4px">${esc(cli.name)}</h4>
        <div class="g"><button class="sm" id="waNuovi" ${s.token ? "" : "disabled"}>Invia ora l'avviso dei post da approvare</button>
        <button class="sm" id="waSoll" ${s.token ? "" : "disabled"}>Invia ora il sollecito</button></div>` : ""}
      <label style="display:flex;gap:8px;align-items:center;margin:12px 0;font-size:14px"><input type="checkbox" id="waOn" ${s.auto ? "checked" : ""} ${s.token ? "" : "disabled"} style="width:auto">
        Invio automatico: avviso quando carichi post da approvare e sollecito nelle 24 ore prima della scadenza (tra le 9 e le 19)</label>
      ${s.log?.length ? `<h4 style="margin:12px 0 4px">Ultimi invii</h4><table><tr><th>Quando</th><th>Cliente</th><th>Tipo</th><th>Esito</th></tr>${s.log.map(l => `<tr><td>${esc(new Date(l.created_at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</td><td>${esc(l.clients?.name ?? "prova")}</td><td>${esc(l.tipo)} · ${esc(l.modello)}</td><td class="${l.ok ? "ok" : "ko"}">${l.ok ? "inviato" : esc(l.errore ?? "errore")}</td></tr>`).join("")}</table>` : ""}`;

    $("waTok").onsubmit = async (e) => {
      e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return;
      try { await call({ azione: "salva_token", token: t }); e.target.t.value = ""; toast("Chiave salvata"); carica(); } catch (er) { toast(er.message); }
    };
    $("waCrea").onclick = async () => {
      try { const r = await call({ azione: "crea_modelli" }); toast(r.res.map(x => `${x.name}: ${x.ok ? "inviato a Meta" : x.errore}`).join(" · ")); carica(); } catch (er) { toast(er.message); }
    };
    $("waProva").onsubmit = async (e) => {
      e.preventDefault();
      try { const r = await call({ azione: "prova", numero: e.target.n.value, modello: e.target.m.value }); toast(r.ok ? "Messaggio inviato" : `Non inviato: ${r.errore}`); carica(); } catch (er) { toast(er.message); }
    };
    if ($("waNuovi")) $("waNuovi").onclick = async () => { try { const r = await call({ azione: "invia", client_id: S.client, tipo: "nuovi" }); toast(r.ok ? "Avviso inviato" : `Non inviato: ${r.errore}`); carica(); } catch (er) { toast(er.message); } };
    if ($("waSoll")) $("waSoll").onclick = async () => { try { const r = await call({ azione: "invia", client_id: S.client, tipo: "sollecito" }); toast(r.ok ? "Sollecito inviato" : `Non inviato: ${r.errore}`); carica(); } catch (er) { toast(er.message); } };
    $("waOn").onchange = async (e) => { try { await call({ azione: "salva_config", auto: e.target.checked }); toast(e.target.checked ? "Invio automatico acceso" : "Invio automatico spento"); } catch (er) { toast(er.message); e.target.checked = !e.target.checked; } };
  }

  function monta() {
    if (!isAgency() || S.view !== "approvazioni") return;
    const view = $("view"); if (!view || view.querySelector("#waAuto")) return;
    const card = view.querySelector(".card"); if (!card) return;
    const box = document.createElement("div"); box.id = "waAuto"; card.appendChild(box);
    if (stato.s) disegna(); carica();
  }
  const orig = render;
  render = function () { orig(); setTimeout(monta, 150); };
})();


// Moduli aggiuntivi di Aura (05/12/2026): li carico da qui così restano attivi
// anche se index.html viene sostituito da una copia che non li elenca.
(function () {
  const mod = ["navy.js", "veloce.js", "messaggi.js", "materiali.js", "apri.js", "pallino.js", "vetro.js", "notifiche.js", "reel-prova.js", "colori.js", "video-play.js", "rimanda.js", "tendina.js", "home-ac.js", "scheda.js", "agenzia.js", "resoconto.js", "logo.js"];
  for (const f of mod) {
    if ([...document.scripts].some(s => (s.getAttribute("src") || "").split("?")[0] === f)) continue;
    const s = document.createElement("script"); s.src = f; s.async = false; document.body.appendChild(s);
  }
})();
