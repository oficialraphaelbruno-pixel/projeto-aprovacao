# Banco de dados (Neon PostgreSQL 17 + pgvector)

- Projeto Neon: `projeto-aprovacao-db` (região aws-sa-east-1), banco `aprovacao`.
- Branches: `production` (padrão) e `dev` (testes de integração).
- Schema: `database/schema.ts` (Drizzle) → migrations versionadas em `database/migrations/` (`npm run db:generate`, `npm run db:migrate`).
- Extensões: `vector`, `pg_trgm`. Auth: schema `neon_auth` (gerenciado pela Neon).
- Seeds idempotentes: `npm run db:seed` (disciplinas/tópicos, 50 frases, glossário, fórmulas, jogos e conteúdo dos jogos, conquistas, concursos de referência, modelos de IA).

## Grupos de tabelas (≈ 95)
- **Usuário:** users, profiles, user_preferences, user_goals, system_settings, user_sessions, login_attempts
- **Concursos e materiais:** institutions, exams, exam_positions, exam_notices, exam_papers, subjects, topics, subtopics, study_materials, document_pages, document_chunks (tsvector gerado + GIN), document_embeddings (vector(1536) + HNSW cosine), source_references
- **Questões:** questions (origin official|ai|manual, content_hash único), question_options, question_images, answer_keys (definitivo, alterações, anulação, validação), question_attempts, question_favorites, question_comments, question_categories, question_explanations
- **Simulados:** simulations, simulation_questions, simulation_sessions, simulation_answers, simulation_results, simulation_reports
- **Memorização:** flashcard_decks, flashcards (campos FSRS), flashcard_reviews, review_schedule (FSRS genérico: questão/fórmula/termo/tópico), review_sessions, error_notebook, error_categories, memory_performance
- **Planejamento:** study_plans, study_cycles, study_sessions, study_goals, user_progress, subject_performance, topic_performance, study_statistics, daily_tasks
- **Gamificação:** games, game_questions, game_sessions, game_results, achievements, user_achievements, user_levels, xp_transactions, motivational_quotes
- **IA:** chat_conversations, chat_messages, ai_generated_contents (cache), ai_usage_logs, ai_models, ai_settings (singleton), ai_budget_ledger, ai_tool_executions
- **Complementares:** financial_glossary, financial_formulas, financial_news, mind_maps, study_summaries, personal_notes, essays, essay_reviews
- **Administração:** processing_jobs, import_logs, audit_logs, system_errors, storage_usage, resource_usage, usage_alerts

## Multiconcurso
- `contests` (slug, nome, cargo, banca, data da prova, tema/logo, informações do edital).
- `contest_id` (FK, `on delete cascade`) nas tabelas de conteúdo e de atividade por concurso; `profiles.active_contest_id` guarda o concurso ativo.
- Migrations `0001_contests` (cria e associa os dados existentes ao Banco do Brasil) e `0002_game_sessions_contest`.
- Questões herdam o concurso pela disciplina (`questions.subject_id → subjects.contest_id`).

## Integridade e acesso
Chaves estrangeiras com `on delete cascade/set null`, `unique` para deduplicação (hashes), `check` para domínios, índices por `(user_id, data)`.
Controle de acesso aplicado na API: toda consulta de dados pessoais filtra por `user_id` do JWT (testado em `tests/api.test.ts`).
PDFs nunca são armazenados como binário: só metadados, texto por página e trechos.

## Backup e exportação
- Exportação JSON completa dos dados do usuário: Configurações → “Exportar meus dados” (`GET /api/admin/export`).
- Neon: restauração point-in-time dentro da janela do plano Free; branches para cópias de segurança antes de migrations grandes.
