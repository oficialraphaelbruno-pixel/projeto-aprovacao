# Deploy (Cloudflare Workers Free + Neon Free)

## Já configurado
- Neon: projeto `projeto-aprovacao-db` (sa-east-1), branches `production` e `dev`, pgvector, migrations e seed aplicados nos dois branches,
  Neon Managed Better Auth com **cadastro público desativado**.
- `wrangler.jsonc`: Worker `projeto-aprovacao`, Static Assets (SPA), `run_worker_first` para `/api/*`, observability, rate limiting, `NEON_AUTH_URL`.

## Produção atual
- URL: **https://projeto-aprovacao.projeto-aprovacao.workers.dev** (subdomínio gratuito `projeto-aprovacao.workers.dev`).
- Secrets configurados: `DATABASE_URL` (branch production), `ADMIN_EMAILS`. Pendente: `OPENAI_API_KEY`.
- Neon Auth: domínio confiável = URL acima; localhost desativado em produção; cadastro público desativado.
- Acesso restrito: somente e-mails em `ALLOWED_EMAILS` (padrão: `ADMIN_EMAILS`) usam a API.

### Deploy a partir de ambientes com proxy (variante embutida)
Se o upload de Static Assets falhar com 401 (proxy que reescreve `Authorization`), publique a variante com o frontend embutido:
```bash
npm run build && node scripts/gen-embedded.mjs
npx wrangler deploy -c .local/wrangler.embedded.jsonc   # config gerada a partir de wrangler.jsonc, sem "assets"
```
O deploy padrão (GitHub Actions / Workers Builds) usa Static Assets.

## Passos para publicar
1. **Token do Cloudflare** com template *Edit Cloudflare Workers*, escopo **Account Resources → Include → (sua conta)**.
2. Subdomínio gratuito: Dashboard → Workers & Pages → definir `*.workers.dev` (uma vez).
3. Segredos:
   ```bash
   npx wrangler secret put DATABASE_URL     # string pooled do branch production
   npx wrangler secret put OPENAI_API_KEY
   npx wrangler secret put ADMIN_EMAILS     # opcional: seu e-mail
   ```
4. Publicar: `npm run deploy` (build Vite + `wrangler deploy`).
5. Neon Auth → domínios confiáveis: adicionar `https://projeto-aprovacao.<subdominio>.workers.dev`.
6. Criar seu usuário (cadastro público fica desativado): Neon Console → Auth → Users → Add user, e definir a senha pelo fluxo
   “Esqueci minha senha” na tela de login (ou criar o usuário com senha pelo console, se disponível).
7. Primeiro login → o primeiro usuário recebe papel **admin** automaticamente.

## Deploy automático (GitHub Actions — configurado)
`.github/workflows/ci.yml`: a cada push na `main`, roda typecheck, testes unitários, build e `wrangler deploy`.
Basta criar o secret **CLOUDFLARE_API_TOKEN** no GitHub: repositório → Settings → Secrets and variables → Actions → New repository secret.

## Alternativa: Workers Builds
Dashboard Cloudflare → Workers & Pages → `projeto-aprovacao` → Settings → Builds → Connect to GitHub → repositório `projeto-aprovacao`, branch `main`.
Build command: `npm ci && npm run build` · Deploy command: `npx wrangler deploy`. O CI do GitHub (`.github/workflows/ci.yml`) roda typecheck, testes unitários e build em cada push.

## Desenvolvimento local
```bash
cp .env.example .dev.vars   # DATABASE_URL (branch dev), NEON_AUTH_URL, OPENAI_API_KEY
npm run dev:worker          # wrangler dev — runtime workerd real
npm run dev                 # Vite em :5173 com proxy /api
```
Testes: `npm test` (integração usa `TEST_DATABASE_URL` → branch dev). Validação do bundle: `npx wrangler deploy --dry-run`.
