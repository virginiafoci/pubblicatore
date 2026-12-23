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
})();
