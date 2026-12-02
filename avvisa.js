// Aura - AVVISO AL CLIENTE SU WHATSAPP CON UN TOCCO (02/12/2026)
// Quando ci sono post "da approvare" nuovi dall'ultimo avviso, in alto compare il pulsante
// "Avvisa [referente] su WhatsApp": apre WhatsApp con numero e messaggio pronti, invii tu.
// Referente, numero e link di approvazione si impostano in Approvazioni (tabella client_whatsapp, solo admin).
(function () {
  const css = document.createElement("style");
  css.textContent = `#waBar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border-radius:14px;background:#e8f8ee;border:1px solid #b7e4c7;font-size:14px}
    #waBar .t{flex:1;min-width:220px} #waBar a{background:#25d366;color:#fff;border-color:transparent}
    #waSet{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:10px;align-items:end}
    #waSet label{font-size:12px;display:grid;gap:3px;margin:0}`;
  document.head.appendChild(css);

  let cache = {}, loading = null;
  async function load() {
    if (loading) return loading;
    loading = sb.from("client_whatsapp").select("*").then(({ data }) => { cache = Object.fromEntries((data ?? []).map(r => [r.client_id, r])); loading = null; });
    return loading;
  }
  const nuovi = (cw) => S.posts.filter(p => p.client_id === S.client && p.status === "da_approvare" && (!cw?.avvisato_at || p.created_at > cw.avvisato_at));
  const testo = (cw, n) => `Ciao ${cw.nome || ""}! Ho caricato ${n === 1 ? "un nuovo post" : n + " nuovi post"} di ${S.clients.find(c => c.id === S.client)?.name ?? ""} da guardare: ${cw.link_url}\n\nPer ognuno puoi approvarlo oppure scrivermi cosa cambiare. Grazie!`;

  async function draw() {
    if (!S.client || !isAdmin() || !["calendario", "elenco", "approvazioni"].includes(S.view)) return;
    await load();
    const view = $("view"); if (!view) return;
    view.querySelector("#waBar")?.remove();
    const cw = cache[S.client], n = nuovi(cw);
    if (cw?.numero && cw?.link_url && n.length) {
      const bar = document.createElement("div"); bar.id = "waBar";
      const tot = S.posts.filter(p => p.client_id === S.client && p.status === "da_approvare").length;
      bar.innerHTML = `<span class="t">${n.length === 1 ? "1 post nuovo" : n.length + " post nuovi"} da approvare${cw.avvisato_at && tot > n.length ? ` dall'ultimo avviso (in tutto ${tot} in attesa)` : ""}.</span>
        <a class="sm" id="waGo" target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent(cw.numero.replace(/\D/g, ""))}?text=${encodeURIComponent(testo(cw, n.length))}">Avvisa ${esc(cw.nome || "il cliente")} su WhatsApp</a>`;
      view.prepend(bar);
      $("waGo").addEventListener("click", async () => {
        const at = new Date().toISOString();
        await sb.from("client_whatsapp").update({ avvisato_at: at }).eq("client_id", S.client);
        cache[S.client].avvisato_at = at; setTimeout(draw, 300);
      });
    }
    // impostazioni in Approvazioni
    if (S.view === "approvazioni" && !view.querySelector("#waSet")) {
      const card = view.querySelector(".card"); if (!card) return;
      const box = document.createElement("div");
      box.innerHTML = `<h3 style="margin-top:14px">Avviso su WhatsApp</h3>
        <form id="waSet"><label>Referente<input name="nome" value="${esc(cw?.nome ?? "")}" placeholder="es. Melissa"></label>
        <label>Numero WhatsApp<input name="numero" value="${esc(cw?.numero ?? "")}" placeholder="+39 333 1234567"></label>
        <label style="grid-column:1/-1">Link di approvazione da mandare<input name="link_url" value="${esc(cw?.link_url ?? "")}" placeholder="si compila da solo quando crei un link"></label>
        <button class="sm primary" style="justify-self:start">Salva</button></form>`;
      card.appendChild(box);
      $("waSet").onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
        const row = { client_id: S.client, nome: f.nome.trim() || null, numero: f.numero.replace(/[^\d+]/g, "").replace(/^\+/, "") || null, link_url: f.link_url.trim() || null };
        const { error } = await sb.from("client_whatsapp").upsert(row); if (error) return toast(error.message);
        cache[S.client] = { ...cache[S.client], ...row }; toast("Salvato"); draw();
      };
    }
  }

  // quando crei un nuovo link di approvazione, diventa quello da mandare su WhatsApp
  new MutationObserver(async () => {
    const u = document.getElementById("lUrl")?.value;
    if (!u || !S.client || cache[S.client]?.link_url === u) return;
    cache[S.client] = { ...(cache[S.client] ?? {}), client_id: S.client, link_url: u };
    await sb.from("client_whatsapp").upsert({ client_id: S.client, link_url: u });
    const inp = document.querySelector('#waSet [name="link_url"]'); if (inp) inp.value = u;
  }).observe(document.body, { childList: true, subtree: true });

  const orig = render;
  render = function () { orig(); setTimeout(draw, 80); };
})();
