// Aura - CLIENTI PUBBLICATI A MANO (02/12/2026, casella pubblicato/programmato 04/12/2026)
// Per i clienti di cui non abbiamo l'accesso alla pagina (es. Croce Bianca): i post si preparano in Aura,
// il cliente li approva dal link, ma non escono da soli. Restano "approvati, da pubblicare a mano"
// e da qui copi testo e foto e li segni come pubblicati. Il link si può mandare direttamente su WhatsApp.
(function () {
  STATI.approvato = "approvato, da pubblicare a mano";
  const css = document.createElement("style");
  css.textContent = `.s-approvato{background:#e3f1fb}
    .mn-box{margin:0 0 16px} .mn-box label{display:flex;gap:8px;align-items:center;font-size:14px}
    .mn-post{display:grid;grid-template-columns:90px minmax(0,1fr) auto;gap:12px;align-items:start;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card);margin-bottom:10px}
    .mn-post .cap{white-space:pre-wrap;font-size:13px;max-height:140px;overflow:auto}
    .mn-post .col{display:grid;gap:6px}`;
  document.head.appendChild(css);

  const cli = () => S.clients.find(c => c.id === S.client);
  const manual = () => !!cli()?.pubblica_a_mano;
  const waText = (url) => `Ciao! Qui trovi i prossimi post di ${cli()?.name ?? ""} da guardare: ${url}\n\nPer ognuno puoi approvarlo oppure scrivermi cosa cambiare. Grazie!`;

  function enhance() {
    if (S.view !== "approvazioni" || !S.client || !isAdmin()) return;
    const view = $("view"); if (!view || view.querySelector("#mnBox")) return;
    const card = view.querySelector(".card"); if (!card) return;
    const box = document.createElement("div"); box.id = "mnBox"; box.className = "mn-box";
    box.innerHTML = `<label><input type="checkbox" id="mnTog" ${manual() ? "checked" : ""}> Questo cliente lo pubblico io a mano (i post approvati non escono da soli)</label>`;
    card.after(box);
    $("mnTog").onchange = async (e) => {
      const v = e.target.checked;
      const { error } = await sb.from("clients").update({ pubblica_a_mano: v }).eq("id", S.client);
      if (error) { e.target.checked = !v; return toast(error.message); }
      cli().pubblica_a_mano = v; toast(v ? "Da ora i post approvati restano da pubblicare a mano" : "Pubblicazione automatica riattivata"); render();
    };
    if (manual()) {
      const ps = clientPosts().filter(p => p.status === "approvato").sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
      const sec = document.createElement("div");
      sec.innerHTML = `<h3>Approvati, da pubblicare a mano (${ps.length})</h3>` + (ps.map(p => {
        const cap = p.caption_facebook || p.caption_instagram || "";
        return `<div class="mn-post"><div>${thumbOf(p)}</div>
          <div><div class="meta">${new Date(p.scheduled_at).toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "medium", timeStyle: "short" })}${p.approved_by ? ` · approvato da ${esc(p.approved_by)}` : ""}</div>
            <div class="cap">${esc(cap)}</div>${p.client_note ? `<div class="note-c">💬 ${esc(p.client_note)}</div>` : ""}</div>
          <div class="col"><button class="sm" data-mcopy="${p.id}">Copia testo</button>
            ${(p.images || []).map((u, i) => `<a class="sm" href="${esc(pub(u))}" target="_blank" rel="noopener" download>${isVideo(u) ? "Video" : "Foto"} ${i + 1}</a>`).join("")}
            <button class="sm primary" data-mdone="${p.id}">Segna pubblicato</button></div></div>`;
      }).join("") || `<p class="note">Nessun post approvato in attesa di pubblicazione.</p>`);
      view.appendChild(sec);
      sec.querySelectorAll("[data-mcopy]").forEach(b => b.onclick = async () => {
        const p = S.posts.find(x => x.id === b.dataset.mcopy);
        try { await navigator.clipboard.writeText(p.caption_facebook || p.caption_instagram || ""); toast("Testo copiato"); } catch { toast("Non riesco a copiare"); }
      });
      sec.querySelectorAll("[data-mdone]").forEach(b => b.onclick = async () => {
        const { error } = await sb.from("posts").update({ status: "pubblicato", published_at: new Date().toISOString() }).eq("id", b.dataset.mdone);
        if (error) return toast(error.message); toast("Segnato come pubblicato"); loadAll();
      });
    }
  }

  // pulsante WhatsApp accanto a "Copia link" appena il link viene creato
  new MutationObserver(() => {
    const out = document.getElementById("lOut"), url = document.getElementById("lUrl")?.value;
    if (!out || !url || out.querySelector("#lWa")) return;
    const a = document.createElement("a"); a.id = "lWa"; a.className = "sm primary"; a.target = "_blank"; a.rel = "noopener";
    a.href = "https://wa.me/?text=" + encodeURIComponent(waText(url)); a.textContent = "Invia su WhatsApp";
    document.getElementById("lCopy")?.after(" ", a);
  }).observe(document.body, { childList: true, subtree: true });


  // CASELLA "PUBBLICATO / PROGRAMMATO DA ME" (04/12/2026)
  // Solo per i clienti pubblicati a mano (es. Croce Bianca) e solo per l'amministratrice:
  // nell'elenco post, accanto a ogni post, una casella da spuntare quando il post e' stato
  // pubblicato o programmato a mano su Facebook/Instagram. Spuntata -> stato "pubblicato";
  // tolta la spunta -> torna "approvato, da pubblicare a mano". Aura non pubblica nulla da sola.
  const ck = document.createElement("style");
  ck.textContent = `.mn-flag{display:flex;gap:6px;align-items:center;font-size:12px;margin:0;padding:6px 8px;border-radius:10px;background:#eef6ee;border:1px solid #cfe6cf;white-space:nowrap;cursor:pointer}
    .mn-flag.on{background:#d9f2dc;border-color:#8fd19a;font-weight:600}`;
  document.head.appendChild(ck);
  function flagBoxes() {
    if (!S.client || !manual() || !isAdmin()) return;
    document.querySelectorAll('#view .post [data-a="edit"][data-id]').forEach(btn => {
      const col = btn.parentElement; if (!col || col.querySelector(".mn-flag")) return;
      const p = S.posts.find(x => x.id === btn.dataset.id); if (!p) return;
      const on = p.status === "pubblicato";
      const lab = document.createElement("label");
      lab.className = "mn-flag" + (on ? " on" : "");
      lab.title = "Spunta quando l'hai pubblicato o programmato tu a mano";
      lab.innerHTML = `<input type="checkbox" ${on ? "checked" : ""}> Pubblicato / programmato`;
      col.appendChild(lab);
      lab.querySelector("input").onchange = async (e) => {
        const v = e.target.checked;
        const when = new Date(p.scheduled_at) > new Date() ? p.scheduled_at : new Date().toISOString();
        const upd = v ? { status: "pubblicato", published_at: when, error: null } : { status: "approvato", published_at: null };
        const { error } = await sb.from("posts").update(upd).eq("id", p.id);
        if (error) { e.target.checked = !v; return toast(error.message); }
        toast(v ? "Segnato come pubblicato" : "Tolto dai pubblicati"); loadAll();
      };
    });
  }
  new MutationObserver(() => flagBoxes()).observe(document.body, { childList: true, subtree: true });

  const orig = render;
  render = function () { orig(); setTimeout(enhance, 50); };
})();
