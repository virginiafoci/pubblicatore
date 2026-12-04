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
  ck.textContent = `.hm-row .mn-flag{display:inline-flex;margin-top:6px}
    .hm-row .mn-roll{display:inline-flex;margin:6px 0 0 6px}
    .mn-flag{display:flex;gap:6px;align-items:center;font-size:12px;margin:0;padding:6px 8px;border-radius:10px;background:#eef6ee;border:1px solid #cfe6cf;white-space:nowrap;cursor:pointer}
    .mn-flag.on{background:#d9f2dc;border-color:#8fd19a;font-weight:600}
    @media (max-width:760px){
      #view .post{grid-template-columns:24px 64px minmax(0,1fr) !important}
      #view .post > .col{grid-column:1 / -1;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
      #view .post > .col > *{flex:1 1 auto}
      #view .post .cap{overflow-wrap:anywhere}
      .mn-post{grid-template-columns:70px minmax(0,1fr) !important}
      .mn-post > .col{grid-column:1 / -1;display:flex !important;flex-wrap:wrap}
    }`;
  document.head.appendChild(ck);
  function addFlag(host, p, stop) {
    if (host.querySelector(".mn-flag")) return;
    const on = p.status === "pubblicato";
    const lab = document.createElement("label");
    lab.className = "mn-flag" + (on ? " on" : "");
    lab.title = "Spunta quando l'hai pubblicato o programmato tu a mano";
    lab.innerHTML = `<input type="checkbox" ${on ? "checked" : ""}> Pubblicato / programmato`;
    if (stop) lab.addEventListener("click", (e) => e.stopPropagation());
    host.appendChild(lab);
    lab.querySelector("input").onchange = async (e) => {
      const v = e.target.checked;
      const when = new Date(p.scheduled_at) > new Date() ? p.scheduled_at : new Date().toISOString();
      const upd = v ? { status: "pubblicato", published_at: when, error: null } : { status: "approvato", published_at: null };
      const { error } = await sb.from("posts").update(upd).eq("id", p.id);
      if (error) { e.target.checked = !v; return toast(error.message); }
      toast(v ? "Segnato come pubblicato" : "Tolto dai pubblicati"); loadAll();
    };
  }
  const isManualPost = (p) => !!S.clients.find(c => c.id === p.client_id)?.pubblica_a_mano;
  function flagBoxes() {
    if (typeof isAdmin !== "function" || !isAdmin()) return;
    // Elenco
    document.querySelectorAll('#view .post [data-a="edit"][data-id]').forEach(btn => {
      const p = S.posts.find(x => x.id === btn.dataset.id);
      if (p && isManualPost(p) && btn.parentElement) addFlag(btn.parentElement, p, false);
    });
    // Approvazioni
    document.querySelectorAll('#view .post [data-open]').forEach(btn => {
      const p = S.posts.find(x => x.id === btn.dataset.open);
      if (p && isManualPost(p) && btn.parentElement) addFlag(btn.parentElement, p, false);
    });
    // Dentro il post aperto (pulsante Apri)
    const dlg = document.getElementById("dlg"), note = document.getElementById("eClientNote");
    if (dlg && dlg.open && note && S.editing && isManualPost(S.editing)) {
      let box = document.getElementById("mnDlgFlag");
      if (!box) { box = document.createElement("div"); box.id = "mnDlgFlag"; box.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"; note.before(box); }
      if (box.dataset.pid !== S.editing.id) { box.innerHTML = ""; box.dataset.pid = S.editing.id; }
      addFlag(box, S.editing, false);
    } else { document.getElementById("mnDlgFlag")?.remove(); }
    // Home (anche su telefono)
    document.querySelectorAll('#view .hm-row[data-post]').forEach(row => {
      const p = S.posts.find(x => x.id === row.dataset.post);
      if (!p || !isManualPost(p)) return;
      const cell = row.children[1]; if (cell) addFlag(cell, p, true);
    });
  }
  new MutationObserver(() => {
    flagBoxes();
    const tb = document.querySelector("#view .toolbar");
    if (tb && isAdmin() && !tb.querySelector(".mn-ver")) { const v = document.createElement("span"); v.className = "note mn-ver"; v.textContent = "agg. 4/12 19:45"; v.style.cssText = "font-size:11px;opacity:.6"; tb.appendChild(v); }
  }).observe(document.body, { childList: true, subtree: true });


  // RICHIESTE DEL CLIENTE CON SPUNTA "MODIFICA FATTA" (04/12/2026)
  // Ogni riga della nota del cliente diventa una richiesta con accanto una casella (solo admin).
  // Spuntata = modifica apportata (la riga resta, barrata in verde). Si salva nella nota stessa con "✔ " davanti.
  // Il post si modifica dal pulsante "Apri": l'editor mostra le stesse richieste con le caselle.
  const rq = document.createElement("style");
  rq.textContent = `.rq-list{display:grid;gap:4px;margin-top:4px}
    .rq{display:flex;gap:8px;align-items:flex-start;margin:0;font-size:13px;cursor:pointer}
    .rq input{margin-top:3px;flex:none}
    .rq.done span{text-decoration:line-through;color:#2e7d32}
    .rq-h{font-size:12px;opacity:.75}`;
  document.head.appendChild(rq);
  const DONE = "✔ ";
  function postIdFor(el) {
    if (el.closest("#dlg")) return S.editing?.id;
    const box = el.closest(".post, .mn-post"); if (!box) return null;
    const b = box.querySelector('[data-a="edit"][data-id], [data-open], [data-mdone]');
    return b ? (b.dataset.id || b.dataset.open || b.dataset.mdone) : null;
  }
  function drawRequests(el, p) {
    const lines = String(p.client_note || "").split(/\n+/).map(l => l.trim()).filter(Boolean);
    const inDlg = !!el.closest("#dlg");
    el.dataset.rq = "1";
    el.innerHTML = `<div class="rq-h">💬 ${inDlg ? "Richieste del cliente" : "Richieste"} (${lines.filter(l => l.startsWith(DONE)).length}/${lines.length} fatte)</div>
      <div class="rq-list">${lines.map((l, i) => { const d = l.startsWith(DONE); return `<label class="rq ${d ? "done" : ""}"><input type="checkbox" data-rqi="${i}" ${d ? "checked" : ""}><span>${esc(d ? l.slice(DONE.length) : l)}</span></label>`; }).join("")}</div>`;
    el.querySelectorAll("[data-rqi]").forEach(cb => cb.onchange = async () => {
      const i = +cb.dataset.rqi, l = lines[i].startsWith(DONE) ? lines[i].slice(DONE.length) : lines[i];
      lines[i] = cb.checked ? DONE + l : l;
      const note = lines.join("\n");
      const { error } = await sb.from("posts").update({ client_note: note }).eq("id", p.id);
      if (error) { cb.checked = !cb.checked; return toast(error.message); }
      p.client_note = note; const sp = S.posts.find(x => x.id === p.id); if (sp) sp.client_note = note;
      if (S.editing?.id === p.id) S.editing.client_note = note;
      toast(cb.checked ? "Modifica segnata come fatta" : "Modifica da fare");
      document.querySelectorAll(".note-c[data-rq]").forEach(n => { if (postIdFor(n) === p.id) drawRequests(n, p); });
    });
  }
  function requests() {
    if (!isAdmin()) return;
    document.querySelectorAll(".note-c:not([data-rq])").forEach(el => {
      const id = postIdFor(el); const p = id && (S.posts.find(x => x.id === id) || (S.editing?.id === id ? S.editing : null));
      if (p && p.client_note) drawRequests(el, p);
    });
  }
  new MutationObserver(() => requests()).observe(document.body, { childList: true, subtree: true });


  // SALVA NEL RULLINO (04/12/2026)
  // Sul telefono i link "Foto/Video" e il pulsante "Salva nel rullino" aprono il menu Condividi del telefono
  // (su iPhone: "Salva immagine" / "Salva video"), cosi' i file finiscono nel Rullino e non in File/Download.
  const media = {};
  const nameOf = (u, i) => decodeURIComponent(String(u).split("/").pop().split("?")[0]) || ("aura-" + i);
  async function fileFor(url, i) {
    if (media[url]) return media[url];
    const r = await fetch(url); const b = await r.blob();
    return (media[url] = new File([b], nameOf(url, i), { type: b.type || (isVideo(url) ? "video/mp4" : "image/jpeg") }));
  }
  const canShareFiles = () => !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([""], "x.jpg", { type: "image/jpeg" })] }));
  async function saveToRoll(urls, btn) {
    if (!canShareFiles()) { urls.forEach(u => window.open(u, "_blank")); return; }
    const label = btn ? btn.textContent : "";
    try {
      if (btn) btn.textContent = "Preparo…";
      const files = await Promise.all(urls.map((u, i) => fileFor(u, i)));
      if (btn) btn.textContent = label;
      await navigator.share({ files });
    } catch (e) {
      if (btn) btn.textContent = label;
      if (e && e.name === "AbortError") return;
      // dopo il download il telefono a volte chiede un secondo tocco: i file ormai sono pronti
      toast("File pronti: tocca di nuovo per salvarli nel rullino");
    }
  }
  // link Foto/Video gia' presenti (sezione da pubblicare a mano)
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[download]");
    if (!a || !canShareFiles() || !/\/storage\/v1\/object\/public\/media\//.test(a.href)) return;
    e.preventDefault(); saveToRoll([a.href], a);
  }, true);
  // pulsante "Salva nel rullino" in Elenco e in Home, per tutti i post con foto o video (solo admin)
  function rollButtons() {
    if (typeof isAdmin !== "function" || !isAdmin()) return;
    const add = (host, p, stop) => {
      if (!host || host.querySelector(".mn-roll") || !(p.images || []).length) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "sm mn-roll";
      b.textContent = (p.images.length > 1 ? `Salva ${p.images.length} file` : (isVideo(p.images[0]) ? "Salva video" : "Salva foto")) + " nel rullino";
      b.onclick = (e) => { if (stop) e.stopPropagation(); saveToRoll(p.images.map(pub), b); };
      host.appendChild(b);
    };
    document.querySelectorAll('#view .post [data-a="edit"][data-id]').forEach(btn => {
      const p = S.posts.find(x => x.id === btn.dataset.id); if (p) add(btn.parentElement, p, false);
    });
    document.querySelectorAll('#view .hm-row[data-post]').forEach(row => {
      const p = S.posts.find(x => x.id === row.dataset.post); if (p && isManualPost(p)) add(row.children[1], p, true);
    });
  }
  new MutationObserver(() => rollButtons()).observe(document.body, { childList: true, subtree: true });

  const orig = render;
  render = function () { orig(); setTimeout(enhance, 50); };
})();
