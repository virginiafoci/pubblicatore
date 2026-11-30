// Aura - RITOCCO FOTO (30/11/2026)
// Nell'editor, sotto ogni foto: "🎨 Ritocca" apre luminosità, contrasto, saturazione, calore,
// nitidezza, rotazione e specchio. Il risultato si salva come nuova foto in libreria; l'originale resta.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .rt-box { margin-top:10px; padding:12px; border:1px solid var(--line); border-radius:14px; background:var(--card); }
    .rt-grid { display:grid; grid-template-columns: minmax(0,1fr) 230px; gap:14px; }
    @media (max-width:640px) { .rt-grid { grid-template-columns:1fr; } }
    .rt-prev { background:#0001; border-radius:10px; display:flex; align-items:center; justify-content:center; min-height:200px; overflow:hidden; }
    .rt-prev canvas { max-width:100%; max-height:360px; display:block; }
    .rt-ctl label { display:block; font-size:12px; margin:0 0 6px; } .rt-ctl input[type=range] { width:100%; }
    .rt-ctl .row { display:flex; gap:6px; flex-wrap:wrap; margin:6px 0; }`;
  document.head.appendChild(css);

  const SL = [
    ["luce", "Luminosità", -50, 50], ["contr", "Contrasto", -50, 50], ["sat", "Saturazione", -100, 100],
    ["caldo", "Calore", -50, 50], ["nitid", "Nitidezza", 0, 100],
  ];
  let open = null; // { i, img, v:{...}, rot, flip }

  function load(path) {
    return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => rej(new Error("Non riesco a caricare la foto")); im.src = pub(path); });
  }

  function render(cv, maxSide) {
    const { img, v, rot, flip } = open;
    const sw = img.naturalWidth, sh = img.naturalHeight;
    const k = Math.min(1, maxSide / Math.max(sw, sh));
    const w = Math.round(sw * k), h = Math.round(sh * k);
    const turn = rot % 180 !== 0;
    cv.width = turn ? h : w; cv.height = turn ? w : h;
    const g = cv.getContext("2d");
    g.save();
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate(rot * Math.PI / 180);
    if (flip) g.scale(-1, 1);
    g.filter = `brightness(${100 + v.luce}%) contrast(${100 + v.contr}%) saturate(${100 + v.sat}%)`;
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
    // calore: velo arancio/azzurro molto leggero
    if (v.caldo) {
      g.save(); g.globalCompositeOperation = "soft-light";
      g.fillStyle = v.caldo > 0 ? `rgba(255,150,40,${v.caldo / 120})` : `rgba(60,140,255,${-v.caldo / 120})`;
      g.fillRect(0, 0, cv.width, cv.height); g.restore();
    }
    if (v.nitid) sharpen(g, cv.width, cv.height, v.nitid / 100);
  }

  function sharpen(g, w, h, amt) {
    const src = g.getImageData(0, 0, w, h), s = src.data, out = g.createImageData(w, h), o = out.data;
    const a = amt * 0.8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { o[i] = s[i]; o[i + 1] = s[i + 1]; o[i + 2] = s[i + 2]; o[i + 3] = s[i + 3]; continue; }
      for (let c = 0; c < 3; c++) {
        const n = s[i - 4 + c] + s[i + 4 + c] + s[i - w * 4 + c] + s[i + w * 4 + c];
        o[i + c] = Math.max(0, Math.min(255, s[i + c] * (1 + 4 * a) - n * a));
      }
      o[i + 3] = s[i + 3];
    }
    g.putImageData(out, 0, 0);
  }

  async function start(i) {
    const path = S.sel[i];
    let box = document.getElementById("rtBox");
    if (!box) { box = document.createElement("div"); box.id = "rtBox"; (document.getElementById("fmCrop") ?? document.getElementById("pMedia")).after(box); }
    box.className = "rt-box"; box.innerHTML = `<p class="note" style="margin:0">Carico la foto…</p>`;
    let img;
    try { img = await load(path); } catch (e) { box.innerHTML = `<p class="note" style="margin:0">${esc(e.message)}</p>`; return; }
    open = { i, path, img, v: { luce: 0, contr: 0, sat: 0, caldo: 0, nitid: 0 }, rot: 0, flip: false };
    box.innerHTML = `<div class="rt-grid"><div class="rt-prev"><canvas id="rtCv"></canvas></div>
      <div class="rt-ctl">${SL.map(([k, t, mn, mx]) => `<label>${t} <span id="rtV_${k}">0</span><input type="range" min="${mn}" max="${mx}" value="0" data-k="${k}"></label>`).join("")}
        <div class="row"><button type="button" class="sm" id="rtRot">↻ Ruota</button><button type="button" class="sm" id="rtFlip">⇋ Specchia</button><button type="button" class="sm" id="rtReset">Azzera</button></div>
        <div class="row"><button type="button" class="sm primary" id="rtApply">Usa questa foto</button><button type="button" class="sm" id="rtClose">Annulla</button></div>
        <p class="note" style="margin:4px 0 0">L'originale resta in libreria.</p></div></div>`;
    const cv = document.getElementById("rtCv");
    let raf = 0; const redraw = () => { clearTimeout(raf); raf = setTimeout(() => { try { render(cv, 700); } catch (e) { box.innerHTML = `<p class="note">Questa foto non si può ritoccare qui.</p>`; } }, 30); };
    redraw();
    box.querySelectorAll("input[type=range]").forEach(r => r.oninput = () => { open.v[r.dataset.k] = +r.value; document.getElementById("rtV_" + r.dataset.k).textContent = r.value; redraw(); });
    document.getElementById("rtRot").onclick = () => { open.rot = (open.rot + 90) % 360; redraw(); };
    document.getElementById("rtFlip").onclick = () => { open.flip = !open.flip; redraw(); };
    document.getElementById("rtReset").onclick = () => { Object.keys(open.v).forEach(k => open.v[k] = 0); open.rot = 0; open.flip = false; box.querySelectorAll("input[type=range]").forEach(r => { r.value = 0; document.getElementById("rtV_" + r.dataset.k).textContent = "0"; }); redraw(); };
    document.getElementById("rtClose").onclick = close;
    document.getElementById("rtApply").onclick = async (e) => {
      const acc = accOf($("pAccount").value); if (!acc) return toast("Scegli prima l'account");
      e.currentTarget.disabled = true; toast("Salvo la foto ritoccata…");
      try {
        const big = document.createElement("canvas"); render(big, 2160);
        const blob = await new Promise((res, rej) => big.toBlob(b => b ? res(b) : rej(new Error("Questa foto non si può salvare (file esterno)")), "image/jpeg", 0.92));
        const base = (open.path.split("/").pop() || "foto").replace(/\.[a-z0-9]+$/i, "");
        const newPath = await uploadFile(new File([blob], `${base}-ritocco.jpg`, { type: "image/jpeg" }), acc.client_id);
        if (S.sel[open.i] === open.path) S.sel[open.i] = newPath;
        close(); drawMedia(); toast("Foto ritoccata pronta");
        const { data } = await sb.from("media_assets").select("*").order("created_at", { ascending: false }); S.assets = data ?? S.assets;
      } catch (err) { toast(err.message); const b = document.getElementById("rtApply"); if (b) b.disabled = false; }
    };
  }
  function close() { open = null; const b = document.getElementById("rtBox"); if (b) b.remove(); }

  // aggiunge il pulsante sotto ogni foto nell'anteprima formato
  function addButtons() {
    const items = document.querySelectorAll("#fmItems .fm-item");
    items.forEach(el => {
      const i = +el.dataset.i, path = S.sel[i];
      if (!path || isVideo(path) || /^https?:/.test(path) || el.querySelector("[data-rt]")) return;
      const act = el.querySelector(".act"); if (!act) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "sm"; b.dataset.rt = i; b.textContent = "🎨 Ritocca";
      b.onclick = () => start(i); act.appendChild(b);
    });
  }
  new MutationObserver(addButtons).observe(document.body, { childList: true, subtree: true });
  const origOpen = openEditor;
  openEditor = function (...a) { close(); return origOpen(...a); };
})();
