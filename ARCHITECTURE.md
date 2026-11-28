# Arquitetura

```
Navegador (React SPA, PWA)
  │  arquivos estáticos ──► Cloudflare Workers Static Assets (CDN, sem CPU do Worker)
  │  /api/*  (JWT Bearer) ─► Cloudflare Worker "projeto-aprovacao" (Hono)
  │                            ├─ /api/auth/* ─► proxy ─► Neon Managed Better Auth (cookie same-origin)
  │                            ├─ rotas REST (Zod, escopo por usuário, rate limit, auditoria)
  │                            ├─ Neon PostgreSQL 17 + pgvector  (driver HTTP serverless, sem conexão persistente)
  │                            └─ OpenAI Responses API / Embeddings (fetch, streaming SSE, orçamento no backend)
Máquina local (Claude Code / Node) ─► scripts/ (PDF, OCR, embeddings, provas) ─► Neon
```

## Decisões
| Tema | Escolha | Motivo |
|---|---|---|
| Framework | React + Vite + Hono (não Next.js) | SPA privada; bundle do Worker ~310 KB gzip; frontend 100% estático; menos CPU no plano Free |
| Banco | Neon serverless driver (HTTP) | Stateless por requisição, compatível com Workers sem pool; Hyperdrive não é necessário com HTTP e acrescentaria configuração |
| Auth | Neon Managed Better Auth + proxy same-origin | Hash de senha fora do Worker (limite de 10 ms CPU); cadastro público desativado; cookie no domínio do app (Safari/ITP) |
| Validação de sessão | JWT EdDSA (15 min) via JWKS + `jose` | Sem consulta ao banco por requisição; WebCrypto nativo |
| IA | Responses API via `fetch` | Sem SDK (bundle menor); `store: false`; reasoning effort baixo; structured outputs e function calling |
| RAG | `tsvector` (português) + `pgvector` HNSW, fusão RRF | Busca textual funciona mesmo sem embeddings/IA |
| Repetição espaçada | FSRS (`ts-fsrs`) no servidor | Algorítmico, sem IA; retenção configurável |
| Arquivos | Texto/metadados no Postgres; PDF fica com o usuário | Neon Object Storage não está disponível na região sa-east-1; R2 exige ativar faturamento (não autorizado). Ver BACKLOG |
| Processamento pesado | Local (scripts) + upload web com pdf.js no navegador | Workers Free não suporta OCR/PDF grande em uma requisição |

## Fluxo do Mentor IA
1. `POST /api/ai/chat` (SSE). 2. Rate limit + criação/validação da conversa. 3. Memória educacional compacta (desempenho, pontos fracos,
revisões pendentes, metas, simulados) — JSON de ~600 tokens. 4. Se a intenção não for uma ação, busca híbrida nos materiais (5 trechos).
5. Histórico seletivo (6 últimas mensagens) + resumo incremental. 6. Até 4 rodadas de streaming com function calling; cada ferramenta executa
ação real (`worker/lib/tools.ts`) e é registrada em `ai_tool_executions`. 7. Referências [n] enviadas ao cliente. 8. Persistência das mensagens.

## Controle de custos da IA
Antes de cada chamada: custo máximo estimado (entrada estimada + teto de saída) → **reserva atômica** no livro-razão mensal
(`ai_budget_ledger`, upsert condicional em uma instrução) → chamada → **liquidação** com o uso real retornado pela API + log (uma instrução).
Requisições simultâneas não ultrapassam o teto. Ao atingir o limite: 402 controlado; o restante da plataforma segue funcionando.
Cache: `ai_generated_contents` (mesmo tema + mesmos trechos = sem nova cobrança), explicações por questão, resumos e mapas salvos.

## Limites do Workers Free considerados
10 ms CPU/invocação, subrequisições limitadas por invocação (cada query HTTP ao Neon conta), 100 mil requisições/dia, 3 MB de script.
Mitigações: SQL agregado com CTEs (dashboard em 1 consulta + 3), caches por isolate (JWKS, config de IA, existência de embeddings),
orçamento em instruções únicas, jogos e calculadoras no navegador, gráficos/KaTeX/pdf.js carregados sob demanda.
