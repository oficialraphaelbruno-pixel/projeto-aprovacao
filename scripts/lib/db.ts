/** Conexão para scripts locais (Node). Usa o driver HTTP serverless do Neon — sem conexão persistente. */
import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from '../../database/schema';

export function getScriptDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Defina DATABASE_URL no arquivo .env (veja .env.example).');
  // Endpoint HTTP no próprio host do compute (funciona atrás de proxies corporativos com allowlist).
  neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
  return drizzle(neon(url), { schema });
}
export function getScriptSql() {
  const url = process.env.DATABASE_URL!;
  neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
  return neon(url);
}
