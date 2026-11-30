// Aura - YOUTUBE NELL'EDITOR (30/11/2026)
// Se il cliente ha il canale YouTube collegato, nell'editor compare "YouTube": titolo e descrizione.
// Pubblica solo video (un video verticale sotto i 60 secondi diventa uno Short).
(function () {
  const wrapAfter = document.getElementById("pGoWrap") ?? document.getElementById("pFb")?.closest("label");
  if (!wrapAfter) return;
  wrapAfter.insertAdjacentHTML("afterend", `<label style="margin:0;display:none" id="pYtWrap"><input type="checkbox" id="pYt"> YouTube</label>`);
  const boxAfter = document.getElementById("pGoBox") ?? document.getElementById("pCapIg")?.parentElement;
  boxAfter.insertAdjacentHTML("afterend",
    `<div id="pYtBox" style="display:none"><label>Titolo YouTube <span class="note">(se vuoto uso la prima riga del testo)</span></label>
      <input id="pYtTit" type="text" maxlength="100">
      <label>Descrizione YouTube <span class="note">(se vuota uso il testo di Facebook)</span></label><textarea id="pCapYt"></textarea>
      <div class="count" id="cYt"></div></div>`);

  const cache = {};
  async function hasYt(accId) {
    if (!accId) return false;
    if (!(accId in cache)) {
      const r = await fn("azioni", { azione: "canali", account_id: accId }).catch(() => ({ canali: [] }));
      cache[accId] = (r.canali ?? []).some(c => c.canale === "youtube");
    }
    return cache[accId];
  }
  async function sync() {
    const ok = await hasYt($("pAccount").value);
    $("pYtWrap").style.display = ok ? "" : "none";
    if (!ok) $("pYt").checked = false;
    $("pYtBox").style.display = $("pYt").checked ? "" : "none";
    $("cYt").textContent = `${$("pCapYt").value.length} / 5000 caratteri`;
  }
  ["change", "input"].forEach(ev => { $("pYt").addEventListener(ev, sync); $("pCapYt").addEventListener(ev, sync); });
  $("pAccount").addEventListener("change", sync);

  const origOpen = openEditor;
  openEditor = function (p, ...rest) {
    const r = origOpen(p, ...rest);
    $("pYt").checked = !!p?.to_youtube; $("pYtTit").value = p?.youtube_titolo ?? ""; $("pCapYt").value = p?.caption_youtube ?? "";
    sync();
    return r;
  };

  const origVal = validate;
  validate = function (row) {
    if (!$("pYt").checked) return origVal(row);
    if (!row.images.some(isVideo)) return "YouTube pubblica solo video: aggiungi un video";
    if ($("pCapYt").value.length > 5000) return "Descrizione YouTube oltre 5000 caratteri";
    const r = origVal(row);
    return r === "Scegli almeno un social" ? null : r;
  };

  // aggiunge i campi YouTube al salvataggio del post (solo mentre l'editor è aperto)
  const origFrom = sb.from.bind(sb);
  sb.from = function (t) {
    const q = origFrom(t);
    if (t === "posts" && $("dlg")?.open) {
      const yt = $("pYt").checked;
      const extra = { to_youtube: yt, youtube_titolo: yt ? ($("pYtTit").value.trim() || null) : null, caption_youtube: yt ? ($("pCapYt").value.trim() || null) : null };
      const oi = q.insert.bind(q), ou = q.update.bind(q);
      q.insert = (row, ...a) => oi(Array.isArray(row) ? row.map(r => ({ ...r, ...extra })) : { ...row, ...extra }, ...a);
      q.update = (row, ...a) => ou(row && "caption_facebook" in row ? { ...row, ...extra } : row, ...a);
    }
    return q;
  };
})();
