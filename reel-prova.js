// Aura - REEL DI PROVA INSTAGRAM (11/12/2026)
// Nel post con un video compare la scelta "Reel di prova": Instagram lo mostra prima solo a chi non segue l'account.
// "Lo promuovo io" = si decide dall'app Instagram se farlo vedere ai follower; "Lo promuove Instagram" = se va bene lo fa da solo.
// Il valore va nella colonna posts.ig_prova; la pubblicazione (funzione publish) lo passa a Instagram come trial_params.
(function () {
  if (window.__reelProvaOn) return; window.__reelProvaOn = true;
  const rub = document.getElementById("pRubrica");
  if (!rub) return;
  const box = document.createElement("label");
  box.id = "pProvaBox";
  box.style.cssText = "display:block;margin-top:8px";
  box.innerHTML = `Reel di prova su Instagram
    <select id="pProva">
      <option value="">No, reel normale</option>
      <option value="MANUAL">Sì, lo faccio vedere io ai follower</option>
      <option value="SS_PERFORMANCE">Sì, Instagram lo fa vedere ai follower se va bene</option>
    </select>
    <small class="note" style="display:block">Il reel esce prima solo a chi non ti segue. Vale solo per i video su Instagram e non crea la storia automatica.</small>`;
  (rub.closest("label") ?? rub).after(box);

  const isVid = (u) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(String(u));
  const aggiorna = () => {
    const vid = [...(S.sel ?? [])].some(isVid);
    const ig = document.getElementById("pIg")?.checked;
    box.style.display = vid && ig ? "block" : "none";
  };
  const o = openEditor;
  openEditor = function (p, w) {
    const r = o.apply(this, arguments);
    document.getElementById("pProva").value = p?.ig_prova ?? "";
    setTimeout(aggiorna, 50);
    return r;
  };
  document.getElementById("pIg")?.addEventListener("change", aggiorna);
  const dlg = document.getElementById("dlg");
  if (dlg) new MutationObserver(aggiorna).observe(dlg, { childList: true, subtree: true });
})();
