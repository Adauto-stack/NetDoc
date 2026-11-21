# React + TypeScript + Vite

## Autenticação e configuração de usuários

A autenticação usa o Supabase Auth; os perfis e cargos do NetDocs ficam no PostgreSQL. Aplique `backend/sql/migrations/001_authentication.sql` e `backend/sql/migrations/003_session_inactivity.sql` no SQL Editor do projeto Supabase antes de iniciar ou atualizar o backend com autenticação.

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
2. Em **Authentication → Email Templates**, configure os modelos de confirmação de cadastro e recuperação de senha para exibir `{{ .Token }}`. O sistema aceita códigos numéricos de oito dígitos, conforme o template do Supabase. O login normal valida diretamente a senha e não envia código por e-mail.
3. Configure um SMTP próprio em **Authentication → SMTP Settings** para que os e-mails cheguem aos usuários em produção; o envio padrão do Supabase pode ter restrições de destinatário e volume.
4. Inicie a aplicação. O botão **Criar conta** fica sempre disponível. A primeira pessoa a concluir o cadastro quando não há Administrador da Rede será promovida a esse cargo. Cadastros públicos posteriores recebem o cargo Visualizador, podendo consultar o sistema; um Administrador da Rede poderá promovê-los na área Usuários. A conta só é criada no NetDocs depois da confirmação do e-mail.

As sessões encerram após 14 dias sem atividade autenticada. O usuário pode entrar novamente com e-mail e senha; a sessão será renovada sem código por e-mail. O navegador local lembra apenas nome, e-mail e data da última atividade (nunca senha ou tokens); **Trocar conta** remove esse cartão deste navegador. O fluxo **Esqueceu a senha?** continua enviando código de recuperação.

Se o cadastro retornar que o Supabase não conseguiu enviar o e-mail de confirmação, confira em **Authentication → SMTP Settings** se o SMTP do Resend está habilitado e preenchido com os dados corretos, se o domínio do remetente está verificado no Resend e se o endereço de remetente configurado pertence a esse domínio. Consulte também **Authentication → Logs** no Supabase. Não repita o cadastro imediatamente: verifique primeiro se a conta já apareceu em **Authentication → Users**; se estiver criada, use o fluxo apropriado para reenviar o código ou confirmar a conta em vez de criar outra.

Os cargos internos são `administrador`, `gerente` e `visualizador`; na interface aparecem como **Administrador da Rede**, **Técnico da Rede** e **Visualizador**. Técnicos da Rede podem alterar os cadastros de infraestrutura, mas só Administradores da Rede podem criar usuários ou alterar cargos. Visualizadores têm acesso somente de leitura. A API aplica as permissões independentemente dos controles da interface.

## Relatórios e versões

Os relatórios consultam os registros PostgreSQL atuais. A seção usa indicadores consolidados em vez do antigo gráfico de evolução, pois o banco não guarda histórico temporal de cadastro. Testes de certificação também são lidos e gravados em `testes_certificacao`; somente resultados cadastrados aparecem nos relatórios.

Para habilitar as versões de arquivos, aplique `backend/sql/migrations/002_relatorios_versoes.sql` no SQL Editor do Supabase, depois da migration de autenticação. Ela cria as tabelas privadas `relatorios_versoes` e `relatorios_salvos`, habilita RLS sem conceder acesso direto às roles `anon`/`authenticated`, habilita `pg_cron` e agenda a limpeza diária para 03:15 UTC. A API Node usa conexão PostgreSQL privada e aplica as permissões do NetDocs.

Administradores da Rede e Técnicos da Rede podem gerar versões, editar título/observação e excluir versões. A edição não modifica os bytes do arquivo histórico. Todos os usuários autenticados podem baixar e salvar versões; a lista **Salvos** é específica por usuário. A versão mais recente de cada documento não expira. Quando uma versão nova é gerada, a anterior passa a expirar em 30 dias. Uma versão salva por pelo menos um usuário não é apagada; quando o último usuário a remove dos salvos, o prazo de 30 dias recomeça se já existir uma versão posterior.

As versões guardam o arquivo binário no PostgreSQL; versões expiradas são removidas diariamente pelo job do Supabase Cron. A migration precisa ser aplicada no banco de produção antes do deploy da API, ou as rotas de relatórios retornarão erro até as tabelas e o agendamento existirem.

O esquema atual não guarda fabricante de switch, observações dos pontos/laudos, anexos originais de certificação ou versões específicas de normas. Esses itens são identificados como não informados; o relatório não os inventa nem afirma conformidade técnica sem evidência.

## Hospedagem do backend no Render

O arquivo `render.yaml` configura o backend como um Web Service separado. No Render, crie um **Blueprint** apontando para este repositório e preencha as variáveis solicitadas:

- `DATABASE_URL`: URI PostgreSQL do Supabase.
- `SUPABASE_URL`: URL HTTPS do projeto Supabase.
- `SUPABASE_PUBLISHABLE_KEY`: chave publicável (ou anon) do projeto.
- `SUPABASE_SERVICE_ROLE_KEY`: chave de serviço, mantida somente nos segredos do Render.

O Render compila o TypeScript com `npm run build`, inicia com `npm start` e verifica a saúde em `/saude`. Após o primeiro deploy, copie a URL pública do serviço, por exemplo `https://netdocs-api.onrender.com`.

### Conectar o frontend no Vercel

O `vercel.json` na raiz encaminha as chamadas `/api/*` para o backend no Render. Se o domínio do serviço mudar, atualize o destino nesse arquivo e faça um novo deploy do frontend. Esse proxy mantém a sessão com cookies sob o domínio do frontend, sem depender de cookies de terceiros. Configure também o domínio público do frontend em **Authentication → URL Configuration** no Supabase, caso o fluxo de e-mail utilize redirecionamentos.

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
