// Aura - CENTRO NOTIFICHE (11/12/2026)
// Voce "Notifiche" nel menu con il numero di quelle da leggere. Mostra tutti gli avvisi che Aura manda al team
// (post pubblicati, errori e gli altri avvisi), anche quelli arrivati quando le notifiche del dispositivo erano spente.
// Le notifiche sono salvate dalla funzione "notifica" nella tabella notifiche; ognuno vede solo quelle del suo ruolo.
(function () {
  if (window.__notificheOn) return; window.__notificheOn = true;
  const css = document.createElement("style");
  css.textContent = `
    .nt-bar { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:0 0 12px; }
    .nt-bar .sp { flex:1; }
    .nt-day { margin:16px 0 6px; font-size:12px; font-weight:600; color:var(--muted); text-transform:capitalize; }
    .nt-row { display:flex; gap:12px; align-items:flex-start; padding:10px 12px; border-radius:12px; cursor:pointer; }
    .nt-row:hover { background:rgba(127,127,127,.08); }
    .nt-row .ic { font-size:18px; line-height:1.2; width:22px; text-align:center; }
    .nt-row .tx { flex:1; min-width:0; }
    .nt-row .tt { font-size:14px; } .nt-row .ds { font-size:13px; color:var(--muted); margin-top:2px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
    .nt-row .hr { font-size:12px; color:var(--muted); white-space:nowrap; }
    .nt-row.nuova .tt { font-weight:700; }
    .nt-row.nuova .ic::after { content:""; display:block; width:7px; height:7px; border-radius:50%; background:#d9534f; margin:4px auto 0; }`;
  document.head.appendChild(css);

  const nav = document.getElementById("nav");
  const btn = document.createElement("button");
  btn.dataset.v = "notifiche";
  btn.innerHTML = `Notifiche<span id="nNotif"></span>`;
  btn.onclick = () => { S.view = "notifiche"; S.checked?.clear?.(); render(); };
  nav?.appendChild(btn);

  let lista = [];
  let filtro = "tutte";
  const mio = () => S.me?.user_id ?? S.me?.id;
  const letta = (n) => (n.letta_da ?? []).includes(mio());

  async function carica() {
    const { data, error } = await sb.from("notifiche").select("id, created_at, titolo, testo, url, letta_da").order("created_at", { ascending: false }).limit(300);
    if (!error) lista = data ?? [];
    conta();
  }
  function conta() {
    const n = lista.filter(x => !letta(x)).length;
    const el = document.getElementById("nNotif");
    if (el) el.innerHTML = n ? `<span class="pill">${n > 99 ? "99+" : n}</span>` : "";
  }
  async function segna(ids) {
    await sb.rpc("notifiche_segna_lette", { ids: ids ?? null });
    const me = mio();
    lista.forEach(x => { if ((!ids || ids.includes(x.id)) && !letta(x)) x.letta_da = [...(x.letta_da ?? []), me]; });
    conta();
  }

  const icona = (n) => /^Errore/i.test(n.titolo) ? "⚠️" : /^Pubblicat/i.test(n.titolo) ? "✅" : /approv/i.test(n.titolo) ? "📝" : "🔔";
  const giorno = (iso) => new Date(iso).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" });
  const ora = (iso) => new Date(iso).toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" });

  function disegna() {
    if (S.view !== "notifiche") return;
    const vis = lista.filter(n => filtro === "tutte" ? true : filtro === "nuove" ? !letta(n) : filtro === "errori" ? /^Errore/i.test(n.titolo) : /^Pubblicat/i.test(n.titolo));
    let h = `<div class="card"><h3>Notifiche</h3><div class="nt-bar">
      ${[["tutte", "Tutte"], ["nuove", "Da leggere"], ["errori", "Errori"], ["pubblicati", "Pubblicati"]].map(([k, t]) => `<button type="button" class="sm${filtro === k ? " primary" : ""}" data-nf="${k}">${t}</button>`).join("")}
      <span class="sp"></span><button type="button" class="sm" id="ntTutte">Segna tutte come lette</button></div>`;
    let ultimo = "";
    for (const n of vis) {
      const g = giorno(n.created_at);
      if (g !== ultimo) { h += `<div class="nt-day">${esc(g)}</div>`; ultimo = g; }
      h += `<div class="nt-row${letta(n) ? "" : " nuova"}" data-nid="${n.id}"><span class="ic">${icona(n)}</span>
        <div class="tx"><div class="tt">${esc(n.titolo)}</div>${n.testo ? `<div class="ds">${esc(n.testo)}</div>` : ""}</div>
        <span class="hr">${ora(n.created_at)}</span></div>`;
    }
    if (!vis.length) h += `<p class="note">Nessuna notifica${filtro === "nuove" ? " da leggere" : ""}.</p>`;
    h += `</div>`;
    $("view").innerHTML = h;
    document.querySelectorAll("[data-nf]").forEach(b => b.onclick = () => { filtro = b.dataset.nf; disegna(); });
    $("ntTutte").onclick = async () => { await segna(null); disegna(); };
    document.querySelectorAll("[data-nid]").forEach(el => el.onclick = async () => {
      const n = lista.find(x => String(x.id) === el.dataset.nid);
      if (!n) return;
      if (!letta(n)) { await segna([n.id]); el.classList.remove("nuova"); }
      const pid = (String(n.url ?? "").match(/[?&]post=([\w-]+)/) ?? [])[1];
      const p = pid && S.posts.find(x => String(x.id) === pid);
      if (p) openEditor(p);
    });
  }

  const orig = render;
  render = function () {
    orig();
    if (S.view === "notifiche") { $("view").innerHTML = `<div class="card"><h3>Notifiche</h3><p class="note">Carico…</p></div>`; carica().then(disegna); }
    else conta();
  };
  carica();
  setInterval(() => { if (!document.hidden) carica().then(() => { if (S.view === "notifiche") disegna(); }); }, 60000);
})();
