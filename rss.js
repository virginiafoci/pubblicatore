// Aura - IDEE DAI SITI (feed RSS) (30/11/2026)
// Pulsante "📰 Idee" in alto: per il cliente aperto mostra gli ultimi articoli dei siti e blog che segui
// (il suo blog, testate di settore). "Crea bozza" apre un nuovo post con titolo e link già scritti.
// I testi arrivano da siti esterni: si leggono e basta, nulla viene eseguito.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    #rssDlg { width:min(760px, 96vw); max-height:88vh; border:none; border-radius:18px; padding:0; }
    #rssDlg .in { padding:18px 20px; display:grid; gap:12px; }
    #rssDlg h3 { margin:0; font-size:18px; }
    .rss-feeds { display:flex; gap:6px; flex-wrap:wrap; }
    .rss-feeds span { display:inline-flex; gap:6px; align-items:center; padding:4px 10px; border:1px solid var(--line); border-radius:99px; font-size:12.5px; }
    .rss-feeds button { border:none; background:none; cursor:pointer; padding:0; color:var(--muted); }
    .rss-add { display:flex; gap:8px; flex-wrap:wrap; } .rss-add input { flex:1; min-width:200px; }
    .rss-list { display:grid; gap:8px; max-height:52vh; overflow:auto; }
    .rss-it { display:grid; grid-template-columns: 72px minmax(0,1fr) auto; gap:10px; align-items:start; padding:10px; border:1px solid var(--line); border-radius:12px; }
    .rss-it img, .rss-it .ph { width:72px; height:72px; object-fit:cover; border-radius:8px; background:#0001; }
    .rss-it b { font-size:14px; display:block; } .rss-it small { color:var(--muted); font-size:11.5px; }
    .rss-it p { margin:4px 0 0; font-size:12.5px; color:var(--muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }`;
  document.head.appendChild(css);

  const dlg = document.createElement("dialog"); dlg.id = "rssDlg"; document.body.appendChild(dlg);
  const btn = document.createElement("button"); btn.id = "btnRss"; btn.type = "button"; btn.textContent = "📰 Idee";
  btn.title = "Ultimi articoli dei siti che segui per questo cliente";
  document.getElementById("btnNew")?.before(btn);

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : "";
  let items = [];

  async function feeds(cid) {
    const { data } = await sb.from("rss_feeds").select("id, url, nome").eq("client_id", cid).order("created_at");
    return data ?? [];
  }

  async function show() {
    const cid = S.client; const cli = S.clients.find(c => c.id === cid);
    if (!cli) return toast("Apri prima un cliente");
    dlg.innerHTML = `<div class="in"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <h3>Idee dai siti · ${esc(cli.name)}</h3><button type="button" class="sm" id="rssClose">Chiudi</button></div>
      <div class="rss-feeds" id="rssFeeds"></div>
      <div class="rss-add"><input id="rssUrl" type="url" placeholder="Indirizzo del feed RSS (es. https://sito.it/feed)"><input id="rssNome" type="text" placeholder="Nome (facoltativo)" style="max-width:180px"><button type="button" class="sm" id="rssAdd">Aggiungi</button></div>
      <p class="note" style="margin:0">Per un blog WordPress di solito il feed è l'indirizzo del sito con /feed alla fine. Per un blog Wix è /blog-feed.xml.</p>
      <div class="rss-list" id="rssList"><p class="note">Carico…</p></div></div>`;
    dlg.showModal();
    document.getElementById("rssClose").onclick = () => dlg.close();
    document.getElementById("rssAdd").onclick = add;
    await refresh(cid);
  }

  async function refresh(cid) {
    const fs = await feeds(cid);
    document.getElementById("rssFeeds").innerHTML = fs.length
      ? fs.map(f => `<span title="${esc(f.url)}">${esc(f.nome || new URL(f.url).hostname)} <button type="button" data-del="${f.id}" aria-label="Togli">✕</button></span>`).join("")
      : `<span style="border-style:dashed">Nessun sito ancora: aggiungine uno qui sotto</span>`;
    document.querySelectorAll("#rssFeeds [data-del]").forEach(b => b.onclick = async () => {
      await sb.from("rss_feeds").delete().eq("id", b.dataset.del); refresh(cid);
    });
    const list = document.getElementById("rssList");
    if (!fs.length) { list.innerHTML = ""; return; }
    list.innerHTML = `<p class="note">Leggo i siti…</p>`;
    let r;
    try { r = await fn("rss", { client_id: cid }); } catch (e) { list.innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    if (S.client !== cid || !dlg.open) return;
    items = r.articoli ?? [];
    list.innerHTML = (r.errori?.length ? `<p class="note">Non riesco a leggere: ${esc(r.errori.join(" · "))}</p>` : "") + (items.length
      ? items.map((it, i) => `<div class="rss-it">${it.immagine ? `<img src="${esc(it.immagine)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ph"></div>`}
          <div><b>${esc(it.titolo)}</b><small>${esc(it.fonte ?? "")}${it.data ? " · " + fmtDate(it.data) : ""}</small><p>${esc(it.testo ?? "")}</p></div>
          <div style="display:grid;gap:6px">${it.link ? `<a class="sm" href="${esc(it.link)}" target="_blank" rel="noopener noreferrer" style="text-align:center">Apri</a>` : ""}<button type="button" class="sm primary" data-draft="${i}">Crea bozza</button></div></div>`).join("")
      : `<p class="note">Nessun articolo trovato.</p>`);
    list.querySelectorAll("[data-draft]").forEach(b => b.onclick = () => draft(items[+b.dataset.draft]));
  }

  async function add() {
    const cid = S.client, url = document.getElementById("rssUrl").value.trim(), nome = document.getElementById("rssNome").value.trim();
    if (!url) return toast("Scrivi l'indirizzo del feed");
    const b = document.getElementById("rssAdd"); b.disabled = true;
    try {
      const t = await fn("rss", { prova: url });
      const { error } = await sb.from("rss_feeds").insert({ client_id: cid, url, nome: nome || t.titolo || null });
      if (error) throw error;
      toast(`Aggiunto: ${t.articoli} articoli trovati`);
      document.getElementById("rssUrl").value = ""; document.getElementById("rssNome").value = "";
      refresh(cid);
    } catch (e) { toast(e.message); }
    b.disabled = false;
  }

  function draft(it) {
    dlg.close();
    openEditor(null);
    $("pStatus").value = "bozza";
    const intro = (it.testo ?? "").slice(0, 220).replace(/\s+\S*$/, "");
    $("pCapFb").value = `${it.titolo}\n\n${intro}${intro ? "…" : ""}\n\n${it.link ?? ""}`.trim();
    $("pCapIg").value = `${it.titolo}\n\n${intro}${intro ? "…" : ""}\n\nLink in bio`.trim();
    try { counters(); } catch (_) {}
    toast("Bozza creata: riscrivi il testo con la voce del cliente e aggiungi una foto");
  }

  btn.onclick = show;
  const orig = render;
  render = function () { orig(); btn.style.display = S.client && S.me?.role !== "commercialista" ? "" : "none"; };
})();
