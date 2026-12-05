// Aura - NOTIFICHE SUL TELEFONO (30/11/2026)
// Pulsante "Attiva le notifiche" nella home: registra questo dispositivo per ricevere
// un avviso quando un post esce, non esce o un cliente risponde a un'approvazione.
// Su iPhone funziona solo con Aura aggiunta alla schermata Home (Condividi → Aggiungi alla schermata Home).
(function () {
  const VAPID = "BFIzdQjWxKYfUpZZjMVYzMKf5LGPaQj-oytY26vd0dN6h9Sq7M7-eFpooF8YcplK0BUpeLSih1bgq8lA1oiJv8c";
  const css = document.createElement("style");
  css.textContent = `
    #pushBar { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin:0 0 14px; padding:10px 14px;
      border:1px solid var(--line); border-radius:14px; background:var(--card); font-size:13.5px; }
    #pushBar .t { flex:1; min-width:200px; } #pushBar small { display:block; color:var(--muted); font-size:12px; }`;
  document.head.appendChild(css);

  const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const b64 = (s) => { const p = "=".repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };

  async function current() {
    if (!supported()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }
  async function attiva(btn) {
    btn.disabled = true;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Permesso negato: abilitalo dalle impostazioni del browser");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
      const j = sub.toJSON();
      const { error } = await sb.from("push_subs").upsert({ endpoint: j.endpoint, sub: j }, { onConflict: "endpoint" });
      if (error) throw error;
      await fn("notifica", { prova: true }).catch(() => null);
      toast("Notifiche attive su questo dispositivo");
    } catch (e) { toast(e.message); }
    btn.disabled = false; draw(true);
  }
  async function disattiva(btn) {
    btn.disabled = true;
    try {
      const sub = await current();
      if (sub) { await sb.from("push_subs").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
      toast("Notifiche disattivate su questo dispositivo");
    } catch (e) { toast(e.message); }
    btn.disabled = false; draw(true);
  }

  let busy = false;
  async function draw(force) {
    const view = document.getElementById("view");
    if (!view || S.view !== "home" || !S.me || S.me.role === "commercialista") return;
    if (document.getElementById("pushBar") && !force) return;
    if (busy) return; busy = true;
    try {
      let bar = document.getElementById("pushBar");
      if (!bar) { bar = document.createElement("div"); bar.id = "pushBar"; view.prepend(bar); }
      if (!supported()) {
        bar.innerHTML = isIos && !standalone
          ? `<span class="t">Notifiche sul telefono<small>Su iPhone apri Aura in Safari, tocca Condividi → Aggiungi alla schermata Home, poi apri Aura dall'icona e torna qui.</small></span>`
          : `<span class="t">Notifiche sul telefono<small>Questo browser non supporta le notifiche.</small></span>`;
        return;
      }
      const sub = await current();
      // se il dispositivo e' iscritto ma la riga non c'e' piu' sul server, la risalvo
      if (sub && !window.__pushSynced) { window.__pushSynced = true; try { const j = sub.toJSON(); await sb.from("push_subs").upsert({ endpoint: j.endpoint, sub: j }, { onConflict: "endpoint" }); } catch (_) {} }
      bar.innerHTML = sub
        ? `<span class="t">🔔 Notifiche attive su questo dispositivo<small>Ti avviso quando un post esce, non esce o un cliente risponde.</small></span><button type="button" class="sm" id="pushOff">Disattiva</button>`
        : `<span class="t">Notifiche sul telefono<small>Ricevi un avviso quando un post esce, non esce o un cliente risponde a un'approvazione.</small></span><button type="button" class="sm primary" id="pushOn">Attiva le notifiche</button>`;
      document.getElementById("pushOn")?.addEventListener("click", (e) => attiva(e.currentTarget));
      document.getElementById("pushOff")?.addEventListener("click", (e) => disattiva(e.currentTarget));
    } finally { busy = false; }
  }
  const orig = render;
  render = function () { orig(); setTimeout(() => draw(false), 300); };
  setInterval(() => draw(false), 2000);
})();
