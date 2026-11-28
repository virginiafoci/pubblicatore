// Pubblicatore - service worker minimo: rende il pannello installabile come app.
// Non mette nulla in cache, così vedi sempre la versione aggiornata.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
