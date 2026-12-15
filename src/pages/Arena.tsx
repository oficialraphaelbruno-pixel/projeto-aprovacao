import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Gamepad2, Brain, Building2, Type, Sigma, CheckCheck, Puzzle, Zap, Link2, SearchCheck, Store, TrendingUp, TrendingUpDown, Trophy, Mic, Shuffle, Headphones, Hash } from 'lucide-react';
import { api } from '@/lib/api';
import { useContest, useLanguage } from '@/hooks/useContest';
import { gameLabel } from '@/lib/games';
import { Card, PageHeader, Badge, PageLoader } from '@/components/ui';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'memoria-bancaria': Brain, 'quem-faz-o-que': Building2, 'desafio-das-siglas': Type, 'duelo-de-formulas': Sigma, 'verdadeiro-ou-falso': CheckCheck, 'complete-o-conceito': Puzzle,
  'quiz-relampago': Zap, 'conecte-os-conceitos': Link2, 'caca-a-pegadinha': SearchCheck, 'simulador-de-agencia': Store, 'desafio-do-mercado': TrendingUpDown, 'escada-da-aprovacao': TrendingUp,
  'fale-a-frase': Mic, 'monte-a-frase': Shuffle, 'ouca-e-escreva': Headphones, 'numeros-em-ingles': Hash, 'numeros-em-coreano': Hash,
};
/** Na área de idiomas, os jogos de fala/escuta aparecem primeiro. */
const LANG_FIRST = ['fale-a-frase', 'ouca-e-escreva', 'monte-a-frase', 'desafio-das-siglas', 'quem-faz-o-que', 'complete-o-conceito', 'numeros-em-ingles', 'numeros-em-coreano', 'memoria-bancaria'];
const GRAD = ['from-bb-blue to-navy', 'from-navy to-bb-blue-dark', 'from-bb-blue-dark to-petrol', 'from-amber-400 to-yellow-600', 'from-indigo-500 to-navy', 'from-petrol to-bb-blue'];

export default function Arena() {
  const { active } = useContest(); const L = useLanguage();
  const q = useQuery({ queryKey: ['games'], queryFn: () => api<Array<{ slug: string; name: string; description: string; items: number; best: number | null }>>('/games') });
  if (q.isLoading) return <PageLoader />;
  const lang = active?.kind === 'idioma';
  const games = lang ? [...(q.data ?? [])].sort((a, b) => (LANG_FIRST.indexOf(a.slug) + 1 || 99) - (LANG_FIRST.indexOf(b.slug) + 1 || 99)) : q.data;
  return <div>
    {lang ? <PageHeader icon={Gamepad2} title={`Jogos e exercícios de ${L.name}`} description="Fale, ouça, escreva e monte frases. A correção é automática, palavra por palavra; erros voltam na revisão espaçada e acertos viram XP." />
      : <PageHeader icon={Gamepad2} title="Arena do Conhecimento" description="Jogos que rodam no seu navegador com conteúdo do glossário, das fórmulas e do banco de questões do seu concurso. Erros viram revisões; acertos viram XP." />}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{games?.map((g, i) => { const Icon = ICONS[g.slug] ?? Gamepad2; const lb = gameLabel(g.slug, active?.kind, { name: g.name, description: g.description }); return <Link key={g.slug} to={`/arena/${g.slug}`}>
      <Card className="group h-full overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
        <div className={`flex h-24 items-center justify-between bg-gradient-to-br ${GRAD[i % GRAD.length]} px-5 text-white`}><Icon className="size-9 opacity-90" />{g.best != null && <span className="flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-1 text-xs font-bold"><Trophy className="size-3.5" />{g.best}</span>}</div>
        <div className="p-5"><p className="font-bold group-hover:text-primary">{lb.name}</p><p className="mt-1 text-sm text-muted">{lb.description}</p>
          <Badge variant="muted" className="mt-3">{g.slug === 'desafio-do-mercado' ? 'cálculos gerados na hora' : g.slug === 'numeros-em-ingles' || g.slug === 'numeros-em-coreano' ? 'números gerados na hora' : ['fale-a-frase', 'monte-a-frase', 'ouca-e-escreva'].includes(g.slug) ? `${g.items} frases` : `${g.items || 'banco de'} itens`}</Badge></div>
      </Card></Link>; })}</div>
  </div>;
}
