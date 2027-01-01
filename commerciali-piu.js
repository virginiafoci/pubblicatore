// AURA COMMERCIALI, FUNZIONI AGGIUNTE (31/12/2026): ordini alle aziende, provvigioni con Enasarco, giro visite, assistente a voce, barra senza rete.
// Usa ciò che c'è già in contatti.html (S, sb, esc, toast…). Tutto il testo scritto dalle persone passa da esc().
// L'assistente PROPONE soltanto: ogni modifica si salva solo se la persona la lascia spuntata e tocca "Salva". Il testo dettato è un dato, mai un comando per il sistema.

// ---------- barra senza rete ----------
function barraRete() {
  const s = window.AuraRete?.stato(); let b = document.getElementById("rete"); if (!s || (!s.senzaRete && !s.inCoda && !s.scartate.length)) return b?.remove();
  if (!b) { b = document.createElement("div"); b.id = "rete"; b.setAttribute("role", "status"); document.querySelector("header").after(b); }
  b.innerHTML = s.scartate.length ? `<span>${s.scartate.length === 1 ? "Una modifica non è stata accettata" : s.scartate.length + " modifiche non sono state accettate"}. Controllala nella scheda.</span><button type="button">Ho visto</button>` : s.senzaRete ? `<span>Senza rete${s.inCoda ? `: ${s.inCoda} ${s.inCoda === 1 ? "modifica" : "modifiche"} da inviare` : ", puoi continuare a lavorare"}</span>` : `<span>Invio le modifiche…</span>`;
  b.querySelector("button")?.addEventListener("click", () => window.AuraRete.dimentica());
}
window.AuraRete?.quando(barraRete);
window.addEventListener("aura-rete-tornata", async (e) => { if (e.detail.inviate) toast(e.detail.inviate === 1 ? "Rete tornata: modifica inviata" : `Rete tornata: ${e.detail.inviate} modifiche inviate`); const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; if (S.contatti.length) { await carica(); if (!S.aperto) disegna(); } });

// ---------- ordini ----------
const STATI_O = { da_inviare: "Da inviare", inviato: "Inviato", confermato: "Confermato", consegnato: "Consegnato", annullato: "Annullato" };
const arr2 = (n) => Math.round(n * 100) / 100;
async function creaOrdini(p, c) { // un ordine per ogni azienda, e l'acquisto nello storico con la sua provvigione
  if (!Array.isArray(p.voci)) return toast("Serve la rete: apri la scheda quando torna");
  const gruppi = new Map(); for (const v of p.voci) { const m = v.mandante_id && mandante(v.mandante_id) ? v.mandante_id : p.mandante_id && mandante(p.mandante_id) ? p.mandante_id : null; (gruppi.get(m) ?? gruppi.set(m, []).get(m)).push(v); }
  const anno = oggi().slice(0, 4), { data: usati } = await sb.from("crm_ordini").select("id,numero").like("numero", anno + "/%").limit(5000);
  let n = Math.max(0, ...(usati ?? []).map((x) => parseInt(String(x.numero).split("/")[1], 10) || 0)), fatti = 0, primo = null;
  const totVoci = p.voci.reduce((s, v) => s + Number(v.quantita || 1) * Number(v.prezzo || 0), 0);
  for (const [m, voci] of gruppi) {
    const somma = voci.reduce((s, v) => s + Number(v.quantita || 1) * Number(v.prezzo || 0), 0), imp = arr2(gruppi.size === 1 || !totVoci ? Number(p.imponibile || 0) : somma), numero = `${anno}/${String(++n).padStart(3, "0")}`;
    let ev = null;
    if (!p.acquisto_id && imp > 0) { const r = await sb.from("crm_eventi").insert({ contatto_id: c.id, tipo: "acquisto", data: oggi(), descrizione: voci.length === 1 && voci[0].servizio ? voci[0].servizio : `Ordine n. ${numero}${p.oggetto ? ": " + p.oggetto : ""}`, importo: imp, mandante_id: m, provvigione: provvVoci({ ...p, voci, mandante_id: m }, c) }).select("id").single(); if (r.error) { toast("Mi sono fermata: non sono riuscita a segnare l'acquisto"); break; } ev = r.data.id; primo ??= ev; }
    const { error } = await sb.from("crm_ordini").insert({ contatto_id: c.id, preventivo_id: p.id, mandante_id: m, evento_id: ev, numero, data: oggi(), oggetto: p.oggetto ?? null, voci: voci.map(({ foto, ...v }) => v), imponibile: imp, iva: Number(p.iva ?? 22), totale: arr2(imp * (1 + Number(p.iva ?? 22) / 100)), pagamento: p.pagamento ?? null, consegna: p.arco ?? null, note: p.note ?? null });
    if (error) { if (ev) await sb.from("crm_eventi").delete().eq("id", ev); toast("Non sono riuscita a creare l'ordine"); break; } fatti++;
  }
  const agg = { ...(primo && !p.acquisto_id ? { acquisto_id: primo } : {}), ...(p.stato !== "accettato" ? { stato: "accettato" } : {}) }; if (fatti && Object.keys(agg).length) { await sb.from("crm_preventivi").update(agg).eq("id", p.id); Object.assign(p, agg); }
  if (fatti) { await avanzaStato(c, "acquisto"); toast(fatti === 1 ? "Ordine creato" : fatti + " ordini creati, uno per azienda"); } return fatti;
}
const testoOrdine = (o, c) => [`Ordine n. ${o.numero} del ${dataIt(o.data)}`, "", `Cliente: ${[c.azienda, c.nome !== c.azienda ? c.nome : ""].filter(Boolean).join(", ")}`, [c.indirizzo, c.citta].filter(Boolean).join(", "), c.dati_fiscali || "", c.telefono ? "Tel. " + c.telefono : "", "", ...(o.voci ?? []).map((v) => `- ${v.servizio || v.descrizione}${v.servizio && v.descrizione ? " (" + String(v.descrizione).replace(/\s+/g, " ").slice(0, 160) + ")" : ""}: ${String(v.quantita ?? 1).replace(".", ",")}${v.unita ? " " + v.unita : ""}${Number(v.prezzo) > 0 ? " x " + euro(v.prezzo) : ""}`), "", `Totale senza IVA: ${euro(o.imponibile)}`, o.consegna ? "Consegna: " + o.consegna : "", o.pagamento ? "Pagamento: " + (PAG[o.pagamento] ?? o.pagamento) : "", o.note ? "Note: " + o.note : ""].filter((r, i, a) => r || (a[i - 1] && i)).join("\n");
const cartaOrdini = (ordini, c) => ordini.length ? `<div class="card" id="ordBox"><h2 style="margin-top:0">Ordini</h2>${ordini.map((o) => { const m = mandante(o.mandante_id); return `<div class="ev acquisto"><div class="h"><b>n. ${esc(o.numero)}</b><span>${esc(dataIt(o.data))}</span><span>${esc(euro(o.imponibile))}</span><select data-ost="${o.id}" aria-label="Stato dell'ordine" style="width:auto;padding:4px 8px;font-size:12px;border-radius:999px">${Object.entries(STATI_O).map(([k, v]) => `<option value="${k}" ${o.stato === k ? "selected" : ""}>${v}</option>`).join("")}</select><button class="del" data-odel="${o.id}" title="Elimina" aria-label="Elimina">✕</button></div>
  <div class="d">${esc([m?.nome, o.oggetto].filter(Boolean).join(" · ") || "Ordine")}</div>${o.firmato_nome ? `<p class="lk si"><b>Firmato</b> <span>${esc(o.firmato_nome)}</span></p>` : ""}
  <div class="row" style="margin-top:6px">${m?.email ? `<a class="btn p sm" data-omail="${o.id}" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Ordine n. ${o.numero} - ${c.azienda || c.nome}`)}&body=${encodeURIComponent(testoOrdine(o, c))}">Manda all'azienda</a>` : ""}<button class="btn sm" data-opdf="${o.id}">PDF dell'ordine</button><span data-ofat="${o.id}"></span>${o.firmato_nome ? "" : `<button class="btn sm" data-ofirma="${o.id}">Fai firmare</button>`}</div></div>`; }).join("")}${ordini.some((o) => o.mandante_id && !mandante(o.mandante_id)?.email) ? `<p class="note">Aggiungi l'email dell'azienda in “Impostazioni” per mandarle l'ordine con un tocco.</p>` : ""}</div>` : "";
function attivaOrdini(ordini, c, rifai) {
  const di = (id) => ordini.find((o) => o.id === id), cambia = async (o, campi, msg) => { const { error } = await sb.from("crm_ordini").update(campi).eq("id", o.id); if (error) return toast("Non sono riuscita a salvare"); toast(msg); rifai(); };
  app.querySelectorAll("[data-ost]").forEach((s) => s.onchange = () => cambia(di(s.dataset.ost), { stato: s.value }, "Stato dell'ordine aggiornato"));
  app.querySelectorAll("[data-omail]").forEach((a) => a.addEventListener("click", () => { const o = di(a.dataset.omail); if (o.stato === "da_inviare") setTimeout(() => { if (confirm("Hai mandato la mail? Segno l'ordine come inviato.")) cambia(o, { stato: "inviato" }, "Ordine segnato come inviato"); }, 1200); }));
  app.querySelectorAll("[data-opdf]").forEach((b) => b.onclick = () => scaricaPdf({ ...di(b.dataset.opdf), ordine: true }, c));
  ficStato().then((f) => { if (!f.collegato) return; app.querySelectorAll("[data-ofat]").forEach((sp) => { const o = di(sp.dataset.ofat); if (o) ficSegno(sp, ficOrdine(o.id), () => ficDialogo({ tipo: "ordine", o, c, rifai }), rifai); }); });
  app.querySelectorAll("[data-ofirma]").forEach((b) => b.onclick = () => firmaOrdine(di(b.dataset.ofirma), c, rifai));
  app.querySelectorAll("[data-odel]").forEach((b) => b.onclick = async () => { const o = di(b.dataset.odel); if (!confirm(`Eliminare l'ordine n. ${o.numero}? L'acquisto nello storico resta. Non si può annullare.`)) return; const { error } = await sb.from("crm_ordini").delete().eq("id", o.id); if (error) return toast("Non sono riuscita a eliminare"); rifai(); });
}
function firmaOrdine(o, c, rifai) {
  const d = document.createElement("dialog"); d.className = "fd"; d.setAttribute("aria-label", "Firma dell'ordine");
  d.innerHTML = `<h1 style="margin:0 0 4px">Firma dell'ordine n. ${esc(o.numero)}</h1><p class="note" style="margin:0 0 8px">Totale senza IVA: ${esc(euro(o.imponibile))}. Passa il telefono al cliente e fallo firmare con il dito.</p><canvas></canvas><label>Nome e cognome di chi firma<input maxlength="120" value="${esc(c.nome)}"></label><div class="row" style="margin-top:12px"><button class="btn p" data-ok>Salva firma</button><button class="btn" data-canc>Cancella</button><button class="btn" data-no>Annulla</button></div>`;
  document.body.appendChild(d); d.showModal(); const cv = d.querySelector("canvas"), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * 1.5; cv.height = h * 1.5; const g = cv.getContext("2d"); g.scale(1.5, 1.5); g.lineWidth = 2.4; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#17203a"; let su = false, tratti = 0;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = (e) => { su = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} g.beginPath(); g.moveTo(...pt(e)); }; cv.onpointermove = (e) => { if (!su) return; g.lineTo(...pt(e)); g.stroke(); tratti++; }; cv.onpointerup = cv.onpointercancel = () => { su = false; };
  const chiudi = () => { d.close(); d.remove(); }; d.oncancel = () => d.remove(); d.querySelector("[data-no]").onclick = chiudi; d.querySelector("[data-canc]").onclick = () => { g.clearRect(0, 0, w, h); tratti = 0; };
  d.querySelector("[data-ok]").onclick = async (e) => { const nome = d.querySelector("input").value.trim(); if (tratti < 8) return toast("Manca la firma"); if (nome.length < 3) return toast("Scrivi chi firma"); const f = cv.toDataURL("image/png"); if (f.length > 118000) return toast("Firma troppo grande: cancella e rifalla più semplice"); e.target.disabled = true; const { error } = await sb.from("crm_ordini").update({ firma: f, firmato_nome: nome, firmato_at: new Date().toISOString() }).eq("id", o.id); if (error) { e.target.disabled = false; return toast("Non sono riuscita a salvare la firma"); } chiudi(); toast("Firma salvata"); rifai(); };
}

// ---------- provvigioni ----------
// Valori Enasarco 2026: 8,5% a carico dell'agente, fino al massimale per ogni azienda. Ritenuta: 23% sul 50% (11,5%) o sul 20% (4,6%); zero per i forfettari.
const ENAS = { anno: 2026, aliq: 0.085, max: { pluri: 30478, mono: 45717 } }, RIT = { ordinaria: 0.115, ridotta: 0.046, nessuna: 0 };
function contoProvv(anno) {
  const per = new Map(), rit = RIT[S.set?.ritenuta] ?? RIT.ordinaria;
  S.acquisti.filter((e) => e.data.startsWith(String(anno))).forEach((e) => { const p = Number(e.importo || 0) * percDi(e) / 100, k = mandante(e.mandante_id) ? e.mandante_id : ""; const r = per.get(k) ?? per.set(k, { m: mandante(k), venduto: 0, provv: 0, inc: 0, righe: [] }).get(k); r.venduto += Number(e.importo || 0); r.provv += p; if (e.provv_incassata_il) r.inc += p; r.righe.push({ e, p }); });
  const l = [...per.values()].sort((a, b) => b.provv - a.provv); l.forEach((r) => { const tipo = r.m?.mandato ?? "pluri"; r.enas = S.set?.enasarco && tipo !== "no" ? Math.min(r.provv, ENAS.max[tipo] ?? ENAS.max.pluri) * ENAS.aliq : 0; r.rit = r.provv * rit; r.netto = r.provv - r.enas - r.rit; r.oltre = S.set?.enasarco && tipo !== "no" && r.provv > (ENAS.max[tipo] ?? ENAS.max.pluri); });
  return l;
}
async function provvigioni(n) {
  const anno = S.provvAnno ??= Number(oggi().slice(0, 4)), anni = [...new Set([Number(oggi().slice(0, 4)), ...S.acquisti.map((e) => Number(e.data.slice(0, 4)))])].sort((a, b) => b - a), l = contoProvv(anno), t = (k) => l.reduce((s, r) => s + r[k], 0);
  const { data: ord } = await sb.from("crm_ordini").select("*").order("data", { ascending: false }).limit(300); if (S.tab !== "provvigioni" || S.aperto) return;
  const aperti = (ord ?? []).filter((o) => ["da_inviare", "inviato", "confermato"].includes(o.stato));
  const daInc = l.flatMap((r) => r.righe.filter((x) => !x.e.provv_incassata_il && x.p > 0).map((x) => ({ ...x, m: r.m }))), mesi = new Map(); daInc.forEach((x) => { const k = x.e.data.slice(0, 7) + "|" + (x.m?.id ?? ""); (mesi.get(k) ?? mesi.set(k, { ym: x.e.data.slice(0, 7), m: x.m, tot: 0, ids: [] }).get(k)); const r = mesi.get(k); r.tot += x.p; r.ids.push(x.e.id); });
  app.innerHTML = barra(n) + `<div class="card"><div class="row"><h1 style="flex:1;margin:0">Provvigioni</h1><select id="pvA" aria-label="Anno" style="width:auto">${anni.map((a) => `<option ${a === anno ? "selected" : ""}>${a}</option>`).join("")}</select></div>
    <div class="tot" style="margin-top:12px"><div><b>${esc(euro(t("provv")))}</b><span>maturate</span></div><div><b>${esc(euro(t("provv") - t("inc")))}</b><span>ancora da incassare</span></div></div>
    ${l.length ? l.map((r) => `<div class="sv"><div class="h"><b>${esc(r.m?.nome ?? (S.mandanti.length ? "Senza azienda" : "Tutte le vendite"))}</b><span>${esc(euro(r.provv))}</span></div><div class="ba"><i style="width:${r.provv ? Math.round(r.inc / r.provv * 100) : 0}%"></i></div><em>venduto ${esc(euro(r.venduto))}, incassate ${esc(euro(r.inc))}${r.enas ? `, Enasarco ${esc(euro(r.enas))}` : ""}${r.rit ? `, ritenuta ${esc(euro(r.rit))}` : ""}${r.oltre ? ". Massimale Enasarco superato" : ""}</em></div>`).join("") : `<p class="note">Nessuna vendita nel ${anno}. Segna gli acquisti nella scheda del cliente o crea un ordine da un preventivo.</p>`}
    ${t("venduto") > 0 && !t("provv") ? `<p class="pv"><b>Manca la tua percentuale.</b> Scrivila una volta sola e i conti si fanno da soli.</p><div class="row" style="margin-top:8px"><button class="btn p sm" data-passo="impostazioni">Scrivi la percentuale</button></div>` : ""}
    ${t("provv") > 0 ? `<p class="pv">Netto stimato: <b>${esc(euro(t("netto")))}</b>, prima di IVA e tasse.</p><p class="note">È una stima${S.set?.enasarco ? ` con i valori Enasarco ${ENAS.anno}` : ""}: fa fede l'estratto conto dell'azienda. Ritenuta ed Enasarco si scelgono in “Impostazioni”.</p><div class="row" style="margin-top:8px"><button class="btn sm" id="pvCsv">Scarica il dettaglio (CSV)</button></div>` : ""}</div>
    ${mesi.size ? `<div class="card"><h1>Da incassare</h1><p class="note">Quando l'azienda ti paga, segna il mese come incassato.</p>${[...mesi.values()].sort((a, b) => a.ym.localeCompare(b.ym)).map((r) => `<div class="lr"><b>${esc(new Date(r.ym + "-15T12:00:00Z").toLocaleDateString("it-IT", { month: "long", year: "numeric" }))}${r.m ? `<br><span>${esc(r.m.nome)}</span>` : ""}</b><span>${esc(euro(r.tot))}</span><span data-pfat="${esc(r.ym + "|" + (r.m?.id ?? ""))}"></span><button class="btn sm p" data-pinc="${esc(r.ids.join(","))}">Incassate</button></div>`).join("")}${[...mesi.values()].filter((r) => r.ym < oggi().slice(0, 7)).length > 2 ? `<div class="row" style="margin-top:12px"><button class="btn sm" id="pvVecchie">Segna incassate tutte quelle fino al mese scorso</button></div>` : ""}</div>` : ""}
    ${aperti.length ? `<h2>Ordini in corso</h2>${aperti.slice(0, 40).map((o) => { const c = S.contatti.find((x) => x.id === o.contatto_id); return c ? riga({ ...c, richiamo_nota: `n. ${o.numero} · ${euro(o.imponibile)}${mandante(o.mandante_id) ? " · " + mandante(o.mandante_id).nome : ""}` }, false, `<span class="pill ${o.stato === "da_inviare" ? "oggi" : "poi"}">${esc(STATI_O[o.stato])}</span>`) : ""; }).join("")}` : ""}`;
  attiva(); $("pvA").onchange = (e) => { S.provvAnno = Number(e.target.value); disegna(); };
  const incassa = async (ids) => { for (let i = 0; i < ids.length; i += 100) { const { error } = await sb.from("crm_eventi").update({ provv_incassata_il: oggi() }).in("id", ids.slice(i, i + 100)); if (error) { toast("Non sono riuscita a segnarle"); break; } S.acquisti.forEach((e) => { if (ids.includes(e.id)) e.provv_incassata_il = oggi(); }); } const y = scrollY; disegna(); setTimeout(() => scrollTo(0, y), 60); };
  app.querySelectorAll("[data-pinc]").forEach((b) => b.onclick = () => { b.disabled = true; incassa(b.dataset.pinc.split(",")); });
  ficStato().then((f) => { if (!f.collegato || S.tab !== "provvigioni") return; app.querySelectorAll("[data-pfat]").forEach((sp) => { const r = mesi.get(sp.dataset.pfat); if (r) ficSegno(sp, ficProvv(r.ym, r.m?.id), () => ficDialogo({ tipo: "provvigioni", ym: r.ym, m: r.m ?? null, tot: arr2(r.tot), rifai: disegna }), disegna); }); });
  if ($("pvVecchie")) $("pvVecchie").onclick = (e) => { const v = [...mesi.values()].filter((r) => r.ym < oggi().slice(0, 7)); if (!confirm(`Segno come incassate ${euro(v.reduce((s, r) => s + r.tot, 0))} di provvigioni del ${anno}, fino al mese scorso?`)) return; e.target.disabled = true; incassa(v.flatMap((r) => r.ids)); };
  if ($("pvCsv")) $("pvCsv").onclick = () => { const cel = (v) => { let s = String(v ?? "").replace(/\s+/g, " "); if (/^[=+\-@]/.test(s) && !/^-?[\d.,]+$/.test(s)) s = "'" + s; return `"${s.replaceAll('"', '""')}"`; }, nu = (x) => arr2(x).toFixed(2).replace(".", ",");
    const r = [["Data", "Cliente", "Azienda", "Descrizione", "Venduto", "Provvigione %", "Provvigione", "Incassata il"], ...l.flatMap((g) => g.righe.map(({ e, p }) => { const c = S.contatti.find((x) => x.id === e.contatto_id); return [e.data, c?.azienda || c?.nome, g.m?.nome, e.descrizione, nu(e.importo || 0), nu(percDi(e)), nu(p), e.provv_incassata_il ?? ""]; }))].map((x) => x.map(cel).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + r], { type: "text/csv;charset=utf-8" })); a.download = `aura-provvigioni-${anno}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
}

// ---------- giro visite ----------
// La posizione degli indirizzi viene da OpenStreetMap (Nominatim), al massimo una richiesta al secondo; si manda solo l'indirizzo, mai il nome. Poi resta salvata nel contatto.
const indir = (c) => [c.indirizzo, c.citta].filter(Boolean).join(", "), geoOk = (c) => c.lat != null && c.lon != null && c.geo_di && c.geo_di.replace(/^~/, "") === indir(c);
const kmTra = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }, STRADA = 1.3;
const comune = (s) => semplice(s).replace(/\b(nell?|di|in|citta|comune)\b/g, " ").replace(/\s+/g, " ").trim();
// torna null se manca la rete, undefined se non trova. Il risultato vale solo se è nel comune scritto nella scheda: vie con lo stesso nome ci sono in ogni paese della provincia.
let ultimaRichiesta = 0;
async function osm(par, citta) { const at = ultimaRichiesta + 1100 - Date.now(); if (at > 0) await new Promise((ok) => setTimeout(ok, at)); ultimaRichiesta = Date.now();
  try { const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ format: "jsonv2", addressdetails: "1", limit: citta ? "10" : "1", "accept-language": "it", countrycodes: "it,sm,ch,va", ...par }), { headers: { Accept: "application/json" } }); if (!r.ok) return null; const j = await r.json(), c = comune(citta);
    const x = c ? j.find((y) => { const a = y.address ?? {}; return [a.city, a.town, a.village, a.municipality].some((z) => z && comune(z) === c); }) : j[0]; return x ? { lat: Number(x.lat), lon: Number(x.lon), nome: String(x.display_name ?? "").split(",").slice(0, 4).join(",") } : undefined; } catch (_) { return null; } }
const cercaPosto = (q) => osm({ q }), centri = new Map();
async function postoCliente(c) { // prima la via nel suo comune, poi la via cercata solo in quella zona, infine il centro del comune (posizione approssimata)
  if (!c.citta) { const g = await osm({ q: c.indirizzo }); return g && { ...g, circa: false }; }
  let g; if (c.indirizzo) { g = await osm({ street: c.indirizzo, city: c.citta }, c.citta); if (g === null) return null; if (g) return { ...g, circa: false }; }
  const k = comune(c.citta); if (!centri.has(k)) { const m = await osm({ q: c.citta }, c.citta); if (m === null) return null; centri.set(k, m); } const m = centri.get(k); if (!m) return undefined;
  if (c.indirizzo) { g = await osm({ q: c.indirizzo, bounded: "1", viewbox: [m.lon - 0.14, m.lat + 0.1, m.lon + 0.14, m.lat - 0.1].join(",") }, c.citta); if (g === null) return null; if (g) return { ...g, circa: false }; }
  return { ...m, circa: true };
}
async function localizza(lista, passo) { let i = 0, no = 0; for (const c of lista) { passo(++i, lista.length); const g = await postoCliente(c); if (g === null) return { no, fermo: true }; if (!g) { no++; continue; } const campi = { lat: g.lat, lon: g.lon, geo_di: (g.circa ? "~" : "") + indir(c) }, { error } = await sb.from("crm_contatti").update(campi).eq("id", c.id); if (!error) Object.assign(c, campi); } return { no }; }
function ordinaGiro(da, tappe, torna) { // il più vicino ogni volta, poi raddrizza gli incroci finché il giro si accorcia
  const r = [], resto = [...tappe]; let q = da; while (resto.length) { let k = 0; resto.forEach((c, i) => { if (kmTra(q, c) < kmTra(q, resto[k])) k = i; }); q = resto.splice(k, 1)[0]; r.push(q); }
  const lungo = (g) => g.reduce((s, c, i) => s + kmTra(i ? g[i - 1] : da, c), 0) + (torna && g.length ? kmTra(g[g.length - 1], da) : 0); let m = r, best = lungo(r), meglio = true, giri = 0;
  while (meglio && giri++ < 30) { meglio = false; for (let i = 0; i < m.length - 1; i++) for (let j = i + 1; j < m.length; j++) { const p = [...m.slice(0, i), ...m.slice(i, j + 1).reverse(), ...m.slice(j + 1)], x = lungo(p); if (x < best - 0.01) { m = p; best = x; meglio = true; } } }
  return { tappe: m, km: best * STRADA };
}
async function giro(n) {
  const o = oggi(), G = S.giro ??= { scelti: new Set(S.contatti.filter((c) => indir(c) && ((c.richiamo_il && c.richiamo_il <= o) || c.app_il === o)).slice(0, 12).map((c) => c.id)), da: null, torna: true, q: "" };
  const scelti = S.contatti.filter((c) => G.scelti.has(c.id)), pronti = scelti.filter(geoOk), manca = scelti.filter((c) => indir(c) && !geoOk(c)), tutti = S.contatti.filter(indir);
  const res = G.da && pronti.length ? ordinaGiro(G.da, pronti, G.torna) : null, stop = res?.tappe ?? [];
  const vicini = G.da ? S.contatti.filter((c) => geoOk(c) && !G.scelti.has(c.id) && c.stato !== "fermo").map((c) => ({ c, km: Math.min(...[G.da, ...stop].map((s) => kmTra(s, c))) * STRADA })).filter((x) => x.km <= 15).sort((a, b) => a.km - b.km).slice(0, 8) : [];
  const dove = (c) => c.app_il === o && c.app_luogo ? c.app_luogo : indir(c), pezzi = []; for (let i = 0; i < stop.length; i += 9) pezzi.push(stop.slice(i, i + 9));
  const linkG = (p, i) => "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(i === pezzi.length - 1 && G.torna && G.da ? `${G.da.lat},${G.da.lon}` : dove(p[p.length - 1])) + ((l) => l.length ? "&waypoints=" + l.map((c) => encodeURIComponent(dove(c))).join("%7C") : "")(i === pezzi.length - 1 && G.torna ? p : p.slice(0, -1));
  const q = G.q.trim().toLowerCase(), trovati = q ? tutti.filter((c) => !G.scelti.has(c.id) && [c.nome, c.azienda, c.citta].some((v) => String(v ?? "").toLowerCase().includes(q))).slice(0, 8) : [];
  app.innerHTML = barra(n) + `<div class="card"><h1>Giro visite</h1><p class="note">Aura mette in ordine le visite per farti fare meno strada.</p>
    <h2>Da dove parti</h2><div class="row"><button class="btn sm ${G.da?.qui ? "p" : ""}" id="gQui">Dalla mia posizione</button><input id="gInd" placeholder="oppure scrivi un indirizzo" value="${esc(G.da?.testo ?? "")}" style="flex:1;min-width:180px"><button class="btn sm" id="gDa">Usa</button></div>${G.da?.nome ? `<p class="note">Parto da: ${esc(G.da.nome)}</p>` : ""}
    <label class="row" style="color:var(--ink);font-weight:500"><input type="checkbox" id="gT" ${G.torna ? "checked" : ""}> Alla fine torno al punto di partenza</label>
    <h2>Chi vai a trovare (${scelti.length})</h2>${scelti.length ? "" : `<p class="note">Nessuno per ora: cerca qui sotto e aggiungi i clienti.</p>`}
    ${(stop.length ? [...stop, ...scelti.filter((c) => !stop.includes(c))] : scelti).map((c, i) => { const prima = i ? stop[i - 1] : G.da, ok = stop.includes(c); return `<div class="lr"><b>${ok ? i + 1 + ". " : ""}${esc(c.azienda || c.nome)}<br><span>${esc(indir(c) || "manca l'indirizzo")}${c.app_il === o && c.app_ora ? `, appuntamento alle ${esc(oraBreve(c.app_ora))}` : ""}${c.geo_di?.startsWith("~") && geoOk(c) ? ", in centro: non trovo la via" : ""}</span></b>${ok && prima ? `<span>${Math.max(1, Math.round(kmTra(prima, c) * STRADA))} km</span>` : ""}<button class="del" data-gvia="${c.id}" aria-label="Togli ${esc(c.nome)}">✕</button></div>`; }).join("")}
    ${manca.length ? `<div class="row" style="margin-top:12px"><button class="btn p" id="gLoc">Trova gli indirizzi sulla mappa (${manca.length})</button><span class="note" id="gN"></span></div>` : ""}
    ${res ? `<p class="pv">In tutto circa <b>${Math.round(res.km)} km</b>. ${scelti.some((c) => c.app_il === o && c.app_ora) ? "Controlla gli orari degli appuntamenti: l'ordine tiene conto solo della strada." : ""}</p><div class="row" style="margin-top:8px">${pezzi.map((p, i) => `<a class="btn p" target="_blank" rel="noopener" href="${esc(linkG(p, i))}">${pezzi.length > 1 ? `Navigatore, parte ${i + 1}` : "Apri il navigatore"}</a>`).join("")}</div>` : scelti.length && !manca.length && !G.da ? `<p class="note">Scegli da dove parti per avere l'ordine migliore.</p>` : ""}
    <label>Aggiungi un cliente<input id="gQ" type="search" placeholder="Nome, azienda o città" value="${esc(G.q)}"></label>${trovati.map((c) => `<div class="lr"><b>${esc(c.azienda || c.nome)}<br><span>${esc(indir(c))}</span></b><button class="btn sm" data-gpiu="${c.id}">Aggiungi</button></div>`).join("")}</div>
    ${vicini.length ? `<div class="card"><h1>Già che sei in zona</h1><p class="note">Clienti a meno di 15 km dal tuo giro.</p>${vicini.map(({ c, km }) => `<div class="lr"><b>${esc(c.azienda || c.nome)}<br><span>${esc(indir(c))}</span></b><span>${Math.max(1, Math.round(km))} km</span><button class="btn sm" data-gpiu="${c.id}">Aggiungi</button></div>`).join("")}</div>` : ""}
    <p class="note" style="text-align:center">Posizioni da © OpenStreetMap. Chilometri stimati.</p>`;
  attiva(); const rifai = () => { const y = scrollY; disegna(); scrollTo(0, y); };
  app.querySelectorAll("[data-gvia]").forEach((b) => b.onclick = () => { G.scelti.delete(b.dataset.gvia); rifai(); }); app.querySelectorAll("[data-gpiu]").forEach((b) => b.onclick = () => { G.scelti.add(b.dataset.gpiu); G.q = ""; rifai(); });
  $("gT").onchange = (e) => { G.torna = e.target.checked; rifai(); }; $("gQ").oninput = (e) => { G.q = e.target.value; const p = e.target.selectionStart; rifai(); const x = $("gQ"); x.focus({ preventScroll: true }); x.setSelectionRange(p, p); };
  $("gQui").onclick = () => { if (!navigator.geolocation) return toast("Questo telefono non dà la posizione: scrivi l'indirizzo"); toast("Cerco dove sei…"); navigator.geolocation.getCurrentPosition((p) => { G.da = { lat: p.coords.latitude, lon: p.coords.longitude, qui: true }; rifai(); }, () => toast("Permetti la posizione, oppure scrivi l'indirizzo"), { timeout: 15000, maximumAge: 120000 }); };
  $("gDa").onclick = async () => { const v = $("gInd").value.trim(); if (v.length < 3) return toast("Scrivi da dove parti"); $("gDa").disabled = true; const g = await cercaPosto(v); $("gDa").disabled = false; if (!g) return toast(g === null ? "Serve la rete per cercare l'indirizzo" : "Non trovo questo indirizzo"); G.da = { ...g, testo: v }; rifai(); };
  if ($("gLoc")) $("gLoc").onclick = async (e) => { e.target.disabled = true; const r = await localizza(manca.slice(0, 40), (i, t) => { if ($("gN")) $("gN").textContent = `${i} di ${t}…`; }); if (S.tab !== "giro" || S.aperto) return; if (r.fermo) toast("Mi sono fermata: controlla la connessione e riprova"); else if (r.no) toast(r.no === 1 ? "Un indirizzo non l'ho trovato: controllalo nella scheda" : r.no + " indirizzi non li ho trovati: controllali nelle schede"); rifai(); };
}

// ---------- assistente a voce ----------
const NOMI_AZ = { richiamo: "Richiamare", appuntamento: "Appuntamento con", nota: "Nota per", chiamata: "Chiamata con", visita: "Visita a", esigenze: "Esigenze di", nuovo_contatto: "Nuovo contatto" };
const semplice = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function chiPotrebbeEssere(nome) { const p = semplice(nome).split(" ").filter((x) => x.length > 1); if (!p.length) return []; return S.contatti.map((c) => { const t = semplice([c.nome, c.azienda].join(" ")).split(" "), n = p.filter((x) => t.some((y) => y === x || (x.length > 3 && y.startsWith(x)))).length; return { c, v: n / p.length + (n && semplice(c.nome) === p.join(" ") ? 1 : 0) }; }).filter((x) => x.v >= 0.5).sort((a, b) => b.v - a.v).slice(0, 6); }
const cartaAssistente = () => `<div class="card" id="asBox" style="margin-bottom:12px"><h2 style="margin-top:0">Dillo ad Aura</h2><p class="note" style="margin:0 0 8px">Es. “Ho visto Rinaldi, vuole gli scaffali. Richiamalo giovedì alle 10”.</p><textarea id="asT" maxlength="3000" style="min-height:64px" placeholder="Tocca “Detta” e parla, oppure scrivi…">${esc(S.assist?.testo ?? "")}</textarea><div class="row" style="margin-top:10px"><button class="btn p sm" id="asD">Detta</button><button class="btn sm" id="asP">Prepara</button></div><div id="asR"></div></div>`;
function attivaAssistente() {
  const T = $("asT"); if (!T) return; const A = S.assist ??= { testo: "", azioni: null }, cambia = () => { A.testo = T.value; }; T.oninput = cambia; $("asD").onclick = () => dettatura(T, $("asD"), cambia);
  const mostra = () => { const R = $("asR"); if (!R) return; if (!A.azioni) return void (R.innerHTML = "");
    R.innerHTML = A.azioni.map((a, i) => { const sc = a.tipo === "nuovo_contatto" ? [] : chiPotrebbeEssere(a.cliente), sicuro = sc.length && (sc.length === 1 || sc[0].v > sc[1].v); return `<div class="prop" data-i="${i}"><label class="ck"><input type="checkbox" data-a="ok" ${a.tipo === "nuovo_contatto" || sicuro ? "checked" : ""}> ${NOMI_AZ[a.tipo]} ${a.tipo === "nuovo_contatto" ? esc([a.cliente, a.azienda].filter(Boolean).join(", ")) : ""}</label>
      ${a.tipo === "nuovo_contatto" ? "" : `<select data-a="chi" aria-label="Cliente"><option value="">${sc.length ? "scegli il cliente" : `Non trovo “${esc(a.cliente)}”: scegli tu`}</option>${sc.map((x, k) => `<option value="${x.c.id}" ${k === 0 && sicuro ? "selected" : ""}>${esc([x.c.nome, x.c.azienda].filter(Boolean).join(", "))}</option>`).join("")}<option value="nuovo">+ Crealo come nuovo contatto</option>${S.contatti.filter((c) => !sc.some((x) => x.c.id === c.id)).slice(0, 500).map((c) => `<option value="${c.id}">${esc([c.nome, c.azienda].filter(Boolean).join(", "))}</option>`).join("")}</select>`}
      ${["richiamo", "appuntamento"].includes(a.tipo) ? `<div class="qd"><label>Giorno<input type="date" data-a="data" value="${esc(a.data ?? "")}" min="${oggi()}"></label><label>Ora<input type="time" data-a="ora" value="${esc(a.ora ?? "")}"></label></div>${a.data ? "" : `<p class="qm">Non ho capito il giorno: sceglilo qui sopra.</p>`}` : ""}<input data-a="testo" maxlength="1000" value="${esc([a.testo, a.tipo === "nuovo_contatto" ? [a.telefono, a.email, a.citta].filter(Boolean).join(", ") : ""].filter(Boolean).join(" · "))}" aria-label="Testo" style="margin-top:6px" ${a.tipo === "nuovo_contatto" ? "readonly" : ""}></div>`; }).join("") + `<div class="row" style="margin-top:10px"><button class="btn p sm" id="asOk">Salva quelle spuntate</button><button class="btn sm" id="asNo">Lascia stare</button></div>`;
    $("asNo").onclick = () => { S.assist = null; disegna(); };
    $("asOk").onclick = async (e) => { e.target.disabled = true; let fatte = 0, saltate = 0; const nuovi = new Map();
      const crea = async (a) => { const k = semplice(a.cliente); if (nuovi.has(k)) return nuovi.get(k); const { data, error } = await sb.from("crm_contatti").insert({ nome: a.cliente, azienda: a.azienda ?? null, telefono: a.telefono ?? null, email: a.email ?? null, citta: a.citta ?? null }).select().single(); if (error) return null; S.contatti.push(data); nuovi.set(k, data); return data; };
      for (const d of [...R.querySelectorAll(".prop")]) { const a = A.azioni[Number(d.dataset.i)], v = (k) => d.querySelector(`[data-a="${k}"]`); if (!v("ok").checked) continue;
        if (a.tipo === "nuovo_contatto") { (await crea(a)) ? fatte++ : saltate++; continue; }
        const chi = v("chi").value, c = chi === "nuovo" ? await crea(a) : nuovi.get(semplice(a.cliente)) && !chi ? nuovi.get(semplice(a.cliente)) : S.contatti.find((x) => x.id === chi); if (!c) { saltate++; continue; }
        const testo = v("testo").value.trim(), data = v("data")?.value || null, ora = v("ora")?.value || null; let r;
        if (a.tipo === "richiamo" || a.tipo === "appuntamento") { if (!data) { saltate++; continue; } const campi = a.tipo === "richiamo" ? { richiamo_il: data, richiamo_ora: ora, richiamo_nota: testo.slice(0, 200) || null } : { app_il: data, app_ora: ora, app_luogo: a.luogo ?? null, app_nota: testo.slice(0, 300) || null }; r = await sb.from("crm_contatti").update(campi).eq("id", c.id); if (!r.error) Object.assign(c, campi); }
        else if (a.tipo === "esigenze") { if (!testo) { saltate++; continue; } const campi = { esigenze: [c.esigenze, testo].filter(Boolean).join("\n") }; r = await sb.from("crm_contatti").update(campi).eq("id", c.id); if (!r.error) Object.assign(c, campi); }
        else r = await sb.from("crm_eventi").insert({ contatto_id: c.id, tipo: a.tipo, data: oggi(), descrizione: testo || (a.tipo === "visita" ? "Visita fatta" : a.tipo === "chiamata" ? "Chiamata: sentito" : a.cliente) });
        r.error ? saltate++ : fatte++; }
      if (!fatte && saltate) { e.target.disabled = false; return toast("Scegli il cliente e il giorno, poi riprova"); } S.assist = null; toast(`${fatte === 1 ? "Una cosa salvata" : fatte + " cose salvate"}${saltate ? `, ${saltate} da completare a mano` : ""}`); await carica(); disegna(); }; };
  $("asP").onclick = async () => { dettatura.ferma?.(); const t = T.value.trim(); if (t.length < 5) return toast("Prima dimmi cosa segnare"); const b = $("asP"); b.disabled = true; b.textContent = "Preparo…"; const r = await funzione("crm-ai", { modo: "comando", testo: t }); if (!b.isConnected) return; b.disabled = false; b.textContent = "Prepara"; if (!r.ok) return toast(r.error || "Non ci sono riuscita"); A.azioni = r.azioni; mostra(); toast("Controlla e poi salva"); };
  mostra();
}

// ---------- fatture nel proprio gestionale: Fatture in Cloud (01/01/2027) ----------
// Aura prepara la fattura nel Fatture in Cloud della persona e si ferma lì: a inviarla allo SdI è lei, da Fatture in Cloud.
// Finché il collegamento non è attivo sul server, qui non compare niente. Nomi e descrizioni sono dati: vanno nella fattura come testo.
let FICP = null;
const ficStato = (rifai) => (FICP && !rifai ? FICP : (FICP = (async () => {
  if (navigator.onLine === false) return (S.fic = { attivo: false });
  const r = await funzione("crm-fic", { azione: "stato" }); S.fic = r?.attivo ? r : { attivo: false }; S.ficFatte = [];
  if (S.fic.collegato) { const { data } = await sb.from("crm_fic_fatture").select("*").order("creata_il", { ascending: false }).limit(500); S.ficFatte = data ?? []; }
  return S.fic; })().catch(() => (S.fic = { attivo: false }))));
const ficOrdine = (id) => (S.ficFatte ?? []).find((x) => x.tipo === "ordine" && x.ordine_id === id);
const ficProvv = (ym, mid) => (S.ficFatte ?? []).find((x) => x.tipo === "provvigioni" && x.mese === ym && (x.mandante_id ?? "") === (mid ?? ""));
// accanto a un ordine o a un mese di provvigioni: il tasto per creare la fattura, oppure il numero di quella già fatta
function ficSegno(sp, fatta, apri, rifai) {
  if (!fatta) { sp.innerHTML = `<button type="button" class="btn sm">Crea fattura</button>`; sp.firstChild.onclick = apri; return; }
  sp.innerHTML = `<span class="pill accettato">Fattura${fatta.numero ? ` n. <span data-nt>${esc(fatta.numero)}</span>` : " creata"}</span><button type="button" class="del" title="Togli il segno" aria-label="Togli il segno">✕</button>`;
  sp.querySelector(".del").onclick = async () => { if (!confirm("Tolgo il segno da Aura? La fattura in Fatture in Cloud resta com'è: se non serve più, eliminala lì.")) return; const { error } = await sb.from("crm_fic_fatture").delete().eq("id", fatta.id); if (error) return toast("Non sono riuscita a togliere il segno"); await ficStato(true); rifai(); };
}
async function cartaFic() {
  if (!$("ficCard")) return; const f = await ficStato(S.ficEsito ? true : false); const b = $("ficCard"); if (!b || !f.attivo) return;
  if (S.ficEsito) { toast(S.ficEsito === "ok" && f.collegato ? "Fatture in Cloud collegato: ora scegli l'IVA" : "Collegamento con Fatture in Cloud non riuscito: riprova"); S.ficEsito = null; setTimeout(() => $("ficCard")?.scrollIntoView({ block: "center" }), 300); }
  if (!f.collegato) {
    b.innerHTML = `<div class="card"><h1>Fatture</h1><p class="note">Collega il tuo Fatture in Cloud: dall'ordine e dalle provvigioni prepari la fattura con un tocco. Aura la crea e si ferma lì: la controlli e la invii tu da Fatture in Cloud.</p><div class="row"><button type="button" class="btn p sm" id="ficVai">Collega Fatture in Cloud</button></div></div>`;
    $("ficVai").onclick = async (e) => { e.target.disabled = true; const r = await funzione("crm-fic", { azione: "login_url" }); if (r?.url && /^https:\/\/api-v2\.fattureincloud\.it\/oauth\/authorize\?/.test(r.url)) location.href = r.url; else { e.target.disabled = false; toast(r?.error ?? "Non riesco ad avviare il collegamento"); } }; return;
  }
  const al = (await funzione("crm-fic", { azione: "aliquote" }))?.aliquote ?? []; if (!$("ficCard")) return;
  b.innerHTML = `<div class="card"><h1>Fatture</h1><p class="note">Collegato a Fatture in Cloud: <b data-nt>${esc(f.azienda ?? "")}</b>. Le fatture si creano dagli ordini, nella scheda del cliente, e dalla pagina Provvigioni. Aura le prepara e si ferma lì: le controlli e le invii tu da Fatture in Cloud.</p>
    ${f.aziende?.length ? `<label>Azienda in Fatture in Cloud<select id="ficAz">${f.aziende.map((a) => `<option value="${Number(a.id)}" ${Number(a.id) === Number(f.azienda_id) ? "selected" : ""} data-nt>${esc(a.nome)}</option>`).join("")}</select></label>` : ""}
    <label>IVA da mettere nelle fatture<select id="ficIva"><option value="">Scegli dal tuo Fatture in Cloud</option>${al.map((v) => `<option value="${Number(v.id)}" ${f.iva && Number(f.iva.id) === Number(v.id) ? "selected" : ""} data-nt>${esc(`${String(v.valore).replace(".", ",")}%${v.nome ? " · " + v.nome : ""}${v.natura ? " (" + v.natura + ")" : ""}`)}</option>`).join("")}</select></label>
    ${f.iva ? "" : `<p class="qm">Scegli l'IVA: senza, le fatture non si possono creare.</p>`}
    <div class="row" style="margin-top:12px"><button type="button" class="btn sm" id="ficVia">Scollega</button></div></div>`;
  $("ficIva").onchange = async (e) => { if (!e.target.value) return; const r = await funzione("crm-fic", { azione: "imposta", vat_id: Number(e.target.value) }); if (r?.error) return toast(r.error); toast("IVA salvata"); await ficStato(true); cartaFic(); };
  if ($("ficAz")) $("ficAz").onchange = async (e) => { const r = await funzione("crm-fic", { azione: "azienda", company_id: Number(e.target.value) }); if (r?.error) return toast(r.error); await ficStato(true); cartaFic(); };
  $("ficVia").onclick = async () => { if (!confirm("Scollego Fatture in Cloud? Le fatture già create restano lì.")) return; const r = await funzione("crm-fic", { azione: "scollega" }); if (r?.error) return toast(r.error); toast("Fatture in Cloud scollegato"); await ficStato(true); cartaFic(); };
}
function ficDialogo(x) {
  if (!S.fic?.iva) { toast("Prima scegli l'IVA delle fatture, in Impostazioni"); return; }
  const ordine = x.tipo === "ordine", nome = ordine ? (x.c.azienda || x.c.nome) : (x.m?.nome ?? ""), salvato = ordine ? x.c.fic_cliente_id : x.m?.fic_cliente_id;
  const mese = x.ym ? new Date(x.ym + "-15T12:00:00Z").toLocaleDateString("it-IT", { month: "long", year: "numeric", timeZone: "UTC" }) : "";
  const meseIt = x.ym ? ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"][Number(x.ym.slice(5)) - 1] + " " + x.ym.slice(0, 4) : ""; // la fattura è italiana anche con Aura in inglese
  const rit = S.set?.ritenuta === "nessuna" ? "Senza ritenuta d'acconto." : S.set?.ritenuta === "ridotta" ? "Con ritenuta d'acconto del 23% sul 20%." : "Con ritenuta d'acconto del 23% sul 50%.", enas = S.set?.enasarco && x.m?.mandato !== "no";
  const d = document.createElement("dialog"); d.className = "fd"; d.setAttribute("aria-label", "Crea la fattura in Fatture in Cloud");
  d.innerHTML = `<h1 style="margin:0 0 4px">${ordine ? `Fattura dell'ordine n. <span data-nt>${esc(x.o.numero)}</span>` : "Fattura delle provvigioni"}</h1>
    <p class="note" style="margin:0 0 10px">${ordine ? `Con le righe dell'ordine. Imponibile <span data-nt>${esc(euro(x.o.imponibile))}</span>.` : `<span data-nt>${esc(mese)}${x.m ? ", " + esc(x.m.nome) : ""}</span>. Imponibile <span data-nt>${esc(euro(x.tot))}</span>. ${rit}${enas ? " Con il contributo Enasarco dell'8,5%." : ""}`} IVA: <span data-nt>${esc(String(S.fic.iva.valore).replace(".", ","))}%</span>.</p>
    ${ordine ? "" : `<label>Descrizione<input id="fdD" maxlength="200" value="${esc("Provvigioni " + meseIt)}"></label>`}
    <label>A chi la intesti, tra i clienti del tuo Fatture in Cloud<input id="fdQ" value="${esc(nome)}" placeholder="Cerca per nome" autocomplete="off"></label>
    <div id="fdL" class="fdl" role="radiogroup" aria-label="Clienti trovati"></div>
    <p class="note">Aura la prepara nel tuo Fatture in Cloud e non la invia: la controlli lì e la mandi tu.</p><p class="errb hidden" id="fdE" role="alert"></p>
    <div class="row" style="margin-top:12px"><button type="button" class="btn p" data-ok disabled>Crea la fattura</button><button type="button" class="btn" data-no>Annulla</button></div>`;
  document.body.appendChild(d); d.showModal(); const L = d.querySelector("#fdL"), ok = d.querySelector("[data-ok]"), err = d.querySelector("#fdE"); let giro = 0, t = null;
  const chiudi = () => { d.close(); d.remove(); }; d.oncancel = () => d.remove(); d.querySelector("[data-no]").onclick = chiudi;
  const dice = (m) => { err.textContent = window.AuraLingua?.t?.(m) ?? m; err.classList.toggle("hidden", !m); };
  const cerca = async () => { const q = d.querySelector("#fdQ").value.trim(), n = ++giro; ok.disabled = true; L.innerHTML = `<p class="note">Cerco…</p>`;
    const r = q.length >= 2 ? await funzione("crm-fic", { azione: "clienti", q }) : { clienti: [] }; if (n !== giro || !d.isConnected) return; if (r?.error) { L.innerHTML = ""; return dice(r.error); }
    const cl = r.clienti ?? [], opz = (v, a, b2, sel) => `<label class="fdo"><input type="radio" name="fdC" value="${esc(String(v))}" ${sel ? "checked" : ""}><span><b ${v === "" ? "" : "data-nt"}>${a}</b>${b2 ? `<small ${v === "" ? "" : "data-nt"}>${b2}</small>` : ""}</span></label>`;
    L.innerHTML = cl.map((c) => opz(c.id, esc(c.nome), esc([c.piva, c.citta].filter(Boolean).join(" · ")), Number(salvato) === Number(c.id) || cl.length === 1)).join("") + (nome ? opz("", cl.length ? "Non è tra questi: uso i dati che ho in Aura" : "Non lo trovo: uso i dati che ho in Aura", "I dati che mancano li completi in Fatture in Cloud.", false) : cl.length ? "" : `<p class="note">Nessun cliente con questo nome nel tuo Fatture in Cloud.</p>`);
    L.onchange = () => { ok.disabled = !L.querySelector("input:checked"); }; L.onchange(); };
  d.querySelector("#fdQ").oninput = () => { clearTimeout(t); t = setTimeout(cerca, 450); }; cerca();
  ok.onclick = async () => { const sc = L.querySelector("input:checked"); if (!sc) return; ok.disabled = true; dice("");
    const corpo = ordine ? { azione: "fattura_ordine", ordine_id: x.o.id } : { azione: "fattura_provvigioni", mese: x.ym, importo: x.tot, mandante_id: x.m?.id ?? null, descrizione: d.querySelector("#fdD").value.trim() };
    if (sc.value) corpo.cliente_id = Number(sc.value);
    const r = await funzione("crm-fic", corpo); if (r?.error || !r?.ok) { ok.disabled = false; return dice(r?.error ?? "Non sono riuscita a creare la fattura"); }
    if (sc.value) { if (ordine) x.c.fic_cliente_id = Number(sc.value); else if (x.m) x.m.fic_cliente_id = Number(sc.value); }
    await ficStato(true); chiudi(); if (r.segnata === false) { alert("La fattura è stata creata in Fatture in Cloud, ma non sono riuscita a segnarla qui. Non crearla di nuovo: controllala lì."); x.rifai(); return; }
    toast(r.senza_enasarco ? "Fattura creata. L'Enasarco aggiungilo in Fatture in Cloud" : "Fattura creata in Fatture in Cloud: controllala e inviala da lì"); x.rifai(); };
}
