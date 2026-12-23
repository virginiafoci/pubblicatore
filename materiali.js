// Aura - MATERIALI DAI CLIENTI (05/12/2026)
// Foto, video e note che i clienti inviano dal loro link ("Invia materiale"), divisi per invio e per post.
// Da qui: vedi tutto, scarichi, segni lo stato (nuovo, in lavorazione, usato) e crei un post con un tocco.
// I testi dei clienti sono dati da mostrare: sempre "escapati", mai eseguiti.
(function () {
  const X = { righe: [], filtro: "tutti", drive: null };
  const e2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BASE = window.CONFIG.SUPABASE_URL + "/storage/v1/object/public/media/";
  const url = (p) => BASE + p.split("/").map(encodeURIComponent).join("/");
  const nomeCli = (id) => (S.clients || []).find(c => c.id === id)?.name ?? "Cliente";
  const STATI = { nuovo: "Nuovo", in_lavoro: "In lavorazione", usato: "Usato" };

  const css = document.createElement("style");
  css.textContent = `
    .mx-top { display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin:0 0 12px; }
    .mx-top select { margin:0; width:auto; }
    .mx-inv { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px; margin:0 0 14px; }
    .mx-inv h3 { margin:0 0 2px; font-size:16px; }
    .mx-inv .meta { font-size:12.5px; color:var(--muted); margin:0 0 10px; }
    .mx-post { border-top:1px solid var(--line); padding:10px 0 4px; }
    .mx-post .tit { display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-weight:700; font-size:14px; }
    .mx-post .tit select { margin:0 0 0 auto; width:auto; font-size:13px; padding:4px 8px; }
    .mx-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(110px,1fr)); gap:8px; margin:8px 0; }
    .mx-grid a { position:relative; display:block; aspect-ratio:1; border-radius:10px; overflow:hidden; background:#eee; }
    .mx-grid img, .mx-grid video { width:100%; height:100%; object-fit:cover; display:block; }
    .mx-grid .v { position:absolute; left:6px; bottom:5px; color:#fff; font-size:12px; text-shadow:0 1px 3px #000; }
    .mx-nota { white-space:pre-wrap; background:rgba(19,41,75,.05); border-radius:10px; padding:8px 10px; font-size:14px; margin:6px 0; }
    .mx-az { display:flex; gap:8px; flex-wrap:wrap; margin:6px 0 4px; }
    .mx-drv { font-size:12px; color:var(--muted); }
    .mx-pill { display:inline-block; font-size:11px; padding:2px 8px; border-radius:9px; background:#25D366; color:#fff; font-weight:700; }
  `;
  document.head.appendChild(css);

  async function carica() {
    const { data, error } = await sb.from("materiali").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    X.righe = data ?? [];
    badge();
  }
  const nuovi = () => X.righe.filter(r => r.stato === "nuovo").length;
  function badge() {
    const n = nuovi();
    const b = document.getElementById("nMat"); if (b) b.innerHTML = n ? `<span class="pill">${n}</span>` : "";
    const t = document.getElementById("thMat"); if (t) t.innerHTML = n ? `<span class="pill">${n}</span>` : "";
  }

  function disegna() {
    const view = document.getElementById("view"); if (!view) return;
    const clienti = [...new Set(X.righe.map(r => r.client_id))];
    const righe = X.righe.filter(r => X.filtro === "tutti" || (X.filtro === "nuovi" ? r.stato === "nuovo" : r.client_id === X.filtro));
    const inv = new Map();
    for (const r of righe) { if (!inv.has(r.invio)) inv.set(r.invio, []); inv.get(r.invio).push(r); }
    const blocchi = [...inv.values()].map(ps => {
      ps.sort((a, b) => a.numero - b.numero);
      const p0 = ps[0];
      const quando = new Date(p0.created_at).toLocaleString("it-IT", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
      return `<div class="mx-inv"><h3>${e2(nomeCli(p0.client_id))} ${ps.some(p => p.stato === "nuovo") ? '<span class="mx-pill">nuovo</span>' : ""}</h3>
        <div class="meta">${e2(quando)}${p0.inviato_da ? " · da " + e2(p0.inviato_da) : ""}</div>` +
        ps.map(p => `<div class="mx-post"><div class="tit">Post ${p.numero}
            <select data-stato="${p.id}">${Object.entries(STATI).map(([k, t]) => `<option value="${k}"${p.stato === k ? " selected" : ""}>${t}</option>`).join("")}</select></div>
          ${p.files?.length ? `<div class="mx-grid">${p.files.map(f => String(f.tipo).startsWith("video")
            ? `<a href="${url(f.path)}" target="_blank" rel="noopener" title="${e2(f.nome)}"><video src="${url(f.path)}#t=0.5" muted playsinline preload="metadata"></video><span class="v">▶ video</span></a>`
            : `<a href="${url(f.path)}" target="_blank" rel="noopener" title="${e2(f.nome)}"><img src="${url(f.path)}" loading="lazy" decoding="async" alt=""></a>`).join("")}</div>` : ""}
          ${p.nota ? `<div class="mx-nota">${e2(p.nota)}</div>` : ""}
          <div class="mx-az">${p.files?.length ? `<button class="sm primary" data-crea="${p.id}">Crea post con questi file</button>` : ""}
            ${p.files?.length ? `<button class="sm" data-scarica="${p.id}">Scarica tutto</button>` : ""}</div>
          <div class="mx-drv">${p.drive_ok ? "Copiato su Google Drive ✓" : p.drive_errore ? "Drive: " + e2(p.drive_errore) : (p.files?.length ? "Copia su Drive in corso…" : "")}</div>
        </div>`).join("") + `</div>`;
    }).join("");
    view.innerHTML = `<div class="card"><h2 style="margin-top:0">Materiali dai clienti</h2>
        <p class="note">Foto, video e note che i clienti mandano dal loro link, nella sezione "Invia materiale".</p>
        <div class="mx-top"><select id="mxFiltro"><option value="tutti">Tutti i clienti</option><option value="nuovi"${X.filtro === "nuovi" ? " selected" : ""}>Solo nuovi</option>
          ${clienti.map(id => `<option value="${id}"${X.filtro === id ? " selected" : ""}>${e2(nomeCli(id))}</option>`).join("")}</select>
          ${X.drive && !X.drive.collegato ? `<button class="sm primary" id="mxDrive">Collega Google Drive</button><span class="note">serve una volta sola, per copiare i materiali nelle cartelle dei clienti</span>` : ""}</div></div>` +
      (blocchi || `<div class="card"><p class="note">Nessun materiale ricevuto${X.filtro !== "tutti" ? " con questo filtro" : ""}. Quando un cliente invia foto o video dal suo link, li trovi qui e ti arriva una notifica.</p></div>`);
    document.getElementById("mxFiltro").onchange = (e) => { X.filtro = e.target.value; disegna(); };
    const dr = document.getElementById("mxDrive"); if (dr) dr.onclick = () => { if (X.drive?.url) window.open(X.drive.url, "_blank"); };
    view.querySelectorAll("[data-stato]").forEach(s => s.onchange = async () => {
      await sb.functions.invoke("whatsapp", { body: { azione: "materiale_stato", id: s.dataset.stato, stato: s.value } });
      const r = X.righe.find(x => x.id === s.dataset.stato); if (r) r.stato = s.value; badge(); disegna();
    });
    view.querySelectorAll("[data-crea]").forEach(b => b.onclick = () => creaPost(b.dataset.crea, b));
    view.querySelectorAll("[data-scarica]").forEach(b => b.onclick = () => scarica(b.dataset.scarica, b));
  }

  async function creaPost(id, btn) {
    const r = X.righe.find(x => x.id === id); if (!r) return;
    btn.disabled = true; btn.textContent = "Creo il post…";
    try {
      const { data: acc } = await sb.from("accounts").select("id").eq("client_id", r.client_id).order("connected_at").limit(1).maybeSingle();
      if (!acc) throw new Error("Questo cliente non ha una pagina collegata in Aura.");
      const domani = new Date(Date.now() + 86400e3); domani.setHours(10, 0, 0, 0);
      const imgs = r.files.map(f => f.path);
      const video = r.files.some(f => String(f.tipo).startsWith("video"));
      const { data: p, error } = await sb.from("posts").insert({ client_id: r.client_id, account_id: acc.id, status: "bozza", scheduled_at: domani.toISOString(),
        images: imgs, media_kind: video && imgs.length === 1 ? "video" : "immagini", to_facebook: true, to_instagram: true,
        caption_instagram: "", caption_facebook: "" }).select("*").single();
      if (error) throw error;
      await sb.functions.invoke("whatsapp", { body: { azione: "materiale_stato", id, stato: "usato" } }); r.stato = "usato"; badge();
      S.client = r.client_id;
      if (Array.isArray(S.posts)) S.posts.push(p);
      if (typeof openEditor === "function") openEditor(p);
      disegna();
    } catch (e) { alert(e.message || "Non riesco a creare il post"); btn.disabled = false; btn.textContent = "Crea post con questi file"; }
  }

  async function scarica(id, btn) {
    const r = X.righe.find(x => x.id === id); if (!r) return;
    btn.disabled = true;
    for (const f of r.files) {
      try {
        const blob = await (await fetch(url(f.path))).blob();
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.nome || f.path.split("/").pop();
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        await new Promise(res => setTimeout(res, 400));
      } catch (_) {}
    }
    btn.disabled = false;
  }

  async function pagina() {
    const view = document.getElementById("view"); if (!view) return;
    if (!X.righe.length) view.innerHTML = `<div class="card"><p class="note">Carico i materiali…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere i materiali: ${e2(e.message)}</p></div>`; return; }
    if (!X.drive) { try { const { data } = await sb.functions.invoke("whatsapp", { body: { azione: "drive_link" } }); X.drive = data; } catch (_) {} }
    if (S.view === "materiali") disegna();
  }

  // ---------- aggancio al pannello ----------
  const nav = document.getElementById("nav");
  const btn = document.createElement("button"); btn.dataset.v = "materiali"; btn.innerHTML = 'Materiali<span id="nMat"></span>'; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "materiali"; render(); };
  const sheet = document.querySelector(".th-sheet");
  if (sheet) {
    const b2 = document.createElement("button"); b2.innerHTML = '📥 Materiali dai clienti <span id="thMat"></span>'; b2.className = "th-mat";
    b2.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "materiali"; render(); window.scrollTo({ top: 0 }); };
    sheet.insertBefore(b2, sheet.children[3] ?? null);
  }
  const orig = render;
  render = function () {
    const adm = typeof isAgency === "function" && isAgency();
    btn.style.display = adm ? "" : "none";
    const th = document.querySelector(".th-mat"); if (th) th.style.display = adm ? "" : "none";
    if (S.view === "materiali" && adm) {
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "materiali"));
      document.querySelectorAll(".th-bar button").forEach(b => b.classList.toggle("on", b.dataset.th === "altro"));
      pagina(); return;
    }
    orig();
  };
  window.auraMateriali = { nuovi: () => nuovi(), ricarica: () => carica().catch(() => null) };
  let giri = 0;
  const pronto = setInterval(() => {
    giri++;
    if (S.me && typeof isAgency === "function" && isAgency()) { clearInterval(pronto); btn.style.display = ""; carica().catch(() => null); }
    if (giri > 60) clearInterval(pronto);
  }, 500);
  setInterval(() => { if (!document.hidden && S.me && typeof isAgency === "function" && isAgency()) carica().then(() => { if (S.view === "materiali") disegna(); }).catch(() => null); }, 120000);
})();
