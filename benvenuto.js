// Aura clienti - GUIDA DI BENVENUTO (06/12/2026)
// Alla prima apertura del link mostra come si usa la pagina e come salvarla come app.
// Poi resta disponibile dal pulsante "Come funziona". Nessun dato inviato: solo testo statico.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    #guidaBtn { display:inline-flex; align-items:center; gap:6px; font-size:14px; padding:7px 12px; margin:2px 0 10px; }
    #guida { position:fixed; inset:0; background:rgba(38,34,28,.45); display:none; align-items:flex-end; justify-content:center; z-index:50; }
    #guida.on { display:flex; }
    #guida .box { background:var(--bg); width:100%; max-width:640px; max-height:92vh; overflow:auto; border-radius:18px 18px 0 0; padding:22px 18px 28px; box-shadow:0 -6px 30px rgba(0,0,0,.15); }
    @media (min-width:700px) { #guida { align-items:center; } #guida .box { border-radius:18px; } }
    #guida h2 { font-size:21px; margin:0 0 4px; }
    #guida .sez { background:#fff; border:1px solid var(--line); border-radius:14px; padding:12px 14px; margin:12px 0; }
    #guida .sez b { display:block; font-size:15.5px; margin-bottom:3px; }
    #guida .sez p { margin:0; font-size:14.5px; }
    #guida .os { display:grid; gap:8px; margin-top:8px; }
    #guida .os div { background:#f6f4ef; border-radius:10px; padding:8px 10px; font-size:14px; }
    #guida .fine { width:100%; margin-top:6px; padding:12px; font-size:16px; }
  `;
  document.head.appendChild(css);

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const android = /android/i.test(navigator.userAgent);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  const el = document.createElement("div");
  el.id = "guida";
  el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="guidaTit">
    <h2 id="guidaTit">Benvenuti nella vostra pagina Aura</h2>
    <p class="muted" style="margin:0">Qui gestiamo insieme i post dei vostri social. Ecco come funziona.</p>
    <div class="sez"><b>✅ Approvare i post</b><p>In "In lavorazione" trovate i post pronti, con foto, video e testo. Se va bene premete "Approvo". Ogni post va approvato entro la scadenza indicata sulla scheda.</p></div>
    <div class="sez"><b>✏️ Chiedere una modifica</b><p>Se volete cambiare qualcosa premete "Chiedo una modifica" e scrivete cosa cambiare: una parola del testo, una foto, la data di uscita. Io sistemo il post e ve lo rimando qui da approvare.</p></div>
    <div class="sez"><b>📤 Inviare materiale</b><p>In "Invia materiale" caricate foto e video dal telefono. Se avete materiale per più post aggiungete "Post 1", "Post 2" e così via, e per ognuno scrivete nelle note cosa vorreste raccontare. Ricevo tutto subito e preparo i post.</p></div>
    <div class="sez"><b>📅 Programmati e pubblicati</b><p>In "Programmati" vedete cosa uscirà nei prossimi giorni, in "Pubblicati" tutto quello che è già uscito, da rivedere o scaricare.</p></div>
    <div class="sez"><b>🔔 Attivate le notifiche</b><p>Premete "Attiva le notifiche" e consentitele sul telefono: così ricevete un avviso quando ci sono post nuovi da approvare, quando la scadenza si avvicina e quando un post viene pubblicato. Su iPhone le notifiche funzionano dopo aver salvato la pagina sulla schermata Home.</p></div>
    <div class="sez" id="guidaApp"><b>📱 Tenerla come un'app</b><p>Salvate questa pagina sulla schermata Home: si apre con un tocco, come un'app.</p>
      <div class="os">
        <div${android ? ' style="display:none"' : ""}><b style="display:inline">iPhone:</b> aprite il link con Safari, toccate Condividi (il quadrato con la freccia in su) e poi "Aggiungi alla schermata Home".</div>
        <div${ios ? ' style="display:none"' : ""}><b style="display:inline">Android:</b> aprite il link con Chrome, toccate i tre puntini in alto a destra e poi "Aggiungi a schermata Home".</div>
      </div></div>
    <div class="sez"><b>🔒 Link riservato</b><p>Questo link è solo vostro: condividetelo solo con chi vi aiuta con i social. Per qualsiasi dubbio scrivetemi.</p></div>
    <button type="button" class="ok fine" id="guidaOk">Ho capito, iniziamo</button>
  </div>`;
  document.body.appendChild(el);
  if (standalone) el.querySelector("#guidaApp").style.display = "none";

  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "guidaBtn"; btn.textContent = "❓ Come funziona";
  const intro = document.getElementById("intro");
  (intro ?? document.getElementById("title")).after(btn);

  const key = () => "aura_guida_" + (new URLSearchParams(location.search).get("t") ?? "x").slice(0, 16);
  const apri = () => { el.classList.add("on"); document.body.style.overflow = "hidden"; };
  const chiudi = () => { el.classList.remove("on"); document.body.style.overflow = ""; try { localStorage.setItem(key(), "1"); } catch (_) {} };
  btn.onclick = apri;
  el.querySelector("#guidaOk").onclick = chiudi;
  el.addEventListener("click", (e) => { if (e.target === el) chiudi(); });

  // link diretti alle sezioni: ?v=prog o ?v=pub aprono quella scheda
  const vv = new URLSearchParams(location.search).get("v");
  if (vv === "prog" || vv === "pub") setTimeout(() => document.querySelector(`#tabs button[data-tab="${vv}"]`)?.click(), 1200);

  let vista = null; try { vista = localStorage.getItem(key()); } catch (_) {}
  const v = new URLSearchParams(location.search).get("v");
  if (!vista && !v) {
    // aspetta che la pagina abbia caricato il cliente, poi mostra la guida
    const t0 = Date.now();
    const iv = setInterval(() => {
      const tit = document.getElementById("title")?.textContent ?? "";
      if ((tit && tit !== "Caricamento…") || Date.now() - t0 > 8000) { clearInterval(iv); if (tit && tit !== "Caricamento…") apri(); }
    }, 300);
  }
})();
