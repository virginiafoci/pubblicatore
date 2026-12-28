// CANALE X, A RICHIESTA (28/12/2026)
// X fa pagare ogni pubblicazione: per questo non è un canale di serie. Il cliente che lo vuole apre il proprio
// account sviluppatore su X, compra i propri crediti e crea la propria app; qui si inseriscono le quattro chiavi.
// - Scheda cliente: riquadro "X" per collegare o scollegare (solo chi gestisce l'account).
// - Editor del post: riquadro "X" con la casella e il testo dedicato, visibile solo se il cliente ha X collegato.
// Le chiavi vanno direttamente al server (funzione x-pubblica) e da lì non tornano più: l'app non le salva e non le rilegge.
// Su X esce solo un post già uscito sugli altri canali, quindi già approvato. Il testo è un dato: si mostra con esc().
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #xCli { margin-top:12px; padding-top:10px; border-top:1px solid var(--line); } #xCli h4 { margin:0 0 6px; font-size:14px; }
    #xCli .xf { display:grid; gap:6px; margin-top:8px; } #xCli input { width:100%; }
    #xBox { border:1px solid var(--line); border-radius:14px; padding:12px; margin-top:14px; } #xBox h4 { margin:0 0 8px; font-size:14px; }
    #xBox textarea { width:100%; min-height:74px; } #xBox .xn { font-size:12px; color:var(--muted); } #xBox .xn.troppo { color:#b42318; font-weight:700; }
  `;
  document.head.appendChild(st);
  const capo = () => ["admin", "titolare"].includes(S.me?.role);
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const chiama = async (corpo) => {
    const { data, error } = await sb.functions.invoke("x-pubblica", { body: corpo });
    if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch (_) {} return { error: m }; }
    return data ?? {};
  };

  // ---------- scheda cliente: collega / scollega ----------
  function scheda() {
    const card = document.querySelector(".sc-card"); if (!card || !capo()) return;
    const c = S.clients.find(x => x.id === S.client); if (!c) return;
    const gia = card.querySelector("#xCli");
    if (gia && gia.dataset.c === c.id && gia.dataset.u === (c.x_username ?? "")) return;
    gia?.remove();
    const box = document.createElement("div"); box.id = "xCli"; box.dataset.c = c.id; box.dataset.u = c.x_username ?? "";
    if (c.x_username) {
      box.innerHTML = `<h4>X</h4><p class="note" style="margin:0 0 8px">Collegato come <b>@${esc(c.x_username)}</b>. Nei post compare il riquadro X.</p><button type="button" class="sm" id="xVia">Scollega X</button>`;
      box.querySelector("#xVia").onclick = async () => {
        if (!confirm("Scollego X da questo cliente? Le chiavi vengono cancellate da Aura.")) return;
        const r = await chiama({ azione: "scollega", client_id: c.id }); if (r.error) return toast(r.error);
        c.x_username = null; toast("X scollegato"); scheda();
      };
    } else {
      box.innerHTML = `<h4>X, a richiesta</h4>
        <p class="note" style="margin:0">X fa pagare ogni post pubblicato. Il cliente apre il suo account sviluppatore, compra i suoi crediti e crea la sua app: qui inserisci le quattro chiavi.</p>
        <button type="button" class="sm" id="xApri" style="margin-top:8px">Collega X</button>
        <div class="xf" id="xForm" hidden>
          <input id="xK1" type="password" autocomplete="off" placeholder="API Key">
          <input id="xK2" type="password" autocomplete="off" placeholder="API Key Secret">
          <input id="xK3" type="password" autocomplete="off" placeholder="Access Token">
          <input id="xK4" type="password" autocomplete="off" placeholder="Access Token Secret">
          <p class="note" style="margin:0">L'app su X deve avere il permesso "Read and write". Le chiavi restano sul server e non si possono più rileggere.</p>
          <button type="button" id="xSalva">Verifica e collega</button>
        </div>`;
      box.querySelector("#xApri").onclick = () => { box.querySelector("#xForm").hidden = false; box.querySelector("#xApri").hidden = true; };
      box.querySelector("#xSalva").onclick = async (e) => {
        const v = (id) => box.querySelector(id).value.trim();
        const k = { api_key: v("#xK1"), api_secret: v("#xK2"), access_token: v("#xK3"), access_secret: v("#xK4") };
        if (Object.values(k).some(x => !x)) return toast("Servono tutte e quattro le chiavi");
        e.target.disabled = true;
        const r = await chiama({ azione: "collega", client_id: c.id, ...k });
        e.target.disabled = false;
        if (r.error) return toast(r.error);
        box.querySelectorAll("input").forEach(i => i.value = "");
        c.x_username = r.username; toast("X collegato"); scheda();
      };
    }
    card.appendChild(box);
  }
  let attesa = null;
  const prova = () => { clearTimeout(attesa); attesa = setTimeout(scheda, 180); };
  const aside = document.querySelector("aside"); if (aside) { new MutationObserver(prova).observe(aside, { childList: true, subtree: true }); prova(); }

  // ---------- editor del post: casella e testo per X ----------
  function riquadro() {
    const dlg = $("dlg"); if (!dlg) return;
    dlg.querySelector("#xBox")?.remove();
    const p = S.editing; if (!dlg.open || !p?.id || !staff()) return;
    const c = S.clients.find(x => x.id === p.client_id); if (!c?.x_username) return;
    if (p.media_kind && p.media_kind !== "immagini") return;
    const box = document.createElement("div"); box.id = "xBox";
    const uscito = p.x_post_id ? `<p class="note" style="margin:8px 0 0">Uscito su X: <a href="https://x.com/${esc(c.x_username)}/status/${esc(p.x_post_id)}" target="_blank" rel="noopener">apri il post</a></p>` : "";
    const err = p.x_error && p.x_error !== "in corso" ? `<p class="note" style="margin:8px 0 0;color:#b42318">X: ${esc(p.x_error)}</p>` : "";
    box.innerHTML = `<h4>X (@${esc(c.x_username)})</h4>
      <label style="display:flex;gap:8px;align-items:center;margin:0 0 8px"><input type="checkbox" id="xSi" ${p.to_x ? "checked" : ""} ${p.x_post_id ? "disabled" : ""}> Pubblica anche su X</label>
      <textarea id="xTesto" maxlength="1000" placeholder="Testo per X (se lo lasci vuoto uso il testo del post, tagliato a 280 caratteri)" ${p.x_post_id ? "disabled" : ""}>${esc(p.caption_x ?? "")}</textarea>
      <div class="xn" id="xConta"></div>
      <p class="note" style="margin:6px 0 0">Esce su X qualche minuto dopo gli altri canali, con al massimo 4 immagini. Un post con un link costa di più al cliente.</p>${uscito}${err}`;
    const piede = $("btnSave")?.closest("p"); (piede?.parentNode ?? dlg.querySelector(".in")).insertBefore(box, piede ?? null);
    const ta = box.querySelector("#xTesto"), conta = box.querySelector("#xConta");
    const aggiorna = () => { const n = Array.from(ta.value).length; conta.textContent = n ? `${n} di 280 caratteri` : ""; conta.classList.toggle("troppo", n > 280); };
    aggiorna(); ta.oninput = aggiorna;
    const salva = async () => {
      const campi = { to_x: box.querySelector("#xSi").checked, caption_x: ta.value.trim() || null };
      // se il post aveva dato errore su X e lo si ritocca, il prossimo giro riprova
      if (p.x_error && !p.x_post_id) campi.x_error = null;
      const { error } = await sb.from("posts").update(campi).eq("id", p.id);
      if (error) return toast(error.message);
      Object.assign(p, campi); const q = S.posts?.find(x => x.id === p.id); if (q) Object.assign(q, campi); toast("X salvato");
    };
    box.querySelector("#xSi").onchange = salva; ta.onchange = salva;
  }
  const dlg = $("dlg");
  if (dlg) new MutationObserver(() => { if (dlg.open) setTimeout(riquadro, 90); else dlg.querySelector("#xBox")?.remove(); }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
})();
