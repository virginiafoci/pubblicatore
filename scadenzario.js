// Scadenzario generale (27/12/2026): contratti, rinnovi, assicurazioni, documenti e pagamenti, separato dai post.
// Tabella "scadenze". Ognuno vede le proprie e quelle dei clienti che segue (regole nel database).
// Gli avvisi su WhatsApp e il riepilogo del lunedì partono dal server (funzione "scadenze"): qui c'è solo la pagina.
// Titoli, note e nomi dei file sono testo scritto da persone: si mostrano sempre con esc(), mai eseguiti.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #szPage .sz-num { display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end; margin:0 0 12px; padding:10px 12px; background:#f6f7fb; border-radius:12px; } #szPage .sz-num label { flex:1; min-width:200px; font-size:13px; } #szPage .sz-num input { display:block; width:100%; margin-top:4px; } #szPage .sz-num small { flex-basis:100%; color:#6b7280; font-size:12px; }
    #szPage h2 { margin:0 0 4px; } #szPage .sz-top { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:10px 0 14px; }
    #szPage .sz-top select { width:auto; min-width:140px; } #szPage .sz-seg { display:inline-flex; border:1px solid var(--line); border-radius:999px; overflow:hidden; }
    #szPage .sz-seg button { border:0; border-radius:0; background:transparent; padding:7px 14px; font-size:13px; } #szPage .sz-seg button.on { background:var(--ink); color:#fff; }
    .sz-riga { display:flex; gap:12px; align-items:flex-start; padding:12px 0; border-top:1px solid var(--line); } .sz-riga:first-child { border-top:0; }
    .sz-quando { flex:none; width:92px; font-weight:700; font-size:14px; line-height:1.25; } .sz-quando small { display:block; font-weight:500; font-size:11px; color:var(--muted); }
    .sz-late .sz-quando, .sz-late .sz-quando small { color:#b42318; } .sz-soon .sz-quando { color:#b54708; }
    .sz-corpo { flex:1; min-width:0; } .sz-corpo b { font-size:15px; } .sz-corpo .sz-sub { font-size:12px; color:var(--muted); margin-top:2px; overflow-wrap:anywhere; }
    .sz-tag { display:inline-block; font-size:11px; padding:1px 8px; border-radius:99px; border:1px solid var(--line); margin-right:6px; white-space:nowrap; }
    .sz-all a { font-size:12px; margin-right:10px; } .sz-fatta .sz-corpo b { text-decoration:line-through; color:var(--muted); }
    .sz-riga .sz-ok { flex:none; font-size:12px; padding:6px 12px; white-space:nowrap; } .sz-riga .sz-del { flex:none; border:0; background:none; color:var(--muted); font-size:15px; padding:4px 6px; }
    #szForm { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px,1fr)); gap:10px; margin-top:12px; } #szForm label { font-size:12px; color:var(--muted); display:grid; gap:4px; }
    #szForm .sz-wide { grid-column:1 / -1; } #szHome .sz-riga { padding:9px 0; } #szHome .sz-quando { width:84px; font-size:13px; }
    @media (max-width:600px) { .sz-riga { flex-wrap:wrap; } .sz-quando { width:auto; } .sz-corpo { flex-basis:100%; order:3; } .sz-riga .sz-ok { margin-left:auto; } }
  `;
  document.head.appendChild(st);

  const CAT = { contratto:"Contratto", rinnovo:"Rinnovo", assicurazione:"Assicurazione", documento:"Documento", pagamento:"Pagamento", altro:"Altro" };
  const CATX = { richiamo:"Richiamo", passo:"Checklist" }; // righe create da altre sezioni: i passi delle checklist si vedono nella Home, non in questa pagina
  const RIC = { nessuna:"Una volta sola", mensile:"Ogni mese", trimestrale:"Ogni tre mesi", annuale:"Ogni anno" };
  const Z = { righe:[], cat:"", cli:"", vista:"aperte", form:false, carico:false };
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const oggi = () => romeDay(new Date().toISOString());
  const piu = (g) => romeDay(new Date(Date.now() + g * 864e5).toISOString());
  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"numeric", month:"short", year:"numeric" });
  const nomeCli = (id) => S.clients.find(c => c.id === id)?.name ?? "";
  const giorni = (d) => Math.round((new Date(d + "T12:00:00") - new Date(oggi() + "T12:00:00")) / 864e5);
  const fra = (d) => { const g = giorni(d); return g < 0 ? (g === -1 ? "scaduta ieri" : `scaduta da ${-g} giorni`) : g === 0 ? "oggi" : g === 1 ? "domani" : `tra ${g} giorni`; };
  const nomePers = (id) => { const p = (Z.persone ?? []).find(x => x.user_id === id); return p ? (p.name || String(p.email ?? "").split("@")[0]) : ""; };
  // gli allegati stanno in un archivio privato: si aprono con un link firmato che scade dopo 10 minuti
  async function apriDoc(p) { const { data, error } = await sb.storage.from("documenti").createSignedUrl(p, 600); if (error || !data?.signedUrl) return toast("Non riesco ad aprire il documento"); window.open(data.signedUrl, "_blank", "noopener"); }
  const nomeFile = (p) => String(p).split("/").pop().replace(/^\d+-/, "");

  async function carica() {
    const { data, error } = await sb.from("scadenze").select("*").order("data_scadenza", { ascending:true }).limit(2000);
    if (error) throw error;
    Z.righe = data ?? [];
    const { data: pp } = await sb.from("profiles").select("user_id, name, email, role, whatsapp_avvisi").in("role", ["admin", "titolare", "collaboratore"]);
    Z.persone = (pp ?? []).filter(p => !/revisore/i.test(p.name ?? "")); Z.mioNumero = Z.persone.find(p => p.user_id === S.me?.user_id)?.whatsapp_avvisi ?? "";
  }

  function riga(r, breve) {
    const g = giorni(r.data_scadenza), fatta = r.stato === "fatta";
    const cls = fatta ? "sz-fatta" : g < 0 ? "sz-late" : g <= Math.max(7, r.anticipo_giorni) ? "sz-soon" : "";
    const sub = [nomeCli(r.client_id), r.assegnata_a && nomePers(r.assegnata_a) ? "assegnata a " + nomePers(r.assegnata_a) : "", r.ricorrenza !== "nessuna" ? RIC[r.ricorrenza].toLowerCase() : "", !breve && !fatta ? `avviso ${r.anticipo_giorni} giorni prima` : "",
      fatta && r.fatta_il ? "chiusa il " + fmt(romeDay(r.fatta_il)) + (String(r.fatta_da ?? "").startsWith("whatsapp:") ? " da WhatsApp" : "") : ""].filter(Boolean).map(esc).join(" · ");
    return `<div class="sz-riga ${cls}">
      <div class="sz-quando">${esc(fmt(r.data_scadenza))}${fatta ? "" : `<small>${esc(fra(r.data_scadenza))}</small>`}</div>
      <div class="sz-corpo"><span class="sz-tag">${esc(CAT[r.categoria] ?? CATX[r.categoria] ?? r.categoria)}</span><b>${esc(r.titolo)}</b>
        ${sub ? `<div class="sz-sub">${sub}</div>` : ""}${!breve && r.note ? `<div class="sz-sub">${esc(r.note)}</div>` : ""}
        ${!breve && r.allegati?.length ? `<div class="sz-sub sz-all">${r.allegati.map(p => `<a href="#" data-sz-doc="${esc(p)}">📎 ${esc(nomeFile(p))}</a>`).join("")}</div>` : ""}</div>
      ${fatta ? `<button class="sz-ok" data-sz-riapri="${r.id}">Riapri</button>` : `<button class="sz-ok primary" data-sz-fatta="${r.id}">Fatta</button>`}
      ${breve ? "" : `<button class="sz-del" data-sz-del="${r.id}" title="Elimina" aria-label="Elimina la scadenza">✕</button>`}</div>`;
  }

  function azioni(dove, ridisegna) {
    dove.querySelectorAll("[data-sz-fatta]").forEach(b => b.onclick = async () => {
      b.disabled = true;
      const { error } = await sb.from("scadenze").update({ stato:"fatta" }).eq("id", b.dataset.szFatta);
      if (error) { b.disabled = false; return toast(error.message); }
      const r = Z.righe.find(x => x.id === b.dataset.szFatta);
      toast(r && r.ricorrenza !== "nessuna" ? "Fatta. Ho creato la prossima scadenza" : "Segnata come fatta");
      await carica().catch(() => null); ridisegna();
    });
    dove.querySelectorAll("[data-sz-riapri]").forEach(b => b.onclick = async () => {
      const { error } = await sb.from("scadenze").update({ stato:"aperta" }).eq("id", b.dataset.szRiapri);
      if (error) return toast(error.message);
      await carica().catch(() => null); ridisegna();
    });
    dove.querySelectorAll("[data-sz-del]").forEach(b => b.onclick = async () => {
      const r = Z.righe.find(x => x.id === b.dataset.szDel);
      if (!confirm(`Eliminare la scadenza "${r?.titolo ?? ""}"? Non si può annullare.`)) return;
      const { error } = await sb.from("scadenze").delete().eq("id", b.dataset.szDel);
      if (error) return toast(error.message);
      await carica().catch(() => null); ridisegna();
    });
  }

  function disegna() {
    const view = $("view"); if (!view || S.view !== "scadenze") return;
    const o = oggi();
    const lista = Z.righe.filter(r => r.categoria !== "passo" && (Z.vista === "aperte" ? r.stato === "aperta" : r.stato === "fatta") && (!Z.cat || r.categoria === Z.cat) && (!Z.cli || (Z.cli === "-" ? !r.client_id : r.client_id === Z.cli)) && (!Z.pers || (r.assegnata_a ?? r.owner_id) === Z.pers));
    if (Z.vista === "fatte") lista.sort((a, b) => String(b.fatta_il ?? "").localeCompare(String(a.fatta_il ?? "")));
    const aperte = Z.righe.filter(r => r.stato === "aperta" && r.categoria !== "passo"), tardi = aperte.filter(r => r.data_scadenza < o).length;
    const clienti = [...new Set(Z.righe.map(r => r.client_id).filter(Boolean))].map(id => [id, nomeCli(id)]).filter(x => x[1]).sort((a, b) => a[1].localeCompare(b[1]));
    view.innerHTML = `<div class="card" id="szPage">
      <h2>Scadenze</h2>
      <p class="note">Contratti, rinnovi, assicurazioni, documenti e pagamenti. ${aperte.length} aperte${tardi ? `, <b style="color:#b42318">${tardi} già passate</b>` : ""}. L'avviso parte da solo qualche giorno prima e il giorno prima, alle 8:30.</p>
      <div class="sz-top">
        <button class="primary" id="szNuova">${Z.form ? "Chiudi" : "+ Nuova scadenza"}</button>
        <span class="sz-seg"><button data-sz-v="aperte" class="${Z.vista === "aperte" ? "on" : ""}">Aperte</button><button data-sz-v="fatte" class="${Z.vista === "fatte" ? "on" : ""}">Fatte</button></span>
        <select id="szCat" aria-label="Categoria"><option value="">Tutte le categorie</option>${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${Z.cat === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        <select id="szCli" aria-label="Cliente"><option value="">Tutti i clienti</option><option value="-" ${Z.cli === "-" ? "selected" : ""}>Senza cliente</option>${clienti.map(([id, n]) => `<option value="${id}" ${Z.cli === id ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
        ${(Z.persone ?? []).length > 1 ? `<select id="szPers" aria-label="Persona"><option value="">Tutte le persone</option>${Z.persone.map(p => `<option value="${p.user_id}" ${Z.pers === p.user_id ? "selected" : ""}>${esc(nomePers(p.user_id))}</option>`).join("")}</select>` : ""}
      </div>
      <div class="sz-num"><label>Il tuo numero WhatsApp per gli avvisi<input id="szNum" inputmode="tel" maxlength="20" value="${esc(Z.mioNumero ? "+" + Z.mioNumero : "")}" placeholder="es. 333 1234567"></label><button id="szNumSalva">Salva numero</button><small>${Z.mioNumero ? "Gli avvisi delle tue scadenze arrivano qui. Se WhatsApp non parte, arrivano per email." : "Senza numero gli avvisi ti arrivano per email."}</small></div>
      ${Z.form ? `<form id="szForm">
        <label class="sz-wide">Cosa scade<input name="titolo" required maxlength="200" placeholder="es. Rinnovo assicurazione furgone"></label>
        <label>Categoria<select name="categoria">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>Giorno della scadenza<input name="data_scadenza" type="date" required min="2000-01-01"></label>
        <label>Si ripete<select name="ricorrenza">${Object.entries(RIC).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>Avvisa quanti giorni prima<input name="anticipo_giorni" type="number" min="0" max="365" value="7" required></label>
        <label>Cliente (facoltativo)<select name="client_id" id="szFCli"><option value="">nessuno, è una scadenza mia</option>${S.clients.filter(c => !c.archived).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
        ${(Z.persone ?? []).length > 1 ? `<label>Chi se ne occupa<select name="assegnata_a"><option value="">io</option>${Z.persone.filter(p => p.user_id !== S.me?.user_id).map(p => `<option value="${p.user_id}">${esc(nomePers(p.user_id))}</option>`).join("")}</select></label>` : ""}
        <label class="sz-wide">Note<input name="note" maxlength="4000" placeholder="facoltative"></label>
        <label class="sz-wide" id="szFAll" style="display:none">Allegati (PDF o immagini, massimo 5 file da 10 MB)<input type="file" id="szFile" multiple accept=".pdf,image/*"></label>
        <p class="note sz-wide" id="szFNota" style="margin:0">Scegli un cliente per poter allegare documenti. L'avviso arriva su WhatsApp a chi se ne occupa.</p>
        <div class="sz-wide"><button class="primary" type="submit">Salva la scadenza</button></div>
      </form>` : ""}
      <div style="margin-top:6px">${lista.map(r => riga(r)).join("") || `<p class="note">${Z.vista === "aperte" ? "Nessuna scadenza aperta. Aggiungi la prima con “+ Nuova scadenza”." : "Nessuna scadenza chiusa."}</p>`}</div>
    </div>`;
    $("szNuova").onclick = () => { Z.form = !Z.form; disegna(); };
    view.querySelectorAll("[data-sz-v]").forEach(b => b.onclick = () => { Z.vista = b.dataset.szV; disegna(); });
    $("szCat").onchange = (e) => { Z.cat = e.target.value; disegna(); };
    $("szCli").onchange = (e) => { Z.cli = e.target.value; disegna(); };
    if ($("szPers")) $("szPers").onchange = (e) => { Z.pers = e.target.value; disegna(); };
    view.querySelectorAll("[data-sz-doc]").forEach(a => a.onclick = (e) => { e.preventDefault(); apriDoc(a.dataset.szDoc); });
    $("szNumSalva").onclick = async () => { const { data, error } = await sb.rpc("imposta_mio_whatsapp", { p_numero: $("szNum").value }); if (error) return toast(/non valido/i.test(error.message) ? "Numero non valido: scrivilo con il prefisso, es. 39 333 1234567" : "Non sono riuscita a salvare il numero"); Z.mioNumero = data ?? ""; toast(data ? "Numero salvato" : "Numero tolto"); disegna(); };
    azioni(view, disegna);
    const form = $("szForm"); if (!form) return;
    $("szFCli").onchange = (e) => { $("szFAll").style.display = e.target.value ? "" : "none"; $("szFNota").style.display = e.target.value ? "none" : ""; };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form)), btn = form.querySelector("button[type=submit]");
      const ant = parseInt(f.anticipo_giorni, 10);
      if (!f.titolo.trim()) return toast("Scrivi cosa scade");
      if (!(ant >= 0 && ant <= 365)) return toast("I giorni di anticipo vanno da 0 a 365");
      btn.disabled = true; btn.textContent = "Salvo…";
      const allegati = [], files = f.client_id ? [...($("szFile")?.files ?? [])].slice(0, 5) : [];
      try {
        for (const file of files) {
          if (file.size > 10 * 1024 * 1024) throw new Error(`"${file.name}" supera i 10 MB`);
          if (!/^(application\/pdf|image\/(png|jpe?g|webp|heic))$/i.test(file.type)) throw new Error(`"${file.name}" non è un PDF o un'immagine`);
          const pulito = file.name.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-").slice(-80) || "file";
          const path = `${f.client_id}/scadenze/${Date.now()}-${pulito}`;
          const up = await sb.storage.from("documenti").upload(path, file, { contentType:file.type, upsert:false });
          if (up.error) throw new Error("Non sono riuscita a caricare " + file.name);
          allegati.push(path);
        }
        const { error } = await sb.from("scadenze").insert({ titolo:f.titolo.trim(), categoria:f.categoria, data_scadenza:f.data_scadenza, ricorrenza:f.ricorrenza,
          anticipo_giorni:ant, client_id:f.client_id || null, assegnata_a:f.assegnata_a || null, note:f.note.trim() || null, allegati });
        if (error) throw error;
        toast("Scadenza salvata"); Z.form = false; await carica(); disegna();
      } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = "Salva la scadenza"; }
    };
  }

  async function pagina() {
    const view = $("view"); if (!view) return;
    if (!Z.righe.length) view.innerHTML = `<div class="card"><p class="note">Carico le scadenze…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere le scadenze: ${esc(e.message)}</p></div>`; return; }
    if (S.view === "scadenze") disegna();
  }

  // ---------- riquadro "In scadenza" nella Home ----------
  async function home() {
    if (S.view !== "home" || !staff() || Z.carico) return;
    const view = $("view"); if (!view || !view.children.length || view.querySelector("#szHome")) return;
    Z.carico = true;
    try {
      await carica();
      if (S.view !== "home" || view.querySelector("#szHome")) return;
      const fine = piu(30), lista = Z.righe.filter(r => r.stato === "aperta" && r.data_scadenza <= fine);
      const card = document.createElement("div"); card.className = "card"; card.id = "szHome"; card.style.marginTop = "16px";
      card.innerHTML = `<h3>In scadenza</h3>
        ${lista.length ? lista.slice(0, 6).map(r => riga(r, true)).join("") : `<p class="note">Niente in scadenza nei prossimi 30 giorni.</p>`}
        <p style="margin:10px 0 0"><a href="#" id="szTutte">${lista.length > 6 ? `Vedi tutte (${lista.length})` : "Apri lo scadenzario"}</a></p>`;
      const anchor = view.querySelector("#dlCard") ?? [...view.querySelectorAll(".card")].find(c => c.querySelector(".hm-soon"));
      anchor ? anchor.before(card) : view.appendChild(card);
      card.querySelector("#szTutte").onclick = (e) => { e.preventDefault(); S.view = "scadenze"; render(); window.scrollTo({ top: 0 }); };
      azioni(card, () => { card.remove(); home(); });
    } catch (_) { /* la Home resta com'è */ }
    finally { Z.carico = false; }
  }
  new MutationObserver(() => home()).observe($("view"), { childList:true });

  // ---------- aggancio al menu ----------
  const nav = $("nav");
  const btn = document.createElement("button"); btn.dataset.v = "scadenze"; btn.textContent = "Scadenze"; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "scadenze"; render(); };
  const sheet = document.querySelector(".th-sheet");
  let voce = null;
  if (sheet) {
    voce = document.createElement("button"); voce.textContent = "📅 Scadenze"; voce.className = "th-sz"; voce.style.display = "none";
    voce.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "scadenze"; render(); window.scrollTo({ top: 0 }); };
    sheet.insertBefore(voce, sheet.children[2] ?? null);
  }
  const orig = render;
  render = function () {
    const ok = staff();
    btn.style.display = ok ? "" : "none"; if (voce) voce.style.display = ok ? "" : "none";
    if (S.view === "scadenze" && ok) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "scadenze"));
      document.querySelectorAll(".th-bar button").forEach(b => b.classList.toggle("on", b.dataset.th === "altro"));
      pagina(); return;
    }
    orig();
  };
  // apertura diretta dal link dell'avviso (./?v=scadenze)
  const vuole = new URLSearchParams(location.search).get("v") === "scadenze";
  let giri = 0;
  const pronto = setInterval(() => {
    giri++;
    if (S.me && staff()) { clearInterval(pronto); btn.style.display = ""; if (voce) voce.style.display = ""; if (vuole) { const vai = () => { if (S.view === "scadenze") return; if (S.view !== "home" && S.view !== undefined) return; S.view = "scadenze"; render(); }; S.view = "scadenze"; render(); setTimeout(vai, 900); setTimeout(vai, 2200); } }
    if (giri > 60) clearInterval(pronto);
  }, 500);
})();
