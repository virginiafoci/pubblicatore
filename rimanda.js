// Aura - RIMANDA IN APPROVAZIONE (23/12/2026)
// Nella dashboard di Virginia e di Nico compare il riquadro "Modifiche richieste dai clienti" con i post
// in "da rivedere" e la nota del cliente. Fatte le modifiche, "Rimanda in approvazione" rimette il post
// da approvare e manda subito al referente del cliente il WhatsApp con il link (modello aura_nuovi_post).
// Lo stesso vale per il pulsante "Rimanda al cliente" della pagina Approvazioni.
// Il messaggio parte dalla funzione "whatsapp" sul server: numero e testo vengono dal database, mai dalla pagina.
(function () {
  const css = document.createElement("style");
  css.textContent = `#rmBox{margin:0 0 16px;padding:14px 16px;border-radius:16px;background:#fff1ea;border:1px solid #f3c3ab}
    #rmBox h3{margin:0 0 8px;font-size:16px}
    #rmBox .rm{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid #f3d6c7}
    #rmBox .rm:first-of-type{border-top:0}
    #rmBox .meta{font-size:12px;opacity:.75} #rmBox .cap{font-size:14px;margin:2px 0}
    #rmBox .nota{font-size:13px;background:#fff;border-radius:10px;padding:6px 10px;margin-top:4px}
    #rmBox .bt{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
    body.dark #rmBox{background:#3a2a22;border-color:#6b4535} body.dark #rmBox .nota{background:#2a2a2a} body.dark #rmBox .rm{border-color:#5a3d30}
    @media (max-width:700px){#rmBox .rm{grid-template-columns:1fr} #rmBox .bt{justify-content:flex-start}}`;
  document.head.appendChild(css);

  const puo = () => ["admin", "collaboratore"].includes(S.me?.role);
  const quando = (iso) => new Date(iso).toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  async function rimanda(id, btn) {
    const p = S.posts.find(x => x.id === id); if (!p) return;
    if (btn) { btn.disabled = true; btn.textContent = "Invio…"; }
    const { error } = await sb.from("posts").update({ status: "da_approvare", rimandato_at: new Date().toISOString() }).eq("id", id);
    if (error) { if (btn) { btn.disabled = false; btn.textContent = "Rimanda in approvazione"; } return toast(error.message); }
    let msg = "Rimandato in approvazione";
    try {
      const { data, error: e2 } = await sb.functions.invoke("whatsapp", { body: { azione: "invia", client_id: p.client_id, tipo: "nuovi", da: "rimanda" } });
      if (e2) { let m = e2.message; try { m = (await e2.context.json()).error ?? m; } catch (_) {} throw new Error(m); }
      msg += data?.ok ? (data.saltato ? ": il cliente era già stato avvisato pochi minuti fa" : " e cliente avvisato su WhatsApp") : `, ma il WhatsApp non è partito: ${data?.errore ?? "errore"}`;
    } catch (e) { msg += `, ma il WhatsApp non è partito: ${e.message}`; }
    toast(msg); loadAll();
  }

  function disegna() {
    if (S.view !== "home" || !puo()) return;
    const view = $("view"), grid = view?.querySelector(".hm-grid");
    if (!grid || view.querySelector("#rmBox")) return;
    const lst = S.posts.filter(p => p.status === "da_rivedere").sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
    if (!lst.length) return;
    const box = document.createElement("div"); box.id = "rmBox";
    box.innerHTML = `<h3>Modifiche richieste dai clienti (${lst.length})</h3>` + lst.map(p => `<div class="rm">
      <div><div class="meta">${esc(clientOf(p.client_id)?.name ?? "")} · esce ${esc(quando(p.scheduled_at))}</div>
        <div class="cap">${esc((p.caption_instagram || p.caption_facebook || "").split("\n")[0].slice(0, 140))}</div>
        ${p.client_note ? `<div class="nota">💬 ${esc(p.client_note)}</div>` : ""}</div>
      <div class="bt"><button class="sm" data-rm-open="${p.id}">Apri e modifica</button><button class="sm primary" data-rm-go="${p.id}">Rimanda in approvazione</button></div></div>`).join("");
    grid.before(box);
    box.querySelectorAll("[data-rm-open]").forEach(b => b.onclick = () => { const p = S.posts.find(x => x.id === b.dataset.rmOpen); if (p) { S.client = p.client_id; openEditor(p); } });
    box.querySelectorAll("[data-rm-go]").forEach(b => b.onclick = () => rimanda(b.dataset.rmGo, b));
  }

  // il pulsante "Rimanda al cliente" della pagina Approvazioni fa la stessa cosa (stato + WhatsApp)
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-resend]"); if (!b || !puo()) return;
    e.preventDefault(); e.stopImmediatePropagation(); rimanda(b.dataset.resend, b);
  }, true);

  new MutationObserver(() => disegna()).observe(document.body, { childList: true, subtree: true });

  // EDITOR (23/12/2026): se modifichi un post che era da approvare o da rivedere e lo salvi come "Programmato",
  // prima di tutto Aura chiede cosa fare: rimetterlo in approvazione (e avvisare il cliente su WhatsApp)
  // oppure programmarlo senza approvazione (poi arriva la solita domanda sul cliente giusto).
  const css2 = document.createElement("style");
  css2.textContent = `#rmDlg{width:min(560px,94vw);border:none;border-radius:22px;padding:26px 24px 20px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.3);background:var(--card,#fff);color:var(--ink)}
    #rmDlg::backdrop{background:rgba(20,18,30,.55)}
    #rmDlg h3{font-size:22px;margin:0 0 6px} #rmDlg .q{font-size:15px;color:var(--muted);margin:0 0 12px;line-height:1.45}
    #rmDlg .nota{font-size:14px;background:rgba(127,127,127,.12);border-radius:12px;padding:10px 12px;margin:0 0 16px;text-align:left}
    #rmDlg .btns{display:flex;flex-direction:column;gap:8px}
    #rmDlg .btns button{font-size:15px;padding:12px 18px;border-radius:14px}
    #rmDlg .si{background:#b4540f;color:#fff;border-color:#b4540f;font-weight:700}
    #rmDlg .no{background:transparent}`;
  document.head.appendChild(css2);
  const dlg = document.createElement("dialog"); dlg.id = "rmDlg"; document.body.appendChild(dlg);

  function chiedi(p) {
    const cli = clientOf(p.client_id)?.name ?? "il cliente";
    const rivedere = p.status === "da_rivedere";
    dlg.innerHTML = `<h3>${rivedere ? "Il cliente aveva chiesto una modifica" : "Questo post è in attesa di approvazione"}</h3>
      <p class="q">Vuoi rimetterlo in approvazione (con o senza WhatsApp a ${esc(cli)}) oppure programmarlo senza approvazione?</p>
      ${p.client_note ? `<div class="nota"><b>Nota del cliente:</b> ${esc(p.client_note)}</div>` : ""}
      <div class="btns"><button type="button" class="si" id="rmSi">Sì, rimetti in approvazione e manda il WhatsApp</button>
        <button type="button" id="rmNoWa">Sì, rimetti in approvazione senza WhatsApp</button>
        <button type="button" id="rmProg">Programma senza richiesta di approvazione</button>
        <button type="button" class="no" id="rmAnn">Annulla, torna al post</button></div>`;
    return new Promise((res) => {
      const done = (v) => { dlg.close(); res(v); };
      $("rmSi").onclick = () => done("rimanda");
      $("rmNoWa").onclick = () => done("rimanda_muto");
      $("rmProg").onclick = () => done("programma");
      $("rmAnn").onclick = () => done("annulla");
      dlg.oncancel = (e) => { e.preventDefault(); done("annulla"); };
      dlg.showModal(); $("rmAnn").focus();
    });
  }

  const prevSave = save;
  save = async function (asCopy = false) {
    const ed = S.editing;
    if (asCopy || !ed || !["da_approvare", "da_rivedere"].includes(ed.status) || $("pStatus").value !== "programmato") return prevSave(asCopy);
    const scelta = await chiedi(ed);
    if (scelta === "annulla") return toast("Non ho salvato nulla");
    if (scelta === "programma") {
      // la domanda vecchia ("programmarlo comunque?") e' gia' stata fatta qui: la salto
      const oc = window.confirm;
      window.confirm = (m) => String(m).startsWith("Il cliente aveva chiesto modifiche") ? true : oc.call(window, m);
      try { return await prevSave(false); } finally { window.confirm = oc; }
    }
    // rimetti in approvazione: salvo le modifiche come "da approvare", poi avviso il cliente
    $("pStatus").value = "da_approvare";
    await prevSave(false);
    const { data: ora } = await sb.from("posts").select("status").eq("id", ed.id).maybeSingle();
    if (ora?.status !== "da_approvare") return;   // salvataggio non riuscito: il messaggio d'errore l'ha gia' mostrato l'editor
    // senza WhatsApp: non segno la data di rinvio, cosi' nemmeno l'invio automatico lo conta come "nuovo"
    if (scelta === "rimanda_muto") { toast("Rimesso in approvazione, senza WhatsApp"); return loadAll(); }
    await sb.from("posts").update({ rimandato_at: new Date().toISOString() }).eq("id", ed.id);
    let msg = "Rimesso in approvazione";
    try {
      const { data, error } = await sb.functions.invoke("whatsapp", { body: { azione: "invia", client_id: ed.client_id, tipo: "nuovi", da: "rimanda" } });
      if (error) { let m = error.message; try { m = (await error.context.json()).error ?? m; } catch (_) {} throw new Error(m); }
      msg += data?.ok ? (data.saltato ? ": il cliente era già stato avvisato pochi minuti fa" : " e cliente avvisato su WhatsApp") : `, ma il WhatsApp non è partito: ${data?.errore ?? "errore"}`;
    } catch (e) { msg += `, ma il WhatsApp non è partito: ${e.message}`; }
    toast(msg); loadAll();
  };

  // PUBBLICA SUBITO (24/12/2026): accanto a "Salva" nell'editor. Mette l'orario di adesso, stato "Programmato",
  // salva (con le solite domande: cliente giusto, eventuale approvazione) e fa partire subito il giro di pubblicazione.
  const salvaBtn = document.getElementById("btnSave");
  if (salvaBtn && !document.getElementById("btnOra")) {
    const ora = document.createElement("button"); ora.id = "btnOra"; ora.type = "button"; ora.textContent = "Pubblica subito";
    ora.style.cssText = "background:#16a34a;color:#fff;border-color:#16a34a;font-weight:700";
    salvaBtn.before(ora, document.createTextNode(" "));
    ora.onclick = async () => {
      const adesso = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date()).replace(" ", "T");
      $("pWhen").value = adesso; $("pWhen").dispatchEvent(new Event("change", { bubbles: true }));
      $("pStatus").value = "programmato"; $("pStatus").dispatchEvent(new Event("change", { bubbles: true }));
      ora.disabled = true;
      try {
        await save(false);
        if ($("dlg").open || $("pStatus").value !== "programmato") return;   // non salvato, oppure rimesso in approvazione
        toast("Pubblicazione in corso: tra un minuto controlla lo stato nel calendario");
        await fn("azioni", { azione: "pubblica_ora" }).catch(() => toast("Salvato: uscirà entro 5 minuti"));
        setTimeout(loadAll, 60000);
      } finally { ora.disabled = false; }
    };
  }

  // CLIENTI SENZA FACEBOOK/INSTAGRAM (24/12/2026): account "solo TikTok" (tt_) o "solo LinkedIn" (li_).
  // Nell'editor tolgo e blocco Facebook e Instagram, così il post non prova a uscire su una pagina che non esiste.
  function soloAltri() {
    const a = S.accounts.find(x => x.id === $("pAccount")?.value);
    const solo = !!a && /^(tt_|li_)/.test(String(a.page_id ?? ""));
    ["pFb", "pIg"].forEach(id => { const el = document.getElementById(id); if (!el) return;
      if (solo) { el.checked = false; el.disabled = true; el.title = "Questo cliente non ha Facebook o Instagram collegati"; } else { el.disabled = false; el.title = ""; } });
  }
  document.getElementById("pAccount")?.addEventListener("change", () => setTimeout(soloAltri, 0));
  const dlgEd = document.getElementById("dlg");
  if (dlgEd) new MutationObserver(() => { if (dlgEd.open) setTimeout(soloAltri, 50); }).observe(dlgEd, { attributes: true, attributeFilter: ["open"] });
})();
