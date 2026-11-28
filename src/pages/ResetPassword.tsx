import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { resetPassword } from '@/lib/auth';
import { Button, Input, Field } from '@/components/ui';
import { Logo } from '@/components/Logo';

export default function ResetPassword() {
  const [params] = useSearchParams(); const nav = useNavigate();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const token = params.get('token') ?? '';
  return <div className="flex min-h-full items-center justify-center bg-hero p-4"><div className="w-full max-w-md">
    <div className="mb-8 flex justify-center text-white"><Logo /></div>
    <div className="rounded-3xl bg-surface p-7 shadow-2xl">
      <h1 className="text-xl font-extrabold">Definir nova senha</h1>
      {ok ? <div className="mt-4 space-y-4"><p className="text-sm">Senha alterada com sucesso.</p><Button onClick={() => nav('/login')}>Ir para o login</Button></div> :
      <form className="mt-5 space-y-4" onSubmit={async (e) => { e.preventDefault(); setErr(null);
        if (pw.length < 10) return setErr('Use ao menos 10 caracteres.'); if (pw !== pw2) return setErr('As senhas não coincidem.'); if (!token) return setErr('Link inválido.');
        setBusy(true); try { await resetPassword(token, pw); setOk(true); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } }}>
        <Field label="Nova senha"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
        <Field label="Confirme a senha"><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
        {err && <p className="text-sm text-danger">{err}</p>}
        <Button type="submit" variant="accent" className="w-full" loading={busy}>Salvar</Button>
      </form>}
    </div></div></div>;
}
