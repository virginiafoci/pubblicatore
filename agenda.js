// Pubblicatore - CALENDARIO RAPIDO DEL CLIENTE DALLA HOME (30/11/2026)
// Clic su un cliente nella tabella della Home: si apre un calendario del mese solo per lui.
//  - verde: giorni con post pubblicati (o già programmati, bordo tratteggiato)
//  - rosso: giorni consigliati per pubblicare, calcolati su interazioni e copertura dei suoi post passati
//    per giorno della settimana, sui follower online (Instagram) e sulle date del suo settore.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    #agDlg{width:min(760px,96vw);border:none;border-radius:18px;padding:0;box-shadow:0 20px 60px rgba(0,0,0,.25);background:var(--card,#fff);color:var(--ink)}
    #agDlg::backdrop{background:rgba(20,18,30,.45)}
    #agDlg .ag-h{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid var(--line)}
    #agDlg .ag-h h3{margin:0;flex:1;font-size:17px}
    #agDlg .ag-b{padding:12px 18px 16px}
    .ag-sum{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;font-size:13px}
    .ag-sum span{background:var(--soft,#f4f3f8);border-radius:999px;padding:4px 10px}
    .ag-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
    .ag-grid .wd{font-size:11px;text-transform:uppercase;color:var(--muted);text-align:center;padding-bottom:2px}
    .ag-d{min-height:58px;border-radius:10px;border:1px solid var(--line);padding:4px 6px;font-size:12px;position:relative;cursor:default;background:var(--card)}
    .ag-d .n{font-weight:600} .ag-d small{display:block;font-size:10.5px;line-height:1.25;margin-top:2px}
    .ag-d.out{visibility:hidden}
    .ag-d.past{opacity:.75}
    .ag-d.today{outline:2px solid var(--accent,#ff4f5a);outline-offset:-2px}
    .ag-d.pub{background:#dcf3e2;border-color:#7cc794;color:#14532d;cursor:pointer}
    .ag-d.prog{border:2px dashed #7cc794}
    .ag-d.rec{background:#fde2e1;border-color:#f08a85;color:#8a1c17;cursor:pointer}
    body.dark .ag-d.pub{background:#163a24;color:#bdf0cc;border-color:#2f7a48}
    body.dark .ag-d.rec{background:#47201f;color:#ffc9c6;border-color:#a2423d}
    .ag-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--muted);margin-top:10px;align-items:center}
    .ag-leg i{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:4px}
    .ag-why{font-size:12.5px;color:var(--muted);margin-top:8px;line-height:1.45}
    .ag-list{margin-top:10px;border-top:1px solid var(--line);padding-top:8px;font-size:13px}
    .ag-list div{padding:4px 0;cursor:pointer} .ag-list div:hover{text-decoration:underline}`;
  document.head.appendChild(css);

  const dlg = document.createElement("dialog"); dlg.id = "agDlg"; document.body.appendChild(dlg);
  const GG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
  const nf = (n) => Math.round(n).toLocaleString("it-IT");
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  let cid = null, ym = null, bt = {}, cd = {};

  const metrics = (p) => {
    const ms = (S.pm ?? []).filter(x => x.post_id === p.id);
    if (!ms.length) return null;
    const s = (k) => ms.reduce((a, x) => a + (x[k] ?? 0), 0);
    return { inter: s("likes") + s("comments") + s("shares") + s("saves"), reach: s("reach") };
  };

  // punteggio per giorno della settimana (0 = domenica)
  function weekdayScores(clientId) {
    const pubs = S.posts.filter(p => p.client_id === clientId && p.status === "pubblicato" && p.published_at);
    const g = [...Array(7)].map(() => ({ n: 0, inter: 0, reach: 0 }));
    let withData = 0;
    for (const p of pubs) {
      const m = metrics(p); if (!m) continue;
      const wd = new Date(romeDay(p.published_at) + "T12:00").getDay();
      g[wd].n++; g[wd].inter += m.inter; g[wd].reach += m.reach; withData++;
    }
    const eng = g.map(x => x.n >= 2 ? x.inter / x.n + x.reach / x.n / 20 : null);   // la copertura pesa meno delle interazioni
    const maxE = Math.max(0, ...eng.filter(v => v != null));
    const grid = bt[clientId]?.grid;
    const onl = grid ? grid.map(row => row.reduce((a, v) => a + (v || 0), 0)) : null;
    const maxO = onl ? Math.max(0, ...onl) : 0;
    const base = [0.5, 0.8, 1, 1, 1, 0.8, 0.6];   // senza dati: metà settimana un po' meglio
    const scores = g.map((x, i) => {
      const e = withData >= 5 && eng[i] != null && maxE ? eng[i] / maxE : null;
      const o = onl && maxO ? onl[i] / maxO : null;
      if (e != null && o != null) return 0.65 * e + 0.35 * o;
      return e ?? o ?? base[i];
    });
    const why = withData >= 5
      ? `Calcolati su ${withData} post pubblicati con dati (interazioni e copertura medie per giorno della settimana)${onl ? " e sui follower Instagram online" : ""}.`
      : onl ? "Pochi post con dati: calcolati sui follower Instagram online per giorno della settimana."
            : "Pochi dati ancora: uso una regola generale (metà settimana) finché i post non accumulano interazioni.";
    return { scores, why, eng: g };
  }

  async function loadExtra(clientId) {
    const jobs = [];
    if (bt[clientId] === undefined) jobs.push(sb.from("best_times").select("*").eq("client_id", clientId).maybeSingle().then(r => { bt[clientId] = r.data ?? null; }));
    if (cd[clientId] === undefined) jobs.push(sb.from("client_dates").select("day, title, kind").eq("client_id", clientId).then(r => { cd[clientId] = {}; (r.data ?? []).forEach(d => (cd[clientId][d.day] ||= []).push(d)); }));
    await Promise.all(jobs);
  }

  function draw() {
    const cli = clientOf(cid); if (!cli) return;
    const [y, m] = ym, first = new Date(y, m, 1), nDays = new Date(y, m + 1, 0).getDate();
    const today = romeDay(new Date().toISOString()), monthKey = `${y}-${pad(m + 1)}`;
    const posts = S.posts.filter(p => p.client_id === cid && romeDay(p.scheduled_at).startsWith(monthKey));
    const byDay = {};
    posts.forEach(p => (byDay[romeDay(p.scheduled_at)] ||= []).push(p));
    const pubN = posts.filter(p => p.status === "pubblicato").length;
    const progN = posts.filter(p => ["programmato", "in_corso", "da_approvare"].includes(p.status)).length;
    const q = cli.posts_per_month;
    const { scores, why, eng } = weekdayScores(cid);

    // giorni consigliati: dal giorno di oggi in poi, senza post, i migliori per punteggio, distanziati di almeno un giorno
    const need = Math.max(0, (q ?? 8) - pubN - progN);
    const cand = [];
    for (let d = 1; d <= nDays; d++) {
      const k = dayKey(y, m, d); if (k < today || byDay[k]?.some(p => p.status !== "bozza" && p.status !== "errore")) continue;
      const wd = new Date(k + "T12:00").getDay(), bonus = cd[cid]?.[k] ? 0.25 : 0;
      cand.push({ k, wd, s: scores[wd] + bonus });
    }
    cand.sort((a, b) => b.s - a.s);
    const rec = [];
    for (const c of cand) {
      if (rec.length >= need) break;
      if (rec.some(r => Math.abs(new Date(r.k) - new Date(c.k)) < 2 * 864e5)) continue;
      rec.push(c);
    }
    if (rec.length < need) for (const c of cand) { if (rec.length >= need) break; if (!rec.includes(c)) rec.push(c); }
    const recSet = new Map(rec.map(r => [r.k, r]));

    const mese = first.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    let cells = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map(w => `<div class="wd">${w}</div>`).join("");
    const lead = (first.getDay() + 6) % 7;
    for (let i = 0; i < lead; i++) cells += `<div class="ag-d out"></div>`;
    for (let d = 1; d <= nDays; d++) {
      const k = dayKey(y, m, d), list = byDay[k] ?? [], wd = new Date(k + "T12:00").getDay();
      const pub = list.filter(p => p.status === "pubblicato"), prog = list.filter(p => ["programmato", "in_corso", "da_approvare"].includes(p.status));
      const r = recSet.get(k), spec = cd[cid]?.[k];
      let cls = "ag-d", txt = "", tip = "";
      if (k < today) cls += " past"; if (k === today) cls += " today";
      if (pub.length) {
        cls += " pub";
        const tot = pub.reduce((a, p) => { const mt = metrics(p); return mt ? { i: a.i + mt.inter, r: a.r + mt.reach, ok: true } : a; }, { i: 0, r: 0, ok: false });
        txt = `${pub.length} pubblicat${pub.length > 1 ? "i" : "o"}` + (tot.ok ? `<br>${nf(tot.i)} interazioni` : "");
        tip = pub.map(p => (p.caption_facebook || p.caption_instagram || "").slice(0, 60)).join("\n");
      } else if (prog.length) {
        cls += " prog"; txt = `${prog.length} in programma`;
      } else if (r) {
        const ora = window.pxBestTime?.(cid, k) ?? null;
        cls += " rec"; txt = `consigliato${ora ? " · " + ora : ""}`;
        const e = eng[wd];
        tip = `Giorno consigliato: il ${GG[wd]} ` + (e.n >= 2 ? `i post di questo cliente fanno in media ${nf(e.inter / e.n)} interazioni` : `è tra i giorni migliori per questo cliente`) +
              (spec ? `\nOccasione: ${spec.map(s => s.title).join(", ")}` : "") + "\nClic: crea un post per questo giorno";
      }
      if (spec && !txt.includes(spec[0].title)) txt += `${txt ? "<br>" : ""}📌 ${esc(spec[0].title.slice(0, 26))}`;
      cells += `<div class="${cls}" data-k="${k}" title="${esc(tip)}"><span class="n">${d}</span><small>${txt}</small></div>`;
    }

    dlg.innerHTML = `<div class="ag-h"><span class="dot" style="background:${esc(cli.color ?? "#999")}"></span><h3>${esc(cli.name)}</h3>
        <button type="button" class="sm" id="agPrev">‹</button><b style="min-width:130px;text-align:center;text-transform:capitalize">${mese}</b><button type="button" class="sm" id="agNext">›</button>
        <button type="button" class="sm" id="agClose">Chiudi</button></div>
      <div class="ag-b">
        <div class="ag-sum"><span>Pubblicati: <b>${pubN}</b></span><span>In programma: <b>${progN}</b></span>${q ? `<span>Contratto: <b>${q}</b> al mese</span>` : ""}<span>Giorni consigliati: <b>${rec.length}</b></span></div>
        <div class="ag-grid">${cells}</div>
        <div class="ag-leg"><span><i style="background:#dcf3e2;border:1px solid #7cc794"></i>pubblicati</span><span><i style="border:2px dashed #7cc794"></i>già in programma</span><span><i style="background:#fde2e1;border:1px solid #f08a85"></i>consigliati per pubblicare</span><span>📌 data del settore o della zona</span></div>
        <div class="ag-why">${esc(why)}${q ? "" : " Senza numero di contratto consiglio 8 uscite al mese."}</div>
        <div class="ag-list" id="agList" style="display:none"></div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end"><button type="button" class="sm" id="agFull">Apri il calendario completo</button></div>
      </div>`;
    $("agClose").onclick = () => dlg.close();
    $("agPrev").onclick = () => { ym = m === 0 ? [y - 1, 11] : [y, m - 1]; draw(); };
    $("agNext").onclick = () => { ym = m === 11 ? [y + 1, 0] : [y, m + 1]; draw(); };
    $("agFull").onclick = () => { dlg.close(); S.client = cid; S.view = "calendario"; S.month = new Date(y, m, 1); S.checked?.clear?.(); render(); };
    dlg.querySelectorAll(".ag-d.rec").forEach(el => el.onclick = () => {
      const k = el.dataset.k, ora = window.pxBestTime?.(cid, k) ?? "10:00";
      dlg.close(); S.client = cid; openEditor(null, `${k}T${ora}`);
    });
    dlg.querySelectorAll(".ag-d.pub, .ag-d.prog").forEach(el => el.onclick = () => {
      const list = byDay[el.dataset.k] ?? [], box = $("agList");
      box.style.display = "";
      box.innerHTML = `<b>${new Date(el.dataset.k + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</b>` +
        list.map(p => { const mt = metrics(p); return `<div data-p="${p.id}">${romeTime(p.scheduled_at)} · ${esc((p.caption_facebook || p.caption_instagram || "").slice(0, 70))}${mt ? ` · ${nf(mt.inter)} interazioni, ${nf(mt.reach)} copertura` : ""}</div>`; }).join("");
      box.querySelectorAll("[data-p]").forEach(r => r.onclick = () => { dlg.close(); openEditor(S.posts.find(p => p.id === r.dataset.p)); });
    });
  }

  async function open(clientId) {
    cid = clientId; const n = new Date(); ym = [n.getFullYear(), n.getMonth()];
    dlg.innerHTML = `<div class="ag-b"><p class="note">Preparo il calendario…</p></div>`;
    if (!dlg.open) dlg.showModal();
    await loadExtra(clientId);
    draw();
  }
  window.pxAgenda = open;

  // nella Home il clic sul cliente apre questo calendario invece di cambiare pagina
  document.addEventListener("click", (e) => {
    if (S.view !== "home") return;
    const row = e.target.closest?.("#view tr[data-client]"); if (!row) return;
    e.stopPropagation(); e.preventDefault();
    open(row.dataset.client);
  }, true);
})();
