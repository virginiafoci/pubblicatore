// Aura - ANTEPRIME VELOCI (05/12/2026)
// Per ogni foto o video crea un'anteprima leggera (webp, max 1080 px) in media/thumbs/<percorso>.webp
// e la usa negli elenchi, nel calendario, in libreria e nella pagina di approvazione al posto dell'originale:
// niente riquadri neri, caricamento quasi immediato. L'originale resta intatto e si usa per pubblicare,
// scaricare e ritagliare. Se un'anteprima manca, si vede l'originale come prima.
(function () {
  const BASE = `${window.CONFIG.SUPABASE_URL}/storage/v1/object/public/media/`;
  const MAX = 1080, Q = 0.82;
  const VID = /\.(mp4|mov|m4v|webm)(\?|#|$)/i;
  const pathOf = (url) => { if (!url || !url.startsWith(BASE)) return null; const p = decodeURI(url.slice(BASE.length).split(/[?#]/)[0]); return p.startsWith("thumbs/") ? null : p; };
  const thumbUrl = (p) => `${BASE}thumbs/${encodeURI(p)}.webp`;
  window.auraThumb = thumbUrl;

  const css = document.createElement("style");
  css.textContent = `img.av-t{background:#E9E5DC;opacity:0;transition:opacity .25s} img.av-t.av-ok{opacity:1}
    video.av-t{background:#E9E5DC}`;
  document.head.appendChild(css);

  // --- negli elenchi: anteprima al posto dell'originale (mai dentro le finestre di modifica) ---
  function swap(el) {
    if (el.dataset.avDone || el.closest("dialog")) return;
    const src = el.tagName === "VIDEO" ? (el.getAttribute("src") || "") : (el.getAttribute("src") || "");
    const p = pathOf(src.split("#")[0]); if (!p) return;
    el.dataset.avDone = "1"; el.classList.add("av-t");
    if (el.tagName === "IMG") {
      el.loading = "lazy"; el.decoding = "async";
      el.onload = () => el.classList.add("av-ok");
      el.onerror = () => { el.onerror = null; el.src = src; };
      el.src = thumbUrl(p);
    } else if (el.tagName === "VIDEO") {
      if (!el.getAttribute("poster")) el.setAttribute("poster", thumbUrl(p));
      el.preload = "none";
    }
  }
  const scan = (root) => root.querySelectorAll?.("img[src*='/storage/v1/object/public/media/'], video[src*='/storage/v1/object/public/media/']").forEach(swap);
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.matches?.("img,video")) swap(n); scan(n); } })))
    .observe(document.documentElement, { childList: true, subtree: true });
  scan(document);

  // --- creazione delle anteprime ---
  async function blobDaImmagine(src) {
    const r = await fetch(src); if (!r.ok) throw new Error("immagine non leggibile");
    const bmp = await createImageBitmap(await r.blob());
    return disegna(bmp, bmp.width, bmp.height);
  }
  function blobDaVideo(src, sec) {
    return new Promise((ok, ko) => {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous"; v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = src;
      const t = setTimeout(() => ko(new Error("video lento")), 30000);
      v.onloadedmetadata = () => { v.currentTime = Math.min(sec ?? 0.5, Math.max(0, (v.duration || 1) - 0.1)); };
      v.onseeked = async () => { clearTimeout(t); try { ok(await disegna(v, v.videoWidth, v.videoHeight)); } catch (e) { ko(e); } };
      v.onerror = () => { clearTimeout(t); ko(new Error("video non leggibile")); };
    });
  }
  function disegna(sorgente, w, h) {
    const k = Math.min(1, MAX / Math.max(w, h));
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(sorgente, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, "image/webp", Q));
  }
  async function creaAnteprima(path, opts = {}) {
    const src = opts.file ? URL.createObjectURL(opts.file) : BASE + encodeURI(path);
    try {
      const blob = VID.test(path) ? await blobDaVideo(src, opts.sec) : await blobDaImmagine(src);
      if (!blob) throw new Error("anteprima vuota");
      const { error } = await sb.storage.from("media").upload(`thumbs/${path}.webp`, blob,
        { contentType: "image/webp", cacheControl: "31536000" });
      if (error && !/exist|Duplicate/i.test(error.message)) throw error;
      return true;
    } finally { if (opts.file) URL.revokeObjectURL(src); }
  }
  window.auraCreaAnteprima = creaAnteprima;

  // ogni nuovo caricamento crea subito la sua anteprima
  if (typeof uploadFile === "function") {
    const orig = uploadFile;
    uploadFile = async function (file, clientId) {
      const path = await orig(file, clientId);
      creaAnteprima(path, { file }).catch(() => {});
      return path;
    };
  }

  // in sottofondo: completa le anteprime mancanti (solo per l'amministratrice, a piccoli blocchi)
  const FATTE = "aura_anteprime_ok";
  async function completa() {
    try {
      if (typeof isAdmin !== "function" || !isAdmin()) return;
      let fatte = new Set(); try { fatte = new Set(JSON.parse(localStorage.getItem(FATTE) || "[]")); } catch {}
      const set = new Set();
      (S.posts || []).forEach((p) => (p.images || []).forEach((i) => { if (!/^https?:/.test(i)) set.add(i); }));
      (S.assets || []).forEach((a) => a.path && set.add(a.path));
      let n = 0;
      for (const p of set) {
        if (fatte.has(p)) continue;
        if (n >= 60) break;
        const h = await fetch(thumbUrl(p), { method: "HEAD" }).catch(() => null);
        if (!h || !h.ok) {
          n++;
          const ok = await creaAnteprima(p).catch(() => false);
          if (ok) fatte.add(p);
          await new Promise((r) => setTimeout(r, 300));
        } else fatte.add(p);
      }
      try { localStorage.setItem(FATTE, JSON.stringify([...fatte])); } catch {}
    } catch { /* riprova al prossimo accesso */ }
  }
  setTimeout(completa, 8000);
  window.auraCompletaAnteprime = completa;
})();


// Cache lunga per ogni file nuovo caricato su Storage (05/12/2026), indipendente da index.html:
// se una chiamata non indica cacheControl, uso un anno. I file hanno sempre nomi nuovi, quindi non serve aggiornarli.
(function () {
  try {
    if (typeof sb === "undefined" || !sb?.storage || sb.storage.__cacheLunga) return;
    const orig = sb.storage.from.bind(sb.storage);
    sb.storage.from = function (bucket) {
      const api = orig(bucket);
      const up = api.upload.bind(api);
      api.upload = (path, file, opz) => up(path, file, Object.assign({ cacheControl: "31536000" }, opz || {}));
      return api;
    };
    sb.storage.__cacheLunga = true;
  } catch (_) { /* non blocca mai i caricamenti */ }
})();
