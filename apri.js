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
    if (typeof openEditor === "function") openEditor(p);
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
