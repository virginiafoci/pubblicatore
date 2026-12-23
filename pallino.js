// Aura - PALLINO CON IL NUMERO SULL'ICONA (05/12/2026)
// Come WhatsApp: sull'icona di Aura (Dock del Mac, app installata dal browser, schermata Home dell'iPhone)
// compare un pallino con il numero delle cose da guardare: messaggi WhatsApp non letti,
// post con modifiche chieste dal cliente e commenti da leggere. Il numero compare anche nel titolo della scheda.
(function () {
  const puo = "setAppBadge" in navigator;
  let ultimo = -1;

  async function conta() {
    if (!(S.me && typeof isAgency === "function" && isAgency())) return 0;
    let wa = 0;
    try {
      const { count } = await sb.from("wa_log").select("id", { count: "exact", head: true }).eq("tipo", "ricevuto").eq("letto", false);
      wa = count ?? 0;
    } catch (_) {}
    const rivedere = (S.posts || []).filter(p => p.status === "da_rivedere").length;
    const commenti = (S.comments || []).length;
    const materiali = window.auraMateriali?.nuovi?.() || 0; // materiali nuovi inviati dai clienti
    return wa + rivedere + commenti + materiali;
  }

  async function aggiorna() {
    const n = await conta().catch(() => 0);
    if (n === ultimo) return;
    ultimo = n;
    document.title = n ? `(${n}) Aura` : "Aura";
    if (puo) { try { n ? await navigator.setAppBadge(n) : await navigator.clearAppBadge(); } catch (_) {} }
    // il service worker riparte da qui quando arriva una notifica ad app chiusa
    try { const c = await caches.open("aura-pallino"); await c.put("conteggio", new Response(String(n))); } catch (_) {}
  }
  window.auraPallino = aggiorna;

  const orig = render;
  render = function () { const r = orig.apply(this, arguments); setTimeout(aggiorna, 300); return r; };
  setInterval(() => { if (!document.hidden) aggiorna(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) aggiorna(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", () => setTimeout(aggiorna, 1500));
  setTimeout(aggiorna, 4000);
})();
