// Lingua del cliente (27/12/2026): nella scheda di ogni cliente si sceglie la lingua della sua pagina di approvazione
// e dei messaggi che riceve (WhatsApp ed email). Chi approva non ha un account, quindi la lingua è del cliente, non della persona.
// Scrive solo il campo clients.lingua ("it" oppure "en"), con i permessi di chi è entrato.
(() => {
  const team = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  function metti() {
    const card = document.querySelector(".sc-card"); if (!card || !team()) return;
    const c = S.clients.find(x => x.id === S.client); if (!c) return;
    const gia = card.querySelector("#lgCli");
    if (gia && gia.dataset.c === c.id) return;
    gia?.remove();
    const box = document.createElement("div"); box.id = "lgCli"; box.dataset.c = c.id; box.style.cssText = "margin-top:12px;padding-top:10px;border-top:1px solid var(--line)";
    box.innerHTML = `<label style="display:flex;gap:8px;align-items:center;margin:0">Lingua del cliente
      <select id="lgCliSel" style="width:auto;flex:1"><option value="it">Italiano</option><option value="en">Inglese</option></select></label>
      <p class="note" style="margin:6px 0 0">Lingua della pagina di approvazione e dei messaggi a questo cliente</p>`;
    // Avviso dei documenti da approvare (27/12/2026): subito su WhatsApp, oppure prima per mail e WhatsApp solo come sollecito.
    // I messaggi WhatsApp hanno un costo per invio, la mail no. Scrive solo il campo clients.approva_canale.
    const riga = document.createElement("div"); riga.style.cssText = "margin-top:10px";
    riga.innerHTML = `<label style="display:flex;gap:8px;align-items:center;margin:0">Documenti da approvare
      <select id="cnCliSel" style="width:auto;flex:1"><option value="whatsapp">Subito su WhatsApp</option><option value="mail">Prima mail, poi WhatsApp</option></select></label>
      <p class="note" style="margin:6px 0 0">Con "Prima mail" il messaggio WhatsApp parte solo come sollecito, se serve</p>`;
    box.appendChild(riga);
    const cn = riga.querySelector("#cnCliSel");
    sb.from("clients").select("approva_canale").eq("id", c.id).maybeSingle().then(({ data }) => { cn.value = data?.approva_canale === "mail" ? "mail" : "whatsapp"; });
    cn.onchange = async () => {
      const v = cn.value === "mail" ? "mail" : "whatsapp";
      const { error } = await sb.from("clients").update({ approva_canale: v }).eq("id", c.id);
      if (error) return toast(error.message);
      toast("Scelta salvata");
    };
    card.appendChild(box);
    const sel = box.querySelector("#lgCliSel"); sel.value = c.lingua === "en" ? "en" : "it";
    sel.onchange = async () => {
      const v = sel.value === "en" ? "en" : "it";
      const { error } = await sb.from("clients").update({ lingua: v }).eq("id", c.id);
      if (error) { sel.value = c.lingua === "en" ? "en" : "it"; return toast(error.message); }
      c.lingua = v; toast("Lingua salvata");
    };
  }
  let attesa = null;
  const prova = () => { clearTimeout(attesa); attesa = setTimeout(metti, 150); };
  const avvia = () => { const aside = document.querySelector("aside"); if (!aside) return; new MutationObserver(prova).observe(aside, { childList: true, subtree: true }); prova(); };
  avvia();
})();
