import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Sigma, Calculator, Repeat } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Input, Field, Tabs, TabsList, TabsTrigger, TabsContent, PageLoader, Button, Select, Badge, toast } from '@/components/ui';
import { Latex } from '@/components/Markdown';
import { brl } from '@/lib/utils';

interface Formula { id: number; name: string; latex: string; description: string; variables: Record<string, string>; example: string | null; category: string }

/* Calculadoras financeiras — cálculos 100% no navegador (sem IA, sem backend). */
const n = (v: string) => Number(String(v).replace(',', '.')) || 0;
function Row({ label, value }: { label: string; value: string }) { return <div className="flex justify-between border-b border-border py-1.5 text-sm last:border-0"><span className="text-muted">{label}</span><b className="tabular-nums">{value}</b></div>; }

function InterestCalc() {
  const [c, setC] = useState('10000'); const [i, setI] = useState('1'); const [t, setT] = useState('12'); const [mode, setMode] = useState<'compostos' | 'simples'>('compostos');
  const C = n(c), r = n(i) / 100, N = n(t);
  const M = mode === 'simples' ? C * (1 + r * N) : C * Math.pow(1 + r, N);
  return <Card className="p-5"><p className="mb-3 font-bold">Juros simples e compostos</p>
    <div className="grid grid-cols-2 gap-3"><Field label="Capital (R$)"><Input inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} /></Field><Field label="Taxa (% ao período)"><Input inputMode="decimal" value={i} onChange={(e) => setI(e.target.value)} /></Field>
      <Field label="Períodos"><Input inputMode="numeric" value={t} onChange={(e) => setT(e.target.value)} /></Field><Field label="Regime"><Select value={mode} onChange={(e) => setMode(e.target.value as 'simples')}><option value="compostos">Compostos</option><option value="simples">Simples</option></Select></Field></div>
    <div className="mt-4"><Row label="Montante" value={brl(M)} /><Row label="Juros" value={brl(M - C)} /></div></Card>;
}
function RateCalc() {
  const [i, setI] = useState('1'); const [from, setFrom] = useState('12'); const [inf, setInf] = useState('4.5'); const [ap, setAp] = useState('12');
  const r = n(i) / 100; const k = n(from) || 12;
  return <Card className="p-5"><p className="mb-3 font-bold">Taxas equivalentes e taxa real</p>
    <div className="grid grid-cols-2 gap-3"><Field label="Taxa mensal (%)"><Input inputMode="decimal" value={i} onChange={(e) => setI(e.target.value)} /></Field><Field label="Nº de meses do período"><Input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} /></Field></div>
    <div className="mt-3"><Row label="Equivalente composta" value={`${((Math.pow(1 + r, k) - 1) * 100).toFixed(4)}%`} /><Row label="Proporcional (simples)" value={`${(r * k * 100).toFixed(4)}%`} /></div>
    <div className="mt-4 grid grid-cols-2 gap-3"><Field label="Taxa aparente (%)"><Input inputMode="decimal" value={ap} onChange={(e) => setAp(e.target.value)} /></Field><Field label="Inflação (%)"><Input inputMode="decimal" value={inf} onChange={(e) => setInf(e.target.value)} /></Field></div>
    <div className="mt-3"><Row label="Taxa real (Fisher)" value={`${(((1 + n(ap) / 100) / (1 + n(inf) / 100) - 1) * 100).toFixed(4)}%`} /></div></Card>;
}
function AmortCalc() {
  const [pv, setPv] = useState('100000'); const [i, setI] = useState('1'); const [t, setT] = useState('12'); const [sys, setSys] = useState<'price' | 'sac'>('price');
  const rows = useMemo(() => { const P = n(pv), r = n(i) / 100, N = Math.min(600, Math.max(1, Math.round(n(t)))); const out: Array<{ k: number; pmt: number; jur: number; amo: number; saldo: number }> = []; let saldo = P;
    const pmtPrice = r === 0 ? P / N : (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);
    for (let k = 1; k <= N; k++) { const jur = saldo * r; const amo = sys === 'sac' ? P / N : pmtPrice - jur; saldo = Math.max(0, saldo - amo); out.push({ k, pmt: amo + jur, jur, amo, saldo }); } return out; }, [pv, i, t, sys]);
  const totJ = rows.reduce((s, r) => s + r.jur, 0);
  return <Card className="p-5 lg:col-span-2"><p className="mb-3 font-bold">Sistemas de amortização (SAC × Price)</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Field label="Valor financiado"><Input inputMode="decimal" value={pv} onChange={(e) => setPv(e.target.value)} /></Field><Field label="Taxa mensal (%)"><Input inputMode="decimal" value={i} onChange={(e) => setI(e.target.value)} /></Field>
      <Field label="Prestações"><Input inputMode="numeric" value={t} onChange={(e) => setT(e.target.value)} /></Field><Field label="Sistema"><Select value={sys} onChange={(e) => setSys(e.target.value as 'sac')}><option value="price">Price</option><option value="sac">SAC</option></Select></Field></div>
    <p className="mt-3 text-sm">Total de juros: <b>{brl(totJ)}</b> · 1ª prestação: <b>{brl(rows[0]?.pmt)}</b> · última: <b>{brl(rows.at(-1)?.pmt)}</b></p>
    <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-border"><table className="w-full text-right text-xs tabular-nums"><thead className="sticky top-0 bg-surface-2"><tr><th className="p-2 text-left">#</th><th className="p-2">Prestação</th><th className="p-2">Juros</th><th className="p-2">Amortização</th><th className="p-2">Saldo</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.k} className="border-t border-border"><td className="p-2 text-left">{r.k}</td><td className="p-2">{brl(r.pmt)}</td><td className="p-2">{brl(r.jur)}</td><td className="p-2">{brl(r.amo)}</td><td className="p-2">{brl(r.saldo)}</td></tr>)}</tbody></table></div></Card>;
}
function DiscountCalc() {
  const [N, setN] = useState('10000'); const [d, setD] = useState('2'); const [t, setT] = useState('3');
  const V = n(N), r = n(d) / 100, k = n(t);
  return <Card className="p-5"><p className="mb-3 font-bold">Descontos</p>
    <div className="grid grid-cols-3 gap-3"><Field label="Valor nominal"><Input inputMode="decimal" value={N} onChange={(e) => setN(e.target.value)} /></Field><Field label="Taxa (%)"><Input inputMode="decimal" value={d} onChange={(e) => setD(e.target.value)} /></Field><Field label="Períodos"><Input inputMode="numeric" value={t} onChange={(e) => setT(e.target.value)} /></Field></div>
    <div className="mt-3"><Row label="Comercial simples (por fora)" value={brl(V * (1 - r * k))} /><Row label="Racional simples (por dentro)" value={brl(V / (1 + r * k))} /><Row label="Racional composto" value={brl(V / Math.pow(1 + r, k))} /><Row label="Comercial composto" value={brl(V * Math.pow(1 - r, k))} /></div></Card>;
}
function NpvCalc() {
  const [i0, setI0] = useState('10000'); const [flows, setFlows] = useState('3000; 4000; 5000'); const [tma, setTma] = useState('10');
  const fl = flows.split(/[;\n]/).map((x) => n(x)).filter((x) => !Number.isNaN(x));
  const npv = (rate: number) => -n(i0) + fl.reduce((s, f, k) => s + f / Math.pow(1 + rate, k + 1), 0);
  let lo = -0.99, hi = 10, irr: number | null = null; if (npv(lo) * npv(hi) < 0) { for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid; } irr = (lo + hi) / 2; }
  return <Card className="p-5"><p className="mb-3 font-bold">VPL e TIR</p>
    <div className="grid grid-cols-2 gap-3"><Field label="Investimento inicial"><Input inputMode="decimal" value={i0} onChange={(e) => setI0(e.target.value)} /></Field><Field label="TMA (%)"><Input inputMode="decimal" value={tma} onChange={(e) => setTma(e.target.value)} /></Field></div>
    <div className="mt-3"><Field label="Fluxos (separados por ;)" hint="Ex.: 3000; 4000; 5000"><Input value={flows} onChange={(e) => setFlows(e.target.value)} /></Field></div>
    <div className="mt-3"><Row label="VPL" value={brl(npv(n(tma) / 100))} /><Row label="TIR" value={irr == null ? '—' : `${(irr * 100).toFixed(3)}%`} /></div></Card>;
}

export default function Formulas() {
  const q = useQuery({ queryKey: ['formulas'], queryFn: () => api<Formula[]>('/formulas'), staleTime: 600_000 });
  const schedule = useMutation({ mutationFn: (id: number) => post('/review-items', { itemType: 'formula', itemId: id }), onSuccess: () => toast('Fórmula adicionada à revisão espaçada', { tone: 'success' }) });
  const cats = [...new Set(q.data?.map((f) => f.category))];
  return <div>
    <PageHeader icon={Sigma} title="Central de fórmulas e calculadoras" description="Fórmulas essenciais renderizadas em LaTeX e calculadoras financeiras que funcionam direto no navegador." />
    <Tabs defaultValue="formulas"><TabsList className="mb-4"><TabsTrigger value="formulas">Fórmulas</TabsTrigger><TabsTrigger value="calc"><Calculator className="mr-1 inline size-4" />Calculadoras</TabsTrigger></TabsList>
      <TabsContent value="formulas">{q.isLoading ? <PageLoader /> : cats.map((c) => <section key={c} className="mb-6"><h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{c}</h2>
        <div className="grid gap-3 md:grid-cols-2">{q.data!.filter((f) => f.category === c).map((f) => <Card key={f.id} className="p-5">
          <div className="flex items-start justify-between gap-2"><p className="font-bold">{f.name}</p><Button size="icon-sm" variant="ghost" onClick={() => schedule.mutate(f.id)} aria-label="Revisar fórmula"><Repeat /></Button></div>
          <div className="my-3 rounded-xl bg-surface-2 py-3 text-center"><Latex src={f.latex} block /></div>
          <p className="text-sm text-muted">{f.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(f.variables).map(([k, v]) => <Badge key={k} variant="muted"><Latex src={k} /> = {v}</Badge>)}</div>
          {f.example && <p className="mt-2 text-xs"><b>Exemplo:</b> {f.example}</p>}
        </Card>)}</div></section>)}</TabsContent>
      <TabsContent value="calc"><div className="grid gap-4 lg:grid-cols-2"><InterestCalc /><RateCalc /><DiscountCalc /><NpvCalc /><AmortCalc /></div></TabsContent>
    </Tabs>
  </div>;
}
