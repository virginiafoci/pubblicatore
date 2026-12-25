// Aura - PAGINA "AUTOMATICO" (25/12/2026), solo per l'amministratore
// Pausa generale e per pagina, tetto giornaliero, post da controllare e registro di ciò che Aura fa da sola.
// Vale solo per il pilota automatico e le storie automatiche: i post programmati a mano escono sempre.
// I controlli veri li fa il server (funzioni publish e autopilota): qui si leggono e si cambiano le impostazioni.
(function () {
  if (window.__automaticoOn) return; window.__automaticoOn = true;
  const css = document.createElement("style");
  css.textContent = `
    .au-stato { display:flex; gap:14px; align-items:center; flex-wrap:wrap; } .au-stato > div { flex:1; min-width:220px; }
    .au-tw { overflow-x:auto; } .au-tw input[type=number] { width:84px; } .au-tw td { vertical-align:middle; }
    .au-riga { display:flex; gap:10px; align-items:center; width:100%; text-align:left; margin:6px 0; border-radius:12px !important; padding:10px 14px; }
    .au-riga span { flex:1; min-width:0; }
    body.au-on aside { display:none; } body.au-on main { grid-template-columns:minmax(0,1fr); width:100%; box-sizing:border-box; }
    body.au-on #view .card + .card { margin-top:14px; }`;
  document.head.appendChild(css);

  let imp = null, pagine = [], piloti = [], registro = [], errore = null, filtro = "";
  const admin = () => S.me?.role === "admin";
  const quando = (iso) => new Date(iso).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const daControllare = () => S.posts.filter(p => p.status === "da_controllare");
  const ESITO = { fatto: "✅ Fatto", fermato: "✋ Fermato", errore: "⚠️ Errore" };

  function menu() {
    if (!admin()) return;
    let b = document.querySelector('#nav [data-v="automatico"]');
    if (!b) {
      b = document.createElement("button"); b.dataset.v = "automatico"; b.innerHTML = `Automatico<span></span>`;
      b.onclick = () => { S.view = "automatico"; S.checked?.clear?.(); render(); };
      document.getElementById("nav")?.appendChild(b);
    }
    b.classList.toggle("on", S.view === "automatico");
    const sheet = document.querySelector(".th-sheet");      // menu "Altro" sul telefono
    if (sheet && !sheet.querySelector("[data-au]")) {
      const t = document.createElement("button"); t.dataset.au = "1"; t.textContent = "🤖 Automatico";
      t.onclick = () => { sheet.classList.remove("open"); document.querySelector(".th-shade")?.classList.remove("open"); b.click(); };
      sheet.prepend(t);
    }
    const n = daControllare().length;
    b.querySelector("span").innerHTML = n ? `<span class="pill">${n}</span>` : "";
  }

  async function carica() {
    const r = await Promise.all([
      sb.from("automatico_impostazioni").select("*").eq("id", 1).maybeSingle(),
      sb.from("automatico_pagine").select("*"),
      sb.from("autopilot").select("client_id, account_id, enabled"),
      sb.from("registro_automatico").select("*").order("quando", { ascending: false }).limit(200),
    ]);
    errore = r.find(x => x.error)?.error?.message ?? (r[0].data ? null : "impostazioni non trovate");
    imp = r[0].data; pagine = r[1].data ?? []; piloti = r[2].data ?? []; registro = r[3].data ?? [];
  }

  async function salva(richiesta, ok) {
    const { data, error } = await richiesta.select();
    toast(error ? "Non salvato: " + error.message : data?.length === 0 ? "Non salvato: riprova" : ok);
    await carica(); disegna();
  }
  const numero = (v) => { const n = Number(v); return v !== "" && Number.isInteger(n) && n >= 0 && n <= 20 ? n : null; };

  function disegna() {
    if (S.view !== "automatico") return;
    if (errore) { $("view").innerHTML = `<div class="card"><h3>Automatico</h3><p class="note">Non riesco a leggere le impostazioni (${esc(errore)}). Ricarica la pagina.</p></div>`; return; }
    const attivo = (a) => piloti.some(p => p.enabled && p.account_id === a.id);
    const conti = [...S.accounts].sort((a, b) => attivo(b) - attivo(a) || String(a.page_name).localeCompare(b.page_name, "it"));
    const dc = daControllare();
    const righe = registro.filter(r => !filtro || r.esito === filtro);
    $("view").innerHTML = `
      <div class="card"><h3>Automatico</h3>
        <div class="au-stato"><div><b>${imp.pausa ? "⏸ Tutto in pausa" : "▶️ Attivo"}</b>
          <p class="note">${imp.pausa ? "Pilota automatico e storie automatiche sono fermi." : "Il pilota automatico e le storie automatiche possono lavorare."} I post che programmi tu escono sempre.</p></div>
          <button type="button" class="primary" id="auPausa">${imp.pausa ? "Riattiva" : "Metti tutto in pausa"}</button></div>
        <label for="auTetto">Massimo di post automatici al giorno per ogni pagina</label>
        <div class="row"><input id="auTetto" type="number" min="0" max="20" value="${imp.tetto}" style="width:90px"><button type="button" id="auSalva">Salva</button></div></div>
      <div class="card"><h3>Da controllare</h3>${dc.length ? dc.map(p => `<button type="button" class="au-riga" data-apri="${p.id}"><span><b>${esc(clientOf(p.client_id)?.name ?? "")}</b> · ${quando(p.scheduled_at)}<br><small>${esc(p.error ?? "")}</small></span>Apri</button>`).join("")
        : `<p class="note">Niente da controllare.</p>`}</div>
      <div class="card"><h3>Pagine</h3><div class="au-tw"><table><thead><tr><th>Pagina</th><th>Pilota</th><th>In pausa</th><th>Tetto</th></tr></thead><tbody>
        ${conti.map(a => { const x = pagine.find(q => q.account_id === a.id); return `<tr data-acc="${a.id}"><td>${esc(a.page_name)}<br><small class="note">${esc(clientOf(a.client_id)?.name ?? "")}</small></td><td>${attivo(a) ? "acceso" : "spento"}</td>
          <td><input type="checkbox" data-pausa aria-label="Pausa per ${esc(a.page_name)}" ${x?.pausa ? "checked" : ""}></td><td><input type="number" min="0" max="20" data-tetto aria-label="Tetto per ${esc(a.page_name)}" value="${x?.tetto ?? ""}" placeholder="${imp.tetto}"></td></tr>`; }).join("")}</tbody></table></div></div>
      <div class="card"><h3>Registro</h3><div class="row">${[["", "Tutto"], ["fatto", "Fatto"], ["fermato", "Fermato"], ["errore", "Errori"]].map(([k, t]) => `<button type="button" class="sm${filtro === k ? " primary" : ""}" data-f="${k}">${t}</button>`).join("")}</div>
        ${righe.length ? `<div class="au-tw"><table><thead><tr><th>Quando</th><th>Cosa</th><th>Pagina</th><th>File</th><th>Esito</th></tr></thead><tbody>${righe.map(r => `<tr><td>${quando(r.quando)}</td><td>${esc(r.azione)}</td><td>${esc(r.pagina ?? "")}</td><td>${esc(String(r.file ?? "").split("/").pop())}</td><td>${ESITO[r.esito] ?? ""}<br><small class="note">${esc(r.dettaglio ?? "")}</small></td></tr>`).join("")}</tbody></table></div>`
        : `<p class="note">Ancora nessuna azione.</p>`}</div>`;
    $("auPausa").onclick = (e) => { e.currentTarget.disabled = true; salva(sb.from("automatico_impostazioni").update({ pausa: !imp.pausa }).eq("id", 1), imp.pausa ? "Automatico riattivato" : "Automatico in pausa"); };
    $("auSalva").onclick = () => { const n = numero($("auTetto").value); if (n === null) return toast("Scrivi un numero intero da 0 a 20"); salva(sb.from("automatico_impostazioni").update({ tetto: n }).eq("id", 1), "Tetto salvato"); };
    document.querySelectorAll("#view [data-acc]").forEach(tr => {
      const metti = () => { const v = tr.querySelector("[data-tetto]").value, n = numero(v); if (v !== "" && n === null) return toast("Scrivi un numero intero da 0 a 20");
        salva(sb.from("automatico_pagine").upsert({ account_id: tr.dataset.acc, pausa: tr.querySelector("[data-pausa]").checked, tetto: n }), "Pagina aggiornata"); };
      tr.querySelectorAll("input").forEach(i => i.onchange = metti);
    });
    document.querySelectorAll("#view [data-f]").forEach(b => b.onclick = () => { filtro = b.dataset.f; disegna(); });
    document.querySelectorAll("#view [data-apri]").forEach(b => b.onclick = () => { const p = S.posts.find(x => String(x.id) === b.dataset.apri); if (p) openEditor(p); });
  }

  AuraBase.dopo("automatico", () => {
    document.body.classList.toggle("au-on", S.view === "automatico" && admin());
    menu();
    if (S.view !== "automatico") return;
    if (!admin()) { S.view = "home"; return render(); }
    $("view").innerHTML = `<div class="card"><h3>Automatico</h3><p class="note">Carico…</p></div>`;
    carica().then(disegna);
  });
  menu();
})();
