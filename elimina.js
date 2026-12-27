// ELIMINA ANCHE DAI CANALI (27/12/2026)
// Quando elimini un post già uscito, Aura chiede se toglierlo anche dai canali su cui è stato pubblicato.
// È una cancellazione definitiva su pagine pubbliche: parte solo dopo la tua conferma, per i canali che spunti.
// Il lavoro lo fa il server (funzione elimina-post), che controlla permessi, limiti e scrive il registro.
// Questo modulo cambia solo il pulsante "Elimina" del singolo post: l'eliminazione di più post insieme resta solo in Aura.
(() => {
  const NOMI = { facebook:"Facebook", instagram:"Instagram", threads:"Threads", telegram:"Telegram", linkedin:"LinkedIn pagina", linkedin_persona:"LinkedIn profilo", google:"Google Business", youtube:"YouTube", tiktok:"TikTok" };
  const COL = { facebook:"facebook_post_id", instagram:"instagram_post_id", threads:"threads_post_id", telegram:"telegram_post_id", linkedin:"linkedin_post_id", linkedin_persona:"linkedin_persona_post_id", google:"google_post_id", youtube:"youtube_post_id", tiktok:"tiktok_post_id" };
  const usciti = (p) => Object.keys(COL).filter(k => p && p[COL[k]]);
  const chiama = async (body) => { const r = await sb.functions.invoke("elimina-post", { body }); let d = r.data;
    if (r.error && r.error.context?.json) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
    return d ?? { error: "Non riesco a raggiungere il server. Riprova." }; };

  let dlg = null;
  function finestra() {
    if (dlg) return dlg;
    dlg = document.createElement("dialog"); dlg.id = "elDlg"; dlg.style.cssText = "max-width:440px;width:calc(100% - 32px);border:0;border-radius:16px;padding:20px";
    document.body.appendChild(dlg); return dlg;
  }
  function chiedi(post, canali) {
    const d = finestra();
    d.innerHTML = `<h3 style="margin:0 0 8px">Questo post è già uscito</h3>
      <p class="note" style="margin:0 0 12px">Puoi toglierlo anche dai canali. La cancellazione sui canali è definitiva: commenti e mi piace vanno persi.</p>
      <div id="elCanali" style="display:grid;gap:8px;margin-bottom:14px">${canali.map(c => `<label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" value="${c}" ${c === "tiktok" ? "" : "checked"}> ${NOMI[c] ?? c}${c === "tiktok" ? ' <small style="color:var(--muted)">va tolto a mano dall\'app</small>' : ""}</label>`).join("")}</div>
      <div id="elEsito" class="note" style="margin:0 0 12px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        <button id="elNo">Annulla</button><button id="elAura">Solo da Aura</button><button class="primary" id="elSi">Elimina anche dai canali</button></div>`;
    d.showModal();
    d.querySelector("#elNo").onclick = () => d.close();
    d.querySelector("#elAura").onclick = async () => {
      if (!confirm("Eliminare il post solo da Aura? Sui canali resta pubblicato.")) return;
      const { error } = await sb.from("posts").delete().eq("id", post.id);
      if (error) return toast(error.message);
      d.close(); $("dlg")?.close(); toast("Post eliminato da Aura"); loadAll();
    };
    d.querySelector("#elSi").onclick = async () => {
      const scelti = [...d.querySelectorAll("#elCanali input:checked")].map(i => i.value);
      if (!scelti.length) return toast("Scegli almeno un canale");
      if (!confirm(`Togliere il post da ${scelti.map(c => NOMI[c] ?? c).join(", ")}? Non si può annullare.`)) return;
      const b = d.querySelector("#elSi"); b.disabled = true; b.textContent = "Elimino…";
      const r = await chiama({ post_id: post.id, canali: scelti, conferma: true });
      b.disabled = false; b.textContent = "Elimina anche dai canali";
      if (r.error) return toast(r.error);
      const righe = Object.entries(r.esiti ?? {}).map(([c, v]) => `${NOMI[c] ?? c}: ${v === "tolto" ? "tolto" : v === "manuale" ? "va tolto a mano" : "non riuscito"}`);
      if (r.tolto_da_aura) { d.close(); $("dlg")?.close(); toast(righe.join(" · ") || "Post eliminato"); loadAll(); }
      else { d.querySelector("#elEsito").textContent = righe.join(". ") + ". Il post resta in Aura: puoi riprovare per i canali non riusciti."; loadAll(); }
    };
  }
  // Nell'editor il pulsante "Elimina" è nascosto per i post già usciti: qui lo si mostra, solo a chi lavora nel team,
  // perché da adesso l'eliminazione di un post uscito passa dalla finestra di conferma qui sopra.
  const editor = $("dlg");
  if (editor) new MutationObserver(() => {
    if (!editor.open) return;
    setTimeout(() => { const p = S.editing; if (p?.id && usciti(p).length && ["admin", "titolare", "collaboratore"].includes(S.me?.role)) $("btnDelOne")?.classList.remove("hidden"); }, 80);
  }).observe(editor, { attributes:true, attributeFilter:["open"] });

  // il clic su "Elimina" di un post già uscito passa di qui prima del comportamento solito
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#btnDelOne"); if (!b) return;
    const post = S.editing, canali = usciti(post);
    if (!post?.id || !canali.length) return; // post non ancora uscito: resta l'eliminazione di sempre
    e.preventDefault(); e.stopImmediatePropagation();
    chiedi(post, canali);
  }, true);
})();
