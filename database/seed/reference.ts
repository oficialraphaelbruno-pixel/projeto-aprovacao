/** Conteúdo de referência: fórmulas, conquistas, jogos, categorias de erro, concursos e modelos de IA. */

export const FORMULAS: Array<{ slug: string; name: string; category: string; latex: string; description: string; variables: Record<string, string>; example: string }> = [
  { slug: 'juros-simples', name: 'Juros simples', category: 'Juros', latex: 'J = C \\cdot i \\cdot n', description: 'Juros proporcionais ao capital, à taxa e ao tempo.', variables: { J: 'juros', C: 'capital', i: 'taxa por período', n: 'número de períodos' }, example: 'C = 1.000, i = 2% a.m., n = 5 → J = 100' },
  { slug: 'montante-simples', name: 'Montante (juros simples)', category: 'Juros', latex: 'M = C \\cdot (1 + i \\cdot n)', description: 'Montante acumulado no regime simples.', variables: { M: 'montante', C: 'capital', i: 'taxa', n: 'períodos' }, example: 'C = 1.000, i = 2% a.m., n = 5 → M = 1.100' },
  { slug: 'montante-composto', name: 'Montante (juros compostos)', category: 'Juros', latex: 'M = C \\cdot (1 + i)^{n}', description: 'Juros incorporados ao capital a cada período.', variables: { M: 'montante', C: 'capital', i: 'taxa', n: 'períodos' }, example: 'C = 1.000, i = 10% a.a., n = 2 → M = 1.210' },
  { slug: 'juros-compostos', name: 'Juros compostos', category: 'Juros', latex: 'J = C \\cdot \\left[(1 + i)^{n} - 1\\right]', description: 'Juros totais no regime composto.', variables: { J: 'juros', C: 'capital', i: 'taxa', n: 'períodos' }, example: 'C = 1.000, i = 10% a.a., n = 2 → J = 210' },
  { slug: 'taxa-equivalente', name: 'Taxas equivalentes (compostas)', category: 'Taxas', latex: '(1 + i_a) = (1 + i_m)^{12}', description: 'Converte taxas entre períodos no regime composto.', variables: { i_a: 'taxa anual', i_m: 'taxa mensal' }, example: '1% a.m. ≈ 12,68% a.a.' },
  { slug: 'taxa-proporcional', name: 'Taxa proporcional (simples)', category: 'Taxas', latex: 'i_a = 12 \\cdot i_m', description: 'Conversão linear de taxas, usada no regime simples e em taxas nominais.', variables: { i_a: 'taxa anual', i_m: 'taxa mensal' }, example: '2% a.m. = 24% a.a.' },
  { slug: 'taxa-real', name: 'Taxa real (Fisher)', category: 'Taxas', latex: '(1 + i_{ap}) = (1 + i_{r}) \\cdot (1 + \\pi)', description: 'Relaciona taxa aparente, taxa real e inflação.', variables: { i_ap: 'taxa aparente', i_r: 'taxa real', 'π': 'inflação' }, example: 'Aparente 10%, inflação 4% → real ≈ 5,77%' },
  { slug: 'desconto-comercial-simples', name: 'Desconto comercial simples (por fora)', category: 'Descontos', latex: 'D_c = N \\cdot d \\cdot n', description: 'Desconto calculado sobre o valor nominal.', variables: { D_c: 'desconto', N: 'valor nominal', d: 'taxa de desconto', n: 'períodos' }, example: 'N = 1.000, d = 3% a.m., n = 2 → D = 60' },
  { slug: 'desconto-racional-simples', name: 'Desconto racional simples (por dentro)', category: 'Descontos', latex: 'D_r = \\dfrac{N \\cdot i \\cdot n}{1 + i \\cdot n}', description: 'Desconto calculado sobre o valor atual.', variables: { D_r: 'desconto', N: 'valor nominal', i: 'taxa', n: 'períodos' }, example: 'N = 1.060, i = 3% a.m., n = 2 → D = 60' },
  { slug: 'desconto-racional-composto', name: 'Desconto racional composto', category: 'Descontos', latex: 'A = \\dfrac{N}{(1 + i)^{n}}', description: 'Valor atual de um título no regime composto.', variables: { A: 'valor atual', N: 'valor nominal', i: 'taxa', n: 'períodos' }, example: 'N = 1.210, i = 10%, n = 2 → A = 1.000' },
  { slug: 'price', name: 'Prestação (Tabela Price)', category: 'Amortização', latex: 'PMT = PV \\cdot \\dfrac{i(1 + i)^{n}}{(1 + i)^{n} - 1}', description: 'Prestação constante do sistema francês.', variables: { PMT: 'prestação', PV: 'valor financiado', i: 'taxa', n: 'nº de prestações' }, example: 'PV = 10.000, i = 1% a.m., n = 12 → PMT ≈ 888,49' },
  { slug: 'sac-amortizacao', name: 'Amortização (SAC)', category: 'Amortização', latex: 'A = \\dfrac{PV}{n}', description: 'Amortização constante; os juros incidem sobre o saldo devedor.', variables: { A: 'amortização', PV: 'valor financiado', n: 'nº de prestações' }, example: 'PV = 12.000, n = 12 → A = 1.000' },
  { slug: 'sac-prestacao', name: 'Prestação k (SAC)', category: 'Amortização', latex: 'P_k = A + i \\cdot \\left[PV - (k-1)A\\right]', description: 'Prestação do período k no SAC.', variables: { P_k: 'prestação k', A: 'amortização', i: 'taxa', PV: 'valor financiado', k: 'período' }, example: 'PV = 12.000, n = 12, i = 1% → P1 = 1.120' },
  { slug: 'valor-presente-serie', name: 'Valor presente de uma série uniforme', category: 'Rendas', latex: 'PV = PMT \\cdot \\dfrac{1 - (1 + i)^{-n}}{i}', description: 'Valor atual de pagamentos iguais e postecipados.', variables: { PV: 'valor presente', PMT: 'parcela', i: 'taxa', n: 'períodos' }, example: 'PMT = 100, i = 1%, n = 12 → PV ≈ 1.125,51' },
  { slug: 'valor-futuro-serie', name: 'Valor futuro de uma série uniforme', category: 'Rendas', latex: 'FV = PMT \\cdot \\dfrac{(1 + i)^{n} - 1}{i}', description: 'Montante acumulado com depósitos iguais.', variables: { FV: 'valor futuro', PMT: 'depósito', i: 'taxa', n: 'períodos' }, example: 'PMT = 100, i = 1%, n = 12 → FV ≈ 1.268,25' },
  { slug: 'vpl', name: 'Valor presente líquido', category: 'Análise de investimentos', latex: 'VPL = -I_0 + \\sum_{t=1}^{n} \\dfrac{FC_t}{(1 + i)^{t}}', description: 'Viável quando VPL > 0 à taxa mínima de atratividade.', variables: { I_0: 'investimento inicial', FC_t: 'fluxo no período t', i: 'TMA' }, example: 'I0 = 1.000, FC1 = 1.210, i = 10% → VPL = 100' },
  { slug: 'porcentagem', name: 'Porcentagem', category: 'Matemática básica', latex: 'p\\% \\text{ de } x = \\dfrac{p}{100} \\cdot x', description: 'Cálculo de parte percentual.', variables: { p: 'percentual', x: 'valor base' }, example: '15% de 200 = 30' },
  { slug: 'aumentos-sucessivos', name: 'Aumentos e descontos sucessivos', category: 'Matemática básica', latex: 'V_f = V_i \\cdot (1 \\pm i_1)(1 \\pm i_2)\\cdots', description: 'Fatores multiplicativos para variações percentuais encadeadas.', variables: { V_f: 'valor final', V_i: 'valor inicial', i_k: 'variações' }, example: '+10% e −10% → variação total de −1%' },
  { slug: 'pa-termo', name: 'Termo geral da PA', category: 'Progressões', latex: 'a_n = a_1 + (n - 1) r', description: 'Progressão aritmética.', variables: { a_n: 'termo n', a_1: 'primeiro termo', r: 'razão' }, example: 'a1 = 2, r = 3 → a10 = 29' },
  { slug: 'pg-termo', name: 'Termo geral da PG', category: 'Progressões', latex: 'a_n = a_1 \\cdot q^{n-1}', description: 'Progressão geométrica.', variables: { a_n: 'termo n', a_1: 'primeiro termo', q: 'razão' }, example: 'a1 = 3, q = 2 → a5 = 48' },
  { slug: 'combinacao', name: 'Combinação simples', category: 'Combinatória', latex: 'C_{n,p} = \\dfrac{n!}{p!(n-p)!}', description: 'Agrupamentos em que a ordem não importa.', variables: { n: 'total', p: 'escolhidos' }, example: 'C(5,2) = 10' },
  { slug: 'arranjo', name: 'Arranjo simples', category: 'Combinatória', latex: 'A_{n,p} = \\dfrac{n!}{(n-p)!}', description: 'Agrupamentos em que a ordem importa.', variables: { n: 'total', p: 'escolhidos' }, example: 'A(5,2) = 20' },
  { slug: 'probabilidade', name: 'Probabilidade clássica', category: 'Probabilidade', latex: 'P(E) = \\dfrac{n(E)}{n(\\Omega)}', description: 'Casos favoráveis sobre casos possíveis (equiprováveis).', variables: { 'n(E)': 'casos favoráveis', 'n(Ω)': 'casos possíveis' }, example: 'Par em um dado: 3/6 = 1/2' },
];

export const ACHIEVEMENTS = [
  { slug: 'primeira-questao', name: 'Primeiro passo', description: 'Responda sua primeira questão.', icon: 'footprints', xp: 20, criteria: { metric: 'questions', gte: 1 } },
  { slug: 'cem-questoes', name: 'Centena', description: 'Responda 100 questões.', icon: 'target', xp: 100, criteria: { metric: 'questions', gte: 100 } },
  { slug: 'mil-questoes', name: 'Milhar de ouro', description: 'Responda 1.000 questões.', icon: 'trophy', xp: 500, criteria: { metric: 'questions', gte: 1000 } },
  { slug: 'primeiro-simulado', name: 'Dia de prova', description: 'Conclua seu primeiro simulado.', icon: 'clipboard-check', xp: 50, criteria: { metric: 'simulations', gte: 1 } },
  { slug: 'dez-simulados', name: 'Maratonista', description: 'Conclua 10 simulados.', icon: 'medal', xp: 250, criteria: { metric: 'simulations', gte: 10 } },
  { slug: 'cinquenta-cards', name: 'Memória ativa', description: 'Revise 50 flashcards.', icon: 'brain', xp: 50, criteria: { metric: 'reviews', gte: 50 } },
  { slug: 'mil-cards', name: 'Memória de elefante', description: 'Revise 1.000 flashcards.', icon: 'sparkles', xp: 400, criteria: { metric: 'reviews', gte: 1000 } },
  { slug: 'sequencia-7', name: 'Semana impecável', description: 'Estude 7 dias seguidos.', icon: 'flame', xp: 150, criteria: { metric: 'streak', gte: 7 } },
  { slug: 'sequencia-30', name: 'Hábito formado', description: 'Estude 30 dias seguidos.', icon: 'flame-kindling', xp: 600, criteria: { metric: 'streak', gte: 30 } },
  { slug: 'pomodoro-10', name: 'Foco total', description: 'Conclua 10 sessões de foco.', icon: 'timer', xp: 80, criteria: { metric: 'focus_sessions', gte: 10 } },
  { slug: 'horas-50', name: '50 horas', description: 'Acumule 50 horas de estudo registradas.', icon: 'clock', xp: 300, criteria: { metric: 'minutes', gte: 3000 } },
  { slug: 'jogador', name: 'Arena aberta', description: 'Jogue 10 partidas na Arena do Conhecimento.', icon: 'gamepad-2', xp: 60, criteria: { metric: 'games', gte: 10 } },
  { slug: 'nivel-10', name: 'Nível 10', description: 'Alcance o nível 10.', icon: 'crown', xp: 200, criteria: { metric: 'level', gte: 10 } },
];

export const GAMES = [
  { slug: 'memoria-bancaria', name: 'Memória Bancária', mechanic: 'memory', description: 'Encontre os pares sigla ↔ significado no menor número de jogadas.' },
  { slug: 'quem-faz-o-que', name: 'Quem faz o quê?', mechanic: 'quiz', description: 'Associe cada atribuição ao órgão correto do Sistema Financeiro Nacional.' },
  { slug: 'desafio-das-siglas', name: 'Desafio das Siglas', mechanic: 'quiz', description: 'Qual o significado da sigla? Responda antes do tempo acabar.' },
  { slug: 'duelo-de-formulas', name: 'Duelo de Fórmulas', mechanic: 'quiz', description: 'Identifique a fórmula correta para cada situação de matemática financeira.' },
  { slug: 'verdadeiro-ou-falso', name: 'Verdadeiro ou Falso', mechanic: 'truefalse', description: 'Julgue rapidamente afirmações sobre conceitos bancários.' },
  { slug: 'complete-o-conceito', name: 'Complete o Conceito', mechanic: 'quiz', description: 'Descubra o termo que completa a definição.' },
  { slug: 'quiz-relampago', name: 'Quiz Relâmpago', mechanic: 'quiz', description: '60 segundos, o máximo de acertos possível. Questões do seu banco.' },
  { slug: 'conecte-os-conceitos', name: 'Conecte os Conceitos', mechanic: 'match', description: 'Ligue cada termo à sua definição.' },
  { slug: 'caca-a-pegadinha', name: 'Caça à Pegadinha', mechanic: 'truefalse', description: 'Encontre o detalhe que torna a afirmação falsa, no estilo da banca.' },
  { slug: 'simulador-de-agencia', name: 'Simulador de Agência Bancária', mechanic: 'scenario', description: 'Atenda clientes e indique o produto adequado a cada perfil.' },
  { slug: 'desafio-do-mercado', name: 'Desafio do Mercado Financeiro', mechanic: 'calc', description: 'Resolva cálculos rápidos de juros, taxas e descontos.' },
  { slug: 'escada-da-aprovacao', name: 'Escada da Aprovação', mechanic: 'ladder', description: 'Suba degraus com perguntas cada vez mais difíceis; um erro te faz descer.' },
  // Área de idiomas
  { slug: 'fale-a-frase', name: 'Fale a Frase', mechanic: 'speech', description: 'Ouça, aperte o microfone e fale a frase. A nota é calculada palavra por palavra.' },
  { slug: 'monte-a-frase', name: 'Monte a Frase', mechanic: 'order', description: 'Coloque as palavras na ordem certa para formar a frase em inglês.' },
  { slug: 'ouca-e-escreva', name: 'Ouça e Escreva', mechanic: 'dictation', description: 'Ditado: ouça a frase e escreva exatamente o que ouviu.' },
  { slug: 'numeros-em-ingles', name: 'Números em Inglês', mechanic: 'numbers', description: 'Números por extenso, ordinais, anos e placares — gerados na hora, sem fim.' },
  { slug: 'numeros-em-coreano', name: 'Números em Coreano', mechanic: 'numbers', description: 'Os dois sistemas (sino-coreano e nativo): preços, idades, horas e placares — gerados na hora.' },
];

export const ERROR_CATEGORIES = [
  { slug: 'conteudo', name: 'Não sabia o conteúdo', description: 'Lacuna de conhecimento: estudar a teoria.' },
  { slug: 'interpretacao', name: 'Erro de interpretação', description: 'Entendeu errado o enunciado ou o comando.' },
  { slug: 'pegadinha', name: 'Caí na pegadinha', description: 'Detalhe ou palavra-chave da banca.' },
  { slug: 'calculo', name: 'Erro de cálculo', description: 'Sabia o método, errou a conta.' },
  { slug: 'atencao', name: 'Falta de atenção', description: 'Marcou a alternativa errada por distração.' },
  { slug: 'chute', name: 'Chute', description: 'Respondeu sem segurança.' },
];

export const INSTITUTIONS = [
  { acronym: 'BB', name: 'Banco do Brasil S.A.', kind: 'bank', website: 'https://www.bb.com.br' },
  { acronym: 'CAIXA', name: 'Caixa Econômica Federal', kind: 'bank', website: 'https://www.caixa.gov.br' },
  { acronym: 'CESGRANRIO', name: 'Fundação Cesgranrio', kind: 'board', website: 'https://www.cesgranrio.org.br' },
];

/**
 * Concursos de referência. Somente metadados conhecidos; cadernos, gabaritos e URLs exatas
 * entram via importador (scripts/import-exam.ts) após verificação nas fontes oficiais.
 */
export const EXAMS = [
  { slug: 'bb-2023-escriturario', institution: 'BB', board: 'CESGRANRIO', name: 'Banco do Brasil 2023 — Escriturário', year: 2023, positions: ['Escriturário – Agente Comercial', 'Escriturário – Agente de Tecnologia'] },
  { slug: 'bb-2021-escriturario', institution: 'BB', board: 'CESGRANRIO', name: 'Banco do Brasil 2021 — Escriturário', year: 2021, positions: ['Escriturário – Agente Comercial', 'Escriturário – Agente de Tecnologia'] },
  { slug: 'caixa-2024-tbn', institution: 'CAIXA', board: 'CESGRANRIO', name: 'Caixa 2024 — Técnico Bancário Novo', year: 2024, positions: ['Técnico Bancário Novo'] },
  { slug: 'caixa-2021-tbn', institution: 'CAIXA', board: 'CESGRANRIO', name: 'Caixa 2021 — Técnico Bancário Novo', year: 2021, positions: ['Técnico Bancário Novo'] },
  { slug: 'bb-proximo', institution: 'BB', board: null, name: 'Banco do Brasil — próximo concurso (alvo)', year: 2027, positions: ['Escriturário – Agente Comercial'], status: 'expected' },
];

/** Preços em USD por 1M tokens. Editáveis na Central de Consumo; confira a página oficial de preços da OpenAI. */
export const AI_MODELS = [
  { id: 'gpt-5-mini', purpose: 'chat', inputPerMtok: '0.25', cachedInputPerMtok: '0.025', outputPerMtok: '2.00' },
  { id: 'gpt-5-nano', purpose: 'cheap', inputPerMtok: '0.05', cachedInputPerMtok: '0.005', outputPerMtok: '0.40' },
  { id: 'text-embedding-3-small', purpose: 'embedding', inputPerMtok: '0.02', cachedInputPerMtok: '0', outputPerMtok: '0' },
];
