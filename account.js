// Aura · Account (29/12/2026): chi usa Aura vede con che email è entrato e può chiedere di eliminare l'account.
// Da qui non si cancella nulla: parte una richiesta, annullabile, che viene completata entro 30 giorni.
// Lo richiedono App Store e Google Play per ogni app in cui ci si può registrare. Stessa funzione in elimina-account.html.
(() => {
  const cliente = () => { try { return sb; } catch (_) { return null; } };   // "sb" è creato dalla pagina
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const giorno = (iso) => new Date(iso).toLocaleDateString("it-IT", { day:"numeric", month:"long", year:"numeric", timeZone:"Europe/Rome" });
  const css = `#accDlg{border:0;border-radius:18px;padding:0;margin:auto;width:min(440px,calc(100vw - 32px));height:fit-content;max-height:85vh;overflow:auto;background:#fff !important;color:#17203a;background:#fff;box-shadow:0 20px 60px rgba(16,27,74,.28);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
    #accDlg::backdrop{background:rgba(16,27,74,.45)} #accDlg .d{padding:22px} #accDlg h2{font-size:20px;margin:0 0 6px;text-transform:none;letter-spacing:0;font-weight:700;color:#17203a} #accDlg p,#accDlg li{margin:0 0 10px;color:#3c4760} #accDlg ul{padding-left:20px;margin:0 0 10px}
    #accDlg button{font:inherit;min-height:44px;padding:10px 16px;border-radius:12px;border:1px solid #cfd6e4;background:#fff;color:#17203a;cursor:pointer;margin:6px 6px 0 0} #accDlg button.no{background:#a61b1b;border-color:#a61b1b;color:#fff}
    #accDlg button:disabled{opacity:.5;cursor:default} #accDlg .avv{background:#fdf1e7;border-radius:12px;padding:10px 14px;color:#6b3a12} #accDlg label{display:flex;gap:10px;align-items:flex-start;margin:12px 0;color:#17203a} #accDlg input{width:20px;height:20px;margin:2px 0 0;flex:none}`;
  let dlg = null, prima = null;
  function finestra() {
    if (dlg) return dlg;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    dlg = document.createElement("dialog"); dlg.id = "accDlg"; dlg.setAttribute("aria-labelledby", "accTit");
    dlg.addEventListener("close", () => prima?.focus?.());
    document.body.appendChild(dlg); return dlg;
  }
  const mostra = (html) => { finestra().innerHTML = `<div class="d">${html}</div>`; if (!dlg.open) dlg.showModal(); dlg.querySelectorAll("[data-chiudi]").forEach((b) => b.onclick = () => dlg.close()); };
  const errore = (m) => { const e = dlg.querySelector("#accErr"); if (e) e.textContent = m; };

  async function apri() {
    const db = cliente(); if (!db) return;
    prima = document.activeElement;
    mostra(`<h2 id="accTit">Il tuo account</h2><p role="status">Carico…</p>`);
    try {
      const { data: { session } } = await db.auth.getSession();
      if (!session) { dlg.close(); return; }
      const [{ data: me, error: e1 }, { data: ric, error: e2 }] = await Promise.all([
        db.from("profiles").select("email, role").eq("user_id", session.user.id).maybeSingle(),
        db.from("eliminazioni_account").select("entro").eq("user_id", session.user.id).eq("stato", "in_attesa").maybeSingle()]);
      if (e1 || e2) throw e1 || e2;
      disegna(db, me ?? { email: session.user.email }, ric);
    } catch (_) {
      mostra(`<h2 id="accTit">Il tuo account</h2><p>Non riesco a leggere i dati: controlla la connessione e riprova.</p><button data-chiudi>Chiudi</button>`);
    }
  }
  function disegna(db, me, ric) {
    const testa = `<h2 id="accTit">Il tuo account</h2><p>Accesso: <strong translate="no">${esc(me.email)}</strong></p>`;
    if (me.role === "admin") return mostra(`${testa}<p>È l'account principale di Aura: non si può eliminare da qui.</p><button data-chiudi>Chiudi</button>`);
    if (ric) {
      mostra(`${testa}<p class="avv">Hai chiesto di eliminare l'account. Sarà eliminato entro il <strong>${esc(giorno(ric.entro))}</strong>. Fino ad allora puoi ripensarci.</p>
        <p>I post già programmati escono fino all'eliminazione: se non vuoi, mettili in pausa.</p>
        <p id="accErr" role="alert"></p><button id="accTieni">Tieni l'account</button><button data-chiudi>Chiudi</button>`);
      dlg.querySelector("#accTieni").onclick = async (e) => {
        e.target.disabled = true; const { error } = await db.rpc("annulla_eliminazione_account");
        if (error) { e.target.disabled = false; return errore("Non sono riuscita ad annullare: riprova."); }
        disegna(db, me, null);
      };
      return;
    }
    mostra(`${testa}<p><a href="privacy.html" target="_blank" rel="noopener">Informativa privacy</a></p><button data-chiudi>Chiudi</button><button id="accEl">Elimina account</button>`);
    dlg.querySelector("#accEl").onclick = () => conferma(db, me);
  }
  function conferma(db, me) {
    const suo = me.role === "titolare";
    mostra(`<h2 id="accTit">Eliminare l'account?</h2><p>Entro 30 giorni cancelliamo:</p>
      <ul><li>il tuo accesso e i tuoi dati personali</li>${suo ? "<li>clienti, post, immagini, video, documenti e statistiche del tuo spazio</li><li>i collegamenti ai social</li>" : "<li>i telefoni e gli avvisi collegati al tuo accesso</li>"}</ul>
      <p>${suo ? "I post già usciti restano sui social. " : "I contenuti dell'agenzia per cui lavori restano all'agenzia. "}Conserviamo solo i documenti che la legge ci obbliga a tenere, come le fatture.</p>
      <p>Fino all'eliminazione puoi ripensarci da questa stessa finestra.</p>
      <label><input type="checkbox" id="accOk"> <span>Ho capito: dopo l'eliminazione i dati non si recuperano</span></label>
      <p id="accErr" role="alert"></p><button data-chiudi>Annulla</button><button class="no" id="accSi" disabled>Chiedi l'eliminazione</button>`);
    const si = dlg.querySelector("#accSi"), ok = dlg.querySelector("#accOk");
    ok.onchange = () => { si.disabled = !ok.checked; };
    si.onclick = async () => {
      si.disabled = true; const { data, error } = await db.rpc("chiedi_eliminazione_account");
      if (error) { si.disabled = false; return errore(/domani/.test(error.message) ? "Troppe richieste: riprova domani." : "Non sono riuscita a inviare la richiesta: riprova."); }
      disegna(db, me, { entro: data });
    };
  }
  window.AuraAccount = { apri };

  // pulsante "Account" accanto a "Esci" (pannello, Solo, Contatti, LinkedIn) e nel menu del telefono
  function monta() {
    const esci = document.getElementById("btnLogout") ?? document.getElementById("esci");
    if (esci) {
      let b = document.getElementById("btnAccount");
      if (!b) { b = document.createElement("button"); b.id = "btnAccount"; b.type = "button"; b.textContent = "Account"; b.onclick = apri; }
      if (b.parentNode !== esci.parentNode) esci.before(b);   // solo se manca: accanto si mette anche il selettore della lingua
      const cls = esci.className; if (b.className !== cls) b.className = cls;
      if (b.hidden !== esci.hidden) b.hidden = esci.hidden;
    }
    const m = document.querySelector('[data-act="logout"]');
    if (m && !document.querySelector('[data-act="account"]')) {
      const v = document.createElement("button"); v.type = "button"; v.dataset.act = "account"; v.textContent = "👤 Account";
      v.onclick = () => { document.querySelector(".th-shade")?.click(); apri(); }; m.before(v);
    }
  }
  if (window.AURA_ACCOUNT_SENZA_PULSANTE) return;   // elimina-account.html ha già i suoi pulsanti
  const parti = () => { monta(); setInterval(monta, 1000); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", parti) : parti();
})();
