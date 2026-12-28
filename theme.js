// Pubblicatore - modulo TEMA: grafica a colori Socialmediare, animazioni leggere,
// ricerca clienti e versione da telefono (barra in basso, pulsante +, scelta cliente a tendina).
// Non tocca dati né pubblicazione: cambia solo l'aspetto e la navigazione.
(function () {
  // l'aspetto sta in tema.css; se la pagina è una copia vecchia in memoria, lo aggiunge qui
  if (!document.querySelector('link[href^="tema.css"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "tema.css";
    document.querySelector('link[href^="app.css"]')?.after(l);
  }
  let meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = "#1f1d2b";

  const ico = {
    home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    elenco: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    statistiche: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    altro: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico[k]}</svg>`;
  const go = (v) => { S.view = v; S.checked?.clear(); closeAll(); render(); window.scrollTo({ top:0, behavior:"smooth" }); };

  // barra in basso
  const bar = document.createElement("div"); bar.className = "th-bar";
  bar.innerHTML = [["home","Home"],["calendario","Calendario"],["elenco","Elenco"],["statistiche","Statistiche"],["altro","Altro"]]
    .map(([k, t]) => `<button data-th="${k}">${svg(k)}<span>${t}</span><span class="th-n"></span></button>`).join("");
  document.body.appendChild(bar);
  const fab = document.createElement("button"); fab.className = "th-fab"; fab.textContent = "+"; fab.setAttribute("aria-label", "Nuovo post");
  fab.onclick = () => openEditor(null); document.body.appendChild(fab);
  const shade = document.createElement("div"); shade.className = "th-shade"; document.body.appendChild(shade);
  const sheet = document.createElement("div"); sheet.className = "th-sheet";
  sheet.innerHTML = `<button data-go="approvazioni">✅ Approvazioni <span id="thApp"></span></button><button data-go="commenti">💬 Commenti <span id="thCmt"></span></button>
    <button data-go="libreria">🖼️ Libreria</button><button data-go="team" class="th-team">👥 Team</button>
    <button data-act="import">📥 Importa settimana</button><button data-act="logout">↩️ Esci</button>`;
  document.body.appendChild(sheet);
  function closeAll() { sheet.classList.remove("open"); shade.classList.remove("open"); document.body.classList.remove("th-cl-open"); }
  shade.onclick = closeAll;
  bar.querySelectorAll("button").forEach(b => b.onclick = () => {
    if (b.dataset.th === "altro") { const o = !sheet.classList.contains("open"); closeAll(); sheet.classList.toggle("open", o); shade.classList.toggle("open", o); }
    else go(b.dataset.th);
  });
  sheet.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  sheet.querySelector('[data-act="import"]').onclick = () => { closeAll(); $("btnImport").click(); };
  sheet.querySelector('[data-act="logout"]').onclick = () => { closeAll(); $("btnLogout").click(); };

  // barra del cliente (telefono) e ricerca clienti
  const cbar = document.createElement("div"); cbar.className = "th-cbar";
  document.querySelector("main").prepend(cbar);
  cbar.onclick = () => { const o = !document.body.classList.contains("th-cl-open"); closeAll(); document.body.classList.toggle("th-cl-open", o); };
  const search = document.createElement("input"); search.className = "th-search"; search.placeholder = "Cerca cliente…"; search.type = "search";
  $("clients").before(search);
  const filterClients = () => { const q = search.value.trim().toLowerCase(); document.querySelectorAll("#clients .client").forEach(el => el.style.display = !q || el.textContent.toLowerCase().includes(q) ? "" : "none"); };
  search.oninput = filterClients;

  // ricollega in un colpo solo tutte le pagine scadute (ognuna resta al suo cliente)
  const rec = document.createElement("div"); rec.className = "banner th-rec"; rec.style.display = "none";
  rec.innerHTML = `<b></b> Tocca il pulsante, nella finestra di Meta seleziona tutte le pagine dei clienti e conferma: ogni pagina resta al suo cliente. <p style="margin:8px 0 0"><button class="primary" id="thRec">Ricollega tutte le pagine</button></p>`;
  document.querySelector("main").before(rec);
  rec.querySelector("#thRec").onclick = async () => { try { location.href = (await fn("meta-oauth", { client_id:"tutti" })).url; } catch (e) { toast(e.message); } };

  const isPhone = () => matchMedia("(max-width: 760px)").matches;
  if (isPhone()) { S.calMode = "settimana"; }

  const NEEDS_CLIENT = ["elenco", "statistiche", "libreria", "commenti", "approvazioni"];
  let lastClient = S.client;
  AuraBase.dopo("theme", () => {
    filterClients();
    if (S.client !== lastClient) { lastClient = S.client; document.body.classList.remove("th-cl-open"); }
    const v = S.view ?? "home";
    bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.th === v || (b.dataset.th === "altro" && ["approvazioni","commenti","libreria","team"].includes(v))));
    const c = clientOf(S.client);
    const show = NEEDS_CLIENT.includes(v) || (v === "calendario" && !S.calAll);
    cbar.style.display = show ? "" : "none";
    cbar.innerHTML = c ? `${typeof logoHtml === "function" ? logoHtml(c, 26) : `<span class="dot" style="background:${esc(c.color)}"></span>`}<span class="nm">${esc(c.name)}</span><span class="ch">cambia ▾</span>` : `<span class="nm">Scegli un cliente</span>`;
    const nApp = S.posts.filter(p => p.status === "da_rivedere").length, nCmt = S.comments.length;
    bar.querySelector('[data-th="altro"] .th-n').innerHTML = nApp + nCmt ? `<span class="pill">${nApp + nCmt}</span>` : "";
    $("thApp").innerHTML = nApp ? `<span class="pill">${nApp}</span>` : "";
    $("thCmt").innerHTML = nCmt ? `<span class="pill">${nCmt}</span>` : "";
    sheet.querySelector(".th-team").style.display = typeof isAgency === "function" && isAgency() ? "" : "none";
    const bad = S.accounts.filter(a => a.token_ok === false).length;
    rec.style.display = v === "home" && bad && typeof isAdmin === "function" && isAdmin() ? "" : "none";
    rec.querySelector("b").textContent = `${bad} pagine da ricollegare.`;
  });
  if (S.me && !document.getElementById("app").hidden) render();
})();
