// AURA COMMERCIALI, preventivo a colori (31/12/2026): colore scelto da chi vende, foto di fianco a ogni servizio, PDF impaginato.
// Vale per tutti tranne chi usa il modello "affissioni", che resta com'era. Dipende da contatti.html (S, sb, esc, toast, datiPrev, leggiSet...).
const TINTE = [["#2454e6", "Blu"], ["#17203a", "Notte"], ["#0f7a6c", "Verde petrolio"], ["#2f7d3b", "Verde"], ["#b4481e", "Terracotta"], ["#c2283c", "Rosso"], ["#a3326f", "Lampone"], ["#6a3fb5", "Viola"], ["#8a6414", "Ocra"], ["#4a5163", "Grafite"]];
const coloreOk = (c) => /^#[0-9a-f]{6}$/.test(String(c ?? "").toLowerCase()) ? String(c).toLowerCase() : "#2454e6";
const rgbDi = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lumin = (r) => { const [a, b, c] = r.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * a + 0.7152 * b + 0.0722 * c; };
const mesc = (r, s, k) => r.map((v, i) => Math.round(v + (s[i] - v) * k));
// dal colore scelto ricava quelli che servono: scritte sopra la fascia, tono scuro leggibile sul bianco, fondo appena colorato
function tinteDa(hex) { const c = rgbDi(coloreOk(hex)), su = 1.05 / (lumin(c) + 0.05) >= 4.2 ? [255, 255, 255] : [20, 28, 52]; let s = c, k = 0; while (1.05 / (lumin(s) + 0.05) < 4.6 && k < 1) { k += 0.06; s = mesc(c, [0, 0, 0], k); }
  return { c, su, scuro: s, velo: mesc(c, [255, 255, 255], 0.92), tenue: mesc(su, c, 0.22) }; }

// ---------- foto nelle voci del preventivo e nel listino ----------
async function fotoServizio(file) { for (const lato of [760, 560, 400]) { const f = await fotoDaFile(file, lato); if (f.length < 290000) return f; } throw new Error("foto troppo pesante"); }
const tastoFoto = () => `<label class="btn sm vfoto" data-vfl>Aggiungi una foto<input type="file" data-vfile accept="image/png,image/jpeg,image/webp"></label>`;
function attivaFotoVoci(box, metti) { box.addEventListener("change", async (e) => { const i = e.target.closest?.("[data-vfile]"); if (!i) return; const f = i.files?.[0], r = i.closest(".voce"); i.value = ""; if (!f || !r) return; try { metti(r, await fotoServizio(f)); } catch (_) { toast("Non riesco a leggere questa foto: usa un JPG o un PNG"); } }); }

// ---------- scelta del colore ----------
function cartaColore(set) { const c = coloreOk(set.colore); return `<h2 style="margin-left:0">Il colore dei tuoi preventivi</h2><p class="note" style="margin:0 0 10px">Lo vede il cliente nel PDF e nella pagina che apre dal link.</p>
  <input type="hidden" name="colore" value="${c}"><div class="tinte" role="group" aria-label="Colore">${TINTE.map(([h, n]) => `<button type="button" data-tinta="${h}" style="background:${h}" title="${n}" aria-label="${n}" aria-pressed="${h === c}"></button>`).join("")}<label class="tlib">Altro colore<input type="color" id="tLib" value="${c}"></label></div>
  <div id="tVedi"></div><button type="button" class="btn sm" id="tPdf" style="margin-top:10px">Vedi un preventivo di esempio</button>`; }
function vediColore(c, set) { const t = tinteDa(c), v = (x) => `rgb(${x})`; return `<div class="tv" aria-hidden="true"><div style="background:${v(t.c)};color:${v(t.su)}">${fotoOk(set.logo) ? `<img src="${esc(set.logo)}" alt="">` : `<small>${esc(set.intestazione || "Il tuo nome")}</small>`}<b>La tua proposta</b></div><p><i style="background:${v(t.velo)}"></i><span><b>Primo servizio</b><small>Descrizione e foto</small></span><em style="color:${v(t.scuro)}">€ 450,00</em></p><p class="t" style="background:${v(t.velo)}"><span>Totale</span><b style="color:${v(t.scuro)}">€ 549,00</b></p></div>`; }
function attivaColore(set) {
  const F = $("fSet"), i = F.elements.colore, metti = (c) => { i.value = coloreOk(c); $("tLib").value = i.value; F.querySelectorAll("[data-tinta]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tinta === i.value)); $("tVedi").innerHTML = vediColore(i.value, S.set); };
  F.querySelectorAll("[data-tinta]").forEach((b) => b.onclick = () => metti(b.dataset.tinta)); $("tLib").oninput = (e) => metti(e.target.value); metti(i.value);
  $("tPdf").onclick = () => { const l = S.listino.slice(0, 3), voci = l.length ? l.map((x) => ({ servizio: x.servizio, descrizione: x.descrizione, quantita: 1, prezzo: Number(x.prezzo || 0), unita: x.unita, foto: x.foto })) : [{ servizio: "Primo servizio", descrizione: "Qui esce la descrizione che scrivi nel listino, con la sua foto di fianco.", quantita: 1, prezzo: 450 }, { servizio: "Secondo servizio", descrizione: "Una riga per ogni cosa che proponi.", quantita: 3, prezzo: 90, unita: "ora" }];
    const imp = voci.reduce((s, v) => s + v.quantita * v.prezzo, 0), iva = Number(set.iva ?? 22); scaricaPdf({ numero: "ESEMPIO", data: oggi(), oggetto: "La tua proposta", voci, iva, imponibile: imp, totale: imp * (1 + iva / 100), pagamento: "Bonifico a 30 giorni", validita: `${set.validita_giorni || 30} giorni`, colore: i.value }, { nome: "Cliente di esempio", azienda: "Azienda di esempio", citta: "Reggio Emilia" }); };
}

// ---------- PDF ----------
// ritaglia la foto al centro nel formato della pagina, con gli angoli tondi
async function fotoTonda(src, w, h, fondo = "#fff") { const im = await logoImg(src), K = 14, cv = document.createElement("canvas"); cv.width = w * K; cv.height = h * K; const g = cv.getContext("2d"); g.fillStyle = fondo; g.fillRect(0, 0, cv.width, cv.height); const r = 2.5 * K, W = cv.width, H = cv.height; g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath(); g.clip();
  const k = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); return cv.toDataURL("image/jpeg", 0.86); }
async function pdfColore(d, p, c, set, X, F, pul) {
  const T = tinteDa(p.colore ?? set.colore), L = 18, R = 192, LA = R - L, INK = [20, 28, 52], GR = [95, 104, 128], FIL = [226, 230, 240], FONDO = 276;
  const st = (o = {}) => { d.setFont(F, o.b ? "bold" : "normal"); d.setFontSize(o.s ?? 10); d.setTextColor(...(o.c ?? INK)); }, dividi = (s, w, o) => { st(o); return String(s ?? "").split(/\r?\n/).flatMap((r) => r.trim() ? d.splitTextToSize(pul(r.trim()), w) : []); };
  const t = (s, x, y, o = {}) => { st(o); d.text(Array.isArray(s) ? s : pul(s), x, y, { align: o.a, lineHeightFactor: 1.3 }); }, alt = (n, s) => n * s * 0.3528 * 1.3;
  let y; const spazio = (h) => { if (y + h > FONDO) { d.addPage(); d.setFillColor(...T.c); d.rect(0, 0, 210, 4, "F"); y = 20; return true; } return false; };
  // testata a tutta larghezza
  const tit = dividi(p.oggetto || set.titolo_doc || (p.ordine ? "Ordine" : "La nostra proposta"), LA, { b: 1, s: 25 }).slice(0, 3), hT = 47 + alt(tit.length, 25);
  d.setFillColor(...T.c); d.rect(0, 0, 210, hT, "F");
  let messo = false; if (set.logo) { try { const im = await logoImg(set.logo), k = Math.min(48 / im.width, 18 / im.height), w = im.width * k, h = im.height * k; d.setFillColor(255, 255, 255); d.roundedRect(L, 13, w + 8, h + 6, 2.5, 2.5, "F"); d.addImage(set.logo, "PNG", L + 4, 16, w, h, undefined, "FAST"); messo = true; } catch (_) {} }
  if (!messo) t(dividi(set.intestazione || set.produttore || "", 100, { b: 1, s: 15 }).slice(0, 2), L, 20, { b: 1, s: 15, c: T.su });
  t(`${p.ordine ? "Ordine" : "Preventivo"} n. ${p.numero}`, R, 19, { b: 1, s: 11, c: T.su, a: "right" }); t(dataIt(p.data), R, 24.5, { s: 10, c: T.su, a: "right" });
  t(tit, L, 50, { b: 1, s: 25, c: T.su });
  // per chi, validità, periodo
  y = hT + 13; const col = [["Per", X.cliente], [p.ordine ? "Consegna" : "Validità", [X.validita]], ...(X.arco && !p.ordine ? [["Periodo o consegna", [X.arco]]] : [])], pos = col.length === 3 ? [L, 104, 148] : [L, 128]; let mx = y;
  col.forEach(([e, r], i) => { t(e, pos[i], y, { s: 9, c: GR }); let yy = y + 5.5; r.filter(Boolean).forEach((s, j) => { const o = { b: j === 0, s: j ? 9.5 : 11.5 }, l = dividi(s, (pos[i + 1] ?? R + 4) - pos[i] - 4, o); t(l, pos[i], yy, o); yy += alt(l.length, o.s) + 0.4; }); mx = Math.max(mx, yy); });
  y = mx + 9; t(p.ordine ? "Cosa hai ordinato" : "Cosa comprende", L, y, { b: 1, s: 15 }); y += 5;
  // servizi
  const FW = 46, FH = 33, voci = p.voci ?? [];
  for (let i = 0; i < voci.length; i++) { const v = voci[i], q = Number(v.quantita ?? 1) || 0, tot = q * Number(v.prezzo || 0); let foto = null; if (fotoOk(v.foto)) { try { foto = await fotoTonda(v.foto, FW, FH); } catch (_) {} }
    const x = foto ? L + FW + 7 : L, imp = tot > 0 ? "€ " + soldi(tot) : ""; st({ b: 1, s: 12.5 }); const wi = imp ? d.getTextWidth(pul(imp)) + 6 : 0;
    const a = dividi(v.servizio || "", R - x - wi, { b: 1, s: 12.5 }), b = dividi(v.descrizione, R - x - (foto ? 0 : 24), { s: 9.5 }), qta = q !== 1 ? `Quantità: ${String(q).replace(".", ",")}${Number(v.prezzo) > 0 ? " × € " + soldi(v.prezzo) : ""}${v.unita ? " / " + v.unita : ""}` : v.unita && tot > 0 ? `€ ${soldi(v.prezzo)} / ${v.unita}` : "";
    const h = Math.max(foto ? FH : 0, alt(a.length, 12.5) + 1.5 + alt(b.length, 9.5) + (qta ? 6 : 0)) + 11; if (h < 190) spazio(h); else spazio(60);
    d.setDrawColor(...FIL); d.setLineWidth(0.3); d.line(L, y, R, y); const su = y + 6; if (foto) d.addImage(foto, "JPEG", L, su, FW, FH, undefined, "FAST");
    let yy = su + 4; if (a.length) { t(a, x, yy, { b: 1, s: 12.5 }); } if (imp) t(imp, R, yy, { b: 1, s: 12.5, c: T.scuro, a: "right" }); yy += alt(Math.max(1, a.length), 12.5) + 0.8;
    const pag = d.getNumberOfPages(); for (const r of b) { if (yy > FONDO) { y = 999; spazio(1); yy = y; } t(r, x, yy, { s: 9.5, c: GR }); yy += alt(1, 9.5); } if (qta) { t(qta, x, yy + 1.2, { s: 9.5, b: 1 }); yy += 6; }
    y = d.getNumberOfPages() === pag ? Math.max(yy - 1, foto ? su + FH : 0) + 5 : yy + 5; }
  // totale
  const iva = Number(p.iva || 0), im = Number(p.imponibile || 0);
  if (im > 0) { const conIva = iva > 0, h = conIva ? 32 : 22; spazio(h + 1); d.setFillColor(...T.c); d.roundedRect(L, y, LA, h, 4, 4, "F"); const m = L + 9;
    if (conIva) { t("Imponibile", m, y + 12, { s: 10, c: T.su }); t("€ " + soldi(im), m + 34, y + 12, { s: 10, b: 1, c: T.su }); t(`IVA ${X.perc}%`, m, y + 20, { s: 10, c: T.su }); t("€ " + soldi(Number(p.totale) - im), m + 34, y + 20, { s: 10, b: 1, c: T.su }); }
    t(conIva ? "Totale IVA compresa" : "Totale", R - 9, y + (conIva ? 11 : 8.5), { s: 10, c: T.su, a: "right" }); t("€ " + soldi(conIva ? p.totale : im), R - 9, y + (conIva ? 22 : 17), { s: 24, b: 1, c: T.su, a: "right" }); y += h + 10; } else y += 4;
  // condizioni
  const cond = [["Pagamento", X.pagamento], ["Note", (p.note || "").trim()]].filter((r) => r[1]), wc = cond.length > 1 ? 82 : LA; if (cond.length) { const bl = cond.map(([e, s]) => [e, dividi(s, wc, { s: 10 })]), h = Math.max(...bl.map((b) => alt(b[1].length, 10))) + 8; if (h < 200) spazio(h); let yf = y; bl.forEach(([e, l], i) => { const x = i ? L + 92 : L; t(e, x, y, { b: 1, s: 11 }); t(l, x, y + 5.5, { s: 10, c: GR }); yf = Math.max(yf, y + 5.5 + alt(l.length, 10)); }); y = yf + 6; }
  const cl = dividi(set.note_finali, LA, { s: 8.5 }); if (cl.length) { spazio(12); t("Condizioni", L, y, { b: 1, s: 11 }); y += 5; for (const r of cl) { if (y > FONDO) { y = 999; spazio(1); } t(r, L, y, { s: 8.5, c: GR }); y += alt(1, 8.5); } y += 6; }
  // firma
  if (p.firma && /^data:image\/png;base64,/.test(p.firma)) { try { const g = await logoImg(p.firma), w = Math.min(60, 26 * g.width / g.height), h = w * g.height / g.width; spazio(h + 16); t("Firma del cliente", L, y, { b: 1, s: 11 }); d.addImage(p.firma, "PNG", L, y + 2, w, h, undefined, "FAST"); y += h + 7; t(p.firmato_nome || "", L, y, { s: 10 }); } catch (_) {} }
  else { spazio(30); d.setFillColor(...T.velo); d.roundedRect(L, y, LA, 26, 4, 4, "F"); t("Per accettazione", L + 7, y + 8, { b: 1, s: 11 }); d.setDrawColor(...GR); d.setLineWidth(0.2); t("Data", L + 7, y + 20, { s: 9, c: GR }); d.line(L + 17, y + 20, L + 60, y + 20); t("Firma", L + 72, y + 20, { s: 9, c: GR }); d.line(L + 84, y + 20, R - 8, y + 20); }
  // piede su ogni pagina
  const n = d.getNumberOfPages(), piede = dividi([...X.firma].join("  |  "), LA - 22, { s: 8 }).slice(0, 2); for (let i = 1; i <= n; i++) { d.setPage(i); d.setDrawColor(...FIL); d.setLineWidth(0.3); d.line(L, 283, R, 283); t(piede, L, 287.5, { s: 8, c: GR }); if (n > 1) t(`${i} di ${n}`, R, 287.5, { s: 8, c: GR, a: "right" }); }
}
