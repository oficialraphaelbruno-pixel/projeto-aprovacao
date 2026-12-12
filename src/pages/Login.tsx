import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation } from 'react-router';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { signIn, requestPasswordReset } from '@/lib/auth';
import { requestContestChoice } from '@/hooks/useContest';
import { Button, Input, Field } from '@/components/ui';
import { Logo } from '@/components/Logo';

const schema = z.object({ email: z.string().email('Informe um e-mail válido'), password: z.string().min(8, 'Mínimo de 8 caracteres') });

export default function Login() {
  const nav = useNavigate(); const loc = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [sent, setSent] = useState(false);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      if (mode === 'forgot') { await requestPasswordReset(v.email); setSent(true); return; }
      await signIn(v.email, v.password);
      requestContestChoice();
      nav((loc.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (e) { setError((e as Error).message); }
  });
  return <div className="flex min-h-full items-center justify-center bg-hero p-4">
    <div className="w-full max-w-md animate-fade-in">
      <div className="mb-8 flex justify-center text-white"><Logo /></div>
      <div className="rounded-3xl border border-white/10 bg-surface/95 p-7 shadow-2xl backdrop-blur">
        <h1 className="text-xl font-extrabold">{mode === 'login' ? 'Acesso privado' : 'Recuperar senha'}</h1>
        <p className="mt-1 text-sm text-muted">{mode === 'login' ? 'Plataforma de uso pessoal. Cadastro público desativado.' : 'Enviaremos um link de redefinição para o e-mail cadastrado.'}</p>
        {sent ? <p className="mt-6 rounded-xl bg-emerald-500/10 p-4 text-sm">Se o e-mail estiver cadastrado, você receberá o link em instantes.</p> :
        <form onSubmit={(e) => { if (mode === 'forgot') form.setValue('password', 'placeholder-ok'); void onSubmit(e); }} className="mt-6 space-y-4" noValidate>
          <Field label="E-mail" error={form.formState.errors.email?.message}>
            <div className="relative"><Mail className="absolute left-3 top-3 size-4 text-muted" /><Input type="email" autoComplete="email" className="pl-9" {...form.register('email')} /></div>
          </Field>
          {mode === 'login' && <Field label="Senha" error={form.formState.errors.password?.message}>
            <div className="relative"><Lock className="absolute left-3 top-3 size-4 text-muted" /><Input type="password" autoComplete="current-password" className="pl-9" {...form.register('password')} /></div>
          </Field>}
          {error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit" variant="accent" size="lg" className="w-full" loading={form.formState.isSubmitting}>{mode === 'login' ? 'Entrar' : 'Enviar link'}</Button>
        </form>}
        <button className="mt-4 text-sm font-semibold text-primary hover:underline" onClick={() => { setMode(mode === 'login' ? 'forgot' : 'login'); setSent(false); setError(null); }}>
          {mode === 'login' ? 'Esqueci minha senha' : 'Voltar ao login'}
        </button>
        <p className="mt-6 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />Sessão protegida, bloqueio após tentativas repetidas.</p>
      </div>
    </div>
  </div>;
}
