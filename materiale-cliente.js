// INVIA MATERIALE (05/12/2026): il cliente manda foto, video e indicazioni per i prossimi post.
// Post 1, Post 2… (se ne aggiunge quanti vuole), ognuno con i suoi file e le sue note.
// I file vanno direttamente nella cartella del cliente; Virginia riceve un avviso e i file arrivano anche su Drive.
(function () {
  if (!document.getElementById("tabs")) return;
  const css = document.createElement("style");
  css.textContent = `
    .mt-card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:14px; margin:0 0 14px; }
    .mt-card h3 { margin:0 0 10px; font-size:17px; display:flex; align-items:center; gap:8px; }
    .mt-card h3 .x { margin-left:auto; border:0; background:none; color:var(--muted); font-size:13px; text-decoration:underline; cursor:pointer; }
    .mt-drop { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; border:2px dashed #cfc7b8; border-radius:14px; padding:18px 10px; text-align:center; cursor:pointer; color:var(--muted); background:#faf8f4; }
    .mt-drop b { color:var(--ink); font-size:15px; }
    .mt-drop.su { border-color:#13294B; background:#eef3fb; }
    .mt-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(84px,1fr)); gap:8px; margin:10px 0 0; }
    .mt-th { position:relative; aspect-ratio:1; border-radius:10px; overflow:hidden; background:#eee; }
    .mt-th img, .mt-th video { width:100%; height:100%; object-fit:cover; display:block; }
    .mt-th .tolgo { position:absolute; top:4px; right:4px; width:24px; height:24px; border-radius:50%; border:0; background:rgba(0,0,0,.6); color:#fff; font-size:15px; line-height:24px; padding:0; cursor:pointer; }
    .mt-th .vid { position:absolute; left:5px; bottom:4px; color:#fff; font-size:12px; text-shadow:0 1px 3px #000; }
    .mt-th .bar { position:absolute; left:0; bottom:0; height:4px; background:#25D366; width:0; transition:width .2s; }
    .mt-th.ok::after { content:"✓"; position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(19,41,75,.35); color:#fff; font-size:26px; }
    .mt-th.ko { outline:3px solid #c0392b; }
    .mt-card textarea { width:100%; box-sizing:border-box; min-height:84px; margin:10px 0 0; padding:10px 12px; border:1px solid var(--line); border-radius:12px; font:inherit; font-size:15px; resize:vertical; }
    .mt-add { width:100%; padding:12px; border:1px dashed #b9b2a4; border-radius:14px; background:transparent; font-size:15px; cursor:pointer; margin:0 0 14px; }
    .mt-send { width:100%; padding:15px; border:0; border-radius:14px; background:#13294B; color:#fff; font-size:16px; font-weight:700; cursor:pointer; }
    .mt-send:disabled { opacity:.6; }
    .mt-msg { margin:10px 0 0; font-size:14px; }
    .mt-ok { text-align:center; padding:26px 14px; background:#eef8f0; border:1px solid #bfe3c6; border-radius:16px; margin:0 0 14px; }
    .mt-storico h4 { margin:22px 0 8px; font-size:15px; }
    .mt-riga { background:#fff; border:1px solid var(--line); border-radius:12px; padding:10px 12px; margin:0 0 8px; font-size:14px; }
    .mt-riga .st { float:right; font-size:12px; padding:2px 8px; border-radius:10px; background:#ebe6dc; }
  `;
  document.head.appendChild(css);

  const tabs = document.getElementById("tabs");
  const tb = document.createElement("button"); tb.type = "button"; tb.dataset.tab = "mat"; tb.textContent = "📤 Invia materiale";
  tabs.appendChild(tb);
  const vista = document.createElement("div"); vista.id = "vMat"; vista.hidden = true;
  document.getElementById("vPub").after(vista);
  tabs.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { vista.hidden = b.dataset.tab !== "mat"; }));
  tb.onclick = () => {
    tabs.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === tb));
    ["vApp", "vProg", "vPub"].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; });
    vista.hidden = false; window.scrollTo(0, 0);
    if (!M.posts.length) nuovoPost();
    disegna(); storico();
  };

  const M = { posts: [], invio: null, busy: false, fatto: false };
  const post = (b) => fetch(FN, { method: "POST", headers, body: JSON.stringify({ t: token, c: CLI, ...b }) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Non riesco a salvare, riprova"); return j; });
  const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  function nuovoPost() { M.posts.push({ files: [], nota: "" }); }

  function disegna() {
    if (M.fatto) {
      vista.innerHTML = `<div class="mt-ok"><div style="font-size:34px">✅</div><h3 style="margin:6px 0">Ricevuto, grazie!</h3>
        <p class="muted" style="margin:0 0 14px">Virginia ha ricevuto l'avviso e inizia a lavorarci.</p>
        <button type="button" class="mt-add" id="mtAncora" style="margin:0">Invia altro materiale</button></div><div class="mt-storico" id="mtStorico"></div>`;
      document.getElementById("mtAncora").onclick = () => { M.fatto = false; M.posts = []; M.invio = null; nuovoPost(); disegna(); storico(); };
      storico(); return;
    }
    vista.innerHTML = `<p class="muted" style="margin:6px 0 14px">Mandaci foto, video e indicazioni per i prossimi post. Se hai materiale per più post, aggiungi un post per ognuno.</p>` +
      M.posts.map((p, i) => `<div class="mt-card" data-i="${i}">
        <h3>Post ${i + 1}${M.posts.length > 1 ? `<button type="button" class="x" data-tolgo-post="${i}">Rimuovi</button>` : ""}</h3>
        <label class="mt-drop" data-drop="${i}"><input type="file" accept="image/*,video/*" multiple hidden data-file="${i}">
          <span style="font-size:26px">📷</span><b>Aggiungi foto o video</b><span style="font-size:13px">Tocca qui${matchMedia("(hover:hover)").matches ? " o trascina i file" : ""}</span></label>
        <div class="mt-grid">${p.files.map((f, k) => `<div class="mt-th ${f.stato === "ok" ? "ok" : f.stato === "ko" ? "ko" : ""}" title="${esc(f.file.name)} · ${kb(f.file.size)}">
            ${f.file.type.startsWith("video") ? `<video src="${f.url}#t=0.5" muted playsinline preload="metadata"></video><span class="vid">▶ video</span>` : `<img src="${f.url}" alt="">`}
            ${M.busy ? "" : `<button type="button" class="tolgo" data-tolgo="${i}:${k}" aria-label="Togli">×</button>`}<span class="bar" style="width:${f.perc || 0}%"></span></div>`).join("")}</div>
        <textarea data-nota="${i}" placeholder="Cosa vuoi comunicare? Date, testi da inserire, richieste particolari…">${esc(p.nota)}</textarea>
      </div>`).join("") +
      `<button type="button" class="mt-add" id="mtAltro">＋ Aggiungi un altro post</button>
       ${(typeof UTENTE !== "undefined" && UTENTE) ? "" : `<input id="mtNome" maxlength="80" placeholder="Il tuo nome" value="${esc(document.getElementById("name")?.value ?? "")}" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--line);border-radius:12px;font:inherit;margin:0 0 10px">`}
       <button type="button" class="mt-send" id="mtInvia" ${M.busy ? "disabled" : ""}>${M.busy ? "Invio in corso…" : "Invia a Virginia"}</button>
       <div class="mt-msg" id="mtMsg"></div><div class="mt-storico" id="mtStorico"></div>`;
    vista.querySelectorAll("[data-file]").forEach(inp => inp.onchange = () => { aggiungi(+inp.dataset.file, inp.files); inp.value = ""; });
    vista.querySelectorAll("[data-drop]").forEach(z => {
      z.ondragover = (e) => { e.preventDefault(); z.classList.add("su"); };
      z.ondragleave = () => z.classList.remove("su");
      z.ondrop = (e) => { e.preventDefault(); z.classList.remove("su"); aggiungi(+z.dataset.drop, e.dataTransfer.files); };
    });
    vista.querySelectorAll("[data-tolgo]").forEach(b => b.onclick = (e) => { e.preventDefault(); const [i, k] = b.dataset.tolgo.split(":").map(Number); URL.revokeObjectURL(M.posts[i].files[k].url); M.posts[i].files.splice(k, 1); disegna(); });
    vista.querySelectorAll("[data-tolgo-post]").forEach(b => b.onclick = () => { M.posts.splice(+b.dataset.tolgoPost, 1); disegna(); });
    vista.querySelectorAll("[data-nota]").forEach(t => t.oninput = () => { M.posts[+t.dataset.nota].nota = t.value; });
    const altro = document.getElementById("mtAltro"); if (altro) altro.onclick = () => { nuovoPost(); disegna(); vista.querySelector(`.mt-card[data-i="${M.posts.length - 1}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); };
    const inv = document.getElementById("mtInvia"); if (inv) inv.onclick = invia;
  }

  function aggiungi(i, lista) {
    for (const file of lista) {
      if (!/^(image|video)\//.test(file.type)) continue;
      M.posts[i].files.push({ file, url: URL.createObjectURL(file), perc: 0, stato: "" });
    }
    disegna();
  }

  const msg = (t, err) => { const m = document.getElementById("mtMsg"); if (m) { m.style.color = err ? "#c0392b" : "var(--muted)"; m.textContent = t; } };

  function carica(url, f) {
    return new Promise((ok, no) => {
      const x = new XMLHttpRequest();
      x.open("PUT", url);
      x.setRequestHeader("Content-Type", f.file.type || "application/octet-stream");
      x.upload.onprogress = (e) => { if (e.lengthComputable) { f.perc = Math.round(e.loaded / e.total * 100); const el = vista.querySelectorAll(".mt-th .bar")[f.__idx]; if (el) el.style.width = f.perc + "%"; } };
      x.onload = () => (x.status >= 200 && x.status < 300) ? ok() : no(new Error(x.status === 413 ? "File troppo grande" : "Caricamento non riuscito"));
      x.onerror = () => no(new Error("Connessione interrotta"));
      x.send(f.file);
    });
  }

  async function invia() {
    if (M.busy) return;
    const pieni = M.posts.filter(p => p.files.length || p.nota.trim());
    if (!pieni.length) { msg("Aggiungi almeno una foto, un video o una nota.", true); return; }
    M.busy = true; disegna(); msg("Preparo il caricamento…");
    try {
      const tutti = []; M.posts.forEach((p, i) => p.files.forEach(f => { if (f.stato !== "ok") tutti.push({ f, numero: i + 1 }); }));
      let idx = 0; M.posts.forEach(p => p.files.forEach(f => { f.__idx = idx++; }));
      if (tutti.length) {
        const r = await post({ materiale: "url", invio: M.invio ?? undefined, files: tutti.map(x => ({ nome: x.f.file.name, tipo: x.f.file.type, numero: x.numero })) });
        M.invio = r.invio;
        let fatti = 0, errori = 0;
        const coda = tutti.map((x, k) => ({ ...x, u: r.files[k] }));
        const lavora = async () => {
          while (coda.length) {
            const x = coda.shift();
            if (!x.u?.url) { x.f.stato = "ko"; errori++; continue; }
            try { await carica(x.u.url, x.f); x.f.stato = "ok"; x.f.path = x.u.path; fatti++; }
            catch (e) { x.f.stato = "ko"; x.f.errore = e.message; errori++; }
            msg(`Caricati ${fatti} di ${tutti.length}…`);
          }
        };
        await Promise.all([lavora(), lavora(), lavora()]);
        if (errori) { M.busy = false; disegna(); msg(`${errori} file non caricati (bordo rosso). Tocca "Invia a Virginia" per riprovare, oppure toglili.`, true); return; }
      }
      if (!M.invio) { const r0 = await post({ materiale: "url", files: [] }); M.invio = r0.invio; }
      const nome = document.getElementById("mtNome")?.value?.trim() || document.getElementById("name")?.value?.trim() || "";
      try { if (nome) localStorage.setItem("approva_nome", nome); } catch {}
      await post({ materiale: "invia", invio: M.invio, nome, posts: M.posts.map((p, i) => ({ numero: i + 1, nota: p.nota, files: p.files.filter(f => f.path).map(f => ({ path: f.path, nome: f.file.name, tipo: f.file.type, peso: f.file.size })) })) });
      M.posts.forEach(p => p.files.forEach(f => URL.revokeObjectURL(f.url)));
      M.busy = false; M.fatto = true; disegna();
    } catch (e) {
      M.busy = false; disegna(); msg(e.message || "Qualcosa non è andato, riprova.", true);
    }
  }

  async function storico() {
    const box = document.getElementById("mtStorico"); if (!box) return;
    try {
      const r = await fetch(token ? `${FN}?t=${encodeURIComponent(token)}` : `${FN}?c=${encodeURIComponent(CLI ?? "")}`, { headers });
      const j = await r.json(); const lista = j.materiali ?? [];
      if (!lista.length) { box.innerHTML = ""; return; }
      const stato = { nuovo: "Ricevuto", in_lavoro: "In lavorazione", usato: "Usato in un post" };
      box.innerHTML = `<h4>Già inviati</h4>` + lista.slice(0, 20).map(m => {
        const foto = (m.files ?? []).filter(f => String(f.tipo).startsWith("image")).length, vid = (m.files ?? []).filter(f => String(f.tipo).startsWith("video")).length;
        const d = new Date(m.created_at).toLocaleDateString("it-IT", { day: "numeric", month: "long" });
        return `<div class="mt-riga"><span class="st">${stato[m.stato] ?? "Ricevuto"}</span><b>${d} · Post ${m.numero}</b><br>
          <span class="muted">${[foto && foto + " foto", vid && vid + " video"].filter(Boolean).join(", ") || "solo note"}${m.nota ? " · " + esc(String(m.nota).slice(0, 90)) : ""}</span></div>`;
      }).join("");
    } catch { box.innerHTML = ""; }
  }

  // apertura diretta: link?...&v=materiale
  if (new URLSearchParams(location.search).get("v") === "materiale") setTimeout(() => tb.click(), 1200);
})();
