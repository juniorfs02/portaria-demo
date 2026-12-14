# Portaria — demo

🔗 **Acesse:** [portaria-demo.netlify.app](https://portaria-demo.netlify.app/) — entre direto pelo botão "Entrar na demo", sem cadastro.

<p>
  <img width="400" alt="Painel" src="https://github.com/user-attachments/assets/8af238ab-659c-41c4-87ac-2b38fe891295" />
  <img width="400" alt="Moradores" src="https://github.com/user-attachments/assets/ecd71dcf-6060-4623-aa28-b6b67153677b" />
  <img width="400" alt="Visitantes" src="https://github.com/user-attachments/assets/9591ea06-e89d-41b7-9cde-2efcd99c2c97" />
  <img width="400" alt="Encomendas" src="https://github.com/user-attachments/assets/067b89b1-1ff2-49a7-aebf-41605632213b" />
</p>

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
