# PROJETO APROVAÇÃO
**Estude com estratégia. Conquiste seu futuro.**

Plataforma privada e completa de preparação para o concurso de Escriturário do **Banco do Brasil**, usando também provas da **Caixa** (Cesgranrio):
professor particular (Mentor IA com ações reais), treinador de memorização (FSRS), banco de questões, simulados, mentor de estudos, organizador de revisões e analista de desempenho.

**Infraestrutura:** Cloudflare Workers Free · Neon Free (PostgreSQL + pgvector + Managed Better Auth) · GitHub Free · OpenAI API (uso controlado).
**Custo fixo mensal: R$ 0,00.**

## Stack
React 19 + TypeScript + Vite + Tailwind CSS 4 + componentes estilo shadcn/ui (Radix) + Lucide + Recharts + KaTeX + TanStack Query + React Hook Form + Zod ·
Hono no Cloudflare Workers · Drizzle ORM + Neon serverless driver (HTTP) · ts-fsrs · jose.

Por que não Next.js: o app é uma SPA privada atrás de login; React + Vite + Hono gera um Worker de ~310 KB gzip e entrega o frontend como
arquivos estáticos (Workers Static Assets, sem CPU do Worker), o que se encaixa melhor nos limites do plano gratuito. Ver ARCHITECTURE.md.

## Módulos
Dashboard inteligente · Por que eu quero passar? · 50 frases motivacionais (rotação diária) · Trilhas e conteúdo programático · Biblioteca digital (busca e leitura) ·
Banco de questões (oficiais × IA) · Provas anteriores · Simulados oficiais, adaptativos, personalizados, minissimulados e “questões que mais erro” · Caderno de erros ·
Flashcards + revisão espaçada FSRS + calendário · Planejamento, ciclo de estudos e sessão personalizada · Pomodoro e modo foco · Metas e missões diárias/semanais ·
Mentor IA (RAG + 20 ferramentas) + chatbot flutuante · Resumos e mapas mentais · Glossário bancário · Central de fórmulas + calculadoras financeiras ·
Central de redação com correção por IA · Atualidades · Raio-X da banca + ranking de incidência · Analytics + Índice de preparação · Gamificação (XP, níveis, conquistas) ·
Arena do Conhecimento (12 jogos) · Painel administrativo · Central de Consumo e Custos · Orçamento da OpenAI · Modo claro/escuro · Mobile + PWA.

## Começando
```bash
npm install
cp .env.example .env && cp .env.example .dev.vars   # preencha os valores
npm run db:migrate && npm run db:seed
npm run dev:worker   # API em :8787
npm run dev          # frontend em :5173 (proxy /api → :8787)
```
Deploy e configuração completa: **DEPLOYMENT.md**. Estado atual: **PROGRESS.md**.

## Documentação
CLAUDE.md · ARCHITECTURE.md · DATABASE.md · SECURITY.md · COSTS.md · STUDY-METHODOLOGY.md · SOURCES.md · DEPLOYMENT.md · PROGRESS.md · BACKLOG.md · docs/
