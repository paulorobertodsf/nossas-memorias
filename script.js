const $ = (id) => document.getElementById(id);
const mural = $("mural"), vazio = $("vazio");
const lightbox = $("lightbox"), lbImg = $("lightbox-img"), lbLegenda = $("lightbox-legenda");
const dialogo = $("dialogo");

let fotos = [];

document.getElementById("titulo").textContent = CONFIG.titulo;
document.title = CONFIG.titulo;

/* ---------- chave de acesso (fica só no navegador de quem usa) ---------- */
const CHAVE = "mural-chave";
const getChave = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
const setChave = (v) => { try { v ? localStorage.setItem(CHAVE, v) : localStorage.removeItem(CHAVE); } catch {} };

// Link mágico: https://site/#chave=XXXX salva a chave e some da barra de endereço
const mHash = location.hash.match(/chave=([^&]+)/);
if (mHash) {
  setChave(decodeURIComponent(mHash[1]));
  history.replaceState(null, "", location.pathname + location.search);
}

/* ---------- mural ---------- */
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const ehMes = (d) => /^\d{4}-\d{2}$/.test(d || "");
const formatarData = (d) => (ehMes(d) ? `${MESES[+d.slice(5) - 1]} ${d.slice(0, 4)}` : d || "");
const enviadaEm = (f) => { const m = (f.arquivo || "").match(/(\d{13})/); return m ? +m[1] : Date.now(); };
// Mais recentes primeiro: usa o mês escolhido; sem mês, usa o dia em que foi enviada
const mesDe = (f) => (ehMes(f.data) ? f.data : new Date(enviadaEm(f)).toISOString().slice(0, 7));
const ordenar = (a, b) => mesDe(b).localeCompare(mesDe(a)) || enviadaEm(b) - enviadaEm(a);

function render() {
  mural.replaceChildren();
  vazio.hidden = fotos.length > 0;
  document.body.classList.toggle("editavel", !!getChave());

  [...fotos].sort(ordenar).forEach((foto, i) => {
    const inclinacao = (((i * 37) % 11) - 5) * 0.9;
    const el = document.createElement("figure");
    el.className = "polaroid";
    el.style.setProperty("--rot", inclinacao + "deg");
    el.tabIndex = 0;

    const fita = Object.assign(document.createElement("span"), { className: "fita" });
    const img = Object.assign(document.createElement("img"), {
      src: foto.src || foto.arquivo, alt: foto.legenda || "Foto", loading: "lazy",
    });
    const cap = document.createElement("figcaption");
    cap.textContent = foto.legenda || "";
    if (foto.data) {
      const s = document.createElement("small");
      s.textContent = formatarData(foto.data);
      cap.appendChild(s);
    }
    const x = Object.assign(document.createElement("button"), {
      className: "remover", type: "button", title: "Remover foto", textContent: "×",
    });
    x.setAttribute("aria-label", "Remover foto");
    x.addEventListener("click", (e) => { e.stopPropagation(); remover(foto); });

    el.append(fita, img, cap, x);
    const abrir = () => {
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbLegenda.textContent = [foto.legenda, formatarData(foto.data)].filter(Boolean).join(" · ");
      lightbox.hidden = false;
    };
    el.addEventListener("click", abrir);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
    mural.appendChild(el);
  });
}

async function carregar() {
  try {
    const r = await fetch("fotos.json", { cache: "no-store" });
    fotos = r.ok ? await r.json() : [];
  } catch { fotos = []; }
  render();
}

lightbox.addEventListener("click", () => (lightbox.hidden = true));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") lightbox.hidden = true; });

/* ---------- GitHub (usado só para salvar/remover fotos) ---------- */
async function gh(caminho, { method = "GET", body, chave } = {}) {
  const antiCache = method === "GET" ? (caminho.includes("?") ? "&" : "?") + "t=" + Date.now() : "";
  const r = await fetch(`https://api.github.com/repos/${CONFIG.repo}${caminho ? "/" + caminho : ""}${antiCache}`, {
    method,
    headers: {
      Authorization: `Bearer ${chave || getChave()}`,
      Accept: "application/vnd.github+json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) { const e = new Error("GitHub " + r.status); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}

const utf8Decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
const utf8Encode = (txt) => {
  let bin = ""; new TextEncoder().encode(txt).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};
const ref = () => encodeURIComponent(CONFIG.branch);

// Lê fotos.json do repositório, aplica a mudança e grava de volta (com nova tentativa se houver conflito)
async function atualizarManifesto(mudar) {
  for (let t = 0; t < 3; t++) {
    let sha, lista = [];
    try {
      const f = await gh(`contents/fotos.json?ref=${ref()}`);
      sha = f.sha; lista = JSON.parse(utf8Decode(f.content));
    } catch (e) { if (e.status !== 404) throw e; }
    try {
      await gh("contents/fotos.json", {
        method: "PUT",
        body: { message: "Atualiza o mural", content: utf8Encode(JSON.stringify(mudar(lista), null, 2)), branch: CONFIG.branch, ...(sha ? { sha } : {}) },
      });
      return;
    } catch (e) { if (e.status !== 409 && e.status !== 422) throw e; }
  }
  throw new Error("Conflito ao salvar");
}

async function remover(foto) {
  if (!confirm("Remover esta foto do mural?")) return;
  try {
    if (foto.arquivo) {
      try {
        const f = await gh(`contents/${foto.arquivo}?ref=${ref()}`);
        await gh(`contents/${foto.arquivo}`, { method: "DELETE", body: { message: "Remove foto", sha: f.sha, branch: CONFIG.branch } });
      } catch (e) { if (e.status !== 404) throw e; }
      await atualizarManifesto((l) => l.filter((x) => x.arquivo !== foto.arquivo));
    }
    fotos = fotos.filter((x) => x !== foto);
    render();
  } catch (e) {
    alert(e.status === 401 || e.status === 403
      ? "Sua chave não tem permissão (ou expirou). Peça uma nova."
      : "Não deu para remover agora. Tente de novo em instantes.");
  }
}

/* ---------- envio de fotos ---------- */
const MAX = 1600; // lado maior, em pixels (deixa o site leve)

async function redimensionar(arquivo) {
  const bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * escala);
  c.height = Math.round(bmp.height * escala);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/jpeg", 0.85));
}
const blobParaBase64 = (blob) => new Promise((ok, erro) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result.split(",")[1]);
  fr.onerror = erro;
  fr.readAsDataURL(blob);
});

let selecionados = []; // { arquivo, legenda, data }
const lista = $("lista-envio"), btnEnviar = $("enviar"), statusEl = $("status");

function mostrarPasso() {
  const logado = !!getChave();
  $("passo-chave").hidden = logado;
  $("passo-fotos").hidden = !logado;
}

$("abrir-envio").addEventListener("click", () => {
  statusEl.textContent = "";
  mostrarPasso();
  dialogo.showModal();
});

$("chave-salvar").addEventListener("click", async () => {
  const v = $("chave-input").value.trim().replace(/^["\']|["\']$/g, "");
  const erro = $("chave-erro");
  erro.textContent = "";
  if (!v) { erro.textContent = "Cole a chave no campo acima."; return; }
  const btn = $("chave-salvar");
  btn.disabled = true; btn.textContent = "Verificando…";
  try {
    const repo = await gh("", { chave: v });
    if (repo.permissions && !repo.permissions.push) throw Object.assign(new Error(), { status: 403 });
    setChave(v);
    $("chave-input").value = "";
    mostrarPasso();
    render();
  } catch (e) {
    erro.textContent = e.status === 401
      ? "O GitHub recusou essa chave (incompleta, errada ou expirada)."
      : e.status === 403 || e.status === 404
        ? "Essa chave não tem acesso a este repositório. Gere outra apontando para ele."
        : "Não consegui falar com o GitHub agora (" + (e.status || e.message) + "). Tente de novo.";
  } finally { btn.disabled = false; btn.textContent = "Salvar"; }
});

$("sair").addEventListener("click", () => {
  setChave(null);
  selecionados = []; lista.replaceChildren(); btnEnviar.disabled = true;
  mostrarPasso();
  render();
});

$("arquivos").addEventListener("change", (e) => {
  selecionados = [...e.target.files].map((arquivo) => ({ arquivo, legenda: "", data: "" }));
  e.target.value = "";
  lista.replaceChildren();
  selecionados.forEach((s) => {
    const li = document.createElement("li");
    const img = Object.assign(document.createElement("img"), { src: URL.createObjectURL(s.arquivo), alt: "" });
    const leg = Object.assign(document.createElement("input"), { placeholder: "Legenda (opcional)", maxLength: 60 });
    const dt = Object.assign(document.createElement("input"), { type: "month", max: new Date().toISOString().slice(0, 7) });
    const rotulo = document.createElement("label");
    rotulo.className = "campo-data";
    rotulo.append("Quando foi? ", dt);
    leg.addEventListener("input", () => (s.legenda = leg.value.trim()));
    dt.addEventListener("input", () => (s.data = dt.value));
    const campos = document.createElement("div");
    campos.append(leg, rotulo);
    li.append(img, campos);
    lista.appendChild(li);
  });
  btnEnviar.disabled = selecionados.length === 0;
  statusEl.textContent = "";
});

btnEnviar.addEventListener("click", async () => {
  btnEnviar.disabled = true;
  const novas = [];
  try {
    for (let i = 0; i < selecionados.length; i++) {
      statusEl.textContent = `Enviando ${i + 1} de ${selecionados.length}…`;
      const s = selecionados[i];
      const blob = await redimensionar(s.arquivo);
      const nome = `fotos/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
      await gh(`contents/${nome}`, {
        method: "PUT",
        body: { message: "Adiciona foto", content: await blobParaBase64(blob), branch: CONFIG.branch },
      });
      novas.push({ arquivo: nome, legenda: s.legenda, data: s.data, src: URL.createObjectURL(blob) });
    }
    statusEl.textContent = "Salvando no mural…";
    await atualizarManifesto((l) => [...novas.map(({ src, ...f }) => f), ...l]);
    fotos = [...novas, ...fotos];
    render();
    selecionados = []; lista.replaceChildren();
    statusEl.textContent = "Pronto! 💕 As fotos já estão no mural. Para outras pessoas elas aparecem em cerca de 1 minuto.";
  } catch (e) {
    btnEnviar.disabled = false;
    statusEl.textContent = e.status === 401 || e.status === 403
      ? "Sua chave não tem permissão (ou expirou). Peça uma nova."
      : "Algo deu errado no envio. Tente de novo.";
    if (novas.length) { fotos = [...novas, ...fotos]; render(); }
  }
});

carregar();
