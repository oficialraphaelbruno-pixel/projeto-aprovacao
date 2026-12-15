# PROGRESS — estado real (atualizado em 28/11/2026)

Legenda: ✅ implementado e testado · 🟡 implementado, validação parcial · ⛔ bloqueado (depende de acesso/credencial) · ⏳ pendente

## Fase 1 — Infraestrutura
| Item | Status | Evidência / observação |
|---|---|---|
| Neon: projeto `projeto-aprovacao-db` (sa-east-1), PG17, pgvector, pg_trgm | ✅ | criado via MCP; independente dos demais projetos |
| Branches `production` e `dev` | ✅ | `dev` usado nos testes de integração |
| Migrations versionadas + seed idempotente | ✅ | `database/migrations/0000_init.sql`; seed nos dois branches |
| Neon Managed Better Auth, cadastro público desativado | ✅ | proxy testado contra o provedor real (401/429/rotas bloqueadas) |
| Cloudflare: Worker publicado em https://projeto-aprovacao.projeto-aprovacao.workers.dev | ✅ | validado no runtime real: health/DB, SPA, 401 sem token, cadastro bloqueado, login via Neon Auth (origem confiável), CSP |
| GitHub: repositório privado `oficialraphaelbruno-pixel/projeto-aprovacao` + CI | ✅ | push realizado; CI com deploy automático (requer secret CLOUDFLARE_API_TOKEN no GitHub) |
| Deploy automático | 🟡 | via GitHub Actions; aguarda o secret CLOUDFLARE_API_TOKEN no repositório |
| Identidade visual (cores, logo, ícones PWA, claro/escuro) | ✅ | screenshots desktop/mobile validados |

## Fase 2 — Base educacional
| Item | Status | Observação |
|---|---|---|
| Disciplinas e conteúdo programático (8 disciplinas, 88 tópicos) | ✅ | edital BB 2023 — conferir com o próximo edital |
| Biblioteca (lista, busca textual, leitor por página) | ✅ | testado com PDF sintético no branch dev |
| Importador local de PDFs (hash, dedupe, checkpoint, OCR opcional, classificação) | ✅ | testado: importação + reexecução ignorando duplicado |
| Upload pela interface (pdf.js no navegador) + tarefas | 🟡 | UI e endpoints prontos; não testado com PDF real no navegador |
| Apostilas do usuário (18 PDFs) | ⛔ | arquivos estão no computador do usuário; sessão em nuvem sem acesso |
| Pesquisa vetorial (pgvector HNSW) + fusão RRF | 🟡 | implementada; ativa quando houver embeddings + chave OpenAI |
| Importador de provas oficiais (validação automática + manual) | ✅ | script e formato prontos; validações testadas por tipo |
| Provas anteriores BB/Caixa importadas | ✅ | 260 questões oficiais (BB 2023, BB 2021, Caixa 2024, Caixa 2021); 255 ativas, 5 em rascunho (figuras); gabaritos preliminares oficiais — ver SOURCES.md |

## Fase 3 — Inteligência artificial
| Item | Status | Observação |
|---|---|---|
| Cliente Responses API (streaming, function calling, structured outputs), embeddings | 🟡 | testado com OpenAI simulada; **não testado com a API real** (sem chave) |
| Mentor IA (RAG + memória educacional + 20 ferramentas com ações reais) | 🟡 | teste de integração: ferramenta `createStudySession` executada e persistida via SSE |
| Chatbot flutuante + página do Mentor + histórico | ✅ | UI validada; erro controlado sem chave |
| Geração de flashcards, questões (marcadas IA), resumos, mapas, explicações, correção de redação | 🟡 | código + cache; depende da chave para validação real |
| Orçamento mensal (reserva atômica, bloqueio, liquidação) | ✅ | teste de integração dedicado |

## Fase 4 — Aprendizagem ativa
Banco de questões (filtros, favoritos, anotações, correção no servidor) ✅ · Simulados (completo BB, adaptativo, erros, mini, personalizado, oficial) ✅ ·
Caderno de erros (categorias, notas, simulado dos erros) ✅ · Revisão FSRS unificada + calendário ✅ · Flashcards CRUD ✅ · Planejamento/ciclo/sessão guiada ✅ ·
Metas ✅ · Central de fórmulas + 5 calculadoras ✅ (Price conferido: R$ 100 mil, 1% a.m., 12× = R$ 8.884,88).

## Fase 5 — Gamificação
XP no servidor, níveis, sequência, 13 conquistas, missões diárias/semanais ✅ · 12 jogos jogáveis com resultados salvos e erros → revisão ✅ (fluxo completo testado em 1 jogo; todos renderizam).

## Fase 6 — Módulos avançados
Mapas mentais 🟡 (IA) · Redação 🟡 (IA) · Glossário (79 termos) ✅ · Atualidades ✅ (cadastro manual com fonte; vazio até o primeiro registro) ·
Analytics + Índice de preparação ✅ · Raio-X da banca ✅ (aguarda questões oficiais) · Central de Consumo e Custos + alertas 50/70/85/95% ✅ · Pomodoro/modo foco ✅ · PWA ✅.

## Fase 7 — Validação
- Testes: 42 automatizados (isolamento entre áreas, parsers de notícias, inglês com OpenAI simulada) (unitários + integração com Neon dev + proxy de auth real + Mentor com OpenAI simulada) — todos passando.
- Playwright: 27 rotas renderizadas sem erros de console (desktop) + 3 no iPhone 13; fluxos de jogo, revisão, Pomodoro, calculadora, chat e busca.
- Runtime real do Cloudflare: ✅ validado após o deploy.
- Deploy de produção: ✅ (variante com frontend embutido nesta sessão; CI usa Static Assets).

## Fase 8 — Multiconcurso
- Tabela `contests` + `contest_id` em disciplinas, provas, materiais, simulados, baralhos, planos, sessões, conversas, glossário, fórmulas, jogos, resumos, mapas, notas, redações e atualidades ✅
- Concursos: **Banco do Brasil — Escriturário** (padrão) e **Prefeitura de Santa Luzia/MG — Analista Administrativo** (COTEC/FADENOR, prova 14/03/2027) ✅
- Tela de escolha após o login + abas “Bancário | Prefeitura” no topo; tema/logo por concurso; concurso ativo salvo no perfil ✅
- Isolamento: cada concurso vê só as próprias disciplinas, questões, materiais, revisões, Mentor (RAG) e estatísticas do painel. XP/nível/sequência são globais (do estudante) ✅
- Santa Luzia: 5 disciplinas do edital com pesos e 32 tópicos de Conhecimentos Específicos, glossário de Administração Pública, jogos próprios. Sem questões/materiais até a importação das apostilas ⏳
- “Por que eu quero passar?”: 40 frases de impacto (dor: renda incerta, CLT insegura, projetos parados) girando a cada 12 s, com pausa/navegação e lembrete dos seus porquês; 5 frases sobre estabilidade do servidor só na Prefeitura ✅
- Novidades do concurso (Atualidades + aviso no painel): ao abrir, busca (cache de 30 min) a página oficial da COTEC e o RSS do Google Notícias; filtra por concurso, descarta homônimos e marca “Novo” ✅

## Fase 9 — Área de Idiomas: Inglês (base)
- Terceira aba “Inglês” (contest kind `idioma`), isolada dos concursos; menu adaptado (sem edital/simulados/provas) ✅
- Curso: 6 unidades e 28 lições curtas (explicação, pontos-chave, exemplos com áudio, dica) guardadas em `topics.lesson` (migration 0006) ✅
- Vocabulário: 125 palavras com tradução e exemplo; ~400 exercícios (tradução, “como se diz”, complete a frase, V/F, falsos cognatos) ✅
- Jogos novos: Fale a Frase (microfone → transcrição OpenAI → nota algorítmica por palavra), Monte a Frase, Ouça e Escreva (voz do navegador, grátis), Números em Inglês (procedural) ✅
- Escrita com correção pela IA (erros explicados em português, texto corrigido, nível CEFR) e Professor IA no chat ✅
- Painel: progresso = 40% lições + 30% acerto nos exercícios + 15% retenção + 15% constância; recomendações próprias ✅
- Inglês: unidade “Esportes e futebol” (5 lições: vocabulário, placares/estatísticas, regras, narração, outros esportes) e lição “Como ler números”; Números em Inglês agora inclui ordinais, anos e placares ✅
- Inglês: unidades “Finanças e investimentos” (5 lições) e “Gírias e inglês das ruas” (6 lições: fala rápida, gírias do dia a dia, internet/séries, rua/ação/dinheiro, linguagem forte para reconhecer, expressões idiomáticas) ✅

## Fase 10 — Multiusuário, Coreano, nivelamento e conversa por voz
- Usuários convidados (painel “Usuários e acessos”): áreas por pessoa, teto de IA por mês, suspensão, nova senha, recursos extras ✅
- Coreano (6 unidades, 23 lições com Hangul + romanização + áudio): Hangul, fundamentos, gramática, vocabulário/compras, K-dramas/K-pop/filmes, gírias; Números em Coreano (sino-coreano × nativo) ✅
- Teste de nivelamento (inglês 20 itens A1–B2, coreano 15 itens A1–B1), correção algorítmica, trilha da próxima lição pelo nível ✅
- Conversa por voz com IA (role-play com cenas, correção gentil a cada fala, feedback final) — recurso pago por usuário ✅
