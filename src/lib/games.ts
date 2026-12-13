/** Nomes de jogos adaptados à área (o conteúdo de cada jogo já vem filtrado pelo concurso/área no servidor). */
type Label = { name: string; description?: string };
const PREFEITURA: Record<string, Label> = {
  'memoria-bancaria': { name: 'Memória das Siglas', description: 'Encontre os pares sigla ↔ significado (LOA, LDO, PPA, LRF, ETP, PDCA…).' },
  'desafio-do-mercado': { name: 'Desafio da Matemática Financeira', description: 'Cálculos rápidos de juros, taxas e descontos (Matemática financeira aplicada do edital).' },
  'quem-faz-o-que': { name: 'Quem faz o quê?', description: 'Modalidades de licitação, leis orçamentárias e atribuições na administração pública.' },
};
const IDIOMA: Record<string, Label> = {
  'memoria-bancaria': { name: 'Memória de Vocabulário', description: 'Encontre os pares palavra em inglês ↔ tradução.' },
  'conecte-os-conceitos': { name: 'Ligue as Palavras', description: 'Ligue cada palavra em inglês à sua tradução.' },
  'desafio-das-siglas': { name: 'O Que Significa?', description: 'Veja a palavra em inglês (com exemplo) e escolha a tradução.' },
  'quem-faz-o-que': { name: 'Como Se Diz?', description: 'Do português para o inglês: palavras e frases, com os erros mais comuns de brasileiros.' },
  'complete-o-conceito': { name: 'Complete a Frase', description: 'Gramática na prática: escolha a palavra que completa a frase.' },
  'verdadeiro-ou-falso': { name: 'Verdadeiro ou Falso', description: 'Regras de gramática, vocabulário e falsos cognatos.' },
  'caca-a-pegadinha': { name: 'Caça aos Falsos Cognatos', description: 'Pegadinhas clássicas: pretend, actually, library…' },
  'quiz-relampago': { name: 'Quiz Relâmpago', description: '60 segundos com tudo misturado: vocabulário, gramática e tradução.' },
  'escada-da-aprovacao': { name: 'Escada do Inglês', description: 'Do mais fácil ao mais difícil; um erro te faz descer.' },
};
export function gameLabel(slug: string, kind: string | undefined, fallback: Label) {
  const map = kind === 'prefeitura' ? PREFEITURA : kind === 'idioma' ? IDIOMA : null;
  return map?.[slug] ? { ...fallback, ...map[slug] } : fallback;
}
