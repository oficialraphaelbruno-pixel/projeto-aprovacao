/**
 * Disciplinas e conteúdo programático — base: edital BB 2023 (Escriturário – Agente Comercial, Cesgranrio).
 * Distribuição de questões conforme o edital de 2023 (validar contra o próximo edital; ver SOURCES.md).
 * As apostilas fornecidas cobrem exatamente essas disciplinas + legislação complementar (CDC, LGPD, Ética, Estatuto da PcD).
 */
export interface SeedSubject {
  slug: string; name: string; block: 'Conhecimentos Básicos' | 'Conhecimentos Específicos';
  color: string; icon: string; examQuestions: number; weight: number; topics: string[];
}

export const SUBJECTS: SeedSubject[] = [
  {
    slug: 'lingua-portuguesa', name: 'Língua Portuguesa', block: 'Conhecimentos Básicos', color: '#0f766e', icon: 'book-open', examQuestions: 10, weight: 1,
    topics: [
      'Compreensão e interpretação de textos', 'Tipologia e gêneros textuais', 'Ortografia oficial e acentuação',
      'Classes de palavras', 'Emprego do sinal indicativo de crase', 'Sintaxe da oração e do período',
      'Pontuação', 'Concordância nominal e verbal', 'Regência nominal e verbal', 'Colocação pronominal',
      'Coesão e coerência', 'Reescrita de frases e parágrafos', 'Significação das palavras', 'Redação oficial e dissertativa',
    ],
  },
  {
    slug: 'lingua-inglesa', name: 'Língua Inglesa', block: 'Conhecimentos Básicos', color: '#1e3a8a', icon: 'languages', examQuestions: 5, weight: 1,
    topics: [
      'Reading comprehension', 'Vocabulary in context', 'Cognates and false friends', 'Verb tenses',
      'Modal verbs', 'Connectors and discourse markers', 'Pronouns and reference', 'Financial English vocabulary',
    ],
  },
  {
    slug: 'matematica', name: 'Matemática', block: 'Conhecimentos Básicos', color: '#0e7490', icon: 'sigma', examQuestions: 5, weight: 1,
    topics: [
      'Números inteiros, racionais e reais', 'Razão e proporção', 'Regra de três simples e composta', 'Porcentagem',
      'Funções do 1º e 2º grau', 'Progressões aritméticas e geométricas', 'Análise combinatória', 'Probabilidade',
      'Noções de estatística', 'Sistemas lineares e matrizes', 'Geometria básica',
    ],
  },
  {
    slug: 'atualidades-mercado-financeiro', name: 'Atualidades do Mercado Financeiro', block: 'Conhecimentos Básicos', color: '#15803d', icon: 'newspaper', examQuestions: 5, weight: 1,
    topics: [
      'Os bancos na era digital', 'Open Finance', 'Pix e arranjos de pagamento', 'Correspondentes bancários',
      'Fintechs, bancos digitais e startups', 'Moedas digitais e Drex', 'Sustentabilidade e finanças ESG',
      'Segurança cibernética no sistema financeiro', 'Marketplace e shadow banking', 'Inteligência artificial nos bancos',
    ],
  },
  {
    slug: 'matematica-financeira', name: 'Matemática Financeira', block: 'Conhecimentos Específicos', color: '#047857', icon: 'calculator', examQuestions: 5, weight: 1.5,
    topics: [
      'Juros simples', 'Juros compostos', 'Taxas equivalentes, nominais e efetivas', 'Taxa real e inflação',
      'Descontos simples e compostos', 'Sistemas de amortização (SAC e Price)', 'Fluxo de caixa, VPL e TIR', 'Rendas certas (séries de pagamentos)',
    ],
  },
  {
    slug: 'conhecimentos-bancarios', name: 'Conhecimentos Bancários', block: 'Conhecimentos Específicos', color: '#1d4ed8', icon: 'landmark', examQuestions: 10, weight: 1.5,
    topics: [
      'Sistema Financeiro Nacional: estrutura', 'Conselho Monetário Nacional', 'Banco Central do Brasil', 'Comissão de Valores Mobiliários',
      'Instituições financeiras e mercado bancário', 'Produtos bancários', 'Mercado de capitais', 'Mercado de câmbio',
      'Política monetária e Copom', 'Taxas de juros: Selic, CDI e TR', 'Garantias do sistema financeiro e FGC',
      'Crime de lavagem de dinheiro e prevenção', 'Autorregulação bancária', 'Resolução CMN e normas de crédito',
    ],
  },
  {
    slug: 'informatica', name: 'Conhecimentos de Informática', block: 'Conhecimentos Específicos', color: '#334155', icon: 'monitor', examQuestions: 15, weight: 1.5,
    topics: [
      'Windows 10: conceitos e operação', 'Microsoft Word', 'Microsoft Excel', 'Redes de computadores e Internet',
      'Navegadores e correio eletrônico', 'Segurança da informação', 'Pragas virtuais (malware)', 'Backup e armazenamento em nuvem',
      'Noções de banco de dados e big data', 'Inteligência artificial e aprendizado de máquina', 'Linguagens e lógica de programação',
    ],
  },
  {
    slug: 'vendas-negociacao', name: 'Vendas e Negociação', block: 'Conhecimentos Específicos', color: '#b45309', icon: 'handshake', examQuestions: 15, weight: 1.5,
    topics: [
      'Noções de estratégia empresarial', 'Marketing de relacionamento e CRM', 'Técnicas de vendas e negociação',
      'Satisfação, valor e retenção de clientes', 'Ética e conduta profissional', 'Código de Defesa do Consumidor',
      'Lei Geral de Proteção de Dados (LGPD)', 'Estatuto da Pessoa com Deficiência', 'Política de responsabilidade socioambiental',
      'Resolução CMN sobre atendimento e ouvidoria', 'Marketing digital e omnichannel', 'Comportamento do consumidor',
    ],
  },
];

/** Mapeamento das apostilas fornecidas para as disciplinas (usado pelo importador local). */
export const MATERIAL_SUBJECT_HINTS: Array<{ match: RegExp; subject: string; topic?: string }> = [
  { match: /consumidor/i, subject: 'vendas-negociacao', topic: 'Código de Defesa do Consumidor' },
  { match: /defici[eê]ncia/i, subject: 'vendas-negociacao', topic: 'Estatuto da Pessoa com Deficiência' },
  { match: /[eé]tica/i, subject: 'vendas-negociacao', topic: 'Ética e conduta profissional' },
  { match: /lgpd/i, subject: 'vendas-negociacao', topic: 'Lei Geral de Proteção de Dados (LGPD)' },
  { match: /excel/i, subject: 'informatica', topic: 'Microsoft Excel' },
  { match: /word/i, subject: 'informatica', topic: 'Microsoft Word' },
  { match: /windows/i, subject: 'informatica', topic: 'Windows 10: conceitos e operação' },
  { match: /pragas/i, subject: 'informatica', topic: 'Pragas virtuais (malware)' },
  { match: /redes|internet/i, subject: 'informatica', topic: 'Redes de computadores e Internet' },
  { match: /seguran[cç]a da informa/i, subject: 'informatica', topic: 'Segurança da informação' },
  { match: /inform[aá]tica/i, subject: 'informatica' },
  { match: /atualidades/i, subject: 'atualidades-mercado-financeiro' },
  { match: /banc[aá]rios/i, subject: 'conhecimentos-bancarios' },
  { match: /inglesa|ingl[eê]s/i, subject: 'lingua-inglesa' },
  { match: /portuguesa/i, subject: 'lingua-portuguesa' },
  { match: /matem[aá]tica financeira/i, subject: 'matematica-financeira' },
  { match: /matem[aá]tica/i, subject: 'matematica' },
  { match: /vendas|negocia/i, subject: 'vendas-negociacao' },
];

export function slugify(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
