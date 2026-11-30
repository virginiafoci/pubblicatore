// Home: fatture da emettere e lavori del team (solo admin)
(() => {
  const st = document.createElement("style");
  st.textContent = `
    .fx-card table { width:100%; }
    .fx-card td, .fx-card th { vertical-align:top; }
    .fx-card .fx-sub { font-size:12px; color:var(--muted); margin-top:2px; }
    .fx-card .fx-tag { display:inline-block; font-size:11px; padding:1px 7px; border-radius:99px; border:1px solid var(--line); white-space:nowrap; }
    .fx-card .fx-da_emettere, .fx-card .fx-Alta { background:#fef3f2; border-color:#fecdca; color:#b42318; }
    .fx-card .fx-da_verificare, .fx-card .fx-Media { background:#fffaeb; border-color:#fedf89; color:#b54708; }
    .fx-card .fx-emessa { background:#eff8ff; border-color:#b2ddff; color:#175cd3; }
    .fx-card .fx-acts { white-space:nowrap; }
    .fx-card .fx-acts button { font-size:12px; padding:3px 8px; }
    .fx-card .fx-acts input { width:80px; font-size:12px; padding:3px 6px; }
    .fx-card .fx-tot { display:flex; gap:18px; flex-wrap:wrap; margin:4px 0 10px; font-size:14px; }
    .fx-card .fx-tot b { font-size:18px; display:block; }
    .fx-card .fx-cli td { background:var(--bg, #f7f7f8); font-weight:600; font-size:13px; }
  `;
  document.head.appendChild(st);

  const eur = (n) => n == null ? "–" : Number(n).toLocaleString("it-IT", { style:"currency", currency:"EUR", useGrouping:"always" });
  const MESI = ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
  const mese = (m) => { const [y, mm] = String(m).split("-"); return `${MESI[Number(mm) - 1] ?? mm} ${y}`; };
  const fmt = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day:"2-digit", month:"2-digit" }) : "";
  const STATO = { da_emettere:"da emettere", da_verificare:"da verificare", emessa:"emessa, da incassare" };
  let busy = false, mostraTutti = false;

  async function draw() {
    if (S.view !== "home" || !isAdmin() || busy) return;
    const view = $("view");
    if (!view.querySelector("#dlCard") || view.querySelector("#fxInv")) return;
    busy = true;
    try {
      const [{ data: inv, error: e1 }, { data: jobs, error: e2 }] = await Promise.all([
        sb.from("invoices").select("*").neq("stato", "incassata").order("mese").order("cliente"),
        sb.from("jobs").select("*").order("scadenza", { ascending:true, nullsFirst:false }).order("richiesta_il", { ascending:false }),
      ]);
      if (e1) throw e1; if (e2) throw e2;
      if (S.view !== "home" || view.querySelector("#fxInv")) return;
      const oggiMese = romeDay(new Date().toISOString()).slice(0, 7);

      // ---- Fatture
      const adesso = inv.filter(r => r.stato !== "emessa" && r.mese <= oggiMese);
      const dopo = inv.filter(r => r.stato !== "emessa" && r.mese > oggiMese);
      const emesse = inv.filter(r => r.stato === "emessa");
      const sum = (a) => a.reduce((s, r) => s + Number(r.imponibile || 0), 0);
      const righe = (lista) => {
        const perCli = {};
        lista.forEach(r => (perCli[r.cliente] ??= []).push(r));
        return Object.entries(perCli).map(([cli, rs]) => `<tr class="fx-cli"><td colspan="3">${esc(cli)}</td><td class="num">${eur(sum(rs))}</td><td></td></tr>` +
          rs.map(r => `<tr><td style="white-space:nowrap">${mese(r.mese)}</td>
            <td>${esc(r.descrizione)}${r.nota ? `<div class="fx-sub">${esc(r.nota)}</div>` : ""}${r.numero ? `<div class="fx-sub">Fattura ${esc(r.numero)}</div>` : ""}</td>
            <td><span class="fx-tag fx-${r.stato}">${STATO[r.stato] ?? r.stato}</span></td>
            <td class="num">${eur(r.imponibile)}</td>
            <td class="fx-acts" data-inv="${r.id}">${r.stato === "emessa"
              ? `<button data-fx="incassata">Incassata</button>`
              : `<button data-fx="emessa">Emessa</button>`}</td></tr>`).join("")).join("");
      };
      const card = document.createElement("div");
      card.className = "card fx-card"; card.id = "fxInv"; card.style.marginTop = "16px";
      card.innerHTML = `<h3>Fatture da emettere</h3>
        <div class="fx-tot"><div><b>${eur(sum(adesso))}</b>da emettere adesso</div><div><b>${eur(sum(dopo))}</b>da emettere più avanti</div><div><b>${eur(sum(emesse))}</b>emesse, da incassare</div></div>
        <div class="hm-tw"><table><tr><th>Mese</th><th>Cosa</th><th>Stato</th><th class="num">Imponibile</th><th></th></tr>
        ${righe(adesso) || `<tr><td colspan="5" class="note">Niente da emettere.</td></tr>`}
        ${dopo.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Più avanti</td></tr>${righe(dopo)}` : ""}
        ${emesse.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Emesse, da incassare</td></tr>${righe(emesse)}` : ""}
        </table></div>
        <details><summary class="note" style="cursor:pointer;margin-top:8px">+ Aggiungi una fattura da emettere</summary>
          <form id="fxForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px">
            <input name="cliente" placeholder="Cliente" required list="fxCli">
            <datalist id="fxCli">${[...new Set(inv.map(r => r.cliente))].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
            <input name="descrizione" placeholder="Descrizione" required>
            <input name="mese" type="month" value="${oggiMese}" required>
            <input name="imponibile" type="number" step="0.01" placeholder="Imponibile €">
            <button class="primary" type="submit">Salva</button>
          </form></details>`;

      // ---- Lavori
      const aperti = jobs.filter(j => !["Consegnato", "Annullato"].includes(j.stato));
      const chiusi = jobs.filter(j => j.stato === "Consegnato").slice(0, 5);
      const oggi = romeDay(new Date().toISOString());
      const jobRow = (j) => `<tr><td>${esc(j.cliente)}<div class="fx-sub">${j.richiesto_da ? "da " + esc(j.richiesto_da) : ""}${j.richiesta_il ? " · " + fmt(j.richiesta_il) : ""}</div></td>
        <td>${esc(j.lavoro)}${j.nota ? `<div class="fx-sub">${esc(j.nota)}</div>` : ""}</td>
        <td style="white-space:nowrap">${j.scadenza ? `<span class="${j.scadenza < oggi ? "bad" : ""}">${fmt(j.scadenza)}</span>` : `<span class="note">–</span>`}</td>
        <td><span class="fx-tag fx-${esc(j.priorita ?? "")}">${esc(j.stato)}</span></td>
        <td class="fx-acts" data-job="${j.id}">${["Consegnato", "Annullato"].includes(j.stato) ? "" : `<button data-jb="Consegnato">Consegnato</button>`}</td></tr>`;
      const jcard = document.createElement("div");
      jcard.className = "card fx-card"; jcard.id = "fxJobs"; jcard.style.marginTop = "16px";
      jcard.innerHTML = `<h3>Lavori in corso</h3>
        <div class="hm-tw"><table><tr><th>Cliente</th><th>Lavoro</th><th>Scadenza</th><th>Stato</th><th></th></tr>
        ${aperti.map(jobRow).join("") || `<tr><td colspan="5" class="note">Nessun lavoro aperto.</td></tr>`}
        ${mostraTutti && chiusi.length ? `<tr><td colspan="5" class="note" style="padding-top:12px">Consegnati di recente</td></tr>${chiusi.map(jobRow).join("")}` : ""}
        </table></div>
        <p class="note" style="margin-top:8px"><a href="#" id="fxMore">${mostraTutti ? "Nascondi i consegnati" : "Mostra i consegnati"}</a></p>
        <details><summary class="note" style="cursor:pointer">+ Aggiungi un lavoro</summary>
          <form id="fxJobForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px">
            <input name="cliente" placeholder="Cliente" required>
            <input name="lavoro" placeholder="Lavoro" required>
            <input name="richiesto_da" placeholder="Richiesto da">
            <input name="scadenza" type="date">
            <select name="priorita"><option>Media</option><option>Alta</option><option>Bassa</option></select>
            <button class="primary" type="submit">Salva</button>
          </form></details>`;

      const dl = view.querySelector("#dlCard");
      dl.after(card); card.after(jcard);
      // tolgo i segnaposto ormai pronti
      view.querySelectorAll(".hm-soon div").forEach(d => { if (/^(Fatture|Lavori)/.test(d.textContent)) d.remove(); });
      view.querySelectorAll(".card").forEach(c => { const s = c.querySelector(".hm-soon"); if (s && !s.children.length) c.remove(); });

      const redraw = () => { card.remove(); jcard.remove(); draw(); };
      card.querySelectorAll("[data-fx]").forEach(b => b.onclick = async () => {
        const td = b.closest("[data-inv]"), id = td.dataset.inv;
        if (b.dataset.fx === "emessa") {
          td.innerHTML = `<input placeholder="N. fattura"> <button>OK</button>`;
          td.querySelector("input").focus();
          td.querySelector("button").onclick = async () => {
            const { error } = await sb.from("invoices").update({ stato:"emessa", numero: td.querySelector("input").value.trim() || null }).eq("id", id);
            if (error) return toast(error.message);
            toast("Segnata come emessa"); redraw();
          };
          return;
        }
        const { error } = await sb.from("invoices").update({ stato:"incassata", incassata_il: romeDay(new Date().toISOString()) }).eq("id", id);
        if (error) return toast(error.message);
        toast("Segnata come incassata"); redraw();
      });
      card.querySelector("#fxForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const { error } = await sb.from("invoices").insert({ cliente:f.cliente.trim(), descrizione:f.descrizione.trim(), mese:f.mese,
          imponibile: f.imponibile ? Number(f.imponibile) : null, origine:"inserita a mano", stato:"da_emettere" });
        if (error) return toast(error.message);
        toast("Fattura aggiunta"); redraw();
      };
      jcard.querySelectorAll("[data-jb]").forEach(b => b.onclick = async () => {
        const id = b.closest("[data-job]").dataset.job;
        const { error } = await sb.from("jobs").update({ stato:b.dataset.jb, consegnato_il: romeDay(new Date().toISOString()) }).eq("id", id);
        if (error) return toast(error.message);
        toast("Lavoro consegnato"); redraw();
      });
      jcard.querySelector("#fxMore").onclick = (e) => { e.preventDefault(); mostraTutti = !mostraTutti; redraw(); };
      jcard.querySelector("#fxJobForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const { error } = await sb.from("jobs").insert({ cliente:f.cliente.trim(), lavoro:f.lavoro.trim(), richiesto_da:f.richiesto_da || null,
          scadenza:f.scadenza || null, priorita:f.priorita, stato:"Da fare", assegnato_a:"Virginia", richiesta_il: romeDay(new Date().toISOString()) });
        if (error) return toast(error.message);
        toast("Lavoro aggiunto"); redraw();
      };
    } catch (e) { toast(e.message); }
    finally { busy = false; }
  }

  new MutationObserver(() => draw()).observe($("view"), { childList:true });
})();
