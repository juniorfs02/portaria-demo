/* Gera a demo a partir do app original.

   Uso (na pasta portaria-demo):  node _demo/build.mjs [caminho-do-app]
   Padrão do caminho: ../portaria

   O que faz:
   1. Copia index.html, styles.css e js/ do app original para esta pasta.
   2. Troca store.js e auth.js pelas versões demo (localStorage, sem login)
      e adiciona seed.js com os dados fictícios. Remove firebase.js.
   3. Ajusta o index.html: tira o Firebase, troca a tela de login pelo botão
      "Entrar na demo" e adiciona "Restaurar dados" na barra do topo.

   Se o app original mudar a ponto de um ajuste não encontrar o trecho
   esperado, o script para com erro em vez de gerar uma demo quebrada. */

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "..");
const source = resolve(out, process.argv[2] || "../portaria");

if (!existsSync(join(source, "index.html"))) {
  console.error(`App original não encontrado em ${source}`);
  process.exit(1);
}

// 1. copia o app
rmSync(join(out, "js"), { recursive: true, force: true });
mkdirSync(join(out, "js"));
cpSync(join(source, "js"), join(out, "js"), { recursive: true });
cpSync(join(source, "styles.css"), join(out, "styles.css"));

// 2. sobrepõe os módulos da demo
rmSync(join(out, "js", "firebase.js"), { force: true });
for (const file of ["store.js", "auth.js", "seed.js"]) {
  cpSync(join(here, "js", file), join(out, "js", file));
}
cpSync(join(here, "demo.css"), join(out, "demo.css"));

// 3. ajusta o HTML
let html = readFileSync(join(source, "index.html"), "utf8");

function patch(label, pattern, replacement) {
  if (!pattern.test(html)) {
    console.error(`Ajuste "${label}" não encontrou o trecho esperado no index.html.`);
    process.exit(1);
  }
  html = html.replace(pattern, replacement);
}

patch("título", /<title>[^<]*<\/title>/, "<title>Portaria — demo</title>");

patch(
  "estilo da demo",
  /(<link rel="stylesheet" href="styles\.css" \/>)/,
  `$1\n    <link rel="stylesheet" href="demo.css" />\n    <meta name="description" content="Demonstração do Portaria, sistema de portaria para condomínios. Todos os dados são fictícios." />`,
);

patch("importmap do Firebase", /\s*<script type="importmap">[\s\S]*?<\/script>/, "");

patch(
  "selo demo na marca",
  /(<span class="brand-name">Portaria<\/span>)/,
  `$1\n            <span class="demo-tag">demo</span>`,
);

patch(
  "botão restaurar",
  /(\s*)(<button\s+type="button"\s+class="btn ghost icon-only"\s+id="btn-signout")/,
  `$1<button type="button" class="btn ghost demo-reset" id="btn-demo-reset" hidden>Restaurar dados</button>$1$2`,
);

patch(
  "tela de acesso",
  /<p class="auth-subtitle">[\s\S]*?<p class="auth-error" id="auth-error" hidden><\/p>/,
  `<p class="auth-subtitle">Demonstração com dados fictícios</p>
        <p class="demo-note">
          Sistema de portaria para condomínios: moradores, veículos, visitantes e
          encomendas. Tudo o que você fizer fica só neste navegador.
        </p>

        <button type="submit" class="btn" id="auth-submit">Entrar na demo</button>`,
);

writeFileSync(join(out, "index.html"), html);
console.log(`Demo gerada em ${out} a partir de ${source}`);
