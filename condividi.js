// Pagina cliente: SCARICA, COPIA TESTO, INVIA SU WHATSAPP (11/12/2026)
// Sostituisce le funzioni di approva.html, che con i video grandi (30-40 MB) perdevano il tocco:
// il telefono blocca il menu di condivisione se passa troppo tempo dal tocco, e il video finiva in un'altra pagina.
// Ora:
// - i file si preparano in anticipo, uno alla volta, solo per i post che stai guardando;
// - se al tocco il file è già pronto, parte subito il menu del telefono (Salva video / WhatsApp, con il testo);
// - se non è ancora pronto si vede la percentuale e, appena finisce, si prova ad aprire il menu da solo;
//   se il telefono non lo permette, il pulsante diventa verde "Pronto: tocca per salvare/inviare";
// - dove il menu di condivisione non esiste (computer, browser interno di WhatsApp) il file si scarica
//   direttamente, senza aprire altre pagine.
(function () {
  if (window.__condividiOn) return; window.__condividiOn = true;
  const css = document.createElement("style");
  css.textContent = `.save button.pronto { background:#2e7d32 !important; color:#fff !important; border-color:#2e7d32 !important; font-weight:600; }
    .save button.carica { opacity:.85; }`;
  document.head.appendChild(css);

  const telefono = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const android = /Android/i.test(navigator.userAgent);
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isVid = (u) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(u);
  const st = (id, t) => { const e = document.getElementById(`s-${id}`); if (e) e.textContent = t; };
  const btn = (id, k) => document.querySelector(`[data-${k}="${CSS.escape(id)}"]`);
  const post = (id) => window.__posts?.[id];
  const nome = (u, i) => { try { return nomeFile(u, i); } catch { return decodeURIComponent(u.split("?")[0].split("/").pop() || `file-${i + 1}`); } };
  const puoFile = (f) => !!(navigator.canShare && f && f.length && (() => { try { return navigator.canShare({ files: f }); } catch { return false; } })());

  function etichetta(id, k, testo, cls) {
    const b = btn(id, k); if (!b) return;
    if (!b.dataset.orig) b.dataset.orig = b.textContent;
    b.classList.remove("pronto", "carica");
    if (testo) { b.textContent = testo; if (cls) b.classList.add(cls); } else b.textContent = b.dataset.orig;
  }
  function ripristina(id) { etichetta(id, "dl"); etichetta(id, "sh"); }

  async function copiaTesto(t) {
    if (!t) return false;
    try { await navigator.clipboard.writeText(t); return true; }
    catch {
      const a = document.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.position = "fixed"; a.style.opacity = "0";
      document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
      let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
    }
  }

  // UNA SOLA VOLTA (17/12/2026): ogni foto o video si scarica o si invia una sola volta, per tutti.
  // Lo stato è salvato nel database di Aura (tabella scaricati), quindi vale su qualsiasi telefono o browser.
  const msgUna = (id) => { const v = (post(id)?.files || []).some(isVid); return `${v ? "Il video è già stato scaricato" : "La foto è già stata scaricata"} una volta dal referente del progetto. Per tutelare la tua privacy, chiedi a lui di mandartel${v ? "o" : "a"}.`; };
  const TOK = new URLSearchParams(location.search).get("t") || "";
  const usati = () => { try { return JSON.parse(localStorage.getItem("aura_scaricati") || "{}"); } catch { return {}; } };
  const dalServer = new Set();
  const cliente = () => (typeof sbC !== "undefined" ? sbC : null);
  async function aggiornaScaricati() {
    const ids = Object.keys(window.__posts || {}); const c = cliente();
    if (!ids.length || !c) return;
    try { const { data } = await c.rpc("scaricati_stato", { ids }); (data || []).forEach(x => dalServer.add(typeof x === "string" ? x : (x.scaricati_stato || x.post_id))); } catch {}
  }
  setInterval(aggiornaScaricati, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) aggiornaScaricati(); });
  setTimeout(aggiornaScaricati, 1500);
  const gia = (id) => dalServer.has(id) || !!usati()[TOK + ":" + id];
  const segna = (id) => {
    dalServer.add(id);
    try { const u = usati(); u[TOK + ":" + id] = Date.now(); localStorage.setItem("aura_scaricati", JSON.stringify(u)); } catch {}
    try { cliente()?.rpc("scaricato_segna", { p_post: id }).then(() => {}, () => {}); } catch {}
  };
  function bloccato(id) {
    ripristina(id);
    const e = document.getElementById(`s-${id}`);
    if (e) { e.textContent = msgUna(id); e.style.cssText = "display:block;flex-basis:100%;color:#7a4a00;background:#fff4e0;padding:8px 10px;border-radius:8px;font-size:13px;line-height:1.4"; }
  }

  let tenuti = [];
  // scarica i file in memoria mostrando la percentuale
  function carica(id) {
    const p = post(id); if (!p) return Promise.reject(new Error("post"));
    if (p.cache) return Promise.resolve(p.cache);
    if (p.loading) return p.loading;
    p.loading = (async () => {
      const out = [];
      for (const [i, u] of p.files.entries()) {
        const r = await fetch(u); if (!r.ok) throw new Error("http " + r.status);
        const tot = +r.headers.get("content-length") || 0;
        let blob;
        if (r.body && tot) {
          const rd = r.body.getReader(); const parti = []; let n = 0;
          for (;;) {
            const { done, value } = await rd.read(); if (done) break;
            parti.push(value); n += value.length;
            if (p.attesa) st(id, `Preparo ${isVid(u) ? "il video" : "la foto"}… ${Math.min(99, Math.round((n / tot) * 100))}%${p.files.length > 1 ? ` (${i + 1}/${p.files.length})` : ""}`);
          }
          blob = new Blob(parti, { type: r.headers.get("content-type") || "" });
        } else blob = await r.blob();
        const tipo = blob.type && blob.type !== "application/octet-stream" ? blob.type : (isVid(u) ? "video/mp4" : /\.png/i.test(u) ? "image/png" : "image/jpeg");
        out.push(new File([blob], nome(u, i), { type: tipo }));
      }
      p.cache = out;
      // tengo in memoria al massimo 3 post, per non appesantire il telefono
      tenuti = tenuti.filter(x => x !== id); tenuti.push(id);
      while (tenuti.length > 3) { const v = tenuti.shift(); if (post(v) && !post(v).attesa) { post(v).cache = null; post(v).loading = null; } }
      return out;
    })().catch((e) => { p.loading = null; throw e; });
    return p.loading;
  }

  // preparazione in anticipo: solo i post sullo schermo, uno alla volta
  const coda = []; let occupato = false;
  async function giro() {
    if (occupato) return; occupato = true;
    while (coda.length) {
      const id = coda.shift(); const p = post(id);
      if (!p || p.cache || gia(id)) continue;
      const c = document.getElementById(`c-${id}`) || document.getElementById(`p-${id}`);
      if (c && !c.__vis) continue; // non è più sullo schermo
      try { await carica(id); } catch {}
    }
    occupato = false;
  }
  let io = null;
  preparaInAnticipo = function () {
    if (!("IntersectionObserver" in window)) return;
    io?.disconnect();
    io = new IntersectionObserver((voci) => voci.forEach(v => {
      const id = v.target.id.slice(2); v.target.__vis = v.isIntersecting;
      if (v.isIntersecting && post(id) && !post(id).cache && !coda.includes(id)) { coda.push(id); giro(); }
    }), { threshold: 0.25 });
    document.querySelectorAll('.card[id^="c-"], .card[id^="p-"]').forEach(c => io.observe(c));
  };
  // al primo contatto col pulsante comincio subito a preparare il file (guadagna tempo)
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest?.("[data-dl],[data-sh]"); if (!b) return;
    const id = b.dataset.dl || b.dataset.sh; if (post(id) && !post(id).cache) carica(id).catch(() => {});
  }, true);

  // download diretto (computer o browser senza menu di condivisione): niente pagine nuove
  function scaricaDiretto(id) {
    const p = post(id);
    segna(id);
    p.files.forEach((u, i) => setTimeout(() => {
      const a = document.createElement("a");
      a.href = u + (u.includes("?") ? "&" : "?") + "download=" + encodeURIComponent(nome(u, i));
      a.download = nome(u, i); a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
    }, i * 600));
  }

  async function apriMenu(id, conTesto) {
    const p = post(id);
    const dati = conTesto && p.testo ? { files: p.cache, text: p.testo } : { files: p.cache };
    try { await navigator.share(dati); return "ok"; }
    catch (e) {
      if (e?.name === "AbortError") return "annullato";
      if (e?.name === "NotAllowedError") return "tocco";
      if (conTesto) { try { await navigator.share({ files: p.cache }); return "ok"; } catch (e2) { return e2?.name === "AbortError" ? "annullato" : e2?.name === "NotAllowedError" ? "tocco" : "errore"; } }
      return "errore";
    }
  }

  // pulsante premuto: se il file è pronto apre subito il menu, altrimenti lo prepara e ci riprova
  async function azione(id, k) {
    const p = post(id); if (!p) return;
    const conTesto = k === "sh";
    if (p.cache) {
      ripristina(id);
      const r = await apriMenu(id, conTesto);
      if (r === "ok") segna(id);
      st(id, r === "ok" ? (conTesto ? "Inviato ✓" : "Salvato ✓ (testo copiato)") : r === "annullato" ? "" : r === "tocco" ? "" : "Non riuscito, riprova");
      if (r === "tocco") etichetta(id, k, conTesto ? "✅ Pronto: tocca per inviare" : "✅ Pronto: tocca per salvare", "pronto");
      return;
    }
    const t0 = Date.now();
    p.attesa = true; etichetta(id, k, "⏳ Preparo…", "carica"); st(id, "Preparo il file…");
    try { await carica(id); }
    catch { p.attesa = false; ripristina(id); st(id, "Caricamento non riuscito, controlla la connessione e riprova"); return; }
    p.attesa = false;
    if (!puoFile(p.cache)) { ripristina(id); if (!conTesto) { scaricaDiretto(id); st(id, "Download avviato ✓ testo copiato"); } else noShare(id); return; }
    // entro pochi secondi dal tocco il telefono permette ancora di aprire il menu
    if (Date.now() - t0 < 4500) {
      const r = await apriMenu(id, conTesto);
      if (r === "ok") { segna(id); ripristina(id); st(id, conTesto ? "Inviato ✓" : "Salvato ✓ (testo copiato)"); return; }
      if (r === "annullato") { ripristina(id); st(id, ""); return; }
    }
    etichetta(id, k, conTesto ? "✅ Pronto: tocca per inviare" : "✅ Pronto: tocca per salvare", "pronto");
    st(id, "");
  }

  // browser senza menu di condivisione (es. aperto dentro WhatsApp): spiego come aprirlo nel browser vero
  function noShare(id) {
    if (android) {
      const u = location.href.replace(/^https?:\/\//, "");
      st(id, "Questo browser non può inviare il video. Apro la pagina in Chrome…");
      location.href = `intent://${u}#Intent;scheme=https;package=com.android.chrome;end`;
    } else if (ios) {
      st(id, "Questo browser non può inviare il video: tocca ··· o la bussola in basso e scegli «Apri in Safari», poi riprova.");
    } else {
      scaricaDiretto(id);
      st(id, "Video scaricato e testo copiato ✓ trascinalo nella chat di WhatsApp");
    }
  }

  scarica = async function (id) {
    const p = post(id); if (!p) return;
    if (gia(id)) return bloccato(id);
    copiaTesto(p.testo);
    if (!telefono || !navigator.share || !navigator.canShare) {
      scaricaDiretto(id);
      if (!telefono && p.testo) {
        const base = nome(p.files[0] || "post", 0).replace(/\.[^.]+$/, "");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([p.testo], { type: "text/plain;charset=utf-8" })); a.download = `${base}-testo.txt`;
        setTimeout(() => { document.body.appendChild(a); a.click(); a.remove(); }, p.files.length * 600);
      }
      st(id, `${p.files.length > 1 ? p.files.length + " file" : "File"} in download ✓ testo copiato`);
      return;
    }
    return azione(id, "dl");
  };

  copia = async function (id) {
    const ok = await copiaTesto(post(id)?.testo);
    st(id, ok ? "Testo copiato ✓" : "Copia non riuscita: tieni premuto sul testo e scegli Copia");
  };

  condividi = async function (id) {
    const p = post(id); if (!p) return;
    if (gia(id)) { copiaTesto(p.testo); return bloccato(id); }
    copiaTesto(p.testo);
    if (!navigator.share || !navigator.canShare) return noShare(id);
    return azione(id, "sh");
  };

  // ricollego i pulsanti (anche dopo ogni aggiornamento della lista)
  function collega() {
    document.querySelectorAll("[data-dl]:not([data-cd])").forEach(b => { b.dataset.cd = 1; b.onclick = () => scarica(b.dataset.dl); });
    document.querySelectorAll("[data-cp]:not([data-cd])").forEach(b => { b.dataset.cd = 1; b.onclick = () => copia(b.dataset.cp); });
    document.querySelectorAll("[data-sh]:not([data-cd])").forEach(b => { b.dataset.cd = 1; b.onclick = () => condividi(b.dataset.sh); });
  }
  let pend = 0;
  new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; collega(); if (document.querySelector('.card:not([data-io])')) { document.querySelectorAll(".card").forEach(c => c.dataset.io = 1); preparaInAnticipo(); } }); }).observe(document.body, { childList: true, subtree: true });
  collega(); preparaInAnticipo();
})();
