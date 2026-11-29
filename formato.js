// Pubblicatore - FORMATO E TAGLIO (30/11/2026)
// 1) Nell'editor si sceglie il formato: Post (o Reel se è un video) oppure Storia.
// 2) Per ogni foto o video caricato mostra dove lo tagliano i social e cosa succede,
//    e per le foto permette di cambiare il ritaglio lì dentro (crea una nuova immagine, l'originale resta in libreria).
(() => {
  const css = document.createElement("style");
  css.textContent = `
    .fm-box{margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--soft,#f7f7fb)}
    .fm-box h4{margin:0 0 8px;font-size:14px}
    .fm-seg{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;margin-bottom:10px}
    .fm-seg button{border:0;border-radius:0;background:transparent;padding:6px 14px;font-size:13px;cursor:pointer;color:inherit}
    .fm-seg button.on{background:var(--ink,#1d1d1f);color:#fff}
    .fm-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
    .fm-item{background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;padding:8px}
    .fm-item canvas{width:100%;display:block;border-radius:8px;background:#222}
    .fm-item ul{margin:6px 0 0;padding-left:16px;font-size:12px;line-height:1.45}
    .fm-item li.bad{color:var(--warn,#b3261e);font-weight:600}
    .fm-item li.ok{color:#1f7a3d}
    .fm-item .act{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
    .fm-leg{font-size:11px;color:var(--muted);margin-top:4px}
    .fm-leg i{display:inline-block;width:14px;height:0;border-top:2px solid;vertical-align:middle;margin:0 3px 0 6px}
    .fm-crop{margin-top:10px;border-top:1px dashed var(--line);padding-top:10px}
    .fm-stage{position:relative;max-width:520px;margin:0 auto;user-select:none;touch-action:none}
    .fm-stage img{width:100%;display:block;border-radius:8px}
    .fm-rect{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move;border-radius:4px}
    .fm-rect:after{content:"";position:absolute;inset:0;background:linear-gradient(#fff6,#fff6) 33.3% 0/1px 100% no-repeat,linear-gradient(#fff6,#fff6) 66.6% 0/1px 100% no-repeat,linear-gradient(#fff6,#fff6) 0 33.3%/100% 1px no-repeat,linear-gradient(#fff6,#fff6) 0 66.6%/100% 1px no-repeat}
    .fm-stage-wrap{overflow:hidden;border-radius:8px;max-width:520px;margin:0 auto}
    #dlg.fm-storia #stReel{display:none!important}`;
  document.head.appendChild(css);

  // regole dei social (rapporto = larghezza / altezza)
  const RATIOS = { "4:5": 4 / 5, "1:1": 1, "1.91:1": 1.91, "9:16": 9 / 16, "3:4": 3 / 4, "16:9": 16 / 9 };
  const near = (a, b) => Math.abs(a - b) / b < 0.02;
  const lbl = (r) => { const k = Object.keys(RATIOS).find(k => near(r, RATIOS[k])); return k ?? (r >= 1 ? `${r.toFixed(2)}:1` : `1:${(1 / r).toFixed(2)}`); };

  let fmt = "post";           // "post" oppure "storia"
  const dims = {};            // path -> {w,h,img|video}
  let cropping = null;        // indice del file in ritaglio

  const box = document.createElement("div"); box.className = "fm-box"; box.id = "fmBox";
  box.innerHTML = `<h4>Formato e taglio</h4>
    <div class="fm-seg" id="fmSeg"><button type="button" data-f="post" class="on">Post / Reel</button><button type="button" data-f="storia">Storia</button></div>
    <div id="fmNote" class="note" style="margin:0 0 8px"></div>
    <div class="fm-items" id="fmItems"></div>
    <div class="fm-leg"><i style="border-color:#ff3b30"></i>parte che si perde <i style="border-color:#ffcc00;border-top-style:dashed"></i>anteprima nella griglia del profilo <i style="border-color:#34c759;border-top-style:dotted"></i>zona coperta da nome e pulsanti</div>
    <div id="fmCrop"></div>`;
  ($("pMedia")).after(box);

  box.querySelectorAll("#fmSeg button").forEach(b => b.onclick = () => setFmt(b.dataset.f));
  function setFmt(f) {
    fmt = f; cropping = null;
    box.querySelectorAll("#fmSeg button").forEach(b => b.classList.toggle("on", b.dataset.f === f));
    $("dlg").classList.toggle("fm-storia", f === "storia");
    draw();
  }

  // ---- misure dei file ----
  function measure(path) {
    if (dims[path]) return Promise.resolve(dims[path]);
    return new Promise((res) => {
      if (isVideo(path)) {
        const v = document.createElement("video"); v.muted = true; v.preload = "metadata"; v.crossOrigin = "anonymous";
        v.onloadeddata = () => { dims[path] = { w: v.videoWidth, h: v.videoHeight, el: v, video: true, dur: v.duration }; res(dims[path]); };
        v.onerror = () => res(null);
        v.src = pub(path); v.currentTime = 0.1;
      } else {
        const load = (cors) => {
          const i = new Image(); if (cors) i.crossOrigin = "anonymous";
          i.onload = () => { dims[path] = { w: i.naturalWidth, h: i.naturalHeight, el: i, ext: !cors }; res(dims[path]); };
          i.onerror = () => cors ? load(false) : res(null);   // file esterno senza permessi: solo anteprima, niente ritaglio
          i.src = pub(path);
        };
        load(true);
      }
    });
  }

  // ---- cosa succede su ogni social ----
  function analyze(d, idx, firstRatio) {
    const r = d.w / d.h, out = [], marks = [];
    const center = (ratio) => {   // rettangolo centrato del rapporto dato, in frazioni dell'immagine
      if (r > ratio) { const w = ratio / r; return { x: (1 - w) / 2, y: 0, w, h: 1 }; }
      const h = r / ratio; return { x: 0, y: (1 - h) / 2, w: 1, h };
    };
    if (fmt === "storia") {
      if (idx > 0) { out.push(["bad", "La storia usa solo il primo file: questo non esce."]); return { out, marks }; }
      if (near(r, 9 / 16)) out.push(["ok", "9:16, perfetta per le storie."]);
      else {
        out.push(["bad", `È ${lbl(r)}: la storia è 9:16. Instagram e Facebook la ingrandiscono per riempire lo schermo, quindi la parte fuori dal riquadro rosso si perde, oppure la mostrano con bande. Meglio ritagliarla a 9:16.`]);
        marks.push({ rect: center(9 / 16), color: "#ff3b30", solid: true });
      }
      marks.push({ safe: true, rect: near(r, 9 / 16) ? { x: 0, y: 0, w: 1, h: 1 } : center(9 / 16) });
      out.push(["", "In alto (nome del profilo) e in basso (barra delle risposte) una fascia resta coperta: tieni lì niente testo importante."]);
      if (d.video && d.dur > 60) out.push(["bad", `Dura ${Math.round(d.dur)} secondi: Instagram accetta storie fino a 60 secondi.`]);
      return { out, marks };
    }
    if (d.video) {   // reel
      if (near(r, 9 / 16)) out.push(["ok", "9:16, perfetto per reel e TikTok."]);
      else out.push(["bad", `È ${lbl(r)}: reel e TikTok sono 9:16, quindi il video esce con bande nere o ingrandito.`]);
      marks.push({ rect: center(4 / 5), color: "#ff3b30", solid: false, label: "feed 4:5" });
      marks.push({ rect: center(3 / 4), color: "#ffcc00", dashed: true });
      out.push(["", "Nel feed di Instagram si vede il riquadro 4:5 centrale, nella griglia del profilo il 3:4 giallo. Per cambiarlo scegli una copertina dal box del reel."]);
      return { out, marks };
    }
    // foto nel feed
    if (r < 0.8 - 0.005) {
      out.push(["bad", `È ${lbl(r)}, più alta di 4:5: Instagram non la accetta e il post andrebbe in errore. Ritagliala (riquadro rosso).`]);
      marks.push({ rect: center(4 / 5), color: "#ff3b30", solid: true });
    } else if (r > 1.91 + 0.01) {
      out.push(["bad", `È ${lbl(r)}, più larga di 1.91:1: Instagram non la accetta. Ritagliala (riquadro rosso).`]);
      marks.push({ rect: center(1.91), color: "#ff3b30", solid: true });
    } else out.push(["ok", `${lbl(r)}: Instagram e Facebook la mostrano intera nel feed.`]);
    if (idx > 0 && firstRatio && !near(r, firstRatio)) {
      out.push(["bad", `Nel carosello Instagram taglia tutte le foto come la prima (${lbl(firstRatio)}): di questa si perde la parte fuori dal riquadro rosso.`]);
      marks.push({ rect: center(firstRatio), color: "#ff3b30", solid: true });
    }
    if (!near(r, 3 / 4)) marks.push({ rect: center(3 / 4), color: "#ffcc00", dashed: true });
    if (idx === 0) out.push(["", "Nella griglia del profilo Instagram si vede il riquadro 3:4 giallo."]);
    if (r < 1 && !near(r, 1)) out.push(["", "Su LinkedIn e Google le foto verticali vengono mostrate più basse, con il centro in evidenza."]);
    return { out, marks };
  }

  function paint(canvas, d, marks) {
    const W = 420, H = Math.round(W * d.h / d.w); canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d");
    try { g.drawImage(d.el, 0, 0, W, H); } catch { g.fillStyle = "#333"; g.fillRect(0, 0, W, H); }
    for (const m of marks) {
      if (m.safe) {
        g.save(); g.strokeStyle = "#34c759"; g.setLineDash([3, 4]); g.lineWidth = 2;
        // fasce coperte calcolate sul riquadro 9:16 che resta visibile
        const fx = m.rect.x * W, fy = m.rect.y * H, fw = m.rect.w * W, fh = m.rect.h * H;
        const top = fy + fh * 0.14, bot = fy + fh * 0.80;
        g.fillStyle = "rgba(52,199,89,.15)"; g.fillRect(fx, fy, fw, top - fy); g.fillRect(fx, bot, fw, fy + fh - bot);
        g.beginPath(); g.moveTo(fx, top); g.lineTo(fx + fw, top); g.moveTo(fx, bot); g.lineTo(fx + fw, bot); g.stroke(); g.restore();
        continue;
      }
      const x = m.rect.x * W, y = m.rect.y * H, w = m.rect.w * W, h = m.rect.h * H;
      if (m.solid) {   // scurisco ciò che si perde
        g.save(); g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.rect(0, 0, W, H); g.rect(x, y, w, h); g.fill("evenodd"); g.restore();
      }
      g.save(); g.strokeStyle = m.color; g.lineWidth = 2;
      if (m.dashed) g.setLineDash([6, 5]); else if (!m.solid) g.setLineDash([2, 3]);
      g.strokeRect(x + 1, y + 1, w - 2, h - 2); g.restore();
    }
  }

  let seq = 0;
  async function draw() {
    const my = ++seq;
    const sel = [...S.sel];
    if (!sel.length) { box.style.display = "none"; return; }
    box.style.display = "";
    $("fmNote").textContent = fmt === "storia"
      ? "Storia: esce su Facebook e Instagram (foto o video verticale). Testo, primo commento e gli altri social non vengono usati."
      : (sel.length === 1 && isVideo(sel[0]) ? "Video: esce come reel su Instagram e come video su Facebook e TikTok." : sel.length > 1 ? "Più foto: su Instagram diventano un carosello." : "Foto nel feed.");
    const ds = await Promise.all(sel.map(measure));
    if (my !== seq) return;
    const firstR = ds[0] ? ds[0].w / ds[0].h : null;
    $("fmItems").innerHTML = sel.map((p, i) => `<div class="fm-item" data-i="${i}"><canvas></canvas><ul></ul>
      <div class="act">${ds[i] && !ds[i].video && !ds[i].ext && (fmt === "post" || i === 0) ? `<button type="button" class="sm" data-crop="${i}">✂ Cambia ritaglio</button>` : ""}</div></div>`).join("");
    sel.forEach((p, i) => {
      const el = $("fmItems").querySelector(`[data-i="${i}"]`);
      if (!ds[i]) { el.querySelector("ul").innerHTML = `<li>Non riesco a leggere questo file per l'anteprima.</li>`; el.querySelector("canvas").remove(); return; }
      const { out, marks } = analyze(ds[i], i, firstR);
      paint(el.querySelector("canvas"), ds[i], marks);
      el.querySelector("ul").innerHTML = out.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join("");
    });
    $("fmItems").querySelectorAll("[data-crop]").forEach(b => b.onclick = () => openCrop(+b.dataset.crop));
    if (cropping !== null && cropping >= sel.length) cropping = null;
    if (cropping === null) $("fmCrop").innerHTML = "";
  }

  // ---- ritaglio ----
  function openCrop(i) {
    cropping = i;
    const path = S.sel[i], d = dims[path]; if (!d) return;
    const r = d.w / d.h;
    const def = fmt === "storia" ? "9:16" : (r < 0.8 ? "4:5" : r > 1.91 ? "1.91:1" : "4:5");
    const opts = fmt === "storia" ? ["9:16"] : ["4:5", "1:1", "1.91:1", "3:4", "9:16"];
    $("fmCrop").innerHTML = `<div class="fm-crop">
      <div class="row" style="align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <b style="font-size:13px">Ritaglio:</b>
        <span class="fm-seg" id="fmRat" style="margin:0">${opts.map(o => `<button type="button" data-r="${o}" class="${o === def ? "on" : ""}">${o}</button>`).join("")}</span>
        <label style="font-size:12px;margin:0">Grandezza <input type="range" id="fmZoom" min="30" max="100" value="100" style="vertical-align:middle"></label>
      </div>
      <div class="fm-stage-wrap"><div class="fm-stage" id="fmStage"><img src="${esc(pub(path))}" crossorigin="anonymous" alt=""><div class="fm-rect" id="fmRect"></div></div></div>
      <p class="note" style="margin:6px 0">Trascina il riquadro per scegliere la parte da tenere. L'originale resta in libreria.</p>
      <div class="row" style="gap:8px"><button type="button" class="primary sm" id="fmApply">Usa questo ritaglio</button><button type="button" class="sm" id="fmCancel">Annulla</button></div></div>`;
    const C = { ratio: RATIOS[def], scale: 1, cx: 0.5, cy: 0.5 };
    const rect = $("fmRect"), stage = $("fmStage");
    const geom = () => {   // dimensioni del riquadro in frazioni dell'immagine
      let w, h; if (r > C.ratio) { h = 1; w = C.ratio / r; } else { w = 1; h = r / C.ratio; }
      w *= C.scale; h *= C.scale;
      C.cx = Math.min(Math.max(C.cx, w / 2), 1 - w / 2); C.cy = Math.min(Math.max(C.cy, h / 2), 1 - h / 2);
      return { x: C.cx - w / 2, y: C.cy - h / 2, w, h };
    };
    const place = () => { const g = geom(); Object.assign(rect.style, { left: g.x * 100 + "%", top: g.y * 100 + "%", width: g.w * 100 + "%", height: g.h * 100 + "%" }); };
    place();
    $("fmRat").querySelectorAll("button").forEach(b => b.onclick = () => {
      C.ratio = RATIOS[b.dataset.r]; $("fmRat").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); place();
    });
    $("fmZoom").oninput = (e) => { C.scale = +e.target.value / 100; place(); };
    let drag = null;
    rect.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, cx: C.cx, cy: C.cy }; rect.setPointerCapture(e.pointerId); };
    rect.onpointermove = (e) => {
      if (!drag) return; const b = stage.getBoundingClientRect();
      C.cx = drag.cx + (e.clientX - drag.x) / b.width; C.cy = drag.cy + (e.clientY - drag.y) / b.height; place();
    };
    rect.onpointerup = () => { drag = null; };
    $("fmCancel").onclick = () => { cropping = null; $("fmCrop").innerHTML = ""; };
    $("fmApply").onclick = async () => {
      const acc = accOf($("pAccount").value); if (!acc) return toast("Scegli prima l'account");
      const g = geom(), sx = g.x * d.w, sy = g.y * d.h, sw = g.w * d.w, sh = g.h * d.h;
      const outW = Math.min(Math.round(sw), C.ratio < 1 ? 1080 : 1440), outH = Math.round(outW / C.ratio);
      const cv = document.createElement("canvas"); cv.width = outW; cv.height = outH;
      cv.getContext("2d").drawImage(d.el, sx, sy, sw, sh, 0, 0, outW, outH);
      let blob;
      try { blob = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error("vuoto")), "image/jpeg", 0.92)); }
      catch { return toast("Questa immagine non si può ritagliare qui (file esterno)"); }
      $("fmApply").disabled = true; toast("Salvo il ritaglio…");
      try {
        const base = (path.split("/").pop() || "foto").replace(/\.[a-z0-9]+$/i, "");
        const newPath = await uploadFile(new File([blob], `${base}-${lbl(C.ratio).replace(":", "x")}.jpg`, { type: "image/jpeg" }), acc.client_id);
        S.sel[i] = newPath; cropping = null; $("fmCrop").innerHTML = "";
        drawMedia(); toast("Ritaglio pronto");
        const { data } = await sb.from("media_assets").select("*").order("created_at", { ascending: false }); S.assets = data ?? S.assets;
      } catch (e) { toast("Errore: " + e.message); $("fmApply").disabled = false; }
    };
  }

  // ---- aggancio all'editor ----
  const origDraw = drawMedia;
  drawMedia = function () { origDraw(); draw(); };
  const origOpen = openEditor;
  openEditor = function (p, whenLocal) {
    cropping = null; fmt = p?.media_kind === "storia" ? "storia" : "post";
    origOpen(p, whenLocal);
    setFmt(fmt);
  };
  // il formato "storia" viene scritto nel post solo mentre si salva dall'editor
  const origFrom = sb.from.bind(sb);
  sb.from = function (t) {
    const q = origFrom(t);
    if (t === "posts" && S.__fmt) {
      const extra = S.__fmt, oi = q.insert.bind(q), ou = q.update.bind(q);
      q.insert = (row, ...a) => oi(Array.isArray(row) ? row.map(r => ({ ...r, ...extra })) : { ...row, ...extra }, ...a);
      q.update = (row, ...a) => ou({ ...row, ...extra }, ...a);
    }
    return q;
  };
  const origSave = save;
  save = async function (asCopy = false) {
    if (fmt === "storia") {
      if (!S.sel.length) return toast("La storia ha bisogno di una foto o di un video");
      if (!$("pFb").checked && !$("pIg").checked) return toast("Le storie escono su Facebook o Instagram: spunta almeno uno dei due");
      S.__fmt = { media_kind: "storia", images: [S.sel[0]] };
    }
    try { return await origSave(asCopy); } finally { S.__fmt = null; }
  };
})();
