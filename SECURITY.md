# Segurança

| Controle | Implementação |
|---|---|
| Autenticação | Neon Managed Better Auth; senha com hash no provedor; sessão HttpOnly; JWT EdDSA (15 min) validado por JWKS (`worker/lib/auth.ts`) |
| Cadastro público | Desativado no Neon Auth (`disable_sign_up = true`); proxy só permite rotas de login/sessão/senha |
| Força bruta | Rate limit nativo (AUTH_LIMITER 10/min por IP) + bloqueio de 15 min após 5 falhas por IP e por e-mail (`login_attempts`) + auditoria |
| Autorização | Todas as rotas exigem JWT; dados filtrados por `user_id`; rotas `/api/admin/*` exigem papel admin (primeiro usuário ou `ADMIN_EMAILS`) |
| Rate limiting | API_LIMITER (120/min por IP), AI_LIMITER (12/min por usuário) |
| SQL injection | Somente consultas parametrizadas (Drizzle `sql` template); identificadores via `sql.identifier` |
| XSS | Renderizador de markdown próprio gera elementos React (sem HTML bruto); KaTeX com `trust: false`; CSP em `public/_headers` |
| CSRF | API usa Bearer token (não cookie); mutações de origem diferente são rejeitadas; cookie de sessão só em `/api/auth` (SameSite do provedor) |
| Cabeçalhos | `secureHeaders` (Hono), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, CSP |
| Prompt injection | Trechos e textos do usuário delimitados e declarados como dados; ferramentas com esquema estrito + Zod; ações sempre no escopo do usuário autenticado |
| Uploads | Upload web extrai texto no navegador; o arquivo não vai ao servidor. Validação de tipo/tamanho, hash SHA-256, limites de lote (25 páginas/60 KB por página) |
| Segredos | Cloudflare Secrets (`wrangler secret put`), `.env`/`.dev.vars` gitignored; nada sensível no frontend |
| Auditoria | `audit_logs` (login, alterações de configuração da IA, materiais, exportação), `system_errors` |
| Direitos autorais | `*.pdf` no .gitignore; PDFs não são publicados |

Segredos necessários no Worker: `DATABASE_URL`, `OPENAI_API_KEY`, opcional `ADMIN_EMAILS`. Variável pública: `NEON_AUTH_URL`.
