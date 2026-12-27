// GOOGLE BUSINESS (27/12/2026): per il cliente scelto si leggono le recensioni della sua scheda Google, si risponde,
// e si cambiano orari e chiusure straordinarie. Il lavoro lo fa il server (funzione google-business).
// Le recensioni sono testo scritto da estranei: si mostrano sempre con esc(), mai eseguite, e nessuna risposta parte da sola.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #gbPage h2 { margin:0 0 4px; } .gb-rec { border-top:1px solid var(--line); padding:12px 0; } .gb-rec b { font-size:14px; } .gb-st { color:#b7791f; letter-spacing:1px; }
    .gb-rec p { margin:6px 0; font-size:14px; overflow-wrap:anywhere; white-space:pre-wrap; } .gb-risp { background:var(--soft, #f4f5f8); border-radius:10px; padding:8px 10px; font-size:13px; white-space:pre-wrap; overflow-wrap:anywhere; }
    .gb-rec textarea { width:100%; min-height:70px; font:inherit; margin-top:6px; } .gb-or { display:grid; grid-template-columns:84px auto repeat(4, minmax(74px,1fr)); gap:6px 6px; align-items:center; font-size:12px; max-width:620px; overflow-x:auto; }
    .gb-or input[type=time] { width:100%; } .gb-ch { display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin:6px 0; font-size:13px; } .gb-ch input { width:auto; }
    .gb-seg { display:inline-flex; border:1px solid var(--line); border-radius:999px; overflow:hidden; margin:10px 0; } .gb-seg button { border:0; border-radius:0; background:transparent; padding:7px 14px; font-size:13px; } .gb-seg button.on { background:var(--ink); color:#fff; }
  `;
  document.head.appendChild(st);
  const G = { dati:null, cliente:null, vista:"recensioni", carico:false };
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const GIORNI = [["MONDAY", "Lunedì"], ["TUESDAY", "Martedì"], ["WEDNESDAY", "Mercoledì"], ["THURSDAY", "Giovedì"], ["FRIDAY", "Venerdì"], ["SATURDAY", "Sabato"], ["SUNDAY", "Domenica"]];
  const STELLE = { ONE:1, TWO:2, THREE:3, FOUR:4, FIVE:5 };
  const hh = (t) => t ? String(t.hours ?? 0).padStart(2, "0") + ":" + String(t.minutes ?? 0).padStart(2, "0") : "";
  const gg = (d) => d ? `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}` : "";
  const chiama = async (body) => { const r = await sb.functions.invoke("google-business", { body: { ...body, client_id: S.client } }); let d = r.data;
    if (r.error && r.error.context?.json) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
    return d ?? { error: "Non riesco a raggiungere il server. Riprova." }; };

  function disegna() {
    const view = $("view"); if (!view || S.view !== "google") return;
    const c = S.clients.find(x => x.id === S.client);
    const testa = `<h2>Google Business</h2><p class="note" style="margin:0">Scheda Google di <span data-nt>${esc(c?.name ?? "")}</span>. Per cambiare cliente usa l'elenco dei clienti.</p>`;
    if (G.carico || !G.dati) { view.innerHTML = `<div class="card" id="gbPage">${testa}<p class="note">Leggo la scheda…</p></div>`; return; }
    if (G.dati.error) { view.innerHTML = `<div class="card" id="gbPage">${testa}<p class="note">${esc(G.dati.error)}</p></div>`; return; }
    if (!G.dati.collegato) { view.innerHTML = `<div class="card" id="gbPage">${testa}<p class="note">Questo cliente non ha una scheda Google collegata. La colleghi dalla sua pagina, in Altri canali.</p></div>`; return; }
    view.innerHTML = `<div class="card" id="gbPage">${testa}
      <label style="display:flex;gap:8px;align-items:center;margin:10px 0 0;font-size:13px"><input type="checkbox" id="gbWa" ${c?.recensioni_wa ? "checked" : ""}> Avvisami su WhatsApp quando arriva una recensione, per rispondere da lì</label>
      <div class="gb-seg">${[["recensioni", "Recensioni"], ["orari", "Orari"], ["chiusure", "Chiusure"]].map(([k, t]) => `<button data-gb-v="${k}" class="${G.vista === k ? "on" : ""}">${t}</button>`).join("")}</div>
      ${G.dati.schede.map((s, i) => `<div data-gb-s="${i}"><h3 style="margin:14px 0 2px" data-nt>${esc(s.nome || "Scheda")}</h3>${s.errore_scheda && G.vista !== "recensioni" ? `<p class="note">${esc(s.errore_scheda)}</p>` : ""}
        ${G.vista === "recensioni" ? recensioni(s) : G.vista === "orari" ? orari(s) : chiusure(s)}</div>`).join("")}</div>`;
    const wa = view.querySelector("#gbWa");
    if (wa) wa.onchange = async () => { const { error } = await sb.from("clients").update({ recensioni_wa: wa.checked }).eq("id", c.id);
      if (error) { wa.checked = !wa.checked; return toast(error.message); } c.recensioni_wa = wa.checked; toast(wa.checked ? "Avvisi attivati: ti scrivo alla prossima recensione" : "Avvisi spenti"); };
    view.querySelectorAll("[data-gb-v]").forEach(b => b.onclick = () => { G.vista = b.dataset.gbV; disegna(); });
    view.querySelectorAll("[data-gb-rispondi]").forEach(b => b.onclick = async () => {
      const box = b.closest(".gb-rec"), t = box.querySelector("textarea").value.trim(); if (!t) return toast("Scrivi la risposta");
      if (!confirm("Pubblicare questa risposta su Google? La vedranno tutti.")) return;
      b.disabled = true; const r = await chiama({ azione:"rispondi", recensione:b.dataset.gbRispondi, testo:t, conferma:true }); b.disabled = false;
      if (r.error) return toast(r.error); toast("Risposta pubblicata"); carica();
    });
    view.querySelectorAll("[data-gb-salva-orari]").forEach(b => b.onclick = async () => {
      const box = b.closest("[data-gb-s]"), s = G.dati.schede[Number(box.dataset.gbS)];
      const giorni = GIORNI.map(([k]) => { const r = box.querySelector(`[data-gb-g="${k}"]`); return { giorno:k, chiuso:r.querySelector("[data-c]").checked, apre:r.querySelector("[data-a]").value, chiude:r.querySelector("[data-z]").value, apre2:r.querySelector("[data-a2]").value, chiude2:r.querySelector("[data-z2]").value }; });
      if (!confirm("Cambiare gli orari sulla scheda Google? Saranno visibili a tutti.")) return;
      b.disabled = true; const r = await chiama({ azione:"orari", scheda:s.scheda, giorni, conferma:true }); b.disabled = false;
      if (r.error) return toast(r.error); toast("Orari aggiornati"); carica();
    });
    view.querySelectorAll("[data-gb-piu]").forEach(b => b.onclick = () => { const s = G.dati.schede[Number(b.closest("[data-gb-s]").dataset.gbS)]; (s.chiusure ??= []).push({ startDate:null, endDate:null, closed:true }); disegna(); });
    view.querySelectorAll("[data-gb-via]").forEach(b => b.onclick = () => { const s = G.dati.schede[Number(b.closest("[data-gb-s]").dataset.gbS)]; leggiChiusure(b.closest("[data-gb-s]"), s); s.chiusure.splice(Number(b.dataset.gbVia), 1); disegna(); });
    view.querySelectorAll("[data-gb-salva-chiusure]").forEach(b => b.onclick = async () => {
      const box = b.closest("[data-gb-s]"), s = G.dati.schede[Number(box.dataset.gbS)]; leggiChiusure(box, s);
      const periodi = s.chiusure.map(p => ({ dal:gg(p.startDate), al:gg(p.endDate) || gg(p.startDate), chiuso:p.closed === true, apre:hh(p.openTime), chiude:hh(p.closeTime) })).filter(p => p.dal);
      if (!confirm("Aggiornare le chiusure sulla scheda Google? Saranno visibili a tutti.")) return;
      b.disabled = true; const r = await chiama({ azione:"chiusure", scheda:s.scheda, periodi, conferma:true }); b.disabled = false;
      if (r.error) return toast(r.error); toast("Chiusure aggiornate"); carica();
    });
  }
  const data = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? { year:+m[1], month:+m[2], day:+m[3] } : null; };
  function leggiChiusure(box, s) { box.querySelectorAll("[data-gb-p]").forEach(r => { const p = s.chiusure[Number(r.dataset.gbP)]; if (!p) return; p.startDate = data(r.querySelector("[data-dal]").value); p.endDate = data(r.querySelector("[data-al]").value) ?? p.startDate; }); }
  function recensioni(s) {
    if (s.errore_recensioni) return `<p class="note">${esc(s.errore_recensioni)}</p>`;
    const media = s.media ? `${Number(s.media).toFixed(1).replace(".", ",")} su 5` : "";
    return `<p class="note" style="margin:0 0 4px">${esc(String(s.totale ?? 0))} recensioni${media ? ", media " + esc(media) : ""}. Qui vedi le ultime 20.</p>
      ${(s.recensioni ?? []).map(r => `<div class="gb-rec"><b data-nt>${esc(r.autore || "Senza nome")}</b> <span class="gb-st">${"★".repeat(STELLE[r.stelle] ?? 0)}</span> <small style="color:var(--muted)">${esc(r.quando ? new Date(r.quando).toLocaleDateString("it-IT", { day:"numeric", month:"short", year:"numeric" }) : "")}</small>
        ${r.testo ? `<p data-nt>${esc(r.testo)}</p>` : `<p class="note">Senza testo</p>`}
        ${r.risposta ? `<div class="gb-risp" data-nt>${esc(r.risposta)}</div>` : `<textarea maxlength="1500" placeholder="Scrivi la risposta"></textarea><p style="margin:6px 0 0"><button class="primary" data-gb-rispondi="${esc(r.nome)}">Rispondi</button></p>`}</div>`).join("") || `<p class="note">Ancora nessuna recensione.</p>`}`;
  }
  function orari(s) {
    const di = (k) => (s.orari ?? []).filter(p => p.openDay === k).sort((a, b) => hh(a.openTime).localeCompare(hh(b.openTime)));
    return `<div class="gb-or" style="margin-top:8px"><b>Giorno</b><b>Chiuso</b><b>Apre</b><b>Chiude</b><b>Riapre</b><b>Chiude</b>${GIORNI.map(([k, t]) => { const [p, q] = di(k); return `<div data-gb-g="${k}" style="display:contents"><span>${t}</span><input type="checkbox" data-c ${p ? "" : "checked"} aria-label="${t} chiuso"><input type="time" data-a value="${hh(p?.openTime)}" aria-label="${t} apre"><input type="time" data-z value="${hh(p?.closeTime)}" aria-label="${t} chiude"><input type="time" data-a2 value="${hh(q?.openTime)}" aria-label="${t} riapre"><input type="time" data-z2 value="${hh(q?.closeTime)}" aria-label="${t} chiude la sera"></div>`; }).join("")}</div>
      <p class="note">Le ultime due colonne servono solo se c'è la pausa a metà giornata.</p>
      <p><button class="primary" data-gb-salva-orari>Salva gli orari su Google</button></p>`;
  }
  function chiusure(s) {
    return `<p class="note" style="margin:6px 0">Festivi, ferie e giorni con orario diverso. Salvando, l'elenco qui sotto sostituisce quello sulla scheda.</p>
      ${(s.chiusure ?? []).map((p, i) => `<div class="gb-ch" data-gb-p="${i}">Dal <input type="date" data-dal value="${gg(p.startDate)}"> al <input type="date" data-al value="${gg(p.endDate)}"> <span>${p.closed ? "chiuso" : esc(hh(p.openTime) + " - " + hh(p.closeTime))}</span> <button data-gb-via="${i}" aria-label="Togli">✕</button></div>`).join("") || `<p class="note">Nessuna chiusura indicata.</p>`}
      <p><button data-gb-piu>Aggiungi una chiusura</button> <button class="primary" data-gb-salva-chiusure>Salva le chiusure su Google</button></p>`;
  }
  async function carica() { G.carico = true; G.cliente = S.client; disegna(); G.dati = await chiama({ azione:"leggi" }); G.carico = false; disegna(); }
  function pagina() { if (G.cliente !== S.client || !G.dati) carica(); else disegna(); }

  // ---------- aggancio al menu ----------
  const btn = document.createElement("button"); btn.dataset.v = "google"; btn.textContent = "Google"; btn.style.display = "none";
  $("nav")?.appendChild(btn);
  btn.onclick = () => { S.view = "google"; render(); };
  const sheet = document.querySelector(".th-sheet"); let voce = null;
  if (sheet) { voce = document.createElement("button"); voce.textContent = "⭐ Google Business"; voce.style.display = "none";
    voce.onclick = () => { document.querySelector(".th-shade")?.click(); S.view = "google"; render(); window.scrollTo({ top:0 }); }; sheet.appendChild(voce); }
  const orig = render;
  render = function () {
    const ok = staff(); btn.style.display = ok ? "" : "none"; if (voce) voce.style.display = ok ? "" : "none";
    if (S.view === "google" && ok) {
      document.body.classList.remove("hm-on");
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "google"));
      pagina(); return;
    }
    orig();
  };
})();
