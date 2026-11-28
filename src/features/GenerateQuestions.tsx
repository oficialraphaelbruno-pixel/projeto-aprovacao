import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { post } from '@/lib/api';
import { Button, Dialog, DialogContent, DialogTrigger, Field, Input, Select, toast } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';

export function GenerateQuestionsDialog({ defaultSubject, trigger }: { defaultSubject?: string; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const subjects = useSubjects(); const qc = useQueryClient();
  const [subject, setSubject] = useState(defaultSubject ?? 'conhecimentos-bancarios'); const [topic, setTopic] = useState(''); const [count, setCount] = useState(5); const [difficulty, setDifficulty] = useState(3);
  const m = useMutation({
    mutationFn: () => post<{ created: number }>('/ai/generate/questions', { subjectSlug: subject, topic, count, difficulty }),
    onSuccess: (r) => { toast(`${r.created} questão(ões) inéditas criadas`, { tone: 'success', description: 'Marcadas como “Inédita · IA”.' }); qc.invalidateQueries({ queryKey: ['questions'] }); setOpen(false); },
    onError: (e) => toast('Geração indisponível', { tone: 'error', description: (e as Error).message }),
  });
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>{trigger ?? <Button variant="outline"><Sparkles />Gerar com IA</Button>}</DialogTrigger>
    <DialogContent title="Gerar questões inéditas" description="A IA usa trechos das suas apostilas como base. O consumo é debitado do orçamento mensal configurado.">
      <div className="space-y-3">
        <Field label="Disciplina"><Select value={subject} onChange={(e) => setSubject(e.target.value)}>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
        <Field label="Tema"><Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ex.: Política monetária e Copom" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantidade"><Input type="number" min={1} max={15} value={count} onChange={(e) => setCount(Number(e.target.value))} /></Field>
          <Field label="Dificuldade (1–5)"><Input type="number" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} /></Field>
        </div>
        <Button className="w-full" variant="accent" disabled={topic.trim().length < 2} loading={m.isPending} onClick={() => m.mutate()}>Gerar</Button>
      </div>
    </DialogContent>
  </Dialog>;
}
