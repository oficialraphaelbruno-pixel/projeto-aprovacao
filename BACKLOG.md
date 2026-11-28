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
