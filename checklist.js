// Checklist dei processi (27/12/2026): un modello è un elenco di passi, ognuno con il suo giorno. Avviare una checklist crea un passo
// per riga nella tabella "scadenze" (categoria "passo"): così avvisi, limite giornaliero e chiusura con "fatto" su WhatsApp
// seguono le stesse regole dello scadenzario. Qui c'è solo la pagina.
// Nomi, titoli e passi sono testo scritto da persone: si mostrano sempre con esc(), mai eseguiti.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #ckPage h2 { margin:0 0 4px; } #ckPage .ck-top { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:10px 0 14px; }
    #ckPage .ck-seg { display:inline-flex; border:1px solid var(--line); border-radius:999px; overflow:hidden; }
    #ckPage .ck-seg button { border:0; border-radius:0; background:transparent; padding:7px 14px; font-size:13px; } #ckPage .ck-seg button.on { background:var(--ink); color:#fff; }
    .ck-box { border:1px solid var(--line); border-radius:14px; padding:14px; margin-top:12px; }
    .ck-box h3 { margin:0; font-size:16px; overflow-wrap:anywhere; } .ck-box .ck-sub { font-size:12px; color:var(--muted); margin-top:2px; }
    .ck-testa { display:flex; gap:10px; align-items:flex-start; } .ck-testa > div { flex:1; min-width:0; } .ck-testa .ck-del { border:0; background:none; color:var(--muted); font-size:15px; padding:4px 6px; }
    .ck-barra { height:6px; border-radius:99px; background:#eceef4; margin:10px 0 4px; overflow:hidden; } .ck-barra i { display:block; height:100%; background:#1a7f4b; }
    .ck-passo { display:flex; gap:10px; align-items:center; padding:9px 0; border-top:1px solid var(--line); }
    .ck-passo .ck-q { flex:none; width:92px; font-size:13px; font-weight:700; line-height:1.25; } .ck-passo .ck-q small { display:block; font-weight:500; font-size:11px; color:var(--muted); }
    .ck-passo .ck-t { flex:1; min-width:0; font-size:14px; overflow-wrap:anywhere; } .ck-passo button { flex:none; font-size:12px; padding:6px 12px; white-space:nowrap; }
    .ck-late .ck-q, .ck-late .ck-q small { color:#b42318; } .ck-late .ck-t { color:#b42318; font-weight:600; } .ck-ok .ck-t { text-decoration:line-through; color:var(--muted); }
    #ckForm, #ckFormM { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px,1fr)); gap:10px; margin-top:12px; } #ckForm label, #ckFormM label { font-size:12px; color:var(--muted); display:grid; gap:4px; }
    #ckForm .ck-wide, #ckFormM .ck-wide { grid-column:1 / -1; } #ckFormM textarea { min-height:150px; font:inherit; }
    .ck-mod ol { margin:8px 0 0; padding-left:20px; font-size:13px; } .ck-mod li { margin:3px 0; } .ck-mod li small { color:var(--muted); }
    @media (max-width:600px) { .ck-passo { flex-wrap:wrap; } .ck-passo .ck-q { width:auto; } .ck-passo .ck-t { flex-basis:100%; order:3; } .ck-passo button { margin-left:auto; } }
  `;
  document.head.appendChild(st);

  const K = { liste:[], passi:[], modelli:[], persone:[], vista:"aperte", form:false, formM:false };
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const oggi = () => romeDay(new Date().toISOString());
  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"numeric", month:"short", year:"numeric" });
  const giorni = (d) => Math.round((new Date(d + "T12:00:00") - new Date(oggi() + "T12:00:00")) / 864e5);
  const fra = (d) => { const g = giorni(d); return g < 0 ? (g === -1 ? "in ritardo da ieri" : `in ritardo di ${-g} giorni`) : g === 0 ? "oggi" : g === 1 ? "domani" : `tra ${g} giorni`; };
  const nomeCli = (id) => S.clients.find(c => c.id === id)?.name ?? "";
  const nomePers = (id) => { const p = K.persone.find(x => x.user_id === id); return p ? (p.name || String(p.email ?? "").split("@")[0]) : ""; };
  const titoloPasso = (p, c) => { const pre = (c?.titolo ?? "") + ": "; return p.titolo.startsWith(pre) ? p.titolo.slice(pre.length) : p.titolo; };

  async function carica() {
    const [a, b, c, d] = await Promise.all([
      sb.from("checklist").select("*").order("created_at", { ascending:false }).limit(500),
      sb.from("scadenze").select("id, checklist_id, passo_ordine, titolo, data_scadenza, stato, fatta_il, fatta_da").eq("categoria", "passo").order("passo_ordine").limit(5000),
      sb.from("checklist_modelli").select("*").order("created_at"),
      sb.from("profiles").select("user_id, name, email, role").in("role", ["admin", "titolare", "collaboratore"]),
    ]);
    if (a.error) throw a.error; if (b.error) throw b.error; if (c.error) throw c.error;
    K.liste = a.data ?? []; K.passi = b.data ?? []; K.modelli = c.data ?? [];
    K.persone = (d.data ?? []).filter(p => !/revisore/i.test(p.name ?? ""));
  }
  const passiDi = (id) => K.passi.filter(p => p.checklist_id === id);
  const chiusa = (id) => { const pp = passiDi(id); return pp.length > 0 && pp.every(p => p.stato === "fatta"); };

  function box(c) {
    const pp = passiDi(c.id), fatti = pp.filter(p => p.stato === "fatta").length, o = oggi();
    const tardi = pp.filter(p => p.stato !== "fatta" && p.data_scadenza < o).length;
    const sub = [nomeCli(c.client_id), c.assegnata_a && nomePers(c.assegnata_a) ? "se ne occupa " + nomePers(c.assegnata_a) : "", "iniziata il " + fmt(c.inizio)].filter(Boolean).map(esc).join(" · ");
    return `<div class="ck-box">
      <div class="ck-testa"><div><h3>${esc(c.titolo)}</h3><div class="ck-sub">${sub}</div></div><button class="ck-del" data-ck-del="${c.id}" title="Elimina" aria-label="Elimina la checklist">✕</button></div>
      <div class="ck-barra"><i style="width:${pp.length ? Math.round(fatti / pp.length * 100) : 0}%"></i></div>
      <div class="ck-sub">${fatti} passi fatti su ${pp.length}${tardi ? ` · <b style="color:#b42318">${tardi} in ritardo</b>` : ""}</div>
      ${pp.map(p => { const fatta = p.stato === "fatta", late = !fatta && p.data_scadenza < o;
        return `<div class="ck-passo ${fatta ? "ck-ok" : late ? "ck-late" : ""}">
          <div class="ck-q">${esc(fmt(p.data_scadenza))}${fatta ? "" : `<small>${esc(fra(p.data_scadenza))}</small>`}</div>
          <div class="ck-t">${esc(titoloPasso(p, c))}${fatta && String(p.fatta_da ?? "").startsWith("whatsapp:") ? ` <small style="color:var(--muted)">da WhatsApp</small>` : ""}</div>
          ${fatta ? `<button data-ck-riapri="${p.id}">Riapri</button>` : `<button class="primary" data-ck-fatto="${p.id}">Fatto</button>`}</div>`; }).join("")}
    </div>`;
  }
  function modello(m) {
    return `<div class="ck-box ck-mod"><div class="ck-testa"><div><h3>${esc(m.nome)}</h3><div class="ck-sub">${esc(m.descrizione ?? "")}${m.owner_id ? "" : `${m.descrizione ? " · " : ""}modello di Aura`}</div></div>
      ${m.owner_id ? `<button class="ck-del" data-ck-delm="${m.id}" title="Elimina" aria-label="Elimina il modello">✕</button>` : ""}</div>
      <ol>${(m.passi ?? []).map(p => `<li>${esc(p.titolo)} <small>${Number(p.giorni) > 0 ? `dopo ${Number(p.giorni)} giorni` : "il giorno di inizio"}</small></li>`).join("")}</ol>
      <p style="margin:10px 0 0"><button data-ck-usa="${m.id}">Avvia questa checklist</button></p></div>`;
  }

  function disegna() {
    const view = $("view"); if (!view || S.view !== "checklist") return;
    const aperte = K.liste.filter(c => !chiusa(c.id)), chiuse = K.liste.filter(c => chiusa(c.id)), o = oggi();
    const tardi = K.passi.filter(p => p.stato !== "fatta" && p.data_scadenza < o).length;
    const lista = K.vista === "aperte" ? aperte : chiuse;
    view.innerHTML = `<div class="card" id="ckPage">
      <h2>Checklist</h2>
      <p class="note">I passi da fare quando parte un lavoro che si ripete. ${aperte.length} in corso${tardi ? `, <b style="color:#b42318">${tardi} passi in ritardo</b>` : ""}. Ogni passo avvisa chi se ne occupa il giorno stesso, alle 8:30: si chiude da qui o rispondendo FATTO su WhatsApp.</p>
      <div class="ck-top">
        <button class="primary" id="ckNuova">${K.form ? "Chiudi" : "+ Avvia una checklist"}</button>
        <span class="ck-seg"><button data-ck-v="aperte" class="${K.vista === "aperte" ? "on" : ""}">In corso</button><button data-ck-v="chiuse" class="${K.vista === "chiuse" ? "on" : ""}">Concluse</button><button data-ck-v="modelli" class="${K.vista === "modelli" ? "on" : ""}">Modelli</button></span>
      </div>
      ${K.form ? `<form id="ckForm">
        <label>Modello<select name="modello" id="ckFMod">${K.modelli.map(m => `<option value="${m.id}" ${K.usa === m.id ? "selected" : ""}>${esc(m.nome)}</option>`).join("")}</select></label>
        <label>Giorno di inizio<input name="inizio" type="date" required value="${oggi()}"></label>
        <label class="ck-wide">Titolo<input name="titolo" maxlength="160" placeholder="es. Nuovo cliente: Studio Rossi"></label>
        <label>Cliente (facoltativo)<select name="client"><option value="">nessuno</option>${S.clients.filter(c => !c.archived).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
        ${K.persone.length > 1 ? `<label>Chi se ne occupa<select name="assegnata"><option value="">io</option>${K.persone.filter(p => p.user_id !== S.me?.user_id).map(p => `<option value="${p.user_id}">${esc(nomePers(p.user_id))}</option>`).join("")}</select></label>` : ""}
        <div class="ck-wide"><button class="primary" type="submit">Avvia la checklist</button></div>
      </form>` : ""}
      ${K.vista === "modelli" ? `
        <p style="margin:0"><button id="ckNuovoM">${K.formM ? "Chiudi" : "+ Nuovo modello"}</button></p>
        ${K.formM ? `<form id="ckFormM">
          <label>Nome del modello<input name="nome" required maxlength="120" placeholder="es. Rinnovo annuale"></label>
          <label>Descrizione (facoltativa)<input name="descrizione" maxlength="500"></label>
          <label class="ck-wide">Passi, uno per riga. Dopo la barra scrivi dopo quanti giorni dall'inizio<textarea name="passi" required placeholder="Manda il preventivo | 0&#10;Richiama il cliente | 3&#10;Firma del contratto | 7"></textarea></label>
          <div class="ck-wide"><button class="primary" type="submit">Salva il modello</button></div>
        </form>` : ""}
        ${K.modelli.map(modello).join("")}` :
        (lista.map(box).join("") || `<p class="note">${K.vista === "aperte" ? "Nessuna checklist in corso. Avviane una con “+ Avvia una checklist”." : "Nessuna checklist conclusa."}</p>`)}
    </div>`;
    $("ckNuova").onclick = () => { K.form = !K.form; K.usa = null; disegna(); };
    view.querySelectorAll("[data-ck-v]").forEach(b => b.onclick = () => { K.vista = b.dataset.ckV; disegna(); });
    view.querySelectorAll("[data-ck-usa]").forEach(b => b.onclick = () => { K.usa = b.dataset.ckUsa; K.form = true; disegna(); window.scrollTo({ top:0, behavior:"smooth" }); });
    const cambia = async (id, stato, b) => {
      b.disabled = true;
      const { error } = await sb.from("scadenze").update({ stato }).eq("id", id);
      if (error) { b.disabled = false; return toast(error.message); }
      await carica().catch(() => null); disegna();
    };
    view.querySelectorAll("[data-ck-fatto]").forEach(b => b.onclick = () => cambia(b.dataset.ckFatto, "fatta", b));
    view.querySelectorAll("[data-ck-riapri]").forEach(b => b.onclick = () => cambia(b.dataset.ckRiapri, "aperta", b));
    view.querySelectorAll("[data-ck-del]").forEach(b => b.onclick = async () => {
      const c = K.liste.find(x => x.id === b.dataset.ckDel);
      if (!confirm(`Eliminare la checklist "${c?.titolo ?? ""}" con tutti i suoi passi? Non si può annullare.`)) return;
      const { error } = await sb.from("checklist").delete().eq("id", b.dataset.ckDel);
      if (error) return toast(error.message);
      await carica().catch(() => null); disegna();
    });
    view.querySelectorAll("[data-ck-delm]").forEach(b => b.onclick = async () => {
      const m = K.modelli.find(x => x.id === b.dataset.ckDelm);
      if (!confirm(`Eliminare il modello "${m?.nome ?? ""}"? Le checklist già avviate restano.`)) return;
      const { error } = await sb.from("checklist_modelli").delete().eq("id", b.dataset.ckDelm);
      if (error) return toast(error.message);
      await carica().catch(() => null); disegna();
    });
    if ($("ckNuovoM")) $("ckNuovoM").onclick = () => { K.formM = !K.formM; disegna(); };
    const form = $("ckForm");
    if (form) form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form)), btn = form.querySelector("button[type=submit]");
      if (!f.modello) return toast("Scegli un modello");
      btn.disabled = true; btn.textContent = "Avvio…";
      const { error } = await sb.rpc("checklist_avvia", { p_modello:f.modello, p_titolo:f.titolo.trim(), p_inizio:f.inizio, p_client:f.client || null, p_assegnata:f.assegnata || null });
      if (error) { btn.disabled = false; btn.textContent = "Avvia la checklist"; return toast(error.message); }
      toast("Checklist avviata"); K.form = false; K.vista = "aperte"; await carica().catch(() => null); disegna();
    };
    const formM = $("ckFormM");
    if (formM) formM.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(formM));
      const passi = f.passi.split(/\n+/).map(r => r.trim()).filter(Boolean).slice(0, 40).map(r => { const i = r.lastIndexOf("|"); const g = i > 0 ? parseInt(r.slice(i + 1), 10) : 0;
        return { titolo:(i > 0 ? r.slice(0, i) : r).trim().slice(0, 160), giorni: g >= 0 && g <= 365 ? g : 0 }; }).filter(p => p.titolo);
      if (!f.nome.trim()) return toast("Scrivi il nome del modello");
      if (!passi.length) return toast("Scrivi almeno un passo");
      const { error } = await sb.from("checklist_modelli").insert({ nome:f.nome.trim(), descrizione:f.descrizione.trim() || null, passi });
      if (error) return toast(error.message);
      toast("Modello salvato"); K.formM = false; await carica().catch(() => null); disegna();
    };
  }

  async function pagina() {
    const view = $("view"); if (!view) return;
    if (!K.modelli.length) view.innerHTML = `<div class="card"><p class="note">Carico le checklist…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere le checklist: ${esc(e.message)}</p></div>`; return; }
    if (S.view === "checklist") disegna();
  }

  // ---------- aggancio al menu ----------
  const nav = $("nav");
  const btn = document.createElement("button"); btn.dataset.v = "checklist"; btn.textContent = "Checklist"; btn.style.display = "none";
  nav?.appendChild(btn);
  btn.onclick = () => { S.view = "checklist"; render(); };
  const sheet = document.querySelector(".th-sheet");
  let voce = null;
  if (sheet) {
    voce = document.createElement("button"); voce.textContent = "☑️ Checklist"; voce.className = "th-ck"; voce.style.display = "none";
    voce.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "checklist"; render(); window.scrollTo({ top:0 }); };
    sheet.insertBefore(voce, sheet.children[2] ?? null);
  }
  const orig = render;
  render = function () {
    const ok = staff();
    btn.style.display = ok ? "" : "none"; if (voce) voce.style.display = ok ? "" : "none";
    if (S.view === "checklist" && ok) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "checklist"));
      document.querySelectorAll(".th-bar button").forEach(b => b.classList.toggle("on", b.dataset.th === "altro"));
      pagina(); return;
    }
    orig();
  };
  const vuole = new URLSearchParams(location.search).get("v") === "checklist";
  let giri = 0;
  const pronto = setInterval(() => {
    giri++;
    if (S.me && staff()) { clearInterval(pronto); btn.style.display = ""; if (voce) voce.style.display = ""; if (vuole) { const vai = () => { if (S.view === "checklist") return; if (S.view !== "home" && S.view !== undefined) return; S.view = "checklist"; render(); }; S.view = "checklist"; render(); setTimeout(vai, 900); setTimeout(vai, 2200); } }
    if (giri > 60) clearInterval(pronto);
  }, 500);
})();
