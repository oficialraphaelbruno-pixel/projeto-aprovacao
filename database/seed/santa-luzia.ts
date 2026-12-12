/**
 * Prefeitura Municipal de Santa Luzia/MG — Concurso Público, Edital 01/2026 (banca COTEC/FADENOR).
 * Cargo: Analista Administrativo (código 01). Fonte: edital e Anexos I, II e IV publicados em https://cotec.fadenor.com.br/informacoes/36/
 * Estrutura (Anexo II, nível superior): P1 Conhecimentos Específicos 15q×4 · P2 Língua Portuguesa 10q×3 · P3 Raciocínio Lógico 5q×2 ·
 * P4 Noções de Informática 5q×2 · P5 Legislação Geral 5q×2 = 120 pontos; Redação (discursiva) 20 pontos; Prova de Títulos.
 * Tópicos transcritos do Anexo IV. Glossário e itens de jogo: conteúdo autoral baseado na legislação citada no edital.
 */
import type { SeedSubject } from './subjects';

export const SL_SLUG = 'prefeitura-santa-luzia';

export const SL_CONTEST = {
  slug: SL_SLUG,
  name: 'Prefeitura de Santa Luzia/MG — Analista Administrativo',
  shortName: 'Prefeitura',
  kind: 'prefeitura',
  organization: 'Prefeitura Municipal de Santa Luzia/MG',
  position: 'Analista Administrativo',
  board: 'COTEC/FADENOR',
  examDate: '2027-03-14',
  logo: '/santa-luzia-logo.png',
  icon: '/santa-luzia-icon.png',
  sort: 1,
  theme: {
    primary: '#3a52a4', primaryDark: '#2b3f86', accent: '#80b820', accentSoft: '#d6ecb0', navy: '#1c2a5e', petrol: '#2b3f86', onAccent: '#14210a',
    headline: 'Rumo à Prefeitura de Santa Luzia', disclaimer: 'Plataforma pessoal de estudos, sem vínculo com a Prefeitura de Santa Luzia.',
    heart: ['#2ea3da', '#80b820', '#f8d800', '#e06010'],
  },
  info: {
    edital: 'Edital 01/2026 de 30/09/2026 (1ª Retificação em 11/11/2026)',
    links: { pagina: 'https://cotec.fadenor.com.br/informacoes/36/' },
    cargo: { codigo: '01', vagas: '24 (18+CR ampla, 05+CR negros/pardos, 01+CR PcD)', salario: 'R$ 3.809,85 + auxílio-alimentação', jornada: '40h', taxa: 'R$ 125,00',
      requisito: 'Curso superior em Administração reconhecido pelo MEC, conhecimentos básicos em informática e registro ativo no conselho de classe' },
    datas: { isencao: '14/12/2026 08h a 16/12/2026 17h', inscricoes: '17/12/2026 08h a 15/01/2027 17h', cartao: '08/03/2027', prova: '14/03/2027 (13h40 às 17h40; portões fecham 13h30)', gabarito: '15/03/2027' },
    prova: { questoes: 40, pontos: 120, redacao: 20, titulos: true },
  },
};

type SLSubject = SeedSubject & { slugBase: string };
export const SL_SUBJECTS: Array<Omit<SLSubject, 'block'> & { block: string }> = [
  {
    slug: 'sl-conhecimentos-especificos', slugBase: 'conhecimentos-especificos', name: 'Conhecimentos Específicos — Analista Administrativo', block: 'Conhecimentos Específicos',
    color: '#3a52a4', icon: 'briefcase', examQuestions: 15, weight: 4,
    topics: [
      'Administração geral e teorias das organizações', 'Comportamento organizacional', 'Processo organizacional: planejamento, organização, liderança, execução e controle',
      'Processo decisório: fatores, elementos e modelos', 'Planejamento estratégico e governamental',
      'Administração pública: princípios constitucionais', 'Administração direta, indireta, autárquica e fundacional', 'Atos administrativos',
      'Princípios e poderes da administração pública', 'Serviços e servidores públicos', 'Modelos teóricos da administração pública',
      'Controle da administração pública', 'Desafios e perspectivas da administração pública contemporânea',
      'Gestão de pessoas: recrutamento e seleção', 'Cargos e salários, análise e descrição de cargos', 'Dimensionamento de pessoal e planejamento e controle de RH',
      'Treinamento, clima organizacional e qualidade de vida no trabalho', 'Avaliação de desempenho, produtividade e absenteísmo', 'Motivação e funções do RH; planejamento estratégico de gestão de pessoas',
      'Matemática financeira aplicada: juros, descontos e taxas', 'Estratégias e decisões financeiras, financiamentos e riscos', 'Preços, custos, planejamento e controle financeiro, controladoria',
      'Orçamento público: PPA, LDO e LOA', 'Contabilidade pública: despesa orçamentária e extraorçamentária, restos a pagar, DEA', 'Lei de Responsabilidade Fiscal',
      'Licitações: conceitos, fases e modalidades (Lei 14.133/2021, arts. 17 e 28)', 'Diferenças entre a Lei 8.666/1993 e a Lei 14.133/2021', 'Termo de Referência e fiscalização de contratos',
      'Gestão de materiais: estoques, recepção, armazenagem e classificação ABC/XYZ', 'Gestão patrimonial: codificação, tombamento, inventário e desfazimento', 'Logística e indicadores de desempenho dos estoques',
      'Gestão da Qualidade: princípios e ferramentas',
    ],
  },
  {
    slug: 'sl-lingua-portuguesa', slugBase: 'lingua-portuguesa', name: 'Língua Portuguesa', block: 'Conhecimentos Gerais', color: '#2ea3da', icon: 'book-open', examQuestions: 10, weight: 3,
    topics: [
      'Leitura e interpretação de textos e gêneros', 'Significação das palavras', 'Fonologia e acentuação (novo Acordo Ortográfico)', 'Ortografia',
      'Estrutura e formação de palavras', 'Pontuação', 'Classes de palavras', 'Conjugação verbal', 'Concordância verbal e nominal', 'Regência verbal e nominal',
      'Colocação pronominal', 'Crase', 'Figuras de linguagem', 'Funções da linguagem', 'Registro formal e informal; marcas de coloquialidade', 'Variações linguísticas',
    ],
  },
  {
    slug: 'sl-raciocinio-logico', slugBase: 'raciocinio-logico', name: 'Raciocínio Lógico', block: 'Conhecimentos Gerais', color: '#e06010', icon: 'brain', examQuestions: 5, weight: 2,
    topics: [
      'Lógica proposicional: proposições, tabelas-verdade e equivalências', 'Estrutura lógica de relações arbitrárias', 'Raciocínio verbal, matemático, sequencial e padrões',
      'Interpretação de gráficos e tabelas', 'Problemas de contagem e noções de probabilidade', 'Falácias', 'Noções de estatística: média, moda, mediana e desvio padrão',
    ],
  },
  {
    slug: 'sl-informatica', slugBase: 'informatica', name: 'Noções de Informática', block: 'Conhecimentos Gerais', color: '#80b820', icon: 'monitor', examQuestions: 5, weight: 2,
    topics: [
      'Windows: conceitos, ferramentas, configurações e acessórios', 'Microsoft Office: Word, Excel e PowerPoint', 'Internet: protocolos, nuvem, intranet, extranet e navegadores',
      'Correio eletrônico e redes sociais', 'Segurança: ameaças, vírus, antivírus e firewall',
    ],
  },
  {
    slug: 'sl-legislacao-geral', slugBase: 'legislacao-geral', name: 'Legislação Geral', block: 'Conhecimentos Gerais', color: '#c9a800', icon: 'scale', examQuestions: 5, weight: 2,
    topics: [
      'Constituição Federal: arts. 1º a 5º', 'Constituição Federal: arts. 29 a 31 (Municípios)', 'Constituição Federal: arts. 37 a 41 (Administração Pública e servidores)',
      'Lei Orgânica do Município de Santa Luzia (nº 1, de 01/09/2000)', 'Estatuto dos Servidores de Santa Luzia (Lei nº 1.474/1991)',
      'Plano de Carreira dos Servidores (LC nº 4.737/2024)', 'Organização Administrativa da Prefeitura (LC nº 4.570/2023)', 'Processo administrativo municipal (LC nº 4.055/2019)',
    ],
  },
];

/** Leis do edital para a Biblioteca (texto deve ser importado a partir da fonte oficial). */
export const SL_LAWS = [
  'Constituição Federal de 1988 — arts. 1º a 5º, 29 a 31 e 37 a 41', 'Lei Orgânica do Município de Santa Luzia/MG nº 1, de 1º de setembro de 2000',
  'Lei nº 1.474, de 10 de dezembro de 1991 — Estatuto dos Servidores Públicos Civis do Município', 'Lei Complementar nº 4.737, de 27 de junho de 2024 — Plano de Carreira',
  'Lei Complementar nº 4.570, de 30 de março de 2023 — Organização Administrativa', 'Lei Complementar nº 4.055, de 8 de março de 2019 — Processo Administrativo Municipal',
  'Lei nº 14.133/2021 — Licitações e Contratos', 'Lei Complementar nº 101/2000 — Responsabilidade Fiscal',
];

const CE = 'sl-conhecimentos-especificos'; const LG = 'sl-legislacao-geral';
export const SL_GLOSSARY: Array<{ term: string; acronym?: string; definition: string; category: string; subject: string }> = [
  { term: 'Princípios da Administração Pública (LIMPE)', acronym: 'LIMPE', category: 'Administração pública', subject: LG, definition: 'Princípios expressos no caput do art. 37 da Constituição: legalidade, impessoalidade, moralidade, publicidade e eficiência.' },
  { term: 'Administração direta', category: 'Administração pública', subject: CE, definition: 'Conjunto de órgãos integrados à estrutura das pessoas políticas (União, Estados, DF e Municípios), sem personalidade jurídica própria.' },
  { term: 'Administração indireta', category: 'Administração pública', subject: CE, definition: 'Entidades com personalidade jurídica própria vinculadas ao ente político: autarquias, fundações públicas, empresas públicas e sociedades de economia mista.' },
  { term: 'Autarquia', category: 'Administração pública', subject: CE, definition: 'Pessoa jurídica de direito público, criada por lei específica, para executar atividades típicas da Administração Pública de forma descentralizada.' },
  { term: 'Desconcentração', category: 'Administração pública', subject: CE, definition: 'Distribuição interna de competências dentro da mesma pessoa jurídica, criando órgãos, com hierarquia.' },
  { term: 'Descentralização', category: 'Administração pública', subject: CE, definition: 'Transferência de atividade administrativa para outra pessoa jurídica (por outorga, mediante lei, ou por delegação, mediante contrato ou ato).' },
  { term: 'Atributos do ato administrativo', category: 'Atos administrativos', subject: CE, definition: 'Presunção de legitimidade (e veracidade), imperatividade, autoexecutoriedade e tipicidade.' },
  { term: 'Elementos do ato administrativo', category: 'Atos administrativos', subject: CE, definition: 'Competência, finalidade, forma, motivo e objeto. Competência, finalidade e forma são vinculados; motivo e objeto podem ser discricionários.' },
  { term: 'Anulação e revogação', category: 'Atos administrativos', subject: CE, definition: 'A Administração anula atos ilegais e pode revogar atos válidos por conveniência e oportunidade, respeitados os direitos adquiridos (Súmula 473 do STF).' },
  { term: 'Poder de polícia', category: 'Poderes administrativos', subject: CE, definition: 'Atividade da Administração que condiciona e restringe o uso de bens, o exercício de atividades e direitos individuais em benefício do interesse público.' },
  { term: 'Poder hierárquico', category: 'Poderes administrativos', subject: CE, definition: 'Poder de distribuir e escalonar funções, ordenar e rever a atuação dos agentes, estabelecendo relação de subordinação entre órgãos e servidores.' },
  { term: 'Poder disciplinar', category: 'Poderes administrativos', subject: CE, definition: 'Poder de apurar infrações e aplicar penalidades aos servidores e demais pessoas sujeitas à disciplina administrativa.' },
  { term: 'Poder regulamentar', category: 'Poderes administrativos', subject: CE, definition: 'Prerrogativa do chefe do Executivo de editar decretos e regulamentos para fiel execução das leis.' },
  { term: 'Modelo burocrático', category: 'Modelos de administração pública', subject: CE, definition: 'Modelo inspirado em Max Weber, baseado em impessoalidade, formalismo, hierarquia e profissionalização, com foco no controle de processos.' },
  { term: 'Administração gerencial', category: 'Modelos de administração pública', subject: CE, definition: 'Modelo orientado a resultados, eficiência e ao cidadão como usuário dos serviços, com controle a posteriori e maior autonomia dos gestores.' },
  { term: 'Patrimonialismo', category: 'Modelos de administração pública', subject: CE, definition: 'Modelo em que não há distinção clara entre o patrimônio público e o privado do governante; associado a nepotismo e corrupção.' },
  { term: 'Pregão', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Modalidade de licitação obrigatória para aquisição de bens e serviços comuns, com critério de julgamento de menor preço ou maior desconto.' },
  { term: 'Concorrência', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Modalidade para contratação de bens e serviços especiais e de obras e serviços comuns e especiais de engenharia.' },
  { term: 'Concurso (modalidade de licitação)', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Modalidade para escolha de trabalho técnico, científico ou artístico, com prêmio ou remuneração ao vencedor.' },
  { term: 'Leilão', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Modalidade para alienação de bens imóveis ou de bens móveis inservíveis ou legalmente apreendidos, a quem oferecer o maior lance.' },
  { term: 'Diálogo competitivo', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Modalidade para obras, serviços e compras em que a Administração dialoga com licitantes pré-selecionados para desenvolver alternativas capazes de atender às suas necessidades.' },
  { term: 'Estudo Técnico Preliminar', acronym: 'ETP', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Documento da fase preparatória que caracteriza o interesse público envolvido e sua melhor solução, servindo de base ao termo de referência ou projeto.' },
  { term: 'Termo de Referência', acronym: 'TR', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Documento necessário para a contratação de bens e serviços, que define objeto, prazos, modelo de execução e de gestão do contrato, critérios de medição e pagamento.' },
  { term: 'Fases da licitação', category: 'Licitações (Lei 14.133/2021)', subject: CE, definition: 'Art. 17: preparatória, divulgação do edital, apresentação de propostas e lances, julgamento, habilitação, recursal e homologação.' },
  { term: 'Plano Plurianual', acronym: 'PPA', category: 'Orçamento público', subject: CE, definition: 'Lei que estabelece, de forma regionalizada, as diretrizes, objetivos e metas da administração para as despesas de capital e programas de duração continuada; vigência de quatro anos.' },
  { term: 'Lei de Diretrizes Orçamentárias', acronym: 'LDO', category: 'Orçamento público', subject: CE, definition: 'Lei anual que define metas e prioridades da administração e orienta a elaboração da LOA.' },
  { term: 'Lei Orçamentária Anual', acronym: 'LOA', category: 'Orçamento público', subject: CE, definition: 'Lei que estima as receitas e fixa as despesas do ente para o exercício financeiro.' },
  { term: 'Lei de Responsabilidade Fiscal', acronym: 'LRF', category: 'Orçamento público', subject: CE, definition: 'Lei Complementar nº 101/2000: estabelece normas de finanças públicas voltadas à responsabilidade na gestão fiscal, como limites de despesa com pessoal e de endividamento.' },
  { term: 'Estágios da despesa pública', category: 'Contabilidade pública', subject: CE, definition: 'Empenho, liquidação e pagamento (Lei nº 4.320/1964).' },
  { term: 'Restos a pagar', category: 'Contabilidade pública', subject: CE, definition: 'Despesas empenhadas e não pagas até 31 de dezembro. São processados (já liquidados) ou não processados (não liquidados).' },
  { term: 'Despesas de Exercícios Anteriores', acronym: 'DEA', category: 'Contabilidade pública', subject: CE, definition: 'Despesas de exercícios encerrados, com saldo suficiente, que não foram processadas na época própria; pagas à conta de dotação específica.' },
  { term: 'Curva ABC', category: 'Gestão de materiais', subject: CE, definition: 'Classificação de itens de estoque pelo valor de consumo: A (poucos itens, maior valor), B (intermediários) e C (muitos itens, menor valor).' },
  { term: 'Classificação XYZ', category: 'Gestão de materiais', subject: CE, definition: 'Classificação de materiais pela criticidade: Z (imprescindíveis, sem substituto), Y (vitais, com substitutos) e X (baixa criticidade).' },
  { term: 'Tombamento (patrimônio)', category: 'Gestão patrimonial', subject: CE, definition: 'Registro e identificação do bem permanente no patrimônio da entidade, com número de patrimônio (plaqueta).' },
  { term: 'Ciclo PDCA', acronym: 'PDCA', category: 'Gestão da qualidade', subject: CE, definition: 'Ferramenta de melhoria contínua: Plan (planejar), Do (executar), Check (verificar) e Act (agir corretivamente).' },
  { term: '5W2H', acronym: '5W2H', category: 'Gestão da qualidade', subject: CE, definition: 'Plano de ação que responde: o quê, por quê, onde, quando, quem, como e quanto custa.' },
  { term: 'Diagrama de Ishikawa', category: 'Gestão da qualidade', subject: CE, definition: 'Diagrama de causa e efeito (espinha de peixe) que organiza as possíveis causas de um problema por categorias.' },
  { term: 'Diagrama de Pareto', category: 'Gestão da qualidade', subject: CE, definition: 'Gráfico de barras ordenadas que evidencia que poucas causas respondem pela maior parte dos efeitos (regra 80/20).' },
  { term: 'Administração Científica', category: 'Teorias administrativas', subject: CE, definition: 'Abordagem de Frederick Taylor, com ênfase nas tarefas, estudo de tempos e movimentos e racionalização do trabalho.' },
  { term: 'Teoria Clássica', category: 'Teorias administrativas', subject: CE, definition: 'Abordagem de Henri Fayol, com ênfase na estrutura e nas funções administrativas: prever, organizar, comandar, coordenar e controlar.' },
  { term: 'Teoria das Relações Humanas', category: 'Teorias administrativas', subject: CE, definition: 'Abordagem associada a Elton Mayo e à experiência de Hawthorne, com ênfase nas pessoas, grupos informais e motivação.' },
  { term: 'Qualidade de Vida no Trabalho', acronym: 'QVT', category: 'Gestão de pessoas', subject: CE, definition: 'Conjunto de ações da organização para melhorar condições de trabalho, bem-estar e satisfação dos servidores.' },
  { term: 'Absenteísmo', category: 'Gestão de pessoas', subject: CE, definition: 'Ausências dos trabalhadores ao serviço (faltas, atrasos e saídas), medidas por índices em relação ao total de horas planejadas.' },
  { term: 'Avaliação 360 graus', category: 'Gestão de pessoas', subject: CE, definition: 'Avaliação de desempenho feita por diversas fontes ao redor do avaliado: chefia, pares, subordinados, clientes e autoavaliação.' },
  { term: 'Estabilidade do servidor', category: 'Servidores públicos', subject: LG, definition: 'Adquirida após três anos de efetivo exercício pelo servidor nomeado para cargo de provimento efetivo em virtude de concurso público, com avaliação especial de desempenho (CF, art. 41).' },
  { term: 'Lei Orgânica Municipal', category: 'Municípios', subject: LG, definition: 'Lei que rege o Município, votada em dois turnos, com interstício mínimo de dez dias, e aprovada por dois terços dos membros da Câmara Municipal (CF, art. 29).' },
  { term: 'Fiscalização do Município', category: 'Municípios', subject: LG, definition: 'Exercida pelo Poder Legislativo Municipal, mediante controle externo, e pelos sistemas de controle interno do Poder Executivo Municipal (CF, art. 31).' },
  { term: 'Fundamentos da República', category: 'Constituição', subject: LG, definition: 'Art. 1º da CF: soberania, cidadania, dignidade da pessoa humana, valores sociais do trabalho e da livre iniciativa e pluralismo político.' },
];

export const SL_WHO: Array<{ prompt: string; answer: string; explanation: string }> = [
  { prompt: 'Modalidade de licitação obrigatória para aquisição de bens e serviços comuns.', answer: 'Pregão', explanation: 'Lei 14.133/2021: o pregão é obrigatório para bens e serviços comuns.' },
  { prompt: 'Modalidade para alienação de bens imóveis ou móveis inservíveis a quem oferecer o maior lance.', answer: 'Leilão', explanation: 'O leilão usa o critério de maior lance.' },
  { prompt: 'Modalidade para escolha de trabalho técnico, científico ou artístico com prêmio ao vencedor.', answer: 'Concurso', explanation: 'É a modalidade “concurso” da Lei 14.133/2021.' },
  { prompt: 'Modalidade em que a Administração dialoga com licitantes pré-selecionados para desenvolver soluções.', answer: 'Diálogo competitivo', explanation: 'Novidade da Lei 14.133/2021.' },
  { prompt: 'Modalidade para obras e serviços comuns e especiais de engenharia e bens e serviços especiais.', answer: 'Concorrência', explanation: 'A concorrência abrange bens/serviços especiais e obras e serviços de engenharia.' },
  { prompt: 'Lei que estima receitas e fixa despesas para o exercício financeiro.', answer: 'LOA', explanation: 'A Lei Orçamentária Anual.' },
  { prompt: 'Lei que define metas e prioridades da administração e orienta a elaboração do orçamento anual.', answer: 'LDO', explanation: 'A Lei de Diretrizes Orçamentárias.' },
  { prompt: 'Lei com diretrizes, objetivos e metas para despesas de capital e programas de duração continuada, por quatro anos.', answer: 'PPA', explanation: 'O Plano Plurianual.' },
  { prompt: 'Lei complementar que estabelece normas de finanças públicas voltadas à responsabilidade na gestão fiscal.', answer: 'LRF', explanation: 'LC nº 101/2000.' },
  { prompt: 'Documento que define objeto, prazos, modelo de execução e de gestão do contrato para bens e serviços.', answer: 'Termo de Referência', explanation: 'Previsto na Lei 14.133/2021 para contratações de bens e serviços.' },
  { prompt: 'Documento que caracteriza o interesse público e a melhor solução, na fase preparatória.', answer: 'ETP', explanation: 'Estudo Técnico Preliminar.' },
  { prompt: 'Exerce a fiscalização do Município mediante controle externo.', answer: 'Câmara Municipal', explanation: 'CF, art. 31: o Poder Legislativo Municipal, com controle externo.' },
];
export const SL_WHO_OPTIONS = ['Pregão', 'Leilão', 'Concurso', 'Diálogo competitivo', 'Concorrência', 'LOA', 'LDO', 'PPA', 'LRF', 'Termo de Referência', 'ETP', 'Câmara Municipal'];

export const SL_TRUE_FALSE: Array<{ statement: string; answer: boolean; explanation: string; trap?: boolean }> = [
  { statement: 'Os princípios expressos no caput do art. 37 da Constituição são legalidade, impessoalidade, moralidade, publicidade e eficiência.', answer: true, explanation: 'É o famoso LIMPE.' },
  { statement: 'A eficiência foi incluída entre os princípios do art. 37 pela redação original da Constituição de 1988.', answer: false, trap: true, explanation: 'A eficiência foi incluída pela Emenda Constitucional nº 19/1998.' },
  { statement: 'Autarquias são pessoas jurídicas de direito privado.', answer: false, trap: true, explanation: 'Autarquias são pessoas jurídicas de direito público, criadas por lei específica.' },
  { statement: 'A estabilidade do servidor efetivo é adquirida após três anos de efetivo exercício.', answer: true, explanation: 'CF, art. 41.' },
  { statement: 'A estabilidade é adquirida após dois anos de efetivo exercício.', answer: false, trap: true, explanation: 'Desde a EC 19/1998, são três anos (CF, art. 41).' },
  { statement: 'A Administração pode anular seus próprios atos ilegais e revogar atos por conveniência e oportunidade.', answer: true, explanation: 'Súmula 473 do STF.' },
  { statement: 'A revogação de um ato administrativo é feita por motivo de ilegalidade.', answer: false, trap: true, explanation: 'Ilegalidade gera anulação; a revogação ocorre por conveniência e oportunidade.' },
  { statement: 'Na Lei 14.133/2021, a tomada de preços e o convite continuam como modalidades de licitação.', answer: false, trap: true, explanation: 'As modalidades são pregão, concorrência, concurso, leilão e diálogo competitivo; tomada de preços e convite foram extintas.' },
  { statement: 'O pregão é a modalidade para aquisição de bens e serviços comuns.', answer: true, explanation: 'Lei 14.133/2021.' },
  { statement: 'Os estágios da despesa pública são empenho, liquidação e pagamento.', answer: true, explanation: 'Lei 4.320/1964.' },
  { statement: 'Restos a pagar processados são despesas empenhadas e ainda não liquidadas.', answer: false, trap: true, explanation: 'Processados já foram liquidados; os não processados é que ainda não foram liquidados.' },
  { statement: 'O PPA tem vigência de quatro anos.', answer: true, explanation: 'O plano plurianual abrange quatro exercícios.' },
  { statement: 'Na curva ABC, os itens da classe A são numerosos e de baixo valor de consumo.', answer: false, trap: true, explanation: 'Classe A: poucos itens com maior valor de consumo.' },
  { statement: 'O ciclo PDCA significa planejar, executar, verificar e agir.', answer: true, explanation: 'Plan, Do, Check, Act.' },
  { statement: 'A fiscalização do Município é exercida pela Câmara Municipal, mediante controle externo, e pelo controle interno do Executivo.', answer: true, explanation: 'CF, art. 31.' },
  { statement: 'A Lei Orgânica do Município é aprovada por maioria simples da Câmara Municipal em turno único.', answer: false, trap: true, explanation: 'CF, art. 29: dois turnos, interstício mínimo de dez dias e aprovação por dois terços.' },
  { statement: 'A desconcentração cria uma nova pessoa jurídica.', answer: false, trap: true, explanation: 'Desconcentração é interna (cria órgãos); a descentralização transfere atividade para outra pessoa jurídica.' },
  { statement: 'Fayol definiu as funções administrativas de prever, organizar, comandar, coordenar e controlar.', answer: true, explanation: 'Teoria Clássica da Administração.' },
];

export const SL_ESSAY_THEMES = [
  'A importância da eficiência na gestão pública municipal', 'Transparência e participação social na administração pública',
  'Inclusão e acessibilidade nos serviços públicos municipais', 'Os desafios da transformação digital nas prefeituras',
  'Planejamento e responsabilidade fiscal nos municípios brasileiros',
];
