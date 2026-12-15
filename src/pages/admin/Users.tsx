import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Users as UsersIcon, UserPlus, Copy, KeyRound, Ban, CheckCircle2, Pencil } from 'lucide-react';
import { api, post, put } from '@/lib/api';
import { Card, PageHeader, Button, Input, Field, Badge, Dialog, DialogContent, DialogTrigger, EmptyState, PageLoader, toast } from '@/components/ui';
import { useContest } from '@/hooks/useContest';
import { brl, fmtDate } from '@/lib/utils';

interface Row { email: string; name: string | null; contests: string[] | null; ai_monthly_limit_brl: string | null; features: string[] | null; status: string; notes: string | null; created_at: string; user_id: string | null; last_seen_at: string | null; ai_spent_month: string; minutes_30d: string; xp: number | null }
type Form = { name: string; email: string; contests: string[]; all: boolean; limit: string; notes: string; voice: boolean };

/** Senha temporária legível (sem caracteres ambíguos). */
function tempPassword() {
  const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(r, (x) => a[x % a.length]).join('');
}

function AccessFields({ f, setF, editing }: { f: Form; setF: (f: Form) => void; editing?: boolean }) {
  const { contests } = useContest();
  return <div className="space-y-3">
    <Field label="Nome"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ex.: Ana" /></Field>
    {!editing && <Field label="E-mail (será o login)"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="pessoa@email.com" /></Field>}
    <Field label="Áreas liberadas">
      <div className="space-y-1.5 rounded-xl border border-border p-3">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.all} onChange={(e) => setF({ ...f, all: e.target.checked })} />Todas as áreas (inclusive as futuras)</label>
        {!f.all && contests.map((c) => <label key={c.slug} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.contests.includes(c.slug)} onChange={(e) => setF({ ...f, contests: e.target.checked ? [...f.contests, c.slug] : f.contests.filter((x) => x !== c.slug) })} />
          {c.icon && <img src={c.icon} alt="" className="size-4 rounded" />}{c.shortName} <span className="text-xs text-muted">· {c.kind === 'idioma' ? 'idioma' : c.organization}</span></label>)}
      </div>
    </Field>
    <Field label="Limite mensal de IA (R$)" hint="Protege seus créditos da OpenAI. Deixe vazio para sem limite individual (só o orçamento geral).">
      <Input inputMode="decimal" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} placeholder="Ex.: 5" />
    </Field>
    <Field label="Recursos extras">
      <label className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm"><input type="checkbox" checked={f.voice} onChange={(e) => setF({ ...f, voice: e.target.checked })} />Conversa por voz com IA <span className="text-xs text-muted">(recurso pago — libere após o pagamento)</span></label>
    </Field>
    <Field label="Observações (opcional)"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Ex.: teste de coreano" /></Field>
  </div>;
}
const payload = (f: Form) => ({ name: f.name.trim(), contests: f.all ? null : f.contests, aiMonthlyLimitBrl: f.limit.trim() === '' ? null : Number(f.limit.replace(',', '.')), notes: f.notes || null, features: f.voice ? ['voice'] : [] });

/** Usuários convidados: contas de teste/clientes com áreas e teto de IA próprios. */
export default function AdminUsers() {
  const qc = useQueryClient(); const { contests } = useContest();
  const q = useQuery({ queryKey: ['admin-users'], queryFn: () => api<Row[]>('/admin/users') });
  const empty: Form = { name: '', email: '', contests: [], all: false, limit: '5', notes: '', voice: false };
  const [open, setOpen] = useState(false); const [f, setF] = useState<Form>(empty);
  const [created, setCreated] = useState<null | { email: string; password: string }>(null);
  const [edit, setEdit] = useState<null | (Form & { key: string })>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ['admin-users'] });
  const create = useMutation({
    mutationFn: async () => { const password = tempPassword(); await post('/admin/users', { ...payload(f), email: f.email.trim(), password }); return { email: f.email.trim().toLowerCase(), password }; },
    onSuccess: (r) => { setCreated(r); setF(empty); inv(); }, onError: (e) => toast((e as Error).message, { tone: 'error' }),
  });
  const save = useMutation({ mutationFn: (e: Form & { key: string }) => put(`/admin/users/${encodeURIComponent(e.key)}`, payload(e)), onSuccess: () => { setEdit(null); inv(); toast('Acesso atualizado', { tone: 'success' }); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const status = useMutation({ mutationFn: (v: { email: string; active: boolean }) => post(`/admin/users/${encodeURIComponent(v.email)}/status`, { active: v.active }), onSuccess: inv, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const reset = useMutation({ mutationFn: async (email: string) => { const password = tempPassword(); await post(`/admin/users/${encodeURIComponent(email)}/password`, { password }); return { email, password }; }, onSuccess: (r) => setCreated(r), onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const name = (slug: string) => contests.find((c) => c.slug === slug)?.shortName ?? slug;
  const valid = f.name.trim().length >= 2 && /.+@.+\..+/.test(f.email) && (f.all || f.contests.length > 0);
  const loginUrl = `${location.origin}/login`;
  const copy = (t: string) => { void navigator.clipboard?.writeText(t).then(() => toast('Copiado', { tone: 'success' })); };

  return <div>
    <PageHeader icon={UsersIcon} title="Usuários e acessos" description="Convide pessoas para testar a plataforma. Cada uma vê só as áreas que você liberar e tem um teto próprio de gasto com IA. O cadastro público continua fechado."
      actions={<Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setCreated(null); }}>
        <DialogTrigger asChild><Button variant="accent"><UserPlus />Convidar pessoa</Button></DialogTrigger>
        <DialogContent title={created ? 'Conta criada' : 'Convidar pessoa'} description={created ? 'Envie estes dados para a pessoa. A senha não será mostrada de novo.' : 'A conta é criada na hora, com uma senha temporária.'}>
          {created ? <div className="space-y-3">
            <div className="rounded-xl bg-surface-2 p-3 text-sm"><p><b>Endereço:</b> {loginUrl}</p><p><b>E-mail:</b> {created.email}</p><p><b>Senha temporária:</b> <span className="font-mono">{created.password}</span></p></div>
            <Button className="w-full" onClick={() => copy(`Acesse ${loginUrl}\nE-mail: ${created.email}\nSenha temporária: ${created.password}\nDepois de entrar, troque a senha em Configurações.`)}><Copy />Copiar mensagem</Button>
            <Button className="w-full" variant="outline" onClick={() => { setCreated(null); setOpen(false); }}>Concluir</Button>
          </div> : <div className="space-y-4">
            <AccessFields f={f} setF={setF} />
            <Button className="w-full" disabled={!valid} loading={create.isPending} onClick={() => create.mutate()}><UserPlus />Criar conta</Button>
          </div>}
        </DialogContent>
      </Dialog>} />

    {created && !open && <Card className="mb-4 border-emerald-500/40 p-4 text-sm">
      <p className="font-bold">Nova senha temporária de {created.email}: <span className="font-mono">{created.password}</span></p>
      <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => copy(`Acesse ${loginUrl}\nE-mail: ${created.email}\nNova senha temporária: ${created.password}`)}><Copy />Copiar</Button><Button size="sm" variant="ghost" onClick={() => setCreated(null)}>Fechar</Button></div>
    </Card>}

    {q.isLoading ? <PageLoader /> : !q.data?.length ? <EmptyState icon={UsersIcon} title="Nenhum convidado ainda" description="Convide alguém para testar, por exemplo só a área de idiomas." /> :
      <div className="grid gap-3 lg:grid-cols-2">{q.data.map((u) => {
        const limit = u.ai_monthly_limit_brl == null ? null : Number(u.ai_monthly_limit_brl); const spent = Number(u.ai_spent_month);
        return <Card key={u.email} className={`p-4 ${u.status !== 'active' ? 'opacity-60' : ''}`}>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1"><p className="font-bold">{u.name ?? u.email}</p><p className="truncate text-sm text-muted">{u.email}</p></div>
            <Badge variant={u.status === 'active' ? 'success' : 'muted'}>{u.status === 'active' ? 'Ativo' : 'Suspenso'}</Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">{u.contests ? u.contests.map((s) => <Badge key={s} variant="muted">{name(s)}</Badge>) : <Badge>Todas as áreas</Badge>}
            <Badge variant={u.features?.includes('voice') ? 'success' : 'muted'}>{u.features?.includes('voice') ? 'Conversa por voz liberada' : 'Conversa por voz bloqueada'}</Badge></div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div><p className="text-muted">IA no mês</p><p className="font-semibold">{brl(spent)}{limit != null ? ` / ${brl(limit)}` : ''}</p></div>
            <div><p className="text-muted">Estudo (30 dias)</p><p className="font-semibold">{u.minutes_30d} min · {u.xp ?? 0} XP</p></div>
            <div><p className="text-muted">Último acesso</p><p className="font-semibold">{u.last_seen_at ? fmtDate(u.last_seen_at, { day: '2-digit', month: 'short' }) : 'nunca entrou'}</p></div>
          </div>
          {u.notes && <p className="mt-2 text-xs text-muted">{u.notes}</p>}
          <div className="mt-3 flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEdit({ key: u.email, name: u.name ?? '', email: u.email, contests: u.contests ?? [], all: !u.contests, limit: limit == null ? '' : String(limit), notes: u.notes ?? '', voice: !!u.features?.includes('voice') })}><Pencil />Editar acesso</Button>
            <Button size="sm" variant="ghost" loading={reset.isPending && reset.variables === u.email} onClick={() => reset.mutate(u.email)}><KeyRound />Nova senha</Button>
            {u.status === 'active'
              ? <Button size="sm" variant="ghost" onClick={() => { if (confirm(`Suspender o acesso de ${u.email}?`)) status.mutate({ email: u.email, active: false }); }}><Ban />Suspender</Button>
              : <Button size="sm" variant="ghost" onClick={() => status.mutate({ email: u.email, active: true })}><CheckCircle2 />Reativar</Button>}
          </div>
        </Card>; })}</div>}

    <Dialog open={!!edit} onOpenChange={(o) => { if (!o) setEdit(null); }}>
      <DialogContent title="Editar acesso" description={edit?.key}>
        {edit && <div className="space-y-4"><AccessFields f={edit} setF={(x) => setEdit({ ...x, key: edit.key })} editing />
          <Button className="w-full" loading={save.isPending} disabled={edit.name.trim().length < 2 || (!edit.all && !edit.contests.length)} onClick={() => save.mutate(edit)}>Salvar</Button></div>}
      </DialogContent>
    </Dialog>
    <BillingCard />
    <p className="mt-6 text-xs text-muted">Convidados não veem o painel administrativo nem os custos. Cada um tem progresso, XP, revisões e conversas próprios.</p>
  </div>;
}

/** Preço e link de pagamento do recurso “Conversa por voz” (mostrados a quem ainda não tem o recurso). */
function BillingCard() {
  const q = useQuery({ queryKey: ['billing-voice'], queryFn: () => api<{ price: number; paymentUrl: string | null; note: string | null }>('/admin/billing/voice') });
  const [f, setF] = useState<null | { price: string; url: string; note: string }>(null);
  const v = f ?? (q.data ? { price: String(q.data.price).replace('.', ','), url: q.data.paymentUrl ?? '', note: q.data.note ?? '' } : null);
  const save = useMutation({ mutationFn: () => put('/admin/billing/voice', { price: Number(v!.price.replace(',', '.')), paymentUrl: v!.url.trim() || null, note: v!.note.trim() || null }), onSuccess: () => { setF(null); void q.refetch(); toast('Cobrança salva', { tone: 'success' }); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  if (!v) return null;
  return <Card className="mt-6 p-5">
    <p className="font-bold">Recurso pago: Conversa por voz com IA</p>
    <p className="mt-1 text-sm text-muted">Quem não tem o recurso vê o preço e o botão de pagamento. Depois de confirmar o pagamento, libere em “Editar acesso” → Recursos extras.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr]">
      <Field label="Preço (R$)"><Input inputMode="decimal" value={v.price} onChange={(e) => setF({ ...v, price: e.target.value })} /></Field>
      <Field label="Link de pagamento (BTG Empresas, Pix etc.)" hint="Gere o link de pagamento no app do BTG Empresas e cole aqui (https://…)."><Input value={v.url} onChange={(e) => setF({ ...v, url: e.target.value })} placeholder="https://" /></Field>
    </div>
    <Field label="Mensagem após o pagamento (opcional)"><Input value={v.note} onChange={(e) => setF({ ...v, note: e.target.value })} placeholder="Ex.: Envie o comprovante no WhatsApp para liberar em até 24h." /></Field>
    <Button className="mt-3" loading={save.isPending} disabled={!f} onClick={() => save.mutate()}>Salvar</Button>
  </Card>;
}
