// Approvazioni per qualsiasi documento (27/12/2026): preventivi, documenti, spese, ferie.
// Tabelle "approvazioni" e "approvazioni_registro". Ognuno vede le proprie richieste e quelle dei clienti che segue (regole nel database).
// L'avviso all'approvatore, il sollecito dopo 2 giorni e l'"ok" da WhatsApp li gestisce il server (funzione "approvazioni").
// Qui non si può cambiare l'esito: lo scrive solo chi approva, dal link o da WhatsApp. Titoli, commenti e nomi dei file si mostrano sempre con esc().
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #apPage h2 { margin:0 0 4px; } #apPage .ap-top { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:10px 0 14px; }
    #apPage .ap-seg { display:inline-flex; border:1px solid var(--line); border-radius:999px; overflow:hidden; } #apPage .ap-seg button { border:0; border-radius:0; background:transparent; padding:7px 14px; font-size:13px; } #apPage .ap-seg button.on { background:var(--ink); color:#fff; }
    .ap-riga { padding:12px 0; border-top:1px solid var(--line); } .ap-riga:first-child { border-top:0; } .ap-riga .ap-t { display:flex; gap:8px; align-items:baseline; flex-wrap:wrap; } .ap-riga .ap-t b { font-size:15px; overflow-wrap:anywhere; }
    .ap-sub { font-size:12px; color:var(--muted); margin-top:3px; overflow-wrap:anywhere; } .ap-tag { display:inline-block; font-size:11px; padding:1px 8px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
    .ap-st { display:inline-block; font-size:11px; font-weight:700; padding:2px 9px; border-radius:99px; white-space:nowrap; } .ap-st.in_attesa { background:#fef3c7; color:#92400e; } .ap-st.approvata { background:#dcfce7; color:#166534; } .ap-st.rifiutata { background:#fee2e2; color:#991b1b; } .ap-st.modifiche { background:#e0e7ff; color:#3730a3; }
    .ap-az { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; } .ap-az button, .ap-az a { font-size:12px; padding:6px 12px; } .ap-risp { margin-top:6px; padding:8px 10px; background:#f6f7fb; border-radius:10px; font-size:13px; overflow-wrap:anywhere; }
    .ap-reg { margin:8px 0 0; padding:0; list-style:none; font-size:12px; color:var(--muted); } .ap-reg li { padding:3px 0; }
    #apForm { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px,1fr)); gap:10px; margin-top:12px; } #apForm label { font-size:12px; color:var(--muted); display:grid; gap:4px; } #apForm .ap-wide { grid-column:1 / -1; } #apForm textarea { min-height:80px; }
  `;
  document.head.appendChild(st);

  const TIPI = { preventivo:"Preventivo", documento:"Documento", spesa:"Spesa", ferie:"Ferie", altro:"Altro" };
  const STATI = { in_attesa:"In attesa", approvata:"Approvata", rifiutata:"Rifiutata", modifiche:"Chieste modifiche" };
  const EVENTI = { creata:"Richiesta creata", avviso:"Avviso mandato", sollecito:"Sollecito mandato", approvata:"Approvata", rifiutata:"Rifiutata", modifiche:"Chieste modifiche", risposta_ignorata:"Risposta non collegata a una richiesta", limite:"Avviso fermato: limite del giorno" };
  const CANALI = { link:"dal link", whatsapp:"da WhatsApp", whatsapp_testo:"su WhatsApp", whatsapp_modello:"su WhatsApp", email:"per email", aura:"in Aura", nessuno:"" };
  const A = { righe:[], reg:{}, vista:"attesa", form:false, aperta:null };
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const quando = (iso) => new Date(iso).toLocaleString("it-IT", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"Europe/Rome" });
  const nomeCli = (id) => S.clients.find(c => c.id === id)?.name ?? "";
  const nomeFile = (p) => String(p).split("/").pop().replace(/^\d+-/, "");
  const linkDoc = (r) => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}documento.html?d=${r.token}`;
  const cifre = (s) => String(s ?? "").replace(/\D/g, "");
  async function apriDoc(p) { const { data, error } = await sb.storage.from("documenti").createSignedUrl(p, 600); if (error || !data?.signedUrl) return toast("Non riesco ad aprire il documento"); window.open(data.signedUrl, "_blank", "noopener"); }
  async function chiama(body) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(`${window.CONFIG.SUPABASE_URL}/functions/v1/approvazioni`, { method:"POST", headers:{ "Content-Type":"application/json", apikey:window.CONFIG.SUPABASE_ANON_KEY, Authorization:`Bearer ${session?.access_token ?? ""}` }, body:JSON.stringify(body) });
    return r.json().catch(() => ({}));
  }
  async function carica() {
    const { data, error } = await sb.from("approvazioni").select("*").order("created_at", { ascending:false }).limit(500);
    if (error) throw error;
    A.righe = data ?? [];
  }
  async function storico(id) {
    const { data } = await sb.from("approvazioni_registro").select("evento, canale, da, testo, ok, created_at").eq("approvazione_id", id).order("created_at", { ascending:true }).limit(60);
    A.reg[id] = data ?? [];
  }

  function riga(r) {
    const sub = [nomeCli(r.client_id), "chiesta a " + r.approvatore_nome, "il " + quando(r.created_at), r.stato === "in_attesa" ? (r.avvisato_at ? "avvisato" + (r.sollecitato_at ? " e sollecitato" : "") : "avviso non ancora partito") : ""].filter(Boolean).map(esc).join(" · ");
    const reg = A.reg[r.id];
    return `<div class="ap-riga">
      <div class="ap-t"><span class="ap-tag">${esc(TIPI[r.tipo] ?? r.tipo)}</span><b>${esc(r.titolo)}</b><span class="ap-st ${esc(r.stato)}">${esc(STATI[r.stato] ?? r.stato)}</span></div>
      <div class="ap-sub">${sub}</div>
      ${r.descrizione ? `<div class="ap-sub">${esc(r.descrizione)}</div>` : ""}
      ${r.allegati?.length ? `<div class="ap-sub">${r.allegati.map(p => `<a href="#" data-ap-doc="${esc(p)}" style="margin-right:10px">📎 ${esc(nomeFile(p))}</a>`).join("")}</div>` : ""}
      ${r.stato !== "in_attesa" ? `<div class="ap-risp"><b>${esc(STATI[r.stato])}</b> da ${esc(r.risposto_da ?? r.approvatore_nome)} ${esc(CANALI[r.canale_risposta] ?? "")}, ${esc(quando(r.risposto_il))}${r.risposta ? `<br>${esc(r.risposta)}` : ""}</div>` : ""}
      <div class="ap-az">
        ${r.stato === "in_attesa" ? `<button data-ap-copia="${r.id}">Copia il link</button><button data-ap-invia="${r.id}">${r.avvisato_at ? "Sollecita adesso" : "Manda l'avviso"}</button>` : ""}
        <button data-ap-storico="${r.id}">${A.aperta === r.id ? "Chiudi lo storico" : "Storico"}</button>
        ${r.stato === "in_attesa" ? `<button data-ap-del="${r.id}">Ritira</button>` : ""}
      </div>
      ${A.aperta === r.id ? `<ul class="ap-reg">${(reg ?? []).map(e => `<li>${esc(quando(e.created_at))} · ${esc(EVENTI[e.evento] ?? e.evento)} ${esc(CANALI[e.canale] ?? "")}${e.da ? " · " + esc(e.da) : ""}${e.ok ? "" : " · non riuscito"}${e.testo && ["approvata", "rifiutata", "modifiche"].includes(e.evento) ? " · " + esc(e.testo) : ""}</li>`).join("") || "<li>Carico…</li>"}</ul>` : ""}
    </div>`;
  }

  function disegna() {
    const view = $("view"); if (!view || S.view !== "approva-doc") return;
    const attesa = A.righe.filter(r => r.stato === "in_attesa"), chiuse = A.righe.filter(r => r.stato !== "in_attesa");
    const lista = A.vista === "attesa" ? attesa : chiuse;
    view.innerHTML = `<div class="card" id="apPage">
      <h2>Approvazioni</h2>
      <p class="note">Fai approvare un preventivo, un documento, una spesa o le ferie. Chi deve approvare riceve un link su WhatsApp o per email e risponde da lì, oppure scrive OK su WhatsApp. Dopo 2 giorni senza risposta parte un solo sollecito.</p>
      <div class="ap-top"><button class="primary" id="apNuova">${A.form ? "Chiudi" : "+ Nuova richiesta"}</button>
        <span class="ap-seg"><button data-ap-v="attesa" class="${A.vista === "attesa" ? "on" : ""}">Da far approvare (${attesa.length})</button><button data-ap-v="storico" class="${A.vista === "storico" ? "on" : ""}">Storico (${chiuse.length})</button></span></div>
      ${A.form ? `<form id="apForm">
        <label class="ap-wide">Cosa va approvato<input name="titolo" required maxlength="200" placeholder="es. Preventivo sito web"></label>
        <label>Tipo<select name="tipo">${Object.entries(TIPI).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>Cliente (facoltativo)<select name="client_id" id="apCli"><option value="">nessuno</option>${S.clients.filter(c => !c.archived).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
        <label class="ap-wide">Descrizione<textarea name="descrizione" maxlength="4000" placeholder="Quello che deve sapere chi approva"></textarea></label>
        <label class="ap-wide" id="apRefBox" style="display:none">Scegli un referente del cliente<select id="apRef"></select></label>
        <label>Chi deve approvare<input name="approvatore_nome" required maxlength="120" placeholder="Nome e cognome"></label>
        <label>Il suo WhatsApp<input name="approvatore_telefono" inputmode="tel" maxlength="20" placeholder="es. 333 1234567"></label>
        <label>La sua email<input name="approvatore_email" type="email" maxlength="200" placeholder="facoltativa se c'è il numero"></label>
        <label class="ap-wide">Allegati (PDF o immagini, massimo 5 file da 10 MB)<input type="file" id="apFile" multiple accept=".pdf,image/*"></label>
        <div class="ap-wide"><button class="primary" type="submit">Salva e manda la richiesta</button></div>
      </form>` : ""}
      <div style="margin-top:6px">${lista.map(riga).join("") || `<p class="note">${A.vista === "attesa" ? "Nessuna richiesta in attesa. Creane una con “+ Nuova richiesta”." : "Ancora nessuna richiesta chiusa."}</p>`}</div>
    </div>`;
    $("apNuova").onclick = () => { A.form = !A.form; disegna(); };
    view.querySelectorAll("[data-ap-v]").forEach(b => b.onclick = () => { A.vista = b.dataset.apV; disegna(); });
    view.querySelectorAll("[data-ap-doc]").forEach(a => a.onclick = (e) => { e.preventDefault(); apriDoc(a.dataset.apDoc); });
    view.querySelectorAll("[data-ap-copia]").forEach(b => b.onclick = async () => { const r = A.righe.find(x => x.id === b.dataset.apCopia); try { await navigator.clipboard.writeText(linkDoc(r)); toast("Link copiato"); } catch (_) { prompt("Copia questo link:", linkDoc(r)); } });
    view.querySelectorAll("[data-ap-invia]").forEach(b => b.onclick = async () => { b.disabled = true; const j = await chiama({ azione:"invia", id:b.dataset.apInvia }); toast(j.ok ? "Avviso mandato: " + (j.esiti ?? []).join(", ") : j.motivo === "limite" ? "Hai raggiunto il limite di avvisi di oggi" : "L'avviso non è partito: copia il link e mandalo tu"); await carica(); delete A.reg[b.dataset.apInvia]; disegna(); });
    view.querySelectorAll("[data-ap-storico]").forEach(b => b.onclick = async () => { const id = b.dataset.apStorico; A.aperta = A.aperta === id ? null : id; disegna(); if (A.aperta) { await storico(id); disegna(); } });
    view.querySelectorAll("[data-ap-del]").forEach(b => b.onclick = async () => { if (!confirm("Ritiro questa richiesta? Il link smette di funzionare.")) return; const { error } = await sb.from("approvazioni").delete().eq("id", b.dataset.apDel); if (error) return toast("Non sono riuscita a ritirarla"); toast("Richiesta ritirata"); await carica(); disegna(); });
    const form = $("apForm"); if (!form) return;
    $("apCli").onchange = async (e) => {
      const box = $("apRefBox"); box.style.display = "none"; if (!e.target.value) return;
      const { data } = await sb.from("client_whatsapp").select("nome, numero").eq("client_id", e.target.value);
      if (!data?.length) return;
      $("apRef").innerHTML = `<option value="">scrivo io i dati qui sotto</option>` + data.map((w, i) => `<option value="${i}">${esc(w.nome || "Referente")} (+${esc(cifre(w.numero))})</option>`).join("");
      box.style.display = ""; $("apRef").onchange = (ev) => { const w = data[Number(ev.target.value)]; if (!w) return; form.approvatore_nome.value = w.nome || ""; form.approvatore_telefono.value = "+" + cifre(w.numero); };
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form)), btn = form.querySelector("button[type=submit]");
      let tel = cifre(f.approvatore_telefono); if (tel && tel.length >= 9 && tel.length <= 10 && tel[0] === "3") tel = "39" + tel;
      const mail = f.approvatore_email.trim();
      if (!tel && !mail) return toast("Serve il WhatsApp o l'email di chi deve approvare");
      if (tel && (tel.length < 8 || tel.length > 15)) return toast("Il numero non sembra giusto: scrivilo con il prefisso");
      btn.disabled = true; btn.textContent = "Salvo…";
      const allegati = [], files = [...($("apFile")?.files ?? [])].slice(0, 5), cartella = f.client_id || S.me.user_id;
      try {
        for (const file of files) {
          if (file.size > 10 * 1024 * 1024) throw new Error(`"${file.name}" supera i 10 MB`);
          if (!/^(application\/pdf|image\/(png|jpe?g|webp|heic))$/i.test(file.type)) throw new Error(`"${file.name}" non è un PDF o un'immagine`);
          const pulito = file.name.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-").slice(-80) || "file";
          const path = `${cartella}/approvazioni/${Date.now()}-${pulito}`;
          const up = await sb.storage.from("documenti").upload(path, file, { contentType:file.type, upsert:false });
          if (up.error) throw new Error("Non sono riuscita a caricare " + file.name);
          allegati.push(path);
        }
        const { data, error } = await sb.from("approvazioni").insert({ titolo:f.titolo.trim(), tipo:f.tipo, client_id:f.client_id || null, descrizione:f.descrizione.trim() || null,
          approvatore_nome:f.approvatore_nome.trim(), approvatore_telefono:tel || null, approvatore_email:mail || null, allegati }).select("id").single();
        if (error) throw error;
        const j = await chiama({ azione:"invia", id:data.id });
        toast(j.ok ? "Richiesta mandata: " + (j.esiti ?? []).join(", ") : "Richiesta salvata, ma l'avviso non è partito: copia il link e mandalo tu");
        A.form = false; A.vista = "attesa"; await carica(); disegna();
      } catch (err) { toast(/check|violates/i.test(err.message) ? "Controlla numero ed email di chi approva" : err.message); btn.disabled = false; btn.textContent = "Salva e manda la richiesta"; }
    };
  }

  async function pagina() {
    const view = $("view"); if (!view) return;
    if (!A.righe.length) view.innerHTML = `<div class="card"><p class="note">Carico le richieste…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere le approvazioni: ${esc(e.message)}</p></div>`; return; }
    if (S.view === "approva-doc") disegna();
  }

  // ---------- aggancio al menu ----------
  const nav = $("nav");
  const btn = document.createElement("button"); btn.dataset.v = "approva-doc"; btn.textContent = "Approva documenti"; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "approva-doc"; render(); };
  const sheet = document.querySelector(".th-sheet");
  let voce = null;
  if (sheet) {
    voce = document.createElement("button"); voce.textContent = "📄 Approva documenti"; voce.style.display = "none";
    voce.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "approva-doc"; render(); window.scrollTo({ top: 0 }); };
    sheet.insertBefore(voce, sheet.children[3] ?? null);
  }
  const orig = render;
  render = function () {
    const ok = staff();
    btn.style.display = ok ? "" : "none"; if (voce) voce.style.display = ok ? "" : "none";
    if (S.view === "approva-doc" && ok) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "approva-doc"));
      document.querySelectorAll(".th-bar button").forEach(b => b.classList.toggle("on", b.dataset.th === "altro"));
      pagina(); return;
    }
    orig();
  };
  const vuole = new URLSearchParams(location.search).get("v") === "approvazioni" || new URLSearchParams(location.search).get("v") === "approva-doc";
  let giri = 0;
  const pronto = setInterval(() => {
    giri++;
    if (S.me && staff()) { clearInterval(pronto); btn.style.display = ""; if (voce) voce.style.display = ""; if (vuole) { const vai = () => { if (S.view === "approva-doc") return; if (S.view !== "home" && S.view !== undefined) return; S.view = "approva-doc"; render(); }; S.view = "approva-doc"; render(); setTimeout(vai, 900); setTimeout(vai, 2200); } }
    if (giri > 60) clearInterval(pronto);
  }, 500);
})();
