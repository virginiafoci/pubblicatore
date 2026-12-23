// Aura - MESSAGGI WHATSAPP (05/12/2026)
// Sezione "Messaggi": le risposte dei clienti al numero Socialmediare, divise per conversazione,
// con la possibilità di rispondere (WhatsApp lo consente entro 24 ore dall'ultimo messaggio del cliente).
// I testi ricevuti sono solo dati da mostrare: vengono sempre "escapati" e mai eseguiti.
(function () {
  const M = { conv: [], sel: null, timer: null, busy: false };
  const esc2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const link = (s) => esc2(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, "<br>");
  const ora = (iso) => { const d = new Date(iso), oggi = new Date(); const stesso = d.toDateString() === oggi.toDateString();
    return stesso ? d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("it-IT", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); };
  const MOD = { aura_nuovi_post: "Avviso: nuovi contenuti da approvare", aura_sollecito: "Sollecito di approvazione", aura_benvenuto: "Messaggio di benvenuto", hello_world: "Messaggio di prova" };

  const css = document.createElement("style");
  css.textContent = `
    .wa-wrap { display:grid; grid-template-columns: 300px 1fr; gap:14px; min-height:60vh; }
    .wa-list, .wa-chat { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
    .wa-list { overflow-y:auto; max-height:75vh; }
    .wa-item { padding:12px 14px; border-bottom:1px solid var(--line); cursor:pointer; display:flex; gap:10px; align-items:flex-start; }
    .wa-item:hover, .wa-item.on { background:rgba(19,41,75,.06); }
    .wa-item .n { font-weight:700; font-size:14px; }
    .wa-item .c { font-size:12px; color:var(--muted); }
    .wa-item .t { font-size:13px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:190px; }
    .wa-item .r { margin-left:auto; text-align:right; font-size:11px; color:var(--muted); white-space:nowrap; }
    .wa-dot { display:inline-block; min-width:18px; padding:1px 6px; border-radius:9px; background:#25D366; color:#fff; font-size:11px; font-weight:700; margin-top:4px; }
    .wa-chat { display:flex; flex-direction:column; max-height:75vh; }
    .wa-head { padding:12px 16px; border-bottom:1px solid var(--line); font-weight:700; }
    .wa-head small { display:block; font-weight:400; color:var(--muted); }
    .wa-body { flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:8px; background:rgba(19,41,75,.03); }
    .wa-b { max-width:75%; padding:8px 12px; border-radius:12px; font-size:14px; line-height:1.4; word-wrap:break-word; }
    .wa-b.in { align-self:flex-start; background:var(--card); border:1px solid var(--line); }
    .wa-b.out { align-self:flex-end; background:#DCF8C6; color:#111; }
    .wa-b.mod { font-style:italic; }
    .wa-b .h { display:block; font-size:11px; color:#667; margin-top:4px; text-align:right; }
    .wa-b.ko { border:1px solid #c0392b; }
    .wa-foot { border-top:1px solid var(--line); padding:10px; display:flex; gap:8px; align-items:flex-end; }
    .wa-foot textarea { flex:1; min-height:44px; max-height:160px; resize:vertical; margin:0; }
    .wa-note { font-size:12px; color:var(--muted); padding:6px 16px 0; }
    .wa-empty { padding:30px; text-align:center; color:var(--muted); }
    @media (max-width: 900px) { .wa-wrap { grid-template-columns: 1fr; } .wa-wrap.aperta .wa-list { display:none; } .wa-wrap:not(.aperta) .wa-chat { display:none; } }
  `;
  document.head.appendChild(css);

  async function carica() {
    const { data, error } = await sb.from("wa_log").select("id, created_at, client_id, tipo, numero, modello, ok, testo, nome, letto, errore")
      .in("tipo", ["ricevuto", "inviato", "prova", "nuovi", "sollecito", "benvenuto"]).order("created_at", { ascending: true }).limit(2000);
    if (error) throw error;
    const per = new Map();
    for (const r of data ?? []) {
      if (!r.numero || r.numero.startsWith("3900000000")) continue;
      if (!per.has(r.numero)) per.set(r.numero, { numero: r.numero, msgs: [], nome: null, client_id: null });
      const c = per.get(r.numero); c.msgs.push(r);
      if (r.nome) c.nome = r.nome; if (r.client_id) c.client_id = r.client_id;
    }
    M.conv = [...per.values()].filter(c => c.msgs.some(m => m.tipo === "ricevuto")).map(c => ({ ...c,
      ultimo: c.msgs[c.msgs.length - 1], nuovi: c.msgs.filter(m => m.tipo === "ricevuto" && !m.letto).length,
      ultimoRic: [...c.msgs].reverse().find(m => m.tipo === "ricevuto") }))
      .sort((a, b) => b.ultimo.created_at.localeCompare(a.ultimo.created_at));
    badge();
  }
  const nonLetti = () => M.conv.reduce((n, c) => n + c.nuovi, 0);
  const nomeCliente = (id) => (S.clients || []).find(c => c.id === id)?.name ?? "";

  function badge() {
    const n = nonLetti();
    const b = document.getElementById("nWa"); if (b) b.innerHTML = n ? `<span class="pill">${n}</span>` : "";
    const t = document.getElementById("thWa"); if (t) t.innerHTML = n ? `<span class="pill">${n}</span>` : "";
  }

  function disegna() {
    const view = document.getElementById("view"); if (!view) return;
    const conv = M.conv.find(c => c.numero === M.sel);
    const lista = M.conv.length ? M.conv.map(c => `<div class="wa-item ${c.numero === M.sel ? "on" : ""}" data-n="${esc2(c.numero)}">
        <div style="min-width:0"><div class="n">${esc2(c.nome || "+" + c.numero)}</div><div class="c">${esc2(nomeCliente(c.client_id) || "+" + c.numero)}</div>
        <div class="t">${esc2(testoDi(c.ultimo))}</div></div>
        <div class="r">${ora(c.ultimo.created_at)}${c.nuovi ? `<br><span class="wa-dot">${c.nuovi}</span>` : ""}</div></div>`).join("")
      : `<div class="wa-empty">Nessun messaggio ricevuto.<br>Quando un cliente risponde al numero Socialmediare lo trovi qui e ti arriva una notifica.</div>`;
    let chat = `<div class="wa-empty">Scegli una conversazione.</div>`;
    if (conv) {
      const ultimoRic = conv.ultimoRic ? new Date(conv.ultimoRic.created_at).getTime() : 0;
      const resta = ultimoRic + 24 * 3600e3 - Date.now();
      const nota = resta > 0 ? `Puoi rispondere liberamente ancora per ${Math.floor(resta / 3600e3)} h ${Math.floor(resta % 3600e3 / 60e3)} min.`
        : `Sono passate più di 24 ore dall'ultimo messaggio: WhatsApp blocca le risposte libere finché il cliente non scrive di nuovo.`;
      chat = `<div class="wa-head">${M.mobile ? `<button class="sm" id="waBack" style="margin-right:8px">←</button>` : ""}${esc2(conv.nome || "+" + conv.numero)}
          <small>${esc2(nomeCliente(conv.client_id))} · +${esc2(conv.numero)}</small></div>
        <div class="wa-body" id="waBody">${conv.msgs.map(bolla).join("")}</div>
        <div class="wa-note">${nota}</div>
        <div class="wa-foot"><textarea id="waTxt" placeholder="Scrivi una risposta…" ${resta > 0 ? "" : "disabled"}></textarea>
          <button class="primary" id="waSend" ${resta > 0 ? "" : "disabled"}>Invia</button></div>`;
    }
    view.innerHTML = `<div class="card"><h2 style="margin-top:0">Messaggi WhatsApp</h2>
      <p class="note">Le risposte dei clienti al numero +39 378 065 4880. Le risposte che invii da qui partono da quel numero.</p></div>
      <div class="wa-wrap ${conv ? "aperta" : ""}"><div class="wa-list">${lista}</div><div class="wa-chat">${chat}</div></div>`;
    view.querySelectorAll(".wa-item").forEach(el => el.onclick = () => apri(el.dataset.n));
    const back = document.getElementById("waBack"); if (back) back.onclick = () => { M.sel = null; disegna(); };
    const body = document.getElementById("waBody"); if (body) body.scrollTop = body.scrollHeight;
    const send = document.getElementById("waSend"); if (send) send.onclick = invia;
    const txt = document.getElementById("waTxt"); if (txt) txt.onkeydown = (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) invia(); };
  }
  function testoDi(m) {
    if (m.tipo === "ricevuto" || m.tipo === "inviato") return m.testo ?? "";
    return MOD[m.modello] ?? "Messaggio automatico";
  }
  function bolla(m) {
    const dentro = m.tipo === "ricevuto";
    const mod = !dentro && m.tipo !== "inviato";
    const corpo = mod ? esc2(MOD[m.modello] ?? "Messaggio automatico") : link(m.testo ?? "");
    const err = m.ok === false ? `<br><small style="color:#c0392b">Non inviato: ${esc2(m.errore ?? "")}</small>` : "";
    return `<div class="wa-b ${dentro ? "in" : "out"} ${mod ? "mod" : ""} ${m.ok === false ? "ko" : ""}">${corpo}${err}<span class="h">${ora(m.created_at)}</span></div>`;
  }
  async function apri(n) {
    M.sel = n; M.mobile = matchMedia("(max-width: 900px)").matches; disegna();
    const c = M.conv.find(x => x.numero === n);
    if (c?.nuovi) {
      await sb.functions.invoke("whatsapp", { body: { azione: "segna_letti", numero: n } }).catch(() => null);
      c.msgs.forEach(m => { if (m.tipo === "ricevuto") m.letto = true; }); c.nuovi = 0; badge(); disegna();
    }
  }
  async function invia() {
    const txt = document.getElementById("waTxt"); const t = txt?.value.trim(); if (!t || M.busy) return;
    M.busy = true; const btn = document.getElementById("waSend"); btn.disabled = true; btn.textContent = "Invio…";
    try {
      const { data, error } = await sb.functions.invoke("whatsapp", { body: { azione: "rispondi", numero: M.sel, testo: t } });
      if (error || !data?.ok) alertBox(data?.errore || "Invio non riuscito.");
      await carica(); disegna();
    } finally { M.busy = false; }
  }
  function alertBox(msg) { const n = document.querySelector(".wa-note"); if (n) { n.style.color = "#c0392b"; n.textContent = msg; } }

  async function pagina() {
    const view = document.getElementById("view"); if (!view) return;
    if (!M.conv.length) view.innerHTML = `<div class="card"><p class="note">Carico i messaggi…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere i messaggi: ${esc2(e.message)}</p></div>`; return; }
    if (S.view === "messaggi") disegna();
  }

  // ---------- aggancio al pannello ----------
  const nav = document.getElementById("nav");
  const btn = document.createElement("button"); btn.dataset.v = "messaggi"; btn.innerHTML = 'Messaggi<span id="nWa"></span>'; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "messaggi"; render(); };
  const sheet = document.querySelector(".th-sheet");
  if (sheet) {
    const sb2 = document.createElement("button"); sb2.innerHTML = '🟢 Messaggi WhatsApp <span id="thWa"></span>'; sb2.className = "th-wa";
    sb2.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "messaggi"; render(); window.scrollTo({ top: 0 }); };
    sheet.insertBefore(sb2, sheet.children[2] ?? null);
  }
  const orig = render;
  render = function () {
    const adm = typeof isAgency === "function" && isAgency();
    btn.style.display = adm ? "" : "none";
    const th = document.querySelector(".th-wa"); if (th) th.style.display = adm ? "" : "none";
    if (S.view === "messaggi" && adm) {
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "messaggi"));
      document.querySelectorAll(".th-bar button").forEach(b => b.classList.toggle("on", b.dataset.th === "altro"));
      pagina(); return;
    }
    orig();
  };
  // apertura diretta dalla notifica (./?v=messaggi)
  const vuole = new URLSearchParams(location.search).get("v") === "messaggi";
  let giri = 0;
  const pronto = setInterval(() => {
    giri++;
    if (S.me && typeof isAgency === "function" && isAgency()) {
      clearInterval(pronto);
      btn.style.display = "";
      carica().catch(() => null);
      if (vuole) { S.view = "messaggi"; render(); }
    }
    if (giri > 60) clearInterval(pronto);
  }, 500);
  // aggiornamento: ogni 20 secondi se la sezione è aperta, altrimenti ogni 2 minuti per il contatore
  let tick = 0;
  setInterval(async () => {
    if (!(S.me && typeof isAgency === "function" && isAgency()) || document.hidden) return;
    tick++; if (S.view !== "messaggi" && tick % 6) return;
    const prima = JSON.stringify(M.conv.map(c => [c.numero, c.msgs.length, c.nuovi]));
    await carica().catch(() => null);
    if (S.view === "messaggi" && prima !== JSON.stringify(M.conv.map(c => [c.numero, c.msgs.length, c.nuovi]))) {
      const txt = document.getElementById("waTxt"); const bozza = txt?.value;
      disegna(); const t2 = document.getElementById("waTxt"); if (t2 && bozza) t2.value = bozza;
    }
  }, 20000);
})();
