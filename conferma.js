// Pubblicatore - CONFERMA DEL CLIENTE PRIMA DI PUBBLICARE (30/11/2026)
// Ogni volta che un post viene programmato (editor, "Riprova" in Elenco, "Programma" su più post)
// compare una finestra grande: "Questo post è per NOME CLIENTE?". Si va avanti solo cliccando Sì.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    #cfDlg{width:min(560px,94vw);border:none;border-radius:22px;padding:28px 26px 22px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.3);background:var(--card,#fff);color:var(--ink)}
    #cfDlg::backdrop{background:rgba(20,18,30,.55)}
    #cfDlg .q{font-size:18px;color:var(--muted);margin:0 0 6px}
    #cfDlg .name{font-size:clamp(26px,5vw,38px);font-weight:800;line-height:1.15;margin:4px 0 10px;word-break:break-word}
    #cfDlg .pages{font-size:14px;color:var(--muted);margin:0 0 18px;line-height:1.5}
    #cfDlg .btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
    #cfDlg .btns button{font-size:16px;padding:12px 22px;border-radius:14px}
    #cfDlg .yes{background:#16a34a;color:#fff;border-color:#16a34a;font-weight:700}
    #cfDlg .no{background:transparent}`;
  document.head.appendChild(css);
  const dlg = document.createElement("dialog"); dlg.id = "cfDlg"; document.body.appendChild(dlg);

  function ask(clientIds, nPost, accountIds) {
    const ids = [...new Set(clientIds)].filter(Boolean);
    const clis = ids.map(clientOf).filter(Boolean);
    const nomi = clis.map(c => c.name);
    const pages = S.accounts.filter(a => accountIds?.length ? accountIds.includes(a.id) : ids.includes(a.client_id))
      .map(a => [a.page_name && "Facebook: " + a.page_name, a.ig_username && "Instagram: @" + a.ig_username].filter(Boolean).join(" · ")).filter(Boolean);
    const one = nomi.length === 1;
    dlg.innerHTML = `<p class="q">${nPost > 1 ? `Questi ${nPost} post sono per` : "Questo post è per"}</p>
      <div class="name">${one ? esc(nomi[0]) : nomi.map(esc).join("<br>")}?</div>
      <p class="pages">${pages.map(esc).join("<br>") || "&nbsp;"}</p>
      <div class="btns"><button type="button" class="no" id="cfNo">No, torna indietro</button>
        <button type="button" class="yes" id="cfYes">Sì, ${one ? "è per " + esc(nomi[0]) : "sono per questi clienti"}</button></div>`;
    return new Promise((res) => {
      const done = (v) => { dlg.close(); res(v); };
      $("cfYes").onclick = () => done(true);
      $("cfNo").onclick = () => done(false);
      dlg.oncancel = (e) => { e.preventDefault(); done(false); };
      dlg.showModal(); $("cfNo").focus();   // il "Sì" va cliccato di proposito
    });
  }
  window.pxConfermaCliente = ask;

  // 1) editor: salvataggio con stato "Programmato"
  const origSave = save;
  save = async function (asCopy = false) {
    if (!asCopy && $("pStatus").value === "programmato") {
      const acc = accOf($("pAccount").value);
      if (acc && !(await ask([acc.client_id], 1, [acc.id]))) return toast("Non ho programmato nulla");
    }
    return origSave(asCopy);
  };

  // 2) Elenco: "Riprova"/"Programma" del singolo post e "Programma" sui post selezionati
  let pass = false;
  document.addEventListener("click", async (e) => {
    if (pass) return;
    const b = e.target.closest?.('#view [data-bulk="programmato"], #view [data-a]');
    if (!b || b.dataset.a === "edit") return;
    const ids = b.dataset.bulk ? [...S.checked] : [b.dataset.id];
    const posts = ids.map(id => S.posts.find(p => p.id === id)).filter(Boolean);
    if (!posts.length) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!(await ask(posts.map(p => p.client_id), posts.length, posts.map(p => p.account_id).filter(Boolean)))) return toast("Non ho programmato nulla");
    pass = true; try { b.click(); } finally { pass = false; }
  }, true);
})();
