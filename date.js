// Pubblicatore - DATE DEL CLIENTE NEL CALENDARIO (30/11/2026)
// Mostra nel calendario del cliente scelto le date utili del suo settore e della sua zona (tabella client_dates).
// Clic su una data: si apre un nuovo post per quel giorno e compare la nota con lo spunto.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    .px-dt{font-size:11px;line-height:1.2;border-radius:6px;padding:2px 5px;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
    .px-dt.settore{background:#e6efff;color:#1d3f8a} .px-dt.zona{background:#e7f4ea;color:#1f5b33} .px-dt.marketing{background:#fde8f1;color:#8a1d4f}
    .px-dt:hover{filter:brightness(.95)}
    body.dark .px-dt.settore{background:#1f2c4a;color:#c9d8ff} body.dark .px-dt.zona{background:#1d3426;color:#bfe5c9} body.dark .px-dt.marketing{background:#3d1f2d;color:#f5c6da}`;
  document.head.appendChild(css);

  const ICON = { settore: "🎯", zona: "📍", marketing: "📣" };
  const cache = {}, loading = {};
  async function load(clientId) {
    if (cache[clientId] || loading[clientId]) return;
    loading[clientId] = true;
    const { data } = await sb.from("client_dates").select("day, title, kind, note").eq("client_id", clientId).order("day");
    cache[clientId] = {};
    (data ?? []).forEach(d => (cache[clientId][d.day] ||= []).push(d));
    loading[clientId] = false;
    if (S.view === "calendario" && S.client === clientId) render();
  }

  const origCal = vCalendar;
  vCalendar = function () {
    origCal();
    if (S.calAll || !S.client) return;
    if (!cache[S.client]) { load(S.client); return; }
    const byDay = cache[S.client];
    document.querySelectorAll("#view [data-day]").forEach(c => {
      const list = byDay[c.dataset.day]; if (!list || c.querySelector(".px-dt")) return;
      const n = c.querySelector(".px-ric") ?? c.querySelector(".n, .hd");
      let last = n;
      list.forEach(d => {
        const el = document.createElement("div");
        el.className = "px-dt " + (ICON[d.kind] ? d.kind : "settore");
        el.textContent = (ICON[d.kind] ?? "🎯") + " " + d.title;
        el.title = d.title + (d.note ? "\n" + d.note : "") + "\nClic: crea un post per questo giorno";
        el.onclick = (e) => {
          e.stopPropagation();
          openEditor(null, `${c.dataset.day}T10:00`);
          toast(d.note ? `${d.title}: ${d.note}` : d.title);
        };
        last ? last.after(el) : c.prepend(el); last = el;
      });
    });
  };
  if (S.me && !document.getElementById("app").hidden) render();
})();
