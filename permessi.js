// RUOLI E AUTORIZZAZIONI PER PERSONA (27/12/2026)
// Per ogni collaboratore si sceglie la mansione (grafico, copy...) e cosa può fare sui post:
// creare e modificare, mandare al cliente, programmare e pubblicare, eliminare.
// La scheda compare in Team (per l'amministratore) e in Persone (per il titolare di un'azienda).
// Qui si disegna soltanto: chi può cambiare cosa lo decide il database (funzione imposta_permessi),
// e il rispetto delle autorizzazioni sui post lo controlla il database, non questa pagina.
(() => {
  const MANSIONI = ["Social media manager", "Grafico", "Copy", "Video", "Account", "Altro"];
  const PROFILI = {
    responsabile: { nome:"Responsabile", crea:true, invia:true, pubblica:true, elimina:true },
    editor: { nome:"Editor", crea:true, invia:true, pubblica:true, elimina:false },
    autore: { nome:"Autore", crea:true, invia:false, pubblica:false, elimina:false },
    lettura: { nome:"Solo lettura", crea:false, invia:false, pubblica:false, elimina:false },
  };
  const VOCI = [["crea", "Crea e modifica"], ["invia", "Manda al cliente"], ["pubblica", "Programma e pubblica"], ["elimina", "Elimina"]];
  const quale = (p) => Object.keys(PROFILI).find(k => VOCI.every(([v]) => PROFILI[k][v] === p[v])) ?? "";
  let giro = 0;

  async function disegna() {
    const v = $("view"); if (!v || !S.me) return;
    const admin = S.me.role === "admin" && S.view === "team", tit = S.me.role === "titolare" && S.view === "azPersone";
    if (!admin && !tit) return;
    if (v.querySelector("#prCard")) return;
    const mio = ++giro;
    let persone = [];
    if (admin) persone = (S.profiles ?? []).filter(p => p.role === "collaboratore" && !p.azienda_id);
    else { const { data } = await sb.from("profiles").select("user_id, email, name, role").eq("azienda_id", S.me.user_id).eq("role", "collaboratore"); persone = data ?? []; }
    if (mio !== giro || v.querySelector("#prCard") || !persone.length) return;
    const { data: righe } = await sb.from("permessi_persona").select("*").in("user_id", persone.map(p => p.user_id));
    if (mio !== giro || v.querySelector("#prCard")) return;
    const di = (id) => (righe ?? []).find(r => r.user_id === id) ?? { mansione:"", crea:true, invia:true, pubblica:true, elimina:true };
    const card = document.createElement("div"); card.className = "card"; card.id = "prCard"; card.style.marginTop = "16px";
    card.innerHTML = `<h3 style="margin-top:0">Ruoli e autorizzazioni</h3>
      <p class="note">Per ogni collaboratore scegli la mansione e cosa può fare sui post. Chi non può programmare prepara le bozze, e le fai uscire tu.</p>
      <div style="overflow-x:auto"><table><tr><th>Persona</th><th>Mansione</th><th>Profilo</th>${VOCI.map(([, t]) => `<th style="text-align:center">${t}</th>`).join("")}</tr>
      ${persone.map(u => { const p = di(u.user_id); return `<tr data-pr="${u.user_id}"><td data-nt>${esc(u.name || u.email)}</td>
        <td><select data-pr-m style="width:auto"><option value="">Non indicata</option>${MANSIONI.map(m => `<option ${p.mansione === m ? "selected" : ""}>${m}</option>`).join("")}</select></td>
        <td><select data-pr-p style="width:auto">${Object.entries(PROFILI).map(([k, x]) => `<option value="${k}" ${quale(p) === k ? "selected" : ""}>${x.nome}</option>`).join("")}<option value="" ${quale(p) ? "" : "selected"}>Su misura</option></select></td>
        ${VOCI.map(([k, t]) => `<td style="text-align:center"><input type="checkbox" data-pr-v="${k}" aria-label="${t}" ${p[k] ? "checked" : ""}></td>`).join("")}</tr>`; }).join("")}</table></div>`;
    v.appendChild(card);
    card.querySelectorAll("tr[data-pr]").forEach(tr => {
      const leggi = () => Object.fromEntries(VOCI.map(([k]) => [k, tr.querySelector(`[data-pr-v="${k}"]`).checked]));
      const salva = async () => {
        const x = leggi();
        const { error } = await sb.rpc("imposta_permessi", { p_user:tr.dataset.pr, p_mansione:tr.querySelector("[data-pr-m]").value || null, p_crea:x.crea, p_invia:x.invia, p_pubblica:x.pubblica, p_elimina:x.elimina });
        if (error) return toast(error.message);
        tr.querySelector("[data-pr-p]").value = quale(x); toast("Autorizzazioni salvate");
      };
      tr.querySelector("[data-pr-m]").onchange = salva;
      tr.querySelector("[data-pr-p]").onchange = (e) => { const pr = PROFILI[e.target.value]; if (!pr) return; VOCI.forEach(([k]) => tr.querySelector(`[data-pr-v="${k}"]`).checked = pr[k]); salva(); };
      tr.querySelectorAll("[data-pr-v]").forEach(c => c.onchange = () => {
        // senza "crea e modifica" le altre voci non hanno senso: si spengono insieme
        if (c.dataset.prV === "crea" && !c.checked) VOCI.forEach(([k]) => tr.querySelector(`[data-pr-v="${k}"]`).checked = false);
        if (c.dataset.prV !== "crea" && c.checked) tr.querySelector('[data-pr-v="crea"]').checked = true;
        salva();
      });
    });
  }
  let attesa = null;
  const prova = () => { clearTimeout(attesa); attesa = setTimeout(disegna, 200); };
  const avvia = () => { const v = $("view"); if (!v) return; new MutationObserver(prova).observe(v, { childList:true }); prova(); };
  avvia();
})();
