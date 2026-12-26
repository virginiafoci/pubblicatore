// Aura - AVVISO AL CLIENTE SU WHATSAPP CON UN TOCCO (02/12/2026)
// + SOLLECITO: barra arancione se l'approvazione scade entro 24 ore, rossa se e' scaduta; apre l'app WhatsApp.
// + Scadenza per cliente (giorni prima dell'uscita e ora) impostabile in Approvazioni.
// Quando ci sono post "da approvare" nuovi dall'ultimo avviso, in alto compare il pulsante
// "Avvisa [referente] su WhatsApp": apre WhatsApp con numero e messaggio pronti, invii tu.
// Referente, numero e link di approvazione si impostano in Approvazioni (tabella client_whatsapp, solo admin).
(function () {
  const css = document.createElement("style");
  css.textContent = `#waBar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border-radius:14px;background:#e8f8ee;border:1px solid #b7e4c7;font-size:14px}
    #waBar .t{flex:1;min-width:220px} #waBar a{background:#25d366;color:#fff;border-color:transparent}
    #waSet{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:10px;align-items:end}
    #waSet label{font-size:12px;display:grid;gap:3px;margin:0}
    #waSol{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border-radius:14px;background:#fff0dc;border:1px solid #f0b35a;font-size:14px;color:#7a4700}
    #waSol.scaduta{background:#fde3d8;border-color:#e08a70;color:#8a2e17}
    #waSol .t{flex:1;min-width:220px} #waSol a{background:#25d366;color:#fff;border-color:transparent}`;
  document.head.appendChild(css);

  let cache = {}, loading = null;
  async function load() {
    if (loading) return loading;
    loading = sb.from("client_whatsapp").select("*").then(({ data }) => { cache = Object.fromEntries((data ?? []).map(r => [r.client_id, r])); loading = null; });
    return loading;
  }
  const waLink = (num, txt) => `whatsapp://send?phone=${encodeURIComponent(String(num).replace(/\D/g, ""))}&text=${encodeURIComponent(txt)}`;
  const TZ = "Europe/Rome";
  const quando = (d) => d.toLocaleString("it-IT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  function scadenza(iso, giorni, ora) {
    const [y, m, g] = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)).split("-").map(Number);
    const [h, mi] = String(ora || "10:00").split(":").map(Number);
    const t = Date.UTC(y, m - 1, g - giorni, h, mi || 0);
    const off = new Date(new Date(t).toLocaleString("en-US", { timeZone: TZ })) - new Date(new Date(t).toLocaleString("en-US", { timeZone: "UTC" }));
    return new Date(t - off);
  }
  const cliente = () => S.clients.find(c => c.id === S.client) ?? {};
  // post da approvare con scadenza vicina (meno di 24 ore) o gia' passata, e uscita ancora futura
  function inScadenza() {
    const c = cliente(), now = new Date();
    return S.posts.filter(p => p.client_id === S.client && p.status === "da_approvare" && new Date(p.scheduled_at) > now)
      .map(p => ({ p, sc: scadenza(p.scheduled_at, c.approva_giorni ?? 2, c.approva_ora ?? "10:00") }))
      .filter(x => x.sc - now < 24 * 3600e3).sort((a, b) => a.sc - b.sc);
  }
  const testoSollecito = (cw, lst) => {
    const x = lst[0], now = new Date();
    return `Ciao ${cw.nome || ""}! Ti ricordo che ${lst.length === 1 ? "c'è un post" : `ci sono ${lst.length} post`} da approvare: ` +
      `${lst.length === 1 ? "esce" : "il primo esce"} ${quando(new Date(x.p.scheduled_at))} e ` +
      `${x.sc > now ? `va approvato entro ${quando(x.sc)}, così ho il tempo per eventuali modifiche` : `il termine per approvarlo era ${quando(x.sc)}, se riesci dagli un'occhiata appena puoi`}.\n\n${cw.link_url}\n\nGrazie!`;
  };
  const nuovi = (cw) => S.posts.filter(p => p.client_id === S.client && p.status === "da_approvare" && (!cw?.avvisato_at || p.created_at > cw.avvisato_at));
  const testo = (cw, n) => `Ciao ${cw.nome || ""}! Ho caricato ${n === 1 ? "un nuovo post" : n + " nuovi post"} di ${S.clients.find(c => c.id === S.client)?.name ?? ""} da guardare: ${cw.link_url}\n\nPer ognuno puoi approvarlo oppure scrivermi cosa cambiare. Grazie!`;

  async function draw() {
    if (!S.client || !isAgency() || !["calendario", "elenco", "approvazioni"].includes(S.view)) return;
    await load();
    const view = $("view"); if (!view) return;
    view.querySelector("#waBar")?.remove();
    view.querySelector("#waSol")?.remove();
    const lst = inScadenza();
    if (lst.length) {
      const cwS = cache[S.client], now = new Date(), scad = lst[0].sc < now;
      const sol = document.createElement("div"); sol.id = "waSol"; if (scad) sol.className = "scaduta";
      sol.innerHTML = `<span class="t">${scad ? "⚠️ Approvazione scaduta" : "⏰ Approvazione in scadenza"}: ${lst.length === 1 ? "1 post" : lst.length + " post"} da approvare, ` +
        `${scad ? "il termine era" : "entro"} ${esc(quando(lst[0].sc))}${cwS?.sollecitato_at ? ` · ultimo sollecito ${esc(new Date(cwS.sollecitato_at).toLocaleString("it-IT", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}` : ""}.</span>` +
        (cwS?.numero && cwS?.link_url ? `<a class="sm" id="waSolGo" href="${waLink(cwS.numero, testoSollecito(cwS, lst))}">Sollecita ${esc(cwS.nome || "il cliente")} su WhatsApp</a>` : `<span class="muted">Imposta referente e numero in Approvazioni per sollecitare su WhatsApp</span>`);
      view.prepend(sol);
      $("waSolGo")?.addEventListener("click", async () => {
        const at = new Date().toISOString();
        await sb.from("client_whatsapp").update({ sollecitato_at: at }).eq("client_id", S.client);
        cache[S.client].sollecitato_at = at; setTimeout(draw, 300);
      });
    }
    const cw = cache[S.client], n = nuovi(cw);
    if (cw?.numero && cw?.link_url && n.length) {
      const bar = document.createElement("div"); bar.id = "waBar";
      const tot = S.posts.filter(p => p.client_id === S.client && p.status === "da_approvare").length;
      bar.innerHTML = `<span class="t">${n.length === 1 ? "1 post nuovo" : n.length + " post nuovi"} da approvare${cw.avvisato_at && tot > n.length ? ` dall'ultimo avviso (in tutto ${tot} in attesa)` : ""}.</span>
        <a class="sm" id="waGo" href="${waLink(cw.numero, testo(cw, n.length))}">Avvisa ${esc(cw.nome || "il cliente")} su WhatsApp</a>`;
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
      box.innerHTML = `<h3 style="margin-top:14px">Avviso su WhatsApp e scadenza approvazione</h3>
        <form id="waSet"><label>Referente<input name="nome" value="${esc(cw?.nome ?? "")}" placeholder="es. Melissa"></label>
        <label>Numero WhatsApp<input name="numero" value="${esc(cw?.numero ?? "")}" placeholder="+39 333 1234567"></label>
        <label>Il cliente risponde entro (giorni prima dell'uscita)<input name="giorni" type="number" min="0" max="14" value="${esc(cliente().approva_giorni ?? 2)}"></label>
        <label>Entro le ore<input name="ora" type="time" value="${esc(cliente().approva_ora ?? "10:00")}"></label>
        <label style="grid-column:1/-1">Link di approvazione da mandare<input name="link_url" value="${esc(cw?.link_url ?? "")}" placeholder="si compila da solo quando crei un link"></label>
        <label style="grid-column:1/-1;display:flex;align-items:center;gap:8px;font-weight:600"><input type="checkbox" name="stato_wa" style="width:auto;flex:none" ${cliente().stato_wa ? "checked" : ""}> Stato WhatsApp pronto <span class="note" style="font-weight:400;margin:0">quando esce il post del giorno, il referente riceve su WhatsApp solo la frase e il link da inoltrare a "Il mio stato"</span></label>
        <button class="sm primary" style="justify-self:start">Salva</button></form>`;
      card.appendChild(box);
      $("waSet").onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
        const row = { client_id: S.client, nome: f.nome.trim() || null, numero: f.numero.replace(/[^\d+]/g, "").replace(/^\+/, "") || null, link_url: f.link_url.trim() || null };
        const { error } = await sb.from("client_whatsapp").upsert(row); if (error) return toast(error.message);
        const giorni = Math.max(0, Math.min(14, parseInt(f.giorni, 10) || 0)), ora = /^\d\d:\d\d$/.test(f.ora) ? f.ora : "10:00";
        const stato_wa = e.target.elements.stato_wa?.checked === true;
        const r2 = await sb.from("clients").update({ approva_giorni: giorni, approva_ora: ora, stato_wa }).eq("id", S.client); if (r2.error) return toast(r2.error.message);
        Object.assign(cliente(), { approva_giorni: giorni, approva_ora: ora, stato_wa });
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

  AuraBase.dopo("avvisa", draw, 80);
})();
