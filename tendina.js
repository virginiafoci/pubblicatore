// Aura - TENDINA DEL CLIENTE + CALENDARIO COME PRIMA PAGINA (23/12/2026)
// Come in Postpickr: in cima alle pagine di lavoro (calendario, elenco, approvazioni, statistiche, commenti, libreria)
// c'e' una tendina grande per scegliere il cliente, su computer e telefono. Aprendo Aura si parte dal calendario
// dell'ultimo cliente scelto (ricordato su questo dispositivo). "Tutti i clienti" mostra il calendario di tutti.
(function () {
  const css = document.createElement("style");
  css.textContent = `#tdBar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:10px 12px;border-radius:16px;background:var(--card,#fff);border:1px solid var(--line,#e5e5e5)}
    #tdBar .dot{width:14px;height:14px;border-radius:50%;flex:none}
    #tdBar label{font-size:13px;color:var(--muted,#666);font-weight:600}
    #tdSel{flex:1;min-width:200px;max-width:460px;height:46px;font-size:17px;font-weight:700;border-radius:12px;padding:0 12px;border:1px solid var(--line,#ddd);background:var(--bg,#fff);color:var(--ink,#111);cursor:pointer}
    .td-sch{display:none}
    @media (max-width:760px){.td-sch{display:inline-flex;align-items:center;height:46px;padding:0 12px;border-radius:12px;font-weight:600} #tdSel{min-width:0 !important} body:has(#tdBar):not(.th-cl-open) .th-cbar{display:none !important}}
    @media (max-width:760px){#tdBar{margin:0 -4px 12px} #tdSel{max-width:none;font-size:16px}}`;
  document.head.appendChild(css);

  const VIEWS = ["calendario", "elenco", "approvazioni", "statistiche", "commenti", "libreria"];
  const KEY = "aura_cliente";
  const leggi = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const salva = (v) => { try { localStorage.setItem(KEY, v); } catch (_) {} };

  function barra() {
    if (!S.me || !VIEWS.includes(S.view)) return;
    const view = $("view"); if (!view || view.querySelector("#tdBar")) return;
    const tutti = S.view === "calendario" && S.calAll;
    const c = clientOf(S.client);
    const div = document.createElement("div"); div.id = "tdBar";
    div.innerHTML = `${!tutti && c && typeof logoHtml === "function" ? logoHtml(c, 38) : `<span class="dot" style="background:${tutti ? "conic-gradient(#d0451b,#c58a1a,#2f7d5b,#2b6cb0,#7a4bb3,#d0451b)" : esc(c?.color ?? "#999")}"></span>`}
      <label for="tdSel">Cliente</label>
      <select id="tdSel">${S.view === "calendario" ? `<option value="__tutti" ${tutti ? "selected" : ""}>Tutti i clienti</option>` : ""}
        ${S.clients.map(x => `<option value="${x.id}" ${!tutti && x.id === S.client ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`;
    view.prepend(div);
    // telefono: una sola tendina. Il pulsante "Scheda" apre la colonna del cliente (account, Canva, idee, contratto)
    const sch = document.createElement("button"); sch.type = "button"; sch.className = "sm td-sch"; sch.textContent = "Scheda";
    sch.onclick = () => document.body.classList.add("th-cl-open");
    div.querySelector("#tdSel").after(sch);
    try { window.socialBar?.(div); } catch (_) {}
    try { window.annualeBar?.(div); } catch (_) {}
    $("tdSel").onchange = (e) => {
      const v = e.target.value;
      if (v === "__tutti") { S.calAll = true; }
      else { S.client = v; S.calAll = false; salva(v); }
      S.checked?.clear(); render();
    };
  }

  // anche cliccando un cliente nella colonna di sinistra lo ricordo
  document.addEventListener("click", (e) => { const el = e.target.closest?.(".client[data-id]"); if (el) salva(el.dataset.id); }, true);

  AuraBase.dopo("tendina", barra, 60);
  // il calendario a volte si ridisegna da solo (dati caricati dopo): rimetto la tendina se sparisce
  new MutationObserver(() => barra()).observe(document.body, { childList: true, subtree: true });

  // all'apertura: calendario dell'ultimo cliente scelto (una volta sola, appena i dati sono pronti)
  let fatto = false;
  const t = setInterval(() => {
    if (fatto) return clearInterval(t);
    if (!S.me || !S.clients?.length || document.getElementById("app")?.hidden) return;
    fatto = true; clearInterval(t);
    if (S.me.role === "commercialista") return;
    const ultimo = leggi();
    if (ultimo && S.clients.some(c => c.id === ultimo)) S.client = ultimo;
    else if (!S.client) S.client = S.clients[0].id;
    S.calAll = false;
    S.view = "home"; render(); // si apre sempre dalla Home; il cliente scelto resta ricordato per il calendario
  }, 200);
  setTimeout(() => clearInterval(t), 30000);
})();
