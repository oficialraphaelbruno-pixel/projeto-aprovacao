# Custos e limites gratuitos

**Meta: custo fixo mensal de infraestrutura = R$ 0,00.** Única despesa variável: OpenAI, limitada pelo teto configurado no app (padrão R$ 20/mês).
Valores de planos mudam — confira sempre as páginas oficiais antes de decisões: developers.cloudflare.com/workers/platform/limits, /pricing; neon.com/pricing.

| Provedor | Plano | Limites relevantes (conferir na fonte) | Cobrança automática? |
|---|---|---|---|
| Cloudflare Workers | Free | 100 mil requisições/dia; 10 ms CPU por invocação; limite de subrequisições por invocação; script até 3 MB (atual ~310 KB gzip); assets estáticos sem custo | Não — no Free, excedentes são bloqueados, não cobrados |
| Cloudflare Rate Limiting (binding) | incluso | contadores por chave | Não |
| Neon | Free | 0,5 GB de armazenamento por projeto; horas de compute mensais limitadas; scale-to-zero; Managed Better Auth incluso | Não — Free não exige cartão |
| GitHub | Free | repositório privado | Não |
| OpenAI | pago por uso | preços por modelo (editáveis em Sistema → Preços) | Sim — controlado pelo orçamento do app + recomenda-se limite também no painel da OpenAI |

**Não utilizados (para não gerar custo):** Cloudflare R2 (exige ativar faturamento), Hyperdrive (desnecessário com driver HTTP), Workers Paid,
Neon Object Storage (indisponível em sa-east-1; criar outro projeto só para isso fica no BACKLOG, mediante decisão).

## Estratégias de economia implementadas
- Frontend estático (assets não contam CPU do Worker); módulos sob demanda (gráficos, KaTeX, pdf.js, jogos).
- SQL agregado (CTEs) e instruções únicas para orçamento; caches por isolate; paginação no banco de questões; `cache-control` em conteúdo de referência.
- IA só onde há compreensão/geração: correção, juros, FSRS, XP, estatísticas, rotação de frases e seleção de questões são algorítmicos.
- RAG com no máximo 5–8 trechos; histórico de chat limitado a 6 mensagens + memória estruturada; `reasoning.effort = low`; teto de tokens de saída.
- Cache/reuso: `ai_generated_contents` (flashcards, questões, resumos, mapas), explicações por questão, deduplicação por hash de cartões e questões.
- Embeddings `text-embedding-3-small` gerados uma única vez por trecho, localmente (`npm run embed`, com estimativa `--dry-run`).
- Orçamento: reserva atômica antes da chamada, liquidação com uso real, bloqueio preventivo ao atingir o teto; alertas de 50/70/85/95%.

## Central de Consumo e Custos (admin)
Mostra: custo de IA diário/semanal/mensal, por modelo e por funcionalidade, tokens de entrada/saída, projeção do mês, uso do banco (pg_database_size),
quantidade de PDFs/páginas/trechos/embeddings, requisições da API por dia (contador próprio) e alertas.
Os contadores são **estimativas do próprio app**, não dados oficiais dos provedores.
