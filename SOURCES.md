# Fontes e referências

## Materiais do aluno (apostilas)
PDFs pessoais do usuário (não versionados): Código de Defesa do Consumidor, Estatuto da Pessoa com Deficiência, Ética, LGPD, Informática (geral, Excel,
Pragas Virtuais, Redes e Internet, Segurança da Informação, Windows 10, Word), Atualidades no Mercado Financeiro, Conhecimentos Bancários,
Língua Inglesa, Língua Portuguesa, Matemática Financeira, Matemática, Vendas e Negociação.
**Status:** ainda não importados — os arquivos estão no computador do usuário (ver PROGRESS.md e docs/IMPORTAR-PDFS.md).

## Edital e distribuição de questões
Distribuição usada nas trilhas/simulados: edital BB 2023 — Escriturário Agente Comercial (Cesgranrio): Língua Portuguesa 10, Língua Inglesa 5,
Matemática 5, Atualidades do Mercado Financeiro 5 (básicos, peso 1); Matemática Financeira 5, Conhecimentos Bancários 10, Informática 15,
Vendas e Negociação 15 (específicos, peso 1,5); 5 horas com redação. **Conferir contra o edital oficial vigente antes da prova** (dados de memória do modelo, pendentes de validação na fonte primária).

## Provas anteriores importadas (260 questões oficiais, Cesgranrio)
| Prova | Questões | Caderno | Gabarito | Status do gabarito |
|---|---|---|---|---|
| BB 2023 Escriturário Agente Comercial — Prova B, Gabarito 1 (23/04/2023) | 70 (2 rascunho) | [PDF](https://arquivos.qconcursos.com/prova/arquivo_prova/95912/cesgranrio-2023-banco-do-brasil-agente-comercial-prova-b-prova.pdf) | [PDF](https://arquivos.qconcursos.com/prova/arquivo_gabarito/95912/cesgranrio-2023-banco-do-brasil-agente-comercial-prova-b-gabarito.pdf) | preliminar oficial |
| BB 2021 Escriturário Agente Comercial — Prova A, Gabarito 1 (26/09/2021) | 70 (1 rascunho) | [PDF](https://noticiasdemogi.com.br/wp-content/uploads/2023/01/prova-gabarito-concurso-banco-do-brasil-2021-escriturario.pdf) | mesmo PDF | preliminar oficial |
| Caixa 2024 Técnico Bancário Novo — Prova 1, Gabarito 1 (26/05/2024) | 60 | [PDF](https://arquivos.qconcursos.com/prova/arquivo_prova/109980/cesgranrio-2024-caixa-tecnico-bancario-novo-prova.pdf) | [PDF](https://arquivos.qconcursos.com/prova/arquivo_gabarito/109980/cesgranrio-2024-caixa-tecnico-bancario-novo-gabarito.pdf) | preliminar oficial |
| Caixa 2021 Técnico Bancário Novo (31/10/2021) | 60 (2 rascunho) | [PDF](https://arquivos.qconcursos.com/prova/arquivo_prova/85531/cesgranrio-2021-caixa-tecnico-bancario-novo-prova.pdf) | [PDF](https://arquivos.qconcursos.com/prova/arquivo_gabarito/85531/cesgranrio-2021-caixa-tecnico-bancario-novo-gabarito.pdf) | oficial (definitivo não confirmado) |

Os PDFs são cópias dos documentos oficiais da Fundação Cesgranrio hospedadas por portais de concursos (o site da banca não estava acessível nesta sessão).
Gabaritos preliminares podem ter sofrido alterações/anulações após recursos — conferir com o gabarito definitivo da Cesgranrio e reimportar
(o importador atualiza sem duplicar). Exemplo verificado: na Prova **A** do BB 2023 (não importada), a Q1 mudou de E→B e a Q33 foi anulada.
Tópicos atribuídos por classificação automática por palavras-chave (`scripts/lib/topic-keywords.ts`), sem IA — pode haver imprecisões.
Questões que dependiam de figuras ou frações desenhadas foram importadas como rascunho (ocultas) para não exibir conteúdo incompleto.

## Prefeitura de Santa Luzia/MG — Analista Administrativo
- Página oficial do concurso (COTEC/FADENOR): https://cotec.fadenor.com.br/informacoes/36/ — edital, anexos (conteúdo programático, quadro de provas), cronograma.
- Dados usados: 24 vagas, vencimento R$ 3.809,85, taxa R$ 125,00, inscrições 17/12/2026–15/01/2027, prova objetiva 14/03/2027 (40 questões: Conhecimentos Específicos 15 × 4; Português 10 × 3; Raciocínio Lógico, Informática e Legislação Geral 5 × 2 cada) + redação.
- Logomarca: obtida da página oficial; usada só como identificação visual do perfil de estudos (sem vínculo com a Prefeitura).
- Nenhuma questão oficial da banca foi inventada; o banco de questões da Prefeitura começa vazio.

## Novidades automáticas dos concursos
- Página oficial da COTEC/FADENOR (documentos do concurso 36 — Santa Luzia) e RSS público do Google Notícias (buscas por BB escriturário, Caixa técnico bancário e Prefeitura de Santa Luzia/MG).
- Só manchete, fonte, data e link são exibidos; nada é reescrito por IA. Configuração em `worker/lib/contest-news.ts`.

## Conteúdo autoral do projeto
Glossário (79 termos), fórmulas (23), conteúdo dos jogos e 50 frases motivacionais foram redigidos para o projeto a partir de conceitos públicos do SFN
e da legislação (Lei 13.709/2018 – LGPD; Lei 8.078/1990 – CDC; Lei 9.613/1998 – lavagem de dinheiro; Súmula 297/STJ). Valores voláteis (ex.: limite do FGC) indicam “conferir norma vigente”.

## Documentação técnica consultada
Neon (Managed Better Auth SDK, JWT plugin, branches, Object Storage), Cloudflare Workers (limites, Static Assets, Rate Limiting), OpenAI Responses API, Drizzle, Hono.
