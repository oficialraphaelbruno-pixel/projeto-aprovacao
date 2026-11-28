/**
 * Cliente de autenticação mínimo para o Neon Managed Better Auth (via proxy same-origin /api/auth).
 * O cookie de sessão é HttpOnly; o JWT de curta duração (15 min) fica só em memória.
 */
let jwt: string | null = null;
let jwtExp = 0;
let inflight: Promise<string | null> | null = null;
const listeners = new Set<(signedIn: boolean) => void>();

function decodeExp(token: string) {
  try { return (JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp as number) * 1000; } catch { return 0; }
}
function setJwt(token: string | null) {
  const was = Boolean(jwt);
  jwt = token; jwtExp = token ? decodeExp(token) : 0;
  if (was !== Boolean(token)) listeners.forEach((l) => l(Boolean(token)));
}
export function onAuthChange(fn: (signedIn: boolean) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

async function authFetch(path: string, init: RequestInit = {}) {
  return fetch(`/api/auth/${path}`, { ...init, credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(init.headers ?? {}) } });
}

/** Retorna um JWT válido, renovando pela sessão quando faltar menos de 60 s para expirar. */
export async function getToken(force = false): Promise<string | null> {
  if (!force && jwt && jwtExp - Date.now() > 60_000) return jwt;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const r = await authFetch('get-session', { method: 'GET' });
      const header = r.headers.get('set-auth-jwt');
      if (r.ok && header) { setJwt(header); return header; }
      if (r.ok) {
        const body = await r.json().catch(() => null) as { session?: { token?: string } } | null;
        const t = body?.session?.token;
        if (t && t.split('.').length === 3) { setJwt(t); return t; }
      }
      setJwt(null); return null;
    } catch { return jwt; } finally { inflight = null; }
  })();
  return inflight;
}

export async function signIn(email: string, password: string) {
  const r = await authFetch('sign-in/email', { method: 'POST', body: JSON.stringify({ email, password, rememberMe: true }) });
  const body = await r.json().catch(() => ({})) as { message?: string; error?: string };
  if (!r.ok) {
    if (r.status === 429) throw new Error(body.error ?? 'Muitas tentativas. Aguarde.');
    throw new Error(body.message === 'Invalid email or password' ? 'E-mail ou senha incorretos.' : body.error ?? body.message ?? 'Não foi possível entrar.');
  }
  const header = r.headers.get('set-auth-jwt');
  if (header) setJwt(header);
  const token = await getToken(true);
  if (!token) throw new Error('Sessão não pôde ser iniciada. Verifique se os cookies estão habilitados.');
}

export async function signOut() {
  await authFetch('sign-out', { method: 'POST', body: '{}' }).catch(() => undefined);
  setJwt(null);
}

export async function requestPasswordReset(email: string) {
  const r = await authFetch('request-password-reset', { method: 'POST', body: JSON.stringify({ email, redirectTo: `${location.origin}/redefinir-senha` }) });
  if (!r.ok && r.status === 429) throw new Error('Muitas tentativas. Aguarde um minuto.');
}

export async function resetPassword(token: string, newPassword: string) {
  const r = await authFetch('reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) });
  if (!r.ok) { const b = await r.json().catch(() => ({})) as { message?: string }; throw new Error(b.message ?? 'Link inválido ou expirado.'); }
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const r = await authFetch('change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: true }) });
  if (!r.ok) { const b = await r.json().catch(() => ({})) as { message?: string }; throw new Error(b.message ?? 'Não foi possível alterar a senha.'); }
}
