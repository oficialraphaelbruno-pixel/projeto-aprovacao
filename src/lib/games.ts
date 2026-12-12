/** Nomes de jogos adaptados ao concurso (o conteúdo de cada jogo já vem filtrado pelo concurso no servidor). */
const PREFEITURA: Record<string, { name: string; description?: string }> = {
  'memoria-bancaria': { name: 'Memória das Siglas', description: 'Encontre os pares sigla ↔ significado (LOA, LDO, PPA, LRF, ETP, PDCA…).' },
  'desafio-do-mercado': { name: 'Desafio da Matemática Financeira', description: 'Cálculos rápidos de juros, taxas e descontos (Matemática financeira aplicada do edital).' },
  'quem-faz-o-que': { name: 'Quem faz o quê?', description: 'Modalidades de licitação, leis orçamentárias e atribuições na administração pública.' },
};
export function gameLabel(slug: string, kind: string | undefined, fallback: { name: string; description?: string }) {
  return kind === 'prefeitura' && PREFEITURA[slug] ? { ...fallback, ...PREFEITURA[slug] } : fallback;
}
