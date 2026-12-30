// PINTEREST CON UN TOCCO (30/12/2026)
// Aura non pubblica su Pinterest da sola: prepara il Pin (immagine, testo, link) e apre Pinterest già compilato
// con l'indirizzo ufficiale del pulsante Salva. La bacheca la sceglie la persona, che poi salva.
// Quando il post esce, il database manda l'avviso "Pin pronto" (funzione pinterest_avvisi).
// Testo e link sono dati: si mostrano con esc() e il link deve essere http o https.
(() => {
  const st = document.createElement("style");
  st.textContent = `
    #pinBox { border:1px solid var(--line); border-radius:14px; padding:12px; margin-top:14px; } #pinBox h4 { margin:0 0 8px; font-size:14px; }
    #pinBox textarea { width:100%; min-height:74px; } #pinBox input[type=url] { width:100%; margin-top:6px; }
    #pinBox .pinfoto { display:flex; gap:6px; flex-wrap:wrap; margin:8px 0; } #pinBox .pinfoto button { padding:0; border:2px solid transparent; border-radius:10px; background:none; line-height:0; }
    #pinBox .pinfoto button.on { border-color:#1d4e89; } #pinBox .pinfoto img { width:54px; height:54px; object-fit:cover; border-radius:8px; }
    #pinBox .pinazioni { display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; align-items:center; }
    #pinBox a.pinsalva { display:inline-block; padding:10px 16px; border-radius:12px; background:#17203a; color:#fff; text-decoration:none; font-weight:600; }
  `;
  document.head.appendChild(st);
  const staff = () => ["admin", "titolare", "collaboratore"].includes(S.me?.role);
  const primoLink = (t) => (String(t ?? "").match(/https?:\/\/[^\s<>"')]+/) || [""])[0].replace(/[.,;:!?]+$/, "");
  const linkOk = (u) => { try { const x = new URL(u); return ["http:", "https:"].includes(x.protocol) ? x.href : ""; } catch (_) { return ""; } };

  function riquadro() {
    const dlg = $("dlg"); if (!dlg) return;
    dlg.querySelector("#pinBox")?.remove();
    const p = S.editing; if (!dlg.open || !p?.id || !staff()) return;
    const foto = Array.isArray(p.images) ? p.images : [];
    if ((p.media_kind && p.media_kind !== "immagini") || !foto.length) return;
    const testoPost = p.caption_instagram || p.caption_facebook || "";
    const box = document.createElement("div"); box.id = "pinBox";
    let scelta = 0;
    box.innerHTML = `<h4>Pinterest</h4>
      <label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" id="pinSi" ${p.to_pinterest ? "checked" : ""}> Prepara un Pin</label>
      <div id="pinCorpo" ${p.to_pinterest ? "" : "hidden"}>
        <div class="pinfoto">${foto.map((f, i) => `<button type="button" data-i="${i}" class="${i ? "" : "on"}" aria-label="Immagine ${i + 1}"><img src="${esc(pub(f))}" alt=""></button>`).join("")}</div>
        <textarea id="pinTesto" maxlength="500" placeholder="Testo del Pin (se lo lasci vuoto uso l'inizio del testo del post)">${esc(p.pinterest_testo ?? "")}</textarea>
        <input type="url" id="pinLink" maxlength="500" placeholder="Link del Pin, per esempio la pagina del sito" value="${esc(p.pinterest_link ?? "")}">
        <div class="pinazioni"><a class="pinsalva" id="pinApri" target="_blank" rel="noopener">Salva su Pinterest</a><button type="button" class="sm" id="pinFatto"></button></div>
        <p class="note" style="margin:8px 0 0">Quando il post esce ricevi un avviso. Il pulsante apre Pinterest con il Pin pronto: scegli la bacheca e salva. Controlla di essere nel profilo Pinterest del cliente giusto.</p>
      </div>`;
    const piede = $("btnSave")?.closest("p"); (piede?.parentNode ?? dlg.querySelector(".in")).insertBefore(box, piede ?? null);
    const q = (s) => box.querySelector(s), ta = q("#pinTesto"), li = q("#pinLink");
    const aggiorna = () => {
      const testo = (ta.value.trim() || testoPost).slice(0, 500);
      const link = linkOk(li.value.trim()) || linkOk(primoLink(testoPost)) || pub(foto[scelta]);
      q("#pinApri").href = "https://www.pinterest.com/pin/create/button/?" + new URLSearchParams({ url: link, media: pub(foto[scelta]), description: testo }).toString().replace(/\+/g, "%20");
      q("#pinFatto").textContent = p.pinterest_fatto_at ? "Pin salvato, annulla" : "Segna come salvato";
    };
    const salva = async (campi, detto) => {
      const { error } = await sb.from("posts").update(campi).eq("id", p.id);
      if (error) { toast(error.message); return false; }
      Object.assign(p, campi); const r = S.posts?.find(x => x.id === p.id); if (r) Object.assign(r, campi);
      toast(detto); aggiorna(); return true;
    };
    aggiorna();
    q("#pinSi").onchange = async (e) => { const si = e.target.checked; if (await salva({ to_pinterest: si }, "Pinterest salvato")) q("#pinCorpo").hidden = !si; else e.target.checked = !si; };
    ta.oninput = aggiorna; li.oninput = aggiorna;
    ta.onchange = () => salva({ pinterest_testo: ta.value.trim() || null }, "Pinterest salvato");
    li.onchange = () => {
      const v = li.value.trim(); if (v && !linkOk(v)) return toast("Il link deve cominciare con https://");
      salva({ pinterest_link: v || null }, "Pinterest salvato");
    };
    box.querySelectorAll(".pinfoto button").forEach(b => b.onclick = () => {
      scelta = Number(b.dataset.i); box.querySelectorAll(".pinfoto button").forEach(x => x.classList.toggle("on", x === b)); aggiorna();
    });
    q("#pinFatto").onclick = () => salva({ pinterest_fatto_at: p.pinterest_fatto_at ? null : new Date().toISOString() }, p.pinterest_fatto_at ? "Pin da salvare" : "Pin segnato come salvato");
  }
  const dlg = $("dlg");
  if (dlg) new MutationObserver(() => { if (dlg.open) setTimeout(riquadro, 110); else dlg.querySelector("#pinBox")?.remove(); }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
})();
