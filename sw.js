// Aura - service worker: rende il pannello installabile come app e mostra le notifiche push.
// Con la rete non usa mai copie salvate, così vedi sempre la versione aggiornata.
// Senza rete (31/12/2026) serve solo la pagina di Aura Commerciali e i suoi file, salvati da commerciali-rete.js.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const SENZA_RETE = /\/(contatti\.html|commerciali-(rete|piu|preventivo)\.js|lingue(-en)?\.js|config\.js|account\.js|contatti\.webmanifest|aura-logo(-chiaro)?\.svg|aura-figtree\.woff2|commerciali-stile\.css|icon-192\.png|aura-(sans|figtree)-(regular|bold)\.ttf)$/;
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return; const u = new URL(e.request.url);
  const mio = u.origin === self.location.origin && SENZA_RETE.test(u.pathname), lib = /\/vendor\/supabase-js-|\/npm\/(@supabase\/supabase-js|jspdf)/.test(u.pathname);
  if (!mio && !lib) return;
  e.respondWith(fetch(e.request).catch(async () => (await (await caches.open("aura-commerciali")).match(e.request.url, { ignoreSearch: true })) ?? Response.error()));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  // pallino con il numero sull'icona: +1 a ogni notifica per Virginia (non per quelle dei clienti)
  if (d.url !== "cliente" && self.navigator && "setAppBadge" in self.navigator) {
    e.waitUntil((async () => {
      try {
        const c = await caches.open("aura-pallino");
        const r = await c.match("conteggio");
        const n = (parseInt(r ? await r.text() : "0", 10) || 0) + 1;
        await c.put("conteggio", new Response(String(n)));
        await self.navigator.setAppBadge(n);
      } catch (_) {}
    })());
  }
  e.waitUntil(self.registration.showNotification(d.title || "Aura", {
    body: d.body || "",
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { url: d.url || "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    // notifiche dei clienti: riapre la loro pagina di approvazione salvata sul telefono
    if (e.notification.data?.url === "cliente") {
      const saved = await caches.match(new URL("link-cliente", self.registration.scope).href).catch(() => null);
      const link = saved ? await saved.text() : new URL("approva.html", self.registration.scope).href;
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const w = wins.find((c) => c.url.includes("approva.html"));
      if (w) { await w.focus(); try { await w.navigate(link); } catch (_) {} return; }
      await self.clients.openWindow(link);
      return;
    }
    const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = all.find((c) => c.url.startsWith(self.registration.scope));
    if (open) { await open.focus(); open.postMessage({ tipo: "apri", url }); return; }
    await self.clients.openWindow(url);
  })());
});
