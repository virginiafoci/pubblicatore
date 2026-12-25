// Logo ufficiale di Aura (25/12/2026): l'alone. Solo aspetto grafico, nessuna logica.
// Mette il logo nell'intestazione dell'app e nella schermata di accesso.
(function () {
  const css = document.createElement("style");
  css.textContent = `
    header h1.au-logo { display:flex !important; align-items:center; font-size:0 !important; line-height:0; }
    header h1.au-logo img { height:30px; width:auto; display:block; }
    #login .au-login { display:block; height:44px; width:auto; margin:0 0 16px; }
    @media (max-width:760px) { header h1.au-logo img { height:26px; } }`;
  document.head.appendChild(css);
  function monta() {
    const h = document.querySelector("#app > header h1");
    if (h && !h.classList.contains("au-logo")) {
      h.classList.add("au-logo"); h.setAttribute("aria-label", "Aura");
      h.innerHTML = '<img src="aura-logo-chiaro.svg" alt="Aura">';
    }
    const l = document.getElementById("login");
    if (l && !l.querySelector(".au-login")) {
      const i = document.createElement("img"); i.className = "au-login"; i.src = "aura-logo.svg"; i.alt = "Aura";
      l.insertBefore(i, l.firstChild);
    }
    const t = document.querySelector('meta[name="theme-color"]'); if (t) t.content = "#17203a";
  }
  monta(); document.addEventListener("DOMContentLoaded", monta);
})();
