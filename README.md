# React + TypeScript + Vite

## Autenticação e configuração de usuários

A autenticação de e-mail usa o Supabase Auth; os perfis e cargos do NetDocs ficam no PostgreSQL. Aplique uma vez o script `backend/sql/migrations/001_authentication.sql` no SQL Editor do projeto Supabase antes de iniciar o backend com autenticação.

No arquivo local `backend/.env`, configure:

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<publishable-key-do-projeto>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key-do-projeto>
DATABASE_URL=<uri-postgresql-do-projeto>
```

Use a URL HTTPS do projeto em `SUPABASE_URL`, não a URI PostgreSQL. Mantenha a chave `SERVICE_ROLE` somente no backend e nunca a inclua no frontend ou em commits.

No painel Supabase:

1. Em **Authentication → Providers → Email**, habilite autenticação por e-mail e confirmação de e-mail.
2. Em **Authentication → Email Templates**, configure os modelos de confirmação de cadastro, código de acesso e recuperação de senha para exibir `{{ .Token }}`. O sistema aceita códigos numéricos de oito dígitos, conforme o template do Supabase.
3. Configure um SMTP próprio em **Authentication → SMTP Settings** para que os e-mails cheguem aos usuários em produção; o envio padrão do Supabase pode ter restrições de destinatário e volume.
4. Inicie a aplicação. O botão **Criar conta** fica sempre disponível. A primeira pessoa a concluir o cadastro quando não há administrador será promovida a administradora. Cadastros públicos posteriores recebem o cargo Visualizador, podendo consultar o sistema; um administrador poderá promovê-los na área Usuários. A conta só é criada no NetDocs depois da confirmação do e-mail.

Os cargos são `administrador`, `gerente` e `visualizador`. Gerentes podem alterar os cadastros de infraestrutura, mas só administradores podem criar usuários ou alterar cargos. Visualizadores têm acesso somente de leitura. A API aplica as permissões independentemente dos controles da interface.

## Hospedagem do backend no Render

O arquivo `render.yaml` configura o backend como um Web Service separado. No Render, crie um **Blueprint** apontando para este repositório e preencha as variáveis solicitadas:

- `DATABASE_URL`: URI PostgreSQL do Supabase.
- `SUPABASE_URL`: URL HTTPS do projeto Supabase.
- `SUPABASE_PUBLISHABLE_KEY`: chave publicável (ou anon) do projeto.
- `SUPABASE_SERVICE_ROLE_KEY`: chave de serviço, mantida somente nos segredos do Render.

O Render compila o TypeScript com `npm run build`, inicia com `npm start` e verifica a saúde em `/saude`. Após o primeiro deploy, copie a URL pública do serviço, por exemplo `https://netdocs-api.onrender.com`.

### Conectar o frontend no Vercel

Mantenha as chamadas do frontend no caminho relativo `/api`. Para que a sessão com cookies funcione sem depender de cookies de terceiros, configure um rewrite no Vercel para encaminhar essas chamadas ao Render. Crie ou atualize `vercel.json` na raiz:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://SUA-URL-DO-RENDER/api/:path*"
    }
  ]
}
```

Substitua `SUA-URL-DO-RENDER` pelo domínio exato gerado no Render, sem barra final, e faça novo deploy do frontend no Vercel. Configure também o domínio público do frontend em **Authentication → URL Configuration** no Supabase, caso o fluxo de e-mail utilize redirecionamentos.

Não coloque `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` nem outras chaves privadas nas variáveis `VITE_*` ou no projeto do frontend. A URL `/saude` do Render pode ser usada para confirmar que o serviço está ativo; `/teste` verifica também a conexão com o banco.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
