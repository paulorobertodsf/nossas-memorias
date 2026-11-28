# Nossas Memórias 💕

Mural de fotos. Site estático (HTML/CSS/JS), publicado com GitHub Pages.

## Publicar (uma vez)
1. No GitHub: **Settings → Pages**.
2. Em **Source**, escolha **Deploy from a branch**, branch `ccr-a9d35db3-c5wqax` e pasta `/ (root)`. Salve.
3. Em ~1 minuto o site fica em `https://paulorobertodsf.github.io/nossas-memorias/`.

(O repositório precisa ser **público** no plano grátis do GitHub.)

## Chave para enviar fotos (uma vez)
O botão **＋ Adicionar fotos** salva as fotos direto neste repositório. Para isso é preciso uma chave:

1. GitHub → foto de perfil → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Repository access:** *Only select repositories* → `nossas-memorias`.
3. **Permissions → Repository permissions → Contents:** *Read and write*.
4. Escolha a validade (máx. 1 ano), gere e copie o token (`github_pat_...`).
5. Mande para ela o link `https://paulorobertodsf.github.io/nossas-memorias/#chave=COLE_O_TOKEN_AQUI`.
   Ao abrir, a chave fica salva no aparelho dela e some da barra de endereço.

A chave só dá acesso a este repositório. Quando expirar, é só gerar outra e mandar o novo link.

## Como funciona
- As fotos ficam em `fotos/` e a lista (legendas e datas) em `fotos.json`.
- Ao enviar, cada foto é reduzida (lado maior 1600 px) e enviada pela API do GitHub; o site republica sozinho em ~1 minuto.
- Cada foto tem um mês/ano ("Quando foi?"). O mural mostra as mais recentes primeiro; foto sem mês usa o dia do envio.
- Com a chave salva, aparece um **×** em cada foto para removê-la.
- Repositório, branch e título: `config.js`.
