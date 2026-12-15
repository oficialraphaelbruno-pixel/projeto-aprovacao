# BACKLOG

## Bloqueios externos (precisam do usuário)
1. Secret CLOUDFLARE_API_TOKEN no GitHub → deploy automático a cada push.
2. Decidir se o provedor Google (padrão do Neon Auth) deve ser removido — já bloqueado pela allowlist de e-mails no backend.
3. `OPENAI_API_KEY` como secret do Worker → validar Mentor/gerações com a API real; ajustar preços dos modelos no painel.
4. Definir a senha da conta (Esqueci minha senha na tela de login).
5. Apostilas: rodar `npm run import:pdfs` no computador (ou conectar o computador a uma sessão), depois `npm run embed`.
6. Conferir gabaritos DEFINITIVOS (pós-recurso) das 4 provas importadas e reimportar; importar Provas A/C do BB 2023 e provas de TI.
7. Anexar imagens às 5 questões em rascunho (exige armazenamento de objetos ou embutir SVG).

## Melhorias planejadas
- Visualizador do PDF original: exige armazenamento de objetos. Opções: Neon Object Storage em projeto auxiliar numa região suportada (us-east-1) ou R2 (exige faturamento — só com autorização). Hoje o leitor mostra o texto extraído por página.
- Preferências de notificação/push para revisões (Web Push) e lembretes.
- Importação automática de atualidades (RSS do Banco Central/Febraban) com curadoria.
- Questões com imagens (`question_images`) no importador de provas.
- Revisão de tópicos agendada automaticamente ao marcar “Revisado” na trilha.
- Resumo de conversa por IA econômica a cada N mensagens (hoje: resumo algorítmico).
- Testes de UI automatizados no CI (Playwright) e testes no workerd (`@cloudflare/vitest-pool-workers`).

## Área de Idiomas (pedido do usuário, 12/12/2026) — base do INGLÊS entregue em 13/12/2026
Regra para todos os idiomas: unidades de Esportes e futebol, Finanças e investimentos, Gírias e expressões, e a lição de leitura de números (feito no inglês em 13/12/2026).
Próximos passos: mais lições B1, diálogos originais “estilo cena de filme”, espanhol (manutenção) e alemão A1 (números, cumprimentos).
Objetivo: inglês (nível básico → foco em escrita, leitura e fala), alemão básico (números, palavras, frases), espanhol de manutenção (já médio/avançado).
Aprender por jogos, frases curtas e situações do dia a dia, em vez de videoaulas longas.
- **Estrutura**: reaproveitar o multiconcurso como uma área à parte, com `kind = 'idioma'` (abas Inglês / Alemão / Espanhol). Nada se mistura com as matérias dos concursos.
- **Trilha por níveis (CEFR A1→B2)**:
  - Conteúdo: números, vocabulário por tema, frases úteis, conjugação de verbos e regras de gramática com exemplos.
  - Atividades geradas pela IA e revisadas antes de publicar (`origin = 'ai'`).
- **Repetição espaçada (FSRS)** de palavras e frases, com os jogos atuais da Arena adaptados:
  - memória
  - combinar palavra com tradução
  - completar a lacuna
  - ordenar a frase
  - verdadeiro ou falso
  - ditado
- **Desafio de fala** (o usuário aperta um botão e fala a frase mostrada):
  1. Gravar o áudio no navegador (MediaRecorder).
  2. Transcrever com a OpenAI (`gpt-4o-mini-transcribe`, ~US$ 0,003 por minuto). O reconhecimento de voz gratuito do Chrome fica como alternativa.
  3. Calcular a nota algoritmicamente, palavra por palavra (sem IA), destacando as palavras erradas.
  4. Ouvir a pronúncia certa com voz gerada pela OpenAI (`gpt-4o-mini-tts`), com áudio em cache para não pagar de novo.
- **Escrita**: o usuário escreve um texto curto e a IA corrige com explicação dos erros (mesmo fluxo da Redação), dentro do orçamento mensal.
- **Diálogos de filmes**:
  - Situações inspiradas em cenas conhecidas (ex.: uma conversa “estilo Shrek”), mas com falas ORIGINAIS escritas para o app.
  - Não copiar roteiros nem falas protegidas por direitos autorais, e não inventar falas atribuindo-as aos filmes.
- **Custo**: R$ 0 de infraestrutura; só o consumo de IA, controlado pelo orçamento mensal que já existe.

## Vendas
- Liberação automática da conversa por voz após pagamento: exige a API do BTG Empresas (cobrança Pix/link + webhook de confirmação) com credenciais do titular. Hoje: link de pagamento configurável + liberação manual no painel.
- Cadastro self-service com pagamento, planos e página de vendas.
