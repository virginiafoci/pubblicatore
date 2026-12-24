// Aura - DATI DELL'AGENZIA (24/12/2026)
// In Team, per chi guida l'agenzia (admin o titolare): nome dell'agenzia e numero WhatsApp.
// Li usa la pagina dei clienti per il tasto "Hai dubbi? Scrivi a ... su WhatsApp".
// Salvataggio tramite la funzione salva_agenzia: cambia solo questi due campi del proprio profilo.
(function () {
  if (window.__agenziaOn) return; window.__agenziaOn = true;
  function box() {
    const view = document.getElementById("view");
    if (!view || S.view !== "team" || !["admin", "titolare"].includes(S.me?.role) || view.querySelector("#agBox")) return;
    const d = document.createElement("div");
    d.id = "agBox"; d.className = "card"; d.style.marginBottom = "16px"; d.style.maxWidth = "720px";
    d.innerHTML = `<h3 style="margin:0 0 6px">La tua agenzia</h3>
      <p class="note" style="margin:0 0 10px">Nella pagina dei tuoi clienti il tasto WhatsApp porta a questo numero, con questo nome.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input id="agNome" placeholder="Nome che vedono i clienti (es. Virginia)" style="flex:1;min-width:180px" value="${esc(S.me?.agenzia_nome ?? "")}">
        <input id="agWa" placeholder="WhatsApp con prefisso (es. 39 333 1234567)" style="flex:1;min-width:180px" value="${esc(S.me?.agenzia_whatsapp ?? "")}">
        <button class="primary" id="agSalva">Salva</button></div>`;
    view.prepend(d);
    d.querySelector("#agSalva").onclick = async () => {
      const nome = d.querySelector("#agNome").value.trim(), whatsapp = d.querySelector("#agWa").value.replace(/\D/g, "");
      if (whatsapp && whatsapp.length < 9) return toast("Scrivi il numero con il prefisso, es. 39 e poi il cellulare");
      const { error } = await sb.rpc("salva_agenzia", { nome, whatsapp });
      if (error) return toast(error.message);
      if (S.me) { S.me.agenzia_nome = nome || null; S.me.agenzia_whatsapp = whatsapp || null; }
      toast("Dati dell'agenzia salvati");
    };
  }
  const orig = render;
  render = function () { orig.apply(this, arguments); if (S.view === "team") setTimeout(box, 0); };
})();
