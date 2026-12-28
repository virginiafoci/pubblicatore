// Aura - APERTURA DALLE NOTIFICHE (05/12/2026)
// Toccando una notifica Aura si apre su ciò che l'ha generata:
//   ./?v=messaggi  -> sezione Messaggi WhatsApp
//   ./?post=<id>   -> il post (pubblicato, in errore, approvato o con modifiche richieste)
// Funziona sia ad app chiusa (parametri nell'indirizzo) sia ad app già aperta (messaggio dal service worker).
(function () {
  async function apri(indirizzo) {
    let u; try { u = new URL(indirizzo, location.href); } catch (_) { return; }
    const v = u.searchParams.get("v"), id = u.searchParams.get("post");
    if (v) { S.view = v; render(); window.scrollTo({ top: 0 }); return; }
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    let p = (S.posts || []).find(x => x.id === id);
    if (!p) { const { data } = await sb.from("posts").select("*").eq("id", id).maybeSingle(); p = data; }
    if (!p) return;
    if (p.client_id && S.client !== p.client_id) { S.client = p.client_id; try { render(); } catch (_) {} }
    // MODIFICA RICHIESTA DAL CLIENTE (28/12/2026): prima di tutto si vede cosa ha chiesto, poi si apre il post.
    // La nota è testo scritto dal cliente: si mostra con esc(), mai eseguita.
    if (p.client_note && p.status === "da_rivedere") return richiesta(p);
    if (typeof openEditor === "function") openEditor(p);
  }
  function richiesta(p) {
    document.getElementById("apRich")?.remove();
    if (!document.getElementById("apRichCss")) {
      const st = document.createElement("style"); st.id = "apRichCss";
      st.textContent = `#apRich{position:fixed;inset:0;z-index:9000;background:rgba(10,16,34,.62);display:flex;align-items:center;justify-content:center;padding:16px}
        #apRich .b{background:var(--card,#fff);color:var(--ink,#111);border-radius:20px;max-width:460px;width:100%;max-height:88vh;overflow:auto;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
        #apRich .t{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#b4540f;margin:0 0 4px}
        #apRich h3{margin:0 0 2px;font-size:19px;line-height:1.25} #apRich .q{font-size:13px;color:var(--muted,#666);margin:0 0 12px}
        #apRich .n{background:#fde8d7;color:#5a2a06;border-radius:14px;padding:12px 14px;font-size:16px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 12px}
        #apRich .m{display:flex;gap:12px;align-items:flex-start;margin:0 0 14px} #apRich .m img,#apRich .m video{width:92px;height:115px;object-fit:cover;border-radius:12px;flex:none;background:#eef0f5}
        #apRich .m .c{font-size:13px;color:var(--muted,#666);display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
        #apRich .az{display:flex;gap:8px;flex-wrap:wrap} #apRich .az button{flex:1;min-width:140px;height:46px;border-radius:14px;font-size:15px;font-weight:600;cursor:pointer}
        #apRich .az .vai{background:#1d4fd8;color:#fff;border:0} #apRich .az .ch{background:transparent;color:inherit;border:1px solid var(--line,#ddd)}`;
      document.head.appendChild(st);
    }
    const c = (S.clients || []).find(x => x.id === p.client_id);
    const quando = new Date(p.scheduled_at).toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const foto = p.images?.[0] && typeof listMedia === "function" ? listMedia(p.images[0]) : "";
    const cap = p.caption_all || p.caption_instagram || p.caption_facebook || p.caption_linkedin || "";
    const w = document.createElement("div"); w.id = "apRich";
    w.innerHTML = `<div class="b" role="dialog" aria-modal="true" aria-label="Modifica richiesta dal cliente">
      <p class="t">Modifica richiesta</p><h3>${esc(c?.name ?? "Cliente")}</h3><p class="q">Post in uscita ${esc(quando)}</p>
      <div class="n">${esc(p.client_note)}</div>
      <div class="m">${foto}<div class="c">${esc(cap)}</div></div>
      <div class="az"><button type="button" class="vai">Apri il post per modificarlo</button><button type="button" class="ch">Chiudi</button></div></div>`;
    document.body.appendChild(w);
    const chiudi = () => w.remove();
    w.querySelector(".ch").onclick = chiudi;
    w.addEventListener("click", (e) => { if (e.target === w) chiudi(); });
    w.querySelector(".vai").onclick = () => { chiudi(); if (typeof openEditor === "function") openEditor(p); };
  }
  // app già aperta: il service worker passa l'indirizzo della notifica
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data?.tipo === "apri" && typeof e.data.url === "string") apri(e.data.url);
  });
  // app aperta dalla notifica: aspetta che Aura sia pronta, poi apre e pulisce l'indirizzo
  const q = new URLSearchParams(location.search);
  if (!q.get("post") && !q.get("v")) return;
  let giri = 0;
  const t = setInterval(() => {
    giri++;
    if (S.me && Array.isArray(S.posts) && S.clients?.length) {
      clearInterval(t);
      apri(location.href);
      history.replaceState(null, "", location.pathname);
    }
    if (giri > 60) clearInterval(t);
  }, 500);
})();


// Toccando la scritta "Aura" in alto si torna sempre alla Home (05/12/2026)
(function () {
  const h = document.querySelector("header h1");
  if (!h || h.dataset.home) return;
  h.dataset.home = "1"; h.style.cursor = "pointer"; h.title = "Torna alla Home";
  h.addEventListener("click", () => {
    document.querySelectorAll("dialog[open]").forEach(d => { try { d.close(); } catch (_) {} });
    S.view = "home"; render(); window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
