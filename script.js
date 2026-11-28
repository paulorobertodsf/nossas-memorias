const mural = document.getElementById("mural");
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const lbLegenda = document.getElementById("lightbox-legenda");

document.getElementById("titulo").textContent = CONFIG.titulo;
document.title = CONFIG.titulo + " — Nossas Memórias";

// Contador de dias juntos
(function () {
  const inicio = new Date(CONFIG.inicioNamoro + "T00:00:00");
  const dias = Math.floor((Date.now() - inicio) / 86400000);
  if (!isNaN(dias) && dias >= 0) {
    document.getElementById("contador").textContent =
      "♥ " + dias.toLocaleString("pt-BR") + " dias juntos ♥";
  }
})();

// Monta as fotos (cada uma com uma inclinação levemente diferente)
FOTOS.forEach((foto, i) => {
  const inclinacao = (((i * 37) % 11) - 5) * 0.9; // -4.5° a 4.5°, sempre igual
  const el = document.createElement("figure");
  el.className = "polaroid";
  el.style.setProperty("--rot", inclinacao + "deg");
  el.tabIndex = 0;
  el.innerHTML = `
    <span class="fita"></span>
    <img src="${foto.arquivo}" alt="${foto.legenda}" loading="lazy">
    <figcaption>${foto.legenda}${foto.data ? `<small>${foto.data}</small>` : ""}</figcaption>`;
  const abrir = () => {
    lbImg.src = foto.arquivo;
    lbImg.alt = foto.legenda;
    lbLegenda.textContent = foto.legenda + (foto.data ? " · " + foto.data : "");
    lightbox.hidden = false;
  };
  el.addEventListener("click", abrir);
  el.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
  mural.appendChild(el);
});

lightbox.addEventListener("click", () => (lightbox.hidden = true));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") lightbox.hidden = true; });
