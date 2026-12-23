
// --- COLLEGAMENTO ACCOUNT ANCHE PER GLI UTENTI DEL CLIENTE (es. utente di prova per Meta) (29/11/2026) ---
// Il server controlla comunque che l'utente sia collegato a quel cliente.
document.querySelectorAll("#btnConnect").forEach(b => { const p = b.closest("p"); p?.classList.remove("admin-only", "hidden"); p?.nextElementSibling?.classList.remove("admin-only", "hidden"); });
// Pubblicatore - modulo PLUS: calendario dinamico (tutti i clienti, mese/settimana, filtri canale),
// grafici nelle Statistiche e LinkedIn nell'editor (solo per i clienti abilitati).
// Si aggancia al pannello esistente: sostituisce vCalendar, estende vStats, openEditor, validate e save.
(function () {
  const LI_CLIENTS = /social pronto|bonis|immovilli|baroni|b&p solution|gasper|hydropower|vetroresina|socialmediare/i; // clienti con pagina LinkedIn collegata
  const C_FB = "#3a6ea5", C_IG = "#c2410c";     // coppia validata (CVD ok)
  const SEQ = ["#eef4ef", "#cfe3d5", "#9cc7aa", "#5f9e77", "#2f6f4f", "#1d4a34"];

  const css = document.createElement("style");
  css.textContent = `
    .px-seg { display:inline-flex; border:1px solid var(--line); border-radius:8px; overflow:hidden; }
    .px-seg button { border:none; border-radius:0; padding:5px 10px; font-size:13px; }
    .px-seg button.on { background:var(--soft); font-weight:600; }
    .px-ch { font-size:10px; font-weight:700; padding:0 4px; border-radius:4px; color:#fff; flex:none; }
    .px-fb { background:${C_FB}; } .px-ig { background:${C_IG}; } .px-li { background:#0a66c2; } .px-th { background:#1c1c1c; } .px-tt { background:#010101; box-shadow:inset 0 -2px #25f4ee; } .px-go { background:#1a73e8; }
    .px-tt-box { border:1px solid var(--line); border-radius:10px; padding:10px 12px; margin:8px 0; background:var(--soft); }
    .px-tt-box .who { display:flex; gap:8px; align-items:center; font-size:13px; margin-bottom:6px; }
    .px-tt-box .who img { width:28px; height:28px; border-radius:50%; object-fit:cover; }
    .px-tt-box .row { display:flex; gap:14px; flex-wrap:wrap; font-size:13px; margin:6px 0; }
    .px-tt-box .legal { font-size:12px; color:var(--muted); margin-top:6px; }
    .px-more { font-size:12px; color:var(--muted); margin-top:3px; cursor:pointer; text-decoration:underline; }
    .px-week { display:grid; grid-template-columns:repeat(7, minmax(0,1fr)); gap:8px; }
    .px-col { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:8px; min-height:360px; }
    .px-col.today { border:2px solid var(--accent); } .px-col.over { background:var(--soft); }
    .px-col .hd { font-size:12px; color:var(--muted); text-transform:capitalize; margin-bottom:6px; display:flex; justify-content:space-between; }
    .px-card { border:1px solid var(--line); border-left:4px solid; border-radius:8px; padding:6px; margin-bottom:6px; background:#fff; cursor:grab; font-size:12px; }
    .px-card img, .px-card video { width:100%; aspect-ratio:4/5; object-fit:cover; border-radius:5px; display:block; margin:4px 0; background:#eee; }
    .px-card .t { display:flex; gap:4px; align-items:center; flex-wrap:wrap; }
    .px-card .cl { font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .px-card .cp { color:var(--muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
    .px-legend { display:flex; gap:10px; flex-wrap:wrap; font-size:12px; color:var(--muted); margin:8px 0 0; }
    .px-legend span { display:inline-flex; gap:5px; align-items:center; }
    .px-charts { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px; }
    .px-charts .wide { grid-column:1 / -1; }
    .px-charts svg { width:100%; height:auto; display:block; overflow:visible; }
    .px-charts .ax { font-size:11px; fill:var(--muted); }
    .px-charts .grid line { stroke:var(--line); }
    .px-delta { font-size:12px; font-weight:600; margin-left:4px; }
    .px-up { color:var(--accent); } .px-down { color:var(--warn); }
    .px-tip { position:fixed; z-index:9999; pointer-events:none; background:#26221c; color:#fff; font-size:12px; padding:6px 9px; border-radius:6px; display:none; max-width:240px; line-height:1.35; }
    .px-heat td { padding:0; } .px-heat td div { height:30px; border-radius:4px; margin:1px; }
    .px-heat th { font-size:11px; color:var(--muted); font-weight:400; padding:2px 6px; text-align:left; }
    .cal { grid-template-columns:repeat(7, minmax(0,1fr)); } body.px-all aside { display:none; } body.px-all main { grid-template-columns:1fr; }
    @media (max-width: 900px) { .px-week { grid-template-columns:1fr; } .px-charts { grid-template-columns:1fr; } .px-col { min-height:0; } }
  `;
  document.head.appendChild(css);

  const tip = document.createElement("div"); tip.className = "px-tip"; document.body.appendChild(tip);
  const showTip = (e, html) => { tip.innerHTML = html; tip.style.display = "block"; tip.style.left = Math.min(e.clientX + 14, innerWidth - 250) + "px"; tip.style.top = (e.clientY + 14) + "px"; };
  const hideTip = () => tip.style.display = "none";
  const bindTips = (root) => root.querySelectorAll("[data-tip]").forEach(el => { el.onmousemove = (e) => showTip(e, el.dataset.tip); el.onmouseleave = hideTip; });

  S.calMode ??= "mese"; S.calAll ??= false; S.calCh ??= { fb:true, ig:true, li:true };
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const chans = (p) => [p.to_facebook && "fb", p.to_instagram && "ig", (p.to_linkedin || p.to_linkedin_persona) && "li", p.to_threads && "th", p.to_tiktok && "tt", p.to_google && "go"].filter(Boolean);
  const chTags = (p) => chans(p).map(c => `<span class="px-ch px-${c}">${{ fb:"FB", ig:"IG", li:"in", th:"@", tt:"TT", go:"G" }[c]}</span>`).join("");
  const capOf = (p) => p.caption_facebook || p.caption_instagram || p.caption_linkedin || p.caption_tiktok || p.caption_threads || p.caption_google || "";
  const visible = () => (S.calAll ? S.posts : S.posts.filter(p => p.client_id === S.client))
    .filter(p => chans(p).some(c => S.calCh[c] ?? true) || !chans(p).length);
  const colorOf = (p) => esc(clientOf(p.client_id)?.color ?? "#2f6f4f");

  async function movePost(id, day) {
    const p = S.posts.find(x => x.id === id);
    if (!p || LOCKED.includes(p.status)) return;
    const iso = romeToISO(`${day}T${romeTime(p.scheduled_at)}`);
    if (new Date(iso) < new Date()) return toast("Non puoi spostarlo nel passato");
    const { error } = await sb.from("posts").update({ scheduled_at: iso, ...(p.status === "errore" ? { status:"programmato", error:null } : {}) }).eq("id", p.id);
    if (error) return toast(error.message);
    toast("Post spostato"); loadAll();
  }
  function bindDnD(sel, dropSel, overCls) {
    document.querySelectorAll(sel).forEach(c => {
      c.onclick = (e) => { e.stopPropagation(); openEditor(S.posts.find(p => p.id === c.dataset.post)); };
      c.ondragstart = (e) => { hideTip(); e.dataTransfer.setData("text/plain", c.dataset.post); };
    });
    document.querySelectorAll(dropSel).forEach(cell => {
      cell.onclick = (e) => { if (e.target.closest("[data-more]")) return; openEditor(null, `${cell.dataset.day}T09:30`); };
      cell.ondragover = (e) => { e.preventDefault(); cell.classList.add(overCls); };
      cell.ondragleave = () => cell.classList.remove(overCls);
      cell.ondrop = (e) => { e.preventDefault(); cell.classList.remove(overCls); movePost(e.dataTransfer.getData("text/plain"), cell.dataset.day); };
    });
  }
  const postTip = (p) => esc(`${clientOf(p.client_id)?.name ?? ""} · ${romeTime(p.scheduled_at)} · ${STATI[p.status]}${p.error ? " · " + p.error.slice(0, 80) : ""}`);

  // --- CALENDARIO ---
  vCalendar = function () {
    const today = romeDay(new Date().toISOString());
    const byDay = {}; for (const p of visible()) (byDay[romeDay(p.scheduled_at)] ??= []).push(p);
    Object.values(byDay).forEach(l => l.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)));
    let label, body;
    if (S.calMode === "settimana") {
      const base = S.weekStart ?? (() => { const n = new Date(); n.setHours(0, 0, 0, 0); n.setDate(n.getDate() - ((n.getDay() + 6) % 7)); return n; })();
      S.weekStart = base;
      const end = new Date(base); end.setDate(base.getDate() + 6);
      label = `${base.toLocaleDateString("it-IT", { day:"numeric", month:"short" })} – ${end.toLocaleDateString("it-IT", { day:"numeric", month:"short", year:"numeric" })}`;
      body = `<div class="px-week">` + [...Array(7)].map((_, i) => {
        const d = new Date(base); d.setDate(base.getDate() + i); const k = keyOf(d);
        const list = byDay[k] ?? [];
        return `<div class="px-col ${k === today ? "today" : ""}" data-day="${k}"><div class="hd"><span>${d.toLocaleDateString("it-IT", { weekday:"short", day:"numeric" })}</span><span>${list.length || ""}</span></div>
          ${list.map(p => `<div class="px-card s-${p.status}" style="border-left-color:${colorOf(p)}" draggable="${!LOCKED.includes(p.status)}" data-post="${p.id}" data-tip="${postTip(p)}">
            <div class="t"><b>${romeTime(p.scheduled_at)}</b>${chTags(p)}<span class="badge s-${p.status}">${esc(STATI[p.status])}</span></div>
            ${S.calAll ? `<div class="cl">${esc(clientOf(p.client_id)?.name ?? "")}</div>` : ""}
            ${p.images?.[0] ? (isVideo(p.images[0]) ? `<video src="${pub(p.images[0])}" muted preload="metadata"></video>` : `<img src="${pub(p.images[0])}" loading="lazy">`) : ""}
            <div class="cp">${esc(capOf(p).slice(0, 120))}</div></div>`).join("")}</div>`;
      }).join("") + `</div>`;
    } else {
      const m = S.month, y = m.getFullYear(), mo = m.getMonth();
      const first = new Date(y, mo, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      label = first.toLocaleDateString("it-IT", { month:"long", year:"numeric" });
      const MAX = S.calAll ? 4 : 6;
      let cells = "";
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i); const k = keyOf(d);
        const list = byDay[k] ?? [];
        const chips = list.slice(0, MAX).map(p => `<div class="chip s-${p.status}" style="border-color:${colorOf(p)}" draggable="${!LOCKED.includes(p.status)}" data-post="${p.id}" data-tip="${postTip(p)}">
          ${p.images?.[0] && !isVideo(p.images[0]) ? `<img src="${pub(p.images[0])}" loading="lazy">` : (p.media_kind === "video" ? "🎬" : "")}
          <b>${romeTime(p.scheduled_at)}</b>${chTags(p)} ${esc((S.calAll ? (clientOf(p.client_id)?.name ?? "") : capOf(p)).slice(0, 34))}</div>`).join("");
        const more = list.length > MAX ? `<div class="px-more" data-more="${k}">+${list.length - MAX} altri</div>` : "";
        cells += `<div class="cell ${d.getMonth() !== mo ? "out" : ""} ${k === today ? "today" : ""}" data-day="${k}"><div class="n">${d.getDate()}</div>${chips}${more}</div>`;
      }
      body = `<div class="cal">${["lun","mar","mer","gio","ven","sab","dom"].map(d => `<div class="h">${d}</div>`).join("")}${cells}</div>`;
    }
    const wk0 = S.weekStart ? keyOf(S.weekStart) : "", wk1 = S.weekStart ? keyOf(new Date(S.weekStart.getFullYear(), S.weekStart.getMonth(), S.weekStart.getDate() + 6)) : "";
    const vis = visible().filter(p => { const k = romeDay(p.scheduled_at); return S.calMode === "settimana" ? k >= wk0 && k <= wk1 : k.slice(0, 7) === keyOf(S.month).slice(0, 7); });
    const cnt = (s) => vis.filter(p => p.status === s).length;
    const legend = S.calAll ? `<div class="px-legend">${[...new Set(vis.map(p => p.client_id))].map(id => `<span><span class="dot" style="background:${esc(clientOf(id)?.color ?? "#999")}"></span>${esc(clientOf(id)?.name ?? "")}</span>`).join("")}</div>` : "";
    $("view").innerHTML = (S.calAll ? "" : banner()) + `<div class="toolbar">
        <button id="mPrev">‹</button><h3 style="margin:0;min-width:190px;text-align:center;text-transform:capitalize">${label}</h3><button id="mNext">›</button><button id="mToday" class="sm">Oggi</button>
        <span class="px-seg"><button data-mode="mese" class="${S.calMode === "mese" ? "on" : ""}">Mese</button><button data-mode="settimana" class="${S.calMode === "settimana" ? "on" : ""}">Settimana</button></span>
        <span class="px-seg"><button data-all="0" class="${!S.calAll ? "on" : ""}">Questo cliente</button><button data-all="1" class="${S.calAll ? "on" : ""}">Tutti i clienti</button></span>
        <span class="row" style="gap:10px">${["fb","ig","li"].map(c => `<label style="margin:0"><input type="checkbox" data-ch="${c}" ${S.calCh[c] ? "checked" : ""}> ${{ fb:"Facebook", ig:"Instagram", li:"LinkedIn" }[c]}</label>`).join("")}</span>
      </div>
      <p class="note" style="margin:-6px 0 10px">${vis.length} post · ${cnt("programmato")} programmati · ${cnt("pubblicato")} pubblicati${cnt("da_approvare") ? ` · ${cnt("da_approvare")} da approvare` : ""}${cnt("errore") ? ` · <span class="bad">${cnt("errore")} in errore</span>` : ""}. Trascina un post su un altro giorno per spostarlo, clic su un giorno per crearne uno.</p>
      ${body}${legend}`;
    const step = (dir) => {
      if (S.calMode === "settimana") { const d = new Date(S.weekStart); d.setDate(d.getDate() + 7 * dir); S.weekStart = d; }
      else S.month = new Date(S.month.getFullYear(), S.month.getMonth() + dir, 1);
      render();
    };
    $("mPrev").onclick = () => step(-1); $("mNext").onclick = () => step(1);
    $("mToday").onclick = () => { const n = new Date(); S.month = new Date(n.getFullYear(), n.getMonth(), 1); S.weekStart = null; render(); };
    document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { S.calMode = b.dataset.mode; if (S.calMode === "settimana" && !S.weekStart) { const d = new Date(S.month); const n = new Date(); if (d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear()) S.weekStart = null; else { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); S.weekStart = d; } } render(); });
    document.querySelectorAll("[data-all]").forEach(b => b.onclick = () => { S.calAll = b.dataset.all === "1"; render(); });
    document.querySelectorAll("[data-ch]").forEach(b => b.onchange = () => { S.calCh[b.dataset.ch] = b.checked; render(); });
    document.querySelectorAll("[data-more]").forEach(b => b.onclick = (e) => { e.stopPropagation(); const d = new Date(b.dataset.more + "T12:00"); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); S.weekStart = d; S.calMode = "settimana"; render(); });
    bindDnD(S.calMode === "settimana" ? ".px-card" : ".chip", S.calMode === "settimana" ? ".px-col" : ".cell", S.calMode === "settimana" ? "over" : "over");
    bindTips($("view"));
  };

  // --- STATISTICHE: grafici in testa ---
  const nf = (n) => Math.round(n).toLocaleString("it-IT");
  const metricsOf = (p) => {
    const ms = S.pm.filter(x => x.post_id === p.id), s = (k) => ms.reduce((a, x) => a + (x[k] ?? 0), 0);
    return { reach: s("reach"), inter: s("likes") + s("comments") + s("shares") + s("saves") };
  };
  const pubIn = (posts, from, to) => posts.filter(p => p.status === "pubblicato" && p.published_at && new Date(p.published_at) >= from && new Date(p.published_at) < to);
  const delta = (a, b) => { if (!b) return ""; const d = (a - b) / b * 100; return `<span class="px-delta ${d >= 0 ? "px-up" : "px-down"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(0)}%</span>`; };

  function barChart(days, vals, tips) {
    const W = 640, H = 200, L = 40, B = 22, T = 10, max = Math.max(1, ...vals), n = days.length;
    const bw = (W - L) / n, scale = (v) => (H - B - T) * v / max;
    const ticks = [0, max / 2, max].map(v => Math.round(v));
    return `<svg viewBox="0 0 ${W} ${H}" role="img"><g class="grid">${ticks.map(t => `<line x1="${L}" x2="${W}" y1="${H - B - scale(t)}" y2="${H - B - scale(t)}"/>`).join("")}</g>
      ${ticks.map(t => `<text class="ax" x="${L - 6}" y="${H - B - scale(t) + 4}" text-anchor="end">${nf(t)}</text>`).join("")}
      ${vals.map((v, i) => { const h = scale(v), x = L + i * bw + 1; return `<g data-tip="${esc(tips[i])}"><rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - B - T}" fill="transparent"/>${v ? `<rect x="${x}" y="${H - B - h}" width="${Math.max(2, bw - 2)}" height="${h}" rx="${Math.min(4, (bw - 2) / 2)}" fill="#2f6f4f"/>` : ""}</g>`; }).join("")}
      ${days.map((d, i) => (i % 5 === 0 || i === n - 1) ? `<text class="ax" x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${d}</text>` : "").join("")}</svg>`;
  }
  function lineChart(series) { // series: [{name,color,pts:[{x:label,v}]}]
    const W = 640, H = 200, L = 52, B = 22, T = 12, R = 70;
    const all = series.flatMap(s => s.pts.map(p => p.v)); if (!all.length) return `<p class="note">Ancora nessun dato sui follower per questo mese.</p>`;
    let mn = Math.min(...all), mx = Math.max(...all); if (mn === mx) { mn -= 1; mx += 1; } const padv = (mx - mn) * .1; mn = Math.max(0, mn - padv); mx += padv;
    const xs = series[0].pts.length > 1 ? series[0].pts.length : 2;
    const X = (i, len) => L + (W - L - R) * i / Math.max(1, len - 1), Y = (v) => T + (H - B - T) * (1 - (v - mn) / (mx - mn));
    const ticks = [mn, (mn + mx) / 2, mx];
    return `<svg viewBox="0 0 ${W} ${H}" role="img"><g class="grid">${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/>`).join("")}</g>
      ${ticks.map(t => `<text class="ax" x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${nf(t)}</text>`).join("")}
      ${series.map(s => { const n = s.pts.length; const d = s.pts.map((p, i) => `${i ? "L" : "M"}${X(i, n).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" "); const last = s.pts.at(-1);
        return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>
          ${s.pts.map((p, i) => `<circle cx="${X(i, n)}" cy="${Y(p.v)}" r="8" fill="transparent" data-tip="${esc(`${s.name} · ${p.x}: ${nf(p.v)}`)}"/>`).join("")}
          <circle cx="${X(n - 1, n)}" cy="${Y(last.v)}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2"/>
          <text class="ax" x="${X(n - 1, n) + 8}" y="${Y(last.v) + 4}" style="fill:var(--ink)">${s.name} ${nf(last.v)}</text>`; }).join("")}
      <text class="ax" x="${L}" y="${H - 6}">${series[0].pts[0]?.x ?? ""}</text><text class="ax" x="${W - R}" y="${H - 6}" text-anchor="end">${series[0].pts.at(-1)?.x ?? ""}</text></svg>`;
  }
  function heatmap(posts) {
    const days = ["lun","mar","mer","gio","ven","sab","dom"], slots = [[6,9],[9,12],[12,15],[15,18],[18,21],[21,24]];
    const g = days.map(() => slots.map(() => ({ n:0, s:0 })));
    for (const p of posts) {
      const loc = isoToRome(p.published_at), d = (new Date(loc.slice(0, 10) + "T12:00").getDay() + 6) % 7, h = +loc.slice(11, 13);
      const j = slots.findIndex(([a, b]) => h >= a && h < b); if (j < 0) continue;
      g[d][j].n++; g[d][j].s += metricsOf(p).inter;
    }
    const avgs = g.flat().filter(c => c.n).map(c => c.s / c.n), mx = Math.max(1, ...avgs);
    if (!avgs.length) return `<p class="note">Servono post pubblicati con dati Meta per calcolare gli orari migliori.</p>`;
    return `<table class="px-heat" style="width:100%"><tr><th></th>${slots.map(([a, b]) => `<th>${a}–${b}</th>`).join("")}</tr>
      ${days.map((dn, i) => `<tr><th>${dn}</th>${slots.map((sl, j) => { const c = g[i][j], v = c.n ? c.s / c.n : null;
        const col = v == null ? "#f6f4ef" : SEQ[Math.min(SEQ.length - 1, 1 + Math.floor((v / mx) * (SEQ.length - 1.01)))];
        return `<td><div style="background:${col}" data-tip="${esc(v == null ? `${dn} ${sl[0]}–${sl[1]}: nessun post` : `${dn} ${sl[0]}–${sl[1]}: ${nf(v)} interazioni medie su ${c.n} post`)}"></div></td>`; }).join("")}</tr>`).join("")}</table>
      <div class="px-legend"><span>meno</span>${SEQ.slice(1).map(c => `<span style="width:18px;height:10px;background:${c};border-radius:2px"></span>`).join("")}<span>più interazioni</span></div>`;
  }

  const origStats = vStats;
  vStats = function () {
    origStats();
    const ym = S.statMonth ?? new Date().toISOString().slice(0, 7), [y, m] = ym.split("-").map(Number);
    const from = new Date(Date.UTC(y, m - 1, 1)), to = new Date(Date.UTC(y, m, 1)), pFrom = new Date(Date.UTC(y, m - 2, 1));
    const cp = clientPosts(), cur = pubIn(cp, from, to), prev = pubIn(cp, pFrom, from);
    const sum = (l, k) => l.reduce((a, p) => a + metricsOf(p)[k], 0);
    const nDays = new Date(y, m, 0).getDate(), labels = [...Array(nDays)].map((_, i) => String(i + 1));
    const perDay = labels.map(() => ({ n:0, inter:0, reach:0 }));
    for (const p of cur) { const d = +isoToRome(p.published_at).slice(8, 10) - 1; const mt = metricsOf(p); perDay[d].n++; perDay[d].inter += mt.inter; perDay[d].reach += mt.reach; }
    const accs = S.accounts.filter(a => a.client_id === S.client).map(a => a.id);
    const am = S.am.filter(x => accs.includes(x.account_id) && x.day >= from.toISOString().slice(0, 10) && x.day < to.toISOString().slice(0, 10));
    const byD = {}; for (const r of am) { const o = (byD[r.day] ??= { fb:null, ig:null }); if (r.fb_followers) o.fb = (o.fb ?? 0) + r.fb_followers; if (r.ig_followers) o.ig = (o.ig ?? 0) + r.ig_followers; }
    const ds = Object.keys(byD).sort(), fmt = (d) => new Date(d + "T12:00").toLocaleDateString("it-IT", { day:"numeric", month:"short" });
    const series = [
      { name:"Facebook", color:C_FB, pts: ds.filter(d => byD[d].fb != null).map(d => ({ x:fmt(d), v:byD[d].fb })) },
      { name:"Instagram", color:C_IG, pts: ds.filter(d => byD[d].ig != null).map(d => ({ x:fmt(d), v:byD[d].ig })) },
    ].filter(s => s.pts.length);
    const hist = cp.filter(p => p.status === "pubblicato" && p.published_at && new Date(p.published_at) > new Date(Date.now() - 120 * 864e5));
    const box = document.createElement("div");
    box.innerHTML = `<div class="kpis">
        <div class="kpi"><b>${cur.length}${delta(cur.length, prev.length)}</b><span>post pubblicati rispetto al mese prima (${prev.length})</span></div>
        <div class="kpi"><b>${nf(sum(cur, "reach"))}${delta(sum(cur, "reach"), sum(prev, "reach"))}</b><span>copertura rispetto al mese prima</span></div>
        <div class="kpi"><b>${nf(sum(cur, "inter"))}${delta(sum(cur, "inter"), sum(prev, "inter"))}</b><span>interazioni rispetto al mese prima</span></div>
      </div>
      <div class="px-charts">
        <div class="card wide"><h2>Interazioni per giorno</h2>${barChart(labels, perDay.map(d => d.inter), perDay.map((d, i) => `${i + 1}/${m}: ${d.n} post · ${nf(d.inter)} interazioni · ${nf(d.reach)} copertura`))}</div>
        <div class="card"><h2>Follower nel mese</h2>${series.length ? lineChart(series) : `<p class="note">Ancora nessun dato sui follower per questo mese.</p>`}
          ${series.length > 1 ? `<div class="px-legend">${series.map(s => `<span><span class="dot" style="background:${s.color}"></span>${s.name}</span>`).join("")}</div>` : ""}</div>
        <div class="card"><h2>Quando funzionano meglio (ultimi 4 mesi)</h2>${heatmap(hist)}</div>
      </div>`;
    const tb = document.querySelector("#view .toolbar");
    tb?.after(box);
    bindTips(box);
  };

  // --- EDITOR: LinkedIn ---
  const igBox = $("pIg").closest("label");
  igBox.insertAdjacentHTML("afterend", `<label style="margin:0" id="pLiWrap"><input type="checkbox" id="pLi"> LinkedIn</label>`);
  $("pLiWrap").insertAdjacentHTML("afterend", `<label style="margin:0" id="pLpWrap"><input type="checkbox" id="pLp"> LinkedIn Virginia Foci</label>`);
  const LP_CLIENTS = /socialmediare/i; // clienti con profilo LinkedIn personale collegato
  $("pFirst").previousElementSibling.insertAdjacentHTML("beforebegin", `<div id="pLiBox"><label>Testo LinkedIn <span class="note">(se vuoto uso quello di Facebook)</span></label><textarea id="pCapLi"></textarea><div class="count" id="cLi"></div></div>`);
  const liAllowed = () => LI_CLIENTS.test(clientOf(accOf($("pAccount").value)?.client_id)?.name ?? "");
  const lpAllowed = () => LP_CLIENTS.test(clientOf(accOf($("pAccount").value)?.client_id)?.name ?? "");
  const liSync = () => { const ok = liAllowed(), okp = lpAllowed(); $("pLiWrap").style.display = ok ? "" : "none"; $("pLpWrap").style.display = okp ? "" : "none"; if (!ok) $("pLi").checked = false; if (!okp) $("pLp").checked = false; $("pLiBox").style.display = $("pLi").checked || $("pLp").checked ? "" : "none"; $("cLi").textContent = `${$("pCapLi").value.length} / 3000 caratteri`; };
  $("pAccount").addEventListener("change", liSync); $("pLi").addEventListener("change", liSync); $("pLp").addEventListener("change", liSync); $("pCapLi").addEventListener("input", liSync);

  // --- EDITOR: Threads, TikTok, Google Business (compaiono solo se il canale è collegato a quell'account) ---
  $("pLpWrap").insertAdjacentHTML("afterend",
    `<label style="margin:0;display:none" id="pThWrap"><input type="checkbox" id="pTh"> Threads</label>` +
    `<label style="margin:0;display:none" id="pTtWrap"><input type="checkbox" id="pTt"> TikTok</label>` +
    `<label style="margin:0;display:none" id="pGoWrap"><input type="checkbox" id="pGo"> Google Business</label>`);
  $("pLiBox").insertAdjacentHTML("afterend",
    `<div id="pThBox" style="display:none"><label>Testo Threads <span class="note">(se vuoto uso quello di Facebook)</span></label><textarea id="pCapTh"></textarea><div class="count" id="cTh"></div></div>` +
    `<div id="pTtBox" style="display:none" class="px-tt-box">
       <div class="who" id="ttWho">Carico i dati dell'account TikTok…</div>
       <label>Testo TikTok <span class="note">(se vuoto uso quello di Instagram)</span></label><textarea id="pCapTt"></textarea><div class="count" id="cTt"></div>
       <label>Chi può vedere questo post * <span class="note">(Who can view this post)</span></label>
       <select id="pTtPriv"><option value="">Scegli la visibilità (choose privacy)</option></select>
       <div class="row"><label style="margin:0"><input type="checkbox" id="pTtCom"> Consenti commenti (Allow comments)</label>
         <label style="margin:0" id="pTtDueW"><input type="checkbox" id="pTtDue"> Consenti duetti (Allow Duet)</label>
         <label style="margin:0" id="pTtStiW"><input type="checkbox" id="pTtSti"> Consenti stitch (Allow Stitch)</label></div>
       <div class="row"><label style="margin:0"><input type="checkbox" id="pTtDisc"> Contenuto commerciale (Disclose commercial content)</label></div>
       <div class="legal" id="ttDiscHelp" style="display:none">Indica se il contenuto promuove te stesso, terzi o entrambi. (You need to indicate if your content promotes yourself, a third party, or both.)</div>
       <div class="row" id="pTtBrandRow" style="display:none"><label style="margin:0"><input type="checkbox" id="pTtOwn"> Il tuo brand (Your brand)</label>
         <label style="margin:0"><input type="checkbox" id="pTtBr"> Contenuto brandizzato per conto di terzi (Branded content)</label></div>
       <div class="legal" id="ttLegal"></div>
       <div class="legal" id="ttNote"></div>
     </div>` +
    `<div id="pGoBox" style="display:none"><label>Testo Google Business <span class="note">(se vuoto uso quello di Facebook)</span></label><textarea id="pCapGo"></textarea><div class="count" id="cGo"></div></div>`);
  const PRIV = { PUBLIC_TO_EVERYONE: "Tutti (Everyone)", MUTUAL_FOLLOW_FRIENDS: "Amici (Friends)", FOLLOWER_OF_CREATOR: "Follower (Followers)", SELF_ONLY: "Solo io (Only me)" };
  const chCache = {}, ttCache = {};
  let ttInfo = null;
  async function canaliDi(accId) {
    if (!accId) return [];
    if (!chCache[accId]) { try { chCache[accId] = ((await fn("azioni", { azione: "canali", account_id: accId })).canali ?? []).map(c => c.canale); } catch { chCache[accId] = []; } }
    return chCache[accId];
  }
  async function ttLoad(accId) {
    $("ttWho").textContent = "Carico i dati dell'account TikTok…";
    try { ttInfo = ttCache[accId] ??= await fn("azioni", { azione: "tiktok_info", account_id: accId }); }
    catch (e) { ttInfo = null; $("ttWho").textContent = e.message; return; }
    $("ttWho").innerHTML = `${ttInfo.avatar ? `<img src="${esc(ttInfo.avatar)}" alt="">` : ""}<span>Pubblica su TikTok come <b>${esc(ttInfo.nickname ?? "")}</b>${ttInfo.username ? ` (@${esc(ttInfo.username)})` : ""} <span class="note">(Posting to TikTok as this account)</span></span>`;
    const keep = $("pTtPriv").value;
    $("pTtPriv").innerHTML = `<option value="">Scegli la visibilità (choose privacy)</option>` + (ttInfo.privacy ?? []).map(v => `<option value="${esc(v)}">${PRIV[v] ?? esc(v)}</option>`).join("");
    if ((ttInfo.privacy ?? []).includes(keep)) $("pTtPriv").value = keep;
    ttSync();
  }
  function ttSync() {
    const vid = S.sel.some(isVideo), i = ttInfo ?? {};
    $("pTtCom").disabled = !!i.no_commenti; if (i.no_commenti) $("pTtCom").checked = false;
    $("pTtDueW").style.display = vid ? "" : "none"; $("pTtStiW").style.display = vid ? "" : "none";
    $("pTtDue").disabled = !!i.no_duetti; if (i.no_duetti) $("pTtDue").checked = false;
    $("pTtSti").disabled = !!i.no_stitch; if (i.no_stitch) $("pTtSti").checked = false;
    $("pTtBrandRow").style.display = $("pTtDisc").checked ? "" : "none";
    if (!$("pTtDisc").checked) { $("pTtOwn").checked = false; $("pTtBr").checked = false; }
    const so = [...$("pTtPriv").options].find(o => o.value === "SELF_ONLY");
    if (so) { so.disabled = $("pTtBr").checked; so.title = $("pTtBr").checked ? "Branded content visibility cannot be set to private." : ""; if ($("pTtBr").checked && $("pTtPriv").value === "SELF_ONLY") $("pTtPriv").value = ""; }
    // contenuto brandizzato non può essere privato (linee guida TikTok)
    const privato = $("pTtPriv").value === "SELF_ONLY";
    $("pTtBr").disabled = privato; if (privato) $("pTtBr").checked = false;
    $("pTtBr").closest("label").title = privato ? "Branded content visibility cannot be set to private." : "";
    $("ttDiscHelp").style.display = $("pTtDisc").checked && !$("pTtOwn").checked && !$("pTtBr").checked ? "" : "none";
    $("ttLegal").textContent = $("pTtBr").checked
      ? "Pubblicando accetti la Branded Content Policy e la Music Usage Confirmation di TikTok. By posting, you agree to TikTok's Branded Content Policy and Music Usage Confirmation."
      : "Pubblicando accetti la Music Usage Confirmation di TikTok. By posting, you agree to TikTok's Music Usage Confirmation.";
    $("ttNote").textContent = $("pTtOwn").checked || $("pTtBr").checked ? (($("pTtBr").checked ? "Il post sarà etichettato come «Partnership a pagamento». (Your photo/video will be labeled as 'Paid partnership')" : "Il post sarà etichettato come «Contenuto promozionale». (Your photo/video will be labeled as 'Promotional content')")) : "";
    $("cTt").textContent = `${$("pCapTt").value.length} / 2200 caratteri`;
  }
  async function extraSync() {
    const accId = $("pAccount").value, ch = await canaliDi(accId);
    const show = (w, c, on) => { $(w).style.display = ch.includes(c) ? "" : "none"; if (!ch.includes(c)) $(on).checked = false; };
    show("pThWrap", "threads", "pTh"); show("pTtWrap", "tiktok", "pTt"); show("pGoWrap", "google_business", "pGo");
    $("pThBox").style.display = $("pTh").checked ? "" : "none";
    $("pGoBox").style.display = $("pGo").checked ? "" : "none";
    $("pTtBox").style.display = $("pTt").checked ? "" : "none";
    $("cTh").textContent = `${$("pCapTh").value.length} / 500 caratteri`;
    $("cGo").textContent = `${$("pCapGo").value.length} / 1500 caratteri`;
    if ($("pTt").checked && (!ttInfo || ttInfo._acc !== accId)) { await ttLoad(accId); if (ttInfo) ttInfo._acc = accId; }
    ttSync();
  }
  ["pTh", "pTt", "pGo"].forEach(id => $(id).addEventListener("change", extraSync));
  $("pAccount").addEventListener("change", () => { ttInfo = null; extraSync(); });
  ["pCapTh", "pCapGo"].forEach(id => $(id).addEventListener("input", extraSync));
  ["pTtPriv", "pTtCom", "pTtDue", "pTtSti", "pTtDisc", "pTtOwn", "pTtBr"].forEach(id => $(id).addEventListener("change", ttSync));
  $("pCapTt").addEventListener("input", ttSync);

  const origOpen = openEditor;
  openEditor = function (p, whenLocal) {
    origOpen(p, whenLocal);
    $("pLi").checked = !!p?.to_linkedin; $("pLp").checked = !!p?.to_linkedin_persona; $("pCapLi").value = p?.caption_linkedin ?? "";
    liSync();
    $("pTh").checked = !!p?.to_threads; $("pCapTh").value = p?.caption_threads ?? "";
    $("pGo").checked = !!p?.to_google; $("pCapGo").value = p?.caption_google ?? "";
    $("pTt").checked = !!p?.to_tiktok; $("pCapTt").value = p?.caption_tiktok ?? "";
    $("pTtPriv").value = ""; ttInfo = null;
    $("pTtPriv").innerHTML = `<option value="">Scegli la visibilità</option>` + (p?.tiktok_privacy ? `<option value="${esc(p.tiktok_privacy)}">${PRIV[p.tiktok_privacy] ?? esc(p.tiktok_privacy)}</option>` : "");
    $("pTtPriv").value = p?.tiktok_privacy ?? "";
    $("pTtCom").checked = !!p?.to_tiktok && p.tiktok_commenti !== false; $("pTtDue").checked = !!p?.to_tiktok && p.tiktok_duetti !== false; $("pTtSti").checked = !!p?.to_tiktok && p.tiktok_stitch !== false;
    $("pTtOwn").checked = !!p?.tiktok_brand_proprio; $("pTtBr").checked = !!p?.tiktok_brand_terzi; $("pTtDisc").checked = $("pTtOwn").checked || $("pTtBr").checked;
    extraSync();
  };
  validate = function (row) {
    const vids = row.images.filter(isVideo);
    if (vids.length && row.images.length > 1) return "Un reel può avere un solo video, senza immagini";
    if (row.images.length > 10) return "Massimo 10 immagini per carosello";
    if (row.to_instagram && !row.images.length) return "Instagram richiede almeno un'immagine o un video";
    if (!row.to_facebook && !row.to_instagram && !row.to_linkedin && !row.to_linkedin_persona && !row.to_threads && !row.to_tiktok && !row.to_google) return "Scegli almeno un social";
    if (row.to_tiktok && !row.images.length) return "TikTok richiede un video o almeno una foto";
    if (row.to_tiktok && !ttInfo) return "TikTok non permette di pubblicare da questo account in questo momento: riprova più tardi";
    if (row.to_tiktok && !row.tiktok_privacy) return "Scegli chi può vedere il post su TikTok";
    if (row.to_tiktok && $("pTtDisc").checked && !row.tiktok_brand_proprio && !row.tiktok_brand_terzi) return "Contenuto commerciale: indica se è il tuo brand o un contenuto brandizzato";
    if ((row.caption_tiktok ?? "").length > 2200) return "Testo TikTok oltre 2200 caratteri";
    if ((row.caption_threads ?? row.caption_facebook ?? "").length > 500 && row.to_threads) return "Testo Threads oltre 500 caratteri";
    if ((row.caption_google ?? "").length > 1500) return "Testo Google Business oltre 1500 caratteri";
    if ((row.to_linkedin || row.to_linkedin_persona) && !(row.caption_linkedin || row.caption_facebook)) return "Scrivi il testo LinkedIn (o quello Facebook)";
    if ((row.caption_linkedin ?? "").length > 3000) return "Testo LinkedIn oltre 3000 caratteri";
    if (row.caption_instagram.length > 2200) return "Testo Instagram oltre 2200 caratteri";
    if (nTags(row.caption_instagram) + nTags(row.first_comment) > 30) return "Instagram accetta al massimo 30 hashtag";
    if (row.status !== "bozza" && new Date(row.scheduled_at) < new Date(Date.now() - 60000)) return "L'orario è nel passato";
    return null;
  };
  save = async function (asCopy = false) {
    const acc = accOf($("pAccount").value);
    if (!acc) return toast("Collega prima un account per questo cliente");
    const L = $("pLower").checked ? lowerTags : (s) => s;
    const li = liAllowed() && $("pLi").checked, lp = lpAllowed() && $("pLp").checked;
    const row = {
      client_id: acc.client_id, account_id: acc.id, scheduled_at: romeToISO($("pWhen").value),
      to_facebook: $("pFb").checked, to_instagram: $("pIg").checked, to_linkedin: li, to_linkedin_persona: lp, status: $("pStatus").value,
      caption_facebook: L($("pCapFb").value), caption_instagram: L($("pCapIg").value), first_comment: L($("pFirst").value),
      caption_linkedin: li || lp ? (L($("pCapLi").value) || null) : null,
      to_threads: $("pTh").checked, caption_threads: $("pTh").checked ? (L($("pCapTh").value) || null) : null,
      to_google: $("pGo").checked, caption_google: $("pGo").checked ? (L($("pCapGo").value) || null) : null,
      to_tiktok: $("pTt").checked, caption_tiktok: $("pTt").checked ? (L($("pCapTt").value) || null) : null,
      tiktok_privacy: $("pTt").checked ? ($("pTtPriv").value || null) : null,
      tiktok_commenti: $("pTtCom").checked, tiktok_duetti: $("pTtDue").checked, tiktok_stitch: $("pTtSti").checked,
      tiktok_brand_proprio: $("pTtOwn").checked, tiktok_brand_terzi: $("pTtBr").checked,
      rubrica: $("pRubrica").value.trim() || null, images: [...S.sel], media_kind: S.sel.some(isVideo) ? "video" : "immagini",
      error: null, ig_container_id: null,
    };
    if (asCopy) { row.status = "bozza"; row.scheduled_at = new Date(new Date(row.scheduled_at).getTime() + 7 * 864e5).toISOString(); }
    const bad = validate(row); if (bad && !asCopy) return toast(bad);
    if (!asCopy && S.editing && S.editing.status === "da_rivedere" && row.status === "programmato" && !confirm("Il cliente aveva chiesto modifiche. Programmarlo comunque senza nuova approvazione?")) return;
    $("btnSave").disabled = true;
    const r = S.editing && !asCopy ? await sb.from("posts").update({ ...row, client_note: row.status === "da_approvare" ? null : S.editing.client_note }).eq("id", S.editing.id)
                                   : await sb.from("posts").insert(row);
    $("btnSave").disabled = false;
    if (r.error) return toast(r.error.message);
    $("dlg").close(); toast(asCopy ? "Copia creata come bozza tra 7 giorni" : row.status === "programmato" ? "Post programmato" : row.status === "da_approvare" ? "In attesa di approvazione del cliente" : "Bozza salvata"); loadAll();
  };

  const origRender = render;
  render = function () { origRender(); document.body.classList.toggle("px-all", S.view === "calendario" && S.calAll); };
  if (S.me && !document.getElementById("app").hidden) render();
})();

// --- RICORRENZE NEL CALENDARIO + REPORT PDF DEL MESE (aggiunta 29/11/2026) ---
(() => {
  const RIC = {
    "01-01":"Capodanno", "01-06":"Epifania", "01-27":"Giorno della Memoria", "02-14":"San Valentino",
    "03-08":"Festa della donna", "03-19":"Festa del papà", "03-21":"Inizio primavera", "04-23":"Giornata del libro",
    "04-25":"Festa della Liberazione", "05-01":"Festa dei lavoratori", "06-02":"Festa della Repubblica",
    "06-21":"Inizio estate", "08-15":"Ferragosto", "09-21":"Giornata dell'Alzheimer", "09-23":"Inizio autunno",
    "10-02":"Festa dei nonni", "10-04":"San Francesco", "10-31":"Halloween", "11-01":"Ognissanti",
    "11-20":"Diritti dell'infanzia", "11-24":"San Prospero (Reggio Emilia)", "12-08":"Immacolata", "12-13":"Santa Lucia",
    "12-24":"Vigilia di Natale", "12-25":"Natale", "12-26":"Santo Stefano", "12-31":"San Silvestro",
    "2027-03-28":"Pasqua", "2027-03-29":"Pasquetta", "2027-05-09":"Festa della mamma", "2027-11-26":"Black Friday",
    "2027-11-29":"Cyber Monday", "2027-02-04":"Giovedì grasso", "2027-02-09":"Martedì grasso"
  };
  const ricOf = (k) => RIC[k] ?? RIC[k.slice(5)];
  const st = document.createElement("style");
  st.textContent = `.px-ric{font-size:11px;line-height:1.2;background:#fff3d6;color:#7a5a00;border-radius:6px;padding:2px 5px;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;
  document.head.appendChild(st);

  const origCal = vCalendar;
  vCalendar = function () {
    origCal();
    document.querySelectorAll("#view [data-day]").forEach(c => {
      const r = ricOf(c.dataset.day); if (!r || c.querySelector(".px-ric")) return;
      const el = document.createElement("div"); el.className = "px-ric"; el.textContent = "📌 " + r; el.title = r;
      const n = c.querySelector(".n, .hd"); n ? n.after(el) : c.prepend(el);
    });
  };

  const origStats = vStats;
  vStats = function () {
    origStats();
    const tb = document.querySelector("#view .toolbar") ?? document.querySelector("#view");
    if (!tb || document.getElementById("btnReportPdf")) return;
    const b = document.createElement("button"); b.id = "btnReportPdf"; b.className = "sm"; b.textContent = "Report PDF del mese";
    b.onclick = () => {
      const cli = clientOf(S.client)?.name ?? "";
      const ym = S.statMonth ?? new Date().toISOString().slice(0, 7);
      const [y, m] = ym.split("-").map(Number);
      const mese = new Date(y, m - 1, 1).toLocaleDateString("it-IT", { month:"long", year:"numeric" });
      const orig = document.getElementById("view"), body = orig.cloneNode(true);
      const oc = orig.querySelectorAll("canvas"), cc = body.querySelectorAll("canvas");
      cc.forEach((c, i) => { try { const im = document.createElement("img"); im.src = oc[i].toDataURL("image/png"); im.style.maxWidth = "100%"; c.replaceWith(im); } catch {} });
      body.querySelectorAll("button, select, input, .toolbar, .no-print").forEach(x => x.remove());
      const w = window.open("", "_blank");
      w.document.write(`<html><head><title>Report ${esc(cli)} ${esc(mese)}</title><style>
        body{font-family:system-ui,Arial,sans-serif;color:#222;margin:32px} h1{font-size:22px;margin:0 0 4px} .sub{color:#666;margin-bottom:24px}
        table{border-collapse:collapse;width:100%;font-size:12px} td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left} .num{text-align:right}
        td img{max-width:60px} .card{border:1px solid #eee;border-radius:10px;padding:12px;margin:0 0 12px} canvas,svg{max-width:100%}
      </style></head><body><h1>Report social · ${esc(cli)}</h1><div class="sub">${esc(mese)}</div>${body.innerHTML}</body></html>`);
      w.document.close(); setTimeout(() => w.print(), 600);
    };
    tb.appendChild(b);
  };
  if (S.me && !document.getElementById("app").hidden) render();
})();

// --- USCITE DEL MESE + ORARI MIGLIORI PER CLIENTE (aggiunta 29/11/2026) ---
// Orari: quando i follower Instagram del cliente sono online (funzione "orari", aggiornata da sola ogni 7 giorni).
(() => {
  const GG = ["dom","lun","mar","mer","gio","ven","sab"];
  const st = document.createElement("style");
  st.textContent = `.px-best{font-size:11px;background:#e7f4ea;color:#1f5b33;border-radius:6px;padding:2px 5px;margin:2px 0}
    .px-quota{display:inline-block;margin-left:8px;padding:4px 10px;border-radius:20px;font-size:13px;background:#eef2fb}
    .px-quota.low{background:#fde3d8;color:#8a2c0d} .px-quota.ok{background:#e7f4ea;color:#1f5b33}`;
  document.head.appendChild(st);
  S.bt ??= {}; const asking = new Set();
  const hh = (h) => String(h).padStart(2, "0") + ":00";

  async function loadBest(clientId) {
    if (S.bt[clientId] === undefined) {
      const { data } = await sb.from("best_times").select("*").eq("client_id", clientId).maybeSingle();
      S.bt[clientId] = data ?? null;
      if (data?.days && S.client === clientId && S.view === "calendario") render();
    }
    const b = S.bt[clientId];
    const old = !b || Date.now() - new Date(b.updated_at).getTime() > 7 * 864e5;
    if (old && !asking.has(clientId)) {
      asking.add(clientId);
      const { data } = await sb.functions.invoke("orari", { body:{ client_id: clientId } });
      if (data?.grid) { S.bt[clientId] = { ...data, updated_at: new Date().toISOString() }; if (S.client === clientId && S.view === "calendario") render(); }
    }
  }
  // per ogni giorno della settimana: l'ora con più follower online la sera (dalle 17) e di giorno (7-16)
  function slotsOf(clientId) {
    const b = S.bt[clientId]; if (!b?.grid || !b.days) return null;
    const pick = (row, from, to) => { let best = from; for (let h = from; h <= to; h++) if (row[h] > row[best]) best = h; return row[best] ? best : null; };
    return b.grid.map(row => ({ giorno: pick(row, 7, 16), sera: pick(row, 17, 22) }));
  }
  window.pxSlotsOf = slotsOf;

  const origCal = vCalendar;
  vCalendar = function () {
    origCal();
    if (S.calAll) return;
    const cli = clientOf(S.client); if (!cli) return;
    loadBest(S.client);
    const sl = slotsOf(S.client);
    if (sl) document.querySelectorAll("#view [data-day]").forEach(c => {
      if (c.querySelector(".px-best")) return;
      const s = sl[new Date(c.dataset.day + "T12:00").getDay()];
      const t = [s.giorno, s.sera].filter(x => x !== null).map(hh).join(" · "); if (!t) return;
      const el = document.createElement("div"); el.className = "px-best"; el.textContent = "⭐ " + t;
      el.title = "Orari con più follower Instagram online (ultimi 30 giorni)";
      const n = c.querySelector(".px-ric") ?? c.querySelector(".n, .hd"); n ? n.after(el) : c.prepend(el);
    });
    const tb = document.querySelector("#view .toolbar"); if (!tb) return;
    const ref = S.calMode === "settimana" && S.weekStart ? S.weekStart : (S.month ?? new Date());
    const y = ref.getFullYear(), m = ref.getMonth();
    const n = S.posts.filter(p => p.client_id === S.client && !["bozza", "errore", "pausa"].includes(p.status)
      && (() => { const r = isoToRome(p.scheduled_at); return +r.slice(0, 4) === y && +r.slice(5, 7) === m + 1; })()).length;
    const q = cli.posts_per_month, mese = new Date(y, m, 1).toLocaleDateString("it-IT", { month:"long" });
    const lab = document.createElement("span"); lab.className = "px-quota" + (q ? (n >= q ? " ok" : " low") : "");
    lab.textContent = q ? `Uscite ${mese}: ${n} di ${q}` : `Uscite ${mese}: ${n}`;
    const b = S.bt[S.client];
    lab.title = sl ? "Orari migliori dai follower Instagram online" : (b?.note ? "Orari migliori non disponibili: " + b.note : "Orari migliori: in caricamento");
    tb.appendChild(lab);
  };
  if (S.me && !document.getElementById("app").hidden) render();
})();

// --- CLIC SULLA STELLINA = NUOVO POST ALL'ORARIO MIGLIORE (aggiunta 29/11/2026) ---
(() => {
  const st = document.createElement("style");
  st.textContent = `.px-star{cursor:pointer;text-decoration:underline dotted} .px-star:hover{background:#cfe9d6;border-radius:4px}
    #pxBestBtn{margin-left:6px;font-size:12px;padding:2px 8px;border-radius:12px;border:1px solid #9cc9a9;background:#e7f4ea;color:#1f5b33;cursor:pointer}`;
  document.head.appendChild(st);
  const hh = (h) => String(h).padStart(2, "0") + ":00";
  // orario migliore per cliente e giorno: prima quello di giorno, poi quello serale
  const bestTime = (clientId, day, pref = "giorno") => {
    const sl = window.pxSlotsOf?.(clientId); if (!sl) return null;
    const s = sl[new Date(day + "T12:00").getDay()];
    const h = s[pref] ?? s.giorno ?? s.sera; return h === null || h === undefined ? null : hh(h);
  };
  window.pxBestTime = bestTime;

  const origCal = vCalendar;
  vCalendar = function () {
    origCal();
    if (S.calAll) return;
    document.querySelectorAll("#view [data-day]").forEach(cell => {
      const day = cell.dataset.day, chip = cell.querySelector(".px-best");
      if (chip) {
        const s = window.pxSlotsOf?.(S.client)?.[new Date(day + "T12:00").getDay()];
        const times = s ? [s.giorno, s.sera].filter(x => x !== null) : [];
        if (times.length) {
          chip.innerHTML = "⭐ " + times.map(h => `<span class="px-star" data-t="${hh(h)}" title="Nuovo post alle ${hh(h)}">${hh(h)}</span>`).join(" · ");
          chip.querySelectorAll(".px-star").forEach(x => x.onclick = (e) => { e.stopPropagation(); openEditor(null, `${day}T${x.dataset.t}`); });
        }
      }
      // clic sul giorno vuoto: proponi già l'orario migliore invece delle 9:30
      const t = bestTime(S.client, day);
      if (t) cell.onclick = (e) => { if (e.target.closest("[data-more], .px-card, [data-post]")) return; openEditor(null, `${day}T${t}`); };
    });
  };

  // nell'editor: pulsante per spostare il post all'orario migliore del giorno scelto
  const origOpen = openEditor;
  openEditor = function (p, whenLocal) {
    origOpen(p, whenLocal);
    const lab = document.getElementById("pWhen")?.previousElementSibling; if (!lab) return;
    document.getElementById("pxBestBtn")?.remove();
    const b = document.createElement("button"); b.type = "button"; b.id = "pxBestBtn"; b.textContent = "⭐ orario migliore";
    b.onclick = async () => {
      const acc = S.accounts.find(a => a.id === document.getElementById("pAccount").value);
      const cid = acc?.client_id ?? S.client;
      if (S.bt && S.bt[cid] === undefined) S.bt[cid] = (await sb.from("best_times").select("*").eq("client_id", cid).maybeSingle()).data ?? null;
      const w = document.getElementById("pWhen"), day = w.value.slice(0, 10);
      const cur = +w.value.slice(11, 13), t = bestTime(cid, day, cur >= 17 ? "sera" : "giorno");
      if (!t) return toast("Per questo cliente non ci sono ancora dati sugli orari");
      w.value = `${day}T${t}`; w.dispatchEvent(new Event("change", { bubbles:true })); toast("Orario impostato alle " + t);
    };
    lab.appendChild(b);
  };
  if (S.me && !document.getElementById("app").hidden) render();
})();
