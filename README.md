# Portaria — demo

🔗 **Acesse:** [portaria-demo.netlify.app](https://portaria-demo.netlify.app/) — entre direto pelo botão "Entrar na demo", sem cadastro.

Demonstração do **Portaria**, um sistema de portaria para condomínios: cadastro de moradores e veículos, controle de visitantes (autorizado → dentro → saiu) e registro de encomendas.

O app original usa Firebase (Auth + Firestore com cache offline) e está em testes numa empresa. Esta versão roda **sem servidor**: os dados são fictícios e ficam no `localStorage` de quem visita, então dá para cadastrar, editar e apagar à vontade. O botão **Restaurar dados** volta ao estado inicial.

Feito em HTML, CSS e JavaScript puros (ES modules), sem framework e sem etapa de build.

## Como a demo é gerada

O código das telas é o mesmo do app. Só três módulos mudam, e eles ficam em `_demo/js/`:

| Arquivo | No app | Na demo |
| --- | --- | --- |
| `store.js` | Firestore em tempo real | `localStorage`, mesma API |
| `auth.js` | Login por e-mail e senha | Botão "Entrar na demo" |
| `seed.js` | — | Dados fictícios, com datas relativas a hoje |

Para atualizar a demo depois de mudar o app:

```bash
node _demo/build.mjs ../portaria
```

## Publicar

Site estático na Netlify: o `netlify.toml` já diz para publicar a raiz sem build. Importe o repositório em Add new site → Import an existing project, ou arraste a pasta em app.netlify.com/drop.
