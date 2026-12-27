// LAVORO INTERNO DEL TEAM (27/12/2026)
// Ogni post può avere una fase di lavorazione (da fare, testo, grafica, video, revisione, pronto), una persona a cui tocca
// e una data. Le note interne restano tra chi lavora: i clienti non le vedono mai (lo garantisce il database).
// - Nell'editor del post compare il riquadro "Lavorazione interna".
// - La pagina "Il mio lavoro" mostra a ognuno cosa gli tocca, con i ritardi in rosso; chi gestisce il team vede anche gli altri.
// Fase e assegnazione non cambiano lo stato del post: l'avviso al cliente e l'uscita seguono le regole di sempre.
// Le note sono testo scritto da persone: si mostrano sempre con esc(), mai eseguite.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #lvBox { border:1px solid var(--line); border-radius:14px; padding:12px; margin-top:14px; } #lvBox h4 { margin:0 0 8px; font-size:14px; }
    #lvBox .lv-r { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px,1fr)); gap:8px; } #lvBox label { font-size:12px; color:var(--muted); display:grid; gap:4px; margin:0; }
    .lv-nota { border-top:1px solid var(--line); padding:8px 0; font-size:13px; overflow-wrap:anywhere; white-space:pre-wrap; } .lv-nota small { color:var(--muted); display:block; white-space:normal; }
    #lvPage h2 { margin:0 0 4px; } .lv-riga { display:flex; gap:10px; align-items:center; padding:10px 0; border-top:1px solid var(--line); flex-wrap:wrap; }
    .lv-riga .lv-q { flex:none; width:96px; font-size:13px; font-weight:700; } .lv-riga .lv-q small { display:block; font-weight:500; font-size:11px; color:var(--muted); }
    .lv-riga .lv-t { flex:1; min-width:160px; font-size:14px; overflow-wrap:anywhere; } .lv-riga .lv-t small { color:var(--muted); display:block; }
    .lv-late .lv-q, .lv-late .lv-q small { color:#b42318; } .lv-fase { font-size:11px; font-weight:700; border-radius:999px; padding:3px 9px; background:#eef3fb; color:#14284b; white-space:nowrap; }
    .lv-seg { display:inline-flex; border:1px solid var(--line); border-radius:999px; overflow:hidden; margin:10px 0; } .lv-seg button { border:0; border-radius:0; background:transparent; padding:7px 14px; font-size:13px; } .lv-seg button.on { background:var(--ink); color:#fff; }
  `;
  document.head.appendChild(st);
  const FASI = [["da_fare", "Da fare"], ["testo", "Testo"], ["grafica", "Grafica"], ["video", "Video"], ["revisione", "Revisione interna"], ["pronto", "Pronto per il cliente"]];
  const nomeFase = (k) => FASI.find(f => f[0] === k)?.[1] ?? "";
  const L = { persone:null, posts:[], vista:"mie" };
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const capo = () => ["admin", "titolare"].includes(S.me?.role);
  const oggi = () => romeDay(new Date().toISOString());
  const nomeP = (id) => { const p = (L.persone ?? []).find(x => x.user_id === id); return p ? (p.name || String(p.email ?? "").split("@")[0]) : ""; };
  async function persone() {
    if (L.persone) return L.persone;
    const { data } = await sb.from("profiles").select("user_id, name, email, role, azienda_id").in("role", ["admin", "titolare", "collaboratore"]);
    // l'amministratore vede anche i profili delle altre aziende: qui servono solo le persone del suo team
    const mie = (p) => S.me.role !== "admin" || (["admin", "collaboratore"].includes(p.role) && !p.azienda_id);
    L.persone = (data ?? []).filter(p => !/revisore/i.test(p.name ?? "") && mie(p)); return L.persone;
  }

  // ---------- riquadro nell'editor del post ----------
  async function riquadro() {
    const dlg = $("dlg"); if (!dlg) return;
    dlg.querySelector("#lvBox")?.remove();
    const p = S.editing; if (!dlg.open || !p?.id || !staff()) return;
    await persone(); if (S.editing?.id !== p.id) return;
    const { data: note } = await sb.from("post_note").select("id, autore, testo, created_at").eq("post_id", p.id).order("created_at");
    if (S.editing?.id !== p.id || !dlg.open) return;
    dlg.querySelector("#lvBox")?.remove();
    const box = document.createElement("div"); box.id = "lvBox";
    box.innerHTML = `<h4>Lavorazione interna</h4>
      <div class="lv-r">
        <label>Fase<select id="lvFase"><option value="">Nessuna</option>${FASI.map(([k, t]) => `<option value="${k}" ${p.fase === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>Tocca a<select id="lvChi"><option value="">Nessuno</option>${L.persone.map(u => `<option value="${u.user_id}" ${p.assegnato_a === u.user_id ? "selected" : ""}>${esc(u.name || String(u.email ?? "").split("@")[0])}</option>`).join("")}</select></label>
        <label>Entro il<input type="date" id="lvEntro" value="${esc(p.fase_entro ?? "")}"></label>
      </div>
      <p class="note" style="margin:8px 0 4px">Note interne: il cliente non le vede.</p>
      <div id="lvNote">${(note ?? []).map(n => `<div class="lv-nota" data-nt>${esc(n.testo)}<small>${esc(nomeP(n.autore))} · ${esc(new Date(n.created_at).toLocaleString("it-IT", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" }))}</small></div>`).join("")}</div>
      <div class="row" style="margin-top:8px"><input id="lvTesto" maxlength="2000" placeholder="Scrivi una nota per il team" style="flex:1"><button type="button" id="lvAggiungi">Aggiungi</button></div>`;
    const piede = $("btnSave")?.closest("p"); (piede?.parentNode ?? dlg.querySelector(".in")).insertBefore(box, piede ?? null);
    const salva = async () => {
      const campi = { fase: box.querySelector("#lvFase").value || null, assegnato_a: box.querySelector("#lvChi").value || null, fase_entro: box.querySelector("#lvEntro").value || null };
      const { error } = await sb.from("posts").update(campi).eq("id", p.id);
      if (error) return toast(error.message);
      Object.assign(p, campi); const q = S.posts?.find(x => x.id === p.id); if (q) Object.assign(q, campi); toast("Lavorazione salvata");
    };
    box.querySelectorAll("#lvFase, #lvChi, #lvEntro").forEach(el => el.onchange = salva);
    box.querySelector("#lvAggiungi").onclick = async () => {
      const t = box.querySelector("#lvTesto").value.trim(); if (!t) return;
      const { error } = await sb.from("post_note").insert({ post_id: p.id, client_id: p.client_id, testo: t.slice(0, 2000) });
      if (error) return toast(error.message); riquadro();
    };
  }
  const dlg = $("dlg");
  if (dlg) new MutationObserver(() => { if (dlg.open) setTimeout(riquadro, 60); else dlg.querySelector("#lvBox")?.remove(); }).observe(dlg, { attributes:true, attributeFilter:["open"] });

  // ---------- pagina "Il mio lavoro" ----------
  async function carica() {
    await persone();
    const { data, error } = await sb.from("posts").select("id, client_id, scheduled_at, status, fase, assegnato_a, fase_entro, caption_facebook, caption_instagram, caption_linkedin")
      .not("fase", "is", null).neq("status", "pubblicato").order("fase_entro", { ascending:true, nullsFirst:false }).limit(500);
    if (error) throw error; L.posts = data ?? [];
  }
  function disegna() {
    const view = $("view"); if (!view || S.view !== "lavoro") return;
    const og = oggi();
    const mie = L.posts.filter(p => p.assegnato_a === S.me.user_id && p.fase !== "pronto");
    const elenco = L.vista === "mie" ? mie : L.posts;
    const riga = (p) => { const tardi = p.fase_entro && p.fase_entro < og && p.fase !== "pronto"; const t = String(p.caption_facebook ?? p.caption_instagram ?? p.caption_linkedin ?? "").slice(0, 110);
      return `<div class="lv-riga ${tardi ? "lv-late" : ""}"><div class="lv-q">${p.fase_entro ? esc(new Date(p.fase_entro + "T12:00:00").toLocaleDateString("it-IT", { day:"numeric", month:"short" })) : "Senza data"}<small>${tardi ? "in ritardo" : "esce " + esc(new Date(p.scheduled_at).toLocaleDateString("it-IT", { day:"numeric", month:"short" }))}</small></div>
        <div class="lv-t"><span data-nt>${esc(S.clients.find(c => c.id === p.client_id)?.name ?? "")}</span><small data-nt>${esc(t || "Senza testo")}</small></div>
        <span class="lv-fase">${esc(nomeFase(p.fase))}</span>${L.vista === "tutti" ? `<small style="color:var(--muted)" data-nt>${esc(nomeP(p.assegnato_a) || "Non assegnato")}</small>` : ""}
        <button data-lv-apri="${p.id}">Apri</button></div>`; };
    view.innerHTML = `<div class="card" id="lvPage"><h2>Il mio lavoro</h2>
      <p class="note" style="margin:0">I post che hanno una fase di lavorazione. La fase si imposta aprendo il post, nel riquadro "Lavorazione interna".</p>
      ${capo() ? `<div class="lv-seg"><button data-lv-v="mie" class="${L.vista === "mie" ? "on" : ""}">Tocca a me</button><button data-lv-v="tutti" class="${L.vista === "tutti" ? "on" : ""}">Tutto il team</button></div>` : ""}
      ${elenco.map(riga).join("") || `<p class="note" style="margin-top:12px">${L.vista === "mie" ? "Niente in lavorazione per te." : "Nessun post in lavorazione."}</p>`}</div>`;
    view.querySelectorAll("[data-lv-v]").forEach(b => b.onclick = () => { L.vista = b.dataset.lvV; disegna(); });
    view.querySelectorAll("[data-lv-apri]").forEach(b => b.onclick = async () => {
      let p = S.posts?.find(x => x.id === b.dataset.lvApri);
      if (!p) { const r = await sb.from("posts").select("*").eq("id", b.dataset.lvApri).maybeSingle(); p = r.data; }
      if (!p) return toast("Post non trovato");
      S.client = p.client_id; openEditor(p);
    });
  }
  async function pagina() {
    const view = $("view"); if (!view) return;
    view.innerHTML = `<div class="card"><p class="note">Carico il lavoro…</p></div>`;
    try { await carica(); } catch (e) { view.innerHTML = `<div class="card"><p class="note">Non riesco a leggere il lavoro: ${esc(e.message)}</p></div>`; return; }
    disegna();
  }

  // ---------- aggancio al menu ----------
  const btn = document.createElement("button"); btn.dataset.v = "lavoro"; btn.textContent = "Il mio lavoro"; btn.style.display = "none";
  $("nav")?.appendChild(btn);
  btn.onclick = () => { S.view = "lavoro"; render(); };
  const sheet = document.querySelector(".th-sheet"); let voce = null;
  if (sheet) { voce = document.createElement("button"); voce.textContent = "🧩 Il mio lavoro"; voce.style.display = "none";
    voce.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "lavoro"; render(); window.scrollTo({ top:0 }); }; sheet.appendChild(voce); }
  const orig = render;
  render = function () {
    const ok = staff(); btn.style.display = ok ? "" : "none"; if (voce) voce.style.display = ok ? "" : "none";
    if (S.view === "lavoro" && ok) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "lavoro"));
      pagina(); return;
    }
    orig();
  };
})();
